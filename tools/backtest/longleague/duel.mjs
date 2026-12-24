// 단기·장기 조건식을 2년 전으로 보내 겨루기. 자료: /tmp/nv/all(네이버 일봉) /tmp/bf/fin.json(야후 연간 재무) /tmp/stk/kv.json(종목 목록)
import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js');
const snap=JSON.parse(JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8'))['stk:snap']).s, FIN=JSON.parse(fs.readFileSync('/tmp/bf/fin.json'));
const COST=.003, DEBT=73, RES=981, N=480;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')).filter(r=>r[0]<='2026-12-18'); const KD=K.map(r=>r[0]);
const ST=[];
for (const c of Object.keys(snap)){ const f=['/tmp/nv/all/','/tmp/nv/data/'].map(d=>d+c+'.json').find(p=>fs.existsSync(p)); if(!f) continue;
  const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[0]>='2022-12-01'&&r[0]<='2026-12-18'&&r[4]&&r[1]&&r[2]&&r[3]); if(R.length<80) continue;
  ST.push({c,n:snap[c][4],d:R.map(r=>r[0]),o:R.map(r=>r[1]),h:R.map(r=>r[2]),l:R.map(r=>r[3]),cl:R.map(r=>r[4]),v:R.map(r=>r[5]),raw:R.map(r=>r[6]),sh:snap[c][3]*1e8/(R[R.length-1][6]||snap[c][0]),at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
const fy=D=>{const y=+D.slice(0,4); return +D.slice(5,7)>=5?y-1:y-2;};
const fin=(c,D)=>{const y=fy(D),f=FIN[c]; return f?[f[y]||null,f[y-1]||null]:[null,null];};
const cx=(k,o)=>({k,...o});
const S0=m.SEED.map(s=>({...s,who:'나'})); const two=m.SEED.find(s=>s.nm.startsWith('2단계'));
S0.push({...two,nm:'개선 1차_2단계_테마순환',conds:[...two.conds,cx('sd',{max:4.2})],who:'나'});
const ai=(nm,conds)=>S0.push({sec:'w2',nm,conds,who:'AI'}), g=(a,b)=>cx('gap',{a:1,b:20,min:a,max:b});
ai('상승추세_눌림반등',[cx('maX',{a:20,b:60,op:'>'}),cx('ma',{n:60,op:'>'}),cx('dn',{n:3}),g(96,101),cx('rsi',{n:14,x:42,op:'<='}),cx('val',{min:50}),cx('cap',{min:1500,max:100000})]);
ai('상승추세_눌림반등(옛것)',[cx('maX',{a:20,b:60,op:'>'}),cx('ma',{n:60,op:'>='}),cx('dn',{n:3}),g(90,97),cx('rsi',{n:14,x:40,op:'<='}),cx('val',{min:50}),cx('cap',{min:1000,max:200000})]);
ai('강세주3일눌림반등',[cx('val',{min:50}),cx('cap',{min:2000,max:100000}),cx('maX',{a:20,b:60,op:'>'}),cx('nh',{n:60,p:85}),cx('dn',{n:3}),g(98,104),cx('rsi',{n:14,x:50,op:'<='})]);
const SETS=S0.map(s=>({...s,conds:m.fixSet(s).conds,hold:m.SECS[s.sec].hold}));
const sd=(c,e,n)=>{ if(e<n) return null; let a=0,b=0; for(let i=e-n+1;i<=e;i++){const r=c[i]/c[i-1]-1;a+=r;b+=r*r;} a/=n; return Math.sqrt(Math.max(0,b/n-a*a))*100; };
const i0=KD.findIndex(d=>d>='2024-05-01'), sig=SETS.map(()=>({}));
for (let di=i0; di<KD.length; di++){ const D=KD[di], hits=SETS.map(()=>[]);
  for (const s of ST){ const i=s.at[D]; if(i==null||i<60) continue; const val=s.raw[i]*s.v[i]/1e8; if(val<50) continue;
    if(sd(s.cl,i,20)>7) continue; const a=i-69<0?0:i-69, cap=s.sh*s.raw[i]/1e8, ff=fin(s.c,D)[0];
    const X={c:s.cl.slice(a,i+1),v:s.v.slice(a,i+1),sn:{val,cap},o:s.o[i],hi:s.h[i],f:ff?{pbr:ff[2]>0?cap*1e8/ff[2]:null,res:ff[2]&&ff[4]?(ff[2]-ff[4])/ff[4]*100:null}:null};
    SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hits[k].push([s,i,val]); }); }
  hits.forEach((h,k)=>{ sig[k][D]=h.sort((p,q)=>q[2]-p[2]).slice(0,10); }); }
const starts=[]; for(let i=1;i<KD.length;i++) if(KD[i].slice(0,7)!==KD[i-1].slice(0,7)&&KD[i]>='2024-05'&&i+N<KD.length) starts.push(i);
console.log('종목',ST.length,'시작',starts.map(i=>KD[i]).join(' '),'끝',KD[starts.at(-1)+N]);
const NM=['튼튼한 회사의 사고','이익이 느는 싼 회사','튼튼하고 싼 회사','잘 버는 튼튼한 회사','이익이 크게 는 회사','많이 오른 흑자 회사','덜 흔들리는 흑자 회사','흑자로 돌아선 회사','고점 근처+이익 증가','잘 벌고 싼 회사','큰 회사'];
const UC={};
function uni(di){ if(UC[di]) return UC[di]; const D=KD[di],u=[];
  for(const s of ST){ const i=s.at[D]; if(i==null||i<20) continue; const [f,p]=fin(s.c,D); if(!f||!(f[2]>0)) continue; const cap=s.sh*s.raw[i]/1e8; if(cap<1000||s.raw[i]<1000) continue;
    let v=0; for(let j=i-19;j<=i;j++) v+=s.raw[j]*s.v[j]/2e9; if(v<10) continue; const E=f[2]/1e8,a=Math.max(0,i-239);
    u.push({s,i,cap,o:f[0],o0:p?p[0]:null,n:f[1],d:f[3]!=null?f[3]/f[2]*100:NaN,r:f[4]?(f[2]-f[4])/f[4]*100:NaN,roe:f[1]/f[2]*100,per:f[1]>0?cap/(f[1]/1e8):NaN,pbr:cap/E,hi:s.cl[i]/Math.max(...s.cl.slice(a,i+1)),mom:i>=240?s.cl[i]/s.cl[i-240]-1:NaN,sd:sd(s.cl,i,Math.min(i,240))}); }
  return UC[di]=u; }
function picks(di){ const u=uni(di), pr=x=>x.o>0&&x.n>0, gr=x=>x.o0!=null&&x.o0!==0&&x.o!=null?(x.o-x.o0)/Math.abs(x.o0):NaN, st=x=>x.d<=DEBT&&x.r>=RES;
  const t=(f,k,asc)=>u.filter(f).map(x=>[k(x),x]).filter(z=>isFinite(z[0])).sort((a,b)=>asc?a[0]-b[0]:b[0]-a[0]).slice(0,10).map(z=>z[1]);
  const q=u.filter(pr), rk=k=>{const m=new Map([...q].sort((a,b)=>k(a)-k(b)).map((x,i)=>[x,i])); return x=>m.get(x);}, r1=rk(x=>x.roe), r2=rk(x=>x.n/x.cap);
  return [t(x=>x.hi<=.65&&st(x)&&pr(x)&&x.o0!=null&&x.o>=x.o0,x=>x.d,1),t(x=>pr(x)&&gr(x)>=.1&&x.per<=10,x=>x.per,1),t(x=>st(x)&&pr(x),x=>x.pbr,1),t(x=>x.d<=DEBT&&pr(x)&&x.roe>=15,x=>x.roe,0),t(x=>pr(x)&&x.o0>0&&gr(x)>=.3,gr,0),
    t(pr,x=>x.mom,0),t(pr,x=>x.sd,1),t(x=>x.o0<0&&x.o>0,x=>x.pbr,1),t(x=>pr(x)&&x.hi>=.9&&x.o0>0&&gr(x)>=.1,gr,0),t(pr,x=>r1(x)+r2(x),0),t(pr,x=>x.cap,0)]; }
const px=(s,di)=>{ for(let j=di;j>=0;j--){const i=s.at[KD[j]]; if(i!=null) return s.cl[i];} return s.cl[0]; };
const med=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length; return n?(n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2):null;}, avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1), r1=x=>x==null?null:Math.round(x*10)/10;
const mddOf=e=>{let p=e[0],d=0; for(const x of e){p=Math.max(p,x);d=Math.min(d,x/p-1);} return d*100;};
function atr(s,i){ let t=0; for(let j=i-13;j<=i;j++) t+=Math.max(s.h[j]-s.l[j],Math.abs(s.h[j]-s.cl[j-1]),Math.abs(s.l[j]-s.cl[j-1])); return t/14/s.cl[i]; }
function exitAt(S,s,i){ const w=Math.min(.5,Math.max(.01,2*atr(s,i))), end=Math.min(i+S.hold,s.cl.length-1); let pk=s.cl[i]; for(let j=i+1;j<=end;j++){ const st=pk*(1-w); if(s.o[j]<=st) return [j,s.o[j],w]; if(s.l[j]<=st) return [j,st,w]; pk=Math.max(pk,s.h[j]); } return [end,s.cl[end],w]; }
function short(k,a){ let cash=1e8; const pos=[],eq=[],tr=[];
  for(let di=a;di<=a+N;di++){ const D=KD[di];
    for(let q=pos.length-1;q>=0;q--){const p=pos[q]; if(p.xd<=D){cash+=p.amt*(p.xp/p.ep-COST); tr.push(p.xp/p.ep-1-COST); pos.splice(q,1);}}
    const E=()=>cash+pos.reduce((z,p)=>z+p.amt*px(p.s,di)/p.ep,0); let e=E();
    for(const [s,i] of sig[k][D]||[]){ if(pos.some(p=>p.s===s)||i+1>=s.cl.length) continue; const [xj,xp,w]=exitAt(SETS[k],s,i), amt=Math.min(e*.01/w,e*.1,cash); if(amt<e*.005) continue; cash-=amt; pos.push({s,amt,ep:s.cl[i],xd:s.d[xj],xp}); }
    eq.push(E()); }
  return {end:eq.at(-1),mdd:mddOf(eq),n:tr.length,win:tr.filter(x=>x>0).length,sum:tr.reduce((x,y)=>x+y,0)}; }
