# 35번째: 나쁜 것 빼기 + 경기선행지수. 먼저 badout/hits.mjs 를 돌려야 함
import json,os,numpy as np,pandas as pd,itertools
snap=json.loads(json.load(open('/tmp/stk/kv.json'))['stk:snap'])['s']; CL=json.load(open('/tmp/mkt/cli_on.json'))
Z='/tmp/ylong/panel.pkl'
if not os.path.exists(Z):
    C={};V={}
    for c in snap:
        p=f'/tmp/ylong/d/{c}.json'
        if not os.path.exists(p): continue
        r=json.load(open(p))
        if len(r)<320: continue
        i=pd.to_datetime([x[0] for x in r]); C[c]=pd.Series([x[4] for x in r],i,dtype=float).groupby(level=0).last(); V[c]=pd.Series([x[4]*x[5]/1e8 for x in r],i,dtype=float).groupby(level=0).last()
    pd.to_pickle((pd.DataFrame(C).sort_index(),pd.DataFrame(V).sort_index()),Z)
C,V=pd.read_pickle(Z); k=pd.Series({pd.Timestamp(d):v[1] for d,v in CL.items()}); on=pd.Series({pd.Timestamp(d):v[0] for d,v in CL.items()})
from importlib import util
kk=json.load(open('/tmp/mkt/KS11.json'))['chart']['result'][0]; ks=pd.Series(kk['indicators']['quote'][0]['close'],index=(pd.to_datetime(kk['timestamp'],unit='s')+pd.Timedelta(hours=9)).normalize()).dropna(); ks=ks[~ks.index.duplicated()]
D=ks.index[(ks.index>='2006-06-01')&(ks.index<='2026-12-22')]; raw=C.reindex(D); live=raw.notna(); F=raw.ffill(); r=F.pct_change(fill_method=None); bad=(r.abs()>.35); print('종목',F.shape,'고친 날',int(bad.sum().sum())); r=r.mask(bad,0)
P=(1+r.fillna(0)).cumprod().where(F.notna()); V=V.reindex(D).fillna(0); sh=pd.Series({c:snap[c][3]/snap[c][0] for c in F})
cap=F*sh; v20=V.rolling(20).mean(); n=P.notna().cumsum()
X={'흔들림':r.rolling(240).std(),'추세12달':P.shift(20)/P.shift(240)-1,'고점근처':P/P.rolling(240).max(),'3년수익':P/P.shift(720)-1,'1달수익':P/P.shift(20)-1,'거래증가':V.rolling(60).mean()/V.rolling(240).mean(),'200일선높이':P/P.rolling(200).mean()-1,'복권':r.rolling(20).max()}
H=240; fw=P.shift(-H)/P-1-.003; kf=ks.reindex(D).shift(-H)/ks.reindex(D)-1
ms=[d for i,d in enumerate(D) if i and d.month!=D[i-1].month and d>=pd.Timestamp('2007-01-01') and i+H<len(D)]
elig={d:(v20.loc[d]>=10)&(F.loc[d]>=1000)&live.loc[d]&(n.loc[d]>=241) for d in ms}

J=json.load(open('/tmp/sec/hits34.json')); cd=J['cd']; kd=pd.to_datetime(J['kd'])
al=[d for i,d in enumerate(D) if i and d.month!=D[i-1].month and d>=pd.Timestamp('2007-01-01')]; bad={};cut=[]
for d in al:
    e=(v20.loc[d]>=10)&(F.loc[d]>=1000)&live.loc[d]&(n.loc[d]>=241); q=lambda x,s:(x.loc[d].where(e)*s).rank(pct=True)
    s,t,m=q(X['흔들림'],1),q(X['3년수익'],-1),q(X['추세12달'],-1); b=(s>=.7)|(t>=.7)|(m>=.7); bad[d]=(b|~e).to_dict(); 
    if (d.month==1 and d.year>=2010) or d==al[-1]: cut.append((str(d.date()),int(e.sum()),round(X['흔들림'].loc[d][e].quantile(.7)*100,2),round(X['3년수익'].loc[d][e].quantile(.3)*100),round(X['추세12달'].loc[d][e].quantile(.3)*100)))
fwd=fw; pos={d:i for i,d in enumerate(D)}; sm=pd.Series(al); res=[]

import time; t0=time.time(); Pv=P.ffill().reindex(columns=cd).reindex(kd).ffill().values; T=len(kd); H=240
ON=on.reindex(kd).values.astype(int); K=k.reindex(kd).ffill().values; Z=sm.values; mi=np.searchsorted(Z,kd.values,side='right')-1
off=np.zeros(T,int); nx=T-1
for d in range(T-1,-1,-1):
    off[d]=nx
    if not ON[d]: nx=d
hit=[]
for h_ in J['hit']:
    o=[]
    for d,h in enumerate(h_):
        b=bad[Z[mi[d]]] if h and mi[d]>=0 else {}
        o.append([x[0] for x in sorted(h,key=lambda x:-x[1]) if not b.get(cd[x[0]],True)][:10])
    hit.append(o)
mid=int(np.searchsorted(kd.values,np.datetime64('2017-01-01')))
def st(E):
    E=np.array(E); r=E[:,1]; f=E[:,0]<mid; g=lambda m:(round(r[m].mean()*100,1),round((r[m]>0).mean()*100,1)); al_=np.ones(len(r),bool); return dict(n=len(r),all=g(al_),a=g(f),b=g(~f),x=round((r-E[:,2]).mean()*100,1))
