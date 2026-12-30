/* Worldfold — continuous-world topology, authored relay rooms and fold interiors.
   Original levels remain the geometry of folded spaces, not a selectable level list. */
(function(){
'use strict';
const W=11,H=9,CELL=80;
const colors=['white','red','orange','green','blue','purple'];
const themeColor={root:'white',growth:'green',number:'orange',fold:'blue',space:'purple',mirror:'black',pigment:'red',final:'white'};
const palette={root:'#b0c5c3',growth:'#5cc668',number:'#f0a030',fold:'#5a9ae0',space:'#b065d8',mirror:'#a5aecb',pigment:'#e05555',final:'#e3d3a4'};
const layout=[
 ['glass',-2,-2,'pigment',[39,40]],['mirror',-1,-2,'mirror',[21,34,27]],['echo',0,-2,'fold',[13,26]],['fold',1,-2,'fold',[11,12]],['number',2,-2,'number',[35,42,43,44]],
 ['orbit',-2,-1,'space',[37,38]],['shrine',-1,-1,'space',[15,17,18]],['portal',0,-1,'fold',[23]],['spire',1,-1,'number',[8,7,9]],['dial',2,-1,'number',[28,10,41]],
 ['atlas',-2,0,'space',[19,36,20]],['cart',-1,0,'space',[14,16]],['atrium',0,0,'root',[0,1]],['coil',1,0,'growth',[30,31,29]],['loom',2,0,'growth',[5,32,24]],
 ['dye',-2,1,'pigment',[]],['vault',-1,1,'pigment',[]],['basin',0,1,'root',[3,4,2]],['knot',1,1,'growth',[22,33]],['tail',2,1,'growth',[25,6]],
 ['deep',-2,2,'final',[]],['crown',-1,2,'final',[]],['origin',0,2,'final',[]]
];
const meta=Object.fromEntries(layout.map(([id,x,y,region,ids])=>[id,{id,x,y,region,folds:ids.map(n=>'p'+n),arches:[],wells:[],springs:[],relays:[],decor:[],links:{}}]));
const grid=(w,h)=>Array.from({length:h},()=>Array(w).fill(null));
const mkRoom=(id,w=W,h=H)=>({id,w,h,terrain:grid(w,h),objects:grid(w,h)});
const rooms=layout.map(([id])=>mkRoom(id));
const room=id=>rooms.find(r=>r.id===id);
const set=(id,x,y,t)=>room(id).terrain[y][x]=t;
const obj=(id,x,y,o)=>room(id).objects[y][x]=o;
const wall=(id,pts)=>pts.forEach(([x,y])=>set(id,x,y,{t:'wall'}));
const bean=(id,x,y,c='white')=>obj(id,x,y,{o:'bean',color:c});
const box=(id,x,y,c)=>obj(id,x,y,{o:'box',color:c});
const bottle=(id,x,y,c)=>obj(id,x,y,{o:'paintbottle',color:c});
const bomb=(id,x,y)=>obj(id,x,y,{o:'bomb'});
const target=(id,x,y,c,signal)=>{set(id,x,y,{t:'target',color:c,signal});if(signal)meta[id].relays.push({x,y,signal,color:c});};
const door=(id,x,y,n)=>set(id,x,y,{t:'door',n});
const crumble=(id,x,y,n)=>set(id,x,y,{t:'crumble',n});
const spring=(id,x,y,c='white')=>{bean(id,x,y,c);meta[id].springs.push({x,y,color:c});};
const well=(id,x,y)=>meta[id].wells.push({x,y});
const portal=(id,x,y,code,c)=>obj(id,x,y,{o:'portal',code,color:c});
const byCoord=Object.fromEntries(layout.map(([id,x,y])=>[x+','+y,id]));
const edges=[];
function link(a,b,gate=null){
 const A=meta[a],B=meta[b],dx=B.x-A.x,dy=B.y-A.y;
 if(Math.abs(dx)+Math.abs(dy)!==1) throw Error('Nonadjacent edge '+a+' '+b);
 const da=dx===1?'right':dx===-1?'left':dy===1?'down':'up',db={right:'left',left:'right',up:'down',down:'up'}[da];
 const id=a+'~'+b;
 A.links[da]={to:b,edge:id,gate}; B.links[db]={to:a,edge:id,gate};
 edges.push({id,a,b,da,db,gate});
 if(gate){for(const [rid,dir] of [[a,da],[b,db]]){
  const p=dir==='left'?[0,4]:dir==='right'?[10,4]:dir==='up'?[5,0]:[5,8];
  set(rid,p[0],p[1],{t:'door',n:gate.kind==='length'?gate.n:1,wgate:id});
 }}
}
const length=n=>({kind:'length',n,color:'white'});
const sig=(key,color='green')=>({kind:'signal',key,color});
const core=(key,color)=>({kind:'core',key,color});
const final={kind:'final',color:'white'};
// The topology is a ring with branches and return routes. The south vault can be
// seen immediately but can be reached via six separate physical circuits.
link('atrium','coil');link('atrium','basin');link('atrium','portal',length(3));link('atrium','cart',sig('atlasPlate','purple'));
link('coil','loom',length(2));link('coil','knot');link('loom','tail');link('knot','tail',sig('tailPlate','green'));link('basin','knot');
link('loom','dial',length(3));link('dial','spire');link('dial','number',sig('measurePlate','orange'));link('spire','fold',length(2));link('number','fold');
link('spire','portal');link('portal','echo',sig('aliasPlate','blue'));link('echo','fold');link('portal','shrine',sig('aliasPlate','blue'));link('echo','mirror',length(1));
link('shrine','mirror');link('shrine','cart');link('cart','atlas',sig('atlasPlate','purple'));link('atlas','orbit');link('orbit','shrine',core('space','purple'));
link('orbit','glass');link('mirror','glass',sig('mirrorPlate','black'));link('atlas','dye',length(2));
link('dye','vault',sig('pigmentPlate','red'));link('cart','vault',sig('pigmentPlate','red'));link('basin','vault',core('pigment','red'));
link('dye','deep');link('deep','crown',final);link('vault','crown',final);link('basin','origin',final);link('origin','crown');
// A few original-style floor arrangements teach the same rules on the traversable map.
wall('atrium',[[1,1],[9,1],[1,7],[9,7],[3,1],[7,1]]);well('atrium',5,5);spring('atrium',3,4);spring('atrium',7,4);target('atrium',5,2,'white',null);
wall('basin',[[3,2],[7,2],[3,6],[7,6]]);well('basin',5,5);spring('basin',3,4);spring('basin',7,4);
wall('coil',[[3,3],[3,5],[7,3],[7,5]]);box('coil',4,4,'red');target('coil',6,4,'red','coilPlate');well('coil',5,6);spring('coil',3,4);spring('coil',7,4);spring('coil',4,6,'red');target('coil',5,7,'red','spanPlate');
wall('loom',[[2,3],[2,5],[8,3],[8,5],[4,2],[6,6]]);well('loom',5,6);spring('loom',3,4);spring('loom',5,3);spring('loom',7,4);
wall('knot',[[3,3],[7,3],[3,5],[7,5]]);well('knot',5,6);spring('knot',3,4,'red');spring('knot',7,4,'green');target('knot',5,1,'white','spanPlate');
wall('tail',[[3,3],[5,3],[7,3],[3,5],[5,5],[7,5]]);well('tail',5,6);spring('tail',4,4,'red');target('tail',6,4,'red','tailPlate');target('tail',7,4,'white','tailPlate');spring('tail',2,4);
wall('spire',[[3,2],[3,3],[3,5],[3,6],[7,2],[7,3],[7,5],[7,6]]);well('spire',5,6);spring('spire',4,4);spring('spire',6,4);spring('spire',5,2);
wall('dial',[[5,1],[5,2],[5,3],[5,5],[5,6],[5,7]]);door('dial',5,4,3);well('dial',3,6);spring('dial',2,4);spring('dial',4,4);target('dial',7,4,'white','measurePlate');well('dial',8,6);spring('dial',8,4);
wall('number',[[3,3],[7,3],[3,5],[7,5]]);crumble('number',4,4,3);crumble('number',5,4,2);crumble('number',6,4,3);well('number',5,6);spring('number',2,4);spring('number',8,4);
wall('portal',[[3,3],[3,5],[7,3],[7,5]]);box('portal',4,4,'red');portal('portal',6,4,'world-alias','purple');target('portal',6,4,'red','aliasPlate');well('portal',5,6);spring('portal',2,4);spring('portal',8,4);
wall('echo',[[3,2],[7,2],[3,6],[7,6]]);portal('echo',2,4,'world-echo','blue');portal('echo',8,4,'world-echo','blue');portal('echo',8,6,'world-alias','purple');target('echo',8,6,'red','aliasPlate');well('echo',5,5);spring('echo',5,3);
wall('fold',[[3,3],[7,3],[3,5],[7,5]]);well('fold',5,6);spring('fold',4,4);spring('fold',6,4);
wall('cart',[[3,3],[7,3],[3,5],[7,5]]);box('cart',4,4,'purple');target('cart',6,4,'purple','atlasPlate');box('cart',6,2,'orange');target('cart',6,3,'orange','atlasPlate');well('cart',5,6);spring('cart',2,4);portal('cart',5,2,'atlas-hub','purple');meta.cart.decor.push({x:8,y:4,kind:'atlasSocket',color:'purple'});
wall('atlas',[[3,2],[7,2],[3,6],[7,6]]);well('atlas',5,5);spring('atlas',3,4);spring('atlas',7,4);portal('atlas',5,2,'atlas-a','purple');
wall('orbit',[[2,3],[2,5],[8,3],[8,5]]);well('orbit',5,5);spring('orbit',3,4);spring('orbit',7,4);
wall('shrine',[[3,3],[7,3],[3,5],[7,5]]);well('shrine',5,6);spring('shrine',2,4);spring('shrine',8,4);
wall('mirror',[[3,3],[7,3],[3,5],[7,5],[1,5],[9,5],[1,7],[9,7]]);well('mirror',5,5);spring('mirror',3,4);spring('mirror',7,4);target('mirror',6,6,'black','mirrorPlate');portal('mirror',5,2,'atlas-b','purple');
wall('glass',[[2,3],[8,3],[2,5],[8,5]]);well('glass',5,5);spring('glass',3,4);spring('glass',7,4);
wall('dye',[[3,3],[7,3],[3,5],[7,5]]);box('dye',4,4,'red');bottle('dye',6,4,'blue');target('dye',8,4,'blue','pigmentPlate');well('dye',5,6);spring('dye',2,4);
wall('vault',[[3,2],[7,2],[3,6],[7,6]]);well('vault',5,6);spring('vault',3,4);spring('vault',7,4);
wall('origin',[[3,3],[7,3],[3,5],[7,5]]);well('origin',5,6);spring('origin',3,4);spring('origin',7,4);
wall('deep',[[3,3],[7,3],[3,5],[7,5]]);well('deep',5,6);spring('deep',3,4);spring('deep',7,4);
wall('crown',[[2,3],[2,5],[8,3],[8,5],[4,2],[6,2],[4,6],[6,6]]);well('crown',5,6);spring('crown',3,4);spring('crown',7,4);
// Keep the inner approach to each physical boundary open.
for(const m of Object.values(meta))for(const dir of Object.keys(m.links)){const p=dir==='left'?[1,4]:dir==='right'?[9,4]:dir==='up'?[5,1]:[5,7];if(room(m.id).terrain[p[1]][p[0]]?.t==='wall')room(m.id).terrain[p[1]][p[0]]=null;}
// New hand-authored folds. The mechanics are present from the start; there are no
// ability pickups. An interior crossing changes geometry, never the verb set.
function chamber(id,region,ascii,targets=[],extras={}){
 const h=ascii.length,w=ascii[0].length,r=mkRoom(id+'-r',w,h);let start={roomId:r.id,x:1,y:1,facing:'right',bodyColors:[]};
 const bc={r:'red',g:'green',b:'blue',w:'white',p:'purple',o:'orange'};
 ascii.forEach((row,y)=>{if(row.length!==w)throw Error(id+' row '+y);[...row].forEach((v,x)=>{
  if(v==='#')r.terrain[y][x]={t:'wall'};
  else if(v==='@')start={...start,x,y};
  else if(v==='!')r.objects[y][x]={o:'bomb'};
  else if(v==='*')r.terrain[y][x]={t:'crumble',n:2};
  else if('123456'.includes(v))r.terrain[y][x]={t:'door',n:+v};
  else if(bc[v])r.objects[y][x]={o:'bean',color:bc[v]};
  else if(bc[v.toLowerCase()])r.objects[y][x]={o:'box',color:bc[v.toLowerCase()]};
 });});
 targets.forEach(([x,y,color])=>r.terrain[y][x]={t:'target',color});
 (extras.objects||[]).forEach(([x,y,o])=>r.objects[y][x]=o);
 if(extras.start)Object.assign(start,extras.start);
 return {id,region,rooms:[r],layout:[{roomId:r.id,x:0,y:0}],start,shadows:(extras.shadows||[]).map(s=>({...s,roomId:r.id})),passageWidth:3};
}
const created={};
created.braid=chamber('braid','growth',[
 '#########','#.......#','#.r.b...#','#.......#','#@.###..#','#.......#','#########'
],[[5,5,'red'],[6,5,'blue'],[7,5,'white']]);
created.measure=chamber('measure','number',[
 '#########','#...#...#','#w..#...#','#@w.3...#','#...#...#','#...#...#','#########'
],[[5,3,'white'],[6,3,'white'],[7,3,'white']]);
created.alias=chamber('alias','fold',[
 '#########','#.......#','#.......#','#@.R....#','#...#...#','#.......#','#########'
],[[5,3,'red'],[7,5,'red'],[2,5,'white']],{objects:[[5,3,{o:'portal',color:'purple',code:'a'}],[7,5,{o:'portal',color:'purple',code:'a'}]]});
created.dyealias=chamber('dyealias','pigment',[
 '###########','#.........#','#.........#','#@.R......#','#....#....#','#.........#','###########'
],[[7,3,'blue'],[9,5,'blue'],[2,5,'white']],{objects:[[5,3,{o:'paintbottle',color:'blue'}],[7,3,{o:'portal',color:'blue',code:'d'}],[9,5,{o:'portal',color:'blue',code:'d'}]]});
created.fragile=chamber('fragile','number',[
 '#########','#########','#########','#..@*...#','#########','#########','#########'
],[[3,3,'blue'],[7,3,'white']],{start:{bodyColors:['red','blue'],facing:'right'}});
created.reflect=chamber('reflect','mirror',[
 '#########','#.......#','#.......#','#@......#','#.......#','#.......#','#########'
],[[5,3,'white'],[5,5,'black']],{shadows:[{x:1,y:5,facing:'right',bodyColors:[]}]});
// The worldboxes live in the anchor room. Sliding the violet room one tile left
// opens a passage that was a wall one turn earlier. The room remains aligned.
(function(){const a=mkRoom('topology-a',7,7),b=mkRoom('topology-b',7,7);a.objects[2][2]={o:'worldbox',roomId:a.id,color:'orange'};a.objects[2][4]={o:'worldbox',roomId:b.id,color:'purple'};b.terrain[4][4]={t:'target',color:'white'};created.topology={id:'topology',region:'space',rooms:[a,b],layout:[{roomId:a.id,x:0,y:0},{roomId:b.id,x:7*CELL*2,y:0}],start:{roomId:a.id,x:5,y:2,facing:'left',bodyColors:[]},shadows:[],passageWidth:3};})();
created.confluence=chamber('confluence','final',[
 '#############','#.....#.....#','#.....#.....#','#@.R..#.....#','#.....#.....#','#.....#.....#','#.....#.....#','#############'
],[[5,3,'blue'],[9,3,'blue'],[10,5,'white']],{objects:[[4,3,{o:'paintbottle',color:'blue'}],[5,3,{o:'portal',color:'blue',code:'c'}],[9,3,{o:'portal',color:'blue',code:'c'}],[3,5,{o:'portal',color:'orange',code:'z'}],[9,5,{o:'portal',color:'orange',code:'z'}]]});
created.cross=chamber('cross','final',[
 '###########','#.........#','#..r......#','#.........#','#@..###...#','#.........#','#..b......#','#.........#','###########'
],[[7,3,'red'],[8,3,'blue'],[9,3,'white']],{objects:[[2,6,{o:'portal',color:'purple',code:'x'}],[7,5,{o:'portal',color:'purple',code:'x'}]]});
created.stitch=chamber('stitch','final',[
 '###########','#....#....#','#.w..#....#','#@w..3....#','#....#....#','#....#....#','###########'
],[[7,3,'white'],[8,3,'white'],[9,3,'white']],{objects:[[3,5,{o:'portal',color:'blue',code:'s'}],[9,5,{o:'portal',color:'blue',code:'s'}]]});
// Relays have no item/ability reward: they are persistent physical circuits.
const original=window.LEVELS.levels;const folds={};
for(let i=0;i<original.length;i++)folds['p'+i]={...structuredClone(original[i]),worldId:'p'+i,original:true};
for(const [id,l] of Object.entries(created))folds[id]={...l,worldId:id,original:false};
// Fold placement and shortcut endpoints. Each is an independently revisitable
// place with a physical doorway; some open a second doorway across the map.
const additions={coil:['braid'],spire:['measure'],echo:['alias'],dye:['dyealias'],number:['fragile'],mirror:['reflect'],atlas:['topology'],origin:['confluence'],deep:['cross'],vault:['stitch']};
Object.entries(additions).forEach(([id,ids])=>meta[id].folds.push(...ids));
const coreRequirements={
 growth:['p5','p22','p25','p33','braid','coilPlate','tailPlate','spanPlate'],
 number:['p7','p9','p28','p35','p42','p44','measure','fragile','measurePlate'],
 fold:['p11','p12','p13','p23','p26','alias','aliasPlate'],
 space:['p14','p15','p18','p19','p36','p37','p38','topology','atlasPlate'],
 mirror:['p21','p34','p27','reflect','mirrorPlate'],
 pigment:['p39','p40','dyealias','pigmentPlate']
};
const required=new Set(Object.values(coreRequirements).flat().concat(['confluence','cross','stitch']));
const candidates=[[2,2],[8,2],[2,6],[8,6],[5,1],[5,7],[1,2],[9,6],[1,6],[9,2],[4,1],[6,7]];
const archByFold={};
for(const m of Object.values(meta)){
 const r=room(m.id);let slot=0;
 for(const fid of m.folds){
  let p;while(slot<candidates.length){const q=candidates[slot++];if(!r.terrain[q[1]][q[0]]&&!r.objects[q[1]][q[0]]&&!m.wells.some(v=>v.x===q[0]&&v.y===q[1])&&!m.springs.some(v=>v.x===q[0]&&v.y===q[1])){p=q;break;}}
  if(!p)throw Error('No arch tile for '+fid+' in '+m.id);
  const a={x:p[0],y:p[1],fid,room:m.id,required:required.has(fid),region:m.region,color:themeColor[m.region]};m.arches.push(a);archByFold[fid]=a;
 }
}
// A solved fold can expose its far-side door, so puzzle chambers can become
// travel shortcuts rather than dangling dead ends.
const shortcuts={'p3':'knot','p5':'spire','p7':'fold','p15':'orbit','p16':'portal','p24':'dial','p26':'mirror','p34':'glass','p38':'dye','p40':'vault','p44':'echo','confluence':'crown','cross':'crown','stitch':'crown'};
const farByFold={};
for(const m of Object.values(meta))m.farArches=[];
const farCandidates=[[1,2],[9,6],[1,6],[9,2],[4,1],[6,7],[1,3],[9,5],[2,1],[8,7],[4,7],[6,1]];
for(const [fid,dest] of Object.entries(shortcuts)){const m=meta[dest],r=room(dest),p=farCandidates.find(([x,y])=>!r.terrain[y][x]&&!r.objects[y][x]&&![...m.arches,...m.farArches,...m.wells,...m.springs,...m.decor].some(a=>a.x===x&&a.y===y));if(!p)throw Error('No far arch in '+dest);const a={x:p[0],y:p[1],fid,room:dest,required:false,region:m.region,color:themeColor[m.region],far:true};m.farArches.push(a);farByFold[fid]=a;}

const shadow=[{roomId:'mirror',x:3,y:6,facing:'right',bodyColors:[]}];
const overworld={id:'overworld',_world:true,rooms,layout:layout.map(([id,x,y])=>({roomId:id,x:x*W*CELL,y:y*H*CELL})),start:{roomId:'atrium',x:5,y:4,facing:'right',bodyColors:[]},passageWidth:1,shadows:shadow};
window.WORLD_DATA={overworld,meta,edges,folds,archByFold,coreRequirements,required,shortcuts,farByFold,themeColor,palette,finalFolds:['confluence','cross','stitch'],finalRoom:'crown',finalCell:{x:5,y:3}};
})();
