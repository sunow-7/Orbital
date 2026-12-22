import json, numpy as np, pandas as pd
exec(open('/tmp/bub/bub.py').read().split("out={}")[0])
rows=[]
for _,x in X.iterrows():
    y=x.y; s=x.s; f=NI[s].get(y-1,{}); m=f'{y}-04'
    sh=f.get('OrdinarySharesNumber',np.nan)*np.prod([q for t,q in spl[s] if t>f'{y-1}-12'] or [1]); cap=R0.at[m,s]*sh
    i=P.index.get_loc(m); vol=np.log(P[s].iloc[i-12:i+1]).diff().std()
    rows.append(dict(size=np.log(cap),bp=f.get('StockholdersEquity',np.nan)/cap,ep=f.get('NetIncome',np.nan)/cap,vol=vol))
X=pd.concat([X.reset_index(drop=True),pd.DataFrame(rows)],axis=1).dropna(subset=['B','pr','size','bp','ep','vol','fwd'])
F=['B','pr','bp','ep','size','vol']; out={}
for y,h in X.groupby('y'):
    K=np.c_[np.ones(len(h)),np.column_stack([h[c].rank(pct=True)-.5 for c in F])]
    b=np.linalg.lstsq(K,h.fwd.values,rcond=None)[0]; e=h.fwd.values-K@b; se=np.sqrt(np.diag(np.linalg.inv(K.T@K))*e.var())
    b0=np.linalg.lstsq(K[:,:2],h.fwd.values,rcond=None)[0]
    out[int(y)]=dict(n=len(h),B=round(b[1]*100,1),B_t=round(b[1]/se[1],2),B_alone=round(b0[1]*100,1),**{c:round(b[i+1]*100,1) for i,c in enumerate(F) if c!='B'})
print(json.dumps(out,ensure_ascii=False,indent=0)); json.dump(out,open('/tmp/fac/bub.json','w'),ensure_ascii=False)
