// ===== La course ! A 3-lane runner through four French worlds =====
// Her pictures are the far backdrop; the street, the houses, trees and everything on the road are painted here and move towards the camera.
const GA=/*GAME*/{};
const GIMG={};
const gimg=k=>{if(!GIMG[k]&&GA[k]){const im=new Image();im.src=GA[k];GIMG[k]=im}return GIMG[k]};
const ok=im=>im&&im.complete&&im.naturalWidth;
const ORDER=['paris','plage','chateau','alpes'];
const WL={
 paris:{fr:'Paris',he:'פריז',em:'🗼',hImg:232,road:['#a7a0c0','#9a92b4'],curb:['#ffffff','#d8d2e6'],side:['#d3c4b6','#c8b8a9'],fog:'#f4d9e8',item:'croissant',itemEm:'🥐',low:['crate','barrier','barrel'],tall:['cart'],cats:['food','city','house'],amb:'petals',arch:'arc_paris'},
 plage:{fr:'La plage',he:'חוף הים',em:'🏖️',hImg:215,road:['#eccda4','#e2c196'],curb:['#fbf3e6','#e9dbc4'],side:['#f4dfb8','#ecd4a8'],sea:['#2ea4da','#2898cd'],fog:'#d8eefc',item:'starfish',itemEm:'⭐',low:['crate','ball','sandlow'],tall:['sandcastle'],cats:['sea','nature','animals','food'],amb:'gulls',arch:'arc_plage'},
 chateau:{fr:'Le château',he:'הטירה',em:'🏰',hImg:235,road:['#a59db2','#978fa5'],curb:['#ebe7f1','#c9c2d4'],side:['#7ba553','#72994c'],fog:'#e4d6f3',item:'gem',itemEm:'💎',low:['spikes','hay','crate'],tall:['knight'],cats:['fantasy','people','animals'],amb:'dragon',arch:'arc_chateau'},
 alpes:{fr:'Les Alpes',he:'האלפים',em:'⛰️',hImg:220,road:['#dcefff','#cde4f8'],curb:['#ffffff','#d3e4f3'],side:['#f6fbff','#e8f1fb'],fog:'#eef6ff',item:'flake',itemEm:'❄️',low:['rock','logs','crate'],tall:['snowman'],cats:['nature','clothes','body'],amb:'snow',arch:'arc_alpes'}
};
const ZF=30,JUMP=.62,APEX=1.3;
let G=null;

// ---------- painting helpers ----------
const SPR={};
function paint(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x,w,h);return c}
function lg(x,x0,y0,x1,y1,st){const g=x.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,c])=>g.addColorStop(o,c));return g}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function star(c,x,y,r1,r2,n){c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?r2:r1,a=-Math.PI/2+i*Math.PI/n;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath()}
function blob(x,cx,cy,r,col,n,seed){x.fillStyle=col;let s=seed||1;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280};for(let i=0;i<n;i++){const a=rnd()*7,d=rnd()*r;x.beginPath();x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.8,r*(.25+rnd()*.25),0,7);x.fill()}}
function fleur(x,cx,cy,s,col){x.fillStyle=col;x.beginPath();x.ellipse(cx,cy-s*.35,s*.16,s*.42,0,0,7);x.fill();[-1,1].forEach(d=>{x.beginPath();x.ellipse(cx+d*s*.32,cy-s*.12,s*.13,s*.3,d*.7,0,7);x.fill()});x.fillRect(cx-s*.38,cy+s*.02,s*.76,s*.1);x.beginPath();x.ellipse(cx,cy+s*.3,s*.1,s*.2,0,0,7);x.fill()}
const FONTF='Fredoka,Rubik,"Segoe UI",sans-serif';

