const {run,mv,errs}=require('./test_vm.cjs');
const seq=(str)=>[...str].map(c=>({u:'up',d:'down',l:'left',r:'right'}[c]));
const cases={'p0':'rurd',braid:'urrrullldddrrrrrr',measure:'urdrrrrr',alias:'rrrlldd',dyealias:'rrrrrlllldd',fragile:'rrrr',reflect:'rrrr',topology:'lrdrrrrrdr',confluence:'rrrlddr',cross:'drrdluuullllldrrrrrrr',stitch:'urdrrrrrrr'};
for(const [id,str] of Object.entries(cases)){run(`if(WORLD.active!=='world') WORLD.test.end(); WORLD.test.enter('${id}');WORLD.signals.delete('${id}');`);const a=mv(seq(str));const state=run(`({solved:WORLD.signals.has('${id}'),active:WORLD.active,head:G.head,body:G.bodyColors,dead:G.dead,pending:G.pendingDeath})`);console.log(id,a.map(x=>x?'✓':'-').join(''),state);run('if(WORLD.active!=="world") WORLD.test.end();');}
console.log('errors',errs.slice(0,20));
