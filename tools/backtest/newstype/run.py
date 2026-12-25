# 49번째: 뉴스 종류마다 1차가 올랐나. python3 run.py  (자료: ../chain/fetch.py 가 만든 /tmp/rm)
import json,glob,re,os,numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
W='/tmp/rm/';HERE=os.path.dirname(os.path.abspath(__file__));U=json.load(open(W+'uni.json'));rng=np.random.default_rng(49)
C={};V={}
for f in glob.glob(W+'px/*.json'):
    a=np.array(json.load(open(f)),float)
    if len(a)<80:continue
    i=pd.to_datetime(a[:,0],unit='D');k=~i.duplicated();C[f[-11:-5]]=pd.Series(a[k,1],i[k]);V[f[-11:-5]]=pd.Series((a[:,1]*a[:,2])[k],i[k])
P=pd.DataFrame(C).sort_index();P=P[P.notna().sum(axis=1)>500];Va=pd.DataFrame(V).reindex(P.index)
K=pd.Series(json.load(open(W+'ks.json')));K.index=pd.to_datetime(K.index);K=K.reindex(P.index).ffill().values
D=P.index;A=P.ffill(limit=5).values;T,M=A.shape;col={c:i for i,c in enumerate(P.columns)}
val=Va.rolling(20,min_periods=10).mean().values
def cell(p,q):return '뒤' if q>=.05 else '전' if p>=.10 else '안'
def path(j,t,n=120):          # -1일 기준 초과 수익 경로 (0..n)
    e=min(T,t+n+1);b=A[t-1,j]
    return A[t:e,j]/b-1-(K[t:e]/K[t-1]-1)
def pre(j,t):return A[t-1,j]/A[t-21,j]-1-(K[t-1]/K[t-21]-1)
def buy(j,t):return A[t+20,j]/A[t,j]-1-(K[t+20]/K[t]-1)
def cool(x):                  # 꼭대기 뒤 절반 아래로 식은 날까지
    if len(x)<21 or np.isnan(x[:21]).all():return None
    k=int(np.nanargmax(x[:21]));m=x[k]
    if m<.05:return None
    w=np.where(x[k:]<m/2)[0];return (int(w[0]) if len(w) else (999 if len(x)>=121 else None))
def pc(v):return round(float(np.nanmean(v))*100,1)
def news():
    R=[]
    for l in open(HERE+'/news.txt'):
        if l[0]=='#':continue
        ty,d,st,nm,cs=l.strip().split('|');t=int(np.searchsorted(D,pd.Timestamp(d)));J=[col[c] for c in cs.split() if c in col and t>21 and not np.isnan(A[t-21,col[c]])]
        if not J:print('뺌',nm);continue
        x=np.nanmean([np.pad(path(j,t),(0,121-len(path(j,t))),constant_values=np.nan) for j in J],axis=0);p=np.mean([pre(j,t) for j in J])
        L=min(20,T-1-t);q=x[L];full=t+20<T;b=np.mean([buy(j,t) for j in J]) if full else np.nan
        bt=rng.integers(max(22,250),T-21,300);B=[]
        for s in bt:
            jj=[j for j in J if not np.isnan(A[s-21,j])]
            if jj:B.append((np.mean([pre(j,s) for j in jj]),np.mean([path(j,s,20)[-1] for j in jj]),np.mean([buy(j,s) for j in jj])))
        B=np.array(B);c=[cell(*z[:2]) for z in B]
        R.append(dict(종류=ty,날=d,첫거래일=str(D[t].date()),성질=st,뉴스=nm,종목=[P.columns[j] for j in J],이름=[U[P.columns[j]][0] for j in J],각각=[round(float((path(j,t,20))[-1])*100,1) for j in J],앞=round(p*100,1),첫날=round(x[0]*100,1),뒤=round(q*100,1),살수있는뒤=None if np.isnan(b) else round(b*100,1),꼭대기=round(np.nanmax(x[:21])*100,1),꼭대기날=int(np.nanargmax(x[:21])),식은날=cool(x),남은60=None if np.isnan(x[60]) else round(x[60]*100,1),남은120=None if np.isnan(x[120]) else round(x[120]*100,1),칸=cell(p,q) if full else '아직',b뒤=B[:,1].mean()*100,b살=B[:,2].mean()*100,bs=B[:,1].std()*100,b칸={k:c.count(k)/len(c) for k in'뒤전안'}))
    return pd.DataFrame(R)
def tab(d):
    d=d[d.칸!='아직'];n=len(d);z=(d.뒤-d.b뒤);cd=pd.Series([999 if x==999 else x for x in d.식은날 if x is not None and x==x])
    return dict(건=n,뒤에=int((d.칸=='뒤').sum()),전에=int((d.칸=='전').sum()),안=int((d.칸=='안').sum()),뒤비율=round((d.칸=='뒤').mean()*100),아무날뒤=round(d.b칸.map(lambda b:b['뒤']).mean()*100),앞=round(d.앞.mean(),1),첫날=round(d.첫날.mean(),1),뒤평균=round(d.뒤.mean(),1),뒤중앙=round(d.뒤.median(),1),아무날=round(d.b뒤.mean(),1),t=round(z.mean()/z.std()*n**.5,1),살수있는뒤=round(d.살수있는뒤.mean(),1),살중앙=round(d.살수있는뒤.median(),1),남은60=round(d.남은60.median(),1),남은120=round(d.남은120.median(),1),식은날중앙=(float(cd.median()) if len(cd) else None),안식음=int((cd==999).sum()),뛴수=len(cd))
if __name__=='__main__':
    pd.set_option('display.width',250);pd.set_option('display.max_columns',40);pd.set_option('display.max_rows',200)
    N=news();S=pd.DataFrame({k:tab(g) for k,g in N.groupby('종류')}).T.sort_values('뒤평균',ascending=False);S.loc['모두']=tab(N)
    for k,n in(('I','임펄스'),('S','스텝')):S.loc[n]=tab(N[N.성질==k])
    print(S.to_string());print(N.sort_values('뒤')[['종류','첫거래일','성질','뉴스','앞','첫날','뒤','살수있는뒤','식은날','남은60','칸']].to_string())
    N.drop(columns=['bs']).to_json(HERE+'/news49.json',orient='records',force_ascii=False,indent=0);S.to_json(HERE+'/sum49.json',orient='index',force_ascii=False,indent=0)