// each sprite: [w px, h px, width in road units, painter]
const SP={
 building:[260,470,3.3,(x,w,h,v)=>{
   const walls=['#f3e6d1','#efdfc6','#f6ecdc','#ead8bf'],aw=[['#d62839','#fff'],['#1f4fd1','#fff'],['#2a9d58','#fff'],['#e8457a','#fff']][v%4];
   x.fillStyle=walls[v%4];x.fillRect(8,92,w-16,h-92);
   x.fillStyle='#5f6b88';x.beginPath();x.moveTo(0,96);x.lineTo(26,30);x.lineTo(w-26,30);x.lineTo(w,96);x.fill();
   x.fillStyle='#4c566f';x.fillRect(40,8,16,30);x.fillRect(w-70,12,16,26);
   for(let i=0;i<3;i++){const dx=48+i*(w-96)/2;x.fillStyle='#eef1f7';x.fillRect(dx-12,48,24,32);x.fillStyle='#8fb5de';x.fillRect(dx-8,54,16,24)}
   x.fillStyle='#dccbb0';x.fillRect(4,92,w-8,9);x.fillRect(4,205,w-8,6);x.fillRect(4,300,w-8,6);
   for(let r=0;r<3;r++)for(let i=0;i<3;i++){const wx=36+i*((w-72-40)/2),wy=118+r*94;
     x.fillStyle='#7aa6d6';x.fillRect(wx,wy,40,62);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(wx+4,wy+4,10,54);
     x.strokeStyle='#e9dcc6';x.lineWidth=4;x.strokeRect(wx,wy,40,62);
     x.strokeStyle='#2b2b33';x.lineWidth=2.5;x.beginPath();x.moveTo(wx-6,wy+50);x.lineTo(wx+46,wy+50);for(let k=0;k<=6;k++){x.moveTo(wx-6+k*8.6,wy+50);x.lineTo(wx-6+k*8.6,wy+66)}x.moveTo(wx-6,wy+66);x.lineTo(wx+46,wy+66);x.stroke();
     if((v+r+i)%3===0)blob(x,wx+20,wy+48,14,'#ef6fa6',7,v*7+r*3+i)}
   const sy=h-118;x.fillStyle='#fff1c9';x.fillRect(20,sy+36,w-40,82);x.fillStyle='rgba(255,196,90,.55)';x.fillRect(20,sy+36,w-40,82);
   x.fillStyle='#6b4a2a';x.fillRect(w/2-18,sy+50,36,68);
   for(let i=0;i<10;i++){x.fillStyle=aw[i%2];x.beginPath();x.moveTo(12+i*(w-24)/10,sy);x.lineTo(12+(i+1)*(w-24)/10,sy);x.lineTo(12+(i+1)*(w-24)/10+3,sy+34);x.lineTo(12+i*(w-24)/10+3,sy+34);x.fill()}
   x.fillStyle=aw[0];for(let i=0;i<10;i++){x.beginPath();x.arc(12+(i+.5)*(w-24)/10+2,sy+34,(w-24)/20,0,Math.PI);x.fill()}
   x.fillStyle='#3d3d48';x.fillRect(30,h-30,26,30);x.fillRect(w-56,h-30,26,30);
 }],
 lamp:[60,300,.45,(x,w,h)=>{x.fillStyle='#2c2f3a';x.fillRect(26,60,8,h-60);x.fillRect(16,h-16,28,16);x.fillRect(22,h-60,16,10);
   x.fillStyle='#2c2f3a';x.beginPath();x.moveTo(10,22);x.lineTo(50,22);x.lineTo(44,60);x.lineTo(16,60);x.fill();
   const g=x.createRadialGradient(30,40,2,30,40,30);g.addColorStop(0,'#fffbe0');g.addColorStop(.5,'#ffd36b');g.addColorStop(1,'rgba(255,200,80,0)');x.fillStyle=g;x.fillRect(0,10,60,60);
   x.fillStyle='#ffe9a3';x.fillRect(19,28,22,28);x.fillStyle='#2c2f3a';x.fillRect(16,14,28,10);x.beginPath();x.moveTo(22,14);x.lineTo(30,2);x.lineTo(38,14);x.fill()}],
 cherry:[240,270,2.2,(x,w,h)=>{x.fillStyle='#6b4430';x.beginPath();x.moveTo(108,h);x.lineTo(114,130);x.lineTo(126,130);x.lineTo(134,h);x.fill();
   x.lineWidth=9;x.strokeStyle='#6b4430';x.beginPath();x.moveTo(118,150);x.lineTo(70,92);x.moveTo(122,140);x.lineTo(176,86);x.stroke();
   blob(x,120,92,100,'#f49cc4',26,3);blob(x,120,86,80,'#f7b8d6',20,5);blob(x,110,80,50,'#fcd4e6',10,9)}],
 flagpole:[110,300,.8,(x,w,h)=>{x.fillStyle='#bfa66a';x.fillRect(14,10,7,h-10);x.beginPath();x.arc(17.5,10,7,0,7);x.fill();
   ['#1f4fd1','#ffffff','#e63946'].forEach((c,i)=>{x.fillStyle=c;x.fillRect(21+i*28,22,28,58)})}],
 bench:[200,110,1.4,(x,w,h)=>{x.fillStyle='#2c6b45';for(let i=0;i<3;i++)x.fillRect(10,20+i*14,w-20,9);x.fillRect(10,62,w-20,10);x.fillStyle='#2c2f3a';x.fillRect(22,60,8,50);x.fillRect(w-30,60,8,50)}],
 palm:[280,400,2.4,(x,w,h)=>{x.lineWidth=16;x.strokeStyle='#9a6b3f';x.lineCap='round';x.beginPath();x.moveTo(150,h);x.quadraticCurveTo(110,240,150,90);x.stroke();
   x.strokeStyle='#7d5530';x.lineWidth=3;for(let i=0;i<12;i++){const t=i/12,yy=h-t*(h-90),xx=150-40*Math.sin(t*Math.PI)*.9;x.beginPath();x.moveTo(xx-9,yy);x.lineTo(xx+9,yy-4);x.stroke()}
   [[-1.0,'#2f9e44'],[-.5,'#37b24d'],[0,'#2b8a3e'],[.45,'#40c057'],[.95,'#2f9e44'],[2.6,'#37b24d'],[2.1,'#2b8a3e']].forEach(([a,c])=>{x.fillStyle=c;x.beginPath();x.moveTo(150,92);const ex=150+Math.cos(a-1.2)*125,ey=92+Math.sin(a-1.2)*60+55;x.quadraticCurveTo((150+ex)/2,ey-70,ex,ey);x.quadraticCurveTo((150+ex)/2,ey-40,150,98);x.fill()});
   x.fillStyle='#7a4f27';[[140,100],[158,104],[148,112]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,9,0,7);x.fill()})}],
 parasol:[220,210,1.8,(x,w,h)=>{x.fillStyle='#ddd';x.fillRect(107,60,6,h-60);
   for(let i=0;i<8;i++){x.fillStyle=i%2?'#ffffff':'#e8457a';x.beginPath();x.moveTo(110,78);x.arc(110,78,96,Math.PI+i*Math.PI/8,Math.PI+(i+1)*Math.PI/8);x.fill()}
   x.fillStyle='#f4c430';x.fillRect(40,h-44,140,12);x.fillStyle='#e8457a';x.fillRect(46,h-58,128,14);x.fillStyle='#888';x.fillRect(48,h-32,6,32);x.fillRect(166,h-32,6,32)}],
 arcade:[330,330,3.3,(x,w,h)=>{x.fillStyle='#efdcc0';x.fillRect(0,30,w,h-30);x.fillStyle='#e2cba9';x.fillRect(0,30,w,16);
   for(let i=0;i<2;i++){const ax=30+i*150;x.fillStyle='#7d5a3c';x.beginPath();x.moveTo(ax,h);x.lineTo(ax,140);x.arc(ax+60,140,60,Math.PI,0);x.lineTo(ax+120,h);x.fill();x.fillStyle='#5b3e26';x.fillRect(ax+20,170,80,h-170)}
   blob(x,70,70,70,'#b3398a',22,4);blob(x,250,60,60,'#c94aa0',18,8);blob(x,90,60,36,'#3f8f3a',8,2);
   x.fillStyle='#c8794a';x.fillRect(150,h-60,30,60);blob(x,165,h-74,26,'#3f9f48',8,6)}],
 boat:[170,190,1.6,(x,w,h)=>{x.fillStyle='#fff';x.beginPath();x.moveTo(88,10);x.lineTo(88,140);x.lineTo(20,140);x.fill();x.fillStyle='#f1f5fb';x.beginPath();x.moveTo(94,30);x.lineTo(94,140);x.lineTo(150,140);x.fill();
   x.fillStyle='#8a5a2b';x.fillRect(88,8,5,140);x.fillStyle='#1f4fd1';x.beginPath();x.moveTo(10,146);x.lineTo(160,146);x.lineTo(140,175);x.lineTo(30,175);x.fill();x.fillStyle='#e63946';x.fillRect(93,8,22,12)}],
 wall:[300,170,2.9,(x,w,h)=>{x.fillStyle='#a8a0ae';x.fillRect(0,40,w,h-40);for(let i=0;i<6;i++){x.fillRect(i*52,8,34,40)}
   x.strokeStyle='#857d8c';x.lineWidth=2;for(let r=0;r<5;r++){const yy=50+r*24;x.beginPath();x.moveTo(0,yy);x.lineTo(w,yy);x.stroke();for(let i=0;i<8;i++){const xx=(i*42+(r%2)*21);x.beginPath();x.moveTo(xx,yy);x.lineTo(xx,yy+24);x.stroke()}}
   x.fillStyle='rgba(255,255,255,.15)';x.fillRect(0,40,w,8)}],
 tower:[230,560,2.3,(x,w,h)=>{x.fillStyle=lg(x,20,0,210,0,[[0,'#bdb5c4'],[.5,'#a59dad'],[1,'#867e8f']]);x.fillRect(25,170,180,h-170);
   x.strokeStyle='rgba(80,70,90,.35)';x.lineWidth=2;for(let r=0;r<16;r++){x.beginPath();x.moveTo(25,190+r*24);x.lineTo(205,190+r*24);x.stroke()}
   x.fillStyle='#3b4fa8';x.beginPath();x.moveTo(10,180);x.lineTo(115,20);x.lineTo(220,180);x.fill();x.fillStyle='#2e3f8e';x.beginPath();x.moveTo(115,20);x.lineTo(220,180);x.lineTo(150,180);x.fill();
   x.fillStyle='#ffd36b';rr(x,98,250,34,60,16);x.fill();x.fillStyle='#5b3e26';x.fillRect(113,250,4,60);
   x.fillStyle='#8a6d3b';x.fillRect(113,0,4,24);x.fillStyle='#8e44ad';x.beginPath();x.moveTo(117,2);x.lineTo(150,10);x.lineTo(117,18);x.fill()}],
 torch:[50,160,.4,(x,w,h)=>{x.fillStyle='#4a3a2c';x.fillRect(21,50,8,h-50);x.fillStyle='#6b4a2a';x.beginPath();x.moveTo(8,44);x.lineTo(42,44);x.lineTo(34,64);x.lineTo(16,64);x.fill()}],
 banner:[100,320,.8,(x,w,h)=>{x.fillStyle='#6b4a2a';x.fillRect(10,0,8,h);x.fillRect(10,18,80,7);x.fillStyle='#4b3b8f';x.beginPath();x.moveTo(20,25);x.lineTo(88,25);x.lineTo(88,200);x.lineTo(54,175);x.lineTo(20,200);x.fill();
   x.strokeStyle='#d4af37';x.lineWidth=4;x.stroke();fleur(x,54,105,54,'#e8c45a')}],
 statue:[150,280,1.1,(x,w,h)=>{x.fillStyle='#8f8797';x.fillRect(25,h-60,100,60);knightPaint(x,75,h-60,1)}],
 pine:[200,310,1.9,(x,w,h)=>{x.fillStyle='#5b3e26';x.fillRect(92,h-40,16,40);
   for(let i=0;i<4;i++){const y0=40+i*62,ww=40+i*26;x.fillStyle=i%2?'#1f6b45':'#23774c';x.beginPath();x.moveTo(100,y0-30);x.lineTo(100+ww,y0+60);x.lineTo(100-ww,y0+60);x.fill();
     x.fillStyle='#fff';x.beginPath();x.moveTo(100,y0-30);x.lineTo(100+ww*.55,y0+22);x.quadraticCurveTo(100,y0+6,100-ww*.55,y0+22);x.fill();x.beginPath();x.ellipse(100+ww*.6,y0+58,ww*.35,6,0,0,7);x.ellipse(100-ww*.6,y0+58,ww*.35,6,0,0,7);x.fill()}}],
 chalet:[330,310,3.2,(x,w,h)=>{x.fillStyle='#9a5f34';x.fillRect(30,120,w-60,h-120);x.strokeStyle='#7a4a26';x.lineWidth=3;for(let i=0;i<8;i++){x.beginPath();x.moveTo(30,130+i*22);x.lineTo(w-30,130+i*22);x.stroke()}
   x.fillStyle='#fff';x.beginPath();x.moveTo(0,135);x.lineTo(w/2,30);x.lineTo(w,135);x.lineTo(w-10,150);x.lineTo(w/2,52);x.lineTo(10,150);x.fill();
   x.fillStyle='#ffd36b';[[70,170],[w-130,170],[w/2-30,90]].forEach(([a,b])=>{x.fillRect(a,b,60,48);x.strokeStyle='#5b3a1e';x.lineWidth=5;x.strokeRect(a,b,60,48);x.beginPath();x.moveTo(a+30,b);x.lineTo(a+30,b+48);x.stroke()});
   x.fillStyle='#5b3a1e';x.fillRect(w/2-25,h-80,50,80);x.fillStyle='#e8f2fb';x.fillRect(10,h-12,w-20,12)}],
 fence:[220,80,1.8,(x,w,h)=>{x.fillStyle='#8a5a2b';for(let i=0;i<4;i++)x.fillRect(10+i*64,10,14,70);x.fillRect(0,26,w,12);x.fillRect(0,50,w,12);x.fillStyle='#fff';for(let i=0;i<4;i++){x.beginPath();x.ellipse(17+i*64,10,12,6,0,0,7);x.fill()}x.fillRect(0,22,w,5)}],
 skiflag:[90,280,.75,(x,w,h)=>{x.fillStyle='#6b4a2a';x.fillRect(8,0,8,h);x.fillStyle='#2456b8';x.fillRect(16,12,64,110);x.strokeStyle='#fff';x.lineWidth=5;x.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3;x.beginPath();x.moveTo(48,67);x.lineTo(48+Math.cos(a)*26,67+Math.sin(a)*26);x.stroke()}}],
 crate:[150,130,.95,(x,w,h)=>{x.fillStyle='#c08a52';x.fillRect(6,6,w-12,h-12);x.strokeStyle='#7a4f27';x.lineWidth=10;x.strokeRect(6,6,w-12,h-12);x.lineWidth=9;x.beginPath();x.moveTo(10,10);x.lineTo(w-10,h-10);x.moveTo(w-10,10);x.lineTo(10,h-10);x.stroke();x.fillStyle='rgba(255,255,255,.2)';x.fillRect(10,10,w-20,10)}],
 barrier:[230,130,1.05,(x,w,h)=>{x.fillStyle='#7a4f27';x.fillRect(22,40,14,90);x.fillRect(w-36,40,14,90);x.save();rr(x,4,22,w-8,48,10);x.clip();x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#e63946';for(let i=-2;i<12;i++){x.beginPath();x.moveTo(i*30,22);x.lineTo(i*30+16,22);x.lineTo(i*30-14,70);x.lineTo(i*30-30,70);x.fill()}x.restore();x.strokeStyle='#8a1c25';x.lineWidth=4;rr(x,4,22,w-8,48,10);x.stroke()}],
 barrel:[110,140,.65,(x,w,h)=>{x.fillStyle=lg(x,0,0,w,0,[[0,'#7a4522'],[.5,'#a8673a'],[1,'#6a3b1c']]);rr(x,6,4,w-12,h-8,22);x.fill();x.fillStyle='#575b63';x.fillRect(6,26,w-12,9);x.fillRect(6,h-36,w-12,9)}],
 cart:[220,250,1.25,(x,w,h)=>{x.fillStyle='#8a5a2b';x.fillRect(14,110,w-28,90);x.strokeStyle='#5e3b18';x.lineWidth=6;x.strokeRect(14,110,w-28,90);
   blob(x,w/2,92,96,'#ef6fa6',30,11);blob(x,w/2,80,70,'#f7a8cb',18,12);blob(x,w/2,96,90,'#4f9e4f',10,13);blob(x,w/2,84,60,'#ff8fc0',12,14);
   [50,w-50].forEach(cx=>{x.fillStyle='#4a3020';x.beginPath();x.arc(cx,208,34,0,7);x.fill();x.fillStyle='#b98a52';x.beginPath();x.arc(cx,208,24,0,7);x.fill();x.fillStyle='#4a3020';x.beginPath();x.arc(cx,208,7,0,7);x.fill()})}],
 ball:[110,110,.6,(x,w,h)=>{['#e63946','#fff','#1f4fd1','#fff','#f4c430','#fff'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.moveTo(55,55);x.arc(55,55,50,i*Math.PI/3,(i+1)*Math.PI/3);x.fill()});x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.arc(40,36,12,0,7);x.fill()}],
 sandlow:[200,100,1.05,(x,w,h)=>{x.fillStyle='#e2b67a';x.beginPath();x.ellipse(100,92,96,40,0,Math.PI,0);x.fill();x.fillStyle='#d4a56a';for(let i=0;i<3;i++)x.fillRect(30+i*55,40,34,50);x.fillStyle='#e63946';x.fillRect(100,10,3,36);x.beginPath();x.moveTo(103,10);x.lineTo(126,18);x.lineTo(103,26);x.fill()}],
 sandcastle:[230,260,1.3,(x,w,h)=>{x.fillStyle='#e7bf86';x.fillRect(20,120,w-40,h-120);[[20,80],[w-70,80],[90,40]].forEach(([a,b])=>{x.fillStyle='#ddb178';x.fillRect(a,b,50,h-b);for(let i=0;i<3;i++)x.fillRect(a+i*18,b-14,10,14)});
   x.fillStyle='#8a5a2b';rr(x,w/2-22,h-70,44,70,20);x.fill();x.fillStyle='#e8457a';[[45,80],[w-45,80],[115,40]].forEach(([a,b])=>{x.fillRect(a,b-40,3,40);x.beginPath();x.moveTo(a+3,b-40);x.lineTo(a+26,b-32);x.lineTo(a+3,b-24);x.fill()})}],
 spikes:[220,110,1.1,(x,w,h)=>{x.fillStyle='#8a5a2b';x.fillRect(4,h-38,w-8,30);x.strokeStyle='#5c3a18';x.lineWidth=4;x.strokeRect(4,h-38,w-8,30);for(let i=0;i<5;i++){const sx=26+i*42;x.fillStyle=lg(x,sx-12,0,sx+12,0,[[0,'#f1f3f8'],[1,'#7b8394']]);x.beginPath();x.moveTo(sx-14,h-38);x.lineTo(sx,6);x.lineTo(sx+14,h-38);x.fill()}}],
 hay:[190,120,1,(x,w,h)=>{x.fillStyle='#e2b84a';rr(x,6,10,w-12,h-14,16);x.fill();x.strokeStyle='#b8892a';x.lineWidth=3;for(let i=0;i<10;i++){x.beginPath();x.moveTo(14+i*18,16);x.lineTo(10+i*18,h-8);x.stroke()}x.fillStyle='#9a6b2a';x.fillRect(50,10,8,h-14);x.fillRect(w-58,10,8,h-14)}],
 knight:[150,300,1,(x,w,h)=>{x.fillStyle='#8f8797';x.fillRect(20,h-56,110,56);x.fillStyle='#a69eae';x.fillRect(14,h-64,122,12);knightPaint(x,75,h-64,1.05)}],
 rock:[200,110,1.1,(x,w,h)=>{x.fillStyle='#7b8494';x.beginPath();x.ellipse(100,h,92,70,0,Math.PI,0);x.fill();x.fillStyle='#626b7b';x.beginPath();x.ellipse(130,h,50,40,0,Math.PI,0);x.fill();
   x.fillStyle='#fff';x.beginPath();x.ellipse(100,h-58,86,26,0,Math.PI,0);x.bezierCurveTo(150,h-40,60,h-50,14,h-58);x.fill()}],
 logs:[220,110,1.1,(x,w,h)=>{[[60,70],[160,70],[110,30]].forEach(([a,b])=>{x.fillStyle='#8a5a2b';x.fillRect(a-55,b,110,36);x.fillStyle='#c99a62';x.beginPath();x.ellipse(a+55,b+18,10,18,0,0,7);x.fill()});x.fillStyle='#fff';x.beginPath();x.ellipse(110,32,58,9,0,Math.PI,0);x.fill()}],
 snowman:[170,290,1.05,(x,w,h)=>{x.fillStyle='#fff';x.strokeStyle='#bcd2e8';x.lineWidth=3;[[85,h-58,58],[85,h-150,42],[85,h-218,32]].forEach(([a,b,r])=>{x.beginPath();x.arc(a,b,r,0,7);x.fill();x.stroke()});
   x.fillStyle='#1f2a44';x.fillRect(58,h-284,54,40);x.fillRect(46,h-248,78,8);x.fillStyle='#e63946';x.fillRect(58,h-256,54,8);
   x.fillStyle='#222';[[74,h-224],[96,h-224],[85,h-160],[85,h-140],[85,h-120]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,4,0,7);x.fill()});
   x.fillStyle='#f08a24';x.beginPath();x.moveTo(85,h-212);x.lineTo(118,h-206);x.lineTo(85,h-202);x.fill();x.fillStyle='#e63946';x.fillRect(48,h-190,74,14);x.fillRect(98,h-190,14,40)}],
};
function knightPaint(x,cx,by,k){
  x.save();x.translate(cx,by);x.scale(k,k);
  x.fillStyle=lg(x,-40,0,40,0,[[0,'#d9dde6'],[.5,'#f5f7fb'],[1,'#9aa1b0']]);
  x.fillRect(-26,-60,20,60);x.fillRect(6,-60,20,60);rr(x,-34,-150,68,96,14);x.fill();
  x.beginPath();x.arc(0,-180,28,0,7);x.fill();x.fillStyle='#2b2f3a';x.fillRect(-18,-184,36,7);x.fillStyle='#e63946';x.beginPath();x.moveTo(0,-208);x.quadraticCurveTo(26,-230,18,-196);x.fill();
  x.fillStyle='#3b4fa8';x.beginPath();x.moveTo(-58,-140);x.lineTo(-10,-140);x.lineTo(-10,-100);x.quadraticCurveTo(-34,-70,-58,-100);x.fill();fleur(x,-34,-112,26,'#e8c45a');
  x.fillStyle='#c8ccd6';x.fillRect(36,-200,6,150);x.restore();
}
// the big arches the runner goes through when the world changes
function archPaint(k){
  return paint(620,470,(x,w,h)=>{
    const title={arc_paris:'PARIS',arc_plage:'LA PLAGE',arc_chateau:'LE CHÂTEAU',arc_alpes:'LES ALPES'}[k];
    if(k==='arc_paris'){x.fillStyle=lg(x,0,0,0,h,[[0,'#f1e3c6'],[1,'#d8c39b']]);x.fillRect(20,40,w-40,h-40);x.fillStyle='#e6d3ae';x.fillRect(10,20,w-20,40);x.fillRect(0,96,w,22);
      x.fillStyle='rgba(120,90,50,.25)';for(let i=0;i<8;i++)x.fillRect(40+i*72,26,40,8);
      x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(w/2-130,h);x.lineTo(w/2-130,250);x.arc(w/2,250,130,Math.PI,0);x.lineTo(w/2+130,h);x.fill();x.globalCompositeOperation='source-over';
      x.fillStyle='rgba(150,120,80,.35)';[60,w-130].forEach(a=>{x.fillRect(a,150,70,120)})}
    else if(k==='arc_plage'){x.fillStyle='#8a5a2b';x.fillRect(40,40,40,h-40);x.fillRect(w-80,40,40,h-40);x.fillRect(20,40,w-40,34);
      x.strokeStyle='#d9b97a';x.lineWidth=5;for(let i=0;i<8;i++){x.beginPath();x.moveTo(80+i*58,74);x.quadraticCurveTo(109+i*58,130,138+i*58,74);x.stroke()}
      [[60,170],[w-60,210]].forEach(([a,b])=>{x.lineWidth=22;for(let i=0;i<4;i++){x.strokeStyle=i%2?'#fff':'#e63946';x.beginPath();x.arc(a,b,30,i*Math.PI/2,(i+1)*Math.PI/2);x.stroke()}});
      blob(x,60,40,70,'#37b24d',12,3);blob(x,w-60,40,70,'#2f9e44',12,4)}
    else if(k==='arc_chateau'){x.fillStyle=lg(x,0,0,w,0,[[0,'#9d95a8'],[.5,'#b9b1c3'],[1,'#8e8699']]);x.fillRect(0,90,w,h-90);
      [0,w-140].forEach(a=>{x.fillRect(a,30,140,h-30);for(let i=0;i<4;i++)x.fillRect(a+i*38,6,24,30)});
      for(let i=0;i<9;i++)x.fillRect(150+i*36,70,22,24);
      x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(w/2-120,h);x.lineTo(w/2-120,260);x.arc(w/2,260,120,Math.PI,0);x.lineTo(w/2+120,h);x.fill();x.globalCompositeOperation='source-over';
      x.strokeStyle='#4a3a2c';x.lineWidth=7;for(let i=0;i<7;i++){x.beginPath();x.moveTo(w/2-105+i*35,150);x.lineTo(w/2-105+i*35,215);x.stroke()}x.beginPath();x.moveTo(w/2-115,212);x.lineTo(w/2+115,212);x.stroke();
      [70,w-70].forEach(a=>{x.fillStyle='#4b3b8f';x.fillRect(a-30,150,60,120);fleur(x,a,205,40,'#e8c45a')})}
    else{x.fillStyle=lg(x,0,0,0,h,[[0,'#8d96a8'],[1,'#6f7889']]);x.beginPath();x.moveTo(0,h);x.lineTo(0,120);x.quadraticCurveTo(w/2,-40,w,120);x.lineTo(w,h);x.fill();
      x.fillStyle='#fff';x.beginPath();x.moveTo(0,130);x.quadraticCurveTo(w/2,-30,w,130);x.lineTo(w,150);x.quadraticCurveTo(w/2,10,0,150);x.fill();
      x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(w/2-150,h);x.lineTo(w/2-150,270);x.arc(w/2,270,150,Math.PI,0);x.lineTo(w/2+150,h);x.fill();x.globalCompositeOperation='source-over';
      x.fillStyle='#d9f0ff';for(let i=0;i<10;i++){const a=Math.PI+i*Math.PI/9,ix=w/2+Math.cos(a)*150,iy=270+Math.sin(a)*150;x.beginPath();x.moveTo(ix-7,iy);x.lineTo(ix,iy+24);x.lineTo(ix+7,iy);x.fill()}}
    x.font=`700 46px ${FONTF}`;const tw=x.measureText(title).width+60;rr(x,w/2-tw/2,8,tw,66,16);x.fillStyle='#fffdf7';x.fill();x.lineWidth=6;x.strokeStyle='#1f4fd1';x.stroke();
    x.fillStyle='#1f4fd1';x.textAlign='center';x.textBaseline='middle';x.fillText(title,w/2,44);
  });
}
function spr(k,v){
  const key=k+(v||0);if(SPR[key])return SPR[key];
  if(k.startsWith('arc_'))return SPR[key]=archPaint(k);
  const d=SP[k];return SPR[key]=paint(d[0],d[1],(x,w,h)=>d[3](x,w,h,v||0));
}
const sprW=k=>k.startsWith('arc_')?5.4:SP[k][2];

