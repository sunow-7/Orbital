# buffett/fetch.py 로 받은 /tmp/bf 자료를 씀
import json,numpy as np,pandas as pd
D='/tmp/bf'; names=json.load(open(D+'/list.json')); C=.003
def mon(s):
    r=json.load(open(f'{D}/mon/{s}.json'))['chart']['result'][0]; q=r['indicators']['quote'][0]
    t=[pd.Timestamp(x+9*3600,unit='s').strftime('%Y-%m') for x in r.get('timestamp',[])]
    d=pd.DataFrame({'c':q['close'],'v':q['volume']},index=t).dropna(subset=['c']); d=d[~d.index.duplicated(keep='last')]
    return d,[(pd.Timestamp(e['date']+9*3600,unit='s').strftime('%Y-%m'),e['numerator']/e['denominator']) for e in (r.get('events',{}).get('splits',{}) or {}).values()]
px,val,spl,F={},{},{},{}
for s in names:
    try:
        d,sp=mon(s); f={}
        for o in json.load(open(f'{D}/fin/{s}.json'))['timeseries']['result']:
            t=o['meta']['type'][0]
            for x in o.get(t) or []:
                if x and x['asOfDate'][5:7]=='12' and x['currencyCode']=='KRW': f.setdefault(int(x['asOfDate'][:4]),{})[t[6:]]=x['reportedValue']['raw']
        if d.c.pct_change().loc['2023-01':].max()>3: continue      # 야후 월봉의 튀는 값
        px[s],val[s],spl[s],F[s]=d.c,d.c*d.v/21,sp,f
    except (KeyError,TypeError,IndexError,FileNotFoundError): pass
P=pd.DataFrame(px).sort_index(); V=pd.DataFrame(val).sort_index(); K=mon('^KS11')[0].c; M=list(P.index)
def rat(f):
    E,L,S=f.get('StockholdersEquity'),f.get('TotalLiabilitiesNetMinorityInterest'),f.get('CapitalStock')
    return (L/E*100 if E and L and E>0 else np.nan,(E-S)/S*100 if E and S else np.nan)
q=np.array([rat(F[s].get(2022,{})) for s in F]); DEBT,RES=np.nanmedian(q,0); print('선: 부채비율 ≤%.0f, 유보율 ≥%.0f'%(DEBT,RES),'종목',len(F))

RT=P.pct_change(fill_method=None); SD=RT.rolling(24,min_periods=18).std()
NM=['튼튼한 회사의 사고','이익이 느는 싼 회사','튼튼하고 싼 회사','잘 버는 튼튼한 회사','이익이 크게 는 회사','많이 오른 흑자 회사','덜 흔들리는 흑자 회사','흑자로 돌아선 회사','고점 근처+이익 증가','잘 벌고 싼 회사','큰 회사']
def uni(m):
    y,mo=int(m[:4]),int(m[5:]); fy=y-1 if mo>=4 else y-2; i=M.index(m); u=[]
    for s in F:
        f,g=F[s].get(fy,{}),F[s].get(fy-1,{}); c=P[s].iloc[i]
        if not c>=1000 or 'OrdinarySharesNumber' not in f or not f.get('StockholdersEquity',0)>0: continue
        cap=c*f['OrdinarySharesNumber']*np.prod([r for t,r in spl[s] if t>f'{fy}-12'] or [1])
        if cap<1e11 or not V[s].iloc[i-2:i+1].mean()>=1e9: continue
        o,o0,n,E=(z if z is not None else np.nan for z in (f.get('OperatingIncome'),g.get('OperatingIncome'),f.get('NetIncome'),f['StockholdersEquity'])); d,r=rat(f)
        u.append(dict(s=s,cap=cap,o=o,o0=o0,n=n,d=d,r=r,roe=n/E*100,per=cap/n if n>0 else np.nan,pbr=cap/E,hi=c/P[s].iloc[max(0,i-11):i+1].max(),mom=c/P[s].iloc[i-12]-1,sd=SD[s].iloc[i]))
    return pd.DataFrame(u).set_index('s')
