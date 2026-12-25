# 공시 목록 → 공급계약 본문(계약상대) → 야후 일봉. python3 fetch.py list|doc|px
import json,os,sys,time,re,html,urllib.request as q
from concurrent.futures import ThreadPoolExecutor as T
W='/tmp/rm/';U=json.load(open(W+'uni.json'))
def J(u):
    for k in range(5):
        try:return json.load(q.urlopen(q.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
        except Exception as e:
            if '404' in str(e):return None
            time.sleep(2*(k+1))
def save(p,o):
    json.dump(o,open(p+'.t','w'),ensure_ascii=False);os.replace(p+'.t',p)
def lst(c):
    p=W+f'dis/{c}.json'
    if os.path.exists(p):return
    o=[]
    for i in range(1,60):
        r=J(f'https://m.stock.naver.com/api/stock/{c}/disclosure?pageSize=100&page={i}')
        if r is None:return c
        o+=[[x['datetime'],x['title'],x['disclosureId']] for x in r]
        if len(r)<100 or r[-1]['datetime']<'2014-06':break
    save(p,o)
def doc(a):
    c,i=a;p=W+f'doc/{i}.json'
    if os.path.exists(p):return
    r=J(f'https://m.stock.naver.com/api/stock/{c}/disclosure/{i}')
    if not r:return i
    t=re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','|',r['disclosure'].get('contents') or '')))
    save(p,[c,r['disclosure']['datetime'],re.sub(r'(\| ?)+','|',t)[:1500]])
def px(c):
    p=W+f'px/{c}.json'
    if os.path.exists(p):return
    r=J(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1404000000&period2=1798300000&interval=1d")
    try:
        r=r['chart']['result'][0];z=r['indicators']['quote'][0]
        save(p,[[(t+32400)//86400,a,b or 0] for t,a,b in zip(r['timestamp'],z['close'],z['volume']) if a])
    except Exception:return c
m=sys.argv[1];t=time.time()
if m=='doc':
    L=[]
    for c in U:
        if os.path.exists(W+f'dis/{c}.json'):
            L+=[(c,i) for d,n,i in json.load(open(W+f'dis/{c}.json')) if '공급계약' in n and '정정' not in n and '해지' not in n and d>='2014-06']
    f=doc
else:L=list(U);f=lst if m=='list' else px
print(m,len(L),flush=True)
if 'rev' in sys.argv:L=L[::-1]
with T(12 if m!='px' else 6) as e:F=[x for x in e.map(f,L) if x]
print(m,'실패',len(F),F[:8],round(time.time()-t))
