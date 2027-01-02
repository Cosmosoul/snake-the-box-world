// Check wayfinding independently of the recorded route, including wrong turns.
const assert=require('node:assert/strict')
const D=require('../world-data'),V=require('../voyage'),{K,point,dxy}=require('../engine')
const g=new V(D),q=g.q
let checked=0
function follow(r,goals){
 const seen=new Set()
 while(true){
  assert(!seen.has(r.id),'loop at '+r.name)
  seen.add(r.id)
  g.state.head=K(r.x+3,r.y+3)
  if(r===D.seal&&q.phase===2){assert.equal(g.bearing(r),null);checked++;return}
  const hint=g.bearing(r)
  assert(hint&&goals.includes(hint.goal),'wrong goal from '+r.name+' '+JSON.stringify(hint))
  if(g.room(hint.goal)===r.id){
   assert(g.pass(hint.goal),r.name+' blocked goal')
   checked++
   return
  }
  const {x,y,dx,dy}=hint.port,k=K(x,y),v=g.neighbor(k,dx,dy)
  assert(g.pass(k)&&g.pass(v),r.name+' closed passage '+k)
  r=D.rooms[g.room(v)]
 }
}
q.started=true
for(let z=0;z<4;z++){
 const {groups,ring,exit}=D.districts[z]
 q.seals=(1<<z)-1;q.traces=(1<<(4*z))-1
 for(const r of [D.seal,...D.roads.filter(a=>a.spoke&&a.zone<=z||a.name.startsWith('arch')&&(a.zone<=z||(a.zone+3)%4<=z))])follow(r,[groups[0].from])
 for(let mask=1;mask<=15;mask+=2){
  q.traces=(((1<<(4*z))-1)|(mask<<(4*z)))
  const dest=groups.filter((_,i)=>!(mask>>i&1)).map(a=>a.from)
  for(const r of ring)follow(r,mask===15?[ring[4].entry]:dest)
 }
 q.seals|=1<<z
 for(const r of ring)follow(r,[exit])
}
q.phase=2
for(const r of D.roads.filter(r=>r.spoke||r.name.startsWith('arch')))follow(r,[D.arrival])
q.phase=4
for(const [i,{base,other,gallery}] of D.islands.entries()){
 const c=point(D.axis)
 for(const [k,s] of Object.entries(D.docks))if(s.z===i){
  const [dx,dy]=dxy[V.directions[s.d]],at=K(c.x-dx,c.y-dy)
  g.state.objects[at]={o:'box',world:{island:i}}
  for(let n=0;n<4;n++){
   q.feeds=n&1?15:15^(1<<i);q.chests=n&2?15:15^(1<<i)
   const goals=[base.gate,other.gate].filter((_,j)=>!(n>>j&1))
   for(const r of [...gallery,D.core])follow(r,n===3?[D.axis]:goals)
  }
  q.normal=true
  for(const r of gallery)for(const v of r.rifts||[]){
   q.gems=2**40-1-2**v.star
   for(const u of gallery)follow(u,[v.portal])
  }
  q.normal=false;delete g.state.objects[at]
 }
}
console.log(checked+' public routes checked')
