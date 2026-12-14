// ===== La course ! A 3-lane runner through four French worlds =====
// Everything you see comes from her own pictures and GIFs: the world picture is the backdrop,
// the ground is a strip cut from the bottom of that same picture and scrolls towards you,
// and every obstacle, item and the girl herself are her animations.
const GA=/*GAME*/{};
const GM=/*GMETA*/{};
const GIMG={};
const gimg=k=>{if(!GIMG[k]&&GA[k]){const im=new Image();im.src=GA[k];GIMG[k]=im}return GIMG[k]};
const ok=im=>im&&im.complete&&im.naturalWidth;
const ORDER=['paris','plage','chateau','alpes'];
const WL={
 paris:{fr:'Paris',he:'פריז',em:'🗼',item:'i_croissant',itemEm:'🥐',low:['o_barrier','o_crate'],tall:['o_cart'],duck:[],side:['o_cart'],cats:['food','city','house'],amb:'petals'},
 plage:{fr:'La plage',he:'חוף הים',em:'🏖️',item:'i_starfish',itemEm:'⭐',low:['o_crate','o_buoy'],tall:['o_castle'],duck:[],side:['o_castle','o_buoy'],cats:['sea','nature','animals','food'],amb:''},
 chateau:{fr:'Le château',he:'הטירה',em:'🏰',item:'i_gem',itemEm:'💎',low:['o_spikes'],tall:['o_knight'],duck:['o_dragon','o_axes'],side:['o_knight'],cats:['fantasy','people','animals'],amb:'dragon'},
 alpes:{fr:'Les Alpes',he:'האלפים',em:'⛰️',item:'i_flake',itemEm:'❄️',low:['o_rocks'],tall:['o_snowman'],duck:[],side:['o_snowman','o_rocks'],cats:['nature','clothes','body'],amb:'snow'}
};
// width of each thing on the road, in lanes
const OW={o_barrier:1.35,o_crate:1.1,o_cart:1.45,o_buoy:1.15,o_castle:1.5,o_spikes:1.35,o_knight:1.1,o_dragon:1.7,o_axes:3.6,o_rocks:1.35,o_snowman:1.2,
  i_croissant:.62,i_starfish:.56,i_gem:.46,i_flake:.56};
const ZF=30,JUMP=.66,APEX=1.25,DUCK=1.1,PER=.5;
let G=null;
function sheetFrame(k,i){const m=GM[k],im=gimg(k);if(!m||!ok(im))return null;return {im,sx:(i%m.n)*m.w,w:m.w,h:m.h}}
function drawSheet(c,k,i,x,yBottom,wPx){
  const f=sheetFrame(k,i);if(!f)return 0;const h=wPx*f.h/f.w;
  c.drawImage(f.im,f.sx,0,f.w,f.h,x-wPx/2,yBottom-h,wPx,h);return h;
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
const FONTF='Fredoka,Rubik,"Segoe UI",sans-serif';
const EMOF='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

// ---------- sound ----------
let AC=null;
function sfx(t){
  if(S.mute)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const now=AC.currentTime,tone=(f,d,type,v,at,f2)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,now+(at||0));if(f2)o.frequency.exponentialRampToValueAtTime(f2,now+(at||0)+d);g.gain.setValueAtTime(v||.15,now+(at||0));g.gain.exponentialRampToValueAtTime(.001,now+(at||0)+d);o.connect(g);g.connect(AC.destination);o.start(now+(at||0));o.stop(now+(at||0)+d+.02)};
  if(t==='coin'){tone(1320,.08,'square',.06);tone(1760,.12,'square',.06,.06)}
  else if(t==='jump')tone(380,.22,'triangle',.12,0,760);
  else if(t==='duck')tone(500,.18,'triangle',.1,0,250);
  else if(t==='hit'){tone(160,.3,'sawtooth',.16,0,60)}
  else if(t==='good'){[660,830,990,1320].forEach((f,i)=>tone(f,.14,'triangle',.12,i*.08))}
  else if(t==='bad'){tone(300,.25,'sine',.14,0,200);tone(220,.3,'sine',.12,.15,150)}
  else if(t==='letter')tone(990,.1,'triangle',.1);
  else if(t==='world'){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.22,'triangle',.11,i*.09))}
  else if(t==='heart'){tone(880,.12,'sine',.12);tone(1175,.16,'sine',.12,.1)}
}

// ---------- words ----------
const hClean=h=>h.split(' / ')[0].replace(/\s*\(.*?\)\s*/g,' ').trim();
function gamePools(){
  const core=[],byCat={};const seen=new Set();
  SRC.forEach(i=>{
    if(!i.em||i.hex||i.num!=null)return;
    if(i.fr.split(' ').length>3||i.fr.length>16||/[-!?.]/.test(i.fr))return;
    const he=hClean(i.he);if(!he||he.length>13||seen.has(he))return;seen.add(he);
    const w={fr:i.fr,he,em:i.em,en:i.en,hp:i.hp};
    if(!i.cat)core.push(w);
    else if(i.b||((i.cat==='sea'||i.cat==='fantasy')&&i.fr.length<=13))(byCat[i.cat]=byCat[i.cat]||[]).push(w);
  });
  return {core,byCat,all:[...core,...Object.values(byCat).flat()]};
}
function pickWord(){
  const P=G.pools,w=WL[G.zk];
  const missK=Object.keys(S.miss).filter(k=>S.miss[k]>0);
  if(missK.length&&Math.random()<.25){const f=missK[Math.floor(Math.random()*missK.length)];const it=P.all.find(x=>x.fr===f);if(it&&!G.recent.includes(it.fr)){G.recent=[it.fr,...G.recent].slice(0,12);return it}}
  let list=P.core;
  if(Math.random()<.6){const t=w.cats.flatMap(c=>P.byCat[c]||[]);if(t.length)list=t}
  for(let n=0;n<25;n++){const it=list[Math.floor(Math.random()*list.length)];if(!G.recent.includes(it.fr)){G.recent=[it.fr,...G.recent].slice(0,12);return it}}
  return list[0];
}
function others(it,n){const all=G.pools.all,out=[];let g=0;while(out.length<n&&g++<500){const o=all[Math.floor(Math.random()*all.length)];if(o.he!==it.he&&o.fr!==it.fr&&!out.some(x=>x.he===o.he||x.fr===o.fr))out.push(o)}return out}
const spellOf=it=>{const w=noArt(it.fr.toLowerCase());return /^[a-zàâçéèêëîïôûùüÿœæ]{3,7}$/.test(w)?w:null};

