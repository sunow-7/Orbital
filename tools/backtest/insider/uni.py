import urllib.request,json,re,time,random,os
from concurrent.futures import ThreadPoolExecutor as T
H={'User-Agent':'Mozilla/5.0'}
def J(u):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=20))
        except Exception as e:
            if '404' in str(e): return None
            time.sleep(1.5*(k+1))
B=re.compile(r'스팩|우$|우B$|우C$|\(전환\)');n=lambda x:float(re.sub(r'[^0-9.]','',str(x or 0)) or 0);U={}
for mk in('KOSPI','KOSDAQ'):
    p=1
    while 1:
        o=J(f'https://m.stock.naver.com/api/stocks/marketValue/{mk}?page={p}&pageSize=100');s=o['stocks']
        for x in s:
            if x.get('stockEndType')!='stock' or B.search(x['stockName']):continue
            U[x['itemCode']]=[x['stockName'],mk,n(x['closePrice']),n(x['accumulatedTradingValue'])/100,n(x['marketValue'])]
        if not s or p*100>=o['totalCount']:break
        p+=1
L=sorted(c for c in U if U[c][3]>=1);print(len(U),'거래대금 있음',len(L));random.Random(36).shuffle(L);L=L[:700]
json.dump(dict(U=U,L=L),open('uni.json','w'),ensure_ascii=False)
def f(c):
    p=f'/tmp/w/px/{c}.json'
    if os.path.exists(p):return
    r=J(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1370000000&period2=1798300000&interval=1d")
    try:
        r=r['chart']['result'][0];z=r['indicators']['quote'][0]
        json.dump([[(t+32400)//86400,a,b or 0] for t,a,b in zip(r['timestamp'],z['close'],z['volume']) if a],open(p,'w'))
    except Exception:return c
with T(8) as e:F=[x for x in e.map(f,L) if x]
print('주가 실패',F)
