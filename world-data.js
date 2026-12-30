/* One global tile plane. Every coordinate survives walking into another area.
   No room IDs, entry nodes, level loads or pocket instances. */
(function(root){
'use strict';
const key=(x,y)=>x+','+y, floor=new Set(), stone=new Set(), terrain={}, objects={}, circuits={}, wires=[], regions=[];
const put=(x,y)=>{floor.add(key(x,y));stone.delete(key(x,y));};
const rect=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j)};
const cut=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){floor.delete(key(i,j));stone.add(key(i,j))}};
const path=(...pts)=>{for(let i=1;i<pts.length;i++){let [x,y]=pts[i-1], [a,b]=pts[i];if(x!==a&&y!==b)throw Error('Diagonal corridor');while(x!==a||y!==b){put(x,y);x+=Math.sign(a-x);y+=Math.sign(b-y)}put(a,b)}};
const area=(name,x,y,w,h)=>{rect(x,y,w,h);regions.push({name,x,y,w,h})};
const obj=(x,y,o)=>{put(x,y);objects[key(x,y)]=o};
const box=(x,y,color)=>obj(x,y,{o:'box',color});
const bean=(x,y,color='white')=>obj(x,y,{o:'bean',color});
const bottle=(x,y,color)=>obj(x,y,{o:'paintbottle',color});
const bomb=(x,y)=>obj(x,y,{o:'bomb'});
const portal=(x,y,color,code)=>obj(x,y,{o:'portal',color,code});
const fragile=(x,y,n)=>{put(x,y);terrain[key(x,y)]={t:'crumble',n}};
const target=(x,y,color,circuit)=>{put(x,y);const p=key(x,y);terrain[p]={t:'target',color,circuit};if(circuit)(circuits[circuit]??=[]).push(p);};
const gate=(x,y,id)=>{put(x,y);terrain[key(x,y)]={t:'door',circuit:id,color:null}};
const length=(x,y,n)=>{put(x,y);terrain[key(x,y)]={t:'door',n}};
const wire=(id,...points)=>wires.push({id,points});
// The central excavation is the only starting point, but it is not a hub menu.
// The red relay is visible together with the exit it actually powers.
area('atrium',29,25,16,12);
cut(29,25,3,2);cut(42,25,3,2);cut(29,35,3,2);cut(42,35,3,2);
cut(35,30,1,3);cut(40,32,1,2);cut(31,33,2,1);cut(42,29,1,3);cut(40,26,1,1);
box(32,28,'red');target(36,28,'red','atrium');
path([37,25],[37,20],[37,18]);gate(37,23,'atrium');
wire('atrium',[36,28],[37,28],[37,23]);
// Central gallery splits in both directions before the first lock.
path([29,31],[24,31],[22,31]);path([44,31],[51,31]);
path([37,36],[37,43],[37,45]);gate(37,41,'confluence');
// West: the split gallery. Two boxes have different routes around the same wall.
// The second parallel slot is glimpsed on the return route, so the player can
// move boxes across the gallery rather than reset a challenge.
area('split',7,25,17,13);
cut(7,25,3,2);cut(21,25,3,2);cut(7,35,3,3);cut(21,35,3,3);
cut(15,26,1,4);cut(15,32,1,4);cut(10,32,3,1);cut(18,29,3,1);
box(11,28,'blue');box(12,34,'green');
target(19,27,'blue','split');target(19,34,'green','split');
// A separate line/target is visible beside the exit. It will be powered by
// the same transported piece only AFTER the player understands the tradeoff.
target(21,32,'blue','westReturn');
path([15,25],[15,20]);gate(15,23,'split');
wire('split',[19,27],[18,27],[18,25],[15,25],[15,23]);
wire('split',[19,34],[20,34],[20,31],[17,31],[17,25],[15,25]);
path([11,37],[11,44]);gate(11,40,'westReturn');
wire('westReturn',[21,32],[21,36],[16,36],[16,37],[11,37],[11,40]);
// Northwest dye + portal galleries, connected directly to the north passage.
// The paired targets are satisfied by one box, not two different keys.
area('prism',9,7,18,14);
cut(9,7,3,2);cut(23,7,4,2);cut(9,19,3,2);cut(24,19,3,2);
cut(18,8,1,5);cut(18,15,1,5);cut(12,15,4,1);cut(21,16,3,1);
box(12,13,'purple');portal(16,13,'purple','p1');portal(23,11,'purple','p1');
target(16,13,'purple','alias');target(23,11,'purple','alias');
box(13,18,'red');bottle(17,18,'orange');target(20,18,'orange','amber');
path([26,13],[31,13]);gate(29,13,'alias');
wire('alias',[16,13],[18,13],[23,13],[26,13],[29,13]);wire('alias',[23,11],[23,13]);
wire('amber',[20,18],[20,20],[15,20],[15,23]);
// North: a physically shared junction. Opening one way gives new approaches to
// the west and east, so earlier box configurations are revisited.
area('junction',31,9,15,11);
cut(31,9,3,2);cut(43,9,3,2);cut(32,17,3,1);cut(41,17,3,1);
cut(39,10,1,5);cut(39,16,1,2);cut(34,14,2,1);
box(33,12,'green');target(43,12,'green','north');
bean(36,12,'orange');bean(42,17,'white');
path([45,13],[51,13]);length(48,13,2);
path([37,9],[37,5],[48,5],[48,9],[51,9]);
// This arch uses the SAME numbering mechanic already present in the halls.
// One route deliberately demands a different body length than the lower route.
gate(40,5,'north');length(43,5,1);bean(44,5,'white');bean(45,5,'green');length(48,8,3);
// North-east: exchange paint, then send the dyed block around an obstacle.
// These are full-scale neighboring floor spaces, not portal entry chambers.
area('exchange',51,7,18,15);
cut(51,7,4,1);cut(65,7,4,2);cut(51,20,3,2);cut(65,20,4,2);
cut(60,8,1,6);cut(60,16,1,4);cut(55,17,3,1);cut(64,12,3,1);
fragile(52,13,2);box(54,11,'red');bottle(57,11,'blue');portal(58,11,'blue','p2');
portal(64,15,'blue','p2');target(58,11,'blue','transfer');target(64,15,'blue','transfer');
// Reusing a portal endpoint as a socket frees the second endpoint. The green
// target lies on the opposite side, forcing an approach via the long circuit.
target(64,18,'green','east');box(62,10,'orange');bottle(63,10,'green');
target(65,10,'green','exchange');
path([58,21],[58,25]);length(58,23,3);
path([68,15],[73,15],[73,24],[67,24],[67,27]);gate(73,19,'exchange');
wire('exchange',[65,10],[67,10],[67,15],[73,15],[73,19]);
// Growth court. Both beans, cutting the body, and the door marked 1 are
// encountered in architecture; no control hint or ability unlock is needed.
area('growth',50,26,19,13);
cut(50,26,3,2);cut(65,26,4,1);cut(50,37,3,2);cut(65,37,4,2);
cut(54,27,1,3);cut(54,33,1,4);cut(61,27,1,3);cut(61,33,1,4);
cut(56,34,3,1);cut(63,29,3,1);
path([67,24],[67,27]);bean(52,32,'white');bean(56,31,'red');bean(57,31,'green');bean(64,32,'blue');fragile(62,33,2);fragile(63,33,3);
target(59,29,'red','braid');target(60,29,'green','braid');
box(65,35,'orange');target(64,35,'orange','eastReturn');
path([68,31],[72,31],[72,36],[70,36],[70,42],[65,42],[65,45]);length(72,34,1);gate(65,42,'eastReturn');
path([58,38],[58,44]);gate(58,41,'braid');
wire('braid',[59,29],[59,31],[59,38],[58,38],[58,41]);
wire('braid',[60,29],[60,31],[59,31]);
wire('eastReturn',[64,35],[64,38],[65,38],[65,42]);
// Lower west: the bridge is one tile wide. Its numbered cracks consume body
// segments, leaving real colored blocks in the world. The alternate path is
// longer and requires precision in the pigment circuit.
area('basin',5,44,19,14);
cut(5,44,3,2);cut(21,44,3,2);cut(5,56,4,2);cut(21,56,3,2);
cut(12,45,1,5);cut(12,52,1,5);cut(17,46,1,4);cut(17,53,1,4);
fragile(12,50,3);fragile(12,51,2);fragile(17,50,2);fragile(17,51,3);fragile(17,52,2);
bean(9,48,'white');bean(9,49,'blue');bean(15,54,'green');
box(8,52,'orange');target(20,52,'orange','basin');bomb(19,50);
path([23,51],[28,51]);gate(26,51,'basin');
wire('basin',[20,52],[22,52],[22,51],[26,51]);
// Secondary outer approach to the basin, from the very same western loop.
path([7,31],[3,31],[3,47],[5,47]);length(3,38,1);
path([24,47],[26,47],[26,42],[31,42],[31,45]);gate(26,43,'amber');
// Southwest sorting gallery. Boxes are not frozen or reset when leaving;
// this gate can be held open by a local box, then by a detached body instead.
area('sorting',28,46,15,14);
cut(28,46,2,2);cut(40,46,3,2);cut(28,58,3,2);cut(40,58,3,2);
cut(34,47,1,4);cut(34,53,1,6);cut(39,49,1,4);
box(30,50,'red');box(31,54,'green');bottle(33,54,'purple');
target(37,51,'red','sorting');target(38,55,'purple','sorting');
target(40,54,'orange','amberReserve');
path([37,45],[37,46]); gate(37,45,'confluence');
// South-east: a connected route transports a box through another world-grid
// portal. Two distinct sockets can be satisfied using one box (alias rule).
area('reservoir',52,44,18,15);
cut(52,44,3,2);cut(67,44,3,2);cut(52,57,3,2);cut(67,57,3,2);
cut(59,45,1,5);cut(59,52,1,6);cut(65,48,1,5);
box(55,49,'blue');portal(57,49,'orange','p3');portal(63,54,'orange','p3');
target(57,49,'blue','reservoir');target(63,54,'blue','reservoir');
box(55,54,'red');bottle(57,54,'green');target(62,51,'green','east');
fragile(59,50,3);fragile(59,51,2);bomb(66,55);
target(67,54,'orange','eastReserve');bean(66,49,'white');path([68,48],[71,48],[71,44],[69,44],[69,42],[70,42]);gate(71,46,'eastReserve');
path([52,51],[48,51],[48,55],[43,55]);gate(48,53,'reservoir');
wire('reservoir',[63,54],[63,55],[60,55],[60,51],[52,51],[48,51],[48,53]);
// Confluence: a single southward exploration objective visible through the
// central approach. Every gate reads physical world coordinates, not flags.
// The four circuit branches can be approached in many orders. This chamber
// combines three differently placed sources: body, painted box and portal.
area('heart',29,64,34,11);
cut(29,64,4,2);cut(59,64,4,2);cut(29,72,4,3);cut(59,72,4,3);
cut(36,65,1,4);cut(36,71,1,3);cut(47,64,1,11);gate(47,70,'transfer');
cut(53,66,1,3);cut(53,71,1,3);
path([37,59],[37,62],[38,62],[38,64]);gate(37,61,'sorting');
path([61,58],[61,62],[55,62],[55,64]);gate(61,61,'east');
path([42,59],[42,61],[46,61],[46,64]);gate(42,61,'amberReserve');gate(46,63,'transfer');
box(33,68,'red');bottle(34,68,'blue');target(40,68,'blue','heart');
box(42,72,'purple');portal(44,72,'purple','p4');portal(50,68,'purple','p4');
target(44,72,'purple','heart');target(50,68,'purple','heart');
box(49,72,'green');target(56,69,'green','heart');
// The last tail laboratory is joined by a one-cell throat. The wall
// prevents walking around the physical shutter from the main heart hall.
cut(62,64,1,6);
bean(58,68,'red');bean(59,68,'blue');
path([57,70],[63,70],[63,66],[65,66]);gate(63,70,'heart');length(63,69,3);
wire('transfer',[47,67],[47,70]);wire('heart',[40,68],[40,70],[47,70],[57,70],[63,70]);wire('heart',[50,68],[50,70],[57,70]);wire('heart',[56,69],[56,70]);
// Final knowledge lock: grow to three, then use a fragile tile to amputate
// the body. The surviving rearmost blue piece becomes the last relay box.
area('tailwork',65,63,7,7);cut(65,63,1,1);cut(71,63,1,1);
fragile(67,65,2);fragile(68,67,3);target(70,65,'blue','last');
path([71,66],[75,66]);length(73,66,1);gate(74,66,'last');
wire('last',[70,65],[70,66],[74,66]);
area('exit',75,63,5,7);cut(75,63,1,2);cut(79,63,1,1);cut(79,69,1,1);
target(78,66,'white','exit');
// The entrance to the centre requires the two actual, simultaneous plates
// in the west/east loops, not collected completion tokens. The circuit can
// disappear again if an occupying box is removed.
circuits.confluence=[...circuits.split,...circuits.transfer];
wire('confluence',[37,41],[37,45]);
wire('north',[43,12],[43,13],[45,13]);
wire('east',[64,18],[64,20],[66,20],[66,24],[67,24]);
wire('east',[62,51],[62,56],[61,56],[61,61]);
// Build perimeter bricks from the carved plane; no artificial rectangular
// border or room transition exists. Explicitly carved holes remain walls.
for(const p of floor){const [x,y]=p.split(',').map(Number);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const q=key(x+dx,y+dy);if(!floor.has(q))stone.add(q)}}
for(const p of floor)stone.delete(p);
const points=Object.keys(terrain);
for(const p of points){const t=terrain[p];if(t.t==='door'&&t.circuit){if(!circuits[t.circuit])throw Error('Missing circuit '+t.circuit);t.color=terrain[circuits[t.circuit][0]].color}}
const data={floor:[...floor],walls:[...stone],terrain,objects,circuits,wires,regions,start:{x:31,y:28,facing:'right'},exit:key(78,66),version:4};
if(typeof module!=='undefined'&&module.exports)module.exports=data;else root.SNAKE_WORLD=data;
})(typeof globalThis!=='undefined'?globalThis:this);

