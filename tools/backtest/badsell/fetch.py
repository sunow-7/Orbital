import json,os,sys
s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../insider/lst.py')).read()
os.chdir('/tmp/w')
exec(s.split("def f(c):")[0])
for x in('i1','pl'):os.makedirs(x,exist_ok=True)
U=json.load(open('uni.json'))['U'];H={'User-Agent':'Mozilla/5.0'}
def f(c):
    p=f'i1/{c}.json'
    if os.path.exists(p):return
    o=[];i=1
    while 1:
        r=J('list',corp_code=M[c],bgn_de='20131101',end_de='20251231',pblntf_detail_ty='I001',page_count=100,page_no=i)
        if r is None:return c
        o+=[[x['rcept_dt'],x['report_nm'].strip()] for x in r.get('list',[]) if '최대주주' in x['report_nm']]
        if i>=r.get('total_page',0):break
        i+=1
    json.dump(o,open(p,'w'),ensure_ascii=False)
def g(c):
    p=f'pl/{c}.json'
    if os.path.exists(p):return
    for k in range(4):
        try:
            r=json.load(q.urlopen(q.Request(f"https://query1.finance.yahoo.com/v8/finance/chart/{c}.{'KS' if U[c][1]=='KOSPI' else 'KQ'}?period1=1230000000&period2=1798300000&interval=1d",headers=H),timeout=30))['chart']['result'][0];z=r['indicators']['quote'][0]
            json.dump([[(t+32400)//86400,a,b or 0] for t,a,b in zip(r['timestamp'],z['close'],z['volume']) if a],open(p,'w'));return
        except Exception:time.sleep(2*(k+1))
    return c
a=T(9);b=T(5);x=a.map(f,L);y=b.map(g,L);print('공시 실패',[c for c in x if c],'주가 실패',[c for c in y if c])
