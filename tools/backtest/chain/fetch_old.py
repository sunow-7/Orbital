# 2014-06 이전 공시 목록 이어 받기 → 본문, 야후 2005~ 일봉. python3 fetch_old.py list|doc|px
import sys,os,json,time
from concurrent.futures import ThreadPoolExecutor as T
m=sys.argv[1];sys.argv=['x','none'];exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fetch.py')).read().split("m=sys.argv[1]")[0])
for d in('dis0','px0'):os.makedirs(W+d,exist_ok=True)
def lst0(c):
    p=W+f'dis0/{c}.json'
    if os.path.exists(p):return
    a=json.load(open(W+f'dis/{c}.json'));o=[]
    if a and len(a)%100==0:
        for i in range(len(a)//100+1,130):
            r=J(f'https://m.stock.naver.com/api/stock/{c}/disclosure?pageSize=100&page={i}')
            if r is None:return c
            o+=[[x['datetime'],x['title'],x['disclosureId']] for x in r]
            if len(r)<100:break
    save(p,o)
def px0(c):
    p=W+f'px0/{c}.json'
    if os.path.exists(p):return
    q=W+f'px/{c}.json'
    if not os.path.exists(q) or json.load(open(q))[0][0]>16300:return save(p,[])   # 2014-08 뒤 상장
    r=J(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1120000000&period2=1440000000&interval=1d")
    try:
        r=r['chart']['result'][0];z=r['indicators']['quote'][0]
        save(p,[[(t+32400)//86400,a,b or 0] for t,a,b in zip(r['timestamp'],z['close'],z['volume']) if a])
    except Exception:save(p,[])
t=time.time()
if m=='doc':
    L=[]
    for c in U:
        A=json.load(open(W+f'dis/{c}.json'))+json.load(open(W+f'dis0/{c}.json'))
        L+=[(c,i) for d,n,i in A if '공급계약' in n and '정정' not in n and '해지' not in n]
    f=doc
else:L=list(U);f=lst0 if m=='list' else px0
with T(24 if m!='px' else 8) as e:F=[x for x in e.map(f,L) if x]
print(m,len(L),'실패',len(F),round(time.time()-t))
