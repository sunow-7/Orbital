import sqlite3,re,pandas as pd,numpy as np
c=sqlite3.connect('/tmp/w/stock.db');AT='2026-12-24'
last=c.execute("select max(date) from price_krx").fetchone()[0]
cs=[r[0] for r in c.execute("select p.code from price_krx p join stock s using(code) where p.date=? and s.kind='보통주' and s.market in('KOSPI','KOSDAQ') and p.code like '%0' and s.name not like '%스팩%'",(last,))]
fin={r[0] for r in c.execute("select code from sector where country='KR' and common in('은행','보험','증권·투자','부동산')")}
q=pd.read_sql("select code,period,fs,item,value,known_date from financial where src='DART' and freq='annual' and period>='2015' and item in('자본총계','자본금','당기순이익','매출액','영업이익','자산총계','부채총계')",c)
q=q[q.code.isin(cs)].copy();q['kd']=q.known_date.str.replace('-','').str[:8].astype(int);q['y']=q.period.str[:4].astype(int);q['fo']=(q.fs=='연결').astype(int);q=q[(q.kd//10000-q.y)<=2].sort_values('kd')
D={}
for (k,it),g in q.groupby(['code','item']):
    h={}
    for z in g.itertuples():
        if z.y not in h or z.fo>=h[z.y][0]:h[z.y]=(z.fo,z.value)
    D[k,it]=h
F={k:[] for k in cs};own={};iss={};bad={}
for k,ts,t in c.execute("select code,ts,title from filing where ts>='2025-12-24' and (title like '%최대주주%변경%' or title like '%전환사채권%발행결정%' or title like '%신주인수권부사채%발행결정%' or title like '%유상증자결정%' or title like '%불성실공시법인%지정%')"):
    if k not in F or '정정' in t:continue
    d=re.sub('[^0-9]','',ts)[2:8]
    if re.search('최대주주.*변경',t):
        if not re.search('담보|해제|취소',t):own.setdefault(k,set()).add(d)
    elif '불성실' in t:
        if not re.search('예고|미지정|매매거래정지',t):bad.setdefault(k,set()).add(d)
    elif not re.search('종속|자회사|첨부',t):iss.setdefault(k,set()).add(d)
L=[]
def n(x):return '' if x is None or x!=x else ('%.1f'%(x/1e8)).rstrip('0').rstrip('.')
for k in sorted(cs):
    if k in fin:continue
    g=lambda it:D.get((k,it),{})
    if not g('자본총계'):continue
    v=lambda it:(lambda h:h[max(h)][1] if h else None)(g(it))
    h=g('영업이익');m=max(h) if h else 0;dop=''
    a=v('자산총계')
    if h and m-1 in h and h[m-1][0]==h[m][0] and a:dop=str(round((h[m][1]-h[m-1][1])/a*1e4))
    l3=bool(h) and all(y in h and h[y][1]<0 for y in(m,m-1,m-2));cap=v('자본금') is not None and v('자본총계')<v('자본금')
    L.append(':'.join([k,n(v('당기순이익')),n(v('매출액')),n(v('자본총계')),n(v('부채총계')),n(v('영업이익')),dop,str(l3+2*cap),max(own.get(k,{''})),'.'.join(sorted(iss.get(k,[]))[-3:]),max(bad.get(k,{''}))]).rstrip(':'))
s="""// 1년 리그 「뜯어고침 1판」「한방 1판」용 재무·공시 표 (v3.316). OPENDART 사업보고서와 거래소 공시에서 뽑은 공개 자료, 시세는 없음
// 종목:순이익:매출:자본:부채:영업이익(억):영업이익 증가÷자산(만분의 1):1=3년 연속 영업적자 2=자본잠식:최대주주 변경일:주식·사채 발행 결정일들:불성실공시 지정일 (날짜는 최근 1년, YYMMDD)
// 해마다 4월 초에 새 사업보고서로 다시 뽑아야 함. RB_END 부터는 옛 재무로 사지 않도록 새로 고르기를 멈춤
export const RB_AT = "%s", RB_END = "2027-04-10";
/* 고르지 않는 금융·부동산 */
const FIN = "%s";
const T = `%s`;
let M = null;
const n = x => (x === undefined || x === "" ? null : Number(x));
export const isFin = c => FIN.includes(c);
export function rbFund(c) {
  if (!M) M = new Map(T.split("\\n").map(l => [l.slice(0, 6), l]));
  const l = M.get(c); if (!l) return null;
  const a = l.split(":");
  return { ni: n(a[1]), rev: n(a[2]), eq: n(a[3]), debt: n(a[4]), op: n(a[5]), dop: n(a[6]), fl: Number(a[7] || 0), own: a[8] || "", iss: a[9] ? a[9].split(".") : [], bad: a[10] || "" };
}
"""%(AT,' '.join(sorted(fin&set(cs))),'\n'.join(L))
open('/home/user/orbital/worker/rbfund.js','w').write(s);print(len(cs),len(L),len(s),[x for x in L if x[:6] in('015760','042660','032640')])
