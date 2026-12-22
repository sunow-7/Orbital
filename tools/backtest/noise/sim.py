import json, os, numpy as np
rng=np.random.default_rng(7)
ST={'060720':'KH바텍','053800':'안랩','000660':'SK하이닉스','005930':'삼성전자','042370':'비츠로테크'}
def load(c):
    for d in ('/tmp/nv/all/','/tmp/nv/data/'):
        if os.path.exists(d+c+'.json'): return [r for r in json.load(open(d+c+'.json')) if r[4]]
K={r[0]:r[4] for r in json.load(open('/tmp/bt/data/_KS11.json')) if r[4]}
# --- 미리 정한 값 (결과 보기 전): 감정 진동 주기 40거래일, 감쇠비 0.2, 칼만 필터는 이 두 값을 안다고 둠
WN=2*np.pi/40; Z=0.2; DT=1.0
A=np.array([[1,DT],[-WN**2*DT,1-2*Z*WN*DT]]); H=np.array([1.0,0])
def noise(R,n,paths):
    """그 종목 노이즈 재현: 시장(베타·코스피 수익 재표집) + 고유(t분포, 꼬리=실측 첨도) + 종가 되돌림(실측 1차 자기상관)"""
    c=np.array([r[4] for r in R],float); d=[r[0] for r in R]; o=np.array([r[1] for r in R],float)
    lr=np.diff(np.log(c)); km=np.array([np.log(K[d[i]]/K[d[i-1]]) if d[i] in K and d[i-1] in K else 0 for i in range(1,len(d))])
    beta=np.cov(lr,km)[0,1]/km.var(); e=lr-beta*km; s=e.std()
    ku=((e-e.mean())**4).mean()/s**4-3; df=max(3.0,4+6/ku) if ku>0 else 30
    rho=np.corrcoef(e[1:],e[:-1])[0,1]
    gap=np.log(o[1:]/c[:-1]); gshare=gap.var()/lr.var()
    T=rng.standard_t(df,(paths,n))*s/np.sqrt(df/(df-2))
    eps=T.copy(); eps[:,1:]+=rho*T[:,:-1]          # 되돌림/이어짐
    mk=rng.choice(km,(paths,n))*beta
    return eps+mk, dict(beta=round(beta,2),sd=round(s*100,2),kurt=round(ku,1),rho=round(rho,3),gap=round(gshare*100))
def kalman(y,q,r):
    P=np.eye(2); x=np.zeros((y.shape[0],2)); out=np.zeros((y.shape[0],y.shape[1],2)); Q=np.diag([0,q])
    for t in range(y.shape[1]):
        x=x@A.T; P=A@P@A.T+Q; S=H@P@H+r; Kg=P@H/S
        x=x+np.outer(y[:,t]-x[:,0],Kg); P=P-np.outer(Kg,H@P); out[:,t]=x
    return out
def quad(x,v): return (x>=0)*1+(v<0)*2   # 0:아래·오름 1:위·오름 2:아래·내림 3:위·내림
res={}
for c,nm in ST.items():
    R=load(c); n=500; paths=400
    ns,info=noise(R,n+60,paths); info['n']=len(R)
    lvl=np.cumsum(ns,axis=1)                       # 노이즈만으로 생긴 가격(랜덤워크)
    row={}
    for snr in (0.25,0.5,1,2):
        # 숨긴 감정: 2차계에 흰 입력, 크기 = snr × (가격을 60일 평균에서 뺀 노이즈 크기)
        w=rng.standard_normal((paths,n+60)); x=np.zeros((paths,2)); X=np.zeros((paths,n+60,2))
        for t in range(n+60): x=x@A.T; x[:,1]+=w[:,t]; X[:,t]=x
        base=np.array([lvl[:,t]-lvl[:,max(0,t-59):t+1].mean(1) for t in range(n+60)]).T
        k=snr*base[:,60:].std()/X[:,60:,0].std(); X*=k
        p=lvl+X[:,:,0]
        y=np.array([p[:,t]-p[:,max(0,t-59):t+1].mean(1) for t in range(n+60)]).T   # 관측 x = 60일 평균 대비 이격
        tq=quad(X[:,60:,0],X[:,60:,1])
        # 날것: 이격과 5일 변화
        rv=np.zeros_like(y); rv[:,5:]=y[:,5:]-y[:,:-5]
        raw=(quad(y[:,60:],rv[:,60:])==tq).mean()
        kf=kalman(y,k**2,base[:,60:].var())
        kal=(quad(kf[:,60:,0],kf[:,60:,1])==tq).mean()
        row[snr]=(round(raw*100,1),round(kal*100,1))
    # 실제 주가에 같은 필터 (snr 1 가정) → 지금 국면
    c_=np.log(np.array([r[4] for r in R],float)); yr=np.array([c_[t]-c_[max(0,t-59):t+1].mean() for t in range(len(c_))])[None]
    kk=kalman(yr,(yr.std())**2*1e-3,yr.var()*0.5)[0,-1]
    sd=yr.std(); res[nm]=dict(info=info,acc=row,now=dict(x=round(kk[0]/sd,2),v=round(kk[1]/sd*10,2),r=round(np.hypot(kk[0]/sd,kk[1]/sd*10),2),theta=round(np.degrees(np.arctan2(kk[1]/sd*10,kk[0]/sd))),date=R[-1][0]))
    print(nm,res[nm],flush=True)
json.dump(res,open('/tmp/noise/res.json','w'),ensure_ascii=False)
