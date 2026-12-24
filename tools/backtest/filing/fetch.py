import json,os,time,urllib.request as q
from concurrent.futures import ThreadPoolExecutor as T
D=json.load(open('/tmp/w/pass.json'));U=D['U'];os.makedirs('/tmp/w/dis',exist_ok=True);os.makedirs('/tmp/w/px',exist_ok=True)
def J(u):
    for k in range(5):
        try:return json.load(q.urlopen(q.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
        except Exception as e:
            if '404' in str(e):return None
            time.sleep(2*(k+1))
def f(c):
    p=f'/tmp/w/dis/{c}.json'
    if not os.path.exists(p):
        o=[]
        for i in range(1,40):
            r=J(f'https://m.stock.naver.com/api/stock/{c}/disclosure?pageSize=100&page={i}')
            if r is None:return c
            o+=[[x['datetime'],x['title']] for x in r]
            if len(r)<100 or r[-1]['datetime']<'2013-10':break
        json.dump(o,open(p,'w'),ensure_ascii=False)
    p=f'/tmp/w/px/{c}.json'
    if not os.path.exists(p):
        r=J(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1370000000&period2=1798300000&interval=1d")
        try:
            r=r['chart']['result'][0];z=r['indicators']['quote'][0]
            json.dump([[(t+32400)//86400,a,b or 0] for t,a,b in zip(r['timestamp'],z['close'],z['volume']) if a],open(p,'w'))
        except Exception:return c
import random;L=sorted(c for c in U if U[c][3]>=1);random.Random(36).shuffle(L);L=L[:700];print(len(L),flush=True);t=time.time()
with T(8) as e:F=[x for x in e.map(f,L) if x]
print('실패',len(F),F[:10],time.time()-t)
