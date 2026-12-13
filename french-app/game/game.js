// ===== Le jeu de course: a 3-lane runner through four French worlds =====
const GA=/*GAME*/{};
const GIMG={};
const gimg=k=>{if(!GIMG[k]&&GA[k]){const im=new Image();im.src=GA[k];GIMG[k]=im}return GIMG[k]};
const WORLDS=[
 {k:'paris',fr:'Paris',he:'פריז',em:'🗼',top:[240,320,390],bot:[200,532],road:['#a79fbd','#8b83a3'],line:'#6f6888',curb:['#f2eef7','#cfc8dc'],item:'croissant',itemEm:'🥐',obst:['crate','barrier','barrel']},
 {k:'plage',fr:'La plage',he:'חוף הים',em:'🏖️',top:[222,283,345],bot:[168,482],road:['#efcfa6','#d9b088'],line:'#c49a72',curb:['#fbf3e6','#e2d2bc'],item:'starfish',itemEm:'⭐',obst:['crate','buoy','crate']},
 {k:'chateau',fr:'Le château',he:'הטירה',em:'🏰',top:[240,302,374],bot:[196,524],road:['#a39bb0','#867d95'],line:'#6a6178',curb:['#ece8f1','#c9c2d3'],item:'gem',itemEm:'💎',obst:['spikes','crate','spikes']},
 {k:'alpes',fr:'Les Alpes',he:'האלפים',em:'⛰️',top:[226,284,346],bot:[172,470],road:['#dcecf9','#b4d3ee'],line:'#93b9dc',curb:['#ffffff','#d6e6f4'],item:'flake',itemEm:'❄️',obst:['rock','snowman','rock']}
];
const GW=621,GD=10;
let G=null;

function geo(w){
  const [ty,tl,tr]=w.top,[bl,br]=w.bot;
  const t=(br-bl)/((tl-bl)-(tr-br));
  const vx=bl+(tl-bl)*t,vy=GW+(ty-GW)*t;
  const sTop=(ty-vy)/(GW-vy);
  const sP=(586-vy)/(GW-vy);
  return {vx,vy,sTop,sP,zTop:GD*(1/sTop-1),zP:GD*(1/sP-1),bl,br,ty};
}
const sOf=z=>1/(1+z/GD);
function proj(g,u,z){const s=sOf(z),cx=(g.bl+g.br)/2+u*(g.br-g.bl)/2;return {x:g.vx+(cx-g.vx)*s,y:g.vy+(GW-g.vy)*s,s}}
const laneU=l=>(l-1)*2/3;

function gamePool(){
  const easy=new Set(['food','animals','clothes','body','house','nature','school','people','hobbies','city','sea']);
  const clean=h=>h.split(' / ')[0].replace(/\s*\(.*?\)\s*/g,' ').trim();
  const seen=new Set(),out=[];
  SRC.forEach(i=>{
    if(!i.em||i.hex||i.num!=null)return;
    if(i.cat&&(!easy.has(i.cat)||!i.b))return;
    if(i.fr.split(' ').length>3||i.fr.length>16||/[-!?]/.test(i.fr))return;
    const he=clean(i.he);if(!he||he.length>14||seen.has(he))return;
    seen.add(he);out.push({fr:i.fr,he,em:i.em,core:!i.cat});
  });
  const core=out.filter(x=>x.core);
  return {all:out,core};
}

