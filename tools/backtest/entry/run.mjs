// 32번째: 장기 조건식을 경기선행지수가 켜졌을 때만 사기. 자료: /tmp/ylong/d(야후 일봉 2006~) /tmp/mkt/cli_on.json(그때 발표된 판의 신호 + 코스피)
import fs from 'fs';
const m=await import('/home/user/orbital/worker/stock.js'), DIR='/home/user/orbital/tools/backtest/';
const snap=JSON.parse(JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8'))['stk:snap']).s, CL=JSON.parse(fs.readFileSync('/tmp/mkt/cli_on.json')), KD=Object.keys(CL), ON=KD.map(d=>CL[d][0]), KS=KD.map(d=>CL[d][1]), DX=Object.fromEntries(KD.map((d,i)=>[d,i]));
const H=240,COST=.003, Q=JSON.parse(fs.readFileSync(DIR+'longleague/new12.json')), pick=n=>Q.find(s=>s.nm.startsWith(n)), g1=pick('개선 1차');
const SETS=[g1,{...g1,nm:'2단계_테마순환',conds:g1.conds.filter(c=>c.k!=='sd')},pick('상승추세_눌림'),pick('추세눌림_3일'),pick('장기추세_60')].map(s=>({nm:s.nm,conds:m.fixSet(s).conds}));
const hit=SETS.map(()=>KD.map(()=>[])), P=[], UN=KD.map(()=>[]); let used=0; // UN = 그날 거래대금 30억 이상 아무 종목
for(const c of Object.keys(snap)){ const f='/tmp/ylong/d/'+c+'.json'; if(!fs.existsSync(f)) continue; const R=JSON.parse(fs.readFileSync(f)).filter(r=>r[4]>0&&r[1]>0); if(R.length<320) continue; used++;
  const cl=R.map(r=>r[4]),v=R.map(r=>r[5]),sh=snap[c][3]*1e8/snap[c][0], px=new Float64Array(KD.length).fill(NaN); const at=new Int32Array(KD.length).fill(-1);
  R.forEach((r,i)=>{const d=DX[r[0]]; if(d!=null){px[d]=cl[i];at[d]=i;}}); let last=NaN; for(let d=0;d<px.length;d++){ if(px[d]===px[d]) last=px[d]; else px[d]=last; } const id=P.push(px)-1;
  for(let d=0;d<KD.length;d++){ const i=at[d]; if(i<69) continue; const val=cl[i]*v[i]/1e8; if(val<30||!v[i]) continue; UN[d].push(id);
    let a=0,b=0,bad=0; for(let j=i-19;j<=i;j++){const r=cl[j]/cl[j-1]-1; a+=r;b+=r*r; if(Math.abs(r)>.35) bad=1;} a/=20; if(bad||Math.sqrt(Math.max(0,b/20-a*a))*100>7) continue;
    const X={c:cl.slice(i-69,i+1),v:v.slice(i-69,i+1),sn:{val,cap:sh*cl[i]/1e8},o:R[i][1],hi:R[i][2],f:null}; SETS.forEach((S,k)=>{ if(S.conds.every(cd=>m.test(cd,X))) hit[k][d].push([id,val]); }); } }
console.log('종목',used,'날',KD.length,'켜짐',(ON.reduce((a,b)=>a+b)/ON.length*100).toFixed(0)+'%');
hit.forEach(h=>h.forEach((x,d)=>{h[d]=x.sort((p,q)=>q[1]-p[1]).slice(0,10).map(z=>z[0]);}));
const off=[]; for(let d=KD.length-1,n=KD.length-1;d>=0;d--){ off[d]=n; if(!ON[d]) n=d; } // d 뒤에 처음 꺼지는 날
const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1), r1=x=>Math.round(x*1000)/10, mid=KD.findIndex(d=>d>='2017'), T=KD.length, y22=KD.findIndex(d=>d>='2022-12');
const st=(E)=>({건:E.length,평균:r1(avg(E.map(e=>e.r))),승률:r1(avg(E.map(e=>+(e.r>0)))),코스피보다:r1(avg(E.map(e=>e.x))),앞:r1(avg(E.filter(e=>e.d<mid).map(e=>e.r))),뒤:r1(avg(E.filter(e=>e.d>=mid).map(e=>e.r)))});
function money(k,mode){ let cash=1e8,pos=[],pk=0,dd=0,n=0,inv=0; for(let d=0;d<T;d++){ pos=pos.filter(p=>{ if(d<p.x) return true; cash+=p.a*(P[p.s][d]/p.e-COST); return false; }); const eq=()=>cash+pos.reduce((z,p)=>z+p.a*P[p.s][d]/p.e,0), e=eq();
    if(mode==='가'||ON[d]) for(const s of hit[k][d]){ if(pos.some(p=>p.s===s)) continue; const a=Math.min(e*.05,cash); if(a<e*.01) continue; cash-=a;n++; pos.push({s,a,e:P[s][d],x:Math.min(d+H,mode==='다'?off[d]+1:1e9)}); }
    const q=eq(); pk=Math.max(pk,q); dd=Math.min(dd,q/pk-1); inv+=1-cash/q; } const q=cash+pos.reduce((z,p)=>z+p.a*P[p.s][T-1]/p.e,0); return {잔고억:Math.round(q/1e6)/100,낙폭:r1(dd),산횟수:n,투자비중:r1(inv/T)}; }
