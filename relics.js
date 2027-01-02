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
  rect(g,-11,-11,22,23,'#151324');rect(g,-8,-8,16,16,lit?c:'#494052')
  rect(g,-7,-7,lit?10:4,3,lit?'#fff4c7':c)
  if(!lit)rect(g,-3,-3,6,6,dark)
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

 // Steel bow, cast brass body and four sliding dogs. All coordinates are
 // measured from the one impassable square of the central room.
 function seal(g,q,t,flash){
  const struck=flash?.type==='seal',ms=struck?flash.ms-2660:9999
  const mask=struck&&ms<0?q.seals&~(1<<flash.i):q.seals
  const open=mask===15
  const ink='#130f20',brass='#e79539',sand='#ffdb7d',shade='#9e482a'
  for(let i=0;i<4;i++){
   const lit=has(mask,i),col=colors[i]
   g.save();g.rotate(i*Math.PI/2)
   // The deliberately interrupted circuit fills from the corner inwards.
   const tx=[-32,0,-32,-24][i],ty=[0,-32,-24,-32][i]
   const wire=[[-160,-160],[-160,-120],[-96,-120],[-96,-48],[tx,-48],[tx,ty]]
   const sweep=struck&&flash.i===i?(ms+570)/480:1
   for(let j=0;j<5;j++){
    const a=wire[j],b=wire[j+1],p=clamp(sweep*5-j)
    const part=v=>[a,a.map((u,k)=>u+(b[k]-u)*v)]
    trace(g,[a,b],ink,9);trace(g,part(lit?1:.71),lit?col:'#927058',4)
    if(struck&&flash.i===i&&p>0&&ms<140){
     const line=part(p);trace(g,line,ms<0?col:sand,5)
     if(p<1)rect(g,line[1][0]-5,line[1][1]-5,10,10,'#fff9d9')
    }
   }
   if(open&&!has(q.links,i))rainbow(g,-200,-200,80,t)
   else{
    jewel(g,-160,-160,col,lit,1.9)
    if(!lit)for(let j=0;j<=i;j++)rect(g,-163+9*(j-i/2),-129,6,5,col)
   }
   g.restore()
  }
  if(open&&ms>590){star(g,0,0,21);return}
  const drop=open?Math.floor(31*smooth((ms-145)/400)):0
  g.save();g.translate(0,drop)
  if(open)g.globalAlpha*=1-smooth((ms-240)/340)
  const draw=(x,y,w,h,c)=>rect(g,x*4,y*4,w*4,h*4,c)
  const bow=open?Math.floor(6*smooth((ms-48)/165)):0
  g.save();g.translate(0,-4*bow)
  // Flat facets, no vector outline. The left foot stays in its socket.
  draw(-7,-10,14,12,ink);draw(-5,-12,10,2,ink)
  draw(-6,-9,12,7,'#7b8092');draw(-4,-11,8,2,'#b9c2c8')
  draw(-5,-10,10,2,'#e7e6d5');draw(-6,-8,2,6,'#b9c2c8')
  draw(4,-9,1,6,'#c5c6c2');draw(-4,-8,8,7,ink)
  draw(-3,-7,6,6,'#353041')
  if(bow){draw(3,-3,4,4,ink);draw(4,-3,2,3,'#a4aabb');draw(-7,-3,4,9,ink);draw(-6,-3,2,9,'#bec5ca')}
  g.restore()
  draw(-11,-3,22,13,ink);draw(-10,-4,20,15,ink)
  draw(-10,-2,20,11,shade);draw(-9,-3,18,13,shade)
  draw(-9,-3,18,11,brass);draw(-8,-3,16,2,sand)
  draw(-7,-3,5,1,'#fffae0');draw(-9,-1,1,7,sand);draw(8,-1,1,9,'#c4682e')
  // The square keyway has the same bent profile as a cut tail.
  draw(-3,0,6,6,sand);draw(-3,-1,6,6,ink);draw(-1,4,2,3,ink);draw(-1,6,4,2,ink)
  draw(-2,0,4,2,'#493344');draw(-2,0,1,1,'#ebc170');draw(1,0,1,1,'#ebc170')
  for(let i=0;i<4;i++){
   const side=i===0||i===3?-1:1,y=i<2?0:6
   g.save();g.scale(side,1)
   draw(5,y-2,6,5,ink);draw(6,y-1,4,3,'#59303a')
   if(!has(mask,i)){
    if(struck&&i===flash.i&&ms>-195)g.translate(-4*Math.floor(1.9*smooth((ms+195)/180)),0)
    draw(6,y-2,6,5,ink);draw(6,y-1,5,3,colors[i]);draw(7,y-1,3,1,sand)
    if(struck&&i===flash.i&&ms>-90)draw(6,y-1,5,3,'#fff4d5')
   }
   g.restore()
  }
  g.restore()
 }
 function dog(g,i,dt){
  // The ejected piece is exactly the silhouette and enamel of the missing pin.
  const dir=i===0||i===3?-1:1,fall=Math.max(0,dt-.065)
  g.save();g.translate(dir*(32+fall*162),(i<2?0:24)-fall*104+fall*fall*393)
  g.rotate(dir*Math.floor(fall*13)*Math.PI/8);g.globalAlpha*=1-smooth((fall-.37)/.34)
  rect(g,-12,-10,24,20,dark);rect(g,-10,-6,20,12,colors[i]);rect(g,-6,-6,12,4,'#ffdb7d');g.restore()
 }
 function portalMark(g,x,y,r,t){
  g.save();g.translate(x,y);g.scale(r/27,r/27)
  rainbow(g,-40,-40,80,t);g.restore()
 }

 function chest(g,x,y,s,f=0){
  g.save();g.translate(x,y);g.scale(s/20,s/20)
  const ink='#140f1f',edge='#ffda76',iron='#af5530',red='#bc4331',rim='#f47a39'
  const block=(x,y,w,h,col)=>rect(g,x,y,w,h,col)
  if(s<26){block(-9,-6,18,13,ink);block(-8,-5,16,4,edge);block(-8,0,16,6,rim);block(-2,-2,4,5,edge);g.restore();return}
  const rise=Math.round(smooth((f-.15)/.55)*6)
  const top=-7-rise+(f>.65&&f<.86?-1:0)
  block(-9,6,18,3,ink)
  // Lid rotates back around a fixed hinge. Its lining replaces the wood.
  block(-9,top,18,8-top,ink);block(-7,top-1,14,2,ink)
  block(-8,top+1,16,7,red);block(-7,top,14,2,rim)
  for(let x of [-7,5]){block(x,top+1,2,6,edge);block(x,top+4,2,3,iron)}
  if(rise){
   block(-8,top+3,16,-top-2,iron);block(-7,top+4,14,-top-3,'#421e31')
   block(-6,top+5,12,1,'#23162a');block(-8,-2,16,4,ink)
   if(f<.95){block(-7,-3,14,4,edge);block(-6,-3,12,2,'#fffbd9')}
  }
  block(-8,1,16,6,red);block(-8,1,16,1,rim);block(-8,6,16,1,'#7f2c2b')
  for(let x of [-7,5]){block(x,1,2,6,iron);block(x,1,2,4,edge)}
  block(-8,0,16,1,iron)
  if(!rise)block(-8,-2,16,1,edge)
  const latch=Math.round(smooth(f/.23)*3)
  block(-3,-3-latch-rise,6,7,ink);block(-2,-2-latch-rise,4,5,edge)
  block(-1,-1-latch-rise,2,2,ink);block(0,0-latch-rise,1,2,ink)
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
   if(v.group)rect(g,15,-6,8,12,lit?'#afffcc':gold)
   else if(lit)rect(g,18,-4,5,8,'#afffcc')
   g.restore()
  }
  rect(g,-8,-8,16,16,colors[i]);if(has(q.chests&q.feeds,i))star(g,0,0,10)
  g.restore()
 }
 function rail(g,r,D,game,t){
  const route=game.bearing(r),p=route?.port
  if(!p)return
  const color=route.home?'#89d7c8':'#eab76e'
  const vx=p.x-r.x-3,vy=p.y-r.y-3
  // Use inset stones on the last two squares of a path, never on puzzle cells.
  g.save();g.translate(280,280);g.rotate(Math.atan2(vy,vx))
  const f=(t%1840)/1840
  for(let i=0;i<6;i++){
   const x=74+24*i
   for(const sign of [-1,1]){
    rect(g,x,sign*22-3,13,5,'#151525')
    rect(g,x+1,sign*22-3,11,2,'#896a58')
    g.globalAlpha=.27+.73*Math.max(0,1-Math.abs(i-7*f+1)*.68)
    rect(g,x+1,sign*22-3,11,4,color);g.globalAlpha=1
   }
  }
  g.restore()
 }
 function switchback(g,x,y,kind,lit,col){
  g.save();g.translate(x,y)
  const c=lit?col:'#a38974'
  if(kind){
   rect(g,-13,-7,26,17,dark);rect(g,-10,-10,20,19,dark)
   rect(g,-9,-7,18,5,c);rect(g,-10,0,20,7,c);rect(g,-2,-3,4,6,'#fce1a1')
  }else{
   trace(g,[[-12,10],[-12,-11],[11,-11],[11,10]],dark,7)
   trace(g,[[-12,10],[-12,-11],[11,-11],[11,10]],c,3)
   star(g,0,0,9,c)
  }
  if(lit){rect(g,-6,13,12,2,col);rect(g,-3,15,6,2,col)}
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
    rect(g,-119,-119,238,3,'#65586b')
    for(let j=-2;j<=2;j++)rect(g,j*80-3,-121,6,7,'#a38460')
    rect(g,-199,-197,398,4,'#625267')
    const col=colors[i],x=-179,y=-173
    g.translate(x,y);g.rotate(-i*Math.PI/2)
    switchback(g,-17,0,0,has(q.feeds,i),col)
    switchback(g,17,0,1,has(q.chests,i),col)
    g.restore()
   }
   if(game.complete)star(g,280,280,30+4*Math.sin(t*.005))
   else for(let i=0;i<4;i++){g.save();g.translate(280,280);g.rotate(i*Math.PI/2);rect(g,-19,-19,17,17,has(q.chests&q.feeds,i)?colors[i]:dark);g.restore()}
  }
  if(!r.walk&&r!==D.core)rail(g,r,D,game,t)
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
  if(r.walk||r.dock!=null){
   const gallery=D.islands[r.zone].gallery,idx=gallery.indexOf(r)
   for(const p of r.ports){
    const k=SnakeEngine.K(p.x,p.y),v=D.seams[k]
    if(!v)continue
    const j=gallery.findIndex(u=>game.room(v)===u.id)
    if(j<0)continue
    const kind=Number(j>idx)
    g.save();g.translate(280,280);g.rotate(Math.atan2(p.dy,p.dx))
    const left=r.walk?0:39
    rect(g,left,-4,201-left,8,'#272031')
    rect(g,left,-1,201-left,2,'#8e6950')
    if(q.normal)rect(g,195,-1,6,3,'#dabe75')
    else{
     const steps=Math.min(5,kind?5-idx:idx-1)
     for(let d=0;d<steps;d++)rect(g,128-d*14,-4,4,8,'#ac875f')
     g.translate(174,0);g.rotate(-Math.atan2(p.dy,p.dx))
     switchback(g,0,0,kind,has(kind?q.chests:q.feeds,r.zone),colors[r.zone])
    }
    g.restore()
   }
   if(r.walk)rail(g,r,D,game,t)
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
   const done=has(r.dock?q.chests:q.feeds,r.zone)
   switchback(g,x+40-(p.x-r.x-3)*19,y+40-(p.y-r.y-3)*19,r.dock,done,colors[r.zone])
  }
  for(const p of r.ports){
   let k=SnakeEngine.K(p.x,p.y),v=D.docks[k]
   if(!v)continue
   const x=(p.x-r.x)*80,y=(p.y-r.y)*80,j=game.linked(k),i=j?D.docks[j].z:v.z
   if(!j)drawDoor(g,x,y,80,'',0)
   rect(g,x+13,y+13,54,6,colors[i]||gold)
   if(j&&D.docks[j].z>=0){
    const {group,z}=D.docks[j]
    switchback(g,x+40,y+40,group,has(group?q.chests:q.feeds,z),colors[z])
   }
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
   if(type==='chest'){if(flash?.type!=='chest')chest(g,x+40,y+40,75,has(q.chests,r.zone)?1:0)}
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
  for(const at of [268,765]){
   const frame=Math.floor((age-at)/32)
   if(frame>=0&&frame<5)g.translate([0,-2,1,0,0][frame],[7,-3,2,1,-1][frame])
  }
  for(let row=-13;row<=13;row++)for(let col=-13;col<=13;col++){
   const k=(row+4)*9+col+4,cell=Voyage.board[row+4]?.[col+4]
   const keep=cell==='.'||cell==='#'
   const n=clamp((13-Math.max(Math.abs(row),Math.abs(col)))/10)
   const drop=keep?0:clamp((age-280-n*560)/770)
   const cellRoom=rooms[col+','+row],r=cellRoom?.act==='Z'||cellRoom?.name==='seal'?cellRoom:null
   if((!r||drop>=1||F>=1)&&!keep)continue
   const x=col*u*(1+.13*F),y=row*u*(1+.13*F)
   g.save();g.translate(x,y+h*drop**2);g.rotate(drop*(col<0?-1:1)*(.3+n))
   if(r&&F<1){
    g.globalAlpha=(1-F)*(1-drop)
    rect(g,-u*.45,-u*.45,u*.9,u*.9,colors[r.zone]||gold)
    for(let j=0;j<7;j++)for(let i=0;i<7;i++)if(r.mask?.[i+7*j])rect(g,(i-3.5)*u*.125,(j-3.5)*u*.125,u*.13,u*.13,'#2b233c')
    if(drop>0)for(let i=0;i<3;i++)rect(g,u*(i-1)*drop*.8,u*(i%3-1)*drop*2,u*.11,u*.12,colors[r.zone]||gold)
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
 return {dog,shutter,relayMap,portalMark,star,trace,chest,fixtures,island,fold,colors,clamp,smooth,rect}
})()
