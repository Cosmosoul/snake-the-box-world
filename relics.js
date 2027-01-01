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
 function seal(g,q,t){
  const open=q.seals===15
  for(let i=0;i<4;i++){
   g.save();g.rotate(i*Math.PI/2)
   const lit=has(q.seals,i),path=[[-32,-32],[-88,-32],[-88,-123],[-160,-123],[-160,-151]]
   for(let j=1;j<=4;j++){
    let [x,y]=path[j],[u,v]=path[j-1]
    const end=lit?[x,y]:[x+(u-x)*.28,y+(v-y)*.28]
    trace(g,[[u,v],end],dark,9);trace(g,[[u,v],end],lit?colors[i]:'#83645b',4)
    if(!lit)rect(g,end[0]-3,end[1]-3,6,6,colors[i])
   }
   if(open&&!has(q.links,i))rainbow(g,-200,-200,80,t)
   else if(lit)star(g,-160,-160,15,colors[i])
   else{
    rect(g,-178,-178,36,36,dark);rect(g,-173,-173,26,26,colors[i]);rect(g,-169,-169,18,18,'#271e32')
    for(let j=0;j<=i;j++)rect(g,-162+(j-i/2)*7,-164,4,8,gold)
   }
   g.restore()
  }
  if(open){star(g,0,0,29+Math.sin(t*.003)*3);return}
  for(const [w,col] of [[20,dark],[11,'#916142'],[6,'#ffe4a2']])trace(g,[[-22,-16],[-22,-41],[-14,-50],[14,-50],[22,-41],[22,-16]],col,w)
  rect(g,-46,-25,92,70,dark);rect(g,-40,-20,80,60,'#ab7138')
  for(let i=0;i<4;i++){
   const x=[-37,2,2,-37][i],y=i<2?-17:12,lit=has(q.seals,i)
   rect(g,x,y,35,25,lit?colors[i]:'#503435')
   rect(g,x,y,35,4,lit?'#fff4b0':colors[i])
   rect(g,x+4,y+8,5,5,colors[i])
  }
  rect(g,-11,-4,22,17,dark);rect(g,-6,8,12,16,dark)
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
   if(v.group)rect(g,15,-6,8,12,gold)
   else if(lit)rect(g,18,-4,5,8,'#afffcc')
   g.restore()
  }
  rect(g,-8,-8,16,16,colors[i]);if(has(q.chests,i))star(g,0,0,10)
  g.restore()
 }
 function fixtures(g,r,D,game,t){
  const q=game.q
  g.save();g.translate(r.x*80,r.y*80)
  if(r===D.seal){
   g.save();g.translate(280,280);seal(g,q,t);g.restore()
   for(const [k,i] of Object.entries(D.entrances)){
    const p=SnakeEngine.point(k)
    g.save();g.translate(280,280);g.rotate(i*Math.PI/2)
    rect(g,-40,-278,80,76,dark);rect(g,-37,-275,74,70,has(q.seals,i)?'#392936':'#3f3c50')
    for(let j=0;j<=i;j++)rect(g,(j-i/2)*13-4,-226,8,8,colors[i])
    if(has(q.seals,i))star(g,0,-243,12,colors[i]);else trace(g,[[-10,-251],[0,-261],[10,-251]],"#ffedbb",4)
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
  if(r.dock===0&&q.normal)for(const s of D.secrets)if(s.zone===r.zone){
   const p=SnakeEngine.point(s.portal),x=(p.x-r.x)*80,y=(p.y-r.y)*80
   if(!has(q.gems,s.star))rainbow(g,x,y,80,t);else star(g,x+40,y+40,10)
  }
  if(r.gate){
   const p=SnakeEngine.point(r.gate),x=(p.x-r.x)*80,y=(p.y-r.y)*80
   if(!game.open(r.gate))drawDoor(g,x,y,80,'',0)
   if(r.dock===1){
    for(let j=0;j<2;j++){
     const i=(r.zone+j)%4
     rect(g,x+15+j*30,y+13,20,18,colors[i])
     if(!has(q.feeds,i))rect(g,x+19+j*30,y+17,12,10,dark)
    }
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
    const lit=game.aligned(D.terrain[r.bridge])
    const ink=lit?'#8dffcb':'#bc8649'
    trace(g,[[442,237],[492,237],[492,512],[561,512]],dark,9)
    trace(g,[[442,237],[492,237],[492,512],[561,512]],ink,3)
    rect(g,48,48,397,388,dark);rect(g,54,54,385,376,ink)
    rect(g,57,57,379,370,'#201d32')
    for(let y=90;y<416;y+=30)for(let x=77;x<430;x+=30)rect(g,x,y,4,4,'#443751')
    for(const x of [65,419])for(const y of [65,410])rect(g,x,y,9,9,ink)
    for(let j=0;j<4;j++)rect(g,563+j*80,512,74,4,lit?'#8dffcb':'#994f52')
    const pieces=Object.entries(game.state.objects).filter(([,o])=>o.world?.group===r.name)
    if(pieces.length===2){
     const a=pieces.sort((a,b)=>a[1].world.index-b[1].world.index).map(([k])=>SnakeEngine.point(k))
     const dx=a[1].x-a[0].x,dy=a[1].y-a[0].y
     for(let i=0;i<2;i++){
      const x=246+(i-.5)*dx*61,y=240+(i-.5)*dy*61
      rect(g,x-27,y-27,54,54,dark);rect(g,x-23,y-23,46,46,i?'#5a9ae0':'#ecebe3')
      rect(g,x-17,y-17,34,34,'#302538');rect(g,x-5,y+(i?16:-22),10,7,lit?'#8dffcb':gold)
     }
    }
   }
  }
  if(r.end&&D.terms[r.end]){
   const p=SnakeEngine.point(r.end),x=(p.x-r.x)*80,y=(p.y-r.y)*80,type=D.terms[r.end].type
   if(type==='chest')chest(g,x+40,y+40,75)
   else if(type==='gem')medal(g,x+40,y+40,68)
   else if(type==='trial')rainbow(g,x,y,80,t)
   else star(g,x+40,y+40,20,colors[r.zone])
  }
  g.restore()
 }
 function fold(g,w,h,m,age,rooms){
  rect(g,0,0,w,h,'#110f21')
  const u=Math.min(w,h)/11.4,F=smooth((age-450)/1250)
  g.save();g.translate(w/2,h/2)
  if(age<1360)g.translate(6*Math.sin(age*.089)*(1-F),5*Math.cos(age*.063)*(1-F))
  for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){
   const k=(row+4)*9+col+4,cell=Voyage.board[row+4]?.[col+4]
   const keep=cell==='.'||cell==='#'
   const n=(row*17+col*65+900)%23/23
   const drop=keep?0:clamp((age-280-n*560)/770)
   const r=rooms[col+','+row]
   if(!r&&!keep)continue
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
    rect(g,-u*.55,-u*.55,u*1.1,u*1.1,cell==='#'?'#333151':'#585971')
    if(cell==='#')rect(g,-u*.51,-u*.51,u*1.02,u*.09,'#746885')
    if(Voyage.goals.includes(k)){
     g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(-u*.34,-u*.34,u*.68,u*.68)
    }
    if(k===Voyage.finish)star(g,0,0,u*.32,Voyage.goals.every(l=>m.boxes.includes(l))?gold:'#a9a3aa')
    if(m.boxes.includes(k)){
     g.save();g.scale(u/80,u/80);drawBox(g,-40,-40,80,'red')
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
 return {star,trace,chest,fixtures,island,fold,colors,clamp,smooth,rect}
})()
