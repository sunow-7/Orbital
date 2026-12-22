import json, os, numpy as np, pandas as pd
kv=json.load(open('/tmp/stk/kv.json')); snap=json.loads(kv['stk:snap'])['s']
frames=[]
for c in snap:
    f='/tmp/bt/data/%s.json'%c
    if not os.path.exists(f): continue
    R=json.load(open(f))
    if len(R)<120: continue
    d=pd.DataFrame(R,columns=['d','o','h','l','c','v','raw'])
    c_=d.c; v=d.v.astype(float)
    x=pd.DataFrame({'d':d.d,'code':c})
    for n in (1,5,20,60): x['r%d'%n]=c_/c_.shift(n)-1
    x['ma20']=c_/c_.rolling(20).mean()-1; x['ma60']=c_/c_.rolling(60).mean()-1
    x['vr5']=v.rolling(5).mean()/(v.rolling(20).mean()+1)-1
    x['vr1']=v/(v.rolling(20).mean()+1)-1
    x['vol20']=c_.pct_change().rolling(20).std()
    dlt=c_.diff(); up=dlt.clip(lower=0).rolling(14).mean(); dn=(-dlt.clip(upper=0)).rolling(14).mean(); x['rsi']=up/(up+dn+1e-9)
    x['rng']=(d.h-d.l)/c_; x['top']=(c_-d.l)/(d.h-d.l+1e-9)
    x['nh']=c_/c_.rolling(60).max()-1
    val=d.raw*v/1e8; x['lval']=np.log1p(val); x['val']=val; x['raw']=d.raw
    # 유사 차트용: 최근 20일 종가 경로(마지막=0, 로그)
    lc=np.log(c_)
    for k in range(1,20): x['p%d'%k]=lc.shift(k)-lc
    x['fwd']=c_.shift(-5)/c_-1
    frames.append(x.iloc[60:])
P=pd.concat(frames,ignore_index=True)
P=P[(P.val>=10)&(P.raw>=1000)].dropna(subset=['r60','ma60','vol20','p19'])
P['ex']=P.fwd-P.groupby('d').fwd.transform('mean')
P.to_parquet('/tmp/ai/panel.parquet')
print(P.shape, P.d.min(), P.d.max(), P.groupby('d').size().describe()[['mean','min']].to_dict())
