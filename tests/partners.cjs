// Attribute cuts to the acting head without changing the game engine.
const assert=require('node:assert/strict'),V=require('../voyage'),D=require('../world-data')
const paths=require('./v094-routes.json')
let assisted=0,both=0
for(const r of [...D.sections.flat(),...D.islands.flatMap(a=>a.route)]){
 if(!D.shadows[r.id])continue
 const g=new V(D),pushers=new Set(),step=g.stepActor
 g.q.started=true;g.state.head=r.entry
 g.stepActor=function(dir){
  const partner=this.other||this.state.shadows[r.id]
  const before=partner.tail.slice(),n=this.events.length,ok=step.call(this,dir)
  for(const event of this.events.slice(n)){
   if(event.type==='cut'&&before.includes(event.at))pushers.add(this.other?'shadow':'player')
  }
  return ok
 }
 for(const ch of paths[r.name])assert(g.move(V.directions['rdlu'.indexOf(ch)]))
 if(pushers.size)assisted++
 if(pushers.size===2)both++
}
assert.equal(assisted,38);assert(both>=15)
console.log({assisted,both})
