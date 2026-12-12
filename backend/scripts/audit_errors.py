"""Read-only baseline audit; validation-derived selective thresholds, fixed test evaluation."""
import json
from pathlib import Path
import numpy as np
import torch
from sklearn.metrics import confusion_matrix, f1_score
from train_boosted_stage4 import make_loader, evaluate_split
from app.models.fusion_net import NidaanMultimodalNet, MahalanobisOODDetector

def main():
    torch.set_num_threads(4)
    root = Path('data/processed/v2_embeddings')
    d = dict(np.load(root / 'embeddings_panderm_base.npz'))
    manifest = json.loads((root / 'dataset_manifest.json').read_text())
    c = torch.load('backend/artifacts/nidaan_v2_panderm_base_stage4.pt', map_location='cpu', weights_only=False)
    model = NidaanMultimodalNet(embed_dim=c['embed_dim'], tabular_dim=c['tabular_dim'], num_tier1=len(c['tier1_classes']), num_tier2=len(c['tier2_classes']), num_canonical=len(c['canonical_classes']), stage=c['stage'])
    model.load_state_dict(c['model_state_dict'])
    ev = [evaluate_split(model, make_loader(d, s, 128, False), torch.device('cpu'), 10, 15) for s in (1, 2)]
    out = {'recorded_baseline': c['test_metrics'], 'confusions': {}, 'tabular': [], 'selective': [], 'near_duplicates': []}
    t = ev[1]
    for key, names, n in [('can', c['canonical_classes'], 15), ('t1', c['tier1_classes'], 10)]:
        cm = confusion_matrix(t[key+'_y'], t[key+'_pred'], labels=range(len(names)))
        pairs = sorted([(int(cm[i,j]), i, j) for i in range(len(names)) for j in range(len(names)) if i != j and cm[i,j]], reverse=True)[:n]
        out['confusions'][key] = {'classes': names, 'matrix': cm.tolist(), 'pairs': [{'true': names[i], 'predicted': names[j], 'count': count, 'percent_class_errors': 100*count/int(cm[i].sum()-cm[i,i])} for count,i,j in pairs], 'per_class_f1': f1_score(t[key+'_y'], t[key+'_pred'], labels=range(len(names)), average=None, zero_division=0).tolist()}
    for s in (0,1,2):
        for i,name in enumerate(c['canonical_classes']):
            ix = (d['split']==s)&(d['canonical_y']==i)
            present = ix & d['has_tabular'].astype(bool)
            out['tabular'].append(dict(split=s, name=name, count=int(ix.sum()), has_tabular=int(present.sum()), varying_features=int((np.var(d['tabular'][present], axis=0)>1e-12).sum()) if present.any() else 0))
    # All valid views, not only pooled case embeddings.
    rows, views = np.where(d['view_mask'])
    x = d['embeddings'][rows,views]; x=x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-12)
    train = np.where(d['split'][rows]==0)[0]
    held = np.where(d['split'][rows]!=0)[0]
    for start in range(0,len(held),128):
        h=held[start:start+128]; sim=x[h]@x[train].T
        a,b=np.where(sim>0.99)
        out['near_duplicates'].extend(dict(train_row=int(rows[train[j]]), held_row=int(rows[h[i]]), split=int(d['split'][rows[h[i]]]), cosine=float(sim[i,j])) for i,j in zip(a,b))
    detector=MahalanobisOODDetector.from_state_dict(c['ood_detector'])
    scores=[]
    for e in ev:
        p=torch.softmax(e['can_logits'],dim=-1).numpy(); p.sort(axis=1)
        scores.append({'max_probability':p[:,-1], 'margin':p[:,-1]-p[:,-2], 'negative_ood_distance':-detector.score(e['reps'])[0]})
    for method in scores[0]:
        for coverage in (1,.9,.8,.7,.6,.5):
            threshold=float(np.quantile(scores[0][method],1-coverage)) if coverage<1 else -float('inf')
            keep=scores[1][method]>=threshold
            out['selective'].append(dict(method=method, target_val_coverage=coverage, threshold=threshold if np.isfinite(threshold) else None, test_count=int(keep.sum()), test_coverage=float(keep.mean()), top1=float((t['can_y'][keep]==t['can_pred'][keep]).mean()), tier1=float((t['t1_y'][keep]==t['t1_pred'][keep]).mean()), macro_f1=float(f1_score(t['can_y'][keep],t['can_pred'][keep],labels=range(15),average='macro',zero_division=0))))
    out['label_mapping_mismatches']=sum(manifest['tier2_to_canonical'][manifest['tier2_classes'][int(y)]] != c['canonical_classes'][int(z)] for y,z in zip(d['tier2_y'],d['canonical_y']))
    path=Path('backend/artifacts/error_audit.json'); path.write_text(json.dumps(out,indent=2))
    print(json.dumps({k:v for k,v in out.items() if k!='near_duplicates'},indent=2))
    print('Near-duplicate view pairs:',len(out['near_duplicates']))
    print('Saved',path)

if __name__=='__main__': main()
