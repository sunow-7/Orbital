# worker/rxfund.js 만들기: 자산이 줄어든 회사와 최근 1년 대표이사 변경일 (위험 30% 빼기용). python3 rxfund_make.py <stock.db>
import sqlite3,re,sys,pandas as pd
c=sqlite3.connect(sys.argv[1]);AT='2026-12-24'
last=c.execute("select max(date) from price_krx").fetchone()[0]
cs={r[0] for r in c.execute("select p.code from price_krx p join stock s using(code) where p.date=? and s.kind='보통주' and s.market in('KOSPI','KOSDAQ') and p.code like '%0' and s.name not like '%스팩%'",(last,))}
cs-={r[0] for r in c.execute("select code from sector where country='KR' and common in('은행','보험','증권·투자','부동산')")}
q=pd.read_sql("select code,period,fs,value,known_date from financial where src='DART' and freq='annual' and period>='2022' and period like '%-12' and item='자산총계'",c)
q=q[q.code.isin(cs)].copy();q['y']=q.period.str[:4].astype(int);q['fo']=(q.fs=='연결').astype(int)
h={}
for z in q.sort_values(['fo','known_date']).itertuples():h.setdefault(z.code,{})[z.y]=z.value
dn=sorted(k for k,v in h.items() if max(v)>=2024 and max(v)-1 in v and v[max(v)]<v[max(v)-1])
ceo={}
for k,ts,t in c.execute("select code,ts,title from filing where ts>='2025-12-24' and title like '%대표이사%변경%'"):
    if k in cs and not re.search('정정|예고',t):ceo[k]=max(ceo.get(k,''),re.sub('[^0-9]','',ts)[2:8])
s='''// 「한방 1판 − 위험 30%%」용 표 (v3.319): 위험 점수 재료 가운데 rbfund.js에 없는 둘. OPENDART 사업보고서와 거래소 공시(%s까지)에서 뽑은 공개 자료
// 만든 법 tools/backtest/rebuild/rxfund_make.py. rbfund.js 를 새로 뽑을 때(해마다 4월 초) 함께 뽑기
const DOWN = "%s";   // 지난 사업보고서의 자산총계가 그 전 해보다 줄어든 회사
const CEO = "%s";   // 종목:최근 1년 안의 마지막 대표이사 변경일
let D = null, C = null;
export const assetDown = c => (D = D || new Set(DOWN.split(" "))).has(c);
export const ceoOn = c => (C = C || new Map(CEO.split(" ").map(x => x.split(":")))).get(c) || "";
'''%(AT,' '.join(dn),' '.join(f'{k}:{v}' for k,v in sorted(ceo.items())))
open('worker/rxfund.js','w').write(s);print(len(cs),len(h),len(dn),len(ceo),len(s))