def picks(u):
    pr=(u.o>0)&(u.n>0); g=(u.o-u.o0)/u.o0.abs(); st=(u.d<=DEBT)&(u.r>=RES); t=lambda m,k,a:list(u[m].assign(k=k).dropna(subset=['k']).sort_values('k',ascending=a).index[:10])
    q=u[pr]; mg=q.roe.rank(pct=True)+(q.n/q.cap).rank(pct=True)
    return [t((u.hi<=.65)&st&pr&(u.o>=u.o0),u.d,True),t(pr&(g>=.1)&(u.per<=10),u.per,True),t(st&pr,u.pbr,True),t((u.d<=DEBT)&pr&(u.roe>=15),u.roe,False),t(pr&(g>=.3)&(u.o0>0),g,False),
      t(pr,u.mom,False),t(pr,u.sd,True),t((u.o0<0)&(u.o>0),u.pbr,True),t(pr&(u.hi>=.9)&(g>=.1)&(u.o0>0),g,False),list(mg.sort_values(ascending=False).index[:10]),t(pr,u.cap,False)]
U={m:uni(m) for m in M if '2024-04'<=m<='2026-11'}; S={m:picks(u) for m,u in U.items()}
PF=P.ffill(); rng=np.random.default_rng(1); Z=[pd.Series(rng.random(P.shape[1]),P.columns) for _ in range(3300)]
out={}
for h,nm in((6,'6개월'),(12,'1년'),(24,'2년')):
    ms=[m for m in U if M.index(m)+h<len(M)]; z=len(ms)//2
    R={m:(PF.iloc[M.index(m)+h]/PF.iloc[M.index(m)]-1-C)*100 for m in ms}; ks={m:(K.reindex(M).iloc[M.index(m)+h]/K.reindex(M).iloc[M.index(m)]-1)*100 for m in ms}
    def st(sel,mm):
        r=np.concatenate([R[m][sel(m)].values for m in mm if len(sel(m))]); return r
    rows={}
    def row(sel):
        r=st(sel,ms); a,b=st(sel,ms[:z]),st(sel,ms[z:]); W=lambda x:(x>0).mean()*100
        kk=np.concatenate([R[m][sel(m)].values-ks[m] for m in ms if len(sel(m))])
        return dict(건=len(r),종목=len({s for m in ms for s in sel(m)}),승률=W(r),평균=r.mean(),가운데=np.median(r),큰손해=(r<-30).mean()*100,승률앞=W(a),승률뒤=W(b),평균앞=a.mean(),평균뒤=b.mean(),코스피보다=kk.mean(),코스피이김=(kk>0).mean()*100)
    for k in range(11): rows[f'{k+1} {NM[k]}']=row(lambda m:S[m][k])
    rows['대상 전체']=row(lambda m:list(U[m].index))
    T=pd.DataFrame(rows).T.round(1); print('\n==',nm,'고른 달',len(ms),ms[0],ms[-1],'KOSPI 평균 %.1f'%np.mean(list(ks.values()))); print(T.to_string())
    arr={m:(U[m].index,R[m][U[m].index].values) for m in ms}
    w=[]
    for zz in Z:
        c=[]
        for m in ms: ix,v=arr[m]; c.append(v[np.argpartition(-zz[ix].values,10)[:10]])
        w.append((np.concatenate(c)>0).mean()*100)
    b=np.array(w).reshape(300,11).max(1); print('운 11개 묶음 1등 승률: 가운데 %.1f, 95%% %.1f · 하나만 골랐을 때 가운데 %.1f'%(np.median(b),np.quantile(b,.95),np.median(w)))
    out[nm]=dict(표=T.to_dict('index'),운가운데=float(np.median(b)),운95=float(np.quantile(b,.95)))
json.dump(out,open('tools/backtest/longleague/res25.json','w'),ensure_ascii=False,indent=0)
m=list(U)[-1]; print(m,{NM[k]:[names[s] for s in S[m][k]][:5] for k in range(11)})
