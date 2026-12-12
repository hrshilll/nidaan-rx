"""Group all cases connected by any valid-view cosine > .985; preserve backup."""
import hashlib
import json
import shutil
from pathlib import Path
import numpy as np

def main():
    path=Path('data/processed/v2_embeddings/embeddings_panderm_base.npz')
    backup=path.with_name('embeddings_panderm_base_raw_backup.npz')
    report_path=Path('backend/artifacts/dedup_split_report.json')
    if backup.exists() and report_path.exists():
        raise RuntimeError('Backup exists; refusing to overwrite provenance or repeat mutation')
    source=backup if backup.exists() else path
    d=dict(np.load(source,allow_pickle=False)); n=len(d['split']); parent=np.arange(n)
    def root(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]; i=parent[i]
        return i
    rows,views=np.where(d['view_mask'])
    x=d['embeddings'][rows,views].astype(np.float32)
    x/=np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-12)
    edges={}
    for start in range(0,len(x),128):
        sim=x[start:start+128]@x.T
        a,b=np.where(sim>.985)
        for u,v in zip(a+start,b):
            i,j=int(rows[u]),int(rows[v])
            if i>=j: continue
            edges[i,j]=max(edges.get((i,j),0),float(sim[u-start,v]))
            parent[root(j)]=root(i)
    groups={}
    for i in range(n): groups.setdefault(root(i),[]).append(i)
    old=d['split'].copy(); moved=[]; components=[]
    for ids in groups.values():
        if len(set(old[ids]))<=1: continue
        # Every mixed component goes to train, including val-test-only matches.
        components.append(ids)
        for i in ids:
            if old[i]!=0: moved.append({'index':i,'case_id':str(d['case_ids'][i]),'from':int(old[i]),'to':0})
        d['split'][ids]=0
    counts={str(t):int(sum(d['split'][i]!=d['split'][j] and s>t for (i,j),s in edges.items())) for t in (.985,.99)}
    assert not any(counts.values())
    sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
    original_hash=sha(source)
    if not backup.exists(): shutil.copy2(path,backup)
    tmp=path.with_name('embeddings_panderm_base_clean_pending.npz')
    np.savez_compressed(tmp,**d); tmp.replace(path)
    mp=path.with_name('dataset_manifest.json'); manifest=json.loads(mp.read_text())
    if not mp.with_name('dataset_manifest_raw_backup.json').exists(): shutil.copy2(mp,mp.with_name('dataset_manifest_raw_backup.json'))
    manifest['splits']={name:int((d['split']==s).sum()) for s,name in enumerate(('train','val','test'))}
    manifest['deduplication']={'threshold':.985,'report':str(report_path),'scope':'all valid views; embedding similarity only, not patient provenance certification'}
    mp.write_text(json.dumps(manifest,indent=2))
    report={'original_sha256':original_hash,'clean_sha256':sha(path),'threshold':.985,'moved_cases':moved,'mixed_components':components,'all_duplicate_edges':[{'a':i,'b':j,'cosine':s} for (i,j),s in edges.items()],'remaining_cross_split':counts,'splits':manifest['splits'],'scope':manifest['deduplication']['scope']}
    report_path.write_text(json.dumps(report,indent=2)); print(json.dumps({k:v for k,v in report.items() if k not in ('all_duplicate_edges','mixed_components','moved_cases')},indent=2)); print('Moved',len(moved))

if __name__=='__main__': main()
