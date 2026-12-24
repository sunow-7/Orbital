# 31번째: 차트보다 먼저 움직이는 단서. 자료는 /tmp/mkt 에 있는 것만 씀 (없으면 건너뜀)
import json,glob,os,contextlib,io,numpy as np,pandas as pd
src=open(os.path.dirname(os.path.abspath(__file__))+'/us.py').read().split("sp=y('^GSPC')")[0]; exec(src)
M='/tmp/mkt/'; ks=y('^KS11',1009843200); ix=ks.index; N=247
def daily(s): return s.dropna().astype(float).shift(1,freq='D').reindex(ix,method='ffill')   # 외국 값은 하루 늦게
def ab(k): a=m(k,200); return daily((k>a).where(a.notna()))
def know(s): s=s.dropna().astype(float); return s[~s.index.duplicated(keep='last')].sort_index().reindex(ix,method='ffill')  # 색인 = 알 수 있게 된 날
S={'A 반도체':ab(y('^SOX',0)),'B 구리':ab(y('HG=F',0))}
if os.path.exists(M+'fgn.json'):
    f=pd.Series({pd.Timestamp(k):float(v[1].replace(',','')) for k,v in json.load(open(M+'fgn.json')).items() if v[0]==k and v[1]}).sort_index(); q60=f.rolling(60).sum(); S['C 외국인']=(q60>0).where(q60.notna()).astype(float).reindex(ix); print('외국인',len(f),f.index[0].date())
R={}
for p in glob.glob('/tmp/bf/mon/*'):
    try:
        r=json.load(open(p))['chart']['result'][0]; c=r['indicators'].get('adjclose',[{}])[0].get('adjclose') or r['indicators']['quote'][0]['close']; R[os.path.basename(p)]=pd.Series(c,index=(pd.to_datetime(r['timestamp'],unit='s')+pd.Timedelta(hours=9)).to_period('M')).groupby(level=0).last()
    except Exception: pass
W=pd.DataFrame(R).sort_index().astype(float); W=W[W.index<pd.Period('2026-12')]; a=W.rolling(10).mean(); br=((W>a).where(a.notna()&W.notna()).astype(float)).mean(axis=1); br=br[(a.notna().sum(axis=1)>300)]
S['D 쏠림']=know(pd.Series((br>=.5).astype(float).values,index=(br.index+1).to_timestamp()))
print('쏠림 종목',W.shape,br.index[0],br.tail(3).round(2).tolist())
def mon(name): 
    p=M+name+'.csv'
    if not os.path.exists(p): return None
    d=pd.read_csv(p); s=pd.Series(pd.to_numeric(d.iloc[:,1],errors='coerce').values,index=pd.to_datetime(d.iloc[:,0].astype(str)).dt.to_period('M')).dropna(); print(name,s.index[0],s.index[-1]); return s
e=mon('export')
if e is not None: g=(e/e.shift(12)-1).rolling(3).mean().dropna(); S['E 수출']=know(pd.Series((g>0).astype(float).values,index=(g.index+1).to_timestamp()+pd.Timedelta(days=1)))
e=mon('cli')
if e is not None: g=(e-e.shift(3)).dropna(); S['F 경기선행']=know(pd.Series((g>0).astype(float).values,index=(g.index+2).to_timestamp()+pd.Timedelta(days=14)))
e=mon('creditm')
if e is not None: a_=e.rolling(12).mean(); z=(e<=a_*1.2).where(a_.notna()).dropna().astype(float); S['G 빚투']=know(pd.Series(z.values,index=(z.index+1).to_timestamp()+pd.Timedelta(days=9)))
e=mon('nsi')
if e is not None: S['H 뉴스심리']=know(pd.Series((e>=100).astype(float).values,index=(e.index+1).to_timestamp()+pd.Timedelta(days=1)))
T=(ks>m(ks,200)).astype(float); st0=pd.Timestamp('2004-12-15')
def run(s,st):
    s=s[st:]; r=ks.pct_change().reindex(s.index).fillna(0); pos=s.shift(2).fillna(1); sw=pos.diff().abs().fillna(0); x=pos*r-sw*.0015; mid=s.index[len(s)//2]
    H,Z=stat(r,N),stat(x,N); h=(stat(r[:mid],N)[2],stat(r[mid:],N)[2]); z=(stat(x[:mid],N)[2],stat(x[mid:],N)[2]); off,on=[],[]
    for p,q_ in bears(ks[s.index[0]:]):
        o=s[p:q_];o=o[o<1]; off.append((ks[o.index[0]]/ks[p]-1)*100 if len(o) else (ks[q_]/ks[p]-1)*100)      # 끝까지 안 꺼지면 바닥까지 다 맞은 것
        w=s[q_:];w=w[w>0]; on.append((ks[w.index[0]]/ks[q_]-1)*100 if len(w) else np.nan)
    f=(ks.shift(-60)/ks-1).reindex(s.index)
    return dict(H=H,Z=Z,h=h,z=z,off=off,on=on,mo=np.median(off),mn=np.nanmedian(on),sw=sw.sum(),up=pos.mean()*100,f1=f[s==1].mean()*100,f0=f[s==0].mean()*100,now=float(s.iloc[-1]),bear=len(off))
res={}
for n,s in S.items():
    st=max(st0,s.first_valid_index()); s=s.ffill(); b=run(T,st); print(f"\n{n} {st.date()} 들고 연{b['H'][0]:.1f} 낙폭{b['H'][1]:.0f} ({b['h'][0]:.2f},{b['h'][1]:.2f}) | 200일선 연{b['Z'][0]:.1f} 낙폭{b['Z'][1]:.0f} ({b['z'][0]:.2f},{b['z'][1]:.2f}) 꺼짐{b['mo']:.0f} 켜짐{b['mn']:.0f}")
    for tag,v in (('혼자',s),('반반',(s+T)/2)):
        q=run(v,st); late=q['mo']>b['mo'] and q['mn']<b['mn']; strict=late and q['Z'][1]>=q['H'][1]*2/3 and q['Z'][0]>=q['H'][0]-1 and q['z'][0]>q['h'][0] and q['z'][1]>q['h'][1]; loose=late and q['Z'][0]>b['Z'][0] and q['Z'][1]>b['Z'][1]
        print(f"  {tag} {'통과' if strict else '나음' if loose else '탈락'} 연{q['Z'][0]:.1f} 낙폭{q['Z'][1]:.0f} 비율({q['z'][0]:.2f},{q['z'][1]:.2f}) 꺼짐{q['mo']:.0f} 켜짐{q['mn']:.0f} 바꿈{q['sw']:.0f} 켜짐{q['up']:.0f}% 60일뒤 {q['f1']:.1f}/{q['f0']:.1f} 지금{q['now']}", [round(i) for i in q['off']],[round(i) if i==i else None for i in q['on']])
        res[n+' '+tag]=dict(start=str(st.date()),hold=b['H'],ma200=b['Z'],ma_late=(b['mo'],b['mn']),sig=q['Z'],late=(q['mo'],q['mn']),off=q['off'],on=q['on'],sw=q['sw'],strict=bool(strict),loose=bool(loose),now=q['now'])
json.dump(res,open(os.path.dirname(os.path.abspath(__file__))+'/res31.json','w'),ensure_ascii=False,default=float)
