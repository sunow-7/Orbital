// 28번째: AI 버튼으로 만든 6개월 조건식 12개. 자료·재무 처리는 duel.mjs 와 같음. 실행: node new12.mjs
import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js'), DIR='/home/user/orbital/tools/backtest/longleague/';
const snap=JSON.parse(JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8'))['stk:snap']).s, FIN=JSON.parse(fs.readFileSync('/tmp/bf/fin.json'));
const COST=.003, N=480, HS=[120,240,480], PERM=5000;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')).filter(r=>r[0]<='2026-12-18'), KD=K.map(r=>r[0]);
const ST=[];
for (const c of Object.keys(snap)){ const f=['/tmp/nv/all/','/tmp/nv/data/'].map(d=>d+c+'.json').find(p=>fs.existsSync(p)); if(!f) continue;
  const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[0]>='2022-12-01'&&r[0]<='2026-12-18'&&r[4]&&r[1]&&r[2]&&r[3]); if(R.length<80) continue;
  ST.push({c,x:ST.length,n:snap[c][4],o:R.map(r=>r[1]),h:R.map(r=>r[2]),cl:R.map(r=>r[4]),v:R.map(r=>r[5]),raw:R.map(r=>r[6]),sh:snap[c][3]*1e8/(R.at(-1)[6]||snap[c][0]),at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
const fin=(c,D)=>{const y=+D.slice(0,4)-(+D.slice(5,7)>=5?1:2); return FIN[c]?.[y]||null;};
const sd=(c,e,n)=>{ let a=0,b=0; for(let i=e-n+1;i<=e;i++){const r=c[i]/c[i-1]-1;a+=r;b+=r*r;} a/=n; return Math.sqrt(Math.max(0,b/n-a*a))*100; };
const SETS=JSON.parse(fs.readFileSync(DIR+'new12.json')).map(s=>({...s,conds:m.fixSet(s).conds}));
const i0=KD.findIndex(d=>d>='2024-05-01'), sig=SETS.map(()=>[]), U={};
for (let di=i0; di<KD.length; di++){ const D=KD[di], hits=SETS.map(()=>[]); U[di]=[];
  for (const s of ST){ const i=s.at[D]; if(i==null||i<20) continue; const cap=s.sh*s.raw[i]/1e8, ff=fin(s.c,D);
    if(ff&&ff[2]>0&&cap>=1000&&s.raw[i]>=1000){ let t=0; for(let j=i-19;j<=i;j++) t+=s.raw[j]*s.v[j]/2e9; if(t>=10) U[di].push([s,i]); }
    const val=s.raw[i]*s.v[i]/1e8; if(i<60||val<30||sd(s.cl,i,20)>7) continue;
    const a=Math.max(0,i-69), X={c:s.cl.slice(a,i+1),v:s.v.slice(a,i+1),sn:{val,cap},o:s.o[i],hi:s.h[i],f:ff?{pbr:ff[2]>0?cap*1e8/ff[2]:null,res:ff[2]&&ff[4]?(ff[2]-ff[4])/ff[4]*100:null}:null};
    SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hits[k].push([s,i,di,val]); }); }
  hits.forEach((h,k)=>sig[k].push(...h.sort((p,q)=>q[3]-p[3]).slice(0,10))); }
const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1), med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length; return n?(b[(n-1)>>1]+b[n>>1])/2:null;}, r1=x=>Math.round(x*1000)/10;
const ret=(s,i,h,op)=>{const e=op?i+1:i; return e+h<s.cl.length?s.cl[e+h]/(op?s.o[e]:s.cl[e])-1-COST:null;};
let q=7; const rnd=()=>(q=q*16807%2147483647)/2147483647;
const T=[];
for (const h of HS){ // 산 날마다 대상 전체의 승률·평균, 종목×날 표 (바꿔치기용)
  const B={},M={}; for(let di=i0;di+h<KD.length;di++){ const f=new Float32Array(ST.length).fill(NaN), g=[]; for(const [s,i] of U[di]){const z=ret(s,i,h); if(z!=null) g.push([s.x,z]);} const w=avg(g.map(x=>+(x[1]>0))); for(const [x,z] of g) f[x]=(z>0)-w; B[di]=[w,avg(g.map(x=>x[1]))]; M[di]=f; }
  SETS.forEach((S,k)=>{ const op=S.buy==='open', E=sig[k].filter(e=>B[e[2]]).map(([s,i,di])=>[s,ret(s,i,h,op),di]).filter(e=>e[1]!=null), n=E.length, o=T[k]??={이름:S.nm,새것:!!S.nw}, t=h===120?'6개월':h===240?'1년':'2년';
    o[t]={건:n}; if(!n) return; const d=e=>(e[1]>0)-B[e[2]][0], days=[...new Set(E.map(e=>e[2]))], mid=days[days.length>>1], one={}; E.forEach(e=>(one[e[0].x]??=[]).push(+(e[1]>0)));
    const ids=Object.keys(one).map(Number), dif=avg(E.map(d)), pool=[...new Set(E.flatMap(e=>U[e[2]].map(u=>u[0].x)))]; let ge=0; const pm=new Int32Array(ST.length);
    for(let p=0;p<PERM;p++){ const used=new Set(); for(const x of ids){let y; do y=pool[Math.floor(rnd()*pool.length)]; while(used.has(y)); used.add(y); pm[x]=y;} let a=0,c=0; for(const e of E){const z=M[e[2]][pm[e[0].x]]; if(z===z){a+=z;c++;}} if(c&&a/c>=dif) ge++; }
    o[t]={건:n,종목:ids.length,승률:r1(avg(E.map(e=>+(e[1]>0)))),종목당:r1(avg(Object.values(one).map(avg))),평균:r1(avg(E.map(e=>e[1]))),승률차:r1(dif),앞:r1(avg(E.filter(e=>e[2]<mid).map(d))),뒤:r1(avg(E.filter(e=>e[2]>=mid).map(d))),평균차:r1(avg(E.map(e=>e[1]-B[e[2]][1]))),p:(ge+1)/(PERM+1)}; }); }
