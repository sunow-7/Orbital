import json,glob,os,re,numpy as np,pandas as pd
W='/tmp/w/'; K={}
for f in glob.glob(W+'px/*.json'):
    r=json.load(open(f))
    if len(r)>60: c=os.path.basename(f)[:-5]; a=np.array(r,float); K[c]=pd.DataFrame({'p':a[:,1],'v':a[:,1]*a[:,2]/1e8},index=a[:,0].astype(int)).groupby(level=0).last()
K={c:x for c,x in K.items() if os.path.exists(W+f'dis/{c}.json')}
F=pd.DataFrame({c:x.p for c,x in K.items()}).sort_index(); V=pd.DataFrame({c:x.v for c,x in K.items()}).sort_index()
ok=F.notna().sum(axis=1)>F.shape[1]*.2; F,V=F[ok],V[ok]; live=F.notna()
r=F.ffill().pct_change(fill_method=None); r=r.mask(r.abs()>.35,0); P=(1+r.fillna(0)).cumprod().where(F.ffill().notna())
el=(V.fillna(0).rolling(20).mean()>=5)&(F>=1000)&live; D=F.index.values; cols={c:i for i,c in enumerate(F)}; p=P.values; E=el.values
def fw(h): x=np.full_like(p,np.nan); x[:-h]=p[h:]/p[:-h]-1; return np.where(E,x,np.nan)
R={h:fw(h) for h in(60,240)}; pre=np.full_like(p,np.nan); pre[21:]=p[20:-1]/p[:-21]-1; pre=np.where(E,pre,np.nan)
import warnings; warnings.simplefilter('ignore')
U={h:np.nanmean(x,1) for h,x in R.items()}; M={h:np.nanmedian(x,1) for h,x in R.items()}; UP=np.nanmean(pre,1)
T=[('공급계약',r'공급계약\s*체결'),('시설투자',r'신규\s*시설투자'),('자사주 소각',r'주식\s*소각'),('자사주 팔기',r'자기주식\s*처분\s*결정'),('자사주 사기',r'자기주식\s*취득\s*(신탁계약\s*체결\s*)?결정'),('유상증자',r'유상증자\s*결정'),('무상증자',r'무상증자\s*결정'),('전환사채',r'(전환사채|신주인수권부사채).*발행\s*결정'),('잠정실적',r'잠정\)?\s*실적'),('손익 크게 변함',r'손익구조'),('최대주주 바뀜',r'최대주주\s*변경$|최대주주\s*변경\('),('지분 사기',r'타법인.*(취득\s*결정)'),('투자경고',r'투자경고\s*종목\s*지정(?!\s*해제|\s*예고)'),('IR 개최',r'기업설명회')]
X=re.compile(r'정정|자회사|종속회사|철회|해지|해제|예고'); O=[];cnt=0
for c in cols:
    last={}
    for dt,t in sorted(json.load(open(W+f'dis/{c}.json'))):
        if dt<'2013-12' or X.search(t): continue
        for n,q in T:
            if re.search(q,t):
                i=np.searchsorted(D,pd.Timestamp(dt[:10]).toordinal()-719163,side='right')
                if i>=len(D) or (n in last and i-last[n]<60): break
                last[n]=i;j=cols[c]
                if E[i,j]: O.append((n,c,i,pd.Timestamp(int(D[i]),unit='D'),pre[i,j]-UP[i],*[R[h][i,j]-U[h][i] for h in R],*[R[h][i,j]-M[h][i] for h in R]))
                break
O=pd.DataFrame(O,columns='n c i d pre a60 a240 m60 m240'.split()); O['y']=O.d.dt.year; O=O[(O.y>=2014)]
def nw(x,L=12):
    e=x-x.mean(); s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,min(L,len(e)-1)+1)); return x.mean()/np.sqrt(max(s,1e-12)/len(e))
print('종목',len(cols),'일',len(D),'사건',len(O)); S={}
for n,_ in T:
    q=O[(O.n==n)&O.a240.notna()&(O.y<=2025)]
    if len(q)<30: print(n,len(q),'적음');continue
    m=q.groupby(q.d.dt.to_period('M')).a240.mean().values; a,b=q[q.y<=2019],q[q.y>2019]
    s=dict(n=len(q),stocks=int(q.c.nunique()),pre=q.pre.mean()*100,a60=q.a60.mean()*100,a240=q.a240.mean()*100,find=a.a240.mean()*100,check=b.a240.mean()*100,med=q.m240.median()*100,win=(q.m240>0).mean()*100,t=nw(m)); sg=np.sign(s['a240'])
    s['ok']=bool(sg*s['find']>0 and sg*s['check']>0 and sg*s['t']>=2.9 and sg*s['med']>0); S[n]=s
    print(n,{k:(round(v,1) if isinstance(v,float) else v) for k,v in s.items()})
json.dump(S,open(os.path.dirname(os.path.abspath(__file__))+'/res36.json','w'),ensure_ascii=False,indent=1)