// ---------- sound ----------
let AC=null;
function sfx(t){
  if(S.mute)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const now=AC.currentTime,tone=(f1,f2,d,type,v,at)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f1,now+at);o.frequency.exponentialRampToValueAtTime(f2,now+at+d);g.gain.setValueAtTime(v,now+at);g.gain.exponentialRampToValueAtTime(.001,now+at+d);o.connect(g);g.connect(AC.destination);o.start(now+at);o.stop(now+at+d+.02)};
  if(t==='coin')tone(988,1480,.09,'square',.05,0);
  else if(t==='jump')tone(280,620,.16,'sine',.12,0);
  else if(t==='hit')tone(180,50,.3,'sawtooth',.16,0);
  else if(t==='good'){tone(660,660,.1,'triangle',.14,0);tone(880,880,.1,'triangle',.14,.1);tone(1320,1320,.18,'triangle',.14,.2)}
  else if(t==='bad')tone(220,150,.32,'square',.08,0);
  else if(t==='letter')tone(740,1100,.12,'triangle',.12,0);
  else if(t==='world')[523,659,784,1047].forEach((f,i)=>tone(f,f,.16,'triangle',.12,i*.09));
  else if(t==='heart')tone(523,1047,.25,'sine',.14,0)}catch(e){}
}

