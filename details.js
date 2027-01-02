// The medal is a piece of the lock. The square hole stays legible at HUD size.
function medal(g,x,y,d){
 const art=['.....kkkkkk.....','...kkwwwwwwkk...','..kwyyyyyyyyyk..','.kwyyooooooyyyk.','.kwyooyyyyoooyk.','kwyoyykkkkoyyyyk','kwyoykwwwwkoyyok','kwyoykwyywkoyyok','kyyoykwwwykoyook','kyyoyoikkiooyook','.kyyoooiiooyook.','.kooyyyyyyyoook.','..koooyyyooook..','..krkkkkkkkkrk..','.krrrk....krrrk.','.krkkr....rkkrk.','..k..........k..']
 const ink={k:'#1b1422',w:'#fff6cc',y:'#ffcd61',o:'#c27133',r:'#ce4439',i:'#4e2733'}
 const u=d/21
 g.save();g.translate(x-u*8,y-u*9)
 for(const [j,row] of art.entries())for(let i=0;i<row.length;){
  const col=ink[row[i]],start=i++
  while(row[i]===row[start])i++
  if(col){g.fillStyle=col;g.fillRect(Math.round(start*u),Math.round(j*u),Math.round(i*u)-Math.round(start*u),Math.round((j+1)*u)-Math.round(j*u))}
 }
 g.restore()
}
// One stencil ink for all five floor markings. The dark lip sits inside the stone.
const stencils={
 start:['1000000','1110000','1111100','1111111','1111100','1110000','1000000'],
 howto:['0111110','1100011','0000011','0001110','0011000','0000000','0011000'],
 settings:['00001110000','01101110110','01111111110','00110001100','11100000111','11100000111','11100000111','00110001100','01111111110','01101110110','00001110000'],
 load:['1111110','1100101','1100101','1111111','1000001','1011101','1111111'],
 quit:['11111110000','11000110000','11000001000','11000001100','11011111110','11011111111','11011111110','11000001100','11000001000','11000110000','11111110000']
};
function menuTile(g,x,y,s,kind,available){
 const rows=stencils[kind],u=35/rows.length;
 g.save();g.translate(x+s/2-17.5,y+s/2-17.5);
 for(const [shift,ink] of [[-2,'#171b27'],[0,kind==='load'&&!available?'#a59f97':'#ebdbb7']]){
  g.fillStyle=ink;
  rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='1')g.fillRect(i*u,j*u+shift,u+.24,u+.24)})
 }
 g.restore()
}
function glowPad(g,x,y,s,t,returning=false){
 const color=returning?'#ffcd7f':'#89edce'
 g.save();g.translate(x+s/2,y+s/2)
 g.fillStyle='#24675e';g.globalAlpha=.46;g.fillRect(-33,-33,66,66)
 g.globalAlpha=1;g.fillStyle=color
 for(let i=0;i<4;i++){
  g.fillRect(-33,-33,19,4);g.fillRect(-33,-29,4,15);g.rotate(Math.PI/2)
 }
 for(const [j,row] of stencils.load.entries())for(let i=0;i<7;i++)if(row[i]==='1')g.fillRect(i*4-14,j*4-14,4,4)
 g.restore()
}
function rainbow(g,x,y,s,t){
 const cols=['#ff6d76','#ff9a4d','#ffe075','#9ce685','#4cd7c4','#7d9dff','#b881f6','#ef82ce']
 const n=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.floor(t/175)%8
 g.save();g.translate(x+s/2,y+s/2)
 g.fillStyle='#100f20';g.fillRect(-28,-32,56,64);g.fillRect(-32,-28,64,56)
 for(let j=0;j<4;j++){
  g.fillStyle=cols[(n+j*2)%8];g.fillRect(-24,-30,24,5)
  g.fillStyle=cols[(n+j*2+1)%8];g.fillRect(0,-30,24,5);g.fillRect(23,-26,4,4)
  g.rotate(Math.PI/2)
 }
 g.fillStyle='#ffe7ac';g.fillRect(-5,-5,10,10);g.restore()
}
const atlasInk=['#fff2d3','#ffa75d','#6ecbff','#c18af5'];
// The stamp and the navigation inset read the same persistent room.
function roomStamp(g,game,D,r,x,y,s){
 const a=s/r.size;
 g.save();g.translate(x,y);g.scale(a,a);
 g.fillStyle='#191220';g.fillRect(0,0,r.size,r.size);
 for(let j=0;j<r.size;j++)for(let i=0;i<r.size;i++){
  const k=(r.x+i)+','+(r.y+j),t=D.terrain[k],o=game.state.objects[k];
  if(!game.floor.has(k)||t?.t==='crumble'&&game.state.cracks[k]<=0)continue;
  g.fillStyle='#62617a';g.fillRect(i,j,1.02,1.02);
  if(t?.t==='target'){
   g.strokeStyle=COLOR_HEX[t.color];g.lineWidth=.22;g.strokeRect(i+.1,j+.1,.8,.8)
  }
  if(o&&!o.world){g.fillStyle=COLOR_HEX[o.color]||'#efce74';g.fillRect(i+.11,j+.11,.78,.78)}
  if(t?.t==='door'){g.fillStyle=game.open(k)?'#90f6b4':'#f19343';g.fillRect(i,j,1,1)}
  const sh=game.state.shadows[D.id(r.x,r.y)];
  if(sh&&!sh.dead&&!game.state.post&&sh.head===k){g.fillStyle='#ce86ff';g.fillRect(i,j,1,1)}
  if(t?.t==='target'&&game.match(k)){g.strokeStyle='#fff3ac';g.lineWidth=.21;g.strokeRect(i,j,1,1)}
  if(D.mouths[k]){
   g.fillStyle=game.connection(k)?'#8ffbd0':atlasInk[r.module];g.fillRect(i,j,1,1);
   if(!game.connection(k)){g.fillStyle='#201724';g.fillRect(i+.18,j+.18,.64,.64)}
  }
  if(k===game.state.head){g.fillStyle='#ff4550';g.fillRect(i-.24,j-.24,1.48,1.48);g.fillStyle='#fff';g.fillRect(i+.1,j+.1,.8,.8)}
 }
 g.restore()
}
function miniWorld(g,x,y,s,o,t,game,D){
 const r=D.rooms[o.world.room],col=COLOR_HEX[o.color]
 drawBox(g,x,y,s,o.color)
 g.save();g.translate(x+40,y+40)
 g.fillStyle='#1a1226';g.fillRect(-32,-32,64,64)
 g.fillStyle=col;g.fillRect(-30,-30,60,60)
 roomStamp(g,game,D,r,-25,-25,50)
 for(const p of r.ports){
  const k=p.x+','+p.y
  if(!D.mouths[k])continue
  g.save();g.rotate(Math.atan2(p.dy,p.dx))
  g.fillStyle='#191126';g.fillRect(19,-10,16,20)
  g.fillStyle=game.connection(k)?'#81ffcd':'#ffda8b'
  g.fillRect(20,-6,14,12);g.restore()
 }
 g.restore()
}
// One optical pass covers the board, text and interactive overlays together.
function crtPass(canvas,screen,ui){
 const gl=screen.getContext('webgl',{alpha:false,antialias:false});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){gl_Position=vec4(p,0.,1.);uv=p*vec2(1.,-1.);}'],[gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 uv;
 uniform sampler2D pic,overlay;
 uniform float uiBend, clock, scan, pitch;
 uniform vec2 pixel;
 uniform float bend;
 void main(){
  // Inverse barrel projection. Cross-axis curvature bows a straight wall
  // while maintaining the spacing of all the tiles near the centre.
  vec2 q=uv*(1.0+bend*(.18*uv.yx*uv.yx+.045*uv*uv-.052));
  vec2 p=.5+.5*q;
  float frame=floor(clock/17.);
  float pulse=mod(clock,17.)-9.8;
  float band=.18+.64*fract(sin(frame*29.75+3.1)*827.71);
  float jump=(1.-smoothstep(.025,.11,abs(pulse)))*(1.-smoothstep(.03,.125,abs(p.y-band)));
  jump*=sin(clock*120.+floor(p.y*100.)*.18);
  vec2 drift=(vec2(.39+2.5*jump,0.)+q*.69)*pixel;
  p.x+=jump*pixel.x*.65;
  vec3 original=texture2D(pic,p).rgb;
  vec3 rgb=vec3(texture2D(pic,p+drift).r,original.g,texture2D(pic,p-drift).b);
  vec2 offset=pixel*2.35;
  vec3 halo=texture2D(pic,p+offset).rgb+texture2D(pic,p-offset).rgb+
    texture2D(pic,p+vec2(-offset.x,offset.y)).rgb+texture2D(pic,p+vec2(offset.x,-offset.y)).rgb;
  halo*=.25;
  // A fine beam at output resolution and a faint, curved lower-frequency raster.
  float line=cos(gl_FragCoord.y*6.2831853/pitch+.19*sin(clock*1.9));
  float sweep=fract(p.y+.087*clock);
  float beam=1.-smoothstep(.0,.085,abs(sweep-.5));
  float raster=cos(p.y*1.12/pixel.y-clock*.84);
  vec3 grille=cos(gl_FragCoord.x*2.0943951+vec3(0.,2.0943951,4.1887902));
  vec3 energy=mix(original,rgb,.65)*1.08+halo*halo*.14+halo*.038;
  float grain=1.-.44*smoothstep(.45,.88,dot(original,vec3(.27,.62,.11)));
  energy*=vec3(.965+.021*beam)+grain*grille*.029;
  float radius=dot(q,q);
  // The shoulder of the glass darkens before the edge of the video signal.
  vec2 axis=abs(q);
  float glass=pow(pow(axis.x,5.)+pow(axis.y,5.),.2);
  float shade=1.-.54*smoothstep(.77,1.13,glass);
  float fade=1.-smoothstep(.91,1.035,max(axis.x,axis.y));
  float soft=1.-smoothstep(.93,1.20,glass);
  vec3 sheen=vec3(.038,.032,.061)*smoothstep(.69,1.,glass)*soft;
  vec3 base=(energy*(1.-.084*radius)*shade+vec3(.009,.007,.018))*fade+sheen;
  // Keep the glass raster, but soften the projection and fringing on text.
  vec2 h=uv*(1.0+uiBend*(.18*uv.yx*uv.yx+.045*uv*uv-.052));
  vec4 ink=texture2D(overlay,.5+.5*h);
  float light=(1.-.11*smoothstep(.8,1.06,max(abs(h.x),abs(h.y))));
  // Scan the final projected image once, in physical display pixels.
  vec3 composite=mix(base,ink.rgb*light,ink.a);
  float amount=scan*mix(grain,.53,ink.a);
  composite*=1.+amount*(.24*line+.038*raster-.055);
  gl_FragColor=vec4(composite,1.);
 }`]]){
  const f=gl.createShader(type);gl.shaderSource(f,src);gl.compileShader(f);gl.attachShader(program,f)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(program,'p');gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);
 const uiBend=gl.getUniformLocation(program,'uiBend');
 for(let i=0;i<2;i++){
 gl.activeTexture(gl.TEXTURE0+i);
 gl.uniform1i(gl.getUniformLocation(program,i?'overlay':'pic'),i);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 }
 const timer=gl.getUniformLocation(program,'clock'),still=matchMedia('(prefers-reduced-motion: reduce)');
 const texel=gl.getUniformLocation(program,'pixel'),bend=gl.getUniformLocation(program,'bend');
 const scan=gl.getUniformLocation(program,'scan'),pitch=gl.getUniformLocation(program,'pitch');
 return (amount,curve,lines=.62)=>{
  if(gl.isContextLost()){screen.hidden=true;return}
  if(screen.width!==ui.width||screen.height!==ui.height){screen.width=ui.width;screen.height=ui.height;gl.viewport(0,0,ui.width,ui.height)}
  gl.uniform1f(scan,lines);gl.uniform1f(pitch,Math.max(3,Math.round(2.6*screen.height/Math.max(1,innerHeight))));
  gl.uniform1f(timer,still.matches?0:(performance.now()/1000)%1020);gl.uniform1f(uiBend,curve);gl.activeTexture(gl.TEXTURE1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ui);gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(texel,1/canvas.width,1/canvas.height);gl.uniform1f(bend,amount);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.drawArrays(gl.TRIANGLES,0,3)
 }
}

// The Voronoi labels come from the original brick painter. Each sprite
// contains exactly the pixels that touched before the tile collapsed.
function shardsOf(x,y,s){
 const source=getCrumbleTex(s,((x*73+y*131)&255)+1);
 if(source.shards)return source.shards;
 const pixels=source.getContext('2d').getImageData(0,0,s,s).data;
 const labels=source.pieces,parts=new Map();
 for(let i=0;i<labels.length;i++){
  const label=labels[i],x=i%s,y=Math.floor(i/s);
  if(!parts.has(label))parts.set(label,{l:x,t:y,r:x,b:y,sx:0,sy:0,n:0});
  const p=parts.get(label);p.sx+=x;p.sy+=y;p.n++;
  p.l=Math.min(p.l,x);p.r=Math.max(p.r,x);p.t=Math.min(p.t,y);p.b=Math.max(p.b,y)
 }
 const out=[];
 for(const [label,p] of parts){
  const cv=document.createElement('canvas');cv.width=p.r-p.l+1;cv.height=p.b-p.t+1;
  const pen=cv.getContext('2d'),img=pen.createImageData(cv.width,cv.height);
  for(let y=p.t;y<=p.b;y++)for(let x=p.l;x<=p.r;x++){
   const i=x+s*y;if(labels[i]!==label)continue;
   img.data.set(pixels.subarray(i*4,i*4+4),((y-p.t)*cv.width+x-p.l)*4)
  }
  pen.putImageData(img,0,0);out.push({...p,x:p.sx/p.n,y:p.sy/p.n,cv,label})
 }
 return source.shards=out
}
function drawFalls(g,falls,now,r,s){
 for(const f of falls){
  if(f.room!==r)continue;
  const ms=now-f.time,half=s*.5,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  g.save();g.translate(f.x*s,f.y*s);g.beginPath();g.rect(0,0,s,s);g.clip();
  if(!reduced)for(const p of shardsOf(f.x,f.y,s)){
   const t=Math.min(1,Math.max(0,(ms-p.label%6*11)/365)),z=1-t*t;
   if(t>=1)continue;
   const d=(1+.42*Math.sin(t*Math.PI))*z;
   g.save();g.translate(half+(p.x-half)*d,half+(p.y-half)*d+s*(.73*t*t-.15*t));
   g.rotate(Math.sin(p.label*5.6)*t*1.65);g.scale(z,z*(1-.6*t));
   g.globalAlpha=1-t*t;g.drawImage(p.cv,p.l-p.x,p.t-p.y);g.restore()
  }
  if(f.victim){
   const t=Math.max(0,Math.min(1,(ms-48)/410)),z=reduced?1:1-.95*t*t;
   g.save();g.translate(half,half+(reduced?0:s*(.23*t*t-.09*Math.sin(Math.PI*t))));
   g.scale(z,z);if(!reduced)g.rotate(.38*t*t);
   g.globalAlpha=1-t*t;
   if(f.victim==='bottle')drawPaintBottle(g,-half,-half,s,f.color,0);
   else drawBox(g,-half,-half,s,f.color||'white',{eyes:f.victim==='head',facing:f.facing});
   g.restore()
  }
  g.restore()
 }
}

// Wall detail is kept off playable objects and pressure plates.
const provinces=[null,
 ['#190928','#431566','#541e78','#8735ad','#cf7cda','#361450'],
 ['#041e19','#084430','#105335','#287a43','#96c950','#063d30'],
 ['#061638','#0a3772','#104f8f','#207cb6','#86dffa','#002b57'],
 ['#2a070b','#64150b','#801e0a','#ad330c','#ff8841','#58220a'],
 ['#270d08','#63300e','#793b0b','#ac5816','#f7a646','#352008']];
function province(D,r){return D.zones[D.id(r.x,r.y)]||0}
const brickArt=new Map();
function regionalWall(c,x,y,s,wallSet,cx,cy,z){
 if(!z){drawWall(c,x,y,s,wallSet,cx,cy);return}
 const seed=((cx*61^cy*83)>>>0)%16,cap=!wallSet.has(cx+','+(cy-1)),id=z*64+seed+(cap?32:0);
 if(!brickArt.has(id)){
  const cv=document.createElement('canvas');cv.width=cv.height=80;
  const g=cv.getContext('2d'),[grout,deep,face,bevel,edge]=provinces[z];
  const bar=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  bar(0,0,80,80,grout);
  function brick(x,y,w,h,n){
   bar(x,y,w-2,h-2,deep);bar(x+1,y+1,w-4,h-5,(n+seed)%4?face:deep);
   bar(x,y,w-2,2,bevel);bar(x+1,y+2,1,h-6,bevel);
   bar(x+2,y+3,5+(seed+3*n)%9,1,bevel);
   for(let i=0;i<5;i++)bar(x+3+(seed*17+i*19+n*11)%(w-9),y+7+(seed*7+13*i+n*3)%(h-15),2+(i%3),1,grout+'4a');
  }
  brick(0,0,40,40,0);brick(40,0,40,40,1);brick(0,40,20,40,2);brick(20,40,60,40,3);
  bar(0,0,80,2,edge);
  if(z===1){
   if(cap){bar(0,0,80,11,grout);for(let i=0;i<4;i++){bar(i*20,1,15,10,bevel);bar(i*20,1,15,2,edge)}bar(0,11,80,2,edge)}
   if(seed%5===3){bar(12,13,16,23,grout);bar(16,9,8,27,grout);bar(17,14,6,21,'#220c3c');bar(17,31,6,2,bevel)}
  }
  if(z===2){
   for(let i=0;i<10;i++){
    let h=((seed+i*i*3)%11)+2;
    bar(i*8,1,8,h,cap?'#4d922d':'#27652c');bar(i*8,1,8,cap?4:2,cap?'#97cd53':'#71a540');
    if(i%4===seed%4){bar(i*8+1,h,3,6,bevel);bar(i*8+4,h+3,3,3,'#6caa38')}
   }
  }
  if(z===3){
   bar(0,0,80,cap?6:2,edge);
   for(let i=0;i<3;i++){let u=(seed*17+i*21)%74;for(let j=0;j<3;j++)bar(u+j,4*j+2,6-j*2,5,cap?edge:bevel)}
   if(seed%3===1)for(let j=0;j<5;j++)bar(53+j*3,62-j*3,5,2,bevel)
  }
  if(z===4){
   bar(0,38,80,2,'#470910');
   if(seed%3!==1){let p=4+seed*2;bar(p,38,26,2,'#ee4806');bar(p+3,38,10,2,edge);bar(18,40,2,8+seed,'#da3906')}
   if(cap){bar(0,0,80,3,'#fa600d');bar(8,0,24,2,'#ffbf45')}
  }
  if(z===5){
   for(let u of (cap?[3,68]:[68])){
    bar(0,u,80,8,grout);bar(0,u,80,2,bevel);
    for(let a of [5]){bar(a,u+2,5,4,'#854116');bar(a,u+2,4,2,edge)}
   }
   if(seed%7===0){bar(7,14,24,19,grout);for(let i=0;i<3;i++)bar(9,17+i*5,20,2,bevel)}
  }
  brickArt.set(id,cv)
 }
 c.drawImage(brickArt.get(id),x,y,s,s)
}
function finishTiles(c,D,r,game,s){
 const z=province(D,r);if(!z)return;
 const [, , , ,light,tint]=provinces[z];
 for(let j=0;j<r.size;j++)for(let i=0;i<r.size;i++){
  const x=r.x+i,y=r.y+j,k=x+','+y;
  if(!game.floor.has(k)||D.terrain[k]||D.saves.includes(k)||D.arcs[k]||D.after[k])continue;
  c.save();c.translate(x*s,y*s);c.fillStyle=tint;c.globalAlpha=.21;c.fillRect(0,0,s,s);
  if(((x*7^y*13)>>>0)%5!==0){c.restore();continue}
  c.fillStyle=light;c.globalAlpha=.13;
  if(z===1)c.fillRect(4,5,72,2);
  if(z===2){c.fillRect(7,64,3,6);c.fillRect(11,60,3,8)}
  if(z===3){for(let q=0;q<4;q++)c.fillRect(6+q*4,18-q*4,5,2)}
  if(z===4)c.fillRect(6,70,13,2);
  if(z===5){c.fillRect(4,4,2,72);c.fillRect(74,4,2,72)}
  c.restore()
 }
}
// Follow the physical room graph. An unplugged lead ends at its local jack.
function roomBus(g,D,game,r,s,now){
 const a=D.atlases[r.atlas],here=D.id(r.x,r.y),door=D.rooms[a.host],pins=D.circuits[r.atlas];
 const center=k=>k.split(',').map(n=>(+n+.5)*s);
 const end=(k,n)=>center(k).map((v,i)=>v+(i?D.mouths[k].dy:D.mouths[k].dx)*n);
 const boxes=game.atlasPositions(r.atlas);
 for(let [i,k] of pins.entries()){
  const id=game.room(k),on=game.match(k),color=COLOR_HEX[D.terrain[k].color],offset=(i-(pins.length-1)/2)*7;
  function lead(u,v){
   if(!u||!v)return;
   g.save();g.lineJoin='round';g.lineCap='round';
   const y=Math.min((r.y+5.58)*s,Math.max((r.y+1.42)*s,u[1]))+offset,x=v[0]+offset;
   g.beginPath();g.moveTo(...u);if(here!==a.host&&Math.abs(v[1]-u[1])>Math.abs(v[0]-u[0])){
    g.lineTo(x,u[1]);g.lineTo(x,v[1])
   }else{g.lineTo(u[0],y);g.lineTo(x,y);g.lineTo(x,v[1])}
   g.lineTo(...v);
   g.strokeStyle='#100d19';g.lineWidth=6;g.stroke();g.lineWidth=2.8;g.strokeStyle=on?color:'#9a8260';g.stroke();
   g.lineWidth=1.6;g.setLineDash(on?[6,22]:[2,8]);g.lineDashOffset=on?-now/47:0;g.strokeStyle=on?'#ffffdd':color;g.stroke();
   for(let [x,y] of [u,v]){g.fillStyle='#130f19';g.fillRect(x-5,y-5,10,10);g.fillStyle=color;g.fillRect(x-3,y-3,6,6)}
   g.restore()
  }
  const q=[[id,[]]],seen=new Set([id]);let path;
  for(let [v,list] of q){
   if(v===a.host){path=list;break}
   for(let mouth of a.lips.filter(k=>D.mouths[k].rid===v)){
    let dest=game.connection(mouth);if(!dest)continue;
    let next=game.room(dest);if(seen.has(next))continue;
    seen.add(next);q.push([next,[...list,[mouth,dest]]])
   }
  }
  let src=center(k);
  if(path){
   for(let [out,into] of path){
    if(game.room(out)===here)lead(src,end(out,34));
    src=end(into,34)
   }
  }else if(id===here){
   const lip=a.lips.filter(z=>game.room(z)===id).sort((x,y)=>Math.hypot(...center(x).map((v,j)=>v-src[j]))-Math.hypot(...center(y).map((v,j)=>v-src[j])))[0];
   lead(src,end(lip,34))
  }
  if(here===a.host&&id!==here){
   const box=boxes[id];if(!box)continue;
   const port=path?src:[(box.x+.5)*s,(box.y+.5)*s];
   if(path)lead(port,center(a.exit).map((n,i)=>i?n+offset:n))
  }
 }
}
