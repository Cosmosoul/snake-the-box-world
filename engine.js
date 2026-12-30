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
 reset(saved){this.state=saved?clone(saved):{head:K(this.data.start.x,this.data.start.y),facing:this.data.start.facing,tail:[],colors:[],objects:clone(this.data.objects),cracks:Object.fromEntries(Object.entries(this.data.terrain).filter(([k,t])=>t.t==='crumble').map(([k,t])=>[k,t.n])),steps:0,dead:false,won:false};this.history=[];this.events=[];this.recompute();}
 get len(){return this.state.colors.length+1}
 get head(){return point(this.state.head)}
 at(k){const s=this.state;if(k===s.head)return {type:'head',color:'white'};const i=s.tail.indexOf(k);if(i>=0)return {type:'body',color:s.colors[i],i};const o=s.objects[k];if(!o)return null;if(o.o==='box'||o.o==='paintbottle')return {type:o.o==='box'?'box':'bottle',color:o.color,o};if(o.o==='portal'&&o.coveredBox)return {type:'box',color:o.coveredBox.color,o:o.coveredBox,covered:true};return null}
 pair(k,o=this.state.objects[k]){if(o?.o!=='portal')return null;return this.portals[o.code]?.find(p=>p!==k)||null}
 occupiedColor(k){const a=this.at(k);return a&&a.type!=='bottle'?a.color:null}
 match(k){const t=this.data.terrain[k];if(!t||t.t!=='target')return false;if(this.occupiedColor(k)===t.color)return true;const p=this.pair(k);return !!p&&this.occupiedColor(p)===t.color}
 recompute(){this.active={};for(const [id,ps] of Object.entries(this.data.circuits))this.active[id]=ps.every(p=>this.match(p));}
 open(k){const t=this.data.terrain[k];if(!t||t.t!=='door')return true;if(t.circuit)return !!this.active[t.circuit];return this.len===t.n}
 pass(k){if(!this.floor.has(k))return false;const t=this.data.terrain[k];if(t?.t==='crumble'&&this.state.cracks[k]<=0)return false;if(t?.t==='door'&&!this.open(k))return false;return true}
 snapshot(){return clone(this.state)}
 undo(){if(!this.history.length)return false;const u=this.history.pop(),s=this.state;
  Object.assign(s,{head:u.head,facing:u.facing,tail:u.tail,colors:u.colors,steps:u.steps,dead:u.dead,won:u.won});
  for(const [k,o] of u.objects){if(o===null)delete s.objects[k];else s.objects[k]=o}
  for(const [k,n] of u.cracks)s.cracks[k]=n;
  this.events=[{type:'undo',at:s.head}];this.recompute();return true}
 inverse(before,after){const {head,facing,tail,colors,steps,dead,won}=before,objects=[],cracks=[];
  const ks=new Set([...Object.keys(before.objects),...Object.keys(after.objects)]);
  for(const k of ks){const a=before.objects[k],b=after.objects[k];if(JSON.stringify(a)!==JSON.stringify(b))objects.push([k,a??null])}
  for(const [k,n] of Object.entries(before.cracks))if(n!==after.cracks[k])cracks.push([k,n]);
  return {head,facing,tail,colors,steps,dead,won,objects,cracks}
 }
 drop(k,color){const o=this.state.objects[k];if(!o)this.state.objects[k]={o:'box',color};else if(o.o==='portal'&&!o.coveredBox)o.coveredBox={o:'box',color};}
 removeBox(k){const o=this.state.objects[k];if(o?.o==='portal'){delete o.coveredBox;}else delete this.state.objects[k];}
 event(type,at,extra={}){this.events.push({type,at,...extra})}
 damage(k,isHead=false,isBox=false){const s=this.state;if(!(k in s.cracks)||s.cracks[k]<=0)return false;s.cracks[k]--;if(s.cracks[k]===0){this.event('crumble',k);if(isHead)s.dead=true;if(isBox)this.removeBox(k);return true}return false}
 placeBox(k,color){
  const s=this.state,o=s.objects[k];
  if(o?.o==='paintbottle'){this.event('dye',k,{color:o.color,from:color});s.objects[k]={o:'box',color:o.color};}
  else if(o?.o==='bomb'){delete s.objects[k];this.event('bomb',k);return;}
  else if(o?.o==='portal'){
   const p=this.pair(k,o),other=p&&s.objects[p];if(p&&!this.at(p)&&other&&!other.coveredBox){other.coveredBox={o:'box',color};this.event('portal',p,{color:other.color});}
   else o.coveredBox={o:'box',color};
   this.event('portal',k,{color:o.color});
  }else s.objects[k]={o:'box',color};
  this.damage(k,false,true);
 }
 advance(k,grow=null){const s=this.state;if(grow)s.colors.push(grow);s.tail.unshift(s.head);s.tail.length=s.colors.length;s.head=k}
 crumbleBody(){const s=this.state;let first=-1;for(let i=s.tail.length-1;i>=0;i--)if(this.damage(s.tail[i]))first=i;if(first<0)return;
  for(let i=first+1;i<s.tail.length;i++)this.drop(s.tail[i],s.colors[i]);s.tail.length=first;s.colors.length=first;this.event('cut',s.head);
 }
 move(dir){
  const s=this.state,delta=dxy[dir];if(!delta||s.dead||s.won)return false;const [dx,dy]=delta,p=point(s.head),to=K(p.x+dx,p.y+dy),ahead=K(p.x+2*dx,p.y+2*dy),e=this.at(to),o=s.objects[to];
  const push=e&&(e.type==='box'||e.type==='body'||e.type==='bottle');
  // An object already occupying a shutter may be pushed OUT even if the
  // signal changed; walking into a closed shutter still fails.
  if(!this.pass(to)&&!(push&&this.floor.has(to)&&this.data.terrain[to]?.t==='door')){s.facing=dir;return false}
  if(e?.type==='head'||e?.type==='body'&&e.i===0){s.facing=dir;return false}
  if(push){
   const dest=s.objects[ahead],a=this.at(ahead);
   if(this.data.terrain[ahead]?.t==='door'||!this.pass(ahead)||a&&!(a.type==='bottle'&&e.type!=='bottle')||dest?.o==='bean'||e.type==='bottle'&&dest&&dest.o!=='bomb'){s.facing=dir;return false;}
  }
  const before=this.snapshot(),was={...this.active};this.events=[];s.facing=dir;
  if(push){
   if(e.type==='bottle'){delete s.objects[to];if(s.objects[ahead]?.o==='bomb'){delete s.objects[ahead];this.event('bomb',ahead);}else s.objects[ahead]=e.o;this.event('push',ahead);this.damage(ahead,false,false);}
   else {
    if(e.type==='body'){for(let i=e.i+1;i<s.tail.length;i++)this.drop(s.tail[i],s.colors[i]);s.tail.length=e.i;s.colors.length=e.i;this.event('cut',to);}
    else this.removeBox(to);
    this.placeBox(ahead,e.color);this.event('push',ahead,{color:e.color});
   }
   this.advance(to);
  }else if(o?.o==='bean'){delete s.objects[to];this.advance(to,o.color);this.event('bean',to,{color:o.color});}
  else if(o?.o==='bomb'){delete s.objects[to];this.advance(to);s.dead=true;this.event('bomb',to);}
  else if(o?.o==='portal'){const pair=this.pair(to,o);const land=pair&&!this.at(pair)&&this.pass(pair)?pair:to;this.advance(land);this.event('portal',to,{color:o.color});if(land!==to)this.event('portal',land,{color:o.color});}
  else this.advance(to);
  this.damage(s.head,true);if(!s.dead)this.crumbleBody();s.steps++;this.recompute();
  for(const [id,value] of Object.entries(this.active))if(value&&!was[id])this.event('relay',this.data.circuits[id][0],{id});
  if(!s.dead&&s.head===this.data.exit&&this.active.heart){s.won=true;this.event('win',s.head)}
  this.history.push(this.inverse(before,s));if(this.history.length>18000)this.history.shift();
  return true;
 }
}
const api={Engine,K,point,clone,dxy};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SnakeEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

