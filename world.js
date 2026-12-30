/* Fixed room camera. Only the head changes the visible room. */
(function(){
'use strict';
const D=window.SNAKE_WORLD, {Engine,K,point,clone}=window.SnakeEngine;
const $=q=>document.querySelector(q), canvas=$('#gameCanvas'), c=canvas.getContext('2d',{alpha:false}), mini=$('#miniMap'), big=$('#largeMap');
const SAVE='snack-the-box-rooms-v5', floor=new Set(D.floor), walls=new Set(D.walls);
let stored=null;try{stored=JSON.parse(localStorage.getItem(SAVE)||'null');if(stored?.version!==D.version)stored=null}catch(e){}
const game=new Engine(D,stored?.state);if(stored?.history)game.history=stored.history;
const visited=new Set(stored?.visited||[]);let started=false,overlay=null,showFinish=true,W=1,H=1,dpr=1,scale=1,cam={x:game.head.x+.5,y:game.head.y+.5},lastTime=0,doorAnim={},camReady=false;
let particles=[],effects=[],movingHead=null,held=null,holdTimer=0,pressTimer=0,saving=0;
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const stars=Array.from({length:155},(_,i)=>({x:noise(i*3+1),y:noise(i*3+2),r:noise(i*3+3),b:noise(i+751)}));
function resize(){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 const touch=matchMedia('(pointer:coarse)').matches;
 const tile=Math.floor(Math.max(12,Math.min(84,(W-28)/7,(H-(touch?202:W<1080?178:162))/7)));
 scale=tile/CELL;camReady=false;if(started){reveal();renderMini();}
}
function persist(){try{localStorage.setItem(SAVE,JSON.stringify({version:D.version,state:game.state,history:game.history,visited:[...visited]}));}catch(e){}}
function saveSoon(){clearTimeout(saving);saving=setTimeout(persist,110)}
const current=()=>D.rooms[D.id(game.head.x,game.head.y)];
let lastRoom=null,entered=0;
function reveal(){
 const r=current();
 if(lastRoom!==r){
  if(lastRoom){release();movingHead=null;particles=[];effects=[];entered=performance.now()}
  lastRoom=r;
  for(let x=r.x;x<r.x+7;x++)for(let y=r.y;y<r.y+7;y++)if(floor.has(K(x,y))||walls.has(K(x,y)))visited.add(K(x,y));
 }else if(!visited.size){lastRoom=null;reveal()}
}
function rewind(){
 if(!started||overlay)return;
 const r=current();release();
 while(game.history.length){
  const p=point(game.history.at(-1).head);
  if(D.rooms[D.id(p.x,p.y)]!==r)break;
  game.undo();
 }
 particles=[];effects=[];movingHead=null;hud();saveSoon();
}
function hud(){
 $('#steps').textContent=game.state.steps;$('#length').textContent=game.len;
 $('#deadCard').hidden=!game.state.dead;$('#completion').hidden=!(game.state.won&&showFinish);renderMini();
}
function start(){
 if(started)return;started=true;$('#titleScreen').hidden=true;$('#hud').hidden=false;camReady=false;reveal();hud();
 try{AUDIO.startMusic('game')}catch(e){}saveSoon();
}
function title(){release();started=false;hideOverlay();$('#titleScreen').hidden=false;$('#hud').hidden=true;try{AUDIO.stopMusic()}catch(e){}}
function toggleMap(){if(!started)return;if(overlay==='map')hideOverlay();else{hideOverlay();overlay='map';$('#mapOverlay').hidden=false;renderBig();}release()}
function pause(){if(!started)return;if(overlay==='pause')hideOverlay();else{hideOverlay();overlay='pause';$('#pauseOverlay').hidden=false;$('#confirmText').hidden=true;syncVolume();}release()}
function hideOverlay(){overlay=null;$('#mapOverlay').hidden=true;$('#pauseOverlay').hidden=true}
function syncVolume(){for(const [id,prop] of [['music','musicVol'],['sound','sfxVol']]){$('#'+id).value=Math.round(Save.data[prop]*100);$('#'+id+'Value').textContent=$('#'+id).value+'%'}}
function actionEvents(events){
 for(const e of events){
  const p=point(e.at),col=COLOR_HEX[e.color]||'#e2ccb0';
  if(e.type==='push'||e.type==='cut'){AUDIO.sfxPush();burst(p,col,6,0.45)}
  else if(e.type==='bean'){AUDIO.sfxBean();burst(p,col,12,.65)}
  else if(e.type==='portal'){AUDIO.sfxPortal();effects.push({type:'ring',x:p.x+.5,y:p.y+.5,col,start:performance.now(),dur:440});}
  else if(e.type==='dye'){AUDIO.sfxPortal();burst(p,col,15,.75)}
  else if(e.type==='bomb'){AUDIO.sfxBomb();burst(p,'#f0a030',22,1.1);effects.push({type:'ring',x:p.x+.5,y:p.y+.5,col:'#ffb266',start:performance.now(),dur:350});}
  else if(e.type==='crumble'){AUDIO.sfxPush();burst(p,'#8b8e9e',16,.75)}
  else if(e.type==='relay'){AUDIO.sfxBean();effects.push({type:'ring',x:p.x+.5,y:p.y+.5,col:'#fff0c0',start:performance.now(),dur:560});}
  else if(e.type==='win'){AUDIO.sfxWin();burst(p,'#f2ede4',28,1.1);showFinish=true}
  else if(e.type==='undo'){AUDIO.sfxUndo();}
 }
}
function burst(p,col,n,range){const now=performance.now();for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=range*(.3+Math.random()*.7);particles.push({x:p.x+.5,y:p.y+.5,vx:Math.cos(a)*r,vy:Math.sin(a)*r,col,t:now,dur:250+Math.random()*260,s:2+Math.random()*4})}}
function move(dir){
 if(!started||overlay||game.state.dead||game.state.won)return false;const prev=game.head;
 const ok=game.move(dir);if(ok){const h=game.head;movingHead=Math.abs(prev.x-h.x)+Math.abs(prev.y-h.y)===1?{from:prev,to:h,at:performance.now()}:null;
 try{actionEvents(game.events)}catch(e){}reveal();hud();saveSoon();if(game.state.dead||game.state.won)release();}return ok;
}
function undo(){release();if(!started||overlay)return;const ok=game.undo();if(ok){movingHead=null;particles=[];effects=[];try{actionEvents(game.events)}catch(e){}reveal();hud();saveSoon()}}
function reset(){release();game.reset();visited.clear();particles=[];effects=[];movingHead=null;doorAnim={};camReady=false;showFinish=true;hideOverlay();reveal();hud();persist()}
function release(){held=null;clearTimeout(pressTimer);clearInterval(holdTimer);pressTimer=holdTimer=0}
function hold(dir,source){if(held?.dir===dir&&held.source===source)return;release();held={dir,source};move(dir);pressTimer=setTimeout(()=>{if(held?.dir===dir){holdTimer=setInterval(()=>move(dir),115)}},200)}
function background(t){
 const g=c.createRadialGradient(W*.5,H*.49,0,W*.5,H*.5,Math.max(W,H)*.57);g.addColorStop(0,'#190d2b');g.addColorStop(.58,'#10081d');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,W,H);
 // Fixed star field with only subtle parallax, preserving the original void.
 for(const s of stars){const sx=((s.x*W-cam.x*1.25)%W+W)%W,sy=((s.y*H-cam.y*1.1)%H+H)%H;const a=.2+s.b*.55+Math.sin(t*.0008+s.x*23)*.12;c.fillStyle='rgba(216,211,255,'+a+')';const r=s.r>.89?2:1;c.fillRect(Math.floor(sx),Math.floor(sy),r,r)}
}
function drawWire(w){
 const a=game.active[w.id];c.save();c.lineWidth=a?3.2:2.3;c.lineJoin='round';c.lineCap='round';
 const stroke=(color,wid)=>{c.strokeStyle=color;c.lineWidth=wid;c.beginPath();for(let i=0;i<w.points.length;i++){const [x,y]=w.points[i],xx=(x+.5)*CELL,yy=(y+.5)*CELL;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.stroke()};
 // A restrained engraved bronze trace, rendered underneath objects. It is
 // not a UI badge or a new world block; the original shutter changes itself.
 stroke('rgba(10,8,7,.7)',5.3);stroke(a?'rgba(248,203,106,.78)':'rgba(151,121,77,.49)',a?2.7:1.6);c.restore();
}
function signalDoor(x,y,k,terr,now){
 const open=game.open(k),v=doorAnim[k]??(open?1:0);doorAnim[k]=v+((open?1:0)-v)*.19;if(Math.abs(doorAnim[k]-(open?1:0))<.015)doorAnim[k]=open?1:0;
 c.save();c.beginPath();c.rect(x*CELL,y*CELL,CELL,CELL);c.clip();drawDoor(c,x*CELL,y*CELL,CELL,terr.n??'',doorAnim[k]);c.restore();
 if(terr.circuit){
  const pts=D.circuits[terr.circuit],colors=pts.map(q=>D.terrain[q].color),n=colors.length,cx=(x+.5)*CELL,cy=(y+.5)*CELL;
  const size=n>3?7:10, gap=size+3;let offset=(n-1)*gap/2;
  c.save();for(let i=0;i<n;i++){const ok=game.match(pts[i]),px=cx-offset+i*gap,py=cy-size/2;let col=COLOR_HEX[colors[i]]||'#fff';
   c.fillStyle=ok?col:shade(col,-.43);rRect(c,px-size/2,py,size,size,1.5);c.fill();c.strokeStyle='#090807';c.lineWidth=1;rRect(c,px-size/2,py,size,size,1.5);c.stroke();
   if(ok){c.fillStyle='rgba(255,255,255,.56)';c.fillRect(px-size/2+1,py+1,size-2,1);}
  }c.restore();
 }
}
function renderWorld(now,dt){
 const h=game.head,r=current(),x0=r.x,y0=r.y,x1=x0+6,y1=y0+6,s=CELL;
 cam.x=x0+3.5;cam.y=y0+3.5;
 c.setTransform(dpr,0,0,dpr,0,0);background(now);
 const baseX=Math.round(W/2-cam.x*CELL*scale),baseY=Math.round(H/2-cam.y*CELL*scale+(matchMedia('(pointer:coarse)').matches?-34:16));
 c.save();c.translate(baseX,baseY);c.scale(scale,scale);
 c.beginPath();c.rect(x0*s,y0*s,7*s,7*s);c.clip();
 const vis=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=K(x,y),px=x*s,py=y*s;if(floor.has(k)){const t=D.terrain[k];if(t?.t==='target')drawTarget(c,px,py,s,t.color);else if(t?.t==='crumble'){const n=game.state.cracks[k];if(n<=0)drawPit(c,px,py,s);else{drawCrumbleBricks(c,px,py,s);drawCrumbleNumber(c,px,py,s,n)}}else drawFloor(c,px,py,s,x,y,walls);}}
 // Clip wires to walkable terrain so they never draw over a wall or float
 // across the void. Then draw targets and shutters on top of the trace.
 c.save();c.beginPath();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(floor.has(K(x,y)))c.rect(x*s,y*s,s,s);c.clip();
 for(const w of D.wires)drawWire(w);c.restore();
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=K(x,y),t=D.terrain[k];if(walls.has(k))drawWall(c,x*s,y*s,s,walls,x,y);else if(t?.t==='door')signalDoor(x,y,k,t,now);else if(t?.t==='target'&&game.match(k)){const col=COLOR_HEX[t.color];c.save();c.strokeStyle=hexToRgba(col,.85);c.lineWidth=2;c.strokeRect(x*s+6,y*s+6,s-12,s-12);c.restore()}}
 for(const p of r.ports){
  c.save();c.translate((p.x+.5)*s,(p.y+.5)*s);c.rotate(Math.atan2(p.dy,p.dx));
  c.strokeStyle='rgba(255,237,188,'+(.65+.22*Math.sin(now/380))+')';c.lineWidth=4;
  c.beginPath();c.moveTo(12,-14);c.lineTo(26,0);c.lineTo(12,14);c.stroke();c.restore();
 }
 const end=point(D.exit);
 if(vis(end.x,end.y)){
  c.save();c.translate((end.x+.5)*s,(end.y+.5)*s);c.rotate(Math.PI/4);
  c.strokeStyle='#ffedaf';c.lineWidth=3;c.shadowColor='#ffc757';c.shadowBlur=14;
  for(const d of [13,20+Math.sin(now/400)*3])c.strokeRect(-d,-d,d*2,d*2);c.restore()
 }
 // Use only original object render functions. There is no second "world"
 // sprite style, no custom map-block entities.
 for(const [k,o] of Object.entries(game.state.objects)){const p=point(k);if(!vis(p.x,p.y))continue;const x=p.x*s,y=p.y*s;
  if(o.o==='box')drawBox(c,x,y,s,o.color);
  else if(o.o==='bean')drawBean(c,x,y,s,o.color,now/1000);
  else if(o.o==='bomb')drawBomb(c,x,y,s,now/1000);
  else if(o.o==='paintbottle')drawPaintBottle(c,x,y,s,o.color,now/1000);
  else if(o.o==='portal'){drawPortal(c,x,y,s,o.color,now/1000);
   if(D.terrain[k]?.t==='target'){c.save();c.strokeStyle=COLOR_HEX[D.terrain[k].color];c.setLineDash([6,4]);c.lineWidth=3;c.strokeRect(x+5,y+5,s-10,s-10);c.restore()}if(o.coveredBox)drawBox(c,x,y,s,o.coveredBox.color);}
 }
 const S=game.state,chain=[S.head,...S.tail],cm=new Map(chain.map((k,i)=>[k,i]));
 // The original red outline indicates every physically connected body tile.
 c.save();c.strokeStyle='#ff3344';c.shadowColor='rgba(255,51,68,.7)';c.shadowBlur=8;c.lineWidth=3;c.lineJoin='round';c.beginPath();
 for(const [k,i] of cm){const p=point(k);if(!vis(p.x,p.y))continue;let x=p.x*s,y=p.y*s;const adjacent=(a,b)=>cm.has(K(a,b))&&Math.abs(i-cm.get(K(a,b)))===1;
  if(!adjacent(p.x,p.y-1)){c.moveTo(x,y);c.lineTo(x+s,y)}
  if(!adjacent(p.x,p.y+1)){c.moveTo(x,y+s);c.lineTo(x+s,y+s)}
  if(!adjacent(p.x-1,p.y)){c.moveTo(x,y);c.lineTo(x,y+s)}
  if(!adjacent(p.x+1,p.y)){c.moveTo(x+s,y);c.lineTo(x+s,y+s)}
 }c.stroke();c.restore();
 for(let i=S.tail.length-1;i>=0;i--){const p=point(S.tail[i]);if(vis(p.x,p.y))drawBox(c,p.x*s,p.y*s,s,S.colors[i]);}
 let hp=h;if(movingHead){const f=Math.min(1,(now-movingHead.at)/72),e=1-Math.pow(1-f,3);hp={x:movingHead.from.x+(movingHead.to.x-movingHead.from.x)*e,y:movingHead.from.y+(movingHead.to.y-movingHead.from.y)*e};if(f>=1)movingHead=null}
 drawBox(c,hp.x*s,hp.y*s,s,'white',{eyes:true,facing:S.facing});
 effects=effects.filter(e=>now-e.start<e.dur);for(const e of effects){const f=(now-e.start)/e.dur;c.save();c.strokeStyle=hexToRgba(e.col,1-f);c.lineWidth=3*(1-f);c.beginPath();c.arc(e.x*s,e.y*s,s*(.15+.8*f),0,Math.PI*2);c.stroke();c.restore()}
 particles=particles.filter(e=>now-e.t<e.dur);for(const e of particles){const f=(now-e.t)/e.dur;c.globalAlpha=1-f;c.fillStyle=e.col;c.fillRect((e.x+e.vx*f)*s,(e.y+e.vy*f+.18*f*f)*s,e.s,e.s)}c.globalAlpha=1;
 if(entered&&now-entered<140&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  c.fillStyle='rgba(12,6,21,'+Math.max(0,.58*(1-(now-entered)/140))+')';c.fillRect(x0*s,y0*s,7*s,7*s)
 }
 c.restore();
}
function drawMap(cv,large){
 const ctx=cv.getContext('2d'),w=cv.width,h=cv.height;ctx.fillStyle=large?'#13121b':'#25232c';ctx.fillRect(0,0,w,h);
 const hp=game.head,r=current();let x0=r.x-10,x1=r.x+16,y0=r.y-5,y1=r.y+11;
 if(large){x0=Infinity;x1=-Infinity;y0=Infinity;y1=-Infinity;for(const k of visited){const p=point(k);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}if(!Number.isFinite(x0)){x0=hp.x-3;x1=hp.x+3;y0=hp.y-3;y1=hp.y+3}}
 const s=Math.min((w-12)/(x1-x0+1),(h-12)/(y1-y0+1)),ox=(w-(x1-x0+1)*s)*.5-x0*s,oy=(h-(y1-y0+1)*s)*.5-y0*s;
 const draw=(p,col,frac=1)=>{const left=ox+p.x*s,top=oy+p.y*s,sz=Math.max(1,s*frac);ctx.fillStyle=col;ctx.fillRect(left+(s-sz)/2,top+(s-sz)/2,sz+.2,sz+.2)};
 for(const k of visited){const p=point(k);if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;draw(p,walls.has(k)?'#5a1e1a':'#48505d');const t=D.terrain[k];if(t?.t==='door')draw(p,game.open(k)?'#9c986a':'#b17936',.75);else if(t?.t==='target')draw(p,COLOR_HEX[t.color],.42);}
 if(large)for(const [k,o] of Object.entries(game.state.objects)){if(visited.has(k)){const p=point(k);draw(p,COLOR_HEX[o.color]||'#85858c',o.o==='bean'?.28:.5)}}
 draw(hp,'#fff8db',.76);ctx.strokeStyle='#100c15';ctx.lineWidth=1;ctx.strokeRect(ox+hp.x*s,oy+hp.y*s,s,s);
}
function renderMini(){drawMap(mini,false)}
function renderBig(){drawMap(big,true)}
function tick(now){const dt=Math.min(45,lastTime?now-lastTime:16);lastTime=now;if(started)renderWorld(now,dt);requestAnimationFrame(tick)}
const keydir={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
document.addEventListener('keydown',e=>{
 if(e.target.matches('input[type=range]')&&e.key!=='Escape')return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(!started){if(!e.repeat){e.preventDefault();start()}return}
 if(k==='Escape'){e.preventDefault();if(overlay)hideOverlay();else pause();release();return}
 if(k==='m'){e.preventDefault();if(!e.repeat)toggleMap();return}
 if(overlay)return;
 if(k==='r'){e.preventDefault();if(!e.repeat)rewind();return}
 if(k==='z'||k===' '){e.preventDefault();if(!e.repeat)undo();return}
 if(keydir[k]){e.preventDefault();if(!e.repeat)hold(keydir[k],k);}
});
document.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(held?.source===k)release()});
window.addEventListener('blur',()=>{release();persist()});
window.addEventListener('resize',resize);window.addEventListener('beforeunload',persist);
$('#titleScreen').addEventListener('click',start);$('#startButton').addEventListener('click',start);
$('#mapButton').onclick=toggleMap;$('#mapClose').onclick=hideOverlay;$('#pauseButton').onclick=pause;$('#resumeButton').onclick=hideOverlay;$('#titleButton').onclick=title;
$('#resetButton').onclick=()=>{$('#confirmText').hidden=false};$('#confirmReset').onclick=reset;$('#cancelReset').onclick=()=>{$('#confirmText').hidden=true};
$('#finishClose').onclick=()=>{showFinish=false;game.state.won=false;hud();saveSoon()};
for(const b of document.querySelectorAll('[data-action]'))b.addEventListener('click',()=>{b.dataset.action==='undo'?undo():b.dataset.action==='rewind'?rewind():toggleMap()});
for(const b of document.querySelectorAll('[data-dir]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hold(b.dataset.dir,'touch')});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);}
for(const [id,set] of [['music','setMusicVol'],['sound','setSfxVol']])$('#'+id).oninput=()=>{AUDIO[set](Number($('#'+id).value)/100);$('#'+id+'Value').textContent=$('#'+id).value+'%'};
const tp=$('#titlePlayer').getContext('2d');drawBox(tp,0,0,80,'white',{eyes:true,facing:'down'});
resize();requestAnimationFrame(tick);
// Real game integration hooks used for deterministic regression testing.
window.__WORLD={game,start,move,undo,rewind,reset,pause,toggleMap,hideOverlay,camera:()=>({...cam}),data:D,visited,renderBig};
})();
