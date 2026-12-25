# 1차 → 2차 → 3차 시험. python3 run.py
import json,glob,re,os,collections,numpy as np,pandas as pd
W='/tmp/rm/';U=json.load(open(W+'uni.json'));rng=np.random.default_rng(47)
def nm(s):
    s=re.sub(r'\(주\)|㈜|주식회사|\(유\)|\s|㈔','',s);s=re.sub(r'\(.*?\)','',s);return s.upper()
N={nm(v[0]):c for c,v in U.items()}
AL={'하이닉스반도체':'000660','엘지텔레콤':'032640','LG텔레콤':'032640','SK에너지':'096770','에스케이에너지':'096770','한라공조':'018880','두산엔진':'082740','엘지상사':'001120','LG상사':'001120','대우인터내셔널':'047050','한진중공업':'097230','케이티앤지':'033780','오씨아이':'010060','삼성테크윈':'012450','엘지씨엔에스':'064400','LGCNS':'064400','대우조선해양':'042660','두산중공업':'034020','두산인프라코어':'042670','현대중공업':'329180','에이치디현대중공업':'329180','HSD엔진':'082740','에이치에스디엔진':'082740','STX중공업':'071970','포스코':'005490','현대자동차':'005380','기아자동차':'000270','LG디스플레이':'034220','엘지디스플레이':'034220','에스케이하이닉스':'000660','삼성엔지니어링':'028050','엘지전자':'066570','LG화학':'051910','엘지화학':'051910','대림산업':'000210','SK건설':None,'한화테크윈':'012450','한화에어로스페이스':'012450','현대로템':'064350','엘에스전선':None,'현대일렉트릭앤에너지시스템':'267260','LS산전':'010120','엘에스일렉트릭':'010120','엘지유플러스':'032640','케이티':'030200','에스케이텔레콤':'017670','포스코건설':None,'현대건설기계':'267270','한국항공우주산업':'047810','한국전력공사':'015760','엘지이노텍':'011070','엘지에너지솔루션':'373220','에스케이이노베이션':'096770','포스코케미칼':'003670','포스코퓨처엠':'003670','GS건설':'006360','지에스건설':'006360','에이치디현대일렉트릭':'267260','삼성에스디아이':'006400','에스케이온':None}
N.update({nm(k):v for k,v in AL.items() if v in U})
PRE=[('LGDISPLAY','034220'),('HYNIXSEMICONDUCTOR','000660'),('LIG넥스원','079550'),('엘아이지넥스원','079550'),('SKHYNIX','000660'),('SK텔레콤(','017670'),('삼성전자(','005930'),('SAMSUNGELECTRONICS','005930'),('SAMSUNGSEMICONDUCTOR','005930'),('현대기아자동차','005380'),('LSELECTRIC','010120')]
links=[];tot=0
for f in glob.glob(W+'doc/*.json'):
    c,d,t=json.load(open(f));tot+=1
    m=re.search(r'계약\s?상대(?:방)?\|([^|]+)\|',t)
    if not m or c not in U:continue
    aff=(re.search(r'회사와의 관계\|([^|]+)\|',t) or [0,'-'])[1].strip()
    for p in re.split(r'[,/]|및 ',m[1]):
        q=nm(p);k=N.get(q) or next((v for a,v in PRE if q.startswith(a)),None)
        if k and k!=c:links.append((c,k,d[:10],aff not in('-','','해당사항없음','해당사항 없음','없음')))
L=pd.DataFrame(links,columns='s c d aff'.split());L['d']=pd.to_datetime(L.d);L=L.drop_duplicates(['s','c','d'])
print('공시',tot,'상장 고객 관계',len(L),'납품사',L.s.nunique(),'고객사',L.c.nunique(),'계열',round(L.aff.mean(),2))
C={};V={}
for f in glob.glob(W+os.environ.get('PX','px')+'/*.json'):
    r=json.load(open(f))
    if len(r)<80:continue
    a=np.array(r,float);i=pd.to_datetime(a[:,0],unit='D');s=pd.Series(a[:,1],i);s=s[~s.index.duplicated()];C[f[-11:-5]]=s;V[f[-11:-5]]=pd.Series(a[:,1]*a[:,2],i)[lambda x:~x.index.duplicated()]
P=pd.DataFrame(C).sort_index();P=P[P.notna().sum(axis=1)>500];Va=pd.DataFrame(V).reindex(P.index)
col={c:i for i,c in enumerate(P.columns)};D=P.index;A=P.values;T,M=A.shape
val=Va.rolling(20,min_periods=10).mean().values;ok=(val>=3e8)&(A>=1000)
r20=np.full(A.shape,np.nan);r20[20:]=A[20:]/A[:-20]-1
def xs(r):
    m=np.where(ok,r,np.nan);m=np.clip(m,-1,3);return r-np.nanmean(m,axis=1,keepdims=True)
