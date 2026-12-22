import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
P=pd.read_parquet('/tmp/flt/panel.parquet')
F=['r1','r5','r20','r60','ma20','ma60','vr5','vr1','vol20','rsi','nh','lval']
days=sorted(P.d.unique()); di={d:i for i,d in enumerate(days)}; P['y']=(P.ex>0).astype(int)
P['vp']=P.groupby('d').vol20.rank(pct=True)
rng=np.random.default_rng(0); out=[]
for m in sorted({d[:7] for d in days if d>='2024-01'}):
    te=P[P.d.str.startswith(m)]
    tr=P[P.d<days[max(0,di[te.d.min()]-6)]].dropna(subset=['fwd'])
    if len(tr)>300000: tr=tr.iloc[rng.choice(len(tr),300000,replace=False)]
    gb=HistGradientBoostingClassifier(max_iter=200,learning_rate=0.05,max_leaf_nodes=31,min_samples_leaf=200,random_state=0).fit(tr[F],tr.y)
    t=te[['d','code','vp']].copy(); t['g']=gb.predict_proba(te[F])[:,1]; out.append(t)
T=pd.concat(out); T['gp']=T.groupby('d').g.rank(pct=True); T.to_parquet('/tmp/flt/score.parquet'); print(T.shape, T.d.min(), T.d.max())
