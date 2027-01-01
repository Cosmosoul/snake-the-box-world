// Canvas motifs share the tile palette, outlines and pixel grid of art.js.
const Relics=(()=>{
 const colors=['#ff6955','#65b6ff','#d497ff','#ffae48'],gold='#ffd579',dark='#1b1528'
 const clamp=t=>Math.max(0,Math.min(t,1)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const has=Voyage.bit
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function trace(g,path,col,w=3){
  g.lineWidth=w;g.strokeStyle=col;g.beginPath()
  path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
 }
 function star(g,x,y,s,col=gold){
  g.save();g.translate(x,y);g.scale(s/10,s/10)
  rect(g,-1,-10,2,20,col);rect(g,-10,-1,20,2,col)
  rect(g,-3,-5,6,10,col);rect(g,-5,-3,10,6,col);rect(g,-2,-2,4,4,'#fffbe0');g.restore()
 }
 function jewel(g,x,y,c,lit,size=1){
  g.save();g.translate(x,y);g.scale(size,size)
  for(const [w,col] of [[16,dark],[13,lit?'#fff3b3':'#9c6743'],[10,dark],[7,lit?c:'#403349']]){
   for(let j=-w;j<w;j+=2)rect(g,-w+Math.abs(j),j,2*(w-Math.abs(j)),2,col)
  }
  if(lit){rect(g,-4,-4,5,5,'#fff4bd');rect(g,0,-7,2,3,'white')}
  else rect(g,-2,-2,4,4,c)
  g.restore()
 }
 function shutter(g,x,y,s,hue,open=0){
  if(open>=1)return
  g.save();g.translate(x,y);g.scale(s/80,s/80)
  const k=1-open,u=34*k
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1)
   rect(g,35-u,-34,u,68,'#1a1322')
   if(u>4){
    rect(g,37-u,-31,u-4,62,'#544157')
    rect(g,37-u,-31,2,62,hue)
    for(const t of [-24,19])rect(g,37-u,t,u-4,4,'#917077')
   }
   g.restore()
  }
  g.scale(k,k)
  trace(g,[[-9,0],[-9,-12],[-6,-15],[6,-15],[9,-12],[9,0]],dark,10)
  trace(g,[[-9,0],[-9,-12],[-6,-15],[6,-15],[9,-12],[9,0]],gold,4)
  rect(g,-16,-4,32,23,dark);rect(g,-13,-2,26,18,gold);rect(g,-3,2,6,9,dark)
  g.restore()
 }
 function relayMap(g,D,game,r,x,y,w,h,old=null){
  const a=D.atlases[r.atlas],points=game.atlasPositions(r.atlas)
  const ps=Object.values(points)
  if(old)for(const [id,v] of Object.entries(points))for(const k of ['x','y'])v[k]=v[k]*old.u+old.pos[id][k]*(1-old.u)
  const axis=k=>[Math.min(...ps.map(p=>p[k])),Math.max(...ps.map(p=>p[k]))]
  const [l,b]=axis('x'),[t,d]=axis('y'),unit=Math.min(w/(b-l+1.25),h/(d-t+1.25),h*.48)
  const center=id=>[x+w/2+unit*(points[id].x-(l+b)/2),y+h/2+unit*(points[id].y-(t+d)/2)]
  g.save()
  for(const [id,p] of Object.entries(points)){
   const [cx,cy]=center(id),v=D.rooms[id],s=unit*.86
   const col=v.trial?'#fff5d3':v.spire?'#74b8f3':atlasInk[v.module]
   rect(g,cx-s/2,cy-s/2,s,s,col)
   roomStamp(g,game,D,v,cx-s*.45,cy-s*.45,s*.9)
   if(v===r){
    g.strokeStyle='#fff6c9';g.lineWidth=Math.max(1,unit*.028)
    g.strokeRect(cx-s*.54,cy-s*.54,s*1.08,s*1.08)
   }
  }
  for(const k of a.lips){
   const m=D.mouths[k], [cx,cy]=center(m.rid),on=game.connection(k)
   g.save();g.translate(cx,cy);g.rotate(Math.atan2(m.dy,m.dx));g.scale(unit,unit)
   rect(g,.354,-.081,on?.15:.08,.162,dark)
   rect(g,.374,-.055,on?.13:.055,.11,on?'#7dffd1':'#ed9876')
   g.restore()
  }
  g.restore()
 }

 function seal(g,q,t,flash){
  if(flash?.type==='seal'&&flash.f<.485)q={...q,seals:q.seals&~(1<<flash.i)}
  const open=q.seals===15
  for(let i=0;i<4;i++){
   g.save();g.rotate(i*Math.PI/2);g.lineJoin='miter'
   const lit=has(q.seals,i),col=colors[i],path=[[-38,-38],[-91,-38],[-91,-91],[-136,-91],[-136,-136],[-160,-136],[-160,-160]]
   trace(g,path,'#21192b',13);trace(g,path,'#674052',7)
   for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    const f=lit?1:j%2?.52:.72
    const end=b.map((v,l)=>Math.round(a[l]+f*(v-a[l])))
    trace(g,[a,end],lit?col:'#bc875e',4)
    if(!lit)rect(g,end[0]-3,end[1]-3,6,6,col)
   }
   if(lit){
    let p=(t*.003+i)%6,j=Math.floor(p),a=path[j],b=path[j+1]
    star(g,a[0]+(b[0]-a[0])*(p-j),a[1]+(b[1]-a[1])*(p-j),6,col)
   }
   if(open&&!has(q.links,i)){
    if(i===0||has(q.links,i-1))rainbow(g,-200,-200,80,t)
    const anim=flash?.type==='trial'&&flash.i+1===i||flash?.type==='seal'&&flash.i===3&&i===0
    if(i&&!has(q.links,i-1)||anim){
     g.save();g.translate(-160,-160);g.rotate(-i*Math.PI/2)
     shutter(g,0,0,76,col,anim?flash.u:0);g.restore()
    }
   }
   else{
    jewel(g,-160,-160,col,lit,1.83)
    if(!lit)for(let j=0;j<=i;j++)rect(g,-163+9*(j-i/2),-127,6,5,col)
   }
   g.restore()
  }
  if(open){star(g,0,0,26+Math.sin(t*.003)*3);return}
  // Layered brass, ivory and enamel on a four-pixel grid.
  const shackle=[[-25,-8],[-25,-36],[-21,-36],[-21,-42],[-15,-42],[-15,-47],[15,-47],[15,-42],[21,-42],[21,-36],[25,-36],[25,-8]]
  for(const [w,col] of [[24,'#180f24'],[16,'#99512d'],[11,'#f5ac47'],[5,'#fff1ac']])trace(g,shackle,col,w)
  function plate(w,y,h,b,c){
   rect(g,-w+b,y,2*(w-b),h,c);rect(g,-w,y+b,2*w,h-b*2,c)
  }
  plate(49,-21,69,9,'#170f24');plate(44,-17,60,6,'#904329')
  plate(44,-17,53,6,'#ffcf62');plate(39,-12,45,5,'#d78132')
  rect(g,-37,-16,74,5,'#fff3b3');rect(g,-39,29,78,4,'#ed9d3d')
  for(let i=0;i<4;i++){
   const x=i===0||i===3?-32:32,y=i<2?-6:23
   if(!has(q.seals,i))jewel(g,x,y,colors[i],false,.85)
   else{
    rect(g,x-9,y-8,18,17,dark);rect(g,x-6,y-5,12,10,'#492534')
    trace(g,[[x-7,y+5],[x,y-2],[x+3,y+2],[x+10,y-9]],colors[i],2)
   }

  }
  jewel(g,0,9,gold,true,1.48)
  rect(g,-7,2,14,11,dark);rect(g,-4,-1,8,23,dark);rect(g,-6,18,12,5,dark)
  rect(g,-25,-16,12,4,'#fffbee');star(g,25,-16,5+4*Math.sin(t*.004))
 }
 function portalMark(g,x,y,r,t){
  g.save();g.translate(x,y);g.rotate(t*.001)
  g.beginPath();g.arc(0,0,r*1.25,0,7);g.fillStyle='#110d24';g.fill()
  g.lineWidth=Math.max(1.8,r*.42)
  for(let j=0;j<12;j++){
   g.strokeStyle='hsl('+j*30+',98%,69%)'
   g.beginPath();g.arc(0,0,r*.82,j*Math.PI/6,(j+1.1)*Math.PI/6);g.stroke()
  }
  star(g,0,0,r*.41,'white');g.restore()
 }

 function chest(g,x,y,s,f=0){
  g.save();g.translate(x,y);g.scale(s/80,s/80)
  rect(g,-35,-6,70,34,dark);rect(g,-30,-2,60,25,'#944326')
  for(const u of [-26,19])rect(g,u,0,7,23,gold)
  rect(g,-30,18,60,5,'#ec8536')
  if(f)rect(g,-30,-6-16*f,60,20*f,'#fff7a3')
  g.translate(0,-16*f)
  rect(g,-35,-25,70,22,dark);rect(g,-30,-21,60,14,'#dd6734')
  rect(g,-30,-21,60,5,gold);rect(g,-9,-10,18,17,dark);rect(g,-6,-7,12,10,gold)
  g.restore()
 }
 function island(g,x,y,o,D,game){
  const i=o.world.island,ds=D.islands[i],q=game.q
  drawBox(g,x,y,80,o.color)
  g.save();g.translate(x+40,y+40)
  rect(g,-24,-24,48,48,dark)
  for(const [k,v] of Object.entries(D.docks))if(v.z===i){
   g.save();g.rotate(v.d*Math.PI/2)
   const lit=v.group?has(q.chests,i):has(q.feeds,i)
   rect(g,0,-3,25,6,game.linked(k)?'#91ffc8':colors[i])
   if(!game.available(v))rect(g,15,-6,8,12,'#514957');else if(v.group)rect(g,15,-6,8,12,gold)
   else if(lit)rect(g,18,-4,5,8,'#afffcc')
   g.restore()
  }
  rect(g,-8,-8,16,16,colors[i]);if(!game.released(q.chests,i))shutter(g,0,0,49,colors[i]);else if(has(q.chests,i))star(g,0,0,10)
  g.restore()
 }
 function fixtures(g,r,D,game,t,flash){
  const q=game.q
  g.save();g.translate(r.x*80,r.y*80)
  if(r===D.seal){
   g.save();g.translate(280,280);seal(g,q,t,flash);g.restore()
   for(const [k,i] of Object.entries(D.entrances)){
    const p=SnakeEngine.point(k)
    g.save();g.translate(280,280);g.rotate(i*Math.PI/2)
    rect(g,-40,-278,80,76,dark);rect(g,-37,-275,74,70,has(q.seals,i)?'#392936':'#3f3c50')
    for(let j=0;j<=i;j++)rect(g,(j-i/2)*13-4,-226,8,8,colors[i])
    if(has(q.seals,i))star(g,0,-243,12,colors[i]);else trace(g,[[-10,-251],[0,-261],[10,-251]],"#ffedbb",4)
    const show=flash?.type==='seal'&&flash.i+1===i
    if(!game.open(k)&&game.state.head!==k||show){
     g.save();g.translate(0,-240);g.rotate(-i*Math.PI/2)
     shutter(g,0,0,80,colors[i],show?flash.u:0);g.restore()
    }
    g.restore()
   }
  }
  if(r===D.core){
   for(let i=0;i<4;i++){
    g.save();g.translate(280,280);g.rotate(i*Math.PI/2)
    rect(g,-119,-119,238,5,'#868297')
    rect(g,-198,-197,396,4,'#837558')
    trace(g,[[0,0],[0,-220]],'#332c3a',9)
    trace(g,[[0,0],[0,-220]],'#cead7d',3)
    g.restore()
   }
   if(q.chests===15)star(g,280,280,30+4*Math.sin(t*.005))
   else for(let i=0;i<4;i++){g.save();g.translate(280,280);g.rotate(i*Math.PI/2);rect(g,-19,-19,17,17,has(q.chests,i)?colors[i]:dark);g.restore()}
  }
  if(r.cross&&q.started){
   const z=r.zone,mask=(q.traces>>(z*4))&15,ink=colors[z]
   if(r.court!=null){
    for(const p of r.ports){
     const [dx,dy]=[p.dx,p.dy]
     trace(g,[[280,280],[280+dx*240,280+dy*240]],'#28192b',11)
     trace(g,[[280,280],[280+dx*240,280+dy*240]],mask===15?gold:'#875c47',3)
    }
    if(r.court===4){
     for(let j=1;j<4;j++)jewel(g,280+(j-2)*44,280,ink,has(mask,j),1.3)
     if(mask===15&&!has(q.seals,z))star(g,280,280,30+4*Math.sin(t*.006))
    }else jewel(g,280,280,ink,true,.78)
   }else if(!r.walk){
    for(const p of r.ports){
     const {dx,dy}=p
     for(let i=0;i<4;i++)rect(g,276+dx*(45+i*42),276+dy*(45+i*42),8,8,r.spoke?ink:'#b98458')
    }
    jewel(g,280,280,ink,r.spoke,1.3)
   }
  }
  if(r.court!=null){
   const bits=q.traces>>(r.zone*4)&15
   const district=D.districts[r.zone]
   const index=[1,2,3].find(i=>!(bits&(1<<i)))
   const target=has(q.seals,r.zone)?district.exit:index?district.groups[index].from:district.ring[4].entry
   const a=SnakeEngine.point(target),vx=a.x-r.x-3,vy=a.y-r.y-3
   const dx=Math.abs(vx)>3?Math.sign(vx):0,dy=dx?0:Math.sign(vy)
   if(dx||dy){
    g.save();g.translate(280,280);g.rotate(Math.atan2(dy,dx))
    for(let j=0;j<4;j++){
     const u=((t*.00064+j*.25)%1)
     g.globalAlpha=Math.sin(u*Math.PI)*.88;rect(g,68+126*u,-4,7,8,gold)
    }
    g.restore()
   }
  }
  for(const p of r.ports){
   const k=SnakeEngine.K(p.x,p.y),lock=D.locks[k]
   if(D.wingDoors[k]!=null&&!game.open(k)){
    shutter(g,(p.x-r.x)*80+40,(p.y-r.y)*80+40,80,colors[D.wingDoors[k]])
    continue
   }
   if(!lock)continue
   const x=(p.x-r.x)*80,y=(p.y-r.y)*80
   if(game.state.head!==k&&!game.open(k))drawDoor(g,x,y,80,'',0)
   if(lock.mode==='home'){
    jewel(g,x+40,y+40,gold,has(q.seals,lock.z),1.3)
    if(has(q.seals,lock.z))star(g,x+40,y+40,13)
    continue
   }
   if(lock.island!=null)continue
   if(lock.mode==='after'){
    if(q.normal)for(let i=0;i<7;i++)rect(g,x+15+7*i,y+60,6,5,'hsl('+i*49+',90%,67%)')
    continue
   }
   const lit=has(q.traces,lock.bit)
   jewel(g,x+40,y+40,colors[r.zone],lit,1.17)
   for(let j=0;j<=(lock.bit%4);j++)rect(g,x+37+(j-(lock.bit%4)/2)*9,y+62,6,4,lit?gold:colors[r.zone])
  }
  if(q.normal)for(const s of r.rifts||[]){
   const p=SnakeEngine.point(s.portal),x=(p.x-r.x)*80,y=(p.y-r.y)*80
   if(!has(q.gems,s.star))rainbow(g,x,y,80,t);else star(g,x+40,y+40,10)
  }
  if(r.gate){
   const p=SnakeEngine.point(r.gate),x=(p.x-r.x)*80,y=(p.y-r.y)*80
   if(!game.open(r.gate))drawDoor(g,x,y,80,'',0)
   if(r.dock===1){
    jewel(g,x+40,y+40,colors[r.zone],has(q.feeds,r.zone),1.5)
   }
  }
  for(const p of r.ports){
   let k=SnakeEngine.K(p.x,p.y),v=D.docks[k]
   if(!v)continue
   const x=(p.x-r.x)*80,y=(p.y-r.y)*80,j=game.linked(k),i=j?D.docks[j].z:v.z
   if(!j)drawDoor(g,x,y,80,'',0)
   rect(g,x+13,y+13,54,6,colors[i]||gold)
   if(j&&D.docks[j].group===1)chest(g,x+40,y+41,40)
  }
  if(r.trial||r.secret){
   rainbow(g,-1,(r.trial?8:3)*80,80,t)
   if(r.trial){
    const ink=game.connection(r.bridge)?'#8dffcb':'#bc8649'
    rect(g,48,48,864,395,dark);rect(g,53,53,854,385,ink);rect(g,57,57,846,377,'#201d32')
    for(let y=80;y<425;y+=30)for(let x=77;x<890;x+=30)rect(g,x,y,4,4,'#443751')
    relayMap(g,D,game,r,65,65,830,358)
   }
  }
  if(r.atlas&&D.atlases[r.atlas].anchor&&r.module===0){
   const a=SnakeEngine.point(D.atlases[r.atlas].anchor)
   const x=(a.x-r.x)*80+40,y=(a.y-r.y)*80+40
   rect(g,x-31,y-31,62,62,dark);rect(g,x-28,y-28,56,56,'#ffde91');rect(g,x-25,y-25,50,50,'#332a3d')
   star(g,x,y,16)
   for(const p of r.ports)if(p.dynamic)rect(g,x+p.dx*29-5,y+p.dy*29-5,10,10,'#fff3bc')
  }
  if(D.runes[r.end]!=null){
   const p=SnakeEngine.point(r.end)
   jewel(g,(p.x-r.x)*80+40,(p.y-r.y)*80+17,colors[r.zone],game.open(r.end),.72)
  }
  if(r.end&&D.terms[r.end]){
   const p=SnakeEngine.point(r.end),x=(p.x-r.x)*80,y=(p.y-r.y)*80,type=D.terms[r.end].type
   if(type==='chest')chest(g,x+40,y+40,75,has(q.chests,r.zone)?1:0)
   else if(type==='gem')medal(g,x+40,y+40,68)
   else if(type==='trial')rainbow(g,x,y,80,t)
   else star(g,x+40,y+40,20,colors[r.zone])
  }
  g.restore()
 }
 function fold(g,w,h,m,age,rooms){
  rect(g,0,0,w,h,'#110f21')
  const F=smooth((age-450)/1250),u=Math.min(w,h)/9.1*(.32+.68*smooth((age-600)/1040))
  g.save();g.translate(w/2,h/2)
  if(age<1360)g.translate(6*Math.sin(age*.089)*(1-F),5*Math.cos(age*.063)*(1-F))
  for(let row=-13;row<=13;row++)for(let col=-13;col<=13;col++){
   const k=(row+4)*9+col+4,cell=Voyage.board[row+4]?.[col+4]
   const keep=cell==='.'||cell==='#'
   const n=(row*17+col*65+900)%23/23
   const drop=keep?0:clamp((age-280-n*560)/770)
   const cellRoom=rooms[col+','+row],r=cellRoom?.act==='Z'||cellRoom?.name==='seal'?cellRoom:null
   if((!r||drop>=1||F>=1)&&!keep)continue
   const x=col*u*(1+.13*F),y=row*u*(1+.13*F)
   g.save();g.translate(x,y+h*drop**2);g.rotate(drop*(n-.5)*3)
   if(r&&F<1){
    g.globalAlpha=(1-F)*(1-drop)
    rect(g,-u*.45,-u*.45,u*.9,u*.9,colors[r.zone]||gold)
    for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(r.mask?.[i+7*j])rect(g,(i-3.5)*u*.125,(j-3.5)*u*.125,u*.13,u*.13,'#2b233c')
    if(drop>0)for(let i=0;i<9;i++)rect(g,u*(n-.5)*i*drop,u*(i%3-1)*drop*2,u*.11,u*.12,colors[r.zone]||gold)
   }
   if(keep){
    g.globalAlpha=F
    rect(g,-u*.53,-u*.53,u*1.06,u*1.06,'#55546c')
    rect(g,-u*.5,-u*.5,u,u,'#343249')
    if(r){
     for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(r.mask[i+7*j])rect(g,(i-3.5)*u*.136,(j-3.5)*u*.136,u*.139,u*.139,'#45445e')
     rect(g,-u*.46,-u*.49,u*.92,u*.036,colors[r.zone]||gold)
    }
    if(cell==='#')rect(g,-u*.51,-u*.51,u*1.02,u*.09,'#746885')
    if(Voyage.goals.includes(k)){
     g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(-u*.34,-u*.34,u*.68,u*.68)
    }
    if(k===Voyage.finish)star(g,0,0,u*.32,Voyage.goals.every(l=>m.boxes.includes(l))?gold:'#a9a3aa')
    if(m.boxes.includes(k)){
     g.save();g.scale(u/80,u/80);drawBox(g,-40,-40,80,Voyage.goals.includes(k)?'green':'red')
     rect(g,-29,-7,58,5,'#92392e');rect(g,-5,-28,5,22,'#92392e')
     if(Voyage.goals.includes(k))star(g,0,0,14)
     g.restore()
    }
    if(m.p===k){g.save();g.scale(u/80,u/80);drawBox(g,-40,-40,80,'white',{eyes:true,facing:m.facing||'up'});g.restore()}
   }
   g.restore()
  }
  g.restore()
 }
 return {shutter,relayMap,portalMark,star,trace,chest,fixtures,island,fold,colors,clamp,smooth,rect}
})()
