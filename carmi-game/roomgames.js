/* roomgames.js - five mini-games for the rooms of Gabby's dollhouse (Carmi's English game).
   Adds RoomGames.tictactoe and RoomGames.eggs (+ RoomGames.demo, a test bench; RoomGames._util, shared helpers).
   The other room games (story, music, glitter) live in their own files.
   Each game: fn(el, api) fills `el` and returns {destroy()}. Plain JS, no libraries.
   Pointer math always goes through api.lp2 / api.lrect (the game may be turned 90deg on phones). */
(function(){
'use strict';
if(window.RoomGames&&window.RoomGames._util) return;

/* ================= small helpers ================= */
const IMG='img/rg/';
let UID=0; const uid=()=>'rg'+(++UID)+'x';
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)], clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function h(tag,cls,parent,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e}
function svg(markup,cls,parent){const d=document.createElement('div');d.innerHTML=markup.trim();const s=d.firstElementChild;if(cls)s.setAttribute('class',cls);if(parent)parent.appendChild(s);return s}
const CSS=[];

/* ================= sound (own tiny WebAudio, for instruments and little effects) ================= */
let AC=null,AM=null,REV=null;
function ac(){
  if(!AC){
    const C=window.AudioContext||window.webkitAudioContext; if(!C) return null;
    try{
      AC=new C(); const comp=AC.createDynamicsCompressor(); comp.threshold.value=-12; comp.ratio.value=5; comp.attack.value=.004; comp.release.value=.2;
      AM=AC.createGain(); AM.gain.value=.85; AM.connect(comp); comp.connect(AC.destination);
      // a soft room reverb from a generated impulse
      const len=Math.floor(AC.sampleRate*1.8), ir=AC.createBuffer(2,len,AC.sampleRate);
      for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,3.2)*(i<80?i/80:1)}}
      REV=AC.createConvolver(); REV.buffer=ir; const wet=AC.createGain(); wet.gain.value=.22; REV.connect(wet); wet.connect(comp);
    }catch(e){AC=null}
  }
  if(AC&&AC.state!=='running'){try{AC.resume()}catch(e){}}
  return AC;
}
function bus(G,vol=1,rev=.5){
  if(!ac()) return null;
  if(G._bus) return G._bus;
  const g=AC.createGain(); g.gain.value=vol; g.connect(AM);
  if(REV&&rev>0){const s=AC.createGain(); s.gain.value=rev; g.connect(s); s.connect(REV); G._send=s}
  G._bus=g; return g;
}
function osc(dest,type,f,t,dur,vol,att=.008){
  const o=AC.createOscillator(),g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+att); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t+dur+.05); return o;
}
const mtof=m=>440*Math.pow(2,(m-69)/12);
// little effects used by several games
const FX={
  bubble(G){const b=bus(G);if(!b)return;const t=AC.currentTime,o=osc(b,'sine',380+Math.random()*200,t,.16,.22,.005);o.frequency.exponentialRampToValueAtTime(1300+Math.random()*400,t+.12)},
  chime(G,ms=[84,88,91],gap=.07,vol=.12){const b=bus(G);if(!b)return;const t=AC.currentTime;ms.forEach((m,i)=>{osc(b,'sine',mtof(m),t+i*gap,.9,vol,.004);osc(b,'sine',mtof(m+12),t+i*gap,.3,vol*.25,.003)})},
  twinkle(G){FX.chime(G,[96+Math.floor(Math.random()*5),100],.05,.05)},
  whoosh(G){const b=bus(G);if(!b)return;const t=AC.currentTime,o=osc(b,'sine',300,t,.35,.12,.05);o.frequency.exponentialRampToValueAtTime(900,t+.3)},
  boing(G){const b=bus(G);if(!b)return;const t=AC.currentTime,o=osc(b,'triangle',200,t,.4,.2,.01);o.frequency.exponentialRampToValueAtTime(600,t+.16);o.frequency.exponentialRampToValueAtTime(300,t+.36)},
  honk(G){const b=bus(G,1,.2);if(!b)return;const t=AC.currentTime;[0,.2].forEach(d=>{const o=osc(b,'square',466,t+d,.16,.05,.01),o2=osc(b,'square',587,t+d,.16,.04,.01)})},
  squeak(G){const b=bus(G);if(!b)return;const t=AC.currentTime,o=osc(b,'sine',900,t,.22,.16,.01);o.frequency.exponentialRampToValueAtTime(1700,t+.1);o.frequency.exponentialRampToValueAtTime(1100,t+.2)},
  thud(G){const b=bus(G,1,.2);if(!b)return;const t=AC.currentTime,o=osc(b,'sine',160,t,.25,.3,.004);o.frequency.exponentialRampToValueAtTime(70,t+.2)},
  creak(G){const b=bus(G);if(!b)return;const t=AC.currentTime,o=osc(b,'sawtooth',110,t,.4,.035,.03);o.frequency.linearRampToValueAtTime(160,t+.35)},
};

/* ================= the game context: timers, listeners and cleanup in one place ================= */
function Ctx(el,api,name){
  injectCSS();
  const G={el,api:api||{},dead:false,_t:new Set(),_i:new Set(),_r:new Set(),_off:[],_end:[]};
  G.root=h('div','rg-root rg-'+name,el);
  G.to=(fn,ms)=>{const id=setTimeout(()=>{G._t.delete(id);if(!G.dead)fn()},ms);G._t.add(id);return id};
  G.clear=id=>{clearTimeout(id);G._t.delete(id)};
  G.every=(fn,ms)=>{const id=setInterval(()=>{if(!G.dead)fn()},ms);G._i.add(id);return id};
  G.stopEvery=id=>{clearInterval(id);G._i.delete(id)};
  // animation loop: fn(now, dt) ; return false to stop
  G.loop=fn=>{const rec={id:0,last:0};const step=ts=>{if(G.dead)return;const dt=rec.last?Math.min(60,ts-rec.last):16;rec.last=ts;
      let r;try{r=fn(ts,dt)}catch(e){console.warn('rg loop',e);r=false} if(r===false){G._r.delete(rec);return} rec.id=requestAnimationFrame(step)};
    rec.id=requestAnimationFrame(step);G._r.add(rec);return rec};
  G.stopLoop=rec=>{if(rec){cancelAnimationFrame(rec.id);G._r.delete(rec)}};
  G.on=(t,ev,fn,opt)=>{t.addEventListener(ev,fn,opt);G._off.push(()=>t.removeEventListener(ev,fn,opt))};
  // a tap = pointerdown (fast for small fingers); one per press
  G.tap=(t,fn)=>G.on(t,'pointerdown',e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();ac();if(!G.dead)fn(e)});
  G.W=()=>G.root.clientWidth||el.clientWidth||844; G.H=()=>G.root.clientHeight||el.clientHeight||390;
  // pointer -> local px of `node` (default the root), through the host's rotation-aware helpers
  G.local=(e,node)=>{node=node||G.root;
    let X=e.clientX,Y=e.clientY,r;
    try{ if(G.api.lp2){const p=G.api.lp2(X,Y);X=p[0];Y=p[1]} }catch(_){}
    try{ r=G.api.lrect?G.api.lrect(node):null }catch(_){r=null}
    if(!r){const b=node.getBoundingClientRect();r={left:b.left,top:b.top,width:b.width,height:b.height}}
    const w=node.clientWidth||r.width, hh=node.clientHeight||r.height;
    return [(X-r.left)*w/(r.width||1),(Y-r.top)*hh/(r.height||1)]};
  G.say=(en,he)=>{if(G.dead)return;try{G.api.say&&G.api.say(en,he)}catch(e){}};
  G.speak=(t,l)=>{if(G.dead)return Promise.resolve();try{const p=G.api.speak&&G.api.speak(t,l||'en');return p&&p.then?p:null}catch(e){return null}};
  G.sayHe=he=>{try{G.api.sayHe&&G.api.sayHe(he)}catch(e){}};
  G.sfx=n=>{if(G.dead)return;try{G.api.SFX&&G.api.SFX[n]&&G.api.SFX[n]()}catch(e){}};
  G.confetti=n=>{try{G.api.confetti&&G.api.confetti(n)}catch(e){}};
  G.award=()=>{try{G.api.award&&G.api.award()}catch(e){}};
  G.img=n=>{try{return G.api.img?G.api.img(n):null}catch(e){return null}};
  // the device safe-area insets in game space (the host keeps them in --sl/--sr/--st/--sb)
  G.insets=()=>{const p=h('div','',G.root);p.style.cssText='position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;padding:var(--st,0px) var(--sr,0px) var(--sb,0px) var(--sl,0px)';
    const cs=getComputedStyle(p),o={l:parseFloat(cs.paddingLeft)||0,r:parseFloat(cs.paddingRight)||0,t:parseFloat(cs.paddingTop)||0,b:parseFloat(cs.paddingBottom)||0};p.remove();return o};
  /* The host keeps a column of round buttons on each side, at the top: left (home, help, back) down to about
     y=196, right (stickers, music) down to about y=140. Games keep their controls out of those corners. */
  G.zones=()=>{const s=G.insets(),W=G.W(),H=G.H();return {s,W,H,L:s.l+74,R:W-s.r-74,LY:s.t+198,RY:s.t+142}};
  // re-layout on size change (rAF-batched)
  G.onResize=null; let rq=0,lw=0,lh=0;
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>{if(rq||G.dead)return;rq=requestAnimationFrame(()=>{rq=0;const w=G.W(),hh=G.H();if(w===lw&&hh===lh)return;lw=w;lh=hh;G.onResize&&G.onResize()})});ro.observe(G.root);G._end.push(()=>{ro.disconnect();cancelAnimationFrame(rq)})}
  else G.on(window,'resize',()=>G.onResize&&G.onResize());
  G.end=fn=>G._end.push(fn);
  // replay a CSS animation class on an element, and take it off again afterwards
  G.anim=(e,cls,ms=900)=>{if(!e)return;e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);clearTimeout(e['_rg'+cls]);e['_rg'+cls]=G.to(()=>e.classList.remove(cls),ms)};
  G.destroy=()=>{ if(G.dead) return; G.dead=true;
    G._t.forEach(clearTimeout);G._t.clear();G._i.forEach(clearInterval);G._i.clear();G._r.forEach(r=>cancelAnimationFrame(r.id));G._r.clear();
    G._off.forEach(f=>{try{f()}catch(e){}});G._off=[];
    G._end.forEach(f=>{try{f()}catch(e){console.warn(e)}});G._end=[];
    if(G._bus){const b=G._bus,s=G._send;try{b.gain.cancelScheduledValues(AC.currentTime);b.gain.setTargetAtTime(0,AC.currentTime,.03)}catch(e){}
      setTimeout(()=>{try{b.disconnect();s&&s.disconnect()}catch(e){}},250); G._bus=null}
    try{G.root.remove()}catch(e){} };
  return G;
}

