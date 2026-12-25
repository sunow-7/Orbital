# 50번째. PX=px0 FROM=2008-01-01 python3 sync50.py 2008 2014 / python3 sync50.py 2015 2026
import sys
from run import *
NOAFF=os.environ.get('NOAFF')
if NOAFF:
    for c in list(LK):LK[c]=[x for x in LK[c] if not x[3]]
ya,yb=int(sys.argv[1]),int(sys.argv[2]);g=np.random.default_rng(50)
r=np.full(A.shape,np.nan);r[1:]=A[1:]/A[:-1]-1;r=np.where(np.abs(r)>.35,np.nan,r);mk=np.nanmean(np.where(ok,r,np.nan),axis=1);Y=D.year.values
FL=np.array([1 if len(x) else 0 for x in []])
def cor(a,b):
    m=~np.isnan(a)&~np.isnan(b)
    return np.corrcoef(a[m],b[m])[0,1] if m.sum()>=100 else np.nan
CR=X>=.15
fst=[np.where(CR[:,j])[0] for j in range(M)]
def when(t,s):   # 2차가 +15%p에 닿은 날까지 (−5..120)
    w=fst[s];k=np.searchsorted(w,t-5);return (w[k]-t) if k<len(w) and w[k]-t<=120 else None
def lab(ds):
    n=len(ds);return [sum(d is not None and d<=5 for d in ds)/n,sum(d is not None and d>5 for d in ds)/n,float(np.median([d for d in ds if d is not None and d>5] or [np.nan]))] if n else [np.nan]*3
out=[]
for y in range(ya,yb+1):
    ix=np.where(Y==y)[0];a,b=ix[0],ix[-1]+1;e={}
    def res(j):
        if j not in e:
            x=r[a:b,j];m=~np.isnan(x)&~np.isnan(mk[a:b])
            if m.sum()<100:e[j]=np.full(b-a,np.nan)
            else:
                B=np.polyfit(mk[a:b][m],x[m],1);e[j]=x-B[0]*mk[a:b]-B[1]
        return e[j]
    pr={(j,s) for j in LK for s,p,q,_ in LK[j] if p<b-60 and q>a+60};cs=sorted({j for j,_ in pr});R=[];Fk=[];L1=[];LF=[]
    for j,s in pr:
        x,z=res(j),res(s);R.append(cor(x,z));L1.append(np.nansum([cor(x[:-k],z[k:]) for k in range(1,6)]))
        u=[c for c in g.choice(cs,3) if c!=j and c!=s]
        for c in u:x=res(c);Fk.append(cor(x,z));LF.append(np.nansum([cor(x[:-k],z[k:]) for k in range(1,6)]))
    d2=[];d3=[];b2=[]
    for j in LK:
        for t in EV[j]:
            if not(max(a,25)<=t<b) or t+120>=T and y!=2026:continue
            if t+120>=T:continue
            S=[s for s in sup(LK,j,t) if ok[t,s]]
            if not S:continue
            d2+=[when(t,s) for s in S]
            third={z for s in S for z in sup(LK,s,t) if z!=j and ok[t,z] and z not in S};d3+=[when(t,z) for z in third]
            c=np.where(ok[t])[0];b2+=[when(t,s) for s in g.choice(c,30)]
    out.append([y,len(pr),np.nanmean(R),np.nanmean(Fk),np.nanmean(L1),np.nanmean(LF),len(d2),*lab(d2),*lab(b2),len(d3),*lab(d3)])
C='해 짝 r0 r0가짜 r늦음 r늦음가짜 사건 함께2 뒤2 날2 함께아무 뒤아무 날아무 사건3 함께3 뒤3 날3'.split()
S=pd.DataFrame(out,columns=C);S.to_json(f'/tmp/rm/sync_{ya}{NOAFF or ""}.json',orient='records',force_ascii=False);pd.set_option('display.width',250);print(S.round(3).to_string())
