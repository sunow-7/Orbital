import json,glob,os,re,warnings,numpy as np,pandas as pd
warnings.simplefilter('ignore');W='/tmp/w/';K={}
S0=[os.path.basename(f)[:-5] for f in glob.glob(W+'dc/*.json')]
for c in S0:
    r=json.load(open(W+f'px/{c}.json'))
    if len(r)>60:a=np.array(r,float);K[c]=pd.DataFrame({'p':a[:,1],'v':a[:,1]*a[:,2]/1e8},index=a[:,0].astype(int)).groupby(level=0).last()
# 견줄 평균은 주가를 받은 700종목 전체
for f in glob.glob(W+'px/*.json'):
    c=os.path.basename(f)[:-5]
    if c in K:continue
    r=json.load(open(f))
    if len(r)>60:a=np.array(r,float);K[c]=pd.DataFrame({'p':a[:,1],'v':a[:,1]*a[:,2]/1e8},index=a[:,0].astype(int)).groupby(level=0).last()
U0=json.load(open(W+'uni.json'))['U']
F=pd.DataFrame({c:x.p for c,x in K.items()}).sort_index();V=pd.DataFrame({c:x.v for c,x in K.items()}).sort_index()
ok=F.notna().sum(axis=1)>F.shape[1]*.2;F,V=F[ok],V[ok];live=F.notna()
r=F.ffill().pct_change(fill_method=None);r=r.mask(r.abs()>.35,0);P=(1+r.fillna(0)).cumprod().where(F.ffill().notna())
E=((V.fillna(0).rolling(20).mean()>=5)&(F>=1000)&live).values;D=F.index.values;col={c:i for i,c in enumerate(F)};p=P.values
def fw(h):x=np.full_like(p,np.nan);x[:-h]=p[h:]/p[:-h]-1;return np.where(E,x,np.nan)
R={h:fw(h) for h in(60,240)};A={h:np.nanmean(x,1) for h,x in R.items()};M={h:np.nanmedian(x,1) for h,x in R.items()}
pre=np.full_like(p,np.nan);pre[61:]=p[60:-1]/p[:-61]-1
INST=re.compile(r'국민연금|자산운용|투자자문|투자신탁|은행|보험|생명|화재|증권|Capital|CAPITAL|Fund|FUND|Management|MANAGEMENT|Partners|Advis|펀드|사모|캐피탈|인베스트',re.I)
ev=[];st=dict(doc=0,maj=0,norow=0,err=0)
for c in S0:
    if c not in col:continue
    nm={n:(d,fl,t) for d,n,fl,t in json.load(open(W+f'ls/{c}.json'))}
    for n,d in json.load(open(W+f'dc/{c}.json')).items():
        st['doc']+=1
        if d.get('err'):st['err']+=1;continue
        if d['ms'] in('4','') and not re.search('주주',d['mt']):continue
        st['maj']+=1
        if not d['rows']:st['norow']+=1
        b=s=won=0
        for q in d['rows']:
            if '보통' not in q[2] and '주권' not in q[2]:continue
            if q[0].startswith('장내매수'):b+=abs(q[3]);won+=abs(q[3])*q[4]
            elif q[0].startswith('장내매도'):s+=abs(q[3])
        if b==s:continue
        dt,fl,_=nm[n];ev.append((c,dt,'buy' if b>s else 'sell',bool(INST.search(fl)),won/1e8,fl))
ev=pd.DataFrame(ev,columns='c dt k inst won fl'.split()).sort_values('dt');print(st,'종목',len(S0),ev.groupby(['k','inst']).size().to_dict())
def nw(x,L=12):
    e=x-x.mean();s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,min(L,len(e)-1)+1));return x.mean()/np.sqrt(max(s,1e-12)/len(e))
