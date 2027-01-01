/* ORBITAL 원자 시계 (v3.280): 월·주·시는 별 먼지 궤도, 분·초·밀리초는 가는 금속 띠. 예약은 진주, 다음 예약은 환한 빛.
   app.js 의 renderRing()이 set()으로 일정·기억의 점을 넘겨주고, 화면에 보일 때만 초당 30번쯤 그린다. */
window.ATOM=(()=>{
const CX=160,CY=160,TAU=Math.PI*2,DEG=Math.PI/180,VX=-14,VY=10,VW=348,VH=312,TAIL=.96;   /* V*: 화면에 담는 범위 */
const still=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const CFG={line:1,lap:9,sway:50,size:80,dust:100,text:'spin',tgap:4,unit:45};
let cv=null,c=null,W=1,NOW=0,items=[],mem=[[],[],[]],look='light',on=false,seen=true,thin=1,spots=[],lap=.38,tp=0,cost=0,cn=0;
/* 궤도: 시 < 주 < 월. phi=기울기 */
const ORB=[{k:'hour',rx:104,ry:62,phi:90},{k:'week',rx:124,ry:68,phi:30},{k:'month',rx:141,ry:74,phi:150}],MIN={rx:61,ry:51,phi:0},SEC={rx:29.5,ry:29.5,phi:0},MS={rx:16,ry:16,phi:0};
const PH=[.213,.076,0,.081,.283],TURNS=[4,2,1,8,16],run=i=>(lap*TURNS[i]+PH[i])%1;   /* 월 한 바퀴 동안 시4·주2·월1·분8·초16바퀴. 출발 자리는 구끼리 겹치지 않게 맞춘 값 [시,주,월,분,초] */
/* 공중에 떠서 아주 천천히 기울고 숨 쉰다 */
const LIVE={on:still?0:1,ax:0,ay:0,bob:0,br:1,t:0},MOOD={a:.5,v:0};
function live(dt){MOOD.a+=(CFG.sway/100-MOOD.a)*(1-Math.exp(-dt*1.6));MOOD.v+=dt*.36;const V=MOOD.v,w=(p,h=0)=>Math.sin(V/p*TAU+h),a=LIVE.on*DEG*MOOD.a;LIVE.t=V;LIVE.ax=a*10*w(9);LIVE.ay=a*15*w(13,2);LIVE.bob=LIVE.on*MOOD.a*5*w(6.5,.5);LIVE.br=1+LIVE.on*MOOD.a*.018*w(4.2)}
function float(q,R){const [x,y,z]=q,cy=Math.cos(LIVE.ay),sy=Math.sin(LIVE.ay),cx=Math.cos(LIVE.ax),sx=Math.sin(LIVE.ax),x1=x*cy+z*sy,z1=z*cy-x*sy,y1=y*cx-z1*sx,z2=z1*cx+y*sx,k=LIVE.on?LIVE.br*720/(720-z2):1;return {x:CX+x1*k,y:CY+y1*k+LIVE.bob,z:z2/R}}
/* 궤도 위의 자리: f=0 은 맨 위, 시계 방향. off=바깥으로 떨어진 거리. z>0 이면 앞쪽 */
function at(o,f,off=0){const p=(o.phi+(o.k?LIVE.on*MOOD.a*4*Math.sin(LIVE.t/(o.k==='hour'?7.3:o.k==='week'?8.9:10.7)*TAU+o.phi):0))*DEG,C=Math.cos(p),S=Math.sin(p),a=Math.atan2(-o.ry*C,-o.rx*S)+f*TAU,u=(o.rx+off)*Math.cos(a),v=(o.ry+off)*Math.sin(a);
 return float([u*C-v*S,u*S+v*C,Math.sqrt(Math.max(0,o.rx**2-o.ry**2))*Math.sin(a)],o.rx)}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const NUC = Array.from({length: 14}, (_, i) => { const y = 1 - 2 * (i + .5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a), i % 2]; });
/* 보석 색: [깊은 색, 본색, 속빛] */
const GEM={month:[[4,62,46],[14,122,88],[96,214,168]],week:[[122,70,8],[205,142,34],[255,222,130]],hour:[[52,24,98],[112,70,176],[196,160,248]],min:[[10,34,96],[30,82,176],[122,178,255]],sec:[[92,6,26],[178,26,54],[255,128,138]],ms:[[120,130,150],[206,214,228],[255,255,255]]};
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(a,o=1)=>`rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${o})`;
let gold,gold2,bg,LIT;
function setLook(m){look=m;const d=m==='dark';gold=d?[196,164,104]:[172,140,78];gold2=d?[255,238,200]:[236,214,164];bg=d?[13,21,36]:[246,250,255];LIT=d?[[255,250,236],[255,196,84]]:[[255,214,120],[246,158,20]]}
setLook('light');
const RING=[{o:ORB[0],g:'hour',i:0,r:11.8,w:2.1},{o:ORB[1],g:'week',i:1,r:13.6,w:2.1},{o:ORB[2],g:'month',i:2,r:15.5,w:2.1},{o:MIN,g:'min',i:3,r:10.2,w:1.7},{o:SEC,g:'sec',i:4,r:8.8,w:1.4},{o:MS,g:'ms',i:-1,r:5.5,w:.9}];
/* 별 먼지: 간격·크기·밝기가 제각각이고 궤도를 따라 아주 천천히 흐른다. 구가 지나간 자리는 물들었다가 흩어진다 */
const gs=()=>{let v=0;for(let k=0;k<4;k++)v+=rnd();return (v-2)*1.2};
const DUST=Object.fromEntries([['hour',620],['week',720],['month',820]].map(([k,n])=>{const kn=Array.from({length:9},()=>[rnd(),.012+.03*rnd()]);return [k,Array.from({length:n},()=>{const c=kn[Math.floor(rnd()*9)],inK=rnd()<.24;return {f:((inK?c[0]+gs()*c[1]:rnd())+1)%1,o:gs()*(rnd()<.14?5.5:1.5),r:.22+.62*rnd()**4,a:.25+.75*rnd()**1.5,v:.0006+.0012*rnd(),p:rnd()*TAU,q:.25+.5*rnd()}})]}));
const spot=(o,m,s)=>(m.f+(still?0:s*m.v))%1;
/* 자리 계산은 궤도마다 160곳만 하고 그 사이는 이어서 쓴다(휴대폰 부담 줄이기) */
const TN=160,table=o=>Array.from({length:TN+1},(_,k)=>{const a=at(o,k/TN),e=at(o,k/TN,4);return [a.x,a.y,a.z,(e.x-a.x)/4,(e.y-a.y)/4]});
const look2=(T,x,o)=>{const q=x*TN,i=Math.min(TN-1,Math.floor(q)),t=q-i,a=T[i],e=T[i+1],m=j=>a[j]+(e[j]-a[j])*t;return {x:m(0)+m(3)*o,y:m(1)+m(4)*o,z:m(2)}};
function dust(R,f,list){const T=table(R.o);const dk=look==='dark',K=CFG.dust/100,s=still?0:NOW,G=GEM[R.g];
 for(let j=0;j<DUST[R.o.k].length;j+=thin){const m=DUST[R.o.k][j],x=spot(R.o,m,s),u=(f-x+2)%1,lit=(1-u)**2.4,wide=.3+.7*Math.min(1,u/.45),p=look2(T,x,m.o*wide),near=.5+.5*p.z,end=u>.8?.12+.88*((1-u)/.2)**1.5*.4:1,tw=.8+.2*Math.sin(s*m.q+m.p);
  const col=mixc(dk?gold2:gold,G[dk?2:1],Math.min(1,lit*1.2)),al=Math.min(1,m.a*((dk?.5:.72)+.6*lit)*K*end*tw*(.45+.55*near)),rd=m.r*(1+.45*lit)*(1+.3*p.z*(LIVE.on?1:0));if(al<.035)continue;
  list.push({z:p.z*R.o.rx,d:()=>{c.fillStyle=css(col,al);if(rd<.42){c.fillRect(p.x-rd*.9,p.y-rd*.9,rd*1.8,rd*1.8);return}c.beginPath();c.arc(p.x,p.y,rd,0,TAU);c.fill()}})}
 /* 궤도를 따라 깔린 아주 옅은 안개 */
 const H=60,Q=Array.from({length:H+1},(_,k)=>at(R.o,f-.86*k/H));for(let k=0;k<H;k++){const a=Q[k],e=Q[k+1],u=k/H,z=(a.z+e.z)/2,cl=mixc(G[1],gold,Math.min(1,u*2.2)),v=(dk?.1:.11)*K*(1-u)**.5*(.5+.5*(.5+.5*z));list.push({z:z*R.o.rx-2,d:()=>{c.lineCap='butt';for(const w of [5,2]){c.strokeStyle=css(cl,v);c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(e.x,e.y);c.stroke()}}})}
 /* 구 바로 뒤의 옅은 김: 먼지가 갓 물든 느낌 */
 for(let k=1;k<=16;k++){const p=at(R.o,f-k*.007),v=1-k/17;list.push({z:p.z*R.o.rx-1,d:()=>{const w=5.5,q=c.createRadialGradient(p.x,p.y,0,p.x,p.y,w);q.addColorStop(0,css(G[1],(dk?.13:.09)*v*K));q.addColorStop(1,css(G[1],0));c.fillStyle=q;c.fillRect(p.x-w,p.y-w,2*w,2*w)}})}
 return at(R.o,f)}
/* 분·초·밀리초: 구 쪽은 보석 색, 뒤로 갈수록 금빛인 가는 띠. 마지막 1/5은 사라진다 */
function wire(R,f,list){if(!CFG.line)return at(R.o,f);if(R.o.k)return dust(R,f,list);const N=72,P=Array.from({length:N+1},(_,k)=>at(R.o,f-TAIL*k/N));
 for(let k=0;k<N;k++){const a=P[k],b=P[k+1],u=(k+.5)/N,z=(a.z+b.z)/2,ang=Math.atan2(b.y-a.y,b.x-a.x),shine=.5+.5*Math.sin(ang*2+LIVE.t*.35+R.i),near=.5+.5*z;
  let col=mixc(GEM[R.g][1],mixc(gold,gold2,shine*.75),Math.min(1,u/.42)**.8);col=mixc(bg,col,.62+.38*near);
  const w=(.55+R.w*(1-u)**1.25)*(1+.35*z*(LIVE.on?1:0)),fade=u>.76?((1-u)/.24)**1.3:1;list.push({z:z*R.o.rx,d:()=>{c.lineCap=fade<1?'butt':'round';c.strokeStyle=css(col,fade);c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}});
  if(w>1.1&&fade===1&&near>.35)list.push({z:z*R.o.rx+15,d:()=>{c.lineCap='round';c.strokeStyle=css(mixc(col,[255,255,255],.25+.5*shine*near));c.lineWidth=w*.28;c.beginPath();c.moveTo(a.x-w*.16,a.y-w*.2);c.lineTo(b.x-w*.16,b.y-w*.2);c.stroke()}})}
 return P[0]}
/* 보석에 새긴 글자: 값과 단위를 붙인 한 낱말(1月, Mon, 1시, 01분, 01초). 구의 여섯 방향에 같은 낱말이 있다 */
const FACE="'Noto Serif KR','Nanum Myeongjo','Apple SD Gothic Neo',serif",TEX=new Map(),TS=128;
function tex(t,g){const k=t+g+CFG.unit;let e=TEX.get(k);if(e)return e;e=document.createElement('canvas');e.width=e.height=TS;const x=e.getContext('2d'),wk=g==='week',F=n=>`700 ${n}px ${FACE}`;M=/^(\d+)(.+)$/.exec(t),H=M?M[1]:t,U=M?M[2]:'',ur=CFG.unit/100;x.textAlign='left';x.textBaseline='alphabetic';
 /* 숫자는 크게, 뒤의 단위(月·시·분·초)는 작게. 한 낱말로 붙여 가운데에 놓는다 */
 x.font=F(100);const wh=x.measureText(H).width,wu=U?x.measureText(U).width*ur+4:0,fs=Math.min(84,112/(wh+wu)*100);
 x.font=F(fs);const m=x.measureText(H),y=TS/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,x0=TS/2-(wh+wu)*fs/200,q=x.createLinearGradient(0,TS*.25,0,TS*.75);
 if(wk){q.addColorStop(0,'#4a2803');q.addColorStop(1,'#2e1701')}else{q.addColorStop(0,'#fffdf6');q.addColorStop(.6,'#fff3d8');q.addColorStop(1,'#f6dca6')}
 const put=d=>{x.font=F(fs);x.fillText(H,x0,y+d);if(U){x.font=F(fs*ur);x.fillText(U,x0+(wh+4)*fs/100,y+d)}};
 x.fillStyle=wk?'rgba(255,236,180,.55)':'rgba(0,0,0,.5)';put(2.4);x.fillStyle=q;put(0);TEX.set(k,e);if(TEX.size>260)TEX.delete(TEX.keys().next().value);return e}
/* 반듯한 판(구·면마다 하나)에 감아 그린 뒤 통째로 옮겨, 기울어도 줄이 생기지 않게 한다. 느린 기기에서는 판을 thin번에 한 번만 새로 그린다 */
const PLATE=new Map();let fno=0;
function plate(k){let e=PLATE.get(k);if(!e){const s=document.createElement('canvas');s.width=s.height=TS;e={s,x:s.getContext('2d'),t:'',n:PLATE.size,f:-9};PLATE.set(k,e)}return e}
/* 앞에서 본 낱말 그림을 ang 만큼 돌아간 구면에 감는다. v=1이면 위아래로 돌 때 */
function wrap(key,t,g,x,y,r,ang,v,al){const e=plate(key+g);const tk=t+CFG.unit;if(e.t!==tk||fno-e.f>thin||(fno+e.n)%thin===0){const im=tex(t,g),sx=e.x,N=r>14?64:32,W2=TS/N,src=k=>{const l=Math.asin(Math.max(-1,Math.min(1,k)))-ang;return Math.abs(l)>=TAU/4?(l>0?1:0):Math.sin(l)/2+.5};e.t=tk;e.f=fno;sx.clearRect(0,0,TS,TS);
  for(let i=0;i<N;i++){const a=-1+2*i/N,s0=src(a)*TS,s1=src(a+2/N)*TS;if(s1-s0<.02)continue;if(v)sx.drawImage(im,0,s0,TS,s1-s0,0,i*W2,TS,W2);else sx.drawImage(im,s0,0,s1-s0,TS,i*W2,0,W2,TS)}}
 c.globalAlpha=al;c.imageSmoothingQuality='high';c.drawImage(e.s,x-r,y-r,2*r,2*r);c.globalAlpha=1}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)};
