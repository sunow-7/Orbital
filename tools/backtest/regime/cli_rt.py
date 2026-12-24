# F 경기선행지수: 나중에 고친 값 vs 그때 발표된 값
import os
s=open(os.path.dirname(os.path.abspath(__file__))+'/lead.py').read().split("res={}")[0]; exec(s)
d=pd.read_csv('/tmp/mkt/oecd/cli.csv'); d=d[d.OBS_VALUE.notna()&(d.UNIT_MEASURE=='IX')]; d['E']=d.EDITION.astype(str); V={};lag=[];agree=[]
rev=mon('cli'); 
for e,g in d.groupby('E'):
    g=g.sort_values('TIME_PERIOD').drop_duplicates('TIME_PERIOD',keep='last').set_index('TIME_PERIOD').OBS_VALUE
    if len(g)<4: continue
    p=pd.Period(e[:4]+'-'+e[4:],'M'); l=pd.Period(g.index[-1],'M'); lag.append((p-l).n); V[p.to_timestamp()+pd.Timedelta(days=14)]=float(g.iloc[-1]>g.iloc[-4])
    if l in rev.index: agree.append((g.iloc[-1]>g.iloc[-4])==(rev[l]>rev[l-3]))
print('판',len(V),'늦은 달',pd.Series(lag).value_counts().to_dict(),'방향이 지금 값과 같은 비율',round(np.mean(agree),3))
rt=know(pd.Series(V)); st=pd.Timestamp('2007-01-15'); out={}
for n,v in {'200일선':T,'고친 값':S['F 경기선행'].ffill(),'그때 값':rt.ffill(),'그때 값+200일선 반반':(rt.ffill()+T)/2}.items():
    q=run(v,st); out[n]={k:q[k] for k in ('H','Z','mo','mn','sw','off','on','now')}; print(n,'들고 연%.1f 낙폭%.0f (%.2f,%.2f)'%(*q['H'][:2],*q['h']),'| 연%.1f 낙폭%.0f (%.2f,%.2f) 꺼짐%.0f 켜짐%.0f 바꿈%d 켜짐%.0f%% 60일뒤 %.1f/%.1f 지금%s'%(*q['Z'][:2],*q['z'],q['mo'],q['mn'],q['sw'],q['up'],q['f1'],q['f0'],q['now']),[round(i) for i in q['off']],[round(i) if i==i else None for i in q['on']])
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/res31_cli.json','w'),ensure_ascii=False,default=float)
# 운 확인: 신호를 통째로 시간에서 밀어 놓기 (250일 이상, 20일 간격)
def luck(v,st):
    s=v[st:].values; r=ks.pct_change().reindex(ix[ix>=st]).fillna(0).values
    def f(a): p=np.r_[1,1,a[:-2]]; x=p*r-np.abs(np.diff(p,prepend=p[0]))*.0015; e=np.cumprod(1+x); return e[-1]**(N/len(x))-1,x.mean()/x.std(),(e/np.maximum.accumulate(e)-1).min()
    b=f(s); L=np.array([f(np.roll(s,k)) for k in range(250,len(s)-250,20)]); return len(L),[round(float((L[:,i]>=b[i]).mean()),3) for i in range(3)]
print('운 확률(연수익, 비율, 낙폭) 경기선행 그때 값',luck(rt.ffill(),st),'구리',luck(S['B 구리'].ffill(),st0),'반도체',luck(S['A 반도체'].ffill(),st0),'200일선',luck(T,st0),'쏠림',luck(S['D 쏠림'].ffill(),pd.Timestamp('2017-11-01')))
print('그때 값 마지막 6개',list(V.items())[-6:]); z=d[d.E=='202612'].sort_values('TIME_PERIOD').OBS_VALUE.tail(5).tolist(); print(z)
c=rt[st:].ffill(); ch=c[c!=c.shift()]; print([(i.date().isoformat(),int(v)) for i,v in ch.items()][-8:])
