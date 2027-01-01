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
  if(world){
   const [ax,ay]=dot(pads.find(k=>terrain[k].color==='red')),[bx,by]=dot(pads.find(k=>terrain[k].color==='blue'))
   const [dx,dy]=r.out,swap=(bx-ax)*dx+(by-ay)*dy<0
   for(const [index,col] of (swap?['blue','red']:['red','blue']).entries())blocks[col].world={index,group:tag,dx,dy}
   Object.assign(terrain[exit],{group:tag,dx,dy})
   r.pair=tag
  }
 }
 const lobby=make(0,14,'foyer',0)
 slab(lobby,'##.##/...../#...#/...../##.##')
 for(const [i,j,cmd] of [[3,1,'start'],[1,2,'howto'],[5,2,'load'],[1,4,'settings'],[5,4,'quit']])menu[pos(lobby,i,j)]=cmd
 const start={x:lobby.x+3,y:lobby.y+3,facing:'up'}
 const hub=make(0,0,'seal',1)
 slab(hub,'...../...../...../...../.....')
 const center=pos(hub,3,3),arrival=pos(hub,3,5)
 const lobbyExit=lip(lobby,3)
 way[lobbyExit]=arrival
 saves.push(arrival)
 const color=['red','blue','purple','orange'],theme=[0,3,1,5]
 function board(r,spec,dir,out){
  const [dx,dy]=vec[dir],bend=dir!==out,side=(out-dir+4)%4===1?-1:1
  const xy=(a,b)=>{const [x,y]=turn(a-3,(b-3)*side,dir);return pos(r,3+x,3+y)}
  r.entry=lip(r,(dir+2)%4);r.end=lip(r,out);r.out=vec[out];r.dir=dir
  terrain[r.entry]={t:'door',n:1,grate:true}
  puzzle(r,spec,xy,bend,r.name,r.end)
 }
 function chain(deck,z,baseX,baseY,rot,tag,offset=0){
  const seq=[]
  for(let i=0;i<deck.length;i++){
   const idx=i+offset,j=Math.floor(idx/5),a=(j%2?5-idx%5:idx%5+1)
   const [x,y]=turn(a,-j,rot),r=make(baseX+x,baseY+y,tag+i,theme[z])
   r.zone=z;r.rank=i%5;r.seq=idx;r.act=tag[0]
   const enter=(rot+(idx%5===0&&idx?3:j%2?2:0))%4
   const out=(rot+(idx%5===4&&idx!==19?3:j%2?2:0))%4
   const yaw=tag[0]==='I'?(z+2)%4:0
   board(r,deck[i],(enter+yaw)%4,(out+yaw)%4)
   const checks={'Z0.1':[2,3,4],'Z0.8':[1,5,4],'Z1.8':[2,5,3],'Z2.8':[4,4,3]}
   if(checks[r.name]){
    const [x,y,n]=checks[r.name];terrain[pos(r,x,y)]={t:'door',n}
   }
   const last=seq.at(-1)
   if(last&&!(r.act==="I"&&i===5)){connect(last.end,r.entry);if(last.rank===3)milestones[last.id]=r.id}
   if(i%5===0||i%5===3)saves.push(r.entry)
   seq.push(r)
  }
  return seq
 }
 for(let z=0;z<4;z++){
  const dir=(z+3)%4,side=lip(hub,dir),track=chain(deck.zones[z],z,0,0,dir,'Z'+z+'.')
  sections.push(track);connect(side,track[0].entry);entrances[side]=z
  terms[track.at(-1).end]={type:'seal',z}
  const [a,b]=turn(-2,-2,z),door=pos(hub,3+a,3+b)
  gates[door]=z
  const r=make(12+z*3,12,'trial'+z,theme[z],12)
  r.zone=z;r.trial=true;r.entry=pos(r,0,8);r.end=pos(r,9,0)
  const inner=pos(r,6,8),bridge=pos(r,9,6)
  for(const k of [r.entry,r.end,inner,bridge])floor.add(k)
  terrain[r.entry]={grate:true};r.bridge=bridge
  puzzle(r,deck.trials[z][0],(a,b)=>pos(r,a,b+5),false,r.name+'a',inner)
  puzzle(r,deck.trials[z][1],(a,b)=>pos(r,6+b,6-a),false,r.name+'b',r.end)
  for(let i=7;i<=10;i++)for(let j=7;j<=10;j++)floor.add(pos(r,i,j))
  const [gx,gy,n]=[[5,8,3],[3,7,2],[3,7,3],[3,6,2]][z]
  terrain[pos(r,gx,gy)]={t:'door',n}
  const p=pos(r,10,8)
  objects[pos(r,7,8)]={o:'box',color:'red'}
  objects[pos(r,8,8)]={o:'paintbottle',color:'green'}
  terrain[p]={t:'target',color:'green'};circuits[r.name]=[p];lead(p,bridge,r.name)
  terrain[bridge]={t:'door',grate:true,group:r.name,circuit:r.name,dx:0,dy:-1}
  const pair=[[[8,10],[9,9]],[[9,10],[8,9]],[[9,10],[10,9]],[[8,10],[10,9]]][z]
  pair.forEach(([x,y],index)=>objects[pos(r,x,y)]={o:'box',color:index?'blue':'white',world:{group:r.name,index,dx:0,dy:-1}})
  terms[r.end]={type:'trial',z};trials.push(r)
 }
 const core=make(20,0,'axis',2),axis=pos(core,3,3)
 slab(core,'...../...../...../...../.....')
 saves.push(axis)
 for(let a=0;a<=6;a++)for(let b of [0,6])for(const k of [pos(core,a,b),pos(core,b,a)]){floor.add(k);terrain[k]={grate:true}}
 const worldPieces={}
 for(let z=0;z<4;z++){
  const [dx,dy]=turn(-1,-1,z),home=pos(core,3+dx,3+dy)
  worldPieces[home]={o:'box',color:color[z],world:{island:z}}
  const k=lip(core,z);docks[k]={z:-1,d:z}
  const route=chain(deck.isles[z],z,31,z*6,0,'I'+z+'.')
  const base=make(30,z*6,'mooring'+z,theme[z]),other=make(38,z*6,'crown'+z,theme[z])
  const one=(z+2)%4,two=(one+3)%4
  for(const [dock,d,group] of [[base,one,0],[other,two,1]]){
   dock.zone=z;dock.dock=group;dock.act='I';slab(dock,'...../...../...../...../.....')
   const mouth=lip(dock,(d+2)%4);docks[mouth]={z,d:(d+2)%4,group}
   const gate=lip(dock,d),first=route[group?5:0];dock.gate=gate
   connect(gate,first.entry);saves.push(pos(dock,3,3))
  }
  // A second seam lets neighbouring districts supply one another.
  const extra=lip(base,(one+3)%4);docks[extra]={z,d:(one+3)%4,group:0}
  terms[route[4].end]={type:'feed',z}
  terms[route.at(-1).end]={type:'chest',z}
  // Both the minimap and the credits camera use this same district transform.
  base.offset=turn(-2.5,1.5,one)
  other.offset=turn(2.5,.5,one)
  route.forEach((u,j)=>u.offset=turn(u.x/7-33.5,u.y/7-z*6+1.5-(j>=5?1:0),one))
  islands.push({base,other,route,one,two})
  const pins=[[1,1],[5,1],[1,5],[5,5],[3,2]]
  for(let n=0;n<5;n++){
   const number=z*5+n,r=make(60+n,6*z,'star'+number,theme[z])
   r.zone=z;r.star=number;r.secret=true;r.act='I'
   board(r,deck.hidden[number],0,0)
   r.portal=pos(base,...pins[n]);secrets.push(r)
   terms[r.end]={type:'gem',z,number}
  }
 }
 for(const r of Object.values(rooms))for(let x=0;x<r.size;x++)for(let y=0;y<r.size;y++){
  const k=pos(r,x,y)
  if(!floor.has(k))walls.push(k)
 }
 return {rooms,terrain,objects,circuits,shadows,zones,wires,links,saves,menu,start,floor:[...floor],walls,id,milestones,hub:lobby.id,center,arrival,axis,core,seal:hub,worldPieces,sections,trials,secrets,islands,gates,terms,entrances,docks,seams,way,color,
 total:100,version:94,exit:axis,arcs:{},after:{},medalSpots:{},mouths:{},atlases:{},bridges:new Set(),expanded:true,remix:true,pending:()=>secrets.map(r=>({k:r.portal})),makeWorld}
}
const data=makeWorld()
if(typeof module==='object')module.exports=data
else root.SNAKE_WORLD=data
})(globalThis)

