import json, numpy as np, pandas as pd
exec(open('build.py').read().split("xyz=TSNE")[0])
from sklearn.manifold import TSNE
xy=TSNE(n_components=2,metric='precomputed',init='random',perplexity=25,random_state=2).fit_transform(D)
xy=(xy-xy.min(0))/(xy.max(0)-xy.min(0))*0.9+0.05
LR=np.log(P[E.columns]).diff().iloc[1:].fillna(0)
ex=LR.sub(LR.mean(axis=1),axis=0)            # 시장(같은 날 평균) 뺀 초과수익
cum=ex.rolling(20).sum()
N=44; gx=np.linspace(0,1,N); GX,GY=np.meshgrid(gx,gx); h=0.045
W=np.exp(-((GX[...,None]-xy[:,0])**2+(GY[...,None]-xy[:,1])**2)/(2*h*h))   # N,N,S
den=W.sum(-1); mask=den<0.35
idx=list(range(19,len(cum),5))
frames=[]
for t in idx:
    r=cum.iloc[t].values*100; z=(W*r).sum(-1)/np.maximum(den,1e-9); z[mask]=0
    frames.append(dict(d=cum.index[t],z=np.round(z,1).tolist()))
cl=[]
for l in sorted(set(lab)):
    if l<0: continue
    m=lab==l; cl.append(dict(id=int(l),x=round(float(xy[m,0].mean()),3),y=round(float(xy[m,1].mean()),3)))
pts=[[round(float(xy[i,0]),3),round(float(xy[i,1]),3),names.get(c,c),int(lab[i])] for i,c in enumerate(E.columns)]
json.dump(dict(g=np.round(gx,3).tolist(),frames=frames,cl=cl,pts=pts),open('/home/user/map3d/contour.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(frames),frames[0]['d'],frames[-1]['d'], round(max(max(map(max,f['z'])) for f in frames),1), round(min(min(map(min,f['z'])) for f in frames),1))
