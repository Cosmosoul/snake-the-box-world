const assert=require('node:assert/strict'), D=require('../world-data.js'),{Engine,K,point,dxy}=require('../engine.js');
const dirs=Object.keys(dxy), opp={up:'down',down:'up',left:'right',right:'left'};
function add(k,dir){let p=point(k);let [a,b]=dxy[dir];return K(p.x+a,p.y+b)}
function bounded(k,box){if(!box)return true;let p=point(k);return p.x>=box[0]&&p.y>=box[1]&&p.x<=box[2]&&p.y<=box[3]}
function walkPath(g,goal,bounds=null,{cracks=false,beans=false,portal=false}={}){
 let q=[g.state.head],seen=new Map([[g.state.head,null]]);for(let i=0;i<q.length;i++){let k=q[i];if(k===goal){let arr=[];while(seen.get(k)){const [prev,d]=seen.get(k);arr.push(d);k=prev;}return arr.reverse()}
 for(const d of dirs){const n=add(k,d),o=g.state.objects[n];if(seen.has(n)||!bounded(n,bounds)||!g.pass(n)||g.at(n)||o&&!(beans&&o.o==='bean')&&!(portal&&o.o==='portal')||!cracks&&n in g.state.cracks)continue;seen.set(n,[k,d]);q.push(n)}
 }return null;
}
const run=(g,seq)=>{for(const d of seq){if(!g.move(d)||g.state.dead)throw Error('Bad move '+d+' from '+g.state.head)}};
function walk(g,k,bounds=null,opts={}){const seq=walkPath(g,k,bounds,opts);if(!seq)throw Error('No path from '+g.state.head+' to '+k);run(g,seq);return seq;}
function bcolor(g,k){const o=g.state.objects[k];return o?.o==='box'?o.color:o?.o==='portal'?o.coveredBox?.color:undefined}
function pushSolve(g,from,goal,bounds){
 if(g.match(goal))return [];
 const q=[{state:g.snapshot(),at:from,route:[]}], seen=new Set();let trials=0;
 for(let i=0;i<q.length&&i<12000;i++){
  const cur=q[i], eg=new Engine(D,cur.state), col=bcolor(eg,cur.at);if(!col)continue;
  const signature=cur.at+'|'+eg.state.head+'|'+col+'|'+Object.entries(eg.state.cracks).filter(([k,v])=>bounded(k,bounds)).map(([k,v])=>v).join('')+'|'+Object.entries(eg.state.objects).filter(([k,o])=>bounded(k,bounds)&&o.o==='paintbottle').map(([k,o])=>k).join(':');
  if(seen.has(signature))continue;seen.add(signature);
  for(const d of dirs){const behind=add(cur.at,opp[d]),forward=add(cur.at,d);
   if(!bounded(behind,bounds)||!bounded(forward,bounds))continue;
   const path=walkPath(eg,behind,bounds,{cracks:true});if(!path)continue;
   const next=new Engine(D,cur.state);try{run(next,path);run(next,[d])}catch(e){continue}trials++;
   if(next.state.head!==cur.at)continue;
   const route=cur.route.concat(path,d);if(next.match(goal)){run(g,route);console.log('solved',from,'=>',goal,'moves',route.length,'trials',trials);return route;}
   let out=forward;if(!bcolor(next,out)&&next.state.objects[forward]?.o==='portal')out=next.pair(forward);
   if(!out||!bcolor(next,out))continue;
   q.push({state:next.snapshot(),at:out,route});
  }
 }
 throw Error('no box route '+from+' -> '+goal+' trials '+trials+' states '+seen.size+' head '+g.state.head)
}
function testComplete(){
const route=[];
const g=new Engine(D), step=seq=>{run(g,seq);route.push(...seq)}, go=(k,bounds,opts)=>route.push(...walk(g,k,bounds,opts)), push=(from,to,b)=>{const x=pushSolve(g,from,to,b);route.push(...x)};
step(['right','right','right','right']);
assert(g.active.atrium);go('37,18');go('35,29');go('12,29'); 
push('11,28','19,27',[7,25,23,37]);push('12,34','19,34',[7,25,23,37]);assert(g.active.split);
go('15,21');go('11,13');
push('12,13','16,13',[9,7,26,20]);assert(g.active.alias);
// solve dye in NW using original paint bottle mechanics
push('13,18','20,18',[9,7,26,20]);assert(g.active.amber);
// A closed numeric gate must be approached with the correct length. The
// adjacent crumbling tile then offers an actual way to sever that tail.
go('29,13');go('35,12');step(['right']);assert.equal(g.len,2);
step(['down','right','right','down','down','right','right','up','up',...Array(13).fill('right')]);
console.log('east entry',g.state.head,g.len);
assert.equal(g.len,1);
push('54,11','58,11',[51,7,68,21]);assert(g.active.transfer);
push('62,10','65,10',[51,7,68,21]);assert(g.active.exchange);
go('73,19');go('67,27');go('49,31');go('37,29');go('15,24');go('6,47');go('24,47');go('31,46');
push('30,50','37,51',[28,46,42,59]);push('31,54','38,55',[28,46,42,59]);assert(g.active.sorting);
go('37,64');
push('33,68','40,68',[29,64,62,74]);push('42,72','44,72',[29,64,62,74]);push('49,72','56,69',[29,64,62,74]);assert(g.active.heart);
console.log('heart opened; head',g.state.head,'moves',g.state.steps);
go('57,68');step(['right','right']);assert.equal(g.len,3);
step(['down','down','right','right','right','right','up','up','up','up','right','right','right','up','right','right']);
console.log('tailwork',g.state.head,'len',g.len,'body',g.state.tail,g.state.colors);
console.log('blue boxes',Object.entries(g.state.objects).filter(([k,o])=>o.color==='blue'&&point(k).x>64&&point(k).y>60));
push('66,65','70,65',[65,63,71,69]);assert(g.active.last);go('78,66');assert(g.state.won);console.log('Verified full traversal:',route.length,'moves, final position',g.state.head);assert(g.undo());assert(!g.state.won);assert.equal(g.state.head,'77,66');require('node:fs').writeFileSync(require('node:path').join(__dirname,'verified-route.json'),JSON.stringify(route));
}
if(require.main===module)testComplete();
module.exports={walk,walkPath,pushSolve,run,testComplete};
