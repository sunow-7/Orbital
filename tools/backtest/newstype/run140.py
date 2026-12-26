# 140번째: 뉴스 363건을 예고/실제, 한 번/이어짐으로 나눠 다시 셈. python3 run140.py  (기준 criteria140.md)
from run import *
R=np.random.default_rng(140);Q=pd.PeriodIndex(D,freq='Q').astype(str)
def med(t,n):                                   # 모든 종목의 가운데 수익
    x=A[t+n]/A[t]-1;return np.nanmedian(x)
def ret(J,t,n):
    if t+n>=T or t<0:return (np.nan,)*3
    r=np.nanmean([A[t+n,j]/A[t,j]-1 for j in J]);return r,r-(K[t+n]/K[t]-1),r-med(t,n)
# 계약 공시(매출 10% 이상)
CT={}
for f in glob.glob(W+'doc/*.json'):
    try:c,d,x=json.load(open(f))[:3]
    except Exception:continue
    h=x[:60]
    if '공급계약' not in h or '유동성' in h or '정정' in h or '자회사' in h or c not in col:continue
    r=re.search(r'매출액 ?대비\(%\)\|([\d.,]+)',x)
    try:p=float(r[1].replace(',',''))
    except Exception:continue
    if p>=10:
        t=int(np.searchsorted(D,pd.Timestamp(d[:10])))
        if t<T:CT.setdefault(col[c],set()).add(t)
