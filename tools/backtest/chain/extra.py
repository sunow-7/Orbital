# 결과를 본 뒤 더 본 것 (판정에 안 씀): 같은 날 대조군의 이긴 비율, 오른 종목끼리 비교, 가짜 관계와의 차이 나이별
import numpy as np,json
from run import *
R=build(LK);f=F[60];up=ok&(X>=.15)
def base(E,mask):
    a=[];b=[]
    for t,_,_ in E:
        v=f[t][mask[t]];v=v[~np.isnan(v)]
        if len(v)>20:a.append((v>0).mean());b.append((v>v.mean()).mean())
    return dict(실제오름=round(np.mean(a)*100),평균이김=round(np.mean(b)*100))
print('2차 조용의 대조군',base(R[1],quiet),'3차의 대조군',base(R[3],quiet))
with np.errstate(all='ignore'):BU={60:np.nanmean(np.where(up,f,np.nan),axis=1)}
print('이미 오른 2차 vs 같은 날 오른 종목 전체',tst(R[2],60,BU));print('1차 vs 같은 날 오른 종목',tst(R[0],60,BU))
r=[]
for t,s,a in R[1]:
    v=X[t:t+121,s]
    if len(v)>100:r.append((np.nanmax(v)>=.15) if (~np.isnan(v)).any() else 0)
q=[]
g=np.random.default_rng(1)
for t,_,_ in R[1]:
    c=np.where(quiet[t])[0]
    for s in g.choice(c,3):
        v=X[t:t+121,s]
        if len(v)>100 and (~np.isnan(v)).any():q.append(np.nanmax(v)>=.15)
print('120일 안에 +15%p 뛴 적: 조용한 2차',round(np.mean(r)*100),'무작위 조용한 종목',round(np.mean(q)*100))
