/* rg-music.js - "DJ Catnip's music room": a pastel piano (C4-C5), a rainbow harp (6 plucked strings),
   a little drum, and a play-along of "Twinkle Twinkle Little Star" with DJ Catnip.
   Registers window.RoomGames.music = function(el, api){ ...; return {destroy} }.
   Plain JS, no libraries. CSS classes are prefixed rgm-. Pointer math goes through api.lp2 / api.lrect
   (the game may be turned 90deg on portrait phones). Own AudioContext, made on the first touch. */
(function(){
'use strict';

/* ================= data ================= */
// eight white keys, eight pastel colours (simple colour words a 4-year-old knows, in English + Hebrew)
const KEYS=[
  {en:'Red',       he:'אדום', l:'#ffd6d6',c:'#ff9e9e',d:'#e8737c',t:'#a8394a'},
  {en:'Orange',    he:'כתום', l:'#ffe4c9',c:'#ffc086',d:'#ee9a58',t:'#9c541c'},
  {en:'Yellow',    he:'צהוב', l:'#fff6c9',c:'#ffe27c',d:'#e2bd45',t:'#836308'},
  {en:'Green',     he:'ירוק', l:'#dcf7d9',c:'#a5e6a2',d:'#6fc679',t:'#2a7537'},
  {en:'Light blue',he:'תכלת', l:'#d9f3fd',c:'#9fdff7',d:'#62bee3',t:'#176e93'},
  {en:'Blue',      he:'כחול', l:'#dbe3ff',c:'#a0b5fa',d:'#6e89e2',t:'#2c43a0'},
  {en:'Purple',    he:'סגול', l:'#ebdefd',c:'#c9a9f6',d:'#9f7ee1',t:'#56349b'},
  {en:'Pink',      he:'ורוד', l:'#ffdff0',c:'#ffb1da',d:'#ea85bd',t:'#9e2f6b'},
];
const NUM_EN=['One','Two','Three','Four','Five','Six','Seven','Eight'];
const NUM_HE=['אחת','שתיים','שלוש','ארבע','חמש','שש','שבע','שמונה'];
const WHITE_MIDI=[60,62,64,65,67,69,71,72];
// black keys: midi + centre in white-key units (slightly off-centre like a real piano)
const BLACK=[{m:61,x:.93},{m:63,x:2.07},{m:66,x:3.91},{m:68,x:5},{m:70,x:6.09}];
// harp: 6 rainbow strings, a C-major pentatonic so any strum sounds sweet. Left = long = low.
const HARP=[
  {m:60,x:62, c:'#ff8f9c',g:'#ffc9d0'},
  {m:62,x:92, c:'#ffad66',g:'#ffd9b5'},
  {m:64,x:122,c:'#f2c832',g:'#fff0a8'},
  {m:67,x:151,c:'#74cc78',g:'#c6f0c4'},
  {m:69,x:179,c:'#62aef0',g:'#c3e2ff'},
  {m:72,x:205,c:'#a985ee',g:'#e0d1ff'},
];
// Twinkle Twinkle Little Star: white-key indexes (0=C .. 7=C'), 6 lines of 7 notes
const L1=[0,0,4,4,5,5,4], L2=[3,3,2,2,1,1,0], L3=[4,4,3,3,2,2,1];
const SONG=[].concat(L1,L2,L3,L3,L1,L2);
// a soft bass under every other note (C, F, G)
const B1=[48,48,48,48,53,53,48], B2=[53,53,48,48,55,55,48], B3=[48,48,53,53,48,48,55];
const BASS=[].concat(B1,B2,B3,B3,B1,B2);
const NAMES={piano:['Piano!','פְּסַנְתֵּר!'],harp:['Harp!','נֶבֶל! מיתרים!'],drum:['Drum!','תּוֹף!']};

const mtof=m=>440*Math.pow(2,(m-69)/12);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let INST=0;

/* ================= CSS ================= */
const CSS=`
.rgm-root{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;
  -webkit-tap-highlight-color:transparent;font-family:Fredoka,'Baloo 2',ui-rounded,system-ui,sans-serif;background:#fbe9f6}
.rgm-root *{box-sizing:border-box}
.rgm-bg{position:absolute;left:0;top:0;pointer-events:none}
.rgm-tw{transform-box:fill-box;transform-origin:center;animation:rgm-tw 2.6s ease-in-out infinite}
@keyframes rgm-tw{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:.95;transform:scale(1.1)}}
.rgm-piano{position:absolute;z-index:4}
.rgm-case{position:absolute;inset:0;border-radius:24px 24px 18px 18px;
  background:linear-gradient(180deg,#fffdf9 0%,#fbf1ff 14%,#f1e2fc 60%,#e6d0f7 100%);
  box-shadow:0 7px 0 #d8b9ee,0 14px 22px rgba(120,80,170,.28),inset 0 2px 0 #fff,inset 0 -3px 0 rgba(170,120,210,.25)}
.rgm-felt{position:absolute;height:5px;border-radius:3px;background:linear-gradient(#ffa9cc,#e77ba8);box-shadow:0 1px 0 rgba(255,255,255,.6)}
.rgm-screw{position:absolute;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fffbe0,#ffd56b 55%,#e4a93a);box-shadow:0 1px 1px rgba(120,80,0,.3)}
.rgm-keys{position:absolute}
.rgm-wk{position:absolute;top:0;border-radius:5px 5px 16px 16px;
  background:linear-gradient(180deg,var(--l) 0%,var(--c) 30%,var(--c) 80%,var(--d) 100%);
  box-shadow:inset 0 -7px 0 var(--d),inset 0 2px 0 rgba(255,255,255,.75),inset 3px 0 0 rgba(255,255,255,.35),0 4px 0 rgba(110,70,150,.2);
  transition:transform .07s ease-out,box-shadow .09s,filter .09s}
.rgm-wk::after{content:'';position:absolute;left:13%;width:20%;top:7%;height:46%;border-radius:20px;pointer-events:none;
  background:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,0))}
.rgm-wk.rgm-on{transform:translateY(3px);filter:brightness(1.06) saturate(1.25);
  box-shadow:inset 0 -4px 0 var(--d),inset 0 2px 0 rgba(255,255,255,.75),0 1px 0 rgba(110,70,150,.2),0 0 24px 4px var(--c)}
.rgm-wk.rgm-next{filter:brightness(1.08) saturate(1.2)}
.rgm-wk.rgm-next::before{content:'';position:absolute;inset:-5px;border-radius:9px 9px 21px 21px;pointer-events:none;
  box-shadow:0 0 0 4px #fff,0 0 22px 9px #fff1a1;animation:rgm-glow 1.1s ease-in-out infinite}
@keyframes rgm-glow{0%,100%{opacity:.5}50%{opacity:1}}
.rgm-wig{animation:rgm-wig .5s ease-in-out}
@keyframes rgm-wig{0%,100%{translate:0 0}20%{translate:-4px 0}40%{translate:4px 0}60%{translate:-3px 0}80%{translate:2px 0}}
.rgm-num{position:absolute;left:50%;transform:translateX(-50%);border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 40% 32%,#fff 0%,#fff 55%,#f6eefc 100%);color:var(--t);font-weight:700;line-height:1;
  box-shadow:0 2px 0 var(--d),inset 0 -2px 0 rgba(0,0,0,.05);pointer-events:none}
.rgm-bk{position:absolute;top:0;z-index:3;border-radius:3px 3px 10px 10px;
  background:linear-gradient(180deg,#8f7cae 0%,#64517f 30%,#4f406b 85%,#3d3057 100%);
  box-shadow:inset 0 -6px 0 #33284a,inset 2px 0 0 rgba(255,255,255,.18),0 3px 5px rgba(50,30,80,.35);transition:transform .07s,background .09s}
.rgm-bk::after{content:'';position:absolute;left:20%;right:20%;top:6%;height:42%;border-radius:8px;pointer-events:none;
  background:linear-gradient(rgba(255,255,255,.42),rgba(255,255,255,0))}
.rgm-bk.rgm-on{transform:translateY(2px);background:linear-gradient(180deg,#b5a1dc,#8670b3 40%,#66538e);
  box-shadow:inset 0 -3px 0 #33284a,0 0 18px 3px #d6bdfb}
.rgm-marker{position:absolute;z-index:7;pointer-events:none;display:none;transition:left .28s cubic-bezier(.3,1.5,.6,1)}
.rgm-marker>svg{display:block;width:100%;height:100%;animation:rgm-hop .75s ease-in-out infinite;filter:drop-shadow(0 3px 2px rgba(170,110,0,.3))}
@keyframes rgm-hop{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-9px) rotate(6deg)}}
.rgm-pa .rgm-marker{display:block}
.rgm-harp{position:absolute;z-index:4;overflow:visible}
.rgm-drum{position:absolute;z-index:5;overflow:visible}
.rgm-drum .rgm-dhead{transform-box:fill-box;transform-origin:center}
.rgm-drum.rgm-hit .rgm-dhead{animation:rgm-squash .28s ease-out}
.rgm-drum.rgm-hit .rgm-dall{animation:rgm-dbounce .28s ease-out}
.rgm-dall{transform-box:fill-box;transform-origin:50% 100%}
@keyframes rgm-squash{0%{transform:scale(1)}30%{transform:scale(1.05,.8)}65%{transform:scale(.98,1.06)}100%{transform:scale(1)}}
@keyframes rgm-dbounce{0%{transform:scale(1)}30%{transform:scale(1.04,.95)}100%{transform:scale(1)}}
.rgm-ripple{transform-box:fill-box;transform-origin:center;animation:rgm-ripple .6s ease-out forwards}
@keyframes rgm-ripple{0%{transform:scale(.3);opacity:.9}100%{transform:scale(1.25);opacity:0}}
.rgm-speaker{position:absolute;z-index:3;pointer-events:none;overflow:visible}
.rgm-cone{transform-box:fill-box;transform-origin:center}
.rgm-speaker.rgm-thump .rgm-cone{animation:rgm-thump .22s ease-out}
@keyframes rgm-thump{0%{transform:scale(1)}35%{transform:scale(1.09)}100%{transform:scale(1)}}
.rgm-booth{position:absolute;z-index:3;overflow:visible}
.rgm-spin{transform-box:fill-box;transform-origin:center;animation:rgm-spin 4s linear infinite}
.rgm-pa .rgm-spin{animation-duration:1.4s}
@keyframes rgm-spin{to{transform:rotate(360deg)}}
.rgm-bstar{transform-box:fill-box;transform-origin:center;transition:fill .3s}
.rgm-bstar.rgm-cur{animation:rgm-bpulse 1s ease-in-out infinite}
.rgm-bstar.rgm-pop{animation:rgm-bpop .6s cubic-bezier(.3,1.6,.6,1)}
@keyframes rgm-bpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@keyframes rgm-bpop{0%{transform:scale(.6)}60%{transform:scale(1.5)}100%{transform:scale(1)}}
.rgm-cat{position:absolute;z-index:2;transform-origin:50% 100%}
.rgm-cat.rgm-bop{animation:rgm-bop .34s ease-out}
@keyframes rgm-bop{0%{transform:translateY(0) scale(1)}40%{transform:translateY(-7px) scale(1.03,.98)}100%{transform:translateY(0) scale(1)}}
.rgm-catin{width:100%;height:100%;transform-origin:50% 90%;animation:rgm-sway 3.2s ease-in-out infinite}
.rgm-pa .rgm-catin{animation-duration:1.1s}
@keyframes rgm-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.rgm-catin>img,.rgm-catin>svg{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 4px rgba(110,70,150,.25))}
.rgm-paws{position:absolute;z-index:4;pointer-events:none}
.rgm-play{position:absolute;z-index:8;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;
  background:radial-gradient(circle at 42% 32%,#fff 0%,#fff4fa 35%,#ffcde5 100%);
  box-shadow:0 6px 0 #e58fb7,0 0 0 4px #fff,0 12px 18px rgba(200,90,150,.3);animation:rgm-beckon 1.8s ease-in-out infinite}
.rgm-play>svg{width:62%;height:62%;pointer-events:none}
.rgm-play.rgm-press{transform:translateY(4px) scale(.96);box-shadow:0 2px 0 #e58fb7,0 0 0 4px #fff;animation:none}
.rgm-pa .rgm-play{animation:none;background:radial-gradient(circle at 42% 32%,#fff 0%,#f6efff 35%,#dccbfa 100%);box-shadow:0 6px 0 #b296e3,0 0 0 4px #fff,0 12px 18px rgba(120,80,200,.25)}
@keyframes rgm-beckon{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.08) rotate(-4deg)}}
.rgm-ico-stop{display:none}.rgm-pa .rgm-ico-stop{display:block}.rgm-pa .rgm-ico-note{display:none}
.rgm-nextb{position:absolute;z-index:6;pointer-events:none;display:none;filter:drop-shadow(0 4px 5px rgba(110,70,150,.25))}
.rgm-pa .rgm-nextb{display:block}
.rgm-nextb>svg{display:block;width:100%;height:100%}
.rgm-nextb .rgm-nb{transform-box:fill-box;transform-origin:center}
.rgm-nextb.rgm-new .rgm-nb{animation:rgm-bpop .45s cubic-bezier(.3,1.6,.6,1)}
.rgm-fx{position:absolute;inset:0;pointer-events:none;z-index:20;overflow:hidden}
.rgm-note{position:absolute;animation:rgm-rise 1.35s ease-out forwards;filter:drop-shadow(0 2px 2px rgba(90,60,130,.25))}
@keyframes rgm-rise{0%{transform:translate(0,0) scale(.4) rotate(-10deg);opacity:0}14%{opacity:1;transform:translate(0,-12px) scale(1.05) rotate(-6deg)}
  100%{transform:translate(var(--dx),-95px) scale(.85) rotate(14deg);opacity:0}}
.rgm-numfx{position:absolute;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;line-height:1;
  color:var(--t);background:radial-gradient(circle at 38% 30%,#fff 0%,var(--l) 45%,var(--c) 100%);border:3px solid #fff;
  box-shadow:0 3px 8px rgba(90,60,130,.3);animation:rgm-numup 1.15s ease-out forwards}
.rgm-numfx.rgm-big{animation:rgm-numbig 1.8s ease-out forwards}
@keyframes rgm-numup{0%{transform:translateY(0) scale(.3);opacity:0}18%{transform:translateY(-14px) scale(1.12);opacity:1}
  70%{opacity:1}100%{transform:translateY(-58px) scale(.9);opacity:0}}
@keyframes rgm-numbig{0%{transform:translateY(0) scale(.3);opacity:0}15%{transform:translateY(-30px) scale(1.25);opacity:1}
  75%{transform:translateY(-38px) scale(1.15);opacity:1}100%{transform:translateY(-50px) scale(1);opacity:0}}
.rgm-spark{position:absolute;animation:rgm-spark .75s ease-out forwards}
@keyframes rgm-spark{0%{transform:translate(0,0) scale(.2) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1) rotate(160deg);opacity:0}}
`;

function injectCSS(){
  if(document.getElementById('rgm-css')) return;
  const s=document.createElement('style'); s.id='rgm-css'; s.textContent=CSS; (document.head||document.documentElement).appendChild(s);
}

/* ================= little drawing helpers ================= */
function starPath(cx,cy,R,r,n){ n=n||5; let s='';
  for(let k=0;k<n*2;k++){ const a=-Math.PI/2+k*Math.PI/n, rr=k%2?r:R; s+=(k?'L':'M')+(cx+Math.cos(a)*rr).toFixed(2)+','+(cy+Math.sin(a)*rr).toFixed(2) }
  return s+'Z' }
const NOTE_SVG=(fill)=>`<svg viewBox="0 0 24 24" width="100%" height="100%"><g fill="${fill}" stroke="#fff" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round">
  <path d="M12.4 3.2c0-.7.8-1.1 1.4-.7 2.3 1.6 5.6 2.3 5.6 6.6 0 .5-.6.7-.9.3-1-1.6-2.3-2.3-3.7-2.4V17a4.2 3.4 -20 1 1-2.4-3.1z"/></g>
  <ellipse cx="9.2" cy="16.4" rx="1.3" ry=".8" fill="#fff" opacity=".7" transform="rotate(-25 9.2 16.4)"/></svg>`;
// cubic bezier helper, used to find where each harp string meets the curved neck
function bez(p0,p1,p2,p3,t){const u=1-t;return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]}

/* ================= the game ================= */
function music(el,api){
  injectCSS();
  const ID='rgm'+(++INST)+'_';
  let dead=false;
  const timers=new Set(); let raf=0;
  const later=(fn,ms)=>{const id=setTimeout(()=>{timers.delete(id); if(!dead) fn()},ms); timers.add(id); return id};
  const unlater=id=>{if(id){clearTimeout(id);timers.delete(id)}};
  const safe=(fn)=>{try{return fn()}catch(e){return null}};
  const say=(en,he)=>safe(()=>api.say&&api.say(en,he));
  const P=(e)=>{const p=api&&api.lp2?api.lp2(e.clientX,e.clientY):[e.clientX,e.clientY];return p};
  const R=(node)=>{ if(api&&api.lrect) return api.lrect(node); const r=node.getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height} };

  /* ---------- DOM ---------- */
  const root=document.createElement('div'); root.className='rgm-root'; el.appendChild(root);
  const mk=(tag,cls,parent,html)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; (parent||root).appendChild(e); return e};
  const bg=document.createElementNS('http://www.w3.org/2000/svg','svg'); bg.setAttribute('class','rgm-bg'); root.appendChild(bg);

  // speaker (wall decoration that thumps with the music)
  const speaker=mk('div','rgm-speaker'); speaker.innerHTML=speakerSVG(ID);
  // drum
  const drum=mk('div','rgm-drum'); drum.innerHTML=drumSVG(ID); const drumSvg=drum.firstElementChild;
  // DJ Catnip + booth
  const cat=mk('div','rgm-cat'); const catIn=mk('div','rgm-catin',cat);
  let catUrl=null; safe(()=>{catUrl=api.img&&api.img('catnip')}); let catImg=false, catAspect=160/150;
  function catSVGIn(){ catImg=false; catAspect=160/150; catIn.innerHTML=catSVG(ID); }
  if(catUrl&&typeof catUrl==='string'){
    catImg=true; catAspect=132/220; const im=document.createElement('img'); im.alt=''; im.draggable=false; im.src=catUrl;
    im.onload=()=>{ if(dead) return; if(im.naturalWidth&&im.naturalHeight){catAspect=im.naturalWidth/im.naturalHeight; layout(true)} };
    im.onerror=()=>{ if(dead) return; catSVGIn(); layout(true) };
    catIn.appendChild(im);
  } else catSVGIn();
  const booth=mk('div','rgm-booth'); booth.innerHTML=boothSVG(ID);
  const bStars=[...booth.querySelectorAll('.rgm-bstar')];
  const paws=mk('div','rgm-paws'); paws.innerHTML=`<svg viewBox="0 0 120 22" width="100%" height="100%">
    <defs><radialGradient id="${ID}paw" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#f4e8ff"/><stop offset="1" stop-color="#c7a6f0"/></radialGradient></defs>
    <g fill="url(#${ID}paw)" stroke="#b08fe0" stroke-width="1.2"><ellipse cx="22" cy="12" rx="16" ry="9"/><ellipse cx="98" cy="12" rx="16" ry="9"/></g>
    <g stroke="#b08fe0" stroke-width="1.2" stroke-linecap="round"><path d="M17 8v6M23 7v7M29 8v6M93 8v6M99 7v7M105 8v6" opacity=".55"/></g></svg>`;
  const nextB=mk('div','rgm-nextb'); nextB.innerHTML=`<svg viewBox="0 0 72 66">
    <path d="M36 4C55 4 68 15 68 30S55 56 36 56c-4 0-7-.4-10-1.2L14 63l3-12C9 46 4 39 4 30 4 15 17 4 36 4Z" fill="#fff" stroke="#e9d8fb" stroke-width="2"/>
    <g class="rgm-nb"><circle cx="36" cy="30" r="19" fill="#ff9e9e" stroke="#e8737c" stroke-width="2.5"/>
    <ellipse cx="30" cy="22" rx="7" ry="4.5" fill="#fff" opacity=".6"/>
    <text x="36" y="38.5" text-anchor="middle" font-size="23" font-weight="700" font-family="Fredoka,ui-rounded,system-ui,sans-serif" fill="#a8394a">1</text></g></svg>`;
  const nbCirc=nextB.querySelector('circle'), nbText=nextB.querySelector('text');
  const play=mk('div','rgm-play'); play.setAttribute('role','button'); play.setAttribute('aria-label','Play along');
  play.innerHTML=`<svg viewBox="0 0 48 48"><defs><linearGradient id="${ID}pn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c39af5"/><stop offset="1" stop-color="#8e5fe0"/></linearGradient></defs>
    <g class="rgm-ico-note" fill="url(#${ID}pn)" stroke="#fff" stroke-width="1.5" paint-order="stroke">
      <path d="M17 11.5 39 6v25.5a6 4.8-18 1 1-3.6-4.4V14.6l-14.8 3.7v18.2a6 4.8-18 1 1-3.6-4.4z"/></g>
    <g class="rgm-ico-note" fill="#fff" opacity=".75"><ellipse cx="12" cy="36.6" rx="2" ry="1.2" transform="rotate(-22 12 36.6)"/><ellipse cx="30.7" cy="31.6" rx="2" ry="1.2" transform="rotate(-22 30.7 31.6)"/></g>
    <rect class="rgm-ico-stop" x="13" y="13" width="22" height="22" rx="6" fill="url(#${ID}pn)" stroke="#fff" stroke-width="1.5"/></svg>`;
  // piano
  const piano=mk('div','rgm-piano');
  mk('div','rgm-case',piano);
  const felt=mk('div','rgm-felt',piano);
  const screws=[mk('div','rgm-screw',piano),mk('div','rgm-screw',piano)];
  const keysEl=mk('div','rgm-keys',piano);
  const wk=KEYS.map((k,i)=>{const d=mk('div','rgm-wk',keysEl); d.style.cssText=`--l:${k.l};--c:${k.c};--d:${k.d};--t:${k.t}`;
    mk('span','rgm-num',d,String(i+1)); return d});
  const bk=BLACK.map(()=>mk('div','rgm-bk',keysEl));
  const marker=mk('div','rgm-marker',piano,`<svg viewBox="0 0 40 40"><defs><radialGradient id="${ID}mk" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#ffe066"/><stop offset="1" stop-color="#ffc83a"/></radialGradient></defs>
    <path d="${starPath(20,21,18,8.2)}" fill="url(#${ID}mk)" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="16" cy="19" r="1.8" fill="#6b4a20"/><circle cx="24" cy="19" r="1.8" fill="#6b4a20"/><path d="M17 23.5q3 2.6 6 0" stroke="#6b4a20" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`);
  // harp
  const harp=mk('div','rgm-harp'); const hb=harpSVG(ID); harp.innerHTML=hb.svg;
  const hStr=HARP.map((s,i)=>({main:harp.querySelector('.rgm-s'+i),glow:harp.querySelector('.rgm-g'+i),ghost:harp.querySelector('.rgm-h'+i),
    peg:harp.querySelector('.rgm-p'+i),x:s.x,top:hb.tops[i],bot:hb.bots[i],amp:0,t0:0,ph:0}));
  const fx=mk('div','rgm-fx');

  /* ---------- layout ---------- */
  let LY={W:0,H:0};
  function insets(){ const p=document.createElement('div'); p.style.cssText='position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;padding:var(--st,0px) var(--sr,0px) var(--sb,0px) var(--sl,0px)';
    root.appendChild(p); const cs=getComputedStyle(p); const o={l:parseFloat(cs.paddingLeft)||0,r:parseFloat(cs.paddingRight)||0,t:parseFloat(cs.paddingTop)||0,b:parseFloat(cs.paddingBottom)||0}; p.remove(); return o }
  const px=(e,x,y,w,h)=>{e.style.left=Math.round(x)+'px';e.style.top=Math.round(y)+'px';e.style.width=Math.round(w)+'px';e.style.height=Math.round(h)+'px'};
  function layout(force){
    const W=root.clientWidth, H=root.clientHeight; if(!W||!H) return; if(!force&&W===LY.W&&H===LY.H) return;
    const s=insets();
    const L=s.l+8, Rr=W-s.r-8, B=H-s.b-6, T=s.t+6;
    const leftCol=s.l+80, rightCol=W-s.r-80, LYb=s.t+200, RYb=s.t+146;   // the host keeps round buttons in the top corners
    // --- piano, bottom left ---
    const pTop=Math.round(Math.min(Math.max(H*.5,LYb),H*.62)), pH=B-pTop, pL=L, pR=Math.round(L+(Rr-L)*.64), pW=pR-pL;
    px(piano,pL,pTop,pW,pH);
    const board=Math.round(clamp(pH*.13,18,30)), pad=Math.round(clamp(pW*.018,8,14)), bot=Math.round(clamp(pH*.06,8,14));
    const kW=pW-pad*2, kH=pH-board-bot, wW=kW/8, gap=clamp(wW*.07,3,6);
    px(keysEl,pad,board,kW,kH); px(felt,pad,board-6,kW,5);
    const sc=Math.round(clamp(board*.34,6,10)); px(screws[0],pad*.6+2,board*.36-sc/2,sc,sc); px(screws[1],pW-pad*.6-2-sc,board*.36-sc/2,sc,sc);
    const nS=Math.round(clamp(wW*.5,22,38));
    wk.forEach((d,i)=>{ px(d,i*wW+gap/2,0,wW-gap,kH); const n=d.firstChild; n.style.width=n.style.height=nS+'px'; n.style.bottom=Math.round(kH*.08+4)+'px'; n.style.fontSize=Math.round(nS*.62)+'px' });
    const bW=wW*.56, bH=kH*.58;
    bk.forEach((d,j)=>px(d,BLACK[j].x*wW-bW/2,0,bW,bH));
    const mS=Math.round(clamp(wW*.62,30,46));
    LY={W,H,s,pL,pTop,pW,pH,board,pad,kW,kH,wW,bW,bH,mS};
    marker.style.width=marker.style.height=mS+'px'; marker.style.top=Math.round(-mS*.62)+'px'; placeMarker();
    // --- harp, bottom right ---
    const hx0=pR+12, hy0=RYb, aw=Rr-hx0, ah=B-hy0;
    let hh=Math.min(ah,aw*250/240), hw=hh*240/250;
    const hx=hx0+(aw-hw)/2, hy=B-hh; px(harp,hx,hy,hw,hh); LY.harp={x:hx,y:hy,w:hw,h:hh};
    // --- speaker on the wall above the harp ---
    const sx0=hx0, sx1=Math.min(rightCol,Rr), sh=Math.min(118,hy-T-8), sw=sh*80/112;
    if(sh>54&&sx1-sx0>sw+6){ speaker.style.display=''; px(speaker,sx0+(sx1-sx0-sw)/2,T+Math.max(0,(hy-T-8-sh)*.45),sw,sh) } else speaker.style.display='none';
    // --- top row over the piano: drum, DJ Catnip's booth, the play button ---
    const tL=leftCol+4, tR=pR, tW=tR-tL, tH=pTop-T;
    const u=clamp(Math.min(tW/450,tH/194),.55,1.25);
    const dW=112*u, dH=dW*112/120; px(drum,tL,pTop+4-dH,dW,dH); LY.drum={x:tL,y:pTop+4-dH,w:dW,h:dH};
    const plS=Math.max(56,66*u); px(play,tR-plS-6,T+tH*.5-plS/2,plS,plS);
    const boW=200*u, boH=boW*80/220, boX=(tL+dW+(tR-plS-6))/2-boW/2, boY=pTop+3-boH; px(booth,boX,boY,boW,boH);
    const cH=(catImg?172:152)*u, cW=cH*catAspect, cBot=boY+(catImg?62:44)*u;
    px(cat,boX+boW/2-cW/2,cBot-cH,cW,cH);
    if(catImg) paws.style.display='none'; else { paws.style.display=''; px(paws,boX+boW/2-60*u,boY-11*u,120*u,22*u) }
    const nbS=58*u; px(nextB,Math.max(tL+dW*.25,boX+boW/2-cW/2-nbS*.92),Math.max(T+50*u,cBot-cH+cH*.22-nbS*.5),nbS,nbS*66/72);
    LY.cat={x:boX+boW/2,y:cBot-cH};
    drawBg(W,H,s,pTop);
  }
  function drawBg(W,H,s,pTop){
    bg.setAttribute('width',W); bg.setAttribute('height',H); bg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const fy=Math.round(H*.83);
    let seed=7; const rn=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    const cols=['#f9a8d4','#c4b5fd','#93c5fd','#fcd34d','#86efac','#fdba74'];
    let deco='';
    const n=Math.round(W*H/7000);
    for(let i=0;i<n;i++){ const x=rn()*W, y=12+rn()*(fy-30), c=cols[Math.floor(rn()*cols.length)], k=rn();
      if(k<.4) deco+=`<path d="${starPath(x,y,6+rn()*4,3+rn()*1.5)}" fill="${c}" opacity=".28" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
      else if(k<.75) deco+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rn()*30-15).toFixed(0)}) scale(${(.55+rn()*.35).toFixed(2)})" fill="${c}" opacity=".3"><ellipse cx="0" cy="12" rx="5.5" ry="4.2" transform="rotate(-20 0 12)"/><rect x="3.6" y="-6" width="2.4" height="18" rx="1.2"/><path d="M4.8 -6c3 2 7 2.5 6.6 8-1-2.6-3.6-3.4-6.6-3.6z"/></g>`;
      else deco+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2+rn()*3).toFixed(1)}" fill="${c}" opacity=".3"/>`;
    }
    let tw=''; for(let i=0;i<7;i++){ const x=W*(.08+rn()*.84), y=20+rn()*(pTop*.8); tw+=`<path class="rgm-tw" style="animation-delay:${(rn()*2.4).toFixed(2)}s" d="${starPath(x,y,7,2.6,4)}" fill="#fff"/>` }
    // bunting across the top
    const bx0=s.l+86, bx1=W-s.r-86, by=s.t+4, sag=26; let bunt='';
    if(bx1-bx0>120){ bunt+=`<path d="M${bx0} ${by} Q${(bx0+bx1)/2} ${by+sag*2} ${bx1} ${by}" stroke="#d9b8ee" stroke-width="2" fill="none"/>`;
      const nf=Math.max(5,Math.round((bx1-bx0)/52)); const fc=['#ffb1da','#ffe27c','#a0dff7','#a5e6a2','#c9a9f6','#ffc086'];
      for(let i=1;i<nf;i++){ const t=i/nf, x=(1-t)*(1-t)*bx0+2*(1-t)*t*(bx0+bx1)/2+t*t*bx1, y=(1-t)*(1-t)*by+2*(1-t)*t*(by+sag*2)+t*t*by, c=fc[i%fc.length];
        bunt+=`<path d="M${(x-11).toFixed(1)} ${(y-1).toFixed(1)} L${(x+11).toFixed(1)} ${(y-1).toFixed(1)} L${x.toFixed(1)} ${(y+22).toFixed(1)}Z" fill="${c}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M${(x-6).toFixed(1)} ${(y+2).toFixed(1)} L${(x-1).toFixed(1)} ${(y+2).toFixed(1)} L${(x-2.5).toFixed(1)} ${(y+9).toFixed(1)}Z" fill="#fff" opacity=".55"/>` } }
    let planks=''; for(let x=-40+(fy%37);x<W;x+=74) planks+=`<path d="M${x} ${fy+6} L${x-26} ${H}" stroke="#e9bfa6" stroke-width="1.5" opacity=".6"/>`;
    bg.innerHTML=`<defs>
      <linearGradient id="${ID}wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde6f3"/><stop offset=".55" stop-color="#f3e6ff"/><stop offset="1" stop-color="#e6efff"/></linearGradient>
      <radialGradient id="${ID}spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${ID}floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3cf"/><stop offset="1" stop-color="#f6cdb6"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#${ID}wall)"/>${deco}
      <ellipse cx="${LY.cat?LY.cat.x:W*.4}" cy="${pTop*.55}" rx="${Math.min(W*.22,190)}" ry="${pTop*.6}" fill="url(#${ID}spot)"/>
      <ellipse cx="${LY.harp?LY.harp.x+LY.harp.w*.5:W*.8}" cy="${H*.6}" rx="${LY.harp?LY.harp.w*.65:120}" ry="${H*.38}" fill="url(#${ID}spot)" opacity=".7"/>
      ${tw}${bunt}
      <rect y="${fy}" width="${W}" height="${H-fy}" fill="url(#${ID}floor)"/>${planks}
      <rect y="${fy-3}" width="${W}" height="7" rx="3" fill="#fff" opacity=".85"/>`;
  }

  /* ---------- audio ---------- */
  let ctx=null, master=null, revIn=null, noiseBuf=null, ksBufs=null;
  function audio(){
    if(dead) return null;
    if(!ctx){
      const C=window.AudioContext||window.webkitAudioContext; if(!C) return null;
      try{ try{ctx=new C({latencyHint:'interactive'})}catch(e){ctx=new C()} }catch(e){ ctx=null; return null }
      try{
        const comp=ctx.createDynamicsCompressor(); comp.threshold.value=-14; comp.knee.value=12; comp.ratio.value=4; comp.attack.value=.003; comp.release.value=.25;
        master=ctx.createGain(); master.gain.value=.85; master.connect(comp); comp.connect(ctx.destination);
        // a soft room: generated stereo impulse, darker towards the tail
        const sr=ctx.sampleRate, len=Math.floor(sr*2.2), ir=ctx.createBuffer(2,len,sr);
        for(let c=0;c<2;c++){ const d=ir.getChannelData(c); let lp=0;
          for(let i=0;i<len;i++){ const t=i/len, a=.75-.6*t; lp=lp*a+(Math.random()*2-1)*(1-a); d[i]=lp*Math.pow(1-t,2.6)*(i<sr*.012?i/(sr*.012):1)*2.2 } }
        const conv=ctx.createConvolver(); conv.buffer=ir; const wet=ctx.createGain(); wet.gain.value=.34;
        revIn=ctx.createGain(); revIn.connect(conv); conv.connect(wet); wet.connect(comp);
        noiseBuf=ctx.createBuffer(1,Math.floor(sr*.4),sr); const nd=noiseBuf.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
      }catch(e){ console.warn('rg-music audio',e) }
    }
    if(ctx.state==='suspended'){ try{ const p=ctx.resume(); if(p&&p.catch) p.catch(()=>{}) }catch(e){} }
    return ctx;
  }
  function route(node,pan,rev){
    let n=node;
    if(pan&&ctx.createStereoPanner){ const p=ctx.createStereoPanner(); p.pan.value=pan; node.connect(p); n=p }
    n.connect(master);
    if(rev&&revIn){ const s=ctx.createGain(); s.gain.value=rev; n.connect(s); s.connect(revIn) }
  }
  function hold(param,t){ if(param.cancelAndHoldAtTime){ try{param.cancelAndHoldAtTime(t);return}catch(e){} } const v=param.value; param.cancelScheduledValues(t); param.setValueAtTime(v,t) }
  const voices=[];
  // warm piano-ish voice: triangle + detuned sine + a soft octave partial, a filter that closes as the note rings
  function pianoNote(m,vel,pan){
    const c=audio(); if(!c||!master) return null;
    const t=c.currentTime+.005, f=mtof(m), pk=.27*vel*(m>68?.88:1);
    const v=c.createGain(); v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(pk,t+.012);
    v.gain.setTargetAtTime(pk*.42,t+.014,.2); v.gain.setTargetAtTime(0,t+.45,1.5);
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=.6;
    lp.frequency.setValueAtTime(Math.min(9000,f*9),t); lp.frequency.setTargetAtTime(Math.max(800,f*2.6),t+.01,.4);
    const os=[], add=(type,fr,det,g,tau)=>{ const o=c.createOscillator(); o.type=type; o.frequency.value=fr; if(det) o.detune.value=det;
      const gg=c.createGain(); gg.gain.setValueAtTime(g,t); if(tau) gg.gain.setTargetAtTime(0,t+.005,tau); o.connect(gg); gg.connect(lp); o.start(t); o.stop(t+7); os.push(o) };
    add('triangle',f,0,.55); add('sine',f,5,.7); add('sine',f*2,-4,.2,.35); add('sine',f*3,3,.07,.09);
    lp.connect(v); route(v,pan,.3);
    const voice={off(){ if(voice.done) return; voice.done=true; const now=c.currentTime, rt=Math.max(now,t+.12);
      try{ hold(v.gain,rt); v.gain.setTargetAtTime(0,rt,.24); os.forEach(o=>o.stop(rt+1.6)) }catch(e){} }};
    voices.push(voice); if(voices.length>18) voices.shift().off();
    return voice;
  }
  function bassNote(m){
    const c=audio(); if(!c||!master) return; const t=c.currentTime+.005, f=mtof(m);
    const v=c.createGain(); v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(.2,t+.03); v.gain.setTargetAtTime(0,t+.08,.5);
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=900;
    [['sine',f,.8],['triangle',f*2,.18]].forEach(([ty,fr,g])=>{const o=c.createOscillator(),gg=c.createGain();o.type=ty;o.frequency.value=fr;gg.gain.value=g;o.connect(gg);gg.connect(lp);o.start(t);o.stop(t+3)});
    lp.connect(v); route(v,-.1,.2);
  }
  function chime(ms,gap,vol){
    const c=audio(); if(!c||!master) return; const t0=c.currentTime+.01;
    ms.forEach((m,i)=>{ const t=t0+i*gap; [[1,vol],[2.01,vol*.3]].forEach(([k,g])=>{ const o=c.createOscillator(),gg=c.createGain(); o.type='sine'; o.frequency.value=mtof(m)*k;
      gg.gain.setValueAtTime(0,t); gg.gain.linearRampToValueAtTime(g,t+.006); gg.gain.setTargetAtTime(0,t+.01,k>1?.12:.4); o.connect(gg); route(gg,.15,.5); o.start(t); o.stop(t+2.5) }) });
  }
  // Karplus-Strong plucked strings, rendered once into buffers
  function makeKS(){
    const c=audio(); if(!c) return null; if(ksBufs) return ksBufs;
    const sr=c.sampleRate;
    ksBufs=HARP.map((s,si)=>{
      const f=mtof(s.m), N=Math.max(4,Math.round(sr/f-.5)), dur=3.2, len=Math.floor(sr*dur);
      const buf=c.createBuffer(1,len,sr), d=buf.getChannelData(0), ring=new Float32Array(N), ex=new Float32Array(N);
      let lp=0, mean=0; for(let i=0;i<N;i++){ lp=lp*.45+(Math.random()*2-1)*.55; ex[i]=lp; mean+=lp } mean/=N;
      const off=Math.max(1,Math.floor(N*.18));       // pluck position (comb) for a rounder harp tone
      for(let i=0;i<N;i++) ring[i]=(ex[i]-mean)-.85*(ex[(i-off+N)%N]-mean);
      const T60=3.0-si*.18, rho=Math.pow(.001,1/(f*T60));
      let idx=0, mx=1e-6; const w=2*Math.PI*f/sr, att=sr*.0015;
      for(let i=0;i<len;i++){ const a=ring[idx], b=ring[idx+1===N?0:idx+1]; let y=a;
        ring[idx]=rho*.5*(a+b); idx=idx+1===N?0:idx+1;
        y+= .22*Math.sin(w*i)*Math.exp(-i/(sr*.9));   // a little sine body
        if(i<att) y*=i/att; d[i]=y; const ay=y<0?-y:y; if(ay>mx) mx=ay }
      const k=.9/mx, fade=Math.floor(sr*.25); for(let i=0;i<len;i++){ d[i]*=k; if(i>len-fade) d[i]*=(len-i)/fade }
      return buf });
    return ksBufs;
  }
  const ringing=[];
  function pluck(i,vel){
    const c=audio(); if(!c||!master) return; const bufs=makeKS(); if(!bufs) return;
    const t=c.currentTime+.003;
    if(ringing[i]){ try{ const g=ringing[i].g.gain; hold(g,t); g.setTargetAtTime(0,t,.02); ringing[i].src.stop(t+.15) }catch(e){} }
    const src=c.createBufferSource(); src.buffer=bufs[i];
    const g=c.createGain(); g.gain.value=.5*vel;
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2600+vel*2200; lp.Q.value=.3;
    src.connect(lp); lp.connect(g); route(g,.3,.42); src.start(t);
    ringing[i]={src,g};
    src.onended=()=>{ if(ringing[i]&&ringing[i].src===src) ringing[i]=null };
  }
  function drumHit(center){
    const c=audio(); if(!c||!master) return; const t=c.currentTime+.004, edge=1-center, f0=128+edge*90;
    const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(f0*1.5,t); o.frequency.exponentialRampToValueAtTime(f0,t+.03); o.frequency.exponentialRampToValueAtTime(f0*.55,t+.35);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.75,t+.004); g.gain.setTargetAtTime(0,t+.02,.15+center*.08); o.connect(g); route(g,-.3,.16); o.start(t); o.stop(t+1.2);
    const o2=c.createOscillator(), g2=c.createGain(); o2.type='triangle'; o2.frequency.value=f0*2.4; g2.gain.setValueAtTime(.12+edge*.12,t); g2.gain.setTargetAtTime(0,t+.002,.04);
    o2.connect(g2); route(g2,-.3,.1); o2.start(t); o2.stop(t+.4);
    if(noiseBuf){ const n=c.createBufferSource(), bp=c.createBiquadFilter(), gn=c.createGain(); n.buffer=noiseBuf; bp.type='bandpass'; bp.frequency.value=900+edge*1800; bp.Q.value=.9;
      gn.gain.setValueAtTime(.22+edge*.2,t); gn.gain.setTargetAtTime(0,t+.003,.03+edge*.02); n.connect(bp); bp.connect(gn); route(gn,-.3,.12); n.start(t); n.stop(t+.35) }
  }

  /* ---------- little visual effects ---------- */
  let bopT=0;
  function bop(){
    const now=performance.now(); if(now-bopT<120) return; bopT=now;
    cat.classList.remove('rgm-bop'); void cat.offsetWidth; cat.classList.add('rgm-bop');
    speaker.classList.remove('rgm-thump'); void speaker.offsetWidth; speaker.classList.add('rgm-thump');
  }
  function floatNote(x,y,color,size){
    if(fx.childElementCount>40) fx.firstElementChild.remove();
    const n=document.createElement('div'); n.className='rgm-note'; const sz=size||28;
    n.style.cssText=`left:${x-sz/2}px;top:${y-sz/2}px;width:${sz}px;height:${sz}px;--dx:${Math.round(Math.random()*44-22)}px`;
    n.innerHTML=NOTE_SVG(color); fx.appendChild(n); n.addEventListener('animationend',()=>n.remove());
  }
  function numBubble(i,big){
    if(fx.childElementCount>40) fx.firstElementChild.remove();
    const k=KEYS[i], kx=LY.pL+LY.pad+(i+.5)*LY.wW, ky=LY.pTop+LY.board, sz=Math.round(clamp(LY.wW*(big?.9:.62),30,big?72:46));
    const b=document.createElement('div'); b.className='rgm-numfx'+(big?' rgm-big':'');
    b.style.cssText=`--l:${k.l};--c:${k.c};--d:${k.d};--t:${k.t};left:${kx-sz/2}px;top:${ky-sz*.9}px;width:${sz}px;height:${sz}px;font-size:${Math.round(sz*.6)}px`;
    b.textContent=String(i+1); fx.appendChild(b); b.addEventListener('animationend',()=>b.remove());
  }
  function sparkles(x,y,n,colors){
    for(let j=0;j<n;j++){ if(fx.childElementCount>60) break;
      const s=document.createElement('div'); s.className='rgm-spark'; const a=Math.random()*Math.PI*2, r=30+Math.random()*40, sz=10+Math.random()*10;
      s.style.cssText=`left:${x-sz/2}px;top:${y-sz/2}px;width:${sz}px;height:${sz}px;--dx:${Math.cos(a)*r}px;--dy:${Math.sin(a)*r-10}px`;
      s.innerHTML=`<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="${starPath(10,10,9.5,4)}" fill="${colors[j%colors.length]}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
      fx.appendChild(s); s.addEventListener('animationend',()=>s.remove()) }
  }

  /* ---------- words: each instrument says its name once; long-press a key for its colour + number ---------- */
  const named={};
  function nameOnce(k){ if(named[k]) return; named[k]=1; if(PA.on) return; say(NAMES[k][0],NAMES[k][1]) }
  function sayKey(i){ say(`${KEYS[i].en}! ${NUM_EN[i]}!`,`${KEYS[i].he}! ${NUM_HE[i]}!`); numBubble(i,true) }

  /* ---------- piano ---------- */
  const keyCount=new Map();
  function keyEl(k){ return k.b? bk[k.i] : wk[k.i] }
  function keyAt(e){
    const r=R(keysEl), [X,Y]=P(e); if(!r.width||!r.height) return null;
    const x=(X-r.left)/r.width*LY.kW, y=(Y-r.top)/r.height*LY.kH;
    if(x<0||x>=LY.kW||y<-LY.board||y>LY.kH+10) return null;
    if(y<LY.bH) for(let j=0;j<BLACK.length;j++){ if(Math.abs(x-BLACK[j].x*LY.wW)<=LY.bW/2) return {b:1,i:j} }
    return {b:0,i:clamp(Math.floor(x/LY.wW),0,7)};
  }
  const same=(a,b)=>a&&b&&a.b===b.b&&a.i===b.i;
  const seq=[]; let countT=0;
  function pressKey(k,vel){
    const el_=keyEl(k), id=(k.b?'b':'w')+k.i, n=(keyCount.get(id)||0)+1; keyCount.set(id,n); el_.classList.add('rgm-on');
    const m=k.b?BLACK[k.i].m:WHITE_MIDI[k.i], pan=((k.b?BLACK[k.i].x:k.i+.5)/8-.5)*.5-.15;
    const v=pianoNote(m,vel,pan);
    const kx=LY.pL+LY.pad+(k.b?BLACK[k.i].x:k.i+.5)*LY.wW, ky=LY.pTop+LY.board;
    floatNote(kx+(Math.random()*16-8),ky-8,k.b?'#9b84c6':KEYS[k.i].d,Math.round(clamp(LY.wW*.45,22,32)));
    if(!k.b){ numBubble(k.i); seq.push(k.i); if(seq.length>8) seq.shift(); checkCount() }
    bop(); nameOnce('piano');
    if(!k.b) paKey(k.i); else paKey(-1);
    return v;
  }
  function releaseKey(k,voice){
    if(!k) return; const id=(k.b?'b':'w')+k.i, n=Math.max(0,(keyCount.get(id)||0)-1); keyCount.set(id,n);
    if(!n) keyEl(k).classList.remove('rgm-on'); if(voice) voice.off();
  }
  function checkCount(){
    if(seq.length<8||PA.on||performance.now()-countT<15000) return;
    const up=seq.every((v,j)=>v===j), down=seq.every((v,j)=>v===7-j); if(!up&&!down) return;
    countT=performance.now(); seq.length=0;
    later(()=>{
      if(up) say('One, two, three, four, five, six, seven, eight! You counted to eight!','אחת, שתיים, שלוש, ארבע, חמש, שש, שבע, שמונה! ספרת עד שמונה!');
      else say('Eight, seven, six, five, four, three, two, one! Wow!','שמונה, שבע, שש, חמש, ארבע, שלוש, שתיים, אחת! וואו!');
      for(let j=0;j<8;j++){ const i=up?j:7-j; later(()=>{ numBubble(i,true); wk[i].classList.add('rgm-on'); later(()=>{ if(!keyCount.get('w'+i)) wk[i].classList.remove('rgm-on') },260) },j*420) }
      safe(()=>api.confetti&&api.confetti(40));
    },500);
  }

  /* ---------- harp ---------- */
  function harpPt(e){ const r=R(harp), [X,Y]=P(e); return [(X-r.left)/r.width*240,(Y-r.top)/r.height*250] }
  function pluckStr(i,vel){
    pluck(i,vel); const s=hStr[i]; s.amp=clamp(5+vel*4,5,9); s.t0=performance.now(); s.ph=Math.random()*6;
    if(!raf) raf=requestAnimationFrame(tick);
    const sc=LY.harp.w/240; floatNote(LY.harp.x+s.x*sc,LY.harp.y+s.top*sc+6,HARP[i].c,Math.round(clamp(sc*26,20,30)));
    bop(); nameOnce('harp');
  }
  function tick(now){
    raf=0; if(dead) return; let any=false;
    hStr.forEach((s,i)=>{ if(s.amp<=0) return;
      const t=(now-s.t0)/1000, env=Math.exp(-t/.55), a=s.amp*env;
      if(a<.15){ s.amp=0; setStr(s,0,0); return } any=true;
      const dx=a*Math.sin(s.ph+t*2*Math.PI*(13+i*1.6)); setStr(s,dx,Math.min(1,a/6)) });
    if(any) raf=requestAnimationFrame(tick);
  }
  function setStr(s,dx,glow){
    const mid=(s.top+s.bot)/2;
    s.main.setAttribute('d',`M${s.x} ${s.top}Q${(s.x+dx*2).toFixed(2)} ${mid} ${s.x} ${s.bot}`);
    s.ghost.setAttribute('d',`M${s.x} ${s.top}Q${(s.x-dx*1.6).toFixed(2)} ${mid} ${s.x} ${s.bot}`);
    s.glow.setAttribute('d',`M${s.x} ${s.top}Q${(s.x+dx).toFixed(2)} ${mid} ${s.x} ${s.bot}`);
    s.ghost.setAttribute('opacity',(glow*.45).toFixed(2)); s.glow.setAttribute('opacity',(glow*.55).toFixed(2));
    s.peg.setAttribute('r',(3.6+glow*1.6).toFixed(2));
  }
  function harpDown(p,e){
    const [x,y]=harpPt(e); p.hx=x; p.hy=y; let best=-1,bd=15;
    hStr.forEach((s,i)=>{ const d=Math.abs(x-s.x); if(d<bd&&y>s.top-12&&y<s.bot+12){bd=d;best=i} });
    if(best>=0){ pluckStr(best,.9); p.last=best }
  }
  function harpMove(p,e){
    const [x,y]=harpPt(e), x0=p.hx; p.hx=x; p.hy=y;
    if(x===x0) return; const lo=Math.min(x0,x), hi=Math.max(x0,x), dir=x>x0?1:-1, speed=Math.min(1,Math.abs(x-x0)/30);
    const hit=[]; hStr.forEach((s,i)=>{ if(s.x>lo&&s.x<=hi&&y>s.top-14&&y<s.bot+14&&!(p.last===i&&Math.abs(x-s.x)<4)) hit.push(i) });
    if(dir<0) hit.reverse();
    hit.forEach((i,j)=>{ if(j===0) pluckStr(i,.7+speed*.3); else later(()=>pluckStr(i,.7+speed*.3),j*18); p.last=i });
  }

  /* ---------- drum ---------- */
  function drumDown(e){
    const r=R(drum), [X,Y]=P(e), x=(X-r.left)/r.width*120, y=(Y-r.top)/r.height*112;
    const dd=Math.hypot((x-60)/48,(y-34)/16), center=clamp(1-dd,0,1);
    drumHit(Math.min(1,center*1.3)); nameOnce('drum'); bop();
    drum.classList.remove('rgm-hit'); void drum.offsetWidth; drum.classList.add('rgm-hit');
    const rp=document.createElementNS('http://www.w3.org/2000/svg','ellipse'); rp.setAttribute('class','rgm-ripple');
    rp.setAttribute('cx',60); rp.setAttribute('cy',34); rp.setAttribute('rx',44); rp.setAttribute('ry',14); rp.setAttribute('fill','none'); rp.setAttribute('stroke','#fff'); rp.setAttribute('stroke-width',3);
    drumSvg.appendChild(rp); rp.addEventListener('animationend',()=>rp.remove());
    floatNote(LY.drum.x+LY.drum.w*.5+(Math.random()*20-10),LY.drum.y+4,'#ff9ec7',26);
  }

  /* ---------- play along with DJ Catnip ---------- */
  const PA={on:false,i:0,wrong:0,idleT:0,hints:0};
  let awarded=false, catHi=false;
  function placeMarker(){
    if(!LY.wW) return; const i=PA.on?SONG[PA.i]:0;
    marker.style.left=Math.round(LY.pad+(i+.5)*LY.wW-LY.mS/2)+'px';
  }
  function setTarget(){
    wk.forEach(d=>d.classList.remove('rgm-next'));
    if(!PA.on) return; const i=SONG[PA.i], k=KEYS[i];
    const d=wk[i]; d.classList.remove('rgm-next'); void d.offsetWidth; d.classList.add('rgm-next'); placeMarker();
    nbCirc.setAttribute('fill',k.c); nbCirc.setAttribute('stroke',k.d); nbText.setAttribute('fill',k.t); nbText.textContent=String(i+1);
    nextB.classList.remove('rgm-new'); void nextB.offsetWidth; nextB.classList.add('rgm-new');
    const line=Math.floor(PA.i/7); bStars.forEach((s,j)=>{ s.classList.toggle('rgm-cur',j===line); s.setAttribute('fill',j<line?`url(#${ID}gold)`:'#fff'); s.setAttribute('fill-opacity',j<line?'1':'.6') });
    idle();
  }
  function idle(){
    unlater(PA.idleT); if(!PA.on) return;
    PA.idleT=later(()=>{ if(!PA.on) return; hint(); if(PA.hints<6) idle() },PA.i===0?7000:6000);
  }
  function hint(){ const i=SONG[PA.i]; PA.hints++; say(`${KEYS[i].en}! ${NUM_EN[i]}!`,`${KEYS[i].he}! מספר ${NUM_HE[i]}!`);
    const d=wk[i]; d.classList.remove('rgm-wig'); void d.offsetWidth; d.classList.add('rgm-wig') }
  function paStart(){
    PA.on=true; PA.i=0; PA.wrong=0; PA.hints=0; root.classList.add('rgm-pa');
    say("Let's play Twinkle Twinkle Little Star! Tap the shiny key!",'בואי ננגן ביחד "טווינקל טווינקל ליטל סטאר"! לחצי על הקליד שזוהר!');
    setTarget();
  }
  function paStop(){
    PA.on=false; unlater(PA.idleT); root.classList.remove('rgm-pa'); wk.forEach(d=>d.classList.remove('rgm-next'));
    bStars.forEach(s=>{ s.classList.remove('rgm-cur') });
  }
  function paKey(i){
    if(!PA.on) return;
    if(i===SONG[PA.i]){
      if(PA.i%2===0) bassNote(BASS[PA.i]);
      PA.wrong=0; PA.hints=0; PA.i++;
      const kx=LY.pL+LY.pad+(i+.5)*LY.wW, ky=LY.pTop+LY.board+LY.kH*.35; sparkles(kx,ky,4,['#fff6a8','#ffd34d',KEYS[i].c]);
      if(PA.i>=SONG.length){ finish(); return }
      if(PA.i%7===0){ const line=PA.i/7-1, st=bStars[line]; st.setAttribute('fill',`url(#${ID}gold)`); st.setAttribute('fill-opacity','1');
        st.classList.remove('rgm-pop'); void st.getBBox; st.classList.add('rgm-pop'); later(()=>chime([84,88,91],.06,.06),120) }
      setTarget();
    } else {
      PA.wrong++; const d=wk[SONG[PA.i]]; d.classList.remove('rgm-wig'); void d.offsetWidth; d.classList.add('rgm-wig');
      if(PA.wrong>=3){ PA.wrong=0; hint() }
      idle();
    }
  }
  function finish(){
    const lastLine=bStars[5]; if(lastLine){ lastLine.setAttribute('fill',`url(#${ID}gold)`); lastLine.setAttribute('fill-opacity','1') }
    paStop(); bStars.forEach(s=>{ s.setAttribute('fill',`url(#${ID}gold)`); s.setAttribute('fill-opacity','1'); s.classList.add('rgm-cur') });
    later(()=>{
      [60,64,67,72].forEach((m,j)=>later(()=>{ const v=pianoNote(m,.7,0); later(()=>v&&v.off(),900); },j*110));
      [0,1,2,3,4,5].forEach(j=>later(()=>pluckStr(j,.8),520+j*60));
      safe(()=>api.confetti&&api.confetti(160));
      if(!awarded){ awarded=true; safe(()=>api.award&&api.award()) }
      say('Hooray! You played Twinkle Twinkle Little Star!','הידד! ניגנת את כל השיר! כל הכבוד!');
      later(()=>bStars.forEach(s=>s.classList.remove('rgm-cur')),3500);
    },380);
  }
  function tapPlay(){
    play.classList.add('rgm-press'); later(()=>play.classList.remove('rgm-press'),160);
    safe(()=>api.SFX&&api.SFX.tap&&api.SFX.tap());
    if(PA.on){ paStop(); say('OK! Play anything you like!','בסדר! נגני מה שבא לך!') } else paStart();
  }
  function tapCat(){
    bop(); chime([79,84],.08,.05);
    if(PA.on){ hint(); return }
    if(!catHi){ catHi=true; say("Hi! I'm DJ Catnip! Tap the music button and play with me!","היי! אני די-ג'יי קטניפ! לחצי על כפתור המוזיקה ונגני איתי!") }
    else { play.style.animation='none'; void play.offsetWidth; play.style.animation='' }
  }

  /* ---------- pointers (multi-touch) ---------- */
  const ptrs=new Map();
  function inside(node,e,padPx){ const r=R(node), [X,Y]=P(e), p=padPx||0; return X>=r.left-p&&X<=r.left+r.width+p&&Y>=r.top-p&&Y<=r.top+r.height+p }
  function onDown(e){
    if(dead) return; if(e.button>0) return;
    if(e.cancelable) e.preventDefault(); audio();
    const t=e.target;
    if(t.closest&&t.closest('.rgm-play')){ tapPlay(); return }
    let p=null;
    if(inside(piano,e)){
      p={kind:'piano',key:null,voice:null};
      const k=keyAt(e); if(k){ p.key=k; p.voice=pressKey(k,.95); if(!k.b){ const i=k.i; p.lp=later(()=>{ if(same(p.key,{b:0,i})) sayKey(i) },650) } }
    } else if(inside(drum,e)&&(()=>{const r=R(drum),[X,Y]=P(e);return (Y-r.top)/r.height>.12})()){ drumDown(e); return }
    else if(inside(harp,e,6)){ p={kind:'harp'}; harpDown(p,e) }
    else if(t.closest&&t.closest('.rgm-cat')||inside(booth,e)){ tapCat(); return }
    if(p){ ptrs.set(e.pointerId,p); try{root.setPointerCapture(e.pointerId)}catch(err){} }
  }
  function onMove(e){
    const p=ptrs.get(e.pointerId); if(!p) return;
    if(p.kind==='piano'){
      const k=keyAt(e); if(same(k,p.key)) return;
      releaseKey(p.key,p.voice); p.key=null; p.voice=null; unlater(p.lp);
      if(k){ p.key=k; p.voice=pressKey(k,.78) }
    } else if(p.kind==='harp') harpMove(p,e);
  }
  function onUp(e){
    const p=ptrs.get(e.pointerId); if(!p) return; ptrs.delete(e.pointerId);
    if(p.kind==='piano'){ releaseKey(p.key,p.voice); unlater(p.lp) }
  }
  const resume=()=>{ if(ctx&&ctx.state==='suspended'){ try{ctx.resume()}catch(e){} } };
  const noMenu=e=>e.preventDefault();
  root.addEventListener('pointerdown',onDown);
  root.addEventListener('pointermove',onMove);
  root.addEventListener('pointerup',onUp);
  root.addEventListener('pointercancel',onUp);
  root.addEventListener('lostpointercapture',onUp);
  root.addEventListener('touchend',resume,{passive:true});
  root.addEventListener('contextmenu',noMenu);

  /* ---------- size ---------- */
  let ro=null, rq=0;
  const onResize=()=>{ if(rq||dead) return; rq=requestAnimationFrame(()=>{ rq=0; layout() }) };
  if(window.ResizeObserver){ ro=new ResizeObserver(onResize); ro.observe(root) } else window.addEventListener('resize',onResize);
  layout(true);
  hStr.forEach(s=>setStr(s,0,0));

  return {destroy(){
    if(dead) return; dead=true;
    timers.forEach(clearTimeout); timers.clear(); if(raf) cancelAnimationFrame(raf); raf=0; if(rq) cancelAnimationFrame(rq); rq=0;
    if(ro) ro.disconnect(); else window.removeEventListener('resize',onResize);
    root.removeEventListener('pointerdown',onDown); root.removeEventListener('pointermove',onMove); root.removeEventListener('pointerup',onUp);
    root.removeEventListener('pointercancel',onUp); root.removeEventListener('lostpointercapture',onUp); root.removeEventListener('touchend',resume); root.removeEventListener('contextmenu',noMenu);
    ptrs.clear();
    if(ctx){ const c=ctx; ctx=null; try{ const p=c.close(); if(p&&p.catch) p.catch(()=>{}) }catch(e){} }
    root.remove();
  }};
}

/* ================= SVG art ================= */
function harpSVG(ID){
  // neck: two cubic segments from the pillar top to the shoulder, then a scroll down to the soundbox
  const S1=[[24,58],[66,74],[110,22],[150,28]], S2=[[150,28],[186,33],[204,14],[222,30]];
  const pts=[]; for(let k=0;k<=80;k++){ pts.push(bez(...S1,k/80)); pts.push(bez(...S2,k/80)) }
  const neckY=x=>{ let best=null,bd=1e9; pts.forEach(p=>{ const d=Math.abs(p[0]-x); if(d<bd){bd=d;best=p} }); return best[1] };
  const sbY=x=>238-(x-46)*(140/170);
  const tops=HARP.map(s=>+(neckY(s.x)+6).toFixed(1)), bots=HARP.map(s=>+(sbY(s.x)-9).toFixed(1));
  const neckD=`M24 58C66 74 110 22 150 28C186 33 204 14 222 30C236 42 230 84 214 98`;
  let strings='', pegs='';
  HARP.forEach((s,i)=>{ const t=tops[i], b=bots[i];
    strings+=`<path class="rgm-g${i}" d="M${s.x} ${t}L${s.x} ${b}" stroke="${s.g}" stroke-width="10" stroke-linecap="round" fill="none" opacity="0"/>
      <path class="rgm-h${i}" d="M${s.x} ${t}L${s.x} ${b}" stroke="${s.c}" stroke-width="3" stroke-linecap="round" fill="none" opacity="0"/>
      <path class="rgm-s${i}" d="M${s.x} ${t}L${s.x} ${b}" stroke="${s.c}" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M${s.x-.9} ${t+4}L${s.x-.9} ${b-4}" stroke="#fff" stroke-width=".9" opacity=".55" stroke-linecap="round"/>`;
    pegs+=`<circle class="rgm-p${i}" cx="${s.x}" cy="${t-1}" r="3.6" fill="#ffe08a" stroke="${s.c}" stroke-width="1.6"/>
      <circle cx="${s.x}" cy="${b+2}" r="3.4" fill="${s.c}" stroke="#fff" stroke-width="1.2"/>`;
  });
  const holes=[.3,.52,.74].map(t=>{const x=46+t*170, y=sbY(x); return `<path d="M${x} ${y+3}c-3-3-6-1-4.6 1.4L${x} ${y+8}l4.6-3.6c1.4-2.4-1.6-4.4-4.6-1.4z" fill="#e48e98" opacity=".75"/>`}).join('');
  const svg=`<svg viewBox="0 0 240 250" width="100%" height="100%" style="display:block;overflow:visible">
  <defs>
    <linearGradient id="${ID}hw" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="240" y2="250"><stop offset="0" stop-color="#ffe9d4"/><stop offset=".5" stop-color="#ffc6b0"/><stop offset="1" stop-color="#f0a2a6"/></linearGradient>
    <linearGradient id="${ID}hp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4b0a6"/><stop offset=".45" stop-color="#ffe6d2"/><stop offset="1" stop-color="#f2a8a2"/></linearGradient>
    <radialGradient id="${ID}hh" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff2f8"/><stop offset=".6" stop-color="#ffa6cc"/><stop offset="1" stop-color="#f07ab0"/></radialGradient>
  </defs>
  <ellipse cx="128" cy="243" rx="104" ry="6.5" fill="#b77fa8" opacity=".18"/>
  ${strings}
  <path d="M46 238L214 100" stroke="url(#${ID}hw)" stroke-width="22" stroke-linecap="round"/>
  <path d="M42 232L210 94" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>
  <path d="M52 246L220 108" stroke="#d98c93" stroke-width="2.5" stroke-linecap="round" opacity=".35"/>
  ${holes}
  <path d="M19 62C19 52 33 52 33 62L36 230H16Z" fill="url(#${ID}hp)" stroke="#eea19f" stroke-width="1.2"/>
  <path d="M23.5 64L22 226" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>
  <rect x="9" y="226" width="40" height="15" rx="7.5" fill="url(#${ID}hw)" stroke="#eea19f" stroke-width="1.2"/>
  <rect x="14" y="228.5" width="24" height="3.4" rx="1.7" fill="#fff" opacity=".6"/>
  <path d="${neckD}" stroke="url(#${ID}hw)" stroke-width="14" stroke-linecap="round" fill="none"/>
  <path d="M28 54C68 68 110 18 150 24C184 29 202 10 220 25" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>
  ${pegs}
  <path d="M26 47c-6-5-15-1-12 6 2 4 9 8 12 11 3-3 10-7 12-11 3-7-6-11-12-6z" fill="url(#${ID}hh)" stroke="#fff" stroke-width="1.5"/>
  <ellipse cx="21" cy="50" rx="2.6" ry="1.6" fill="#fff" opacity=".8"/>
  <circle cx="214" cy="98" r="7" fill="url(#${ID}hh)" stroke="#fff" stroke-width="1.5"/>
  <path d="${starPath(120,180,6,2.6)}" fill="#fff" opacity=".0"/>
  </svg>`;
  return {svg,tops,bots};
}

function drumSVG(ID){
  let zig='M12 60'; for(let x=12,k=0;x<=108;x+=8,k++) zig+=`L${x} ${k%2?52:66}`;
  return `<svg viewBox="0 0 120 112" width="100%" height="100%" style="display:block;overflow:visible">
  <defs>
    <linearGradient id="${ID}db" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ad9c6"/><stop offset=".3" stop-color="#c3f2e6"/><stop offset=".55" stop-color="#9fe5d3"/><stop offset="1" stop-color="#5fbfa9"/></linearGradient>
    <radialGradient id="${ID}dh" cx=".42" cy=".35" r=".75"><stop offset="0" stop-color="#fffefa"/><stop offset=".7" stop-color="#fbf1df"/><stop offset="1" stop-color="#f0dcc0"/></radialGradient>
    <clipPath id="${ID}dc"><path d="M12 34L12 86A48 16 0 0 0 108 86L108 34Z"/></clipPath>
  </defs>
  <ellipse cx="60" cy="103" rx="50" ry="7" fill="#9a6fb8" opacity=".2"/>
  <g class="rgm-dall">
  <path d="M12 34L12 86A48 16 0 0 0 108 86L108 34Z" fill="url(#${ID}db)"/>
  <g clip-path="url(#${ID}dc)"><path d="${zig}" stroke="#ff9ec7" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="${zig}" transform="translate(0 -1.6)" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/></g>
  <path d="M12 86A48 16 0 0 0 108 86" stroke="#ffd36e" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${[24,46,74,96].map(x=>`<circle cx="${x}" cy="${x<60?44+ (x-24)*.1:44+(96-x)*.1}" r="3.4" fill="#ffe7a0" stroke="#e8b448" stroke-width="1"/>`).join('')}
  <g class="rgm-dhead"><ellipse cx="60" cy="34" rx="48" ry="16" fill="url(#${ID}dh)" stroke="#ffd36e" stroke-width="5"/>
  <ellipse cx="60" cy="34" rx="18" ry="6" fill="#ffb7d6" opacity=".55"/>
  <ellipse cx="44" cy="29" rx="14" ry="3.5" fill="#fff" opacity=".8"/></g>
  </g></svg>`;
}

function speakerSVG(ID){
  return `<svg viewBox="0 0 80 112" width="100%" height="100%" style="display:block;overflow:visible">
  <defs>
    <linearGradient id="${ID}sb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3eaff"/><stop offset="1" stop-color="#cdb5f4"/></linearGradient>
    <radialGradient id="${ID}sc" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fffaff"/><stop offset=".55" stop-color="#e2d2fb"/><stop offset="1" stop-color="#a98ee2"/></radialGradient>
  </defs>
  <rect x="2" y="100" width="76" height="9" rx="4.5" fill="#f7c4b0" stroke="#e9a994" stroke-width="1"/>
  <rect x="6" y="101.5" width="50" height="2.5" rx="1.2" fill="#fff" opacity=".6"/>
  <rect x="9" y="6" width="62" height="94" rx="13" fill="url(#${ID}sb)" stroke="#b79be6" stroke-width="1.5"/>
  <rect x="13" y="10" width="20" height="5" rx="2.5" fill="#fff" opacity=".7"/>
  <g class="rgm-cone"><circle cx="40" cy="31" r="11" fill="#b79be6"/><circle cx="40" cy="31" r="8.5" fill="url(#${ID}sc)"/><circle cx="40" cy="31" r="3" fill="#fff" opacity=".85"/></g>
  <g class="rgm-cone"><circle cx="40" cy="70" r="23" fill="#b79be6"/><circle cx="40" cy="70" r="20" fill="url(#${ID}sc)"/><circle cx="40" cy="70" r="12" fill="none" stroke="#b79be6" stroke-width="1" opacity=".6"/>
  <circle cx="40" cy="70" r="6" fill="#fff" opacity=".85"/><ellipse cx="33" cy="62" rx="5" ry="3" fill="#fff" opacity=".7"/></g>
  <path d="${starPath(62,16,5,2.2)}" fill="#ffd56b" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>
  </svg>`;
}

function boothSVG(ID){
  const stars=[0,1,2,3,4,5].map(j=>`<path class="rgm-bstar" d="${starPath(35+j*30,52,10.5,4.6)}" fill="#fff" fill-opacity=".6" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>`).join('');
  const rec=(cx,lab)=>`<g transform="translate(${cx} 12) scale(1 .3)"><circle r="30" fill="#5d4c7a"/><g class="rgm-spin"><circle r="30" fill="#4f406b"/>
    <circle r="24" fill="none" stroke="#6d5b8c" stroke-width="1.5"/><circle r="18" fill="none" stroke="#6d5b8c" stroke-width="1.5"/>
    <path d="M0 0L28 -8A30 30 0 0 1 28 8Z" fill="#fff" opacity=".22"/><circle r="10" fill="${lab}"/><circle cx="4" r="2.4" fill="#fff"/></g></g>`;
  return `<svg viewBox="0 0 220 80" width="100%" height="100%" style="display:block;overflow:visible">
  <defs>
    <linearGradient id="${ID}bt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf5ff"/><stop offset="1" stop-color="#e4d1fa"/></linearGradient>
    <linearGradient id="${ID}bf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd2e8"/><stop offset="1" stop-color="#f59cc7"/></linearGradient>
    <radialGradient id="${ID}gold" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".55" stop-color="#ffe066"/><stop offset="1" stop-color="#ffbf2e"/></radialGradient>
  </defs>
  <path d="M10 6Q10 0 18 0H202Q210 0 210 6L214 24H6Z" fill="url(#${ID}bt)" stroke="#d6bdf3" stroke-width="1.2"/>
  ${rec(52,'#ffb1da')}${rec(168,'#9fdff7')}
  <rect x="94" y="7" width="32" height="9" rx="3" fill="#cdb5f4"/><circle cx="102" cy="11.5" r="2.2" fill="#ffe27c"/><circle cx="110" cy="11.5" r="2.2" fill="#a5e6a2"/><circle cx="118" cy="11.5" r="2.2" fill="#ffb1da"/>
  <rect x="4" y="22" width="212" height="58" rx="12" fill="url(#${ID}bf)" stroke="#ea8cb9" stroke-width="1.2"/>
  <rect x="12" y="26" width="196" height="5" rx="2.5" fill="#fff" opacity=".55"/>
  ${stars}
  </svg>`;
}

function catSVG(ID){
  return `<svg viewBox="0 0 160 150" width="100%" height="100%">
  <defs>
    <radialGradient id="${ID}cf" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#f7eeff"/><stop offset=".6" stop-color="#dcc5f7"/><stop offset="1" stop-color="#b997ea"/></radialGradient>
    <linearGradient id="${ID}hp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa6cf"/><stop offset="1" stop-color="#ea6fa8"/></linearGradient>
    <radialGradient id="${ID}cup" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e9fff8"/><stop offset=".6" stop-color="#9fe5d3"/><stop offset="1" stop-color="#5fbfa9"/></radialGradient>
  </defs>
  <path d="M34 150C34 118 126 118 126 150Z" fill="url(#${ID}cf)"/>
  <path d="M66 126Q80 136 94 126L92 150H68Z" fill="#ffb1da" opacity=".9"/>
  <path d="M30 70L28 14Q29 10 33 12L74 40Z" fill="url(#${ID}cf)" stroke="#b997ea" stroke-width="1.2"/>
  <path d="M130 70L132 14Q131 10 127 12L86 40Z" fill="url(#${ID}cf)" stroke="#b997ea" stroke-width="1.2"/>
  <path d="M36 54L35 24L60 41Z" fill="#ffc4de"/><path d="M124 54L125 24L100 41Z" fill="#ffc4de"/>
  <ellipse cx="80" cy="80" rx="56" ry="47" fill="url(#${ID}cf)" stroke="#b997ea" stroke-width="1.2"/>
  <path d="M58 40Q64 34 68 42M76 36Q80 30 84 36M92 42Q96 34 102 40" stroke="#c4a6f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M26 82C22 16 138 16 134 82" stroke="url(#${ID}hp)" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M33 60C40 30 120 30 127 60" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>
  <rect x="12" y="64" width="26" height="40" rx="12" fill="url(#${ID}cup)" stroke="#4fae98" stroke-width="1.2"/>
  <rect x="122" y="64" width="26" height="40" rx="12" fill="url(#${ID}cup)" stroke="#4fae98" stroke-width="1.2"/>
  <rect x="17" y="69" width="6" height="16" rx="3" fill="#fff" opacity=".7"/><rect x="127" y="69" width="6" height="16" rx="3" fill="#fff" opacity=".7"/>
  <path d="${starPath(25,94,4.5,2)}" fill="#ffd56b"/><path d="${starPath(135,94,4.5,2)}" fill="#ffd56b"/>
  <ellipse cx="60" cy="82" rx="10" ry="12" fill="#3d2d55"/><ellipse cx="100" cy="82" rx="10" ry="12" fill="#3d2d55"/>
  <circle cx="63.5" cy="77" r="4" fill="#fff"/><circle cx="103.5" cy="77" r="4" fill="#fff"/>
  <circle cx="57" cy="87" r="1.8" fill="#fff"/><circle cx="97" cy="87" r="1.8" fill="#fff"/>
  <ellipse cx="46" cy="99" rx="9" ry="5.5" fill="#ff9ec7" opacity=".55"/><ellipse cx="114" cy="99" rx="9" ry="5.5" fill="#ff9ec7" opacity=".55"/>
  <path d="M76 94H84L80 99Z" fill="#f77fb0" stroke="#e86aa0" stroke-width="1" stroke-linejoin="round"/>
  <path d="M71 101Q75.5 107 80 101Q84.5 107 89 101" stroke="#3d2d55" stroke-width="2" fill="none" stroke-linecap="round"/>
  <g stroke="#a98ad8" stroke-width="1.4" stroke-linecap="round" opacity=".8"><path d="M40 96L22 93M40 101L23 104M120 96L138 93M120 101L137 104"/></g>
  </svg>`;
}

window.RoomGames=window.RoomGames||{};
window.RoomGames.music=music;
})();
