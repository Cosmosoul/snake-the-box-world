/* Worldfold runtime. Original movement and material rendering are deliberately reused.
   The scene streamer owns room persistence, traversal, circuits, save and audio. */
(function(){
'use strict';
const D=window.WORLD_DATA;
const KEY='snake-the-box-worldfold-1';
const deep=o=>JSON.parse(JSON.stringify(o));
const posEq=(a,b)=>a&&b&&a.roomId===b.roomId&&a.x===b.x&&a.y===b.y;
const base={initPlay,findAdjacent,findAdjacentP,findPortalPair,isPassage,getDoorOpen,tryMove,makeUndoSnapshot,restoreUndo,drawRoomScene,moveShadow,updateHud,updateHudSize,checkWin,openBigMap,doUndo};
const EDGE=Object.fromEntries(D.edges.map(e=>[e.id,e]));
const regionKeys=['growth','number','fold','space','mirror','pigment'];
const roomBy=id=>getRoomP(id);
const colorOf=e=>!e||e.type==='bottle'?null:e.type==='head'?'white':e.type==='shadowHead'?'black':e.color;
const matchTarget=(r,x,y,c)=>{
 if(colorOf(entityAt(r.id,x,y))===c)return true;
 const o=r.objects[y]&&r.objects[y][x];
 if(o&&o.o==='portal'){const p=findPortalPair(o.code,r.id,x,y);if(p&&colorOf(entityAt(p.roomId,p.x,p.y))===c)return true;}
 return false;
};
const targetList=lv=>lv.rooms.flatMap(r=>r.terrain.flatMap((row,y)=>row.map((t,x)=>t&&t.t==='target'?{room:r,x,y,color:t.color,signal:t.signal}:null).filter(Boolean)));
const W=window.WORLD={
 active:'world',entrySide:'source',states:{},worldState:null,signals:new Set(),visited:new Set(),seen:new Set(),exitPoints:{},lastAnchor:{roomId:'atrium',x:5,y:4},
 started:false,ended:false,saveTimer:0,busyUntil:0,dialog:null,worldUndo:[],localUndo:{},suppress:false,skipAnim:false,events:[],
 core(k){return D.coreRequirements[k].every(x=>this.signals.has(x));},
 ready(){return regionKeys.every(k=>this.core(k));},
 finReady(){return this.ready()&&D.finalFolds.every(k=>this.signals.has(k));},
 edgeOpen(id){const e=EDGE[id];if(!e||!e.gate)return true;const g=e.gate;return g.kind==='length'?playerLen()===g.n:g.kind==='signal'?this.signals.has(g.key):g.kind==='core'?this.core(g.key):g.kind==='final'?this.ready():false;},
 capture(){return {level:deep(G.level),head:deep(G.head),path:deep(G.path),bodyColors:[...G.bodyColors],shadows:deep(G.shadows||[]),facing:G.facing,roomId:G.roomId,steps:G.steps,wbRooms:[...(G.wbRooms||[])],pendingDeath:!!G.pendingDeath,dead:!!G.dead};},
 restore(s){G.level=deep(s.level);G.head=deep(s.head);G.path=deep(s.path);G.bodyColors=[...s.bodyColors];G.shadows=deep(s.shadows||[]);G.shadow=G.shadows[0]||null;G.facing=s.facing;G.roomId=s.roomId;G.steps=s.steps||0;G.wbRooms=[...(s.wbRooms||[])];G.win=false;G.paused=false;G.dead=false;G.pendingDeath=false;G.deathReason=null;G.deathDelay=0;G.stuck=false;G.effects=[];G.transition=null;G.doorAnim={};G.showBigMap=false;G.screen='playing';G.undoStack=[];},
 startFresh(){this.active='world';this.states={};this.worldState=null;this.signals=new Set();this.visited=new Set(['atrium']);this.seen=new Set();this.exitPoints={};this.lastAnchor={roomId:'atrium',x:5,y:4};this.ended=false;this.localUndo={};this.worldUndo=[];base.initPlay.call(window,D.overworld);G.screen='playing';G.shadows=G.shadows||[];G.shadow=G.shadows[0]||null;},
 load(){let s;try{s=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){return false;}if(!s||s.v!==1||!s.worldState)return false;
  try{this.active=s.active||'world';this.entrySide=s.entrySide||'source';this.states=s.states||{};this.worldState=s.worldState;this.signals=new Set(s.signals||[]);this.visited=new Set(s.visited||['atrium']);this.seen=new Set(s.seen||[]);this.exitPoints=s.exitPoints||{};this.lastAnchor=s.lastAnchor||{roomId:'atrium',x:5,y:4};this.ended=!!s.ended;this.restore(this.active==='world'?this.worldState:this.states[this.active]);return true;}catch(e){console.warn('Worldfold save could not be restored',e);return false;}
 },
 write(){if(!this.started||!G.level||!G.head||this.suppress)return;
  try{if(G.dead||G.pendingDeath)return;if(this.active==='world')this.worldState=this.capture();else this.states[this.active]=this.capture();
   localStorage.setItem(KEY,JSON.stringify({v:1,active:this.active,entrySide:this.entrySide,states:this.states,worldState:this.worldState,signals:[...this.signals],visited:[...this.visited],seen:[...this.seen],exitPoints:this.exitPoints,lastAnchor:this.lastAnchor,ended:this.ended}));
  }catch(e){console.warn('Worldfold storage unavailable',e);}
 },
 queueSave(){clearTimeout(this.saveTimer);if(!this.suppress)this.saveTimer=setTimeout(()=>this.write(),250);},
 appear(c='white'){if(this.skipAnim)return;this.busyUntil=performance.now()+180;const veil=document.getElementById('wfVeil');veil.style.setProperty('--glow',D.palette[c]||COLOR_HEX[c]||'#f2ede4');veil.classList.remove('wf-flash');void veil.offsetWidth;veil.classList.add('wf-flash');},
 begin(force=false){if(this.started)return;this.started=true;AUDIO.resume();if(force||!this.load())this.startFresh();document.getElementById('titleScreen').classList.add('hidden');document.body.classList.add('wf-playing');G.screen='playing';G.paused=false;this.closeDialog();this.noteVisit();Ambience.set(this.region());Ambience.start();this.update();this.queueSave();},
 region(){return this.active==='world'?(D.meta[G.roomId]?.region||'root'):(D.meta[D.archByFold[this.active]?.room]?.region||D.folds[this.active]?.region||'root');},
 noteVisit(){if(this.active==='world'){this.visited.add(G.roomId);for(const a of D.meta[G.roomId].arches)this.seen.add(a.fid);}this.update();},
 mark(id,where){if(this.signals.has(id))return false;this.signals.add(id);this.events.push({id,at:Date.now()});if(this.events.length>60)this.events.shift();if(!this.suppress){AUDIO.sfxRelay(id);if(where)addEffect({kind:'portalFx',roomId:where.roomId,x:where.x,y:where.y,color:'green',t:0,dur:.7});this.update();this.queueSave();}return true;},
 check(){if(!this.started||!G.level||G.dead||G.pendingDeath)return;
  if(this.active==='world'){
    const list=targetList(G.level),groups=new Map();for(const p of list){if(!p.signal)continue;(groups.get(p.signal)||groups.set(p.signal,[]).get(p.signal)).push(p);}
    for(const [sig,pts] of groups){if(!this.signals.has(sig)&&pts.every(p=>matchTarget(p.room,p.x,p.y,p.color)))this.mark(sig,{roomId:pts[0].room.id,x:pts[0].x,y:pts[0].y});}
    if(!this.ended&&G.head.roomId===D.finalRoom&&G.head.x===D.finalCell.x&&G.head.y===D.finalCell.y&&this.finReady())this.finish();
  }else{
    const ts=targetList(G.level);if(ts.length&&ts.every(p=>matchTarget(p.room,p.x,p.y,p.color))){
      if(this.mark(this.active,G.head)){this.planExit();if(!this.suppress){this.appear(this.region());AUDIO.sfxCompletion();}}
    }
  }
 },
 planExit(){const fid=this.active;if(!D.shortcuts[fid]||this.exitPoints[fid])return;const r=roomBy(G.head.roomId),candidates=[];for(let y=1;y<r.h-1;y++)for(let x=1;x<r.w-1;x++)if(!r.terrain[y][x]&&!r.objects[y][x]&&!entityAt(r.id,x,y))candidates.push({roomId:r.id,x,y,d:Math.abs(x-G.head.x)+Math.abs(y-G.head.y)});candidates.sort((a,b)=>a.d-b.d);if(candidates.length)this.exitPoints[fid]=candidates[0];},
 enter(fid,far=false){if(!this.started||this.active!=='world'||!D.folds[fid])return;this.worldState=this.capture();this.worldUndo=G.undoStack.slice();this.active=fid;this.entrySide=far?'far':'source';this.seen.add(fid);if(this.states[fid])this.restore(this.states[fid]);else{base.initPlay.call(window,D.folds[fid]);G.screen='playing';G.shadow=G.shadows[0]||null;}G.undoStack=this.localUndo[fid]||[];if(far&&this.signals.has(fid)){const ep=this.exitPoints[fid];if(ep&&roomBy(ep.roomId)&&!roomBy(ep.roomId).objects[ep.y][ep.x]){G.head={roomId:ep.roomId,x:ep.x,y:ep.y};G.roomId=ep.roomId;G.path=[deep(G.head)];G.bodyColors=[];G.undoStack=[];}}G.paused=false;G.win=false;this.appear(this.region());AUDIO.sfxThreshold();Ambience.set(this.region());this.update();this.queueSave();},
 leave(which='return'){if(this.active==='world')return;const fid=this.active,entry=this.entrySide,valid=!G.dead&&!G.pendingDeath;if(valid){this.states[fid]=this.capture();this.localUndo[fid]=G.undoStack.slice(-160);}this.active='world';this.restore(this.worldState);G.undoStack=this.worldUndo||[];if((which===true||which==='far')&&D.shortcuts[fid]&&this.signals.has(fid)){const a=D.farByFold[fid];this.warp(D.shortcuts[fid],a);}else if(which==='near'&&entry==='far'){const a=D.archByFold[fid];this.warp(a.room,a);}this.entrySide='source';this.appear(this.region());AUDIO.sfxThreshold();Ambience.set(this.region());this.update();this.queueSave();},
 warp(id,at=null){const m=D.meta[id],r=roomBy(id);if(!m||!r)return;const p=at&&!r.objects[at.y][at.x]?at:(m.wells[0]||{x:5,y:4});G.head={roomId:id,x:p.x,y:p.y};G.roomId=id;G.path=[deep(G.head)];G.bodyColors=[];G.facing='down';G.effects=[];G.transition=null;G.pendingDeath=false;G.dead=false;this.lastAnchor=deep(G.head);this.refreshSprings(id);this.noteVisit();},
 refreshSprings(id){const r=roomBy(id);if(!r)return;for(const s of D.meta[id].springs){if(!r.objects[s.y][s.x]&&!entityAt(id,s.x,s.y))r.objects[s.y][s.x]={o:'bean',color:s.color};}},
 afterMove(old){if(!this.started||!G.head||G.pendingDeath||G.dead)return;
  if(this.active==='world'){
   const m=D.meta[G.head.roomId];if(!m)return;
   if(old.roomId!==G.head.roomId){this.noteVisit();Ambience.set(m.region);AUDIO.sfxBoundary();}
   const well=m.wells.find(p=>p.x===G.head.x&&p.y===G.head.y);
   if(well){const had=G.bodyColors.length;G.bodyColors=[];G.path=[deep(G.head)];this.lastAnchor=deep(G.head);this.refreshSprings(G.roomId);if(had)AUDIO.sfxWell();}
   const arch=m.arches.find(a=>a.x===G.head.x&&a.y===G.head.y);if(arch){this.enter(arch.fid);return;}const far=m.farArches.find(a=>a.x===G.head.x&&a.y===G.head.y&&this.signals.has(a.fid));if(far){this.enter(far.fid,true);return;}
  }else{
   const ent=G.level.start;
   if(this.signals.has(this.active)&&G.head.roomId===ent.roomId&&G.head.x===ent.x&&G.head.y===ent.y){this.leave('near');return;}
   const ep=this.exitPoints[this.active];if(this.signals.has(this.active)&&posEq(G.head,ep)){this.leave('far');return;}
  }
  this.check();this.update();this.queueSave();
 },
 move(dir){if(!this.started||this.dialog||G.paused||G.win||G.dead||G.pendingDeath||(!this.skipAnim&&performance.now()<this.busyUntil)||G.transition?.active)return false;
  const old=deep(G.head),steps=G.steps,where=this.active;
  // A folded chamber is a retained spatial state, not a one-shot level.
  base.tryMove.call(window,dir);
  const moved=G.steps!==steps||!posEq(old,G.head);if(moved){if(!this.suppress&&G.steps%2===0)AUDIO.sfxStep();this.afterMove(old);}else if(!this.suppress&&where===this.active)AUDIO.sfxBump();
  return moved;
 },
 undo(){if(!G.undoStack.length||this.dialog)return false;const s=G.undoStack.pop();G.dead=false;G.pendingDeath=false;G.transition=null;window.restoreUndo(s);G.shadow=G.shadows?.[0]||null;this.check();if(!this.suppress)AUDIO.sfxUndo();this.update();this.queueSave();return true;},
 reset(){if(!this.started)return;if(this.active!=='world'){base.initPlay.call(window,D.folds[this.active]);G.screen='playing';G.shadow=G.shadows[0]||null;G.win=false;G.dead=false;G.paused=false;G.undoStack=[];if(this.signals.has(this.active))this.planExit();}
  else{const rid=G.roomId,r=G.level.rooms.findIndex(o=>o.id===rid),orig=D.overworld.rooms.find(o=>o.id===rid);if(r<0||!orig)return;G.level.rooms[r]=deep(orig);const p=D.meta[rid].wells[0]||{x:5,y:4};G.head={roomId:rid,x:p.x,y:p.y};G.roomId=rid;G.path=[deep(G.head)];G.bodyColors=[];G.transition=null;G.effects=[];G.pendingDeath=false;G.dead=false;G.win=false;G.paused=false;G.undoStack=[];if(rid==='mirror'){const sh=D.overworld.shadows[0];G.shadows=[{idx:0,head:{roomId:sh.roomId,x:sh.x,y:sh.y},path:[{roomId:sh.roomId,x:sh.x,y:sh.y}],bodyColors:[],facing:sh.facing,dead:false}];G.shadow=G.shadows[0];}this.refreshSprings(rid);}
  G.doorAnim={};this.appear(this.region());AUDIO.sfxUndo();this.update();this.queueSave();},
 recall(){if(!this.started)return;if(this.active!=='world'){this.leave(false);return;}this.warp(this.lastAnchor.roomId||'atrium');this.appear(this.region());AUDIO.sfxThreshold();this.queueSave();},
 recover(){if(!this.started||!G.dead)return;document.getElementById('loseModal')?.classList.remove('active');if(!this.undo())this.reset();},
 finish(){this.ended=true;if(this.suppress)return;this.write();AUDIO.sfxCompletion(true);this.appear('final');this.showDialog('end');},
 drawGate(c,x,y,s,t,open,now){const edge=EDGE[t.wgate];if(!edge||edge.gate.kind==='length'){drawDoor(c,x,y,s,t.n,open);return;}const g=edge.gate,cl=COLOR_HEX[g.color]||'#f2ede4';c.save();const a=Math.max(0,Math.min(1,open));c.fillStyle='rgba(5,9,18,.66)';c.fillRect(x+4,y+4,s-8,s-8);let sockets=g.kind==='final'?regionKeys:[g.key];let n=sockets.length;const dx=s/n;
  if(a<.98){const hh=(s-10)*(1-a);c.fillStyle='#242c37';c.strokeStyle='#070a11';c.lineWidth=3;c.beginPath();c.rect(x+5,y+5,s-10,hh/2);c.rect(x+5,y+s-5-hh/2,s-10,hh/2);c.fill();c.stroke();}
  c.strokeStyle=cl;c.lineWidth=2;c.shadowBlur=10;c.shadowColor=cl;c.strokeRect(x+5,y+5,s-10,s-10);c.shadowBlur=0;
  sockets.forEach((k,i)=>{const ok=g.kind==='final'?this.core(k):g.kind==='core'?this.core(k):this.signals.has(k);const sc=g.kind==='final'?(D.palette[k]||cl):cl;const cx=x+dx*(i+.5),cy=y+s*.5,rad=n>1?Math.min(5,dx*.37):8;c.beginPath();c.arc(cx,cy,rad,0,6.283);c.fillStyle=ok?sc:'#141820';c.fill();c.strokeStyle=sc;c.stroke();if(ok){c.shadowColor=sc;c.shadowBlur=12;c.fill();c.shadowBlur=0;}});c.restore();
 },
 ring(c,x,y,color,now,required,solved,type='arch'){const px=x*CELL,py=y*CELL,midX=px+CELL*.5,midY=py+CELL*.5,cl=COLOR_HEX[color]||color||'#f2ede4';c.save();const glow=solved?1:.45+Math.sin(now*2+x*.7)*.13;
  c.fillStyle=solved?'rgba(0,18,18,.42)':'rgba(5,8,13,.55)';c.strokeStyle='#090d15';c.lineWidth=3;c.beginPath();c.roundRect(px+9,py+9,CELL-18,CELL-18,10);c.fill();c.stroke();
  c.strokeStyle=cl;c.globalAlpha=glow;c.lineWidth=required?3.2:1.7;c.shadowBlur=solved?18:7;c.shadowColor=cl;c.beginPath();c.arc(midX,midY,CELL*.32,now*.52,now*.52+Math.PI*1.55);c.stroke();c.beginPath();c.arc(midX,midY,CELL*.25,-now*.65,-now*.65+Math.PI*1.45);c.stroke();c.shadowBlur=0;c.globalAlpha=1;
  if(type==='well'){c.strokeStyle='#cbdfe0';c.lineWidth=2;c.beginPath();for(let a=0;a<4;a++){const q=a*Math.PI/2+now*.25;c.moveTo(midX+Math.cos(q)*16,midY+Math.sin(q)*16);c.lineTo(midX+Math.cos(q)*7,midY+Math.sin(q)*7);}c.stroke();}
  else if(type==='exit'){c.fillStyle=cl;c.beginPath();c.moveTo(midX-10,midY-7);c.lineTo(midX+11,midY);c.lineTo(midX-10,midY+7);c.closePath();c.fill();}
  else{c.fillStyle=solved?cl:'#121a23';c.strokeStyle=cl;c.lineWidth=1.6;c.beginPath();c.moveTo(midX,midY-10);c.lineTo(midX+10,midY);c.lineTo(midX,midY+10);c.lineTo(midX-10,midY);c.closePath();c.fill();c.stroke();if(required){for(let i=0;i<4;i++){const a=i*Math.PI/2;c.fillRect(midX+Math.cos(a)*27-2,midY+Math.sin(a)*27-2,4,4);}}}
  c.restore();
 },
 overlay(c,room,now){if(!this.started)return;if(this.active==='world'){
  const m=D.meta[room.id];if(!m)return;
  // Floor inlays form visible circuit language and echo a gate's color; they do not add UI text.
  c.save();for(const r of m.relays){const ok=this.signals.has(r.signal),cl=COLOR_HEX[r.color]||'#fff';c.strokeStyle=cl;c.globalAlpha=ok?.7:.22;c.lineWidth=2;c.setLineDash(ok?[]:[6,7]);const cx=(r.x+.5)*CELL,cy=(r.y+.5)*CELL;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx,cy-14);c.lineTo(cx+18,cy-14);c.stroke();c.setLineDash([]);c.globalAlpha=1;if(ok){c.fillStyle=cl;c.shadowColor=cl;c.shadowBlur=10;c.fillRect(cx+16,cy-16,5,5);c.shadowBlur=0;}}c.restore();
  for(const d of m.decor){if(d.kind==='atlasSocket'){c.save();c.strokeStyle=COLOR_HEX[d.color];c.lineWidth=3;c.globalAlpha=.6;c.strokeRect(d.x*CELL+17,d.y*CELL+17,CELL-34,CELL-34);c.restore();}}
  if(room.id==='cart'){c.save();c.strokeStyle=COLOR_HEX.purple;c.globalAlpha=.45;c.lineWidth=3;c.setLineDash([4,5]);c.beginPath();c.moveTo(5.5*CELL,2.5*CELL);c.lineTo(5.5*CELL,4.5*CELL);c.lineTo(8.5*CELL,4.5*CELL);c.stroke();c.setLineDash([]);c.restore();}
  for(const s of m.springs){c.save();c.strokeStyle=COLOR_HEX[s.color]||'#ddd';c.globalAlpha=.34;c.lineWidth=2;c.strokeRect(s.x*CELL+15,s.y*CELL+15,CELL-30,CELL-30);c.restore();}
  for(const p of m.wells)this.ring(c,p.x,p.y,'white',now,false,true,'well');
  for(const a of m.arches)this.ring(c,a.x,a.y,a.color,now,a.required,this.signals.has(a.fid));for(const a of m.farArches)this.ring(c,a.x,a.y,a.color,now,false,this.signals.has(a.fid),'exit');
  if(room.id===D.finalRoom)this.ring(c,D.finalCell.x,D.finalCell.y,'white',now,true,this.finReady(),'exit');
 }else{const s=G.level.start;if(room.id===s.roomId)this.ring(c,s.x,s.y,'white',now,false,true,'exit');const p=this.exitPoints[this.active];if(p&&room.id===p.roomId&&this.signals.has(this.active))this.ring(c,p.x,p.y,'green',now,true,true,'exit');}
 },
 update(){if(!this.started)return;const tag=document.getElementById('wfMark');const m=D.meta[this.active==='world'?G.roomId:D.archByFold[this.active]?.room];if(m)tag.style.setProperty('--region',D.palette[m.region]);tag.classList.toggle('wf-fold',this.active!=='world');
  for(const k of regionKeys)document.querySelector('[data-core="'+k+'"]')?.classList.toggle('lit',this.core(k));
  document.getElementById('wfReturn').classList.toggle('in-fold',this.active!=='world');this.paintMini();if(this.dialog==='map')this.paintMap();
 },
 mapDraw(c,w,h,detail){const scale=Math.min(w/7.5,h/7.4),cx=w/2,cy=h/2-4;const current=this.active==='world'?G.roomId:D.archByFold[this.active]?.room;
  const know=id=>this.visited.has(id)||D.edges.some(e=>(e.a===id&&this.visited.has(e.b))||(e.b===id&&this.visited.has(e.a)));
  c.clearRect(0,0,w,h);c.fillStyle='#050810';c.fillRect(0,0,w,h);
  const xy=id=>({x:cx+D.meta[id].x*scale,y:cy+D.meta[id].y*scale});
  for(const e of D.edges){if(!know(e.a)||!know(e.b)||(!this.visited.has(e.a)&&!this.visited.has(e.b)))continue;const a=xy(e.a),b=xy(e.b),open=this.edgeOpen(e.id);c.strokeStyle=open?'#64819a':'#49515d';c.lineWidth=detail?3:1.5;c.setLineDash(open?[]:[3,4]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.setLineDash([]);if(detail&&e.gate){c.fillStyle=COLOR_HEX[e.gate.color]||'#fafafa';c.globalAlpha=open?.85:.4;c.fillRect((a.x+b.x)/2-3,(a.y+b.y)/2-3,6,6);c.globalAlpha=1;}}
  for(const m of Object.values(D.meta)){if(!know(m.id))continue;const p=xy(m.id),s=scale*.64,was=this.visited.has(m.id),is=m.id===current;c.fillStyle=was?'#172533':'#0a0f17';c.strokeStyle=is?'#f2ede4':was?D.palette[m.region]:'#253241';c.lineWidth=is?(detail?3:2):1.2;c.beginPath();c.roundRect(p.x-s/2,p.y-s/2,s,s,detail?5:2);c.fill();c.stroke();
   if(was&&detail){let all=[...m.arches,...m.farArches],n=all.length;all.forEach((a,i)=>{const x=p.x+(i-(n-1)/2)*Math.min(11,s/(n+1)),y=p.y+(a.required?-4:5);c.beginPath();c.arc(x,y,a.required?3.2:2.2,0,6.283);c.fillStyle=this.signals.has(a.fid)?D.palette[m.region]:'#24303e';c.fill();c.strokeStyle=D.palette[m.region];c.stroke();});}
   if(is){c.shadowColor='#fff';c.shadowBlur=8;c.fillStyle='#f6f4e9';c.fillRect(p.x-3,p.y-3,6,6);c.shadowBlur=0;}
  }
  if(detail){for(const [fid,dest] of Object.entries(D.shortcuts)){if(!this.signals.has(fid)||!this.visited.has(dest))continue;const origin=D.archByFold[fid]?.room;if(!origin||!this.visited.has(origin))continue;const a=xy(origin),b=xy(dest);c.strokeStyle='#86e4d1';c.globalAlpha=.38;c.setLineDash([2,6]);c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2+20,(a.y+b.y)/2-24,b.x,b.y);c.stroke();c.setLineDash([]);c.globalAlpha=1;}}
 },
 paintMini(){const cvs=document.getElementById('wfMini');if(cvs){const c=cvs.getContext('2d');this.mapDraw(c,cvs.width,cvs.height,false);}},
 paintMap(){const cvs=document.getElementById('wfMapCanvas');if(cvs){const size=Math.min(680,Math.max(250,window.innerWidth-38),window.innerHeight-110);cvs.width=Math.round(size*devicePixelRatio);cvs.height=cvs.width;cvs.style.width=size+'px';cvs.style.height=size+'px';this.mapDraw(cvs.getContext('2d'),cvs.width,cvs.height,true);}},
 showDialog(name){this.dialog=name;G.paused=true;document.getElementById('wfPause').hidden=name!=='pause';document.getElementById('wfMap').hidden=name!=='map';document.getElementById('wfEnd').hidden=name!=='end';if(name==='map')this.paintMap();},
 closeDialog(){this.dialog=null;G.paused=false;for(const id of ['wfPause','wfMap','wfEnd'])document.getElementById(id).hidden=true;},
 toggleMap(){if(this.dialog==='map')this.closeDialog();else this.showDialog('map');AUDIO.sfxClick();},
};
// Single authoritative physical topology for surface rooms. The original dynamic
// WorldBox topology is unchanged inside a folded interior.
window.findAdjacent=function(lv,id,side){if(!lv?._world)return base.findAdjacent.call(window,lv,id,side);const l=D.meta[id]?.links[side];if(!l)return null;const r=lv.rooms.find(q=>q.id===l.to);return r?{roomId:r.id,room:r,lay:lv.layout.find(q=>q.roomId===r.id)}:null;};
window.findAdjacentP=function(lv,id,side){if(!lv?._world)return base.findAdjacentP.call(window,lv,id,side);return window.findAdjacent(lv,id,side);};
window.isPassage=function(lv,r,x,y){if(!lv?._world)return base.isPassage.call(window,lv,r,x,y);if(!isBorder(r,x,y))return false;const side=getBorderSide(r,x,y);if(!D.meta[r.id]?.links[side])return false;if(r.terrain[y][x]?.t==='wall')return false;return (side==='left'||side==='right')?y===4:x===5;};
// A miniature atlas selects the actual remote end of a portal. This is not a key:
// the portal reroutes immediately when the purple box is physically relocated.
window.findPortalPair=function(code,rid,x,y){
 if(!G.level?._world||!['atlas-hub','atlas-a','atlas-b'].includes(code))return base.findPortalPair.call(window,code,rid,x,y);
 const a=colorOf(entityAt('cart',6,4))==='purple',b=colorOf(entityAt('cart',8,4))==='purple';
 if(code==='atlas-hub')return b?{roomId:'mirror',x:5,y:2}:a?{roomId:'atlas',x:5,y:2}:null;
 if((code==='atlas-a'&&a&&!b)||(code==='atlas-b'&&b))return {roomId:'cart',x:5,y:2};
 return null;
};
window.getDoorOpen=function(room,x,y){const t=room.terrain[y]?.[x];return t?.wgate?W.edgeOpen(t.wgate):base.getDoorOpen.call(window,room,x,y);};
window.checkWin=function(){W.check();};
window.updateHud=function(){if(W.started)W.update();};
window.updateHudSize=function(){};
window.resetPlayHintTimer=function(){};
window.hidePlayHintNow=function(){};
window.makeUndoSnapshot=function(){return deep(base.makeUndoSnapshot.call(window));};
window.restoreUndo=function(s){base.restoreUndo.call(window,s);G.shadow=G.shadows?.[0]||null;if(hasWorldBoxes(G.level)){WorldBox.updateFrozenPositions(G.level);WorldBox.updateLayouts(G.level);}G.transition=null;};
window.moveShadow=function(dir){const sh=G.shadows||[];if(!sh.length)return;if(!G.level?._world)return base.moveShadow.call(window,dir);const active=sh.filter(q=>q.head?.roomId===G.head.roomId);if(!active.length)return;G.shadows=active;try{return base.moveShadow.call(window,dir);}finally{G.shadows=sh;G.shadow=sh[0]||null;}};
// A sparse, shared musical clock runs across room boundaries. Its harmonic mode
// and timbre change over time instead of restarting a loop at every puzzle.
const Ambience={region:'root',old:'root',change:0,step:0,next:0,timer:0,
 modes:{root:[48,55,60,62,67,69],growth:[45,52,57,60,64,67],number:[43,50,55,57,62,64],fold:[46,53,58,60,65,70],space:[41,48,53,57,60,65],mirror:[47,54,59,62,66,69],pigment:[44,51,56,60,63,68],final:[48,55,60,64,67,72]},
 set(r){if(this.region!==r){this.old=this.region;this.region=r;this.change=performance.now();}},
 start(){AUDIO.resume();AUDIO.stopMusic();if(this.timer||!AUDIO.ctx)return;this.next=AUDIO.ctx.currentTime+.08;this.tick();},
 stop(){clearTimeout(this.timer);this.timer=0;},
 hz(m){return 440*Math.pow(2,(m-69)/12);},
 tone(m,d,type,v,when){if(AUDIO.ctx&&AUDIO.musicGain)AUDIO.playMusic(this.hz(m),d,type,v,when);},
 tick(){if(!AUDIO.ctx)return;const current=AUDIO.ctx.currentTime;if(this.next<current-.5)this.next=current+.04;
  while(this.next<current+.22){const i=this.step++,mode=this.modes[this.region]||this.modes.root,old=this.modes[this.old]||mode,blend=Math.min(1,Math.max(0,(performance.now()-this.change)/3000)),m=blend<.7&&i%3===0?old:mode;
   const p=i%32;const bar=Math.floor(i/32);const offset=[0,2,1,3][bar%4];
   if(p===0||p===16){this.tone(m[(offset+Math.floor(p/16))%3]-12,4.4,'sine',.025,this.next);this.tone(m[(offset+2)%m.length]-12,3.7,'triangle',.013,this.next+.03);}
   if([3,9,14,21,27].includes(p)){const note=m[(offset+[0,3,1,4,2][[3,9,14,21,27].indexOf(p)])%m.length]+12;this.tone(note,1.15,'sine',.026,this.next);this.tone(note+12,.58,'triangle',.009,this.next+.21);}
   if(p===6||p===22){this.tone(m[(offset+4)%m.length],1.7,'triangle',.01,this.next);}
   this.next+=.31;
  }this.timer=setTimeout(()=>this.tick(),80);
 }};
let bumpAt=0;AUDIO.sfxBump=function(){const n=performance.now();if(n-bumpAt<115)return;bumpAt=n;this.playNote(88,.045,'triangle',.018);};
AUDIO.sfxBoundary=function(){this.playNote(110,.2,'sine',.035);this.playNote(277.18,.24,'sine',.018,.06);};
AUDIO.sfxThreshold=function(){this.resume();this.playNote(174.61,.25,'sine',.055);this.playNote(349.23,.33,'sine',.028,.07);this.playNote(523.25,.47,'triangle',.016,.13);};
AUDIO.sfxWell=function(){this.playNote(329.63,.22,'sine',.055);this.playNote(164.81,.28,'sine',.04,.08);};
AUDIO.sfxRelay=function(){this.resume();[261.63,329.63,392].forEach((f,i)=>this.playNote(f,.38,'triangle',.045,i*.065));};
AUDIO.sfxCompletion=function(final=false){this.resume();const notes=final?[220,261.63,329.63,392,523.25,659.25]:[293.66,440,587.33];notes.forEach((f,i)=>{this.playNote(f,.7,'sine',.035,i*.11);this.playNote(f*2,.45,'triangle',.012,i*.11+.03);});};
// Minimal interface: map, motion, undo, rewind and return are controls rather
// than puzzle hints. The world has no stage list, tooltips or written solutions.
const shell=document.createElement('div');shell.id='wfShell';shell.innerHTML=`
 <div id="wfVeil"></div>
 <div class="wf-hud" id="wfHud"><button id="wfMapBtn" class="wf-map-btn" aria-label="Map" title="M · Map"><canvas id="wfMini" width="148" height="148"></canvas></button><div id="wfMark" aria-label="World circuits"><div class="wf-emblem">◇</div><div class="wf-nodes">${regionKeys.map(k=>`<i data-core="${k}" style="--node:${D.palette[k]}"></i>`).join('')}</div></div><button id="wfPauseBtn" class="wf-icon" aria-label="Pause" title="Esc · Pause">Ⅱ</button></div>
 <div class="wf-actions"><button id="wfUndo" title="Z / R · Undo" aria-label="Undo">↶<kbd>Z</kbd></button><button id="wfReset" title="E · Restore" aria-label="Restore room">⟳<kbd>E</kbd></button><button id="wfReturn" title="Q · Return" aria-label="Return to anchor">↩<kbd>Q</kbd></button></div>
 <div class="wf-dpad" aria-label="Movement"><button data-dir="up">▲</button><button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button></div>
 <div id="wfPause" class="wf-overlay" hidden><div class="wf-panel"><div class="wf-panel-top"><span>Ⅱ</span><button data-close>×</button></div><button data-close>继续 / Resume</button><button id="wfPauseMap">地图 / Map</button><button id="wfPauseReturn">返回锚点 / Return</button><button id="wfPauseReset">重置空间 / Restore</button><div class="wf-volume"><label>音乐 / Music</label><input id="wfMusic" type="range" min="0" max="100" value="50"></div><div class="wf-volume"><label>音效 / Sound</label><input id="wfSfx" type="range" min="0" max="100" value="50"></div><div class="wf-keys"><span>WASD / ↑←↓→</span><span>Z · R ↶</span><span>E ⟳</span><span>Q ↩</span><span>M ◫</span><span>ESC Ⅱ</span></div><button id="wfNew">新旅程 / New journey</button></div></div>
 <div id="wfMap" class="wf-overlay" hidden><div class="wf-map-panel"><button data-close class="wf-map-close">×</button><canvas id="wfMapCanvas"></canvas></div></div>
 <div id="wfEnd" class="wf-overlay" hidden><div class="wf-panel wf-ending"><div class="wf-end-mark">◇</div><div class="wf-end-title">WORLD FOLDED</div><button data-close>继续探索 / Explore</button></div></div>`;document.body.appendChild(shell);
const ts=document.getElementById('titleScreen');ts.innerHTML=`<div class="wf-title-sigil"><div class="title-player"><div class="eye eye-l"></div><div class="eye eye-r"></div></div><span class="wf-orbit o1"></span><span class="wf-orbit o2"></span><span class="wf-orbit o3"></span></div><div class="title-letters wf-title-main"><span>S</span><span>N</span><span>A</span><span>K</span><span>E</span><span class="sp"></span><span>T</span><span>H</span><span>E</span><span class="sp"></span><span>B</span><span>O</span><span>X</span></div><div class="wf-subtitle">W O R L D F O L D</div><button id="wfStart" class="wf-start">${localStorage.getItem(KEY)?'继续探索 · CONTINUE':'进入世界 · BEGIN'}</button><div class="wf-title-keys">WASD  ·  ↑ ← ↓ →</div>`;
const $w=id=>document.getElementById(id);
$w('wfStart').addEventListener('click',e=>{e.stopPropagation();W.begin();});
$w('wfMapBtn').onclick=()=>W.toggleMap();$w('wfPauseBtn').onclick=()=>W.showDialog('pause');$w('wfUndo').onclick=()=>W.undo();$w('wfReset').onclick=()=>W.reset();$w('wfReturn').onclick=()=>W.recall();
$w('wfPauseMap').onclick=()=>W.showDialog('map');$w('wfPauseReturn').onclick=()=>{W.closeDialog();W.recall();};$w('wfPauseReset').onclick=()=>{W.closeDialog();W.reset();};
$w('wfNew').onclick=()=>{if(confirm('重新开始将清除当前探索存档。\nStart a new journey?')){localStorage.removeItem(KEY);W.closeDialog();W.startFresh();W.noteVisit();W.queueSave();}};
$w('wfMusic').value=Math.round((Save.data.musicVol??.5)*100);$w('wfSfx').value=Math.round((Save.data.sfxVol??.5)*100);$w('wfMusic').oninput=e=>AUDIO.setMusicVol(+e.target.value/100);$w('wfSfx').oninput=e=>AUDIO.setSfxVol(+e.target.value/100);
shell.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>W.closeDialog());
const keyDirs={w:'up',arrowup:'up',a:'left',arrowleft:'left',s:'down',arrowdown:'down',d:'right',arrowright:'right'};
let pressed=new Set(),repeatDir=null,repeatTimer=null;
function repeat(d){clearInterval(repeatTimer);repeatDir=d;repeatTimer=setInterval(()=>{if(repeatDir)W.move(repeatDir);},115);}
function stopRepeat(){clearInterval(repeatTimer);repeatTimer=null;repeatDir=null;pressed.clear();}
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;e.stopImmediatePropagation();if(!W.started){if(['enter',' ','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();W.begin();}return;}
 if(k==='escape'){e.preventDefault();if(W.dialog)W.closeDialog();else W.showDialog('pause');stopRepeat();return;}
 if(k==='m'){e.preventDefault();W.toggleMap();stopRepeat();return;}if(W.dialog)return;
 if(keyDirs[k]){e.preventDefault();if(!pressed.has(k)){pressed.add(k);W.move(keyDirs[k]);repeat(keyDirs[k]);}return;}
 if(e.repeat)return;if(['z','r',' '].includes(k)){e.preventDefault();W.undo();}else if(k==='e'){e.preventDefault();W.reset();}else if(k==='q'){e.preventDefault();W.recall();}
},true);
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(keyDirs[k]){pressed.delete(k);if(keyDirs[k]===repeatDir){clearInterval(repeatTimer);repeatTimer=null;repeatDir=null;const rest=[...pressed].at(-1);if(rest)repeat(keyDirs[rest]);}}},true);
window.addEventListener('blur',stopRepeat);document.addEventListener('visibilitychange',()=>{if(document.hidden){stopRepeat();W.write();}});window.addEventListener('pagehide',()=>W.write());window.addEventListener('resize',()=>{if(W.dialog==='map')W.paintMap();W.paintMini();});
shell.querySelectorAll('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();W.move(b.dataset.dir);repeat(b.dataset.dir);try{b.setPointerCapture(e.pointerId);}catch(_){}});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,stopRepeat);});
// Prevent old title/hub/level inputs from receiving pointer clicks.
window.addEventListener('click',e=>{if(!W.started&&!e.target.closest('#wfStart')&&e.target.closest('#titleScreen')){e.preventDefault();e.stopImmediatePropagation();W.begin();}},true);
setInterval(()=>{if(W.started&&G.dead&&!W.dialog)W.recover();},100);
// Testing hooks expose snapshots and mechanical primitives, never change the normal UI.
W.test={get G(){return G;},start:()=>{W.skipAnim=true;W.suppress=true;W.begin(true);},move:d=>{G.transition=null;return W.move(d);},room:id=>W.warp(id),enter:id=>W.enter(id),state:()=>({active:W.active,room:G.roomId,head:deep(G.head),body:G.bodyColors.slice(),signals:[...W.signals],visited:[...W.visited],dead:G.dead,pending:G.pendingDeath,steps:G.steps}),reset:()=>W.reset(),undo:()=>W.undo(),restore:s=>W.restore(s),snapshot:()=>W.capture(),check:()=>W.check(),end:()=>W.leave(false),get D(){return D;}};
})();
