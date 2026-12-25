# 덤 확인(결과를 본 뒤에 더함): 같은 날 아무 종목 / 앞 60일 움직임이 비슷한 종목으로 바꿔 끼우기, 종목 단위 다시 뽑기
import os;exec(open(os.path.dirname(os.path.abspath(__file__))+'/run.py').read().split("json.dump(S")[0])
g=np.random.default_rng(37);print('-----')
def rob(n,O):
    q=O[O.a240.notna()&O.pre.notna()];a=q.a240.values;obs=a.mean();N=2000;Z=[[],[]]
    for i,c in zip(q.i,q.c):
        ok=np.isfinite(R[240][i])&np.isfinite(pre[i]);J=np.where(ok)[0];J=J[J!=col[c]]
        near=J[np.argsort(abs(pre[i,J]-pre[i,col[c]]))[:30]]
        for z,s in zip(Z,(J,near)):z.append(R[240][i,g.choice(s,N)]-A[240][i])
    k=max(1,len(a)//100);tr=lambda x:np.sort(x,0)[:-k].mean(0)
    for nm,z in zip(('같은 날 아무 종목','앞 60일 비슷한 종목'),Z):
        z=np.array(z);m=z.mean(0);t=tr(z);md=np.median(z,0)
        print(n,'|',nm,'| 실제',round(obs*100,1),'대역 평균',round(m.mean()*100,1),'p',round(min((m>=obs).mean(),(m<=obs).mean()),4),'| 1%뺌 실제',round(tr(a)*100,1),'대역',round(t.mean()*100,1),'p',round(min((t>=tr(a)).mean(),(t<=tr(a)).mean()),4),'| 중앙 실제',round(np.median(a)*100,1),'대역',round(np.median(md)*100,1),'p',round(min((md>=np.median(a)).mean(),(md<=np.median(a)).mean()),4))
    G=[x.a240.values for _,x in q.groupby('c')];b=[np.concatenate([G[k] for k in g.integers(0,len(G),len(G))]).mean() for _ in range(4000)]
    print('   종목 단위 95%',np.round(np.percentile(b,[2.5,97.5])*100,1))
    ns=q[~q.y.isin([2014])];print('   2014 뺌',round(ns.a240.mean()*100,1),'| 양수 연도',(q.groupby('y').a240.mean()>0).sum(),'/',q.y.nunique(),'| 상위 5',[(U0[c][0],str(d.date()),round(v*100)) for c,d,v in q.nlargest(5,'a240')[['c','d','a240']].values])
rob('매수',pick(B));rob('매도',pick(ev[(ev.k=='sell')&~ev.inst]))
print(B.sample(5,random_state=1).to_string())
