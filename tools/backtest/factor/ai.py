import json, glob, numpy as np, pandas as pd
P=pd.read_parquet('/tmp/flt/panel.parquet')[['d','code','r5','r20','r60','vol20','lval','ex','raw']]
S=pd.read_parquet('/tmp/flt/score.parquet')[['d','code','gp']]
# 12-1 모멘텀
M=[]
for f in glob.glob('/tmp/nv/all/*.json'):
    R=[r for r in json.load(open(f)) if r[4]]
    if len(R)<260: continue
    d=pd.DataFrame(R).iloc[:,[0,4]]; d.columns=['d','c']; lc=np.log(d.c.astype(float))
    M.append(pd.DataFrame(dict(d=d.d,code=f[-11:-5],mom=lc.shift(20)-lc.shift(250))))
M=pd.concat(M,ignore_index=True)
# 규모·가치 (야후 연간, 4월부터)
fin={}
for f in glob.glob('/tmp/bf/fin/*.json'):
    c=f.split('/')[-1][:6]; x={}
    try:
        for o in json.load(open(f))['timeseries']['result']:
            t=o['meta']['type'][0]
            for v in o.get(t) or []:
                if v and v['asOfDate'][5:7]=='12' and v['currencyCode']=='KRW': x.setdefault(int(v['asOfDate'][:4]),{})[t[6:]]=v['reportedValue']['raw']
    except Exception: continue
    fin[c]=x
X=P.merge(S,on=['d','code']).merge(M,on=['d','code'],how='left')
yr=X.d.str[:4].astype(int)-(X.d.str[5:7]<'04').astype(int)-1
def g(col):
    return [fin.get(c,{}).get(y,{}).get(col,np.nan) for c,y in zip(X.code,yr)]
eq=np.array(g('StockholdersEquity'),float); ni=np.array(g('NetIncome'),float); sh=np.array(g('OrdinarySharesNumber'),float)
cap=X.raw.values*sh; X['size']=np.log(cap); X['bp']=eq/cap; X['ep']=ni/cap
X=X.dropna(subset=['ex','gp','mom','size','bp','ep','r5','r20','r60','vol20','lval'])
F=['gp','size','bp','ep','mom','r60','r20','r5','vol20','lval']
for c in F: X['k_'+c]=X.groupby('d')[c].rank(pct=True)-.5
rows=[]
for d,h in X.groupby('d'):
    if len(h)<200: continue
    A=np.c_[np.ones(len(h)),h[['k_'+c for c in F]].values]; b=np.linalg.lstsq(A,h.ex.values,rcond=None)[0]; rows.append([d]+list(b[1:]))
B=pd.DataFrame(rows,columns=['d']+F).set_index('d')*100
def nw(s,L=5):
    s=s-s.mean(); n=len(s); v=(s**2).sum()/n
    for l in range(1,L+1): v+=2*(1-l/(L+1))*(s[l:].values*s[:-l].values).sum()/n
    return np.sqrt(v/n)
mid=B.index[len(B)//2]; out={'days':len(B),'rows':len(X),'mid':mid}
for c in F:
    s=B[c]; out[c]=dict(coef=round(s.mean(),3),t=round(s.mean()/nw(s),2),h1=round(B.loc[:mid,c].mean(),3),h2=round(B.loc[mid:,c].mean(),3))
# AI 하나만 넣었을 때
r1=[]
for d,h in X.groupby('d'):
    if len(h)<200: continue
    A=np.c_[np.ones(len(h)),h.k_gp.values]; r1.append(np.linalg.lstsq(A,h.ex.values,rcond=None)[0][1]*100)
r1=pd.Series(r1); out['gp_alone']=dict(coef=round(r1.mean(),3),t=round(r1.mean()/nw(r1),2))
print(json.dumps(out,ensure_ascii=False,indent=0)); json.dump(out,open('/tmp/fac/ai.json','w'),ensure_ascii=False)
