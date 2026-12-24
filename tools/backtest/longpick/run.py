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
X={'흔들림':r.rolling(240).std(),'추세12달':P.shift(20)/P.shift(240)-1,'고점근처':P/P.rolling(240).max(),'3년수익':P/P.shift(720)-1,'1달수익':P/P.shift(20)-1,'크기':cap,'회전율':V.rolling(60).mean()/cap,'거래증가':V.rolling(60).mean()/V.rolling(240).mean(),'200일선높이':P/P.rolling(200).mean()-1,'복권':r.rolling(20).max()}
H=240; fw=P.shift(-H)/P-1-.003; kf=ks.reindex(D).shift(-H)/ks.reindex(D)-1
ms=[d for i,d in enumerate(D) if i and d.month!=D[i-1].month and d>=pd.Timestamp('2007-01-01') and i+H<len(D)]
elig={d:(v20.loc[d]>=10)&(cap.loc[d]>=1000)&(F.loc[d]>=1000)&live.loc[d]&(n.loc[d]>=241) for d in ms}
rk={}
for f,x in X.items():
    for d in ms: rk[f,d]=x.loc[d].where(elig[d]).rank(pct=True)
fac=[(f,s) for f in X for s in (1,-1) if not(f=='크기' and s<0)]; cand=[(a,) for a in fac]+[(a,b) for a,b in itertools.combinations(fac,2) if a[0]!=b[0]]
def rows(c):
    o=[]
    for d in ms:
        z=sum(rk[f,d]*s for f,s in c).dropna()
        if len(z)<20: continue
        p=z.nlargest(20).index; g=fw.loc[d,p]; u=fw.loc[d][elig[d]]; o.append((d,g.mean(),(g>0).mean(),u.mean(),(u>0).mean(),kf[d]))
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
def sleeve(c,a='2017-01-01'):
    dr=[];i0=D.get_loc([d for d in ms if d>=pd.Timestamp(a)][0]); allm=[d for i,d in enumerate(D) if i and d.month!=D[i-1].month and d>=pd.Timestamp(a)]
    val=np.zeros((12,len(D)-i0)); 
    for j in range(12):
        e=1/12; i=i0; val[j,:]=e
        for t,d in list(enumerate(allm))[j::12]:
            a_=D.get_loc(d); nx=t+12; b=D.get_loc(allm[nx]) if nx<len(allm) else len(D)-1
            el=(v20.loc[d]>=10)&(cap.loc[d]>=1000)&(F.loc[d]>=1000)&live.loc[d]&(n.loc[d]>=241); z=sum(X[f].loc[d].where(el).rank(pct=True)*s for f,s in c).dropna(); p=z.nlargest(20).index
            seg=(P.loc[D[a_:b+1],p]/P.loc[d,p]).mean(axis=1).values*e; val[j,a_-i0:b-i0+1]=seg; e=seg[-1]*.997; val[j,b-i0:]=e
    s=pd.Series(val.sum(0),D[i0:]); return s
cg=lambda s:((s.iloc[-1]/s.iloc[0])**(247/len(s))-1)*100; md=lambda s:(s/s.cummax()-1).min()*100
out=[]
for c in pick:
    a,b=st(R[c][:'2015-12']),st(R[c]['2017-01':]); q=R[c]['2017-01':]; o=q[on.reindex(q.index)==1]; p=b['r']>b['u'] and b['w']>b['uw'] and b['yr']>=6 and b['t']>=2.33 and b['r']>b['k']; s=sleeve(c)
    print('\n'+nm(c),'통과' if p else '탈락','\n  찾기',fm(a),'\n  확인',fm(b),'\n  선행지수 켜진 달만 평균%.1f 승률%.0f (%d달) 꺼진 달 %.1f %.0f'%(o.r.mean()*100,o.w.mean()*100,len(o),q.drop(o.index).r.mean()*100,q.drop(o.index).w.mean()*100),'\n  1억 %.2f억 연%.1f 낙폭%.0f'%(s.iloc[-1],cg(s),md(s))); out.append(dict(nm=nm(c),find=a,check=b,ok=bool(p),final=s.iloc[-1],cagr=cg(s),mdd=md(s)))
w=ks.reindex(s.index); print('\n코스피 1억 %.2f억 연%.1f 낙폭%.0f'%(w.iloc[-1]/w.iloc[0],cg(w),md(w)))
B=[st(R[c]['2017-01':]) for c in cand]; ta=np.array([a[1]['t'] for a in A]);tb=np.array([b['t'] for b in B]); print('앞·뒤 t 순위 상관',round(pd.Series(ta).corr(pd.Series(tb),method='spearman'),2),'| 확인 기간 합격선을 넘는 후보 비율',round(np.mean([b['t']>=2.33 and b['yr']>=6 and b['w']>b['uw'] and b['r']>b['k'] for b in B]),3))
print('재료 하나씩'); [print('  ',nm(c),'찾기',fm(a),'|| 확인',fm(b)) for (c,a),b in zip(A,B) if len(c)==1]
json.dump(dict(pick=out,n=len(cand),n_ok=len(ok),single=[dict(nm=nm(c),find=a,check=b) for (c,a),b in zip(A,B) if len(c)==1]),open(os.path.dirname(os.path.abspath(__file__))+'/res33.json','w'),ensure_ascii=False,default=float)
