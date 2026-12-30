const assert=require('node:assert/strict'),D=require('../world-data.js'),{Engine,point}=require('../engine.js');
const routes=require('./verified-route.json');
for(const {route,check} of routes){
 const g=new Engine(D),seen=new Set(),events=new Set(),crossed=new Set();
 let transfer=false;
 for(const [i,c] of [...route].entries()){
  const old=D.id(g.head.x,g.head.y);seen.add(old);
  assert(g.move(({u:'up',d:'down',l:'left',r:'right'})[c]),'step '+i);
  assert(!g.state.dead);
  for(const e of g.events)events.add(e.type);
  const here=D.id(g.head.x,g.head.y);
  if(old!==here){
   assert(check.includes(i+1));crossed.add([old,here].sort().join('/'));
   if(g.events.some(e=>e.type==='push'))transfer=true;
   if(here==='0,-1')assert(g.active.twins);
  }
 }
 assert(g.state.won&&g.active.heart&&transfer);
 assert.equal(seen.size,Object.keys(D.rooms).length);
 assert.equal(crossed.size,D.links.length);
 for(const t of ['cut','portal','dye','crumble','bean','push','win'])assert(events.has(t),t);
 const restored=new Engine(D,JSON.parse(JSON.stringify(g.state)));
 restored.history=JSON.parse(JSON.stringify(g.history));
 while(restored.history.length)assert(restored.undo());
 assert.deepEqual(restored.snapshot(),new Engine(D).snapshot());
 console.log('Complete',route.length,'moves',seen.size,'rooms',crossed.size,'edges, reload and undo passed');
}
