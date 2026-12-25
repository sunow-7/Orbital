# 42: 공모주 첫날. 네이버 가격표의 첫날 전일비 = 공모가 대비
import json,sys,time,urllib.request,os,numpy as np
from concurrent.futures import ThreadPoolExecutor as T
W=sys.argv[1]
def J(u):
    for k in range(4):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
        except Exception as e: time.sleep(1)
L=[r for r in json.load(open(W+'/first.json')) if r[4] and r[4]>='20230601' and '스팩' not in r[1] and r[0].endswith('0')]
print('후보',len(L))
def f(r):
    d=J(f'https://api.stock.naver.com/chart/domestic/item/{r[0]}/day?startDateTime=202301010000&endDateTime=202612250000')
    if not d:return
    n=len(d);p=(n+59)//60;o=[]
    for q in range(max(1,p-1),p+2):
        x=J(f'https://m.stock.naver.com/api/stock/{r[0]}/price?pageSize=60&page={q}')
        if x:o+=x
    if not o:return
    a=min(o,key=lambda x:x['localTradedAt']);n=lambda s:float(str(s).replace(',',''))
    c=n(a['closePrice']);return [r[0],r[1],r[2],a['localTradedAt'],d[0]['localDate'],n(a['openPrice']) if a['openPrice'] else None,c,c-n(a['compareToPreviousClosePrice']),d[0]['openPrice'],d[0]['closePrice'],d[-1]['closePrice'],n(a['highPrice'] or 0),n(a['lowPrice'] or 0)]
if not os.path.exists(W+'/ipo42.json'):
    with T(8) as e:R=[x for x in e.map(f,L) if x]
    json.dump(R,open(W+'/ipo42.json','w'),ensure_ascii=False)
R=json.load(open(W+'/ipo42.json'));print(len(R));print(*R[:6],sep='\n')