// ---------- page ----------
function game(){
  stopPad();stopGame();
  app.innerHTML=`<div class="gstage" id="gst">
   <canvas id="gc" aria-label="משחק ריצה"></canvas>
   <button class="gback" data-home="1">→ חזרה</button>
   <div class="ghud" id="ghud"></div>
   <div class="gbtns"><button data-gk="pause" aria-label="הפסקה">⏸️</button><button data-gk="mute" id="gmute" aria-label="צלילים">${S.mute?'🔇':'🎵'}</button><button data-gk="full" aria-label="מסך מלא">⛶</button></div>
   <div class="gq" id="gq" hidden></div><div class="gfb" id="gfb" hidden></div><div class="gtitle" id="gtitle" hidden></div>
   <div class="gctl" dir="ltr"><button data-gk="left" aria-label="שמאלה">⬅️</button><button data-gk="jump" aria-label="קפיצה">⬆️</button><button data-gk="duck" aria-label="התכופפות">⬇️</button><button data-gk="right" aria-label="ימינה">➡️</button></div>
   <div class="gover" id="gover"></div>
  </div>`;top();document.body.classList.add('gpage');
  Object.keys(GA).filter(k=>/^(w_|s_|g_|o_|i_)/.test(k)).forEach(gimg);
  const cv=document.getElementById('gc');
  G={cv,ctx:cv.getContext('2d'),pools:gamePools(),started:false,over:false,last:performance.now()};
  sizeGame();gReset();gIntro();applyLook();
  G.raf=requestAnimationFrame(gLoop);
}
function stopGame(){if(G){cancelAnimationFrame(G.raf);G.over=true;G=null}}
function sizeGame(){
  if(!G)return;const st=document.getElementById('gst');const fs=!!st&&document.fullscreenElement===st;
  let W=Math.max(320,window.innerWidth),H=Math.max(300,window.innerHeight);
  const d=Math.min(2,window.devicePixelRatio||1);G.cv.style.width=W+'px';G.cv.style.height=H+'px';G.cv.width=Math.round(W*d);G.cv.height=Math.round(H*d);
  if(st)st.style.width=W+'px';
  const HZ=H*.36,FOOT=H*.93;
  Object.assign(G,{W,H,dpr:d,HZ,FOOT,LS:.43*(FOOT-HZ)/.65});
}
document.addEventListener('fullscreenchange',()=>setTimeout(sizeGame,60));
function gReset(){
  const hw=location.hash.match(/w=(\d)/),w0=hw?ORDER[(+hw[1])%4]:(PREF().start||'paris');
  Object.assign(G,{zones:[{k:w0,start:-99}],zk:w0,bg:w0,portal:null,objs:[],lane:0,lx:0,jt:-1,dk:-1,hearts:3,items:0,ok:0,events:0,inv:0,t:0,ft:0,dist:0,v:12,
    nextRow:20,lastDuck:-9,duckHint:0,count:0,countN:4,goT:0,nextSide:4,learnIn:6,ev:null,evN:0,zoneEv:0,nextZone:null,shake:0,flash:0,parts:[],dragon:null,recent:[],met:{},over:false,started:false,paused:false,score:0});
  for(let z=4;z<ZF;z+=3.2)spawnSide(z);G.nextSide=ZF;
  gHud();setQ(null);
}
function zoneAt(za){let k=G.zones[0].k;for(const z of G.zones)if(za>=z.start)k=z.k;return k}
function gIntro(){
  const o=document.getElementById('gover');o.hidden=false;
  o.innerHTML=`<div class="gcard"><h3 class="fr">La course ! 🏃‍♀️</h3><p>Chloé רצה בכל צרפת! מפריז לחוף הים, לטירה ולאלפים.</p>
  <div class="gworlds">${ORDER.map(k=>`<div><img src="${GA['w_'+k]||''}" alt=""><span>${WL[k].em} ${WL[k].he}</span></div>`).join('')}</div>
  <p><b>⬅️ ➡️</b> מחליפים מסלול · <b>⬆️ / רווח</b> קופצים · <b>⬇️</b> מתכופפים מתחת לגרזנים ולדרקון!</p>
  <p>💬 Chloé שואלת אותך שאלות בצרפתית. רוצי לתשובה שלך, ואין תשובה לא נכונה!</p>
  ${(()=>{const n=Object.keys(S.me||{}).map(q=>prefNote(q,S.me[q])).filter(Boolean);return n.length?`<p>👧 Chloé זוכרת אותך:<br>${n.join(' · ')}</p>`:''})()}
  ${Object.keys(S.me||{}).length?`<p><button class="gctlb" data-greset="1">🔄 לאפס את התשובות ולענות מחדש</button></p>`:''}
  ${S.run?`<p>🏆 השיא שלך: <b>${S.run}</b></p>`:''}<button class="big" data-gstart="1">Jouer ! ▶️</button></div>`;o.innerHTML=gx(o.innerHTML);
}
function gStart(){
  if(!G)return;if(G.over)gReset();
  document.getElementById('gover').hidden=true;G.started=true;G.last=performance.now();
  G.count=3.999;G.countN=4;mark();
}
function gHud(){
  const h=document.getElementById('ghud');if(!h||!G)return;const w=WL[G.zk];
  h.innerHTML=`<span>${'❤️'.repeat(G.hearts)}${'🤍'.repeat(Math.max(0,3-G.hearts))}</span><span>${PREF().croissant?"🥐":w.itemEm} ${G.items}</span><span>⭐ ${G.ok}</span><span>📏 ${Math.floor(G.dist)} מ'</span><span>🏆 ${S.run||0}</span>`;
}
function setQ(html){const q=document.getElementById('gq');if(!q)return;if(!html){q.hidden=true;return}q.innerHTML=gx(html);q.hidden=false}
function feedback(html,good){const f=document.getElementById('gfb');if(!f)return;f.innerHTML=gx(html);f.className='gfb '+(good?'good':'bad');f.hidden=false;clearTimeout(f._t);f._t=setTimeout(()=>{f.hidden=true},2800)}
function bigTitle(a,b){const t=document.getElementById('gtitle');if(!t)return;t.innerHTML=`<b class="fr">${a}</b><span>${b}</span>`;t.hidden=false;t.classList.remove('on');void t.offsetWidth;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>{t.hidden=true},2400)}
function gKey(k){
  if(!G)return;
  if(k==='mute'){S.mute=!S.mute;save();const b=document.getElementById('gmute');if(b)b.textContent=S.mute?'🔇':'🎵';return}
  if(k==='full'){const st=document.getElementById('gst');try{if(document.fullscreenElement)document.exitFullscreen();else st.requestFullscreen().catch(()=>toast('⛶ המסך המלא לא עובד כאן. בקובץ Francais.html במחשב הוא כן עובד.'))}catch(e){}return}
  if(k==='pause'){if(G.started&&!G.over){G.paused=!G.paused;G.last=performance.now()}return}
  if(!G.started||G.over){if(k==='jump')gStart();return}
  if(G.paused){G.paused=false;G.last=performance.now();return}
  if(k==='left')G.lane=Math.max(-1,G.lane-1);
  if(k==='right')G.lane=Math.min(1,G.lane+1);
  if(k==='jump'&&G.jt<0){G.dk=-1;G.jt=0;sfx('jump')}
  if(k==='duck'){if(G.dk<0)sfx('duck');G.jt=-1;G.dk=0;G.lastDuck=G.t}
}
document.addEventListener('keydown',e=>{
  if(!G||!document.getElementById('gc'))return;
  const m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'duck',' ':'jump',a:'left',d:'right',w:'jump',s:'duck',A:'left',D:'right',W:'jump',S:'duck',Enter:'jump',Escape:'pause',p:'pause',P:'pause'}[e.key];
  if(m){e.preventDefault();gKey(m)}
});
let SW=null;
document.addEventListener('pointerdown',e=>{if(e.target.id==='gc')SW={x:e.clientX,y:e.clientY}});
document.addEventListener('pointerup',e=>{if(!SW||!G)return;const dx=e.clientX-SW.x,dy=e.clientY-SW.y;SW=null;
  if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy))gKey(dx<0?'left':'right');else if(dy>30)gKey('duck');else gKey('jump')});
window.addEventListener('resize',sizeGame);

// ---------- spawning ----------
const pick=a=>a[Math.floor(Math.random()*a.length)];
function spawnSide(z){
  const za=G.dist+z;if(nearZone(za,4))return;
  const w=WL[zoneAt(za)],side=Math.random()<.5?-1:1;
  G.objs.push({t:'dec',k:pick(w.side),X:side*(2.3+Math.random()*.5),z,v:Math.floor(Math.random()*12)});
}
function nearZone(za,d){return G.zones.some(z=>z.start>0&&Math.abs(za-z.start)<(d||7))}
function ob(k,lane,z,kind){
  const o={t:'ob',k,lane,z,kind,v:Math.floor(Math.random()*12)};
  if(k==='o_axes'){o.all=1;o.lane=0}
  G.objs.push(o);return o;
}
function spawnRow(){
  const z=ZF,za=G.dist+z;if(nearZone(za)||G.ev)return;
  const pf=PREF(),w0=WL[zoneAt(za)],duck=pf.dragon==='none'?w0.duck.filter(k=>k!=='o_dragon'):w0.duck,w={...w0,duck};
  const r=Math.random,lanes=[-1,0,1].sort(()=>r()-.5);let p=r();
  if(pf.jump==='more'&&p>=.42&&p<.6&&r()<.6)p=.3;if(pf.jump==='less'&&p<.42&&r()<.5)p=.95;
  if(pf.surprise&&r()<.07)G.objs.push({t:'gift',lane:lanes[2],z:z+2,y:.5});
  if(pf.treasure&&r()<.25){coinTrail(lanes[2],z+1,6)}
  if(w.duck.length&&p<.22){
    const k=pick(w.duck);
    if(k==='o_axes'){ob(k,0,z,'duck');coinTrail(lanes[0],z+2,4)}
    else{ob(k,lanes[0],z,'duck');ob(pick(w.low),lanes[1],z,'low');coinTrail(lanes[2],z,5)}
    return;
  }
  if(p<.42){ob(pick(w.low),lanes[0],z,'low');coinTrail(lanes[1],z,5)}
  else if(p<.6){ob(pick(w.tall),lanes[0],z,'tall');coinTrail(lanes[1],z-1,5)}
  else if(p<.76){ob(pick(w.low),lanes[0],z,'low');for(let i=0;i<5;i++)G.objs.push({t:'it',lane:lanes[0],z:z-2+i,y:Math.sin(Math.PI*(i+.5)/5)*1.2+.2})}
  else if(p<.9){ob(pick(w.tall),lanes[0],z,'tall');ob(pick(w.low),lanes[1],z,'low');coinTrail(lanes[2],z,4)}
  else coinTrail(lanes[0],z,7);
  if(G.hearts<3&&r()<.08)G.objs.push({t:'heart',lane:lanes[2],z:z+1,y:.5});
}
function coinTrail(l,z,n){for(let i=0;i<n;i++)G.objs.push({t:'it',lane:l,z:z+i*1.15,y:.3})}

