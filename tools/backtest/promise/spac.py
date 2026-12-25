# 41: 스팩을 공모가 이하에서 사기
import json,os,sys,numpy as np,collections
W=sys.argv[1]; live={x[0] for x in json.load(open(W+'/universe.json'))}
S={}
for x in sorted(json.load(open(W+'/spac.json')),key=lambda x:x['rcept_dt']): S.setdefault(x['stock_code'].strip(),x['corp_name'])
C=collections.Counter();T=[]
for c,n in S.items():
    if not c or not os.path.exists(f'{W}/px/{c}.json'): C['시세 없음']+=1;continue
    P=[r for r in json.load(open(f'{W}/px/{c}.json')) if r[4]]
    if len(P)<40: C['너무 짧음']+=1;continue
    if c in live: C['합병해 다른 회사로 남음(뺌)']+=1;continue
    m=np.median([r[4] for r in P]); off=2000 if 1900<=m<=3600 else 10000 if 9000<=m<=16000 else None
    if not off: C['값이 바뀌어 모름(뺌)']+=1; print('?',c,n,m);continue
    C['쓴 스팩']+=1; end=P[-1][0]<'20261222'
    i=next((i for i in range(20,len(P)) if P[i][4]<=off and P[i][5]>0),None)
    if i is None or i>=len(P)-1: C['공모가 이하로 안 옴']+=1;continue
    r=P[-1][4]/P[i][4]-1-.003; d=(np.datetime64(f'{P[-1][0][:4]}-{P[-1][0][4:6]}-{P[-1][0][6:]}')-np.datetime64(f'{P[i][0][:4]}-{P[i][0][4:6]}-{P[i][0][6:]}')).astype(int)
    T.append((n,P[i][0],P[i][4]/off,P[-1][0],P[-1][4]/off,r,d/365,end,min(x[4] for x in P[i:])/P[i][4]-1,max(x[4] for x in P[i+1:])/P[i][4]-1.003,P[i][5]*P[i][4]/1e4))
print(dict(C))
def show(q,L):
    if not L: print(q,0);return
    r=np.array([x[5] for x in L]);y=np.array([x[6] for x in L])
    print(q,len(r),'승률 %.1f%% 평균 %.1f%% 중앙 %.1f%% 최악 %.1f%% 보유 %.1f년 → 연 %.1f%% | 들고 있는 동안 최저 중앙 %.1f%% | 산 날 거래대금 중앙 %.0f만원'%(100*(r>0).mean(),100*r.mean(),100*np.median(r),100*r.min(),y.mean(),100*r.mean()/y.mean(),100*np.median([x[8] for x in L]),np.median([x[10] for x in L])))
show('끝난 스팩',[x for x in T if x[7]]); L=sorted([x for x in T if x[7]],key=lambda x:x[1]);h=len(L)//2; show(' 앞',L[:h]);show(' 뒤',L[h:]); show('아직 있는 스팩',[x for x in T if not x[7]])
for x in sorted(L,key=lambda x:x[5])[:6]+sorted(L,key=lambda x:-x[5])[:4]: print(x[0],x[1],'%.3f'%x[2],x[3],'%.3f'%x[4],'%.1f%%'%(x[5]*100))