// ---------- words to learn ----------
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
   <div class="gctl" dir="ltr"><button data-gk="left" aria-label="שמאלה">⬅️</button><button data-gk="jump" aria-label="קפיצה">⬆️</button><button data-gk="right" aria-label="ימינה">➡️</button></div>
   <div class="gover" id="gover"></div>
  </div>`;top();document.body.classList.add('gpage');
  ORDER.forEach(k=>gimg(k));gimg('runner');
  const cv=document.getElementById('gc');
  G={cv,ctx:cv.getContext('2d'),pools:gamePools(),started:false,over:false,last:performance.now()};
  sizeGame();gReset();gIntro();
  G.raf=requestAnimationFrame(gLoop);
}
function stopGame(){if(G){cancelAnimationFrame(G.raf);G.over=true;G=null}}
function sizeGame(){
  if(!G)return;const st=document.getElementById('gst');const fs=!!st&&document.fullscreenElement===st;
  let W=fs?window.innerWidth:Math.min(window.innerWidth-16,1500),H=fs?window.innerHeight:Math.min(window.innerHeight-16,W*.7);
  if(!fs)W=Math.min(W,H*1.75);W=Math.max(320,W);H=Math.max(300,H);
  const d=Math.min(2,window.devicePixelRatio||1);G.cv.style.width=W+'px';G.cv.style.height=H+'px';G.cv.width=Math.round(W*d);G.cv.height=Math.round(H*d);
  if(st)st.style.width=W+'px';
  Object.assign(G,{W,H,dpr:d,HZ:H*.4,FOOT:H*.95,U:Math.min(W*.15,H*.25)});
}
document.addEventListener('fullscreenchange',()=>setTimeout(sizeGame,60));
function gReset(){
  const w0=ORDER[(+(location.hash.match(/w=(\d)/)||[0,0])[1])%4];
  Object.assign(G,{zones:[{k:w0,start:-99}],zk:w0,bg:w0,bgOld:null,bgT:0,objs:[],lane:0,lx:0,jt:-1,hearts:3,items:0,ok:0,events:0,inv:0,t:0,ft:0,dist:0,v:15,
    nextRow:12,nextDecor:0,learnIn:5,ev:null,evN:0,zoneEv:0,nextZone:null,shake:0,flash:0,parts:[],dragon:null,gulls:[],recent:[],met:{},over:false,started:false,paused:false,score:0});
  for(let z=3;z<ZF;z+=1.3)spawnDecor(z);G.nextDecor=ZF;
  gHud();setQ(null);
}
function zoneAt(za){let k=G.zones[0].k;for(const z of G.zones)if(za>=z.start)k=z.k;return k}
function gIntro(){
  const o=document.getElementById('gover');o.hidden=false;
  o.innerHTML=`<div class="gcard"><h3 class="fr">La course ! 🏃‍♀️</h3><p>Chloé רצה בכל צרפת! עוברים דרך שערים מפריז לחוף הים, לטירה ולאלפים.</p>
  <div class="gworlds">${ORDER.map(k=>`<div><img src="${GA[k]||''}" alt=""><span>${WL[k].em} ${WL[k].he}</span></div>`).join('')}</div>
  <p><b>⬅️ ➡️</b> מחליפים מסלול · <b>⬆️ / רווח</b> קופצים מעל דברים נמוכים · דברים גבוהים עוקפים!</p>
  <p>🔊 כשמופיעה מילה, רצים לשלט הנכון · ✏️ ב-<b class="fr">Épelle !</b> אוספים את האותיות לפי הסדר</p>
  ${S.run?`<p>🏆 השיא שלך: <b>${S.run}</b></p>`:''}<button class="big" data-gstart="1">Jouer ! ▶️</button></div>`;
}
function gStart(){
  if(!G)return;if(G.over)gReset();
  document.getElementById('gover').hidden=true;G.started=true;G.last=performance.now();
  sfx('world');say('C\'est parti !','kid');mark();bigTitle(WL[G.zk].em+' '+WL[G.zk].fr,WL[G.zk].he);
}
function gHud(){
  const h=document.getElementById('ghud');if(!h||!G)return;const w=WL[G.zk];
  h.innerHTML=`<span>${'❤️'.repeat(G.hearts)}${'🤍'.repeat(Math.max(0,3-G.hearts))}</span><span>${w.itemEm} ${G.items}</span><span>⭐ ${G.ok}</span><span>📏 ${Math.floor(G.dist)} מ'</span><span>🏆 ${S.run||0}</span>`;
}
function setQ(html){const q=document.getElementById('gq');if(!q)return;if(!html){q.hidden=true;return}q.innerHTML=html;q.hidden=false}
function feedback(html,good){const f=document.getElementById('gfb');if(!f)return;f.innerHTML=html;f.className='gfb '+(good?'good':'bad');f.hidden=false;clearTimeout(f._t);f._t=setTimeout(()=>{f.hidden=true},2800)}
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
  if(k==='jump'&&G.jt<0){G.jt=0;sfx('jump')}
}
document.addEventListener('keydown',e=>{
  if(!G||!document.getElementById('gc'))return;
  const m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',' ':'jump',a:'left',d:'right',w:'jump',A:'left',D:'right',W:'jump',Enter:'jump',Escape:'pause',p:'pause',P:'pause'}[e.key];
  if(m){e.preventDefault();gKey(m)}
});
let SW=null;
document.addEventListener('pointerdown',e=>{if(e.target.id==='gc')SW={x:e.clientX,y:e.clientY}});
document.addEventListener('pointerup',e=>{if(!SW||!G)return;const dx=e.clientX-SW.x,dy=e.clientY-SW.y;SW=null;if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy))gKey(dx<0?'left':'right');else gKey('jump')});
window.addEventListener('resize',sizeGame);

