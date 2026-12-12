"""Clean-split validation-only search; one final test pass per locked model.

Existing production is a historical reference, not an unboosted baseline.
No test data is consulted until training, bias and deferral calibration finish.
"""
import copy
import json
import os
from pathlib import Path
import numpy as np
import torch
from sklearn.metrics import f1_score
import train_boosted_stage4 as b
from app.models.fusion_net import NidaanMultimodalNet, MahalanobisOODDetector

def main():
    torch.set_num_threads(4)
    out=Path('backend/artifacts/stage4_v2_clean'); out.mkdir(exist_ok=False)
    d=dict(np.load('data/processed/v2_embeddings/embeddings_panderm_base.npz'))
    m=json.loads(Path('data/processed/v2_embeddings/dataset_manifest.json').read_text())
    cert=json.loads(Path('backend/artifacts/dedup_split_report.json').read_text())
    import hashlib
    assert hashlib.sha256(Path('data/processed/v2_embeddings/embeddings_panderm_base.npz').read_bytes()).hexdigest()==cert['clean_sha256']
    assert cert['remaining_cross_split']['0.985']==0
    device=torch.device('cpu')
    cfg=dict(epochs=30,warmup_epochs=4,batch_size=64,lr=6e-4,weight_decay=.001,fusion_wd=.01,visual_lr_mult=.25,dropout=.35,gaussian_sigma=.008,feature_dropout=.08,mixup_prob=.30,mixup_alpha=.20,mil_drop_prob=.30,tabular_drop_prob=.25,ema_decay=.99,grad_clip=1.,weight_power=.4,focal_gamma=1.5,label_smoothing=.03,logit_adj_tau=0.)
    def train(seed,anchor=None,alpha=0.,supcon=0.,stage='stage4_multimodal_fusion',epochs=30):
        kw=dict(cfg,seed=seed,epochs=epochs,init_state_dict=anchor,sampling_alpha=alpha,w_supcon=supcon)
        if stage.startswith('stage3'): kw.update(lr=.001,visual_lr_mult=1.,tabular_drop_prob=0.)
        return b.train_regularized_model(stage,d,m,device,**kw)
    def model(state):
        net=NidaanMultimodalNet(embed_dim=d['embeddings'].shape[-1],tabular_dim=32,num_tier1=len(m['tier1_classes']),num_tier2=len(m['tier2_classes']),num_canonical=len(m['canonical_classes']))
        net.load_state_dict(state); return net
    def ev(net,s): return b.evaluate_split(net,b.make_loader(d,s,256,False),device,10,15)
    print('Training fresh clean Stage-3 anchor',flush=True)
    anchor,_=train(42,stage='stage3_adapter_hierarchical_focal',epochs=35)
    torch.save(anchor,out/'stage3_anchor.pt')
    seeds=[42,101,202,303,404]
    boosted=[]
    for seed in seeds:
        state,metrics=train(seed,anchor); boosted.append((seed,state,metrics))
        torch.save(state,out/f'boosted_{seed}.pt')
    bs,bs_seeds,_=b.build_greedy_model_soup(boosted,d,m,device,.35)
    trials=[]
    for alpha in (.3,.5):
        for w in (.05,.2):
            state,metrics=train(42,anchor,alpha,w)
            trials.append((metrics['val_score'],alpha,w,state,metrics))
            torch.save(state,out/f'pilot_{alpha}_{w}.pt')
            print('Validation trial',alpha,w,metrics,flush=True)
    _,alpha,w,state,metrics=max(trials,key=lambda x:x[0])
    upgraded=[(42,state,metrics)]
    for seed in seeds[1:]:
        state,metrics=train(seed,anchor,alpha,w); upgraded.append((seed,state,metrics))
        torch.save(state,out/f'v2_{seed}.pt')
    vs,vs_seeds,_=b.build_greedy_model_soup(upgraded,d,m,device,.35)
    historical=torch.load('backend/artifacts/nidaan_v2_panderm_base_stage4.pt',weights_only=False,map_location='cpu')
    # Bias is folded into existing linear bias, preserving runtime compatibility.
    net=model(vs); raw=ev(net,1); best=raw; best_bias=0.
    counts=np.maximum(np.bincount(d['canonical_y'][d['split']==0],minlength=15),1)
    prior=torch.tensor(np.log(counts/counts.sum()),dtype=torch.float32)
    for tau in (-.2,-.1,.1,.2):
        candidate=copy.deepcopy(vs); candidate['head_canonical.bias']=vs['head_canonical.bias']+tau*prior
        tempnet=model(candidate); e=ev(tempnet,1)
        if e['canonical_macro_f1']>best['canonical_macro_f1'] and e['canonical_top1_acc']>=raw['canonical_top1_acc'] and e['canonical_ece']<=.05:
            best=e; best_bias=tau
    vs['head_canonical.bias']=vs['head_canonical.bias']+best_bias*prior
    locked={}; config={}
    for name,state in [('historical_production',historical['model_state_dict']),('clean_boosted',bs),('v2',vs)]:
        net=model(state); net.temperature.fill_(1.)
        val=ev(net,1); temp=b.fit_temperature(val['can_logits'],torch.tensor(val['can_y']))
        net.temperature.fill_(temp); val=ev(net,1); tr=ev(net,0)
        ood=MahalanobisOODDetector.fit(tr['reps'],tr['can_y'],val['reps'])
        locked[name]=(net,ood,val)
    # Equal-weight joint score: validation standardization, no test-derived ranks.
    net,ood,val=locked['v2']
    def features(e,od):
        p=torch.softmax(e['can_logits'],dim=-1).numpy(); ordered=np.sort(p,axis=1)
        return np.stack([ordered[:,-1],ordered[:,-1]-ordered[:,-2],-od.score(e['reps'])[0]],axis=1)
    fv=features(val,ood); mean=fv.mean(0); std=np.maximum(fv.std(0),1e-8)
    joint=((fv-mean)/std).mean(1)
    thresholds={str(c):float(np.quantile(joint,1-c)) if c<1 else None for c in (1.,.9,.8,.7,.6,.5,.4)}
    config=dict(alpha=alpha,w_supcon=w,bias_tau=best_bias,boosted_soup=bs_seeds,v2_soup=vs_seeds,mean=mean.tolist(),std=std.tolist(),thresholds=thresholds,split_sha256=cert['clean_sha256'])
    (out/'locked_validation_config.json').write_text(json.dumps(config,indent=2))
    # Separate original recipe; it evaluates its fixed model once internally.
    import subprocess, sys
    baseline_path=out/'unboosted_baseline_metrics.json'
    if not baseline_path.exists():
        subprocess.run([sys.executable,'backend/scripts/train_clean_baseline.py'],check=True)
    results={}; full={}
    for name,(net,od,val) in locked.items():
        test=ev(net,2); full[name]=test
        results[name]={k:v for k,v in test.items() if isinstance(v,(float,int))}
        results[name]['test_ood_flag_rate']=float(od.score(test['reps'])[1].mean())
        results[name]['per_class_f1']=f1_score(test['can_y'],test['can_pred'],labels=range(15),average=None,zero_division=0).tolist()
        payload=dict(historical,model_state_dict=net.state_dict(),ood_detector=od.state_dict(),test_metrics=results[name],hyperparameters=config)
        torch.save(payload,out/f'{name}.pt')
    test=full['v2']; score=((features(test,locked['v2'][1])-mean)/std).mean(1); table=[]
    for c,threshold in thresholds.items():
        keep=np.ones(len(score),dtype=bool) if threshold is None else score>=threshold
        table.append(dict(target=float(c),count=int(keep.sum()),coverage=float(keep.mean()),top1=float((test['can_y'][keep]==test['can_pred'][keep]).mean()),tier1=float((test['t1_y'][keep]==test['t1_pred'][keep]).mean()),macro_f1=float(f1_score(test['can_y'][keep],test['can_pred'][keep],labels=range(15),average='macro',zero_division=0))))
    metrics=('canonical_top1_acc','tier1_acc','canonical_macro_f1')
    winner=all(results['v2'][k]>results['clean_boosted'][k] for k in metrics) and results['v2']['canonical_ece']<=min(.05,results['clean_boosted']['canonical_ece'])
    # Also protect current production on the same cleaned test cohort.
    winner=winner and all(results['v2'][k]>results['historical_production'][k] for k in metrics) and results['v2']['canonical_ece']<=results['historical_production']['canonical_ece']
    report=dict(results=results,selective=table,promoted=winner,comet_url=None,class_names=m['canonical_classes'],config=config)
    report['unboosted_baseline']=json.loads(baseline_path.read_text())
    if winner:
        import shutil
        shutil.copy2('backend/artifacts/nidaan_v2_panderm_base_stage4.pt',out/'production_before_promotion.pt')
        shutil.copy2(out/'v2.pt','backend/artifacts/nidaan_v2_panderm_base_stage4.pt')
        rp=Path('backend/artifacts/ablation_report_panderm_base.json'); r=json.loads(rp.read_text())
        for row in r['stages']:
            if row['stage']=='stage4_multimodal_fusion': row.update(results['v2'])
        rp.write_text(json.dumps(r,indent=2))
        b._load_dotenv_if_present()
        if os.getenv('COMET_API_KEY') and b.comet_start:
            try:
                run=b.comet_start(api_key=os.environ['COMET_API_KEY'],project_name=os.getenv('COMET_PROJECT_NAME'),workspace=os.getenv('COMET_WORKSPACE'))
                run.log_metrics({k:v for k,v in results['v2'].items() if isinstance(v,(int,float))}); run.log_parameters(config)
                run.log_model('stage4-v2',str(out/'v2.pt')); report['comet_url']=run.get_url(); run.end()
            except Exception as exc: report['comet_error']=type(exc).__name__
    (out/'comparison.json').write_text(json.dumps(report,indent=2)); print(json.dumps(report,indent=2),flush=True)

if __name__=='__main__': main()
