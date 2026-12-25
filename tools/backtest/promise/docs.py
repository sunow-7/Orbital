import os,json,urllib.request
from concurrent.futures import ThreadPoolExecutor
K=os.environ['OPENDART_KEY']
L=[x for x in json.load(open('d004.json')) if x['report_nm'] in('공개매수신고서','공개매수결과보고서')]
def f(x):
    p='doc/%s.zip'%x['rcept_no']
    if os.path.exists(p): return 1
    for i in range(3):
        try:
            b=urllib.request.urlopen('https://opendart.fss.or.kr/api/document.xml?crtfc_key=%s&rcept_no=%s'%(K,x['rcept_no']),timeout=25).read()
            if b[:2]==b'PK': open(p,'wb').write(b); return 1
        except Exception: pass
    return 0
with ThreadPoolExecutor(8) as ex: r=list(ex.map(f,L))
print(sum(r),len(r))
