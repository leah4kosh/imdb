/* rg-story.js - "Kitty's bedtime story" for the bedroom of Gabby's dollhouse (Carmi's English game).
   An illustrated picture book: 7 pages + "The End". Every page is read aloud in English while the words
   light up one by one; the flag button says the page in Hebrew; things in the pictures say their word.
   window.RoomGames.story(el, api) -> {destroy()}.  Plain JS, no libraries, CSS prefix rgs-.
   Pointer math goes through api.lp2 / api.lrect (the game may be turned 90deg on phones). */
(function(){
'use strict';

/* ======================= the story ======================= */
const PAGES=[
  {en:"This is Kitty. She is sleepy.", he:"זאת קיטי. היא עייפה.", scene:'intro'},
  {en:"But Kitty can't sleep!", he:"אבל קיטי לא מצליחה להירדם!", scene:'awake'},
  {en:"Hello, Moon! Good night, Moon!", he:"שלום, ירח! לילה טוב, ירח!", scene:'moon'},
  {en:"One, two, three stars!", he:"אחד, שניים, שלושה כוכבים!", scene:'stars'},
  {en:"Kitty hugs her teddy.", he:"קיטי מחבקת את הדובי שלה.", scene:'hug'},
  {en:"Kitty yawns a big yawn.", he:"קיטי מפהקת פיהוק גדול.", scene:'yawn'},
  {en:"Kitty closes her eyes.", he:"קיטי עוצמת את העיניים.", scene:'sleep'},
  {en:"The End. Good night, Kitty!", he:"הסוף. לילה טוב, קיטי!", scene:'end'},
];
// a word that names something in the picture makes that thing wiggle while it is read
const LINKS={kitty:'cat',she:'cat',moon:'moon',one:'s1',two:'s2',three:'s3',stars:'stars',teddy:'teddy',yawn:'cat',yawns:'cat',eyes:'cat',sleep:'cat',sleepy:'cat',night:'moon',hugs:'teddy'};

/* ======================= tiny helpers ======================= */
let INST=0;
function h(tag,cls,parent,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e}
const r1=v=>Math.round(v*10)/10;

/* ======================= CSS ======================= */
const CSS=`
.rgs-root{position:absolute;inset:0;overflow:hidden;font-family:Fredoka,"Baloo 2","Comic Sans MS","Segoe UI Rounded",system-ui,sans-serif;
  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;background:#b9ace6;color:#5a3d86}
.rgs-root *{box-sizing:border-box}
.rgs-defs{position:absolute;width:0;height:0;overflow:hidden}
.rgs-page{position:absolute;inset:0;opacity:0;transition:opacity .55s ease,transform .55s cubic-bezier(.3,.8,.3,1)}
.rgs-page.rgs-in{opacity:1;transform:none!important}
.rgs-page.rgs-from-r{transform:translateX(6%)}
.rgs-page.rgs-from-l{transform:translateX(-6%)}
.rgs-page.rgs-out{opacity:0;pointer-events:none}
.rgs-scene{position:absolute;inset:0;width:100%;height:100%;display:block}
.rgs-tw,.rgs-glow,.rgs-breathe,.rgs-sbreathe,.rgs-tail,.rgs-wave,.rgs-z,.rgs-heart,.rgs-fall,.rgs-wig,.rgs-lit{transform-box:fill-box}
.rgs-tap{cursor:pointer}
.rgs-tw{animation:rgs-tw 2.6s ease-in-out infinite;transform-origin:center}
@keyframes rgs-tw{0%,100%{opacity:.35;transform:scale(.7)}50%{opacity:1;transform:scale(1.08)}}
.rgs-glow{animation:rgs-glow 4s ease-in-out infinite;transform-origin:center}
@keyframes rgs-glow{0%,100%{opacity:.75;transform:scale(.96)}50%{opacity:1;transform:scale(1.05)}}
.rgs-breathe{animation:rgs-br 3.4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes rgs-br{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,1.028)}}
.rgs-sbreathe{animation:rgs-sbr 4.2s ease-in-out infinite;transform-origin:50% 100%}
@keyframes rgs-sbr{0%,100%{transform:scale(1,1)}50%{transform:scale(1.01,1.05)}}
.rgs-tail{animation:rgs-tail 3s ease-in-out infinite;transform-origin:0% 100%}
@keyframes rgs-tail{0%,100%{transform:rotate(0)}50%{transform:rotate(-9deg)}}
.rgs-wave{animation:rgs-wave 1.3s ease-in-out infinite;transform-origin:0% 100%}
@keyframes rgs-wave{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(14deg)}}
.rgs-float{animation:rgs-float 5s ease-in-out infinite}
@keyframes rgs-float{0%,100%{transform:translateX(0)}50%{transform:translateX(14px)}}
.rgs-bob{animation:rgs-bob 3s ease-in-out infinite}
@keyframes rgs-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.rgs-z{animation:rgs-z 3.6s ease-in infinite;opacity:0}
@keyframes rgs-z{0%{opacity:0;transform:translate(0,0) scale(.5)}20%{opacity:1}100%{opacity:0;transform:translate(34px,-70px) scale(1.25)}}
.rgs-heart{animation:rgs-heart 3.2s ease-out infinite;opacity:0}
@keyframes rgs-heart{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(0,-80px) scale(1.15)}}
.rgs-fall{animation:rgs-fall 6s linear infinite;opacity:0}
@keyframes rgs-fall{0%{opacity:0;transform:translate(0,-30px) rotate(0)}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translate(-30px,330px) rotate(200deg)}}
.rgs-wig{animation:rgs-wig .7s ease-in-out!important;transform-origin:50% 60%}
@keyframes rgs-wig{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-6deg) scale(1.08)}55%{transform:rotate(5deg) scale(1.1)}80%{transform:rotate(-2deg) scale(1.03)}}
.rgs-lit{animation:rgs-lit 1s ease-out!important;transform-origin:center}
@keyframes rgs-lit{0%{transform:scale(1)}35%{transform:scale(1.35) rotate(14deg)}100%{transform:scale(1)}}
.rgs-star.rgs-on .rgs-starbody{fill:url(#__STARON__)}
.rgs-star .rgs-num{opacity:0;transition:opacity .3s}
.rgs-star.rgs-on .rgs-num{opacity:1}

.rgs-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.rgs-spark{position:absolute;width:1.3em;height:1.3em;margin:-.65em 0 0 -.65em;animation:rgs-spk .9s ease-out forwards}
.rgs-spark svg{width:100%;height:100%;display:block}
@keyframes rgs-spk{0%{opacity:1;transform:translate(0,0) scale(.3) rotate(0)}70%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1) rotate(160deg)}}
.rgs-word-pop{position:absolute;transform:translate(-50%,-120%);font-weight:700;font-size:1.7em;color:#fff;padding:.12em .55em;border-radius:1em;
  background:linear-gradient(180deg,#ff9cc6,#c98cf0);box-shadow:0 .2em 0 rgba(120,70,160,.28),0 0 0 .14em #fff;white-space:nowrap;animation:rgs-wp 1.5s ease-out forwards}
@keyframes rgs-wp{0%{opacity:0;transform:translate(-50%,-80%) scale(.5)}15%{opacity:1;transform:translate(-50%,-130%) scale(1.08)}25%{transform:translate(-50%,-125%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-170%) scale(1)}}

.rgs-bar{position:absolute;left:5.6em;right:5.6em;bottom:.55em;display:flex;align-items:center;gap:.5em;min-height:4.4em;padding:.4em .5em;
  background:linear-gradient(180deg,rgba(255,252,246,.95),rgba(255,244,236,.93));border-radius:1.6em;
  box-shadow:0 .3em 0 rgba(110,80,170,.22),0 .1em 1.2em rgba(60,40,120,.25),inset 0 0 0 .16em #fff}
.rgs-text{flex:1;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.05em .42em;font-size:2.15em;font-weight:600;line-height:1.15;text-align:center;direction:ltr}
.rgs-w{display:inline-block;color:#8b7bb6;padding:0 .08em;border-radius:.3em;transition:color .25s,transform .25s cubic-bezier(.3,1.6,.6,1),background-color .25s;cursor:pointer}
.rgs-w.rgs-done{color:#5b3b8c}
.rgs-w.rgs-now{color:#ff4f97;transform:translateY(-.1em) scale(1.2);background-color:rgba(255,226,120,.6)}
.rgs-w.rgs-tapw{animation:rgs-tw2 .6s ease-out}
@keyframes rgs-tw2{0%,100%{transform:scale(1)}40%{transform:scale(1.25)}}
.rgs-btn{position:absolute;border:0;padding:0;margin:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}
.rgs-btn svg{width:100%;height:100%;display:block;overflow:visible}
.rgs-btn:active{transform:scale(.9)}
.rgs-arrow{width:4.6em;height:4.6em;bottom:.45em}
.rgs-prev{left:.55em}
.rgs-next{right:.55em}
.rgs-arrow.rgs-off{opacity:.3;pointer-events:none}
.rgs-next.rgs-hint{animation:rgs-hint 1.3s ease-in-out infinite}
@keyframes rgs-hint{0%,100%{transform:scale(1)}50%{transform:scale(1.13)}}
.rgs-ib{position:relative;flex:none;width:3.3em;height:3.3em}
.rgs-ib:active{transform:scale(.9)}
.rgs-ib.rgs-talk{animation:rgs-hint .7s ease-in-out infinite}
.rgs-dots{position:absolute;top:.6em;left:50%;transform:translateX(-50%);display:flex;gap:.42em;padding:.35em .6em;border-radius:1em;background:rgba(255,255,255,.35)}
.rgs-dots i{width:.62em;height:.62em;border-radius:50%;background:rgba(255,255,255,.65);box-shadow:inset 0 0 0 .1em rgba(120,90,180,.35);transition:all .3s}
.rgs-dots i.rgs-on{background:#ffd75e;box-shadow:0 0 .5em #fff3b0,inset 0 0 0 .1em #e8aa2c;transform:scale(1.3)}
.rgs-endt{position:absolute;left:50%;top:9%;transform:translateX(-50%);text-align:center;pointer-events:none;white-space:nowrap}
.rgs-endt b{display:block;font-size:3.3em;font-weight:700;color:#fff;line-height:1;letter-spacing:.02em;
  text-shadow:0 .06em 0 #c99ae6,0 .12em 0 #a77fd8,0 0 .5em rgba(255,240,180,.8);animation:rgs-endin 1s cubic-bezier(.3,1.6,.5,1) both}
@keyframes rgs-endin{0%{opacity:0;transform:scale(.4) translateY(.4em)}100%{opacity:1;transform:none}}
`;

/* ======================= drawing ======================= */
// colours
const OL='#c98f88', OLD='#a5706d';   // cat outline (soft mauve)
function mkDefs(I){
  const lg=(id,a,b,x2=0,y2=1,mid)=>`<linearGradient id="${I}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/>${mid?`<stop offset=".5" stop-color="${mid}"/>`:''}<stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rg=(id,stops,cx=.5,cy=.5,r=.5)=>`<radialGradient id="${I}${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(s=>`<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2]==null?1:s[2]}"/>`).join('')}</radialGradient>`;
  return `<svg class="rgs-defs" aria-hidden="true" focusable="false"><defs>
  ${lg('wall','#8e8edd','#c8b6ef')}
  ${lg('wallD','#6f6fc0','#9f8fd9')}
  ${lg('floor','#f1c9c4','#dea7a8')}
  ${lg('sky','#3d4496','#8a7fd0')}
  ${lg('skyB','#2f3784','#7c70c6')}
  ${rg('moon',[[0,'#fffef4'],[.6,'#fff1b6'],[1,'#ffdc85']],.4,.36,.68)}
  ${rg('mglow',[[0,'#fff6c8',.85],[.45,'#fff1b0',.35],[1,'#fff1b0',0]])}
  ${rg('lglow',[[0,'#ffe7a6',.9],[.5,'#ffd98a',.35],[1,'#ffd98a',0]])}
  ${rg('fur',[[0,'#fffbf6'],[.55,'#ffeedf'],[1,'#ffd6bf']],.38,.3,.78)}
  ${rg('furB',[[0,'#fff8f0'],[.6,'#ffe6d2'],[1,'#fbcdb0']],.4,.3,.8)}
  ${lg('furT','#ffe9d8','#fbc6a4')}
  ${lg('cap','#b9d5ff','#86a8f0')}
  ${lg('blanket','#ffd3e5','#f4a2c6')}
  ${lg('sheet','#ffffff','#efe8ff')}
  ${rg('pillow',[[0,'#ffffff'],[.7,'#f4f0ff'],[1,'#dcd3fb']],.42,.35,.7)}
  ${lg('head','#cdf3e5','#8fd0bb')}
  ${lg('wood','#f4cfa8','#d9a57e')}
  ${rg('teddy',[[0,'#f0c69c'],[.7,'#d79d6d'],[1,'#bd8257']],.4,.35,.75)}
  ${lg('shade','#fff2c9','#ffc874')}
  ${lg('shadeOff','#efe3f7','#c9b4e2')}
  ${rg('star',[[0,'#fffdf0'],[.55,'#fff0a3'],[1,'#ffcd4d']],.42,.38,.7)}
  ${rg('staron',[[0,'#ffffff'],[.45,'#fff6b8'],[1,'#ffc23a']],.42,.38,.7)}
  ${rg('starOff',[[0,'#fffbe7'],[1,'#f3dd9a']],.42,.38,.7)}
  ${lg('cloud','#ffffff','#e2dcfb')}
  ${lg('curtain','#ffc8de','#f3a0c4',1,0,'#ffd9e8')}
  ${lg('frame','#fffaf6','#eadff8')}
  ${lg('rug','#d9c7ff','#b8a1ef')}
  ${lg('clock','#ffe0ec','#ffb6d1')}
  ${rg('vign',[[0,'#000',0],[.7,'#1b1050',0],[1,'#1b1050',.32]],.5,.45,.75)}
  ${rg('dim',[[0,'#000',0],[1,'#160c45',.42]],.5,.4,.8)}
  <pattern id="${I}paper" width="64" height="64" patternUnits="userSpaceOnUse">
    <path d="M16 10 Q16 16 22 16 Q16 16 16 22 Q16 16 10 16 Q16 16 16 10Z" fill="#fff" opacity=".28"/>
    <circle cx="48" cy="46" r="2.2" fill="#fff" opacity=".24"/><circle cx="44" cy="14" r="1.4" fill="#fff" opacity=".2"/>
  </pattern>
  <pattern id="${I}quilt" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <path d="M0 0H46M0 0V46" stroke="#fff" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/>
    <circle cx="23" cy="23" r="3.2" fill="#fff6b0" opacity=".9"/>
  </pattern>
  <clipPath id="${I}pcClip"><circle cx="0" cy="0" r="56"/></clipPath>
  </defs></svg>`;
}

function star5(cx,cy,r,rot=-90,inner=.5){let d='';for(let i=0;i<10;i++){const a=(rot+i*36)*Math.PI/180,rr=i%2?r*inner:r;d+=(i?'L':'M')+r1(cx+rr*Math.cos(a))+' '+r1(cy+rr*Math.sin(a))}return d+'Z'}
function spark(cx,cy,r){return `M${cx} ${cy-r}Q${cx} ${cy} ${cx+r} ${cy}Q${cx} ${cy} ${cx} ${cy+r}Q${cx} ${cy} ${cx-r} ${cy}Q${cx} ${cy} ${cx} ${cy-r}Z`}
function heart(cx,cy,s){return `M${cx} ${cy+s*.9}C${cx-s*1.5} ${cy-s*.1} ${cx-s*.9} ${cy-s*1.25} ${cx} ${cy-s*.45}C${cx+s*.9} ${cy-s*1.25} ${cx+s*1.5} ${cy-s*.1} ${cx} ${cy+s*.9}Z`}
function cloudPath(x,y,w){const s=w/100;return `M${x} ${y}c${-14*s} 0 ${-22*s} ${-14*s} ${-10*s} ${-24*s}c${4*s} ${-14*s} ${22*s} ${-18*s} ${30*s} ${-8*s}c${6*s} ${-18*s} ${34*s} ${-20*s} ${42*s} ${-2*s}c${14*s} ${-8*s} ${32*s} ${2*s} ${28*s} ${16*s}c${10*s} ${2*s} ${12*s} ${18*s} 0 ${18*s}Z`}

/* many little twinkles in a box */
function twinkles(I,x0,y0,x1,y1,n,seed,big){
  let s=seed||1; const R=()=>{s=(s*9301+49297)%233280;return s/233280};
  let o='';
  for(let i=0;i<n;i++){
    const x=r1(x0+R()*(x1-x0)), y=r1(y0+R()*(y1-y0)), r=r1((big?5:3)+R()*(big?6:4)), d=r1(R()*2.6);
    o+= R()<.55? `<path class="rgs-tw" style="animation-delay:-${d}s" d="${spark(x,y,r)}" fill="#fffbe0"/>`
               : `<circle class="rgs-tw" style="animation-delay:-${d}s" cx="${x}" cy="${y}" r="${r1(r*.38)}" fill="#fff6c8"/>`;
  }
  return o;
}

/* the moon, with a sleepy smiling face */
function moon(I,cx,cy,r,o={}){
  const s=r/60;
  const eyes=o.wink? `<path d="M-26 -4 Q-18 4 -10 -4" stroke="#d9a94a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 -6 Q18 -12 26 -6" stroke="#d9a94a" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<path d="M-26 -6 Q-18 2 -10 -6" stroke="#d9a94a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M10 -6 Q18 2 26 -6" stroke="#d9a94a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${cx} ${cy})"><g class="rgs-tap" data-say="Moon!" data-k="moon">
    <circle class="rgs-glow" r="${r*2}" fill="url(#${I}mglow)"/>
    <g transform="scale(${s})">
      <circle r="60" fill="url(#${I}moon)" stroke="#f1c86a" stroke-width="3"/>
      <circle cx="22" cy="-28" r="9" fill="#f6dc93" opacity=".55"/><circle cx="34" cy="16" r="6" fill="#f6dc93" opacity=".5"/><circle cx="-30" cy="26" r="7" fill="#f6dc93" opacity=".45"/>
      <ellipse cx="-24" cy="-32" rx="16" ry="8" transform="rotate(-30 -24 -32)" fill="#fff" opacity=".7"/>
      ${eyes}
      <ellipse cx="-30" cy="12" rx="9" ry="5" fill="#ffb3a8" opacity=".55"/><ellipse cx="30" cy="12" rx="9" ry="5" fill="#ffb3a8" opacity=".55"/>
      <path d="M-8 14 Q0 22 8 14" stroke="#d9a94a" stroke-width="3.6" fill="none" stroke-linecap="round"/>
    </g></g></g>`;
}

/* ---------------- Kitty (our own sleepy cat, front view) ----------------
   catHead(o): head centred on (0,0).  o.eyes: open|wide|sleepy|closed|squint ; o.mouth: smile|yawn|o ; o.look:[dx,dy] ; o.cap */
function catHead(I,o){
  const [lx,ly]=o.look||[0,0];
  const ear=`<path d="M-63 -14 C-72 -56 -66 -86 -52 -92 C-38 -88 -20 -64 -12 -46 Z" fill="url(#${I}furB)" stroke="${OL}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M-53 -28 C-58 -54 -55 -72 -49 -76 C-41 -71 -31 -58 -25 -47 Z" fill="#ffb9cc"/>
    <path d="M-50 -60 C-50 -66 -49 -70 -47 -72" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6" fill="none"/>`;
  let eyes='';
  const E=(x)=>{
    switch(o.eyes){
      case 'wide': return `<g transform="translate(${x} 0)"><ellipse rx="13" ry="15.5" fill="#4b3657"/><ellipse cx="${lx}" cy="${ly}" rx="10" ry="12" fill="#3a2747"/>
        <circle cx="${-4+lx}" cy="${-6+ly}" r="5.2" fill="#fff"/><circle cx="${4+lx}" cy="${5+ly}" r="2.3" fill="#fff"/></g>`;
      case 'sleepy': return `<g transform="translate(${x} 2)"><path d="M-11 -1 Q0 14 11 -1 Z" fill="#4b3657"/><circle cx="-3" cy="3" r="2" fill="#fff"/>
        <path d="M-13 -2 Q0 -5 13 -2" stroke="#7d5a6c" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`;
      case 'closed': return `<path transform="translate(${x} 0)" d="M-11 -2 Q0 9 11 -2" stroke="#5e4466" stroke-width="3.8" fill="none" stroke-linecap="round"/>
        <path transform="translate(${x} 0)" d="M${x<0?-12:12} 0 L${x<0?-16:16} 3" stroke="#5e4466" stroke-width="2.6" stroke-linecap="round"/>`;
      case 'squint': return `<path transform="translate(${x} 0)" d="M-11 3 Q0 -8 11 3" stroke="#5e4466" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
      default: return `<g transform="translate(${x} 0)"><ellipse cx="${lx*.6}" cy="${ly*.6}" rx="9.5" ry="12" fill="#4b3657"/>
        <circle cx="${-3+lx*.6}" cy="${-5+ly*.6}" r="4" fill="#fff"/><circle cx="${3.5+lx*.6}" cy="${4+ly*.6}" r="1.8" fill="#fff"/></g>`;
    }
  };
  eyes=E(-25)+E(25);
  let mouth;
  if(o.mouth==='yawn') mouth=`<ellipse cx="0" cy="32" rx="14" ry="17" fill="#8e3f5d" stroke="${OLD}" stroke-width="2.6"/><ellipse cx="0" cy="41" rx="9" ry="6.5" fill="#f68aa8"/>
     <path d="M-6 17 L-4 22 L-2 17Z M6 17 L4 22 L2 17Z" fill="#fff"/>`;
  else if(o.mouth==='o') mouth=`<ellipse cx="0" cy="27" rx="5" ry="6" fill="#8e3f5d"/>`;
  else mouth=`<path d="M0 19 Q-5 27 -12 23 M0 19 Q5 27 12 23" stroke="${OLD}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const nose=o.mouth==='yawn'?`<path d="M-5 9 Q0 7 5 9 Q2 14 0 14 Q-2 14 -5 9Z" fill="#f4889f"/>`:`<path d="M-6.5 12 Q0 9.5 6.5 12 Q2.5 19 0 19 Q-2.5 19 -6.5 12Z" fill="#f4889f"/><ellipse cx="-2" cy="12.5" rx="2" ry="1.2" fill="#fff" opacity=".7"/>`;
  const wy=o.mouth==='yawn'?-4:0;
  const whisk=`<g stroke="${OL}" stroke-width="2.2" stroke-linecap="round" opacity=".75" fill="none">
    <path d="M-48 ${14+wy} Q-66 ${9+wy} -84 ${8+wy}"/><path d="M-48 ${22+wy} Q-66 ${23+wy} -84 ${28+wy}"/>
    <path d="M48 ${14+wy} Q66 ${9+wy} 84 ${8+wy}"/><path d="M48 ${22+wy} Q66 ${23+wy} 84 ${28+wy}"/></g>`;
  const cap=o.cap===false?'':`<g>
    <path d="M-34 -42 C-30 -96 24 -122 66 -110 C90 -103 102 -86 100 -68 C86 -84 64 -86 44 -50 Z" fill="url(#${I}cap)" stroke="#6f8fd6" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-14 -70 C0 -92 30 -106 56 -104" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>
    <path d="${star5(18,-82,7,-90)}" fill="#fff6b8" stroke="#fff6b8" stroke-width="2" stroke-linejoin="round"/>
    <path d="${star5(56,-92,5,-70)}" fill="#fff6b8" stroke="#fff6b8" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-38 -40 Q4 -62 48 -46" stroke="#6f8fd6" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M-38 -40 Q4 -62 48 -46" stroke="#fdfcff" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="-66" r="12.5" fill="#fff" stroke="#b9b4dc" stroke-width="2.6"/><circle cx="96" cy="-70" r="4" fill="#fff" stroke="#e9e6fb" stroke-width="2"/>
  </g>`;
  return `<g>${ear}<g transform="scale(-1 1)">${ear}</g>
    <path d="M-67 6 C-67 -36 -37 -55 0 -55 C37 -55 67 -36 67 6 C67 39 37 55 0 55 C-37 55 -67 39 -67 6Z" fill="url(#${I}fur)" stroke="${OL}" stroke-width="3.4"/>
    <g stroke="#f6b893" stroke-width="5" stroke-linecap="round"><path d="M-11 -50 L-8 -39"/><path d="M0 -53 L0 -41"/><path d="M11 -50 L8 -39"/></g>
    <ellipse cx="-30" cy="-30" rx="17" ry="8" transform="rotate(-24 -30 -30)" fill="#fff" opacity=".7"/>
    <ellipse cx="-43" cy="21" rx="12" ry="7" fill="#ff9fba" opacity=".5"/><ellipse cx="43" cy="21" rx="12" ry="7" fill="#ff9fba" opacity=".5"/>
    ${eyes}${nose}${mouth}${whisk}${cap}</g>`;
}
function paw(I,x,y,rot=0,s=1){
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><ellipse rx="17" ry="12" fill="url(#${I}furB)" stroke="${OL}" stroke-width="3"/>
    <path d="M-5 -2 L-5 7 M5 -2 L5 7" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="-6" cy="-5" rx="5" ry="2.5" fill="#fff" opacity=".6"/></g>`;
}
function tube(I,d,w=17,fill){ // a soft furry limb or tail: outline + fill strokes
  return `<path d="${d}" stroke="${OL}" stroke-width="${w+6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${fill||`url(#${I}furT)`}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}
/* sitting Kitty, base centre at (0,0), about 245 units tall with the cap.
   o.arms: down|wave|hug|yawn ; o.inner: markup drawn between body and arms (e.g. a teddy) */
function cat(I,o){
  const tail=`<g class="rgs-tail">${tube(I,'M36 -16 C90 -8 104 -58 88 -90 C82 -102 70 -100 70 -90',16)}
    <path d="M86 -92 C82 -102 71 -101 70 -91" stroke="#f6b893" stroke-width="16" fill="none" stroke-linecap="round"/></g>`;
  const body=`<path d="M-50 -2 C-62 -44 -52 -102 0 -106 C52 -102 62 -44 50 -2 Q0 8 -50 -2Z" fill="url(#${I}fur)" stroke="${OL}" stroke-width="3.4"/>
    <ellipse cx="0" cy="-42" rx="27" ry="34" fill="#fffaf4" opacity=".9"/>
    <ellipse cx="-28" cy="-74" rx="10" ry="18" transform="rotate(20 -28 -74)" fill="#fff" opacity=".45"/>`;
  let arms='', lower='';
  const sit=`<path d="M-24 -62 Q-30 -32 -22 -10" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M24 -62 Q30 -32 22 -10" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  lower=paw(I,-20,-4)+paw(I,20,-4);
  if(o.arms==='wave'){ arms=`<path d="M-24 -62 Q-30 -32 -22 -10" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <g class="rgs-wave" style="transform-origin:34px -78px">${tube(I,'M34 -80 Q66 -100 76 -138',18)}${paw(I,77,-142,-70,1.05)}</g>`; }
  else if(o.arms==='hug'){ arms=tube(I,'M-40 -82 Q-46 -46 -12 -46',18)+paw(I,-8,-48,-10)+tube(I,'M40 -82 Q46 -50 12 -56',18)+paw(I,8,-58,10); }
  else if(o.arms==='yawn'){ arms=`<path d="M24 -62 Q30 -32 22 -10" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`+tube(I,'M-38 -84 Q-62 -110 -48 -126',18)+paw(I,-44,-130,-40); }
  else arms=sit;
  const head=`<g transform="translate(0 -150) rotate(${o.tilt||0})">${catHead(I,o)}</g>`;
  return `<g class="rgs-tap" data-say="${o.say||'Kitty!'}" data-k="cat"><g class="rgs-breathe">${tail}${body}${lower}${o.inner||''}${arms}${head}</g></g>`;
}

/* a teddy bear, centre of tummy at (0,0) */
function teddy(I,o={}){
  return `<g class="rgs-tap" data-say="Teddy bear!" data-k="teddy">
    <circle cx="-26" cy="-50" r="14" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/><circle cx="-26" cy="-50" r="7" fill="#f3cfa9"/>
    <circle cx="26" cy="-50" r="14" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/><circle cx="26" cy="-50" r="7" fill="#f3cfa9"/>
    <ellipse cx="0" cy="12" rx="30" ry="30" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/>
    <ellipse cx="0" cy="16" rx="17" ry="17" fill="#f3cfa9" opacity=".9"/>
    ${o.legs===false?'':`<ellipse cx="-20" cy="40" rx="13" ry="10" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/><ellipse cx="20" cy="40" rx="13" ry="10" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/>`}
    <circle cx="0" cy="-30" r="31" fill="url(#${I}teddy)" stroke="#9c6a47" stroke-width="3"/>
    <ellipse cx="-12" cy="-44" rx="9" ry="5" transform="rotate(-25 -12 -44)" fill="#fff" opacity=".45"/>
    <ellipse cx="0" cy="-19" rx="14" ry="10.5" fill="#f6dcc0"/>
    <path d="M-5 -24 Q0 -26 5 -24 Q2 -19 0 -19 Q-2 -19 -5 -24Z" fill="#5a3a35"/>
    <path d="M0 -19 Q-4 -13 -8 -15 M0 -19 Q4 -13 8 -15" stroke="#5a3a35" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="-12" cy="-34" r="4" fill="#3d2a2a"/><circle cx="12" cy="-34" r="4" fill="#3d2a2a"/>
    <circle cx="-13" cy="-35.5" r="1.4" fill="#fff"/><circle cx="11" cy="-35.5" r="1.4" fill="#fff"/>
    <path d="M-12 0 L-2 5 L-12 10Z M12 0 L2 5 L12 10Z" fill="#9fc4ff" stroke="#6f8fd6" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="5" r="3.6" fill="#b9d5ff" stroke="#6f8fd6" stroke-width="2"/>
  </g>`;
}

/* ---------------- the bedroom ---------------- */
function room(I,o={}){
  const garland=[];
  for(let i=0;i<9;i++){const t=i/8,x=r1(250+t*560),y=r1(36+Math.sin(t*Math.PI)*34);
    garland.push(i%2?`<path d="${star5(x,y+14,11,-90)}" fill="${['#fff2a8','#ffc8e0','#c9e3ff','#d9ffe9'][i%4]}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`
      :`<path d="M${x-10} ${y+2} L${x+10} ${y+2} L${x} ${y+22}Z" fill="${['#ffc8e0','#c9e3ff','#fff2a8','#d9ffe9'][(i/2)%4]}" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`)}
  return `
  <rect width="960" height="440" fill="url(#${I}wall)"/>
  <rect width="960" height="440" fill="url(#${I}paper)"/>
  <path d="M230 36 Q530 104 830 36" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/>
  ${garland.join('')}
  <rect y="352" width="960" height="88" fill="url(#${I}floor)"/>
  <rect y="346" width="960" height="10" fill="#efe3ff" opacity=".85"/>
  ${o.rug===false?'':`<ellipse cx="480" cy="410" rx="300" ry="34" fill="url(#${I}rug)" opacity=".9"/>`}`;
}
function windowBox(I,x,y,w,hh,o={}){
  const mx=x+w/2, my=y+hh/2;
  return `<g>
    <rect x="${x-14}" y="${y-14}" width="${w+28}" height="${hh+28}" rx="22" fill="url(#${I}frame)" stroke="#b7a0dc" stroke-width="3"/>
    <rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="12" fill="url(#${I}sky)"/>
    <g>${twinkles(I,x+10,y+10,x+w-10,y+hh-10,o.tw||9,o.seed||3)}</g>
    ${o.inside||''}
    <path d="M${mx} ${y} V${y+hh} M${x} ${my} H${x+w}" stroke="#fffaf6" stroke-width="9"/>
    <path d="M${mx} ${y} V${y+hh} M${x} ${my} H${x+w}" stroke="#d9c9f2" stroke-width="2" opacity=".6"/>
    <path d="M${x+8} ${y+hh-14} L${x+w*.3} ${y+12}" stroke="#fff" stroke-width="6" opacity=".14" stroke-linecap="round"/>
    <rect x="${x-26}" y="${y+hh+8}" width="${w+52}" height="18" rx="9" fill="url(#${I}frame)" stroke="#b7a0dc" stroke-width="3"/>
  </g>`;
}
function curtains(I,x,y,w,hh){
  const side=(cx,dir)=>`<path d="M${cx} ${y} C${cx+dir*44} ${y} ${cx+dir*46} ${y+hh*.35} ${cx+dir*18} ${y+hh*.58} C${cx+dir*40} ${y+hh*.75} ${cx+dir*36} ${y+hh} ${cx+dir*50} ${y+hh+6} L${cx-dir*12} ${y+hh+6} L${cx-dir*12} ${y}Z"
    fill="url(#${I}curtain)" stroke="#e48ab2" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${cx+dir*6} ${y+10} C${cx+dir*14} ${y+hh*.3} ${cx+dir*8} ${y+hh*.5} ${cx+dir*8} ${y+hh*.55}" stroke="#fff" stroke-width="5" opacity=".45" fill="none" stroke-linecap="round"/>
    <ellipse cx="${cx+dir*16}" cy="${y+hh*.58}" rx="16" ry="8" fill="#fff2a8" stroke="#e9b84a" stroke-width="2.4"/>`;
  let val='';for(let i=0;i<8;i++){const sx=x-24+i*(w+48)/8, sw=(w+48)/8;val+=`Q${r1(sx+sw/2)} ${y+24} ${r1(sx+sw)} ${y}`}
  return `${side(x-6,1)}${side(x+w+6,-1)}
    <rect x="${x-34}" y="${y-22}" width="${w+68}" height="12" rx="6" fill="#f6d9a8" stroke="#d6a86d" stroke-width="2.4"/>
    <path d="M${x-24} ${y-10} ${val} V${y-12} H${x-24}Z" fill="url(#${I}curtain)" stroke="#e48ab2" stroke-width="3" stroke-linejoin="round"/>`;
}
/* the bed (front view): back part (headboard + pillow) and front part (blanket) */
function bedBack(I,cx){
  return `<g class="rgs-tap" data-say="Bed!" data-k="bed">
    <ellipse cx="${cx}" cy="372" rx="240" ry="16" fill="#3a2a70" opacity=".18"/>
    <rect x="${cx-196}" y="112" width="26" height="262" rx="13" fill="url(#${I}head)" stroke="#6fb59f" stroke-width="3"/>
    <rect x="${cx+170}" y="112" width="26" height="262" rx="13" fill="url(#${I}head)" stroke="#6fb59f" stroke-width="3"/>
    <circle cx="${cx-183}" cy="106" r="16" fill="url(#${I}head)" stroke="#6fb59f" stroke-width="3"/><circle cx="${cx+183}" cy="106" r="16" fill="url(#${I}head)" stroke="#6fb59f" stroke-width="3"/>
    <circle cx="${cx-188}" cy="100" r="5" fill="#fff" opacity=".7"/><circle cx="${cx+178}" cy="100" r="5" fill="#fff" opacity=".7"/>
    <path d="M${cx-172} 320 L${cx-172} 152 Q${cx-172} 126 ${cx-142} 124 Q${cx} 74 ${cx+142} 124 Q${cx+172} 126 ${cx+172} 152 L${cx+172} 320Z" fill="url(#${I}head)" stroke="#6fb59f" stroke-width="3.2"/>
    <path d="M${cx-150} 150 Q${cx} 108 ${cx+150} 150" stroke="#fff" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="${star5(cx,128,15,-90)}" fill="#fff4b0" stroke="#f0c75a" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="${cx-60}" cy="136" r="4" fill="#fff" opacity=".7"/><circle cx="${cx+60}" cy="136" r="4" fill="#fff" opacity=".7"/>
  </g>`;
}
function pillow(I,cx,cy,w=230){
  const a=w/2;
  return `<g class="rgs-tap" data-say="Pillow!" data-k="pillow">
    <path d="M${cx-a} ${cy} C${cx-a-4} ${cy-38} ${cx-a*.7} ${cy-38} ${cx} ${cy-33} C${cx+a*.7} ${cy-38} ${cx+a+4} ${cy-38} ${cx+a} ${cy} C${cx+a+4} ${cy+38} ${cx+a*.7} ${cy+36} ${cx} ${cy+32} C${cx-a*.7} ${cy+36} ${cx-a-4} ${cy+38} ${cx-a} ${cy}Z"
      fill="url(#${I}pillow)" stroke="#b9acdf" stroke-width="3"/>
    <path d="M${cx-a*.75} ${cy-18} Q${cx-a*.4} ${cy-27} ${cx-a*.1} ${cy-24}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="${heart(cx+a*.62,cy+6,7)}" fill="#ffc2d9"/>
  </g>`;
}
function blanket(I,cx,top,o={}){
  const L=cx-178,R=cx+178, b=372;
  const bump=o.bump||0, bx=o.bx==null?cx:o.bx;
  const topEdge=bump?`C${bx-110} ${top} ${bx-70} ${top-bump} ${bx} ${top-bump} C${bx+70} ${top-bump} ${bx+110} ${top} ${R} ${top}`:`Q${cx} ${top-10} ${R} ${top}`;
  const shape=`M${L} ${top} ${topEdge} C${R+22} ${top+40} ${R+30} ${b-60} ${R+30} ${b-14} Q${R+30} ${b} ${R+12} ${b} L${L-12} ${b} Q${L-30} ${b} ${L-30} ${b-14} C${L-30} ${b-60} ${L-22} ${top+40} ${L} ${top}Z`;
  return `<g class="rgs-tap" data-say="Blanket!" data-k="blanket">
    <path d="${shape}" fill="url(#${I}blanket)" stroke="#e086ae" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="${shape}" fill="url(#${I}quilt)"/>
    <path d="M${L+2} ${top+2} ${topEdge.replace(/(\d+(\.\d+)?) (\d+(\.\d+)?)/g,(m,a,_,c)=>a+' '+(+c+2))}" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round" opacity=".95"/>
    <path d="M${L+2} ${top+13} ${topEdge.replace(/(\d+(\.\d+)?) (\d+(\.\d+)?)/g,(m,a,_,c)=>a+' '+(+c+13))}" stroke="#d9cdf6" stroke-width="2.4" fill="none" stroke-dasharray="6 6" stroke-linecap="round"/>
    <path d="M${L-20} ${b-40} C${L-16} ${top+60} ${L-8} ${top+40} ${L+10} ${top+30}" stroke="#fff" stroke-width="7" fill="none" opacity=".35" stroke-linecap="round"/>
  </g>`;
}
function lamp(I,x,y,on){ // nightstand + lamp, nightstand top centre at (x,y)
  return `<g>
    <rect x="${x-58}" y="${y}" width="116" height="${372-y}" rx="12" fill="url(#${I}wood)" stroke="#b98460" stroke-width="3"/>
    <rect x="${x-66}" y="${y-8}" width="132" height="16" rx="8" fill="url(#${I}wood)" stroke="#b98460" stroke-width="3"/>
    <rect x="${x-44}" y="${y+22}" width="88" height="36" rx="8" fill="#f7d9b9" stroke="#c9946b" stroke-width="2.4"/><circle cx="${x}" cy="${y+40}" r="5" fill="#fff4dc" stroke="#c9946b" stroke-width="2"/>
    <g class="rgs-tap" data-say="Lamp!" data-k="lamp">
      ${on?`<circle class="rgs-glow" cx="${x}" cy="${y-62}" r="120" fill="url(#${I}lglow)"/>`:''}
      <ellipse cx="${x}" cy="${y-9}" rx="26" ry="9" fill="#c9b4ec" stroke="#9f86d2" stroke-width="2.6"/>
      <path d="M${x-4} ${y-12} L${x-4} ${y-52} L${x+4} ${y-52} L${x+4} ${y-12}Z" fill="#e5d8ff" stroke="#9f86d2" stroke-width="2.4"/>
      <path d="M${x-26} ${y-102} L${x+26} ${y-102} L${x+44} ${y-50} Q${x} ${y-40} ${x-44} ${y-50}Z" fill="url(#${I}${on?'shade':'shadeOff'})" stroke="${on?'#e8a64a':'#ab92cc'}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M${x-18} ${y-94} L${x-30} ${y-58}" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/>
      <path d="M${x-44} ${y-50} Q${x} ${y-40} ${x+44} ${y-50}" stroke="${on?'#f6b6cf':'#d9c3ea'}" stroke-width="6" fill="none" stroke-linecap="round"/>
    </g></g>`;
}
function clock(I,x,y){
  return `<g transform="translate(${x} ${y})"><g class="rgs-tap" data-say="Clock!" data-k="clock">
    <path d="M-30 -30 L-38 -42 M30 -30 L38 -42" stroke="#b47ea8" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-30" cy="-34" r="13" fill="url(#${I}clock)" stroke="#d47ba6" stroke-width="3"/><circle cx="30" cy="-34" r="13" fill="url(#${I}clock)" stroke="#d47ba6" stroke-width="3"/>
    <circle r="40" fill="url(#${I}clock)" stroke="#d47ba6" stroke-width="3.4"/>
    <circle r="30" fill="#fffaf4" stroke="#f3c6da" stroke-width="2.4"/>
    ${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{const a=i*Math.PI/6;return `<circle cx="${r1(24*Math.sin(a))}" cy="${r1(-24*Math.cos(a))}" r="${i%3?1.6:2.8}" fill="#c99ad8"/>`}).join('')}
    <path d="M0 0 L-14 -4 M0 0 L0 -19" stroke="#7a5aa6" stroke-width="3.6" stroke-linecap="round"/><circle r="3.4" fill="#ff8fb8"/>
    <path d="M-22 34 L-28 44 M22 34 L28 44" stroke="#b47ea8" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="-16" cy="-24" rx="9" ry="4" transform="rotate(-35 -16 -24)" fill="#fff" opacity=".8"/>
  </g></g>`;
}
function zzz(x,y){
  return `<g class="rgs-tap" data-say="Shhh! Sleeping!" data-k="zzz">
    <circle cx="${x+30}" cy="${y-40}" r="56" fill="transparent"/>
    ${[0,1,2].map(i=>`<text class="rgs-z" style="animation-delay:${i*1.2}s" x="${x+i*16}" y="${y-i*8}" font-family="Fredoka,system-ui,sans-serif" font-weight="700" font-size="${30+i*8}" fill="#fff" stroke="#a594e0" stroke-width="2" paint-order="stroke">z</text>`).join('')}
  </g>`;
}

/* ---------------- the pages ---------------- */
const SCENES={
  intro(I,G){
    const cx=540;
    return room(I)+
      `<g>${windowBox(I,140,70,170,170,{inside:moon(I,200,128,28),tw:8,seed:7})}${curtains(I,140,70,170,170)}</g>
      ${lamp(I,830,282,true)}
      ${bedBack(I,cx)}${pillow(I,cx,206)}${blanket(I,cx,250)}
      <ellipse cx="${cx}" cy="342" rx="70" ry="10" fill="#b0577f" opacity=".18"/>
      <g transform="translate(${cx} 342) scale(.8)">${cat(I,{eyes:'sleepy',arms:'down',tilt:-6})}</g>`;
  },
  awake(I,G){
    const cx=520;
    return room(I)+
      `<g>${windowBox(I,140,70,170,170,{inside:moon(I,250,122,26),tw:9,seed:11})}${curtains(I,140,70,170,170)}</g>
      ${clock(I,792,176)}
      ${bedBack(I,cx)}${pillow(I,cx,200)}
      <g transform="translate(${cx} 318) scale(.88)">${cat(I,{eyes:'wide',arms:'down',mouth:'o',look:[3,-2],say:'Kitty!'})}</g>
      ${blanket(I,cx,282,{bump:14})}
      ${paw(I,cx-30,284,-6,.9)}${paw(I,cx+30,284,6,.9)}
      <g class="rgs-bob"><text x="${cx+96}" y="128" font-family="Fredoka,system-ui,sans-serif" font-weight="700" font-size="46" fill="#fff" stroke="#a594e0" stroke-width="3" paint-order="stroke">?</text></g>`;
  },
  moon(I,G){
    return `<rect width="960" height="440" fill="url(#${I}wallD)"/><rect width="960" height="440" fill="url(#${I}paper)"/>
      ${windowBox(I,200,40,560,300,{tw:18,seed:5,inside:
        `<g class="rgs-float"><path class="rgs-tap" data-say="Cloud!" data-k="cloud" d="${cloudPath(560,280,150)}" fill="url(#${I}cloud)" stroke="#c8bef0" stroke-width="3"/></g>
         <g class="rgs-float" style="animation-delay:-2.5s;animation-duration:7s"><path class="rgs-tap" data-say="Cloud!" data-k="cloud" d="${cloudPath(268,170,96)}" fill="url(#${I}cloud)" stroke="#c8bef0" stroke-width="3" opacity=".9"/></g>
         ${moon(I,380,150,62,{wink:false})}`})}
      ${curtains(I,200,40,560,300)}
      <g transform="translate(680 350) scale(.74)">${cat(I,{eyes:'open',arms:'wave',look:[-5,-5],tilt:-8})}</g>`;
  },
  stars(I,G){
    const S=[[330,190,52,'s1','One!'],[500,120,58,'s2','Two!'],[670,190,52,'s3','Three!']];
    return `<rect width="960" height="440" fill="url(#${I}skyB)"/>
      <g>${twinkles(I,60,20,900,320,46,21)}</g>
      ${moon(I,830,190,34)}
      <path d="M0 330 Q120 300 240 326 Q360 292 480 322 Q600 296 720 324 Q840 298 960 326 V440 H0Z" fill="url(#${I}cloud)" opacity=".95"/>
      <path d="M0 330 Q120 300 240 326 Q360 292 480 322 Q600 296 720 324 Q840 298 960 326" stroke="#c8bef0" stroke-width="3" fill="none"/>
      <path d="M330 222 Q420 150 500 182 Q580 150 670 222" stroke="#fff6c8" stroke-width="2.4" stroke-dasharray="3 9" fill="none" stroke-linecap="round" opacity=".7"/>
      ${S.map(([x,y,r,k,w],i)=>`<g class="rgs-tap rgs-star" data-k="${k}" data-star="${i}" data-say="${w}">
         <circle cx="${x}" cy="${y}" r="${r*1.8}" fill="url(#${I}mglow)" opacity=".55"/>
         <g class="rgs-bob" style="animation-delay:-${i}s"><path class="rgs-starbody" d="${star5(x,y,r,-90,.52)}" fill="url(#${I}star)" stroke="#efb63c" stroke-width="7" stroke-linejoin="round"/>
         <circle cx="${x-r*.18}" cy="${y+r*.02}" r="${r*.09}" fill="#7a5a3a"/><circle cx="${x+r*.18}" cy="${y+r*.02}" r="${r*.09}" fill="#7a5a3a"/>
         <path d="M${x-r*.1} ${y+r*.18} Q${x} ${y+r*.28} ${x+r*.1} ${y+r*.18}" stroke="#7a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
         <ellipse cx="${x-r*.32}" cy="${y+r*.16}" rx="${r*.1}" ry="${r*.06}" fill="#ff9fb8" opacity=".6"/><ellipse cx="${x+r*.32}" cy="${y+r*.16}" rx="${r*.1}" ry="${r*.06}" fill="#ff9fb8" opacity=".6"/>
         <text class="rgs-num" x="${x}" y="${y-r*1.12}" text-anchor="middle" font-family="Fredoka,system-ui,sans-serif" font-weight="700" font-size="34" fill="#fff" stroke="#c98af0" stroke-width="4" paint-order="stroke">${i+1}</text></g></g>`).join('')}
      <g transform="translate(200 372) scale(.7)">${cat(I,{eyes:'open',arms:'wave',look:[5,-6],tilt:8})}</g>`;
  },
  hug(I,G){
    const cx=500;
    return room(I)+
      `<g>${windowBox(I,140,70,170,170,{inside:moon(I,206,190,22),tw:8,seed:17})}${curtains(I,140,70,170,170)}</g>
      ${lamp(I,830,282,true)}
      ${bedBack(I,cx)}${pillow(I,cx,196)}
      <g transform="translate(${cx} 332) scale(.9)">${cat(I,{eyes:'closed',arms:'hug',tilt:-10,say:'Hug!',inner:`<g transform="translate(4 -40) scale(.82)">${teddy(I,{legs:false})}</g>`})}</g>
      ${blanket(I,cx,296,{bump:10})}
      ${[0,1,2].map(i=>`<path class="rgs-heart" style="animation-delay:${i*1.05}s" d="${heart(cx+70+i*22,190-i*6,10+i*2)}" fill="#ff9fc4" stroke="#fff" stroke-width="2"/>`).join('')}`;
  },
  yawn(I,G){
    const cx=500;
    return room(I)+
      `<g>${windowBox(I,140,70,170,170,{inside:moon(I,232,168,24),tw:8,seed:29})}${curtains(I,140,70,170,170)}</g>
      ${lamp(I,830,282,true)}
      ${bedBack(I,cx)}${pillow(I,cx,198)}
      <g transform="translate(${cx} 320) scale(.88)">${cat(I,{eyes:'squint',arms:'yawn',mouth:'yawn',tilt:6,say:'Yawn!'})}</g>
      ${blanket(I,cx,284,{bump:12})}
      ${paw(I,cx+30,286,6,.9)}
      <g transform="translate(${cx+340} 290)">${teddy(I)}</g>`;
  },
  sleep(I,G){
    const cx=500;
    return room(I)+
      `<g>${windowBox(I,140,70,170,170,{inside:moon(I,226,150,30),tw:10,seed:31})}${curtains(I,140,70,170,170)}</g>
      ${lamp(I,830,282,false)}
      ${bedBack(I,cx)}${pillow(I,cx,206)}
      <g class="rgs-tap" data-say="Shhh!" data-k="cat"><g class="rgs-sbreathe">
        <g transform="translate(${cx-14} 212) rotate(-14) scale(.86)">${catHead(I,{eyes:'closed'})}</g></g></g>
      ${blanket(I,cx,250,{bump:18,bx:cx+20})}
      ${paw(I,cx-46,252,-8,.85)}
      <g transform="translate(${cx+66} 246) rotate(8) scale(.5)">${teddy(I,{legs:false})}</g>
      ${zzz(cx+110,170)}
      <rect width="960" height="440" fill="url(#${I}dim)" pointer-events="none"/>`;
  },
  end(I,G){
    const pc=G.api.img('pillowcat');
    return `<rect width="960" height="440" fill="url(#${I}skyB)"/>
      <g>${twinkles(I,40,20,920,300,40,41)}</g>
      ${[0,1,2,3,4,5,6,7].map(i=>`<path class="rgs-fall" style="animation-delay:${(i*0.75).toFixed(2)}s" d="${star5(140+i*100,20,9+(i%3)*3,-90)}" fill="${['#fff2a8','#ffc8e0','#c9e3ff','#d9ffe9'][i%4]}"/>`).join('')}
      ${moon(I,770,140,52,{wink:true})}
      ${pc?`<g transform="translate(258 206) scale(.85)"><g class="rgs-bob"><g class="rgs-tap" data-say="Good night!" data-k="pc">
          <circle r="64" fill="url(#${I}mglow)"/><circle r="56" fill="#ece6ff" stroke="#fff" stroke-width="6"/>
          <image href="${pc}" x="-60" y="-50" width="120" height="100" preserveAspectRatio="xMidYMid meet" clip-path="url(#${I}pcClip)"/>
          <circle r="56" fill="none" stroke="#c9b4f0" stroke-width="2.4"/></g></g></g>`:''}
      <path d="M150 360 C120 330 160 296 200 312 C210 278 270 270 290 300 C320 262 400 262 420 300 C440 270 520 270 540 302 C570 272 650 280 650 318 C700 306 740 336 712 362 Z" fill="url(#${I}cloud)" stroke="#c8bef0" stroke-width="3"/>
      <g transform="translate(420 320)">
        <g class="rgs-tap" data-say="Good night, Kitty!" data-k="cat"><g class="rgs-sbreathe">
          ${tube(I,'M70 20 C120 18 130 -10 110 -24',16)}
          <path d="M-90 26 C-96 -30 -40 -56 20 -50 C80 -46 110 -10 100 26 Q0 40 -90 26Z" fill="url(#${I}fur)" stroke="${OL}" stroke-width="3.4"/>
          <ellipse cx="0" cy="-36" rx="36" ry="8" fill="#fff" opacity=".5"/>
          ${paw(I,-60,24,0,.9)}${paw(I,-30,27,0,.9)}
          <g transform="translate(-80 -24) rotate(-10) scale(.74)">${catHead(I,{eyes:'closed'})}</g></g></g>
      </g>
      ${zzz(380,230)}`;
  },
};

/* ---------------- small icons for the buttons ---------------- */
function arrowSvg(dir){
  const p=dir<0?'M58 30 L36 50 L58 70':'M42 30 L64 50 L42 70';
  return `<svg viewBox="0 0 100 100"><defs><radialGradient id="rgsAr${dir<0?'L':'R'}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff0f7"/><stop offset=".55" stop-color="#ffb3d3"/><stop offset="1" stop-color="#e98bc0"/></radialGradient></defs>
    <circle cx="50" cy="54" r="44" fill="#b26aa0" opacity=".35"/>
    <circle cx="50" cy="50" r="44" fill="url(#rgsAr${dir<0?'L':'R'})" stroke="#fff" stroke-width="5"/>
    <ellipse cx="36" cy="26" rx="16" ry="7" transform="rotate(-25 36 26)" fill="#fff" opacity=".7"/>
    <path d="${p}" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${p}" stroke="#b4549a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".25" transform="translate(0 3)"/></svg>`;
}
const SPEAK_SVG=`<svg viewBox="0 0 100 100"><rect x="4" y="8" width="92" height="88" rx="28" fill="#a98bdc" opacity=".35"/><rect x="4" y="4" width="92" height="88" rx="28" fill="#efe6ff" stroke="#fff" stroke-width="4"/>
  <path d="M24 38 H38 L56 22 V74 L38 58 H24Z" fill="#9b7fe0" stroke="#7c5cc9" stroke-width="3" stroke-linejoin="round"/>
  <path d="M66 36 Q74 48 66 60" stroke="#7c5cc9" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M74 26 Q90 48 74 70" stroke="#7c5cc9" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
const FLAG_SVG=`<svg viewBox="0 0 100 100"><rect x="4" y="8" width="92" height="88" rx="28" fill="#7fa6e0" opacity=".35"/><rect x="4" y="4" width="92" height="88" rx="28" fill="#eef4ff" stroke="#fff" stroke-width="4"/>
  <rect x="16" y="22" width="68" height="52" rx="6" fill="#fff" stroke="#c9d7f0" stroke-width="2"/>
  <rect x="16" y="28" width="68" height="7" fill="#2f63c7"/><rect x="16" y="61" width="68" height="7" fill="#2f63c7"/>
  <path d="M50 37 L58 52 H42Z M50 58 L42 43 H58Z" fill="none" stroke="#2f63c7" stroke-width="3" stroke-linejoin="round"/></svg>`;
const SPARK_SVG=c=>`<svg viewBox="-10 -10 20 20"><path d="${spark(0,0,9)}" fill="${c}"/></svg>`;

/* ======================= speech timing ======================= */
function syllables(w){
  w=w.toLowerCase().replace(/[^a-z]/g,''); if(!w) return 1;
  if(w.length<=3) return 1;
  w=w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/,'').replace(/^y/,'');
  const m=w.match(/[aeiouy]{1,2}/g); return Math.max(1,m?m.length:1);
}
function wordDur(tok){ // seconds at the host's English rate (.82)
  let d=(.16+.2*syllables(tok))/.82;
  if(/[,;:]$/.test(tok)) d+=.3; else if(/[.!?…]$/.test(tok)) d+=.5;
  return d;
}

/* ======================= the game ======================= */
function story(el,api){
  const I='rgs'+(++INST)+'-';
  let alive=true;
  const timers=new Set();
  const T=(f,ms)=>{const id=setTimeout(()=>{timers.delete(id);if(alive)f()},ms);timers.add(id);return id};
  const CT=id=>{clearTimeout(id);timers.delete(id)};
  const offs=[];
  const on=(t,ev,f,o)=>{t.addEventListener(ev,f,o);offs.push(()=>t.removeEventListener(ev,f,o))};
  const G={api};

  // styles (one shared tag; the star gradient id is per instance)
  const st=h('style'); st.textContent=CSS.replace('__STARON__',I+'staron');
  const root=h('div','rgs-root',el);
  root.appendChild(st);
  root.insertAdjacentHTML('beforeend',mkDefs(I));
  const stage=h('div','',root); stage.style.cssText='position:absolute;inset:0';
  const fx=h('div','rgs-fx',root);
  const dots=h('div','rgs-dots',root); PAGES.forEach(()=>h('i','',dots));
  const endT=h('div','rgs-endt',root); endT.style.display='none';
  const bar=h('div','rgs-bar',root);
  const bRead=h('button','rgs-btn rgs-ib',bar,SPEAK_SVG); bRead.setAttribute('aria-label','Read again');
  const text=h('div','rgs-text',bar);
  const bHe=h('button','rgs-btn rgs-ib',bar,FLAG_SVG); bHe.setAttribute('aria-label','Hebrew');
  const bPrev=h('button','rgs-btn rgs-arrow rgs-prev',root,arrowSvg(-1)); bPrev.setAttribute('aria-label','Back');
  const bNext=h('button','rgs-btn rgs-arrow rgs-next',root,arrowSvg(1)); bNext.setAttribute('aria-label','Next');

  /* ---- sizing: everything is in em, 1em = 16px on an 844x390 stage ---- */
  const fit=()=>{const w=el.clientWidth||844,hh=el.clientHeight||390; const u=Math.max(.62,Math.min(w/844,hh/390,1.35)); root.style.fontSize=(16*u).toFixed(2)+'px'};
  fit(); let ro=null;
  if(window.ResizeObserver){ro=new ResizeObserver(fit);ro.observe(el)} else on(window,'resize',fit);

  /* ---- speech with word highlighting ---- */
  let words=[], starts=[], curText='', readTok=0, gotB=false, hlTimers=[];
  const synth=window.speechSynthesis||null;
  let patched=null;
  function onBoundary(ev){
    if(!alive||ev.name&&ev.name!=='word') return;
    const ci=ev.charIndex|0; let k=0; for(let i=0;i<starts.length;i++) if(starts[i]<=ci+1) k=i;
    gotB=true; hlTimers.forEach(CT); hlTimers=[]; light(k);
  }
  // listen to the host's own utterances for real word boundaries (when the voice reports them)
  if(synth){
    try{
      const own=Object.prototype.hasOwnProperty.call(synth,'speak'), prev=synth.speak;
      const fn=function(u){ try{ if(alive&&u&&readTok&&u.text&&curText&&u.text.replace(/\s+/g,' ').trim()===curText) u.addEventListener('boundary',onBoundary) }catch(e){} return prev.apply(this,arguments) };
      synth.speak=fn; patched={fn,own,prev};
    }catch(e){patched=null}
  }
  function unpatch(){ if(!patched||!synth) return; try{ if(synth.speak===patched.fn){ if(patched.own) synth.speak=patched.prev; else delete synth.speak } }catch(e){} patched=null }

  function setText(s){
    text.innerHTML=''; words=[]; starts=[]; let pos=0;
    s.split(' ').forEach((tok,i)=>{ const at=s.indexOf(tok,pos); starts.push(at); pos=at+tok.length;
      const w=h('span','rgs-w',text,tok.replace(/&/g,'&amp;').replace(/</g,'&lt;')); w.dataset.i=i; words.push(w) });
  }
  let litK=-1;
  function light(k){
    if(k===litK) return; litK=k;
    words.forEach((w,i)=>{ w.classList.toggle('rgs-now',i===k); w.classList.toggle('rgs-done',i<k||(k<0&&w.classList.contains('rgs-done'))) });
    if(k>=0&&words[k]){ const key=words[k].textContent.toLowerCase().replace(/[^a-z]/g,''); poke(LINKS[key]); if(page===3) starOn(key) }
  }
  function finishHL(){ litK=-1; words.forEach(w=>{w.classList.remove('rgs-now');w.classList.add('rgs-done')}) }
  function stopRead(){ readTok++; hlTimers.forEach(CT); hlTimers=[]; curText=''; bRead.classList.remove('rgs-talk'); bHe.classList.remove('rgs-talk') }

  function read(){
    stopRead(); const tok=++readTok; const pg=PAGES[page];
    words.forEach(w=>w.classList.remove('rgs-now','rgs-done')); litK=-1;
    curText=pg.en.replace(/\s+/g,' ').trim(); gotB=false;
    bRead.classList.add('rgs-talk'); bNext.classList.remove('rgs-hint');
    let ended=false, schedEnd=false;
    const done=()=>{ if(tok!==readTok) return; finishHL(); bRead.classList.remove('rgs-talk'); curText='';
      if(page<PAGES.length-1) T(()=>{ if(tok===readTok||!words.some(w=>w.classList.contains('rgs-now'))) bNext.classList.add('rgs-hint') },500) };
    let p; try{ p=api.speak(pg.en,'en') }catch(e){ p=null }
    const startSched=()=>{
      if(tok!==readTok||gotB) return;
      let t=0; words.forEach((w,i)=>{ hlTimers.push(T(()=>{ if(tok===readTok&&!gotB) light(i) },t*1000)); t+=wordDur(w.textContent) });
      hlTimers.push(T(()=>{ schedEnd=true; if(ended&&tok===readTok&&!gotB) done() },t*1000));
    };
    // wait for the voice to really start, then run the estimated timing
    let waited=0;
    const waitStart=()=>{ if(tok!==readTok) return;
      let sp=false; try{sp=!!(synth&&synth.speaking&&!synth.pending)}catch(e){}
      if(sp||waited>=900||!synth) { startSched(); return }
      waited+=50; hlTimers.push(T(waitStart,50)) };
    waitStart();
    const fin=()=>{ if(tok!==readTok) return; ended=true; if(gotB||schedEnd) done() };
    if(p&&typeof p.then==='function') p.then(fin,fin); else T(fin,4000);
  }

  function sayWord(wd){ stopRead(); try{ api.speak(wd,'en') }catch(e){} }

  /* ---- little effects ---- */
  function burst(x,y,n=8){
    const cols=['#fff3a6','#ffc2dc','#c9e3ff','#ffffff','#d6ffe9'];
    for(let i=0;i<n;i++){ const s=h('div','rgs-spark',fx,SPARK_SVG(cols[i%cols.length])); const a=Math.PI*2*i/n+Math.random()*.4, d=2.2+Math.random()*1.8;
      s.style.left=x+'px'; s.style.top=y+'px'; s.style.setProperty('--dx',(Math.cos(a)*d).toFixed(2)+'em'); s.style.setProperty('--dy',(Math.sin(a)*d).toFixed(2)+'em');
      s.style.fontSize=(0.7+Math.random()*.6).toFixed(2)+'em'; T(()=>s.remove(),950) }
  }
  function wordPop(x,y,wd){ const b=h('div','rgs-word-pop',fx); b.textContent=wd.replace(/!$/,'')+'!'; b.style.left=x+'px'; b.style.top=y+'px'; T(()=>b.remove(),1550) }
  function local(cx,cy){ const r=api.lrect(root), q=api.lp2(cx,cy), sc=(root.offsetWidth||r.width)/(r.width||1); return [(q[0]-r.left)*sc,(q[1]-r.top)*sc] }
  function poke(k){
    if(!k||!cur) return;
    cur.querySelectorAll(`[data-k="${k}"]`).forEach(g=>{ g.classList.remove('rgs-wig'); void g.getBoundingClientRect(); g.classList.add('rgs-wig'); T(()=>g.classList.remove('rgs-wig'),720) });
  }
  let starCount=0;
  function starOn(key){ const n={one:0,two:1,three:2}[key]; if(n==null||!cur) return; const s=cur.querySelector(`[data-star="${n}"]`); if(s){ s.classList.add('rgs-on'); const b=s.querySelector('.rgs-starbody'); if(b){b.classList.remove('rgs-lit');void b.getBoundingClientRect();b.classList.add('rgs-lit')} try{api.SFX.ding()}catch(e){} } }

  /* ---- pages ---- */
  let page=0, cur=null, seen=new Set(), turning=false;
  function render(n,dir){
    const old=cur;
    const pg=h('div','rgs-page'+(dir>0?' rgs-from-r':dir<0?' rgs-from-l':''),stage);
    pg.innerHTML=`<svg class="rgs-scene" viewBox="0 0 960 440" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${SCENES[PAGES[n].scene](I,G)}<rect width="960" height="440" fill="url(#${I}vign)" pointer-events="none"/></svg>`;
    cur=pg; void pg.offsetWidth; pg.classList.add('rgs-in');
    if(old){ old.classList.add('rgs-out'); old.classList.remove('rgs-in'); T(()=>old.remove(),600) }
    [...dots.children].forEach((d,i)=>d.classList.toggle('rgs-on',i===n));
    bPrev.classList.toggle('rgs-off',n===0);
    setText(PAGES[n].en);
    starCount=0;
    endT.style.display=n===PAGES.length-1?'':'none';
  }
  function go(n,dir){
    if(n<0||n>=PAGES.length||turning) return;
    turning=true; T(()=>turning=false,450);
    stopRead(); page=n; render(n,dir||0); seen.add(n);
    try{api.SFX.pop()}catch(e){}
    if(n===PAGES.length-1) theEnd();
    T(read,n===PAGES.length-1?900:650);
  }
  let endTimers=[];
  function theEnd(){
    endT.innerHTML='<b>The End</b>';
    let full=true; for(let i=0;i<PAGES.length;i++) if(!seen.has(i)) full=false;
    T(()=>{ try{api.SFX.sparkle()}catch(e){} try{api.confetti(45)}catch(e){} const r=root.getBoundingClientRect(); burst(root.offsetWidth*.5,root.offsetHeight*.28,12) },500);
    if(full){ seen=new Set([PAGES.length-1]); T(()=>{ try{api.award()}catch(e){} },3600) }
  }

  /* ---- input ---- */
  let down=null, swiped=false;
  on(stage,'pointerdown',e=>{ const q=api.lp2(e.clientX,e.clientY); down={x:q[0],y:q[1],t:Date.now()}; swiped=false });
  on(stage,'pointerup',e=>{
    if(!down) return; const q=api.lp2(e.clientX,e.clientY), dx=q[0]-down.x, dy=q[1]-down.y; down=null;
    if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5){ swiped=true; if(dx<0) next(); else prev() }
  });
  on(stage,'click',e=>{
    if(swiped){swiped=false;return}
    const g=e.target&&e.target.closest&&e.target.closest('.rgs-tap'); if(!g||!cur||!cur.contains(g)) return;
    const [x,y]=local(e.clientX,e.clientY);
    let wd=g.dataset.say||'';
    if(g.dataset.star!=null){ // counting stars: one, two, three
      const n=+g.dataset.star; g.classList.add('rgs-on'); wd=['One!','Two!','Three!'][starCount%3]; starCount++;
      const b=g.querySelector('.rgs-starbody'); if(b){b.classList.remove('rgs-lit');void b.getBoundingClientRect();b.classList.add('rgs-lit')}
      try{api.SFX.ding()}catch(err){}
    } else { try{api.SFX.tap()}catch(err){} g.classList.remove('rgs-wig'); void g.getBoundingClientRect(); g.classList.add('rgs-wig'); T(()=>g.classList.remove('rgs-wig'),720) }
    if(g.dataset.k==='cat'||g.dataset.k==='teddy') { try{api.SFX.pop()}catch(err){} }
    burst(x,y,8); wordPop(x,y,wd); sayWord(wd);
  });
  on(text,'click',e=>{ const w=e.target.closest&&e.target.closest('.rgs-w'); if(!w) return; stopRead(); words.forEach(x=>x.classList.remove('rgs-now'));
    w.classList.remove('rgs-tapw'); void w.offsetWidth; w.classList.add('rgs-tapw'); try{api.SFX.tap()}catch(err){}
    const wd=w.textContent.replace(/[^A-Za-z']/g,''); sayWord(wd); const key=wd.toLowerCase(); poke(LINKS[key]); if(page===3) starOn(key) });
  const next=()=>{ if(page<PAGES.length-1) go(page+1,1); else go(0,1) };
  const prev=()=>{ if(page>0) go(page-1,-1) };
  on(bNext,'click',e=>{e.stopPropagation();next()});
  on(bPrev,'click',e=>{e.stopPropagation();prev()});
  on(bRead,'click',e=>{e.stopPropagation(); try{api.SFX.tap()}catch(err){} read()});
  on(bHe,'click',e=>{e.stopPropagation(); stopRead(); words.forEach(w=>w.classList.remove('rgs-now')); bHe.classList.add('rgs-talk');
    const tok=readTok; let p; try{p=api.sayHe(PAGES[page].he)}catch(err){}
    const off=()=>{ if(tok===readTok) bHe.classList.remove('rgs-talk') }; if(p&&p.then) p.then(off,off); else T(off,2500) });

  // the end-page arrow turns into "again"
  const setNextIcon=()=>{};
  // start
  page=0; render(0,0); seen.add(0);
  T(read,1500);   // let the host finish saying "A story!"

  // if an older roomgames.js stub replaced RoomGames after us, nothing to do here (registration below handles it)
  return {destroy(){
    if(!alive) return; alive=false; readTok++;
    timers.forEach(id=>clearTimeout(id)); timers.clear();
    offs.forEach(f=>f()); offs.length=0;
    if(ro){try{ro.disconnect()}catch(e){}}
    try{ api.speak('','en') }catch(e){}
    try{ synth&&synth.cancel() }catch(e){}
    unpatch();
    root.remove();
  }};
}

/* ======================= register ======================= */
story.__rgs=1;
function reg(){ window.RoomGames=window.RoomGames||{}; if(!window.RoomGames.story||!window.RoomGames.story.__rgs) window.RoomGames.story=story }
reg();
// roomgames.js (loaded with defer) replaces window.RoomGames with its own object and a placeholder story: put ours back
if(document.readyState!=='complete'){ document.addEventListener('DOMContentLoaded',reg); window.addEventListener('load',reg) }
})();
