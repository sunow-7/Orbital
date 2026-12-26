import sys;sys.path.insert(0,'/home/user/orbital/tools/backtest/newstype')
from run import *
g=np.random.default_rng(1)
N=[r for f in('news49.json','news51.json') for r in json.load(open(HERE+'/'+f)) if r['칸']!='아직']
def ex(J,t,n):
    if t+n>=T:return np.nan
    return np.nanmean([A[t+n,j]/A[t,j]-1 for j in J])-(K[t+n]/K[t]-1)
for ty in('휴전·화해','전쟁','큰 계약','정책·지원금','유력 인물','신기술','질병·날씨','공급부족','통제·규제'):
    L=[(int(np.searchsorted(D,pd.Timestamp(r['날']))),[col[c] for c in r['종목']]) for r in N if r['종류']==ty];o=ty
    for n in(5,20,60):
        a=np.array([ex(J,t,n) for t,J in L]);a=a[~np.isnan(a)]
        b=[];c=[]
        for t,J in L:
            for s in g.integers(300,T-61,100):b.append(ex(J,s,n))
            for s in g.integers(max(t-125,22),min(t+125,T-61),100) if t-125<T-61 else []:c.append(ex(J,s,n))
        b=np.array(b);c=np.array(c);b=b[~np.isnan(b)];c=c[~np.isnan(c)]
        o+=f' | {n}일 {int((a>0).sum())}/{len(a)}={100*(a>0).mean():.0f}% 아무날 {100*(b>0).mean():.0f} 그무렵 {100*(c>0).mean():.0f}'
    print(o)
