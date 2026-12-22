import json, os, numpy as np, pandas as pd, itertools
snap=json.loads(json.load(open('/tmp/stk/kv.json'))['stk:snap'])['s']
perm={p:i for i,p in enumerate(itertools.permutations(range(3)))}
out=[]
for c in snap:
    f=next((d+c+'.json' for d in ['/tmp/nv/all/','/tmp/nv/data/'] if os.path.exists(d+c+'.json')),None)
    if not f: continue
    R=[r for r in json.load(open(f)) if r[4] and '2022-12-01'<=r[0]<='2026-12-18']
    if len(R)<120: continue
    cl=np.array([r[4] for r in R],float)
    # 각 날의 3일 모양 번호 (동점은 앞쪽 우선)
    pat=np.array([perm[tuple(np.argsort(cl[i-2:i+1],kind='stable'))] for i in range(2,len(cl))])
    for i in range(61,len(cl)):
        if R[i][0]<'2024-01-02': continue
        w=pat[i-60:i-1]  # i-59..i 종가로 만든 58개 모양 (pat 인덱스 = 끝날-2)
        w=pat[i-59-2+2:i-2+1]
        cnt=np.bincount(w,minlength=6)/len(w); cnt=cnt[cnt>0]
        out.append((R[i][0],c,float(-(cnt*np.log2(cnt)).sum()/np.log2(6))))
E=pd.DataFrame(out,columns=['d','code','pe']); E.to_parquet('/tmp/ent/pe.parquet'); print(E.shape, E.pe.describe()[['mean','min','max']].round(3).to_dict())
