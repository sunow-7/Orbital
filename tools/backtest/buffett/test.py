import json,glob,os,numpy as np,pandas as pd
D='/tmp/bf'; names=json.load(open(D+'/list.json')); C=.003
px={};raw={};val={};spl={}
def mon(s):
    r=json.load(open(f'{D}/mon/{s}.json'))['chart']['result'][0]; q=r['indicators']['quote'][0]; a=(r['indicators'].get('adjclose') or [{}])[0].get('adjclose') or q['close']
    t=[pd.Timestamp(x+9*3600,unit='s').strftime('%Y-%m') for x in r.get('timestamp',[])]
    d=pd.DataFrame({'a':a,'c':q['close'],'v':q['volume']},index=t).dropna(subset=['c']); d=d[~d.index.duplicated(keep='last')]
    sp=[(pd.Timestamp(e['date']+9*3600,unit='s').strftime('%Y-%m'),e['numerator']/e['denominator']) for e in (r.get('events',{}).get('splits',{}) or {}).values()]
    return d,sp
K,_=mon('^KS11'); k=K['a']
F={}
for s in names:
    try:
        d,sp=mon(s); px[s]=d['a'];raw[s]=d['c'];val[s]=d['c']*d['v']/21;spl[s]=sp
        f={}
        for o in json.load(open(f'{D}/fin/{s}.json'))['timeseries']['result']:
            t=o['meta']['type'][0]
            for x in o.get(t) or []:
                if x and x['asOfDate'][5:7]=='12' and x['currencyCode']=='KRW': f.setdefault(int(x['asOfDate'][:4]),{})[t[6:]]=x['reportedValue']['raw']
        F[s]=f
    except (KeyError,TypeError,IndexError,FileNotFoundError): pass
P=pd.DataFrame(px).sort_index();R0=pd.DataFrame(raw).sort_index();V=pd.DataFrame(val).sort_index()
RET=P.pct_change(fill_method=None); kr=k.pct_change()
print('종목',P.shape[1],'재무',sum(bool(x) for x in F.values()),'기간',P.index[0],P.index[-1], '한달 +300% 넘는 칸',int((RET.loc['2023-05':]>3).sum().sum()))
def form(y):
    m=f'{y}-04'; i=P.index.get_loc(m); out=[]
    for s in P:
        f=F.get(s,{}).get(y-1,{}); 
        if not all(z in f for z in('GrossProfit','TotalAssets','NetIncome','StockholdersEquity','TotalLiabilitiesNetMinorityInterest','OrdinarySharesNumber')): continue
        c=R0.at[m,s]
        if not c>0: continue
        # 야후 종가는 분할 반영값 → 결산 뒤 분할만큼 주식수도 맞춤
        sh=f['OrdinarySharesNumber']*np.prod([q for t,q in spl[s] if t>f'{y-1}-12'] or [1]); cap=c*sh
        v=V[s].iloc[i-2:i+1].mean(); A=f['TotalAssets'];E=f['StockholdersEquity']
        if E<=0 or cap<1e11 or not v>=1e9 or c<1000: continue
        w=pd.concat([RET[s].iloc[i-35:i+1],kr.iloc[i-35:i+1]],axis=1).dropna()
        if len(w)<24: continue
        g=F[s].get(y-2,{}); cs=f.get('CapitalStock')
        out.append(dict(s=s,cap=cap,beta=np.cov(w.values.T)[0,1]/w.iloc[:,1].var(),vol=w.iloc[:,0].std(),gpa=f['GrossProfit']/A,roe=f['NetIncome']/E,lev=f['TotalLiabilitiesNetMinorityInterest']/A,bp=E/cap,ep=f['NetIncome']/cap,
          res=(E-cs)/cs if cs else np.nan, re=f['RetainedEarnings']/A if 'RetainedEarnings' in f else np.nan, dop=(f['OperatingIncome']-g['OperatingIncome'])/A if 'OperatingIncome' in f and 'OperatingIncome' in g else np.nan))
    u=pd.DataFrame(out).set_index('s'); r=lambda c,sg=1:(sg*u[c]).rank(pct=True)
    u['S']=(r('beta',-1)+r('vol',-1))/2;u['Q']=(r('gpa')+r('roe')+r('lev',-1))/3;u['C']=(r('bp')+r('ep'))/2;u['B']=(u.S+u.Q+u.C)/3
    u['Z']=(r('res')+r('lev',-1)+r('re'))/3; u['F']=r('dop'); return u
Y=[2023,2024,2025,2026]; U={y:form(y) for y in Y}
for y in Y: u=U[y];print(y,len(u),'Z',u.Z.notna().sum(),'F',u.F.notna().sum())
last=P.index[-1]
def hold(sel,ys=Y,cost=True,w=None):
    """해마다 고른 종목을 사서 1년 그대로 둠. 거래가 사라지면 마지막 값(현금)으로 둠"""
    out=[];prev={}
    for y in ys:
        ids=sel(U[y]); ww=pd.Series(1/len(ids),ids) if w is None else U[y].cap[ids]/U[y].cap[ids].sum()
        e=min(f'{y+1}-04',last); p=P.loc[f'{y}-04':e,ids].ffill(); val_=(p/p.iloc[0]*ww).sum(axis=1); rr=val_.pct_change().dropna()
        if cost: rr.iloc[0]-=C*sum(max(0,ww[s]-prev.get(s,0)) for s in ids)
        prev=((p.iloc[-1]/p.iloc[0]*ww)/val_.iloc[-1]).to_dict(); out.append(rr)
    return pd.concat(out)
