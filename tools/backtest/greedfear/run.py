import json, glob, numpy as np, pandas as pd
F=[]
for f in glob.glob('/tmp/nv/all/*.json'):
    R=[r for r in json.load(open(f)) if r[4] and r[0]<='2026-12-22']
    if len(R)<130: continue
    d=pd.DataFrame(R).iloc[:,[0,4,5]]; d.columns=['d','c','v']; lc=np.log(d.c.astype(float))
    lr=lc.diff(); sg=lr.rolling(20).std()
    x=(lc-lc.rolling(60).mean())/(sg*np.sqrt(20)); y=(lc-lc.shift(5))/(sg*np.sqrt(5))
    fwd=lc.shift(-5)-lc; val=(d.c*d.v).rolling(5).mean()/1e8
    F.append(pd.DataFrame(dict(d=d.d,code=f[-11:-5],x=x,y=y,fwd=fwd,r5=lc-lc.shift(5),vol=sg,lval=np.log(val.where(val>0)),c=d.c,val=val)))
X=pd.concat(F,ignore_index=True); X=X[(X.d>='2024-01-02')&(X.d<='2026-12-15')&(X.val>=10)&(X.c>=1000)].dropna()
X['ex']=X.fwd-X.groupby('d').fwd.transform('mean')
X['r']=np.hypot(X.x,X.y); X['rt']=X.groupby('d').r.transform(lambda s: pd.qcut(s.rank(method='first'),3,labels=False))
X['q']=np.select([(X.x<0)&(X.y>0),(X.x>=0)&(X.y>0),(X.x<0)&(X.y<=0),(X.x>=0)&(X.y<=0)],[2,1,3,4])
def res(g):
    A=np.c_[np.ones(len(g)),g.r5,g.vol,g.lval]; b=np.linalg.lstsq(A,g.ex,rcond=None)[0]; return g.ex-A@b
X['res']=X.groupby('d',group_keys=False).apply(res)
mid=sorted(X.d.unique())[len(X.d.unique())//2]
out={'rows':len(X),'mid':mid}
for col in ('ex','res'):
    for t,nm in ((2,'r상위'),(1,'r가운데'),(0,'r하위')):
        g=X[X.rt==t]
        def gap(h): 
            m=h.groupby('q')[col].mean()*100; return round(m.get(2,np.nan)-m.get(4,np.nan),2)
        m=g.groupby('q')[col].mean()*100
        out[f'{col}_{nm}']=dict(gap=gap(g),h1=gap(g[g.d<mid]),h2=gap(g[g.d>=mid]),q=m.round(2).to_dict(),n=g.groupby('q').size().to_dict())
print(json.dumps(out,ensure_ascii=False,indent=0)); json.dump(out,open('/tmp/gf/res.json','w'),ensure_ascii=False,default=str)