// ---------- spawning ----------
function decorAdd(k,X,z,v){G.objs.push({t:'dec',k,X,z,v:v||0})}
function spawnDecor(z){
  const za=G.dist+z,k=zoneAt(za),n=Math.floor(za/1.3),r=Math.random;
  if(nearArch(za,3))return;
  if(k==='paris'){
    if(n%3===0){decorAdd('building',-3.75,z,Math.floor(r()*4));decorAdd('building',3.75,z+.6,Math.floor(r()*4))}
    if(n%4===1){decorAdd('lamp',-1.95,z);decorAdd('lamp',1.95,z)}
    if(n%6===3)decorAdd('cherry',r()<.5?-2.35:2.35,z);
    if(n%11===7)decorAdd(r()<.5?'flagpole':'bench',r()<.5?-2.1:2.1,z);
  }else if(k==='plage'){
    if(n%3===0)decorAdd('arcade',-3.7,z);
    if(n%4===1)decorAdd('palm',-2.25,z);
    if(n%3===2)decorAdd('parasol',2.35,z);
    if(n%9===4)decorAdd('boat',4.5+r()*5,z);
    if(n%5===0)decorAdd('palm',2.6,z+.4);
  }else if(k==='chateau'){
    if(n%2===0){decorAdd('wall',-3.1,z);decorAdd('wall',3.1,z)}
    if(n%10===5){decorAdd('tower',-4.3,z);decorAdd('tower',4.3,z+.5)}
    if(n%3===1){decorAdd('torch',-1.95,z);decorAdd('torch',1.95,z)}
    if(n%6===4)decorAdd('banner',r()<.5?-2.2:2.2,z);
    if(n%8===2)decorAdd('statue',r()<.5?-2.5:2.5,z);
  }else{
    decorAdd('pine',(r()<.5?-1:1)*(2.4+r()*3.4),z);
    if(n%2===0)decorAdd('pine',(r()<.5?-1:1)*(3+r()*4),z+.5);
    if(n%2===1){decorAdd('fence',-2.05,z);decorAdd('fence',2.05,z)}
    if(n%9===4)decorAdd('chalet',(r()<.5?-1:1)*4.6,z);
    if(n%7===2)decorAdd('skiflag',r()<.5?-2.2:2.2,z);
  }
}
function nearArch(za,d){return G.zones.some(z=>z.start>0&&Math.abs(za-z.start)<(d||9))}
function spawnRow(){
  const z=ZF,za=G.dist+z;if(nearArch(za)||G.ev)return;
  const w=WL[zoneAt(za)],r=Math.random,lanes=[-1,0,1].sort(()=>r()-.5),low=()=>w.low[Math.floor(r()*w.low.length)];
  const p=r();
  if(p<.3){G.objs.push({t:'ob',k:low(),lane:lanes[0],z,h:.75});coinTrail(lanes[1],z,5)}
  else if(p<.5){G.objs.push({t:'ob',k:w.tall[0],lane:lanes[0],z,h:2});coinTrail(lanes[1],z-1,5)}
  else if(p<.68){G.objs.push({t:'ob',k:low(),lane:lanes[0],z,h:.75});for(let i=0;i<5;i++)G.objs.push({t:'it',lane:lanes[0],z:z-2+i,y:Math.sin(Math.PI*(i+.5)/5)*1.3+.2})}
  else if(p<.86){G.objs.push({t:'ob',k:w.tall[0],lane:lanes[0],z,h:2});G.objs.push({t:'ob',k:low(),lane:lanes[1],z,h:.75});coinTrail(lanes[2],z,4)}
  else coinTrail(lanes[0],z,7);
  if(G.hearts<3&&r()<.07)G.objs.push({t:'heart',lane:lanes[2],z:z+1,y:.5});
}
function coinTrail(l,z,n){for(let i=0;i<n;i++)G.objs.push({t:'it',lane:l,z:z+i*1.15,y:.35})}

