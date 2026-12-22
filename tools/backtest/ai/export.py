import numpy as np, pandas as pd, json
from sklearn.ensemble import HistGradientBoostingClassifier
P=pd.read_parquet('/tmp/ai/panel.parquet')
cnt=P.groupby('d').size(); P=P[P.d.isin(cnt[cnt>=200].index)].copy()
F=['r1','r5','r20','r60','ma20','ma60','vr5','vr1','vol20','rsi','nh','lval']
P['y']=(P.ex>0).astype(int)
tr=P.dropna(subset=['fwd']); rng=np.random.default_rng(0)
tr=tr.iloc[rng.choice(len(tr),300000,replace=False)]
gb=HistGradientBoostingClassifier(max_iter=200,learning_rate=0.05,max_leaf_nodes=31,min_samples_leaf=200,random_state=0).fit(tr[F],tr.y)
trees=[]
for pr in gb._predictors:
    n=pr[0].nodes; t=[]
    for x in n:
        if x['is_leaf']: t.append([-1,round(float(x['value']),6)])
        else: t.append([int(x['feature_idx']),float(np.float32(x['num_threshold'])) if False else float(x['num_threshold']),int(x['left']),int(x['right'])])
    trees.append(t)
base=float(np.ravel(gb._baseline_prediction)[0])
print(len(trees), sum(len(t) for t in trees), base, tr.d.min(), tr.d.max())
json.dump({'F':F,'base':base,'trees':trees,'from':tr.d.min(),'to':tr.d.max()},open('/tmp/ai/model12.json','w'))
# 확인용: 마지막 날 점수
last=P.d.max(); L=P[P.d==last].copy(); L['s']=gb.predict_proba(L[F])[:,1]
L[['code']+F+['s']].to_json('/tmp/ai/last.json',orient='records'); print(last,len(L))
import pickle; pickle.dump(gb,open('/tmp/ai/gb12.pkl','wb'))
