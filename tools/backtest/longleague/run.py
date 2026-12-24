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
def pick(m):
    y,mo=int(m[:4]),int(m[5:]); fy=y-1 if mo>=4 else y-2; i=M.index(m); u,a,b=[],[],[]
    for s in F:
        f,g=F[s].get(fy,{}),F[s].get(fy-1,{}); c=P[s].iloc[i]
        if not c>=1000 or 'OrdinarySharesNumber' not in f or not f.get('StockholdersEquity',0)>0: continue
        cap=c*f['OrdinarySharesNumber']*np.prod([r for t,r in spl[s] if t>f'{fy}-12'] or [1])
        if cap<1e11 or not V[s].iloc[i-2:i+1].mean()>=1e9: continue
        u.append(s); o,o0,n=f.get('OperatingIncome'),g.get('OperatingIncome'),f.get('NetIncome')
        if o is None or o0 is None or n is None or o<=0 or n<=0: continue
        d,r=rat(f)
        if c/P[s].iloc[i-11:i+1].max()<=.65 and d<=DEBT and r>=RES and o>=o0: a.append((d,s))
        if o>=o0+abs(o0)*.1 and cap/n<=10: b.append((cap/n,s))
    return u,[s for _,s in sorted(a)[:10]],[s for _,s in sorted(b)[:10]],len(a),len(b)
S={m:pick(m) for m in M if '2024-04'<=m<='2026-11'}
print('달마다 통과한 수 (나/AI):',[(m,x[3],x[4]) for m,x in S.items()][::3])
def ret(s,i,h,brk=False):
    e=i+h
    if brk:
        for j in range(i+1,e):
            if M[j][5:]=='04' and F[s].get(int(M[j][:4])-1,{}).get('OperatingIncome',1)<0: e=j; break
    p=P[s].iloc[i:e+1].ffill(); return p.iloc[-1]/p.iloc[0]-1-C
out={}
for h,nm in((6,'6개월'),(12,'1년'),(24,'2년')):
    ms=[m for m in S if M.index(m)+h<len(M)]
    for k,w in((1,'나'),(2,'AI')):
        for brk in(False,True):
            R=[];X=[];KX=[]
            for m in ms:
                i=M.index(m)
                if not S[m][k]: continue
                r=[ret(s,i,h,brk) for s in S[m][k]]; base=np.mean([ret(s,i,h) for s in S[m][0]]); ks=K.reindex(M).iloc[i+h]/K.reindex(M).iloc[i]-1
                R+=r; X.append(np.mean(r)-base); KX.append(np.mean(r)-ks)
            z=len(X)//2; R=np.array(R)*100; X=np.array(X)*100
            o=dict(달=len(X),건=len(R),평균=R.mean(),가운데=np.median(R),이긴비율=(R>0).mean()*100,큰손해=(R<-30).mean()*100,대상보다=X.mean(),앞=X[:z].mean(),뒤=X[z:].mean(),이긴달=(X>0).mean()*100,코스피보다=np.mean(KX)*100)
            out[f'{nm} {w}{" 이유깨지면" if brk else ""}']={a:round(float(b),1) for a,b in o.items()}
print(pd.DataFrame(out).T.to_string()); json.dump(dict(debt=DEBT,res=RES,out=out),open('/tmp/bf/longleague.json','w'),ensure_ascii=False)
m=[x for x in S][-1]; print(m,'나',[names[s] for s in S[m][1]],'AI',[names[s] for s in S[m][2]])