function game(){
  stopPad();stopGame();
  app.innerHTML=`<div class="bar"><button class="back" data-home="1">→ חזרה</button><h2><span class="fr" style="color:#e63946">La course</span> · משחק ריצה</h2></div>
  <div class="gwrap">
   <div class="gstage"><div class="ghud" id="ghud"></div><canvas id="gc" aria-label="משחק ריצה"></canvas><div class="gover" id="gover"></div></div>
   <div class="gctl" dir="ltr"><button data-gk="left" aria-label="שמאלה">⬅️</button><button data-gk="jump" aria-label="לקפוץ">⬆️ קפיצה</button><button data-gk="right" aria-label="ימינה">➡️</button></div>
   </div>`;top();document.body.classList.add('gpage');
  WORLDS.forEach(w=>gimg(w.k));gimg('runner');
  const cv=document.getElementById('gc');
  G={cv,ctx:cv.getContext('2d'),pool:gamePool(),started:false,over:false};
  sizeGame();gReset();gIntro();
  G.raf=requestAnimationFrame(gLoop);
}
function stopGame(){if(G){cancelAnimationFrame(G.raf);G.over=true;G=null}}
function sizeGame(){
  if(!G)return;const cv=G.cv,css=Math.min(900,window.innerWidth-24,window.innerHeight-140);const d=window.devicePixelRatio||1;
  cv.style.width=cv.style.height=Math.max(280,css)+'px';cv.width=cv.height=Math.round(Math.max(280,css)*d);
}
function gReset(){
  const w0=+(location.hash.match(/w=(\d)/)||[0,0])[1]%4;Object.assign(G,{wi:w0,w:WORLDS[w0],g:geo(WORLDS[w0]),objs:[],lane:1,lx:1,jt:-1,hearts:3,items:0,ok:0,gates:0,inv:0,t:0,dist:0,mul:1,slot:0,coinLane:1,coinLeft:0,gateIn:7,gate:null,msg:null,fade:0,over:false,started:false,paused:false,last:performance.now()});
  gHud();
}
function gIntro(){
  const o=document.getElementById('gover');
  o.innerHTML=`<div class="gcard"><div style="font-size:44px">🏃‍♀️🇫🇷</div><h3 class="fr">La course !</h3><p>Chloé רצה בכל צרפת: פריז, חוף הים, הטירה והאלפים!</p>
  <p>⬅️ ➡️ זזים · ⬆️ או רווח קופצים<br>🔊 כשמופיעה מילה בצרפתית, רצים לשלט עם התרגום!</p>
  ${S.run?`<p>🏆 השיא שלך: <b>${S.run}</b></p>`:''}<button class="big" data-gstart="1">Jouer ! ▶️</button></div>`;o.hidden=false;
}
function gStart(){
  if(!G)return;if(G.over)gReset();
  document.getElementById('gover').hidden=true;G.started=true;G.last=performance.now();
  say('C\'est parti !','kid');mark();
}
function gHud(){
  const h=document.getElementById('ghud');if(!h||!G)return;const w=G.w;
  h.innerHTML=`<span>${'❤️'.repeat(G.hearts)}${'🤍'.repeat(3-G.hearts)}</span><span>${w.itemEm} ${G.items}</span><span>⭐ ${G.ok}</span><span class="fr">${w.em} ${w.fr}</span><span>🏆 ${S.run||0}</span>`;
}
function gKey(k){
  if(!G)return;
  if(!G.started||G.over){if(k==='jump')gStart();return}
  if(k==='left')G.lane=Math.max(0,G.lane-1);
  if(k==='right')G.lane=Math.min(2,G.lane+1);
  if(k==='jump'&&G.jt<0)G.jt=0;
}
document.addEventListener('keydown',e=>{
  if(!G||!document.getElementById('gc'))return;
  const m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',' ':'jump',a:'left',d:'right',w:'jump',A:'left',D:'right',W:'jump',Enter:'jump'}[e.key];
  if(e.key==='Escape'||e.key==='p'){if(G.started&&!G.over){G.paused=!G.paused;G.last=performance.now()}return}
  if(m){e.preventDefault();gKey(m)}
});
let SW=null;
document.addEventListener('pointerdown',e=>{if(e.target.id==='gc')SW={x:e.clientX,y:e.clientY}});
document.addEventListener('pointerup',e=>{if(!SW||!G)return;const dx=e.clientX-SW.x,dy=e.clientY-SW.y;SW=null;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy))gKey(dx<0?'left':'right');else gKey('jump')});
window.addEventListener('resize',sizeGame);