X=xs(r20);H=(20,60,120);quiet=ok&(X<=.05);F={};B={};BA={}
for h in H:
    f=np.full(A.shape,np.nan);f[:T-1-h]=A[1+h:]/A[1:T-h]-1;f=np.where(f>5,5,f);F[h]=f
    with np.errstate(all='ignore'):
        B[h]=np.nanmean(np.where(quiet,f,np.nan),axis=1);BA[h]=np.nanmean(np.where(ok,f,np.nan),axis=1)
def events(j,cd=60):
    o=[];last=-999
    for t in np.where(X[:,j]>=.15)[0]:
        if t-last>=cd and t>0 and not X[t-1,j]>=.15 and ok[t,j]:o.append(t);last=t
    return o
start=np.searchsorted(D,pd.Timestamp(os.environ.get('FROM','2015-01-01')))
LK=collections.defaultdict(list)   # 고객 → [(납품, 시작 idx, 끝 idx, 계열)]
for s,c,d,a in L.itertuples(index=False):
    if s in col and c in col:LK[col[c]].append((col[s],np.searchsorted(D,d,side='right'),np.searchsorted(D,d+pd.Timedelta(days=365)),a))
def sup(LK,j,t):return {s:a for s,b,e,a in LK.get(j,()) if b<=t<e}
EV={j:events(j) for j in range(M)}
def build(LK):
    t1,t2,t2up,t3=[],[],[],[]
    for j in list(LK):
        for t in EV[j]:
            if t<start:continue
            S=sup(LK,j,t)
            if not S:continue
            t1.append((t,j,0))
            for s,a in S.items():
                if not ok[t,s]:continue
                if X[t,s]<=.05:t2.append((t,s,a))
                elif X[t,s]>=.15:t2up.append((t,s,a))
                for u in EV[s]:
                    if t<=u<=t+120:
                        for z,b in sup(LK,s,u).items():
                            if quiet[u,z] and z!=j:t3.append((u,z,b))
                        break
    return [sorted(set(x)) for x in(t1,t2,t2up,t3)]
def tst(E,h,base):
    d=pd.DataFrame([(D[t],F[h][t,j],base[h][t]) for t,j,_ in E],columns=['d','f','b']).dropna()
    if len(d)<10:return dict(n=len(d))
    d['x']=d.f-d.b;g=d.groupby(d.d.dt.to_period('M')).x.mean()
    # 60일 겹침: 달 평균에 뉴이-웨스트
    q=max(1,round(h/21));z=(g-g.mean()).values;n=len(z);v=(z@z)/n+2*sum((1-k/(q+1))*(z[k:]@z[:-k])/n for k in range(1,q+1));
    k=max(1,int(len(d)*.01));y=np.sort(d.x)[:-k]
    e=d.d<'2021';return dict(n=len(d),달=n,차이=round(d.x.mean()*100,1),중앙=round(d.x.median()*100,1),t=round(g.mean()/np.sqrt(v/n),1),달평균=round(g.mean()*100,1),앞=round(d.x[e].mean()*100,1),뒤=round(d.x[~e].mean()*100,1),상위1뺌=round(y.mean()*100,1),이김=round((d.x>0).mean()*100),실제오름=round((d.f>0).mean()*100))
def fk(k):
    g=np.random.default_rng(4700+k);cs=list(LK);p=g.permutation(len(cs));E=[]
    for i,c in enumerate(cs):
        for t in EV[cs[p[i]]]:
            if t>=start:E+=[(t,s,a) for s,a in sup(LK,c,t).items() if quiet[t,s] and s!=cs[p[i]]]
    return tst(sorted(set(E)),60,B)['차이']
if __name__=='__main__':
    R=build(LK);out={}
    for n,E,b in zip(['1차(고객사 따라 사기, 전체와 비교)','2차 조용','2차 이미 오름(전체와 비교)','3차 조용'],R,[BA,B,BA,B]):
        for h in H:out[f'{n} {h}일']=tst(E,h,b)
    E=[e for e in R[1] if not e[2]];out['2차 조용, 계열 뺌 60일']=tst(E,60,B)
    from multiprocessing import Pool
    with Pool(4) as p:fake=p.map(fk,range(200))
    out['가짜 관계 200번 60일 차이']=[round(float(np.percentile(fake,q)),1) for q in(5,50,95)];out['진짜가 이긴 비율']=float(np.mean(out['2차 조용 60일']['차이']>np.array(fake)))
    for k,v in out.items():print(k,v)
    json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/res47.json','w'),ensure_ascii=False,indent=0)
