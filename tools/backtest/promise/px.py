# 공개매수·스팩 일봉 (상장폐지 포함) 받기
import json,urllib.request,time,os
from concurrent.futures import ThreadPoolExecutor
os.makedirs('px',exist_ok=True)
S={x['stock_code'].strip() for x in json.load(open('spac.json'))}|{x['stock_code'].strip() for x in json.load(open('d004.json')) if '공개매수신고서' in x['report_nm']}
S.discard('')
def f(c):
    p=f'px/{c}.json'
    if os.path.exists(p): return 1
    for i in range(3):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.stock.naver.com/chart/domestic/item/{c}/day?startDateTime=201411010000&endDateTime=202612250000',headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
            json.dump([(r['localDate'],r['openPrice'],r['highPrice'],r['lowPrice'],r['closePrice'],r['accumulatedTradingVolume']) for r in d],open(p,'w')); return 1
        except Exception as e: time.sleep(.5)
    return 0
with ThreadPoolExecutor(10) as ex: r=list(ex.map(f,sorted(S)))
print(sum(r),len(r))
