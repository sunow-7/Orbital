import json,numpy as np,pandas as pd
D='/tmp/bf'; names=json.load(open(D+'/list.json')); C=.003
px={};raw={};val={};spl={};NI={}
for s in names:
    try:
        r=json.load(open(f'{D}/mon/{s}.json'))['chart']['result'][0]; q=r['indicators']['quote'][0]; a=(r['indicators'].get('adjclose') or [{}])[0].get('adjclose') or q['close']
        t=[pd.Timestamp(x+9*3600,unit='s').strftime('%Y-%m') for x in r.get('timestamp',[])]
        d=pd.DataFrame({'a':a,'c':q['close'],'v':q['volume']},index=t).dropna(subset=['c']); d=d[~d.index.duplicated(keep='last')]
        px[s]=d['a'];raw[s]=d['c'];val[s]=d['c']*d['v']/21
        sp=[(pd.Timestamp(e['date']+9*3600,unit='s').strftime('%Y-%m'),e['numerator']/e['denominator']) for e in (r.get('events',{}).get('splits',{}) or {}).values()]; spl[s]=sp
        f={}
        for o in json.load(open(f'{D}/fin/{s}.json'))['timeseries']['result']:
            tp=o['meta']['type'][0]
            for x in o.get(tp) or []:
                if x and x['asOfDate'][5:7]=='12' and x['currencyCode']=='KRW': f.setdefault(int(x['asOfDate'][:4]),{})[tp[6:]]=x['reportedValue']['raw']
        NI[s]=f
    except (KeyError,TypeError,IndexError,FileNotFoundError): pass
P=pd.DataFrame(px).sort_index();R0=pd.DataFrame(raw).sort_index();V=pd.DataFrame(val).sort_index(); last=P.index[-1]
yrs=sorted({y for f in NI.values() for y in f}); print('재무 연도',yrs,'마지막 달',last)
rows=[]
for y in range(2022,2027):
    m=f'{y}-04'; m0=f'{y-1}-04'; e=min(f'{y+1}-04',last)
    if m not in P.index or m0 not in P.index: continue
    for s in P:
        f1=NI.get(s,{}).get(y-1,{}); f0=NI.get(s,{}).get(y-2,{})
        n1=f1.get('NetIncome'); n0=f0.get('NetIncome'); sh=f1.get('OrdinarySharesNumber')
        if not (n1 and n0 and n1>0 and n0>0 and sh): continue
        c=R0.at[m,s]; p0=P.at[m0,s]; p1=P.at[m,s]
        if not (c>=1000 and p0>0 and p1>0): continue
        sh*=np.prod([q for t,q in spl[s] if t>f'{y-1}-12'] or [1])
        if c*sh<1e11 or not V[s].loc[:m].iloc[-3:].mean()>=1e9: continue
        pp=P.loc[m:e,s].ffill(); fwd=pp.iloc[-1]/pp.iloc[0]-1-C
        n2=NI.get(s,{}).get(y,{}).get('NetIncome')
        rows.append(dict(y=y,s=s,pr=np.log(p1/p0),er=np.log(n1/n0),fwd=fwd,full=e==f'{y+1}-04',n2=n2,n1=n1,pfwd=np.log(pp.iloc[-1]/pp.iloc[0])))
X=pd.DataFrame(rows); X['B']=X.pr-X.er
out={}
for y,g in X.groupby('y'):
    g=g.copy(); g['q']=pd.qcut(g.B.rank(method='first'),5,labels=False); g['pt']=pd.qcut(g.pr.rank(method='first'),3,labels=False)
    top=g[g.q==4].fwd.mean(); allm=g.fwd.mean()
    # 주가 변화 3등분 안에서 B 상위 1/3 - 하위 1/3
    dd=[]
    for t,h in g.groupby('pt'):
        b=pd.qcut(h.B.rank(method='first'),3,labels=False); dd.append(h[b==2].fwd.mean()-h[b==0].fwd.mean())
    # 비교: 주가 변화 상위 20%
    pq=g[pd.qcut(g.pr.rank(method='first'),5,labels=False)==4].fwd.mean()
    # 참고: B 상위 중 이익이 따라온 경우
    tg=g[g.q==4]; ok=tg[(tg.n2>0)&(np.log(tg.n2.clip(lower=1)/tg.n1)>=tg.pfwd)]; no=tg.drop(ok.index)
    out[int(y)]=dict(n=len(g),full=bool(g.full.all()),top=round(top*100,1),all=round(allm*100,1),diff=round((top-allm)*100,1),within=round(np.mean(dd)*100,1),within_each=[round(x*100,1) for x in dd],pastwin=round((pq-allm)*100,1),
        top_med_B=round(tg.B.median(),2),follow=[len(ok),round(ok.fwd.mean()*100,1) if len(ok) else None],nofollow=[len(no),round(no.fwd.mean()*100,1) if len(no) else None])
print(json.dumps(out,ensure_ascii=False,indent=0)); json.dump(out,open('/tmp/bub/res.json','w'),ensure_ascii=False)
print('--- 점검')
for y,g in X.groupby('y'):
    g=g.copy(); q=pd.qcut(g.B.rank(method='first'),5,labels=False)
    print(y,'전체 평균/중앙',round(g.fwd.mean()*100,1),round(g.fwd.median()*100,1),'B상위 중앙',round(g[q==4].fwd.median()*100,1),'최대',round(g.fwd.max()*100),g.loc[g.fwd.idxmax(),'s'])
print('2023 후보', sum(1 for s in NI if NI[s].get(2021,{}).get('NetIncome')))
k=json.load(open(D+'/mon/^KS11.json'))['chart']['result'][0]; kc=pd.Series(k['indicators']['quote'][0]['close'],index=[pd.Timestamp(x+9*3600,unit='s').strftime('%Y-%m') for x in k['timestamp']])
for y in (2024,2025,2026): e=min(f'{y+1}-04',last); print('코스피',y,round((kc[e]/kc[f'{y}-04']-1)*100,1))
