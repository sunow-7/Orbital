import zipfile,re,json,os,time,urllib.request as q
from concurrent.futures import ThreadPoolExecutor as T
K=os.environ['OPENDART_KEY'];s=zipfile.ZipFile('cc.zip').read('CORPCODE.xml').decode();M={}
for b in re.findall(r'<list>(.*?)</list>',s,re.S):
    a=re.search(r'<stock_code>\s*(\w{6})\s*<',b)
    if a:M[a[1]]=re.search(r'<corp_code>(\d+)<',b)[1]
L=json.load(open('uni.json'))['L'];json.dump(M,open('cc.json','w'));os.makedirs('ls',exist_ok=True)
def J(ep,**k):
    u=f'https://opendart.fss.or.kr/api/{ep}.json?crtfc_key={K}&'+'&'.join(f'{a}={b}' for a,b in k.items())
    for i in range(5):
        try:
            r=json.load(q.urlopen(u,timeout=60))
            if r['status'] in('000','013'):return r
            print(r['status'],r['message'],flush=True)
        except Exception as e:pass
        time.sleep(2*(i+1))
def f(c):
    p=f'ls/{c}.json'
    if os.path.exists(p):return
    if c not in M:return c
    o=[];i=1
    while 1:
        r=J('list',corp_code=M[c],bgn_de='20131201',end_de='20251231',pblntf_detail_ty='D002',page_count=100,page_no=i)
        if r is None:return c
        o+=[[x['rcept_dt'],x['rcept_no'],x['flr_nm'],x['report_nm']] for x in r.get('list',[])]
        if i>=r.get('total_page',0):break
        i+=1
    json.dump(o,open(p,'w'),ensure_ascii=False)
t=time.time()
with T(10) as e:F=[x for x in e.map(f,L) if x]
print('실패',F,time.time()-t)