// ---------- questions about her (no wrong answers) ----------
// ---------- what Chloé knows about you ----------
const PQ={gender:"Tu es une fille ou un garçon ?",royal:"Tu préfères les princesses ou les princes ?",level:"Tu préfères facile ou difficile ?",jump:"Tu aimes sauter ?",dragon:"Tu aimes les dragons ?",treasure:"Tu aimes les trésors ?",surprise:"Tu aimes les surprises ?",croissant:"Tu aimes les croissants ?",snow:"Tu aimes la neige ?",flowers:"Tu aimes les fleurs ?",color:"Quelle est ta couleur préférée ?",place:"Tu préfères la plage ou la montagne ?",season:"Quelle saison tu préfères ?",fruit:"Quel est ton fruit préféré ?",tired:"Tu es fatiguée ?",time:"Tu préfères le jour ou la nuit ?",animal:"Quel est ton animal préféré ?"};
function PREF(){
  const m=S.me||{},p={};
  p.color={"le rouge":'#e63946',"le bleu":'#1f4fd1',"le violet":'#7b2cbf'}[m[PQ.color]]||null;
  p.start={"la plage":'plage',"la montagne":'alpes'}[m[PQ.place]]||null;
  p.amb={"l'hiver":'snow',"le printemps":'petals'}[m[PQ.season]]||null;
  p.fruit={"la fraise":'🍓',"la pomme":'🍎',"la banane":'🍌'}[m[PQ.fruit]]||'❤️';
  p.speed={"Oui":.8,"Un peu":.9}[m[PQ.tired]]||1;
  p.night=m[PQ.time]==="la nuit";
  p.level={"facile":'easy',"difficile":'hard'}[m[PQ.level]]||'mid';
  if(p.level==='easy')p.speed*=.85;if(p.level==='hard')p.speed*=1.15;
  p.jump={"Oui, beaucoup !":'more',"Non":'less'}[m[PQ.jump]]||null;
  p.dragon={"Oui !":'more',"Non, j'ai peur !":'none'}[m[PQ.dragon]]||null;
  p.treasure=m[PQ.treasure]==="Oui !"||m[PQ.treasure]==="Beaucoup !";
  p.surprise=m[PQ.surprise]==="Oui !"||m[PQ.surprise]==="Beaucoup !";
  p.croissant=m[PQ.croissant]==="Oui, miam !";
  if(!p.amb&&m[PQ.snow]==="Oui !")p.amb='snow';
  if(!p.amb&&(m[PQ.flowers]==="Oui !"||m[PQ.flowers]==="Beaucoup !"))p.amb='petals';
  p.boy=m[PQ.gender]==="Je suis un garçon";
  p.royal={"les princesses":'princesse',"les princes":'prince',"les chevaliers !":'chevalier'}[m[PQ.royal]]||null;
  p.pet={"le chien":'🐶',"l'écureuil":'🐿️',"le tigre":'🐯'}[m[PQ.animal]]||null;
  return p;
}
const PNOTE={
 "le rouge":'🎨 מעכשיו המשחק אדום!',"le bleu":'🎨 מעכשיו המשחק כחול!',"le violet":'🎨 מעכשיו המשחק סגול!',
 "la plage":'🏖️ בריצה הבאה מתחילים בים!',"la montagne":'⛰️ בריצה הבאה מתחילים בהרים!',
 "l'hiver":'❄️ מעכשיו יורד שלג בכל העולמות!',"le printemps":'🌸 מעכשיו עפים פרחים בכל העולמות!',"l'été":'☀️ קיץ! הכל נשאר שמשי',
 "la fraise":'🍓 במקום לבבות יופיעו תותים!',"la pomme":'🍎 במקום לבבות יופיעו תפוחים!',"la banane":'🍌 במקום לבבות יופיעו בננות!',
 "Oui":null,"Un peu":null,
 "la nuit":'🌙 מעכשיו רצים בלילה!',"le jour":'☀️ רצים ביום!',
 "le chien":'🐶 כלב קטן ירוץ איתך!',"l'écureuil":'🐿️ סנאי קטן ירוץ איתך!',"le tigre":'🐯 טיגריס קטן ירוץ איתך!'
};
function prefNote(q,a){
  const X={[PQ.level]:{"facile":'🐢 המשחק יהיה קל: פחות מכשולים ויותר לאט',"moyen":'🙂 המשחק בינוני',"difficile":'🔥 המשחק יהיה קשה: יותר מכשולים ויותר מהר!'},
   [PQ.jump]:{"Oui, beaucoup !":'🦘 יהיו יותר דברים לקפוץ מעליהם!',"Non":'🙂 יהיו פחות קפיצות'},
   [PQ.dragon]:{"Oui !":'🐉 דרקונים יעופו בשמיים בכל העולמות!',"Non, j'ai peur !":'🛡️ אין יותר דרקונים! רק גרזנים'},
   [PQ.treasure]:{"Oui !":'💎 יש יותר אוצרות לאסוף, וכל אחד שווה פי 2!',"Beaucoup !":'💎 יש יותר אוצרות לאסוף, וכל אחד שווה פי 2!'},
   [PQ.surprise]:{"Oui !":'🎁 מדי פעם תופיע מתנת הפתעה: לב או כוכבים!',"Beaucoup !":'🎁 מדי פעם תופיע מתנת הפתעה: לב או כוכבים!'},
   [PQ.croissant]:{"Oui, miam !":'🥐 בכל העולמות אוספים קרואסונים!'},
   [PQ.snow]:{"Oui !":'❄️ יורד שלג בכל העולמות!'},
   [PQ.flowers]:{"Oui !":'🌸 עפים פרחים בכל העולמות!',"Beaucoup !":'🌸 עפים פרחים בכל העולמות!'}};
  X[PQ.gender]={"Je suis une fille":'👧 Chloé תדבר אלייך בלשון נקבה',"Je suis un garçon":'👦 Chloé תדבר אליך בלשון זכר',"Je préfère ne pas dire":'🤐 בסדר גמור!'};
  X[PQ.royal]={"les princesses":'👸 Chloé תקרא לך "princesse" בתחילת הריצה!',"les princes":'🤴 Chloé תקרא לך "prince" בתחילת הריצה!',"les chevaliers !":'🛡️ Chloé תקרא לך "chevalier" בתחילת הריצה!'};
  if(X[q])return X[q][a]||'';
  if(q===PQ.tired)return a==="Oui"?'😴 המשחק יהיה יותר לאט, כדי שתנוחי':a==="Un peu"?'🥱 המשחק יהיה קצת יותר לאט':'⚡ מהירות רגילה!';
  const keys=Object.values(PQ);return keys.includes(q)?(PNOTE[a]||''):'';
}
const GBOY=[["את הכי אוהבת","אתה הכי אוהב"],["את אוהבת","אתה אוהב"],["אוהבת","אוהב"],["את מעדיפה","אתה מעדיף"],["את רוצה","אתה רוצה"],["את עייפה","אתה עייף"],["את קמה","אתה קם"],["את שמחה","אתה שמח"],["את מדברת","אתה מדבר"],["את בת או בן","אתה בן או בת"],["בת כמה את","בן כמה אתה"],["אני בת 9","אני בן 9"],["אני בת 10","אני בן 10"],["אני בת 11","אני בן 11"],["עלייך","עליך"],["אלייך","אליך"],["רוצי","רוץ"],["אני מתה","אני מת"],["מפחדת","מפחד"],["ישנה!","ישן!"],["שתנוחי","שתנוח"],["fatiguée","fatigué"],["contente","content"],["קוֹנְטָאנְט","קוֹנְטָאן"]];
function gx(t){if(!t||!PREF().boy)return t;for(const[a,b]of GBOY)t=t.split(a).join(b);return t}
function applyLook(){
  const p=PREF(),q=document.getElementById('gq'),h=document.getElementById('ghud');
  if(q)q.style.borderColor=p.color||'';if(h)h.style.background=p.color?p.color+'d9':'';
}
const ME=[
 {q:"Comment ça va ?",hp:"קוֹמָאן סָה וָה?",he:"מה שלומך?",a:[["Très bien !","טוב מאוד!","😄"],["Bien","טוב","🙂"],["Comme ci, comme ça","ככה-ככה","😐"]]},
 {q:"Tu aimes les chiens ?",hp:"טוּ אֶם לֶה שְׁיֶין?",he:"את אוהבת כלבים?",a:[["Oui !","כן!","🐶"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Quelle est ta couleur préférée ?",hp:"קֶל אֶה טָה קוּלֶר פְּרֶפֶרֶה?",he:"מה הצבע האהוב עלייך?",a:[["le rouge","אדום","❤️"],["le bleu","כחול","💙"],["le violet","סגול","💜"]]},
 {q:"Tu as quel âge ?",hp:"טוּ אָה קֶל אָז'?",he:"בת כמה את?",a:[["J'ai neuf ans","אני בת 9","9️⃣"],["J'ai dix ans","אני בת 10","🔟"],["J'ai onze ans","אני בת 11","1️⃣"]]},
 {q:"Quel est ton animal préféré ?",hp:"קֶל אֶה טוֹן אָנִימָל פְּרֶפֶרֶה?",he:"מה החיה האהובה עלייך?",a:[["le chien","כלב","🐶"],["l'écureuil","סנאי","🐿️"],["le tigre","טיגריס","🐯"]]},
 {q:"Tu préfères la plage ou la montagne ?",hp:"טוּ פְּרֶפֶר לָה פְּלָאז' אוּ לָה מוֹנְטָנְיְה?",he:"את מעדיפה ים או הרים?",a:[["la plage","הים","🏖️"],["la montagne","ההרים","⛰️"],["les deux !","שניהם!","🤩"]]},
 {q:"Tu aimes les croissants ?",hp:"טוּ אֶם לֶה קְרוּאָסוֹן?",he:"את אוהבת קרואסונים?",a:[["Oui, miam !","כן, יאמי!","🥐"],["Un peu","קצת","🤏"],["Non, merci","לא, תודה","🙅‍♀️"]]},
 {q:"Quelle saison tu préfères ?",hp:"קֶל סֶזוֹן טוּ פְּרֶפֶר?",he:"איזו עונה את הכי אוהבת?",a:[["l'été","הקיץ","☀️"],["l'hiver","החורף","❄️"],["le printemps","האביב","🌸"]]},
 {q:"Quel est ton fruit préféré ?",hp:"קֶל אֶה טוֹן פְרוּאִי פְּרֶפֶרֶה?",he:"מה הפרי האהוב עלייך?",a:[["la fraise","תות","🍓"],["la pomme","תפוח","🍎"],["la banane","בננה","🍌"]]},
 {q:"Tu aimes voyager ?",hp:"טוּ אֶם וּוֹאָיָאז'ֶה?",he:"את אוהבת לטייל?",a:[["Oui, beaucoup !","כן, מאוד!","✈️"],["Oui","כן","🙂"],["Un peu","קצת","🤏"]]},
 {q:"Tu parles français ?",hp:"טוּ פָּרְל פְרָאנְסֶה?",he:"את מדברת צרפתית?",a:[["Un peu !","קצת!","🤏"],["Oui !","כן!","🇫🇷"],["Pas encore","עוד לא","🌱"]]},
 {q:"Quel est ton sport préféré ?",hp:"קֶל אֶה טוֹן סְפּוֹר פְּרֶפֶרֶה?",he:"מה הספורט האהוב עלייך?",a:[["la natation","שחייה","🏊‍♀️"],["la danse","ריקוד","💃"],["le foot","כדורגל","⚽"]]},
 {q:"Chocolat ou vanille ?",hp:"שׁוֹקוֹלָה אוּ וָנִיי?",he:"שוקולד או וניל?",a:[["le chocolat","שוקולד","🍫"],["la vanille","וניל","🍦"],["les deux !","שניהם!","😋"]]},
 {q:"Tu aimes l'école ?",hp:"טוּ אֶם לֶקוֹל?",he:"את אוהבת את בית הספר?",a:[["Oui !","כן!","🏫"],["Un peu","קצת","🤏"],["Non","לא","🙈"]]},
 {q:"Tu aimes dessiner ?",hp:"טוּ אֶם דֶסִינֶה?",he:"את אוהבת לצייר?",a:[["Oui, beaucoup !","כן, מאוד!","🎨"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Quel est ton jour préféré ?",hp:"קֶל אֶה טוֹן ז'וּר פְּרֶפֶרֶה?",he:"מה היום האהוב עלייך?",a:[["le vendredi","שישי","🎉"],["le samedi","שבת","😴"],["le mercredi","רביעי","📅"]]},
 {q:"Tu aimes la musique ?",hp:"טוּ אֶם לָה מוּזִיק?",he:"את אוהבת מוזיקה?",a:[["Oui !","כן!","🎵"],["Beaucoup !","מאוד!","🎶"],["Un peu","קצת","🤏"]]},
 {q:"Tu es fatiguée ?",hp:"טוּ אֶה פָטִיגֶה?",he:"את עייפה?",a:[["Non !","לא!","⚡"],["Un peu","קצת","🥱"],["Oui","כן","😴"]]},
 {q:"Tu aimes Paris ?",hp:"טוּ אֶם פָּרִי?",he:"את אוהבת את פריז?",a:[["J'adore !","אני מתה על זה!","😍"],["Oui !","כן!","🗼"],["Un peu","קצת","🤏"]]},
 {q:"Tu préfères le jour ou la nuit ?",hp:"טוּ פְּרֶפֶר לֶה ז'וּר אוּ לָה נוּאִי?",he:"את מעדיפה יום או לילה?",a:[["le jour","יום","☀️"],["la nuit","לילה","🌙"],["les deux !","שניהם!","🌗"]]},
];
ME.push(
 {q:"Tu es une fille ou un garçon ?",hp:"טוּ אֶה אִין פִיי אוּ אָן גָרְסוֹן?",he:"את בת או בן?",a:[["Je suis une fille","אני בת","👧"],["Je suis un garçon","אני בן","👦"],["Je préfère ne pas dire","מעדיפ/ה לא להגיד","🤐"]]},
 {q:"Tu préfères les princesses ou les princes ?",hp:"טוּ פְּרֶפֶר לֶה פְּרָנְסֶס אוּ לֶה פְּרָנְס?",he:"נסיכות או נסיכים?",a:[["les princesses","נסיכות","👸"],["les princes","נסיכים","🤴"],["les chevaliers !","אבירים!","🛡️"]]},
 {q:"Tu préfères facile ou difficile ?",hp:"טוּ פְּרֶפֶר פָסִיל אוּ דִיפִיסִיל?",he:"קל או קשה?",a:[["facile","קל","🐢"],["moyen","בינוני","🙂"],["difficile","קשה","🔥"]]},
 {q:"Tu aimes sauter ?",hp:"טוּ אֶם סוֹטֶה?",he:"את אוהבת לקפוץ?",a:[["Oui, beaucoup !","כן, מאוד!","🦘"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu aimes les dragons ?",hp:"טוּ אֶם לֶה דְרָאגוֹן?",he:"את אוהבת דרקונים?",a:[["Oui !","כן!","🐉"],["Un peu","קצת","🤏"],["Non, j'ai peur !","לא, אני מפחדת!","😱"]]},
 {q:"Tu aimes les trésors ?",hp:"טוּ אֶם לֶה טְרֶזוֹר?",he:"את אוהבת אוצרות?",a:[["Oui !","כן!","💎"],["Beaucoup !","מאוד!","👑"],["Un peu","קצת","🤏"]]},
 {q:"Tu aimes les surprises ?",hp:"טוּ אֶם לֶה סוּרְפְּרִיז?",he:"את אוהבת הפתעות?",a:[["Oui !","כן!","🎁"],["Beaucoup !","מאוד!","🎉"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu aimes la pizza ?",hp:"טוּ אֶם לָה פִּיצָה?",he:"את אוהבת פיצה?",a:[["Oui, miam !","כן, יאמי!","🍕"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu aimes nager ?",hp:"טוּ אֶם נָאז'ֶה?",he:"את אוהבת לשחות?",a:[["Oui !","כן!","🏊‍♀️"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu préfères le chocolat ou les bonbons ?",hp:"טוּ פְּרֶפֶר לֶה שׁוֹקוֹלָה אוּ לֶה בּוֹנְבּוֹן?",he:"שוקולד או סוכריות?",a:[["le chocolat","שוקולד","🍫"],["les bonbons","סוכריות","🍬"],["les deux !","שניהם!","😋"]]},
 {q:"Tu as un frère ou une sœur ?",hp:"טוּ אָה אָן פְרֶר אוּ אִין סֶר?",he:"יש לך אח או אחות?",a:[["Oui, un frère","כן, אח","👦"],["Oui, une sœur","כן, אחות","👧"],["Les deux !","שניהם!","👫"]]},
 {q:"Tu aimes les avions ?",hp:"טוּ אֶם לֶז אָוְויוֹן?",he:"את אוהבת מטוסים?",a:[["J'adore !","אני מתה על זה!","✈️"],["Oui","כן","🙂"],["Un peu","קצת","🤏"]]},
 {q:"Tu aimes la neige ?",hp:"טוּ אֶם לָה נֶז'?",he:"את אוהבת שלג?",a:[["Oui !","כן!","☃️"],["Un peu","קצת","🤏"],["Non, j'ai froid !","לא, קר לי!","🥶"]]},
 {q:"Quel est ton repas préféré ?",hp:"קֶל אֶה טוֹן רְפָּה פְּרֶפֶרֶה?",he:"מה הארוחה האהובה עלייך?",a:[["le petit-déjeuner","ארוחת בוקר","🥐"],["le déjeuner","ארוחת צהריים","🍝"],["le dîner","ארוחת ערב","🍲"]]},
 {q:"Tu aimes les glaces ?",hp:"טוּ אֶם לֶה גְלָס?",he:"את אוהבת גלידה?",a:[["Oui, beaucoup !","כן, מאוד!","🍦"],["Oui","כן","🙂"],["Un peu","קצת","🤏"]]},
 {q:"Tu aimes lire ?",hp:"טוּ אֶם לִיר?",he:"את אוהבת לקרוא?",a:[["Oui !","כן!","📚"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu aimes chanter ?",hp:"טוּ אֶם שָׁאנְטֶה?",he:"את אוהבת לשיר?",a:[["Oui !","כן!","🎤"],["Un peu","קצת","🤏"],["Non","לא","🙊"]]},
 {q:"Tu aimes danser ?",hp:"טוּ אֶם דָאנְסֶה?",he:"את אוהבת לרקוד?",a:[["Oui !","כן!","💃"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Quel est ton jeu préféré ?",hp:"קֶל אֶה טוֹן ז'ֶה פְּרֶפֶרֶה?",he:"מה המשחק האהוב עלייך?",a:[["les jeux vidéo","משחקי מחשב","🎮"],["les jeux de société","משחקי קופסה","🎲"],["cache-cache","מחבואים","🙈"]]},
 {q:"Tu aimes le soleil ?",hp:"טוּ אֶם לֶה סוֹלֵיי?",he:"את אוהבת שמש?",a:[["Oui !","כן!","☀️"],["Un peu","קצת","🤏"],["Non, il fait chaud !","לא, חם!","🥵"]]},
 {q:"Tu préfères les chats ou les chiens ?",hp:"טוּ פְּרֶפֶר לֶה שָׁה אוּ לֶה שְׁיֶין?",he:"חתולים או כלבים?",a:[["les chiens !","כלבים!","🐶"],["les chiens, bien sûr !","כלבים, ברור!","🐕"],["pas les chats !","לא חתולים!","🙅‍♀️"]]},
 {q:"Tu aimes les pâtes ?",hp:"טוּ אֶם לֶה פָּאט?",he:"את אוהבת פסטה?",a:[["Oui, miam !","כן, יאמי!","🍝"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu aimes les fleurs ?",hp:"טוּ אֶם לֶה פְלֶר?",he:"את אוהבת פרחים?",a:[["Oui !","כן!","🌸"],["Beaucoup !","מאוד!","💐"],["Un peu","קצת","🤏"]]},
 {q:"Tu veux aller où ?",hp:"טוּ וֶה אָלֶה אוּ?",he:"לאן את רוצה לטוס?",a:[["à Paris","לפריז","🗼"],["à Londres","ללונדון","🇬🇧"],["à New York","לניו יורק","🗽"]]},
 {q:"Tu aimes faire du vélo ?",hp:"טוּ אֶם פֶר דוּ וֶלוֹ?",he:"את אוהבת לרכוב על אופניים?",a:[["Oui !","כן!","🚲"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu préfères la mer ou la piscine ?",hp:"טוּ פְּרֶפֶר לָה מֶר אוּ לָה פִּיסִין?",he:"ים או בריכה?",a:[["la mer","ים","🌊"],["la piscine","בריכה","🏊‍♀️"],["les deux !","שניהם!","🤩"]]},
 {q:"Tu aimes les gâteaux ?",hp:"טוּ אֶם לֶה גָאטוֹ?",he:"את אוהבת עוגות?",a:[["Oui, miam !","כן, יאמי!","🎂"],["Oui","כן","🙂"],["Un peu","קצת","🤏"]]},
 {q:"Tu as un animal ?",hp:"טוּ אָה אָן אָנִימָל?",he:"יש לך חיית מחמד?",a:[["Oui, un chien","כן, כלב","🐶"],["Non","לא","🙅‍♀️"],["Je veux un chien !","אני רוצה כלב!","🙏"]]},
 {q:"Tu aimes les films ?",hp:"טוּ אֶם לֶה פִילְם?",he:"את אוהבת סרטים?",a:[["Oui !","כן!","🎬"],["Beaucoup !","מאוד!","🍿"],["Un peu","קצת","🤏"]]},
 {q:"Tu aimes la pluie ?",hp:"טוּ אֶם לָה פְּלוּאִי?",he:"את אוהבת גשם?",a:[["Oui !","כן!","🌧️"],["Un peu","קצת","🤏"],["Non","לא","☂️"]]},
 {q:"Tu te lèves tôt ?",hp:"טוּ טֶה לֶב טוֹ?",he:"את קמה מוקדם?",a:[["Oui","כן","⏰"],["Non, je dors !","לא, אני ישנה!","😴"],["Parfois","לפעמים","🤷‍♀️"]]},
 {q:"Tu aimes les mathématiques ?",hp:"טוּ אֶם לֶה מָטֶמָטִיק?",he:"את אוהבת חשבון?",a:[["Oui !","כן!","🔢"],["Un peu","קצת","🤏"],["Non","לא","🙈"]]},
 {q:"Tu aimes les fraises ?",hp:"טוּ אֶם לֶה פְרֶז?",he:"את אוהבת תותים?",a:[["Oui, miam !","כן, יאמי!","🍓"],["Un peu","קצת","🤏"],["Non","לא","🙅‍♀️"]]},
 {q:"Tu es contente ?",hp:"טוּ אֶה קוֹנְטָאנְט?",he:"את שמחה?",a:[["Oui, très !","כן, מאוד!","😄"],["Oui","כן","🙂"],["Un peu","קצת","🤏"]]},
 {q:"Tu aimes jouer dehors ?",hp:"טוּ אֶם ז'וּאֶה דְהוֹר?",he:"את אוהבת לשחק בחוץ?",a:[["Oui !","כן!","🌳"],["Un peu","קצת","🤏"],["Non","לא","🏠"]]},
 {q:"Tu aimes les dinosaures ?",hp:"טוּ אֶם לֶה דִינוֹזוֹר?",he:"את אוהבת דינוזאורים?",a:[["Oui !","כן!","🦖"],["Un peu","קצת","🤏"],["Non, j'ai peur !","לא, אני מפחדת!","😱"]]},
 {q:"Tu aimes les licornes ?",hp:"טוּ אֶם לֶה לִיקוֹרְן?",he:"את אוהבת חדי-קרן?",a:[["Oui !","כן!","🦄"],["Beaucoup !","מאוד!","💖"],["Un peu","קצת","🤏"]]}
);
// ---------- learning games: numbers, colours, pictures ----------
const GNUMS=[["un","אָן"],["deux","דֶה"],["trois","טְרוּאָה"],["quatre","קָאטְר"],["cinq","סָנְק"],["six","סִיס"],["sept","סֶט"],["huit","וִויט"],["neuf","נֶף"],["dix","דִיס"],["onze","אוֹנְז"],["douze","דוּז"],["treize","טְרֶז"],["quatorze","קָטוֹרְז"],["quinze","קָנְז"],["seize","סֶז"],["dix-sept","דִיס-סֶט"],["dix-huit","דִיז-וִויט"],["dix-neuf","דִיז-נֶף"],["vingt","וָן"]];
const GCOLS=[["rouge","רוּז'","אדום","#e63946"],["bleu","בְּלֶה","כחול","#1f4fd1"],["vert","וֶר","ירוק","#2a9d58"],["jaune","ז'וֹן","צהוב","#f4c430"],["rose","רוֹז","ורוד","#f78fb3"],["violet","וִויוֹלֶה","סגול","#7b2cbf"],["orange","אוֹרָאנְז'","כתום","#f77f00"],["noir","נוּאָר","שחור","#1b1b1b"],["blanc","בְּלָאן","לבן","#ffffff"],["marron","מָארוֹן","חום","#8b5a2b"],["gris","גְרִי","אפור","#9aa0a6"]];
const GPICS=[["le chien","לֶה שְׁיֶין","כלב","🐶"],["la pomme","לָה פּוֹם","תפוח","🍎"],["le soleil","לֶה סוֹלֵיי","שמש","☀️"],["la maison","לָה מֶזוֹן","בית","🏠"],["la voiture","לָה ווּאָטוּר","מכונית","🚗"],["l'avion","לָאוְויוֹן","מטוס","✈️"],["le gâteau","לֶה גָאטוֹ","עוגה","🎂"],["la fleur","לָה פְלֶר","פרח","🌸"],["le livre","לֶה לִיבְר","ספר","📖"],["l'arbre","לָארְבְּר","עץ","🌳"],["la lune","לָה לוּן","ירח","🌙"],["l'étoile","לֶטוּאָל","כוכב","⭐"],["le poisson","לֶה פּוּאָסוֹן","דג","🐟"],["l'oiseau","לוּאָזוֹ","ציפור","🐦"],["la glace","לָה גְלָס","גלידה","🍦"],["le lapin","לֶה לָאפָּן","ארנב","🐰"],["le cheval","לֶה שְׁוָאל","סוס","🐴"],["la mer","לָה מֶר","ים","🌊"],["le train","לֶה טְרָן","רכבת","🚂"],["le ballon","לֶה בָּאלוֹן","כדור","⚽"],["le fromage","לֶה פְרוֹמָאז'","גבינה","🧀"],["le pain","לֶה פָּן","לחם","🥖"],["le cœur","לֶה קֶר","לב","❤️"],["la banane","לָה בָּנָאן","בננה","🍌"],["le bateau","לֶה בָּאטוֹ","סירה","⛵"],["la pluie","לָה פְּלוּאִי","גשם","🌧️"],["le chapeau","לֶה שָׁאפּוֹ","כובע","🎩"],["le lit","לֶה לִי","מיטה","🛏️"],["la chaussure","לָה שׁוֹסוּר","נעל","👟"],["le papillon","לֶה פָּאפִּיוֹן","פרפר","🦋"]];
function pick3(arr,key){const o=[...arr].sort(()=>Math.random()-.5).slice(0,3);return o}
function startLearn(sub){
  let set,right,say1,label;
  if(sub==='num'){const st=Math.random()<.5?0:10;set=pick3(GNUMS.slice(0,st?20:10).map((n,i)=>[n[0],n[1],String(i+1)]));right=set[Math.floor(Math.random()*3)];label='🔢 רוצי למספר ש-Chloé אומרת!';}
  if(sub==='col'){set=pick3(GCOLS.map(c=>[c[0],c[1],c[2],c[3]]));right=set[Math.floor(Math.random()*3)];label='🎨 רוצי לצבע ש-Chloé אומרת!';}
  if(sub==='pic'){set=pick3(GPICS.map(x=>[x[0],x[1],x[2],x[3]]));right=set[Math.floor(Math.random()*3)];label='🖼️ רוצי לציור הנכון!';}
  G.ev={kind:'learn',sub,right};
  set.forEach((a,i)=>G.objs.push({t:'ans',lane:i-1,z:ZF,a:{sub,fr:a[0],hp:a[1],x:a[2],c:a[3]}}));
  setQ(`<button class="gsay" data-say="${esc(right[0])}" aria-label="להשמיע">🔊</button><span style="display:flex;flex-direction:column;align-items:center;line-height:1.25"><b class="fr">👧 ${esc(right[0])}</b><small>${right[1]}</small></span><span>${label}</span><span class="gans">${G.objs.filter(o=>o.t==='ans').sort((x,y)=>x.lane-y.lane).map(o=>`<i style="border-color:${['#e63946','#1f4fd1','#2a9d58'][o.lane+1]}">${['⬅️','⬆️','➡️'][o.lane+1]} ${sub==='num'?`<b>${o.a.x}</b>`:sub==='col'?`<span style="display:inline-block;width:28px;height:28px;border-radius:50%;vertical-align:middle;border:2px solid #1b2340;background:${o.a.c}"></span>`:`<span style="font-size:28px">${o.a.c}</span>`}</i>`).join('')}</span>`);
  say(right[0],'kid');
}
function answerLearn(a){
  const e=G.ev;if(!e)return;const ok=a.fr===e.right[0];
  const show=x=>e.sub==='num'?x[2]:e.sub==='col'?x[2]:x[3]+' '+x[2];
  if(ok){G.ok++;S.stars++;save();stats();sfx('good');say('Bravo !','kid');feedback(`✅ <b class="fr">${esc(e.right[0])}</b> = ${esc(show(e.right))} · 👧 <b class="fr">Bravo !</b>`,true)}
  else{sfx('bad');say(e.right[0],'kid');feedback(`🤏 כמעט! <b class="fr">${esc(e.right[0])}</b> = ${esc(show(e.right))}`,false)}
  G.met[e.right[0]]={fr:e.right[0],he:e.sub==='num'?e.right[2]:e.right[2],em:e.sub==='pic'?e.right[3]:e.sub==='num'?'🔢':'🎨'};
  G.ev=null;setQ(null);G.events++;G.zoneEv++;G.learnIn=5;
  if(G.zoneEv>=3&&!G.nextZone){G.zoneEv=0;const k=ORDER[(ORDER.indexOf(zoneAt(G.dist+ZF))+1)%4],st=G.dist+ZF+2;G.zones.push({k,start:st});G.nextZone={k,start:st}}
  gHud();
}
const REPLY=[["Moi aussi !","גם אני!"],["Super !","סופר!"],["C'est génial !","זה מעולה!"],["Ah, d'accord !","אה, בסדר!"],["Moi aussi, j'adore !","גם אני מתה על זה!"]];
function startEvent(){
  G.evN=(G.evN||0)+1;const cyc=['me','pic','num','me','col','pic','me','num','col'];const kd=(PQ.gender in (S.me||{}))?cyc[G.evN%cyc.length]:'me';if(kd!=='me'){G.objs=G.objs.filter(o=>!(o.t==='ob'&&o.z>4));return startLearn(kd)}
  const me=S.me||{},fresh=ME.filter(x=>!(x.q in me)&&!G.recent.includes(x.q)),pool=!(PQ.gender in me)?ME.filter(x=>x.q===PQ.gender):fresh.length?fresh:ME;
  let q,g=0;do{q=pool[Math.floor(Math.random()*pool.length)]}while(G.recent.includes(q.q)&&g++<40);
  G.objs=G.objs.filter(o=>!(o.t==='ob'&&o.z>4));
  G.recent=[q.q,...G.recent].slice(0,8);
  G.ev={kind:'me',q};
  [...q.a].sort(()=>Math.random()-.5).forEach((a,i)=>G.objs.push({t:'ans',lane:i-1,z:ZF,a}));
  setQ(`<button class="gsay" data-say="${esc(q.q)}" aria-label="להשמיע">🔊</button><span style="display:flex;flex-direction:column;align-items:center;line-height:1.25"><b class="fr">${esc(q.q)}</b><small>${q.hp} · ${q.he}</small></span><span>רוצי לתשובה שלך!</span><span class="gans">${G.objs.filter(o=>o.t==='ans').sort((x,y)=>x.lane-y.lane).map(o=>`<i style="border-color:${['#e63946','#1f4fd1','#2a9d58'][o.lane+1]}">${['⬅️','⬆️','➡️'][o.lane+1]} ${o.a[2]} <b class="fr">${esc(o.a[0])}</b> ${esc(o.a[1])}</i>`).join('')}</span>`);
  say(gx(q.q),'kid');
}
function answerMe(a){
  const e=G.ev;if(!e)return;const r=REPLY[Math.floor(Math.random()*REPLY.length)];
  G.ok++;S.stars++;S.me=S.me||{};S.me[e.q.q]=a[0];save();stats();sfx('good');
  say(a[0],'kid');setTimeout(()=>say(r[0],'kid'),1300);
  const note=prefNote(e.q.q,a[0]);applyLook();
  feedback(`${a[2]} <b class="fr">${esc(a[0])}</b> = ${esc(a[1])} · 👧 <b class="fr">${r[0]}</b> (${r[1]})${note?`<br>${note}`:''}`,true);
  G.met[a[0]]={fr:a[0],he:a[1],em:a[2]};
  G.ev=null;setQ(null);G.events++;G.zoneEv++;G.learnIn=5;
  if(G.zoneEv>=3&&!G.nextZone){G.zoneEv=0;const k=ORDER[(ORDER.indexOf(zoneAt(G.dist+ZF))+1)%4],st=G.dist+ZF+2;G.zones.push({k,start:st});G.nextZone={k,start:st}}
  gHud();
}
// ---------- (old word events, not used any more) ----------
function startEventOld(depth){
  const kind=['fr2he','he2fr','spell'][G.evN%3];G.evN++;
  let it=pickWord();
  if(kind==='spell'){let tries=0;while(!spellOf(it)&&tries++<40)it=pickWord();if(!spellOf(it)){if((depth||0)<3)startEvent((depth||0)+1);return}}
  G.met[it.fr]=it;
  if(kind==='spell'){G.ev={kind,it,word:spellOf(it),got:0,rowIn:0,rows:0};renderSpell();say(it.fr,'kid');return}
  const opts=[it,...others(it,2)].sort(()=>Math.random()-.5);
  G.ev={kind,it};
  opts.forEach((o,i)=>G.objs.push({t:'sign',lane:i-1,z:ZF,o,good:o===it,txt:kind==='fr2he'?o.he:o.fr,fr:kind==='he2fr'}));
  if(kind==='fr2he'){setQ(`<button class="gsay" data-say="${esc(it.fr)}" aria-label="להשמיע">🔊</button><b class="fr">${esc(it.fr)}</b><span>מה זה? רוצי לשלט הנכון!</span>`);say(it.fr,'kid')}
  else setQ(`<span class="gem2">${it.em}</span><b>${esc(it.he)}</b><span>איך אומרים בצרפתית? רוצי לשלט!</span>`);
}
function renderSpell(){
  const e=G.ev,art=e.it.fr.slice(0,e.it.fr.length-e.word.length).trim();
  const slots=[...e.word].map((c,i)=>`<i class="${i<e.got?'f':''}">${i<e.got?c:'_'}</i>`).join('');
  setQ(`<span class="gem2">${e.it.em}</span><b>${esc(e.it.he)}</b><span class="fr gspell">${art?`<small>${esc(art)}</small> `:''}${slots}</span><span class="fr" style="color:#e63946">Épelle !</span>`);
}
function endEvent(good){
  const e=G.ev;if(!e)return;const it=e.it;
  if(good){G.ok++;S.stars++;S.learned[it.fr]=1;if(S.miss[it.fr])S.miss[it.fr]=Math.max(0,S.miss[it.fr]-1);sfx('good');
    feedback(`✅ <b class="fr">${esc(it.fr)}</b> ${it.em} = ${esc(it.he)} <small>${esc(it.hp||'')}</small>`,true);
    setTimeout(()=>say(['Bravo !','Super !','Très bien !','Génial !'][Math.floor(Math.random()*4)],'kid'),350)}
  else{S.miss[it.fr]=(S.miss[it.fr]||0)+1;sfx('bad');feedback(`❌ <b class="fr">${esc(it.fr)}</b> ${it.em} = ${esc(it.he)} <small>${esc(it.hp||'')}</small>`,false);say(it.fr,'kid')}
  save();stats();G.ev=null;setQ(null);G.events++;G.zoneEv++;G.learnIn=6;
  if(G.zoneEv>=3&&!G.nextZone){G.zoneEv=0;const k=ORDER[(ORDER.indexOf(zoneAt(G.dist+ZF))+1)%4],st=G.dist+ZF+2;G.zones.push({k,start:st});G.nextZone={k,start:st}}
  gHud();
}

// ---------- update ----------
function hitMe(kind){
  if(/god/.test(location.hash)){(window.__gh=window.__gh||[]).push(kind);return}
  if(G.inv>0)return;G.hearts--;G.inv=1.4;G.shake=.35;G.flash=.35;sfx('hit');gHud();
  if(G.hearts<=0)gOver();
}
function jumpH(){return G.jt>=0?APEX*Math.sin(Math.PI*G.jt):0}
function gUpdate(dt){
  G.t+=dt;
  {const full=Math.min(15,8+G.dist/400)*PREF().speed,slow=G.ev&&(G.ev.kind==='me'||G.ev.kind==='learn')&&G.objs.some(o=>o.t==='ans');G.v+=((slow?ZF/10:full)-G.v)*Math.min(1,dt*3)}
  const dz=G.v*dt;G.dist+=dz;G.ft+=dt*(15+G.v*.45);
  G.lx+=(G.lane-G.lx)*Math.min(1,dt*14);
  if(G.jt>=0){G.jt+=dt/JUMP;if(G.jt>=1)G.jt=-1}
  if(G.dk>=0){G.dk+=dt/DUCK;if(G.dk>=1)G.dk=-1}
  const jh=jumpH(),ducking=(G.dk>=0&&G.dk<.92)||(G.t-(G.lastDuck??-9)<1.8);
  if(G.inv>0)G.inv-=dt;if(G.shake>0)G.shake-=dt;if(G.flash>0)G.flash-=dt;
  if(G.portal){G.portal.t+=dt;if(G.portal.t>1.1)G.portal=null}
  if(G.nextZone&&G.dist>=G.nextZone.start){const k=G.nextZone.k;G.portal={from:G.bg,t:0};G.bg=k;G.zk=k;G.nextZone=null;sfx('world');say(WL[k].fr,'kid');bigTitle(WL[k].em+' '+WL[k].fr,WL[k].he);G.parts=[];gHud()}
  while(G.nextSide<G.dist+ZF){spawnSide(G.nextSide-G.dist);G.nextSide+=2.6+Math.random()*2}
  if(G.dist+ZF>=G.nextRow){spawnRow();G.nextRow=G.dist+ZF+Math.max(8,12-G.dist/500)*({easy:1.35,hard:.8}[PREF().level]||1)}
  if(!G.ev){G.learnIn-=dt;if(G.learnIn<=0&&!nearZone(G.dist+ZF))startEvent()}
  else if(G.ev.kind==='spell'&&false){const e=G.ev;e.rowIn-=dt;if(e.rowIn<=0){e.rowIn=1.2;e.rows++;
    const need=e.word[e.got],pool='abcdefghilmnoprstuvéèàç'.split('').filter(c=>c!==need),pk=()=>pool[Math.floor(Math.random()*pool.length)];
    const ls=[need,pk(),pk()];while(ls[2]===ls[1])ls[2]=pk();
    ls.sort(()=>Math.random()-.5).forEach((c,i)=>G.objs.push({t:'letter',lane:i-1,z:ZF,c,good:c===need,row:e.rows}));
    if(e.rows>e.word.length*3){e.got=e.word.length;renderSpell();endEvent(false)}}}
  const my=Math.round(G.lx);
  const dk=G.objs.find(o=>o.t==='ob'&&o.kind==='duck'&&!o.done&&o.z<13&&(o.all||o.lane===my));
  if(dk&&!G.duckHint){G.duckHint=1;feedback('⬇️ <b>להתכופף עכשיו!</b> לוחצים על החץ למטה',true)}
  if(!dk)G.duckHint=0;
  for(const o of G.objs){
    const pz=o.z;o.z-=dz;
    if(o.done||o.t==='dec'||pz<1||o.z>=1)continue;o.done=true;
    if(o.lane!==my&&!o.all)continue;
    if(o.t==='it'){if(Math.abs(jh-(o.y||0))<1.1){o.got=1;G.items+=PREF().treasure?2:1;sfx('coin')}}
    else if(o.t==='heart'){o.got=1;if(G.hearts<3)G.hearts++;sfx('heart');gHud()}
    else if(o.t==='gift'){o.got=1;if(G.hearts<3){G.hearts++;feedback('🎁 הפתעה! קיבלת לב ❤️',true)}else{G.ok+=3;S.stars+=3;save();stats();feedback('🎁 הפתעה! 3 כוכבים ⭐⭐⭐',true)}sfx('heart');gHud()}
    else if(o.t==='ob'){
      const hit=o.kind==='duck'?!ducking:o.kind==='low'?jh<.68:true;
      if(hit){o.hit=1;hitMe(o.kind+':'+o.k);if(G.over)return}}
    else if(o.t==='ans'){if(G.ev&&(G.ev.kind==='me'||G.ev.kind==='learn')){G.objs.forEach(s=>{if(s.t==='ans')s.done=true});o.got=1;G.ev.kind==='me'?answerMe(o.a):answerLearn(o.a)}}
    else if(o.t==='sign'){if(G.ev&&G.ev.it){G.objs.forEach(s=>{if(s.t==='sign'&&s.z<1.8)s.res=1});endEvent(o.good)}}
    else if(o.t==='letter'){const e=G.ev;if(!e||e.kind!=='spell')continue;G.objs.forEach(s=>{if(s.t==='letter'&&s.row===o.row)s.done=true});
      if(o.good){o.got=1;e.got++;sfx('letter');renderSpell();if(e.got>=e.word.length){say(e.it.fr,'kid');endEvent(true)}}else{o.hit=1;sfx('bad')}}
  }
  G.objs=G.objs.filter(o=>o.z>.25&&!o.got);
  if(G.ev&&(G.ev.kind==='me'||G.ev.kind==='learn')&&!G.objs.some(o=>o.t==='ans')){G.ev=null;setQ(null);G.learnIn=3}
  const amb=PREF().amb||WL[G.zk].amb;
  if((WL[G.zk].amb==='dragon'||PREF().dragon==='more')&&amb!=='dragon'&&PREF().dragon!=='none'&&!G.dragon&&Math.random()<dt/7)G.dragon={x:G.W+150,y:G.HZ*(.2+Math.random()*.5),v:130+Math.random()*70};
  if(amb==='petals'&&G.parts.length<30)G.parts.push({x:Math.random()*G.W*1.2,y:-10,vx:-20-Math.random()*40,vy:40+Math.random()*50,r:Math.random()*5,a:Math.random()*7});
  if(amb==='snow'&&G.parts.length<90)G.parts.push({x:Math.random()*G.W,y:-10,vx:-15+Math.random()*30,vy:40+Math.random()*70,r:1.5+Math.random()*3});
  G.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.a=(p.a||0)+dt*3});G.parts=G.parts.filter(p=>p.y<G.H+10);
  if(amb==='dragon'&&PREF().dragon!=='none'&&!G.dragon&&Math.random()<dt/7)G.dragon={x:G.W+150,y:G.HZ*(.2+Math.random()*.5),v:130+Math.random()*70};
  if(G.dragon){G.dragon.x-=G.dragon.v*dt;if(G.dragon.x<-200)G.dragon=null}
  G.score=Math.floor(G.dist*.5)+G.items*5+G.ok*50;
  if(Math.floor(G.t*4)!==Math.floor((G.t-dt)*4))gHud();
}
function gOver(){
  G.over=true;const score=G.score;const rec=score>(S.run||0);if(rec)S.run=score;save();stats();
  say(rec?'Nouveau record ! Bravo !':'Oh là là ! Encore une fois ?','kid');setQ(null);
  const o=document.getElementById('gover');o.hidden=false;const met=Object.values(G.met);
  o.innerHTML=`<div class="gcard"><h3>${rec?'🏆 שיא חדש!':'💪 נגמרו הלבבות!'}</h3>
  <p>📏 רצת <b>${Math.floor(G.dist)}</b> מטר · ${WL[G.zk].itemEm} אספת <b>${G.items}</b> · ⭐ נכון <b>${G.ok}</b></p><p style="font-size:20px">ניקוד: <b>${score}</b> · 🏆 השיא: <b>${S.run}</b></p>
  ${met.length?`<div class="gmet"><b>המילים מהריצה (לוחצים כדי לשמוע):</b><div>${met.map(i=>`<button data-say="${esc(i.fr)}">${i.em} <b class="fr">${esc(i.fr)}</b> ${esc(i.he)}</button>`).join('')}</div></div>`:''}
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="big" data-gstart="1">🔁 עוד פעם</button><button class="big" style="background:#1f4fd1;box-shadow:0 5px 0 #13308a" data-home="1">🏠 הביתה</button></div></div>`;o.innerHTML=gx(o.innerHTML);
  gHud();
}

// ---------- drawing ----------
function P(X,z){const s=1/z;return {x:G.W/2+X*G.LS*s,y:G.HZ+(G.FOOT-G.HZ)*s,s}}
function drawWorld(c,k){
  const im=gimg('w_'+k),m=GM['w_'+k];if(!ok(im)||!m){c.fillStyle='#cfe3ff';c.fillRect(0,0,G.W,G.H);return}
  const vx=m.vx/m.N,vy=m.vy/m.N,D=Math.max(G.W/(2*Math.min(vx,1-vx)),G.HZ/vy,(G.H-G.HZ)/(1-vy))*1.01;
  c.drawImage(im,G.W/2-vx*D,G.HZ-vy*D,D,D);
}
function drawSky(c){
  drawWorld(c,G.portal?G.portal.from:G.bg);
  if(G.portal){ // the new world opens up like a portal from the horizon
    const t=Math.min(1,G.portal.t/1.1),e=t*t*(3-2*t),R=Math.hypot(G.W,G.H)*e;
    c.save();c.beginPath();c.arc(G.W/2,G.HZ,R,0,7);c.clip();drawWorld(c,G.bg);c.restore();
    c.save();c.strokeStyle=`rgba(255,255,255,${.9*(1-t)})`;c.lineWidth=30*(1-t)+4;c.shadowColor='#fff';c.shadowBlur=40;c.beginPath();c.arc(G.W/2,G.HZ,R,0,7);c.stroke();c.restore();
  }
}
function drawGround(c){
  const W=G.W,H=G.H,HZ=G.HZ,F=G.FOOT,y0=HZ+(F-HZ)/ZF;
  for(let y=Math.floor(y0);y<H;){
    const st=y<HZ+40?1:2,yc=y+st/2,z=(F-HZ)/(yc-HZ),zw=G.dist+z,k=zoneAt(zw),m=GM['w_'+k],im=gimg('s_'+k);
    if(m&&ok(im)){
      const n2=m.h*2;let r=Math.floor(((zw/PER)%1+1)%1*n2);if(r>=n2)r=n2-1;
      const sc=(G.LS/z)/m.Wl,dw=3*m.N*sc,dx=W/2-(m.C+m.ext)*sc;
      c.globalAlpha=Math.min(1,(y-y0)/26);c.drawImage(im,0,r,3*m.N,1,dx,y,dw,st+.6);
    }
    y+=st;
  }
  c.globalAlpha=1;
}
function drawItem(c,o,x,y,s){
  const L=G.LS*s,bob=Math.abs(Math.sin(G.t*5+o.z))*L*.08,b=y-(o.y||0)*L-bob-L*.05;
  if(o.t==='heart'){c.font=`${L*.45}px ${EMOF}`;c.textAlign='center';c.textBaseline='bottom';{const fk={'🍓':'f_fraise','🍎':'f_pomme','🍌':'f_banane'}[PREF().fruit];if(fk&&GM[fk]&&GA[fk]){drawSheet(c,fk,0,x,b,L*.5*GM[fk].w/GM[fk].h);return}}c.fillText(PREF().fruit,x,b);return}
  const k=PREF().croissant?'i_croissant':WL[zoneAt(G.dist+o.z)].item,wPx=OW[k]*L*(.92+.08*Math.sin(G.t*6+o.z));
  c.save();c.shadowColor='rgba(255,240,170,.95)';c.shadowBlur=L*.18;drawSheet(c,k,0,x,b,wPx);c.restore();
}
function drawObj(c,o){
  if(o.z>ZF+.5)return;
  const X=o.t==='dec'?o.X:o.lane,p=P(X,o.z),s=p.s,L=G.LS*s;
  c.globalAlpha=Math.max(0,Math.min(1,(ZF+.5-o.z)/4));
  if(o.t==='dec'){
    drawSheet(c,o.k,o.k==='o_rocks'?o.v:0,p.x,p.y+L*.03,OW[o.k]*L*1.1);
  }else if(o.t==='ob'){
    const m=GM[o.k],fr=o.k==='o_rocks'?o.v:m&&m.n>1?Math.floor(G.t*9+o.v)%m.n:0;
    if(!o.all){c.fillStyle='rgba(40,20,60,.25)';c.beginPath();c.ellipse(p.x,p.y,L*.42,L*.09,0,0,7);c.fill()}
    if(o.k==='o_dragon')drawSheet(c,o.k,fr,p.x,p.y-L*.62,OW[o.k]*L);
    else drawSheet(c,o.k,fr,p.x,p.y+(o.all?L*.08:L*.03),OW[o.k]*L);
    if(o.hit){c.fillStyle='rgba(230,57,70,.3)';c.beginPath();c.arc(p.x,p.y-L*.4,L*.5,0,7);c.fill()}
    else if(o.z>1.6){ // a small sign above it: jump, go around, or duck
      const ic=o.kind==='low'?'⬆️':o.kind==='duck'?'⬇️':'↔️',col=o.kind==='low'?'#2a9d58':o.kind==='duck'?'#e63946':'#f4a261';
      const top=o.k==='o_dragon'?p.y-L*1.75:o.all?p.y-L*2.1:p.y-OW[o.k]*L*.95-L*.35,r=Math.max(9,L*.2);
      c.beginPath();c.arc(p.x,top,r,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=Math.max(2,r*.18);c.strokeStyle=col;c.stroke();
      c.font=`${r*1.15}px ${EMOF}`;c.textAlign='center';c.textBaseline='middle';c.fillText(ic,p.x,top+r*.05)}
  }
  else if(o.t==='it'||o.t==='heart')drawItem(c,o,p.x,p.y,s);
  else if(o.t==='gift'){const L=G.LS*s;c.font=`${L*.5}px ${EMOF}`;c.textAlign='center';c.textBaseline='bottom';c.fillText('🎁',p.x,p.y-L*.25-Math.abs(Math.sin(G.t*5))*L*.08)}
  else if(o.t==='ans'){
    const Lb=L*.97;const bw=Lb*.98,bh=Lb*.62,top=Math.max(G.H*.3,p.y-Lb*1.25-Math.abs(Math.sin(G.t*3+o.lane))*Lb*.05);
    c.save();c.shadowColor='rgba(0,0,0,.25)';c.shadowBlur=Lb*.1;rr(c,p.x-bw/2,top,bw,bh,Lb*.2);c.fillStyle='rgba(255,253,247,.96)';c.fill();c.restore();
    rr(c,p.x-bw/2,top,bw,bh,Lb*.2);c.lineWidth=Lb*.05;c.strokeStyle=['#e63946','#1f4fd1','#2a9d58'][o.lane+1];c.stroke();
    if(o.a.sub){const a=o.a;c.textAlign='center';c.textBaseline='middle';
      if(a.sub==='num'){c.font=`700 ${bh*.7}px ${FONTF}`;c.fillStyle='#1b2340';c.fillText(a.x,p.x,top+bh*.55)}
      else if(a.sub==='col'){c.beginPath();c.arc(p.x,top+bh*.5,bh*.36,0,7);c.fillStyle=a.c;c.fill();c.lineWidth=Lb*.02;c.strokeStyle='#1b2340';c.stroke()}
      else{c.font=`${bh*.62}px ${EMOF}`;c.fillText(a.c,p.x,top+bh*.55)}
      return}
    c.textAlign='center';c.textBaseline='middle';c.font=`${Lb*.2}px ${EMOF}`;c.fillText(o.a[2],p.x,top+bh*.24);
    let fs=Lb*.15;c.font=`700 ${fs}px ${FONTF}`;while(c.measureText(o.a[0]).width>bw-Lb*.08&&fs>5){fs-=.5;c.font=`700 ${fs}px ${FONTF}`}
    c.fillStyle='#1b2340';c.direction='ltr';c.fillText(o.a[0],p.x,top+bh*.55);
    let fh=Lb*.11;c.font=`500 ${fh}px Rubik,sans-serif`;c.fillStyle='#55607a';c.direction='rtl';c.fillText(o.a[1],p.x,top+bh*.82);c.direction='ltr';
  }
  else if(o.t==='sign'){
    const lw=L*.94,bh=L*.5,top=p.y-L*1.95;c.fillStyle='#6b4a2a';c.fillRect(p.x-lw/2+L*.05,top+bh,L*.06,p.y-top-bh);c.fillRect(p.x+lw/2-L*.11,top+bh,L*.06,p.y-top-bh);
    const col=o.res?(o.good?'#2a9d58':'#e63946'):'#1f4fd1';rr(c,p.x-lw/2,top,lw,bh,L*.1);c.fillStyle=o.res?(o.good?'#e8f8ee':'#fdeaec'):'#fffdf7';c.fill();c.lineWidth=L*.06;c.strokeStyle=col;c.stroke();
    let fs=L*.24;const fam=o.fr?FONTF:'Rubik,sans-serif';c.font=`700 ${fs}px ${fam}`;while(c.measureText(o.txt).width>lw-L*.12&&fs>6){fs-=1;c.font=`700 ${fs}px ${fam}`}
    c.fillStyle='#1b2340';c.textAlign='center';c.textBaseline='middle';c.direction=o.fr?'ltr':'rtl';c.fillText(o.txt,p.x,top+bh/2+L*.01);c.direction='ltr'}
  else if(o.t==='letter'){
    const r=L*.32,b=p.y-L*.75;c.save();c.shadowColor='rgba(255,255,255,.9)';c.shadowBlur=r*.6;c.beginPath();c.arc(p.x,b,r,0,7);c.fillStyle=o.hit?'#fdeaec':'#fffdf7';c.fill();c.lineWidth=r*.16;c.strokeStyle=o.hit?'#e63946':'#e8457a';c.stroke();c.restore();
    c.fillStyle='#1f4fd1';c.font=`700 ${r*1.25}px ${FONTF}`;c.textAlign='center';c.textBaseline='middle';c.fillText(o.c,p.x,b+r*.05)}
  c.globalAlpha=1;
}
function drawRunner(c){
  const jh=jumpH(),p=P(G.lx,1),L=G.LS,run=G.started&&!G.over&&!G.paused;
  c.fillStyle='rgba(40,20,60,.3)';c.beginPath();c.ellipse(p.x,p.y,L*(.3-jh*.06),L*(.08-jh*.015),0,0,7);c.fill();
  if(G.inv>0&&Math.floor(G.t*14)%2)return;
  let k='g_run',fr=run?Math.floor(G.ft)%24:0;
  if(G.jt>=0){k='g_jump';fr=Math.min(11,Math.floor(G.jt*12))}
  else if(G.dk>=0){k='g_duck';fr=Math.min(7,Math.floor(G.dk*8))}
  const m=GM[k],f=sheetFrame(k,fr);if(!f)return;
  const sc=(L*1.2)/m.th,w=m.w*sc,h=m.h*sc;
  c.save();c.translate(p.x,p.y-jh*L*.45+L*.02);c.rotate((G.lane-G.lx)*.18);c.drawImage(f.im,f.sx,0,f.w,f.h,-m.ax*sc,-m.ay*sc,w,h);c.restore();
}
function drawAmb(c){
  const amb=PREF().amb||WL[G.zk].amb;
  if(amb==='petals'){c.fillStyle='rgba(247,168,203,.85)';G.parts.forEach(p=>{c.save();c.translate(p.x,p.y);c.rotate(p.a);c.beginPath();c.ellipse(0,0,4+p.r,2.4+p.r*.4,0,0,7);c.fill();c.restore()})}
  if(amb==='snow'){c.fillStyle='rgba(255,255,255,.9)';G.parts.forEach(p=>{c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()})}
  if(G.dragon){const d=G.dragon;c.save();c.translate(d.x,d.y);c.scale(-1,1);drawSheet(c,'o_dragon',Math.floor(G.t*10)%12,0,40,G.LS*.7);c.restore()}
}
function gDraw(){
  const c=G.ctx,d=G.dpr;let sx=0,sy=0;if(G.shake>0){sx=(Math.random()-.5)*14;sy=(Math.random()-.5)*10}
  c.setTransform(d,0,0,d,sx*d,sy*d);c.imageSmoothingQuality='high';
  drawSky(c);drawGround(c);
  const far=G.objs.filter(o=>o.z>1).sort((a,b)=>b.z-a.z),near=G.objs.filter(o=>o.z<=1).sort((a,b)=>b.z-a.z);
  far.forEach(o=>drawObj(c,o));drawRunner(c);near.forEach(o=>drawObj(c,o));
  drawAmb(c);
  const pf=PREF();
  if(pf.night){c.fillStyle='rgba(15,20,70,.38)';c.fillRect(0,0,G.W,G.H);c.font=`${G.H*.07}px ${EMOF}`;c.textAlign='center';c.textBaseline='middle';c.fillText('🌙',G.W*.85,G.H*.12)}
  if(pf.pet&&G.started){const rp=P(G.lx,1),lx=rp.x+G.LS*.45,by=rp.y-Math.abs(Math.sin(G.t*9))*G.H*.025;const pk={'🐶':'pet_chien','🐿️':'pet_ecureuil','🐯':'pet_tigre'}[pf.pet];if(pk&&GM[pk]&&GA[pk])drawSheet(c,pk,Math.floor(G.ft*.6)%GM[pk].n,lx,rp.y+G.LS*.02,G.LS*.48*GM[pk].w/GM[pk].h);else{c.font=`${G.H*.075}px ${EMOF}`;c.textAlign='center';c.textBaseline='bottom';c.fillText(pf.pet,lx,by)}}
  if(G.flash>0){c.fillStyle=`rgba(230,57,70,${G.flash})`;c.fillRect(0,0,G.W,G.H)}
  if(G.portal&&G.portal.t<.25){c.fillStyle=`rgba(255,255,255,${.6*(1-G.portal.t/.25)})`;c.fillRect(0,0,G.W,G.H)}
  if(G.started&&!G.over&&(G.count>0||G.goT>0)){
    const n=Math.ceil(G.count),txt=G.count>0?String(n):'Partez !',f=G.count>0?1-(G.count%1):1-G.goT/.9,sz=Math.min(G.W,G.H)*(G.count>0?.32:.16)*(1.25-.25*Math.min(1,f*3));
    c.save();c.globalAlpha=G.count>0?1:Math.max(0,G.goT/.9);c.font=`700 ${sz}px ${FONTF}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=sz*.08;c.strokeStyle='#1f4fd1';c.fillStyle='#fff';
    c.strokeText(txt,G.W/2,G.H*.45);c.fillText(txt,G.W/2,G.H*.45);
    if(G.count>0){c.font=`700 ${sz*.22}px Rubik,sans-serif`;c.direction='rtl';c.fillStyle='#1b2340';c.strokeStyle='#fff';c.lineWidth=6;const he=['','אחת','שתיים','שלוש'][n],fr=['','un','deux','trois'][n];c.strokeText(fr+' · '+he,G.W/2,G.H*.45+sz*.62);c.fillText(fr+' · '+he,G.W/2,G.H*.45+sz*.62);c.direction='ltr'}
    c.restore();
  }
  if(G.paused){c.fillStyle='rgba(20,20,40,.5)';c.fillRect(0,0,G.W,G.H);c.fillStyle='#fff';c.font='700 44px Rubik,sans-serif';c.textAlign='center';c.direction='rtl';c.fillText('⏸️ הפסקה',G.W/2,G.H/2);c.font='500 22px Rubik,sans-serif';c.fillText('לוחצים על חץ או Esc כדי להמשיך',G.W/2,G.H/2+44);c.direction='ltr'}
}
function gLoop(now){
  if(!G||!document.getElementById('gc')){G=null;return}
  const dt=Math.min(.05,(now-G.last)/1000);G.last=now;
  if(G.started&&!G.over&&!G.paused){
    if(G.count>0){G.count-=dt;const n=Math.ceil(G.count);if(n!==G.countN){G.countN=n;
      if(n>0){sfx('letter');say(['','Un','Deux','Trois'][n],'kid')}else{sfx('world');{const pf=PREF();say(pf.royal?`Partez, ${pf.royal==='princesse'&&pf.boy?'prince':pf.royal} !`:'Partez !','kid')}setTimeout(()=>{if(G)bigTitle(WL[G.zk].em+' '+WL[G.zk].fr,WL[G.zk].he)},900)}}
      if(G.count<=0)G.goT=.9}
    else{gUpdate(dt);if(G.goT>0)G.goT-=dt}
  }
  if(!G)return;gDraw();G.raf=requestAnimationFrame(gLoop);
}