/* character cut-out from the host (photo of the toy) with a drawn fallback */
function charPic(G,name,fallbackSvg,cls,parent){
  const box=h('div','rg-char '+(cls||''),parent);
  const url=G.img(name);
  const fb=()=>{box.innerHTML='';svg(fallbackSvg,'rg-fill',box);box.classList.add('drawn')};
  if(url){const im=h('img','rg-fill',box);im.alt='';im.draggable=false;im.onerror=fb;im.src=url} else fb();
  return box;
}

/* sparkle burst made of little drawn stars (DOM, in local px of `parent`) */
function sparkles(G,parent,x,y,n=10,cols,spread=60){
  cols=cols||['#ffe27a','#ff9ad5','#b9a6ff','#8fe3ff','#ffffff'];
  const b=h('div','rg-burst',parent); b.style.left=x+'px'; b.style.top=y+'px';
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rnd(-.3,.3),d=spread*rnd(.55,1.1),s=rnd(10,20);
    const st=h('i','',b,`<svg viewBox="-10 -10 20 20" width="${s}" height="${s}"><path d="M0-10Q1.6-1.6 10 0Q1.6 1.6 0 10Q-1.6 1.6-10 0Q-1.6-1.6 0-10Z" fill="${pick(cols)}" stroke="#fff" stroke-width="1"/></svg>`);
    st.style.setProperty('--dx',Math.cos(a)*d+'px');st.style.setProperty('--dy',Math.sin(a)*d+'px');st.style.animationDelay=rnd(0,.08)+'s'}
  G.to(()=>b.remove(),1000);
}

/* ================= icons for buttons (drawn, no reading needed) ================= */
const ICON={
  replay:`<svg viewBox="0 0 48 48"><path d="M24 9a15 15 0 1 1-14.2 10.2" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M6 8l4.5 13 12-6z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`,
  next:`<svg viewBox="0 0 48 48"><path d="M17 9l17 15-17 15" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  back:`<svg viewBox="0 0 48 48"><path d="M31 9L14 24l17 15" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check:`<svg viewBox="0 0 48 48"><path d="M10 25l9 9 19-21" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  speaker:`<svg viewBox="0 0 48 48"><path d="M8 19h8l10-8v26l-10-8H8z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M32 17q5 7 0 14M37 12q9 12 0 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  flag:`<svg viewBox="0 0 44 32"><rect x="1" y="1" width="42" height="30" rx="5" fill="#fff" stroke="#d7dff0" stroke-width="2"/><rect x="1" y="5" width="42" height="4" fill="#2563eb"/><rect x="1" y="23" width="42" height="4" fill="#2563eb"/><path d="M22 9.6l5.1 8.9H16.9zM22 22.4l-5.1-8.9h10.2z" fill="none" stroke="#2563eb" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  star:`<svg viewBox="-12 -12 24 24"><path d="M0-10.5L3 -3.4 10.6-3.2 4.6 1.6 6.6 9.2 0 4.9-6.6 9.2-4.6 1.6-10.6-3.2-3-3.4Z" fill="#fff" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  undo:`<svg viewBox="0 0 48 48"><path d="M17 15h13a10 10 0 0 1 0 20H18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M19 5L7 15l12 10z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`,
  page:`<svg viewBox="0 0 48 48"><path d="M12 6h17l9 9v27H12z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M29 6v9h9" fill="none" stroke="#c9b6ee" stroke-width="3" stroke-linejoin="round"/><path d="M24 22v13M17.5 28.5h13" stroke="#c9b6ee" stroke-width="4" stroke-linecap="round"/></svg>`,
};
function btn(G,parent,icon,cls,fn,label){
  const b=h('button','rg-btn '+(cls||''),parent,icon); b.type='button'; if(label) b.setAttribute('aria-label',label);
  G.tap(b,e=>{b.classList.remove('rg-press');void b.offsetWidth;b.classList.add('rg-press');fn(e)}); return b;
}

CSS.push(`
.rg-root{position:absolute;inset:0;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;
  font-family:"Fredoka","Baloo 2","Comic Sans MS","Segoe UI Rounded",system-ui,sans-serif;color:#4b2f6b;contain:strict}
.rg-root *{box-sizing:border-box}
.rg-root svg{display:block;overflow:visible}
.rg-root img{-webkit-user-drag:none;user-select:none}
.rg-fill{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;max-width:none}
.rg-abs{position:absolute}
.rg-char{position:absolute;pointer-events:none}
.rg-char img{filter:drop-shadow(0 4px 3px rgba(80,40,110,.25))}
.rg-btn{position:absolute;border:0;padding:0;margin:0;cursor:pointer;border-radius:50%;width:64px;height:64px;display:grid;place-items:center;
  background:radial-gradient(circle at 35% 28%,#fff9 0,#fff0 38%),linear-gradient(160deg,var(--c1,#c4a6ff),var(--c2,#9b7cf0));
  box-shadow:0 5px 0 var(--c3,#7b5bd0),0 0 0 4px #fff,0 9px 14px rgba(80,40,120,.28);transition:transform .12s;touch-action:none;outline:none}
.rg-btn svg{width:58%;height:58%;filter:drop-shadow(0 2px 0 rgba(0,0,0,.12))}
.rg-btn.rg-press{animation:rgPress .3s ease-out}
.rg-btn.pink{--c1:#ffb3d6;--c2:#f47bb6;--c3:#d4589a}
.rg-btn.mint{--c1:#9eedc8;--c2:#4fcf98;--c3:#2fa878}
.rg-btn.sky{--c1:#a9dcff;--c2:#62afef;--c3:#3f8bd0}
.rg-btn.sun{--c1:#ffe48a;--c2:#ffc23d;--c3:#e09a12}
.rg-btn.white{background:radial-gradient(circle at 35% 28%,#fff 0,#fff 40%,#f2ecff 100%);--c3:#d9cdf5}
@keyframes rgPress{0%{transform:scale(1)}35%{transform:scale(.86)}70%{transform:scale(1.07)}100%{transform:scale(1)}}
.rg-pulse{animation:rgPulse 1.3s ease-in-out infinite}
@keyframes rgPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
.rg-pop{animation:rgPop .5s cubic-bezier(.3,1.6,.6,1) both}
@keyframes rgPop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
.rg-burst{position:absolute;width:0;height:0;pointer-events:none;z-index:50}
.rg-burst i{position:absolute;left:0;top:0;transform:translate(-50%,-50%) scale(0);animation:rgBurst .8s ease-out forwards}
@keyframes rgBurst{25%{transform:translate(calc(-50% + var(--dx)*.55),calc(-50% + var(--dy)*.55)) scale(1.2) rotate(30deg);opacity:1}
  100%{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.2) rotate(120deg);opacity:0}}
.rg-wig{animation:rgWig .7s ease-in-out}
@keyframes rgWig{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg)}40%{transform:rotate(7deg)}60%{transform:rotate(-5deg)}80%{transform:rotate(3deg)}}
`);
function injectCSS(){ if(document.getElementById('rg-style')) return; const s=document.createElement('style'); s.id='rg-style'; s.className='rg-style'; s.textContent=CSS.join('\n'); document.head.appendChild(s) }

/* =====================================================================================
   1. CARLITA'S PLAY ROOM - tic-tac-toe ("איקס עיגול")
   Carmi is X (pink), Carlita the car is O (blue). Carlita plays an easy, sometimes silly game.
   ===================================================================================== */
const KITTEN_SVG=(P)=>`<svg viewBox="-60 -60 120 120"><defs>
 <radialGradient id="${P}kh" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#ffeef6"/><stop offset="1" stop-color="#ffd3e6"/></radialGradient></defs>
 <path d="M-40-14L-44-52-12-36ZM40-14L44-52 12-36Z" fill="url(#${P}kh)" stroke="#d77aa6" stroke-width="4" stroke-linejoin="round"/>
 <path d="M-35-22L-38-42-20-33ZM35-22L38-42 20-33Z" fill="#ffaccd"/>
 <ellipse cx="0" cy="2" rx="46" ry="40" fill="url(#${P}kh)" stroke="#d77aa6" stroke-width="4"/>
 <ellipse cx="-17" cy="0" rx="6.5" ry="8.5" fill="#4b2f6b"/><ellipse cx="17" cy="0" rx="6.5" ry="8.5" fill="#4b2f6b"/>
 <circle cx="-15" cy="-3.5" r="2.6" fill="#fff"/><circle cx="19" cy="-3.5" r="2.6" fill="#fff"/>
 <ellipse cx="-29" cy="14" rx="8" ry="5" fill="#ff9cc6" opacity=".55"/><ellipse cx="29" cy="14" rx="8" ry="5" fill="#ff9cc6" opacity=".55"/>
 <path d="M-4 10h8l-4 4.5z" fill="#ff7fb0" stroke="#ff7fb0" stroke-width="2" stroke-linejoin="round"/>
 <path d="M0 14.5q-4 7-10 3M0 14.5q4 7 10 3" fill="none" stroke="#4b2f6b" stroke-width="2.6" stroke-linecap="round"/>
 <path d="M-36 8l-16-3M-36 13l-15 3M36 8l16-3M36 13l15 3" stroke="#d77aa6" stroke-width="2" stroke-linecap="round"/>
 <path d="M14-40q8-8 15 0q-7 9-15 0z" fill="#ff7fb0" stroke="#d4589a" stroke-width="2"/><circle cx="14" cy="-40" r="4" fill="#ff9cc6" stroke="#d4589a" stroke-width="2"/></svg>`;
const CAR_SVG=(P)=>`<svg viewBox="0 0 170 120"><defs>
 <linearGradient id="${P}cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b8ff"/><stop offset="1" stop-color="#9b6fe0"/></linearGradient>
 <linearGradient id="${P}cw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9fbff"/><stop offset="1" stop-color="#9fdcf5"/></linearGradient></defs>
 <ellipse cx="85" cy="108" rx="70" ry="8" fill="#5a3a8a" opacity=".18"/>
 <path d="M50 52L54 30Q57 22 66 22h40q9 0 13 8l12 22z" fill="url(#${P}cw)" stroke="#6a45b0" stroke-width="4" stroke-linejoin="round"/>
 <path d="M58 26l-5-15 14 9zM112 26l5-15-14 9z" fill="#c9a6ff" stroke="#6a45b0" stroke-width="3.5" stroke-linejoin="round"/>
 <path d="M14 82q-2-30 30-30h86q30 0 28 30v6q0 8-8 8H22q-8 0-8-8z" fill="url(#${P}cb)" stroke="#6a45b0" stroke-width="4"/>
 <path d="M28 60q6-4 20-4" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
 <ellipse cx="74" cy="40" rx="5" ry="6.5" fill="#3a2560"/><ellipse cx="97" cy="40" rx="5" ry="6.5" fill="#3a2560"/>
 <circle cx="75.6" cy="37.6" r="1.9" fill="#fff"/><circle cx="98.6" cy="37.6" r="1.9" fill="#fff"/>
 <path d="M79 47q6.5 5 13 0" fill="none" stroke="#3a2560" stroke-width="2.6" stroke-linecap="round"/>
 <circle cx="156" cy="70" r="6" fill="#fff59a" stroke="#6a45b0" stroke-width="3"/><circle cx="16" cy="70" r="5" fill="#ff9ab8" stroke="#6a45b0" stroke-width="3"/>
 <g stroke="#3a2560" stroke-width="3"><circle cx="46" cy="94" r="17" fill="#4b3570"/><circle cx="126" cy="94" r="17" fill="#4b3570"/></g>
 <circle cx="46" cy="94" r="7" fill="#e7d9ff"/><circle cx="126" cy="94" r="7" fill="#e7d9ff"/>
 <path d="M160 64q14-14 4-30" fill="none" stroke="#6a45b0" stroke-width="5" stroke-linecap="round"/></svg>`;

