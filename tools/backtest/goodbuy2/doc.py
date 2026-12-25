import sys,os;exec(open(os.path.dirname(os.path.abspath(__file__))+'/common.py').read())
from bisect import bisect_left
s=open('/home/user/orbital/tools/backtest/insider/doc.py').read().split("def f(c):")[0]
os.chdir('/tmp/w2');exec(s);win={}
for d in ms:
    for c in base[d][base[d]].index:win.setdefault(c,set()).add(d)
Q={}
for c in L:
    P={}
    for dt,no,fl,nm in json.load(open(f'ls/{c}.json')):
        if '정정' in nm:continue
        t=pd.Timestamp(dt)
        if any(0<=(d-t).days<=210 for d in win.get(c,())):P.setdefault(fl,[]).append(no)
    Q[c]={k:sorted(v) for k,v in P.items()}
print('통과한 적 있는 종목',len(win),'창 안 보고서',sum(len(v) for P in Q.values() for v in P.values()),'처음·마지막',sum(min(2,len(v)) for P in Q.values() for v in P.values()),flush=True)
if len(sys.argv)>1:sys.exit()
CF='cache.json';H=json.load(open(CF)) if os.path.exists(CF) else {}
t0=time.time()
CAP=int(os.environ.get('CAP','18000'))  # 12/26 몫: 다른 스레드와 하루 한도를 나눠 씀
start=len(H)
def run(ns):
    ns=[n for n in ns if n not in H or H[n].get('err')=='net']
    def one(n):
        if time.time()-t0>540 or len(H)>=4623+CAP:return
        r=get(n)
        if r is not None:H[n]=r
    with T(10) as e:list(e.map(one,ns))
run([n for P in Q.values() for v in P.values() for n in {v[0],v[-1]}])
run([n for P in Q.values() for v in P.values() if maj(H.get(v[0])) or maj(H.get(v[-1])) for n in v])
json.dump(H,open(CF,'w'),ensure_ascii=False)
need={n for P in Q.values() for v in P.values() for n in ({v[0],v[-1]}|(set(v) if maj(H.get(v[0])) or maj(H.get(v[-1])) else set()))}
left=sum(n not in H or H[n].get('err')=='net' for n in need);print('남음',left,'받음',len(H),STOP.is_set())
if not left:
    for c in L:json.dump({n:H[n] for v in Q[c].values() for n in v if n in H},open(f'dc/{c}.json','w'),ensure_ascii=False)
    print('완료')
