# 34번째 2단계: 걸린 종목에서 나쁜 것(흔들림·3년·12달 나쁜 쪽 30%)을 빼고 1년 보유 비교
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
print('자를 값(날, 대상, σ240, 3년, 12달)',cut)
fwd=fw; pos={d:i for i,d in enumerate(D)}; sm=pd.Series(al); res=[]
def table(E): return pd.DataFrame(E,columns=['d','r','k'])
f1=lambda q:dict(n=len(q),r=round(q.r.mean()*100,1),w=round((q.r>0).mean()*100,1),x=round((q.r-q.k).mean()*100,1),a=round(q.r[q.d<'2017'].mean()*100,1),b=round(q.r[q.d>='2017'].mean()*100,1),wa=round((q.r[q.d<'2017']>0).mean()*100,1),wb=round((q.r[q.d>='2017']>0).mean()*100,1))
W=fwd.values; ci={c:i for i,c in enumerate(fwd.columns)}
for k,nm_ in enumerate(J['nm']):
    A,B=[],[]
    for i,h in enumerate(J['hit'][k]):
        if not h: continue
        d=kd[i]
        if d not in pos or np.isnan(kf.get(d,np.nan)): continue
        z=sm[sm<=d]; 
        if not len(z): continue
        b=bad[z.iloc[-1]]; h=sorted(h,key=lambda x:-x[1])
        for L,O in ((h[:10],A),([x for x in h if not b.get(cd[x[0]],True)][:10],B)):
            for x in L:
                c=ci.get(cd[x[0]]); r_=W[pos[d],c] if c is not None else np.nan
                if r_==r_: O.append((d,r_,kf[d]))
    A,B=table(A),table(B); p,q=f1(A),f1(B); g=lambda t:t.r.groupby(t.d.dt.to_period('M')).mean(); df=(g(B)-g(A)).dropna(); ok=q['r']>p['r'] and q['w']>p['w'] and q['a']>p['a'] and q['b']>p['b']
    on_=on.reindex(B.d).values==1; print(nm_,'통과' if ok else '탈락','\n  원래',p,'\n  빼기',q,'나은 달 %.0f%%'%((df>0).mean()*100),'| 선행지수 켜짐',f1(B[on_])); res.append(dict(nm=nm_,base=p,cut=q,ok=bool(ok),months=float((df>0).mean())))
json.dump(dict(res=res,cut=cut),open('/home/user/orbital/tools/backtest/badout/res34.json','w'),ensure_ascii=False)
