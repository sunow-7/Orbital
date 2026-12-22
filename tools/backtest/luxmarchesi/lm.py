import numpy as np, json, os
P=dict(N=500,v1=3.,v2=2.,beta=6.,Tc=10.,Tf=5.,a1=.6,a2=.2,a3=.5,pf=10.,r=.004,R=.0004,s=.75,sm=.05)
def run(seed,days=20000,dt=.01):
    g=np.random.default_rng(seed); N=P['N']; tc=P['Tc']/N; gam=P['Tf']/N
    np_,nm,nf=50,50,N-100; p=P['pf']; pf=P['pf']; hist=[p]; dp_buf=0.0
    out=np.zeros(days); X=np.zeros(days); Zc=np.zeros(days)
    steps=int(1/dt); pdot=0.0
    for d in range(days):
        for k in range(steps):
            nc=np_+nm; x=(np_-nm)/max(nc,1); z=nc/N
            U1=P['a1']*x+P['a2']*pdot/P['v1']
            prof=(P['r']+pdot/P['v2'])/p
            dev=P['s']*abs((pf-p)/p)
            U21=P['a3']*(prof-P['R']-dev); U22=P['a3']*(P['R']-prof-dev)
            # 옮겨 가는 사람 수 (포아송 근사, 각 무리 최소 4명)
            def mv(n,rate): return min(n-4,g.poisson(max(rate,0)*n*dt)) if n>4 else 0
            a=mv(nm,P['v1']*z*np.exp(U1)); b=mv(np_,P['v1']*z*np.exp(-U1))
            c=mv(np_,P['v2']*(nf/N)*np.exp(-U21)); e=mv(nf,P['v2']*(np_/N)*np.exp(U21))
            f=mv(nm,P['v2']*(nf/N)*np.exp(-U22)); h=mv(nf,P['v2']*(nm/N)*np.exp(U22))
            np_+=a-b-c+e; nm+=b-a-f+h; nf+=c-e+f-h
            ED=(np_-nm)*tc+nf*gam*(pf-p)/p
            q=P['beta']*(ED+g.normal(0,P['sm']))
            p0=p
            if g.random()<min(abs(q)*dt,1): p=p+np.sign(q)*0.001*P['pf']   # 호가 한 칸 (논문: Δp=0.001, pf 기준)
            hist.append(p);
            if len(hist)>21: hist.pop(0)
            pdot=(hist[-1]-hist[0])/(dt*(len(hist)-1))
        out[d]=p; X[d]=(np_-nm)/max(np_+nm,1); Zc[d]=(np_+nm)/N
    return out,X,Zc
def stats(r):
    r=r-r.mean(); s=r.std(); k=(r**4).mean()/s**4-3
    ac=lambda y,l: np.corrcoef(y[l:],y[:-l])[0,1]
    a=np.abs(r); return dict(sd=round(s*100,2),kurt=round(k,1),r_ac1=round(ac(r,1),3),abs_ac=[round(ac(a,l),3) for l in (1,5,10,20)],abs_ac_mean=round(np.mean([ac(a,l) for l in range(1,21)]),3),abs_ac_allpos=bool(all(ac(a,l)>0 for l in range(1,21))))
import sys
seed=int(sys.argv[1]); p,X,Z=run(seed); p,X,Z=p[1000:],X[1000:],Z[1000:]
lr=np.diff(np.log(p)); st=stats(lr)
f5=np.log(p[5:]/p[:-5]); v20=np.array([lr[i:i+20].std() for i in range(len(lr)-20)])
st['x_vs_fwd5']=round(np.corrcoef(X[:-5],f5)[0,1],3); st['z_vs_fwdvol20']=round(np.corrcoef(Z[:len(v20)],v20)[0,1],3); st['z_mean']=round(Z.mean(),3)
json.dump(st,open(f'/tmp/lm/s{seed}.json','w')); print(seed,st,flush=True)