let WORD={};
function words(d){const p=n=>String(n).padStart(2,'0');WORD={month:d.getMonth()+1+'月',week:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()],hour:(d.getHours()%12||12)+'시',min:p(d.getMinutes())+'분',sec:p(d.getSeconds())+'초'}}
const TOFF={month:0,week:.17,hour:.37,min:.58,sec:.79};
/* 전자의 스핀: 기운 축이 팽이처럼 천천히 원을 그리고(세차), 이웃한 구끼리 도는 방향이 반대 */
const SPINUP={month:1,week:0,hour:1,min:0,sec:1};
const axis3=g=>{const t=still?0:NOW/9*TAU*(SPINUP[g]?1:-1),p=t+TOFF[g]*TAU,q=.2;return [Math.sin(q)*Math.cos(p),-Math.cos(q),Math.sin(q)*Math.sin(p)]};
/* 90도씩 도는 주사위처럼: 옆 → 위 → 옆 → 아래로 번갈아 돌아 여섯 방향을 모두 지난다. 낱말이 앞에 오면 느려지고, 넘어갈 때 빨라진다 */
function letter(x,y,r,g){const w=WORD[g];if(!w||CFG.text==='off'||r<5.5)return;
 if(CFG.text==='spin'){const A=axis3(g),T=still?0:NOW/CFG.tgap+TOFF[g]*4,n=Math.floor(T),u=T-n,a=TAU/4*(u-.9*Math.sin(u*TAU)/TAU),v=n%2,d=(n%4<2?1:-1)*(SPINUP[g]?1:-1);c.save();c.translate(x,y);c.rotate(Math.atan2(A[0],-A[1]));
  /* 면과 면 사이의 가는 금선: 넘어갈 때만 비친다 */
  const mv=Math.sin(a*2)**2;if(mv>.03){const l=a-TAU/8,k=Math.abs(Math.sin(l))*r;c.strokeStyle=css(gold2,.5*mv);c.lineWidth=Math.max(.35,r*.05);const s=(l>0)===(d>0)?-TAU/4:TAU/4;c.save();if(v)c.rotate(TAU/4);c.beginPath();c.ellipse(0,0,k,r*.99,0,s,s+TAU/2);c.stroke();c.restore()}
  [[0,a],[1,a-TAU/4]].forEach(([i,h])=>{const al=ease((Math.cos(h)-.35)/.45);if(al>.02)wrap(i,w,g,0,0,r,h*d,v,al)});c.restore()}
 else wrap(0,w,g,x,y,r,0,0,still?1:.3+.7*ease(1.6*(.5+.5*Math.cos((NOW/CFG.tgap/2+TOFF[g])*TAU))))}
