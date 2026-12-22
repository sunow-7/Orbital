import fs from 'fs';
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const load=f=>{ let R=JSON.parse(fs.readFileSync(f)); const o={}; for(const r of R){ o[r[0].slice(0,7)]=r; } return o; };
const K=load('/tmp/bt/mon/_KS11.json'); const M=Object.keys(K).sort(); // YYYY-MM
const ST=[]; for (const c of Object.keys(snap)){ const f='/tmp/bt/mon/'+c+'.json'; if(fs.existsSync(f)) ST.push({c,n:snap[c][4],m:load(f)}); }
const r2=x=>Math.round(x*100)/100, COST=0.003;
function run(L, N, mode){ // mode: 'mom' or 'all'
  let eq=1, pk=1, mdd=0, prev=new Set(); const pts=[], qs=[];
  for (let i=L; i<M.length; i++){ const mm=M[i]; if(!/-(03|06|09|12)$/.test(mm)) continue; const j=Math.min(i+3, M.length-1); if(j<=i) break;
    const el=[]; for (const s of ST){ const a=s.m[M[i-L]], b=s.m[M[i-1]], c=s.m[mm], d=s.m[M[j]]; if(!a||!b||!c||!d) continue;
      const val=c[6]*c[5]/21/1e8; if(c[6]<1000||val<10) continue; el.push({c:s.c,n:s.n,mo:b[4]/a[4]-1, r:d[4]/c[4]-1, cap:c[6]*c[5]}); }
    let pick = mode==='mom' ? el.sort((x,y)=>y.mo-x.mo).slice(0,N) : mode==='rev' ? el.sort((x,y)=>x.mo-y.mo).slice(0,N) : mode==='big' ? el.sort((x,y)=>y.cap-x.cap).slice(0,N) : el;
    const ids=new Set(pick.map(x=>x.c)); const turn = prev.size? [...ids].filter(x=>!prev.has(x)).length/ids.size : 1; prev=ids;
    const r = pick.reduce((a,x)=>a+x.r,0)/pick.length - turn*COST; eq*=1+r; pk=Math.max(pk,eq); mdd=Math.min(mdd,eq/pk-1);
    pts.push([M[j], r2(eq*100)]); qs.push({f:mm,t:M[j],r:r2(r*100),n:pick.length,top:pick.slice(0,5).map(x=>x.n)}); if (j===M.length-1) break; }
  return {pts, qs, mdd:r2(mdd*100)}; }
const start='2018-03';
function stats(res, from, to){ const q=res.qs.filter(x=>x.f>=from&&x.f<to); let e=1; q.forEach(x=>e*=1+x.r/100); const yrs=q.length/4; return {ret:r2((e-1)*100), cagr: yrs? r2((Math.pow(e,1/yrs)-1)*100):null, n:q.length, win: Math.round(q.filter(x=>x.r>0).length/q.length*100)}; }
const kq=(from,to)=>{ const a=K[from], b=K[to]; return r2((b[4]/a[4]-1)*100); };
const V=[['6개월 상승 상위 20',6,20,'mom'],['6개월 상위 30',6,30,'mom'],['12개월 상위 20',12,20,'mom'],['12개월 상위 30',12,30,'mom'],['같은 종목 전체 똑같이',12,0,'all'],['(참고) 12개월 하락 상위 30',12,30,'rev'],['(참고) 거래대금 상위 30',12,30,'big']];
const out={periods:[['앞 기간','2018-03','2023-03'],['뒤 기간','2023-03','2026-12'],['전체','2018-03','2026-12']], v:[]};
for (const [nm,L,N,mode] of V){ const res=run(L,N,mode); res.qs=res.qs.filter(x=>x.f>=start); let e=1; res.pts=res.qs.map(x=>{e*=1+x.r/100; return [x.t,r2(e*100)];});
  let pk=1,mdd=0,ee=1; res.qs.forEach(x=>{ee*=1+x.r/100;pk=Math.max(pk,ee);mdd=Math.min(mdd,ee/pk-1)});
  const row={nm, per: out.periods.map(([p,f,t])=>({p,...stats(res,f,t)})), mdd:r2(mdd*100), pts:res.pts, last:res.qs[res.qs.length-1]}; out.v.push(row);
  if(mode==='big') console.log(res.qs.map(x=>x.f+':'+x.r).join(' '));
  console.log(nm, JSON.stringify(row.per), 'mdd', row.mdd, 'last', JSON.stringify(row.last)); }
out.kospi=out.periods.map(([p,f,t])=>({p,ret:kq(f,t==='2026-12'?M[M.length-1]:t)}));
let k0=K[start][4]; out.kpts=M.filter(m=>m>=start&&/-(03|06|09|12)$/.test(m)).map(m=>[m, r2(K[m][4]/k0*100)]);
console.log('kospi',JSON.stringify(out.kospi));
fs.writeFileSync('/tmp/bt/mom.json',JSON.stringify(out));
