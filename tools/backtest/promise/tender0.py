# 40 미리보기: 공개매수가를 모르고(오늘 한도 초과) 모두 샀을 때. 신고 다음 거래일 시가 → 결과보고서 앞 거래일 종가
import json,os,sys,numpy as np
W=sys.argv[1];D=json.load(open(W+'/d004.json'));T=[];sk=0
A=[x for x in D if x['report_nm']=='공개매수신고서' and x['stock_code'].strip() and x['rcept_dt']<='20261031']
for x in A:
    c=x['stock_code'].strip();p=f'{W}/px/{c}.json'
    if not os.path.exists(p):sk+=1;continue
    P=[r for r in json.load(open(p)) if r[4] and r[1]]
    e=sorted(y['rcept_dt'] for y in D if y['report_nm']=='공개매수결과보고서' and y['stock_code']==x['stock_code'] and y['flr_nm']==x['flr_nm'] and x['rcept_dt']<y['rcept_dt'])
    i=next((k for k,r in enumerate(P) if r[0]>x['rcept_dt']),None)
    if not e or i is None: sk+=1;continue
    j=max([k for k,r in enumerate(P) if r[0]<e[0]],default=0)
    if j<=i or j-i>130: sk+=1;continue
    T.append((x['corp_name'],x['rcept_dt'],P[j][4]/P[i][1]-1.003,j-i,P[i][1]/P[i-2][4]-1 if i>1 else 0,min(r[4] for r in P[i:j+1])/P[i][1]-1))
def s(n,L):
    r=np.array([t[2] for t in L])*100;k=len(r);w=(r>0).mean();ci=1.96*(w*(1-w)/k)**.5
    print(n,k,'승률 %.0f%% (±%.0f) 평균 %+.1f 중앙 %+.1f 최악 %.0f, −5%%보다 나쁨 %.0f%%, 보유 %.0f일, 사기 전 이미 %+.0f%%'%(100*w,100*ci,r.mean(),np.median(r),r.min(),100*(r<-5).mean(),np.mean([t[3] for t in L]),100*np.median([t[4] for t in L])))
T.sort(key=lambda t:t[1]);h=len(T)//2;print('신고',len(A),'못 씀',sk);s('전체',T);s('앞',T[:h]);s('뒤',T[h:])
s('이미 5% 넘게 뛴 것',[t for t in T if t[4]>.05]);s('안 뛴 것',[t for t in T if t[4]<=.05])
