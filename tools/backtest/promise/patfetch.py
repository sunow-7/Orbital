# 44: 특허 공시와 일봉 받기 (네이버)
import json,os,time,random,sys,urllib.request as q
from concurrent.futures import ThreadPoolExecutor as T
W=sys.argv[1];L=[x[0] for x in json.load(open(W+'/universe.json'))];random.Random(44).shuffle(L);L=L[:700]
os.makedirs(W+'/dis',exist_ok=True);os.makedirs(W+'/px44',exist_ok=True)
def J(u):
    for k in range(4):
        try:return json.load(q.urlopen(q.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
        except Exception as e:
            if '404' in str(e):return None
            time.sleep(1+k)
def f(c):
    p=f'{W}/px44/{c}.json'
    if not os.path.exists(p):
        d=J(f'https://api.stock.naver.com/chart/domestic/item/{c}/day?startDateTime=201306010000&endDateTime=202612250000')
        if not d:return c
        json.dump([(r['localDate'],r['closePrice'],r['accumulatedTradingVolume']) for r in d],open(p,'w'))
    p=f'{W}/dis/{c}.json'
    if not os.path.exists(p):
        o=[]
        for i in range(1,40):
            r=J(f'https://m.stock.naver.com/api/stock/{c}/disclosure?pageSize=100&page={i}')
            if r is None:return c
            o+=[[x['datetime'],x['title']] for x in r]
            if len(r)<100 or r[-1]['datetime']<'2013':break
        json.dump(o,open(p,'w'),ensure_ascii=False)
with T(12) as e:F=[x for x in e.map(f,L) if x]
print('끝',len(L),'실패',len(F))
