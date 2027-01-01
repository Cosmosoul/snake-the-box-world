/* Pure, deterministic logic for the single continuous world. Browser and tests
   execute this same module. Original Snake the Box semantics are preserved:
   colored tail order, self-cut, exact-length doors, portal alias, pigment,
   bombs, numbered crumble, and grid Sokoban pushing. */
(function(root){
'use strict';
const K=(x,y)=>x+','+y, point=k=>{const [x,y]=k.split(',').map(Number);return {x,y}}, clone=x=>JSON.parse(JSON.stringify(x));
const dxy={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
class Engine{
 constructor(data,state=null){this.data=data;this.feeds=Object.entries(data.circuits||{});this.address=data.rooms?new Map():null;this.floor=new Set(data.floor);this.walls=new Set(data.walls);this.portals={};for(const [k,o] of Object.entries(data.objects))if(o.o==='portal')(this.portals[o.code]??=[]).push(k);this.history=[];this.reset(state);}
 reset(saved){this.state=saved?clone(saved):{head:K(this.data.start.x,this.data.start.y),facing:this.data.start.facing,tail:[],colors:[],objects:clone(this.data.objects),cracks:Object.fromEntries(Object.entries(this.data.terrain).filter(([k,t])=>t.t==='crumble').map(([k,t])=>[k,t.n])),steps:0,dead:false,won:false,post:false,shadows:clone(this.data.shadows||{}),medals:[]};if(!saved&&this.data.body)Object.assign(this.state,clone(this.data.body));this.history=[];this.events=[];this.recompute();}
 get len(){return this.state.colors.length+1}
 get head(){return point(this.state.head)}
 at(k){const s=this.state;if(k===s.head)return {type:'head',color:this.other?'purple':'white'};const i=s.tail.indexOf(k);if(i>=0)return {type:'body',color:s.colors[i],i};const sh=this.other||s.shadows?.[this.room(k)];
  if(sh&&!sh.dead&&!s.post){
   if(sh.head===k)return {type:'partner',color:this.other?'white':'purple'};
   const j=sh.tail.indexOf(k);if(j>=0)return {type:'segment',i:j,color:sh.colors[j],sh}
  }
  const o=s.objects[k];if(!o)return null;if(o.o==='box'||o.o==='paintbottle')return {type:o.o==='box'?'box':'bottle',color:o.color,o};if(o.o==='portal'&&o.coveredBox)return {type:'box',color:o.coveredBox.color,o:o.coveredBox,covered:true};return null}
 pair(k,o=this.state.objects[k]){if(o?.o!=='portal')return null;return this.portals[o.code]?.find(p=>p!==k)||null}
 tryPortal(k){
  const p=this.pair(k);
  if(!p||this.state.objects[p]?.o!=='portal'||this.at(p)||!this.pass(p))return null;
  // A transfer always has two ends. Merely standing on a blocked gate has none.
  this.event('portal',k,{color:this.state.objects[k].color});
  this.event('portal',p,{color:this.state.objects[p].color,arrival:true});
  return p;
 }
 occupiedColor(k){const a=this.at(k);return a&&a.type!=='bottle'?a.color:null}
 match(k){const t=this.data.terrain[k];if(!t||t.t!=='target')return false;if(this.occupiedColor(k)===t.color)return true;const p=this.pair(k);return !!p&&this.occupiedColor(p)===t.color}
 recompute(){
  this.liveWires={};this.active={}
  for(const [id,ps] of this.feeds){
   this.active[id]=ps.every(p=>this.match(p))
   const a=this.data.atlases?.[id]
   if(!a?.anchor||!ps.some(p=>this.match(p)))continue
   // A charged plate stays charged in transit, but its wire must actually reach the host.
   const seen=new Set([a.host])
   for(const rid of seen)for(const k of a.lips)if(this.room(k)===rid){
    const v=this.connection(k);if(v)seen.add(this.room(v))
   }
   this.liveWires[id]=seen;this.active[id]&&=ps.every(k=>seen.has(this.room(k)))
  }
 }
 wired(id,k){return this.liveWires[id]?.has(this.room(k))||false}
 room(k){
  if(typeof this.data.id!=='function')return this.data.id;
  const cached=this.address?.get(k);if(cached)return cached;
  const p=point(k),id=this.data.id(p.x,p.y);this.address?.set(k,id);return id
 }
 // Coordinates identify a cell for the life of a save. Only seams change.
 atlasPositions(group){
  const a=this.data.atlases?.[group];if(!a)return {};
  const layout={};if(a.anchor)layout[a.host]=point(a.anchor);
  for(const k of a.squares){
   const o=this.state.objects[k],v=o?.coveredBox||o;
   if(v?.world?.atlas===group)layout[v.world.room]=point(k)
  }
  return layout
 }
 connection(k){
  const edge=this.data.mouths?.[k];if(!edge)return null;
  const {group,rid,dx,dy}=edge,positions=this.atlasPositions(group),p=positions[rid];if(!p)return null;
  for(const [id,a] of Object.entries(positions))if(a.x===p.x+dx&&a.y===p.y+dy){
   return this.data.atlases[group].lips.find(j=>{
    const b=this.data.mouths[j];return b.rid===id&&b.dx===-dx&&b.dy===-dy
   })||null
  }
  return null
 }
 neighbor(k,dx,dy){
  const lip=this.data.mouths?.[k];
  if(lip&&lip.dx===dx&&lip.dy===dy)return this.connection(k)||'blocked';
  const p=point(k);return K(p.x+dx,p.y+dy)
 }
 open(k){if(this.data.mouths?.[k]&&!this.connection(k))return false;const t=this.data.terrain[k];if(!t||t.t!=='door')return true;if(t.circuit)return !!this.active[t.circuit];return (this.other?this.other.colors.length+1:this.len)===t.n}
 pass(k){if(!this.floor.has(k)&&!(this.state.post&&this.data.bridges?.has(k)))return false;if(this.data.mouths?.[k]&&!this.connection(k))return false;const t=this.data.terrain[k];if(t?.t==='crumble'&&this.state.cracks[k]<=0&&(!this.state.post||this.data.rooms?.[this.room(k)]?.secret))return false;if(t?.t==='door'&&!this.open(k))return false;return true}
 snapshot(){return clone(this.state)}
 // The detour is made on the same grid. Its temporary history never
 // replaces the save slot or spills items into a main-line puzzle.
 undo(){if(!this.history.length)return false;const u=this.history.pop(),s=this.state;
  Object.assign(s,{head:u.head,facing:u.facing,tail:u.tail,colors:u.colors,steps:u.steps,dead:u.dead,won:u.won,post:u.post,shadows:u.shadows||s.shadows,medals:u.medals});
  if(u.shadow)s.shadows[u.shadow[0]]=u.shadow[1];
  for(const [k,o] of u.objects){if(o===null)delete s.objects[k];else s.objects[k]=o}
  for(const [k,n] of u.cracks)s.cracks[k]=n;
  this.events=[{type:'undo',at:s.head}];this.recompute();return true}
 // Main world turns journal only the changed cells, not every room's pieces.
 journal(id){
  const {head,facing,tail,colors,steps,dead,won,post,medals,shadows}=this.state;
  return {head,facing,tail:tail.slice(),colors:colors.slice(),steps,dead,won,post,medals,objects:[],cracks:[],
   shadow:shadows[id]?[id,clone(shadows[id])]:null}
 }
 touch(k){
  const log=this.log;if(!log||log.objects.some(e=>e[0]===k))return;
  log.objects.push([k,this.state.objects[k]?clone(this.state.objects[k]):null])
 }
 inverse(before,after){const {head,facing,tail,colors,steps,dead,won}=before,objects=[],cracks=[];
  const ks=new Set([...Object.keys(before.objects),...Object.keys(after.objects)]);
  for(const k of ks){const a=before.objects[k],b=after.objects[k];if(JSON.stringify(a)!==JSON.stringify(b))objects.push([k,a??null])}
  for(const [k,n] of Object.entries(before.cracks))if(n!==after.cracks[k])cracks.push([k,n]);
  return {head,facing,tail,colors,steps,dead,won,objects,cracks,post:before.post,shadows:before.shadows,medals:before.medals}
 }
 drop(k,color){this.touch(k);const o=this.state.objects[k];if(!o)this.state.objects[k]={o:'box',color};else if(o.o==='portal'&&!o.coveredBox)o.coveredBox={o:'box',color};}
 removeBox(k){this.touch(k);const o=this.state.objects[k];if(o?.o==='portal'){delete o.coveredBox;}else delete this.state.objects[k];}
 event(type,at,extra={}){this.events.push({type,at,...extra})}
 damage(k,isHead=false,isBox=false){const s=this.state;if((s.post&&!this.data.rooms?.[this.room(k)]?.secret)||!(k in s.cracks)||s.cracks[k]<=0)return false;if(this.log&&!this.log.cracks.some(e=>e[0]===k))this.log.cracks.push([k,s.cracks[k]]);s.cracks[k]--;if(s.cracks[k]===0){const occupant=this.at(k);
   this.event('crumble',k,{victim:occupant?.type,color:occupant?.color,facing:s.facing});if(isHead)s.dead=true;if(isBox)this.removeBox(k);return true}return false}
 placeBox(k,color,world){
  this.touch(k);if(this.pair(k))this.touch(this.pair(k));
  const s=this.state,o=s.objects[k];
  if(o?.o==='paintbottle'){this.event('dye',k,{color:o.color,from:color});s.objects[k]={o:'box',color:o.color};}
  else if(o?.o==='bomb'){delete s.objects[k];this.event('bomb',k);return;}
  else if(o?.o==='portal'){
   const dest=this.tryPortal(k)||k;
   s.objects[dest].coveredBox={o:'box',color};
  }else s.objects[k]={o:'box',color};
  if(world&&o?.o!=='bomb'){
   const dest=o?.o==='portal'?(s.objects[this.pair(k)]?.coveredBox&&!o.coveredBox?s.objects[this.pair(k)].coveredBox:o.coveredBox):s.objects[k];
   if(dest)dest.world=world;
  }
  this.damage(k,false,true);
 }
 advance(k,grow=null){const s=this.state;if(grow)s.colors.push(grow);s.tail.unshift(s.head);s.tail.length=s.colors.length;s.head=k}
 crumbleBody(){const s=this.state;let first=-1;for(let i=s.tail.length-1;i>=0;i--)if(this.damage(s.tail[i]))first=i;if(first<0)return;
  for(let i=first+1;i<s.tail.length;i++)this.drop(s.tail[i],s.colors[i]);s.tail.length=first;s.colors.length=first;this.event('cut',s.head);
 }
 move(dir){
  const s=this.state,id=this.room(s.head),sh=s.shadows?.[id],was=this.active;this.log=null;
  this.events=[];
  const v=dxy[dir],p=this.head;if(!v)return false;
  const to=this.neighbor(s.head,...v),room=this.data.rooms?.[this.room(to)];
  const log=this.data.atlases?this.journal(id):null,before=log?null:this.snapshot();
  const atlas=this.data.atlases?.[this.data.rooms?.[id]?.atlas];
  const occupied=atlas?.lips.filter(k=>this.at(k)).map(k=>[k,this.connection(k)]);
  this.log=log;
  if(!this.stepActor(dir)){this.log=null;return false}
  if(log&&this.events.some(e=>e.type==='world')){
   // Rewiring must not maroon a body or a crate across the old seam.
   const group=this.data.rooms[id].atlas;
   if(group){
    const a=this.data.atlases[group],keys=a.lips.filter(k=>this.at(k));
    if(occupied?.some(([k,link])=>link!==this.connection(k))||keys.some(k=>!this.connection(k))||s.tail.some(k=>this.room(k)!==id)){
     this.history.push(log);this.undo();this.events=[];this.log=null;return false
    }
   }
  }
  if(sh&&!sh.dead&&!s.dead&&!s.post&&this.room(s.head)===id&&(!room?.trial||this.head.x-room.x>=7&&p.x-room.x>=7&&this.head.y-room.y<=6&&p.y-room.y<=6)){
   this.other=s;
   this.state={...sh,objects:s.objects,cracks:s.cracks,shadows:s.shadows};
   this.recompute();this.stepActor(dir);
   const a=this.state;
   for(const k of ['head','tail','colors','facing','dead'])sh[k]=a[k];
   this.state=s;this.other=null;
  }
  s.steps++;this.recompute();
  for(const [name] of this.feeds)if(this.active[name]&&!was[name])this.event('relay',this.data.circuits[name][0],{id:name});
  if(!this.data.worldPieces&&!s.dead&&!s.post&&s.head===this.data.exit&&(!this.data.circuits.home||this.active.home)){s.won=true;s.post=true;this.recompute();this.event('win',s.head)}
  this.log=null;this.history.push(log||this.inverse(before,s));if(this.history.length>18000)this.history.shift();
  return true
 }
 stepActor(dir){
  const s=this.state,delta=dxy[dir];if(!delta||s.dead||s.won)return false;const [dx,dy]=delta,p=point(s.head),to=this.neighbor(s.head,dx,dy),ahead=this.neighbor(to,dx,dy),e=this.at(to),o=s.objects[to];
  if(this.other&&(this.data.terrain[to]?.grate||this.room(to)!==this.room(s.head)))return false;
  if(e?.type==='partner')return false;
  const push=e&&['box','body','segment','bottle'].includes(e.type);
  // An object already occupying a shutter may be pushed OUT even if the
  // signal changed; walking into a closed shutter still fails.
  if(!this.pass(to)&&!(push&&this.floor.has(to)&&this.data.terrain[to]?.t==='door')){s.facing=dir;return false}
  if(e?.type==='head'||e?.type==='body'&&e.i===0){s.facing=dir;return false}
  if(push){
   const dest=s.objects[ahead],a=this.at(ahead);
   if(e.o?.world?.atlas&&(this.room(ahead)!==this.room(to)||this.data.mouths[ahead]||this.data.terrain[ahead]?.t==='door'||dest?.o==='bomb'||this.data.terrain[ahead]?.t==='crumble'))return false;
   if(this.data.terrain[ahead]?.grate||!this.pass(ahead)||e.o?.world&&dest?.o==='paintbottle'||a&&!(a.type==='bottle'&&e.type!=='bottle')||dest?.o==='bean'||e.type==='bottle'&&dest&&dest.o!=='bomb'){s.facing=dir;return false;}
  }
  s.facing=dir;
  if(push||o?.o==='bean'||o?.o==='bomb'){this.touch(to);if(push)this.touch(ahead)}
  if(push){
   if(e.type==='bottle'){delete s.objects[to];if(s.objects[ahead]?.o==='bomb'){delete s.objects[ahead];this.event('bomb',ahead);}else s.objects[ahead]=e.o;this.event('push',ahead);this.damage(ahead,false,true);}
   else {
    if(e.type==='segment'){const sh=e.sh;for(let i=e.i+1;i<sh.tail.length;i++)this.drop(sh.tail[i],sh.colors[i]);sh.tail.length=e.i;sh.colors.length=e.i;this.event('cut',to)}
    else if(e.type==='body'){for(let i=e.i+1;i<s.tail.length;i++)this.drop(s.tail[i],s.colors[i]);s.tail.length=e.i;s.colors.length=e.i;this.event('cut',to);}
    else this.removeBox(to);
    this.placeBox(ahead,e.color,e.o?.world);if(e.o?.world)this.event('world',ahead);this.event('push',ahead,{color:e.color});
   }
   this.advance(to);
  }else if(o?.o==='bean'){delete s.objects[to];this.advance(to,o.color);this.event('bean',to,{color:o.color});}
  else if(o?.o==='bomb'){delete s.objects[to];this.advance(to);s.dead=true;this.event('bomb',to);}
  else if(o?.o==='portal')this.advance(this.tryPortal(to)||to);
  else this.advance(to);
  this.damage(s.head,true);if(!s.dead)this.crumbleBody();
  return true;
 }
}
const api={Engine,K,point,clone,dxy};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SnakeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

