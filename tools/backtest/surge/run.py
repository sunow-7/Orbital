import json, glob, numpy as np, pandas as pd
F=[]
for f in glob.glob('/tmp/nv/all/*.json'):
    R=[r for r in json.load(open(f)) if r[4]]
    if len(R)<130: continue
    d=pd.DataFrame(R).iloc[:,[0,4,5]]; d.columns=['d','c','v']; c=d.c.astype(float); lr=np.log(c).diff()
    val=c*d.v
    F.append(pd.DataFrame(dict(d=d.d,code=f[-11:-5],v20=lr.rolling(20).std(),v5=lr.rolling(5).std(),
        S=np.log(val.rolling(5).mean()/val.rolling(60).mean()),fv=lr[::-1].rolling(20).std()[::-1].shift(-1),c=c,val5=val.rolling(5).mean()/1e8)))
X=pd.concat(F,ignore_index=True).replace([np.inf,-np.inf],np.nan)
X=X[(X.c>=1000)&(X.val5>=10)&(X.v20>0)&(X.v5>0)&(X.fv>0)].dropna()
for k in ('v20','v5','fv'): X['l'+k]=np.log(X[k])
def fit(g,cols):
    A=np.c_[np.ones(len(g)),g[cols].values]; b,res,*_=np.linalg.lstsq(A,g.lfv.values,rcond=None); e=g.lfv.values-A@b
    return b, 1-e.var()/g.lfv.var()
E=X[(X.d>='2024-01-02')&(X.d<='2026-11-20')]
rows=[]
for d,g in E.groupby('d'):
    if len(g)<100: continue
    b0,r0=fit(g,['lv20','lv5']); b1,r1=fit(g,['lv20','lv5','S'])
    rows.append((d,r0,r1,b1[3]))
T=pd.DataFrame(rows,columns=['d','r0','r1','bS']); mid=T.d.iloc[len(T)//2]
p1=dict(R2_base=round(T.r0.mean(),3),R2_plus=round(T.r1.mean(),3),gain=round((T.r1-T.r0).mean(),4),bS=round(T.bS.mean(),3),bS_h1=round(T[T.d<mid].bS.mean(),3),bS_h2=round(T[T.d>=mid].bS.mean(),3),bS_pos_days=round((T.bS>0).mean()*100,1),mid=mid)
print('①',p1,flush=True)
# ② 예상 흔들림: 달마다 그 전 250거래일로 맞춤 (끝 21일은 다음 흔들림이 아직 모르는 값이라 뺌)
days=sorted(X.d.unique()); di={d:i for i,d in enumerate(days)}; X['i']=X.d.map(di)
X['m']=X.d.str[:7]; pv=[]
for m in sorted(X[X.d>='2024-01'].m.unique()):
    te=X[X.m==m]; i0=te.i.min(); tr=X[(X.i<i0-21)&(X.i>=i0-271)]
    b,_=fit(tr,['lv20','lv5','S']); t=te[['d','code']].copy(); t['pv']=b[0]+te[['lv20','lv5','S']].values@b[1:]; pv.append(t)
PV=pd.concat(pv); PV['pp']=PV.groupby('d').pv.rank(pct=True)
R=pd.DataFrame(json.load(open('/tmp/flt/sig.json')),columns=['nm','lg','d','code','val','rh','rt'])
S=pd.read_parquet('/tmp/flt/score.parquet')[['d','code','vp']]; R=R.merge(S,on=['d','code'],how='left').merge(PV[['d','code','pp']],on=['d','code'],how='left')
pick=lambda df: df.sort_values('val',ascending=False).groupby(['nm','d']).head(10)
V={'A 원래대로':pick(R),'B vol20 상위 30% 빼기':pick(R[R.vp<=0.7]),'D 예상 흔들림 상위 30% 빼기':pick(R[R.pp<=0.7])}
p2={}
for k,df in V.items():
    a=df[df.d<'2025-07'];b=df[df.d>='2025-07']
    p2[k]=dict(n=len(df),avg=round(df.rt.mean(),3),win=round((df.rt>0).mean()*100,1),h1=round(a.rt.mean(),3),h2=round(b.rt.mean(),3))
print('②',json.dumps(p2,ensure_ascii=False))
json.dump(dict(p1=p1,p2=p2),open('/tmp/surge/res.json','w'),ensure_ascii=False)
