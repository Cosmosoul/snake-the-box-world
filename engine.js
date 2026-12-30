/* Pure, deterministic logic for the single continuous world. Browser and tests
   execute this same module. Original Snake the Box semantics are preserved:
   colored tail order, self-cut, exact-length doors, portal alias, pigment,
   bombs, numbered crumble, and grid Sokoban pushing. */
(function(root){
'use strict';
const K=(x,y)=>x+','+y, point=k=>{const [x,y]=k.split(',').map(Number);return {x,y}}, clone=x=>JSON.parse(JSON.stringify(x));
const dxy={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
class Engine{
 constructor(data,state=null){this.data=data;this.floor=new Set(data.floor);this.walls=new Set(data.walls);this.portals={};for(const [k,o] of Object.entries(data.objects))if(o.o==='portal')(this.portals[o.code]??=[]).push(k);this.history=[];this.reset(state);}
 reset(saved){this.side=null;this.state=saved?clone(saved):{head:K(this.data.start.x,this.data.start.y),facing:this.data.start.facing,tail:[],colors:[],objects:clone(this.data.objects),cracks:Object.fromEntries(Object.entries(this.data.terrain).filter(([k,t])=>t.t==='crumble').map(([k,t])=>[k,t.n])),steps:0,dead:false,won:false,post:false,shadows:clone(this.data.shadows||{}),medals:[]};if(!saved&&this.data.body)Object.assign(this.state,clone(this.data.body));this.history=[];this.events=[];this.recompute();}
 get len(){return this.state.colors.length+1}
 get head(){return point(this.state.head)}
 at(k){const s=this.state;if(k===s.head)return {type:'head',color:'white'};const i=s.tail.indexOf(k);if(i>=0)return {type:'body',color:s.colors[i],i};const sh=this.other||s.shadows?.[this.room(k)];
  if(sh&&!sh.dead&&!s.post){
   if(sh.head===k)return {type:'partner',color:'white'};
   const j=sh.tail.indexOf(k);if(j>=0)return {type:'segment',i:j,color:sh.colors[j],sh}
  }
  const o=s.objects[k];if(!o)return null;if(o.o==='box'||o.o==='paintbottle')return {type:o.o==='box'?'box':'bottle',color:o.color,o};if(o.o==='portal'&&o.coveredBox)return {type:'box',color:o.coveredBox.color,o:o.coveredBox,covered:true};return null}
 pair(k,o=this.state.objects[k]){if(o?.o!=='portal')return null;return this.portals[o.code]?.find(p=>p!==k)||null}
 occupiedColor(k){const a=this.at(k);return a&&a.type!=='bottle'?a.color:null}
 match(k){const t=this.data.terrain[k];if(!t||t.t!=='target')return false;if(this.occupiedColor(k)===t.color)return true;const p=this.pair(k);return !!p&&this.occupiedColor(p)===t.color}
 recompute(){this.active={};for(const [id,ps] of Object.entries(this.data.circuits))this.active[id]=ps.every(p=>this.match(p));}
 room(k){const p=point(k);return typeof this.data.id==='function'?this.data.id(p.x,p.y):this.data.id}
 aligned(t){
  const nodes={};for(const [k,o] of Object.entries(this.state.objects)){
   const a=o.coveredBox||o;if(a.world?.group===t.group)nodes[a.world.index]=point(k)
  }
  const a=nodes[0],b=nodes[1];return !!a&&!!b&&b.x-a.x===t.dx&&b.y-a.y===t.dy;
 }
 open(k){const t=this.data.terrain[k];if(!t||t.t!=='door')return true;if(this.state.post&&!this.data.rooms?.[this.room(k)]?.secret)return true;if(t.group)return this.aligned(t)&&(!t.circuit||!!this.active[t.circuit]);if(t.circuit)return !!this.active[t.circuit];return this.len===t.n}
 pass(k){if(!this.floor.has(k)&&!(this.state.post&&this.data.bridges?.has(k)))return false;const t=this.data.terrain[k];if(t?.t==='crumble'&&this.state.cracks[k]<=0&&(!this.state.post||this.data.rooms?.[this.room(k)]?.secret))return false;if(t?.t==='door'&&!this.open(k))return false;return true}
 snapshot(){return clone(this.state)}
 // The detour is made on the same grid. Its temporary history never
 // replaces the save slot or spills items into a main-line puzzle.
 leaveSide(){
  if(!this.side)return false;
  this.state=this.side.state;this.history=this.side.history;this.side=null;
  this.events=[{type:'return',at:this.state.head}];this.recompute();return true
 }
 undo(){if(this.side&&this.history.length===0)return this.leaveSide();if(!this.history.length)return false;const u=this.history.pop(),s=this.state;
  Object.assign(s,{head:u.head,facing:u.facing,tail:u.tail,colors:u.colors,steps:u.steps,dead:u.dead,won:u.won,post:u.post,shadows:u.shadows,medals:u.medals});
  for(const [k,o] of u.objects){if(o===null)delete s.objects[k];else s.objects[k]=o}
  for(const [k,n] of u.cracks)s.cracks[k]=n;
  this.events=[{type:'undo',at:s.head}];this.recompute();return true}
 inverse(before,after){const {head,facing,tail,colors,steps,dead,won}=before,objects=[],cracks=[];
  const ks=new Set([...Object.keys(before.objects),...Object.keys(after.objects)]);
  for(const k of ks){const a=before.objects[k],b=after.objects[k];if(JSON.stringify(a)!==JSON.stringify(b))objects.push([k,a??null])}
  for(const [k,n] of Object.entries(before.cracks))if(n!==after.cracks[k])cracks.push([k,n]);
  return {head,facing,tail,colors,steps,dead,won,objects,cracks,post:before.post,shadows:before.shadows,medals:before.medals}
 }
 drop(k,color){const o=this.state.objects[k];if(!o)this.state.objects[k]={o:'box',color};else if(o.o==='portal'&&!o.coveredBox)o.coveredBox={o:'box',color};}
 removeBox(k){const o=this.state.objects[k];if(o?.o==='portal'){delete o.coveredBox;}else delete this.state.objects[k];}
 event(type,at,extra={}){this.events.push({type,at,...extra})}
 damage(k,isHead=false,isBox=false){const s=this.state;if((s.post&&!this.data.rooms?.[this.room(k)]?.secret)||!(k in s.cracks)||s.cracks[k]<=0)return false;s.cracks[k]--;if(s.cracks[k]===0){const occupant=this.at(k);
   this.event('crumble',k,{victim:occupant?.type,color:occupant?.color,facing:s.facing});if(isHead)s.dead=true;if(isBox)this.removeBox(k);return true}return false}
 placeBox(k,color,world){
  const s=this.state,o=s.objects[k];
  if(o?.o==='paintbottle'){this.event('dye',k,{color:o.color,from:color});s.objects[k]={o:'box',color:o.color};}
  else if(o?.o==='bomb'){delete s.objects[k];this.event('bomb',k);return;}
  else if(o?.o==='portal'){
   const p=this.pair(k,o),other=p&&s.objects[p];if(p&&!this.at(p)&&other&&!other.coveredBox){other.coveredBox={o:'box',color};this.event('portal',p,{color:other.color});}
   else o.coveredBox={o:'box',color};
   this.event('portal',k,{color:o.color});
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
  const s=this.state,id=this.room(s.head),sh=s.shadows?.[id],before=this.snapshot(),was={...this.active};
  this.events=[];
  const v=dxy[dir],p=this.head;if(!v)return false;
  const to=K(p.x+v[0],p.y+v[1]),room=this.data.rooms?.[this.room(to)];
  if(this.side&&to===this.side.state.head)return this.leaveSide();
  const entering=room?.secret&&this.room(to)!==id&&this.floor.has(to);
  if(!this.stepActor(dir))return false;
  if(entering){
   this.side={state:before,history:this.history};this.history=[];
   // Park an arriving chain at the seam. A side room always supplies
   // precisely its own material, even after an unusual shortcut.
   s.tail=[];s.colors=[]
  }
  if(sh&&!sh.dead&&!s.dead&&!s.post&&this.room(s.head)===id){
   this.other=s;
   this.state={...sh,objects:s.objects,cracks:s.cracks,shadows:s.shadows};
   this.recompute();this.stepActor(dir);
   const a=this.state;
   for(const k of ['head','tail','colors','facing','dead'])sh[k]=a[k];
   this.state=s;this.other=null;
  }
  s.steps++;this.recompute();
  for(const [name,value] of Object.entries(this.active))if(value&&!was[name])this.event('relay',this.data.circuits[name][0],{id:name});
  if(!s.dead&&!s.post&&s.head===this.data.exit&&(!this.data.circuits.home||this.active.home)){s.won=true;s.post=true;this.event('win',s.head)}
  if(!entering)this.history.push(this.inverse(before,s));if(this.history.length>18000)this.history.shift();
  return true
 }
 stepActor(dir){
  const s=this.state,delta=dxy[dir];if(!delta||s.dead||s.won)return false;const [dx,dy]=delta,p=point(s.head),to=K(p.x+dx,p.y+dy),ahead=K(p.x+2*dx,p.y+2*dy),e=this.at(to),o=s.objects[to];
  if(this.other&&this.room(to)!==this.room(s.head))return false;
  if(e?.type==='partner')return false;
  const push=e&&['box','body','segment','bottle'].includes(e.type);
  // An object already occupying a shutter may be pushed OUT even if the
  // signal changed; walking into a closed shutter still fails.
  if(!this.pass(to)&&!(push&&this.floor.has(to)&&this.data.terrain[to]?.t==='door')){s.facing=dir;return false}
  if(e?.type==='head'||e?.type==='body'&&e.i===0){s.facing=dir;return false}
  if(push){
   const dest=s.objects[ahead],a=this.at(ahead);
   if(this.room(to)!==this.room(ahead)&&(this.data.rooms?.[this.room(to)]?.secret||this.data.rooms?.[this.room(ahead)]?.secret))return false;
   if(!this.pass(ahead)||e.o?.world&&dest?.o==='paintbottle'||a&&!(a.type==='bottle'&&e.type!=='bottle')||dest?.o==='bean'||e.type==='bottle'&&dest&&dest.o!=='bomb'){s.facing=dir;return false;}
  }
  s.facing=dir;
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
  else if(o?.o==='portal'){const pair=this.pair(to,o);const land=pair&&!this.at(pair)&&this.pass(pair)?pair:to;this.advance(land);this.event('portal',to,{color:o.color});if(land!==to)this.event('portal',land,{color:o.color});}
  else this.advance(to);
  this.damage(s.head,true);if(!s.dead)this.crumbleBody();
  return true;
 }
}
const api={Engine,K,point,clone,dxy};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SnakeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
