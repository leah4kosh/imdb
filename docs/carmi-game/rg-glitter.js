/* rg-glitter.js - Baby Box's craft room: colour a cardboard-box cat with GLITTER (Carmi's English game).
   RoomGames.glitter(el, api) -> {destroy()}.  Plain JS, no libraries, CSS prefix "rgg-".
   Pointer math always goes through api.lp2 / api.lrect (the game may be turned 90deg on phones).

   Rendering: one canvas. Every region is a Path2D in a 1000x1000 "design" space. A glittered region is drawn
   inside its clip as: metallic base gradient -> static flake texture tile -> 6 twinkle tiles (each its own
   brightness phase, so every flake seems to twinkle on its own) -> pulsing star glints -> a shimmer sweep.
   Tiles are made once per colour (lazily) and drawn as repeating patterns, so a frame is ~150 cheap fills. */
(function(){
'use strict';

/* ================= glitter colours ================= */
const COLORS=[
  {k:'gold',en:'Gold',he:'נצנצים זהובים!',
    base:['#6e4206','#b97e14','#f0c445','#fff1a8','#e2aa2a','#9a6610','#d59a22','#fbe08a'],
    tex:['#7a4c08','#a8720f','#c98f1a','#e5b53a','#5e3a06'],
    fl:['#fffbe6','#fff0a0','#ffe066','#f7c843','#ffd23f','#ffffff','#ffcf5a'],glow:[255,214,90]},
  {k:'silver',en:'Silver',he:'נצנצים כסופים!',
    base:['#5b616d','#9aa2ae','#e4e8ee','#ffffff','#b8bfca','#727a87','#c9d0da','#f4f6fa'],
    tex:['#5d6470','#858d99','#aab2bd','#cfd5dd','#474d57'],
    fl:['#ffffff','#f2f6ff','#e3ecf7','#fdf0ff','#eafcff','#ffffff','#d7dee8'],glow:[225,235,255]},
  {k:'pink',en:'Pink',he:'נצנצים ורודים!',
    base:['#9b1d5c','#e0458f','#ff8cc3','#ffd3ea','#f46aa9','#b82a70','#ff7db8','#ffc1df'],
    tex:['#a3205f','#cf3c80','#ef6aa6','#ff9cca','#7e1449'],
    fl:['#fff2f9','#ffc4e2','#ff9ed0','#ff70b5','#ffffff','#ffd9ee','#ff5aa8'],glow:[255,140,200]},
  {k:'purple',en:'Purple',he:'נצנצים סגולים!',
    base:['#3b1673','#7436c4','#a875ef','#e2c9ff','#9257e0','#4f1f92','#8a52dc','#cfaeff'],
    tex:['#3f1879','#5d2ba6','#8350cf','#b58cf3','#2a0f55'],
    fl:['#f7eeff','#dcc2ff','#c39cff','#a874ff','#ffffff','#e9d8ff','#b98aff'],glow:[190,140,255]},
  {k:'blue',en:'Blue',he:'נצנצים כחולים!',
    base:['#0b2f7a','#1f63c7','#4fa0f2','#c3e6ff','#3b86e3','#123f97','#2f78da','#9fd4ff'],
    tex:['#0d3180','#1a55b0','#2f79d6','#69b0f5','#081f57'],
    fl:['#f0f9ff','#bfe4ff','#8fcbff','#5aaeff','#ffffff','#d8f0ff','#6fd0ff'],glow:[120,190,255]},
  {k:'green',en:'Green',he:'נצנצים ירוקים!',
    base:['#0a5a2e','#159a4f','#3fd27c','#c6ffd8','#2bbd67','#0c6b37','#22ad5c','#a6f5c2'],
    tex:['#0b5e30','#128443','#21a95a','#5fdc90','#063f1f'],
    fl:['#f0fff5','#c2ffd6','#8ef5b5','#52e28c','#ffffff','#dcffe8','#b6ff6a'],glow:[110,240,160]},
  {k:'red',en:'Red',he:'נצנצים אדומים!',
    base:['#6a0710','#b8111f','#ec3442','#ffb0b0','#d9202f','#860a16','#cf1c2a','#ff8a8a'],
    tex:['#700812','#9c0f1b','#c91a28','#f04a55','#4a040b'],
    fl:['#fff0f0','#ffc2c2','#ff8f8f','#ff5a5f','#ffffff','#ffd6d0','#ff3b4a'],glow:[255,110,110]},
  {k:'rainbow',en:'Rainbow',he:'נצנצים בצבעי הקשת!',rainbow:true,
    base:['#ff5a7a','#ffb03b','#ffe34d','#5fe07a','#3fb8ff','#8c6bff','#ff6ad5','#ff5a7a'],
    tex:null,fl:null,glow:[255,255,255]},
];
const CBY={}; COLORS.forEach(c=>CBY[c.k]=c);

/* ================= small helpers ================= */
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const R0=rng(Date.now()&0xffff|1), rnd=(a,b)=>a+R0()*(b-a);
function mk(tag,cls,parent,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e}
function cnv(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c}
function hsl(h,s,l,a){return a==null?`hsl(${h},${s}%,${l}%)`:`hsla(${h},${s}%,${l}%,${a})`}

/* ================= flakes ================= */
// draw one glitter flake centred at x,y with radius s (device px)
function flake(c,shape,x,y,s,rot,col,hi,glow){
  if(s<0.9){c.fillStyle=col;c.fillRect(x-s,y-s,s*2,s*2);return}
  if(glow&&s>1.8){const g=c.createRadialGradient(x,y,0,x,y,s*3.2);g.addColorStop(0,glow);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-s*3.2,y-s*3.2,s*6.4,s*6.4)}
  c.save();c.translate(x,y);c.rotate(rot);c.beginPath();
  if(shape===0){for(let i=0;i<6;i++){const a=i*TAU/6;c.lineTo(Math.cos(a)*s,Math.sin(a)*s)}}            // hexagon
  else if(shape===1){c.moveTo(0,-s*1.25);c.lineTo(s*.7,0);c.lineTo(0,s*1.25);c.lineTo(-s*.7,0)}          // diamond
  else if(shape===2){c.rect(-s*.8,-s*.8,s*1.6,s*1.6)}                                                     // square
  else if(shape===3){c.moveTo(0,-s*1.1);c.lineTo(s,s*.75);c.lineTo(-s,s*.75)}                             // triangle
  else {for(let i=0;i<10;i++){const a=i*TAU/10-Math.PI/2,r=i%2?s*.45:s*1.25;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}} // star
  c.closePath();
  if(s>1.6){const g=c.createLinearGradient(-s,-s,s,s);g.addColorStop(0,hi);g.addColorStop(.48,hi);g.addColorStop(.52,col);g.addColorStop(1,col);c.fillStyle=g}
  else c.fillStyle=col;
  c.fill();c.restore();
}
// a twinkle-star glint sprite (device px)
function glintSprite(rgb,S){
  const c=cnv(S,S),x=c.getContext('2d'),m=S/2,[r,g,b]=rgb;
  let gr=x.createRadialGradient(m,m,0,m,m,m*.55);gr.addColorStop(0,`rgba(${r},${g},${b},.75)`);gr.addColorStop(.35,`rgba(${r},${g},${b},.25)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
  x.fillStyle=gr;x.fillRect(0,0,S,S);
  const ray=(len,wid,rot,a)=>{x.save();x.translate(m,m);x.rotate(rot);const lg=x.createLinearGradient(-len,0,len,0);
    lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,`rgba(255,255,255,${a})`);lg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=lg;x.beginPath();x.moveTo(-len,0);x.quadraticCurveTo(0,-wid,len,0);x.quadraticCurveTo(0,wid,-len,0);x.fill();x.restore()};
  ray(m*.98,S*.05,0,1);ray(m*.98,S*.05,Math.PI/2,1);ray(m*.55,S*.03,Math.PI/4,.8);ray(m*.55,S*.03,-Math.PI/4,.8);
  gr=x.createRadialGradient(m,m,0,m,m,S*.09);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.beginPath();x.arc(m,m,S*.09,0,TAU);x.fill();
  return c;
}
const NTW=6; // twinkle layers per colour
// colour tiles: {tex, tw:[NTW], T} (device px, seamless)
function makeTiles(col,dpr,seed){
  const T=Math.round(140*dpr),R=rng(seed),rr=(a,b)=>a+R()*(b-a),pk=a=>a[(R()*a.length)|0];
  const tex=cnv(T,T),tc=tex.getContext('2d'),tw=[],twc=[];
  for(let i=0;i<NTW;i++){tw.push(cnv(T,T));twc.push(tw[i].getContext('2d'))}
  const wrap=(c,fn,x,y,s)=>{const m=s*3.4;for(const dx of [0,-T,T])for(const dy of [0,-T,T]){
    if(dx&&!(x+dx>-m&&x+dx<T+m))continue;if(dy&&!(y+dy>-m&&y+dy<T+m))continue;fn(c,x+dx,y+dy)}};
  const rb=col.rainbow;
  // static texture: dense mid / dark specks that give the "grain"
  const nTex=Math.round(T*T/dpr/dpr*.034);
  for(let i=0;i<nTex;i++){
    const x=rr(0,T),y=rr(0,T),s=(.45+Math.pow(R(),2.2)*1.5)*dpr,sh=R()<.55?0:R()<.6?1:R()<.5?2:3,rot=rr(0,TAU);
    let c1,c2;
    if(rb){const h=rr(0,360);c1=hsl(h,85,rr(45,62),rr(.45,.85));c2=hsl(h,95,rr(70,85),rr(.5,.9))}
    else{c1=pk(col.tex);c2=pk(col.fl);tc.globalAlpha=rr(.45,.95)}
    wrap(tc,(c,X,Y)=>flake(c,sh,X,Y,s,rot,c1,c2,null),x,y,s);
  }
  tc.globalAlpha=1;
  // twinkling flakes: bright, faceted, some with a soft halo
  const nTw=Math.round(T*T/dpr/dpr*.0052);
  for(let L=0;L<NTW;L++)for(let i=0;i<nTw;i++){
    const x=rr(0,T),y=rr(0,T),big=R()<.18,s=(big?rr(1.7,3.1):rr(.7,1.8))*dpr,rot=rr(0,TAU);
    const sh=R()<.07?4:R()<.5?0:R()<.5?1:R()<.5?2:3;
    let c1,c2,gl=null;
    if(rb){const h=rr(0,360);c1=hsl(h,100,rr(62,78));c2=R()<.5?'#fff':hsl(h,100,92);if(big)gl=hsl(h,100,75,.55)}
    else{c1=pk(col.fl);c2=R()<.6?'#ffffff':pk(col.fl);if(big){const[r,g,b]=col.glow;gl=`rgba(${r},${g},${b},.55)`}}
    wrap(twc[L],(c,X,Y)=>flake(c,sh,X,Y,s,rot,c1,c2,gl),x,y,s);
  }
  return {tex,tw,T};
}

/* ================= the drawing: a cardboard-box cat (design space 1000x1000) ================= */
function roundPoly(pts,r,p){p=p||new Path2D();const n=pts.length;
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];const s=mid(pts[n-1],pts[0]);p.moveTo(s[0],s[1]);
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];const rr=Array.isArray(r)?r[i]:r;p.arcTo(a[0],a[1],b[0],b[1],rr)}p.closePath();return p}
function ellipse(cx,cy,rx,ry,p,rot){p=p||new Path2D();p.moveTo(cx+rx*Math.cos(rot||0),cy+rx*Math.sin(rot||0));p.ellipse(cx,cy,rx,ry,rot||0,0,TAU);p.closePath();return p}
function bez(p0,p1,p2,p3,t){const u=1-t;return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]}
function thickCurve(P,w0,w1){ // closed ribbon along a cubic, round tip
  const N=40,L=[],Rr=[];let last=null;
  for(let i=0;i<=N;i++){const t=i/N,a=bez(P[0],P[1],P[2],P[3],t),b=bez(P[0],P[1],P[2],P[3],Math.min(1,t+.01)),c=bez(P[0],P[1],P[2],P[3],Math.max(0,t-.01));
    let dx=b[0]-c[0],dy=b[1]-c[1];const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;const w=(w0+(w1-w0)*t)/2;
    L.push([a[0]-dy*w,a[1]+dx*w]);Rr.push([a[0]+dy*w,a[1]-dx*w]);last=[a,dx,dy,w]}
  const p=new Path2D();p.moveTo(L[0][0],L[0][1]);for(const q of L)p.lineTo(q[0],q[1]);
  const [a,dx,dy,w]=last,ang=Math.atan2(dx,-dy);p.arc(a[0],a[1],w,ang,ang+Math.PI,true);
  for(let i=Rr.length-1;i>=0;i--)p.lineTo(Rr[i][0],Rr[i][1]);p.closePath();return p}

function buildArt(){
  const R=[]; // z-order, back to front
  const add=(id,en,he,path,o)=>{R.push(Object.assign({id,en,he,path,shade:0,details:null},o||{}))};
  add('lidBack','lid','מכסה',roundPoly([[384,372],[796,372],[760,262],[418,262]],14),{shade:.16});
  R.push({id:'inside',deco:1,path:roundPoly([[272,432],[384,370],[798,370],[688,432]],6)});
  add('lidL','lid','מכסה',roundPoly([[268,434],[384,370],[276,286],[150,348]],14));
  add('lidR','lid','מכסה',roundPoly([[688,434],[800,370],[936,330],[826,402]],14),{shade:.08});
  add('earL','ear','אוזן',roundPoly([[292,452],[318,298],[438,450]],[6,26,6]));
  add('earR','ear','אוזן',roundPoly([[522,450],[642,298],[668,452]],[6,26,6]));
  const hat=roundPoly([[436,452],[494,262],[540,452]],[16,12,16]);ellipse(494,250,34,34,hat);
  add('hat','hat','כובע',hat);
  add('tail','tail','זנב',thickCurve([[770,720],[900,740],[960,620],[884,548]],66,40),{shade:.06});
  add('side','box','קופסה',roundPoly([[688,432],[800,370],[800,792],[688,860]],[4,10,10,4]),{shade:.2});
  add('front','box','קופסה',roundPoly([[270,432],[690,432],[690,860],[270,860]],16));
  add('face','face','פנים',ellipse(480,604,170,120));
  add('nose','nose','אף',roundPoly([[448,628],[512,628],[480,664]],[14,14,10]));
  add('pawL','paw','כף רגל',ellipse(374,862,60,38));
  add('pawR','paw','כף רגל',ellipse(586,862,60,38));
  const bow=roundPoly([[478,778],[400,734],[392,822]],[8,22,22]);roundPoly([[482,778],[560,734],[568,822]],[8,22,22],bow);ellipse(480,778,26,26,bow);
  add('bow','bow','פפיון',bow);
  // fixed details drawn right after their region
  const D={};
  const st=(f)=>{const p=new Path2D();f(p);return p};
  D.earL={stroke:roundPoly([[322,438],[332,350],[402,438]],[4,14,4])};
  D.earR={stroke:roundPoly([[558,438],[628,350],[638,438]],[4,14,4])};
  D.hat={stroke:st(p=>{p.moveTo(460,380);p.quadraticCurveTo(490,392,520,380);p.moveTo(476,320);p.quadraticCurveTo(494,328,512,320)})};
  D.front={stroke:st(p=>{p.moveTo(300,470);p.lineTo(300,520);p.moveTo(660,470);p.lineTo(660,500)}),thin:1};
  D.side={stroke:st(p=>{p.moveTo(744,420);p.lineTo(744,470)}),thin:1};
  D.tail={stroke:st(p=>{p.moveTo(858,690);p.quadraticCurveTo(880,700,878,728);p.moveTo(918,620);p.quadraticCurveTo(940,628,944,650)}),thin:1};
  D.face={eyes:[[412,590],[548,590]],blush:[[356,640],[604,640]],
    stroke:st(p=>{ // whiskers
      p.moveTo(330,628);p.lineTo(262,612);p.moveTo(330,652);p.lineTo(258,660);
      p.moveTo(630,628);p.lineTo(698,612);p.moveTo(630,652);p.lineTo(702,660)})};
  D.nose={stroke:st(p=>{p.moveTo(480,664);p.lineTo(480,680);p.moveTo(446,680);p.quadraticCurveTo(463,704,480,680);p.quadraticCurveTo(497,704,514,680)})};
  D.pawL={stroke:st(p=>{p.moveTo(356,848);p.lineTo(356,872);p.moveTo(392,848);p.lineTo(392,872)})};
  D.pawR={stroke:st(p=>{p.moveTo(568,848);p.lineTo(568,872);p.moveTo(604,848);p.lineTo(604,872)})};
  D.bow={stroke:st(p=>{p.moveTo(430,762);p.quadraticCurveTo(445,778,430,794);p.moveTo(530,762);p.quadraticCurveTo(515,778,530,794)})};
  R.forEach(r=>{r.det=D[r.id]||null});
  return R;
}
const BOX={x:140,y:226,w:820,h:680};   // design-space bounds of the whole picture

/* ================= CSS ================= */
const CSS=`
.rgg-root{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  font-family:Fredoka,system-ui,sans-serif;background:radial-gradient(120% 90% at 50% 8%,#fff7fd 0,#ffe6f3 38%,#ecdcff 72%,#dceeff 100%)}
.rgg-root *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.rgg-dots{position:absolute;inset:0;pointer-events:none;opacity:.55;background-image:radial-gradient(circle,#fff 0 1.6px,transparent 2.2px),radial-gradient(circle,#ffd1ea 0 1.4px,transparent 2px);background-size:46px 46px,46px 46px;background-position:0 0,23px 23px}
.rgg-paper{position:absolute;border-radius:34px;background:#fffdfa;box-shadow:0 0 0 6px rgba(255,255,255,.7),0 10px 0 2px rgba(150,110,190,.18),0 18px 30px rgba(120,80,160,.18);pointer-events:none}
.rgg-cv{position:absolute;left:0;top:0;touch-action:none}
.rgg-sw,.rgg-tool{position:absolute;padding:0;margin:0;border:0;cursor:pointer;outline:none;touch-action:manipulation;transition:transform .22s cubic-bezier(.3,1.6,.6,1),box-shadow .22s}
.rgg-sw{border-radius:50%;background:#fff;box-shadow:0 0 0 4px #fff,0 5px 0 4px rgba(140,100,180,.28),0 9px 14px rgba(110,70,160,.22);overflow:hidden;isolation:isolate}
.rgg-sw canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:50%}
.rgg-sw::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;
  background:linear-gradient(115deg,transparent 0 38%,rgba(255,255,255,.85) 50%,transparent 62% 100%);background-size:300% 100%;background-position:120% 0;animation:rggShine 3.2s ease-in-out infinite;animation-delay:var(--d,0s);mix-blend-mode:screen}
@keyframes rggShine{0%,55%{background-position:120% 0}100%{background-position:-20% 0}}
.rgg-sw.on{transform:scale(1.16);box-shadow:0 0 0 4px #fff,0 0 0 9px #ffe066,0 0 22px 10px rgba(255,236,140,.9),0 10px 16px rgba(110,70,160,.3);z-index:2}
.rgg-sw.on::before{content:'';position:absolute;inset:-2px;border-radius:50%;z-index:3;pointer-events:none;box-shadow:inset 0 0 0 3px rgba(255,255,255,.9)}
.rgg-sw:active{transform:scale(.92)}
.rgg-tool{border-radius:22px;background:radial-gradient(circle at 45% 30%,#fff 0,#fff 45%,#f3e8ff 100%);box-shadow:0 0 0 3px #fff,0 6px 0 3px #d9c6f2,0 10px 16px rgba(110,70,160,.2);display:grid;place-items:center}
.rgg-tool svg{width:72%;height:72%;overflow:visible}
.rgg-tool:active{transform:translateY(3px) scale(.94)}
.rgg-tool.on{background:radial-gradient(circle at 45% 30%,#fffbe0 0,#fff3a6 60%,#ffe066 100%);box-shadow:0 0 0 3px #fff,0 0 0 7px #ffd84a,0 6px 0 6px #e8b830,0 0 18px 8px rgba(255,226,110,.75)}
.rgg-tool.off{opacity:.45}
.rgg-done{border-radius:26px;background:radial-gradient(circle at 45% 30%,#eaffef 0,#9ef0b6 55%,#43c46e 100%);box-shadow:0 0 0 3px #fff,0 7px 0 3px #2c9a52,0 12px 18px rgba(30,120,60,.28)}
.rgg-done.beckon{animation:rggBeckon 1.1s ease-in-out infinite}
@keyframes rggBeckon{0%,100%{transform:scale(1)}50%{transform:scale(1.12) rotate(-4deg)}}
.rgg-ref{position:absolute;border-radius:16px;background:#fff;padding:5px;box-shadow:0 4px 0 rgba(150,110,190,.25),0 6px 12px rgba(110,70,160,.2);transform:rotate(-7deg);pointer-events:none}
.rgg-ref img{display:block;width:100%;height:100%;object-fit:contain;border-radius:11px;background:#ffeef7}
.rgg-ref::before{content:'';position:absolute;left:50%;top:-8px;width:38%;height:16px;margin-left:-19%;background:rgba(255,214,234,.85);transform:rotate(4deg);border-radius:3px}
.rgg-pop{animation:rggPop .45s cubic-bezier(.3,1.7,.6,1)}
@keyframes rggPop{0%{transform:scale(.7)}100%{transform:scale(1)}}
`;
function injectCSS(){if(document.getElementById('rgg-css'))return;const s=document.createElement('style');s.id='rgg-css';s.textContent=CSS;document.head.appendChild(s)}

/* ================= icons ================= */
const ICON={
  fill:`<svg viewBox="0 0 64 64"><path d="M14 26 L34 10 L54 30 L32 52 Z" fill="#fff" stroke="#4a2a5a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 26 Q30 38 54 30 L32 52 Z" fill="#ff7db8" stroke="#4a2a5a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M14 26 Q6 40 10 48 Q14 54 18 48 Q20 42 14 26Z" fill="#ff7db8" stroke="#4a2a5a" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M24 18 L34 10" stroke="#4a2a5a" stroke-width="4" stroke-linecap="round"/>
    <g fill="#fff"><circle cx="30" cy="40" r="2.2"/><circle cx="38" cy="36" r="1.6"/><circle cx="34" cy="45" r="1.4"/></g></svg>`,
  brush:`<svg viewBox="0 0 64 64"><path d="M12 54 L38 28" stroke="#4a2a5a" stroke-width="10" stroke-linecap="round"/><path d="M12 54 L38 28" stroke="#b98aff" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 6 L48 17 L59 18 L50 25 L53 36 L44 30 L35 36 L38 25 L29 18 L40 17 Z" fill="#ffe066" stroke="#4a2a5a" stroke-width="3.5" stroke-linejoin="round"/>
    <g fill="#ff7db8"><circle cx="22" cy="24" r="3"/><circle cx="56" cy="46" r="2.6"/></g><g fill="#6fd0ff"><circle cx="28" cy="12" r="2.2"/><circle cx="46" cy="50" r="2"/></g></svg>`,
  undo:`<svg viewBox="0 0 64 64"><path d="M22 24 H40 A13 13 0 0 1 40 50 H26" fill="none" stroke="#4a2a5a" stroke-width="10" stroke-linecap="round"/>
    <path d="M22 24 H40 A13 13 0 0 1 40 50 H26" fill="none" stroke="#6fb8ff" stroke-width="5" stroke-linecap="round"/>
    <path d="M26 10 L10 24 L26 38 Z" fill="#6fb8ff" stroke="#4a2a5a" stroke-width="4" stroke-linejoin="round"/></svg>`,
  clear:`<svg viewBox="0 0 64 64"><g transform="rotate(-35 32 32)"><rect x="10" y="20" width="44" height="24" rx="6" fill="#ff9ec9" stroke="#4a2a5a" stroke-width="4"/>
    <rect x="10" y="20" width="18" height="24" rx="6" fill="#fff" stroke="#4a2a5a" stroke-width="4"/></g>
    <path d="M10 56 H54" stroke="#4a2a5a" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 8"/></svg>`,
  done:`<svg viewBox="0 0 64 64"><path d="M14 33 L27 46 L51 19" fill="none" stroke="#1f6e3b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 33 L27 46 L51 19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/* ================= the game ================= */
function glitter(el,api){
  injectCSS();
  api=api||{};
  const SFX=api.SFX||{}, sfx=k=>{try{SFX[k]&&SFX[k]()}catch(e){}};
  const say=(en,he)=>{try{api.say&&api.say(en,he)}catch(e){}};
  const lp2=api.lp2||((x,y)=>[x,y]);
  const lrect=api.lrect||(e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height}});

  const root=mk('div','rgg-root',el); mk('div','rgg-dots',root);
  const paper=mk('div','rgg-paper',root);
  const cv=mk('canvas','rgg-cv',root), ctx=cv.getContext('2d');
  const hitC=cnv(4,4).getContext('2d');
  const art=buildArt(), regs=art.filter(r=>!r.deco);
  regs.forEach(r=>{r.g=null;r.fx=null;r.gl=[];r.off=[(R0()*997)|0,(R0()*991)|0];r.ph=R0()*TAU});

  let alive=true, timers=new Set();
  const later=(f,ms)=>{const id=setTimeout(()=>{timers.delete(id);if(alive)f()},ms);timers.add(id);return id};

  /* ---------- state ---------- */
  let cur='pink', mode='fill', W=0,H=0,dpr=1,S=1,OX=0,OY=0, awarded=false, celebrating=0, touched=false, lastDraw=0;
  const tiles={}, sprites={};
  const flakes=[];          // brush flakes in design units {x,y,s,rot,sh,c1,c2,gl,L}
  const bGlints=[];         // brush glints {x,y,c,ph,sp,s}
  const parts=[];           // transient sparkles {x,y,vx,vy,t,life,s,c,g}
  const undo=[];
  let bLayers=[], bCtx=[];
  const stats={frames:0,ms:0,max:0,skip:0};

  const tilesFor=k=>tiles[k]||(tiles[k]=makeTiles(CBY[k],dpr,(COLORS.indexOf(CBY[k])+3)*7919));
  const spriteFor=k=>sprites[k]||(sprites[k]=glintSprite(CBY[k].glow,Math.round(56*dpr)));
  const rainbowSprite=h=>{const key='h'+(Math.round(h/30)%12);if(!sprites[key]){const c=hsl(Math.round(h/30)*30,100,70);const t=document.createElement('canvas').getContext('2d');t.fillStyle=c;const v=t.fillStyle;const rgb=[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];sprites[key]=glintSprite(rgb,Math.round(56*dpr))}return sprites[key]};

  /* ---------- layout ---------- */
  const swBtns=[], tools={};
  COLORS.forEach((c,i)=>{const b=mk('button','rgg-sw',root);b.setAttribute('aria-label',c.en+' glitter');b.style.setProperty('--d',(i*.37).toFixed(2)+'s');
    b.addEventListener('click',()=>pickColor(c.k,true));swBtns.push(b)});
  const tool=(k,label,fn)=>{const b=mk('button','rgg-tool'+(k==='done'?' rgg-done':''),root,ICON[k]);b.setAttribute('aria-label',label);b.addEventListener('click',fn);tools[k]=b;return b};
  tool('fill','Tap to fill',()=>setMode('fill',true));
  tool('brush','Sparkle brush',()=>setMode('brush',true));
  tool('undo','Undo',doUndo);
  tool('clear','Clear',doClear);
  tool('done','Done',doDone);
  let ref=null;
  try{const u=api.img&&api.img('babybox');if(u){ref=mk('div','rgg-ref',root);const im=mk('img','',ref);im.alt='';im.onerror=()=>{if(ref){ref.remove();ref=null}};im.src=u}}catch(e){}

  function cssPx(name){try{const v=getComputedStyle(document.documentElement).getPropertyValue(name);return parseFloat(v)||0}catch(e){return 0}}
  function layout(){
    const w=el.clientWidth||root.clientWidth, h=el.clientHeight||root.clientHeight;
    if(!w||!h) return;
    const ndpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    if(ndpr!==dpr){dpr=ndpr;for(const k in tiles)delete tiles[k];for(const k in sprites)delete sprites[k]}
    W=w;H=h;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';
    const sl=Math.min(60,cssPx('--sl')),sr=Math.min(60,cssPx('--sr'));
    const u=clamp(H/390,.8,1.4);
    // palette: two columns on the left, clear of the host's corner buttons (x<64)
    const leftX=Math.max(sl+68,70);
    const gap=Math.round(10*u), sw=Math.round(clamp((H-30-3*gap)/4.3,44,84*u));
    const colGap=Math.round(12*u);
    const palW=sw*2+colGap, palH=sw*4+gap*3, palY=Math.round((H-palH)/2);
    COLORS.forEach((c,i)=>{const b=swBtns[i],col=i%2,row=i>>1;
      Object.assign(b.style,{left:(leftX+col*(sw+colGap))+'px',top:(palY+row*(sw+gap))+'px',width:sw+'px',height:sw+'px'})});
    // tools on the right, below the host's top-right buttons
    const tb=Math.round(clamp(Math.min((H-150)/4.1,58*u),44,66)), tg=Math.round(10*u);
    const rightX=W-Math.max(sr+10,12)-(tb*2+tg);
    const top0=Math.max(140,Math.round(H-(tb*2+tg*2+tb*1.25)-12));
    const place=(b,x,y,w,h)=>Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    place(tools.fill,rightX,top0,tb,tb);place(tools.brush,rightX+tb+tg,top0,tb,tb);
    place(tools.undo,rightX,top0+tb+tg,tb,tb);place(tools.clear,rightX+tb+tg,top0+tb+tg,tb,tb);
    const dh=Math.min(Math.round(tb*1.25),H-(top0+2*tb+2*tg)-10);
    place(tools.done,rightX,top0+2*tb+2*tg,tb*2+tg,Math.max(40,dh));
    // drawing area between the two
    const ax0=leftX+palW+16*u, ax1=rightX-14*u, ay0=8, ay1=H-8;
    const aw=ax1-ax0, ah=ay1-ay0;
    S=Math.min(aw/BOX.w,ah/BOX.h);
    OX=ax0+(aw-BOX.w*S)/2-BOX.x*S; OY=ay0+(ah-BOX.h*S)/2-BOX.y*S;
    Object.assign(paper.style,{left:(ax0+4)+'px',top:(ay0+4)+'px',width:(aw-8)+'px',height:(ah-8)+'px'});
    if(ref){const rs=Math.round(clamp(aw*.13,46,74));Object.assign(ref.style,{left:(ax0+12)+'px',top:(ay0+12)+'px',width:rs+'px',height:rs+'px'})}
    // swatch pictures
    COLORS.forEach((c,i)=>drawSwatch(swBtns[i],c,sw));
    // brush layers
    bLayers=[0,1,2].map(()=>cnv(cv.width,cv.height));bCtx=bLayers.map(c=>c.getContext('2d'));
    rebakeBrush();
    regs.forEach(r=>{r.grad=null;r.bb=null});
    dirty=true;
  }

  function drawSwatch(btn,c,sw){
    let k=btn.querySelector('canvas');if(!k){k=mk('canvas','',btn)}
    const n=Math.round(sw*dpr);k.width=n;k.height=n;const x=k.getContext('2d');
    x.save();x.beginPath();x.arc(n/2,n/2,n/2,0,TAU);x.clip();
    x.fillStyle=baseGrad(x,c,0,0,n,n,0);x.fillRect(0,0,n,n);
    const t=tilesFor(c.k);
    x.fillStyle=x.createPattern(t.tex,'repeat');x.fillRect(0,0,n,n);
    t.tw.forEach((l,i)=>{x.globalAlpha=i%3===0?1:.75;x.fillStyle=x.createPattern(l,'repeat');x.fillRect(0,0,n,n)});
    x.globalAlpha=1;x.globalCompositeOperation='lighter';
    const sp=c.rainbow?rainbowSprite(50):spriteFor(c.k);
    [[.32,.3,.55],[.7,.62,.4],[.45,.75,.3]].forEach(([a,b,s])=>x.drawImage(sp,n*a-n*s/2,n*b-n*s/2,n*s,n*s));
    x.globalCompositeOperation='source-over';
    const g=x.createRadialGradient(n*.33,n*.25,0,n*.33,n*.25,n*.42);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);
    const v=x.createRadialGradient(n/2,n/2,n*.36,n/2,n/2,n*.52);v.addColorStop(0,'rgba(40,10,60,0)');v.addColorStop(1,'rgba(40,10,60,.35)');x.fillStyle=v;x.fillRect(0,0,n,n);
    x.restore();
  }

  /* ---------- gradients ---------- */
  function baseGrad(c,col,x0,y0,w,h,t){
    const g=c.createLinearGradient(x0,y0,x0+w,y0+h);
    if(col.rainbow){const n=8,sh=t||0;for(let i=0;i<=n;i++){g.addColorStop(i/n,hsl(((i/n)*300+sh)%360,92,64))}return g}
    const b=col.base;b.forEach((s,i)=>g.addColorStop(i/(b.length-1),s));return g;
  }
  let rbGrad=null, rbBox=null;
  function rainbowFrame(t){ // one moving rainbow across the whole picture
    const x0=OX*dpr+BOX.x*S*dpr, y0=OY*dpr+BOX.y*S*dpr, w=BOX.w*S*dpr, h=BOX.h*S*dpr;
    const g=ctx.createLinearGradient(x0,y0,x0+w*.9,y0+h*.6);const n=12,sh=t*55;
    for(let i=0;i<=n;i++){const hh=((i/n)*540-sh)%360;g.addColorStop(i/n,hsl((hh+360)%360,95,i%2?62:70))}
    rbGrad=g;rbBox=[x0,y0,w,h];
  }

  /* ---------- region geometry in device px ---------- */
  function bbox(r){
    if(r.bb) return r.bb;
    // sample the path bounds once (design space), cached
    if(!r.dbb){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let y=200;y<=920;y+=6)for(let x=120;x<=980;x+=6){if(hitC.isPointInPath(r.path,x,y)){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
      r.dbb=[x0-8,y0-8,x1+8,y1+8];r.area=0;let a=0;for(let y=y0;y<=y1;y+=10)for(let x=x0;x<=x1;x+=10)if(hitC.isPointInPath(r.path,x,y))a++;r.area=a*100}
    const [a,b,c,d]=r.dbb;r.bb=[(OX+a*S)*dpr|0,(OY+b*S)*dpr|0,Math.ceil((c-a)*S*dpr)+2,Math.ceil((d-b)*S*dpr)+2];return r.bb;
  }
  // topmost region at a design point (deco "inside" blocks)
  function topAt(x,y){for(let i=art.length-1;i>=0;i--){if(hitC.isPointInPath(art[i].path,x,y))return art[i]}return null}
  function pickRegion(x,y){
    const r=topAt(x,y); if(r) return r.deco?null:r;
    for(const tol of [14,28,44]){hitC.lineWidth=tol*2;let best=null;
      for(let i=art.length-1;i>=0;i--){const q=art[i];if(!q.deco&&hitC.isPointInStroke(q.path,x,y)){best=q;break}}if(best)return best}
    return null;
  }
  // interior points that are really visible (for glints)
  regs.forEach(r=>{bbox(r);r.pts=[];const [x0,y0,x1,y1]=r.dbb;let n=0;
    while(r.pts.length<40&&n<4000){n++;const x=x0+R0()*(x1-x0),y=y0+R0()*(y1-y0);if(topAt(x,y)===r)r.pts.push([x,y])}
    r.cx=r.pts.length?r.pts.reduce((s,p)=>s+p[0],0)/r.pts.length:(x0+x1)/2;r.cy=r.pts.length?r.pts.reduce((s,p)=>s+p[1],0)/r.pts.length:(y0+y1)/2;
    // a good "tap here" point: the interior point nearest the centroid
    let bd=1e9;r.tap=[r.cx,r.cy];for(const p of r.pts){const d=(p[0]-r.cx)**2+(p[1]-r.cy)**2;if(d<bd){bd=d;r.tap=p}}});

  /* ---------- glints ---------- */
  function newGlint(r,now,delay){const p=r.pts[(R0()*r.pts.length)|0]||[r.cx,r.cy];
    return {x:p[0],y:p[1],t0:now+(delay||0),dur:rnd(.7,1.4),s:rnd(.75,1.25)*clamp(Math.sqrt(r.area)/9,4.5,15),rot:rnd(-.3,.3)}}
  function seedGlints(r,now){const n=Math.round(clamp(r.area/9000,2,9));r.gl=[];for(let i=0;i<n;i++)r.gl.push(newGlint(r,now,rnd(0,2.2)))}

  /* ---------- drawing ---------- */
  const DT=[0,0,0,0,0,0]; // twinkle alphas scratch
  const OUT='#4a2a5a';
  function setDesign(){ctx.setTransform(S*dpr,0,0,S*dpr,OX*dpr,OY*dpr)}
  function paintGlitter(r,key,t,sweep){
    const col=CBY[key],[bx,by,bw,bh]=bbox(r);
    ctx.setTransform(1,0,0,1,0,0);
    if(col.rainbow){ctx.fillStyle=rbGrad;ctx.fillRect(bx,by,bw,bh);
      const g=ctx.createLinearGradient(bx,by,bx+bw,by+bh);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(60,0,90,.08)');g.addColorStop(1,'rgba(60,0,90,.22)');ctx.fillStyle=g;ctx.fillRect(bx,by,bw,bh)}
    else{if(!r.grad||r.gradK!==key){r.grad=baseGrad(ctx,col,bx,by,bw,bh);r.gradK=key}ctx.fillStyle=r.grad;ctx.fillRect(bx,by,bw,bh)}
    const tl=tilesFor(key);
    if(!tl.pt){tl.pt=ctx.createPattern(tl.tex,'repeat');tl.pw=tl.tw.map(c=>ctx.createPattern(c,'repeat'))}
    const ox=r.off[0]%tl.T, oy=r.off[1]%tl.T;
    ctx.setTransform(1,0,0,1,ox,oy);
    ctx.fillStyle=tl.pt;ctx.fillRect(bx-ox,by-oy,bw,bh);
    // shimmer boost: flakes brighten as the sweep passes
    const boost=sweep?Math.exp(-Math.pow((sweep.proj(r)-sweep.pos)/sweep.R,2))*.7:0;
    for(let i=0;i<NTW;i++){
      const w=1.7+i*.53, v=.5+.5*Math.sin(t*w+r.ph+i*1.9);
      let a=.12+.88*v*v*v+boost; if(a>1)a=1; DT[i]=a;
      ctx.globalAlpha=a;ctx.fillStyle=tl.pw[i];ctx.fillRect(bx-ox,by-oy,bw,bh);
    }
    // the brightest flakes again, added on top for a hot glow
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.max(0,DT[0]-.55)*.9+boost*.35;ctx.fillStyle=tl.pw[0];if(ctx.globalAlpha>.02)ctx.fillRect(bx-ox,by-oy,bw,bh);
    ctx.globalAlpha=Math.max(0,DT[3]-.55)*.9+boost*.35;ctx.fillStyle=tl.pw[3];if(ctx.globalAlpha>.02)ctx.fillRect(bx-ox,by-oy,bw,bh);
    ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);
    // shimmer band
    if(sweep&&boost>.01){ctx.globalAlpha=Math.min(1,boost*1.25);ctx.fillStyle=sweep.grad;ctx.fillRect(bx,by,bw,bh);ctx.globalAlpha=1}
    // star glints
    const k=S*dpr;
    for(let i=0;i<r.gl.length;i++){let g=r.gl[i];let p=(t-g.t0)/g.dur;
      if(p>1){r.gl[i]=g=newGlint(r,t,rnd(.2,2.6));continue} if(p<0)continue;
      const e=Math.sin(p*Math.PI),sz=g.s*k*(.35+e*1.25)*4;
      const sp=col.rainbow?rainbowSprite((g.x+g.y+t*60)%360):spriteFor(key);
      ctx.globalAlpha=e;ctx.setTransform(Math.cos(g.rot+p*.6),Math.sin(g.rot+p*.6),-Math.sin(g.rot+p*.6),Math.cos(g.rot+p*.6),(OX+g.x*S)*dpr,(OY+g.y*S)*dpr);
      ctx.drawImage(sp,-sz/2,-sz/2,sz,sz)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.setTransform(1,0,0,1,0,0);
  }
  function drawRegion(r,t,sweep){
    setDesign();
    if(r.deco){ // the inside of the box
      const g=ctx.createLinearGradient(0,370,0,432);g.addColorStop(0,'#5a3550');g.addColorStop(1,'#8a5a78');
      ctx.fillStyle=g;ctx.fill(r.path);ctx.lineWidth=7;ctx.lineJoin='round';ctx.strokeStyle=OUT;ctx.stroke(r.path);return}
    ctx.save();ctx.clip(r.path);
    const fx=r.fx, now=t;
    const under=fx&&now-fx.t0<fx.dur?fx.prev:r.g;
    if(under)paintGlitter(r,under,t,sweep);
    else{const [bx,by,bw,bh]=bbox(r);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fffdf8';ctx.fillRect(bx,by,bw,bh)}
    if(fx&&now-fx.t0<fx.dur){ // the new glitter pours out from the tap point
      const p=(now-fx.t0)/fx.dur,e=1-Math.pow(1-p,3);
      setDesign();ctx.save();ctx.beginPath();ctx.arc(fx.x,fx.y,Math.max(1,e*fx.rad),0,TAU);ctx.clip();
      if(r.g)paintGlitter(r,r.g,t,sweep);else{const [bx,by,bw,bh]=bbox(r);ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fffdf8';ctx.fillRect(bx,by,bw,bh)}
      ctx.restore();
      setDesign();ctx.globalCompositeOperation='lighter';ctx.lineWidth=10;ctx.strokeStyle=`rgba(255,255,255,${(1-p)*.8})`;ctx.beginPath();ctx.arc(fx.x,fx.y,Math.max(1,e*fx.rad),0,TAU);ctx.stroke();ctx.globalCompositeOperation='source-over';
    } else if(fx) r.fx=null;
    setDesign();
    // 3d shading and an inner rim so every piece looks puffy
    if(r.shade){ctx.fillStyle=`rgba(50,15,70,${r.shade})`;ctx.fill(r.path)}
    if(r.g||under){ctx.lineWidth=16;ctx.strokeStyle='rgba(40,10,60,.22)';ctx.stroke(r.path)}
    else{ctx.lineWidth=12;ctx.strokeStyle='rgba(180,150,210,.12)';ctx.stroke(r.path)}
    ctx.restore();
    setDesign();
    const d=r.det;
    if(d){
      if(d.blush){ctx.fillStyle='rgba(255,120,170,.42)';for(const [x,y] of d.blush){ctx.beginPath();ctx.ellipse(x,y,30,17,0,0,TAU);ctx.fill()}}
      if(d.stroke){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=OUT;ctx.lineWidth=d.thin?4.5:5.5;ctx.globalAlpha=d.thin?.55:1;ctx.stroke(d.stroke);ctx.globalAlpha=1}
      if(d.eyes){for(const [x,y] of d.eyes){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,y,33,38,0,0,TAU);ctx.fill();ctx.lineWidth=5;ctx.strokeStyle=OUT;ctx.stroke();
        ctx.fillStyle='#3a2148';ctx.beginPath();ctx.ellipse(x+2,y+4,24,29,0,0,TAU);ctx.fill();
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-6,y-8,10,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(x+11,y+15,4.5,0,TAU);ctx.fill()}}
    }
    ctx.lineWidth=7;ctx.lineJoin='round';ctx.strokeStyle=OUT;ctx.stroke(r.path);
  }

  /* ---------- brush ---------- */
  function bakeFlake(f){
    const c=bCtx[f.L];if(!c)return;const x=(OX+f.x*S)*dpr,y=(OY+f.y*S)*dpr,s=f.s*S*dpr;
    flake(c,f.sh,x,y,s,f.rot,f.c1,f.c2,f.gl);
  }
  function rebakeBrush(){bCtx.forEach(c=>c.clearRect(0,0,c.canvas.width,c.canvas.height));for(const f of flakes)bakeFlake(f)}
  function flakeColor(key,t){const col=CBY[key];
    if(col.rainbow){const h=(t*90+R0()*50)%360;return [hsl(h,100,rnd(60,74)),R0()<.5?'#fff':hsl(h,100,90),hsl(h,100,72,.5),h]}
    const [r,g,b]=col.glow;return [col.fl[(R0()*col.fl.length)|0],R0()<.55?'#fff':col.fl[(R0()*col.fl.length)|0],`rgba(${r},${g},${b},.5)`,0]}
  function sprinkle(x,y,key,t,n){ // design coords
    const rad=22/S*.62;
    for(let i=0;i<n;i++){
      if(flakes.length>=6000)break;
      const a=R0()*TAU,d=Math.sqrt(R0())*rad,big=R0()<.16;
      const [c1,c2,gl,h]=flakeColor(key,t);
      const f={x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,s:(big?rnd(4.2,7.5):rnd(1.6,4.2))/Math.max(.35,S)*.8,rot:R0()*TAU,
        sh:R0()<.14?4:R0()<.5?0:R0()<.5?1:R0()<.5?2:3,c1,c2,gl:big?gl:null,L:(R0()*3)|0};
      flakes.push(f);bakeFlake(f);
      if(R0()<.06&&bGlints.length<160)bGlints.push({x:f.x,y:f.y,k:key,h,ph:R0()*TAU,sp:rnd(2,4),s:rnd(14,26)});
    }
  }
  function spawnParts(x,y,key,n,speed,life){ // design coords
    for(let i=0;i<n;i++){if(parts.length>360)parts.shift();const a=R0()*TAU,v=rnd(.25,1)*(speed||220);
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(speed||220)*.25,t:0,life:rnd(.5,1)*(life||.9),s:rnd(14,34),k:key||COLORS[(R0()*COLORS.length)|0].k,h:R0()*360,rot:R0()*TAU})}
  }

  /* ---------- frame loop ---------- */
  let raf=0, dirty=true, t0=performance.now(), lastT=0, slow=0, skipOdd=false, frameN=0, hintT=0;
  function anyAnim(t){return regs.some(r=>r.g||r.fx)||flakes.length||parts.length||celebrating>t||!touched}
  function frame(now){
    raf=requestAnimationFrame(frame);
    const t=(now-t0)/1000, dt=Math.min(.05,t-lastT);
    frameN++;
    if(skipOdd&&(frameN&1)){stats.skip++;return}
    if(!dirty&&!anyAnim(t)) return;
    lastT=t;dirty=false;
    const a=performance.now();
    render(t,dt);
    const ms=performance.now()-a;stats.frames++;stats.ms+=ms;if(ms>stats.max)stats.max=ms;
    slow=slow*.95+ms*.05;
    // on slow phones fall back to ~30fps (glitter still twinkles nicely)
    if(!skipOdd&&stats.frames>30&&slow>11)skipOdd=true; else if(skipOdd&&slow<5)skipOdd=false;
  }
  function render(t,dt){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    // ground shadow
    setDesign();ctx.fillStyle='rgba(110,60,150,.13)';ctx.beginPath();ctx.ellipse(560,888,360,26,0,0,TAU);ctx.fill();
    if(regs.some(r=>r.g==='rainbow'||(r.fx&&r.fx.prev==='rainbow')))rainbowFrame(t);
    // one diagonal shimmer sweep travelling across the whole picture
    const per=4.2, ph=(t%per)/per;
    const dx=.82,dy=.57, span=BOX.w*dx+BOX.h*dy, pos=BOX.x*dx+BOX.y*dy-160+ph*(span+520)*1.0;
    let sweep=null;
    if(ph<.75){
      const cx=OX*dpr,cy=OY*dpr,k=S*dpr,c=pos*k;
      const g=ctx.createLinearGradient(cx+(c-120*k)*dx,cy+(c-120*k)*dy,cx+(c+120*k)*dx,cy+(c+120*k)*dy);
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.42,'rgba(255,255,255,.10)');g.addColorStop(.5,'rgba(255,255,255,.42)');g.addColorStop(.58,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(255,255,255,0)');
      sweep={grad:g,pos,R:170,proj:r=>r.cx*dx+r.cy*dy};
    }
    ctx.lineCap='round';
    for(const r of art) drawRegion(r,t,sweep);
    if(sweep&&ctx.globalCompositeOperation!=='source-over')ctx.globalCompositeOperation='source-over';
    // the brush sparkles: three baked layers, each breathing on its own
    ctx.setTransform(1,0,0,1,0,0);
    if(flakes.length){for(let i=0;i<3;i++){const v=.5+.5*Math.sin(t*(2.3+i*.9)+i*2.1);ctx.globalAlpha=.42+.58*v;ctx.drawImage(bLayers[i],0,0)}
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.25*Math.sin(t*3.1);ctx.drawImage(bLayers[(Math.floor(t*1.3))%3],0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
    // brush glints + flying sparkles
    ctx.globalCompositeOperation='lighter';
    const k=S*dpr;
    for(const g of bGlints){const v=Math.sin(t*g.sp+g.ph);if(v<=0)continue;const e=v*v,sz=g.s*k*(.4+e)*2.2;
      const sp=g.k==='rainbow'?rainbowSprite(g.h):spriteFor(g.k);ctx.globalAlpha=e;ctx.drawImage(sp,(OX+g.x*S)*dpr-sz/2,(OY+g.y*S)*dpr-sz/2,sz,sz)}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt;if(p.t>=p.life){parts.splice(i,1);continue}
      p.vy+=320*dt;p.vx*=.985;p.x+=p.vx*dt;p.y+=p.vy*dt;const q=p.t/p.life,e=Math.sin(Math.min(1,q*1.6)*Math.PI*.5+(q>.6?0:0))*(1-q),sz=p.s*k*(.5+(1-q))*1.8;
      const sp=p.k==='rainbow'?rainbowSprite(p.h+q*200):spriteFor(p.k);ctx.globalAlpha=Math.max(0,Math.min(1,e*1.4));
      ctx.setTransform(Math.cos(p.rot+q*2),Math.sin(p.rot+q*2),-Math.sin(p.rot+q*2),Math.cos(p.rot+q*2),(OX+p.x*S)*dpr,(OY+p.y*S)*dpr);ctx.drawImage(sp,-sz/2,-sz/2,sz,sz)}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    // first-time hint: a pulsing ring on the box until she taps
    if(!touched&&t>2.2){const r=regs.find(q=>q.id==='front');const p=((t-2.2)%1.6)/1.6;setDesign();
      ctx.lineWidth=10;ctx.strokeStyle=`rgba(255,120,190,${(1-p)*.9})`;ctx.beginPath();ctx.arc(r.tap[0],r.tap[1]+70,20+p*70,0,TAU);ctx.stroke();
      ctx.fillStyle=`rgba(255,255,255,${.5+.4*Math.sin(t*6)})`;ctx.beginPath();ctx.arc(r.tap[0],r.tap[1]+70,14,0,TAU);ctx.fill();ctx.setTransform(1,0,0,1,0,0)}
  }

  /* ---------- actions ---------- */
  function pickColor(k,voice){
    cur=k;swBtns.forEach((b,i)=>{const on=COLORS[i].k===k;b.classList.toggle('on',on);if(on){b.classList.remove('rgg-pop');void b.offsetWidth;b.classList.add('rgg-pop')}});
    if(voice){const c=CBY[k];sfx('tap');say(c.en+' glitter!',c.he);touched=true}
  }
  function setMode(m,voice){
    mode=m;tools.fill.classList.toggle('on',m==='fill');tools.brush.classList.toggle('on',m==='brush');
    if(voice){sfx('tap');touched=true;if(m==='brush')say('Sparkle brush!','מברשת נצנצים! ציירי עם האצבע');else say('Tap to color!','געי בחלק של החתול כדי לצבוע אותו')}
  }
  function nowT(){return (performance.now()-t0)/1000}
  function fillRegion(r,x,y){
    const t=nowT();
    if(r.g===cur){spawnParts(x,y,cur,10,200,.7);sfx('tap');return}
    const prev=r.g;
    undo.push({t:'fill',r,prev});
    // radius to cover the whole region from the tap point
    const [a,b,c,d]=r.dbb;const rad=Math.max(Math.hypot(a-x,b-y),Math.hypot(c-x,b-y),Math.hypot(a-x,d-y),Math.hypot(c-x,d-y));
    r.g=cur;r.fx={x,y,t0:t,dur:clamp(.35+rad/900,.4,.85),rad,prev};
    if(!r.gl.length)seedGlints(r,t);
    spawnParts(x,y,cur,16,260,.9);
    sfx('sparkle');
    afterChange();
  }
  function afterChange(){
    updUndo();
    const n=regs.filter(r=>r.g).length;
    if(n===regs.length&&!awarded&&!celebrating){tools.done.classList.add('beckon');
      if(!afterChange.told){afterChange.told=1;later(()=>say('Wow! So sparkly! Tap the check!','וואו! כל כך נוצץ! געי בוי הירוק'),900)}}
    else if(n<regs.length)tools.done.classList.remove('beckon');
    dirty=true;
  }
  function updUndo(){tools.undo.classList.toggle('off',!undo.length);tools.clear.classList.toggle('off',!regs.some(r=>r.g)&&!flakes.length)}
  function doUndo(){
    touched=true;
    const u=undo.pop();if(!u){sfx('oops');return}
    sfx('pop');const t=nowT();
    if(u.t==='fill'){const r=u.r;r.fx={x:r.tap[0],y:r.tap[1],t0:t,dur:.35,rad:600,prev:r.g};r.g=u.prev;if(!r.g)r.fx=null;spawnParts(r.tap[0],r.tap[1],r.g||'silver',6,150,.5)}
    else if(u.t==='brush'){flakes.length=u.n0;bGlints.length=u.g0;rebakeBrush()}
    else if(u.t==='clear'){u.fills.forEach(([r,g])=>{r.g=g;if(g&&!r.gl.length)seedGlints(r,t)});flakes.push(...u.flakes);bGlints.push(...u.glints);rebakeBrush();sfx('sparkle')}
    afterChange();
  }
  function doClear(){
    touched=true;
    if(!regs.some(r=>r.g)&&!flakes.length){sfx('oops');return}
    undo.push({t:'clear',fills:regs.filter(r=>r.g).map(r=>[r,r.g]),flakes:flakes.slice(),glints:bGlints.slice()});
    regs.forEach(r=>{if(r.g){spawnParts(r.tap[0],r.tap[1],r.g,4,180,.6)}r.g=null;r.fx=null});
    flakes.length=0;bGlints.length=0;rebakeBrush();
    sfx('pop');afterChange();
  }
  function doDone(){
    touched=true;
    const n=regs.filter(r=>r.g).length;
    if(!n&&!flakes.length){sfx('oops');say('Tap the box cat to add glitter!','קודם נשים נצנצים! בחרי צבע וגעי בחתול הקופסה');return}
    if(celebrating>nowT())return;
    const t=nowT();celebrating=t+3;
    tools.done.classList.remove('beckon');
    // a big sparkle burst all over the picture
    regs.forEach((r,i)=>later(()=>spawnParts(r.tap[0],r.tap[1],r.g||COLORS[i%COLORS.length].k,10,340,1.2),i*45));
    later(()=>spawnParts(BOX.x+BOX.w/2,BOX.y+BOX.h/2,'rainbow',40,520,1.4),300);
    regs.forEach(r=>{if(r.g){r.gl.forEach(g=>{g.t0=t+rnd(0,.5)})}});
    sfx('sparkle');later(()=>sfx('ding'),250);
    try{api.confetti&&api.confetti(90)}catch(e){}
    say('Beautiful!','יפהפה! איזה חתול נוצץ!');
    if(!awarded){awarded=true;later(()=>{try{api.award&&api.award()}catch(e){}},700)}
    dirty=true;
  }

  /* ---------- pointer input (game space via api.lp2 / api.lrect) ---------- */
  function toDesign(e){
    const [gx,gy]=lp2(e.clientX,e.clientY),r=lrect(cv);
    const lx=(gx-r.left)*(W/(r.width||W)),ly=(gy-r.top)*(H/(r.height||H));
    return [(lx-OX)/S,(ly-OY)/S];
  }
  const strokes=new Map(); let lastSpark=0;
  function down(e){
    if(!alive)return;e.preventDefault();touched=true;
    const [x,y]=toDesign(e);
    if(mode==='fill'){
      const r=pickRegion(x,y);
      if(r)fillRegion(r,x,y); else {spawnParts(x,y,cur,6,140,.5);sfx('tap')}
      return;
    }
    try{cv.setPointerCapture(e.pointerId)}catch(_){}
    strokes.set(e.pointerId,{x,y,acc:0,n0:flakes.length,g0:bGlints.length});
    sprinkle(x,y,cur,nowT(),10);spawnParts(x,y,cur,3,120,.6);
    const n=performance.now();if(n-lastSpark>600){lastSpark=n;sfx('sparkle')}
    dirty=true;
  }
  function move(e){
    const s=strokes.get(e.pointerId);if(!s)return;e.preventDefault();
    const [x,y]=toDesign(e),d=Math.hypot(x-s.x,y-s.y),step=7/S;
    if(d<step*.5)return;
    const n=Math.max(1,Math.round(d/step)),t=nowT();
    for(let i=1;i<=n;i++){const px=s.x+(x-s.x)*i/n,py=s.y+(y-s.y)*i/n;sprinkle(px,py,cur,t,5);if(R0()<.12)spawnParts(px,py,cur,1,90,.55)}
    s.x=x;s.y=y;
    const now=performance.now();if(now-lastSpark>900){lastSpark=now;sfx('sparkle')}
    dirty=true;
  }
  function up(e){const s=strokes.get(e.pointerId);if(!s)return;strokes.delete(e.pointerId);
    if(flakes.length>s.n0)undo.push({t:'brush',n0:s.n0,g0:s.g0});
    // undo for overlapping strokes: keep it simple, later strokes are undone first
    afterChange()}
  cv.addEventListener('pointerdown',down);
  cv.addEventListener('pointermove',move);
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up);
  const noCtx=e=>e.preventDefault(); root.addEventListener('contextmenu',noCtx);

  let ro=null;const onResize=()=>{if(alive)layout()};
  if(window.ResizeObserver){ro=new ResizeObserver(onResize);ro.observe(el)}
  window.addEventListener('resize',onResize);

  /* ---------- start ---------- */
  layout();
  pickColor(cur,false);setMode('fill',false);updUndo();
  raf=requestAnimationFrame(frame);
  // warm the colour tiles in the background so the first taps never stutter
  COLORS.forEach((c,i)=>later(()=>{tilesFor(c.k);spriteFor(c.k)},400+i*120));
  later(()=>{if(!touched)say("Let's make Baby Box sparkle! Pick a glitter and tap!",'בואי נקשט את בייבי בוקס בנצנצים! בחרי צבע וגעי בציור')},1500);

  // test hooks
  const dbg={stats,regions:()=>regs.map(r=>{const [gx,gy]=[OX+r.tap[0]*S,OY+r.tap[1]*S];return {id:r.id,x:gx,y:gy,g:r.g}}),
    state:()=>({cur,mode,awarded,flakes:flakes.length,undo:undo.length,filled:regs.filter(r=>r.g).length,dpr,skipOdd,slow:+slow.toFixed(2)})};
  try{window.__rgg=dbg}catch(e){}

  return {destroy(){
    if(!alive)return;alive=false;
    cancelAnimationFrame(raf);timers.forEach(id=>clearTimeout(id));timers.clear();
    cv.removeEventListener('pointerdown',down);cv.removeEventListener('pointermove',move);
    cv.removeEventListener('pointerup',up);cv.removeEventListener('pointercancel',up);cv.removeEventListener('lostpointercapture',up);
    root.removeEventListener('contextmenu',noCtx);
    if(ro)ro.disconnect();window.removeEventListener('resize',onResize);
    try{if(window.__rgg===dbg)delete window.__rgg}catch(e){}
    root.remove();bLayers=[];bCtx=[];
  }};
}

/* ================= register (and survive a later roomgames.js that rebuilds window.RoomGames) ================= */
function reg(){window.RoomGames=window.RoomGames||{};if(window.RoomGames.glitter!==glitter)window.RoomGames.glitter=glitter}
reg();
if(document.readyState!=='complete'){document.addEventListener('DOMContentLoaded',reg);window.addEventListener('load',reg)}
})();