const OUT=[], all=[];
SETS.forEach((S,k)=>{ const E=[],F=[]; hit[k].forEach((h,d)=>{ if(d+H>=T) return; for(const s of h){ const r=P[s][d+H]/P[s][d]-1-COST; E.push({d,r,x:r-(KS[d+H]/KS[d]-1)}); if(ON[d]){const z=Math.min(d+H,off[d]+1), q=P[s][z]/P[s][d]-1-COST; F.push({d,r:q,x:q-(KS[z]/KS[d]-1)});} } });
  const A=st(E),B=st(E.filter(e=>ON[e.d])),C=st(E.filter(e=>!ON[e.d])),G=st(F), mA=money(k,'가'),mB=money(k,'나'),mC=money(k,'다'), ok=(z,q)=>z.평균>A.평균&&z.승률>A.승률&&z.앞>A.앞&&z.뒤>A.뒤&&q.낙폭>mA.낙폭&&q.잔고억>=mA.잔고억; all.push(E);
  const o={이름:S.nm,가:{...A,...mA},나:{...B,...mB},꺼진날:C,다:{...G,...mC},나통과:ok(B,mB),다통과:ok(G,mC),'2022-11까지':st(E.filter(e=>e.d+H<y22))}; OUT.push(o); console.log('\n'+S.nm); for(const t of ['가','나','꺼진날','다','나통과','다통과','2022-11까지']) console.log('  ',t,JSON.stringify(o[t])); });
let pk=0,dd=0; for(const x of KS){pk=Math.max(pk,x);dd=Math.min(dd,x/pk-1);} console.log('\n코스피 1억 →',(KS[T-1]/KS[0]).toFixed(2),'낙폭',r1(dd));
const L=T-H, stat=s=>avg(all.map(E=>{let a=0,b=0,n=0;for(const e of E){a+=e.r; if(s[e.d]){b+=e.r;n++;}} return n?b/n-a/E.length:0;})), b0=stat(ON), sh=[]; for(let k=250;k<L-250;k+=15) sh.push(stat(ON.slice(0,L).map((_,i)=>ON[(i+k)%L])));
console.log('다섯 평균 차이',r1(b0),'%p, 운 확률',(sh.filter(x=>x>=b0).length/sh.length).toFixed(3),sh.length);
// 덤(결과를 본 뒤 붙임): 같은 날 아무 종목과 비교 = 고르는 힘
const ub=UN.map((u,d)=>d+H<T&&u.length?[avg(u.map(s=>P[s][d+H]/P[s][d]-1-COST)),avg(u.map(s=>+(P[s][d+H]/P[s][d]-1-COST>0)))]:null);
SETS.forEach((S,k)=>{ const f=(a,b)=>{const E=all[k].filter(e=>e.d>=a&&e.d+(b===y22?H:0)<b&&ub[e.d]); return {승률:r1(avg(E.map(e=>+(e.r>0)))),아무승률:r1(avg(E.map(e=>ub[e.d][1]))),평균:r1(avg(E.map(e=>e.r))),아무평균:r1(avg(E.map(e=>ub[e.d][0])))};}; OUT[k].고르는힘={'2022-11까지':f(0,y22),'2024-05부터':f(KD.findIndex(d=>d>='2024-05'),T)}; console.log(S.nm,JSON.stringify(OUT[k].고르는힘)); });
fs.writeFileSync(DIR+'entry/res32.json',JSON.stringify(OUT));
