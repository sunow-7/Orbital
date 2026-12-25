import os,json,urllib.request,urllib.parse,sys
from concurrent.futures import ThreadPoolExecutor
K=os.environ['OPENDART_KEY'];ty=sys.argv[1];of=sys.argv[2];kw=sys.argv[3] if len(sys.argv)>3 else ''
def g(**k):
    k['crtfc_key']=K
    for i in range(4):
        try: return json.load(urllib.request.urlopen('https://opendart.fss.or.kr/api/list.json?'+urllib.parse.urlencode(k),timeout=25))
        except Exception as e: err=type(e).__name__
    print('fail',err); return {}
def job(q):
    o=[];p=1
    while True:
        d=g(bgn_de=q[0],end_de=q[1],pblntf_detail_ty=ty,page_count=100,page_no=p)
        o+=[x for x in d.get('list',[]) if kw in x['corp_name']+x['report_nm']]
        if p>=d.get('total_page',0):break
        p+=1
    return o
qs=[(f'{y}{a}',f'{y}{b}') for y in range(2015,2027) for a,b in (('0101','0331'),('0401','0630'),('0701','0930'),('1001','1231'))]
with ThreadPoolExecutor(8) as ex: out=sum(ex.map(job,qs),[])
json.dump(out,open(of,'w'),ensure_ascii=False)
from collections import Counter
print(len(out),Counter(x['report_nm'] for x in out).most_common(12))
