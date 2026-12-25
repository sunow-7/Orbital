import json,os,re,io,time,zipfile,threading,urllib.request as q
from concurrent.futures import ThreadPoolExecutor as T
K=os.environ['OPENDART_KEY'];L=json.load(open('uni.json'))['L'];os.makedirs('dc',exist_ok=True);STOP=threading.Event();N=[0,0]
def num(x):
    m=re.search(r'([-△▲]|\(-\))?\s*(\d[\d,]*(?:\.\d+)?)',x)
    return (-1 if m[1] else 1)*float(m[2].replace(',','')) if m else 0
def parse(s):
    g=lambda k:(re.search(rf'AUNIT="{k}"[^>]*AUNITVALUE="([^"]*)"[^>]*>([^<]*)',s) or [0,'',''])
    m,e=g('MAIN_SH'),g('STF_RYN');i=s.find('세부변동내역');rows=[]
    for tr in re.findall(r'<TR.*?</TR>',s[i:],re.S) if i>0 else []:
        c=[re.sub(r'\s+',' ',re.sub(r'<[^>]+>|&\w+;',' ',x)).strip() for x in re.findall(r'<T[DEU][^>]*>(.*?)</T[DEU]>',tr,re.S)]
        if len(c)>=7 and re.search(r'\([+-]\)',c[0]):rows.append([c[0],c[1],c[2],num(c[4]),num(c[6]),c[7] if len(c)>7 else ''])
    return dict(ms=m[1],mt=m[2].strip(),ex=e[2].strip(),rows=rows)
def get(no):
    if STOP.is_set():return None
    for i in range(5):
        try:
            b=q.urlopen(f'https://opendart.fss.or.kr/api/document.xml?crtfc_key={K}&rcept_no={no}',timeout=60).read()
            if b[:2]!=b'PK':
                t=b.decode('utf8','replace');st=(re.search(r'<status>(\d+)',t) or [0,'?'])[1]
                if st=='020':STOP.set();print('한도 020',flush=True);return None
                if st in('013','014'):return dict(err=st)
                time.sleep(3);continue
            z=zipfile.ZipFile(io.BytesIO(b));b=z.read(z.namelist()[0])
            try:s=b.decode('utf8')
            except UnicodeDecodeError:s=b.decode('cp949','replace')
            N[0]+=1;return parse(s)
        except (OSError,zipfile.BadZipFile):time.sleep(2*(i+1))
    N[1]+=1;return dict(err='net')
maj=lambda d:bool(d and re.search('10%|10％|사실상|주주',d.get('mt','')))

import glob
def g(c):
    p=f'dc/{c}.json';R=json.load(open(p));P={};ch=0
    for dt,no,fl,nm in json.load(open(f'ls/{c}.json')):
        if '정정' not in nm:P.setdefault(fl,[]).append(no)
    for ns in P.values():
        for n in ns:
            if R.get(n,{}).get('err')=='net':R[n]=get(n) or R[n];ch=1
        if any(maj(R.get(n)) for n in ns):
            for n in ns:
                if n not in R:R[n]=get(n) or dict(err='net');ch=1
    if ch:json.dump(R,open(p,'w'),ensure_ascii=False)
    return sum(v.get('err')=='net' for v in R.values())
with T(10) as e:print('남은 실패',sum(e.map(g,[os.path.basename(x)[:-5] for x in glob.glob('dc/*.json')])),N)
