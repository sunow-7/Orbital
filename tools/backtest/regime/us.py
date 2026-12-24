import json,urllib.request as u,urllib.parse as q,os,time,numpy as np,pandas as pd
def y(s,p1=-1325635200):
    p='/tmp/mkt/L'+s.strip('^')+'.json'
    if not os.path.exists(p):
        r=u.urlopen(u.Request(f'https://query1.finance.yahoo.com/v8/finance/chart/{q.quote(s)}?period1={p1}&period2=1798070400&interval=1d',headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read(); open(p,'wb').write(r)
    r=json.load(open(p))['chart']['result'][0]; g=r['meta'].get('gmtoffset',0)
    x=pd.Series(r['indicators']['quote'][0]['close'],index=(pd.to_datetime(np.array(r['timestamp'],dtype='int64'),unit='s')+pd.Timedelta(seconds=g)).normalize(),dtype=float).dropna(); return x[~x.index.duplicated(keep='last')]
m=lambda s,n:s.rolling(n).mean()
def sig(k):
    vol=k.pct_change().rolling(20).std()
    return {'코스피' if 0 else '200일선':(k>m(k,200)).where(m(k,200).notna()),'20일선':(k>m(k,20)).where(m(k,20).notna()),'골든크로스':(m(k,50)>m(k,200)).where(m(k,200).notna()),'12개월 수익>0':(k>k.shift(250)).where(k.shift(250).notna()),'흔들림<1년 가운데':(vol<vol.rolling(250).median()).where(vol.rolling(250).median().notna())}
def stat(x,n):
    e=(1+x).cumprod(); c=e.iloc[-1]**(n/len(x))-1; return c*100,(e/e.cummax()-1).min()*100,c/(x.std()*n**.5),e.iloc[-1]
def bears(kk):
    L=[];pk=kk.iloc[0];pd0=kk.index[0];inb=False
    for d,v in kk.items():
        if not inb:
            if v>pk: pk,pd0=v,d
            elif v<pk*.8: inb=True;lo,ld=v,d
        elif v<lo: lo,ld=v,d
        elif v>lo*1.2: L.append((pd0,ld));inb=False;pk,pd0=v,d
    if inb:L.append((pd0,ld))
    return L
def test(tag,k,S,st,tr=None,cash=None,n=252):
    out={}; px=(tr if tr is not None else k)
    for nm,s in S.items():
        s=s.reindex(k.index).dropna().astype(float); s=s[pd.Timestamp(st):]; r=px.pct_change().reindex(s.index).fillna(0); mid=s.index[len(s)//2]
        pos=s.shift(2).fillna(1); sw=pos.diff().abs().fillna(0); cs=(cash.reindex(s.index,method='ffill')/100/n if cash is not None else 0); x=pos*r+(1-pos)*cs-sw*.0015
        H=stat(r,n);T=stat(x,n);h1,h2=stat(r[:mid],n)[2],stat(r[mid:],n)[2];a,b=stat(x[:mid],n)[2],stat(x[mid:],n)[2]
        c=[T[1]>=H[1]*2/3,T[0]>=H[0]-1,a>h1,b>h2]; f=(k.shift(-60)/k-1).reindex(s.index); ev=[]
        for p,q_ in bears(k[s.index[0]:]):
            o=s[p:];o=o[o==0]; w=s[q_:];w=w[w==1]; ev.append((p.date().isoformat(),round((k[q_]/k[p]-1)*100),round((k[o.index[0]]/k[p]-1)*100) if len(o) and o.index[0]<=q_ else None,round((k[w.index[0]]/k[q_]-1)*100) if len(w) else None))
        off=[e[2] for e in ev if e[2] is not None]; on=[e[3] for e in ev if e[3] is not None]
        print(tag,nm,'통과' if all(c) else '탈락',[int(z) for z in c],s.index[0].date(),'| 들고 연%.1f 낙폭%.0f 비율%.2f(앞%.2f 뒤%.2f) | 신호 연%.1f 낙폭%.0f 비율%.2f(앞%.2f 뒤%.2f) 바꿈%d 켜짐%.0f%% 60일뒤 %.1f/%.1f'%(*H[:3],h1,h2,*T[:3],a,b,sw.sum(),pos.mean()*100,f[s==1].mean()*100,f[s==0].mean()*100),'하락장%d 못꺼짐%d 꺼짐중앙%s 켜짐중앙%s'%(len(ev),len(ev)-len(off),np.median(off) if off else None,np.median(on) if on else None),'지금',int(s.iloc[-1]))
        out[nm]=dict(ok=all(c),hold=H,sig=T,sw=int(sw.sum()),ev=ev,now=int(s.iloc[-1]))
    return out
sp=y('^GSPC');tr=y('^SP500TR',0);vix=y('^VIX',0);t10=y('^TNX');t3=y('^IRX'); print('자료',sp.index[0].date(),sp.index[-1].date(),'금리',t10.index[0].date(),t3.index[0].date(),'최대변화',sp.pct_change().abs().max().round(3),'지금',sp.iloc[-1].round(),'고점비',(sp.iloc[-1]/sp.max()-1).round(3))
S=sig(sp); S['VIX<20']=(vix<20).reindex(sp['1990':].index).where(vix.reindex(sp['1990':].index).notna()); z=pd.concat([t10,t3],axis=1).ffill().dropna(); S['10년>3개월 금리']=(z.iloc[:,0]>z.iloc[:,1])
S['VIX<20']=S['VIX<20']['1991':]
A=test('①',sp,S,'1962-12-15'); print('하락장',[e[:2] for e in A['200일선']['ev']]); print('200일선',[e[2:] for e in A['200일선']['ev']]); print('금리차',[e[2:] for e in A['10년>3개월 금리']['ev']])
B=test('②',sp,S,'1990-01-02',tr=tr.reindex(sp.index),cash=t3)
ks=y('^KS11',1009843200); us={n:s.dropna().astype(float).shift(1,freq='D').reindex(ks.index,method='ffill') for n,s in sig(sp).items() if n[:3]!='흔들림'}
C=test('③',ks,us,'2004-12-15',n=247)
json.dump(dict(us=A,us_tr=B,kospi=C),open('res30.json','w'),ensure_ascii=False,default=lambda o:o.item())
