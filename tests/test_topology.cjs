const assert=require('node:assert/strict'),D=require('../world-data.js'),{Engine,K,point,dxy}=require('../engine.js');
const {walk,pushSolve,run}=require('./test_continuous.cjs');
const dirs=Object.values(dxy),F=new Set(D.floor);
const neighbors=k=>{const p=point(k);return dirs.map(([a,b])=>K(p.x+a,p.y+b)).filter(x=>F.has(x))};
const q=[K(D.start.x,D.start.y)],S=new Set(q);for(let i=0;i<q.length;i++)for(const n of neighbors(q[i]))if(!S.has(n)){S.add(n);q.push(n)}
assert.equal(S.size,F.size,'Every floor is in one coordinate-space connected component');
for(const [k,t] of Object.entries(D.terrain)){
 if(t.t!=='door')continue;const n=neighbors(k);assert.equal(n.length,2,'Gate is a genuine chokepoint: '+k);
 const seen=new Set([k,n[0]]),queue=[[n[0],0]];for(let i=0;i<queue.length;i++){const [p,d]=queue[i];if(p===n[1]){assert(d>=12,'Local bypass of gate '+k);break}for(const p2 of neighbors(p))if(!seen.has(p2)){seen.add(p2);queue.push([p2,d+1])}}
}
console.log('Topology:',F.size,'connected floor cells;',Object.values(D.terrain).filter(t=>t.t==='door').length,'physical chokepoints');
const g=new Engine(D);
walk(g,'51,31');walk(g,'52,31');run(g,['down']);assert.equal(g.len,2); // white
// Approach the next two beans from the left.
run(g,['right','up','right','right','right','right','right','right','right','right','right','down','down','down']);
console.log('growth after crack',g.state.head,g.len,g.state.tail,g.state.colors);
assert.equal(g.len,1);
assert.equal(g.state.objects['62,32']?.color,'red');assert.equal(g.state.objects['62,31']?.color,'green');
pushSolve(g,'62,32','59,29',[50,26,68,38]);pushSolve(g,'62,31','60,29',[50,26,68,38]);assert(g.active.braid);
console.log('Growth branch: persistent detached red and green boxes power a physical gate.');
const snapshot=g.snapshot(),history=JSON.parse(JSON.stringify(g.history)),g2=new Engine(D,snapshot);g2.history=history;
const old=g2.state.steps;assert(g2.undo());assert.equal(g2.state.steps,old-1);assert(g.undo());assert.deepEqual(g.snapshot(),g2.snapshot());
while(g2.history.length)g2.undo();assert.deepEqual(g2.snapshot(),new Engine(D).snapshot());
console.log('Save/load and undo back to new world: pass.');
