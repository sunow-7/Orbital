import sys, numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
P=pd.read_parquet(sys.argv[1]); K=int(sys.argv[2]) if len(sys.argv)>2 else 5
cnt=P.groupby('d').size(); P=P[P.d.isin(cnt[cnt>=40].index)].copy()
F=['r1','r5','r20','r60','ma20','ma60','vr5','vr1','vol20','rsi','nh','lval']
days=sorted(P.d.unique()); di={d:i for i,d in enumerate(days)}; P['y']=(P.ex>0).astype(int)
out=[]
for m in sorted({d[:7] for d in days if d>='2024-01'}):
    te=P[P.d.str.startswith(m)]
    if te.empty: continue
    tr=P[P.d<days[max(0,di[te.d.min()]-6)]].dropna(subset=['fwd'])
    gb=HistGradientBoostingClassifier(max_iter=200,learning_rate=0.05,max_leaf_nodes=31,min_samples_leaf=200,random_state=0).fit(tr[F],tr.y)
    t=te[['d','code','fwd','ex','r5','vol20']].copy(); t['g']=gb.predict_proba(te[F])[:,1]; out.append(t)
T=pd.concat(out).dropna(subset=['fwd']); mid=sorted(T.d.unique())[len(T.d.unique())//2]
def st(col,asc):
    r=[(d,g.sort_values(col,ascending=asc).head(K).fwd.mean()*100-.3,g.fwd.mean()*100-.3) for d,g in T.groupby('d')]
    S=pd.DataFrame(r,columns=['d','r','b']); a=S[S.d<mid]; b=S[S.d>=mid]
    return '%+.2f (기준 %+.2f) 앞 %+.2f 뒤 %+.2f'%(S.r.mean(),S.b.mean(),a.r.mean()-a.b.mean(),b.r.mean()-b.b.mean())
print(sys.argv[1].split('/')[-1],'| ML',st('g',False),'| 5일 내린',st('r5',True),'| 저변동',st('vol20',True),'| acc %.1f'%(((T.g>.5)==(T.ex>0)).mean()*100))
