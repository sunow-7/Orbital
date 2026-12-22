// 1억 가상 계좌로 파는 방식 비교 (네이버 시세). node sim.mjs [all|sample]
import fs from 'fs';
const m = await import('/home/user/orbital/worker/stock.js');
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const COST=0.003, CAP=10, START=1e8, RISK=0.01, MAXW=0.10;
const K=JSON.parse(fs.readFileSync('/tmp/bt/data/_KS11.json')).filter(r=>r[0]<='2026-12-18'); const KD=K.map(r=>r[0]);
const codes = process.argv[2]==='sample' ? JSON.parse(fs.readFileSync('/tmp/nv/codes.json')) : Object.keys(snap);
const ST=[];
for (const c of codes){ const f=['/tmp/nv/all/','/tmp/nv/data/'].map(d=>d+c+'.json').find(fs.existsSync); if(!f) continue;
  const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[0]>='2022-12-01'&&r[0]<='2026-12-18'&&r[4]&&r[1]&&r[2]&&r[3]); if(R.length<80) continue;
  const last=R[R.length-1], sh=snap[c][3]*1e8/(last[6]||snap[c][0]);
  ST.push({c,n:snap[c][4],d:R.map(r=>r[0]),o:R.map(r=>r[1]),h:R.map(r=>r[2]),l:R.map(r=>r[3]),cl:R.map(r=>r[4]),v:R.map(r=>r[5]),raw:R.map(r=>r[6]),sh,at:Object.fromEntries(R.map((r,i)=>[r[0],i]))}); }
console.log('stocks',ST.length);
const SETS=m.SEED.filter(s=>!s.conds.some(c=>c.k==='pbr'||c.k==='res')).map(s=>({...s,conds:m.fixSet(s).conds,ru:m.ruleOf(s),hold:m.SECS[s.sec].hold}));
const start=70, sig=SETS.map(()=>({}));
for (let di=start; di<KD.length; di++){ const D=KD[di]; const hits=SETS.map(()=>[]);
  for (const s of ST){ const i=s.at[D]; if(i==null||i<60) continue;
    const a=Math.max(0,i-69), X={c:s.cl.slice(a,i+1),v:s.v.slice(a,i+1),sn:{val:s.raw[i]*s.v[i]/1e8,cap:s.sh*s.raw[i]/1e8},o:s.o[i],hi:s.h[i],f:null};
    if (X.sn.val<10) continue; SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hits[k].push([s,i,X.sn.val]); }); }
  SETS.forEach((S,k)=>{ sig[k][D]=hits[k]; }); }
const atr=(s,i)=>{ let t=0; for(let j=i-13;j<=i;j++) t+=Math.max(s.h[j]-s.l[j],Math.abs(s.h[j]-s.cl[j-1]),Math.abs(s.l[j]-s.cl[j-1])); return t/14/s.cl[i]; };
// 파는 방식: 한 종목 거래의 (나가는 날 j, 나가는 값) 계산
function exitOf(rule,S,s,i,w){ const ep=s.cl[i], end=Math.min(i+S.hold,s.cl.length-1); let pk=ep, pc=ep;
  for (let j=i+1;j<=end;j++){ const o=s.o[j],h=s.h[j],l=s.l[j],c=s.cl[j];
    if (rule==='fix'){ const sl=ep*(1-w), tp=ep*(1+S.ru.tp/100); if(o<=sl) return [j,o]; if(l<=sl) return [j,sl]; if(o>=tp) return [j,o]; if(h>=tp) return [j,tp]; }
    else if (rule==='trail'||rule==='atr'){ const st=pk*(1-w); if(o<=st) return [j,o]; if(l<=st) return [j,st]; pk=Math.max(pk,h); }
    else if (rule==='atrc'){ if(c<=pc*(1-w)) return [j,c]; pc=Math.max(pc,c); }
  } return [end,s.cl[end]]; }
const rows=[];
SETS.forEach((S,k)=>{ for (const [D,hs] of Object.entries(sig[k])) { if (D<'2024-01-02') continue; for (const [s,i,val] of hs) { const end=Math.min(i+S.hold,s.cl.length-1); if(end<=i||i+S.hold>s.cl.length-1) continue;
  const w=Math.max(0.01,2*atr(s,i)); const [xj,xp]=exitOf('atr',S,s,i,w); rows.push([S.nm,m.SECS[S.sec].nm,D,s.c,Math.round(val),+((s.cl[end]/s.cl[i]-1-COST)*100).toFixed(3),+((xp/s.cl[i]-1-COST)*100).toFixed(3)]); } } });
fs.writeFileSync('/tmp/flt/sig.json',JSON.stringify(rows)); console.log('rows',rows.length);