def money(h,mode,rng):
    cash=1.;pos=[];pk=1.;dd=0.;e=1.;inv=0
    for d in range(T):
        if pos:
            q=[]
            for p in pos:
                if d>=p[3]: cash+=p[1]*(Pv[d,p[0]]/p[2]-.003)
                else: q.append(p)
            pos=q
        if pos: ix_=[p[0] for p in pos]; v_=float(np.dot([p[1]/p[2] for p in pos],Pv[d,ix_])); e=cash+v_
        else: e=cash
        if h[d] and (mode=='가' or ON[d]) and cash>e*.01:
            have={p[0] for p in pos}; L=list(h[d]); rng.shuffle(L)
            for s in L:
                if s in have: continue
                am=min(e*.05,cash)
                if am<e*.01: break
                x=Pv[d,s]
                if not x>0: continue
                cash-=am; pos.append((s,am,x,min(d+H,off[d]+1) if mode=='다' else d+H))
        if e>pk: pk=e
        dd=min(dd,e/pk-1); inv+=1-cash/e
    return e,dd,inv/T
out=[];AL=[]
for k_,nm_ in enumerate(J['nm']):
    E,G=[],[]
    for d in range(T-H):
        for s in hit[k_][d]:
            x0=Pv[d,s]
            if not x0>0: continue
            r_=Pv[d+H,s]/x0-1.003
            if r_!=r_: continue
            E.append((d,r_,K[d+H]/K[d]-1))
            if ON[d]: z=min(d+H,off[d]+1); G.append((d,Pv[z,s]/x0-1.003,K[z]/K[d]-1))
    A=st(E);B=st([x for x in E if ON[x[0]]]);C=st([x for x in E if not ON[x[0]]]);G=st(G); M={}
    for m_ in '가나다':
        z=np.array([money(hit[k_],m_,np.random.default_rng(i)) for i in range(20)]); M[m_]=dict(bal=round(float(np.median(z[:,0])),2),lo=round(float(z[:,0].min()),2),hi=round(float(z[:,0].max()),2),mdd=round(float(np.median(z[:,1]))*100),inv=round(float(z[:,2].mean())*100))
    ok=lambda q,m_:all(q[j][i]>A[j][i] for j in 'ab' for i in (0,1)) and M[m_]['bal']>=M['가']['bal'] and M[m_]['mdd']>M['가']['mdd']
    print('\n'+nm_,'나',ok(B,'나'),'다',ok(G,'다')); [print('  ',n_,q) for n_,q in (('가',A),('나',B),('꺼진 날',C),('다',G))]; print('  ',M); AL.append(np.array(E)); out.append(dict(nm=nm_,always=A,on=B,off=C,exit=G,money=M,ok_b=ok(B,'나'),ok_c=ok(G,'다')))
def diff(s): return np.mean([E[s[E[:,0].astype(int)]==1,1].mean()-E[:,1].mean() for E in AL])
L=T-H; s0=ON[:L]; b0=diff(s0); sh=np.array([diff(np.roll(s0,j)) for j in range(250,L-250,15)]); p=float((sh>=b0).mean()); print('\n차이 %.1f%%p 운 확률 %.3f (%d)'%(b0*100,p,len(sh)))
rr=np.r_[0,K[1:]/K[:-1]-1]; ps=np.r_[1,1,ON[:-2]]; q=np.cumprod(1+ps*rr-np.abs(np.diff(ps,prepend=ps[0]))*.0015); m=lambda e:(e/np.maximum.accumulate(e)-1).min(); print('코스피 들고 %.2f %.0f | 켜졌을 때만 %.2f %.0f'%(K[-1]/K[0],m(K)*100,q[-1],m(q)*100)); nk=[s_ for s_ in range(T-H)]; f=K[H:]/K[:-H]-1; print('코스피 1년 뒤: 켜진 날 %.1f 꺼진 날 %.1f'%(f[s0==1].mean()*100,f[s0==0].mean()*100))
json.dump(dict(sets=out,luck=p,diff=b0,ks=[K[-1]/K[0],m(K),q[-1],m(q)]),open('/home/user/orbital/tools/backtest/badcli/res35.json','w'),ensure_ascii=False,default=float); print(round(time.time()-t0),'초')

# 덤(결과를 본 뒤 붙임): 「꺼지면 팔기」의 1억이 운으로도 나오나 — 신호를 시간에서 밀어 같은 계산
s_on=ON.copy(); s_off=off.copy(); S0=[(x['money']['다']['bal'],x['money']['다']['mdd']) for x in out]; g0=np.mean([np.log(b) for b,_ in S0]); d0=np.mean([q for _,q in S0]); G_=[]
for j in range(250,T-250,60):
    ON=np.roll(s_on,j); nx=T-1; off=np.zeros(T,int)
    for d in range(T-1,-1,-1):
        off[d]=nx
        if not ON[d]: nx=d
    z=[np.median([money(h,'다',np.random.default_rng(i)) for i in range(3)],axis=0) for h in hit]; G_.append((np.mean([np.log(x[0]) for x in z]),np.mean([x[1] for x in z])*100))
G_=np.array(G_); lk=[float((G_[:,0]>=g0).mean()),float((G_[:,1]>=d0).mean())]; print('꺼지면 팔기 운 확률: 잔고 %.3f 낙폭 %.3f (%d번), 밀었을 때 잔고 가운데 %.2f'%(*lk,len(G_),np.exp(np.median(G_[:,0]))))
R_=json.load(open('/home/user/orbital/tools/backtest/badcli/res35.json')); R_['exit_luck']=lk; json.dump(R_,open('/home/user/orbital/tools/backtest/badcli/res35.json','w'),ensure_ascii=False)
