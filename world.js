/* Fixed room camera. Only the head changes the visible room. */
(function(){
'use strict';
const {t}=Languages;
let D=window.SNAKE_WORLD;
const {Engine,K,point,clone}=window.SnakeEngine;
const $=q=>document.querySelector(q), canvas=$('#gameCanvas'), c=canvas.getContext('2d',{alpha:false}), mini=$('#miniMap'), big=$('#largeMap');
const SAVE='snake-the-box-ouroboros-0943';
let floor=new Set(D.floor),walls=new Set(D.walls);
for(const r of Object.values(D.rooms)){
 r.mask=Array.from({length:r.size**2},(_,i)=>floor.has(K(r.x+i%r.size,r.y+Math.floor(i/r.size))))
}
let stored=null;try{const x=JSON.parse(localStorage.getItem(SAVE));if(x?.version===D.version)stored=x}catch{}
let game=new Voyage(D),world=game,pocket=null,started=true,overlay=null,showFinish=true,W=1,H=1,dpr=1,scale=1,cam={},lastTime=0,doorAnim={},camReady=false;
const visited=new Set(),earned=new Set();
let endKnown=false;
let runID=Date.now();
let falls=[],particles=[],effects=[],movingHead=null,slide=null,held=null,holdTimer=0,pressTimer=0;
let lastRoom=null,entered=0,notice=0,idle=performance.now(),busy=false,nextInput=0,queueTimer=0,confirmAction=null;
const current=()=>D.rooms[D.id(game.head.x,game.head.y)],lobby=()=>!game.q.started;
const layer=document.createElement('canvas'),ink=layer.getContext('2d');
const uiCurve=()=>Math.min(.38,(Save.data.bend??1.08)*.29);
const tube=$('#tube'),warp=crtPass(canvas,tube,layer);
$('#curve').checked=!!warp&&Save.data.curve!==false;$('#curve').disabled=!warp;
$('#curve').onchange=()=>{Save.data.curve=$('#curve').checked;Save.save();tube.hidden=!Save.data.curve};
const bendControl=$('#bend');
bendControl.value=Math.round((Save.data.bend??1.08)*100);
function track(input){input.style.setProperty('--v',100*Number(input.value)/Number(input.max)+'%')}
function refreshCRT(){
 track(bendControl);
 const on=$('#curve').checked;
 document.body.classList.toggle('warped',on);bendControl.disabled=!on;
 $('#bendValue').textContent=bendControl.value+'%';
}
bendControl.oninput=()=>{Save.data.bend=Number(bendControl.value)/100;Save.save();refreshCRT()};
$('#curve').addEventListener('change',refreshCRT);refreshCRT();
medal($('#coin').getContext('2d'),20,21,46);
const blank=()=>({rooms:{},firstFinish:null,all:null,ms:0});
let sample=blank(),lastAction=performance.now();
function measure(type){
 const t=performance.now(),dt=Math.min(90000,t-lastAction);lastAction=t;
 if(lobby()||overlay||busy||document.hidden)return;
 const m=sample.rooms[D.id(game.head.x,game.head.y)]??={ms:0,move:0,undo:0};
 m.ms+=dt;sample.ms+=dt;if(type)m[type]++
}
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(notice);notice=setTimeout(()=>$('#toast').hidden=true,1450)}
function reveal(){
 AUDIO.cue=scoreRoom()
 if(!overlay&&AUDIO.scene!==(lobby()?"lobby":"game"))AUDIO.ambience(lobby()?"lobby":"game");
 const r=current();

 if(lastRoom!==r){falls=[];release();movingHead=null;slide=null;particles=[];effects=[];entered=performance.now();lastRoom=r}
 if(!lobby())for(let i=0;i<r.size;i++)for(let j=0;j<r.size;j++){
  const k=K(r.x+i,r.y+j);if(floor.has(k)||walls.has(k))visited.add(k)
 }
 document.body.classList.toggle('lobby',lobby());document.body.classList.toggle('pocket',!!pocket)
}
function hud(){
 $('#steps').textContent=world.state.steps+(pocket?game.state.steps:0);
 showCount();
 $('#deadCard').hidden=!game.state.dead||falls.some(f=>f.victim==='head');$('#completion').hidden=!game.state.won;
 renderMini()
}
function save(quiet=false,entry=false,final=false){
 if(pocket&&!final||lobby()&&!entry)return false;
 const data={version:D.version,edition:D.remix?4:D.legacy?1:D.expanded?3:2,opening:D.classicIntro?1:2,run:runID,endKnown,state:world.state,history:world.history,earned:[...earned],visited:[...visited],sample};
 try{
  let str=JSON.stringify(data);
  // Keep the entire checkpoint and trim only the oldest undo records
  // if the storage quota is small. The previous slot survives a failed write.
  while(true){
   try{
    if(str.length>2200000&&data.history.length>128)throw new Error('trim');
    localStorage.setItem(SAVE,str);break
   }catch(e){
    if(!data.history.length)throw e;
    data.history=data.history.slice(Math.ceil(data.history.length/2));str=JSON.stringify(data)
   }
  }
  stored=JSON.parse(str);if(!quiet){toast(t('saved'));AUDIO.fx('save')}return true
 }catch{toast(t('failed'));return false}
}
function hideOverlay(){
 $('#dialog').classList.remove('epilogue');$('#cancel').textContent=t('cancel');
 AUDIO.ambience(lobby()?"lobby":"game");
 confirmAction=null;helpOpen=false;$('#ok').textContent=t('ok');$('#dialog').classList.remove('manual','overwrite');setList(false);
 document.activeElement?.blur?.();overlay=null;release();lastAction=idle=performance.now();
 for(const id of ['pauseOverlay','dialog','mapOverlay'])$('#'+id).hidden=true
}
function fade(fn){
 if(busy)return;release();busy=true;const el=$('#curtain');el.classList.add('cover');
 setTimeout(()=>{fn();lastRoom=null;reveal();hud()},213);
 setTimeout(()=>{busy=false;el.classList.remove('cover')},485)
}
function load(){
 if(!stored){dialog(t('load'),t('empty'));return}
 hideOverlay();fade(()=>{
  cleanStage();
  pocket=null;game=world=new Voyage(D,stored.state);game.history=clone(stored.history||[]);
  runID=stored.run??Date.now();endKnown=!!stored.endKnown||!!stored.state.post;sample=clone(stored.sample);visited.clear();earned.clear();for(const k of stored.visited)visited.add(k);for(const k of stored.earned)earned.add(k);
  doorAnim={};lastAction=performance.now()
 })
}
function title(){
 cleanStage();
 hideOverlay();pocket=null;game=world=new Voyage(D);earned.clear();visited.clear();sample=blank();runID=Date.now();endKnown=false;doorAnim={};reveal();hud()
}
function dialog(title,body,act=null){
 hideOverlay();overlay='dialog';AUDIO.ambience('menu');confirmAction=act;$('#dialogTitle').textContent=title;$('#message').textContent=body;
 $('#cancel').hidden=!act;$('#dialog').hidden=false;$('#ok').focus({preventScroll:true})
}
function pause(){
 if(game.q.map)return;
 if(pinned()||movie||flights.length)return;
 if(busy)return;if(overlay){hideOverlay();return}measure();release();overlay='pause';AUDIO.ambience('menu');
 paintSettings();
 $('#pauseTitle').textContent=lobby()?t('settings'):t('pause');$('#restore').hidden=lobby();$('#restore').disabled=!stored;
 $('#leave').hidden=!game.q.from;$('#leave').textContent=t('leave');$('#titleButton').hidden=lobby();$('#pauseOverlay').hidden=false;$('#resumeButton').focus({preventScroll:true});
 for(const [id,prop] of [['music','musicVol'],['sound','sfxVol']]){$('#'+id).value=Math.round(Save.data[prop]*100);track($('#'+id));$('#'+id+'Value').textContent=$('#'+id).value+'%'}
}
function menu(kind){
 release();AUDIO.fx('menu');
 if(kind==='howto'){dialog(label(2),'');helpOpen=true;$('#dialog').classList.add('manual');helpRows()}
 if(kind==='settings')pause();
 if(kind==='load')load();
 if(kind==='quit')dialog(t('quit'),t('check'),()=>{window.close();setTimeout(()=>dialog(t('quit'),t('manual')),160)});
}
function recover(){
 if(!game.retreat())return
 hideOverlay();travel=null;syncCount();reveal();hud();AUDIO.fx('portal')
}
function syncCount(){
 earned.clear()
 for(let i=0;i<game.count;i++)earned.add(i)
}
function storyEvent(r){
 const q=game.q,k=game.state.head,cmd=D.menu[k]
 if(lobby()&&cmd&&cmd!=='start'){menu(cmd);return}
 const ev=game.events.find(e=>['seal','trial','feed','chest','gem','enter','ending','truth'].includes(e.type))
 if(!ev){
  if(game.events.some(e=>e.type==='rune')){release();AUDIO.fx('relay');burst(game.head,tones[r.zone],20,.65)}
  if(D.saves.includes(k)&&!game.state.dead)save()
  return
 }
 const {type,i}=ev
 release();travel=null;movingHead=slide=null;AUDIO.fx(['gem','trial','enter'].includes(type)?'portal':'relay')
 if(type==='enter'){save(true);return}
 const now=performance.now()
 if(type==='ending'||type==='truth'){
  sample.firstFinish??={ms:sample.ms,steps:game.state.steps}
  if(type==='truth')sample.all={ms:sample.ms,steps:game.state.steps}
  save(true);hideOverlay();celebrate(true);startFilm('end');movie.truth=type==='truth';return
 }
 const many=type==='chest',prize=many||type==='gem'
 if(type!=='gem'&&type!=='seal')celebrate(type==='trial'||many||q.seals===15&&type==='seal')
 const duration=reduced()?400:many?1820:type==='gem'?950:type==='seal'?6750:type==='feed'?920:1790
 cinematic={type,i,r,at:now,duration};lockUntil=now+duration
 if(prize){
  const num=many?15:1
  for(let j=0;j<num;j++){
   earned.add(earned.size);flyMedal(k)
   const f=flights.at(-1)
   f.x=many?.5+(Math.sin(j*2.4)*.035):.5;f.y=boardCenter/H
   if(!reduced()){
    f.at=now+(many?285+j*29:0);f.lift=many?Math.sin(j*2.399)*.19:0;if(many){f.time=670+(j%3)*22;f.hold=172}
   }
  }
 }
 save(true)
}
function showRites(now){
 const e=cinematic,q=game.q,s=scale*CELL,age=e&&now-e.at
 if(e&&!e.chime&&age<e.duration&&age>({trial:1040}[e.type]??Infinity)){
  e.chime=true;AUDIO.fx('door')
 }
 if(e&&age>=e.duration)cinematic=null
 if(e?.type==='chest'&&age<Math.min(1820,e.duration)){
  const t=age/Math.min(1820,e.duration)
  c.save();c.globalAlpha=Math.min(1,t*9,(1-t)*9)
  const size=s*(1.35+smooth(t*6)*.94-.14*smooth((t-.22)*6))
  tileRect(c,0,0,W,H,'#100a244f')
  Relics.chest(c,W/2,boardCenter,size,smooth((t-.08)*8))
  if(t>.13)for(let i=0;i<42;i++){
   const a=i*2.4,k=((t-.13)*1.65+i*.023)%1
   flare(c,W/2+Math.cos(a)*k*size,boardCenter+Math.sin(a)*k*size*.69-size*.3,Math.sin(k*Math.PI)*7)
  }
  c.restore()
 }
 if(e?.type==='feed'&&age<e.duration){
  const u=age/e.duration
  c.save();c.globalAlpha=Math.sin(Math.PI*u)
  const p=point(e.r.end),x=W/2+s*(p.x-e.r.x-3),y=boardCenter+s*(p.y-e.r.y-3)
  flare(c,x,y,s*(.3+smooth(u)*.67),tones[e.i]);c.restore()
 }
 if(current()!==D.seal)return
 const dest=$('#mapButton').getBoundingClientRect()
 for(let i=0;i<4;i++){
  const lit=Voyage.bit(q.links,i)
  if(!lit)continue
  const dx=[-2,2,2,-2][i],dy=[-2,-2,2,2][i],x=W/2+dx*s,y=boardCenter+dy*s
  const at=e?.type==='trial'&&e.i===i?smooth(age/1420):1
  const path=[[x,y],[x+dx*s*.49,y],[x+dx*s*.49,boardCenter-s*(3.59+.07*i)],[dest.left-16-i*6,boardCenter-s*(3.59+.07*i)],[dest.left-16-i*6,dest.bottom-12-i*6],[dest.left+9,dest.bottom-12-i*6]]
  c.save();c.globalAlpha=.73
  for(let j=0;j<5;j++){
   const v=clamp(at*5-j),a=path[j],b=path[j+1],p=a.map((n,k)=>n+v*(b[k]-n))
   if(v>0){trace(c,[a,p],reliefColor(),5);trace(c,[a,p],tones[i],2)}
   if(v>0&&v<1)flare(c,...p,10)
  }
  c.restore()
 }
 if(q.phase===2&&q.links===15){
  const x=dest.left+dest.width/2,y=dest.bottom+14+4*Math.sin(now*.006)
  trace(c,[[x-9,y+8],[x,y],[x+9,y+8]],'#ffe78f',4)
 }
}
function reliefColor(){return '#201327'}
function chooseEnd(truth){
 if(truth){title();return}
 dialog(Ouroboros.title(Languages.code),t('medals')+'  '+game.count+' / 100',()=>{reveal();hud()})
 $('#ok').textContent=t('explore')
 $('#cancel').textContent=t('title')
 document.querySelector('#dialog').classList.add('epilogue')
}


function move(dir,confirmed=false){
 if(movie||busy||overlay)return false
 if(game.q.map)return mapStep(dir)
 if(pinned()||flights.length)return false
 if(movie||overlay||busy||(pocket||earned.size===D.total)&&flights.length||game.state.dead||game.state.won)return false;
 const prev=game.head,r=current(),delta=SnakeEngine.dxy[dir],ahead=game.neighbor(game.state.head,...delta);
 if(lobby()&&D.menu[ahead]==='start'&&stored&&stored.run!==runID&&!confirmed){
  release();AUDIO.fx('menu');
  dialog(Languages.t('newgame'),Languages.t('overwrite'),()=>move(dir,true));
  $('#dialog').classList.add('overwrite');
  $('#ok').textContent=Languages.t('replaceSave');
  $('#cancel').focus({preventScroll:true});
  return false
 }
 const oldLayout=r===D.core?game.positions():r.atlas?game.atlasPositions(r.atlas):null,pushed=game.at(ahead),oldTail=game.state.tail.slice();
 

 measure('move');idle=performance.now();
 if(!game.move(dir)){AUDIO.fx('bump');return false}
 if(confirmed&&!save(true,true)){
  game.undo();release();reveal();hud();return false
 }
 const h=game.head,t=performance.now(),normal=Math.abs(prev.x-h.x)+Math.abs(prev.y-h.y)===1;
 movingHead=normal?{from:prev,to:h,at:t,oldTail}:null;
 slide=pushed&&game.events.some(e=>e.type==='push')?{to:game.neighbor(game.state.head,...delta),dx:delta[0],dy:delta[1],at:t}:null;
 if(oldLayout&&game.events.some(e=>e.type==='world')&&!reduced())boxTween={pos:oldLayout,group:r.atlas,at:t};
 
 for(const e of game.events){
  if(e.type==='portal')pulse(e.at,COLOR_HEX[e.color]||'#d480ff',e.arrival?'out':'in');
  if(e.type==='dye')pulse(e.at,COLOR_HEX[e.color],'dye');
  if(e.type==='relay'&&D.atlases[e.id]){
   doorAnim[D.atlases[e.id].exit]=0
  }
 }
 const rank=['return','win','bomb','world','crumble','cut','dye','relay','portal','bean','push'];
 let fx=rank.find(kind=>game.events.some(e=>e.type===kind))||'walk';
 if(pushed?.type==='bottle'&&fx==='push')fx='glass';
 if(fx==='walk'){
  if(D.terrain[game.state.head]?.t==='door')fx='door';
  else if(r!==current())fx='seam';
  else if(!game.state.post&&game.state.shadows[D.id(h.x,h.y)])fx='shadow'
 }
 AUDIO.fx(fx);buzz(fx);
 if(r===current()&&fx!=='walk'&&fx!=='crumble')burst(h,COLOR_HEX[pushed?.color]||'#f1dfad',fx==='bomb'?18:5,.45);
 for(const e of game.events)if(e.type==='crumble'){
  falls.push({...e,...point(e.at),time:t,room:current()});if(e.victim==='head')movingHead=null;if(e.victim==='box'||e.victim==='bottle')slide=null
 }
 // Let the player see the first separation before key repeat carries them past it.
 if(!D.classicIntro&&!game.state.post&&['Z0.1','Z0.2','Z0.3'].includes(r.name)&&
    game.events.some(e=>e.type==='cut'))release();
 if(game.state.dead||D.medalSpots[game.state.head])release();
 const into=current();
 travel=null;
 if(r!==into){
  if(!reduced())travel={r,dx:delta[0],dy:delta[1],at:t};
  const id=D.id(r.x,r.y);
  if(!game.state.post&&!D.legacy&&D.milestones[id]===D.id(into.x,into.y)&&!applause.has(id)){
   applause.add(id);celebrate(false)
  }
 }
 
 reveal();storyEvent(r);hud();return true
}
function undo(){
 if(movie||performance.now()<lockUntil||flights.length)return
 if(game.q.map){if(game.undo()){AUDIO.fx('undo');hud();renderBig()}return}
 release();if(overlay||busy||(pocket||earned.size===D.total)&&flights.length||lobby()||game.state.won)return;
 measure('undo');idle=performance.now();
 const u=game.history.at(-1);if(!u||game.state.post&&!u.post||(!pocket&&u.progress?.started===false))return;
 if(game.undo()){syncCount();boxTween=null;sparks=[];morph=null;travel=null;falls=[];movingHead=slide=null;particles=[];effects=[];AUDIO.fx('undo');reveal();hud()}
}
function release(){held=null;clearTimeout(pressTimer);clearInterval(holdTimer);clearTimeout(queueTimer);holdTimer=pressTimer=queueTimer=0}
function hold(dir,source){
 if(busy||overlay||held?.dir===dir)return;
 release();held={dir,source};const token=held;
 function commit(){
  const ok=move(dir);nextInput=performance.now()+78;
  if(ok&&held===token)pressTimer=setTimeout(()=>{
   if(held!==token)return;
   holdTimer=setInterval(()=>{if(held!==token||!move(dir))release()},137)
  },195)
 }
 const delay=nextInput-performance.now();if(delay>0)queueTimer=setTimeout(commit,delay);else commit()
}

let sparks=[],morph=null;
function pulse(k,color,mode='in'){
 if(!k||reduced())return;
 const p=point(k);sparks.push({x:p.x,y:p.y,color,mode,t:performance.now()});
 if(sparks.length>14)sparks.shift()
}
function drawPulses(now,r,s){
 sparks=sparks.filter(e=>now-e.t<375);
 for(const e of sparks){
  if(e.x<r.x||e.y<r.y||e.x>=r.x+r.size||e.y>=r.y+r.size)continue;
  const f=Math.max(0,(now-e.t)/375),dye=e.mode==='dye',v=e.mode==='in'?1-f:f;
  c.save();c.translate((e.x+.5)*s,(e.y+.5)*s);c.globalAlpha=1-f*f;
  if(dye){
   c.fillStyle=e.color;c.globalAlpha=.56*(1-f);
   for(let i=-3;i<=3;i++){const h=Math.min(66,f*130+10*Math.cos(i*4));c.fillRect(9*i-4,-33,8,h)}
   c.globalAlpha=1-f
  }else{
   c.lineWidth=3;c.strokeStyle=e.color;c.shadowColor=e.color;c.shadowBlur=7;
   c.beginPath();c.arc(0,0,6+37*v,0,Math.PI*2);c.stroke();
  }
  for(let j=0;j<15;j++){
   const a=6.283*j/15+(dye?0:f*1.6),l=dye?23+31*f:9+42*v;
   c.fillStyle=j%3?e.color:'#fff0ce';c.fillRect(Math.round(l*Math.cos(a)),Math.round(l*Math.sin(a)+(dye?24*f*f-15:0)),j%3?4:3,j%3?4:3)
  }
  c.restore()
 }
}

let travel=null,flights=[],rockets=[],applause=new Set();
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function cleanStage(){cinematic=boxTween=null;bornAt=foldAt=-1e6;lockUntil=0;AUDIO.stopCelebration();sparks=[];morph=null;travel=null;rockets=[];flights=[];clearPrize();applause.clear()}
// Each volley travels around the exposed sky. Keep positions normalized so a
// window resize can redistribute shells between the sides and the top/bottom.
const shellColors=[
 ['#ff4077','#ffab79'],['#48dfff','#a0fff6'],['#bb78ff','#ff93e0'],
 ['#ffb539','#fff5a3'],['#54f5ab','#aefff3'],['#649aff','#e4bcff']
];
function celebrate(finale){
 const quiet=reduced(),start=performance.now(),seed=Math.floor(Math.random()*6);
 const waves=quiet?2:finale?8:4,interval=quiet?620:finale?510:440;
 // Match the shortened whistle to the first ascent.
 AUDIO.celebration(quiet?'gentle':finale?'goal':'room');
 // Stagger blooms within each wave.
 for(let i=0;i<waves;i++){
  const last=i===waves-1,count=quiet?2:last?(finale?10:7):finale?7:6;
  for(let j=0;j<count;j++){
   const n=i*6+j,kind=(i+j+seed)%3;
   const [color,heart]=shellColors[(seed+i*2+j*5)%6];
   const rays=[],outer=quiet?15:finale?56:42,inner=Math.ceil(outer*.52);
   const phase=Math.random()*6.28;
   for(let k=0;k<outer+inner;k++){
    const core=k>=outer;
    const a=phase+6.283185*(core?(k-outer)/inner:k/outer)+Math.random()*.028;
    const len=core?.36+.21*Math.random():kind===0?.87+.16*Math.random():
     kind===1?.74+.23*Math.cos(a*6+phase)+.13*Math.random():.55+.55*Math.random();
    rays.push({x:Math.cos(a)*len,y:Math.sin(a)*len,core,phase:Math.random()*6.28})
   }
   rockets.push({color,heart,rays,kind,quiet,finale,side:(i+j)%2,band:j===4||j===5,
    along:((i*3+Math.floor(j/2)*2+(j%2)*3)%7+.5)/7,
    depth:.27+((n*7+seed)%11)*.045,
    size:(j===0||last?1:.67+Math.random()*.24)*(finale?1.14:1),
    rise:i===0?850:355,t:start+(quiet?0:850)+i*interval+j*(last?41:69),life:quiet?1050:(finale?1850:1480)*(j===0||last?1:.84),
    sound:j===0,drift:Math.random()-.5})
  }
 }
}
function fireworks(now){
 if(!rockets.length)return;
 rockets=rockets.filter(q=>now<q.t+q.life);
 const half=3.5*scale*CELL,sideGap=W/2-half,top=boardCenter-half,bottom=H-boardCenter-half;
 const unit=Math.min(W,H),dot=Math.max(1.5,Math.min(3.6,unit/285));
 c.save();c.globalCompositeOperation='lighter';
 for(const q of rockets){
  const age=now-q.t,t=age/q.life;
  if(age<(q.quiet?0:-q.rise))continue;
  // Wide windows have tall side strips, portrait screens have large caps.
  const band=sideGap<unit*.12||q.band;
  const gap=band?(q.side?bottom:top):sideGap;
  const across=band?W:H;
  const along=across*(band&&sideGap>=unit*.12?.24+.52*q.along:.045+.91*q.along);
  const cx=band?along:q.side?W-gap*q.depth:gap*q.depth;
  const cy=band?q.side?H-gap*q.depth:gap*q.depth:along;
  const radius=Math.max(36,Math.min(unit*.267,gap*.55+unit*.106))*q.size;
  if(age<0){
   // A short, tapering comet gives each flower a separate ignition point.
   const u=-age/q.rise;
   for(let j=0;j<13;j++){
    const v=u+j*.022;
    c.globalAlpha=(1-j/13)*Math.min(1,(1-u)*6)*.88;
    c.fillStyle=j===0?'#fffbe4':q.heart;
    c.fillRect(cx+v*radius*q.drift*.42,cy+v*(.48+v*.54)*radius,dot,dot*1.65)
   }
   continue
  }
  if(!q.sent){q.sent=true;if(q.sound&&age<240){buzz('firework')}}
  const fade=(1-t)**.94*(q.quiet?.38:1);
  const glow=radius*(.38+.8*t),g=c.createRadialGradient(cx,cy,0,cx,cy,glow);
  g.addColorStop(0,q.heart);g.addColorStop(.25,q.color);g.addColorStop(1,q.color+'00');
  c.fillStyle=g;c.globalAlpha=fade*(.18+.36*Math.max(0,1-t*6));
  c.fillRect(cx-glow,cy-glow,glow*2,glow*2);
  const fall=q.kind===2?.82:.54;
  const tails=q.quiet?1:6;
  for(let j=tails-1;j>=0;j--){
   const u=t-j*.019;if(u<0)continue;
   const r=radius*(1-(1-u)**3.6),y=cy+radius*fall*u*u;
   const sz=dot*(j===0?1.68:1.14)*(1-.43*t)*(1-j*.087);
   const alpha=fade*(j===0?1:.76-j*.115);
   c.fillStyle=q.color;c.globalAlpha=alpha;
   let core=false;
   for(const a of q.rays){
    if(!core&&a.core){core=true;c.fillStyle=q.heart}
    if(t>.33&&j===0)c.globalAlpha=Math.min(1,alpha*(.82+.35*Math.sin(a.phase+t*32)));
    const x=Math.round(cx+r*a.x),py=Math.round(y+r*a.y);
    c.fillRect(x,py,sz,sz);
    if(!q.quiet&&j===0&&a.phase<.82&&t>.1&&t<.66){
     c.fillRect(x-sz,py+sz*.3,sz*3,sz*.4);
     c.fillRect(x+sz*.3,py-sz,sz*.4,sz*3)
    }
   }
  }
 }
 c.restore()
}
const prizeLayer=$('#prizeLayer'),digit=$('#collected');
function showCount(){
 digit.textContent=earned.size-flights.filter(q=>!q.landed).length;
 $('#quota').textContent='/'+D.total
}
function clearPrize(){
 digit.style.color='';
 prizeLayer.hidden=true;
 prizeLayer.width=prizeLayer.height=1
}
function flyMedal(k,done){
 clearTimeout(notice);$('#toast').hidden=true;
 const p=point(k),r=current(),quiet=reduced();
 flights.push({x:(W/2+(p.x-r.x-3)*scale*CELL)/W,y:(boardCenter+(p.y-r.y-3)*scale*CELL)/H,
  at:performance.now(),time:quiet?320:810,hold:quiet?130:300,quiet,done})
}
// Last child of the HUD, composited after the counter in both the CRT and flat views.
function medalsInFlight(now){
 if(!flights.length)return;
 const finished=[];
 let hit=null;
 for(const q of flights){
  const age=now-q.at-q.time;
  if(age<0)continue;
  if(!q.landed){q.landed=true;showCount();if(flights.length===1||flights.indexOf(q)%5===0){AUDIO.fx('medal');buzz('medal')}}
  if(age>=q.hold)finished.push(q);else hit=q
 }
 const b=digit.getBoundingClientRect(),tx=b.left+b.width/2,ty=b.top+b.height/2;
 if(prizeLayer.width!==layer.width||prizeLayer.height!==layer.height){
  prizeLayer.width=layer.width;prizeLayer.height=layer.height
 }
 prizeLayer.hidden=false;
 const g=prizeLayer.getContext('2d');
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 digit.style.color=hit?'transparent':'';
 for(const q of flights){
  if(q.landed)continue;
  if(q.at>now)continue;
  const u=Math.max(0,(now-q.at)/q.time),x0=q.x*W,y0=q.y*H;
  const pos=v=>{
   const t=v*v*(3-2*v),lift=q.quiet?0:Math.min(90,H*.12,Math.max(0,(y0-ty)*.23));
   return [x0+(tx-x0)*t+(q.lift||0)*W*Math.sin(v*Math.PI),y0+(ty-y0)*t-Math.sin(t*Math.PI)*lift]
  };
  const [x,y]=pos(u),shrink=Math.min(1,(1-u)*5);
  g.save();
  if(!q.quiet)for(let j=0;j<38;j++){
   const f=j/38;if(u<f*.32)break;
   const [px,py]=pos(u-f*.32*shrink),a=16*f*shrink;
   g.fillStyle=j%2?'#ffc246':'#fff3be';g.globalAlpha=(1-f)*shrink;
   g.fillRect(px+Math.sin(j*51)*a,py+Math.cos(j*37)*a,5-3*f,5-3*f)
  }
  const size=Math.min(90,scale*CELL*1.35)*(1-u*.42)*(.12+.88*shrink);
  g.globalAlpha=1;g.shadowColor='#ffc637';g.shadowBlur=11*dpr;
  medal(g,x,y+size*.075,size);g.restore()
 }
 if(hit){
  const v=Math.max(0,(now-hit.at-hit.time)/hit.hold),style=getComputedStyle(digit);
  const px=parseFloat(style.fontSize),pop=hit.quiet?0:Math.sin(Math.PI*Math.sqrt(v))*(1-v);
  g.save();g.translate(tx,ty);
  if(!hit.quiet){
   for(let j=0;j<12;j++){
    const theta=(j+.5)*Math.PI/6,rad=px*(.31+Math.sqrt(v)*(j%2?.78:.54));
    const x=rad*Math.cos(theta),y=rad*Math.sin(theta),s=Math.max(1,px*.12)*(1-v);
    g.globalAlpha=1-v*v;g.fillStyle=j%2?'#ffbd27':'#fff5bc';
    g.fillRect(x-s*1.5,y-s/2,s*3,s);g.fillRect(x-s/2,y-s*1.5,s,s*3)
   }
  }
  g.globalAlpha=1;g.scale(1+.24*pop,1+.52*pop);g.textAlign='center';g.textBaseline='middle';
  g.font=style.fontSize+' '+style.fontFamily;
  g.lineWidth=Math.max(1,px*.09);g.strokeStyle='#43200a';
  if(v<.68){g.shadowColor='#ffbd31';g.shadowBlur=9*dpr*(1-v);g.strokeText(digit.textContent,0,px*.03)}
  g.fillStyle=v<.68?'#ffe688':'#141b41';g.fillText(digit.textContent,0,px*.03);g.restore()
 }
 for(const q of finished){flights.splice(flights.indexOf(q),1);if(earned.size!==D.total)q.done?.()}
 if(!flights.length){
  clearPrize();

 }
}
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const stars=Array.from({length:176},(_,i)=>({x:noise(i*3+1),y:noise(i*3+2),r:noise(i*3+3),b:noise(i+751)}));
let boardCenter=0;
function resize(){
 travel=null;
 W=Math.max(1,innerWidth);H=Math.max(1,innerHeight);
 dpr=displayDPR();
 const renderScale=viewportH()?renderHeight(viewportH(),W/H)/H:dpr;
 layer.width=Math.round(W*dpr);layer.height=Math.round(H*dpr);
 canvas.width=Math.max(1,Math.round(W*renderScale));canvas.height=Math.max(1,Math.round(H*renderScale));
 if(overlay==='pause')paintSettings();
 const touch=matchMedia('(pointer:coarse)').matches;
 const side=touch&&H<510&&W>H*1.5;
 const top=Math.ceil(H*.05)+(H<510?44:W<700?53:65);
 const bottom=side?14:touch?Math.ceil(H*.055)+112:Math.max(25,H*.065);
 boardCenter=(top+H-bottom)/2;
 const tile=Math.max(8,Math.floor(Math.min((W-(side?Math.min(380,W*.47):30))/7,(H-top-bottom)/7,Math.max(84,Math.min(W,H)/8.9))));
 scale=tile/CELL;wordmark();camReady=false;if(started){reveal();renderMini();if(overlay==='map'||game.q.map||document.body.classList.contains('folding'))renderBig()}
}
function burst(p,col,n,range){const now=performance.now();for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=range*(.3+Math.random()*.7);particles.push({x:p.x+.5,y:p.y+.5,vx:Math.cos(a)*r,vy:Math.sin(a)*r,col,t:now,dur:250+Math.random()*260,s:2+Math.random()*4})}}
function details(r,t){
 const shot=cinematic,ms=shot&&t-shot.at
 const cue=shot&&ms<shot.duration&&!reduced()?{type:shot.type,i:shot.i,f:ms/5450,u:smooth(shot.type==='seal'?(ms-3270)/500:(ms-530)/660)}:null
 Relics.fixtures(c,r,D,game,t,cue)
 const s=CELL,S=game.state;
 for(let j=0;j<7;j++)for(let i=0;i<7;i++){
  const k=K(r.x+i,r.y+j),x=(r.x+i)*s,y=(r.y+j)*s;
  if(lobby()&&D.menu[k])menuTile(c,x,y,s,D.menu[k],!!stored);
  if(D.saves.includes(k)&&k!==D.axis)glowPad(c,x,y,s,t);
  if(D.medalSpots[k]&&!earned.has(D.medalSpots[k]))medal(c,x+40,y+40+Math.sin(t*.003)*3,80);
  if(S.post&&D.arcs[k]&&!earned.has(D.rooms[D.arcs[k]].name))rainbow(c,x,y,s,t);
  if(S.post&&D.after[k]&&!earned.has(D.after[k].name)){
    drawTarget(c,x,y,s,D.after[k].color);medal(c,x+40,y+40,40)
  }
 }
}
function sky(t){
 if(reduced())return;
 for(const [period,span,seed,fire] of [[13100,1030,9,false],[39700,1460,23,true],[21000,930,4,false]]){
  const time=t+seed*547,f=(time%period)/span;
  if(f>1)continue;
  const q=noise(Math.floor(time/period)+seed),x=W*(.06+.9*q)-f*W*.28,y=H*(.05+.54*noise(q*67))+f*H*.29;
  c.save();c.globalAlpha=Math.sin(f*Math.PI)*(fire?.6:.42);
  const len=Math.min(115,Math.min(W,H)*.16),norm=Math.hypot(W*.28,H*.29),tx=x+len*W*.28/norm,ty=y-len*H*.29/norm;
  const g=c.createLinearGradient(x,y,tx,ty);g.addColorStop(0,fire?'#ffd2a1':'#c6e8ff');g.addColorStop(1,'transparent');c.strokeStyle=g;c.lineWidth=fire?2.1:1;c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();
  c.shadowBlur=fire?15:6;c.shadowColor=c.fillStyle=fire?'#ff9545':'#bce2ff';c.fillRect(x-1,y-1,fire?4:2,fire?4:2);c.restore()
 }
}

