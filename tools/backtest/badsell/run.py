import json,glob,os,re,io,contextlib,warnings,numpy as np,pandas as pd
warnings.simplefilter('ignore');W='/tmp/w/';HERE=os.path.dirname(os.path.abspath(__file__));I=HERE+'/../insider/run.py'
with contextlib.redirect_stdout(io.StringIO()):exec(open(I).read().split("def nw(")[0].replace('__file__','I'))
sell=ev[(ev.k=='sell')&~ev.inst][['c','dt']].values.tolist()
chg=[[os.path.basename(f)[:-5],d] for f in glob.glob(W+'i1/*.json') for d,t in json.load(open(f)) if t=='최대주주변경']
C={};V={}
for f in glob.glob(W+'pl/*.json'):
    r=np.array(json.load(open(f)),float);c=os.path.basename(f)[:-5];i=pd.to_datetime(r[:,0].astype(int),unit='D')
    C[c]=pd.Series(r[:,1],i).groupby(level=0).last();V[c]=pd.Series(r[:,1]*r[:,2]/1e8,i).groupby(level=0).last()
C=pd.DataFrame(C).sort_index();V=pd.DataFrame(V).sort_index();ok=C.notna().sum(axis=1)>C.shape[1]*.2;C=C[ok];V=V[ok].fillna(0);live=C.notna();F=C.ffill()
r=F.pct_change(fill_method=None);r=r.mask(r.abs()>.35,0);P=(1+r.fillna(0)).cumprod().where(F.notna());n=P.notna().cumsum();v20=V.rolling(20).mean();D=C.index;pos={d:i for i,d in enumerate(D)};cols={c:i for i,c in enumerate(C)}
sd=r.rolling(240).std();m12=P.shift(20)/P.shift(240)-1;y3=P/P.shift(720)-1;fw=P.shift(-240)/P-1-.003
def flag(E,L):  # 접수일 다음 거래일부터 L거래일
    z=np.zeros((len(D)+1,len(cols)))
    for c,d in E:
        if c not in cols:continue
        i=D.searchsorted(pd.Timestamp(d),side='right')
        if i<len(D):z[i,cols[c]]+=1;z[min(i+L,len(D)),cols[c]]-=1
    return pd.DataFrame(z.cumsum(0)[:-1]>0,D,C.columns)
ms=[d for i,d in enumerate(D) if i and d.month!=D[i-1].month and pd.Timestamp('2014-12-01')<=d<pd.Timestamp('2026-01-01') and i+240<len(D)]
base={};el={}
for d in ms:
    e=(v20.loc[d]>=10)&(F.loc[d]>=1000)&live.loc[d]&(n.loc[d]>=241)&fw.loc[d].notna();q=lambda x,s:(x.loc[d].where(e)*s).rank(pct=True)>=.7
    el[d]=e;base[d]=e&~(q(sd,1)|q(y3,-1)|q(m12,-1))
def nw(x,L=12):
    e=x-x.mean();s=e@e/len(e)+2*sum((1-l/(L+1))*(e[l:]@e[:-l])/len(e) for l in range(1,L+1));return x.mean()/np.sqrt(s/len(e))
late=np.array([d.year>=2020 for d in ms]);g=np.random.default_rng(38);S={}
def cmp(nm,st,X):
    a=[];b=[];wa=[];wb=[];cut=[];lo=[];tot=0
    for d in ms:
        k=st[d];x=fw.loc[d];j=k&~X.loc[d];o=k&X.loc[d];a.append(x[k].mean());b.append(x[j].mean());wa.append((x[k]>0).mean());wb.append((x[j]>0).mean());cut.append(int(o.sum()));lo+=x[o].tolist();tot+=int(k.sum())
    a,b,wa,wb=map(np.array,(a,b,wa,wb));df=b-a;lo=np.array(lo)
    rnd=np.zeros(1000)
    for d,c,A0 in zip(ms,cut,a):
        x=fw.loc[d][st[d]].values
        if c:u=g.random((1000,len(x))).argpartition(c-1,1)[:,:c];rnd+=((x.sum()-x[u].sum(1))/(len(x)-c)-A0)
    p=(rnd/len(ms)>=df.mean()).mean()
    s=dict(달=len(ms),달마다남음=round(tot/len(ms),1),더뺀비율=round(sum(cut)/tot*100,1),원래평균=a.mean()*100,더한평균=b.mean()*100,차이=df.mean()*100,t=nw(df),앞=df[~late].mean()*100,뒤=df[late].mean()*100,원래오름=wa.mean()*100,더한오름=wb.mean()*100,뺀것평균=lo.mean()*100,뺀것중앙=np.median(lo)*100,뺀것오름=(lo>0).mean()*100,나은달=(df>0).mean()*100,운확률=p*100)
    s={k:round(float(v),2) for k,v in s.items()};s['통과']=bool(s['차이']>=.5 and s['앞']>0 and s['뒤']>0 and s['t']>=2 and s['더한오름']>s['원래오름']);S[nm]=s;print(nm,s)
print('매도 보고',len(sell),'바뀜',len(chg),'날',D[0],D[-1])
s2,c2=flag(sell,240),flag(chg,240)
cmp('둘 다(주 시험)',base,s2|c2);cmp('매도만',base,s2);cmp('바뀜만',base,c2);cmp('원래 빼기 없이 둘만',el,s2|c2)
for L in(60,120):cmp(f'둘 다 {L}일',base,flag(sell,L)|flag(chg,L))
bs=pd.DataFrame({d:base[d] for d in ms}).T;bx=pd.DataFrame({d:el[d] for d in ms}).T
print('원래 빼기의 효과: 전체 평균',round(np.mean([fw.loc[d][el[d]].mean() for d in ms])*100,1),'→',S['둘 다(주 시험)']['원래평균'])
al=s2|c2;hit=al.loc[ms]&bx;print('④⑤ 표시 중 원래 빼기에서 이미 빠진 비율',round((hit&~bs).sum().sum()/hit.sum().sum()*100))
json.dump(S,open(HERE+'/res38.json','w'),ensure_ascii=False,indent=1)
