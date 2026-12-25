import json,sys,numpy as np
R=[r for r in json.load(open(sys.argv[1]+'/ipo42.json')) if r[3].replace('-','')==r[4] and r[3]>='2023-06-26']
S=[r for r in R if r[5]==r[7]];print('시가=기준가(분할 재상장 등, 뺌)',len(S),[r[1] for r in S])
R=[r for r in R if r[5]!=r[7] and r[7]>0]
def s(n,L):
    o=np.array([r[5]/r[7]-1.003 for r in L])*100;c=np.array([r[6]/r[7]-1.003 for r in L])*100;h=np.array([(r[10]/r[9])*r[6]/r[7]-1.003 for r in L])*100;b=np.array([r[6]/r[5]-1.003 for r in L])*100
    k=len(o);w=(o>0).mean();print(n,k,'시가 승률 %.0f%% (±%.0f) 평균 %+.0f 중앙 %+.0f 최악 %+.0f | 종가 승률 %.0f%% 중앙 %+.0f | 지금까지 들면 %.0f%% 중앙 %+.0f | 첫날 시가에 사서 종가 %.0f%% 중앙 %+.0f'%(100*w,196*(w*(1-w)/k)**.5,o.mean(),np.median(o),o.min(),100*(c>0).mean(),np.median(c),100*(h>0).mean(),np.median(h),100*(b>0).mean(),np.median(b)))
s('전체',R)
for y in('2023','2024','2025','2026'):s(y,[r for r in R if r[3][:4]==y])
for a,b in(('2026-01','2026-04'),('2026-04','2026-07'),('2026-07','2026-10'),('2026-10','2027')):s(a,[r for r in R if a<=r[3]<b])
print(sorted([(round(r[5]/r[7]-1,2),r[1],r[3]) for r in R])[:8])
