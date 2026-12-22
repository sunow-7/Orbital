import json, os, sys, numpy as np, pandas as pd
src=sys.argv[1]; out=sys.argv[2]; codes=list(json.loads(json.load(open('/tmp/stk/kv.json'))['stk:snap'])['s'].keys())
frames=[]
for c in codes:
    f=next((d+c+'.json' for d in ['/tmp/nv/all/','/tmp/nv/data/'] if os.path.exists(d+c+'.json')),'')
    if not f: continue
    R=[r for r in json.load(open(f)) if r[0]>='2022-12-01' and r[0]<='2026-12-18' and r[4]]
    if len(R)<120: continue
    d=pd.DataFrame(R,columns=['d','o','h','l','c','v','raw']); c_=d.c.astype(float); v=d.v.astype(float)
    x=pd.DataFrame({'d':d.d,'code':c})
    for n in (1,5,20,60): x['r%d'%n]=c_/c_.shift(n)-1
    x['ma20']=c_/c_.rolling(20).mean()-1; x['ma60']=c_/c_.rolling(60).mean()-1
    x['vr5']=v.rolling(5).mean()/(v.rolling(20).mean()+1)-1; x['vr1']=v/(v.rolling(20).mean()+1)-1
    x['vol20']=c_.pct_change().rolling(20).std()
    dlt=c_.diff(); up=dlt.clip(lower=0).rolling(14).mean(); dn=(-dlt.clip(upper=0)).rolling(14).mean(); x['rsi']=up/(up+dn+1e-9)
    x['nh']=c_/c_.rolling(60).max()-1
    val=d.raw*v/1e8; x['lval']=np.log1p(val); x['val']=val; x['raw']=d.raw
    x['fwd']=c_.shift(-5)/c_-1
    frames.append(x.iloc[60:])
P=pd.concat(frames,ignore_index=True)
P=P[(P.val>=10)&(P.raw>=1000)].dropna(subset=['r60','ma60','vol20'])
P['ex']=P.fwd-P.groupby('d').fwd.transform('mean'); P.to_parquet(out); print(out,P.shape)
