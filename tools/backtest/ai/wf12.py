import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
P=pd.read_parquet('/tmp/ai/panel.parquet')
cnt=P.groupby('d').size(); P=P[P.d.isin(cnt[cnt>=200].index)].copy()
F=['r1','r5','r20','r60','ma20','ma60','vr5','vr1','vol20','rsi','nh','lval']
days=sorted(P.d.unique()); di={d:i for i,d in enumerate(days)}
P['y']=(P.ex>0).astype(int)
months=sorted({d[:7] for d in days if d>='2024-01'})
rng=np.random.default_rng(0); out=[]
for m in months:
    te=P[P.d.str.startswith(m)]
    if te.empty: continue
    cut=days[max(0,di[te.d.min()]-6)]
    tr=P[(P.d<cut)].dropna(subset=['fwd'])
    if len(tr)>300000: tr=tr.iloc[rng.choice(len(tr),300000,replace=False)]
    gb=HistGradientBoostingClassifier(max_iter=200,learning_rate=0.05,max_leaf_nodes=31,min_samples_leaf=200,random_state=0).fit(tr[F],tr.y)
    t=te[['d','code','fwd','ex']].copy(); t['g12']=gb.predict_proba(te[F])[:,1]; out.append(t)
T=pd.concat(out).dropna(subset=['fwd'])
mid=sorted(T.d.unique())[len(T.d.unique())//2]; r=[]
for d,g in T.groupby('d'):
    s=g.sort_values('g12',ascending=False).head(10); r.append((d,s.fwd.mean()*100-0.3,g.fwd.mean()*100-0.3))
S=pd.DataFrame(r,columns=['d','r','b']); a=S[S.d<mid]; b=S[S.d>=mid]
print('avg',round(S.r.mean(),2),'base',round(S.b.mean(),2),'h1',round(a.r.mean()-a.b.mean(),2),'h2',round(b.r.mean()-b.b.mean(),2),'acc',round(((T.g12>0.5)==(T.ex>0)).mean()*100,1))
