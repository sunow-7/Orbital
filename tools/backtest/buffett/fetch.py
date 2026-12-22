# 종목 목록(네이버) → 월봉·연간 재무(야후)를 /tmp/bf 에 받음
import json,os,time,urllib.request as u,urllib.parse as p
from concurrent.futures import ThreadPoolExecutor
D='/tmp/bf'; os.makedirs(D+'/mon',exist_ok=True); os.makedirs(D+'/fin',exist_ok=True)
def get(url):
    for k in range(4):
        try: return json.load(u.urlopen(u.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=25))
        except Exception as e:
            if getattr(e,'code',0)==404: return None
            time.sleep(1.5*(k+1))
L={}
for m in ('KOSPI','KOSDAQ'):
    n=1
    while True:
        r=(get(f'https://m.stock.naver.com/api/stocks/marketValue/{m}?page={n}&pageSize=100') or {}).get('stocks') or []
        for s in r:
            if s['stockEndType']=='stock' and s['itemCode'].endswith('0'): L[s['itemCode']+('.KS' if m=='KOSPI' else '.KQ')]=s['stockName']
        if len(r)<100: break
        n+=1
json.dump(L,open(D+'/list.json','w'),ensure_ascii=False); print('종목',len(L),flush=True)
T=','.join('annual'+x for x in 'GrossProfit TotalAssets NetIncome StockholdersEquity TotalLiabilitiesNetMinorityInterest OrdinarySharesNumber RetainedEarnings CapitalStock OperatingIncome'.split())
def one(s):
    for d,url in (('mon',f'https://query1.finance.yahoo.com/v8/finance/chart/{p.quote(s)}?range=10y&interval=1mo&events=split'),
                  ('fin',f'https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/{s}?type={T}&period1=1262304000&period2=1800000000')):
        f=f'{D}/{d}/{s}.json'
        if d=='fin' and s[0]=='^' or os.path.exists(f): continue
        r=get(url)
        if r: json.dump(r,open(f,'w'))
with ThreadPoolExecutor(8) as e: list(e.map(one,['^KS11']+list(L)))
print('월봉',len(os.listdir(D+'/mon')),'재무',len(os.listdir(D+'/fin')))
