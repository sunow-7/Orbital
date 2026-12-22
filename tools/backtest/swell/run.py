import json, glob, numpy as np, pandas as pd
from sklearn.cluster import AgglomerativeClustering
C={};V={}
for f in glob.glob('/tmp/nv/all/*.json'):
    R=[r for r in json.load(open(f)) if r[4]]
    if len(R)<300: continue
    c=f[-11:-5]; C[c]=pd.Series([r[4] for r in R],index=[r[0] for r in R],dtype=float); V[c]=pd.Series([r[4]*r[5]/1e8 for r in R],index=[r[0] for r in R])
P=pd.DataFrame(C).sort_index(); VV=pd.DataFrame(V).sort_index()
LR=np.log(P).diff()
def clusters(a,b):
    w=LR.loc[a:b]; val=VV.loc[a:b].mean(); keep=[c for c in w.columns if w[c].notna().sum()>=w.shape[0]*.95 and val.get(c,0)>=30]
    Rr=w[keep].fillna(0); Rr=Rr.clip(Rr.quantile(.005),Rr.quantile(.995),axis=1); Z=(Rr-Rr.mean())/Rr.std()
    m=Z.mean(axis=1); beta=(Z.mul(m,axis=0)).sum()/(m**2).sum(); E=Z-np.outer(m,beta)
    D=np.sqrt(np.clip(2*(1-np.corrcoef(E.T.values)),0,None))
    lab=AgglomerativeClustering(n_clusters=22,metric='precomputed',linkage='average').fit_predict(D)
    s=pd.Series(lab,index=keep); cnt=s.value_counts(); return s[s.map(cnt)>=5]
out={}
for nm,(a,b,ta,tb) in {'A':('2023-12-01','2024-11-30','2024-12-01','2025-11-30'),'B':('2024-12-01','2025-11-30','2025-12-01','2026-11-30')}.items():
    cl=clusters(a,b); W=LR.loc[:'2026-12-22']
    ex=W.sub(W.mean(axis=1),axis=0)
    e20=ex.rolling(20).sum(); e5=ex.rolling(5).sum()
    fw=ex[::-1].rolling(20).sum()[::-1].shift(-1)
    days=[d for d in W.index if ta<=d<=tb][::5]
    rows=[]
    for d in days:
        g=[]
        for l,mem in cl.groupby(cl):
            m=[c for c in mem.index if c in W.columns]
            h=e20.loc[d,m].mean(); s=e5.loc[d,m].mean(); br=(e5.loc[d,m]>0).mean(); f=fw.loc[d,m].mean()
            if np.isnan(f): continue
            g.append((l,h,s,br,f))
        g=pd.DataFrame(g,columns=['l','h','s','b','f'])
        if len(g)<9: continue
        low=g[g.h<=g.h.median()]; hi=g[g.h>g.h.median()]
        def spread(x,col):
            q=pd.qcut(x[col].rank(method='first'),3,labels=False); return (x[q==2].f.mean()-x[q==0].f.mean())*100
        rows.append(dict(d=d,low_s=spread(low,'s'),low_b=spread(low,'b'),hi_s=spread(hi,'s'),n=len(g)))
    T=pd.DataFrame(rows)
    out[nm]=dict(weeks=len(T),clusters=int(cl.nunique()),stocks=len(cl),low_s=round(T.low_s.mean(),2),low_s_pos=round((T.low_s>0).mean()*100),low_b=round(T.low_b.mean(),2),hi_s=round(T.hi_s.mean(),2))
print(json.dumps(out,ensure_ascii=False,indent=0)); json.dump(out,open('/tmp/swell/res.json','w'),ensure_ascii=False)
