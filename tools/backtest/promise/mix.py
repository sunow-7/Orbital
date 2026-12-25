# 43: 섞기와 시간. 원화 월말 기준. 인자: 자료 폴더 (야후 월봉 json y_*.json)
import json,sys,math,datetime as dt,numpy as np,pandas as pd
D=sys.argv[1]
def y(s,adj=False):
    r=json.load(open(f'{D}/y_{s}.json'))['chart']['result'][0]
    c=r['indicators']['adjclose'][0]['adjclose'] if adj else r['indicators']['quote'][0]['close']
    i=pd.to_datetime([t+r['meta']['gmtoffset']+43200 for t in r['timestamp']],unit='s').to_period('M')
    x=pd.Series(c,index=i,dtype=float).dropna(); return x[~x.index.duplicated(keep='last')]
fx=pd.read_csv(f'{D}/DEXKOUS.csv',index_col=0,parse_dates=True).iloc[:,0]; fx=pd.to_numeric(fx,errors='coerce').dropna()
fx=fx.groupby(fx.index.to_period('M')).last(); fy=y('KRW=X'); fx=fx.combine_first(fy)
ks=y('^KS11'); sp=y('^SP500TR')*fx; gd=y('GC=F')*fx; ie=y('IEF',True)*fx
P=pd.DataFrame({'ks':ks,'sp':sp,'gold':gd,'bond':ie}); P=P[P.index<='2026-11']
R=P.pct_change(fill_method=None)
def run(w,start):
    X=R[list(w)].loc[start:].dropna(); v=1.;h=dict(w);o=[1.]
    for m,r in X.iterrows():
        h={k:h[k]*(1+r[k]) for k in h}; v=sum(h.values()); o.append(v)
        if m.month==12: h={k:v*w[k] for k in w}
    return pd.Series(o,index=[X.index[0]-1]+list(X.index))
def show(n,s,cost=.003):
    lr=np.log(s).diff().dropna(); mu=lr.mean()*12; sg=lr.std()*12**.5; dd=(s/s.cummax()-1).min()
    o=[]
    for Y in(1,3,5,10):
        f=s.shift(-12*Y)/s-1-cost; f=f.dropna(); h=len(f)//2
        o.append(f'{Y}년 {100*(f>0).mean():.0f}% (앞 {100*(f[:h]>0).mean():.0f}/뒤 {100*(f[h:]>0).mean():.0f}, 최악 {100*f.min():.0f}%, 식 {50*(1+math.erf(mu*Y**.5/sg/2**.5)):.0f}%)')
    print(f'{n:12s} 연 {100*(math.exp(mu)-1):.1f}% 흔들림 {100*sg:.0f}% 낙폭 {100*dd:.0f}% |',' | '.join(o))
for st in('1997-01','2002-08'):
    print(st,'~',P.index[-1]); 
    print(' 상관 코스피-S&P(원화) %.2f, S&P(달러)'%R.loc[st:,'ks'].corr(R.loc[st:,'sp']), '%.2f'%ks.pct_change().loc[st:].corr(y('^SP500TR').pct_change().loc[st:]),'환율 %.2f'%ks.pct_change().loc[st:].corr(fx.pct_change().loc[st:]))
    show('코스피',run({'ks':1.},st)); show('S&P 원화',run({'sp':1.},st)); show('반반',run({'ks':.5,'sp':.5},st))
    if st>'2000': show('넷으로 나눔',run({'ks':.25,'sp':.25,'gold':.25,'bond':.25},st))
