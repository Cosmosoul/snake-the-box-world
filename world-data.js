// The Last Ouroboros. Cell addresses never change when a district moves.
(function(root){
'use strict'
const deck=typeof module==='object'?require('./rooms.js'):root.SNAKE_ROOMS
const key=(x,y)=>x+','+y, vec=[[1,0],[0,1],[-1,0],[0,-1]]
const turn=(x,y,n)=>[[x,y],[-y,x],[-x,-y],[y,-x]][(n+4)%4]
function makeWorld(){
 const rooms={},terrain={},objects={},circuits={},wires=[],links=[],shadows={},zones={},saves=[],milestones={},menu={},gates={},docks={},entrances={},terms={},cells={},sections=[],pools=[],trials=[],secrets=[],islands=[],way={},seams={},walls=[],floor=new Set()
 const id=(x,y)=>cells[key(x,y)]||key(Math.floor(x/7),Math.floor(y/7))
 const hues={r:'red',g:'green',b:'blue',p:'purple',o:'orange',w:'white'}
 function make(x,y,name,z,size=7){
  let r={name,x:x*7,y:y*7,ports:[],size,id:key(x,y)}
  rooms[r.id]=r;zones[r.id]=z
  if(size!==7)for(let i=0;i<size;i++)for(let j=0;j<size;j++)cells[key(r.x+i,r.y+j)]=r.id
  return r
 }
 const pos=(r,x,y)=>key(r.x+x,r.y+y)
 function slab(r,rows){
  rows.split('/').forEach((row,y)=>[...row].forEach((a,x)=>{if(a==='.')floor.add(pos(r,x+1,y+1))}))
 }
 function lip(r,d){
  const [dx,dy]=vec[d],x=r.x+3+dx*3,y=r.y+3+dy*3,k=key(x,y)
  r.ports.push({x,y,dx,dy})
  floor.add(k);terrain[k]={grate:true}
  return k
 }
 const connect=(a,b)=>{seams[a]=b;seams[b]=a;links.push([id(...a.split(',').map(Number)),id(...b.split(',').map(Number))])}
 const dot=k=>k.split(',').map(Number)
 function lead(k,end,circuit){
  const [x,y]=dot(k),[u,v]=dot(end)
  wires.push({id:circuit,source:k,points:[[x,y],[x,(y+v)/2],[u,(y+v)/2],[u,v]]})
 }
 function puzzle(r,spec,xy,bend,tag,exit){
  const [shape,tokens,sh,world]=spec
  const at=p=>xy(Number(p[0]),Number(p[1]))
  const pads=circuits[tag]=[],blocks={}
  for(let i=0;i<25;i++)if(shape[i]==='.')floor.add(xy(1+i%5,1+Math.floor(i/5)))
  for(const token of tokens.split(' ')){
   const k=at(token),m=token.slice(2),color=hues[m[1]]
   if(m[0]==='+'){pads.push(k);terrain[k]={t:'target',color};lead(k,exit,tag)}
   else if(m[0]==='~')terrain[k]={t:'crumble',n:+m[1]}
   else if(m[0]==='@'){
    const b=at(m.slice(1))
    objects[k]={o:'portal',color:'purple',code:k};objects[b]={...objects[k]}
   }else if(m==='%' )objects[k]={o:'bomb'}
   else if(m[0]==='*'||m[0]===':')objects[k]={o:m[0]==='*'?'bean':'paintbottle',color}
   else blocks[hues[m]]=objects[k]={o:'box',color:hues[m]}
  }
  if(sh!=='-')shadows[r.id]={head:at(sh),tail:[],colors:[],facing:'left',dead:false}
  terrain[exit]={t:'door',circuit:tag,grate:true}
 }
 // A miniature is a live room. Its grid position determines every walkable seam.
 const mouths={},atlases={}
 let serial=0
 function mount(host,anchor,exit){
  const group=host.name
  host.atlas=group;host.module=0
  const a=atlases[group]={host:host.id,anchor,exit,lips:[],squares:[],ids:[host.id]}
  for(let i=1;i<host.size-1;i++)for(let j=1;j<host.size-1;j++)a.squares.push(pos(host,i,j))
  return a
 }
 function socket(r,d,k=lip(r,d),cargo=true){
  const [dx,dy]=vec[d],a=atlases[r.atlas]
  const [x,y]=dot(k)
  const port=r.ports.find(p=>p.x===x&&p.y===y)
  if(port)port.dynamic=true
  else r.ports.push({x,y,dx,dy,dynamic:true})
  if(cargo)terrain[k]={}
  mouths[k]={group:r.atlas,rid:r.id,dx,dy}
  a.lips.push(k)
 }
 function moduleRoom(host){
  const a=atlases[host.atlas],i=a.ids.length
  const u=make(100+2*serial++,30,host.name+'·'+i,theme[host.zone])
  Object.assign(u,{atlas:host.atlas,module:i,zone:host.zone,act:host.act})
  a.ids.push(u.id);return u
 }
 // Coordinates in this score are local to the entrance. Letters are sockets,
 // followed by floor cells, cargo, switches and an optional shadow.
 const load='23 24 33 34 35 43 53'
 const turntable='13 23 33 34 35 32 31'
 const cross='13 23 33 43 53'
 const shuttle='23 24 33 34 35 43 53 32 31'
 const journeys={
  'Z3.0':[[22,'d','35 34 33 32','33r 32+r']],
  'Z3.2':[[22,'dr',load,'33b'],[43,'l','13 23 33','33+b']],
  'Z3.5':[[23,"dr","33 34 35 43 53","33+g 53:g"],[42,"dl","51 41 31 21 11 52 42 32 22 12 43 33 23 13 44 34 24 55 45 35 25 15","12*r 44*b 35*g 32~2 43+b 25+p","34"]],
  'Z3.11':[[22,"dr","21 31 41 12 22 32 42 13 33 43 53 14 24 34 54 15 25 35","32*b 33*o 43*r 35*g 12~2 22+o 32+b 43+p","54"],[43,"ld","13 23 33 34 35 32 31","31+r"]],
  'Z3.16':[[23,"dr","33 34 35 43 53 32 31","31+b 43:b"],[44,"dl","51 41 31 21 11 42 12 53 43 33 23 13 54 44 34 24 14 45 35","41*o 11*g 23*b 14*r 24~2 42+o 14+r 54+p","12"]],
  'Z3.20':[[23,"dr","11 41 12 22 32 42 52 13 23 33 43 53 24 34 35","12*g 52*r 35*b 33@42 22+g 32+r 43+p","32"],[43,"ldu","13 23 33 34 35 32 31","32:g"],[42,"d","35 34 33","33+g"]],
  'I0.8':[[23,"dr","21 41 12 22 42 52 23 33 43 53 14 24 34 44 54 15 25 35 45 55","42*o 33*g 24*b 44*r 54% 25~2 23+b 24+p","53"],[44,"ld","13 23 33 34 35 32 31","31+o"]],
  'I1.8':[[24,'dr',load+' 32 22','35*b 34*r 32*g 23~2 22+r'],[43,'ld',turntable+' 24 41 51 52','35+g 34+p','52']],
  'I2.8':[[22,"dr","23 24 33 34 35 43 53 13 12 11","11+r 33@12 43:r"],[43,"dl","51 41 31 21 52 32 22 12 53 43 33 23 13 44 34 24 45 35 15","22*o 33*b 44*g 35*r 41@43 32~2 31+g 53+o 45+p","23"]],
  'I3.8':[[23,"ld","13 23 33 34 35 32 31 24 41 51 52","35+o 13:o 34+p","52"],[43,"rdu","23 24 33 34 35 43 53 32 31 22",""],[42,"d","35 34 33 32 42 43","35*g 34*b 43*r 32~2 42+b"]],
 }
 function workshop(r,dir,plan){
  const turnKey=(u,x,y)=>{const [a,b]=turn(x-3,y-3,dir);return pos(u,a+3,b+3)}
  const a=mount(r,plan.length===3?turnKey(r,3,4):pos(r,3,3),r.end),tag=r.name
  slab(r,'...../...../...../...../.....')
  socket(r,(dir+3)%4,undefined,false)
  terrain[a.anchor]={anchor:true,grate:true}
  terrain[r.end]={t:'door',circuit:tag,grate:true}
  circuits[tag]=[]
  for(const [seed,ports,cells,items,shadow] of plan){
   const u=moduleRoom(r),at=p=>turnKey(u,+p[0],+p[1])
   const col=['white','orange','blue','purple'][u.module]
   const k=turnKey(r,Math.floor(seed/10),seed%10)
   objects[k]={o:'box',color:col,world:{atlas:tag,room:u.id}}
   for(const s of ports)socket(u,('rdlu'.indexOf(s)+dir)%4)
   for(const p of cells.split(' '))floor.add(at(p))
   if(shadow)shadows[u.id]={head:at(shadow),tail:[],colors:[],facing:'left',dead:false}
   for(const item of items.split(' ').filter(Boolean)){
    const k=at(item),op=item[2],color=hues[item[3]]
    if(op==='+'){circuits[tag].push(k);terrain[k]={t:'target',color}}
    else if(op==='*')objects[k]={o:'bean',color}
    else if(op==='~')terrain[k]={t:'crumble',n:+item[3]}
    else if(op===':')objects[k]={o:'paintbottle',color}
    else if(op==='%')objects[k]={o:'bomb'}
    else if(op==='@')objects[k]=objects[at(item.slice(3))]={o:'portal',color:'purple',code:k}
    else objects[k]={o:'box',color:hues[op]}
   }
  }
 }

 const lobby=make(0,1,'foyer',0)
 slab(lobby,'##.##/...../#...#/...../##.##')
 for(const [i,j,cmd] of [[3,1,'start'],[1,2,'howto'],[5,2,'load'],[1,4,'settings'],[5,4,'quit']])menu[pos(lobby,i,j)]=cmd
 const start={x:lobby.x+3,y:lobby.y+3,facing:'up'}
 const hub=make(0,0,'seal',1)
 slab(hub,'...../...../...../...../.....')
 const center=pos(hub,3,3),arrival=pos(hub,3,5)

 saves.push(arrival)
 const color=['red','blue','purple','orange'],theme=[0,3,1,5]
 function board(r,spec,dir,out){
  const [dx,dy]=vec[dir],bend=dir!==out,side=(out-dir+4)%4===1?-1:1
  const xy=(a,b)=>{const [x,y]=turn(a-3,(b-3)*side,dir);return pos(r,3+x,3+y)}
  r.entry=lip(r,(dir+2)%4);r.end=lip(r,out);r.out=vec[out];r.dir=dir
  terrain[r.entry]={t:'door',n:1,grate:true}
  if(journeys[r.name])return workshop(r,dir,journeys[r.name])
  puzzle(r,spec,xy,bend,r.name,r.end)
 }
 const crossroads=[],roads=[],runes={},locks={},posts=[],arches=[],districts=[]
 function square(x,y,z,name){
  const r=make(x,y,name,theme[z]);r.zone=z;r.act='Z';r.cross=true
  slab(r,'#...#/...../...../...../#...#')
  r.entry=pos(r,3,3);roads.push(r);return r
 }
 const link=(a,b,d)=>connect(lip(a,d),lip(b,(d+2)%4))
 for(let z=0;z<4;z++){
  const d=(z+3)%4,xy=(a,b)=>turn(a,b,d)
  const gate=lip(hub,d);entrances[gate]=z
  const r=z===2?lobby:square(...xy(1,0),z,'spoke'+z)
  if(r===lobby){r.zone=z;r.act='Z';r.cross=true;r.entry=pos(r,3,3);roads.push(r);slab(r,'#...#/...../...../...../#...#')}
  r.spoke=true;crossroads.push(r);connect(gate,lip(r,(d+2)%4))
  arches.push(square(...xy(1,-1),z,'arch'+z))
 }
 for(let z=0;z<4;z++){
  const d=(z+3)%4,xy=(a,b)=>turn(a,b,d)
  link(crossroads[z],arches[z],(d+3)%4)
  link(arches[z],crossroads[(z+3)%4],(d+2)%4)
  const ring=[],track=[],groups=[]
  for(let i=0;i<9;i++){
   const x=i%3,y=i/3|0,r=square(...xy(7+x,y-1),z,'court'+z+'.'+i)
   r.court=i;ring.push(r)
   if(x)link(ring[i-1],r,d)
   if(y)link(ring[i-3],r,(d+1)%4)
  }
  terms[ring[4].entry]={type:'seal',z}
  const runs=[[crossroads[z],ring[3],0,0],[ring[6],ring[8],1,0],[ring[8],ring[2],0,3],[ring[2],ring[0],3,2]]
  for(const [branch,[start,stop,normal,across]] of runs.entries()){
   const side=(normal+d)%4,depth=3-Number(branch===[2,3,1,2][z])
   const edges=branch?[...Array(depth).fill(side),(across+d)%4,(across+d)%4,...Array(depth).fill((side+2)%4)]:Array(6).fill(d)
   const from=lip(start,side),lane=[]
   let x=start.x/7,y=start.y/7,k=from
   for(let j=0;j<edges.length-1;j++){
    const dir=edges[j],out=edges[j+1],i=track.length
    x+=vec[dir][0];y+=vec[dir][1]
    const r=make(x,y,'Z'+z+'.'+i,theme[z])
    r.zone=z;r.act='Z';r.branch=branch;r.rank=j===edges.length-3||edges.length>8&&j===3?3:0
    board(r,deck.zones[z][i],dir,out)
    if(r.name==='Z0.1')terrain[pos(r,2,3)]={t:'door',n:4}
    if(j===0||r.rank===3)saves.push(r.entry)
    if(lane.at(-1)?.rank===3)milestones[lane.at(-1).id]=r.id
    connect(k,r.entry);k=r.end;lane.push(r);track.push(r)
   }
   const end=lip(stop,(edges.at(-1)+2)%4),bit=z*4+branch
   connect(k,end);runes[k]=bit
   locks[from]={bit,mode:'start'};locks[end]={bit,mode:'end'}
   groups.push({lane,from,end,bit})
  }
  const home=[],back=(d+2)%4,exit=lip(ring[0],back),mouth=lip(arches[z],d)
  locks[exit]={mode:'home',z};locks[mouth]={mode:'end',bit:z*4}
  let previous=exit
  for(let j=0;j<5;j++){
   const r=make(...xy(6-j,-1),'H'+z+'.'+j,theme[z])
   Object.assign(r,{zone:z,act:'Z',home:true,rank:j===3?3:0})
   board(r,deck.home[z][j],back,back)
   connect(previous,r.entry);previous=r.end
   if(j===0||j===3)saves.push(r.entry)
   if(j===4)milestones[home[3].id]=r.id
   home.push(r)
  }
  connect(previous,mouth)
  sections.push(track);districts.push({ring,groups,home,exit,mouth})
  saves.push(ring[3].entry)
  const [a,b]=turn(-2,-2,z),door=pos(hub,3+a,3+b)
  gates[door]=z
  const r=make(12+z*3,12,'trial'+z,theme[z],12)
  r.zone=z;r.trial=true;r.entry=pos(r,0,8);r.end=pos(r,9,6)
  mount(r,null,r.end);const spire=moduleRoom(r)
  spire.spire=true;spire.entry=pos(spire,3,6);spire.end=pos(spire,3,0)
  r.top=spire.id;floor.add(spire.entry);floor.add(spire.end)
  const inner=pos(r,6,8),bridge=pos(r,9,6)
  for(const k of [r.entry,r.end,inner,bridge])floor.add(k)
  terrain[r.entry]={grate:true};r.bridge=bridge
  puzzle(r,deck.trials[z][0],(a,b)=>pos(r,a,b+5),false,r.name+'a',inner)
  puzzle(spire,deck.trials[z][1],(a,b)=>pos(spire,b,6-a),false,r.name+'b',spire.end)
  for(let i=7;i<=10;i++)for(let j=7;j<=10;j++)floor.add(pos(r,i,j))
  const [gx,gy,n]=[[5,8,3],[3,7,2],[3,7,3],[3,6,2]][z]
  terrain[pos(r,gx,gy)]={t:'door',n}
  const p=pos(r,10,8)
  objects[pos(r,7,8)]={o:'box',color:'red'}
  objects[pos(r,8,8)]={o:'paintbottle',color:'green'}
  terrain[p]={t:'target',color:'green'};circuits[r.name]=[p];lead(p,bridge,r.name)
  terrain[bridge]={t:'door',grate:true,circuit:r.name}
  terrain[spire.entry]={grate:true}
  socket(r,3,bridge,false);socket(spire,1,spire.entry,false)
  const pair=[[[8,10],[9,9]],[[9,10],[8,9]],[[9,10],[10,9]],[[8,10],[10,9]]][z]
  pair.forEach(([x,y],index)=>objects[pos(r,x,y)]={o:'box',color:index?'blue':'white',world:{atlas:r.name,room:index?spire.id:r.id}})
  terms[spire.end]={type:'trial',z};trials.push(r)
 }
 const core=make(20,0,'axis',2),axis=pos(core,3,3)
 slab(core,'...../...../...../...../.....')
 saves.push(axis)
 for(let a=0;a<=6;a++)for(let b of [0,6])for(const k of [pos(core,a,b),pos(core,b,a)]){floor.add(k);terrain[k]={grate:true}}
 // All routes to an unopened spoke, including the lateral arches, share its seal.
 const wingDoors={...entrances}
 for(const a of arches)for(const p of a.ports){
  const k=key(p.x,p.y),to=rooms[id(...dot(seams[k]))]
  if(to.spoke)wingDoors[k]=to.zone
 }
 const worldPieces={}
 for(let z=0;z<4;z++){
  const [dx,dy]=turn(-1,-1,z),home=pos(core,3+dx,3+dy)
  worldPieces[home]={o:'box',color:color[z],world:{island:z}}
  const k=lip(core,z);docks[k]={z:-1,d:z}
  const route=[]
  const base=make(30,z*6,'mooring'+z,theme[z]),other=make(40,z*6,'crown'+z,theme[z])
  const one=(z+2)%4,two=(one+1)%4
  for(const [dock,d,group] of [[base,one,0],[other,two,1]]){
   dock.zone=z;dock.dock=group;dock.act='I';slab(dock,'...../...../...../...../.....')
   const mouth=lip(dock,(d+2)%4);docks[mouth]={z,d:(d+2)%4,group}
   const gate=lip(dock,d);dock.gate=gate;saves.push(pos(dock,3,3))
   const steps=group?[1,1,1,0,0,3,3,3,2,2]:[0,0,1,2,2,3]
   let prev=gate,x=group?4:0,y=0
   for(let j=0;j<steps.length-1;j++){
    x+=vec[steps[j]][0];y+=vec[steps[j]][1]
    const i=route.length,r=make(32+x,6*z+y,'I'+z+'.'+i,theme[z])
    Object.assign(r,{zone:z,rank:[1,3,6,7,11,12].includes(i)?3:0,act:'I',offset:turn(group?x-4:x-3,group?y-3:y,one)})
    board(r,deck.isles[z][i],(one+steps[j])%4,(one+steps[j+1])%4)
    connect(prev,r.entry);prev=r.end;route.push(r)
    if(j===0||r.rank===3)saves.push(r.entry)
    if(route[i-1]?.rank===3&&j)milestones[route[i-1].id]=r.id
   }
   const back=lip(dock,(one+steps.at(-1)+2)%4)
   dock.back=back;locks[back]={mode:'end',island:z,group};connect(prev,back)
  }
  const gallery=[base]
  for(let n=0;n<5;n++){
   const hall=square(45+n,6*z,z,'promenade'+z+'.'+n)
   hall.act='I';hall.walk=true;hall.offset=turn(-3+Math.max(0,n-2),-Math.min(3,n+1),one)
   link(gallery.at(-1),hall,n<3?(one+3)%4:one)
   gallery.push(hall)
  }
  link(gallery.at(-1),other,one);gallery.push(other)
  terms[route[2].end]={type:'feed',z}
  terms[route[11].end]={type:'chest',z}
  base.offset=turn(-3,0,one)
  other.offset=turn(0,-3,one)
  islands.push({base,other,route,one,two,gallery})
  const pins=[[0,1,1],[1,5,1],[1,1,5],[2,4,2],[3,2,1],[3,4,5],[4,2,4],[5,1,1],[5,5,5],[6,5,2]]
  for(const [n,[h,x,y]] of pins.entries()){
   const number=z*10+n,r=make(60+n,6*z,'star'+number,theme[z])
   r.zone=z;r.star=number;r.secret=true;r.act='I'
   board(r,deck.hidden[number],0,0)
   const host=gallery[h]
   r.portal=pos(host,x,y);(host.rifts??=[]).push(r)
   secrets.push(r);terms[r.end]={type:'gem',z,number}
  }
  // Carve the arcade from its two actual bearings. Recesses become windows
  // for the return portals. Nothing can appear on the central walking line.
  for(const [n,hall] of gallery.slice(1,-1).entries()){
   const alcoves=new Set()
   for(const r of hall.rifts){
    const [a,b]=dot(r.portal),x=a-hall.x-3,y=b-hall.y-3
    for(let t=0;t<=Math.abs(x);t++)alcoves.add(pos(hall,3+t*Math.sign(x),3+y))
    for(let t=0;t<=Math.abs(y);t++)alcoves.add(pos(hall,3+x,3+t*Math.sign(y)))
   }
   for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
    const k=pos(hall,3+x,3+y)
    const aisle=hall.ports.some(({dx,dy})=>x*dx+y*dy>=0&&Math.abs(x*dy-y*dx)<=(n%2?0:1))
    if(aisle||alcoves.has(k)||Math.abs(x)+Math.abs(y)<=1)floor.add(k)
    else floor.delete(k)
   }
  }

 }
 for(const r of Object.values(rooms))for(let x=0;x<r.size;x++)for(let y=0;y<r.size;y++){
  const k=pos(r,x,y)
  if(!floor.has(k))walls.push(k)
 }
 // A map step is exactly one existing chamber, even in the folded world.
 const site=r=>40+r.x/7+9*r.y/7
 const atlas={cells:{},boxes:[47,42,49,59,22,31],goals:[39,58,32,30,46,67],finish:site(hub)}
 for(const r of Object.values(rooms))if(r===hub||r.act==='Z'&&Math.max(Math.abs(r.x),Math.abs(r.y))<=21)atlas.cells[site(r)]=r.id
 atlas.board=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>atlas.cells[y*9+x]?'.':' ').join(''))
 return {atlas,rooms,terrain,objects,circuits,shadows,zones,wires,links,saves,menu,start,floor:[...floor],walls,id,milestones,hub:lobby.id,center,arrival,axis,core,seal:hub,worldPieces,sections,trials,secrets,islands,gates,terms,entrances,docks,seams,way,color,wingDoors,
 total:100,version:943,districts,roads,runes,locks,crossroads,arches,exit:axis,arcs:{},after:{},medalSpots:{},mouths,atlases,bridges:new Set(),expanded:true,remix:true,pending:()=>secrets.map(r=>({k:r.portal})),makeWorld}
}
const data=makeWorld()
if(typeof module==='object')module.exports=data
else root.SNAKE_WORLD=data
})(globalThis)