CT={j:np.array(sorted(v)) for j,v in CT.items()}
def follow(J,t,n=60):return any(((CT[j]>t)&(CT[j]<=t+n)).any() for j in J if j in CT)
F={tuple(l.strip().split('|')) for l in open(HERE+'/forward140.txt')}
E=[]
for src,fn in((49,'news49.json'),(51,'news51.json')):
    for r in json.load(open(HERE+'/'+fn)):
        if r['칸']=='아직':continue
        t=int(np.searchsorted(D,pd.Timestamp(r['날'])));J=[col[c] for c in r['종목']]
        a20,k20,m20=ret(J,t,20);a60,k60,m60=ret(J,t,60);p=(r['날'],r['뉴스'])
        s=R.integers(max(T//20,22),T-61,200);B=[]
        for u in s:
            jj=[j for j in J if not np.isnan(A[u-1,j])]
            if jj:B.append((follow(jj,u),)+tuple(ret(jj,u,20))+tuple(ret(jj,u,60)))
        B=np.array(B,float);y,n=B[B[:,0]==1],B[B[:,0]==0]
        E.append(dict(src=src,종류=r['종류'],뉴스=r['뉴스'],t=t,J=J,q=Q[t],F=p in F,이어짐=follow(J,t) if t+60<T else None,앞=r['앞'],뒤=r['뒤'],칸=r['칸'],a20=a20,k20=k20,m20=m20,a60=a60,k60=k60,m60=m60,b20=B[:,2].mean(),bm20=B[:,3].mean(),bm60=np.nanmean(B[:,6]),b칸=r['b칸']['뒤'],by=np.nanmean(y[:,6]) if len(y)>9 else np.nan,bn=np.nanmean(n[:,6]) if len(n)>9 else np.nan))
E=pd.DataFrame(E);miss=F-set(zip([str(D[t].date()) for t in E.t],E.뉴스));print('F 표시',E.F.sum(),'/',len(F))
last=[];keep=[]
for i,r in E.sort_values('t').iterrows():
    if not any(r.t-t<60 and set(J)&set(r.J) for t,J in last):keep.append(i);last.append((r.t,r.J))
E['홀로']=E.index.isin(keep)
def ci(x,y,v,fn=np.nanmean,n=2000):             # 분기 묶음으로 다시 뽑은 차이의 95% 범위
    q=sorted(set(x.q)|set(y.q));gx={k:g[v].values for k,g in x.groupby('q')};gy={k:g[v].values for k,g in y.groupby('q')};o=[]
    for _ in range(n):
        s=R.choice(q,len(q));a=[gx[k] for k in s if k in gx];b=[gy[k] for k in s if k in gy]
        if a and b:o.append(fn(np.concatenate(a))-fn(np.concatenate(b)))
    return np.nanpercentile(o,[2.5,97.5])
def line(nm,d):
    z=d.dropna(subset=['k60']);print(f"{nm:<22}{len(d):4d} 앞{d.앞.mean():6.1f} 뒤에오름 {(d.칸=='뒤').mean()*100:3.0f}% (아무날 {d.b칸.mean()*100:3.0f}) | 산뒤20 코스피차 평균{d.k20.mean()*100:6.1f} 중앙{d.k20.median()*100:6.1f} 보통종목차 중앙{d.m20.median()*100:6.1f} 올랐나{(d.a20>0).mean()*100:3.0f} 이겼나{(d.k20>0).mean()*100:3.0f} 보통이김{(d.m20>0).mean()*100:3.0f} | 60일 n{len(z)} 중앙{z.k60.median()*100:6.1f} 보통차{z.m60.median()*100:6.1f} 이겼나{(z.k60>0).mean()*100:3.0f} 보통이김{(z.m60>0).mean()*100:3.0f}")
def two(nm,x,y):
    print(f'── {nm}');E['w뒤']=0
    for v,lab in(('뒤칸','뒤에오름%'),('k20','산뒤20 코스피차'),('m20','산뒤20 보통종목차'),('k60','산뒤60 코스피차'),('m60','산뒤60 보통종목차')):
        for z in(x,y):z['뒤칸']=(z.칸=='뒤')*1.
        xx,yy=x.dropna(subset=[v]),y.dropna(subset=[v]);c=ci(xx,yy,v);print(f'   {lab}: 차이 {100*(xx[v].mean()-yy[v].mean()):.1f} [{100*c[0]:.1f}, {100*c[1]:.1f}]')
print('이어짐 겹침: 홀로',E.홀로.sum())
for nm,d in(('49 기억',E[E.src==49]),('51 규칙',E[E.src==51]),('모두',E),('안 겹치는 것만',E[E.홀로])):line(nm,d)
print('\n① 예고/실제')
for nm,d in(('49',E[E.src==49]),('51 (계약 빼고)',E[(E.src==51)&(E.종류!='큰 계약')]),('모두(51계약 빼고)',E[(E.src==49)|(E.종류!='큰 계약')]),('안 겹침',E[E.홀로&((E.src==49)|(E.종류!='큰 계약'))])):
    x,y=d[d.F].copy(),d[~d.F].copy();line(nm+' 예고',x);line(nm+' 실제',y);two(nm+' 예고−실제',x,y)
for ty in('휴전·화해','유력 인물','정책·지원금','신기술'):
    d=E[E.종류==ty];line(ty+' 예고',d[d.F]);line(ty+' 실제',d[~d.F]) if (~d.F).any() else None
print('\n② 한 번/이어짐 (나중에야 앎)')
G=E[E.이어짐.notna()].copy();G['이어짐']=G.이어짐.astype(bool)
for nm,d in(('49',G[G.src==49]),('51 계약 빼고',G[(G.src==51)&(G.종류!='큰 계약')]),('51 계약',G[(G.src==51)&(G.종류=='큰 계약')]),('모두',G),('안 겹침',G[G.홀로])):
    x,y=d[d.이어짐].copy(),d[~d.이어짐].copy();line(nm+' 이어짐',x);line(nm+' 한 번',y);two(nm+' 이어짐−한 번',x,y)
    z=d.dropna(subset=['by','bn']);print(f'   같은 종목 아무 날의 이어짐−한 번 (60일 보통종목차): {100*(z.by-z.bn).mean():.1f}  (n {len(z)})')
print('\n③ 뉴스 뒤 첫 계약 공시를 다음 거래일 종가에 사기')
H=[];C=[];ev={}
for r in E[E.종류!='큰 계약'].itertuples():
    for j in r.J:ev.setdefault(j,[]).append((r.t,r.src,r.뉴스))
done=set()
for r in E[E.종류!='큰 계약'].itertuples():
    f=[(CT[j][(CT[j]>r.t)&(CT[j]<=r.t+60)][0],j) for j in r.J if j in CT and ((CT[j]>r.t)&(CT[j]<=r.t+60)).any()]
    if f:
        t,j=min(f)
        if (t,j) in done:continue
        done.add((t,j));H.append((r.src,t,j,r.뉴스))
for j,L in ev.items():
    prev=-99
    for t in CT.get(j,[]):
        if not any(0<t-u<=60 for u,_,_ in L) and t-prev>20:C.append((0,t,j,''));prev=t
def tb(L):
    o=[]
    for s,t,j,n in L:
        if t+1<T:
            a=ret([j],t+1,20);b=ret([j],t+1,60);o.append(dict(src=s,t=t,j=j,뉴스=n,q=Q[t],a20=a[0],k20=a[1],m20=a[2],a60=b[0],k60=b[1],m60=b[2]))
    return pd.DataFrame(o)
H,C=tb(H),tb(C)
for nm,d in(('뉴스 뒤 첫 계약',H),('  49 뉴스',H[H.src==49]),('  51 뉴스',H[H.src==51]),('뉴스 없던 계약',C)):
    x=d.dropna(subset=['k20']);z=d.dropna(subset=['k60']);print(nm,len(x),'20일 코스피차 평균/중앙 %.1f/%.1f 보통차중앙 %.1f 이김 %.0f%% | 60일 n%d %.1f/%.1f 보통차 평균/중앙 %.1f/%.1f 올랐나 %.0f 이김 %.0f 보통이김 %.0f'%(x.k20.mean()*100,x.k20.median()*100,x.m20.median()*100,(x.k20>0).mean()*100,len(z),z.k60.mean()*100,z.k60.median()*100,z.m60.mean()*100,z.m60.median()*100,(z.a60>0).mean()*100,(z.k60>0).mean()*100,(z.m60>0).mean()*100))
for v in('k20','m20','k60','m60'):
    a,b=H.dropna(subset=[v]),C.dropna(subset=[v]);print('  ',v,'차이 %.1f'%(100*(a[v].mean()-b[v].mean())),100*ci(a,b,v))
crash=lambda t:t+60<T and K[t:t+61].min()/K[t]-1<=-.10
print('\n60일 안에 코스피가 10%% 넘게 빠진 뉴스: %d건'%sum(crash(t) for t in E.t));line('무너진 때',E[[crash(t) for t in E.t]]);line('아닌 때',E[[not crash(t) for t in E.t]])
E.drop(columns=['J']).to_json(HERE+'/news140.json',orient='records',force_ascii=False,indent=0)
