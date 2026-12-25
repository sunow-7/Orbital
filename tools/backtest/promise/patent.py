# 44: 특허권 취득 공시 뒤 60·240 거래일 (36번째 run.py 와 같은 잣대)
import json,glob,os,re,sys,numpy as np,pandas as pd,warnings;warnings.simplefilter('ignore')
W=sys.argv[1];K={}
for f in glob.glob(W+'/px44/*.json'):
    c=os.path.basename(f)[:-5];r=json.load(open(f))
    if len(r)>60 and os.path.exists(f'{W}/dis/{c}.json'):
        d=pd.DataFrame(r,columns=['d','p','v']);d.index=pd.to_datetime(d.d);K[c]=d
F=pd.DataFrame({c:x.p for c,x in K.items()}).sort_index();V=pd.DataFrame({c:x.p*x.v/1e8 for c,x in K.items()}).reindex(F.index)
r=F.ffill().pct_change(fill_method=None);r=r.mask(r.abs()>.35,0);p=(1+r.fillna(0)).cumprod().where(F.ffill().notna()).values
E=((V.fillna(0).rolling(20).mean()>=5)&(F>=1000)).values;D=F.index
def fw(h):x=np.full_like(p,np.nan);x[:-h]=p[h:]/p[:-h]-1;return np.where(E,x,np.nan)
R={h:fw(h) for h in(60,240)};pre=np.full_like(p,np.nan);pre[21:]=p[20:-1]/p[:-21]-1;pre=np.where(E,pre,np.nan)
U={h:np.nanmean(x,1) for h,x in R.items()};M=np.nanmedian(R[240],1);UP=np.nanmean(pre,1)
X=re.compile('정정|자회사|종속회사|철회|해지');O=[];nall=0
for j,c in enumerate(F):
    H=[];last=-99
    for dt,t in sorted(json.load(open(f'{W}/dis/{c}.json'))):
        if '특허' not in t or X.search(t) or dt<'2013':continue
        nall+=1;d=pd.Timestamp(dt[:10]);H.append(d);n=sum(1 for z in H if (d-z).days<=365);i=D.searchsorted(d,side='right')
        if i>=len(D) or i-last<60:continue
        last=i
        if E[i,j]:O.append((c,D[i],pre[i,j]-UP[i],R[60][i,j]-U[60][i],R[240][i,j]-U[240][i],R[240][i,j]-M[i],R[240][i,j],n))
O=pd.DataFrame(O,columns='c d pre a60 a240 m240 r240 n'.split());O['y']=O.d.dt.year;O=O[(O.y>=2014)&(O.y<=2025)&O.a240.notna()]
def nw(x,L=12):
    e=x-x.mean();s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,min(L,len(e)-1)+1));return x.mean()/np.sqrt(max(s,1e-12)/len(e))
def s(n,q):
    a=q.a240;m=q.groupby(q.d.dt.to_period('M')).a240.mean().values;cut=a[a<a.quantile(.99)]
    print(n,len(q),'회사',q.c.nunique(),'| 앞20일 %+.1f 60일 %+.1f 240일 %+.1f (14~19 %+.1f, 20~25 %+.1f) 중앙 %+.1f 상위1%%빼면 %+.1f t %.1f | 실제 오른 비율 %.0f%%'%tuple([q.pre.mean()*100,q.a60.mean()*100,a.mean()*100,a[q.y<=2019].mean()*100,a[q.y>2019].mean()*100,q.m240.median()*100,cut.mean()*100,nw(m),(q.r240>0).mean()*100]))
print('종목',len(K),'특허 공시',nall);x=R[240][(D.year>=2014)&(D.year<=2025)];print('아무 종목 오른 비율 %.0f%%'%(100*np.mean(x[~np.isnan(x)]>0)))
s('특허 취득',O);s('1년에 3건 이상',O[O.n>=3]);s('1~2건',O[O.n<3])
