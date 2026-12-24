import json,urllib.request as u,urllib.parse as q,os,numpy as np,pandas as pd
def y(s):
    p='/tmp/mkt/'+s.strip('^')+'.json'
    if not os.path.exists(p):
        r=u.urlopen(u.Request(f'https://query1.finance.yahoo.com/v8/finance/chart/{q.quote(s)}?period1=1009843200&period2=1798070400&interval=1d',headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read(); open(p,'wb').write(r)
    r=json.load(open(p))['chart']['result'][0]; g=r['meta'].get('gmtoffset',0)
    x=pd.Series(r['indicators']['quote'][0]['close'],index=(pd.to_datetime(r['timestamp'],unit='s')+pd.Timedelta(seconds=g)).normalize()).dropna(); return x[~x.index.duplicated(keep='last')]
k=y('^KS11'); a=lambda s:y(s).shift(1,freq='D').reindex(k.index,method='ffill')
vix,t10,t3,fx=a('^VIX'),a('^TNX'),a('^IRX'),a('KRW=X'); print('자료',k.index[0].date(),k.index[-1].date(),len(k),'하루 최대 변화',k.pct_change().abs().max())
m=lambda s,n:s.rolling(n).mean(); vol=k.pct_change().rolling(20).std()
fx2=y('KRW=X'); fxs=(fx2<m(fx2,200)).astype(float).where(m(fx2,200).notna()).shift(1,freq='D').reindex(k.index,method='ffill')
S={'1 코스피>200일선':k>m(k,200),'2 코스피>20일선':k>m(k,20),'3 50일선>200일선':m(k,50)>m(k,200),'4 12개월 수익>0':k>k.shift(250),'5 VIX<20':vix<20,'6 미국 10년>3개월':t10>t3,'7 원달러<200일선':fxs==1,'8 흔들림<1년 가운데':vol<vol.rolling(250).median()}
r=k.pct_change(); st=pd.Timestamp('2004-12-15'); r=r[st:]; mid=pd.Timestamp('2015-12-15'); f60=k.shift(-60)/k-1
def stat(x):
    e=(1+x).cumprod(); yrs=len(x)/247; c=e.iloc[-1]**(1/yrs)-1; return c*100,(e/e.cummax()-1).min()*100,c/(x.std()*247**.5),e.iloc[-1]
H=stat(r);H1=stat(r[:mid]);H2=stat(r[mid:]); print('들고 있기 연%.1f 낙폭%.0f 비율%.2f 배수%.1f 앞%.2f 뒤%.2f'%(*H,H1[2],H2[2]))
# 하락장: 고점 대비 -20%
kk=k[st:]; bears=[]; pk=kk.iloc[0];pd0=kk.index[0];inb=False
for d,v in kk.items():
    if not inb:
        if v>pk: pk,pd0=v,d
        elif v<pk*.8: inb=True; lo,ld=v,d
    else:
        if v<lo: lo,ld=v,d
        if v>lo*1.2 : bears.append((pd0,ld)); inb=False; pk,pd0=v,d
if inb: bears.append((pd0,ld))
print('하락장',[(a.date().isoformat(),b.date().isoformat(),round((k[b]/k[a]-1)*100)) for a,b in bears])
out={}
for n,s in S.items():
    s=s.reindex(r.index).astype(float); pos=s.shift(2).fillna(1); sw=pos.diff().abs().fillna(0); x=pos*r-sw*.0015
    T=stat(x);A=stat(x[:mid]);B=stat(x[mid:]); f=f60.reindex(r.index); ok=T[1]>=H[1]*2/3 and T[0]>=H[0]-1 and A[2]>H1[2] and B[2]>H2[2]
    ev=[]
    for a_,b_ in bears:
        z=s[a_:]; off=z[z==0]; o=off.index[0] if len(off) else None; w=s[b_:]; on=w[w==1]; i=on.index[0] if len(on) else None
        ev.append((round((k[o]/k[a_]-1)*100) if o is not None and o<=b_ else None, round((k[i]/k[b_]-1)*100) if i is not None else None))
    print(n,'통과' if ok else '탈락','연%.1f 낙폭%.0f 비율%.2f 배수%.1f 앞%.2f 뒤%.2f'%(*T,A[2],B[2]),'켜짐%.0f%% 바꿈%d'%(pos.mean()*100,sw.sum()),'60일뒤 켜짐%.1f 꺼짐%.1f'%(f[s==1].mean()*100,f[s==0].mean()*100),'꺼짐/켜짐 시점',ev,'지금','켜짐' if s.iloc[-1] else '꺼짐')
    out[n]=dict(pass_=bool(ok),cagr=T[0],mdd=T[1],ratio=T[2],mult=T[3],sw=int(sw.sum()),ev=ev,now=bool(s.iloc[-1]))
json.dump(out,open('res.json','w'),ensure_ascii=False)
