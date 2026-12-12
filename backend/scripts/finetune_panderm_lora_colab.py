"""Colab GPU runner using the supported last-four-block alternative to LoRA.

Run from repository root with PYTHONPATH=backend. Requires torch, torchvision,
safetensors, huggingface_hub and datasets. Supply --images-json mapping the exact
NPZ case_ids to lists of local/Drive image paths. Never reconstruct split IDs.
Exports a safetensors encoder and NPZ with unchanged labels, IDs and splits.
Refreshed embeddings require retraining/calibrating the downstream fusion head.
"""
import argparse
import copy
import json
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image, ImageOps
from torch.utils.data import DataLoader, Dataset, WeightedRandomSampler
from torchvision import transforms as T
from safetensors.torch import save_file
from app.vision.extractor import FrozenFeatureExtractor

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--images-json',required=True)
    p.add_argument('--npz',default='data/processed/v2_embeddings/embeddings_panderm_base.npz')
    p.add_argument('--encoder',required=True,help='Original PanDerm safetensors path; matching open_clip_config.json alongside it')
    p.add_argument('--out',required=True)
    p.add_argument('--epochs',type=int,default=10)
    args=p.parse_args()
    if not torch.cuda.is_available(): raise RuntimeError('CUDA GPU required')
    torch.manual_seed(42); np.random.seed(42)
    d=dict(np.load(args.npz,allow_pickle=False)); paths=json.loads(Path(args.images_json).read_text())
    rows,views=np.where(d['view_mask'])
    features=d['embeddings'][rows,views].astype(np.float32)
    features/=np.maximum(np.linalg.norm(features,axis=1,keepdims=True),1e-12)
    tr=np.where(d['split'][rows]==0)[0]; held=np.where(d['split'][rows]!=0)[0]
    for start in range(0,len(held),128):
        if np.any(features[held[start:start+128]]@features[tr].T>.99):
            raise ValueError('Cross-split near duplicates detected; resolve split provenance before training')
    for i,cid in enumerate(d['case_ids']):
        if str(cid) not in paths or len(paths[str(cid)])!=int(d['view_mask'][i].sum()):
            raise ValueError(f'Missing/excess views for {cid}')
        for path in paths[str(cid)]:
            if not Path(path).is_file(): raise FileNotFoundError(path)
    ext=FrozenFeatureExtractor('panderm_base',checkpoint_path=args.encoder,device='cuda')
    net=ext.model
    for parameter in net.parameters(): parameter.requires_grad_(False)
    for block in net.blocks[-4:]:
        for parameter in block.parameters(): parameter.requires_grad_(True)
    head=torch.nn.Linear(ext.embed_dim,int(d['canonical_y'].max())+1).cuda()
    # Geometric changes only: no hue, whitening, or color-temperature shifts.
    aug=T.Compose([T.RandomHorizontalFlip(),T.RandomRotation(10)])
    resize=T.Resize(ext.img_size+32)
    crop=T.FiveCrop(ext.img_size)
    def tensors(path,train):
        with Image.open(path) as im: im=ImageOps.exif_transpose(im).convert('RGB')
        if train: return ext.preprocess(aug(im)).unsqueeze(0)
        return torch.stack([ext.preprocess(v) for v in crop(resize(im))])
    class Cases(Dataset):
        def __init__(self,split): self.ids=np.where(d['split']==split)[0]; self.train=split==0
        def __len__(self): return len(self.ids)
        def __getitem__(self,k):
            i=self.ids[k]
            # Single randomly selected view per training step, all views in export.
            v=np.random.randint(len(paths[str(d['case_ids'][i])])) if self.train else 0
            return tensors(paths[str(d['case_ids'][i])][v],self.train),int(d['canonical_y'][i])
    train=Cases(0); val=Cases(1)
    labels=d['canonical_y'][train.ids]; counts=np.bincount(labels)
    sampler=WeightedRandomSampler(torch.tensor(1/np.sqrt(counts[labels]),dtype=torch.double),len(labels),replacement=True)
    loader=DataLoader(train,batch_size=16,sampler=sampler)
    vl=DataLoader(val,batch_size=8,shuffle=False)
    opt=torch.optim.AdamW([v for v in net.parameters() if v.requires_grad]+list(head.parameters()),lr=1e-5,weight_decay=.01)
    best=None; best_loss=float('inf')
    for epoch in range(args.epochs):
        net.train(); head.train()
        for x,y in loader:
            opt.zero_grad(); z=F.normalize(net(x[:,0].cuda()),dim=-1)
            loss=F.cross_entropy(head(z),y.cuda()); loss.backward(); opt.step()
        net.eval(); head.eval(); loss_sum=0
        with torch.no_grad():
            for x,y in vl:
                b,k=x.shape[:2]; z=F.normalize(net(x.flatten(0,1).cuda()),dim=-1).reshape(b,k,-1).mean(1)
                loss_sum+=F.cross_entropy(head(F.normalize(z,dim=-1)),y.cuda(),reduction='sum').item()
        print(epoch,loss_sum/len(val),flush=True)
        if loss_sum<best_loss: best_loss=loss_sum; best=copy.deepcopy({k:v.cpu() for k,v in net.state_dict().items()})
    net.load_state_dict(best); net.eval()
    out=Path(args.out); out.mkdir(parents=True,exist_ok=False)
    save_file(best,str(out/'panderm_finetuned.safetensors'))
    (out/'open_clip_config.json').write_text(json.dumps({'preprocess_cfg':{'mean':ext.mean,'std':ext.std}}))
    refreshed=np.zeros((len(d['split']),3,ext.embed_dim),dtype=np.float32)
    # Test images are encoded only after all training and validation selection.
    with torch.no_grad():
        for i,cid in enumerate(d['case_ids']):
            for v,path in enumerate(paths[str(cid)]):
                z=F.normalize(net(tensors(path,False).cuda()),dim=-1)
                refreshed[i,v]=F.normalize(z.mean(0),dim=0).cpu().numpy()
    d['embeddings']=refreshed
    np.savez_compressed(out/'embeddings_panderm_base.npz',**d)
    (out/'training_metadata.json').write_text(json.dumps({'selection':'validation cross entropy','test_labels_used':False,'tta':'five crops, mean unit embeddings then normalize','encoder_requires_matching_retrained_fusion_head':True},indent=2))

if __name__=='__main__': main()
