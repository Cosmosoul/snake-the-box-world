const D=require('../world-data'),V=require('../voyage'),{point,K,dxy}=require('../engine'),assert=require('node:assert')
const paths=require('./v094-routes.json'),dirs='rdlu',names=V.directions
let g=new V(D)
function reload(){
 const copy=new V(D,JSON.parse(JSON.stringify(g.state)))
 copy.history=JSON.parse(JSON.stringify(g.history))
 assert.deepEqual(copy.state,g.state)
 assert.equal(copy.count,g.count)
 return copy
}
const zoneLengths=D.sections.map(row=>row.reduce((n,r)=>n+paths[r.name].length+1,0))
assert(zoneLengths.every(n=>n>=450&&n<=550))
assert.equal(D.total,100)
assert.equal(Object.keys(D.rooms).length,175)
assert.equal(Object.keys(D.milestones).length,28)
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
 let old=g.state.head
 const events=new Set();let shadowPad=false
 for(const c of p){
  const s=g.state
  if(at().trial&&D.circuits[at().name+'b'].some(k=>D.terrain[k].color==='purple'&&g.match(k)))shadowPad=true
  if(!g.move(names[dirs.indexOf(c)])||s.dead)throw Error([part,p,old,s.head,c,at().name,s.tail,s.dead].join(' '))
  for(const e of g.events)events.add(e.type)
  if(g.events.some(e=>['enter','seal','trial','chest','gem','feed','ending','truth'].includes(e.type))){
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
 if(/^trial/.test(part)){
  assert(p.length<=55&&p.length>=45)
  for(const e of ['cut','bomb','dye','world','crumble','portal','trial'])assert(events.has(e),part+' '+e)
  const r=D.trials[Number(part.slice(-1))]
  assert.notEqual(g.state.shadows[r.id].head,D.shadows[r.id].head)
  assert(shadowPad)
 }
}
function find(start,next,goal,max=100000){
 const q=[[start,'']],seen=new Set([JSON.stringify(start)])
 for(let i=0;i<q.length&&i<max;i++){
  const [a,p]=q[i]
  if(goal(a))return p
  for(let j=0;j<4;j++){
   const b=next(a,j)
   if(b===null)continue
   const h=JSON.stringify(b)
   if(!seen.has(h)){seen.add(h);q.push([b,p+dirs[j]])}
  }
 }
 throw Error('cannot route '+at().name+' '+q.length+' '+JSON.stringify(start))
}
function go(dest){
 const a=g.state.head
 const p=find(a,(k,i)=>{
  const v=g.neighbor(k,...dxy[names[i]])
  if(!g.pass(v)||g.state.objects[v]||v!==dest&&(g.found.has(v)&&g.q.normal&&!(g.q.gems&1<<g.found.get(v).star)||D.gates[v]!=null&&g.q.phase===2||g.room(v)!==g.room(a)))return null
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
 const r=D.sections[z][0],gate=D.seams[r.entry]
 go(gate)
 lane(D.sections[z]);console.log('seal',z,g.state.steps,g.q.seals)
}
for(const [k,z] of Object.entries(D.gates)){
 go(k);walk(paths['trial'+z],'trial'+z);console.log('trial',z,g.q.links)
}
assert.equal(g.q.seals,15);assert.equal(g.q.links,15)
assert(g.beginFold())
const boardState=JSON.stringify(g.q.map)
assert(g.mapMove('down'));assert(g.undo());assert.equal(JSON.stringify(g.q.map),boardState)
const path=find([40,[30,32,49]],([p,b],i)=>{
 const d=[1,9,-1,-9][i],t=p+d,u=t+d,ok=x=>V.board[Math.floor(x/9)]?.[x%9]==='.'
 if(!ok(t)||b.includes(t)&&(!ok(u)||b.includes(u)))return null
 return [t,b.map(k=>k===t?u:k).sort((a,b)=>a-b)]
},([p,b])=>p===V.finish&&V.goals.every(k=>b.includes(k)),300000)
walk(path,'fold');assert.equal(g.q.phase,4)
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
 },([k,b])=>z===-1?k===24:k===24+[2,14,-2,-14][aim]&&b[z]===24+[1,7,-1,-7][aim])
 if(z===-1){walk(p,'finish');return}
 walk(p+dirs[aim].repeat(2),'dock '+z+' '+group)
 assert.equal(at().zone,z);assert.equal(at().dock,group)
}
for(let i=0;i<2;i++)for(let z=0;z<4;z++){
 macro(z,i)
 const r=at()
 go(r.gate);walk(dirs[i?D.islands[z].two:D.islands[z].one]);lane(D.islands[z].route.slice(i?5:0,i?15:5))
 console.log('wing',z,g.q.feeds,g.q.chests,g.count)
}
macro(-1,0)
assert(g.q.normal);assert.equal(g.count,80);assert(!g.q.trueEnd);console.log("ordinary ending",g.state.steps)
for(let z=0;z<4;z++){
 macro(z,0)
 for(const r of D.secrets.slice(z*5,z*5+5)){
  go(r.portal);assert.equal(at().name,r.name)
  walk(paths[r.name],r.name)
 }
 const k=Object.keys(D.docks).find(k=>g.room(k)===at().id&&g.room(g.linked(k)||'blocked')===D.core.id)
 go(k);walk(dirs[D.docks[k].d].repeat(2));console.log(z,g.count)
}
macro(-1,0)
assert.equal(g.count,100);assert(g.q.trueEnd)
console.log('true ending',g.state.steps)
