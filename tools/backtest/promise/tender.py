# 40: 공개매수가보다 싸게 살 때만. 인자: 자료 폴더
import json,zipfile,re,html,os,sys,numpy as np
W=sys.argv[1];D=json.load(open(W+'/d004.json'))
def txt(x):
    p=W+'/doc/%s.zip'%x['rcept_no']
    if not os.path.exists(p):return ''
    z=zipfile.ZipFile(p);b=z.read(z.namelist()[0])
    try:t=b.decode('utf8')
    except:t=b.decode('cp949','ignore')
    return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t)).replace('&cr;',' '))
from collections import Counter;C=Counter();T=[];F=[]
dt=r'(20\d\d)\s*[.년/-]\s*(\d{1,2})\s*[.월/-]\s*(\d{1,2})'
for x in D:
    if x['report_nm']!='공개매수신고서' or not x['stock_code'].strip() or x['rcept_dt']>'20261031':continue
    C['신고서']+=1;t=txt(x);c=x['stock_code'].strip();tag=x['corp_name']+' '+x['rcept_dt']
    if not t:C['원문 없음']+=1;continue
    if re.search(r"현금매수 ?방식'?이 아닌|현물출자 신주발행",t):C['주식으로 바꿔 줌(뺌)']+=1;continue
    m=None
    for q in(r'공개매수\s*가격[^0-9]{0,60}?([\d,]{3,})\s*원',r'(?:1\s*주당|주당)[^0-9]{0,30}([\d,]{3,})\s*원',r'매수\s*가격[^0-9]{0,80}?([\d,]{3,})\s*원?'):
        m=next((z for z in re.finditer(q,t) if 100<=float(z[1].replace(',','') or 0)<3e6),None)
        if m:break
    pr=float(m[1].replace(',','')) if m else None
    k=re.search(r'공개매수\s*기간.{0,40}?'+dt+r'.{0,25}?[~\-–부터].{0,15}?'+dt,t)
    if not pr or not k:C['값·기간 못 읽음(뺌)']+=1;F.append((tag,pr,bool(k)));continue
    e='%s%02d%02d'%(k[4],int(k[5]),int(k[6]))
    P=[r for r in json.load(open(f'{W}/px/{c}.json')) if r[4]]
    b=[i for i,r in enumerate(P) if r[0]<x['rcept_dt']];i=next((i for i,r in enumerate(P) if r[0]>x['rcept_dt'] and r[1]),None);j=max([i for i,r in enumerate(P) if r[0]<=e],default=-1)
    if i is None or j<=i or not b:C['시세 안 맞음(뺌)']+=1;F.append((tag,pr,e));continue
    mid=np.median([r[4] for r in P[i:j+1]]);f=pr/mid
    for a in(10,5,.2,.1):   # 나중 액면분할·병합으로 바뀐 시세 배율 맞추기
        if .8<f*a<1.25:pr*=a;f*=a;C['배율 고침']+=1;break
    if not .75<f<1.35:C['값 배율 확인 필요']+=1;F.append((tag,'제안',pr,'기간 중 값',mid,'배율 %.2f'%f));continue
    # 덤: 실제로 응모했을 때. 결과보고서의 매수/응모 비율만큼 제안 값에, 나머지는 결과보고서 다음 거래일 종가에
    acc=None;R=sorted((y for y in D if y['report_nm']=='공개매수결과보고서' and y['stock_code']==x['stock_code'] and y['flr_nm']==x['flr_nm'] and x['rcept_dt']<y['rcept_dt']),key=lambda y:y['rcept_dt'])
    te=None
    if R:
        u=txt(R[0]);v=re.search(r'매수\s*주식\s*수(.{0,160})',u);N=[float(q.replace(',','')) for q in re.findall(r'(\d[\d,]*)\s*주',v[1])] if v else []
        if len(N)>=3 and N[1]>0 and N[2]<=N[1]:acc=N[2]/N[1]
        a2=next((i2 for i2,r in enumerate(P) if r[0]>R[0]['rcept_dt']),None)
        if acc is not None and (acc>=.999 or a2 is not None): te=(acc*pr+(1-acc)*(P[a2][4] if acc<.999 else 0))/P[i][1]-1.0035
    T.append(dict(acc=acc,te=te,tag=tag,d=x['rcept_dt'],pr=pr,buy=P[i][1],gap=pr/P[i][1]-1,prem=pr/P[b[-1]][4]-1,r=P[j][4]/P[i][1]-1.003,days=j-i,end=P[j][4]/pr-1,dd=min(r[4] for r in P[i:j+1])/P[i][1]-1,full=pr/P[i][1]-1.003))
print(dict(C),'쓴 것',len(T))
for z in F:print('  ',z)
json.dump(T,open(W+'/tender.json','w'),ensure_ascii=False)
def s(n,L):
    if not L:print(n,0);return
    r=np.array([t['r'] for t in L])*100;k=len(r);w=(r>0).mean();z=1.96;lo=(w+z*z/2/k-z*((w*(1-w)+z*z/4/k)/k)**.5)/(1+z*z/k)
    print(n,k,'승률 %.0f%% (하한 %.0f) 평균 %+.2f 중앙 %+.2f 최악 %.1f 보유 %.0f일 | 산 값과 제안의 차이 중앙 %.1f%% | 마감일 값/제안 중앙 %+.1f%%'%(100*w,100*lo,r.mean(),np.median(r),r.min(),np.mean([t['days'] for t in L]),100*np.median([t['gap'] for t in L]),100*np.median([t['end'] for t in L])))
T.sort(key=lambda t:t['d']);s('현금 전체',T);G=[t for t in T if t['gap']>.005];h=len(G)//2;s('0.5% 넘게 쌀 때',G);s(' 앞',G[:h]);s(' 뒤',G[h:]);s('안 쌀 때',[t for t in T if t['gap']<=.005]);s('0.5~5%',[t for t in G if t['gap']<=.05]);s('5% 넘게',[t for t in G if t['gap']>.05])
for t in sorted(G,key=lambda t:t['r'])[:12]:print(t['tag'],'제안',t['pr'],'산 값',t['buy'],'%.1f%%'%(100*t['r']))

print('--- 덤: 응모하기')
def q(n,L):
    L=[t for t in L if t['te'] is not None]
    if not L:return
    r=np.array([t['te'] for t in L])*100;k=len(r);w=(r>0).mean();z=1.96;lo=(w+z*z/2/k-z*((w*(1-w)+z*z/4/k)/k)**.5)/(1+z*z/k)
    print(n,k,'승률 %.0f%% (하한 %.0f) 평균 %+.2f 중앙 %+.2f 최악 %.1f | 모두 사 준 비율 %.0f%%'%(100*w,100*lo,r.mean(),np.median(r),r.min(),100*np.mean([t['acc']>=.999 for t in L])))
q('0.5% 넘게 쌀 때',G);q(' 앞',G[:h]);q(' 뒤',G[h:]);q('1% 넘게',[t for t in G if t['gap']>.01]);q('모두 사 준 것',[t for t in G if t['acc'] and t['acc']>=.999]);q('일부만 사 준 것',[t for t in G if t['acc'] is not None and t['acc']<.999])
print('비율 모름',[t['tag'] for t in G if t['te'] is None])
for t in sorted([t for t in G if t['te'] is not None],key=lambda t:t['te'])[:8]:print(t['tag'],'비율 %.2f %.1f%%'%(t['acc'],100*t['te']))