function gSpawn(){
  const w=G.w,z=G.g.zTop;
  if(G.gate)return;
  G.slot++;
  const obstLane=Math.random()<Math.min(.4,.24+G.wi*.04)?Math.floor(Math.random()*3):-1;
  if(obstLane>=0&&G.slot>3)G.objs.push({t:'ob',kind:w.obst[Math.floor(Math.random()*w.obst.length)],lane:obstLane,z});
  if(G.coinLeft<=0){G.coinLane=Math.floor(Math.random()*3);G.coinLeft=3+Math.floor(Math.random()*4)}
  if(G.coinLane!==obstLane&&Math.random()<.8){G.objs.push({t:'it',lane:G.coinLane,z});G.coinLeft--}
}
function gSpawnGate(){
  const P=G.pool,src=(P.core.length&&Math.random()<.5)?P.core:P.all;
  const it=src[Math.floor(Math.random()*src.length)];
  const opts=[it];while(opts.length<3){const o=P.all[Math.floor(Math.random()*P.all.length)];if(!opts.some(x=>x.he===o.he||x.fr===o.fr))opts.push(o)}
  const sh=shuf(opts),z=G.g.zTop;
  G.gate={it,z,done:false};
  sh.forEach((o,l)=>G.objs.push({t:'gate',lane:l,z,o,good:o===it}));
  say(it.fr,'kid');
}
function gResolveGate(lane){
  const g=G.gate;if(!g||g.done)return;g.done=true;
  const good=G.objs.find(o=>o.t==='gate'&&o.lane===lane);G.objs.forEach(o=>{if(o.t==='gate')o.res=1});
  if(good&&good.good){G.ok++;S.stars++;S.learned[g.it.fr]=1;G.msg={txt:'✅ Bravo ! '+g.it.fr+' = '+g.it.he,c:'#2a9d58',t:2.2};say(['Bravo !','Super !','Très bien !'][Math.floor(Math.random()*3)],'kid')}
  else{G.hearts--;G.inv=1.2;S.miss[g.it.fr]=(S.miss[g.it.fr]||0);G.msg={txt:'❌ '+g.it.fr+' = '+g.it.he,c:'#e63946',t:2.8};say(g.it.fr,'kid')}
  save();stats();G.gates++;G.gateIn=8.5;
  setTimeout(()=>{if(G&&G.gate===g)G.gate=null},600);
  if(G.gates%3===0)G.nextWorld=1.4;
  gHud();if(G.hearts<=0)gOver();
}
function gOver(){
  G.over=true;const score=G.items+G.ok*10;const rec=score>(S.run||0);if(rec)S.run=score;save();stats();
  say(rec?'Nouveau record ! Bravo !':'Oh là là !','kid');
  const o=document.getElementById('gover');o.hidden=false;
  o.innerHTML=`<div class="gcard"><div style="font-size:44px">${rec?'🏆':'💪'}</div><h3>${rec?'שיא חדש!':'נגמרו הלבבות!'}</h3>
  <p>${G.w.itemEm} אספת <b>${G.items}</b> · ⭐ ענית נכון <b>${G.ok}</b> פעמים</p><p>ניקוד: <b>${score}</b> · 🏆 השיא: <b>${S.run}</b></p>
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="big" data-gstart="1">🔁 עוד פעם</button><button class="big" style="background:#1f4fd1;box-shadow:0 5px 0 #13308a" data-home="1">🏠 הביתה</button></div></div>`;
  gHud();
}

function gUpdate(dt){
  G.t+=dt;G.ph=(G.ph||0)+dt*G.mul/1.15;
  if(G.fade>0){G.fade-=dt;if(G.fade<=.6&&G.pendingW!=null){G.wi=G.pendingW;G.w=WORLDS[G.wi%4];G.g=geo(G.w);G.objs=[];G.pendingW=null;G.mul=Math.min(1.7,1+G.wi*.12);G.msg={txt:G.w.em+' '+G.w.fr+' · '+G.w.he,c:'#1f4fd1',t:2.2};say(G.w.fr,'kid');gHud()}}
  if(G.nextWorld!=null){G.nextWorld-=dt;if(G.nextWorld<=0){G.nextWorld=null;G.pendingW=G.wi+1;G.fade=1.2}}
  const g=G.g,speed=(g.zTop-g.zP)/2.5*G.mul;
  G.dist+=speed*dt;
  if(G.fade<=0){
    G.spawnT=(G.spawnT||0)-dt;
    if(!G.gate){G.gateIn-=dt;if(G.gateIn<=0&&G.nextWorld==null)gSpawnGate();else if(G.gateIn>1.2&&G.spawnT<=0){gSpawn();G.spawnT=.42/G.mul}}
  }
  G.lx+=(G.lane-G.lx)*Math.min(1,dt*14);
  if(G.jt>=0){G.jt+=dt/.72;if(G.jt>=1)G.jt=-1}
  if(G.inv>0)G.inv-=dt;
  if(G.msg){G.msg.t-=dt;if(G.msg.t<=0)G.msg=null}
  const jh=G.jt>=0?Math.sin(Math.PI*G.jt):0;
  const myLane=Math.round(G.lx);
  for(const o of G.objs){
    o.z-=speed*dt;
    if(!o.done&&o.z<=g.zP){
      o.done=true;
      if(o.t==='it'&&o.lane===myLane){G.items++;o.got=1;gHud()}
      else if(o.t==='ob'&&o.lane===myLane&&jh<.35&&G.inv<=0){G.hearts--;G.inv=1.3;o.hit=1;gHud();if(G.hearts<=0){gOver();return}}
      else if(o.t==='gate'&&o.lane===0)gResolveGate(myLane);
    }
  }
  G.objs=G.objs.filter(o=>o.z>-3&&!o.got);
}

