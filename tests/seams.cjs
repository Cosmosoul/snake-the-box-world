// Run moves against the same engine as the game. No rendering or teleport shortcuts.
const assert=require('node:assert/strict'),V=require('../voyage'),D=require('../world-data')
const moves=require('./v094-routes.json')
const dirs='rdlu'
let transfers=0,rewires=0,regressions=0
for(const [id,a] of Object.entries(D.atlases)){
 const r=D.rooms[a.host]
 const g=new V(D)
 g.q.started=true;g.q.phase=r.trial?2:r.act==='I'?4:1
 g.state.head=r.entry
 const links=()=>a.lips.map(k=>g.connection(k))
 let seen=false
 for(const c of moves[id]){
  const dir=V.directions[dirs.indexOf(c)],before=links()
  const snap=JSON.stringify(g.atlasPositions(id))
  assert(g.move(dir))
  if(g.room(g.state.head)!==r.id)seen=true
  if(g.events.some(e=>e.type==='world')){
   const after=links()
   if(seen&&JSON.stringify(after)!==JSON.stringify(before))rewires++
   const placed=JSON.stringify(g.atlasPositions(id))
   assert.notEqual(placed,snap)
   assert(g.undo());assert.equal(JSON.stringify(g.atlasPositions(id)),snap)
   assert.deepEqual(links(),before)
   assert(g.move(dir));assert.deepEqual(links(),after)
   assert.equal(JSON.stringify(g.atlasPositions(id)),placed)
  }
  if(g.events.some(e=>e.type==='push'&&g.room(e.at)!==g.room(g.state.head)))transfers++
 }
 if(!a.anchor)continue
 assert(g.open(r.end))
 // Disconnect all modules without changing their contents. The plate may
 // stay lit locally, but the exit signal cannot cross an absent seam.
 const check=new V(D,g.snapshot())
 for(const k of a.squares)if(check.state.objects[k]?.world)delete check.state.objects[k]
 check.recompute()
 assert(D.circuits[id].every(k=>check.match(k)))
 assert(!check.open(r.end))
 regressions++
}
for(let z=0;z<4;z++){
 const g=new V(D);g.q.started=true
 const mask=(1<<z)-1
 g.q.seals=mask
 for(const [k,i] of Object.entries(D.wingDoors))assert.equal(g.pass(k),i<=z)
 g.q.phase=2;g.q.seals=15;g.q.links=mask
 for(const [k,i] of Object.entries(D.gates))assert.equal(g.pass(k),i<=z)
 g.q.phase=4;g.q.chests=g.q.feeds=mask
 for(const [k,s] of Object.entries(D.docks)){
  if(s.z<0)continue
  const {x,y}=require('../engine').point(D.axis),[dx,dy]=require('../engine').dxy[V.directions[s.d]]
  const box=(x-dx)+','+(y-dy)
  g.state.objects[box]={o:'box',world:{island:s.z}}
  assert.equal(!!g.linked(k),s.z<z||s.z===z&&!s.group)
  delete g.state.objects[box]
 }
}
console.log({transfers,rewires,regressions})
