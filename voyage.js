// Cross-room rules live above the original per-tile simulation.
(function(root){
'use strict'
const {Engine,K,point,clone,dxy}=typeof module==='object'?require('./engine.js'):root.SnakeEngine
const directions=['right','down','left','up']
const {board,boxes,goals,finish}= (typeof module==='object'?require('./world-data.js'):root.SNAKE_WORLD).atlas
const bit=(mask,i)=>Math.floor(mask/2**i)%2===1
class Voyage extends Engine{
 constructor(data,saved){
  super(data,saved)
  this.state.quest??={started:false,traces:0,seals:0,links:0,phase:1,feeds:0,chests:0,gems:0,normal:false,trueEnd:false}
  this.ends=new Set(Object.keys(data.terms))
  this.found=new Map(data.secrets.map(r=>[r.portal,r]))
 }
 get q(){return (this.other||this.state).quest}
 get count(){const n=k=>k.toString(2).split('1').length-1;return 15*n(this.q.chests)+n(this.q.gems)}
 positions(){
  const c=point(this.data.axis),a={'-1':{x:0,y:0}}
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
   const i=this.state.objects[K(c.x+x,c.y+y)]?.world?.island
   if(i!=null)a[i]={x,y}
  }
  return a
 }
 linked(k){
  const sockets=this.data.docks,p=sockets[k]
  if(!p||this.q.phase!==4)return null
  const pos=this.positions(),u=pos[p.z],[dx,dy]=dxy[directions[p.d]]
  if(!u)return null
  for(const [j,v] of Object.entries(sockets)){
   const b=pos[v.z]
   if(b&&b.x===u.x+dx&&b.y===u.y+dy&&v.d===(p.d+2)%4)return j
  }
  return null
 }
 need(z){return (1<<z)|(1<<((z+1)%4))}
 awake(z){return (this.q.feeds&this.need(z))===this.need(z)}
 neighbor(k,x,y){
  const p=point(k),dest=K(p.x+x,p.y+y),D=this.data
  if(this.room(k)===this.room(dest))return dest
  if(D.way[k])return D.way[k]
  if(D.docks[k])return this.linked(k)||'blocked'
  if(D.seams[k]){
   const b=D.seams[k],t=D.terrain[k]?.group?D.terrain[k]:D.terrain[b]
   if(t?.group&&!this.aligned(t))return 'blocked'
   return b
  }
  return 'blocked'
 }
 exitLength(k){
  const r=this.data.rooms[this.room(k)]
  return !(r?.end===k||r?.bridge===k||r?.trial&&k===K(r.x+6,r.y+8))||this.len===1||this.state.cracks[this.state.head]===1
 }
 open(k){
  const D=this.data
  if(D.docks[k])return !!this.linked(k)
  if(!this.q.started&&this.room(k)===D.hub&&D.seams[k]&&this.room(D.seams[k])!==D.seal.id)return false
  const lock=D.locks[k]
  if(lock){
   if(lock.mode==='after')return this.q.normal
   if(lock.mode==='home')return bit(this.q.seals,lock.z)
   if(lock.mode==='start')return !bit(this.q.traces,lock.bit)||this.room(this.state.head)!==this.room(k)
   return this.room(this.state.head)!==this.room(k)
  }
  const r=D.rooms[this.room(k)]
  if(r?.dock===1&&k===r.gate)return this.room(this.state.head)!==r.id||this.awake(r.zone)&&!bit(this.q.chests,r.zone)
  if(r?.dock===0&&k===r.gate)return this.room(this.state.head)!==r.id||!bit(this.q.feeds,r.zone)
  if(k===D.center)return false
  return this.exitLength(k)&&super.open(k)
 }
 pass(k){
  if(!this.floor.has(k))return false
  const D=this.data,r=D.rooms[this.room(k)]
  if(D.seams[k]&&this.room(k)===D.hub||D.locks[k]||k===D.center||D.docks[k]||D.entrances[k]!=null||r?.gate===k)return this.open(k)
  return super.pass(k)
 }
 beginFold(){
  if(this.room(this.state.head)!==this.data.seal.id||this.q.phase!==2||this.q.links!==15)return false
  this.q.phase=3
  this.q.map={p:finish,boxes:boxes.slice(),undo:[]}
  this.history=[];return true
 }
 mapMove(dir){
  const m=this.q.map,d={up:-9,down:9,left:-1,right:1}[dir]
  if(!m||!d)return false
  const ok=p=>board[Math.floor(p/9)]?.[p%9]==='.'
  const p=m.p+d,i=m.boxes.indexOf(p)
  if(!ok(p)||i>=0&&(!ok(p+d)||m.boxes.includes(p+d)))return false
  m.undo.push([m.p,m.boxes.slice()]);m.p=p;this.state.steps++
  this.events=[]
  if(i>=0){m.boxes[i]+=d;this.event('push',this.state.head)}
  if(p===finish&&goals.every(t=>m.boxes.includes(t))){
   delete this.q.map;this.q.phase=4
   this.state.head=this.data.axis
   Object.assign(this.state.objects,clone(this.data.worldPieces))
   this.history=[];this.event('rebirth',this.state.head)
  }
  return true
 }
 undo(){
  if(this.q?.map){
   const m=this.q.map,last=m.undo.pop()
   if(!last)return false
   ;[m.p,m.boxes]=last;this.state.steps--;return true
  }
  const log=this.history.at(-1)
  if(!super.undo())return false
  if(log?.progress)this.state.quest=log.progress
  return true
 }
 move(dir){
  if(this.q.phase===3)return this.mapMove(dir)
  const s=this.state,D=this.data,r=D.rooms[this.room(s.head)],q=this.q
  const old=s.head,[dx,dy]=dxy[dir],to=this.neighbor(old,dx,dy)
  this.events=[]
  if((r.trial||r.secret)&&old===r.entry&&dir==='left'){
   if(this.history.at(-1)?.portalEntry)return this.undo()
  }
  if(r===D.core){
   const item=s.objects[to]
   if(item?.world?.island!=null){
    const a=point(D.axis),b=point(to)
    if((b.x+dx===a.x&&b.y+dy===a.y)||Math.max(Math.abs(b.x+dx-a.x),Math.abs(b.y+dy-a.y))>2)return false
   }
  }
  if(!super.move(dir))return false
  if(s.dead)return true
  const log=this.history.at(-1),k=s.head,term=D.terms[k],z=D.gates[k],hide=this.found.get(k)
  const mark=()=>{log.progress??=clone(q)}
  const jump=(dest,type,i)=>{
   this.event('portal',s.head,{color:D.color[i]})
   s.head=dest
   this.event('portal',dest,{color:D.color[i],arrival:true})
   this.event(type,dest,{i})
  }
  if(!q.started&&r.id===D.hub&&this.room(k)===D.seal.id){mark();q.started=true}
  if(D.runes[k]!=null&&!bit(q.traces,D.runes[k])){
   mark();q.traces|=1<<D.runes[k];this.event('rune',k,{i:D.runes[k]})
  }
  if(term?.type==='seal'&&((q.traces>>(4*term.z)&15)!==15||bit(q.seals,term.z)))return true
  if(term){
   const {type,z,number}=term
   if(type==='feed'&&bit(q.feeds,z)||type==='chest'&&bit(q.chests,z))return true
   mark()
   if(type==='seal'){q.seals|=1<<z;if(q.seals===15)q.phase=2}
   if(type==='trial'){q.links|=1<<z;delete q.from}
   if(type==='feed')q.feeds|=1<<z
   if(type==='chest')q.chests|=1<<z
   if(type==='gem'){if(!bit(q.gems,number))q.gems+=2**number;delete q.from}
   if(type==='gem'||type==='trial')jump(type==='gem'?D.secrets[number].portal:D.arrival,type,z)
   else this.event(type,k,{i:z})
  }else if((z!=null&&q.phase===2&&!bit(q.links,z))||(hide&&q.normal&&!bit(q.gems,hide.star))){
   mark();q.from=k;log.portalEntry=true
   const dest=hide||D.trials[z]
   jump(dest.entry,'enter',dest.zone)
  }else if(r===D.core&&s.head===D.axis&&q.chests===15&&(!q.normal||this.count===100&&!q.trueEnd)){
   mark()
   const truth=q.normal&&this.count===100
   if(truth)q.trueEnd=true
   q.normal=true;this.event(truth?'truth':'ending',k)
  }
  return true
 }
 // Explicit retreat is also available from a trial's pause menu.
 retreat(){
  if(!this.q.from)return false
  const idx=this.history.findLastIndex(a=>a.portalEntry)
  if(idx<0)return false
  while(this.history.length>idx)this.undo()
  return true
 }
}
Object.assign(Voyage,{board,boxes,goals,finish,directions,bit})
if(typeof module==='object')module.exports=Voyage;else root.Voyage=Voyage
})(globalThis)