function pieceX(P,cx,cy,anim){
  const a=`M${cx-27} ${cy-27}Q${cx+2} ${cy-2} ${cx+27} ${cy+27}`, b=`M${cx+27} ${cy-27}Q${cx-2} ${cy+2} ${cx-27} ${cy+27}`;
  const hiA=`M${cx-22} ${cy-25}Q${cx-10} ${cy-14} ${cx-2} ${cy-6}`, hiB=`M${cx+22} ${cy-25}Q${cx+14} ${cy-19} ${cx+9} ${cy-13}`;
  const d=(p,cls,extra)=>`<path d="${p}" pathLength="1" class="${anim?cls:''}" ${extra}/>`;
  return `<g class="rg-piece">
   ${d(a,'rg-d1','stroke="#7a2d5c" stroke-opacity=".18" stroke-width="25" transform="translate(0 4)"')}${d(b,'rg-d2','stroke="#7a2d5c" stroke-opacity=".18" stroke-width="25" transform="translate(0 4)"')}
   ${d(a,'rg-d1','stroke="#d24a8e" stroke-width="25"')}${d(b,'rg-d2','stroke="#d24a8e" stroke-width="25"')}
   ${d(a,'rg-d1',`stroke="url(#${P}gx)" stroke-width="17"`)}${d(b,'rg-d2',`stroke="url(#${P}gx)" stroke-width="17"`)}
   ${d(hiA,'rg-d1','stroke="#fff" stroke-opacity=".75" stroke-width="5"')}${d(hiB,'rg-d2','stroke="#fff" stroke-opacity=".75" stroke-width="5"')}</g>`;
}
function pieceO(P,cx,cy,anim){
  const r=27, c=`M${cx} ${cy-r}A${r} ${r} 0 1 1 ${cx-.01} ${cy-r}`, hi=`M${cx-19} ${cy-17}A${r-2} ${r-2} 0 0 1 ${cx-3} ${cy-25}`;
  const d=(p,extra)=>`<path d="${p}" pathLength="1" class="${anim?'rg-d1':''}" ${extra}/>`;
  return `<g class="rg-piece">${d(c,'stroke="#24306e" stroke-opacity=".16" stroke-width="25" transform="translate(0 4)"')}
   ${d(c,'stroke="#5566cf" stroke-width="25"')}${d(c,`stroke="url(#${P}go)" stroke-width="17"`)}${d(hi,'stroke="#fff" stroke-opacity=".8" stroke-width="5"')}</g>`;
}