// ---------- learning events ----------
function startEvent(depth){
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
  if(G.zoneEv>=3&&!G.nextZone){G.zoneEv=0;const k=ORDER[(ORDER.indexOf(zoneAt(G.dist+ZF))+1)%4],st=G.dist+ZF+4;G.zones.push({k,start:st});G.nextZone={k,start:st};G.objs.push({t:'dec',k:WL[k].arch,X:0,z:ZF+4})}
  gHud();
}

// ---------- update ----------
function hitMe(){
  if(G.inv>0||/god/.test(location.hash))return;G.hearts--;G.inv=1.4;G.shake=.35;G.flash=.35;sfx('hit');gHud();
  if(G.hearts<=0)gOver();
}
function gUpdate(dt){
  G.t+=dt;
  G.v=Math.min(36,19+G.dist/110);
  const dz=G.v*dt;G.dist+=dz;G.ft+=dt*(10+G.v*.35);
  G.lx+=(G.lane-G.lx)*Math.min(1,dt*16);
  if(G.jt>=0){G.jt+=dt/JUMP;if(G.jt>=1)G.jt=-1}
  const jh=G.jt>=0?APEX*Math.sin(Math.PI*G.jt):0;
  if(G.inv>0)G.inv-=dt;if(G.shake>0)G.shake-=dt;if(G.flash>0)G.flash-=dt;
  if(G.bgOld){G.bgT+=dt;if(G.bgT>1.4)G.bgOld=null}
  // the world changes when we run through the arch
  if(G.nextZone&&G.dist>=G.nextZone.start){const k=G.nextZone.k;G.bgOld=G.bg;G.bg=k;G.bgT=0;G.zk=k;G.nextZone=null;sfx('world');say(WL[k].fr,'kid');bigTitle(WL[k].em+' '+WL[k].fr,WL[k].he);G.parts=[];gHud()}
  while(G.nextDecor<G.dist+ZF){spawnDecor(G.nextDecor-G.dist);G.nextDecor+=1.3}
  if(G.dist+ZF>=G.nextRow){spawnRow();G.nextRow=G.dist+ZF+Math.max(6.5,10.5-G.dist/400)}
  if(!G.ev){G.learnIn-=dt;if(G.learnIn<=0&&!nearArch(G.dist+ZF))startEvent()}
  else if(G.ev.kind==='spell'){const e=G.ev;e.rowIn-=dt;if(e.rowIn<=0){e.rowIn=1.05;e.rows++;
    const need=e.word[e.got],pool='abcdefghilmnoprstuvéèàç'.split('').filter(c=>c!==need),pk=()=>pool[Math.floor(Math.random()*pool.length)];
    const ls=[need,pk(),pk()];while(ls[2]===ls[1])ls[2]=pk();
    ls.sort(()=>Math.random()-.5).forEach((c,i)=>G.objs.push({t:'letter',lane:i-1,z:ZF,c,good:c===need,row:e.rows}));
    if(e.rows>e.word.length*3){e.got=e.word.length;renderSpell();endEvent(false)}}}
  const my=Math.round(G.lx);
  for(const o of G.objs){
    const pz=o.z;o.z-=dz;
    if(o.done||o.t==='dec'||pz<1||o.z>=1)continue;o.done=true;
    if(o.lane!==my)continue;
    if(o.t==='it'){if(Math.abs(jh-(o.y||0))<1.1){o.got=1;G.items++;sfx('coin')}}
    else if(o.t==='heart'){o.got=1;if(G.hearts<3)G.hearts++;sfx('heart');gHud()}
    else if(o.t==='ob'){if(jh<o.h*.9){o.hit=1;hitMe();if(G.over)return}}
    else if(o.t==='sign'){if(G.ev&&G.ev.it){G.objs.forEach(s=>{if(s.t==='sign'&&s.z<1.8)s.res=1});endEvent(o.good)}}
    else if(o.t==='letter'){const e=G.ev;if(!e||e.kind!=='spell')continue;G.objs.forEach(s=>{if(s.t==='letter'&&s.row===o.row)s.done=true});
      if(o.good){o.got=1;e.got++;sfx('letter');renderSpell();if(e.got>=e.word.length){say(e.it.fr,'kid');endEvent(true)}}else{o.hit=1;sfx('bad')}}
  }
  G.objs=G.objs.filter(o=>o.z>.3&&!o.got);
  if(G.ev&&G.ev.kind!=='spell'&&!G.objs.some(o=>o.t==='sign'))endEvent(false);
  const amb=WL[G.zk].amb;
  if(amb==='petals'&&G.parts.length<40)G.parts.push({x:Math.random()*G.W*1.2,y:-10,vx:-20-Math.random()*40,vy:40+Math.random()*50,r:Math.random()*6,a:Math.random()*7});
  if(amb==='snow'&&G.parts.length<110)G.parts.push({x:Math.random()*G.W,y:-10,vx:-15+Math.random()*30,vy:40+Math.random()*70,r:1.5+Math.random()*3.5});
  G.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.a=(p.a||0)+dt*3});G.parts=G.parts.filter(p=>p.y<G.H+10);
  if(amb==='dragon'&&!G.dragon&&Math.random()<dt/6)G.dragon={x:-120,y:G.HZ*(.25+Math.random()*.4),v:160+Math.random()*80};
  if(G.dragon){G.dragon.x+=G.dragon.v*dt;if(G.dragon.x>G.W+150)G.dragon=null}
  if(amb==='gulls'&&G.gulls.length<3&&Math.random()<dt/3)G.gulls.push({x:G.W+30,y:G.HZ*(.15+Math.random()*.5),v:60+Math.random()*60,ph:Math.random()*7});
  G.gulls.forEach(g=>g.x-=g.v*dt);G.gulls=G.gulls.filter(g=>g.x>-40);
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
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="big" data-gstart="1">🔁 עוד פעם</button><button class="big" style="background:#1f4fd1;box-shadow:0 5px 0 #13308a" data-home="1">🏠 הביתה</button></div></div>`;
  gHud();
}

// ---------- drawing ----------
function P(X,z){const s=1/z;return {x:G.W/2+X*G.U*s,y:G.HZ+(G.FOOT-G.HZ)*s,s}}
function drawSky(c){
  const W=G.W,HZ=G.HZ;
  const one=(k,a)=>{const im=gimg(k),w=WL[k];if(!ok(im)){c.fillStyle='#cfe3ff';c.fillRect(0,0,W,HZ+2);return}
    const sc=Math.max(W/621,(HZ+6)/w.hImg),dw=621*sc,dy=HZ+6-w.hImg*sc;c.globalAlpha=a;c.drawImage(im,(W-dw)/2,dy,dw,621*sc);c.globalAlpha=1};
  one(G.bg,1);if(G.bgOld)one(G.bgOld,Math.max(0,1-G.bgT/1.4));
}
function drawGround(c){
  const W=G.W,H=G.H,HZ=G.HZ,F=G.FOOT,cx=W/2;
  for(let y=Math.floor(HZ+1);y<H;){
    const st=y<HZ+30?1:y<HZ+120?2:3;
    const s=(y-HZ)/(F-HZ),z=1/s,za=G.dist+z,w=WL[zoneAt(za)],uu=G.U*s;
    const A=Math.floor(za/.9)%2,B=Math.floor(za/1.5)%2,Cc=Math.floor(za/.6)%2;
    c.fillStyle=w.side[B];c.fillRect(0,y,W,st);
    if(w.sea){const sx=cx+2.7*uu;c.fillStyle=((za+G.t*.6)%2.4)<.14?'#e9f7ff':w.sea[B];c.fillRect(sx,y,W-sx,st);c.fillStyle='#f8e7c4';c.fillRect(cx+2.45*uu,y,.25*uu,st)}
    c.fillStyle=w.road[A];c.fillRect(cx-1.55*uu,y,3.1*uu,st);
    c.fillStyle=w.curb[Cc];c.fillRect(cx-1.78*uu,y,.23*uu,st);c.fillRect(cx+1.55*uu,y,.23*uu,st);
    if(Math.floor(za/.75)%2===0){c.fillStyle='rgba(255,255,255,.75)';c.fillRect(cx-.5*uu-.035*uu,y,.07*uu,st);c.fillRect(cx+.5*uu-.035*uu,y,.07*uu,st)}
    y+=st;
  }
  const fog=WL[zoneAt(G.dist+ZF)].fog,g=c.createLinearGradient(0,HZ,0,HZ+(F-HZ)*.09);g.addColorStop(0,fog);g.addColorStop(1,fog+'00');c.fillStyle=g;c.fillRect(0,HZ-2,W,(F-HZ)*.09+2);
}
const EMOF='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
function drawItem(c,o,x,y,s){
  const r=G.U*s*.26,b=y-(o.y||0)*G.U*s-r-Math.abs(Math.sin(G.t*6+o.z))*r*.25,k=WL[zoneAt(G.dist+o.z)].item;
  c.save();c.shadowColor='rgba(255,240,160,.9)';c.shadowBlur=r*.8;
  if(o.t==='heart'){c.font=`${r*2.2}px ${EMOF}`;c.textAlign='center';c.textBaseline='middle';c.fillText('❤️',x,b)}
  else if(k==='croissant'){const seg=[[-1,.55,.42],[-.55,.2,.55],[0,0,.68],[.55,.2,.55],[1,.55,.42]];c.lineWidth=r*.09;c.strokeStyle='#9a5414';for(const [dx,dy,rr] of seg){c.beginPath();c.ellipse(x+dx*r,b+dy*r,rr*r*.75,rr*r,dx*.5,0,Math.PI*2);c.fillStyle=lg(c,0,b-r,0,b+r,[[0,'#f6c36a'],[1,'#c97a22']]);c.fill();c.stroke()}c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(x-r*.15,b-r*.35,r*.25,r*.12,0,0,Math.PI*2);c.fill()}
  else if(k==='starfish'){star(c,x,b,r*1.1,r*.48,5);c.fillStyle='#ff4fa3';c.fill();c.lineWidth=r*.1;c.strokeStyle='#c42a77';c.stroke()}
  else if(k==='gem'){c.beginPath();c.moveTo(x,b-r*1.2);c.lineTo(x+r*.8,b-r*.2);c.lineTo(x,b+r*1.2);c.lineTo(x-r*.8,b-r*.2);c.closePath();c.fillStyle=lg(c,x-r,0,x+r,0,[[0,'#d29bff'],[1,'#7b2cbf']]);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.moveTo(x,b-r*1.2);c.lineTo(x-r*.8,b-r*.2);c.lineTo(x-r*.1,b-r*.1);c.fill()}
  else{c.strokeStyle='#5aa9e6';c.lineWidth=r*.22;c.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3+G.t,dx=Math.cos(a),dy=Math.sin(a);c.beginPath();c.moveTo(x,b);c.lineTo(x+dx*r,b+dy*r);c.moveTo(x+dx*r*.6,b+dy*r*.6);c.lineTo(x+(dx*.85-dy*.3)*r,b+(dy*.85+dx*.3)*r);c.moveTo(x+dx*r*.6,b+dy*r*.6);c.lineTo(x+(dx*.85+dy*.3)*r,b+(dy*.85-dx*.3)*r);c.stroke()}}
  c.restore();
}
function drawObj(c,o){
  if(o.z>ZF+.5)return;
  const X=o.t==='dec'?o.X:o.lane,p=P(X,o.z),s=p.s,U=G.U*s;
  c.globalAlpha=Math.max(0,Math.min(1,(ZF+.5-o.z)/4));
  if(o.t==='dec'){
    const im=spr(o.k,o.v),w=sprW(o.k)*U,h=w*im.height/im.width;
    if(p.x+w/2>=0&&p.x-w/2<=G.W){c.drawImage(im,p.x-w/2,p.y-h,w,h);
      if(o.k==='torch'){const fx=p.x,fy=p.y-h*.75,fl=1+Math.sin(G.t*20+o.z)*.15;c.fillStyle='rgba(255,140,30,.9)';c.beginPath();c.ellipse(fx,fy,U*.09*fl,U*.2*fl,0,0,7);c.fill();c.fillStyle='rgba(255,230,120,.95)';c.beginPath();c.ellipse(fx,fy+U*.04,U*.05,U*.11*fl,0,0,7);c.fill()}}
  }else{
    c.fillStyle='rgba(40,20,60,.22)';c.beginPath();c.ellipse(p.x,p.y,U*.42,U*.1,0,0,7);c.fill();
    if(o.t==='ob'){const im=spr(o.k),w=sprW(o.k)*U,h=w*im.height/im.width;c.drawImage(im,p.x-w/2,p.y-h,w,h);
      if(o.hit){c.fillStyle='rgba(230,57,70,.35)';c.beginPath();c.arc(p.x,p.y-h/2,w*.6,0,7);c.fill()}}
    else if(o.t==='it'||o.t==='heart')drawItem(c,o,p.x,p.y,s);
    else if(o.t==='sign'){
      const lw=U*.94,bh=U*.5,top=p.y-U*1.95;c.fillStyle='#6b4a2a';c.fillRect(p.x-lw/2+U*.05,top+bh,U*.06,p.y-top-bh);c.fillRect(p.x+lw/2-U*.11,top+bh,U*.06,p.y-top-bh);
      const col=o.res?(o.good?'#2a9d58':'#e63946'):'#1f4fd1';rr(c,p.x-lw/2,top,lw,bh,U*.1);c.fillStyle=o.res?(o.good?'#e8f8ee':'#fdeaec'):'#fffdf7';c.fill();c.lineWidth=U*.06;c.strokeStyle=col;c.stroke();
      let fs=U*.24;const fam=o.fr?FONTF:'Rubik,sans-serif';c.font=`700 ${fs}px ${fam}`;while(c.measureText(o.txt).width>lw-U*.12&&fs>6){fs-=1;c.font=`700 ${fs}px ${fam}`}
      c.fillStyle='#1b2340';c.textAlign='center';c.textBaseline='middle';c.direction=o.fr?'ltr':'rtl';c.fillText(o.txt,p.x,top+bh/2+U*.01);c.direction='ltr'}
    else if(o.t==='letter'){
      const r=U*.32,b=p.y-U*.75;c.save();c.shadowColor='rgba(255,255,255,.9)';c.shadowBlur=r*.6;c.beginPath();c.arc(p.x,b,r,0,7);c.fillStyle=o.hit?'#fdeaec':'#fffdf7';c.fill();c.lineWidth=r*.16;c.strokeStyle=o.hit?'#e63946':'#e8457a';c.stroke();c.restore();
      c.fillStyle='#1f4fd1';c.font=`700 ${r*1.25}px ${FONTF}`;c.textAlign='center';c.textBaseline='middle';c.fillText(o.c,p.x,b+r*.05)}
  }
  c.globalAlpha=1;
}
function drawRunner(c){
  const im=gimg('runner'),jh=G.jt>=0?APEX*Math.sin(Math.PI*G.jt):0,p=P(G.lx,1),U=G.U;
  c.fillStyle='rgba(40,20,60,.3)';c.beginPath();c.ellipse(p.x,p.y,U*(.38-jh*.08),U*(.1-jh*.02),0,0,7);c.fill();
  if(G.inv>0&&Math.floor(G.t*14)%2)return;
  if(!ok(im))return;
  const fw=im.naturalWidth/12,fh=im.naturalHeight,f=G.started&&!G.over&&!G.paused?(G.jt>=0?3:Math.floor(G.ft)%12):0;
  const h=U*1.75,w=h*fw/fh;c.save();c.translate(p.x,p.y-jh*U+U*.04);c.rotate((G.lane-G.lx)*.22);c.drawImage(im,f*fw,0,fw,fh,-w/2,-h,w,h);c.restore();
}
function drawAmb(c){
  const amb=WL[G.zk].amb;
  if(amb==='petals'){c.fillStyle='rgba(247,168,203,.9)';G.parts.forEach(p=>{c.save();c.translate(p.x,p.y);c.rotate(p.a);c.beginPath();c.ellipse(0,0,4+p.r,2.4+p.r*.4,0,0,7);c.fill();c.restore()})}
  if(amb==='snow'){c.fillStyle='rgba(255,255,255,.9)';G.parts.forEach(p=>{c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()})}
  if(G.dragon){const d=G.dragon,f=Math.sin(G.t*10)*.6;c.save();c.translate(d.x,d.y);c.fillStyle='#8e2a3a';c.beginPath();c.ellipse(0,0,46,13,0,0,7);c.fill();c.beginPath();c.moveTo(40,-4);c.lineTo(70,-14);c.lineTo(62,4);c.fill();c.beginPath();c.moveTo(-40,0);c.lineTo(-80,8);c.lineTo(-44,8);c.fill();
    c.fillStyle='#b23a4e';c.beginPath();c.moveTo(-10,-6);c.lineTo(-30,-60*f-10);c.lineTo(20,-8);c.fill();c.beginPath();c.moveTo(-6,-6);c.lineTo(10,-50*f-18);c.lineTo(28,-6);c.fill();
    if(Math.sin(G.t*2)>.3){c.fillStyle='rgba(255,150,40,.85)';c.beginPath();c.moveTo(70,-12);c.lineTo(120,-24);c.lineTo(118,6);c.fill()}c.restore()}
  if(G.gulls.length){c.strokeStyle='#33415c';c.lineWidth=2.5;G.gulls.forEach(g=>{const f=Math.sin(G.t*8+g.ph)*6;c.beginPath();c.moveTo(g.x-14,g.y-f);c.quadraticCurveTo(g.x-6,g.y-8,g.x,g.y);c.quadraticCurveTo(g.x+6,g.y-8,g.x+14,g.y-f);c.stroke()})}
}
function gDraw(){
  const c=G.ctx,d=G.dpr;let sx=0,sy=0;if(G.shake>0){sx=(Math.random()-.5)*14;sy=(Math.random()-.5)*10}
  c.setTransform(d,0,0,d,sx*d,sy*d);
  drawSky(c);drawGround(c);
  const far=G.objs.filter(o=>o.z>1).sort((a,b)=>b.z-a.z),near=G.objs.filter(o=>o.z<=1).sort((a,b)=>b.z-a.z);
  far.forEach(o=>drawObj(c,o));drawRunner(c);near.forEach(o=>drawObj(c,o));
  drawAmb(c);
  if(G.v>20&&G.started&&!G.over&&!G.paused){c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=2;for(let i=0;i<6;i++){const a=(i*.17+G.t*1.6)%1,side=i%2?1:-1,x0=G.W/2+side*G.W*(.3+a*.22),y0=G.HZ+(G.H-G.HZ)*(.25+((i*37)%50)/100);c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+side*50*(1+a),y0+24*(1+a));c.stroke()}}
  if(G.flash>0){c.fillStyle=`rgba(230,57,70,${G.flash})`;c.fillRect(0,0,G.W,G.H)}
  if(G.bgOld&&G.bgT<.35){c.fillStyle=`rgba(255,255,255,${.7*(1-G.bgT/.35)})`;c.fillRect(0,0,G.W,G.H)}
  if(G.paused){c.fillStyle='rgba(20,20,40,.5)';c.fillRect(0,0,G.W,G.H);c.fillStyle='#fff';c.font='700 44px Rubik,sans-serif';c.textAlign='center';c.direction='rtl';c.fillText('⏸️ הפסקה',G.W/2,G.H/2);c.font='500 22px Rubik,sans-serif';c.fillText('לוחצים על חץ או Esc כדי להמשיך',G.W/2,G.H/2+44);c.direction='ltr'}
}
function gLoop(now){
  if(!G||!document.getElementById('gc')){G=null;return}
  const dt=Math.min(.05,(now-G.last)/1000);G.last=now;
  if(G.started&&!G.over&&!G.paused)gUpdate(dt);
  if(!G)return;gDraw();G.raf=requestAnimationFrame(gLoop);
}
