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
import time;t0=time.time()
M=[D.get_loc(d) for d in ms]; el=np.array([elig[d].values for d in ms]); fA=np.where(el,fw.values[M],np.nan); u=np.nanmean(fA,1); uw=np.nanmean(np.where(np.isnan(fA),np.nan,fA>0),1); kv=kf.values[M]
RK={f:pd.DataFrame(np.where(el,x.values[M],np.nan)).rank(axis=1,pct=True).values for f,x in X.items()}
fac=[(f,s) for f in X for s in (1,-1)]; cand=[(q,) for q in fac]+[(q,w) for q,w in itertools.combinations(fac,2) if q[0]!=w[0]]
def rows(c):
    z=sum(RK[f]*s for f,s in c); o=[]
    for i in range(len(ms)):
        y=z[i]; g=np.where(~np.isnan(y))[0]
        if len(g)<20: continue
        p=g[np.argsort(-y[g],kind='stable')[:20]]; q=fA[i,p]; o.append((ms[i],np.nanmean(q),np.nanmean(q>0),u[i],uw[i],kv[i]))
    return pd.DataFrame(o,columns=['d','r','w','ur','uw','k']).set_index('d')
def nw(x,L=12):
    x=x.values; e=x-x.mean(); s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,L+1)); return x.mean()/np.sqrt(max(s,1e-12)/len(e))
nm=lambda c:' + '.join(f+('↑' if s>0 else '↓') for f,s in c)
def st(q):
    x=q.r-q.ur; y=x.groupby(x.index.year).mean(); return dict(n=len(q),r=q.r.mean(),w=q.w.mean(),u=q.ur.mean(),uw=q.uw.mean(),k=q.k.mean(),yr=int((y>0).sum()),ny=len(y),t=nw(x))
A=[];R={}
print('대상 종목 수',{y:int(np.mean([elig[d].sum() for d in ms if d.year==y])) for y in range(2007,2026,3)})
for c in cand: R[c]=rows(c); A.append((c,st(R[c][:'2015-12'])))
ok=[a for a in A if a[1]['yr']>=7 and a[1]['w']>a[1]['uw'] and a[1]['r']>a[1]['u']]; ok.sort(key=lambda a:-a[1]['t']); print('후보',len(cand),'찾기 조건 넘음',len(ok)); pick=[];cnt={}
for c,s in ok:
    if any(cnt.get(f,0)>=2 for f in c): continue
    pick.append(c); [cnt.__setitem__(f,cnt.get(f,0)+1) for f in c]
    if len(pick)==5: break
fm=lambda s:'평균%.1f 승률%.0f | 전체 %.1f %.0f | 코스피 %.1f | %d/%d해 t%.2f'%(s['r']*100,s['w']*100,s['u']*100,s['uw']*100,s['k']*100,s['yr'],s['ny'],s['t'])

out=[]
for c in pick:
    x,y=st(R[c][:'2015-12']),st(R[c]['2017-01':]); q=R[c]['2017-01':]; o=q[on.reindex(q.index)==1]; h=q.drop(o.index); p=y['r']>y['u'] and y['w']>y['uw'] and y['yr']>=6 and y['t']>=2.33 and y['r']>y['k']
    print('\n'+nm(c),'통과' if p else '탈락','\n  찾기',fm(x),'\n  확인',fm(y),'\n  선행지수 켜짐 %.1f %.0f 꺼짐 %.1f %.0f'%(o.r.mean()*100,o.w.mean()*100,h.r.mean()*100,h.w.mean()*100)); out.append(dict(nm=nm(c),find=x,check=y,ok=bool(p)))
B=[st(R[c]['2017-01':]) for c in cand]; print('\n확인 기간 합격선 넘는 후보',[nm(c) for c,y in zip(cand,B) if y['t']>=2.33 and y['yr']>=6 and y['w']>y['uw'] and y['r']>y['k']])
S1=[(c,x,y) for (c,x),y in zip(A,B) if len(c)==1]
for c,x,y in S1: print('  %-10s 찾기 %+.1f%%p (%d해) t%.1f | 확인 %+.1f%%p (%d해) t%.1f'%(nm(c),(x['r']-x['u'])*100,x['yr'],x['t'],(y['r']-y['u'])*100,y['yr'],y['t']))
bad3=sorted(S1,key=lambda z:z[1]['t'])[:3]; print('뺄 것',[nm(z[0]) for z in bad3])
dr=np.zeros_like(el)
for c,_,_ in bad3: f,s=c[0]; dr|=(np.nan_to_num(RK[f]*s if s>0 else 1-RK[f],nan=0)>=.7)
def two(mask):
    g=np.where(mask&el,fA,np.nan); return pd.DataFrame(dict(r=np.nanmean(g,1),w=np.nanmean(np.where(np.isnan(g),np.nan,g>0),1),ur=u,uw=uw,k=kv),index=ms).dropna()
G={}
for n_,mk in (('남긴 것',~dr),('뺀 것',dr)):
    q=two(mk); G[n_]=[st(q[:'2015-12']),st(q['2017-01':])]; print(n_,'비율%.0f%%'%((mk&el).sum()/el.sum()*100),'\n  찾기',fm(G[n_][0]),'\n  확인',fm(G[n_][1])); z=q['2017-01':]; w=on.reindex(z.index)==1; print("   코스피 켜짐 %.1f 꺼짐 %.1f"%(z.k[w].mean()*100,z.k[~w].mean()*100)); y_=(z.r-z.k).groupby(z.index.year).mean(); print("   코스피보다 나은 해",int((y_>0).sum()),len(y_)); print('   선행지수 켜짐 %.1f %.0f | 꺼짐 %.1f %.0f'%(z.r[w].mean()*100,z.w[w].mean()*100,z.r[~w].mean()*100,z.w[~w].mean()*100))
json.dump(dict(pick=out,n=len(cand),n_ok=len(ok),single=[dict(nm=nm(c),find=x,check=y) for c,x,y in S1],drop=G,dropped=[nm(z[0]) for z in bad3]),open('/home/user/orbital/tools/backtest/longpick/res33fix.json','w'),ensure_ascii=False,default=float); print(round(time.time()-t0),'초')
