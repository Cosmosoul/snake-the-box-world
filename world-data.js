/* Rooms share one lattice. Edges are solid except for authored paired seams. */
(function(root){
const floor=[],walls=[],terrain={},objects={},circuits={},wires=[],rooms={},links=[];
const key=(x,y)=>x+','+y, id=(x,y)=>key(Math.floor(x/7),Math.floor(y/7));
let r;
function room(x,y,rows){
 r={x:x*7,y:y*7,rows:rows.split('/'),ports:[]};rooms[key(x,y)]=r;
 if(r.rows.length!==5||r.rows.some(a=>a.length!==5))throw Error(rows);
}
const at=(x,y)=>key(r.x+x,r.y+y);
function obj(x,y,o,color,code){objects[at(x,y)]={o,color,code}}
const box=(x,y,c)=>obj(x,y,'box',c), dye=(x,y,c)=>obj(x,y,'paintbottle',c), bean=(x,y,c)=>obj(x,y,'bean',c);
function pair(x,y,u,v,c='purple'){const code=at(x,y);obj(x,y,'portal',c,code);obj(u,v,'portal',c,code)}
function crack(x,y,n=2){terrain[at(x,y)]={t:'crumble',n}}
function pad(x,y,color,...ids){const k=at(x,y);terrain[k]={t:'target',color};for(const i of ids)(circuits[i]??=[]).push(k)}
function door(x,y,d){terrain[at(x,y)]={t:'door',...(typeof d==='number'?{n:d}:{circuit:d})}}
function line(i,...ps){wires.push({id:i,points:ps.map(([x,y])=>[x+r.x,y+r.y])})}
// First sight line ends at a wall, so the first push cannot overshoot.
room(0,2,'##.##/#...#/#...#/#...#/#####');
box(3,3,'red');pad(4,3,'red','first');door(3,1,'first');line('first',[4,3],[4,2],[3,2],[3,1]);
// The same arrangement, rotated. The wall forces a change of pushing side.
room(0,1,'#..##/....#/#..../#..../##.##');
box(3,3,'red');pad(1,2,'red','bend');door(3,1,'bend');line('bend',[1,2],[3,2],[3,1]);
room(0,0,'##.##/#...#/...../#...#/##.##');
door(3,1,'twins');line('west',[0,3],[2,3],[2,1],[3,1]);line('east',[6,3],[4,3],[4,1],[3,1]);
// West. A bottle is caught against stone. The second bottle has to be moved.
room(-1,0,'##.##/....#/...../#.#.#/#####');
door(3,1,'west');box(4,3,'white');dye(2,3,'blue');pad(2,3,'blue','ink');door(1,3,'ink');line('ink',[2,3],[1,3]);
room(-2,0,'#...#/....#/...../#..../#...#');
box(4,3,'white');dye(2,2,'green');pad(2,4,'green','mix');door(1,3,'mix');line('mix',[2,4],[1,4],[1,3]);
// Two islands. The first trip teaches a pair by walking through it.
room(-3,0,'##.##/#..##/###../#..../#####');
pair(4,3,2,2);
room(-3,-1,'#####/#...#/..#../...../##.##');
box(3,2,'red');pair(2,2,4,4);pad(4,4,'red','echo');door(5,3,'echo');line('echo',[4,4],[5,4],[5,3]);
room(-2,-1,'#..../...../..#../..#../#...#');
box(2,3,'white');pair(2,4,4,3);dye(4,2,'purple');pad(4,1,'purple','prism');door(5,3,'prism');line('prism',[4,1],[5,1],[5,3]);
room(-1,-1,'#...#/....#/..#.#/#...#/##.##');
box(2,3,'purple');pad(4,3,'purple','west','twins');door(3,5,'west');line('west',[4,3],[4,4],[3,4],[3,5]);
// East. The first bite and the length shutter share a narrow sight line.
room(1,0,'##.##/#...#/...../#####/#####');
door(3,1,'east');bean(2,3,'red');door(5,3,2);
room(2,0,'#####/#..##/...../##.##/#####');
pad(3,2,'red','tread');door(4,3,'tread');line('tread',[3,2],[3,3],[4,3]);
// The neck breaks automatically. The far end of the crack stays reachable.
room(3,0,'##.##/##..#/....#/##..#/#####');
crack(2,3);door(3,1,1);
// Crossing the next crack sheds a box. Its landing site is the socket.
room(3,-1,'#####/##..#/....#/##.##/##.##');
bean(3,5,'white');bean(3,4,'blue');pad(3,4,'blue','molt');crack(3,3);door(1,3,'molt');line('molt',[3,4],[1,4],[1,3]);
// Recreate the demonstration on a different axis. This time the shed box
// must survive on a square that allows a second push.
room(2,-1,'#...#/....#/...../#...#/##..#');
bean(5,3,'white');bean(4,3,'green');crack(3,3);door(2,3,1);pad(4,2,'green','leave');door(1,3,'leave');line('leave',[4,2],[1,2],[1,3]);
room(1,-1,'#...#/...../...../...../#...#');
box(4,3,'white');dye(3,2,'blue');pad(2,4,'blue','east','twins');door(3,5,'east');line('east',[2,4],[2,5],[3,5]);
// North. A paired lock, a borrowed box across a seam, then a synthesis.
room(0,-1,'##.##/...../...../..#../#...#');
box(2,3,'blue');box(4,3,'purple');pad(4,2,'blue','cross');pad(2,2,'purple','cross');door(3,1,'cross');line('cross',[2,2],[3,2],[3,1]);line('cross',[4,2],[3,2]);
room(0,-2,'##.##/#...#/...../#...#/##.##');
door(3,1,'borrow');pad(4,3,'orange','borrow');line('borrow',[4,3],[4,1],[3,1]);
room(-1,-2,'#####/#..../#..../#...#/#####');
box(3,3,'white');dye(4,3,'orange');
room(0,-3,'##.##/....#/...../...../#...#');
bean(3,5,'white');bean(3,4,'red');crack(3,3);door(3,1,1);door(3,0,'heart');line('heart',[3,0],[3,2],[4,2],[4,4],[6,4]);
room(1,-3,'#####/#...#/....#/....#/#####');
dye(3,4,'green');pad(4,4,'green','heart');line('heart',[4,4],[0,4]);
room(0,-4,'#####/##.##/#...#/##.##/##.##');
line('heart',[3,2],[3,6]);
const exit=at(3,2);
function link(x,y,a,b){
 const l=rooms[key(x,y)],h=rooms[key(a,b)],dx=a-x,dy=b-y;
 if(Math.abs(dx)+Math.abs(dy)!==1)throw Error('edge');
 for(const [u,s] of [[l,1],[h,-1]])u.ports.push({x:u.x+3+3*dx*s,y:u.y+3+3*dy*s+(y===-3&&dx===1?1:0),dx:dx*s,dy:dy*s});
 links.push([key(x,y),key(a,b)]);
}
for(let y=2;y>-4;y--)link(0,y,0,y-1);
for(const s of [-1,1]){
 for(let i=0;i<3;i++)link(i*s,0,(i+1)*s,0);
 for(let i=1;i<3;i++)link(i*s,-1,(i+1)*s,-1);
 for(const i of [1,3])link(i*s,0,i*s,-1);
}
link(0,-2,-1,-2);link(0,-3,1,-3);
for(const u of Object.values(rooms))for(let y=0;y<7;y++)for(let x=0;x<7;x++){
 const a=u.x+x,b=u.y+y,k=key(a,b);
 (u.rows[y-1]?.[x-1]==='.'||u.ports.some(p=>p.x===a&&p.y===b)?floor:walls).push(k);
}
for(const k of [...Object.keys(objects),...Object.keys(terrain)])if(!floor.includes(k))throw Error('inside wall '+k);
// Keep only a single layer of masonry around each local silhouette.
const masonry=walls.filter(k=>{
 const [x,y]=k.split(',').map(Number);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
  if(id(x+i,y+j)===id(x,y)&&floor.includes(key(x+i,y+j)))return true;
 return false;
});
const data={floor,walls:masonry,rooms,id,links,terrain,objects,circuits,wires,start:{x:2,y:17,facing:'right'},exit,version:5};
if(typeof module!=='undefined')module.exports=data;else root.SNAKE_WORLD=data;
})(globalThis);









