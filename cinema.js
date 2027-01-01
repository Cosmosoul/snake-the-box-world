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
 config(window.CREDITS_TEXT||"Snake the Box\nStarberry Studio\n\n@design\nAton_sWen\n\nRobert Schumann\nKinderszenen, Op. 15 No. 1\nVon fremden Ländern und Menschen\n\nSalamander Grand Piano\nAlexander Holm  ·  CC BY 3.0\ncreativecommons.org/licenses/by/3.0/\n\nFireworks 11\nDRAGON-STUDIO\nPixabay\n\n@thanks\n@everyone\n\n@complete\n46 / 46\n\nStarberry Studio\n士塔啤梨工作室");
 if(!window.CREDITS_TEXT&&location.protocol!=='file:')fetch('credits.txt?v=0940',{cache:'no-cache'}).then(r=>r.ok?r.text():'').then(s=>s&&config(s)).catch(()=>{});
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
 function logo(t){
  backdrop('#ffefd2');
  let u=ease((t-1.42)/.49),v=ease((t-1.92)/.79),y=140-v*38+S(clamp((t-1.37)/.42)*T)*4;
  const arrive=ease(t/.39);
  alpha(arrive,()=>sprite(berry,240,y+(1-arrive)*10,5));
  if(t<1.55){
   const f=clamp((t-.2)/1.18),x=240-93*(1-f)**2,sy=top-18+(141-top)*f*f;
   for(let i=0;i<10;i++){let a=Math.max(0,f-i*.02);alpha((1-i/10)*.55,()=>box(239-93*(1-a)**2,top-18+(141-top)*a*a,3,4,'#ef9220'))}
   g.save();g.translate(x,sy);g.rotate((f-1)*T);sprite(star,0,0,4.1,"#db7321");sprite(star,0,0,3.5);g.restore()
  }
  alpha(u,()=>{sprite(berry,240,y,5,'#100f13');sprite(star,237.5,y+4,2.7,'#ffefd2')});
  if(t>1.37&&t<2.74)for(let j=0;j<20;j++){
   let a=j*T/20,f=clamp((t-1.37)/(1+hash(j)*.37)),d=18+Math.sqrt(f)*(40+hash(j)*43);
   alpha((1-f)**.8,()=>shine(240+C(a)*d,129+S(a)*d+f*f*22,1+hash(j)*3,j%3?'#f39c15':'#ed4653'))
  }
  alpha(ease((t-2.35)/.52),()=>type('STARBERRY STUDIO',240,159+6*(1-ease((t-2.35)/.52)),2.5,'#100f13'));
  alpha(ease((t-2.85)/.54),()=>text('士塔啤梨工作室',196,12,'#392536'));
  if(t>3.12&&t<4.25)alpha(S((t-3.12)*Math.PI/1.13),()=>shine(237,106,6,'#ffbf36'));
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
 const rooms=Object.entries(SNAKE_WORLD.rooms).filter(([k,r])=>!r.module&&!r.challenge);
 function ending(t,translate){
  night(t);
  if(t<7){
   const f=ease((t-.54)/3.9),split=ease((t-3.92)/2.44);
   g.save();g.translate(240,135);g.rotate((1-f)*-.125+split*.16);g.scale(1+(1-f)**4*11,1+(1-f)**4*11);
   alpha(1-split,()=>{
    for(let [id,r] of rooms){
     const i=r.x/7,j=r.y/7,z=9.5;
     let x=(i+1+4.5*f)*z,y=(j+3-2*f)*z;
     const c=colors[SNAKE_WORLD.zones[id]];
     g.save();g.translate(x*(1+split*3),y*(1+split*3));g.rotate(split*hash(i+j)*3);
     box(-4.5,-4.5,9,9,'#37344f');
     for(let u=0;u<7;u++)for(let v=0;v<7;v++)if(!(r.rows[v-1]?.[u-1]==='.'||r.ports.some(p=>p.x===r.x+u&&p.y===r.y+v)))box((u-3.5)*1.3,(v-3.5)*1.3,1.35,1.35,c);
     g.restore()
    }
    tile(4.5*f*9.5,-2*f*9.5,3,cream,true)
   });
   g.restore()
  }
  if(t>1.1&&t<9.3)for(let i=0;i<46;i++){
   const f=ease((t-1.1-i*.051)/1.55),p=i*T/46+t*.5,d=105+S(t*2+i)*4,u=ease((t-5.6-i*.033)/1.6);
   if(f>0)alpha(f*(1-u),()=>shine(240+mix((hash(i)-.5)*172,C(p)*d,f)*(1-u),135+mix((hash(i+57)-.5)*206,S(p)*d,f)*(1-u),1.7,gold))
  }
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
   alpha(ease((t-7.85)/.65),()=>{text('46  /  46',173,23,gold);shine(169,172,3);shine(311,172,3);text(translate('complete'),201,12,cream)});
   const close=ease((t-12.85)/2.15);
   for(let j=0;j<54;j++){
    const width=clamp(close*1.46-Math.abs(j-27)*.016)*(vw/2+2),y=top+j*vh/54;
    box(left-1,y-1,width,vh/54+2,'#05050d');box(left+vw+1-width,y-1,width,vh/54+2,'#05050d')
   }
  }
  if(t>=15){
   const groups=script.split(/\n\s*\n/),slot=45/groups.length,n=Math.min(groups.length-1,Math.floor((t-15)/slot)),u=(t-15)/slot-n;
   alpha(1-ease((t-15)/2),()=>backdrop('#05050d'));
   alpha(ease(u*6)*ease((1-u)*6),()=>{
    const lines=groups[n].split('\n'),lh=Math.min(28,176/lines.length);
    shine(240,122-lines.length*lh*.5,4,gold);
    lines.forEach((l,i)=>text(l[0]==='@'?translate(l.slice(1))||l:l,139+(i-(lines.length-1)*.5)*lh+(1-u)*4,Math.min(lh*.85,i?19:14,l.length>26?13:19),i?cream:gold))
   });
   const x=left+vw-clamp((t-15)/46)*(vw+80);for(let i=5;i>=0;i--)tile(x+i*13,top+vh-29+Math.sin(t*3+i*.65)*2,12,i?colors[6-i]:cream,!i);
   if(t>59.3){alpha(ease((t-59.3)/1.15),()=>{sprite(berry,240,113,2.65,cream);sprite(star,239,115,1.5,ink);text(translate('bye'),161,14,cream)})}
   alpha(ease((t-62)/2),()=>backdrop('#05050d'))
  }
 }
 function draw(ctx,mode,t,w,h,tr=Languages.t){
  font=getComputedStyle(document.body).fontFamily;
  // Fit only the subject. Expand the stage itself into the overscan.
  const z=Math.min(w/(mode==='intro'?295:385),h/270);
  if(!Number.isFinite(z)||z<=0)return;
  vw=w/z;vh=h/z;left=240-vw/2;top=135-vh/2;
  g=ctx;g.save();g.setTransform(z,0,0,z,-left*z,-top*z);
  g.imageSmoothingEnabled=false;
  if(mode==='intro')logo(t);else ending(t,tr);
  g.restore()
 }
 return {draw,config}
})();