function gem(x,y,r,g){const [d,m,l]=GEM[g];let q=c.createRadialGradient(x,y,r*.6,x,y,r*2.6);q.addColorStop(0,css(m,look==='dark'?.34:.2));q.addColorStop(1,css(m,0));c.fillStyle=q;c.beginPath();c.arc(x,y,r*2.6,0,TAU);c.fill();
 q=c.createRadialGradient(x-r*.2,y-r*.3,r*.1,x,y,r);q.addColorStop(0,css(m));q.addColorStop(.65,css(mixc(m,d,.55)));q.addColorStop(1,css(d));c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
 q=c.createRadialGradient(x+r*.28,y+r*.42,0,x+r*.2,y+r*.35,r*.75);q.addColorStop(0,css(l,.95));q.addColorStop(.5,css(l,.28));q.addColorStop(1,css(l,0));c.save();c.clip();c.fillStyle=q;c.fillRect(x-r,y-r,2*r,2*r);if(WORD[g])letter(x,y,r,g);
 q=c.createLinearGradient(x,y-r,x,y);q.addColorStop(0,WORD[g]&&CFG.text!=='off'?'rgba(255,255,255,.42)':'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.beginPath();c.ellipse(x-r*.08,y-r*.5,r*.62,r*.36,-.2,0,TAU);c.fill();c.restore();
 c.fillStyle='rgba(255,255,255,.95)';c.beginPath();WORD[g]&&CFG.text!=='off'?c.arc(x-r*.46,y-r*.68,r*.075,0,TAU):c.arc(x-r*.34,y-r*.44,r*.12,0,TAU);c.fill();c.strokeStyle=css(gold2,.85);c.lineWidth=Math.max(.45,r*.07);c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
function core(ms){const b=(ms%1000)/1000,k=LIVE.on*MOOD.a,R=7*(1+k*(.1*Math.exp(-b*9)+.06*Math.exp(-(((b-.28)/.07)**2)))),o=float([0,0,0],1),t=still?.6:ms/11000*TAU,q=c.createRadialGradient(o.x,o.y,0,o.x,o.y,R*2.6);q.addColorStop(0,css(gold2,.6));q.addColorStop(1,css(gold2,0));c.fillStyle=q;c.beginPath();c.arc(o.x,o.y,R*2.6,0,TAU);c.fill();
 NUC.map(([x,y,z,n])=>[x*Math.cos(t)+z*Math.sin(t),y,z*Math.cos(t)-x*Math.sin(t),n]).sort((a,b)=>a[2]-b[2]).forEach(([x,y,z,n])=>{const X=o.x+x*R*.62,Y=o.y+y*R*.62,r=R*(.45+.05*z),A=n?[[250,251,253],[176,184,198],[84,92,110]]:[[255,244,212],[206,166,92],[108,76,28]],q=c.createRadialGradient(X-r*.35,Y-r*.4,0,X,Y,r);q.addColorStop(0,css(A[0]));q.addColorStop(.5,css(A[1]));q.addColorStop(1,css(A[2]));c.fillStyle=q;c.beginPath();c.arc(X,Y,r,0,TAU);c.fill()})}
function beacon(x,y,r,p,s){const R=r*9*p;let q=c.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,css(LIT[0],.95*p));q.addColorStop(.14,css(mixc(LIT[0],LIT[1],.45),.7*p));q.addColorStop(.4,css(LIT[1],.24*p));q.addColorStop(1,css(LIT[1],0));c.fillStyle=q;c.beginPath();c.arc(x,y,R,0,TAU);c.fill();
 for(let k=0;k<8;k++){const a=k*TAU/8+.2+(still?0:s*.02),l=R*(k%2?.55:.98)*(still?1:.95+.05*Math.sin(s*.7+k*1.9)),w=r*.2,X=Math.cos(a),Y=Math.sin(a),g=c.createLinearGradient(x,y,x+X*l,y+Y*l);g.addColorStop(0,css(LIT[0],.95*p));g.addColorStop(.35,css(LIT[1],.5*p));g.addColorStop(1,css(LIT[1],0));c.fillStyle=g;c.beginPath();c.moveTo(x-Y*w,y+X*w);c.lineTo(x+X*l,y+Y*l);c.lineTo(x+Y*w,y-X*w);c.fill()}}
/* 예약: 앱이 준 자리(k=궤도, f=0~1)에 진주를 놓는다 */
function pearls(now,s,L){let nx=null;for(const v of items)if(!v.s&&v.t>now-3e5&&(!nx||v.t<nx.t))nx=v;
 items.forEach(v=>{const k=v.k,f=v.f,p=at(ORB[k],f),near=LIVE.on?1+.22*p.z:1,g=v.t-now,isN=v===nx,past=!v.s&&g<-3e5;
  spots.push({x:p.x,y:p.y,t:v.tip,big:isN,r:1});const gap=(run(k)-f+1)%1,spark=still?0:Math.max(0,1-gap/.035);
  const per=g>36e5?6:g>6e5?4:g>0?2.4:2,beat=still?0:Math.max(0,Math.sin(s/per*TAU))**2;
  /* 다음 예약의 빛: 예약이 가까울수록, 구가 다가올수록 환하다. 빛은 구가 오는 쪽 궤도를 따라 번진다 */
  const ahead=(f-run(k)+1)%1,close=Math.max(0,1-ahead/.3),pow=isN?(g>108e5?.72:g>36e5?.82:g>6e5?.92:1)*(.72+.28*close)*(still?1:.95+.05*Math.sin(s*.8)):0;
  if(isN){const len=.12+.12*close,o=ORB[k],ts=still?0:NOW;for(const m of DUST[o.k]){const x=spot(o,m,ts),e=(f-x+1)%1;if(e>len)continue;const u=1-e/len,a=at(o,x,m.o*(.25+.6*(1-u)));L.push({z:a.z*o.rx+20,d:()=>{const A=u*pow*(.4+.6*m.a),h=m.r*(1.1+u);c.fillStyle=css(LIT[1],A*.2);c.beginPath();c.arc(a.x,a.y,h*3.2,0,TAU);c.fill();c.fillStyle=css(mixc(LIT[1],look==='dark'?[255,255,255]:[214,120,0],u*.6),Math.min(1,.15+A));c.beginPath();c.arc(a.x,a.y,h,0,TAU);c.fill()}})}}
  L.push({z:p.z*ORB[k].rx+34,d:()=>{const x=p.x,y=p.y;
   if(v.s==='done'||past){c.fillStyle=css(gold,.55);c.beginPath();c.arc(x,y,2*near,0,TAU);c.fill();return}
   if(v.s==='miss'){c.fillStyle=css(bg);c.strokeStyle='#c4384b';c.lineWidth=1.5;c.beginPath();c.arc(x,y,3.5*near,0,TAU);c.fill();c.stroke();return}
   const r=(isN?6.4+beat*(g>36e5?.5:1.1):3.4)*near;
   if(isN&&g<=0)for(let q=0;q<3;q++){const u=still?q/3+.2:(s/5+q/3)%1;c.strokeStyle=css(gold2.map((e,j)=>look==='dark'?e:gold[j]),(1-u)*.8);c.lineWidth=1.4;c.beginPath();c.arc(x,y,r+u*46,0,TAU);c.stroke()}
   if(isN)beacon(x,y,r,pow,s);
   let q=c.createRadialGradient(x,y,r*.7,x,y,r*(isN?3.4:2.2));q.addColorStop(0,css(gold2,isN?.75:.4));q.addColorStop(1,css(gold2,0));c.fillStyle=q;c.beginPath();c.arc(x,y,r*3.4,0,TAU);c.fill();
   q=c.createRadialGradient(x-r*.35,y-r*.4,0,x,y,r*1.05);q.addColorStop(0,'#fff');q.addColorStop(.55,'#f4eee2');q.addColorStop(1,'#b9ab93');c.fillStyle=q;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle=css(gold);c.lineWidth=isN?1.5:1;c.stroke();
   if(isN&&g>0&&g<=36e5){c.strokeStyle=css(gold,.25);c.lineWidth=1.8;c.beginPath();c.arc(x,y,r+4,0,TAU);c.stroke();c.strokeStyle=css(g<=6e5?[196,56,75]:gold);c.lineCap='round';c.beginPath();c.arc(x,y,r+4,-TAU/4,-TAU/4+TAU*g/36e5);c.stroke()}
   if(spark>0){c.strokeStyle=css(look==='dark'?[255,255,255]:gold,spark);c.lineWidth=.9;c.lineCap='round';const a=r*(1.5+2.2*spark);c.beginPath();c.moveTo(x-a,y);c.lineTo(x+a,y);c.moveTo(x,y-a);c.lineTo(x,y+a);c.stroke()}}})})}
function frame(t){fno++;const d=new Date(),dt=tp?Math.min(.2,(t-tp)/1000):0,s=still?0:t/1000;tp=t;NOW=s;if(!still)lap+=dt/(CFG.lap*60);live(still?0:dt);
 c.setTransform(W,0,0,W,-VX*W,-VY*W);c.clearRect(VX,VY,VW,VH);spots=[];
 c.save();c.translate(CX+LIVE.ay*40,313);c.scale(1,.06);let q=c.createRadialGradient(0,0,0,0,0,96+LIVE.bob*2.4);q.addColorStop(0,look==='dark'?css(gold,.2):'rgba(40,48,70,.2)');q.addColorStop(1,look==='dark'?css(gold,0):'rgba(40,48,70,0)');c.fillStyle=q;c.fillRect(-130,-130,260,260);c.restore();
 const L=[];
 mem.forEach((M,i)=>{if(!M.length)return;const o=ORB[i],T=table(o),b=GEM[o.k][look==='dark'?2:1];M.forEach((m,j)=>{const p=look2(T,m.f,m.o),a=m.a*(.75+.25*Math.sin(s*.4+j*2.1));spots.push({x:p.x,y:p.y,t:m.t});L.push({z:p.z*o.rx,d:()=>{c.fillStyle=css(m.c||b,a);c.beginPath();c.arc(p.x,p.y,m.r,0,TAU);c.fill()}})})});
 RING.forEach(R=>{const p=wire(R,R.i<0?(still?.3:d.getMilliseconds()/1000):run(R.i),L);L.push({z:p.z*R.o.rx+28,d:()=>gem(p.x,p.y,R.r*(R.i<0?.42:CFG.size/100)*(1+(LIVE.on?.12:0)*p.z),R.g)})});
 words(d);const now=d.getTime();pearls(now,s,L);L.push({z:0,d:()=>core(still?600:now%11e6)});L.sort((a,b)=>a.z-b.z).forEach(e=>e.d())}
/* 화면에 보일 때만 그린다. 그리기가 무거운 기기에서는 먼지를 반으로 줄인다 */
const ready=()=>on&&seen&&!document.hidden&&W>0;
let raf=0,last=0;
function loop(t){raf=0;if(!ready()){tp=0;return}if(t-last>=30){last=t;const a=performance.now();frame(t);cost+=performance.now()-a;if(++cn===45){if(cost/cn>13&&thin<3)thin++;cost=cn=0}}raf=requestAnimationFrame(loop)}
function kick(){if(!ready())return;if(still)frame(performance.now());else if(!raf)raf=requestAnimationFrame(loop)}
function fit(){const w=cv.clientWidth,r=Math.min(2.5,window.devicePixelRatio||1);if(!w)return;const n=Math.round(w*r);if(cv.width!==n){cv.width=n;cv.height=Math.round(n*VH/VW)}W=cv.width/VW;kick()}
document.addEventListener('visibilitychange',kick);
return {ORB,
 mount(el){cv=el;c=cv.getContext('2d');new ResizeObserver(fit).observe(cv);if(window.IntersectionObserver)new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;kick()}).observe(cv);fit()},
 set(o){if(o.items)items=o.items;if(o.mem)mem=o.mem;if(o.cfg)Object.assign(CFG,o.cfg);if(o.look&&o.look!==look)setLook(o.look);if('on' in o)on=o.on;kick()},
 /* 화면 좌표 → 가까운 점들 */
 hit(x,y,lim){const b=cv.getBoundingClientRect();if(!b.width)return [];const k=VW/b.width,X=(x-b.left)*k+VX,Y=(y-b.top)*k+VY,m=lim*k;
  const near=spots.map(p=>({p,d:Math.hypot(p.x-X,p.y-Y)-(p.r?5:0)})).filter(e=>e.d<m).sort((a,b)=>a.d-b.d);if(!near.length)return [];const f=near[0].p;return near.filter(e=>Math.hypot(e.p.x-f.x,e.p.y-f.y)<5).map(e=>e.p)}};
})();
