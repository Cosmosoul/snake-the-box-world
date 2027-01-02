/* A six-second studio mark and a continuous 64-second curtain call.
   Every pose derives from the soundtrack clock, independent of frame rate. */
const Cinema=(()=>{
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>(v=clamp(v),v*v*(3-2*v)),mix=(a,b,t)=>a+(b-a)*t;
 const S=Math.sin,C=Math.cos,T=Math.PI*2,hash=n=>{let r=S(n*131.45+15)*19258;return r-Math.floor(r)};
 const berry=[
 '.......gg........','...GG..gG..GG....','....gGggGgGg.....','.....gGGGGg......','...rrrgGgrrrr....','..rppggGggprrr...','.rppprrgrrrrrrd..','.rpwrrrrrrywrrd..','.rprryrrrrrrrdd..','.rrrywrryrryrdd..','..rrrrrrrrrrdd...','..drryrryrrydd...','...drrrrrrrdd....','....drryrrdd.....','.....drrrdd......','......ddd........'];
 const palette={r:'#ef3f50',p:'#ff8082',d:'#ae213d',y:'#ffd17d',w:'#fff1b1',g:'#197555',G:'#80c14a'};
 const star=['....y....','...ywy...','...ywy...','yyyywyyyy','.ywwwwwy.','..ywwwy..','..yy.yy..','.yy...yy.','.y.....y.'];
 const chars={A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f'};
 const colors=['#f24e51','#c68aff','#4cebaf','#67c6ff','#ff7e40','#ffce5b'];
 let script='',font='sans-serif';
 function config(s){script=s.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>!x.trim().startsWith('#')).join('\n').trim()}
 config(window.CREDITS_TEXT||"@design\nAton_sWen\n\nStarberry Studio\n士塔啤梨工作室\n\nSalamander Grand Piano\nAlexander Holm  ·  CC BY 3.0\ncreativecommons.org/licenses/by/3.0/\n\n@thanks\n@everyone\n\n@complete\n100 / 100");
 if(!window.CREDITS_TEXT&&location.protocol!=='file:')fetch('credits.txt?v=094',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(s=>s&&config(s)).catch(()=>{});
 let left=0,top=0,vw=480,vh=270;
 let g;const ink='#171423',gold='#ffcd58',cream='#fff0cd';
 function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x*2)*.5,Math.round(y*2)*.5,w,h)}
 function alpha(k,fn){g.save();g.globalAlpha*=clamp(k);fn();g.restore()}
 function sprite(a,x,y,z,col){a.forEach((r,j)=>[...r].forEach((p,i)=>{if(p!=='.')box(x+(i-a[0].length/2)*z,y+(j-a.length/2)*z,z+.1,z+.1,col||palette[p])}))}
 function shine(x,y,s,c=gold){box(x-s,y-.5,s*2+1,1,c);box(x-.5,y-s,1,s*2+1,c);if(s>2)box(x-1.5,y-1.5,3,3,c)}
 function type(s,x,y,z,col){
  let v=x-(s.length*6-1)*z/2;
  for(let ch of s){
   const code=chars[ch];if(code)for(let j=0;j<7;j++){let bits=parseInt(code.slice(j*2,j*2+2),16);for(let i=0;i<5;i++)if(bits&(16>>i))box(v+i*z,y+j*z,z+.02,z+.02,col)}
   v+=6*z
  }
 }
 function text(s,y,z,col,max=415){
  g.textBaseline='middle';g.textAlign='center';g.font=z+'px '+font;g.fillStyle=col;g.fillText(s,240,y,Math.min(max,vw-30))
 }
 function backdrop(color){box(left-2,top-2,vw+4,vh+4,color)}
 function wordmark(t){
  const name='STARBERRY',step=26;
  const shape=[];
  for(let i=0;i<name.length;i++){
   const f=clamp((t-2.17-i*.054)/.42);
   if(!f)continue;
   const y=136+(i-4)**2*.32+13*(1-ease(f))-2*S(f*Math.PI);
   shape.push({ch:name[i],x:240+(i-4)*step,y:Math.round(y),i,f})
  }
  // Three passes across the entire word join the outlines, like one enamel badge.
  for(let pass=0;pass<3;pass++)for(const {ch,x,y,i,f} of shape){
   alpha(ease(f*2),()=>{
    const a=chars[ch],warm=i<4;
    const tones=warm?['#ffdb62','#ffb52e','#f58724']:['#ff8982','#ff445b','#d7244a'];
    for(let j=0;j<7;j++)for(let k=0;k<5;k++){
     if(!(parseInt(a.slice(2*j,2*j+2),16)&(16>>k)))continue;
     const px=x+(k-2)*4-2,py=y+j*4;
     if(pass===0)box(px-2,py+1,9,9,'#79263c');
     else if(pass===1)box(px-2,py-2,9,9,'#36192f');
     else{
      box(px,py,5,5,tones[j<2?0:j<5?1:2]);
      if(!j||!(parseInt(a.slice(2*j-2,2*j),16)&(16>>k)))box(px,py,5,1,'#fff0b4');
      const light=1-Math.abs(px+py*.43-175-(t-3.22)*272)/12;
      if(light>0)alpha(light*.87,()=>box(px,py,5,5,'#fffee9'))
     }
    }
   })
  }
  alpha(ease((t-2.8)/.46),()=>{
   const y=185+Math.round(6*(1-ease((t-2.8)/.46)));
   for(let i=0;i<6;i++)type('STUDIO'[i],240+(i-2.5)*18,y,2,'#195549');
   for(const d of [-1,1]){
    g.save();g.translate(240,y+7);g.scale(d,1);
    box(63,-1,32,2,'#226456');box(80,-4,8,3,'#278465');box(77,-7,7,3,'#278465');
    box(71,1,9,3,'#278465');box(68,4,7,2,'#278465');
    shine(104,0,4,'#d66b27');g.restore()
   }
  });
  alpha(ease((t-3.08)/.48),()=>text('士塔啤梨工作室',217,11,'#713043'));
 }
 function logo(t){
  backdrop('#ffefd2');
  const u=ease((t-1.42)/.49),v=ease((t-1.92)/.79),y=140-v*55+S(clamp((t-1.37)/.42)*T)*4;
  const arrive=ease(t/.39);
  alpha(arrive,()=>sprite(berry,240,y+(1-arrive)*10,5));
  if(t<1.55){
   const f=clamp((t-.2)/1.18),x=240-93*(1-f)**2,sy=top-18+(141-top)*f*f;
   for(let i=0;i<10;i++){let a=Math.max(0,f-i*.02);alpha((1-i/10)*.55,()=>box(239-93*(1-a)**2,top-18+(141-top)*a*a,3,4,'#ef9220'))}
   g.save();g.translate(x,sy);g.rotate((f-1)*T);sprite(star,0,0,4.1,'#db7321');sprite(star,0,0,3.5);g.restore()
  }
  alpha(u,()=>{sprite(berry,240,y,5,'#181321');sprite(star,237.5,y+4,2.7,'#ffefd2')});
  if(t>1.37&&t<2.74)for(let j=0;j<20;j++){
   let a=j*T/20,f=clamp((t-1.37)/(1+hash(j)*.37)),d=18+Math.sqrt(f)*(40+hash(j)*43);
   alpha((1-f)**.8,()=>shine(240+C(a)*d,129+S(a)*d+f*f*22,1+hash(j)*3,j%3?'#f39c15':'#ed4653'))
  }
  if(t>2.1){
   alpha(ease((t-2.3)/.8),()=>{
    sprite(star,237.5,y+4,2.7,'#ffcb42');
    for(let i=0;i<6;i++){
     const a=[-65,-51,-86,57,75,49][i],b=[85,58,104,98,69,49][i];
     shine(240+a,b,2+(i%3)+S(t*3+i)*.65,i%3?'#f59824':'#ee4653')
    }
   });
   wordmark(t)
  }
  if(t>3.12&&t<4.25)alpha(S((t-3.12)*Math.PI/1.13),()=>shine(237,89,6,cream));
  alpha(1-ease(t/.23)+ease((t-5.21)/.79),()=>backdrop('#080712'))
 }
 function tile(x,y,z,c,head=false){
  box(x-z/2,y-z/2,z,z,ink);box(x-z*.45,y-z*.45,z*.9,z*.9,c);
  box(x-z*.39,y-z*.39,z*.78,z*.083,'#fff5df90');box(x-z*.45,y+z*.27,z*.9,z*.18,'#24092d44');
  if(head)for(let i of [-1,1]){box(x+z*i*.19-z*.12,y-z*.12,z*.24,z*.26,ink);box(x+z*i*.19-z*.02,y-z*.1,z*.09,z*.09,cream)}
 }
 function petals(t,j){
  let age=t-4.82-j*.594;if(age<(j?-.37:-1.12)||age>2.4)return;
  const homeX=[82,393,120,343,42,442,205,288,61,427,163,315,231][j],homeY=[75,122,184,53,142,60,38,212,45,171,80,78,99][j],r=43+hash(j)*44,col=colors[j%6];
  const x=240+(homeX-240)*vw/480,y=135+(homeY-135)*vh/270;
  if(age<0){for(let i=0;i<9;i++)alpha(1-i/9,()=>box(x,y-age*(j?255:174)*vh/270+i*3,1.5,3,gold));return}
  const f=age/2.4;
  let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col+'7a');a.addColorStop(1,col+'00');
  alpha(1-f,()=>box(x-r,y-r,2*r,2*r,a));
  for(let i=0;i<86;i++){
   let p=i*2.4+j,l=r*(.47+.6*hash(i+10*j));
   for(let k=0;k<5;k++){
    let u=Math.max(0,f-k*.013),d=l*(1-(1-u)**4),px=x+C(p)*d,py=y+S(p)*d+u*u*37;
    alpha((1-f)**1.25*(1-.15*k),()=>box(px,py,k?1:1.7,k?1:1.7,i%4?col:cream))
   }
  }
 }
 function night(t){
  let a=g.createRadialGradient(240,135,8,240,130,Math.max(265,Math.hypot(vw,vh)*.48));a.addColorStop(0,'#291740');a.addColorStop(1,'#060619');backdrop(a);
  for(let i=0;i<Math.min(1250,Math.ceil(310*vw*vh/129600));i++){
   const x=left+hash(i+61)*vw,y=top+(hash(i+913)*vh+Math.pow(i%3+1,2)*t*.19)%vh;
   alpha(.53+.4*S(t*1.8+i),()=>i%24?box(x,y,1,1,'#bfb9e5'):shine(x,y,1.4,cream))
  }
 }
 // World space is measured in rooms. Keep the live room and the atlas on
 // the same camera, including when the final medal is inside a rift.
 function journey(D,anchor,game){
  const zones=['#dc543d','#ae77ed','#3bc091','#5aafff','#fd7529','#de9b41'];
  const cells=[],xs=[],ys=[],stone=new Set(D.walls),paths=new Set(D.floor);
  const positions=game.positions(),map=[[D.core,0,0]];
  D.islands.forEach(({base,other,route},i)=>{
   const x=positions[i].x*7,y=positions[i].y*7;
   for(const r of [base,other,...route,...D.islands[i].gallery.slice(1,-1)])map.push([r,x+r.offset[0],y+r.offset[1]]);
  });
  for(const [r,x,y] of map){
   const id=r.id;
   xs.push(x);ys.push(y);
   const pixels=[],ground=[];
   for(let j=0;j<7;j++)for(let i=0;i<7;i++){
    const key=(r.x+i)+','+(r.y+j);
    if(D.bridges.has(key)||paths.has(key))ground.push([i,j]);
    else if(stone.has(key))pixels.push([i,j])
   }
   cells.push({x,y,pixels,ground,c:zones[D.zones[id]]||zones[0],a:hash(cells.length)*3})
  }
  const lo=Math.min(...xs),hi=Math.max(...xs),up=Math.min(...ys),down=Math.max(...ys);
  const points=Array.from({length:game.count},(_,i)=>map[1+(i*37)%(map.length-1)].slice(1));
  return {cells,points,origin:[0,0],cx:(lo+hi)/2,cy:(up+down)/2,w:hi-lo+1,h:down-up+1}
 }
 function lift(t,live){
  const {cells,points,origin,cx,cy,w,h}=live.map;
  const [ox,oy]=origin;
  const board=live.board(),unit=vw/board.w;
  const x=left+board.x*unit,y=top+board.y*unit;
  const motion=live.still?0:1;
  const near=ease(t/1.18)*(1-ease((t-1.18)/1.6))*motion;
  const zoom=ease((t-.94)/3.28);
  const reach=ease((t-1.45)/2.85);
  const size=Math.min(210/h,Math.min(vw*.84,246)/w);
  const side=board.side*unit,step=side*(1+near*.165)*Math.pow(size/side,zoom);
  const ax=mix(x,240+(ox-cx)*size,reach)-near*board.dx*unit*.48;
  const ay=mix(y,135+(oy-cy)*size,reach)-near*board.dy*unit*.48;
  const hx=ax+step*board.dx/board.side,hy=ay+step*board.dy/board.side;
  const far=ease((t-1.38)/1.5),split=ease((t-4.36)/2.08);
  if(far<1){
   g.save();g.imageSmoothingEnabled=true;g.translate(left,top);g.scale(unit,unit);live.sky();g.restore()
  }
  if(far>0)alpha(far,()=>night(t));
  const drawLocal=()=>{
   g.save();g.translate(ax,ay);g.scale(step/board.side,step/board.side);g.translate(-board.x,-board.y);
   g.imageSmoothingEnabled=true;live.room();g.restore()
  };
  const liftOff=ease((t-2.22)/1.04);
  if(t<6.44&&t>1.51){
   const reveal=ease((t-1.51)/1.85);
   for(const cell of cells){
    const dx=cell.x-ox,dy=cell.y-oy,home=!dx&&!dy;
    const d=Math.hypot(dx,dy);
    const glow=home?liftOff:clamp(reveal*1.65-d*.037);
    if(glow<=0)continue;
    const xx=ax+dx*step,yy=ay+dy*step;
    const px=xx+(xx-240)*split*2.6,py=yy+(yy-135)*split*2.6;
    if(px<left-step||px>left+vw+step||py<top-step||py>top+vh+step)continue;
    const u=step*.139;
    g.save();g.translate(px,py);g.rotate(motion*split*cell.a);g.globalAlpha=glow*(1-split);
    if(!cell.stamp){
     const stamp=cell.stamp=document.createElement('canvas');stamp.width=stamp.height=98;
     const f=stamp.getContext('2d');
     for(const [i,j] of cell.ground){
      f.fillStyle='#343551';f.fillRect(i*14,j*14,14,14);
      f.fillStyle='#202339';f.fillRect(i*14,j*14,13,13)
     }
     for(const [i,j] of cell.pixels){
      const x=i*14,y=j*14;
      f.fillStyle=home?gold:cell.c;f.fillRect(x,y,14,14);
      f.fillStyle='#200d2a66';f.fillRect(x,y+12,14,2);f.fillRect(x,y+6,14,1);
      f.fillRect(x+6,y,1,6);f.fillRect(x+13,y+7,1,5);
      f.fillStyle='#fff7c14a';f.fillRect(x,y,14,1)
     }
    }
    g.imageSmoothingEnabled=true;
    g.drawImage(cell.stamp,-3.5*u,-3.5*u,7*u,7*u);
    g.restore()
   }
  }
  if(liftOff<1)alpha(1-liftOff,drawLocal);
  // Let the glint start at the actual head, then carry it into the constellation.
  if(t<2.85){
   const q=ease((t-.12)/1.72);
   alpha(S(q*Math.PI)*.8,()=>{
    const r=step*(.08+q*.72);
    g.strokeStyle=gold;g.lineWidth=.85;g.beginPath();g.arc(hx,hy,r,0,T);g.stroke();
    for(let i=0;i<18;i++){
     const a=i*T/18+q*.23,d=r*(1+hash(i)*.2);
     shine(hx+d*C(a),hy+d*S(a),i%3?1:2.3,i%2?cream:gold)
    }
   })
  }
  if(t>.55&&t<6.1)alpha(ease((t-.55)/1.3)*(1-ease((t-4.65)/1.36)),()=>{
   const z=ease((t-4.15)/1.7);
   shine(mix(hx,240,z),mix(hy,135,z),3.1+S(t*5),cream)
  });
  if(t>2.25&&t<8.9){
   for(let i=0;i<points.length;i++){
    const [mx,my]=points[i],u=ease((t-2.25-i*.017)/.47),rise=ease((t-3.6-i*.014)/1.7);
    if(!u)continue;
    const p=i*T/points.length+t*.51,d=106+S(t*2+i)*3,merge=ease((t-5.84-i*.028)/1.48);
    const xx=mix(ax+(mx-ox)*step,240+C(p)*d,rise),yy=mix(ay+(my-oy)*step,135+S(p)*d,rise);
    alpha(u*(1-merge),()=>shine(mix(xx,240,merge),mix(yy,95,merge),1.7,gold))
   }
  }
 }
 function ending(t,translate,live){
  if(t<8.9&&live)lift(t,live);else night(t);
 for(let j=0;j<13;j++){
   petals(t,j);
   if(j>=4){g.save();g.translate(480,0);g.scale(-1,1);petals(t-.16,j);g.restore()}
   if(j>=7&&j<=11){g.save();g.translate(0,270);g.scale(1,-1);petals(t-.37,j);g.restore()}
  }
  if(t>5.7&&t<15){
   let f=ease((t-5.7)/2);
   for(let j=6;j>=0;j--){
    const v=ease((t-5.7-.118*j)/1.36),a=(1-v)*T;
    tile(240+(3-j)*21*v+C(a)*180*(1-v),83+(1-v)*(S(a)*112+49),20*v,j?colors[j-1]:cream,!j)
   }
   alpha(f,()=>{type('SNAKE THE BOX',240,119+(1-f)*13,3.5,'#713553');type('SNAKE THE BOX',240,116+(1-f)*13,3.5,cream)});
   alpha(ease((t-7.85)/.65),()=>{text((live?.count??0)+'  /  100',173,23,gold);shine(169,172,3);shine(311,172,3);text(live?.truth?translate('complete'):Ouroboros.title(Languages.code),201,12,cream)});
   const close=ease((t-12.85)/2.15);
   for(let j=0;j<54;j++){
    const width=clamp(close*1.46-Math.abs(j-27)*.016)*(vw/2+2),y=top+j*vh/54;
    box(left-1,y-1,width,vh/54+2,'#05050d');box(left+vw+1-width,y-1,width,vh/54+2,'#05050d')
   }
  }
  if(t>=15){
   const groups=script.replace(/@complete\n[^\n]*/, (live?.truth?'@complete':Ouroboros.title(Languages.code))+'\n'+live.count+' / 100').split(/\n\s*\n/),slot=44/groups.length,n=Math.min(groups.length-1,Math.floor((t-15)/slot)),u=clamp((t-15)/slot-n);
   const lines=groups[n].split('\n'),key=lines[0];
   alpha(1-ease((t-15)/2),()=>backdrop('#05050d'));
   const show=ease(u*5)*ease((1-u)*5);
   if(show>0)alpha(show,()=>{
    const lift=(1-ease(u*4))*9-ease((u-.8)*5)*5;
    g.translate(0,lift);
    if(key==='Starberry Studio'){
     sprite(berry,240,91,3.4,'#fff1d5');sprite(star,238,94,1.9,'#241831');
     shine(238,95,2.5+S(t*3),gold)
    }else if(key==='Salamander Grand Piano'){
     for(let i=0;i<15;i++){
      const x=181+i*8,lit=Math.max(0,S(t*2-i*.75))**6;
      box(x,78+lit*2,7,25,lit>.55?gold:cream)
     }
     for(let i=0;i<14;i++)if(![2,6].includes(i%7))box(186+i*8,77,5,16,ink)
    }else if(key==='@design'){
     const f=ease((u-.23)*3.5);
     for(let j=0;j<4;j++)tile(266-18*j,94+Math.sin(j*.75+t*2)*2,17,j?colors[(j+1)%6]:cream,!j);
     tile(195-26*f,94,17,colors[5]);shine(194,94,3*f,gold)
    }else if(key==='@thanks'){
     for(let j=0;j<6;j++){
      const x=240+[-30,-15,0,15,30,0][j],y=[85,85,100,85,85,115][j];
      tile(x,y-5*Math.max(0,S(t*3+j)),14,colors[j])
     }
     tile(240,85,14,cream,true)
    }else if(key==='@complete'){
     for(let j=0;j<live.count;j++){
      const a=T*j/live.count+t*.26,d=97+S(2*t+j)*2;
      shine(240+C(a)*d,135+S(a)*d,1.2,j%3?gold:cream)
     }
     sprite(star,240,94,4);shine(237,90,3+S(t*3),cream)
    }else shine(240,95,5,gold);
    const lh=Math.min(26,96/lines.length);
    lines.forEach((l,i)=>{
     const s=l[0]==='@'?translate(l.slice(1))||l:l;
     const main=key==='Starberry Studio'||key==='Salamander Grand Piano'?i===0:i===1;
     const size=main?(s.length>20?17:22):l.length>27?10:13;
     text(s,156+(i-(lines.length-1)*.5)*lh,size,main?cream:i===2?'#b0acd2':gold,335)
    })
   });
   const x=left+vw-clamp((t-15)/46)*(vw+80);
   for(let i=5;i>=0;i--)tile(x+i*13,top+vh-29+S(t*3+i*.65)*2,12,i?colors[6-i]:cream,!i);
   if(t>58.4)alpha(ease((t-58.4)/1.45),()=>{
    sprite(berry,240,113,3.1,cream);sprite(star,238,115,1.7,ink);
    shine(238,115,2.2+S(t*4),gold);text(translate('bye'),164,16,cream)
   });
   alpha(ease((t-62)/2),()=>backdrop('#05050d'))
  }
 }
 function draw(ctx,mode,t,w,h,tr=Languages.t,live=null){
  font=getComputedStyle(document.body).fontFamily;
  // Fit only the subject. Expand the stage itself into the overscan.
  const z=Math.min(w/(mode==='intro'?295:385),h/270);
  if(!Number.isFinite(z)||z<=0)return;
  vw=w/z;vh=h/z;left=240-vw/2;top=135-vh/2;
  g=ctx;g.save();g.setTransform(z,0,0,z,-left*z,-top*z);
  g.imageSmoothingEnabled=false;
  if(mode==='intro')logo(t);else ending(t,tr,live);
  g.restore()
 }
 return {draw,config,journey}
})();