function long(k,a,step,custom){ let e=1e8; const eq=[],tr=[];
  for(let b=a;b<a+N;b+=step){ const L=custom||picks(b)[k]; if(!L.length){ for(let d=b;d<b+step;d++) eq.push(e); continue; } const w=e/L.length, q=L.map(x=>px(x.s,b));
    for(let d=b;d<=b+step;d++) eq.push(L.reduce((z,x,j)=>z+w*px(x.s,d)/q[j],0)); L.forEach((x,j)=>tr.push(px(x.s,b+step)/q[j]-1-COST)); e=eq.at(-1)*(1-COST); }
  return {end:e,mdd:mddOf(eq),n:tr.length,win:tr.filter(x=>x>0).length,sum:tr.reduce((x,y)=>x+y,0)}; }
const T1=[], sum=(nm,R)=>{ const n=R.reduce((z,x)=>z+x.n,0); T1.push({이름:nm,가운데잔고_만:Math.round(med(R.map(x=>x.end))/1e4),최저:Math.round(Math.min(...R.map(x=>x.end))/1e4),최고:Math.round(Math.max(...R.map(x=>x.end))/1e4),승률:r1(R.reduce((z,x)=>z+x.win,0)/n*100),평균:r1(R.reduce((z,x)=>z+x.sum,0)/n*100),낙폭:r1(med(R.map(x=>x.mdd))),거래:Math.round(n/R.length),마지막시작:Math.round(R.at(-1).end/1e4)}); };
SETS.forEach((S,k)=>sum(`단기 ${S.who} ${S.nm}`,starts.map(a=>short(k,a))));
for(const [st,n] of [[480,'2년'],[240,'1년마다'],[120,'6개월마다']]) NM.forEach((x,k)=>sum(`장기 ${x} · ${n}`,starts.map(a=>long(k,a,st))));
sum('KOSPI',starts.map(a=>{const e=K.slice(a,a+N+1).map(r=>r[4]/K[a][4]*1e8); return {end:e.at(-1),mdd:mddOf(e),n:1,win:+(e.at(-1)>1e8),sum:e.at(-1)/1e8-1};}));
let sd0=7; const rnd=()=>(sd0=(sd0*16807)%2147483647)/2147483647;
const RR=starts.map(a=>{const v=uni(a).map(x=>px(x.s,a+N)/s0(x,a)); return Array.from({length:1000},()=>avg(Array.from({length:10},()=>v[Math.floor(rnd()*v.length)]))*(1-COST)*1e4);}); function s0(x,a){return px(x.s,a);}
const rm=Array.from({length:1000},(_,j)=>med(RR.map(r=>r[j]))).sort((a,b)=>a-b);
const all=RR.map(r=>[...r].sort((a,b)=>a-b)); console.log('아무 10종목 2년: 한 번에 가운데',Math.round(med(all.map(r=>r[500]))),'95%',Math.round(med(all.map(r=>r[950]))),'(만원)');
T1.sort((a,b)=>b.가운데잔고_만-a.가운데잔고_만); console.table(T1);
// ② 오래 들고 있기
const T2=[]; const base={}; const bs=(D,h)=>base[D+h]??=(()=>{const di=KD.indexOf(D); return avg(uni(di).map(x=>x.i+h<x.s.cl.length?x.s.cl[x.i+h]/x.s.cl[x.i]-1-COST:null).filter(x=>x!=null));})();
const add=(nm,E)=>{const o={이름:nm}; for(const [h,n] of [[120,'6개월'],[240,'1년'],[480,'2년']]){ const r=[],x=[]; for(const [s,i,D] of E){ if(i+h>=s.cl.length) continue; const z=s.cl[i+h]/s.cl[i]-1-COST; r.push(z); x.push(z-bs(D,h)); } o[n+'건']=r.length; o[n+'승률']=r1(r.filter(z=>z>0).length/r.length*100); o[n+'평균']=r1(avg(r)*100); o[n+'차이']=r1(avg(x)*100); } T2.push(o); };
SETS.forEach((S,k)=>add(`단기 ${S.who} ${S.nm}`,Object.entries(sig[k]).flatMap(([D,h])=>h.map(([s,i])=>[s,i,D]))));
const ms=[]; for(let i=i0;i<KD.length;i++) if(i===i0||KD[i].slice(0,7)!==KD[i-1].slice(0,7)) ms.push(i);
const MP=ms.map(d=>picks(d)); NM.forEach((x,k)=>add('장기 '+x,ms.flatMap((d,j)=>MP[j][k].map(z=>[z.s,z.i,KD[d]]))));
add('대상 전체(달 첫날)',ms.flatMap(d=>uni(d).map(z=>[z.s,z.i,KD[d]]))); console.table(T2);
fs.writeFileSync('/home/user/orbital/tools/backtest/longleague/res26.json',JSON.stringify({duel:T1,hold:T2},null,0));
console.log('마지막 달 고른 것',Object.fromEntries(NM.map((x,k)=>[x,MP.at(-1)[k].map(z=>z.s.n).join(',')])));
