import io,contextlib
src=open('test.py').read().split("Y=[2023")[0].replace("def form(y):\n    m=f'{y}-04'","def form(y,m):")
src=src.replace("def form(y,m):;","def form(y,m):\n   ")
exec(src)
last=P.index[-1]; ms=[m for m in P.index if '2024-04'<=m<last]; A={};B={};n=[]
for m in ms:
    y=int(m[:4])-(m[5:]<'04'); u=form(y,m); i=P.index.get_loc(m); hi=P.iloc[i-11:i+1][u.index].max(); dr=P.loc[m,u.index]/hi-1
    c=u[dr<=-.35]; g=c[(c.Z>=u.Z.quantile(.6))&(c.dop>=0)&(c.ep>0)]; A[m]=list(g.index);B[m]=list(c.index.difference(g.index)); n.append((m,len(g),len(c)))
def cal(S):
    o={}
    for j,m in enumerate(P.index):
        prev=[S[q] for q in P.index[max(0,j-12):j] if q in S and S[q]]
        if not prev: continue
        x=[RET.loc[m,s].fillna(0).mean() for s in prev]; o[m]=sum(x)/len(x)
    return pd.Series(o)-C/12
a,b=cal(A),cal(B); d=(a-b).dropna(); print('신호 수',sum(x[1] for x in n),'고유',len(set(sum(A.values(),[]))),'비교',sum(x[2]-x[1] for x in n)); print(n)
for k,x in(('사고+맷집',a),('나머지 급락',b),('KOSPI',kr[a.index])): cum=(1+x).cumprod();print(k,'달평균 %.2f 누적 %.1f 변동 %.2f 낙폭 %.1f'%(x.mean()*100,cum.iloc[-1]*100-100,x.std()*100,(cum/np.maximum(cum.cummax(),1)-1).min()*100))
h=len(d)//2; print('차이 %.2f t=%.2f 앞 %.2f 뒤 %.2f 달수 %d'%(d.mean()*100,d.mean()/d.std()*len(d)**.5,d[:h].mean()*100,d[h:].mean()*100,len(d)))
def one(S): return pd.Series([P[s].loc[m:].iloc[:13].ffill().pipe(lambda p:p.iloc[-1]/p.iloc[0]-1) for m in ms if P.index.get_loc(m)+12<len(P) for s in S[m]])
for k,S in(('사고+맷집',A),('나머지',B)): z=one(S);print(k,'12개월 채운 건',len(z),'평균 %.1f 중앙 %.1f 승률 %.0f%% 반토막 %.0f%%'%(z.mean()*100,z.median()*100,(z>0).mean()*100,(z<-.5).mean()*100))
