import json, glob, numpy as np, pandas as pd
from sklearn.manifold import TSNE
from sklearn.cluster import AgglomerativeClustering
names={k[:6]:v for k,v in json.load(open('/tmp/bf/list.json')).items()}
C={};V={}
for f in glob.glob('/tmp/nv/all/*.json'):
    c=f[-11:-5]; R=[r for r in json.load(open(f)) if r[4] and r[0]>='2025-12-01']
    if len(R)<250: continue
    d=pd.Series([r[4] for r in R],index=[r[0] for r in R],dtype=float); C[c]=d; V[c]=np.mean([r[4]*r[5] for r in R])/1e8
P=pd.DataFrame(C).sort_index(); P=P.loc[P.index>='2025-12-01']
val=pd.Series(V); keep=val[val>=30].index.intersection(P.columns)          # 하루 평균 거래대금 30억 이상
R=np.log(P[keep]).diff().iloc[1:].dropna(axis=1)
R=R.clip(R.quantile(.005),R.quantile(.995),axis=1)
Z=(R-R.mean())/R.std()
ev=np.linalg.eigvalsh(np.corrcoef(Z.T.values))[::-1]; share=ev/ev.sum()
m=Z.mean(axis=1); beta=(Z.mul(m,axis=0)).sum()/(m**2).sum(); E=Z-np.outer(m,beta)   # 시장 몫 빼기
mk_share=float((np.outer(m,beta)**2).sum().sum()/(Z**2).sum().sum())
Cr=np.corrcoef(E.T.values); D=np.sqrt(np.clip(2*(1-Cr),0,None))
k=22; lab=AgglomerativeClustering(n_clusters=k,metric='precomputed',linkage='average').fit_predict(D)
# 작은 군(5개 미만)은 '기타'
cnt=pd.Series(lab).value_counts(); lab=np.array([l if cnt[l]>=5 else -1 for l in lab])
# 군 몫: 같은 군 평균으로 설명되는 비율
Ed=pd.DataFrame(E.values,columns=E.columns); grp=0;tot=(Ed**2).sum().sum()
for l in set(lab):
    if l<0: continue
    cols=Ed.columns[lab==l]; g=Ed[cols].mean(axis=1); b=(Ed[cols].mul(g,axis=0)).sum()/(g**2).sum(); grp+=float((np.outer(g,b)**2).sum())
grp_share=grp/(Z**2).sum().sum()
xyz=TSNE(n_components=3,metric='precomputed',init='random',perplexity=25,random_state=1).fit_transform(D)
xyz=(xyz-xyz.mean(0))/np.abs(xyz).max()
np.fill_diagonal(Cr,-1); NB=[[int(j) for j in np.argsort(-Cr[i])[:3]] for i in range(len(Cr))]; NC=[[round(float(Cr[i,j]),2) for j in NB[i]] for i in range(len(Cr))]
pts=[];groups={}
for i,c in enumerate(E.columns):
    pts.append([round(float(xyz[i,0]),3),round(float(xyz[i,1]),3),round(float(xyz[i,2]),3),int(lab[i]),names.get(c,c),c,round(float(val[c])),NB[i],NC[i]])
for l in sorted(set(lab)):
    idx=[i for i in range(len(lab)) if lab[i]==l]; top=sorted(idx,key=lambda i:-val[E.columns[i]])[:6]
    groups[int(l)]=dict(n=len(idx),top=[names.get(E.columns[i],E.columns[i]) for i in top])
out=dict(pts=pts,groups=groups,n=len(pts),days=len(R),from_=R.index[0],to=R.index[-1],pc1=round(share[0]*100,1),pc2_5=round(share[1:5].sum()*100,1),mk=round(mk_share*100,1),grp=round(grp_share*100,1))
json.dump(out,open('/tmp/map/map.json','w'),ensure_ascii=False)
print({k:v for k,v in out.items() if k!='pts'})
