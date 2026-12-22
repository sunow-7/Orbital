# 보안 테마 공급망 등고선: x = 단계(1차 보안업체, 2차, 3차), 높이 = 20거래일 수익 - 시장(전체 종목 평균)
import json,glob,numpy as np,pandas as pd
N=[ # 이름, 코드, x, y
('안랩','053800',.12,.08),('엑스게이트','356680',.12,.34),('윈스테크넷','136540',.12,.62),('파이오링크','170790',.12,.92),
('아이씨티케이','456010',.5,.2),('케이씨에스','115500',.5,.46),('삼성전자 (D램)','005930',.5,.74),('SK하이닉스 (D램)','000660',.5,.97),
('삼성전자 (파운드리)','005930',.88,.12),('SK키파운드리 (모회사 하이닉스)','000660',.88,.32),('DB하이텍','000990',.88,.58)]
P=pd.DataFrame({c:pd.Series(dict(json.load(open(f'/tmp/sec/{c}.json')))) for c in {n[1] for n in N}}).sort_index()
A={}
for f in glob.glob('/tmp/nv/all/*.json'):
    R=[r for r in json.load(open(f)) if r[4]]
    if len(R)>=300: A[f[-11:-5]]=pd.Series([r[4] for r in R],index=[r[0] for r in R],dtype=float)
U=pd.DataFrame(A).sort_index(); mk=(U/U.shift(20)-1).mean(axis=1)*100
E=((P/P.shift(20)-1)*100).sub(mk.reindex(P.index),axis=0).dropna()
G=np.linspace(0,1,41); X,Y=np.meshgrid(G,G); s=.075
W=[np.exp(-((X-n[2])**2+(Y-n[3])**2)/(2*s*s)) for n in N]; T=np.maximum(1,sum(W))
days=list(E.index)[::-1][::5][:52][::-1]
fr=[]
for d in days:
    v=[float(E.loc[d,n[1]]) for n in N]; z=sum(a*w for a,w in zip(v,W))/T
    fr.append(dict(d=d,v=[round(a) for a in v],z=[[round(float(q),1) for q in r] for r in z]))
json.dump(dict(g=[round(float(q),3) for q in G],n=[dict(nm=n[0],x=n[2],y=n[3]) for n in N],frames=fr),open('/home/user/map3d/security.json','w'),ensure_ascii=False,separators=(',',':'))
print(days[0],days[-1],'시장',round(mk.iloc[-1],1)); print(dict(zip([n[0] for n in N],fr[-1]['v'])))
st={'1차':[n[1] for n in N[:4]],'2차칩':['456010','115500'],'3차':['005930','000660','000990']}
S=pd.DataFrame({k:E[v].mean(axis=1) for k,v in st.items()}).round(0); print(S.iloc[-30::2].to_string())
for c in P.columns:
    r=E[c][-40:]; h=r[r>30]; print(c,'최근 40일 중 +30% 처음 넘은 날',h.index[0] if len(h) else None)
