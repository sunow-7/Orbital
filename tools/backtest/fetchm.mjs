import fs from 'fs';
const kv=JSON.parse(fs.readFileSync('/tmp/stk/kv.json','utf8')); const snap=JSON.parse(kv['stk:snap']).s;
const codes=Object.keys(snap); codes.unshift('^KS11'); console.log('n',codes.length);
let i=0, ok=0, bad=0;
async function one(c){
  const f='/tmp/bt/mon/'+c.replace('^','_')+'.json'; if (fs.existsSync(f)) { ok++; return; }
  const sym=c==='^KS11'?c:c+(snap[c][5]==='P'?'.KS':'.KQ');
  for (let k=0;k<3;k++){ try{
    const r=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(sym)+'?range=10y&interval=1mo',{headers:{'User-Agent':'Mozilla/5.0'}});
    if(!r.ok) throw new Error(r.status); const o=(await r.json()).chart.result[0]; const q=o.indicators.quote[0], ac=(o.indicators.adjclose||[{}])[0].adjclose||q.close;
    const rows=[]; o.timestamp.forEach((t,j)=>{ const c=q.close[j]; if(c==null||!q.open[j]) return; const f=ac[j]&&c?ac[j]/c:1; rows.push([new Date((t+9*3600)*1000).toISOString().slice(0,10), +(q.open[j]*f).toFixed(2), +(q.high[j]*f).toFixed(2), +(q.low[j]*f).toFixed(2), +(c*f).toFixed(2), q.volume[j]||0, c]); });
    fs.writeFileSync(f, JSON.stringify(rows)); ok++; return; } catch(e){ await new Promise(r=>setTimeout(r,1500*(k+1))); } }
  bad++;
}
async function worker(){ while(i<codes.length){ const c=codes[i++]; await one(c); if((ok+bad)%250===0) console.log(ok,bad); } }
await Promise.all(Array.from({length:8},worker)); console.log('done',ok,bad);