// Low-resolution lettering sits in the same optical pass as the board.
const lettering={
 S:[15,16,16,14,1,1,30],N:[17,25,25,21,19,19,17],A:[14,17,17,31,17,17,17],
 K:[17,18,20,24,20,18,17],E:[31,16,16,30,16,16,31],B:[30,17,17,30,17,17,30],
 O:[14,17,17,17,17,17,14],X:[17,17,10,4,10,17,17],T:[31,4,4,4,4,4,4],H:[17,17,17,31,17,17,17]
};
function wordmark(){
 const logo=$('#logo'),g=logo.getContext('2d');
 g.clearRect(0,0,388,52);
 function print(word,x,y,u,top,bottom,base){
  for(const ch of word){
   for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(lettering[ch][j]&(16>>k)){
    const left=x+k*u,h=y+j*u;
    g.fillStyle=base;g.fillRect(left+1,h+u,u+1,u+2)
   }
   x+=7*u
  }
  x-=word.length*7*u;
  for(const ch of word){
   for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(lettering[ch][j]&(16>>k)){
    const left=x+k*u,h=y+j*u;
    g.fillStyle=j<4?top:bottom;g.fillRect(left,h,u+1,u);
    if(!j||!(lettering[ch][j-1]&(16>>k))){g.fillStyle='#fff8cf';g.fillRect(left,h,u+1,1)}
   }
   x+=7*u
  }
 }
 print('SNAKE',28,5,5,'#fffce3','#ffe2af','#9c4849');
 print('THE',202,19,2,'#ffe496','#ffc362','#753341');
 print('BOX',252,5,5,'#ff9266','#ff5f52','#8c283e');
 for(const x of [10,374]){g.fillStyle='#ffcd74';g.fillRect(x-1,17,3,14);g.fillRect(x-5,22,11,4);g.fillStyle='#fffad9';g.fillRect(x-1,22,3,4)}
 const space=boardCenter-3.5*scale*CELL;
 const width=Math.min(W*.85,635,Math.max(108,(space-17)*5.5),H*.78);
 logo.style.width=width+'px';logo.style.top=Math.max(3,(space-width*52/388)*.57)+'px'
}
// The painted strip is in sky coordinates. Never render it into the tile layer.
let farBank
function horizon(t){
 const r=current(),q=game.q
 if(lobby()||!r||q.map)return
 const z=r===D.core||r===D.seal?4:r.zone
 if(z==null)return
 const w=Math.ceil(W/H*240),margin=Math.min(78,Math.floor((w-187)/2))
 if(margin<24)return
 const mask=z===4?(r===D.core?q.chests&q.feeds:q.seals):0,id=[w,z,mask].join('/')
 if(!farBank||farBank.id!==id){
  const cv=document.createElement('canvas');cv.width=w;cv.height=240
  const b=cv.getContext('2d'),lamps=[]
  const ink='#0a0819',night='#100e23'
  const fill=(x,y,u,v,col)=>{b.fillStyle=col;b.fillRect(Math.round(x),Math.round(y),Math.round(u),Math.round(v))}
  function line(x,y,u,v,col){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))))
   for(let j=0;j<=n;j++)fill(x+(u-x)*j/n,y+(v-y)*j/n,1,1,col)
  }
  function disc(x,y,r,col){
   for(let i=-r;i<=r;i++){let h=Math.round(Math.sqrt(r*r-i*i));fill(x-h,y+i,1+h*2,1,col)}
  }
  function lamp(x,y){lamps.push([Math.round(x),Math.round(y)]);fill(x,y,1,2,'#b16b50')}
  const x=Math.floor(margin*.53),y=[72,78,67,77,79][z]
  const [pearl,belt,rock,dust]=[
   ['#f6ba76','#a95857','#44263b','#2b1936'],
   ['#9cdce2','#4787aa','#254766','#152444'],
   ['#dfbbeb','#905b9d','#503461','#26193e'],
   ['#efb260','#b7633e','#55303a','#261928'],
   ['#c7deb1','#628e91','#315056','#162739']
  ][z]
  if(z===4){
   // A pair of broken astrolabes. Each recovered quarter relights a separate arc.
   for(let i=0;i<4;i++){
    const px=i<2?x:w-x,py=i<2?89:147
    for(let j=3;j<85;j++){
     const a=(90*i+j)*Math.PI/180,lit=(mask>>i)&1
     for(const d of [19,23,24,28]){
      if(d===28&&j%7>1||d===19&&j>63)continue
      fill(px+Math.cos(a)*d,py+Math.sin(a)*d,1,1,lit?(d===23?pearl:belt):rock)
     }
    }
    if(i%2===0){disc(px,py,6,rock);disc(px-2,py-2,3,belt);line(px-16,py+7,px+16,py-7,belt)}
   }
  }else{
   const rad=Math.min(17,Math.floor(margin*.29))
   disc(x,y,rad,pearl)
   if(z===2)disc(x+5,y-5,rad,'#1c1335')
   else{
    disc(x+1,y+2,rad-1,belt)
    if(z===0)disc(x+4,y+4,rad-2,rock)
    if(z===3){
     for(let i=-11;i<=8;i+=5)fill(x-7,y+i,17,2,'#cf7a49')
     line(x-26,y+11,x+26,y-11,pearl);line(x-19,y+10,x+27,y-10,rock)
    }
   }
   for(const [a,h,u] of [[-37,5,29],[-23,4,10],[-10,13,30],[2,12,12],[19,13,9],[-28,18,32]]){
    fill(x+a,y+h,u,1,dust)
   }
  }
  function turret(p,h,a,spire){
   fill(p-a,h,2*a+1,240-h,night);fill(p-a,h,2,240-h,dust)
   fill(p-a-1,h,2*a+3,2,rock)
   if(spire){
    for(let k=1;k<=a*3+2;k++){
     let d=a+1-Math.ceil(k/3)
     fill(p-d,h-k,d*2+1,1,night);if(d>0)fill(p-d,h-k,1,1,rock)
    }
    const v=h-a*3-2
    fill(p,v-9,1,10,dust);fill(p+1,v-9,6,3,rock);fill(p+6,v-8,4,2,rock)
   }else for(let k=-a;k<=a;k+=4)fill(p+k,h-3,2,3,night)
   lamp(p-1,h+6);if(a>5)lamp(p+2,h+6)
  }
  for(let side=0;side<2;side++){
   const px=side?w-1:0,dir=side?-1:1
   const bank=(d,h,u,v,col)=>fill(side?w-u-d:d,h,u,v,col)
   for(let i=0;i<=margin+16;i++){
    const a=i+(side?9:0)
    let v=180+Math.floor(i*.69+Math.cos(a/6)*5+Math.sin(a/13)*11)
    if(z===1) v=Math.min(v,174+Math.floor(i*.33))
    if(v<240)bank(i,v,1,240-v,dust)
    if(v<221)bank(i,v+19,1,221-v,night)
   }
   if(z===0||z===4){
    turret(px+dir*8,side?133:166,5,false)
    if(side)turret(px+dir*23,164,4,false)
    const h=side?181:197
    for(let k=0;k<Math.ceil(w/2-83);k+=23){
     bank(k,h,23,4,rock);bank(k,h+1,23,1,dust)
     bank(k,h+4,5,240-h,night);bank(k,h+4,1,240-h,rock)
     for(let j=0;j<9;j++){
      const n=14-Math.round(Math.sqrt(81-(9-j)**2))
      for(let p of [k+j+5,k+22-j]){bank(p,h+4,1,n,night);bank(p,h+4+n,1,1,rock)}
     }
     bank(k,h-2,3,2,dust)
     if(k===23)lamp(px+dir*k,h-3)
    }
   }
   if(z===1){
    for(const [k,h,a] of [[52,166,17],[4,136,31],[27,side?91:151,23],[-4,168,18]]){
     for(let j=0;j<202-h;j++){
      const d=Math.floor(j*a/(202-h)),s=Math.floor(j*.09)+Math.floor(j/19)%2
      bank(k-d,h+j,d*2+1,1,j<13?belt:dust)
      bank(k-d,h+j,d+s+1,1,j<18?pearl:j<33?belt:rock)
      if(j>27)bank(k-s,h+j,s,1,dust)
     }
    }
    bank(0,202,w/2-86,38,night)
    for(const [i,h,u] of [[3,202,33],[16,204,28],[5,207,11],[13,210,6],[23,213,13],[6,222,9]])bank(i,h,u,1,rock)
   }
   if(z===2){
    for(const [i,h,a] of [[37,191,4],[26,161,6],[9,123,8],[18,185,5],[1,173,5]])turret(px+dir*i,h+(side?-18:12),a,true)
   }
   if(z===3){
    const h=side?98:144
    for(let j=0;j<Math.ceil((207-h)/14);j++){
     const v=h+14*j
     line(px+dir*8,v,px+dir*17,v+14,rock);line(px+dir*17,v,px+dir*8,v+14,rock)
    }
    for(let p of [7,17])bank(p,h,2,240-h,night)
    bank(0,h,margin*.76,4,night);bank(0,h,margin*.76,1,rock)
    line(px,h-1,px+dir*11,h-22,rock);line(px+dir*11,h-22,px+dir*margin*.73,h,rock)
    const d=Math.floor(margin*.61)
    bank(d,h+4,1,24,dust);bank(d-3,h+27,7,7,night);bank(d-2,h+28,5,4,belt)
    lamp(px+dir*d,h+29)
   }
   for(const [a,h,u] of [[0,207,12],[10,211,10],[18,222,16],[34,230,19],[50,236,32]])bank(a,h+side*4,u,40,ink)
  }
  farBank={cv,id,lamps}
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(farBank.cv,0,0,W,H)
 if(!reduced())for(const [x,y] of farBank.lamps){
  c.globalAlpha=Math.max(0,Math.sin(t*.0014+x+y))*.58;c.fillStyle='#ffdc95'
  c.fillRect(Math.round(x*W/w),Math.round(y*H/240),Math.ceil(W/w),Math.ceil(H/240))
 }
 c.restore()
}

