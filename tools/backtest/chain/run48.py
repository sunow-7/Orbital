# 48번째: 1차와 함께 이미 오른 2차. PX=px0 FROM=2006-01-01 TO=2015-01-01 python3 run48.py (안 본 기간) / 그냥 실행하면 2015~
from run import *
from multiprocessing import Pool
TO=np.searchsorted(D,pd.Timestamp(os.environ.get('TO','2100-01-01')));up=ok&(X>=.15);UP=[np.where(up[t])[0] for t in range(T)];NC={}
def ctrl(t,s,j,h):
    k=(t,s,h)
    if k not in NC:
        c=UP[t];c=c[(c!=s)&(c!=j)&~np.isnan(F[h][t,c])];o=c[np.argsort(abs(X[t,c]-X[t,s]))[:10]]
        NC[k]=F[h][t,o].mean() if len(o)>=5 else np.nan
    return NC[k]
def ev(mp):
    E={}
    for c in LK:
        j=mp[c]
        for t in EV[j]:
            if start<=t<TO:
                for s in sup(LK,c,t):
                    if up[t,s] and s!=j:E.setdefault((t,s),j)
    return E
def st(E,h):
    d=pd.DataFrame([(D[t],t,s,F[h][t,s],ctrl(t,s,j,h)) for (t,s),j in E.items()],columns=['d','i','s','f','b']).dropna()
    if len(d)<5:return dict(n=len(d)),d
    d['x']=d.f-d.b;g=d.groupby(d.d.dt.to_period('M')).x.mean();q=max(1,round(h/21));z=(g-g.mean()).values;n=len(z)
    v=(z@z)/n+2*sum((1-k/(q+1))*(z[k:]@z[:-k])/n for k in range(1,min(q,n-1)+1));y=np.sort(d.x)[:-max(1,int(len(d)*.01))]
    P=lambda v:round(float(v)*100,1)
    return dict(n=len(d),달=n,납품사=d.s.nunique(),차이=P(d.x.mean()),중앙=P(d.x.median()),t=round(float(g.mean()/np.sqrt(v/n)),1),상위1뺌=P(y.mean()),이김=P((d.x>0).mean()),수익=P(d.f.mean()),대조수익=P(d.b.mean()),실제오름=P((d.f>0).mean()),전체대비=P((d.f-BA[h][d.i]).mean())),d
ID={c:c for c in LK}
def fk(k):
    g=np.random.default_rng(4800+k);cs=list(LK);p=g.permutation(len(cs));r,_=st(ev({c:cs[p[i]] for i,c in enumerate(cs)}),60);return r.get('차이',np.nan),r['n']
if __name__=='__main__':
    E=ev(ID)
    out={f'{h}일':st(E,h)[0] for h in H}
    with Pool(4) as p:f=p.map(fk,range(1000),chunksize=25)
    a=np.array([x[0] for x in f]);a=a[~np.isnan(a)]
    out['가짜 5·50·95%']=[round(float(np.percentile(a,q)),1) for q in(5,50,95)];out['가짜 평균 건수']=round(float(np.mean([x[1] for x in f])));out['진짜가 이긴 비율']=float((out['60일']['차이']>a).mean())
    d=st(E,60)[1]
    if len(d)>5:out['해마다']={int(k):[len(v),round(float(v.mean())*100,1)] for k,v in d.groupby(d.d.dt.year).x}
    for k,v in out.items():print(k,v)
    json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+f"/res48_{os.environ.get('PX','px')}.json",'w'),ensure_ascii=False,indent=0)
