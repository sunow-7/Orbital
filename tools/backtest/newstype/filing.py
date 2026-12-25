# 49번째 ②: 모든 상장사의 거래소 공시 종류마다. python3 filing.py
from run import *
ok=(val>=3e8)&(P.values>=1000);KX=K
R={}
for f in glob.glob(W+'doc/*.json'):
    c,d,t=json.load(open(f));m=re.search(r'매출액\s?대비\s?\(%\)\|([\d.,]+)\|',t)
    if m:R[os.path.basename(f)[:-5]]=float(m[1].replace(',',''))
def ty(t,i):
    if re.search('정정|철회|해지|취소|자회사|종속회사|결과|해제|진행',t):return None
    if re.search('공급계약',t):
        r=R.get(str(i));return None if r is None else '계약 10% 미만' if r<10 else '계약 10~50%' if r<50 else '계약 50% 이상'
    for k,p in(('시설투자','신규시설투자'),('자사주 취득','자기주식\s?취득'),('특허 취득','특허권\s?취득'),('다른 회사 지분 취득','타법인.*취득결정'),('유상증자','유상증자\s?결정'),('전환사채','전환사채.*발행\s?결정'),('생산중단','생산중단'),('최대주주 변경','^[^ ]* ?최대주주\s?변경$')):
        if re.search(p,t):return k
E={};dd=D.values
for f in glob.glob(W+'dis/*.json'):
    c=f[-11:-5]
    if c not in col:continue
    for d,t,i in sorted(json.load(open(f))):
        k=ty(t,i)
        if not k or d<'2015':continue
        x=np.datetime64(d[:10]);j=int(np.searchsorted(dd,x));j+=(j<T and dd[j]==x and d[11:16]>='15:30')
        L=E.setdefault((k,c),[])
        if 22<=j<T-20 and not(L and j-L[-1][0]<20) and ok[j-1,col[c]]:L.append((j,i))
r=lambda a,b:(A[b]/A[a]-1)                 # 종목 전체
EX={}
def ex(a,b,j):return A[b,j]/A[a,j]-1-(KX[b]/KX[a]-1)
out={};ev=[]
good={j:np.where(ok[:,j])[0] for j in range(M)};good={j:g[(g>=22)&(g<T-21)] for j,g in good.items()}
for k in dict.fromkeys(x[0] for x in sorted(E)):
    t=[];s=[];ids=[]
    for (kk,c),L in E.items():
        if kk==k:
            for j,i in L:t.append(j);s.append(col[c]);ids.append(i)
    t=np.array(t);s=np.array(s);p=ex(t-21,t-1,s);q=ex(t-1,t+20,s);d0=ex(t-1,t,s);b=ex(t,t+20,s)
    bt=np.array([[rng.choice(good[j]) for _ in range(10)] for j in s]);js=np.repeat(s,10);bt=bt.ravel()
    bp=ex(bt-21,bt-1,js);bq=ex(bt-1,bt+20,js);bb=ex(bt,bt+20,js)
    e60=np.where(t+59<T,ex(t-1,np.minimum(t+59,T-1),s),np.nan);e120=np.where(t+119<T,ex(t-1,np.minimum(t+119,T-1),s),np.nan)
    g=pd.Series(q-bq.reshape(-1,10).mean(1)).groupby(D[t].to_period('M')).mean()
    cd=[cool(path(j,u)) for u,j in zip(t,s)];cd=[x for x in cd if x is not None]
    A5=(q>=.05);B4=(p>=.10)&~A5
    ba=bq>=.05;bb4=(bp>=.10)&~ba
    out[k]=dict(건=len(t),뒤=round(A5.mean()*100),전=round(B4.mean()*100),안=round((~A5&~B4).mean()*100),아무날뒤=round(ba.mean()*100),아무날전=round(bb4.mean()*100),앞=pc(p),아무날앞=pc(bp),첫날=pc(d0),뒤평균=pc(q),아무날=pc(bq),뒤중앙=round(float(np.median(q))*100,1),t=round(g.mean()/g.std()*len(g)**.5,1),살수있는뒤=pc(b),아무날살=pc(bb),살중앙=round(float(np.median(b))*100,1),남은60=round(float(np.nanmedian(e60))*100,1),남은120=round(float(np.nanmedian(e120))*100,1),식은날중앙=float(np.median(cd)),뛴비율=round(len(cd)/len(t)*100))
    ev+=[[str(D[a].date()),P.columns[c],k,int(i),round(x*100,1),round(y*100,1)] for a,c,i,x,y in zip(t,s,ids,p,q)]
S=pd.DataFrame(out).T.sort_values('뒤평균',ascending=False);pd.set_option('display.width',260);print(S.to_string());S.to_json(HERE+'/filing49.json',orient='index',force_ascii=False,indent=0)
json.dump(dict(열=['날','코드','종류','공시번호','앞','뒤'],줄=ev),open('/tmp/rm/filing-events.json','w'),ensure_ascii=False)
