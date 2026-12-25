import json,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
def g(u):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=15))
        except Exception as e: err=e; time.sleep(.5)
    return None
A=[]
for m in('KOSPI','KOSDAQ'):
    p=1
    while True:
        d=g(f'https://m.stock.naver.com/api/stocks/marketValue/{m}?page={p}&pageSize=100')
        if not d or not d['stocks']:break
        A+=[(s['itemCode'],s['stockName'],m,s['stockEndType']) for s in d['stocks']]; p+=1
A=[a for a in A if a[3]=='stock']; print(len(A))
D={}
def f(a):
    d=g(f'https://api.stock.naver.com/chart/domestic/item/{a[0]}/month?startDateTime=202301010000&endDateTime=202612250000')
    return a+((d[0]['localDate'] if d else None),)
with ThreadPoolExecutor(20) as ex: R=list(ex.map(f,A))
json.dump(R,open('first.json','w'),ensure_ascii=False)
N=[r for r in R if r[4] and r[4]>'20230201']; print(len(N),N[:5])
