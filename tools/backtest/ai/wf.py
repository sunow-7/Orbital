import numpy as np, pandas as pd, json
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsRegressor
P=pd.read_parquet('/tmp/ai/panel.parquet')
cnt=P.groupby('d').size(); P=P[P.d.isin(cnt[cnt>=200].index)].copy()
F=['r1','r5','r20','r60','ma20','ma60','vr5','vr1','vol20','rsi','rng','top','nh','lval']
PATH=['p%d'%k for k in range(1,20)]
days=sorted(P.d.unique()); di={d:i for i,d in enumerate(days)}
P['y']=(P.ex>0).astype(int)
months=sorted({d[:7] for d in days if d>='2024-01'})
rng=np.random.default_rng(0)
out=[]
for m in months:
    te=P[P.d.str.startswith(m)]
    if te.empty: continue
    first=di[te.d.min()]; cut=days[max(0,first-6)]
    tr=P[(P.d<cut)].dropna(subset=['fwd'])
    if len(tr)>300000: tr=tr.iloc[rng.choice(len(tr),300000,replace=False)]
    gb=HistGradientBoostingClassifier(max_iter=200,learning_rate=0.05,max_leaf_nodes=31,min_samples_leaf=200,random_state=0).fit(tr[F],tr.y)
    pa=tr[PATH].to_numpy(); sa=pa.std(axis=1,keepdims=True)+1e-6
    k=tr.iloc[:100000] if len(tr)>100000 else tr
    pk=k[PATH].to_numpy(); pk=pk/(pk.std(axis=1,keepdims=True)+1e-6)
    knn=KNeighborsRegressor(n_neighbors=100,n_jobs=4).fit(pk,k.ex.clip(-0.3,0.3))
    pt=te[PATH].to_numpy(); pt=pt/(pt.std(axis=1,keepdims=True)+1e-6)
    t=te[['d','code','fwd','ex','r5']].copy(); t['gb']=gb.predict_proba(te[F])[:,1]; t['knn']=knn.predict(pt)
    out.append(t); print(m, len(tr), len(te), flush=True)
T=pd.concat(out); T.to_parquet('/tmp/ai/pred.parquet')
