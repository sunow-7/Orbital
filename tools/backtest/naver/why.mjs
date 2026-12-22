import fs from 'fs';
const L=JSON.parse(fs.readFileSync('/tmp/ai/last.json','utf8')).map(r=>r.code).filter((_, i)=>i%15===0).slice(0,30);
let n=0,inR=0,eqO=0,eqPrev=0,mis=0; const ex=[];
for (const c of L){
  const g=async p=>(await fetch('https://m.stock.naver.com/api/stock/'+c+'/price?pageSize=60&page='+p,{headers:{'User-Agent':'Mozilla/5.0'}})).json(); const a=[...await g(1),...await g(2)];
  const N=Object.fromEntries(a.map(x=>[x.localTradedAt.slice(0,10),{o:+String(x.openPrice).replace(/,/g,''),h:+String(x.highPrice).replace(/,/g,''),l:+String(x.lowPrice).replace(/,/g,''),c:+String(x.closePrice).replace(/,/g,'')}]));
  const Y=JSON.parse(fs.readFileSync('/tmp/bt/data/'+c+'.json','utf8')).filter(y=>N[y[0]]&&y[0]<='2026-12-18');
  for (let i=1;i<Y.length;i++){ const y=Y[i], nn=N[y[0]]; n++; if(Math.abs(y[6]/nn.c-1)<=0.001) continue; mis++;
    if(y[6]>=nn.l&&y[6]<=nn.h) inR++; if(Math.abs(y[6]-nn.o)<1) eqO++; const pv=N[Y[i-1][0]]; if(pv&&Math.abs(y[6]-pv.c)<1) eqPrev++;
    if(ex.length<6) ex.push([c,y[0],'Y',y[1],y[2],y[3],y[6],'N',nn.o,nn.h,nn.l,nn.c]); }
}
console.log({n,mis,inRange:inR,eqOpen:eqO,eqPrevClose:eqPrev}); console.table(ex);
