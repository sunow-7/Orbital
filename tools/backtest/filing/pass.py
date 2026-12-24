import urllib.request,json,re,time,statistics as st
from concurrent.futures import ThreadPoolExecutor as T
H={'User-Agent':'Mozilla/5.0'}
def J(u):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=20))
        except Exception as e:
            if '404' in str(e): return None
            time.sleep(1.5*(k+1))
B=re.compile(r'스팩|우$|우B$|우C$|\(전환\)');n=lambda x:float(re.sub(r'[^0-9.]','',str(x or 0)) or 0)
U={}
for mk in('KOSPI','KOSDAQ'):
    p=1
    while 1:
        o=J(f'https://m.stock.naver.com/api/stocks/marketValue/{mk}?page={p}&pageSize=100');s=o['stocks']
        for x in s:
            if x.get('stockEndType')!='stock' or B.search(x['stockName']):continue
            U[x['itemCode']]=[x['stockName'],mk,n(x['closePrice']),n(x['accumulatedTradingValue'])/100,n(x['marketValue'])]
        if not s or p*100>=o['totalCount']:break
        p+=1
print(len(U))
L=[c for c in U if U[c][3]>=3 and U[c][2]>=1000];print('받을',len(L))
def f(c):
    r=J(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1690000000&period2=1798300000&interval=1d")
    try:
        q=r['chart']['result'][0]['indicators']['quote'][0];z=[(a,b or 0) for a,b in zip(q['close'],q['volume']) if a];z=z[::-1]
    except Exception: return c,None
    if len(z)<241 or sum(a*b for a,b in z[:20])/20/1e8<10:return c,('short' if len(z)<241 else 'thin')
    k=[a for a,_ in z];d=[k[i]/k[i+1]-1 for i in range(240)];d=[0 if abs(x)>.35 else x for x in d]
    m=1
    for x in d[20:]:m*=1+x
    return c,[st.stdev(d),m-1,k[0]/k[720]-1 if len(k)>720 else None]
with T(8) as t:R=dict(t.map(f,L))
G={c:v for c,v in R.items() if isinstance(v,list)};bad={c:[] for c in G}
for nm,s,j in(('흔들림',1,0),('1년하락',-1,1),('3년하락',-1,2)):
    l=sorted([c for c in G if G[c][j] is not None],key=lambda c:s*G[c][j])
    for i,c in enumerate(l):
        if (i+1)/len(l)>=.7:bad[c].append(nm)
    print(nm,'컷',G[l[int(len(l)*.7)]][j])
json.dump(dict(U=U,R=R,bad=bad),open('pass.json','w'),ensure_ascii=False)
ok=[c for c in G if not bad[c]];print('실패',sum(v is None for v in R.values()),'판정',len(G),'통과',len(ok))
for c in sorted(ok,key=lambda c:-U[c][4]):print(U[c][0],int(U[c][4]),*[None if v is None else round(v*100,1) for v in G[c]],sep='|',end='  ')
