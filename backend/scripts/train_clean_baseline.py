"""Reproduce unboosted Stage-4 recipe on cleaned splits, without promotion."""
import json
from pathlib import Path
import numpy as np
import torch
from train_ablation import train_single_stage

def main():
    torch.set_num_threads(2)
    root=Path('data/processed/v2_embeddings')
    data=dict(np.load(root/'embeddings_panderm_base.npz'))
    manifest=json.loads((root/'dataset_manifest.json').read_text())
    model,summary=train_single_stage('stage4_multimodal_fusion',data,manifest,torch.device('cpu'))
    Path('backend/artifacts/stage4_v2_clean/unboosted_baseline_metrics.json').write_text(json.dumps({k:v for k,v in summary.items() if k!='_ood_state'},indent=2))
    torch.save(model.state_dict(),'backend/artifacts/stage4_v2_clean/unboosted_baseline_weights.pt')

if __name__=='__main__': main()