function tictactoe(el,api){
  const G=Ctx(el,api,'ttt'), P=uid();
  const root=G.root;
  // ---- background: a soft play room with bunting and a race-track rug
  const flags=[];{const cols=['#ff9ccb','#ffe27a','#8fe0c0','#c3a6ff','#8fcdfa'];
    for(let i=0;i<17;i++){const x=i*62+8,y=44+Math.sin(i/16*Math.PI)*34;const c=cols[i%5];
      flags.push(`<path d="M${x} ${y}l46 ${3+Math.cos(i/16*Math.PI)*-8}L${x+22} ${y+52}z" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M${x+8} ${y+6}l14 1-6 18z" fill="#fff" opacity=".45"/>`)}}
  svg(`<svg class="rg-fill" viewBox="0 0 1000 460" preserveAspectRatio="xMidYMid slice"><defs>
    <linearGradient id="${P}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde8f4"/><stop offset=".7" stop-color="#f1e6ff"/><stop offset="1" stop-color="#e8defc"/></linearGradient>
    <pattern id="${P}dots" width="46" height="46" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="4" fill="#fff" opacity=".7"/><circle cx="33" cy="33" r="3" fill="#fff" opacity=".5"/></pattern>
    <linearGradient id="${P}floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdcc0"/><stop offset="1" stop-color="#f7c3a4"/></linearGradient>
    <radialGradient id="${P}glow" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="1000" height="460" fill="url(#${P}wall)"/><rect width="1000" height="380" fill="url(#${P}dots)"/>
    <rect y="372" width="1000" height="88" fill="url(#${P}floor)"/><path d="M0 372h1000" stroke="#fff" stroke-width="6" opacity=".8"/>
    <g opacity=".75"><ellipse cx="500" cy="430" rx="430" ry="44" fill="#c9b8e8"/><ellipse cx="500" cy="430" rx="400" ry="30" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="22 16"/></g>
    <ellipse cx="500" cy="220" rx="420" ry="230" fill="url(#${P}glow)"/>
    <path d="M0 40Q500 112 1000 40" fill="none" stroke="#b58fd6" stroke-width="3"/>${flags.join('')}
    <g fill="#fff" opacity=".9"><path d="M80 170l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M930 150l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M110 300l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M900 290l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>
  </svg>`,'rg-fill rg-bg',root);

  // ---- the board
  const boardBox=h('div','rg-tb',root);
  const cells=[0,1,2,3,4,5,6,7,8].map(i=>[50+(i%3)*100,50+Math.floor(i/3)*100]);
  const gridLine=(x1,y1,x2,y2,bend)=>{const mx=(x1+x2)/2+(y1===y2?0:bend),my=(y1+y2)/2+(y1===y2?bend:0);const d=`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`;
    return `<path d="${d}" stroke="#8a64c9" stroke-opacity=".22" stroke-width="13" transform="translate(0 3)"/><path d="${d}" stroke="url(#${P}gl)" stroke-width="11"/><path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="3" transform="translate(-2 -2)"/>`};
  const bsvg=svg(`<svg class="rg-fill" viewBox="-8 -8 316 316"><defs>
    <linearGradient id="${P}bd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#ffeaf4"/></linearGradient>
    <linearGradient id="${P}gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6c2ff"/><stop offset="1" stop-color="#a98ae8"/></linearGradient>
    <linearGradient id="${P}gx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb8d9"/><stop offset="1" stop-color="#f06aa8"/></linearGradient>
    <linearGradient id="${P}go" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9cdff"/><stop offset="1" stop-color="#7b8ff0"/></linearGradient>
    <linearGradient id="${P}gw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe680"/><stop offset=".5" stop-color="#ffc94a"/><stop offset="1" stop-color="#ffe680"/></linearGradient>
    <filter id="${P}blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
    <rect x="-2" y="4" width="304" height="304" rx="40" fill="#b28ad6" opacity=".25"/>
    <rect x="-2" y="-2" width="304" height="304" rx="40" fill="url(#${P}bd)" stroke="#fff" stroke-width="6"/>
    <rect x="4" y="4" width="292" height="292" rx="34" fill="none" stroke="#f3c8e0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
    <g fill="none" stroke-linecap="round">${gridLine(100,22,100,278,3)}${gridLine(200,22,200,278,-3)}${gridLine(22,100,278,100,-3)}${gridLine(22,200,278,200,3)}</g>
    <g class="rg-hl"></g><g class="rg-pcs" fill="none" stroke-linecap="round" stroke-linejoin="round"></g><g class="rg-win" fill="none" stroke-linecap="round"></g><g class="rg-num"></g>
    <g class="rg-cells">${cells.map((c,i)=>`<rect data-i="${i}" x="${c[0]-49}" y="${c[1]-49}" width="98" height="98" rx="18" fill="#fff" fill-opacity="0"/>`).join('')}</g>
  </svg>`,'',boardBox);
  const gP=bsvg.querySelector('.rg-pcs'), gWin=bsvg.querySelector('.rg-win'), gNum=bsvg.querySelector('.rg-num'), gHl=bsvg.querySelector('.rg-hl');
  const veil=h('div','rg-tveil',boardBox);
  const againB=btn(G,boardBox,ICON.replay,'pink rg-tagain',()=>newGame(true),'Play again');

  // ---- the players
  const mkSide=(cls)=>{const s=h('div','rg-tside '+cls,root);const badge=h('div','rg-tbadge',s);const tok=h('div','rg-ttok',s);const stars=h('div','rg-tstars',s);return {s,badge,tok,stars}};
  const me=mkSide('me'), her=mkSide('her');
  svg(KITTEN_SVG(P+'k'),'rg-fill rg-kit',me.badge);
  const car=charPic(G,'carlita',CAR_SVG(P+'c'),'rg-car',her.badge);
  me.tok.innerHTML=`<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round">${pieceX(P,50,50,false)}</svg>`;
  her.tok.innerHTML=`<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round">${pieceO(P,50,50,false)}</svg>`;
  G.tap(me.badge,()=>{G.say('You are X!','את האיקס!');G.anim(me.badge,'rg-wig',750)});
  G.tap(her.badge,()=>{FX.honk(G);G.say('Beep beep! I am Carlita!','ביפ ביפ! אני קרליטה, אני העיגול!');G.anim(her.badge,'rg-drive',950)});

  // ---- layout (adapts to any stage size)
  function layout(){
    const z=G.zones(),W=z.W,H=z.H;
    const availW=z.R-z.L, side=clamp(availW*.18,86,160);
    let B=Math.min(H-z.s.t-z.s.b-26, availW-2*side-24); B=Math.max(170,B);
    const bx=(W-B)/2, by=(H-B)/2+2;
    Object.assign(boardBox.style,{left:bx+'px',top:by+'px',width:B+'px',height:B+'px'});
    const P2=clamp(Math.min(bx-z.L-16,H*.34),66,150);
    const place=(o,cx)=>{Object.assign(o.s.style,{left:(cx-P2/2)+'px',top:(H/2-P2*.72)+'px',width:P2+'px',height:P2*1.6+'px'});o.s.style.setProperty('--p',P2+'px')};
    place(me,(z.L+bx)/2); place(her,(bx+B+z.R)/2);
    againB.style.width=againB.style.height=Math.max(70,B*.3)+'px';
  }
  layout(); G.onResize=layout;

  // ---- game state
  let board, turn, busy, over, myWins=0, herWins=0, games=0, herWonLast=false, round=0;
  const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const lineOf=(b,s)=>LINES.find(l=>l.every(i=>b[i]===s));
  const finishing=(b,s)=>{const r=[];for(let i=0;i<9;i++){if(b[i])continue;const c=b.slice();c[i]=s;if(lineOf(c,s))r.push(i)}return r};
  function setTurn(t){turn=t;me.s.classList.toggle('on',t==='X');her.s.classList.toggle('on',t==='O')}
  function drawStars(o,n){o.stars.innerHTML='';for(let i=0;i<Math.min(n,5);i++){const s=h('i','',o.stars,ICON.star);if(i===n-1)s.classList.add('rg-pop')}}
  function place(i,s){
    board[i]=s; const [cx,cy]=cells[i];
    const g=svg(`<svg>${s==='X'?pieceX(P,cx,cy,true):pieceO(P,cx,cy,true)}</svg>`).firstElementChild;
    g.style.transformOrigin=cx+'px '+cy+'px'; gP.appendChild(g);
  }
  function newGame(again){
    if(busy&&again) return;
    round++; const r=round; busy=true; again&&G.sfx('tap');
    veil.classList.remove('on'); againB.classList.remove('on'); boardBox.classList.remove('done'); gWin.innerHTML=''; gNum.innerHTML=''; gHl.innerHTML='';
    [...gP.children].forEach(c=>c.classList.add('rg-out'));
    G.to(()=>{ if(r!==round) return; gP.innerHTML=''; board=Array(9).fill(null); over=false; busy=false; setTurn('X');
      if(again) G.say("Let's play again! Your turn!",'בואי נשחק שוב! תורך!');
      else G.say("Tic-tac-toe! You are X. Your turn!",'איקס עיגול! את האיקס, וקרליטה העיגול. שלוש בשורה מנצחים! תורך!');
    },again?320:10);
  }
  function tapCell(i){
    if(busy||over||turn!=='X') return;
    if(board[i]){G.sfx('oops');return}
    place(i,'X'); G.sfx('pop'); FX.chime(G,[79,84],.06,.07);
    if(check()) return;
    setTurn('O'); busy=true;
    const r=round;
    G.to(()=>{ if(r!==round) return; G.say(pick(['My turn!','My turn!','Hmm... my turn!']),'התור של קרליטה!'); G.anim(her.badge,'rg-drive',950) },380);
    G.to(()=>{ if(r!==round) return; if(Math.random()<.35) FX.honk(G); place(ai(),'O'); G.sfx('tap');
      if(check()) return; busy=false; setTurn('X'); G.to(()=>{if(r===round&&turn==='X'&&!over) G.say('Your turn!','תורך!')},250) },1500+Math.random()*500);
  }
  bsvg.querySelectorAll('.rg-cells rect').forEach(rc=>G.tap(rc,()=>tapCell(+rc.dataset.i)));
  // Carlita: an easy friend. Sometimes she sees her win, sometimes she blocks, often she just drives anywhere.
  function ai(){
    const empty=board.map((v,i)=>v?-1:i).filter(i=>i>=0);
    const win=finishing(board,'O'), block=finishing(board,'X');
    const pWin=herWonLast?0:(myWins>herWins+1?.55:.3), pBlock=myWins>herWins+2?.5:.25;
    if(win.length&&Math.random()<pWin) return pick(win);
    if(block.length&&Math.random()<pBlock) return pick(block);
    let pool=empty.filter(i=>!win.includes(i)); if(!pool.length) pool=empty;
    if(!board[4]&&pool.includes(4)&&Math.random()<.3) return 4;
    return pick(pool);
  }
  function check(){
    const lx=lineOf(board,'X'), lo=lineOf(board,'O');
    if(lx||lo){ over=true; busy=true; games++; const iWon=!!lx; win(lx||lo,iWon); return true }
    if(board.every(Boolean)){ over=true; busy=true; games++; herWonLast=false;
      setTurn(null); G.to(()=>{G.say("It's a tie!",'תיקו! אף אחד לא ניצח.');G.sfx('ding');G.anim(me.badge,'rg-wig',750);G.anim(her.badge,'rg-wig',750)},450);
      G.to(showAgain,2000); return true }
    return false;
  }
  function win(line,iWon){
    setTurn(null); herWonLast=!iWon;
    const [a,,c]=line.map(i=>cells[i]); const dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
    const x1=a[0]-ux*34,y1=a[1]-uy*34,x2=c[0]+ux*34,y2=c[1]+uy*34;
    G.to(()=>{
      if(iWon) G.say('One, two, three in a row! You win!','אחת, שתיים, שלוש בשורה! ניצחת!');
      else G.say('One, two, three in a row! I win! Good game!','אחת, שתיים, שלוש בשורה! קרליטה ניצחה. משחק יפה!');
      line.forEach((i,k)=>G.to(()=>{ const [cx,cy]=cells[i];
        gHl.insertAdjacentHTML('beforeend',`<rect class="rg-pop" x="${cx-44}" y="${cy-44}" width="88" height="88" rx="22" fill="${iWon?'#fff1a8':'#dfe6ff'}" style="transform-origin:${cx}px ${cy}px"/>`);
        const ny=cy-40;
        gNum.insertAdjacentHTML('beforeend',`<g class="rg-pop" style="transform-origin:${cx+30}px ${ny}px"><circle cx="${cx+30}" cy="${ny}" r="17" fill="#fff" stroke="${iWon?'#f06aa8':'#7b8ff0'}" stroke-width="4"/><text x="${cx+30}" y="${ny+7.5}" text-anchor="middle" font-size="22" font-weight="700" fill="#4b2f6b" font-family="Fredoka,system-ui,sans-serif">${k+1}</text></g>`);
        FX.chime(G,[72+k*4,79+k*4],.05,.09);
      },700+k*560));
      G.to(()=>{
        gWin.innerHTML=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${iWon?'#fff3a0':'#e3e9ff'}" stroke-width="30" filter="url(#${P}blur)" opacity=".9"/>
          <path class="rg-wl" pathLength="1" d="M${x1} ${y1}L${x2} ${y2}" stroke="${iWon?'#e8a21a':'#4f5fc8'}" stroke-width="18"/>
          <path class="rg-wl" pathLength="1" d="M${x1} ${y1}L${x2} ${y2}" stroke="${iWon?`url(#${P}gw)`:'#8ea2ff'}" stroke-width="12"/>
          <path class="rg-wl" pathLength="1" d="M${x1} ${y1}L${x2} ${y2}" stroke="#fff" stroke-opacity=".7" stroke-width="3" transform="translate(-1.5 -2.5)"/>`;
        G.sfx(iWon?'sparkle':'ding');
        const r=boardBox.clientWidth/316; sparkles(G,boardBox,(x2+8)*r,(y2+8)*r,10); sparkles(G,boardBox,(x1+8)*r,(y1+8)*r,8);
        if(iWon){ myWins++; drawStars(me,myWins); G.confetti(90); boardBox.classList.add('done') } else { herWins++; drawStars(her,herWins); G.anim(her.badge,'rg-drive',950) }
      },700+3*560+100);
    },300);
    G.to(()=>{ if(iWon&&(myWins===1||myWins%3===0)) G.award(); showAgain() },iWon?3900:3600);
  }
  function showAgain(){ veil.classList.add('on'); againB.classList.remove('rg-pop'); void againB.offsetWidth; againB.classList.add('rg-pop','on'); busy=false; }
  G.tap(veil,()=>newGame(true));
  newGame(false);
  return {destroy:G.destroy};
}

CSS.push(`
.rg-ttt .rg-tb{position:absolute;filter:drop-shadow(0 10px 14px rgba(120,70,160,.22))}
.rg-ttt .rg-tb>svg{position:absolute;inset:0;width:100%;height:100%}
.rg-ttt .rg-cells rect{cursor:pointer}
.rg-ttt .rg-piece path{fill:none}
.rg-ttt .rg-d1,.rg-ttt .rg-d2,.rg-ttt .rg-wl{stroke-dasharray:1 1;stroke-dashoffset:1;animation:rgDraw .26s ease-out forwards}
.rg-ttt .rg-d2{animation-delay:.2s}
.rg-ttt .rg-wl{animation-duration:.55s}
@keyframes rgDraw{to{stroke-dashoffset:0}}
.rg-ttt .rg-piece{animation:rgPiece .55s ease-out}
@keyframes rgPiece{0%{transform:scale(.75)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
.rg-ttt .rg-piece.rg-out{transition:transform .3s ease-in,opacity .3s;transform:scale(0) rotate(40deg);opacity:0}
.rg-ttt .rg-hl rect{opacity:.85}
.rg-ttt .rg-tb.done{animation:rgWin .8s ease-in-out 3}
@keyframes rgWin{0%,100%{transform:rotate(0)}30%{transform:rotate(-1.5deg) scale(1.02)}70%{transform:rotate(1.5deg) scale(1.02)}}
.rg-ttt .rg-tveil{position:absolute;inset:3%;border-radius:12%;background:rgba(255,255,255,.0);pointer-events:none;transition:background .4s}
.rg-ttt .rg-tveil.on{background:rgba(255,255,255,.22);pointer-events:auto}
.rg-ttt .rg-tagain{left:50%;top:50%;margin:0;transform:translate(-50%,-50%);display:none}
.rg-ttt .rg-tagain.on{display:grid}
.rg-ttt .rg-tagain.rg-pop{animation:rgPopC .5s cubic-bezier(.3,1.6,.6,1) both,rgPulseC 1.4s ease-in-out .6s infinite}
@keyframes rgPopC{from{transform:translate(-50%,-50%) scale(0)}to{transform:translate(-50%,-50%) scale(1)}}
@keyframes rgPulseC{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.1)}}
.rg-ttt .rg-tside{position:absolute;display:flex;flex-direction:column;align-items:center;pointer-events:none}
.rg-ttt .rg-tbadge{position:relative;width:var(--p);height:var(--p);border-radius:50%;pointer-events:auto;cursor:pointer;
  background:radial-gradient(circle at 38% 30%,#fff 0,#fff 30%,#f6ecff 70%,#e9dcff 100%);box-shadow:0 0 0 5px #fff,0 6px 0 5px #e2d2fa,0 12px 18px rgba(110,70,160,.25);transition:transform .25s,box-shadow .25s,filter .25s}
.rg-ttt .me .rg-tbadge{background:radial-gradient(circle at 38% 30%,#fff 0,#fff 30%,#ffeef7 70%,#ffd9ec 100%);box-shadow:0 0 0 5px #fff,0 6px 0 5px #f8cfe3,0 12px 18px rgba(170,70,130,.22)}
.rg-ttt .rg-tbadge>*{position:absolute;inset:12%}
.rg-ttt .rg-tbadge .rg-car{inset:16% 8% 18%}
.rg-ttt .rg-tside:not(.on) .rg-tbadge{filter:saturate(.75) brightness(.97);transform:scale(.9)}
.rg-ttt .rg-tside.on .rg-tbadge{animation:rgBob 1.1s ease-in-out infinite;box-shadow:0 0 0 5px #fff,0 0 0 11px #ffe27a,0 12px 20px rgba(110,70,160,.3)}
@keyframes rgBob{0%,100%{transform:translateY(0) scale(1.04)}50%{transform:translateY(-7px) scale(1.07)}}
.rg-ttt .rg-tbadge.rg-drive{animation:rgDrive .9s ease-in-out}
@keyframes rgDrive{0%,100%{transform:translateX(0) rotate(0)}20%{transform:translateX(-9px) rotate(-6deg)}45%{transform:translateX(9px) rotate(5deg)}70%{transform:translateX(-5px) rotate(-3deg)}}
.rg-ttt .rg-ttok{width:calc(var(--p)*.42);height:calc(var(--p)*.42);margin-top:calc(var(--p)*-.2);margin-left:calc(var(--p)*.62);background:#fff;border-radius:50%;padding:5%;box-shadow:0 3px 8px rgba(90,50,130,.25);position:relative;z-index:2}
.rg-ttt .rg-ttok svg{width:100%;height:100%}
.rg-ttt .rg-tstars{display:flex;gap:2px;margin-top:4px;height:calc(var(--p)*.24)}
.rg-ttt .rg-tstars i{width:calc(var(--p)*.22);height:calc(var(--p)*.22);display:block}
.rg-ttt .rg-tstars svg{width:100%;height:100%}
.rg-ttt .rg-tstars svg path{fill:#ffd34d;stroke:#e8a21a;stroke-width:1.6}
`);

/* =====================================================================================
   2. MERCAT'S BATHROOM - an underwater world with 8 hidden eggs ("ביצים מוחבאות בכל מקום")
   Background: Leah's painting (SEA_BG). Hiding places are data in the picture's own pixels, so they can be
   re-mapped to another picture: change SEA_BG / SEA_W / SEA_H and the SPOTS list. If the picture cannot load,
   a drawn underwater scene with the same hiding places is used instead.
   ===================================================================================== */
const SEA_BG=IMG+'sea.webp', SEA_W=1672, SEA_H=941;
/* One hiding place:
   x,y   = where the egg's middle sits (picture px)        w = egg width (picture px)
   hit   = [x,y,w,h] the area a tap finds it in             mode = 'peek' (a bit of egg shows) | 'hidden'
   patch = [x,y,w,h] a soft piece of the picture laid OVER the egg (the egg looks "behind" it; it sways when tapped)
   dim   = how dark the egg is while hidden in shadow        en/he = what the place is called            */
const SPOTS=[
 {k:'bigcave', x:1446,y:468,w:96, hit:[1300,315,295,205], mode:'hidden',dim:.55, kind:'cave', en:'A cave',he:'מערה'},
 {k:'cavel',   x:198, y:560,w:74, hit:[112,465,185,135], mode:'hidden',dim:.55, kind:'cave', en:'A cave',he:'מערה'},
 {k:'cavemr',  x:1172,y:566,w:62, hit:[1092,485,175,115], mode:'peek', dim:.62, kind:'cave', en:'A cave',he:'מערה', peek:.5},
 {k:'cavebot', x:806, y:722,w:72, hit:[700,628,212,132], mode:'hidden',dim:.55, kind:'cave', en:'A cave',he:'מערה'},
 {k:'archcave',x:282, y:410,w:58, hit:[205,345,150,95],  mode:'hidden',dim:.6,  kind:'cave', en:'A cave',he:'מערה'},
 {k:'log',     x:508, y:758,w:70, hit:[300,600,305,222], mode:'peek', dim:.7,  kind:'log',  en:'A log',he:'בול עץ', peek:.55},
 {k:'leafbr',  x:1452,y:628,w:86, hit:[1268,585,365,235], mode:'peek', patch:[1300,612,330,205], kind:'leaf', en:'A big leaf',he:'עלה גדול'},
 {k:'leafmid', x:776, y:512,w:72, hit:[688,462,195,150], mode:'peek', patch:[704,500,178,112], kind:'leaf', en:'Leaves',he:'עלים'},
 {k:'weedl',   x:96,  y:668,w:76, hit:[0,585,225,245],   mode:'peek', patch:[0,640,215,195], kind:'weed', en:'Seaweed',he:'אצות'},
 {k:'plant',   x:952, y:612,w:70, hit:[860,548,192,182], mode:'peek', patch:[872,590,168,138], kind:'leaf', en:'A plant',he:'צמח'},
 {k:'wood',    x:1150,y:770,w:70, hit:[1046,700,262,160],mode:'peek', patch:[1056,748,246,104], kind:'wood', en:'Driftwood',he:'עץ ישן מהים'},
];
// the egg colors (Leah's watercolor eggs; red/orange/yellow/green/blue are made from hers)
const EGGS=[
 {c:'red',    en:'A red egg',       he:'ביצה אדומה',       hex:'#f2626e'},
 {c:'orange', en:'An orange egg',   he:'ביצה כתומה',       hex:'#ffa45c'},
 {c:'yellow', en:'A yellow egg',    he:'ביצה צהובה',       hex:'#ffd84d'},
 {c:'green',  en:'A green egg',     he:'ביצה ירוקה',       hex:'#5fcf72'},
 {c:'teal',   en:'A light blue egg',he:'ביצה בצבע תכלת',   hex:'#62d0d6'},
 {c:'blue',   en:'A blue egg',      he:'ביצה כחולה',       hex:'#5b7fe0'},
 {c:'purple', en:'A purple egg',    he:'ביצה סגולה',       hex:'#b18cf0'},
 {c:'pink',   en:'A pink egg',      he:'ביצה ורודה',       hex:'#ff8fb5'},
];
const NUM_EN=['','One egg!','Two eggs!','Three eggs!','Four eggs!','Five eggs!','Six eggs!','Seven eggs!','Eight eggs!'];
const NUM_HE=['','ביצה אחת!','שתי ביצים!','שלוש ביצים!','ארבע ביצים!','חמש ביצים!','שש ביצים!','שבע ביצים!','שמונה ביצים!'];
const EGG_AR=170/134; // egg picture height / width
const MERCAT_SVG=(P)=>`<svg viewBox="0 0 160 150"><defs>
 <radialGradient id="${P}mh" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e8fffb"/><stop offset="1" stop-color="#8fe3d8"/></radialGradient>
 <linearGradient id="${P}mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c7a4ff"/><stop offset="1" stop-color="#8a62d8"/></linearGradient></defs>
 <path d="M70 100q30 10 50 30q14 6 22-6q-10-2-14-12q12-4 12-16q-12 2-20 10q-16-18-46-22z" fill="url(#${P}mt)" stroke="#6a45b0" stroke-width="3.5" stroke-linejoin="round"/>
 <ellipse cx="62" cy="104" rx="26" ry="20" fill="url(#${P}mh)" stroke="#3f9e94" stroke-width="3.5"/>
 <path d="M28 50L22 12 52 32ZM104 50L110 12 80 32Z" fill="url(#${P}mh)" stroke="#3f9e94" stroke-width="3.5" stroke-linejoin="round"/>
 <path d="M31 42L28 22 45 33ZM101 42L104 22 87 33Z" fill="#ffb0cf"/>
 <ellipse cx="66" cy="62" rx="44" ry="36" fill="url(#${P}mh)" stroke="#3f9e94" stroke-width="3.5"/>
 <path d="M40 32q26-18 54 0q-10 8-27 6q-16 2-27-6z" fill="#f48ac0" stroke="#c45a92" stroke-width="2.5"/>
 <ellipse cx="50" cy="62" rx="9" ry="11" fill="#2d3a5a"/><ellipse cx="82" cy="62" rx="9" ry="11" fill="#2d3a5a"/>
 <circle cx="53" cy="58" r="3.4" fill="#fff"/><circle cx="85" cy="58" r="3.4" fill="#fff"/>
 <path d="M62 74h8l-4 4z" fill="#ff8fb5"/><path d="M66 78q-4 6-9 2M66 78q4 6 9 2" fill="none" stroke="#2d3a5a" stroke-width="2.2" stroke-linecap="round"/>
 <ellipse cx="38" cy="76" rx="7" ry="4.5" fill="#ff9cc6" opacity=".5"/><ellipse cx="94" cy="76" rx="7" ry="4.5" fill="#ff9cc6" opacity=".5"/></svg>`;
const FISH_SVG=(c1,c2,c3)=>`<svg viewBox="0 0 90 56"><path d="M64 28q14-16 24-18q-5 18 0 36q-10-2-24-18z" fill="${c2}" stroke="${c3}" stroke-width="2.5" stroke-linejoin="round"/>
 <ellipse cx="38" cy="28" rx="30" ry="21" fill="${c1}" stroke="${c3}" stroke-width="2.5"/>
 <path d="M30 9q10-8 22 2" fill="${c2}" stroke="${c3}" stroke-width="2.5"/><path d="M40 30q8 4 10 12q-8-2-10-12z" fill="${c2}" opacity=".9"/>
 <path d="M50 12q4 16 0 32" fill="none" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>
 <circle cx="22" cy="24" r="6" fill="#fff"/><circle cx="21" cy="24.5" r="4" fill="#2d3a5a"/><circle cx="19.6" cy="22.8" r="1.5" fill="#fff"/>
 <path d="M12 34q4 3 8 0" fill="none" stroke="#2d3a5a" stroke-width="2" stroke-linecap="round"/><ellipse cx="28" cy="33" rx="4" ry="2.4" fill="#ff9cc6" opacity=".55"/>
 <ellipse cx="36" cy="16" rx="9" ry="4" fill="#fff" opacity=".35" transform="rotate(-12 36 16)"/></svg>`;
const EGG_SLOT_SVG=`<svg viewBox="0 0 40 52"><path d="M20 3C10 3 3 18 3 31c0 11 8 18 17 18s17-7 17-18C37 18 30 3 20 3z" fill="rgba(255,255,255,.28)" stroke="#fff" stroke-width="2.6" stroke-dasharray="4.5 4" stroke-linecap="round"/></svg>`;

/* a drawn underwater world (used only when the picture can't load): back layer + covers for each hiding place */
function seaDrawn(P){
  const rocks=[],covers={};
  const rockDome=(cx,cy,rx,ry,col)=>`<path d="M${cx-rx} ${cy}Q${cx-rx} ${cy-ry*1.25} ${cx} ${cy-ry*1.3}Q${cx+rx} ${cy-ry*1.25} ${cx+rx} ${cy}Z" fill="${col||`url(#${P}rk)`}" stroke="#8b72c4" stroke-width="5"/>`;
  const cave=(s,f=1)=>{const rx=s.w*1.25*f,ry=s.w*.95*f;return rockDome(s.x,s.y+s.w*.55,rx*1.5,ry*1.25)+`<path d="M${s.x-rx*.62} ${s.y+s.w*.58}Q${s.x} ${s.y-s.w*1.05} ${s.x+rx*.62} ${s.y+s.w*.58}Z" fill="#3c2f6e" opacity=".85"/>`};
  const leaf=(x,y,a,l,col)=>`<path d="M${x} ${y}q${l*.45} ${-l*.18} ${l} 0q${-l*.55} ${l*.22} ${-l} 0z" fill="${col}" stroke="#3f9e6a" stroke-width="4" transform="rotate(${a} ${x} ${y})"/><path d="M${x} ${y}l${l*.9} 0" stroke="#e8fff0" stroke-width="3" opacity=".6" transform="rotate(${a} ${x} ${y})"/>`;
  const weed=(x,y,hh,col)=>`<path d="M${x} ${y}q-30 ${-hh*.3} 4 ${-hh*.55}q30 ${-hh*.25} -6 ${-hh*.45}" fill="none" stroke="${col}" stroke-width="34" stroke-linecap="round"/>`;
  SPOTS.forEach(s=>{const cx=s.x,cy=s.y,w=s.w;
    if(s.kind==='cave') rocks.push(cave(s));
    if(s.kind==='log') covers[s.k]=`<g><path d="M${cx-210} ${cy-40}L${cx+10} ${cy-62}Q${cx+48} ${cy} ${cx+10} ${cy+56}L${cx-210} ${cy+40}Q${cx-240} ${cy} ${cx-210} ${cy-40}z" fill="#c49a6c" stroke="#7d5a3a" stroke-width="6"/><ellipse cx="${cx+12}" cy="${cy-3}" rx="34" ry="58" fill="#8a6440" stroke="#7d5a3a" stroke-width="6"/><ellipse cx="${cx+12}" cy="${cy-3}" rx="22" ry="44" fill="#4a3520"/></g>`;
    if(s.kind==='leaf') covers[s.k]=`<g>${leaf(cx-w*1.3,cy+w*1.35,-38,w*1.9,'#7fe0b0')}${leaf(cx+w*1.3,cy+w*1.35,-142,w*1.9,'#9fe8c4')}${leaf(cx-w*.5,cy+w*1.4,-70,w*1.6,'#8fe6bd')}${leaf(cx+w*.5,cy+w*1.4,-110,w*1.6,'#7ad8ad')}${leaf(cx,cy+w*1.45,-90,w*1.25,'#6fd3a4')}</g>`;
    if(s.kind==='weed') covers[s.k]=`<g>${weed(cx-30,cy+170,330,'#6fcf8f')}${weed(cx+20,cy+180,300,'#4fb879')}${weed(cx+60,cy+170,260,'#8fe0a0')}</g>`;
    if(s.kind==='wood') covers[s.k]=`<g><path d="M${cx-110} ${cy+40}Q${cx} ${cy-20} ${cx+150} ${cy+10}" fill="none" stroke="#9b7550" stroke-width="30" stroke-linecap="round"/><path d="M${cx-60} ${cy+30}Q${cx+20} ${cy+10} ${cx+60} ${cy-50}" fill="none" stroke="#a9825b" stroke-width="20" stroke-linecap="round"/></g>`;
    if(s.kind==='cave') covers[s.k]=`<g><path d="M${s.x-s.w*1.6} ${s.y+s.w*.62}h${s.w*3.2}" stroke="#d9c7ff" stroke-width="18" stroke-linecap="round" opacity=".9"/></g>`;
  });
  const rays=[0,1,2,3,4].map(i=>`<path d="M${520+i*170} -20L${360+i*230} 941H${460+i*230}L${600+i*170} -20Z" fill="#fff" opacity=".08"/>`).join('');
  const back=`<svg class="rg-fill" viewBox="0 0 ${SEA_W} ${SEA_H}" preserveAspectRatio="none"><defs>
    <linearGradient id="${P}wa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe8ec"/><stop offset=".55" stop-color="#5cc9d8"/><stop offset="1" stop-color="#49aec8"/></linearGradient>
    <linearGradient id="${P}sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b8"/><stop offset="1" stop-color="#f3cf93"/></linearGradient>
    <radialGradient id="${P}rk" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#e4d6ff"/><stop offset="1" stop-color="#a98fe0"/></radialGradient></defs>
    <rect width="${SEA_W}" height="${SEA_H}" fill="url(#${P}wa)"/>${rays}
    <path d="M0 520Q300 440 640 500T1200 470T1672 500V941H0z" fill="url(#${P}sa)"/>
    ${rocks.join('')}
    ${[[260,880,26],[620,900,20],[1000,880,30],[1320,905,22],[1560,880,26]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r*1.5}" ry="${r}" fill="#f7b7cf" stroke="#d98fae" stroke-width="4"/>`).join('')}
  </svg>`;
  return {back,covers};
}

function eggs(el,api){
  const G=Ctx(el,api,'eggs'), P=uid(), root=G.root;
  const box=h('div','rg-sea',root);            // the picture, cover-fitted; everything in it is placed in picture %
  const back=h('div','rg-sea-back rg-fill',box);
  const eggL=h('div','rg-sea-eggs rg-fill',box);
  const front=h('div','rg-sea-front rg-fill',box);
  const fx=h('div','rg-sea-fx rg-fill',root);    // bubbles + fish, over the picture
  const fly=h('div','rg-fill rg-sea-fly',root);
  const pct=(v,of)=>(v/of*100)+'%';
  const at=(e,x,y,w,hh)=>{e.style.left=pct(x,SEA_W);e.style.top=pct(y,SEA_H);if(w!=null)e.style.width=pct(w,SEA_W);if(hh!=null)e.style.height=pct(hh,SEA_H)};
  let drawn=null, imgOK=true;
  // background picture (falls back to the drawn sea)
  const bg=h('img','rg-fill',back); bg.alt=''; bg.draggable=false;
  bg.onerror=()=>{ imgOK=false; bg.remove(); drawn=seaDrawn(P); svg(drawn.back,'rg-fill',back); spots.forEach(buildCover) };
  bg.src=SEA_BG;

  // ---- the egg tray (8 outlines) and MerCat
  const tray=h('div','rg-tray',root), slots=[];
  for(let i=0;i<8;i++){const s=h('div','rg-slot',tray,EGG_SLOT_SVG);h('b','',s,String(i+1));slots.push(s)}
  const mer=charPic(G,'mercat',MERCAT_SVG(P+'m'),'rg-mer',root); mer.style.pointerEvents='auto';
  G.tap(mer,()=>{G.say('MerCat!','מרקאט!');G.anim(mer,'rg-merspin',1000);FX.bubble(G)});
  const againB=btn(G,root,ICON.replay,'pink rg-sea-again',()=>start(true),'Play again');

  // ---- layout: cover-fit the picture; tray at the top between the host's corner buttons
  function layout(){
    const z=G.zones(),W=z.W,H=z.H, s=Math.max(W/SEA_W,H/SEA_H), bw=SEA_W*s, bh=SEA_H*s;
    Object.assign(box.style,{width:bw+'px',height:bh+'px',left:(W-bw)/2+'px',top:(H-bh)/2+'px'});
    box.style.setProperty('--s',s);
    const slot=clamp(Math.min((z.R-z.L-40)/8-6,H*.12),26,44);
    tray.style.setProperty('--sw',slot+'px'); tray.style.top=(z.s.t+106)+'px'; // below the host's speech bubble (up to 2 lines)
    const ms=clamp(H*.27,80,124); Object.assign(mer.style,{width:ms+'px',height:ms+'px',left:(z.L+2)+'px',top:(z.s.t+6)+'px'});
    againB.style.width=againB.style.height=clamp(H*.24,72,100)+'px';
  }
  layout(); G.onResize=layout;

  // ---- hiding places
  let spots=[], found=0, busy=false, lastAct=Date.now(), finished=false, hints=0, round=0;
  function buildCover(sp){
    if(!sp.cover) return;
    sp.cover.innerHTML=''; sp.cover.classList.remove('patch'); sp.cover.style.backgroundImage='none';
    if(drawn&&drawn.covers[sp.k]) svg(`<svg viewBox="0 0 ${SEA_W} ${SEA_H}" preserveAspectRatio="none" style="position:absolute;left:${-sp.cx/sp.cw*100}%;top:${-sp.cy/sp.ch*100}%;width:${SEA_W/sp.cw*100}%;height:${SEA_H/sp.ch*100}%">${drawn.covers[sp.k]}</svg>`,'',sp.cover);
  }
  function start(again){
    round++; const r=round; G.sfx('tap');
    again&&FX.whoosh(G);
    eggL.innerHTML=''; front.innerHTML=''; fly.innerHTML=''; slots.forEach(s=>{s.classList.remove('got');const i=s.querySelector('img');i&&i.remove()});
    root.classList.remove('rg-done'); again&&againOff(); mer.classList.remove('rg-mercheer');
    found=0; finished=false; busy=false; hints=0; lastAct=Date.now();
    const chosen=shuffle(SPOTS).slice(0,8), cols=shuffle(EGGS);
    spots=chosen.map((d,i)=>{
      const sp={...d,egg:cols[i],got:false};
      const ew=d.w, eh=ew*EGG_AR;
      // the egg (in picture %)
      const e=h('div','rg-egg '+(d.mode==='hidden'?'hid':'peek'),eggL); at(e,d.x-ew/2,d.y-eh/2,ew,eh);
      const im=h('img','',e); im.src=IMG+'egg-'+sp.egg.c+'.png'; im.alt=''; im.draggable=false;
      if(d.dim) e.style.setProperty('--dim',d.dim);
      if(d.peek) e.style.setProperty('--peek',(d.peek*100)+'%');
      sp.e=e;
      // a soft piece of the picture over it (the "behind the leaf" look; it sways when tapped)
      const pr=d.patch||[d.hit[0]+d.hit[2]*.15,d.hit[1]+d.hit[3]*.15,d.hit[2]*.7,d.hit[3]*.7];
      const c=h('div','rg-cover k-'+d.kind+(d.patch?' patch':''),front); at(c,pr[0],pr[1],pr[2],pr[3]);
      sp.cx=pr[0];sp.cy=pr[1];sp.cw=pr[2];sp.ch=pr[3];
      if(d.patch&&imgOK){ c.style.backgroundImage=`url(${SEA_BG})`; c.style.backgroundSize=`${SEA_W/pr[2]*100}% ${SEA_H/pr[3]*100}%`;
        c.style.backgroundPosition=`${pr[0]/(SEA_W-pr[2])*100}% ${pr[1]/(SEA_H-pr[3])*100}%` }
      sp.cover=c; if(drawn) buildCover(sp);
      if(/rgdebug/.test(location.search)){const dd=h('div','',front,d.k);at(dd,d.hit[0],d.hit[1],d.hit[2],d.hit[3]);dd.style.cssText+=';position:absolute;outline:2px dashed red;color:red;font-size:11px'}
      return sp;
    });
    G.to(()=>{ if(r!==round) return;
      if(again) G.say("Let's find the eggs again!",'בואי נמצא שוב את הביצים!');
      else G.say('Find the hidden eggs!','ביצים מוחבאות בכל מקום! בואי נמצא שמונה ביצים. לחצי על המערות, העלים והצמחים!');
    },again?200:350);
  }

  // ---- tapping the sea
  G.on(box,'pointerdown',e=>{
    if(e.button>0) return; e.preventDefault(); ac(); lastAct=Date.now();
    const [lx,ly]=G.local(e,box), X=lx/box.clientWidth*SEA_W, Y=ly/box.clientHeight*SEA_H;
    const inHit=s=>X>=s.hit[0]&&X<=s.hit[0]+s.hit[2]&&Y>=s.hit[1]&&Y<=s.hit[1]+s.hit[3];
    const cand=spots.filter(inHit).sort((a,b)=>(a.got-b.got)||(Math.hypot(X-a.x,Y-a.y)-Math.hypot(X-b.x,Y-b.y)));
    const [rx,ry]=G.local(e,root);
    if(cand.length&&!cand[0].got) reveal(cand[0]);
    else if(cand.length){ const s=cand[0]; G.say(s.en+'!',s.he+'!'); G.anim(s.cover,'rg-sway',1300); FX.bubble(G); bubbles(rx,ry,3) }
    else { FX.bubble(G); bubbles(rx,ry,4) }
  });
  function reveal(sp){
    if(finished) return;
    sp.got=true; found++; const n=found, r=round;
    G.anim(sp.cover,sp.kind==='cave'||sp.kind==='log'?'rg-rumble':'rg-sway',1300);
    if(sp.kind==='cave'||sp.kind==='log') FX.thud(G); else FX.whoosh(G);
    sp.e.classList.remove('hid','peek'); front.appendChild(sp.e); void sp.e.offsetWidth; sp.e.classList.add('out');
    G.sfx('pop');
    G.to(()=>{ if(r!==round) return; FX.chime(G,[76,81,86],.06,.1);
      const b=eggCenter(sp); sparkles(G,root,b[0],b[1],12,[sp.egg.hex,'#fff','#ffe27a']);
      G.say(`${sp.egg.en}! ${NUM_EN[n]}`,`${sp.egg.he}! ${NUM_HE[n]}`);
      mer.classList.remove('rg-mercheer'); void mer.offsetWidth; mer.classList.add('rg-mercheer');
    },380);
    G.to(()=>{ if(r!==round) return; flyToTray(sp,n-1) },1250);
    if(n===8) G.to(()=>{ if(r===round) finish() },2700);
  }
  function eggCenter(sp){ // egg middle in root px
    const s=box.clientWidth/SEA_W; return [box.offsetLeft+sp.x*s, box.offsetTop+(sp.y-sp.w*.55)*s] }
  function flyToTray(sp,i){
    const s=box.clientWidth/SEA_W, ew=sp.w*s, eh=ew*EGG_AR, [cx,cy]=eggCenter(sp);
    const slot=slots[i], sw=slot.clientWidth, shh=sw*1.3;
    const tx=tray.offsetLeft+slot.offsetLeft+sw/2, ty=tray.offsetTop+slot.offsetTop+shh/2;
    const f=h('img','rg-flyegg',fly); f.src=IMG+'egg-'+sp.egg.c+'.png'; f.alt='';
    Object.assign(f.style,{left:(cx-ew/2)+'px',top:(cy-eh/2)+'px',width:ew+'px',height:eh+'px'});
    sp.e.style.visibility='hidden';
    const k=(sw*.92)/ew, dx=tx-cx, dy=ty-cy;
    const a=f.animate?f.animate([{transform:'translate(0,0) scale(1.25) rotate(0)'},{transform:`translate(${dx*.45}px,${dy*.45-60}px) scale(1.4) rotate(-14deg)`,offset:.45},{transform:`translate(${dx}px,${dy}px) scale(${k}) rotate(0)`}],{duration:850,easing:'ease-in-out',fill:'forwards'}):null;
    const land=()=>{ if(G.dead) return; f.remove(); const im=h('img','',slot); im.src=f.src; im.alt=''; slot.classList.add('got'); G.anim(slot,'rg-land',700); G.sfx('ding') };
    if(a) a.onfinish=land; else G.to(land,850);
    G.to(()=>{ if(f.isConnected) land() },1100);
  }
  function finish(){
    finished=true; root.classList.add('rg-done'); mer.classList.add('rg-mercheer');
    G.say('You found all the eggs! Eight eggs! Hooray!','מצאת את כל הביצים! שמונה ביצים! הידד!');
    G.sfx('sparkle'); G.confetti(150); FX.chime(G,[72,76,79,84,88,91,96],.09,.1);
    slots.forEach((s,i)=>G.to(()=>G.anim(s,'rg-land',700),i*110));
    for(let i=0;i<6;i++) G.to(()=>bubbles(rnd(.15,.85)*G.W(),G.H()*rnd(.6,.95),5),i*250);
    G.to(()=>G.award(),3200);
    G.to(()=>{ againB.classList.add('on','rg-pop') },3600);
  }
  function againOff(){ againB.classList.remove('on','rg-pop') }

  // ---- a hint after 15 s without finding anything: the hiding place wiggles and glows
  G.every(()=>{
    if(finished||busy||Date.now()-lastAct<15000) return;
    const left=spots.filter(s=>!s.got); if(!left.length) return;
    lastAct=Date.now(); hints++;
    const sp=pick(left);
    G.anim(sp.cover,sp.kind==='cave'||sp.kind==='log'?'rg-rumble':'rg-sway',1300);
    const g=h('div','rg-glow',front); at(g,sp.x-sp.w*1.1,sp.y-sp.w*1.1,sp.w*2.2,sp.w*2.2); G.to(()=>g.remove(),3200);
    if(sp.mode==='hidden') G.anim(sp.e,'peeky',1600);
    const s=box.clientWidth/SEA_W; bubbles(box.offsetLeft+sp.x*s,box.offsetTop+sp.y*s,4);
    if(hints%2===1) G.say('Where is the egg? Look here!','איפה הביצה? תסתכלי כאן!');
  },1000);

  // ---- bubbles and fish
  function bubbles(x,y,n){
    for(let i=0;i<n;i++){const b=h('i','rg-bub',fx);const sz=rnd(7,18);
      Object.assign(b.style,{left:(x+rnd(-14,14))+'px',top:(y+rnd(-8,8))+'px',width:sz+'px',height:sz+'px',animationDuration:rnd(1.6,2.8)+'s',animationDelay:(i*.12)+'s'});
      b.style.setProperty('--wob',rnd(-20,20)+'px'); G.to(()=>b.remove(),3400)}
  }
  G.every(()=>{ if(document.hidden) return; const W=G.W(),H=G.H(); bubbles(rnd(.08,.92)*W,H*rnd(.7,1.02),1) },1100);
  const fishes=[['#ffd36b','#ffb04a','#d88a2a'],['#ff9cc6','#f472b6','#c4498a'],['#a9c8ff','#7f9cf5','#5168c8']].map((c,i)=>{
    const f=h('div','rg-fish',fx,FISH_SVG(...c)); f.style.pointerEvents='auto';
    const o={f,x:rnd(.2,.8),y:[.3,.52,.4][i],v:rnd(.018,.03)*(Math.random()<.5?-1:1),ph:rnd(0,6),dash:0,sz:[1,.8,.9][i]};
    G.tap(f,()=>{ G.say('A fish!','דג!'); o.dash=1; o.v=-o.v; FX.bubble(G); lastAct=Date.now() });
    return o});
  G.loop((t,dt)=>{
    const W=G.W(),H=G.H(), fs=clamp(H*.105,32,52);
    fishes.forEach(o=>{ const sp=o.v*(1+o.dash*3)*dt/1000; o.x+=sp; o.dash=Math.max(0,o.dash-dt/900);
      if(o.x>1.08){o.v=-Math.abs(o.v)} if(o.x<-.08){o.v=Math.abs(o.v)}
      const y=o.y*H+Math.sin(t/900+o.ph)*10, w=fs*o.sz*1.6;
      o.f.style.width=w+'px'; o.f.style.height=w*.62+'px';
      o.f.style.transform=`translate(${o.x*W-w/2}px,${y}px) scaleX(${o.v>0?-1:1}) rotate(${Math.sin(t/400+o.ph)*4}deg)` });
  });

  start(false);
  return {destroy:G.destroy};
}

CSS.push(`
.rg-eggs{background:#5cc9d8}
.rg-eggs .rg-sea{position:absolute}
.rg-eggs .rg-sea-back img{object-fit:fill}
.rg-eggs .rg-egg{position:absolute;pointer-events:none;transition:transform .5s cubic-bezier(.3,1.6,.5,1),opacity .4s,filter .4s}
.rg-eggs .rg-egg img{width:100%;height:100%;display:block;filter:drop-shadow(0 3px 3px rgba(40,30,90,.3))}
.rg-eggs .rg-egg.hid{opacity:0;transform:scale(.8)}
.rg-eggs .rg-egg.peek{filter:brightness(var(--dim,1)) saturate(.9);
  -webkit-mask-image:linear-gradient(#000 0,#000 var(--peek,100%),transparent calc(var(--peek,100%) + 18%));mask-image:linear-gradient(#000 0,#000 var(--peek,100%),transparent calc(var(--peek,100%) + 18%))}
.rg-eggs .rg-egg.peeky{opacity:.55;transform:scale(.9);filter:brightness(var(--dim,1))}
.rg-eggs .rg-egg.out{opacity:1;z-index:5;transform:translateY(-55%) scale(1.35);filter:none;animation:rgEggPop .9s ease-out}
@keyframes rgEggPop{0%{transform:translateY(0) scale(.8)}45%{transform:translateY(-75%) scale(1.45)}70%{transform:translateY(-50%) scale(1.3)}100%{transform:translateY(-55%) scale(1.35)}}
.rg-eggs .rg-sea-eggs{z-index:1}
.rg-eggs .rg-sea-front{z-index:2;pointer-events:none}
.rg-eggs .rg-egg.out{z-index:3}
.rg-eggs .rg-cover{position:absolute;transform-origin:50% 95%}
.rg-eggs .rg-cover.patch{-webkit-mask-image:radial-gradient(closest-side,#000 62%,transparent 100%);mask-image:radial-gradient(closest-side,#000 62%,transparent 100%);background-repeat:no-repeat}
.rg-eggs .rg-cover.rg-sway{animation:rgSway 1.25s ease-in-out}
@keyframes rgSway{0%,100%{transform:rotate(0) skewX(0)}20%{transform:rotate(-4deg) skewX(4deg)}45%{transform:rotate(3.5deg) skewX(-3deg)}70%{transform:rotate(-2deg) skewX(2deg)}}
.rg-eggs .rg-cover.rg-rumble{animation:rgRumble .6s linear 2}
@keyframes rgRumble{0%,100%{transform:translate(0,0)}25%{transform:translate(-1.5px,1px)}50%{transform:translate(1.5px,-1px)}75%{transform:translate(-1px,-1px)}}
.rg-eggs .rg-glow{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,rgba(255,255,230,.75),rgba(255,250,200,.35) 55%,transparent);animation:rgGlow 1s ease-in-out 3}
@keyframes rgGlow{0%,100%{transform:scale(.8);opacity:.3}50%{transform:scale(1.1);opacity:1}}
.rg-eggs .rg-sea-fx{z-index:6;pointer-events:none}
.rg-eggs .rg-sea-fly{z-index:9;pointer-events:none}
.rg-eggs .rg-flyegg{position:absolute;filter:drop-shadow(0 4px 4px rgba(40,30,90,.3))}
.rg-eggs .rg-bub{position:absolute;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;
  background:radial-gradient(circle at 32% 30%,#fff 0,rgba(255,255,255,.9) 14%,rgba(255,255,255,.15) 42%,rgba(210,250,255,.22) 70%,rgba(255,255,255,.75) 100%);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.6);animation:rgBub 2s ease-in forwards;opacity:0}
@keyframes rgBub{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}12%{opacity:.95}100%{opacity:0;transform:translate(calc(-50% + var(--wob)),calc(-50% - 150px)) scale(1.1)}}
.rg-eggs .rg-fish{position:absolute;left:0;top:0;opacity:.92;filter:drop-shadow(0 4px 3px rgba(30,60,110,.2))}
.rg-eggs .rg-fish svg{width:100%;height:100%}
.rg-eggs .rg-tray{position:absolute;left:50%;transform:translateX(-50%);z-index:8;display:flex;gap:6px;padding:6px 12px 4px;border-radius:30px;
  background:linear-gradient(rgba(255,255,255,.42),rgba(255,255,255,.22));box-shadow:inset 0 0 0 2px rgba(255,255,255,.7),0 6px 14px rgba(30,70,120,.18);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.rg-eggs .rg-slot{position:relative;width:var(--sw);height:calc(var(--sw)*1.3 + 14px)}
.rg-eggs .rg-slot svg{position:absolute;left:0;top:0;width:100%;height:calc(var(--sw)*1.3)}
.rg-eggs .rg-slot img{position:absolute;left:4%;top:0;width:92%;height:calc(var(--sw)*1.17);filter:drop-shadow(0 2px 2px rgba(40,30,90,.3))}
.rg-eggs .rg-slot.got svg{opacity:0}
.rg-eggs .rg-slot b{position:absolute;left:0;right:0;bottom:-1px;text-align:center;font-size:13px;line-height:14px;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(20,60,110,.6)}
.rg-eggs .rg-slot.rg-land{animation:rgLand .6s cubic-bezier(.3,1.6,.6,1)}
@keyframes rgLand{0%{transform:scale(1)}40%{transform:scale(1.3) translateY(-4px)}100%{transform:scale(1)}}
.rg-eggs .rg-mer{z-index:7;animation:rgSwim 3.2s ease-in-out infinite;cursor:pointer}
.rg-eggs .rg-mer.rg-mercheer{animation:rgCheer .9s ease-in-out 2}
.rg-eggs .rg-mer.rg-merspin{animation:rgSpin .9s ease-in-out}
.rg-eggs.rg-done .rg-mer{animation:rgCheer .9s ease-in-out infinite}
@keyframes rgSwim{0%,100%{transform:translate(0,0) rotate(-4deg)}50%{transform:translate(8px,-8px) rotate(4deg)}}
@keyframes rgCheer{0%,100%{transform:translateY(0) rotate(0) scale(1)}30%{transform:translateY(-16px) rotate(-10deg) scale(1.1)}60%{transform:translateY(-6px) rotate(8deg) scale(1.05)}}
@keyframes rgSpin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
.rg-eggs .rg-sea-again{left:50%;top:55%;transform:translate(-50%,-50%);display:none;z-index:10}
.rg-eggs .rg-sea-again.on{display:grid}
.rg-eggs .rg-sea-again.rg-pop{animation:rgPopC .5s cubic-bezier(.3,1.6,.6,1) both,rgPulseC 1.4s ease-in-out .6s infinite}
`);

/* ================= a stand-alone test bench: RoomGames.demo() ================= */
function demo(){
  injectCSS();
  const Q=new URLSearchParams(location.search);
  const log=window.__rg={said:[],awards:0,confetti:0,errors:[]};
  let lastHe=null; const synth=window.speechSynthesis;
  const bubble=h('div','',document.body); bubble.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:60;background:#fff;border-radius:22px;padding:8px 18px;font:700 26px Fredoka,system-ui,sans-serif;color:#4b2f6b;box-shadow:0 6px 0 rgba(90,60,120,.18);display:none;pointer-events:none;max-width:70vw;text-align:center';
  let bt=0;
  const speak=(text,lang='en')=>new Promise(res=>{ log.said.push([lang,text]);
    if(!synth||Q.has('mute')){setTimeout(res,300+String(text).length*55);return}
    try{synth.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang==='he'?'he-IL':'en-US';u.rate=lang==='he'?.9:.82;u.pitch=1.12;
      let done=false;const fin=()=>{if(!done){done=true;res()}};u.onend=fin;u.onerror=fin;setTimeout(fin,3000+text.length*110);synth.speak(u)}catch(e){res()} });
  let SAC=null; const t=(f,d,type,v)=>{try{SAC=SAC||new (window.AudioContext||window.webkitAudioContext)();const o=SAC.createOscillator(),g=SAC.createGain(),n=SAC.currentTime;o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.15,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(SAC.destination);o.start();o.stop(n+d)}catch(e){}};
  const api={
    say(en,he){lastHe=he||null;speak(en,'en');bubble.textContent=en;bubble.style.display='block';clearTimeout(bt);bt=setTimeout(()=>bubble.style.display='none',3500)},
    speak, sayHe:he=>speak(he,'he'),
    SFX:{pop:()=>t(600,.15),tap:()=>t(800,.08),ding:()=>t(1046,.4),oops:()=>t(300,.3,'triangle'),sparkle:()=>[0,1,2,3].forEach(i=>setTimeout(()=>t(1200+i*200,.25),i*60))},
    confetti(n){log.confetti++;for(let i=0;i<Math.min(40,n||40);i++){const c=document.createElement('i');c.style.cssText=`position:fixed;z-index:150;left:${50+Math.random()*20-10}vw;top:50vh;width:9px;height:9px;border-radius:2px;background:hsl(${Math.random()*360},90%,70%);pointer-events:none;transition:transform 1.3s cubic-bezier(.2,.7,.4,1),opacity 1.3s`;document.body.appendChild(c);requestAnimationFrame(()=>requestAnimationFrame(()=>{c.style.transform=`translate(${(Math.random()-.5)*600}px,${(Math.random()-.8)*500}px) rotate(${Math.random()*720}deg)`;c.style.opacity=0}));setTimeout(()=>c.remove(),1400)}},
    award(){log.awards++;const a=h('div','',document.body,'⭐ sticker!');a.style.cssText='position:fixed;right:20px;top:70px;z-index:160;background:#fff3a6;border-radius:16px;padding:8px 14px;font:700 22px system-ui';setTimeout(()=>a.remove(),2500)},
    lp2:(x,y)=>[x,y], lrect:el=>{const r=el.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height}},
    img:n=>{n=String(n||'').toLowerCase().replace(/[^a-z]/g,'');n={pillowcat:'pillow',catnip:'dj',djcatnip:'dj'}[n]||n;return ['carlita','pillow','mercat','dj','babybox','gabby','pandy','cakey'].includes(n)&&!Q.has('noimg')?'img/gabby/c_'+n+'.webp':null},
  };
  window.__rgHe=()=>lastHe;
  const W=+Q.get('w')||0, H=+Q.get('h')||0;
  const stage=h('div','',document.body); stage.id='rg-demo-stage';
  stage.style.cssText=`position:fixed;left:0;top:0;width:${W?W+'px':'100vw'};height:${H?H+'px':'100vh'};overflow:hidden;background:linear-gradient(160deg,#ffe3ef,#f3e4ff 55%,#e1f1ff)`;
  if(Q.has('hud')){ // the host's corner buttons, to check that nothing important hides under them
    [[10,10],[10,72],[10,136],[-62,10],[-62,78]].forEach(([x,y])=>{const b=h('div','',document.body);b.style.cssText=`position:fixed;z-index:50;${x<0?'left:'+((W||innerWidth)+x)+'px':'left:'+x+'px'};top:${y}px;width:52px;height:52px;border-radius:18px;background:rgba(255,250,243,.85);box-shadow:0 6px 0 rgba(90,60,120,.18);pointer-events:none`})}
  const bar=h('div','',document.body); bar.style.cssText='position:fixed;z-index:200;right:6px;bottom:6px;display:flex;gap:6px;flex-wrap:wrap';
  let cur=null;
  const open=k=>{ if(cur){cur.destroy();cur=null} stage.innerHTML=''; try{cur=window.RoomGames[k](stage,api)}catch(e){log.errors.push(String(e&&e.stack||e));console.error(e)} window.__rgCur=cur; window.__rgOpen=k };
  Object.keys(window.RoomGames).filter(k=>typeof window.RoomGames[k]==='function'&&k!=='demo'&&k[0]!=='_').forEach(k=>{const b=h('button','',bar,k);b.style.cssText='font:600 13px system-ui;padding:6px 9px;border-radius:10px;border:0;background:#fff;box-shadow:0 2px 6px #0003;opacity:.85';b.onclick=()=>open(k)});
  const x=h('button','',bar,'close');x.style.cssText='font:600 13px system-ui;padding:6px 9px;border-radius:10px;border:0;background:#fdd';x.onclick=()=>{if(cur){cur.destroy();cur=null}};
  window.__rgOpenGame=open; window.__rgApi=api;
  if(Q.get('game')) open(Q.get('game'));
}

const RG=window.RoomGames=window.RoomGames||{};
RG.tictactoe=tictactoe; RG.eggs=eggs; RG.demo=demo;
RG._util={Ctx,h,svg,uid,rnd,pick,clamp,shuffle,ac,bus,osc,mtof,FX,sparkles,btn,ICON,charPic};
})();
