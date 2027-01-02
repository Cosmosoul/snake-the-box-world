const D=require('../world-data'),V=require('../voyage'),{point,K,dxy}=require('../engine'),assert=require('node:assert')
const paths=require('./v094-routes.json'),dirs='rdlu',names=V.directions
const twins=new Set(["Z2.2", "Z2.4", "Z2.6", "Z2.8", "Z2.10", "Z2.11", "Z2.13", "Z2.15", "Z2.17", "Z2.19", "Z2.21", "Z2.22", "Z3.3", "Z3.7", "Z3.10", "Z3.13", "Z3.18", "Z3.22", "I0.1", "I0.3", "I0.7", "I0.10", "I0.12", "I1.1", "I1.3", "I1.7", "I1.10", "I1.12", "I2.1", "I2.3", "I2.7", "I2.10", "I2.12", "I3.1", "I3.3", "I3.7", "I3.10", "I3.12"])
let g=new V(D)
const tour=[]
const note=part=>tour.push({part,p:''})
function reload(){
 const copy=new V(D,JSON.parse(JSON.stringify(g.state)))
 copy.history=JSON.parse(JSON.stringify(g.history))
 assert.deepEqual(copy.state,g.state)
 assert.equal(copy.count,g.count)
 return copy
}
const zoneLengths=D.sections.map(row=>row.reduce((n,r)=>n+paths[r.name].length+1,0))
assert(zoneLengths.every(n=>n>=440&&n<=920))
assert.equal(D.total,100)
for(const [a,b] of Object.entries(D.seams))assert.equal(D.seams[b],a)
assert.equal(Object.keys(D.way).length,0)
assert.equal(new Set(D.atlas.goals).size,6)
for(const [k,id] of Object.entries(D.atlas.cells)){
 const r=D.rooms[id];assert.equal(+k,40+(r.x+9*r.y)/7)
}
assert.equal(Object.keys(D.rooms).length,315)
assert.equal(Object.keys(D.milestones).length,44)
for(const {base,other,route} of D.islands){
 for(const row of [[base,...route.slice(0,5)],[other,...route.slice(5)]]){
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i],p=a.ports.find(t=>K(t.x,t.y)===(a.gate||a.end))
   assert.deepEqual([p.dx,p.dy],dxy[names[b.dir]])
   assert.deepEqual([a.offset[0]+p.dx,a.offset[1]+p.dy],b.offset)
  }
 }
}
console.log('Region routes including entry',zoneLengths)
const at=()=>D.rooms[g.room(g.state.head)]