const skyHues=['#35205c','#4a2173','#0b534d','#153a76','#6a233a','#61344a'];
let haze;
function background(t){
 const z=pocket?1:province(D,current());
 if(!haze||haze.z!==z||haze.w!==W||haze.h!==H){
  const cv=document.createElement('canvas');cv.width=Math.ceil(W/3);cv.height=Math.ceil(H/3);
  const f=cv.getContext('2d'),w=cv.width,h=cv.height;
  f.fillStyle='#060515';f.fillRect(0,0,w,h);
  for(const [x,y,r,col] of [[.48,.18,.75,skyHues[z]+'a1'],[.21,.75,.34,'#351d543f'],[.84,.4,.31,'#36297254']]){
   const g=f.createRadialGradient(w*x,h*y,0,w*x,h*y,r*Math.max(w,h));g.addColorStop(0,col);g.addColorStop(1,'#05041300');f.fillStyle=g;f.fillRect(0,0,w,h)
  }
  for(let i=1;i<176;i++){
   const x=noise(i*31)*w,y=(.84-x/w*.7+Math.sin(x/w*6)*.135+(noise(i*19)+noise(i*23)-1)*.29)*h;
   f.fillStyle=i%5?'#ccbeff26':'#fff1bc45';f.fillRect(x,y,.52,.52)
  }
  haze={z,w:W,h:H,cv}
 }
 c.drawImage(haze.cv,0,0,W,H);
 const still=reduced();let j=0;
 for(const s of stars){
  const x=Math.floor(((s.x*W-cam.x*1.25)%W+W)%W),y=Math.floor(((s.y*H-cam.y*1.1)%H+H)%H);
  const shimmer=still?.42:.5+.5*Math.sin(t*(.0009+s.r*.0005)+s.x*41);
  c.globalAlpha=.17+s.b*.44+shimmer*.3;
  c.fillStyle=['#eadcff','#b9ceff','#fff4cb','#aca5fc'][j++%4];
  const r=s.r>.89?2:1;c.fillRect(x,y,r,r);
  if(s.r>.955){
   const arm=Math.round(1+shimmer*2.8);
   c.globalAlpha=.24+shimmer*.33;c.fillRect(x-arm,y,arm*2+1,1);c.fillRect(x,y-arm,1,arm*2+1);
   c.globalAlpha=.08+shimmer*.09;c.fillRect(x-2,y-2,5,5)
  }
 }
 c.globalAlpha=1;horizon(t)
}
function drawWire(w){
 const a=w.source?game.match(w.source):game.active[w.id];c.save();c.lineWidth=a?3.2:2.3;c.lineJoin='round';c.lineCap='round';
 const stroke=(color,wid)=>{c.strokeStyle=color;c.lineWidth=wid;c.beginPath();for(let i=0;i<w.points.length;i++){const [x,y]=w.points[i],xx=(x+.5)*CELL,yy=(y+.5)*CELL;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.stroke()};
 // A restrained engraved bronze trace, rendered underneath objects. It is
 // not a UI badge or a new world block; the original shutter changes itself.
 stroke('rgba(10,8,7,.7)',5.3);stroke(a?'rgba(248,203,106,.78)':'rgba(151,121,77,.49)',a?2.7:1.6);c.restore();
}
function signalDoor(x,y,k,terr,now){
 const remote=D.atlases[terr.circuit]?.anchor,open=game.open(k),v=doorAnim[k]??(open?1:0);doorAnim[k]=v+((open?1:0)-v)*.19;if(Math.abs(doorAnim[k]-(open?1:0))<.015)doorAnim[k]=open?1:0;
 c.save();c.beginPath();c.rect(x*CELL,y*CELL,CELL,CELL);c.clip();drawDoor(c,x*CELL,y*CELL,CELL,terr.n??'',doorAnim[k]);
 if(remote){
  const a=doorAnim[k],u=x*CELL,v=y*CELL;
  if(a>.04){
   c.globalAlpha=a;drawFloor(c,u,v,CELL,x,y,walls);c.globalAlpha=1;
  }
  for(let edge of [3,69]){
   c.fillStyle='#2b1922';c.fillRect(u+2,v+edge,CELL-4,8);
   c.fillStyle=open?'#8dffc6':'#d49a46';c.fillRect(u+6,v+edge+2,CELL-12,3)
  }
 }
 c.restore();
 if(terr.circuit){
  if(!game.exitLength(k)&&game.active[terr.circuit]){
   c.save();c.fillStyle='#261c29';c.fillRect(x*CELL+28,y*CELL+8,24,21)
   c.fillStyle='#ffd18d';c.fillRect(x*CELL+38,y*CELL+11,5,15);c.fillRect(x*CELL+34,y*CELL+14,5,4)
   c.restore()
  }
  const pts=D.circuits[terr.circuit],colors=pts.map(q=>D.terrain[q].color),n=colors.length,cx=(x+.5)*CELL,cy=(y+.5)*CELL;
  const size=remote?13:n>3?7:10, gap=size+3;let offset=(n-1)*gap/2;
  c.save();for(let i=0;i<n;i++){const ok=game.match(pts[i])&&(!remote||game.wired(terr.circuit,pts[i])),px=cx-offset+i*gap,py=cy-size/2-(remote?doorAnim[k]*29:0);let col=COLOR_HEX[colors[i]]||'#fff';
   c.fillStyle=ok?col:shade(col,-.43);rRect(c,px-size/2,py,size,size,1.5);c.fill();c.strokeStyle='#090807';c.lineWidth=1;rRect(c,px-size/2,py,size,size,1.5);c.stroke();
   if(ok){c.fillStyle='rgba(255,255,255,.56)';c.fillRect(px-size/2+1,py+1,size-2,1);}
  }c.restore();
 }
}
// At the first self-push, echo the moving tile on its empty matching plate.
// Only when the player has formed the bend, never on subsequent puzzles.
function firstPushEcho(r,rest){
 if(rest<850||r.name!=='Z0.1'||D.classicIntro||game.state.post||game.len!==4)return;
 const {head,tail,colors}=game.state,goal=D.circuits[r.name][0];
 if(colors[2]!=='green'||game.at(goal)||head!==K(r.x+2,r.y+4)||tail[2]!==K(r.x+3,r.y+4))return;
 const t=((rest-850)%2100)/2100,quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!quiet&&t>.72)return;
 const f=quiet?1:Math.min(1,t/.47),{x,y}=point(goal);
 c.save();c.globalAlpha=quiet?.27:Math.sin(t/.72*Math.PI)*.42;
 drawBox(c,(x-(1-f)*(1-f))*CELL,y*CELL,CELL,'green');c.restore()
}
// The lock shot follows the actual return alley. The character never moves.
function lockShot(e,now,L){
 const age=now-e.at,hold=clamp((age-2830)/1300)
 const f=clamp((age-1300*hold)/5450),z=e.i,camScale=scale,home=D.districts[z].home
 const a=smooth((f-.018)/.138),b=smooth((f-.29)/.141)
 const back=smooth((f-.61)/.14),land=smooth((f-.84)/.16)
 const ride=smooth((f-.096)/.27)-smooth((f-.674)/.236)
 const strike=f-.485,shake=strike>0?Math.exp(-strike*37)*.009*L:0
 const width=L*(1-.875*a+2.39*b-2.39*back+.875*land)
 const route=[e.r,D.districts[z].ring[1],D.districts[z].ring[0],...home,D.arches[z],D.crossroads[z],D.seal]
 const p=ride*(route.length-1),i=Math.min(route.length-2,Math.floor(p)),next=route[i+1],t=p-i
 const center=k=>(route[i][k]*(1-t)+next[k]*t)/7
 const pan=smooth(hold*2.9)-smooth((hold-.69)*3.23)
 const aim=[[3,0],[0,3],[-3,0],[-2,-2]][z]
 const midX=center('x')+aim[0]*pan/7,midY=center('y')+aim[1]*pan/7
 const X=r=>width*(r.x/7-midX),Y=r=>width*(r.y/7-midY)
 const halo=smooth((f-.04)/.09)*(1-smooth((f-.89)/.1))
 const opening=game.q.seals===15
 c.save();c.translate(W/2+Math.sin(232*f)*shake,boardCenter+Math.cos(327*f)*shake)
 c.rotate(.026*halo*Math.sin(f*13));c.translate(-W/2,-boardCenter)
 scale=width/(7*CELL)
 if(halo>0&&width<L*.78){
  c.save();c.globalAlpha=halo*.86*(1-smooth((width/L-.46)/.32))
  const rooms=[...D.roads,...D.sections.flat(),...D.districts.flatMap(a=>a.home)]
  for(const r of rooms){
   if(r.act!=='Z'||r===e.r||r.zone!==z&&!r.spoke&&!r.name.startsWith('arch'))continue
   const x=W/2+X(r),y=boardCenter+Y(r),w=width*.958
   if(x< -w||x>W+w||y< -w||y>H+w)continue
   tileRect(c,x-w/2,y-w/2,w,w,'#372e43')
   roomStamp(c,game,D,r,x-w*.48,y-w*.48,w*.96)
  }
  c.restore()
 }
 for(const r of [D.seal,e.r]){
  if(Math.abs(X(r))<W/2+width&&Math.abs(Y(r))<H/2+width)paintRoom(r,X(r),Y(r),now,0)
 }
 if(halo>.3&&width<L*.38){
  const pulse=f<.5?p:Math.min(route.length-1,p-1+.72)
  for(let j=0;j<route.length-1;j++){
   const r=route[j],u=route[j+1],at=clamp(pulse-j)
   if(!at)continue
   const x=W/2+X(r),y=boardCenter+Y(r)
   const end=[x+(X(u)-X(r))*at,y+(Y(u)-Y(r))*at]
   trace(c,[[x,y],end],'#221527',5);trace(c,[[x,y],end],tones[z],2)
   if(at<1)flare(c,...end,9,'#fff5bf')
  }
 }
 if(age>=3490&&!e.chime){e.chime=true;AUDIO.fx('door')}
 if(strike>=0&&!e.broken){
  e.broken=true;celebrate(opening);AUDIO.fracture(opening);buzz('firework')
 }
 if(strike>-.055&&strike<.23){
  const x=W/2+X(D.seal),y=boardCenter+Y(D.seal)
  c.save();c.translate(x,y);c.scale(scale,scale)
  const dx=[-32,32,32,-32][z],dy=z<2?-6:23
  if(strike<0){
   const a=smooth(1+strike/.055)
   c.globalAlpha=a;flare(c,dx,dy,12+23*a)
   trace(c,[[dx-12,dy-6],[dx,dy-1],[dx-4,dy+2],[dx+14,dy+9]],'#fff8da',2)
  }else{
   const dt=(age-.485*5450)/1000
   const flash=Math.max(0,1-dt/.29)
   c.globalAlpha=flash*.79
   const g=c.createRadialGradient(dx,dy,1,dx,dy,76)
   g.addColorStop(0,'#fffce3');g.addColorStop(1,'#ffbc4200')
   tileRect(c,dx-80,dy-80,160,160,g)
   for(let j=0;j<(opening?106:41);j++){
    const angle=j*2.399,speed=32+noise(j+9)*122
    const life=.46+noise(j+23)*.73
    if(dt>life)continue
    const ox=opening?(noise(j)*84-42):dx+(noise(j)*24-12)
    const oy=opening?(noise(20+j)*76-38):dy+(noise(45+j)*21-10)
    c.save();c.globalAlpha=1-smooth((dt/life-.53)/.47)
    c.translate(ox+Math.cos(angle)*speed*dt,oy+(Math.sin(angle)*speed-39)*dt+149*dt*dt)
    c.rotate(angle+dt*(j%13-6));const w=1+noise(79+j)*(opening?9:6)
    tileRect(c,-w/2,-w*.4,w,w*.8,[tones[z],'#824131','#e48d43','#fff2ac'][j%4])
    tileRect(c,-w/2,-w*.4,w,1,'#fff4bf')
    c.restore()
   }
  }
  c.restore()
 }
 c.restore();scale=camScale
}
function roomLight(r,now){
 const x=r.x*CELL,y=r.y*CELL,u=r.size*CELL
 const light=c.createLinearGradient(x,y,x+u*.6,y+u)
 light.addColorStop(0,['#ffb06813','#85e9ff16','#c897ff17','#ffc06115'][r.zone]||'#ffedbb0d')
 light.addColorStop(.52,'#1a112000');light.addColorStop(1,'#090b2c2b')
 tileRect(c,x,y,u,u,light)
 for(let i=0;i<r.size;i++)for(let j=0;j<r.size;j++){
  const a=r.x+i,b=r.y+j,k=K(a,b)
  if(!floor.has(k))continue
  if(walls.has(K(a,b-1)))tileRect(c,a*CELL,b*CELL,CELL,9,'#130f2646')
  if(walls.has(K(a-1,b)))tileRect(c,a*CELL,b*CELL,5,CELL,'#130e212b')
  const o=game.state.objects[k]
  if(o?.o==='portal'||o?.o==='bean'||D.saves.includes(k)){
   const g=c.createRadialGradient(a*CELL+40,b*CELL+40,4,a*CELL+40,b*CELL+40,70)
   g.addColorStop(0,o?.o==='portal'?'#ce7aff38':o?'#ffb34924':'#67f6d936');g.addColorStop(1,'#15072100')
   tileRect(c,a*CELL-30,b*CELL-30,140,140,g)
  }
 }
}
function glint(o,x,y,k,now){
 if(reduced())return
 const u=((now+noise(x*17+y*3)*8800)%8900)/810
 if(u>=1)return
 const bottle=o.o==='paintbottle',world=!!o.world
 const X=x+(bottle?25:5),Y=y+(bottle?25:6),w=bottle?30:70
 c.save();c.beginPath();c.rect(X,Y,w,bottle?32:world?9:22);c.clip()
 c.globalAlpha=.25*Math.sin(u*Math.PI)
 const pos=X-14+(w+38)*u
 trace(c,[[pos,Y],[pos-13,Y+27]],'#fff9dc',8)
 trace(c,[[pos+8,Y],[pos-5,Y+27]],'#fffbe7',2)
 c.restore()
}
function scoreRoom(){
 const q=game.q,r=current()
 if(lobby())return 'title'
 if(q.map)return 'fold'
 if(r.trial||r.spire)return 'trial'
 if(r.secret)return 'rift'
 if(q.normal)return 'return/'+(r.zone??0)
 if(q.phase===4)return r===D.core?'axis':'axis/'+r.zone
 if(r===D.seal||r.spoke||r.name.startsWith('arch'))return q.phase===2?'trial':'seal'
 return ['brick','ice','shade','forge'][r.zone]||'seal'
}