def pick(q,gap=60,flt=None):
    O=[];last={}
    for x in q.itertuples():
        i=np.searchsorted(D,pd.Timestamp(x.dt).toordinal()-719163,side='right')
        if i>=len(D):continue
        j=col[x.c]
        if x.c in last and i-last[x.c]<gap:continue
        if not E[i,j]:continue
        if flt is not None and not flt(x,i,j):continue
        last[x.c]=i;O.append((x.c,i,pd.Timestamp(int(D[i]),unit='D'),pre[i,j],*[R[h][i,j] for h in R],*[R[h][i,j]-A[h][i] for h in R],*[R[h][i,j]-M[h][i] for h in R]))
    O=pd.DataFrame(O,columns='c i d pre r60 r240 a60 a240 m60 m240'.split());O['y']=O.d.dt.year;return O[(O.y>=2014)&(O.y<=2025)]
def stat(n,O,tc):
    q=O[O.a240.notna()]
    if len(q)<30:print(n,len(q),'적음');return
    m=q.groupby(q.d.dt.to_period('M')).a240.mean().values;m6=O[O.a60.notna()];m6=m6.groupby(m6.d.dt.to_period('M')).a60.mean().values
    a,b=q[q.y<=2019].a240,q[q.y>2019].a240;z=np.sort(q.a240.values);k=max(1,len(z)//100)
    s=dict(n=len(q),종목=int(q.c.nunique()),실제수익=q.r240.mean()*100,실제중앙=q.r240.median()*100,오른비율=(q.r240>0).mean()*100,a60=O.a60.mean()*100,t60=nw(m6),a240=q.a240.mean()*100,t=nw(m),찾기=a.mean()*100,확인=b.mean()*100,중앙=q.m240.median()*100,이긴비율=(q.m240>0).mean()*100,위1퍼뺌=z[:-k].mean()*100,앞60일=q.pre.mean()*100)
    g=np.sign(s['a240']);s['통과']=bool(g*s['찾기']>0 and g*s['확인']>0 and g*s['t']>=tc and g*s['중앙']>0)
    print(n,{k:(round(float(v),1) if isinstance(v,(float,np.floating)) else v) for k,v in s.items()});return s
B=ev[(ev.k=='buy')&~ev.inst];S={}
S['대주주 매수(주 시험)']=stat('대주주 매수(주 시험)',pick(B),2.0)
S['1억 이상']=stat('1억 이상',pick(B,flt=lambda x,i,j:x.won>=1),2.6)
S['내린 뒤 산 것']=stat('내린 뒤 산 것',pick(B,flt=lambda x,i,j:pre[i,j]<0),2.6)
X={c:np.sort([np.searchsorted(D,pd.Timestamp(t).toordinal()-719163,side='right') for t in g.dt]) for c,g in B.groupby('c')}
S['60일에 3번 이상']=stat('60일에 3번 이상',pick(B,flt=lambda x,i,j:((X[x.c]<=i)&(X[x.c]>i-60)).sum()>=3),2.6)
for mk in('KOSPI','KOSDAQ'):S[mk]=stat(mk,pick(B[B.c.map(lambda c:U0[c][1])==mk]),2.6)
S['대주주 매도']=stat('대주주 매도',pick(ev[(ev.k=='sell')&~ev.inst]),2.6)
S['(참고) 기관 매수']=stat('(참고) 기관 매수',pick(ev[(ev.k=='buy')&ev.inst]),2.6)
q=np.isfinite(R[240])&((pd.to_datetime(D,unit='D').year.values[:,None]>=2014)&(pd.to_datetime(D,unit='D').year.values[:,None]<=2025))
print('아무 종목이나:평균',round(R[240][q].mean()*100,1),'중앙',round(np.median(R[240][q])*100,1),'오른비율',round((R[240][q]>0).mean()*100,1))
O=pick(B);print(O.groupby('y').a240.agg(['size','mean','median']).mul([1,100,100]).round(1).to_string())
json.dump(S,open(os.path.dirname(os.path.abspath(__file__))+'/res37.json','w'),ensure_ascii=False,indent=1)