// 1억, 6개월 리그 규칙
const starts=[]; for(let i=1;i<KD.length;i++) if(KD[i].slice(0,7)!==KD[i-1].slice(0,7)&&KD[i]>='2024-05'&&i+N<KD.length) starts.push(i);
const px=(s,di)=>{for(let j=di;j>=0;j--){const i=s.at[KD[j]]; if(i!=null) return s.cl[i];} return s.cl[0];};
SETS.forEach((S,k)=>{ const op=S.buy==='open', by={}; for(const e of sig[k]) (by[e[2]]??=[]).push(e);
  const R=starts.map(a=>{ let cash=1e8, pos=[]; const eq=[]; for(let di=a;di<=a+N;di++){ pos=pos.filter(p=>{ if(di<p.x) return true; cash+=p.amt*(px(p.s,di)/p.ep-COST); return false; }); const E=()=>cash+pos.reduce((z,p)=>z+p.amt*px(p.s,di)/p.ep,0), e=E();
      for(const [s,i] of by[di]||[]){ if(pos.some(p=>p.s===s)||i+1>=s.cl.length) continue; const amt=Math.min(e*.05,cash); if(amt<e*.01) continue; cash-=amt; pos.push({s,amt,ep:op?s.o[i+1]:s.cl[i],x:di+120+op}); } eq.push(E()); } return eq.at(-1); });
  T[k].잔고_만=Math.round(med(R)/1e4); T[k].최저=Math.round(Math.min(...R)/1e4); T[k].최고=Math.round(Math.max(...R)/1e4); });
for(const o of T){ const x=o['6개월']; if(o.새것) o.통과=x.건>0&&x.앞>0&&x.뒤>0&&x.평균차>0&&x.종목>=30&&x.p<=.05/12; console.log(o.이름,o.새것?(o.통과?'통과':'탈락'):'기존','| 1억→',o.잔고_만,`(${o.최저}~${o.최고})`); for(const t of ['6개월','1년','2년']) console.log('   ',t,JSON.stringify(o[t])); }
console.log('KOSPI',Math.round(med(starts.map(a=>K[a+N][4]/K[a][4]))*1e4));
fs.writeFileSync(DIR+'res28.json',JSON.stringify(T));