function renderWorld(now,dt,rest=0){
 const standard=scale
 scale*=7/current().size
 const scene=current(),L=scene.size*CELL*scale;
 cam.x=scene.x+3.5;cam.y=scene.y+3.5;
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);background(now);sky(now);
 if(typeof fireworks==='function')fireworks(now);
 c.save()
 if(cinematic?.type==='seal'&&now-cinematic.at<cinematic.duration&&!reduced()){
  lockShot(cinematic,now,L);c.restore();scale=standard;return
 }
 const q=typeof travel==='undefined'?null:travel;
 if(q&&now-q.at<225){
  const u=Math.max(0,(now-q.at)/225),k=u*u*(3-2*u);
  c.save();c.beginPath();c.rect(W/2-L/2,boardCenter-L/2,L,L);c.clip();
  const base=scale;scale*=scene.size/q.r.size;paintRoom(q.r,-q.dx*L*k,-q.dy*L*k,now,rest);scale=base
  paintRoom(scene,q.dx*L*(1-k),q.dy*L*(1-k),now,rest);c.restore()
 }else paintRoom(scene,0,0,now,rest)
 c.restore();showRites(now);scale=standard
}
function paintRoom(r,dx,dy,now,rest){
 const h=game.head,x0=r.x,y0=r.y,x1=x0+r.size-1,y1=y0+r.size-1,s=CELL;
 const baseX=Math.round(W/2+dx-(r.x+r.size/2)*s*scale),baseY=Math.round(boardCenter+dy-(r.y+r.size/2)*s*scale);
 c.save();c.translate(baseX,baseY);c.scale(scale,scale);
 c.beginPath();c.rect(x0*s,y0*s,r.size*s,r.size*s);c.clip();
 const vis=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=K(x,y),px=x*s,py=y*s;if(floor.has(k)||game.state.post&&D.bridges.has(k)){const t=D.terrain[k];if(t?.t==='target')drawTarget(c,px,py,s,t.color);else if(t?.t==='crumble'){const n=game.state.cracks[k];if(game.state.post&&!r.secret)drawFloor(c,px,py,s,x,y,walls);else if(n<=0)drawPit(c,px,py,s);else{drawCrumbleBricks(c,px,py,s)}}else drawFloor(c,px,py,s,x,y,walls);}}
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const k=K(x,y);
  if(walls.has(k)&&!(game.state.post&&D.bridges.has(k)))regionalWall(c,x*s,y*s,s,walls,x,y,province(D,r))
 }
 roomLight(r,now);finishTiles(c,D,r,game,s);
 if(r.atlas&&D.atlases[r.atlas].anchor)roomBus(c,D,game,r,s,now);
 for(const w of D.wires)if(w.points.some(([x,y])=>vis(x,y))||w.id==='confluence'&&r.name==='glaze')drawWire(w);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const k=K(x,y),t=D.terrain[k];
  if(t?.t==='door')signalDoor(x,y,k,t,now)
 }

 // A visible metal deck marks new return passages. Never draw it over a lock.
 const ports=r.ports.slice();
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const k=K(x,y),t=D.terrain[k],deck=game.state.post&&(!floor.has(k)&&D.bridges.has(k)||t?.t==='crumble'&&!r.secret);
  if(deck||t?.grate){
   c.save();c.translate(x*s,y*s);
   if(deck){
    c.fillStyle='#183037';c.fillRect(4,4,s-8,s-8);
    for(let i=8;i<s-6;i+=10){c.fillStyle='#415659';c.fillRect(6,i,s-12,7);c.fillStyle='#79807a';c.fillRect(6,i,s-12,2)}
   }
   for(const a of [6,s-12])for(const b of [6,s-12]){
    c.fillStyle='#19151b';c.fillRect(a-2,b-2,10,10);c.fillStyle=deck?'#83e8cc':'#c7a684';c.fillRect(a,b,6,6)
   }
   c.restore()
  }
  if(!game.state.post||!game.pass(k)||D.mouths[k])continue;
  for(const [dx,dy] of [[0,-1],[0,1],[1,0],[-1,0]]){
   const z=K(x+dx,y+dy);
   if(!vis(x+dx,y+dy)&&!D.mouths[z]&&game.pass(z)&&(!floor.has(k)||!floor.has(z)))ports.push({x,y,dx,dy})
  }
 }
 for(const p of ports){
  if((D.wingDoors[K(p.x,p.y)]!=null&&!game.open(K(p.x,p.y)))||lobby()&&p.dy!==-1||p.medal||D.terms[K(p.x,p.y)]&&!r.act)continue;
  c.save();c.translate((p.x+.5)*s,(p.y+.5)*s);c.rotate(Math.atan2(p.dy,p.dx));
  // Every traversable seam has the same arrow, including side routes.
  const k=K(p.x,p.y),next=game.neighbor(k,p.dx,p.dy),free=game.open(k);
  if(p.dynamic){
   c.fillStyle='#201421';c.fillRect(30,-35,10,70);
   c.fillStyle=free?atlasInk[D.rooms[game.room(next)].module]:atlasInk[r.module];
   for(const a of [-30,-7,16])c.fillRect(33,a,6,14);
   if(!free){
    c.fillStyle='#312732';c.fillRect(-34,-34,64,68);
    c.fillStyle='#655059';for(const j of [-22,-4,14])c.fillRect(-28,j,52,8);
    c.restore();continue
   }
  }
  c.lineJoin='miter';c.lineCap='square';
  c.beginPath();c.moveTo(20,-9);c.lineTo(29,0);c.lineTo(20,9);
  c.lineWidth=8;c.strokeStyle='#201721';c.stroke();
  c.lineWidth=4;c.strokeStyle=free?'#ffe8b3':'#9b8771';c.stroke();
  const across=game.at(next);
  if(across&&['body','box','bottle'].includes(across.type)){
   c.fillStyle=COLOR_HEX[across.color];c.fillRect(33,-23,7,46);c.strokeStyle='#18111d';c.lineWidth=1;c.strokeRect(33,-23,7,46)
  }
  c.restore();
 }
 details(r,now);
 for(const [k,o] of Object.entries(game.state.objects)){const p=point(k);if(!vis(p.x,p.y))continue;let x=p.x*s,y=p.y*s;
  if(slide?.to===k){const f=Math.max(0,1-(now-slide.at)/98)**3;x-=slide.dx*s*f;y-=slide.dy*s*f}
  if(o.o==='box'||o.o==='paintbottle'){
   const d=o.o==='box'?7:26
   tileRect(c,x+d,y+70,80-2*d,12,'#0f0c2050')
  }
  if(o.world?.island!=null)Relics.island(c,x,y,o,D,game);
  else if(o.world)miniWorld(c,x,y,s,o,now,game,D);
  else if(o.o==='box')drawBox(c,x,y,s,o.color);
  else if(o.o==='bean')drawBean(c,x,y,s,o.color,now/1000);
  else if(o.o==='bomb')drawBomb(c,x,y,s,now/1000);
  else if(o.o==='paintbottle')drawPaintBottle(c,x,y,s,o.color,now/1000);
  else if(o.o==='portal'){drawPortal(c,x,y,s,o.color,now/1000);
   if(D.terrain[k]?.t==='target'){c.save();c.strokeStyle=COLOR_HEX[D.terrain[k].color];c.setLineDash([6,4]);c.lineWidth=3;c.strokeRect(x+5,y+5,s-10,s-10);c.restore()}if(o.coveredBox){
    if(o.coveredBox.world){
     miniWorld(c,x,y,s,o.coveredBox,now,game,D);
     c.strokeStyle=COLOR_HEX[o.color];c.lineWidth=4;c.strokeRect(x+6,y+6,s-12,s-12);continue
    }
    drawBox(c,x,y,s,o.coveredBox.color);
    c.save();c.translate(x+s/2,y+s/2);c.lineWidth=4;c.strokeStyle='#171223';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.stroke();
    c.lineWidth=2;c.strokeStyle=COLOR_HEX[o.color];c.stroke();c.restore();
   }}
  if(o.o==='box'||o.o==='paintbottle')glint(o,x,y,k,now)
 }
 const shadow=game.state.shadows[D.id(r.x,r.y)];
 if(shadow&&!shadow.dead&&!game.state.post){
  c.save();c.globalAlpha=.78;c.shadowColor='#cd9cff';c.shadowBlur=3;
  shadow.tail.forEach((k,i)=>{const p=point(k);drawBox(c,p.x*s,p.y*s,s,shadow.colors[i])});
  const q=point(shadow.head);drawBox(c,q.x*s,q.y*s,s,'purple',{eyes:true,facing:shadow.facing});
  // One violet rim down the length of the live shadow, broken at the cut.
  c.globalAlpha=1;c.strokeStyle='#dbb5ff';c.lineWidth=3;c.beginPath()
  const body=[shadow.head,...shadow.tail]
  for(const [i,k] of body.entries()){
   const p=point(k),x=p.x*s,y=p.y*s
   const free=(dx,dy)=>![body[i-1],body[i+1]].includes(K(p.x+dx,p.y+dy))
   if(free(1,0)){c.moveTo(x+s,y);c.lineTo(x+s,y+s)}
   if(free(0,1)){c.moveTo(x,y+s);c.lineTo(x+s,y+s)}
   if(free(-1,0)){c.moveTo(x,y);c.lineTo(x,y+s)}
   if(free(0,-1)){c.moveTo(x,y);c.lineTo(x+s,y)}
  }
  c.stroke();c.restore()
 }
 const S=game.state,swallowed=S.dead&&S.cracks[S.head]===0,chain=swallowed?[]:[S.head,...S.tail],cm=new Map(chain.map((k,i)=>[k,i]));
 // The original red outline indicates every physically connected body tile.
 c.save();c.strokeStyle='#ff3344';c.shadowColor='rgba(255,51,68,.7)';c.shadowBlur=8;c.lineWidth=3;c.lineJoin='round';c.beginPath();
 for(const [k,i] of cm){const p=point(k);if(!vis(p.x,p.y))continue;let x=p.x*s,y=p.y*s;const adjacent=(a,b)=>cm.has(K(a,b))&&Math.abs(i-cm.get(K(a,b)))===1;
  if(!adjacent(p.x,p.y-1)){c.moveTo(x,y);c.lineTo(x+s,y)}
  if(!adjacent(p.x,p.y+1)){c.moveTo(x,y+s);c.lineTo(x+s,y+s)}
  if(!adjacent(p.x-1,p.y)){c.moveTo(x,y);c.lineTo(x,y+s)}
  if(!adjacent(p.x+1,p.y)){c.moveTo(x+s,y);c.lineTo(x+s,y+s)}
 }c.stroke();c.restore();
 for(let i=S.tail.length-1;i>=0;i--){const p=point(S.tail[i]);if(!vis(p.x,p.y))continue;
  if(movingHead?.oldTail[i]){const u=point(movingHead.oldTail[i]),a=Math.max(0,1-(now-movingHead.at)/92)**3;
   if(Math.abs(u.x-p.x)+Math.abs(u.y-p.y)===1){p.x+=a*(u.x-p.x);p.y+=a*(u.y-p.y)}}
  drawBox(c,p.x*s,p.y*s,s,S.colors[i]);}
 let hp=h;if(movingHead){const f=Math.min(1,(now-movingHead.at)/72),e=1-Math.pow(1-f,3);hp={x:movingHead.from.x+(movingHead.to.x-movingHead.from.x)*e,y:movingHead.from.y+(movingHead.to.y-movingHead.from.y)*e};if(f>=1)movingHead=null}
 if(!swallowed){c.save();c.translate((hp.x+.5)*s,(hp.y+.5)*s);
 const wave=movingHead?Math.sin(Math.PI*Math.min(1,(now-movingHead.at)/90))*.077:0;
 const hMove=['left','right'].includes(S.facing)?wave:-wave;
 c.scale(1+hMove,1-hMove);drawBox(c,-s/2,-s/2,s,'white',{eyes:true,facing:S.facing,counter:S.cracks[S.head]&&(!S.post||r.secret)});c.restore()}
 firstPushEcho(r,rest);
 drawFalls(c,falls,now,r,s);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const k=K(x,y),n=S.cracks[k];if(!n||S.post&&!r.secret)continue;
  drawCrumbleNumber(c,x*s,y*s,s,n);
 }
 // The plate must remain readable beneath a bean, bottle or body segment.
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const k=K(x,y),t=D.terrain[k];if(t?.t!=='target')continue;
  const lit=game.match(k);
  if(!lit&&!S.objects[k]&&!cm.has(k))continue;
  c.save();c.translate(x*s+s/2,y*s+s/2);
  for(let j=0;j<4;j++){
   c.rotate(Math.PI*.5);c.beginPath();c.moveTo(-35,-21);c.lineTo(-35,-35);c.lineTo(-21,-35);
   c.lineWidth=6;c.strokeStyle='#15121b';c.stroke();c.lineWidth=lit?4:3;c.strokeStyle=COLOR_HEX[t.color];c.stroke();
   if(lit){c.fillStyle='#fffce9';c.fillRect(-37,-37,5,5)}
  }
  c.restore();
 }
 if(typeof drawPulses==='function')drawPulses(now,r,s);
 effects=effects.filter(e=>now-e.start<e.dur);for(const e of effects){const f=(now-e.start)/e.dur;c.save();c.strokeStyle=hexToRgba(e.col,1-f);c.lineWidth=3*(1-f);c.beginPath();c.arc(e.x*s,e.y*s,s*(.15+.8*f),0,Math.PI*2);c.stroke();c.restore()}
 particles=particles.filter(e=>now-e.t<e.dur);for(const e of particles){const f=(now-e.t)/e.dur;c.globalAlpha=1-f;c.fillStyle=e.col;c.fillRect((e.x+e.vx*f)*s,(e.y+e.vy*f+.18*f*f)*s,e.s,e.s)}c.globalAlpha=1;
 if(entered&&typeof travel!=="undefined"&&!travel&&now-entered<140&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  c.fillStyle='rgba(12,6,21,'+Math.max(0,.58*(1-(now-entered)/140))+')';c.fillRect(x0*s,y0*s,r.size*s,r.size*s)
 }
 c.restore();
}
let zoom=1,maxZoom=1,pan={x:0,y:0}
const {colors:tones,star:flare,trace,rect:tileRect,clamp,smooth}=Relics
let foldAt=-1e6,bornAt=-1e6,cinematic=null,lockUntil=0,boxTween=null
function pinned(){return game.q.phase===3||performance.now()<lockUntil}
function playMap(){
 if(!game.beginFold())return
 AUDIO.cue='fold'
 release();foldAt=performance.now();lockUntil=foldAt+(reduced()?150:1760)
 if(reduced())foldAt-=2000
 AUDIO.fx('crumble');buzz('world')
 document.body.classList.add('folding')
 $('#mapOverlay').hidden=false
 AUDIO.ambience('map');renderBig()
}
function mapStep(dir){
 if(pinned()&&performance.now()<lockUntil)return false
 if(!game.mapMove(dir)){AUDIO.fx('bump');return false}
 if(game.q.map){
  game.q.map.facing=dir
  AUDIO.fx(game.events.length?'push':'walk')
 }else{
  release();bornAt=performance.now();lockUntil=bornAt+(reduced()?150:1900)
  if(reduced())bornAt-=2100
  visited.clear();reveal();save(true);AUDIO.fx('world');celebrate(true)
 }
 hud();drawMap(big,true);return true
}
function drawMap(cv,large){
 const g=cv.getContext('2d'),w=cv.width,h=cv.height,q=game.q,r=current(),now=performance.now()
 g.fillStyle='#151421';g.fillRect(0,0,w,h)
 if(large&&q.map){Relics.fold(g,w,h,q.map,now-foldAt,D.rooms);return}
 if(!visited.size||lobby())return
 const after=q.phase===4,age=now-bornAt,rebuilding=large&&age<1900
 const nodes=[],coords={},special=r.trial||r.spire||r.secret
 const tween=boxTween?.group===r.atlas&&r.atlas&&now-boxTween.at<185?{pos:boxTween.pos,u:smooth((now-boxTween.at)/185)}:null
 if(r.atlas&&(!large||special)){
  if(large){big.center={x:w/2,y:h/2};maxZoom=1;$('#minus').disabled=$('#plus').disabled=true}
  Relics.relayMap(g,D,game,r,0,0,w,h,tween);return
 }
 const add=(room,x,y,i)=>{const p={room,x,y,i};nodes.push(p);coords[room.id]=p}
 let pos
 if(special)add(r,0,0,r.zone)
 else if(after){
  pos=game.positions()
  if(boxTween&&!boxTween.group){
   const k=smooth((now-boxTween.at)/185)
   for(const [i,b] of Object.entries(pos))for(const d of ['x','y'])b[d]=b[d]*k+boxTween.pos[i][d]*(1-k)
  }
  add(D.core,0,0,-1)
  D.islands.forEach(({base,other,route},i)=>{
   const x=pos[i].x*7,y=pos[i].y*7
   for(const u of [base,other,...route,...D.islands[i].gallery.slice(1,-1)])add(u,x+u.offset[0],y+u.offset[1],i)
  })
 }else{
  add(D.seal,0,0,-1)
  for(const u of [...D.roads,...D.sections.flat(),...D.districts.flatMap(a=>a.home)]){
   if(u.act==='I')continue
   if(u===r||visited.has(u.entry)||u.spoke||u.name.startsWith('arch')||Voyage.bit(q.traces,u.zone*4)||r.zone===u.zone&&u.branch===0)add(u,u.x/7,u.y/7,u.zone)
  }
 }
 const focus=r.atlas?D.rooms[D.atlases[r.atlas].host]:r
 const actor=coords[focus.id]||nodes[0],bearing=game.bearing(r)
 const xs=nodes.map(v=>v.x),ys=nodes.map(v=>v.y)
 const lo=Math.min(...xs),up=Math.min(...ys),hi=Math.max(...xs),down=Math.max(...ys)
 const unit=Math.min(w/(hi-lo+(after?3:1.7)),h/(down-up+(after?3:1.7)))
 if(large){
  maxZoom=Math.max(1,Math.min(w,h)/unit*.58)
  zoom=Math.max(1,Math.min(zoom,maxZoom))
  $('#minus').disabled=zoom<=1.01;$('#plus').disabled=zoom>=maxZoom-.01
  for(const [d,span] of [['x',hi-lo],['y',down-up]])pan[d]=Math.max(-span*unit*zoom/2,Math.min(span*unit*zoom/2,pan[d]))
 }
 const macro=!large&&after&&r===D.core
 const u=large?unit*(rebuilding?1:zoom):special?h*.88:macro?h/5.8:Math.min(w,h)/(r.cross?5.3:3.5)
 const ox=w/2+(large?(rebuilding?0:pan.x)-(lo+hi)/2*u:macro?0:-actor.x*u)
 const oy=h/2+(large?(rebuilding?0:pan.y)-(up+down)/2*u:macro?0:-actor.y*u)
 if(macro){
  for(const [key,a] of Object.entries(pos)){
   const i=+key,x=ox+a.x*u,y=oy+a.y*u,col=tones[i]||'#ffdc88'
   tileRect(g,x-u*.41,y-u*.41,u*.82,u*.82,col)
   tileRect(g,x-u*.31,y-u*.31,u*.62,u*.62,'#282337')
   for(const [k,v] of Object.entries(D.docks))if(v.z===i){
    g.save();g.translate(x,y);g.rotate(v.d*Math.PI/2)
    tileRect(g,u*.23,-u*.095,u*.28,u*.19,game.linked(k)?'#a4ffdd':v.group?'#ffcc69':col);g.restore()
   }
   if(i===-1||Voyage.bit(q.chests&q.feeds,i))flare(g,x,y,u*.18)
   if(i===(r.zone??-1))tileRect(g,x-4,y-4,8,8,'white')
  }
  return
 }
 let player
 if(rebuilding){
  const s=smooth(age/520)
  for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
   const cell=Voyage.board[y+4]?.[x+4]
   if(cell===' '||!cell)continue
   const f=x===0&&y===0?0:s,step=Math.min(w,h)/8
   g.globalAlpha=1-f
   tileRect(g,w/2+(x-.5)*step,h/2+(y-.5)*step+h*f*f,step*.96,step*.96,'#56516d')
  }
  g.globalAlpha=1-smooth((age-375)/680)
  const step=Math.min(w,h)/8
  for(let i=0;i<4;i++){
   const a=pos[i],x=w/2+a.x*step,y=h/2+a.y*step
   g.save();g.translate(x,y);g.scale(step/92,step/92);drawBox(g,-40,-40,80,D.color[i]);g.restore()
  }
  g.globalAlpha=1
 }
 for(const n of nodes){
  const {room:a,i}=n,x=ox+n.x*u,y=oy+n.y*u
  if(a===focus)player=[x,y]
  if(x<-u||y<-u||x>w+u||y>h+u)continue
  const col=tones[i]||'#ffd16e',seen=visited.has(a.entry)||a===r||a===D.seal||a===D.core||a.dock!=null
  g.save()
  if(rebuilding){
   const f=smooth((age-400-125*(i+1))/810)
   g.globalAlpha=f
   const arm=pos[i]||{x:0,y:0},step=Math.min(w,h)/8
   g.translate((w/2+arm.x*step)*(1-f)+x*f,(h/2+arm.y*step)*(1-f)+y*f)
   g.scale(f,f);g.translate(-x,-y)
  }
  if(!rebuilding&&!special)for(const p of a.ports){
   const k=K(p.x,p.y),dest=D.seams[k]
   if(!dest||!coords[game.room(dest)])continue
   const X=x+p.dx*u*.5,Y=y+p.dy*u*.5,d=u*.24
   tileRect(g,X-d/2,Y-d/2,d,d,seen?'#ffe7b3':'#625674')
  }
  tileRect(g,x-u*.426,y-u*.426,u*.852,u*.852,seen?col:'#51475c')
  if(!seen&&i>=0){
   g.globalAlpha*=.44
   tileRect(g,x-u*.42,y-u*.42,u*.84,u*.84,col)
   tileRect(g,x-u*.36,y-u*.36,u*.72,u*.72,'#151227')
   g.globalAlpha/=.44
  }
  if(seen){
   if(a.size===7)roomStamp(g,game,D,a,x-u*.38,y-u*.38,u*.76)
   else for(let v=0;v<a.size;v++)for(let b=0;b<a.size;b++)tileRect(g,x+u*(v/a.size-.5),y+u*(b/a.size-.5),u/a.size,u/a.size,a.mask[b*a.size+v]?'#514964':'#20192b')
  }

  if(!after&&q.links===15){
   const key=40+a.x/7+9*a.y/7
   if(D.atlas.cells[key]===a.id){
    if(D.atlas.boxes.includes(key)){tileRect(g,x-u*.36,y-u*.36,u*.72,u*.72,tones[i]);tileRect(g,x-u*.35,y,u*.7,u*.08,'#532b36')}
    if(D.atlas.goals.includes(key)){g.strokeStyle='#ffde88';g.lineWidth=2;g.strokeRect(x-u*.33,y-u*.33,u*.66,u*.66)}
   }
  }
  if(a===D.seal||a===D.core&&game.complete)flare(g,x,y,u*.3)
  if(a.court===4)flare(g,x,y,u*.34,((q.traces>>(4*i))&15)===15?'#ffe891':'#b59e7e')
  if(a.cross&&!a.walk)for(const p of a.ports){
   const l=D.locks[K(p.x,p.y)]
   if(l?.mode==='start'||l?.mode==='home'&&Voyage.bit(q.seals,i)){
    const lit=l.mode==='home'?Voyage.bit(q.seals,i):Voyage.bit(q.traces,l.bit)
    const cx=x+p.dx*u*.42,cy=y+p.dy*u*.42
    if(l?.mode==='start'&&!game.released(q.seals,l.bit>>2))Relics.shutter(g,cx,cy,u*.54,col)
    else if(lit)flare(g,cx,cy,u*.19,'#94ffca')
    else{
     g.save();g.translate(cx,cy);g.rotate(Math.atan2(p.dy,p.dx));g.scale(u/40,u/40)
     trace(g,[[-4,-5],[2,0],[-4,5]],'#171225',7)
     trace(g,[[-4,-5],[2,0],[-4,5]],'#ffe2a0',3);g.restore()
    }
   }
  }
  if(a===r&&bearing?.port){
   const p=bearing.port,mid=[x+p.dx*u*.56,y+p.dy*u*.56]
   tileRect(g,mid[0]-u*.08,mid[1]-u*.08,u*.16,u*.16,bearing.home?'#89d7c8':'#ffda88')
  }
  if(a===D.seal&&q.phase===2&&u>12)for(const [k,z] of Object.entries(D.gates)){
   if(!Voyage.bit(q.links,z)){
    const p=point(k);Relics.portalMark(g,x+(p.x-3)*u*.12,y+(p.y-3)*u*.12,u*.16,now)
   }
  }
  if(a.dock!=null||a.rifts){
   if(q.normal){
    for(const star of a.rifts||[])if(!Voyage.bit(q.gems,star.star)){
     const p=point(star.portal)
     Relics.portalMark(g,x+(p.x-a.x-3)*u*.122,y+(p.y-a.y-3)*u*.122,Math.max(4,u*.158),now)
    }
   }else if(a.dock===1&&!Voyage.bit(q.chests,i))Relics.chest(g,x,y,u*.78)
   else if(a.dock===0&&!Voyage.bit(q.feeds,i))flare(g,x,y,u*.24,col)
  }
  g.restore()
 }
 if(after&&!special&&!rebuilding){
  for(const [k,v] of Object.entries(D.docks)){
   const b=game.linked(k);if(!b||b<k)continue
   const line=[k,b].map(k=>{const a=coords[game.room(k)];return [ox+a.x*u,oy+a.y*u]})
   trace(g,line,'#131327',5);trace(g,line,'#89f7cd',2)
  }
 }
 if(player){
  const px=player[0]+(game.head.x-r.x-(r.size-1)/2)*u*.76/r.size,py=player[1]+(game.head.y-r.y-(r.size-1)/2)*u*.76/r.size
  if(large)big.center={x:px,y:py}
  const s=Math.max(large?7*dpr:7,u*.135)
  g.strokeStyle='#ff514d';g.lineWidth=s*.35;g.beginPath();g.arc(px,py,s,0,Math.PI*2);g.stroke()
  tileRect(g,px-s*.43,py-s*.43,s*.86,s*.86,'#fff')
 }
 if(r.atlas){
  const size=Math.min(w,h)*.35
  tileRect(g,w-size,0,size,size,'#100d21ee')
  Relics.relayMap(g,D,game,r,w-size,0,size,size,tween)
 }
}
function renderMini(){drawMap(mini,false)}
function renderBig(){const r=big.getBoundingClientRect();if(!r.width)return;big.width=Math.round(r.width*dpr);big.height=Math.round(r.height*dpr);drawMap(big,true)}
function toggleMap(){
 if(lobby()||busy||pinned()||movie)return
 if(overlay==='map'){hideOverlay();return}
 if(overlay)return
 if(game.q.links===15&&game.q.phase===2&&current()===D.seal){playMap();return}
 measure();release();overlay='map';AUDIO.ambience('map');$('#mapOverlay').hidden=false
 zoom=1;pan={x:0,y:0};renderBig()
 const here=current()
 if(here.court!=null){
  const core=D.districts[here.zone].ring[4]
  zoom=Math.max(1,maxZoom/6.9);renderBig()
  const stride=zoom*Math.min(big.width,big.height)*.58/maxZoom
  pan.x=big.width/2-big.center.x+stride*((here.x-core.x)/7+(game.head.x-here.x-3)*.76/7)
  pan.y=big.height/2-big.center.y+stride*((here.y-core.y)/7+(game.head.y-here.y-3)*.76/7)
  drawMap(big,true);return
 }
 zoom=Math.max(1,maxZoom/(game.q.normal?5:4.5));renderBig()
 if(big.center){pan.x=big.width/2-big.center.x;pan.y=big.height/2-big.center.y;drawMap(big,true)}
}