// ---- drawing ----
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function drawRoad(c){
  const g=G.g,w=G.w,zs=[];
  const L=1.6,off=G.dist%L;
  const grd=c.createLinearGradient(0,g.ty,0,GW);grd.addColorStop(0,w.road[0]);grd.addColorStop(1,w.road[1]);
  const A=proj(g,-1,g.zTop),B=proj(g,1,g.zTop),C=proj(g,1,-0.9),D=proj(g,-1,-0.9);
  c.fillStyle=grd;c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.lineTo(C.x,C.y);c.lineTo(D.x,D.y);c.closePath();c.fill();
  // cobble rows
  for(let z=-off;z<g.zTop;z+=L)zs.push(z);
  c.strokeStyle=w.line;
  zs.forEach((z,i)=>{const a=proj(g,-1,z),b=proj(g,1,z);c.globalAlpha=.55;c.lineWidth=Math.max(.6,2.4*a.s);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    // joints
    const n=6,k=(Math.round((G.dist-off)/L)+i)%2?0:.5;const z2=z+L;if(z2>g.zTop)return;
    for(let j=0;j<n;j++){const u=-1+(j+k+.25)*2/n;const p=proj(g,u,z),q=proj(g,u,z2);c.lineWidth=Math.max(.5,1.6*p.s);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke()}
  });
  c.globalAlpha=1;
  // curbs and lane lines
  const segL=.8,off2=G.dist%(segL*2);
  for(let z=-off2-segL*2;z<g.zTop;z+=segL){
    const z2=Math.min(g.zTop,z+segL),alt=Math.round((z+off2)/segL)%2===0;
    [[-1.07,-.97],[.97,1.07]].forEach(([u1,u2])=>{const a=proj(g,u1,z),b=proj(g,u2,z),cc=proj(g,u2,z2),d=proj(g,u1,z2);c.fillStyle=alt?w.curb[0]:w.curb[1];c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(cc.x,cc.y);c.lineTo(d.x,d.y);c.fill()});
    if(alt)[-1/3,1/3].forEach(u=>{const a=proj(g,u-.025,z),b=proj(g,u+.025,z),cc=proj(g,u+.025,z2),d=proj(g,u-.025,z2);c.fillStyle='rgba(255,255,255,.75)';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(cc.x,cc.y);c.lineTo(d.x,d.y);c.fill()});
  }
  // haze where our road meets the picture
  const hz=c.createLinearGradient(0,g.ty-2,0,g.ty+26);hz.addColorStop(0,'rgba(255,255,255,.55)');hz.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=hz;c.fillRect(A.x-40,g.ty-2,B.x-A.x+80,28);
}
function star(c,x,y,r1,r2,n){c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?r2:r1,a=-Math.PI/2+i*Math.PI/n;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath()}
function drawObj(c,o){
  const g=G.g,p=proj(g,laneU(o.lane),o.z),s=p.s,x=p.x,y=p.y;
  const fadeIn=Math.min(1,(g.zTop-o.z)/(g.zTop*.12+.01));c.globalAlpha=Math.max(0,fadeIn);
  // shadow
  c.fillStyle='rgba(40,20,60,.22)';c.beginPath();c.ellipse(x,y,46*s,11*s,0,0,7);c.fill();
  if(o.t==='it'){
    const b=y-55*s+Math.sin(G.t*5+o.z)*6*s,k=G.w.item;c.save();c.shadowColor='rgba(255,236,150,.95)';c.shadowBlur=22*s;
    if(k==='croissant'){c.font=`${64*s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('🥐',x,b)}
    else if(k==='starfish'){star(c,x,b,32*s,14*s,5);c.fillStyle='#ff4fa3';c.fill();c.lineWidth=3*s;c.strokeStyle='#c42a77';c.stroke();c.fillStyle='#ffd1e8';for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;c.beginPath();c.arc(x+Math.cos(a)*15*s,b+Math.sin(a)*15*s,2.6*s,0,7);c.fill()}}
    else if(k==='gem'){c.beginPath();c.moveTo(x,b-34*s);c.lineTo(x+22*s,b-6*s);c.lineTo(x,b+34*s);c.lineTo(x-22*s,b-6*s);c.closePath();const gg=c.createLinearGradient(x-22*s,0,x+22*s,0);gg.addColorStop(0,'#c77dff');gg.addColorStop(1,'#7b2cbf');c.fillStyle=gg;c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.moveTo(x,b-34*s);c.lineTo(x-22*s,b-6*s);c.lineTo(x-4*s,b-4*s);c.closePath();c.fill()}
    else{c.strokeStyle='#e9f6ff';c.lineWidth=5*s;c.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3,dx=Math.cos(a),dy=Math.sin(a);c.beginPath();c.moveTo(x,b);c.lineTo(x+dx*30*s,b+dy*30*s);c.moveTo(x+dx*18*s,b+dy*18*s);c.lineTo(x+(dx*26-dy*9)*s,b+(dy*26+dx*9)*s);c.moveTo(x+dx*18*s,b+dy*18*s);c.lineTo(x+(dx*26+dy*9)*s,b+(dy*26-dx*9)*s);c.stroke()}c.strokeStyle='#5aa9e6';c.lineWidth=2*s;c.beginPath();c.arc(x,b,6*s,0,7);c.stroke()}
    c.restore();
  }else if(o.t==='ob'){
    const k=o.kind;
    if(k==='crate'){const w=92*s,h=78*s;c.fillStyle='#b9824a';c.fillRect(x-w/2,y-h,w,h);c.strokeStyle='#7a4f27';c.lineWidth=5*s;c.strokeRect(x-w/2,y-h,w,h);c.beginPath();c.moveTo(x-w/2,y-h);c.lineTo(x+w/2,y);c.moveTo(x+w/2,y-h);c.lineTo(x-w/2,y);c.lineWidth=4*s;c.stroke();c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x-w/2,y-h,w,8*s)}
    else if(k==='barrier'){const w=128*s,h=36*s;c.fillStyle='#7a4f27';c.fillRect(x-w/2+8*s,y-64*s,10*s,64*s);c.fillRect(x+w/2-18*s,y-64*s,10*s,64*s);c.save();rr(c,x-w/2,y-72*s,w,h,6*s);c.clip();c.fillStyle='#fff';c.fillRect(x-w/2,y-72*s,w,h);c.fillStyle='#e63946';for(let i=-2;i<8;i++){c.beginPath();c.moveTo(x-w/2+i*22*s,y-72*s);c.lineTo(x-w/2+i*22*s+12*s,y-72*s);c.lineTo(x-w/2+i*22*s-12*s+h*.0,y-36*s);c.lineTo(x-w/2+i*22*s-24*s,y-36*s);c.fill()}c.restore();c.strokeStyle='#8a1c25';c.lineWidth=3*s;rr(c,x-w/2,y-72*s,w,h,6*s);c.stroke()}
    else if(k==='barrel'){const w=64*s,h=80*s;c.fillStyle='#9a5b2e';rr(c,x-w/2,y-h,w,h,14*s);c.fill();c.fillStyle='#5b5f66';c.fillRect(x-w/2,y-h+14*s,w,6*s);c.fillRect(x-w/2,y-20*s,w,6*s);c.fillStyle='rgba(255,255,255,.15)';c.fillRect(x-w/2+8*s,y-h+4*s,8*s,h-8*s)}
    else if(k==='buoy'){const r=38*s,cy=y-r;c.lineWidth=20*s;for(let i=0;i<4;i++){c.strokeStyle=i%2?'#fff':'#e63946';c.beginPath();c.arc(x,cy,r-10*s,i*Math.PI/2,(i+1)*Math.PI/2);c.stroke()}c.lineWidth=2*s;c.strokeStyle='#9b1c26';c.beginPath();c.arc(x,cy,r,0,7);c.stroke();c.beginPath();c.arc(x,cy,r-20*s,0,7);c.stroke()}
    else if(k==='spikes'){const w=118*s;c.fillStyle='#8a5a2b';c.fillRect(x-w/2,y-26*s,w,22*s);c.strokeStyle='#5c3a18';c.lineWidth=3*s;c.strokeRect(x-w/2,y-26*s,w,22*s);for(let i=0;i<4;i++){const sx=x-w/2+15*s+i*29.5*s;const gr=c.createLinearGradient(sx-9*s,0,sx+9*s,0);gr.addColorStop(0,'#eef1f6');gr.addColorStop(1,'#7c8494');c.fillStyle=gr;c.beginPath();c.moveTo(sx-10*s,y-26*s);c.lineTo(sx,y-70*s);c.lineTo(sx+10*s,y-26*s);c.fill()}}
    else if(k==='rock'){c.fillStyle='#7b8494';c.beginPath();c.ellipse(x,y-26*s,56*s,34*s,0,Math.PI,0);c.lineTo(x+56*s,y);c.lineTo(x-56*s,y);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(x,y-44*s,52*s,20*s,0,Math.PI,0);c.bezierCurveTo(x+40*s,y-30*s,x+10*s,y-38*s,x,y-34*s);c.bezierCurveTo(x-14*s,y-30*s,x-40*s,y-36*s,x-52*s,y-44*s);c.fill()}
    else if(k==='snowman'){c.fillStyle='#fff';c.strokeStyle='#b9cfe4';c.lineWidth=2*s;[[0,-26,28],[0,-66,20]].forEach(([dx,dy,r])=>{c.beginPath();c.arc(x+dx*s,y+dy*s,r*s,0,7);c.fill();c.stroke()});c.fillStyle='#222';c.beginPath();c.arc(x-7*s,y-70*s,2.6*s,0,7);c.arc(x+7*s,y-70*s,2.6*s,0,7);c.fill();c.fillStyle='#f08a24';c.beginPath();c.moveTo(x,y-64*s);c.lineTo(x+14*s,y-61*s);c.lineTo(x,y-59*s);c.fill();c.fillStyle='#e63946';c.fillRect(x-20*s,y-50*s,40*s,8*s)}
    if(o.hit){c.globalAlpha=.5*Math.max(0,fadeIn);c.fillStyle='#e63946';c.beginPath();c.arc(x,y-40*s,50*s,0,7);c.fill()}
  }else if(o.t==='gate'){
    const lw=(g.br-g.bl)/3*s*.92,h=64*s,top=y-120*s;
    c.fillStyle='#6b4a2a';c.fillRect(x-lw/2+6*s,top+h-4*s,8*s,120*s-h+4*s);c.fillRect(x+lw/2-14*s,top+h-4*s,8*s,120*s-h+4*s);
    const done=o.res,col=done?(o.good?'#2a9d58':'#e63946'):'#1f4fd1';
    rr(c,x-lw/2,top,lw,h,12*s);c.fillStyle='#fffdf7';c.fill();c.lineWidth=6*s;c.strokeStyle=col;c.stroke();
    let fs=30*s;c.font=`800 ${fs}px Rubik,sans-serif`;while(c.measureText(o.o.he).width>lw-14*s&&fs>8){fs-=1;c.font=`800 ${fs}px Rubik,sans-serif`}
    c.fillStyle='#1b2340';c.textAlign='center';c.textBaseline='middle';c.direction='rtl';c.fillText(o.o.he,x,top+h/2+2*s);c.direction='ltr';
  }
  c.globalAlpha=1;
}
function drawRunner(c){
  const g=G.g,im=gimg('runner');const u=(G.lx-1)*2/3;const p=proj(g,u,g.zP);
  const jh=G.jt>=0?Math.sin(Math.PI*G.jt)*120:0;
  c.fillStyle='rgba(40,20,60,.28)';c.beginPath();c.ellipse(p.x,p.y,44-jh*.12,11-jh*.03,0,0,7);c.fill();
  if(G.inv>0&&Math.floor(G.t*12)%2)return;
  if(!im||!im.complete||!im.naturalWidth)return;
  const fw=im.naturalWidth/12,fh=im.naturalHeight,f=G.started&&!G.over&&!G.paused?Math.floor(G.t*15)%12:0;
  const h=232,w=h*fw/fh;c.drawImage(im,f*fw,0,fw,fh,p.x-w/2,p.y-h-jh+8,w,h);
}
function gDraw(){
  const c=G.ctx,k=G.cv.width/GW;c.setTransform(k,0,0,k,0,0);
  const bg=gimg(G.w.k);
  if(bg&&bg.complete&&bg.naturalWidth){
    c.drawImage(bg,0,0,GW,GW);
    // the street flows towards us: two zooming copies of the picture, fading in turn
    const g=G.g,hy=g.ty-6,Z=1.55;
    c.save();c.beginPath();c.rect(0,hy,GW,GW-hy);c.clip();
    [G.ph%1,(G.ph+.5)%1].forEach(q=>{const sc=Math.pow(Z,q);c.globalAlpha=1-Math.abs(2*q-1);
      c.setTransform(k*sc,0,0,k*sc,k*g.vx*(1-sc),k*g.vy*(1-sc));c.drawImage(bg,0,0,GW,GW)});
    c.restore();c.globalAlpha=1;c.setTransform(k,0,0,k,0,0);
  }else{c.fillStyle='#cfe3ff';c.fillRect(0,0,GW,GW)}
  drawRoad(c);
  const far=G.objs.filter(o=>o.z>G.g.zP).sort((a,b)=>b.z-a.z),near=G.objs.filter(o=>o.z<=G.g.zP).sort((a,b)=>b.z-a.z);
  far.forEach(o=>drawObj(c,o));drawRunner(c);near.forEach(o=>drawObj(c,o));
  // word banner
  if(G.gate&&!G.gate.done){const t=G.gate.it.fr;c.font='700 34px Fredoka,Rubik,sans-serif';const tw=Math.max(c.measureText(t).width,190)+50;
    rr(c,GW/2-tw/2,50,tw,86,18);c.fillStyle='rgba(255,255,255,.94)';c.fill();c.lineWidth=4;c.strokeStyle='#e63946';c.stroke();
    c.fillStyle='#1f4fd1';c.textAlign='center';c.textBaseline='middle';c.fillText(t+' 🔊',GW/2,82);c.font='600 19px Rubik,sans-serif';c.fillStyle='#1b2340';c.direction='rtl';c.fillText('לאיזה שלט רצים?',GW/2,116);c.direction='ltr'}
  if(G.msg){c.font='700 26px Rubik,sans-serif';const tw=c.measureText(G.msg.txt).width+40;c.globalAlpha=Math.min(1,G.msg.t*2);rr(c,GW/2-tw/2,G.gate&&!G.gate.done?146:52,tw,50,14);c.fillStyle=G.msg.c;c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(G.msg.txt,GW/2,(G.gate&&!G.gate.done?146:52)+26);c.globalAlpha=1}
  if(G.paused){c.fillStyle='rgba(20,20,40,.45)';c.fillRect(0,0,GW,GW);c.fillStyle='#fff';c.font='700 40px Rubik,sans-serif';c.textAlign='center';c.direction='rtl';c.fillText('⏸️ הפסקה',GW/2,GW/2);c.font='500 20px Rubik,sans-serif';c.fillText('לוחצים Esc כדי להמשיך',GW/2,GW/2+40);c.direction='ltr'}
  if(G.fade>0){c.fillStyle=`rgba(255,255,255,${Math.max(0,1-Math.abs(G.fade-.6)/.6)})`;c.fillRect(0,0,GW,GW)}
}
function gLoop(now){
  if(!G||!document.getElementById('gc')){G=null;return}
  const dt=Math.min(.05,(now-G.last)/1000);G.last=now;
  if(G.started&&!G.over&&!G.paused)gUpdate(dt);else if(!G.started)G.t+=dt*0;
  if(!G)return;gDraw();G.raf=requestAnimationFrame(gLoop);
}
