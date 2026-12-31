/* Rooms share one lattice. Edges are solid except for authored paired seams. */
(function(root){
function makeWorld(classicIntro=false,legacy=false,expanded=!legacy,remix=expanded&&!legacy){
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
room(0,2,'##.##/#..../#..../...../#####');
box(4,3,'red');pad(4,4,'red','first');door(3,1,'first');door(5,3,'relay');door(0,4,'relay');line('first',[4,4],[3,4],[3,1]);line('relay',[5,3],[5,4.38],[-.5,4.38]);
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
/* Three open forks. The longer arm demonstrates the interaction that the
   short arm asks the player to infer. Both join the same physical landing.
   Offsets are local column,row. Coordinates rotate with the masonry. */
const bands=[], designs={};
const hue={r:'red',b:'blue',g:'green',w:'white',p:'purple',o:'orange'};
const cutouts={
 tiny:'#####/#...#/...../#...#/#####',
 hall:'#...#/#...#/...../#...#/#...#',
 wide:'#...#/...../...../...../#...#',
 ring:'#...#/...../..#../...../#...#',
 bowl:'##.##/#...#/...../#...#/#...#',
 turn:'##.##/....#/....#/....#/#...#',
 ledge:'##.##/...../...../#...#/#...#',
 bridge:'#####/#..../...../....#/#####',
 offset:'#..##/..#../...../#..../##..#'
};
function build(x,y,orientation,name,shape,tokens,why){
 const raw=(cutouts[shape]||shape).split('/'), rows=Array.from({length:5},()=>Array(5).fill('#'));
 const transpose=(a,b)=>{
  let [i,j]=({S:[b,a],L:[6-a,b],D:[b,a],F:[6-a,6-b],F2:[a,6-b],B:[6-b,a],E:[a,b],N:[b,6-a],T:[a,b],C:[b,6-a],W:[6-a,b],M:[6-a,b],H:[a,b]})[orientation];
  if(mirror)i=6-i;return [i,j];
 };
 for(let a=1;a<=5;a++)for(let b=1;b<=5;b++){const [i,j]=transpose(a,b);rows[j-1][i-1]=raw[b-1][a-1]}
 room(x,y,rows.map(t=>t.join('')).join('/'));
 r.name=name;r.why=why;designs[name]=key(x,y);
 const addr=s=>transpose(+s[0],+s[1]);
 for(const token of tokens.split(/ +/).filter(Boolean)){
  const [i,j]=addr(token),m=token.slice(2),kind=m[0],col=hue[m[1]];
  if(kind==='@')pair(i,j,...addr(m.slice(1)),hue[m[3]]||'purple');
  else if(kind==='+')pad(i,j,col,name+(m[2]||''));
  else if(kind==='!')door(i,j,name+m.slice(1));
  else if(kind==='=')door(i,j,+m[1]);
  else if(kind==='~')crack(i,j,+m[1]);
  else if(kind===':')dye(i,j,col);
  else if(kind==='%')obj(i,j,'bomb');else if(kind==='*')bean(i,j,col);
  else if(hue[kind])box(i,j,hue[kind]);else throw Error(token);
 }
}
let mirror=false;
function band(y,flip,deck){
 mirror=flip;const sign=flip?-1:1;
 const sites=[[0,0,'H'],[1,0,'E'],[2,0,'E'],[3,0,'T'],[3,-1,'N'],[3,-2,'C'],[2,-2,'W'],[1,-2,'W'],[0,-2,'M'],[0,-3,'N'],[0,-4,'N'],[0,-1,'N']];
 const keys=sites.map(([i,j,o],n)=>{build(i*sign,y+j,o,...deck[n]);return key(i*sign,y+j)});
 bands.push(keys);
}
band(-4,false,[
 ['aperture','##.##/#...#/..#../#...#/##.##','30=1 63=1','From the lit door, see both options before committing.'],
 ['double','#####/##.../...../....#/#####','23r 33@43 33+r 43+r 53!','One piece closes both contacts.'],
 ['reverse','ring','23w 22:b 24@42 24+b 42+b 53!','Dye before sending. The closer mouth is behind the bottle.'],
 ['shore','##.##/....#/..#.#/....#/#...#','23g 22@44 44+g 22+g 31!','The same pair can be approached from either shore.'],
 ['offset','wide','23w 32@44 34:g 24+g 53!','Push off the far mouth along a different axis.'],
 ['inlet','##..#/...../...../...../#...#','23w 33@24 32:o 33+o 24+o 30!','Take the box off the pair, change it and send it back.'],
 ['forked','wide','23w 33@42 32:b 34:p 33+b 42+b 43w 44+p 53!','Reserve one side for a different hue.'],
 ['hinge','ring','22r 24b 32@34 32+b 34+b 42+r 53!','Use the pair after passing a second box through.'],
 ['landing','##.##/#...#/...../#...#/##.##','23w 22@43 22+w 43+w 31!','See the shared contact again on returning.'],
 ['reentry','#...#/...../...#./...../#...#','23w 32@44 24:r 32+r 44+r 53!','Flip the order of dye and passage.'],
 ['twoShores','#..##/...../...../...../#...#','22r 24g 32@44 34@42b 32+g 44+g 34+r 42+r 53!','Exchange destinations between two pairs.'],
 ['needle','ring','23w 24:r 42b 22@44 22+r 44+r 34+b 53!','Short arm. One of three contacts is a duplicate.']
]);
band(-9,true,[
 ['spool','##.##/##..#/##.../#..##/##.##','30=1 63=1','Two arms join at the same fold.'],
 ['fray','#####/#..../...../#####/#####','13*w 23*b 33*r 43~2 23+r 33+b 53!','A longer tail leaves two boxes in reverse order.'],
 ['order','tiny','13*w 22*b 24*r 43~2 33+r 32+b 53!','Read the desired body backwards to choose the bite order.'],
 ['corner','turn','13*w 22*g 24*p 32~2 33+g 23+p 31!','Turn the corner before separation, not after.'],
 ['depth','bridge','13*r 23*w 33*b 43~3 33+b 53! 63=2','Three contacts preserve the neck.'],
 ['pivot','##.##/##.##/....#/#####/#####','13+r 33! 32~2 30=1','A living segment holds a temporary signal.'],
 ['bite','hall','13*w 23*g 33*r 34:p 22@43 22+p 43+p 53! 63=3','Separate and dye only the last segment. Signal both mouths and carry the rest.'],
 ['thread','tiny','33~2 23+g 53! 63=1','Discard the remaining neck without losing the next piece.'],
 ['cornerstone','##.##/#...#/...../#...#/##.##','22*w 24*g 33~2 23+g 31! 30=1','Read the drop before choosing the direction out.'],
 ['swatch','wide','13*w 22*b 24*g 33~2 34@42 34+b 42+b 23+g 53! 63=1','Only one piece needs to travel.'],
 ['selvedge','#...#/...../...../...../#..##','13*w 22*r 24*b 33~2 32@44 34:p 32+p 44+p 23+r 53! 63=1','Form a pair, then send one half through pigment.'],
 ['bobbin','hall','13*w 22*b 24*r 32*g 33~2 23+b 22+r 32+g 53! 63=1','Short arm. Fold three colors around a single break.']
]);
band(-14,false,[
 ['loop','##.##/#...#/#.#../#...#/##.##','30=1 63=1','The next branch introduces a second way to part the tail.'],
 ['husk','wide','13*w 22*g 24*b 33~2 32+g 22+b 53! 63=1','Two shed pieces must land on a bend.'],
 ['quilt','wide','13*w 22*r 24*b 33~2 32:p 42+p 23+r 53! 63=1','Leave enough space to repaint the nearer piece.'],
 ['hook','turn','13*w 23*g 33*r 43+r 23+g 32~2 31! 30=1','Bite from a different axis and leave the piece on the outside.'],
 ['chisel','wide','13*w 22*r 24*b 33:p 43+p 32+r 42~2 53! 63=1','Push your own segment directly into pigment.'],
 ['knot','ledge','13*w 22*b 24*r 42@34 42+r 34+r 23+b 32~2 31! 30=1','Sever the end straight into a pair.'],
 ['braid','wide','13*w 22*r 24*b 33~2 23+b 42+r 53! 63=1','Place one by biting and the second by fracture.'],
 ['twinCut','wide','13*g 24*b 33~3 32+b 53! 63=2','Route a partial break into a full break.'],
 ['splice','##.##/#...#/..#../#...#/##.##','23~2 32@44 32+w 44+w 31! 30=1','Use the head as the missing white box.'],
 ['afterimage','hall','22@43 22+w 43+w 23r 32+r 53!','Turn a paired contact into a step.'],
 ['lacquer','wide','13*w 22*b 24*g 33~2 32:r 34@42 34+r 42+r 23+b 53! 63=1','Build two objects from one tail and finish them separately.'],
 ['eye','#.#.#/...../..#../...../#...#','13*w 22*g 24*r 32@44 32+r 44+r 34~2 23+g 53! 63=1','Short arm. Push the end through a pair before breaking the neck.']
]);
mirror=false;





const finale=[];
function endRoom(x,y,o,name,shape,tokens,why){
 build(x,y,o,name,shape,tokens,why);
 finale.push(key(x,y));
}
// Sockets are visible before their raw material. The two products can be
// delivered in either order, and must coexist while crossing the north gate.
endRoom(0,-19,'H','confluence','##.##/...../...../...../##.##','23@42 43@24b 23+r 42+r 43+g 24+g 31! 30=1','Two apparently missing pairs, supplied across seams.');
endRoom(-1,-19,'E','kiln','wide','32:r 33@42','Use a bend to bring the pigment back to the seam.');
endRoom(-2,-19,'E','casting','wide','53*w 42*b 32~2','Make a loose blue piece on the correct side of the fault.');
endRoom(1,-19,'W','glaze','wide','24:g','Move the bottle into the return path.');
endRoom(2,-19,'W','foundry','wide','53*w 42*o 44*p 32~2 34+o','Keep the inner drop on the plate and export the other one.');
circuits.confluence.push(...circuits.foundry);delete circuits.foundry;
endRoom(0,-20,'N','spectrum','hall','13*w 22*b 34*r 32@24 32+b 24+b 42+w 53! 63=4','Carry the correctly ordered living key into the next room.');
endRoom(0,-21,'N','partition','wide','33~3 23+r 53! 63=2','Split one distal piece and carry the rest.');
endRoom(0,-22,'N','vanish','wide','23*g 33~2 32@44 32+g 44+g 53! 63=1','Add one link to the remnant before cutting again.');
endRoom(0,-23,'N','lockstitch','wide','13*w 22*b 24*r 33~2 32@44 32+r 44+r 23+b 53! 63=1','Hold both mouths and the source at once.');
endRoom(0,-24,'N','lastLight','wide','13*w 22*r 24*b 32~2 34@42 34+g 42+g 33:g 23+r 53! 63=1','Cut, color and couple. Both products must remain.');
if(legacy)endRoom(-5,2,'B','turnback','turn','13*w 23*b 33*r 31=4','Build the last body before crossing the seam.');
else endRoom(-4,3,'T','turnback','turn','13*w 23*b 33*r 31=4','Carry the final chain north.');
endRoom(-4,2,'E','release','wide','24@42 24+r 42+r 53! 63=3','Separate the tip without losing the rest.');
endRoom(-3,2,'E','forge','wide','32~2','Make the final cargo out of the remaining blue segment.');
endRoom(-2,2,'E','relay','wide','32:o 43+o 53!','Change the returning segment to amber to release the starting alcove.');
room(-1,2,'##.##/#...#/...../#..../#####');
r.name='return';
pair(3,4,2,2);pad(3,4,'red','home');pad(2,2,'red','home');
circuits.home.push(...circuits.relay);door(3,2,'home');door(1,3,'relay');
const exit=at(3,1);
line('home',[3,4],[3,2]);line('home',[2,2],[3,2]);
line('relay',[0,3],[1,3],[2,3],[2,4.38],[6.5,4.38]);
// Fold the three bands in the editor coordinate system, before generating
// the walkable plane. All movement in the engine stays strictly cardinal.
function fold(i,j){
 if(j>=-8)return [i,j];
 if(j>=-13)return [j+9,i-9];
 return [-i-5,-j-23];
}
function place(x,y){
 const i=Math.floor(x/7),j=Math.floor(y/7),[a,b]=fold(i,j),u=x-i*7,v=y-j*7;
 const [dx,dy]=j>=-8?[u,v]:j>=-13?[v,u]:[6-u,6-v];
 return [7*a+dx,7*b+dy];
}
const mapKey=k=>key(...place(...k.split(',').map(Number)));
const mapRoom=k=>key(...fold(...k.split(',').map(Number)));
const originals=Object.entries(rooms);for(const [k,u] of originals)if(u.y< -56)delete rooms[k];for(const [k,u] of originals){
 if(u.y>=-56)continue;
 const [a,b]=fold(u.x/7,u.y/7),rows=Array.from({length:5},()=>Array(5));
 for(let i=1;i<=5;i++)for(let j=1;j<=5;j++){
  const [x,y]=place(u.x+i,u.y+j);rows[y-b*7-1][x-a*7-1]=u.rows[j-1][i-1];
 }
 u.x=a*7;u.y=b*7;u.rows=rows.map(v=>v.join(''));rooms[key(a,b)]=u;
}
rooms['0,-9'].rows='##.##/#..##/...##/##.##/##.##'.split('/');
rooms['-5,-9'].rows='#####/#...#/...../#.#.#/#...#'.split('/');
for(const o of [terrain,objects]){
 const entries=Object.entries(o);for(const k in o)delete o[k];
 for(const [k,item] of entries)o[mapKey(k)]=item;
}
for(const i in designs)designs[i]=mapRoom(designs[i]);
for(const i in circuits)circuits[i]=circuits[i].map(mapKey);
for(let i=0;i<finale.length;i++)finale[i]=mapRoom(finale[i]);
for(const w of wires)w.points=w.points.map(p=>place(...p));
for(const b of bands)for(let n=0;n<b.length;n++)b[n]=mapRoom(b[n]);


function link(x,y,a,b){
 const l=rooms[key(x,y)],h=rooms[key(a,b)],dx=a-x,dy=b-y;
 if(Math.abs(dx)+Math.abs(dy)!==1)throw Error('edge');
 for(const [u,s] of [[l,1],[h,-1]])u.ports.push({x:u.x+3+3*dx*s,y:u.y+3+3*dy*s+(y===-3&&x===0&&dx===1||y===2&&x===-1?1:0),dx:dx*s,dy:dy*s});
 links.push([key(x,y),key(a,b)]);
}
for(let y=2;y>-4;y--)link(0,y,0,y-1);
for(const s of [-1,1]){
 for(let i=0;i<3;i++)link(i*s,0,(i+1)*s,0);
 for(let i=1;i<3;i++)link(i*s,-1,(i+1)*s,-1);
 for(const i of [1,3])link(i*s,0,i*s,-1);
}
link(0,-2,-1,-2);link(0,-3,1,-3);
for(let i=-2;i<2;i++)link(...fold(i,-19),...fold(i+1,-19));
for(let y=-19;y>-22;y--)link(...fold(0,y),...fold(0,y-1));
for(let x=legacy?-5:-4;x<0;x++)link(x,2,x+1,2);
if(!legacy)link(-4,3,-4,2);
for(const keys of bands){
 for(let j=0;j<10;j++)link(...keys[j].split(',').map(Number),...keys[j+1].split(',').map(Number));
 link(...keys[0].split(',').map(Number),...keys[11].split(',').map(Number));
 link(...keys[11].split(',').map(Number),...keys[8].split(',').map(Number));
 link(...keys[10].split(',').map(Number),...(bands[bands.indexOf(keys)+1]?.[0]||finale[0]).split(',').map(Number));
}
const shadows={},medalSpots={},saves=[],hidden=[],worlds=[];
const coord=(rid,i,j)=>{const u=rooms[rid];return key(u.x+i,u.y+j)};
const chain=(path)=>{for(let i=1;i<path.length;i++)link(...path[i-1].split(',').map(Number),...path[i].split(',').map(Number))};
const addShadow=(x,y,tail=[],colors=[])=>{shadows[id(r.x,r.y)]={head:at(x,y),tail:tail.map(([a,b])=>at(a,b)),colors,facing:'left',dead:false}};
function loom(x,y,a,b,gateX,gateY,dx,dy){
 const group=r.name;
 for(const [i,j,index] of [[x,y,0],[a,b,1]]){
  box(i,j,index?'blue':'white');objects[at(i,j)].world={group,index,dx,dy};
 }
 const k=at(gateX,gateY);
 terrain[k]={...terrain[k],t:'door',group,dx,dy};worlds.push(k)
}
// The menu and the first five boards are physically adjacent.
room(3,5,'##.##/...../#...#/...../##.##');r.name='foyer';
const menu={[at(3,1)]:'start',[at(1,2)]:'howto',[at(5,2)]:'load',[at(1,4)]:'settings',[at(5,4)]:'quit'};
const lobby={x:r.x+3,y:r.y+3,facing:'up'};
// Keep old geometry for saved games with undo records from the original opening.
if(classicIntro){
build(3,4,'N','firstBite','#####/##..#/...../#####/#####','13*w 23*g 33*r 23+r 53! 63=3','The last segment is the only pushable red piece.');
build(3,3,'C','shed','turn','23+g 33~2 31! 30=1','Free the next segment.');
build(2,3,'W','elbow','hall','13*w 23*b 33*r 42+r 53! 63=3','Bite from the side instead of straight through.');
build(1,3,'W','unwind','wide','13*o 23*r 33*p 43=6 63=6','Carry six tiles around the first bend.');
build(0,3,'L','ribbon','ledge','32~2 23+o 24+r 31! 30=1','Build two keys by cutting the long body.');
}else{
 // A wall stops the crate exactly on its plate. Only the open side has food.
 build(3,4,'H','firstBite','#..##/#.###/#..##/#..##/##.##','34r 33+r 31! 22*w 21*g','Push once, then grow on the way to the door.');
 // Walking the corner demonstrates a detached green box without a timing test.
 build(3,3,'H','shed','#####/#####/...##/##.##/##.##','34+g 33~2 13!','The bridge drops the neck. The green tail holds the exit.');
 // One two-by-two bend. No other crate, paint, length door or cracked tile.
 build(2,3,'H','elbow','#####/#..##/...../##.##/#####','53*w 43*b 33*r 34+r 13!','Bring the head above the red tail, then push down.');
 build(1,3,'H','unwind','#####/#####/...../#####/#####','53*o 43*r 33*p 13=6','The lock counts the head as well as the five segments.');
 // Mirror the previous bend. A single bite also leaves the red piece behind.
 build(0,3,'H','ribbon','##.##/##..#/##.../##..#/#####','42+o 53+r 32! 31~2','One push lands orange and strands red on the second socket.');
}
rooms['0,2'].rows[4]='##.##';
const intro=['3,5','3,4','3,3','2,3','1,3','0,3','0,2'];
chain(intro);
// The last circuit turns west. Its two corners face each other.
for(const name of ['lockstitch','lastLight']){
 const rid=designs[name];
 for(const layer of [objects,terrain])for(const k in layer)if(id(...k.split(',').map(Number))===rid)delete layer[k];
 delete circuits[name]
}
build(-5,0,'D','lockstitch','ledge','13*w 22*b 24*r 33~2 32@44 32+r 44+r 23+b 31! 30=1','Leave the echo on the far side.');
build(-6,0,'W','fuse','#####/#####/...../#####/#####','23r 33%','Spend a box to absorb a bomb.');
build(-7,0,'W','sacrifice','#####/#..##/...../#..##/#####','13*w 23*g 32*r 43% 53=3','Part of your body pays for the gap.');
build(-8,0,'W','ember','hall','33~2 23+g 53! 63=1','Retain the second segment after the sacrifice.');
build(-9,0,'W','reflection','...../#####/...../#####/#####','51+p 53!','The other head follows the same input.');addShadow(5,1);
build(-10,0,'W','offsetEcho','...../##.##/...../..#../#####','21+g 31g 53!','Let a wall arrest the shadow before aligning the push.');addShadow(1,1);
const atlases={},mouths={},ranges=[[],[]];
// A room has a stable address for its contents and a moving physical position
// for stepping across a seam. Every world box names a particular real room.
function atlas(x,y,name,parts,payload,modules){
 const host=key(x,y);
 build(x,y,'H',name,'...../...../...../...../.....',payload+' 53!', 'Connect the room mouths to change where a step leads.');
 const a=atlases[name]={host,ids:[host],squares:[],lips:[]};
 for(let i=1;i<=5;i++)for(let j=1;j<=5;j++)a.squares.push(at(i,j));
 const add=(rid,sides,index)=>{
  r.atlas=name;r.module=index;
  for(const side of sides){
   const [dx,dy]=({n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]})[side];
   const p={x:r.x+3+3*dx,y:r.y+3+3*dy,dx,dy,dynamic:true},k=key(p.x,p.y);
   r.ports.push(p);mouths[k]={rid,group:name,dx,dy};a.lips.push(k)
  }
 };
 add(host,'ns',0);
 for(let [j,[sides,shape,spec]] of modules.entries()){
  const i=j+1,v=Object.keys(atlases).length*4+i,rid=key(40,v);
  build(40,v,'H',name+'Wing'+i,shape,spec,'Movable room');
  add(rid,sides,i);a.ids.push(rid);
  (circuits[name]??=[]).push(...(circuits[r.name]||[]));delete circuits[r.name]
 }
 r=rooms[host];
 for(const [i,[u,v]] of parts.entries()){
  box(u,v,['white','blue','orange'][i]);objects[at(u,v)].world={atlas:name,room:a.ids[i],index:i}
 }
 worlds.push(at(5,3))
}
const plans=[
[
 {"x":-12,"y":0,"shape":"...../#...#/...../..#../....#","spec":"53*w 43*g 54*b 23~2 13+g 15+b 63=1 31=1 30!","sh":null},
 {"x":-12,"y":-1,"shape":"#..##/#..../..#../...#./.#...","spec":"22r 45@15 45+o 34+b 21+r 36=1 31=1 30!","sh":{"head":[5,2],"tail":[[5,3],[5,4]],"colors":["orange","blue"]}},
 {"x":-12,"y":-2,"shape":"...../...../#.#../...../#...#","spec":"35*w 23*o 22*b 44~2 25@43 14+b 54+o 36=1 31=1 30!","sh":null},
 {"x":-12,"y":-3,"shape":"#..../...../..##./##.../.....","spec":"44:o 34+o 23+b 36=1 31=1 30!","sh":{"head":[4,1],"tail":[[4,2],[3,2]],"colors":["red","blue"]}},
 {"x":-12,"y":-4,"shape":"....#/..#../...../.#.../.....","spec":"35*w 34*b 54*o 31*r 44~2 35+o 54+b 41+r 36=1 13=1 03!","sh":null},
 {"x":-13,"y":-4,"shape":"##.../...../...../#.#../...#.","spec":"53*w 43*r 52*p 42~2 22o 51% 55+o 44+p 63=1 13=1 03!","sh":null},
 {"x":-14,"y":-4,"shape":"...../#..../...../.#.../.....","spec":"44b 34p 15@55 44+p 42+b 63=1 35=1 36!","sh":null},
 {"x":-14,"y":-3,"shape":"....#/....#/.##../..#../..#.#","spec":"31*w 41*b 13*o 22~2 54@11 43:g 45+g 15+o 30=1 53=1 63!","sh":null},
 {"x":-13,"y":-3,"shape":".#..#/....#/....#/...../##...","spec":"13*w 23*p 34*r 44*b 43~2 32@55 33% 11+b 33+r 03=1 35=1 36!","sh":null},
 {"x":-13,"y":-2,"shape":"...../...../..##./...../#.##.","spec":"31*w 32*b 42*r 21*o 23~2 24@52 22:g 11+o 14+g 55+r 30=1 13=1 03!","sh":null},
 {"x":-14,"y":-2,"shape":"#..../..##./#..../...../.....","spec":"23r 24p 33:g 52+g 15+r 63=1 35=1 36!","sh":null},
 {"x":-14,"y":-1,"shape":".#.##/....#/...../....#/...##","spec":"31*w 32*o 22*r 34~2 13@35 11+o 12+r 30=1 53=1 63!","sh":null},
 {"x":-13,"y":-1,"shape":"...../..##./...../#...#/...##","spec":"24r 43p 34g 52@25 15+r 33+p 52+g 03=1 35=1 36!","sh":null},
 {"x":-13,"y":0,"shape":"...../...../##.#./##.../##.#.","spec":"31*w 32*p 42*b 33*g 22~2 51+g 33+b 55+p 30=1 35=1 36!","sh":null},
 {"x":-13,"y":1,"shape":"...../.#.../..#../...../.#...","spec":"31*w 32*g 45*b 13*p 24*o 43~2 44+g 14+b 45+p 35+o 30=1 53=1 63!","sh":null},
 {"x":-12,"y":1,"shape":".#..#/...../...#./..#../.....","spec":"13*w 23*g 25*p 24~2 32o 55@52 32+p 33+o 52+g 03=1 53=1 63!","sh":null}
],
[
 {"x":-5,"y":2,"shape":"...##/...##/...../#...#/##.##","spec":"31*w 23*o 11*g 24*r 34~2 33:b 23+o 43+r 53+b 30=1 13=1 03!","sh":null},
 {"x":-6,"y":2,"shape":"..#../..##./...../###../##...","spec":"43r 55+g 52+r 35+p 63=1 13=1 03!","sh":{"head":[2,3],"tail":[[2,2],[2,1]],"colors":["green","purple"]}},
 {"x":-7,"y":2,"shape":".#.../...#./.#.../....#/...##","spec":"53*w 43*r 25*b 22~2 41@11 32:g 32+b 31+g 63=1 13=1 03!","sh":null},
 {"x":-8,"y":2,"shape":"###../...../..#../..#.#/..#..","spec":"53*w 22*b 52*r 15*p 32~2 14@55 53+r 42+p 41+b 63=1 13=1 03!","sh":null},
 {"x":-9,"y":2,"shape":"....#/.#..#/...../####./###..","spec":"33@41 53+p 11+r 63=1 13=1 03!","sh":{"head":[2,1],"tail":[[1,1],[1,2]],"colors":["red","purple"]}},
 {"x":-10,"y":2,"shape":"...#./...../.##../#...#/....#","spec":"53*w 43*g 11*p 12*o 35*b 34~2 52+g 51+o 24+p 15+b 63=1 13=1 03!","sh":null},
 {"x":-11,"y":2,"shape":"#..../###../...../.#..#/...##","spec":"53*w 43*b 34*o 23~2 42r 51@15 31+o 21+r 13+b 63=1 35=1 36!","sh":null},
 {"x":-11,"y":3,"shape":"#..##/...../.#.#./##.#./.....","spec":"33g 53@13 33+b 34+o 15+g 30=1 35=1 36!","sh":{"head":[4,5],"tail":[[5,5],[5,4]],"colors":["orange","blue"]}},
 {"x":-11,"y":4,"shape":".#.#./...#./...../.#..#/.....","spec":"31*w 32*b 43*g 45*o 22~2 32+g 12+b 35+o 30=1 53=1 63!","sh":null},
 {"x":-10,"y":4,"shape":"#.#../...../...#./...../#.##.","spec":"13*w 23*o 14*b 44~2 33g 52% 34+o 55+g 03=1 53=1 63!","sh":null},
 {"x":-9,"y":4,"shape":"#..##/..###/...#./#..../#..#.","spec":"13*w 23*g 44*p 35*r 33~2 54@31 21+r 22+p 31+g 03=1 53=1 63!","sh":null},
 {"x":-8,"y":4,"shape":".##.#/..#../...../.##.#/.....","spec":"43b 12+o 33+p 41+b 03=1 53=1 63!","sh":{"head":[3,5],"tail":[[2,5],[1,5]],"colors":["purple","orange"]}},
 {"x":-7,"y":4,"shape":"..#../#..../...#./...../#..#.","spec":"13*w 54*p 34*r 41*o 44*b 33~2 14+r 25+b 21+o 53+p 03=1 35=1 36!","sh":null},
 {"x":-7,"y":5,"shape":"...../...../..##./....#/.....","spec":"31*w 24*p 14*r 12*o 22~2 42@35 32:b 32+b 23+r 15+o 30=1 13=1 03!","sh":null},
 {"x":-8,"y":5,"shape":"...../..#../...../..##./...#.","spec":"53*w 43*o 11*b 23~2 21@24 35+o 33+b 63=1 13=1 03!","sh":null},
 {"x":-9,"y":5,"shape":"###.#/#..../.#.../...#./.....","spec":"53*w 43*o 15*r 25*p 33~2 32g 55+r 54+o 32+p 22+g 63=1 13=1 03!","sh":null},
 {"x":-10,"y":5,"shape":"...../...#./..#../..#.#/..#..","spec":"44@51 43:o 44+g 43+o 63=1 13=1 03!","sh":{"head":[3,2],"tail":[[2,2],[1,2]],"colors":["green","purple"]}},
 {"x":-11,"y":5,"shape":"..###/...../..#../..#.#/.....","spec":"53*w 21*g 52*p 32~2 15@45 24:r 55+r 15+p 63=1 35=1 36!","sh":null},
 {"x":-11,"y":6,"shape":"...../...../...#./...#./..##.","spec":"31*w 32*b 11*r 14*g 22~2 55@13 52% 32+b 55+g 30=1 53=1 63!","sh":null},
 {"x":-10,"y":6,"shape":".#.../.#.#./..##./...../..#..","spec":"24b 14% 11+g 15+p 03=1 53=1 63!","sh":{"head":[3,4],"tail":[[4,4],[5,4]],"colors":["green","purple"]}},
 {"x":-9,"y":6,"shape":"...../...../..#../...##/#.###","spec":"13*w 23*g 21*o 32~2 24:r 25+r 41+o 03=1 53=1 63!","sh":null},
 {"x":-8,"y":6,"shape":"...#./.#.../..#../#..../.....","spec":"13*w 23*b 55*r 11*g 32~2 21@44 15+b 21+r 42+g 03=1 53=1 63!","sh":null},
 {"x":-7,"y":6,"shape":"..#../#.#../..#../..#../....#","spec":"35@21 22:b 15+b 24+o 03=1 53=1 63!","sh":{"head":[5,2],"tail":[[4,2],[4,3]],"colors":["orange","red"]}},
 {"x":-6,"y":6,"shape":".###./.##../...../...##/.....","spec":"13*w 15*p 35*r 43~2 24o 25@55 12+r 33+p 45+o 03=1 53=1 63!","sh":null},
 {"x":-5,"y":6,"shape":"...../....#/..#../...#./###..","spec":"13*w 23*p 41*g 14*b 22*r 24~2 45@21 11+g 14+r 23+b 43+p 03=1 53=1 63!","sh":null},
 {"x":-4,"y":6,"shape":"...../..#../...#./##.#./#...#","spec":"22p 23+b 51+p 03=1 53=1 63!","sh":{"head":[3,1],"tail":[[4,1],[5,1]],"colors":["blue","red"]}},
 {"x":-3,"y":6,"shape":".#.../...../...../..#../#..#.","spec":"13*w 43*g 52*p 12*r 23~2 22:b 33+r 54+b 55+g 03=1 53=1 63!","sh":null},
 {"x":-2,"y":6,"shape":"#...#/#..../....#/..#.#/.....","spec":"13*w 23*r 42*b 32~2 45@52 15+b 55+r 03=1 31=1 30!","sh":null},
 {"x":-2,"y":5,"shape":"##..#/...../.##../...#./#..#.","spec":"34@13 43:o 43+o 12+g 36=1 31=1 30!","sh":{"head":[4,1],"tail":[[4,2],[5,2]],"colors":["green","blue"]}},
 {"x":-2,"y":4,"shape":"##.../###.#/#.#../...../.....","spec":"35*w 54*g 45*r 55*p 42~2 44o 34+g 23+p 43+r 53+o 36=1 31=1 30!","sh":null},
 {"x":-2,"y":3,"shape":"...../..##./..#.#/#..../.....","spec":"35*w 34*r 12*p 54*g 22*o 44~2 15+p 34+o 41+g 51+r 36=1 13=1 03!","sh":null},
 {"x":-3,"y":3,"shape":"....#/.##../...../....#/.#...","spec":"53*w 13*p 42*o 44~2 24+o 15+p 63=1 35=1 36!","sh":null},
 {"x":-3,"y":4,"shape":"#..##/...##/.#.../...#./....#","spec":"43o 45@14 12+g 53+o 14+b 30=1 35=1 36!","sh":{"head":[1,5],"tail":[[2,5],[2,4]],"colors":["blue","green"]}},
 {"x":-3,"y":5,"shape":".#.../...../..#../#..../..#..","spec":"31*w 32*o 44*g 34*b 43~2 23p 31+o 51+b 25+p 55+g 30=1 13=1 03!","sh":null},
 {"x":-4,"y":5,"shape":".#.../....#/...../.#.../.#...","spec":"53*w 43*p 42*g 33~2 22r 54@15 55+g 35+p 11+r 63=1 31=1 30!","sh":null},
 {"x":-4,"y":4,"shape":"#..##/...../..#../...#./.....","spec":"35*w 34*g 54*o 23~2 53@22 42:p 15+g 12+p 36=1 13=1 03!","sh":null},
 {"x":-5,"y":4,"shape":"#..../...../#..../....#/#..##","spec":"43g 33o 34r 21@25 52+o 44+g 42+r 63=1 35=1 36!","sh":null},
 {"x":-5,"y":5,"shape":"#..../.#.../...../..#.#/....#","spec":"31*w 32*r 45*p 44*b 42~2 33:o 12+o 43+r 15+p 30=1 13=1 03!","sh":null},
 {"x":-6,"y":5,"shape":".#.##/...../.#.../...#./.....","spec":"53*w 43*b 25*r 24*p 33~2 32g 52+g 25+b 11+r 15+p 63=1 31=1 30!","sh":null},
 {"x":-6,"y":4,"shape":"...##/....#/...##/.#.../.....","spec":"35*w 34*b 45*p 25*g 44~2 55% 15+b 55+g 36=1 31=1 30!","sh":null},
 {"x":-6,"y":3,"shape":".##../....#/.#.../....#/#....","spec":"35*w 34*p 13*o 22*r 33~2 45@24 43% 14+o 11+r 36=1 53=1 63!","sh":null},
 {"x":-5,"y":3,"special":true}
]
];
if(expanded){
 const loops=[[{"x":-12,"y":-4,"name":"aurora1","shape":"...../.#.../#..##/##.../##...","spec":"33:b 35+r 11+b 36=1 31=1 30!","sh":{"head":[4,1],"tail":[[4,2],[5,2]],"colors":["green","red"]}},{"x":-12,"y":-5,"name":"aurora2","shape":"...../..##./...../...#./.....","spec":"35*w 34*g 55*p 23~2 43b 54@41 54+g 14+p 33+b 36=1 53=1 63!","sh":null},{"x":-11,"y":-5,"name":"aurora3","shape":"...../..#.#/..##./...../.....","spec":"13*w 23*g 35*b 34*p 44~2 14@51 22:r 15+r 35+g 51+b 03=1 31=1 30!","sh":null},{"x":-11,"y":-6,"name":"aurora4","shape":"....#/..###/.#..#/...../.....","spec":"35*w 11*b 24*r 55*p 34~2 15+b 45+r 33+p 36=1 31=1 30!","sh":null},{"x":-11,"y":-7,"name":"aurora5","shape":"#...#/...../.#.../....#/#....","spec":"35*w 34*o 53*g 22~2 32r 45% 55+g 12+o 36=1 31=1 30!","sh":null},{"x":-11,"y":-8,"name":"aurora6","shape":"...#./...#./...../...#./...#.","spec":"35*w 34*g 24*r 32~2 12+g 11+r 36=1 31=1 30!","sh":null},{"x":-11,"y":-9,"name":"aurora7","shape":".#.../....#/...../#..../##.##","spec":"35*w 34*o 33*b 42*r 23~2 43g 24+g 12+o 11+r 51+b 36=1 31=1 30!","sh":null},{"x":-11,"y":-10,"name":"aurora8","shape":"...##/....#/..#../...#./....#","spec":"35*w 14*p 11*r 25*g 21*o 34~2 32:b 15+p 35+g 45+r 42+b 36=1 13=1 03!","sh":null},{"x":-12,"y":-10,"name":"aurora9","shape":"..#../....#/...../.#.#./.#...","spec":"53*w 43*r 32*g 33~2 11@55 22+g 12+r 63=1 35=1 36!","sh":null},{"x":-12,"y":-9,"name":"aurora10","shape":"...../#..##/...../#...#/....#","spec":"31*w 32*g 43*r 33*o 22~2 11@41 51+o 25+g 15+r 30=1 35=1 36!","sh":null},{"x":-12,"y":-8,"name":"aurora11","shape":"....#/#..##/..#.#/...../.....","spec":"31*w 22*g 13*r 24*p 32~2 21+g 11+r 55+p 30=1 35=1 36!","sh":null},{"x":-12,"y":-7,"name":"aurora12","shape":"...#./#..../##.../##.../#....","spec":"31*w 22*o 43*g 42~2 25@53 33:p 51+p 31+g 30=1 35=1 36!","sh":null},{"x":-12,"y":-6,"name":"aurora13","shape":".#.../...../...../#.##./.....","spec":"31*w 32*b 35*o 43~2 23p 12+p 33+o 15+b 30=1 13=1 03!","sh":null},{"x":-13,"y":-6,"name":"aurora14","shape":"...#./...#./.#.../...../..##.","spec":"53*w 43*r 11*g 25*p 44~2 14@54 24:o 51+p 34+o 11+r 63=1 31=1 30!","sh":null},{"x":-13,"y":-7,"name":"aurora15","shape":"#...#/#..../#..#./...../...##","spec":"35*w 34*r 15*g 22~2 44b 25% 15+r 14+g 36=1 31=1 30!","sh":null},{"x":-13,"y":-8,"name":"aurora16","shape":"...../...../...#./....#/#..##","spec":"35*w 34*r 23*o 24~2 35+o 53+r 36=1 31=1 30!","sh":null},{"x":-13,"y":-9,"name":"aurora17","shape":"#..#./#..#./#..../.#.#./.....","spec":"23:b 15+r 23+b 36=1 31=1 30!","sh":{"head":[3,2],"tail":[[2,2],[2,1]],"colors":["purple","red"]}},{"x":-13,"y":-10,"name":"aurora18","shape":"....#/.#.##/....#/...../...#.","spec":"35*w 34*r 33*o 15*p 24~2 14@44 15+o 35+p 41+r 36=1 13=1 03!","sh":null},{"x":-14,"y":-10,"name":"aurora19","shape":"...#./##.../..#../...../.....","spec":"53*w 43*b 54*r 23~2 32@44 42:o 53+r 51+o 63=1 35=1 36!","sh":null},{"x":-14,"y":-9,"name":"aurora20","shape":"...../...##/...../.#.../#..#.","spec":"31*w 32*g 11*p 23*r 22~2 33:b 51+r 53+b 43+p 30=1 35=1 36!","sh":null},{"x":-14,"y":-8,"name":"aurora21","shape":"...../.#.../...../..##./.....","spec":"31*w 13*b 52*g 41*o 43~2 51% 51+g 33+b 30=1 35=1 36!","sh":null},{"x":-14,"y":-7,"name":"aurora22","shape":"...#./#..#./#..../..#../.....","spec":"31*w 43*g 45*b 32~2 51+b 52+g 30=1 35=1 36!","sh":null},{"x":-14,"y":-6,"name":"aurora23","shape":"...##/...##/....#/....#/#....","spec":"31*w 32*g 34*p 23~2 33o 31+o 24+p 45+g 30=1 35=1 36!","sh":null},{"x":-14,"y":-5,"name":"aurora24","shape":"...../...../..#../..#../...#.","spec":"31*w 32*b 11*g 15*r 12*o 22~2 21+g 11+b 54+o 55+r 30=1 53=1 63!","sh":null},{"x":-13,"y":-5,"name":"aurora25","shape":"#..../...##/...../..#../...#.","spec":"13*w 23*g 21*b 43~2 33r 14@55 41+r 53+b 51+g 03=1 35=1 36!","sh":null},{"x":-13,"y":-4,"name":"aurora26","shape":".#.../...../...#./.#.../.....","spec":"31*w 32*b 53*g 52*r 33~2 51@11 31+b 32+g 23+r 30=1 13=1 03!","sh":null}],[{"x":-8,"y":6,"name":"mantle1","shape":".#..#/...#./...../#..../....#","spec":"34o 24g 53@32 22:p 12+g 11+p 03=1 35=1 36!","sh":null},{"x":-8,"y":7,"name":"mantle2","shape":"...../...#./..#../#..../#.#..","spec":"31*w 32*b 54*g 11*r 24~2 34p 11+b 21+g 23+r 55+p 30=1 13=1 03!","sh":null},{"x":-9,"y":7,"name":"mantle3","shape":"...../.#..#/...../..#.#/#....","spec":"53*w 43*o 24*p 44*g 33*r 23~2 51@45 55+r 51+g 45+p 33+o 63=1 13=1 03!","sh":null},{"x":-10,"y":7,"name":"mantle4","shape":"....#/..#../.#.../#..../.....","spec":"53*w 43*g 11*r 33~2 34:o 25% 15+o 63=1 13=1 03!","sh":null},{"x":-11,"y":7,"name":"mantle5","shape":"...../.#.#./...../#..../...#.","spec":"53*w 43*g 51*r 34~2 15@21 55+g 54+r 63=1 35=1 36!","sh":null},{"x":-11,"y":8,"name":"mantle6","shape":".#.../...##/...../#..#./#....","spec":"24r 33b 23:o 24+o 35+r 30=1 53=1 63!","sh":null},{"x":-10,"y":8,"name":"mantle7","shape":"#..##/.#..#/...../..#../#....","spec":"13*w 23*p 43*o 24*g 54*r 32~2 12+g 13+o 42+r 43+p 03=1 53=1 63!","sh":null},{"x":-9,"y":8,"name":"mantle8","shape":"....#/..#../...#./#..../##...","spec":"13*w 23*r 24*p 44*b 42~2 13+b 21+p 41+r 03=1 53=1 63!","sh":null},{"x":-8,"y":8,"name":"mantle9","shape":"...../..#.#/..#.#/#..../.....","spec":"24p 42r 45@41 11+r 51+p 03=1 35=1 36!","sh":null},{"x":-8,"y":9,"name":"mantle10","shape":"...../.#.#./.#.../...../##...","spec":"31*w 44*o 33*p 24~2 34g 14@51 11+g 31+p 55+o 30=1 13=1 03!","sh":null},{"x":-9,"y":9,"name":"mantle11","shape":"...../..#../..#../...../.#...","spec":"53*w 24*b 21*o 51*g 43~2 23p 55+g 54+o 51+p 41+b 63=1 13=1 03!","sh":null},{"x":-10,"y":9,"name":"mantle12","shape":"....#/...##/.#.../##.../###..","spec":"53*w 43*b 21*o 11*g 32*p 44~2 54@41 55+p 34+b 21+o 11+g 63=1 13=1 03!","sh":null},{"x":-11,"y":9,"name":"mantle13","shape":".#.../...../..#../#.#../#....","spec":"43g 22r 44:o 51+o 31+r 63=1 35=1 36!","sh":null},{"x":-11,"y":10,"name":"mantle14","shape":"#..../.#..#/.#.../....#/.....","spec":"31*w 15*b 35*o 33~2 41@34 12+b 13+o 30=1 53=1 63!","sh":null},{"x":-10,"y":10,"name":"mantle15","shape":"...../.#.#./...../.##../.....","spec":"13*w 45*g 21*o 35*b 32~2 11+b 21+o 31+g 03=1 53=1 63!","sh":null},{"x":-9,"y":10,"name":"mantle16","shape":"#####/#..../...#./...#./.....","spec":"13*w 23*g 34*p 45*o 24~2 54@25 15+p 25+o 32+g 03=1 53=1 63!","sh":null},{"x":-8,"y":10,"name":"mantle17","shape":"#..#./...#./..##./...../.#...","spec":"13*w 23*b 35*g 12*r 31*p 32~2 12+p 15+b 51+r 52+g 03=1 53=1 63!","sh":null},{"x":-7,"y":10,"name":"mantle18","shape":"...#./.#.../..#../...../.....","spec":"13*w 23*r 44*b 42~2 43o 55@15 32+b 51+o 52+r 03=1 53=1 63!","sh":null},{"x":-6,"y":10,"name":"mantle19","shape":"...../##.../...../....#/..#..","spec":"32p 23g 44o 52@24 14+g 15+p 45+o 03=1 53=1 63!","sh":null},{"x":-5,"y":10,"name":"mantle20","shape":"...../.#..#/...../.#.../.#.#.","spec":"13*w 23*g 31*p 32~2 33r 54% 15+p 51+g 03=1 53=1 63!","sh":null},{"x":-4,"y":10,"name":"mantle21","shape":"...../.#..#/...../#...#/#..##","spec":"13*w 23*b 43*p 42~2 41+p 51+b 03=1 31=1 30!","sh":null},{"x":-4,"y":9,"name":"mantle22","shape":"...../.#..#/..#../...../....#","spec":"24o 44r 34p 42:g 45+p 54+g 23+o 36=1 13=1 03!","sh":null},{"x":-5,"y":9,"name":"mantle23","shape":"...../..#../..#../#..#./.....","spec":"53*w 43*g 23*o 54*b 22~2 24+o 23+b 15+g 63=1 13=1 03!","sh":null},{"x":-6,"y":9,"name":"mantle24","shape":"...../#..#./.##../...../.....","spec":"53*w 43*r 52*g 24~2 14@11 45+g 31+r 63=1 13=1 03!","sh":null},{"x":-7,"y":9,"name":"mantle25","shape":"#..../...../.##../#..../.....","spec":"53*w 44*b 22*o 43~2 34r 52@21 55+b 21+r 15+o 63=1 31=1 30!","sh":null},{"x":-7,"y":8,"name":"mantle26","shape":"....#/.#.../...../...#./##..#","spec":"35*w 34*p 12*r 32*o 24~2 43g 35+o 34+g 33+p 41+r 36=1 53=1 63!","sh":null},{"x":-6,"y":8,"name":"mantle27","shape":".#.../.#.../...#./...../...#.","spec":"13*w 23*b 31*o 54*p 44~2 34:g 11+o 12+p 31+g 03=1 53=1 63!","sh":null},{"x":-5,"y":8,"name":"mantle28","shape":"...#./...../...#./...../.....","spec":"13*w 23*r 45*o 34~2 51+r 52+o 03=1 53=1 63!","sh":null},{"x":-4,"y":8,"name":"mantle29","shape":"#..#./...../..##./...../#....","spec":"24o 22g 34:b 52+b 53+g 03=1 31=1 30!","sh":null},{"x":-4,"y":7,"name":"mantle30","shape":"..#../#..../...../...../#..#.","spec":"35*w 34*r 51*g 32~2 44b 42% 25+r 41+g 36=1 13=1 03!","sh":null},{"x":-5,"y":7,"name":"mantle31","shape":".##../...../...../.#.#./...##","spec":"53*w 43*g 23*o 42~2 33r 52@11 54+g 51+o 15+r 63=1 13=1 03!","sh":null},{"x":-6,"y":7,"name":"mantle32","shape":"...../...../..#../###../###..","spec":"53*w 43*b 21*o 44*r 42~2 32g 55+r 51+g 44+b 43+o 63=1 13=1 03!","sh":null},{"x":-7,"y":7,"name":"mantle33","shape":"...../..##./...../.##../###..","spec":"43g 44r 22b 23:o 54+b 55+r 14+o 63=1 31=1 30!","sh":null},{"x":-7,"y":6,"name":"mantle34","shape":"...../....#/.#.../.#.##/.....","spec":"35*w 34*r 25*p 32~2 12+p 11+r 36=1 53=1 63!","sh":null}]];
 plans[0].splice(4,2,...loops[0]);plans[1].splice(21,2,...loops[1])
}
if(!legacy){
 for(let i=0;i<2;i++)for(const [j,{x,y,shape,spec,sh,special,name}] of plans[i].entries()){
  ranges[i].push(key(x,y));if(special)continue;
  if(remix&&['-10,8','-10,10','-6,10','-6,8','-5,6'].includes(key(x,y)))continue;
  build(x,y,'H',name||((i?'umbra':'prismArc')+(j+1-(expanded&&j>(i?21:4)?(i?32:24):0))),shape,spec,'');
  if(sh)addShadow(...sh.head,sh.tail,sh.colors);
  for(const match of spec.matchAll(/([0-6])([0-6])[=!]/g)){
   const u=+match[1],v=+match[2];
   if(u===0||v===0||u===6||v===6)terrain[at(u,v)].grate=true
  }
 }
}
if(legacy){
build(-11,0,'F','borrowSkin','ledge','22+r 31!','Push a segment out of the shadow.');addShadow(3,3,[[4,3],[4,4]],['red','blue']);
build(-11,1,'B','align','turn','','A room touches its neighbour when their miniatures touch.');loom(2,3,4,3,6,3,1,0);
build(-10,1,'E','cartographer','ring','','Move the room containing you instead of its neighbour.');loom(2,3,4,2,6,3,1,0);
build(-9,1,'E','parallax','#####/..#../..#../..#../#####','22@44 14@42b','Pass the room itself through a pair.');loom(2,3,5,3,6,3,1,0);
build(-8,1,'E','twinsAtlas','...../#####/...../...../#####','51+p 53!','The shadow must maintain the northern contact while the atlas is aligned.');addShadow(1,1);loom(2,4,4,4,6,3,1,0);

}else{
 build(-11,0,'F','borrowSkin','ledge','22+r 53!','Push a segment out of the shadow.');addShadow(3,3,[[4,3],[4,4]],['red','blue']);
 // The first new seam is south of the player. Its plate is in the blue room.
 atlas(-11,1,'align',[[2,2],[2,4]],'',[
  ['n','##.##/#...#/#...#/#####/#####','32r 33+r']
 ]);
 // Reach both isolated halves of the same room from opposite directions.
 atlas(-10,1,'cartographer',[[3,3],[3,2]],'',[
  ['ns','#...#/#...#/#####/#...#/#...#','32g 22+g 34r 44+r']
 ]);
 atlas(-9,1,'parallax',[[2,3],[4,3]],'44@24 34r',[
  ['n','##.##/##.##/#####/#####/#####','31+r']
 ]);
 atlas(-8,1,'twinsAtlas',[[2,4],[2,2],[4,1]],'',[
  ['ns','##.##/#...#/...../#...#/##.##','33r'],
  ['s','#####/#####/##.##/#...#/##.##','34+r']
 ]);
 atlas(-5,3,'orrery',[[2,4],[2,2],[4,2]],'',[
  ['se','#####/#...#/...../...../#...#','35*w 23*g 22~2'],
  ['nw','##.../##.#./.####/##.##/...##','31r 32+r 13+g 25=1 34+p']
 ]);
}

if(!legacy){
 const wing=atlases.orrery.ids[2];
 r=rooms[wing];addShadow(1,5);
}
build(-7,1,'E','hunger','tiny','13*w 23*b 33*r 32*p 42*g 63=6','Grow before the split.');
build(-6,1,'E','excision','wide','33~2 23+b 22+r 53! 63=1','Build a pair from a living chain.');
build(-5,1,'F2','lastLight','ledge','13*w 22*r 24*b 32~2 34@42 34+g 42+g 33:g 23+r 31! 30=1','Cut, tint and couple.');
if(remix){
 // Split deck. The two halves of blue are separated by an unbroken spine.
 atlas(-10,8,'mantle7',[[2,3],[4,3]],'',[
  ['ns','...../...../#####/...../.....','22r 32:b 42+b 44g 24+g']
 ]);
 // Send a crate through the bent seam. It arrives dyed in the orange alcove.
 atlas(-10,10,'mantle15',[[2,4],[3,2],[5,2]],'',[
  ['se','#####/#...#/#..../#...#/##.##','33r 43:b'],
  ['w','#####/#####/....#/#####/#####','43+b']
 ]);
 // One miniature must pass through a portal. Dock independently on both sides.
 atlas(-6,10,'mantle19',[[3,3],[2,2],[4,4]],'21@32',[
  ['s','#####/...##/##.##/##.##/##.##','33r 32% 22g 12+g'],
  ['n','##.##/#...#/...../#...#/#####','32r 23@43 23+r 43+r']
 ]);
 // Manufacture a green crate in the blue room; turn it through the side exit.
 atlas(-6,8,'mantle27',[[2,4],[2,2],[4,4]],'',[
  ['se','#####/...../...../...../.....','35*w 34*g 33~2'],
  ['w','#####/#..../...../...../#####','23:b 42+b']
 ]);
 // Both ends of the orange room matter. Reach its northern half directly,
 // then move it beside blue and deliver the other cargo from the west.
 atlas(-5,6,'umbra25',[[3,3],[2,2],[4,4]],'',[
  ['se','#####/#...#/#..../#...#/##.##','33r 43:g'],
  ['nw','...../...../..###/#####/#####','32r 42+r 23+g']
 ]);
 for(const name of ['mantle7','mantle15','mantle19','mantle27','umbra25']){
  const u=rooms[atlases[name].host];
  for(const dx of [0,6])terrain[key(u.x+dx,u.y+3)]={t:'door',n:1,grate:true}
 }
}






const extension=['-5,-1','-5,0','-6,0','-7,0','-8,0','-9,0','-10,0','-11,0','-11,1','-10,1','-9,1','-8,1','-7,1','-6,1','-5,1','-5,2'];
if(!legacy){
 extension.splice(8,0,...ranges[0]);
 extension.splice(-1,1,...ranges[1],'-4,3')
}
chain(extension);
if(!legacy)for(const list of ranges)for(let i=0;i<list.length;i+=3){
 const u=rooms[list[i]],p=u.ports.find(p=>!p.dynamic&&id(p.x+p.dx,p.y+p.dy)===extension[extension.indexOf(list[i])-1]);
 saves.push(key(p.x,p.y))
}




const archives=[],bridges=new Set(),after={},arcs={};
function seal(x,y,o,name,spec,from,goal){
 build(x,y,o,name,'wide',spec,'Optional construction');
 const rid=key(x,y);r.secret=true;
 link(...from,x,y);
 const [i,j]=goal;const k=at(i,j);
 r.ports.push({x:x*7+i,y:y*7+j,medal:true,dx:0,dy:0});
 hidden.push(rid);medalSpots[k]=name;
}
seal(1,1,'E','cinnabar','13*w 22*g 24*r 33~2 32:b 34@42 34+b 42+b 24+g 53! 63=1',[0,1],[6,3]);
seal(-2,1,'S','longFold','13*w 22*b 24*r 32*g 33~2 23+b 22+r 32+g 53! 63=1',[-2,0],[3,6]);
seal(-1,-4,'W','doubleExposure','23w 32:b 33@42 33+b 42+b 43r 24+r 53!',[0,-4],[0,3]);
seal(-4,-6,'E','negative','13*w 22*r 24*p 32@44 32+p 44+p 34~2 42+r 53! 63=1',[-5,-6],[6,3]);
// Extra rooms are not in the world graph. Each one gets its own engine.
// Each coil starts with a deliberately folded, live body. Coordinates are
// expressed directly in screen space, from the head to the last segment.
const coils={
 fathom:['##.##/#...#/...../...../#...#','354544434232222324','wbrpgorb','33~2 34% 24+b 25+p 35+g 44+r 45+o 54+b'],
 print:['##.##/...../...../...../#...#','3525242322324243','wprbgor','33~2 34@52 13+r 14+b 22+o 23+p 25+g 52+r'],
 emberglass:['##.##/#..../...../..#../.....','3545555453524232','wbrpgor','33~2 23+b 13+r 14+p 15+g 25+o 52+r'],
 arc:['##.##/...../...../...../.....','3525151413232232','wrbpgor','33~2 43% 42@24 13+b 24+p 42+p 45+o 52+r 54+g'],
 crown:['##.##/...../...../...../#...#','354544434232222324','wbrpgorb','33~2 34@52 13:o 14% 12+o 25+p 45+b 52+b 53+o 54+r']
};
const trials=[
 ['fathom'],
 ['arc'],
 ['plait','13*w 22*g 24*r 32~2 34@42 34+b 42+b 33:b 23+g 53! 63=1'],
 ['transit','23w 32@44 24:r 32+r 44+r 42b 34+b 53!'],
 ['reverseCut','13*w 22*r 24*g 33~2 32:b 42+b 23+r 53! 63=1'],
 ['emberglass'],
 ['hollow','13*w 23*b 32*r 43% 42~2 23+b 53! 63=1'],
 ['print'],
 ['satellite','23w 24:r 42b 22@44 22+r 44+r 32+b 53!'],
 ['fusebox','23w 32@44 42:o 32+o 44+o 43% 24r 53!'],
 ['ghost','32+r 42+p 53!'],
 ['orbit',legacy?'23w 22:r 24+r 53!':'13*w 22*b 24*r 33~2 23+r 34@42 34+o 42+o 32:o 53! 63=1'],
 ['dovetail','13*w 22*p 24*b 32@44 32+p 44+p 34~2 42+b 53! 63=1'],
 ['spectral','32+b 43+g 53!'],
 ['spindle','13*w 22*r 24*b 33~2 32@44 34:p 32+p 44+p 23+r 53! 63=1'],
 ['crown']
];
const stops=['-1,2','0,1','0,0','-1,0','-2,0','-3,-1','-5,-6','-5,-4','0,-8','-5,2','-3,2','-5,-9','-9,0','0,-3','1,-1','0,-1'];
const gates=['43','21','42','12','31','14','12','32','21','12','42','22','23','24','52','12'];
for(let i=0;i<trials.length;i++){
 const [name,items]=trials[i];
 const coil=coils[name];
 if(coil){
  const [shape,chain,colors,items]=coil;
  build(30,i,'E',name,shape,items+' 31! 30=1','Afterlight');
  const keys=chain.match(/../g).map(q=>at(+q[0],+q[1]));
  r.body={head:keys[0],tail:keys.slice(1),colors:[...colors].map(c=>hue[c])}
 }else build(30,i,'N',name,['hollow','fusebox'].includes(name)?'#...#/....#/...../....#/#...#':'wide',items,'Afterlight');
 r.challenge=true;
 if(name==='ghost')addShadow(1,3,[[1,4],[1,5]],['red','purple']);
 if(name==='orbit'&&legacy)loom(2,2,4,3,3,0,0,-1);
 if(name==='spectral')addShadow(1,3,[[1,4],[1,5]],['blue','green']);
 r.ports=[{x:r.x+3,y:r.y+6,dx:0,dy:1,back:true},{x:r.x+3,y:r.y,dx:0,dy:-1,medal:true}];
 const rid=key(30,i);archives.push(rid);medalSpots[at(3,0)]=name;
 const rr=rooms[stops[i]],spot=!legacy&&i===9?key(-31,15):key(rr.x+Number(gates[i][0]),rr.y+Number(gates[i][1]));
 if(objects[spot]||terrain[spot])console.warn('check gate',i,spot);
 arcs[spot]=rid;

}
if(expanded){
 const vaults=[{"x":30,"y":16,"name":"echoVault1","shape":"...../...../..##./#..../.....","spec":"35*w 34*g 25*r 32~2 15@55 52+g 11+r 36=1 31=1 30!","sh":null},{"x":30,"y":17,"name":"echoVault2","shape":".#..#/...../...#./...#./##...","spec":"24b 34r 42p 12@41 42+b 52+r 41+p 36=1 31=1 30!","sh":null},{"x":30,"y":18,"name":"echoVault3","shape":"...../..#../..#.#/...../#....","spec":"22r 24p 34:b 14+r 23+b 36=1 31=1 30!","sh":null},{"x":30,"y":19,"name":"echoVault4","shape":"...#./...../..#../....#/.....","spec":"23r 42g 52@14 32:o 44+r 43+o 36=1 31=1 30!","sh":null},{"x":30,"y":20,"name":"echoVault5","shape":"...../...../.#.../...#./.#.#.","spec":"35*w 34*p 42*r 52*g 43*o 24~2 33:b 35+r 55+b 34+p 11+g 36=1 31=1 30!","sh":null},{"x":30,"y":21,"name":"echoVault6","shape":"...../...../#.##./...../.....","spec":"23g 42r 45@53 34+r 52+g 36=1 31=1 30!","sh":null},{"x":30,"y":22,"name":"echoVault7","shape":"...../...../#.#../...../.#..#","spec":"35*w 34*b 42*r 43~2 44:p 14+p 24+b 36=1 31=1 30!","sh":null},{"x":30,"y":23,"name":"echoVault8","shape":"...../...../...##/#..#./##...","spec":"33r 32g 23o 22:p 24+r 23+g 51+p 36=1 31=1 30!","sh":null},{"x":30,"y":24,"name":"echoVault9","shape":"...../.#.#./...##/...../##.#.","spec":"23b 44p 24o 54@12 35+o 11+p 51+b 36=1 31=1 30!","sh":null},{"x":30,"y":25,"name":"echoVault10","shape":"...../.###./...../....#/#....","spec":"35*w 34*p 25*o 43*b 24~2 13@44 25+b 45+o 53+p 36=1 31=1 30!","sh":null},{"x":30,"y":26,"name":"echoVault11","shape":"....#/.#.../.##../....#/.....","spec":"34b 42r 52@14 44:o 15+b 52+o 36=1 31=1 30!","sh":null},{"x":30,"y":27,"name":"echoVault12","shape":"...../#..../#..#./...../#..#.","spec":"35*w 41*o 53*p 23~2 25+o 55+p 36=1 31=1 30!","sh":null},{"x":30,"y":28,"name":"echoVault13","shape":"...../.#.../...../.#.../.#...","spec":"35*w 34*p 23*b 52*r 33~2 45% 53+b 52+p 36=1 31=1 30!","sh":null},{"x":30,"y":29,"name":"echoVault14","shape":"#..#./...../##.#./...../.....","spec":"42o 34b 21@45 53+o 21+b 36=1 31=1 30!","sh":null},{"x":30,"y":30,"name":"echoVault15","shape":"...../...../..#../...#./...##","spec":"35*w 34*o 32*r 25*g 42~2 32+g 41+o 51+r 36=1 31=1 30!","sh":null},{"x":30,"y":31,"name":"echoVault16","shape":".#.../...../...#./...##/.....","spec":"35*w 34*g 51*o 22~2 32@45 15+o 53+g 36=1 31=1 30!","sh":null},{"x":30,"y":32,"name":"echoVault17","shape":"....#/#..#./...../.#..#/....#","spec":"32p 23b 34r 15@11 35+p 53+b 32+r 36=1 31=1 30!","sh":null},{"x":30,"y":33,"name":"echoVault18","shape":"...../#..../.#.#./....#/....#","spec":"35*w 42*b 24*g 45*p 32~2 53@25 45+g 44+p 42+b 36=1 31=1 30!","sh":null}];
 for(const {x,y,name,shape,spec,sh} of vaults){
  build(x,y,'H',name,shape,spec,'');
  if(sh)addShadow(...sh.head,sh.tail,sh.colors);
  r.challenge=true;r.ports=[{x:r.x+3,y:r.y+6,dx:0,dy:1,back:true},{x:r.x+3,y:r.y,dx:0,dy:-1,medal:true}];
  terrain[at(3,6)].grate=terrain[at(3,0)].grate=true;
  archives.push(key(x,y));medalSpots[at(3,0)]=name;
 }
 ["-83,-13","-76,-33","-75,-66","-81,-45","-88,-58","-96,-51","-90,-33","-90,-12","-88,4","-61,15","-44,29","-60,43","-58,58","-54,71","-48,66","-47,50","-10,29","-33,36"].forEach((k,i)=>arcs[k]=key(30,i+16));
}
for(const rid of ['3,4','0,2','0,0','-3,-1','3,-1','0,-2','0,-4','0,-6','0,-9','-2,-9','-5,-9','-5,-7','-5,-4','-5,-2','-5,0','-9,0','-11,1','-7,1','-5,2','-1,2']){
 const u=rooms[rid],p=u.ports.find(p=>p.dy===1&&!p.dynamic)||u.ports.find(p=>!p.dynamic);saves.push(key(p.x,p.y))
}
for(const [rid,x,y,color] of [['-1,0',4,2,'blue'],['-2,0',4,3,'green'],['-1,-1',2,2,'purple'],['1,-1',4,4,'blue'],['0,-1',3,4,'blue'],['2,-1',2,3,'green'],['0,-2',2,2,'orange'],['1,-3',2,2,'green']]){
 after[coord(rid,x,y)]={color,name:'reverse'+rid};
}
// Reopen small passages around spent sockets. The original silhouettes,
// boxed material and walls elsewhere survive the return trip.
for(const cell of [
 '-18,3','1,-30','3,-32','2,-65','-10,-72','-12,-69','-12,-62',
 '-33,-44','-33,-37','-34,2','-51,2','-31,-37','-2,-61','-32,-53',
 '-2,4','-4,4','-9,5','-13,4','-2,-4','-2,-5','8,-2','3,-3','4,-6',
 '15,-6','19,-5','5,-12','8,-16','9,-16','10,-16','11,-16','12,-18','12,-19'
])bridges.add(cell);
// Return bridges are additional cells. A door is never turned into ground.
if(!legacy)for(const k of ['-31,15','-30,15','-29,15','-28,15','-27,15'])bridges.add(k);
for(const k of ["2,15","2,14","1,-34","2,-35","-1,-61","-2,-62","-6,-61","-7,-61","-33,-56","-34,-55","-31,-50","-33,-43","-33,-36","-21,16","-22,16","-33,-16","-33,-15","-33,-14","-33,-8","-33,-7","-47,2","-48,2","-49,2","-31,-36"])bridges.add(k);
for(const k of ['-7,4','-6,4','-5,4','-14,4','-5,-2','-5,-1','-5,0','-5,1','11,-2','11,-1','11,0','11,1','11,2','4,1','4,0','4,-1','4,-2','2,-6','2,-7','2,-8','2,-9','13,-3','14,-3','15,-3','7,-4','6,-4'])bridges.add(k);
const total=hidden.length+archives.length+Object.keys(after).length;


for(const u of Object.values(rooms))for(let y=0;y<7;y++)for(let x=0;x<7;x++){
 const a=u.x+x,b=u.y+y,k=key(a,b);
 (u.rows[y-1]?.[x-1]==='.'||u.ports.some(p=>p.x===a&&p.y===b)?floor:walls).push(k);
}
for(const k of [...Object.keys(objects),...Object.keys(terrain)])if(!floor.includes(k))throw Error('inside wall '+k);
// Trace contacts along the floor. Keep the external feed on the
// foundry wall distinct from both local socket pairs.
const idx=new Set(floor);
for(const [doorKey,t] of Object.entries(terrain)){
 if(!t.circuit||!designs[t.circuit])continue;
 for(const source of circuits[t.circuit]){
  const xy=k=>k.split(',').map(Number);
  const owner=id(...xy(doorKey));
  if(id(...xy(source))!==owner)continue;
  const q=[source],prev=new Map([[source,null]]);
  for(let i=0;i<q.length&&!prev.has(doorKey);i++){
   const [x,y]=xy(q[i]);
   for(const v of [key(x+1,y),key(x-1,y),key(x,y-1),key(x,y+1)])
    if(idx.has(v)&&id(...xy(v))===owner&&!prev.has(v)){prev.set(v,q[i]);q.push(v)}
  }
  if(prev.has(doorKey)){
   const points=[];for(let k=doorKey;k;k=prev.get(k))points.push(xy(k));
   wires.push({id:t.circuit,points,source});
  }
 }
}
wires.push({id:'confluence',source:key(...place(17,-129)),points:[[17,-129],[17,-130],[5,-130],[5,-131],[3,-131],[3,-132]].map(p=>place(...p))});
for(const b of bands){
 const fork=rooms[b[0]];
 fork.ports.find(p=>id(p.x+p.dx,p.y+p.dy)===b[11]).shortcut=true;
}
// Keep only a single layer of masonry around each local silhouette.
const masonry=walls.filter(k=>{
 const [x,y]=k.split(',').map(Number);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
  if(id(x+i,y+j)===id(x,y)&&floor.includes(key(x+i,y+j)))return true;
 return false;
});
const hub='3,5';
const makeTrial=rid=>{
 const here=k=>id(...k.split(',').map(Number))===rid,u=rooms[rid];
 const part=o=>Object.fromEntries(Object.entries(o).filter(([k])=>here(k)));
 return {id,rooms,body:u.body,floor:floor.filter(here),walls:masonry.filter(here),objects:part(objects),terrain:part(terrain),shadows:shadows[rid]?{[rid]:shadows[rid]}:{},circuits:{[u.name]:circuits[u.name]},start:{x:u.x+3,y:u.y+6,facing:'up'},challenge:true};
};
// Unseen side rooms and bypassed branches must not disappear from the postgame atlas.
for(const k of ['14,-5','4,-6','4,-7','4,-13','4,-14'])bridges.add(k);
function pending(earned){
 const markers=[];
 for(const [k,rid] of Object.entries(arcs))if(!earned.has(rooms[rid].name))markers.push({k,kind:'rift'});
 for(const [k,t] of Object.entries(after))if(!earned.has(t.name))markers.push({k,kind:'return'});
 for(const [k,name] of Object.entries(medalSpots))if(rooms[id(...k.split(',').map(Number))].secret&&!earned.has(name))markers.push({k,kind:'medal'});
 return markers
}
const zones={"0,2":0,"0,1":0,"0,0":0,"-1,0":0,"-2,0":0,"-3,0":0,"-3,-1":1,"-2,-1":1,"-1,-1":1,"1,0":0,"2,0":0,"3,0":0,"3,-1":1,"2,-1":1,"1,-1":1,"0,-1":1,"0,-2":1,"-1,-2":1,"0,-3":1,"1,-3":1,"0,-4":2,"1,-4":2,"2,-4":2,"3,-4":2,"3,-5":2,"3,-6":2,"2,-6":2,"1,-6":2,"0,-6":2,"0,-7":2,"0,-8":2,"0,-5":2,"-4,3":0,"-4,2":0,"-3,2":0,"-2,2":0,"-1,2":0,"0,-9":3,"0,-10":3,"0,-11":3,"0,-12":3,"-1,-12":3,"-2,-12":3,"-2,-11":3,"-2,-10":3,"-2,-9":3,"-3,-9":3,"-4,-9":3,"-1,-9":3,"-5,-9":1,"-6,-9":1,"-7,-9":1,"-8,-9":1,"-8,-8":1,"-8,-7":1,"-7,-7":1,"-6,-7":1,"-5,-7":1,"-5,-6":1,"-5,-5":1,"-5,-8":1,"-5,-4":4,"-4,-4":1,"-3,-4":1,"-6,-4":4,"-7,-4":4,"-5,-3":4,"-5,-2":4,"-5,-1":4,"-5,0":4,"-5,1":4,"3,5":0,"3,4":0,"3,3":0,"2,3":0,"1,3":0,"0,3":0,"-6,0":4,"-7,0":4,"-8,0":4,"-9,0":4,"-10,0":4,"-12,0":4,"-12,-1":4,"-12,-2":4,"-12,-3":4,"-12,-4":4,"-12,-5":1,"-11,-5":1,"-11,-6":1,"-11,-7":1,"-11,-8":1,"-11,-9":1,"-11,-10":1,"-12,-10":1,"-12,-9":1,"-12,-8":3,"-12,-7":3,"-12,-6":3,"-13,-6":3,"-13,-7":3,"-13,-8":3,"-13,-9":3,"-13,-10":3,"-14,-10":3,"-14,-9":2,"-14,-8":2,"-14,-7":2,"-14,-6":2,"-14,-5":2,"-13,-5":2,"-13,-4":2,"-14,-4":2,"-14,-3":4,"-13,-3":4,"-13,-2":4,"-14,-2":4,"-14,-1":4,"-13,-1":4,"-13,0":4,"-13,1":4,"-12,1":4,"-5,2":1,"-6,2":1,"-7,2":1,"-8,2":1,"-9,2":1,"-10,2":1,"-11,2":1,"-11,3":1,"-11,4":2,"-10,4":2,"-9,4":2,"-8,4":2,"-7,4":2,"-7,5":2,"-8,5":2,"-9,5":2,"-10,5":2,"-11,5":2,"-11,6":3,"-10,6":3,"-9,6":3,"-8,6":3,"-8,7":3,"-9,7":3,"-10,7":3,"-11,7":3,"-11,8":4,"-10,8":4,"-9,8":4,"-8,8":4,"-8,9":4,"-9,9":4,"-10,9":4,"-11,9":4,"-11,10":4,"-10,10":4,"-9,10":4,"-8,10":5,"-7,10":5,"-6,10":5,"-5,10":5,"-4,10":5,"-4,9":5,"-5,9":5,"-6,9":5,"-7,9":5,"-7,8":1,"-6,8":1,"-5,8":1,"-4,8":1,"-4,7":1,"-5,7":1,"-6,7":1,"-7,7":1,"-7,6":1,"-6,6":3,"-5,6":3,"-4,6":3,"-3,6":3,"-2,6":3,"-2,5":3,"-2,4":4,"-2,3":4,"-3,3":4,"-3,4":4,"-3,5":4,"-4,5":4,"-4,4":5,"-5,4":5,"-5,5":5,"-6,5":5,"-6,4":5,"-6,3":5,"-11,0":4,"-11,1":5,"40,5":5,"-10,1":5,"40,9":5,"-9,1":5,"40,13":5,"-8,1":5,"40,17":5,"40,18":5,"-5,3":5,"40,21":5,"40,22":5,"-7,1":4,"-6,1":4,"1,1":0,"-2,1":0,"-1,-4":1,"-4,-6":1,"30,0":0,"30,1":0,"30,2":0,"30,3":0,"30,4":0,"30,5":0,"30,6":0,"30,7":0,"30,8":0,"30,9":0,"30,10":0,"30,11":0,"30,12":0,"30,13":0,"30,14":0,"30,15":0,"30,16":0,"30,17":0,"30,18":0,"30,19":0,"30,20":0,"30,21":0,"30,22":0,"30,23":0,"30,24":0,"30,25":0,"30,26":0,"30,27":0,"30,28":0,"30,29":0,"30,30":0,"30,31":0,"30,32":0,"30,33":0},milestones={"0,2":"-1,2","0,3":"0,2","-3,2":"-2,2","-2,0":"-3,0","-5,7":"-6,7","-6,8":"-5,8","-7,8":"-6,8","-5,8":"-4,8","-4,7":"-5,7","-11,-5":"-11,-6","-11,-9":"-11,-10","-7,7":"-7,6","-11,3":"-11,4","-12,-10":"-12,-9","-10,5":"-11,5","-11,5":"-11,6","-8,5":"-9,5","-13,-5":"-13,-4","-9,4":"-8,4","-10,4":"-9,4","-14,-10":"-14,-9","-9,7":"-10,7","-10,7":"-11,7","-8,6":"-8,7","-2,5":"-2,4","-5,6":"-4,6","-3,6":"-2,6","-4,5":"-4,4","-9,9":"-10,9","-10,9":"-11,9","-11,10":"-10,10","-2,3":"-3,3","-10,8":"-9,8","-8,8":"-8,9","-8,9":"-9,9","-3,5":"-4,5","-6,3":"-5,3","-4,4":"-5,4","-5,3":"-4,3","-8,10":"-7,10"};
if(expanded)for(const k of ["-40,14","-40,13","-42,11","-43,11","-44,11","-85,-13","-84,-13","-80,-22","-80,-31","-75,-64","-82,-35","-82,-36","-89,-50","-96,-28","-96,-29","-96,-42","-61,13","-61,14","-38,20","-38,21","-42,29","-43,29","-53,37","-60,41","-60,42","-54,55","-54,56","-54,63","-54,65","-53,69","-53,70","-50,66","-49,66","-47,41","-47,42","-12,20","-12,21","-21,33","-22,33"])bridges.add(k);
if(remix)for(const a of Object.values(atlases))for(const k of a.ids)zones[k]=5;
if(remix){for(let k in milestones)delete milestones[k];Object.assign(milestones,{"0,2":"-1,2","0,3":"0,2","-3,2":"-2,2","-2,0":"-3,0","-5,7":"-6,7","-7,8":"-6,8","-5,8":"-4,8","-4,7":"-5,7","-11,-9":"-11,-10","-11,-5":"-11,-6","-7,7":"-7,6","-11,3":"-11,4","-12,-10":"-12,-9","-11,-10":"-12,-10","-10,5":"-11,5","-11,5":"-11,6","-13,-5":"-13,-4","-9,4":"-8,4","-8,5":"-9,5","-10,4":"-9,4","-14,-10":"-14,-9","-9,7":"-10,7","-10,7":"-11,7","-8,6":"-8,7","-2,5":"-2,4","-3,6":"-2,6","-6,6":"-5,6","-4,5":"-4,4","-9,9":"-10,9","-10,9":"-11,9","-11,10":"-10,10","-2,3":"-3,3","-8,8":"-8,9","-8,9":"-9,9","-3,5":"-4,5","-12,-4":"-12,-5","-6,3":"-5,3","-5,6":"-4,6","-4,4":"-5,4","-5,3":"-4,3","-6,8":"-5,8"})}
const data={remix,zones,expanded,milestones,pending,legacy,atlases,mouths,ranges,hub,makeTrial,floor,walls:masonry,rooms,id,links,terrain,objects,circuits,wires,archives,arcs,total,bridges,after,start:lobby,menu,shadows,intro,extension,worlds,medalSpots,hidden,saves,exit,version:7,fold,place,bands,designs,finale};
return Object.assign(data,{classicIntro,makeWorld});
}
const data=makeWorld();
if(typeof module!=='undefined')module.exports=data;else root.SNAKE_WORLD=data;
})(globalThis);