def stat(x,b=None):
    n=len(x);cum=(1+x).cumprod();o=dict(누적=cum.iloc[-1]*100-100,연=(cum.iloc[-1]**(12/n)-1)*100,달평균=x.mean()*100,달변동=x.std()*100,샤프=(x.mean()-.03/12)/x.std()*12**.5,낙폭=(cum/np.maximum(cum.cummax(),1)-1).min()*100)
    kk=kr[x.index];o['베타']=np.cov(x,kk)[0,1]/kk.var()
    if b is not None: d=x-b[x.index]; o['t']=d.mean()/d.std()*n**.5
    return o
top=lambda c,n=30:(lambda u:list(u[c].dropna().nlargest(n).index))
base=hold(lambda u:list(u.index)); X={'대상 전체 똑같이':base,'대상 전체 시총대로':hold(lambda u:list(u.index),w='cap'),'KOSPI(배당 빼고)':kr[base.index]}
for c,n in zip('BSQC',['버핏식 B','안전 S','우량 Q','값 C']): X[n]=hold(top(c))
X['버핏식 1.7배']=1.7*X['버핏식 B']-.7*.045/12
T=pd.DataFrame({n:stat(x,base) for n,x in X.items()}).T.round(2);print(T.to_string())
b=X['버핏식 B'];ann=lambda x:((1+x).prod()**(12/len(x))-1)*100
for a,z in(('2023-05','2025-02'),('2025-03','2026-12')): print(a,z,{n:round(ann(x[a:z]),1) for n,x in X.items()})
print('해마다',{n:[round(((1+x[f'{y}-05':f'{y+1}-04']).prod()-1)*100,1) for y in Y] for n,x in X.items()})
import statistics
q=np.linalg.lstsq(np.c_[np.ones(len(b)),kr[b.index]],b,rcond=None);res=b-np.c_[np.ones(len(b)),kr[b.index]]@q[0];print('B 알파/달 %.2f%% 베타 %.2f'%(q[0][0]*100,q[0][1]))
def five(c,ys,lab):
    G=[hold(lambda u,j=j:list(u[c].dropna().index[pd.qcut(u[c].dropna().rank(method='first'),5,labels=False)==j]),ys,False) for j in range(5)]
    print(lab);print(pd.DataFrame([stat(g) for g in G],index=['1(낮음)','2','3','4','5(높음)']).round(2).to_string());d=G[4]-G[0];print('5-1 달평균 %.2f%% t=%.2f'%(d.mean()*100,d.mean()/d.std()*len(d)**.5))
    for a,z in(('2023-05','2025-02'),('2025-03','2026-12')): print('  ',a,round(ann(G[0][a:z]),1) if len(G[0][a:z]) else '',round(ann(G[4][a:z]),1) if len(G[0][a:z]) else '')
five('Z',Y,'ζ 5등분');five('F',Y[1:],'F 5등분 (2024~)');five('B',Y,'B 5등분')
print('개별 종목 1년: ζ 분위별 -50% 이하 비율 / 표준편차')
rows=[]
for y in Y:
    u=U[y].dropna(subset=['Z']);e=min(f'{y+1}-04',last);p=P.loc[f'{y}-04':e,u.index].ffill();rows.append(pd.DataFrame({'r':p.iloc[-1]/p.iloc[0]-1,'z':pd.qcut(u.Z.rank(method='first'),5,labels=False),'dd':(p/p.cummax()-1).min(),'big':p.max()/p.iloc[0]-1}))
r=pd.concat(rows);print(r.groupby('z').agg(n=('r','size'),평균=('r','mean'),중앙=('r','median'),퍼짐=('r','std'),반토막=('dd',lambda x:(x<=-.5).mean()),두배=('big',lambda x:(x>=1).mean())).round(3).to_string())
for zl,zf in(('ζ 위',lambda u:u.Z>u.Z.median()),('ζ 아래',lambda u:u.Z<=u.Z.median())):
    for fl,ff in(('F 위',lambda u:u.F>2/3),('F 아래',lambda u:u.F<1/3)):
        x=hold(lambda u:list(u.index[zf(u)&ff(u)]),Y[1:],False);print(zl,fl,{k:round(v,2) for k,v in stat(x).items()})
print('2026-04 버핏식 B 상위',[names[s] for s in top('B')(U[2026])[:30]])
json.dump({n:[[m,round(v*100,2)] for m,v in (1+x).cumprod().items()] for n,x in X.items()},open(D+'/curve.json','w'),ensure_ascii=False)