function zoomBy(f,x=0,y=0){
 if(pinned())return
 const next=Math.max(1,Math.min(maxZoom,zoom*f)),a=next/zoom;
 pan.x=x+(pan.x-x)*a;pan.y=y+(pan.y-y)*a;zoom=next;drawMap(big,true)
}
const pointers=new Map();
big.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0016),e.offsetX*dpr-big.width/2,e.offsetY*dpr-big.height/2)};
big.onpointerdown=e=>{big.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
big.onpointermove=e=>{
 let old=pointers.get(e.pointerId);if(!old)return;
 const a=[e.clientX,e.clientY],q=[...pointers.values()].find(p=>p!==old);
 if(q){const dist=p=>Math.hypot(q[0]-p[0],q[1]-p[1]);zoomBy(dist(a)/Math.max(1,dist(old)))}
 else{pan.x+=(a[0]-old[0])*dpr;pan.y+=(a[1]-old[1])*dpr;drawMap(big,true)}
 pointers.set(e.pointerId,a)
};
big.onpointerup=big.onpointercancel=big.onlostpointercapture=e=>pointers.delete(e.pointerId);
$('#plus').onclick=()=>zoomBy(1.3);$('#minus').onclick=()=>zoomBy(1/1.3);
$('#locate').onclick=()=>{zoomBy(Math.max(2,zoom)/zoom);pan.x+=big.width/2-big.center.x;pan.y+=big.height/2-big.center.y;drawMap(big,true)};
const padText={
 'zh-CN':['手柄震动','长按','操作指南','方向','返回起点','缩放','暂停','确认','继续'],
 'zh-TW':['手把震動','長按','操作指南','方向','返回起點','縮放','暫停','確認','繼續'],
 en:['Vibration','Hold','Controls','Move','Title','Zoom','Pause','Confirm','Continue'],
 ja:['振動','長押し','操作ガイド','移動','タイトル','拡大・縮小','ポーズ','決定','続ける'],
 ko:['진동','길게 누르기','조작 안내','이동','시작 화면','확대 / 축소','일시 정지','확인','계속'],
 fr:['Vibrations','Maintenir','Commandes','Direction','Accueil','Zoom','Pause','Confirmer','Continuer'],
 es:['Vibración','Mantener','Controles','Dirección','Inicio','Zoom','Pausa','Aceptar','Seguir'],
 de:['Vibration','Halten','Steuerung','Richtung','Startseite','Zoom','Pause','Bestätigen','Weiter'],
 'pt-BR':['Vibração','Segure','Controles','Direção','Início','Zoom','Pausa','Confirmar','Continuar'],
 it:['Vibrazione','Tieni premuto','Comandi','Direzione','Inizio','Zoom','Pausa','Conferma','Continua'],
 ru:['Вибрация','Зажать','Управление','Направление','В начало','Масштаб','Пауза','Выбрать','Далее'],
 tr:['Titreşim','Basılı tut','Kontroller','Yön','Başlangıç','Yakınlaştır','Duraklat','Onayla','Devam'],
 pl:['Wibracje','Przytrzymaj','Sterowanie','Kierunek','Początek','Skala','Pauza','Wybierz','Dalej']
};
const label=i=>(padText[Languages.code]||padText.en)[i];
let pad=null,padUI=false,padKeys=new Map(),padDir='',nextBuzz=0,joyIndex=-1,helpOpen=false;
const xbox=()=>!(pad&&/054c|dualshock|dualsense|playstation|wireless controller/i.test(pad.id));
function buttons(){
 const b=xbox()?['A','B','X','Y','LB','RB','MENU']:['×','○','□','△','L1','R1','OPTIONS'];
 return padUI?b:['Enter','Esc','R','M','Q','E','Esc']
}
function buzz(kind){
 if(!pad||Save.data.rumble===false||!document.hasFocus()||performance.now()<nextBuzz)return;
 const pair={firework:[185,.35,.22],medal:[130,.18,.35],bomb:[115,.4,.15],cut:[60,.13,.22],world:[75,.2,.13],relay:[85,.17,.11],win:[230,.42,.26]}[kind];
 if(!pair)return;
 const [duration,strongMagnitude,weakMagnitude]=pair;
 const motor=pad.vibrationActuator||pad.hapticActuators?.[0];
 if(!motor)return;
 nextBuzz=performance.now()+duration+24;
 try{(motor.playEffect?motor.playEffect('dual-rumble',{duration,strongMagnitude,weakMagnitude,startDelay:0}):motor.pulse?.(weakMagnitude,duration))?.catch(()=>{})}catch{}
}
function padHints(use){
 padUI=use&&!!pad;
 const b=buttons();
 $('#idle kbd').textContent=b[2];$('#rescue').textContent=t('undo')+' '+b[2];
 $('#mapButton kbd').textContent=b[3];$('#backstep').textContent=padUI?b[2]:'↶';$('#minus').textContent=b[4]+' −';$('#plus').textContent=b[5]+' +';
 $('#rumbleLine').hidden=!pad;$('#rumble').checked=Save.data.rumble!==false;
 $('#rumbleLine').lastChild.data=' '+label(0);
 $('#padHint').hidden=!padUI;$('#padHint').textContent=b[0]+' '+label(7)+'    '+b[1]+' '+t('close');
 $('#finishClose').textContent=(padUI?b[0]+'  ':'')+t('explore');
 if(helpOpen&&overlay==='dialog')helpRows()
}
function helpRows(){
 const msg=$('#message'),b=buttons();
 msg.replaceChildren();$('#dialogTitle').textContent=label(2);
 const rows=[[padUI?'D-PAD  /  L':'↑ ← ↓ →   WASD',t('move')],[b[2],t('undo')],[b[3],t('map')],[b[4]+'   /   '+b[5],label(5)],[b[6],label(6)],[b[0],label(7)]];
 for(const [key,name] of rows){
  const row=document.createElement('div'),k=document.createElement('kbd'),v=document.createElement('span');
  k.textContent=key;v.textContent=name;row.append(k,v);msg.appendChild(row)
 }
 const tail=document.createElement('p');tail.textContent='◇  '+t('autosave');msg.appendChild(tail)
}
const viewText={
 'zh-CN':['语言','分辨率','窗口模式','自动','有边框','无边框','全屏','扫描线','无法切换显示模式'],
 'zh-TW':['語言','解析度','視窗模式','自動','有邊框','無邊框','全螢幕','掃描線','無法切換顯示模式'],
 en:['Language','Resolution','Window mode','Auto','Windowed','Borderless','Fullscreen','Scanlines','Display mode unavailable'],
 ja:['言語','解像度','表示モード','自動','ウィンドウ','ボーダーレス','フルスクリーン','走査線','表示を変更できません'],
 ko:['언어','해상도','화면 모드','자동','창 모드','테두리 없음','전체 화면','주사선','화면 모드를 변경할 수 없습니다'],
 fr:['Langue','Résolution','Affichage','Auto','Fenêtré','Sans bordure','Plein écran','Balayage','Mode indisponible'],
 es:['Idioma','Resolución','Pantalla','Auto','Con bordes','Sin bordes','Pantalla completa','Líneas CRT','Modo no disponible'],
 de:['Sprache','Auflösung','Fenstermodus','Auto','Mit Rahmen','Randlos','Vollbild','Scanlinien','Modus nicht verfügbar'],
 'pt-BR':['Idioma','Resolução','Modo de tela','Auto','Com bordas','Sem bordas','Tela cheia','Linhas CRT','Modo indisponível'],
 it:['Lingua','Risoluzione','Schermo','Auto','Finestra','Senza bordi','Schermo intero','Linee CRT','Modalità non disponibile'],
 ru:['Язык','Разрешение','Режим экрана','Авто','В окне','Без рамки','Полный экран','Развёртка','Режим недоступен'],
 tr:['Dil','Çözünürlük','Pencere modu','Otomatik','Çerçeveli','Çerçevesiz','Tam ekran','Tarama','Mod kullanılamıyor'],
 pl:['Język','Rozdzielczość','Tryb okna','Auto','W oknie','Bez ramki','Pełny ekran','Linie CRT','Tryb niedostępny']
};
const nativeScreen=location.protocol==='file:'&&window.STBWindow;
const vt=i=>(viewText[Languages.code]||viewText.en)[i];
const presets=[0,720,900,1080,1440,2160];
const viewportH=()=>presets.includes(Save.data.resolution)?Save.data.resolution:0;
const screenWidth=(h,ratio)=>Math.max(1,Math.round(h*ratio));
const displayDPR=()=>Math.min(devicePixelRatio||1,2.5,4096/Math.max(innerWidth,innerHeight));
let viewMode=nativeScreen?0:document.fullscreenElement?2:Save.data.webFrame===true?0:1,applying=false,openButton=null;
let lastWindowMode=nativeScreen?(Save.data.windowedMode===1?1:0):Save.data.webFrame?0:1;
const renderHeight=(h,ratio)=>Math.max(1,Math.floor(Math.min(h,8192/ratio,Math.sqrt(12000000/ratio))));
function sizeName(h,ratio=nativeScreen&&viewMode===0?16/9:W/H){
 if(!h)return vt(3);
 const height=renderHeight(h,ratio);
 return screenWidth(height,ratio)+' × '+height
}
{
 const g=$('#globe').getContext('2d');g.strokeStyle='#92e3cb';g.lineWidth=2.25;
 for(const rx of [13,6]){g.beginPath();g.ellipse(16,16,rx,13,0,0,Math.PI*2);g.stroke()}
 for(const y of [11,21]){g.beginPath();g.moveTo(4,y);g.lineTo(28,y);g.stroke()}
}
function paintSettings(){
 $('#languageTitle').textContent=vt(0);
 $('#language').textContent='▾  '+t('name');
 $('#resTitle').textContent=vt(1);
 $('#resolution').textContent='▾  '+sizeName(viewportH(),W/H);
 $('#windowTitle').textContent=vt(2);
 $('#windowMode').textContent='▾  '+vt(viewMode+4);
 $('#scanTitle').textContent=vt(7);
 $('#scan').value=Math.round((Save.data.scan??.62)*100);
 $('#scanValue').textContent=$('#scan').value+'%';track($('#scan'));
 document.documentElement.style.setProperty('--scan',String(Save.data.scan??.62));
 document.body.classList.toggle('page-frame',!nativeScreen&&viewMode===0);
}
async function applyVideo(mode,height,boot=false){
 if(applying)return;
 applying=true;
 try{
  if(nativeScreen){
   if(!await nativeScreen.change(mode,height))throw Error('Window unavailable');
   Save.data.desktopMode=mode;
  }else{
   if(mode===2&&!document.fullscreenElement){
    if(!document.documentElement.requestFullscreen)throw Error('Fullscreen unavailable');
    await document.documentElement.requestFullscreen({navigationUI:'hide'})
   }else if(mode!==2&&document.fullscreenElement)await document.exitFullscreen();
   if(mode!==2)Save.data.webFrame=mode===0
  }
  if(mode!==2){lastWindowMode=mode;if(nativeScreen)Save.data.windowedMode=mode}
  viewMode=mode;Save.data.resolution=height;Save.save()
 }catch(e){
  if(!boot)toast(vt(8))
 }finally{
  applying=false;paintSettings();resize()
 }
}
function toggleFullscreen(){
 if(viewMode===2)applyVideo(lastWindowMode,viewportH());
 else applyVideo(2,viewportH())
}
document.addEventListener('fullscreenchange',()=>{
 if(nativeScreen||applying)return;
 viewMode=document.fullscreenElement?2:Save.data.webFrame?0:1;paintSettings();resize()
});
$('#scan').oninput=()=>{Save.data.scan=Number($('#scan').value)/100;Save.save();paintSettings()};
function setList(open,id='language'){
 const list=$('#langList'),panel=$('#pauseOverlay .modal-box');
 if(openButton)openButton.setAttribute('aria-expanded','false');
 list.hidden=!open;panel.classList.toggle('choosing',open);
 for(const item of panel.querySelectorAll('.choice'))item.classList.toggle('picked',open&&item.querySelector('#'+id)!=null);
 if(!open){openButton=null;return}
 openButton=$('#'+id);openButton.setAttribute('aria-expanded','true');
 list.replaceChildren();list.setAttribute('aria-labelledby',openButton.getAttribute('aria-labelledby').split(' ')[0]);
 const values=id==='language'?Languages.codes:id==='resolution'?presets:[0,1,2];
 const selectedKey=id==='language'?Languages.code:id==='resolution'?viewportH():viewMode;
 for(const v of values){
  const el=document.createElement('button'),selected=selectedKey===v;
  const label=id==='language'?Languages.name(v):id==='resolution'?sizeName(v):vt(4+v);
  el.textContent=(selected?'◆  ':'')+label;
  if(id==='language')el.dataset.lang=v;else el.dataset.option=v;
  el.setAttribute('role','option');el.setAttribute('aria-selected',String(selected));
  el.onclick=()=>{
   const trigger=openButton;setList(false);
   if(id==='language'){Languages.select(v);localize()}
   else if(id==='resolution')applyVideo(viewMode,v);
   else applyVideo(v,viewportH());
   trigger.focus({preventScroll:true});AUDIO.fx('menu')
  };
  list.appendChild(el)
 }
 panel.scrollTop=0;
 const selected=list.querySelector('[aria-selected=true]');selected.focus({preventScroll:true});
 list.scrollTop=selected.offsetTop-list.clientHeight/2+18
}
for(const id of ['language','resolution','windowMode']){
 $('#'+id).onclick=()=>setList($('#langList').hidden,id)
}
$('#rumble').onchange=()=>{Save.data.rumble=$('#rumble').checked;Save.save();if(Save.data.rumble)buzz('medal');else pad?.vibrationActuator?.reset?.()?.catch(()=>{})};
$('#pauseOverlay').addEventListener('click',e=>{if(!e.target.closest('.languages'))setList(false)});
function padEvent(key,down,repeat=false){
 const event=new KeyboardEvent(down?'keydown':'keyup',{key,repeat,bubbles:true,cancelable:true});
 Object.defineProperty(event,'fromPad',{value:true});document.dispatchEvent(event)
}
function releasePad(){
 for(const k of padKeys.keys())padEvent(k,false);
 padDir='';padKeys.clear();release()
}
function poll(now){
 let all;
 try{all=navigator.getGamepads?.()}catch{return}
 const pads=Array.from(all||[]).filter(p=>p?.connected);
 const p=pads.find(p=>p.buttons.some(b=>b.pressed)||p.axes.slice(0,2).some(v=>Math.abs(v)>.62))||pads.find(p=>p.index===joyIndex)||pads[0]||null;
 if((p?.index??-1)!==joyIndex){releasePad();pad=p;joyIndex=p?.index??-1;padHints(!!pad)}
 if(!p||document.hidden||!document.hasFocus())return;
 pad=p;
 const down=i=>!!p.buttons[i]?.pressed,x=p.axes[0]||0,y=p.axes[1]||0,axis=Math.max(Math.abs(x),Math.abs(y));
 if(axis<.33)padDir='';
 else if(axis>.62&&(!padDir||Math.abs(Math.abs(x)-Math.abs(y))>.19))padDir=Math.abs(x)>Math.abs(y)?x<0?'ArrowLeft':'ArrowRight':y<0?'ArrowUp':'ArrowDown';
 const dir=down(12)?'ArrowUp':down(13)?'ArrowDown':down(14)?'ArrowLeft':down(15)?'ArrowRight':padDir;
 const keys=new Set(dir?[dir]:[]);
 if(movie?.mode==='end'){if(down(1))keys.add('q')}
 else{
  for(const [i,k] of [[0,'Enter'],[1,'Escape'],[2,'r'],[3,'m'],[8,'m'],[9,'Escape']])if(down(i))keys.add(k);
  if(overlay==='map'){if(down(4))keys.add('q');if(down(5))keys.add('e');if(down(10))keys.add('End')}
 }
 for(const key of [...padKeys.keys()])if(!keys.has(key)){padEvent(key,false);padKeys.delete(key)}
 for(const key of keys){
  if(!padKeys.has(key)){
   if(!padUI)padHints(true);
   padKeys.set(key,now+330);padEvent(key,true)
  }else if(overlay&&now>=padKeys.get(key)&&(/Arrow/.test(key)||overlay==='map'&&['q','e'].includes(key))){
   padEvent(key,true,true);padKeys.set(key,now+(overlay==='map'?72:105))
  }
 }
}
window.addEventListener('blur',()=>{releasePad();skipSince=null});
window.addEventListener('gamepadconnected',e=>{pad=e.gamepad;joyIndex=pad.index;padHints(true)});
window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===joyIndex){releasePad();pad=null;joyIndex=-1;padHints(false)}});
let movie=null,skipSince=null;
const filmScreen=$('#film'),filmInk=filmScreen.getContext('2d');
function finalStage(){
 const scene=current();
 // A trial is drawn in its own coordinates but pulls back into its portal.
 const host=pocket?D.rooms[D.id(world.head.x,world.head.y)]:scene;
 const anchor=host.module?D.rooms[D.atlases[host.atlas].host]:host;
 const live={
  count:game.count,truth:game.q.trueEnd,map:Cinema.journey(D,anchor,game),still:reduced(),now:performance.now(),
  board(){
   const s=CELL*scale;
   const x=Math.round(W/2-(scene.x+3.5)*s)+(scene.x+3.5)*s;
   const y=Math.round(boardCenter-(scene.y+3.5)*s)+(scene.y+3.5)*s;
   return {w:W,x,y,side:s*7,dx:(game.head.x-scene.x-3)*s,dy:(game.head.y-scene.y-3)*s}
  },
  sky(){background(live.now);sky(live.now);if(typeof fireworks==='function')fireworks(live.now)},
  room(){paintRoom(scene,0,0,live.now,0)}
 };
 return live
}
function drawFinale(m,s,now){
 m.live.now=now;
 if(s<=.12)renderWorld(now,0);
 else if(m.truth&&s>=15&&s<15+Ouroboros.end){
  if(!m.coda){m.coda=true;AUDIO.cue='dawn';AUDIO.finishFilm();AUDIO.ambience('map');AUDIO.startMusic()}
  Ouroboros.scene(c,s-15,canvas.width,canvas.height,reduced())
 }else Cinema.draw(c,'end',m.truth&&s>=15?s-Ouroboros.end:s,canvas.width,canvas.height,Languages.t,m.live);
 const k=Math.min(1,Math.max(0,(s-.16)/.86)),opacity=1-k*k*(3-2*k);
 if($('#curve').checked){
  if(opacity>0)glassUI.paint(ink,dpr,now);
  if(opacity<1){
   ink.save();ink.resetTransform();
   if(opacity===0)ink.clearRect(0,0,layer.width,layer.height);
   else{ink.globalCompositeOperation='destination-in';ink.fillStyle='rgba(0,0,0,'+opacity+')';ink.fillRect(0,0,layer.width,layer.height)}
   ink.restore()
  }
  warp(Save.data.bend??1.08,uiCurve(),Save.data.scan??.62)
 }else $('#hud').style.opacity=String(opacity);
 $('#skip').hidden=s<14.95&&skipSince===null&&!(now<m.revealUntil)
}
function startFilm(mode){
 release();skipSince=null;movie={mode,start:performance.now(),sound:false,beat:-1};
 filmScreen.hidden=false;
 AUDIO.init();
 if(mode==='end'){
  movie.live=finalStage();filmScreen.style.opacity='0';$('#idle').hidden=true;
  AUDIO.stopCelebration();for(const key of ['motion','action'])AUDIO.cancel(key,.15);overlay='credits';$('#skip').hidden=true}
}
function stopFilm(){
 const end=movie?.mode==='end';
 movie=null;skipSince=null;filmScreen.hidden=true;$('#skip').hidden=true;AUDIO.finishFilm();if(nativeScreen)AUDIO.startMusic();
 if(end){
  filmScreen.style.opacity='';$('#hud').style.opacity='';
  chooseEnd(game.q.trueEnd);renderWorld(performance.now(),0);
  if($('#curve').checked){glassUI.paint(ink,dpr,performance.now());warp(Save.data.bend??1.08,uiCurve(),Save.data.scan??.62)}
 }
}
function project(now){
 const m=movie,end=m.mode==='end',s=Math.max(0,(now-m.start)/1000);
 if(s>=(end?64+(m.truth?Ouroboros.end:0):6)||skipSince!==null&&now-skipSince>=850){stopFilm();return}
 const story=m.truth&&s>=15&&s<15+Ouroboros.end
 if(m.coda&&!story){m.coda=false;m.sound=false}
 if(!m.sound&&!story)m.sound=AUDIO.film(m.mode,m.truth&&s>=15?s-Ouroboros.end:s);
 if(end&&s>=4.82&&s<12.32){
  const beat=Math.floor((s-4.82)/.594);if(m.beat!==beat){buzz('firework');m.beat=beat}
 }
 if(!end){
 if(filmScreen.width!==canvas.width||filmScreen.height!==canvas.height){filmScreen.width=canvas.width;filmScreen.height=canvas.height}
 Cinema.draw(filmInk,m.mode,s,filmScreen.width,filmScreen.height);
 }else{
  drawFinale(m,s,now);
  $('#skip').textContent=label(1)+'  '+(padUI?buttons()[1]:'Q')+'   '+label(4);
  $('#skip').style.setProperty('--held',Math.max(0,skipSince===null?0:(now-skipSince)/8.5)+'%')
 }
}
filmScreen.onpointerdown=()=>{
 const unlock=movie?.mode==='intro'&&!movie.sound&&AUDIO.ctx?.state==='suspended';
 wake();
 if(unlock)movie.start=performance.now();
 else if(movie?.mode==='intro')stopFilm();
 else if(movie?.mode==='end'){movie.revealUntil=performance.now()+3200;$('#skip').hidden=false}
};
$('#skip').onpointerdown=e=>{e.preventDefault();$('#skip').setPointerCapture(e.pointerId);skipSince=performance.now()};
$('#skip').onpointercancel=$('#skip').onlostpointercapture=$('#skip').onpointerup=()=>skipSince=null;
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(movie)movie.pause=performance.now();AUDIO.ctx?.suspend().catch(()=>{});releasePad();skipSince=null}
 else{if(movie?.pause){movie.start+=performance.now()-movie.pause;movie.pause=null}AUDIO.ctx?.resume().catch(()=>{})}
});