function walk(p,part=''){
 tour.push({part,p})
 let old=g.state.head,playerSize=1,shadowSize=1
 const events=new Set();let shadowPad=false,transfers=0,remounts=0,entered=false
 for(const c of p){
  const s=g.state
  if(at().spire&&D.circuits[at().atlas+'b'].some(k=>D.terrain[k].color==='purple'&&g.match(k)))shadowPad=true
  if(!g.move(names[dirs.indexOf(c)])||s.dead)throw Error([part,p,old,s.head,c,at().name,s.tail,s.dead].join(' '))
  playerSize=Math.max(playerSize,g.len)
  shadowSize=Math.max(shadowSize,1+(g.state.shadows[at().id]?.tail.length||0))
  if(at().atlas){
   const a=D.atlases[at().atlas]
   if(at().module)entered=true
   if(entered&&g.events.some(e=>e.type==='world'))remounts++
   for(const k of a.lips){
    const v=g.connection(k)
    if(v)assert.equal(g.connection(v),k)
   }
   for(const e of g.events)if(e.type==='push'&&g.room(e.at)!==g.room(g.state.head))transfers++
  }
  if(g.events.some(e=>['seal','feed','chest'].includes(e.type))){
   assert(!g.events.some(e=>e.type==='portal'))
   assert.equal(g.room(s.head),g.room(g.history.at(-1).head))
  }
  for(const e of g.events)events.add(e.type)
  if(!process.env.FAST&&g.events.some(e=>['rune','enter','seal','trial','chest','gem','feed','ending','truth'].includes(e.type))){
   const v=reload()
   if(events.has('enter')&&v.q.from){
    assert(v.retreat());assert(!v.q.from)
   }else{
    const saved=JSON.stringify(v.state)
    assert(v.undo())
    assert(v.move(names[dirs.indexOf(c)]))
    assert.deepEqual(v.state,JSON.parse(saved))
   }
   g=reload()
  }
  if(g.q.phase===4&&at()===D.core){
   for(const k of Object.keys(D.docks)){
    const b=g.linked(k)
    if(b)assert.equal(g.linked(b),k)
   }
  }
 }
 if(twins.has(part)){
  assert(playerSize>=3&&shadowSize>=2&&events.has('cut')&&events.has('push'),part)
 }
 if(D.atlases[part]&&!part.startsWith('trial')){
  assert(entered&&events.has('world')&&g.active[part],part)
  if(part!=='Z3.0')assert(transfers,part)
  if(!['Z3.0','Z3.2','Z3.5'].includes(part))assert(remounts>0,part)
  if(!['Z3.0','Z3.2'].includes(part))assert(events.has('bean')&&events.has('cut')&&playerSize>=3,part)
  if(part==='I0.8')assert(events.has('bomb'))
  if(part==='I1.8'){
   for(const e of ['cut','crumble','bean'])assert(events.has(e))
   const k=D.circuits[part].find(k=>D.terrain[k].color==='purple')
   assert.equal(g.state.shadows[g.room(k)].head,k)
  }
  if(part==='I2.8')assert(events.has('portal')&&events.has('dye'))
  if(part==='I3.8')assert(transfers>=2)
 }
 if(/^trial/.test(part)){
  assert(p.length<=55&&p.length>=45)
  for(const e of ['cut','bomb','dye','world','crumble','portal','trial'])assert(events.has(e),part+' '+e)
  const r=D.trials[Number(part.slice(-1))]
  assert.notEqual(g.state.shadows[r.top].head,D.shadows[r.top].head)
  assert(shadowPad)
 }
}
function find(start,next,goal,max=100000,degree=4){
 const q=[[start,'']],seen=new Set([JSON.stringify(start)])
 for(let i=0;i<q.length&&i<max;i++){
  const [a,p]=q[i]
  if(goal(a))return p
  for(let j=0;j<degree;j++){
   const b=next(a,j)
   if(b===null)continue
   const h=JSON.stringify(b)
   if(!seen.has(h)){seen.add(h);q.push([b,p+dirs[j%4]])}
  }
 }
 throw Error('cannot route '+at().name+' '+q.length+' '+JSON.stringify(start))
}
function go(dest){
 const a=g.state.head
 const p=find(a,(k,i)=>{
  const v=g.neighbor(k,...dxy[names[i]])
  const r=D.rooms[g.room(v)]
  if(!r||!g.pass(v)||g.state.objects[v]||D.locks[v]?.mode==='end')return null
  if(v!==dest&&(g.found.has(v)&&g.q.normal&&!V.bit(g.q.gems,g.found.get(v).star)||D.gates[v]!=null&&g.q.phase===2||D.terms[v]&&!V.bit(g.q.seals,r.zone)&&(g.q.traces>>(r.zone*4)&15)===15))return null
  if(g.room(v)!==g.room(a)&&!r.cross&&r.dock==null&&r!==D.seal)return null
  return v
 },k=>k===dest)
 walk(p,dest)
}
function lane(rs){
 for(const r of rs){
  if(g.state.head!==r.entry)walk(dirs[r.dir],r.name+' in')
  assert.equal(g.state.head,r.entry,r.name)
  walk(paths[r.name],r.name)
 }
}
assert(!g.beginFold());walk('uuuu','start')
for(let z=0;z<4;z++){
 for(const [k,v] of Object.entries(D.wingDoors))assert.equal(g.open(k),v<=z,'entrance '+k)
 note('zone'+z)
 const {groups,ring}=D.districts[z]
 const order=process.env.REVERSE?[0,3,2,1]:[0,1,2,3]
 for(const i of order){
  const {from,lane:row,bit}=groups[i]
  go(from);lane(row)
  assert(V.bit(g.q.traces,bit))
  walk(dirs[row.at(-1).dir],'cross')
  assert(at().cross)
  if(i===0)note('overview')
 }
 go(ring[4].entry);assert(V.bit(g.q.seals,z));assert.equal(at(),ring[4])
 go(D.districts[z].exit);lane(D.districts[z].home)
 walk(dirs[D.districts[z].home.at(-1).dir],'home');assert.equal(at(),D.arches[z])
 go(D.arrival);console.log('seal',z,g.state.steps)
}
note('trials')
const trialOrder=Object.entries(D.gates)
if(process.env.REVERSE)trialOrder.reverse()
for(const [k,z] of trialOrder){
 for(const [t,v] of Object.entries(D.gates))assert(g.pass(t))
 go(k);walk(paths['trial'+z],'trial'+z);console.log('trial',z,g.q.links)
}
assert.equal(g.q.seals,15);assert.equal(g.q.links,15)
tour.push({part:'map',p:'m'});assert(g.beginFold())
const boardState=JSON.stringify(g.q.map)
assert(g.mapMove("down"));assert(g.undo());assert.equal(JSON.stringify(g.q.map),boardState)
// Search backwards from the resolved board. Reversing a pull is a legal push.
const backwards=find([V.finish,[...V.goals].sort((a,b)=>a-b)],([p,b],i)=>{
 const d=[1,9,-1,-9][i%4],t=p+d,u=p-d,ok=x=>V.board[Math.floor(x/9)]?.[x%9]==='.'
 if(!ok(t)||b.includes(t)||i>=4&&!b.includes(u))return null
 return [t,i<4?b:b.map(k=>k===u?p:k).sort((a,b)=>a-b)]
},([p,b])=>p===V.finish&&V.boxes.every(k=>b.includes(k)),400000,8)
const path=[...backwards].reverse().map(c=>dirs[(dirs.indexOf(c)+2)%4]).join('')
assert.equal(path.length,104)
walk(path,'fold');note('isles');assert.equal(g.q.phase,4)
console.log('fold',path);assert(Object.keys(D.docks).every(k=>!g.linked(k)))
function macro(z,group){
 const aim=z===-1?0:group?D.islands[z].two:D.islands[z].one
 const points=g.positions(),num=({x,y})=>24+x+y*7
 const center=point(D.axis),start=24+g.head.x-center.x+7*(g.head.y-center.y)
 const p=find([start,[0,1,2,3].map(i=>num(points[i]))],([k,b],i)=>{
  const d=[1,7,-1,-7][i],t=k+d,u=t+d,x=t%7,y=Math.floor(t/7)
  if(x<0||x>6||y<0||y>6||Math.abs(t%7-k%7)>1||[3,21,27,45].includes(t))return null
  if(b.includes(t)&&(u===24||b.includes(u)||u%7<1||u%7>5||u<7||u>=42))return null
  return [t,b.map(a=>a===t?u:a)]
 },([k,b])=>z===-1?k===24:k===24+[2,14,-2,-14][aim]&&b[z]===24+[1,7,-1,-7][aim],720000)
 if(z===-1){walk(p,'finish');return}
 walk(p+dirs[aim].repeat(2),'dock '+z+' '+group)
 assert.equal(at().zone,z);assert.equal(at().dock,group)
}
const order=process.env.REVERSE?[3,1,2,0]:[0,1,2,3]
const scenic=!process.env.REVERSE&&!process.env.SHORT
for(const z of order)for(const i of (process.env.REVERSE?[1,0]:[0,1])){
 if(scenic&&z===0&&i===1){
  note('crossing')
  go(D.islands[z].other.gate)
 }else macro(z,i)
 const r=at()
 if(process.env.REVERSE&&i===1){
  const base=D.islands[z].base
  go(base.gate);go(r.gate)
 }
 go(r.gate);walk(dirs[i?D.islands[z].two:D.islands[z].one]);lane(D.islands[z].route.slice(i?5:0,i?15:5))
 const last=at()
 walk(dirs[['1,0','0,1','-1,0','0,-1'].indexOf(String(last.out))],'walk back')
 assert.equal(r,at())
 if(scenic&&z===0&&i===0)continue
 if(scenic&&z===0)go(K(D.islands[z].base.x+3,D.islands[z].base.y+3))
 const mouth=Object.keys(D.docks).find(k=>g.room(k)===at().id&&g.room(g.linked(k)||'blocked')===D.core.id)
 go(mouth);walk(dirs[D.docks[mouth].d].repeat(2));assert.equal(at(),D.core)
 console.log('wing',z,g.q.feeds,g.q.chests,g.count)
}
macro(-1,0)
assert(g.q.normal);assert.equal(g.count,60);assert(!g.q.trueEnd);console.log("ordinary ending",g.state.steps)
note('explore')
for(let z=0;z<4;z++){
 macro(z,0)
 const first=at()
 for(const r of D.secrets.slice(z*10,z*10+10)){
  go(r.portal);assert.equal(at().name,r.name)
  walk(paths[r.name],r.name)
 }
 const k=Object.keys(D.docks).find(k=>g.room(k)===first.id&&g.room(g.linked(k)||'blocked')===D.core.id)
 go(k);walk(dirs[D.docks[k].d].repeat(2));console.log(z,g.count)
}
macro(-1,0)
assert.equal(g.count,100);assert(g.q.trueEnd)
console.log('true ending',g.state.steps)
if(process.argv[2])require('fs').writeFileSync(process.argv[2],JSON.stringify(tour))
