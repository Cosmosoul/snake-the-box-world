function medal(g,x,y,d){
 g.save();g.translate(x,y);g.scale(d/80,d/80);g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#160d13';
 for(let i of [-1,1]){
  g.beginPath();g.moveTo(i*8,0);g.lineTo(i*23,34);g.lineTo(i*12,30);g.lineTo(i*6,36);g.lineTo(0,3);g.closePath();g.fillStyle='#b33a48';g.fill();g.stroke()
 }
 for(const [r,col] of [[24,'#8f5719'],[21,'#f4cc6c'],[16,'#af7526']]){
  g.fillStyle=col;g.beginPath();g.arc(0,-7,r,0,Math.PI*2);g.fill();if(r===24)g.stroke()
 }
 g.fillStyle='#ffeb9a';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2;g.lineTo(Math.cos(a)*(i%2?7:15),-7+Math.sin(a)*(i%2?7:15))}g.fill();g.restore()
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
 g.save();g.translate(x+s/2,y+s/2);
 const color=returning?'#ffcd7f':'#8dfae2';
 g.strokeStyle=color;g.shadowColor=color;g.shadowBlur=14;g.lineWidth=3;g.globalAlpha=.76+.2*Math.sin(t*.004);
 g.strokeRect(-32,-32,64,64);g.rotate(Math.PI/4);g.strokeRect(-12,-12,24,24);g.fillStyle=color;g.fillRect(-5,-5,10,10);g.restore()
}
function rainbow(g,x,y,s,t){
 g.save();g.translate(x+s/2,y+s/2);g.rotate(t*.001);
 g.fillStyle='#0e0a26';g.beginPath();g.arc(0,0,31,0,7);g.fill();
 for(let i=0;i<32;i++){g.strokeStyle=g.shadowColor='hsl('+i*11.25+',86%,68%)';g.lineWidth=4;g.shadowBlur=6;
  g.beginPath();g.arc(0,0,29,i*Math.PI/16,(i+1.1)*Math.PI/16);g.stroke()}
 g.rotate(-t*.003);g.fillStyle='#fff1ba';g.fillRect(-6,-6,12,12);g.restore()
}
function miniWorld(g,x,y,s,o,t){
 drawBox(g,x,y,s,o.color);
 g.save();g.translate(x+16,y+16);g.fillStyle='#180f21';g.fillRect(0,0,48,48);
 const dir=o.world.index===0?1:-1,dx=o.world.dx??1,dy=o.world.dy??0;
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
  const edge=j===0||j===4||i===0||i===4,port=i===2+dir*2*dx&&j===2+dir*2*dy;
  g.fillStyle=port?'#f6c463':edge?'#76312a':'#576274';g.fillRect(2+9*i,2+9*j,8,8)
 }
 g.fillStyle=o.world.index?'#75bbff':'#fff8e6';g.fillRect(19,19,10,10);g.restore()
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
 uniform float uiBend;
 uniform vec2 pixel;
 uniform float bend;
 void main(){
  // Inverse barrel projection. Cross-axis curvature bows a straight wall
  // while maintaining the spacing of all the tiles near the centre.
  vec2 q=uv*(1.0+bend*(.18*uv.yx*uv.yx+.045*uv*uv-.052));
  vec2 p=.5+.5*q;
  vec2 drift=(vec2(.39,0.)+q*.69)*pixel;
  vec3 original=texture2D(pic,p).rgb;
  vec3 rgb=vec3(texture2D(pic,p+drift).r,original.g,texture2D(pic,p-drift).b);
  vec2 offset=pixel*2.35;
  vec3 halo=texture2D(pic,p+offset).rgb+texture2D(pic,p-offset).rgb+
    texture2D(pic,p+vec2(-offset.x,offset.y)).rgb+texture2D(pic,p+vec2(offset.x,-offset.y)).rgb;
  halo*=.25;
  // A fine beam at output resolution and a faint, curved lower-frequency raster.
  float line=cos(gl_FragCoord.y*2.0943951);
  float raster=cos(p.y*1.12/pixel.y);
  vec3 grille=cos(gl_FragCoord.x*2.0943951+vec3(0.,2.0943951,4.1887902));
  vec3 energy=mix(original,rgb,.65)*1.08+halo*halo*.14+halo*.038;
  float grain=1.-.44*smoothstep(.45,.88,dot(original,vec3(.27,.62,.11)));
  energy*=vec3(.937)+grain*(vec3(.115*line+.033*raster)+grille*.04);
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
  float light=(1.-.11*smoothstep(.8,1.06,max(abs(h.x),abs(h.y))))*(1.+.05*line+.013*raster);
  gl_FragColor=vec4(mix(base,ink.rgb*light,ink.a),1.);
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
 const texel=gl.getUniformLocation(program,'pixel'),bend=gl.getUniformLocation(program,'bend');
 return (amount,curve)=>{
  if(gl.isContextLost()){screen.hidden=true;return}
  if(screen.width!==canvas.width||screen.height!==canvas.height){screen.width=canvas.width;screen.height=canvas.height;gl.viewport(0,0,canvas.width,canvas.height)}
  gl.uniform1f(uiBend,curve);gl.activeTexture(gl.TEXTURE1);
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