function tick(now){
 if(!document.hidden)poll(now);
 if(movie){if(!document.hidden)project(now);requestAnimationFrame(tick);return}

 const dt=Math.min(45,now-lastTime||16);lastTime=now;
 if(!document.hidden){
  falls=falls.filter(f=>now-f.time<540&&f.room===current());
  $('#deadCard').hidden=!game.state.dead||falls.some(f=>f.victim==='head'&&now-f.time<380);
  renderWorld(now,dt,overlay?0:now-idle);medalsInFlight(now);
  if(boxTween){renderMini();if(now-boxTween.at>=185)boxTween=null}
  if(game.q.map||now-bornAt<1900||overlay==='map'&&game.q.normal)drawMap(big,true)
  else if(document.body.classList.contains('folding')){
   document.body.classList.remove('folding');$('#mapOverlay').hidden=true;AUDIO.ambience('game')
  }
  if(morph){renderMini();if(overlay==='map')drawMap(big,true);if(now-morph.at>=175)morph=null}
  tube.hidden=!$('#curve').checked;
  if(!tube.hidden){
   glassUI.paint(ink,dpr,now);
   warp(Save.data.bend??1.08,uiCurve(),Save.data.scan??.62)
  }
  $('#idle').hidden=lobby()||!!overlay||game.state.dead||game.state.won||now-idle<5000
 }
 requestAnimationFrame(tick)
}
const keydir={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
function wake(){AUDIO.startMusic()}
function keyboardUI(e,k){
 const hit=k==='Enter'||k===' ',back=k==='Escape',move=keydir[k],tab=k==='Tab';
 if(!overlay){
  if(hit&&(game.state.won||game.state.dead)){
   e.preventDefault();if(!e.repeat)(game.state.dead?undo():$('#finishClose').click());return true
  }
  if(tab){e.preventDefault();if(!e.repeat)pause();return true}
  return false
 }
 if(overlay==='map'){
  if(back||k==='m'){e.preventDefault();if(!e.repeat)hideOverlay();return true}
  if(k==='q'||k==='e'||k==='-'||k==='='||k==='+'){
   e.preventDefault();zoomBy(k==='q'||k==='-'?1/1.35:1.35);return true
  }
  if(move){
   e.preventDefault();const [dx,dy]=SnakeEngine.dxy[move],a=(e.shiftKey?116:48)*dpr;
   pan.x-=dx*a;pan.y-=dy*a;drawMap(big,true);return true
  }
  if(hit||k==='Home'||k==='0'){e.preventDefault();$('#locate').click()}
  if(k==='End'){e.preventDefault();zoomBy(1/zoom)}
  if(tab)e.preventDefault();
  return true
 }
 if(!$('#langList').hidden){
  e.preventDefault();const list=$('#langList'),items=[...list.children],i=items.indexOf(document.activeElement);
  if(back){const trigger=openButton;setList(false);trigger?.focus()}
  else if(hit&&!e.repeat)items[Math.max(0,i)].click();
  else if(move||tab){const el=items[(i+(move==='up'||move==='left'||e.shiftKey?-1:1)+items.length)%items.length];el.focus({preventScroll:true});list.scrollTop=el.offsetTop-list.clientHeight/2+18}
  return true
 }
 if(back){e.preventDefault();if(!e.repeat)hideOverlay();return true}
 const root=overlay==='dialog'?$('#dialog'):$('#pauseOverlay');
 const controls=[...root.querySelectorAll('button,input')].filter(n=>!n.disabled&&!n.hidden&&n.getClientRects().length);
 if(!controls.length)return true;
 const i=controls.indexOf(document.activeElement),el=controls[Math.max(0,i)],a=move==='left'||move==='up'||tab&&e.shiftKey?-1:1;
 if(hit){e.preventDefault();if(i<0&&root.classList.contains('overwrite'))return true;if(!e.repeat&&el.type!=='range')el.click();return true}
 if(tab||move){
  e.preventDefault();if(e.repeat&&root.classList.contains("overwrite"))return true;
  if(!tab&&['left','right'].includes(move)){
   if(el.id==='resolution'&&!e.repeat){
    applyVideo(viewMode,presets[(presets.indexOf(viewportH())+a+presets.length)%presets.length]);return true
   }
   if(el.id==='windowMode'&&!e.repeat){applyVideo((viewMode+a+3)%3,viewportH());return true}
   if(el.type==='range'){
    const d=e.shiftKey?10:1;el.value=Number(el.value)+a*d;el.dispatchEvent(new Event('input'));return true
   }
   if(el.type==='checkbox'){if(el.checked!==(a===1))el.click();return true}
  }
  controls[(i+a+controls.length)%controls.length].focus({preventScroll:false});
 }
 return true
}

document.addEventListener('keydown',e=>{
 if(e.key==='F11'||(e.altKey&&e.key==='Enter')){e.preventDefault();if(!e.repeat)toggleFullscreen();return}
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 const k=(/^Key[WASDRMQE]$/.test(e.code)&&!/^[wasdrmqe]$/i.test(e.key))?e.code.slice(3).toLowerCase():e.key.length===1?e.key.toLowerCase():e.key;
 if(!e.fromPad&&padUI)padHints(false);
 if(movie){
  e.preventDefault();if(e.repeat)return;
  wake();if(movie.mode==='intro')stopFilm();else if(k==='q')skipSince=performance.now();
  return
 }
 if(keyboardUI(e,k))return;
 if(e.repeat)return;
 wake();
 if(k==='Escape'){e.preventDefault();pause();return}
 if(busy)return;
 if(k==='m'){e.preventDefault();toggleMap();return}
 if(overlay)return;
 if(k==='r'){e.preventDefault();undo();return}
 if(keydir[k]){e.preventDefault();hold(keydir[k],k)}
});
document.addEventListener('keyup',e=>{const k=(/^Key[WASDRMQE]$/.test(e.code)&&!/^[wasdrmqe]$/i.test(e.key))?e.code.slice(3).toLowerCase():e.key.length===1?e.key.toLowerCase():e.key;if(k==='q')skipSince=null;if(held?.source===k){held=null;clearTimeout(pressTimer);clearInterval(holdTimer)}});
window.addEventListener('pointerdown',()=>{if(padUI)padHints(false);wake()});
window.addEventListener('blur',()=>{measure();release()});window.addEventListener('focus',()=>{lastAction=performance.now()});
window.addEventListener('resize',resize);
$('#pauseButton').onclick=pause;$('#resumeButton').onclick=hideOverlay;$('#titleButton').onclick=()=>dialog(t('title'),t('lost'),title);
$('#restore').onclick=load;$('#leave').onclick=recover;
$('#ok').onclick=()=>{const fn=confirmAction;hideOverlay();if(fn)fn()};$('#cancel').onclick=()=>$('#dialog').classList.contains('epilogue')?title():hideOverlay();
$('#mapButton').onclick=toggleMap;$('#mapClose').onclick=toggleMap;
$('#backstep').onclick=$('#rescue').onclick=undo;
$('#finishClose').onclick=()=>{game.state.won=false;idle=performance.now();hud();save()};
for(const b of document.querySelectorAll('[data-dir]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hold(b.dataset.dir,e.pointerId)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(held?.source===e.pointerId){held=null;clearTimeout(pressTimer);clearInterval(holdTimer)}}
}
for(const [id,set] of [['music','setMusicVol'],['sound','setSfxVol']])$('#'+id).oninput=()=>{AUDIO[set](Number($('#'+id).value)/100);track($('#'+id));$('#'+id+'Value').textContent=$('#'+id).value+'%'};
function localize(){
 document.documentElement.lang=Languages.code;
 document.title=(Languages.code.startsWith('zh')?'Snake the Box · 蛇箱':'Snake the Box')+'  v0.9.4.3';
 canvas.setAttribute('aria-label',document.title);
 for(const [selector,k] of Object.entries({'.hud-panel:first-child span':'steps','.hud-panel:nth-child(2) span':'medals','#finishClose':'explore','.mapWindow h2':'atlas','#locate':'locate','#resumeButton':'resume','#restore':'restore','#titleButton':'title','#ok':'ok','#cancel':'cancel','#skip':'close','#language':'name'}))$(selector).textContent=t(k);
 for(const [sel,key] of [['#pauseButton','pause'],['#backstep','undo'],['#mapButton','map']])$(sel).setAttribute('aria-label',t(key));
 for(const [id,k] of [['music','music'],['sound','sfx'],['bend','bend']])$('#'+id).parentNode.firstChild.data=t(k);
 $('#curve').parentNode.lastChild.data=' '+t('curve');
 $('#idle').lastChild.data=' '+t('undo');
 $('#mapButton span').firstChild.data=t('map')+' ';
 $('#deadCard').firstChild.data=t('retry')+' ';
 $('#rescue').textContent=t('undo')+' R';
 $('#completion').firstChild.data=t('win')+' ';
 $('#pauseTitle').textContent=lobby()?t('settings'):t('pause');
 $('#leave').textContent=t('leave');
 paintSettings();padHints(padUI)
}
localize();
if(nativeScreen)applyVideo([0,1,2].includes(Save.data.desktopMode)?Save.data.desktopMode:2,viewportH(),true);
const glassUI=composeDisplay(tube,uiCurve);
resize();reveal();hud();startFilm('intro');if(nativeScreen)AUDIO.resume();requestAnimationFrame(tick);
window.__WORLD={get game(){return game},move,undo,pause,toggleMap,hideOverlay,get data(){return D},visited,playtest:()=>clone(sample),get medals(){return [...earned]},get endKnown(){return endKnown}};
})();
