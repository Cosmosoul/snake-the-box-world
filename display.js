// DOM owns layout, keyboard focus and the flat fallback. The same layout
// is painted into the source frame before the monitor bends it.
function composeDisplay(screen,bend){
 const $=id=>document.getElementById(id),active=new Map();
 let hovered=null,lastRelease=-1000;
 function source(x,y){
  const a=x*2/innerWidth-1,b=y*2/innerHeight-1,k=bend();
  return [(1+a*(1+k*(.18*b*b+.045*a*a-.052)))*innerWidth/2,
          (1+b*(1+k*(.18*a*a+.045*b*b-.052)))*innerHeight/2]
 }
 function hit(x,y){return document.elementFromPoint(x,y)?.closest('button,input,#largeMap,label,#langList,.modal-box')}
 function adjust(e,x){
  const r=e.getBoundingClientRect();
  e.value=e.min*1+(e.max-e.min)*Math.min(1,Math.max(0,(x-r.left-7)/Math.max(1,r.width-14)));
  e.dispatchEvent(new Event('input',{bubbles:true}))
 }
 // Forward a drag to the object originally grabbed, even outside its bounds.
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])window.addEventListener(type,e=>{
  if(!e.isTrusted||!$('film').hidden||screen.hidden&&!active.has(e.pointerId))return;
  const [x,y]=source(e.clientX,e.clientY),target=hit(x,y);
  hovered=target?.matches('button:enabled')?target:null;
  document.body.style.cursor=target?.matches('input,button,label')?'pointer':target===$('largeMap')?'grab':'';
  if(type==='pointerdown')active.set(e.pointerId,{el:target,y});
  const drag=active.get(e.pointerId),el=drag?.el;
  if(!drag)return;
  e.stopImmediatePropagation();
  if(type==='pointerdown')e.preventDefault();
  if(el&&!el.disabled){
   const list=el.closest('#langList');
   if(list&&(el===list||drag.scroll||type==='pointermove'&&Math.abs(y-drag.y)>5)){
    drag.scroll=true;
    if(el===list){const r=list.getBoundingClientRect();list.scrollTop=(y-r.top)/r.height*list.scrollHeight-list.clientHeight/2}
    else list.scrollTop+=drag.y-y;
    drag.y=y
   }
   else if(el.type==='range'){if(type==='pointerdown'||type==='pointermove')adjust(el,x)}
   else if(el.matches('#largeMap,[data-dir]')){
    el.dispatchEvent(new PointerEvent(type,{pointerId:e.pointerId,pointerType:e.pointerType,clientX:x,clientY:y,buttons:e.buttons,bubbles:true,cancelable:true}))
   }else if(el.matches('.modal-box')){
    el.scrollTop+=drag.y-y;drag.y=y
   }else if(type==='pointerup'&&el===target)el.click()
  }
  if(type==='pointerup'||type==='pointercancel'){active.delete(e.pointerId);lastRelease=performance.now()}
 },{capture:true,passive:false});
 window.addEventListener('click',e=>{
  if(e.isTrusted&&e.detail&&(!screen.hidden||performance.now()-lastRelease<350)){
   e.stopImmediatePropagation();e.preventDefault()
  }
 },true);
 window.addEventListener('wheel',e=>{
  if(!e.isTrusted||screen.hidden)return;
  const [x,y]=source(e.clientX,e.clientY),el=hit(x,y);
  if(el?.closest('#langList')){e.stopImmediatePropagation();e.preventDefault();$('langList').scrollTop+=e.deltaY;return}
  if(el===$('largeMap')){
   e.stopImmediatePropagation();e.preventDefault();
   el.dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaY:e.deltaY,bubbles:true,cancelable:true}))
  }
 },{capture:true,passive:false});
 window.addEventListener('blur',()=>{active.clear();hovered=null});
 document.addEventListener('pointerleave',()=>hovered=null);
 function paint(g,dpr,now){
  g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.save();g.setTransform(dpr,0,0,dpr,0,0);g.textBaseline='middle';g.textAlign='center';
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function relief(x,y,w,h,face,depth=2){
   rect(x+2,y+3,w,h,'#100d18');rect(x,y,w,h,'#f3eee2');rect(x+depth,y+depth,w-depth,h-depth,'#545261');
   rect(x+depth,y+depth,w-2*depth,h-2*depth,face)
  }
  function render(el){
   if(!el||el.hidden||!el.getClientRects().length)return;
   const style=getComputedStyle(el);if(style.visibility==='hidden')return;
   const {x,y,width:w,height:h}=el.getBoundingClientRect(),cx=x+w/2,cy=y+h/2;
   if(el.id==='curtain'){
    const progress=el.getAnimations()[0]?.effect.getComputedTiming().progress;
    if(progress!=null){const z=h*Math.min(1,progress*2.5,(1-progress)*2.5);rect(0,(h-z)/2,w,z,'#030208')}
    return
   }
   g.save();
   if(el.classList.contains('overlay'))rect(x,y,w,h,'#02010bd5');
   if(el.id==='langList'){rect(x,y,w,h,'#393449');g.beginPath();g.rect(x,y,w,h);g.clip()}
   if(el.id==='message'&&el.closest('.manual')){rect(x,y,w,h,'#1d1d34');for(let i=1;i<6;i++)rect(x+14,y+i*(el.firstChild.offsetHeight)+10,w-28,1,'#373853')}
   if(el.matches('button,.hud-panel,.modal-box,.mapWindow,.notification,kbd')){
    if(el.matches('#idle kbd')){
     const t=(now%2650)/2650;g.translate(cx,cy);g.rotate(t<.52?0:.103*Math.sin((t-.52)*Math.PI*4/.48)*Math.sin((t-.52)*Math.PI/.48));g.translate(-cx,-cy)
    }
    const frame=el.matches('section,.hud-panel,.notification,.mapButton,.square');
    const color=frame?'#211e36':el.matches('kbd')?'#f8e8cd':el.disabled?'#89869a':el===hovered?'#ffdf97':el.matches('#ok,#resumeButton')?'#ffce80':'#e8dbcb';
    if(frame){
     // Hand-cut, stepped silhouettes with short, stable brass inlays.
     const plate=(dx,dy,p,fill)=>{
      const a=Math.round(x)+dx+p,b=Math.round(y)+dy+p,l=Math.round(w)-2*p,m=Math.round(h)-2*p
      rect(a+5,b,l-12,m,fill);rect(a+2,b+2,l-6,m-5,fill)
      rect(a,b+5,l,m-12,fill);rect(a+4,b+m-5,l-8,3,fill)
     }
     plate(2,4,0,'#090713');plate(0,0,0,'#100e20')
     plate(0,0,1,'#866b66');plate(0,0,3,'#191628');plate(0,0,5,color)
     rect(x+8,y+1,Math.min(w*.39,85),1,'#e0b772')
     rect(x+4,y+4,Math.min(14,w*.22),1,'#b99574')
     rect(x+2,y+5,1,Math.min(h*.33,28),'#dcb278')
     rect(x+w-14,y+h-3,8,1,'#ce9566')
     for(let j=13;j<w-8;j+=19){
      const a=Math.floor(j*137%11)
      rect(x+j,y+1+(a%2),a*.52,1,a%3?'#553d4c':'#ab8f75')
      if(a%2)rect(x+w-j,y+h-3,3,2,'#4b3743')
     }
     if(el.matches('section')){
      for(const dir of [1,-1]){
       const l=dir===1?x+6:x+w-7,b=dir===1?y+6:y+h-6
       rect(l-2,b-2,5,5,'#7f5040');rect(l-1,b-1,3,3,'#f2c27d')
       for(let j=0;j<4;j++)rect(l+dir*(6+j*6),b,3,1,'#b0885a')
      }
     }
    }else relief(x,y,w,h,color,2);
    if(el.matches('.modal-box')){g.beginPath();g.rect(x+3,y+3,w-6,h-6);g.clip()}
    if(el.matches(':focus-visible')){g.strokeStyle='#695636';g.strokeRect(x+4,y+4,w-8,h-8)}
   }
   if(el.matches('button,input')&&el===document.activeElement){
    g.lineWidth=3;g.strokeStyle='#172152';g.strokeRect(x-3,y-3,w+6,h+6);
    g.lineWidth=2;g.strokeStyle='#ffce64';g.strokeRect(x-1,y-1,w+2,h+2)
   }
   if(el.id==='toast'){rect(x,y,w,h,'#ab9468');rect(x+1,y+1,w-2,h-2,'#181426')}
   if(el.id==='pauseButton'){rect(cx-8,cy-9,6,18,'#ffdd96');rect(cx+2,cy-9,6,18,'#ffdd96')}
   else if(el instanceof HTMLCanvasElement){if(el.id==='logo')g.imageSmoothingEnabled=false;g.drawImage(el,x,y,w,h)}
   else if(el.type==='checkbox'){
    rect(x,y,w,h,'#51505b');rect(x+2,y+2,w-3,h-3,'#efeee8');if(el.checked)rect(x+5,y+5,w-10,h-10,'#24746c')
   }else if(el.type==='range'){
    const pos=(w-16)*(el.value-el.min)/(el.max-el.min);
    rect(x,y,w,h,'#665f73');rect(x,y,pos+8,h,'#7dcbbd');relief(x+pos,cy-10,16,20,'#ffda91')
   }else{
    for(const node of el.childNodes){
     if(node.nodeType===1){render(node);continue}
     if(node.nodeType!==3||!node.data.trim())continue;
     const fontSize=parseFloat(style.fontSize);
     g.font=style.fontSize+' '+style.fontFamily;
     g.fillStyle=el.disabled?'#42414b':style.color;
     if(el.id==='logo'){g.shadowColor='#ad90ff66';g.shadowBlur=10}
     const range=document.createRange();
     for(const line of node.data.split(/\n/)){
      if(!line.trim())continue;
      const start=node.data.indexOf(line,range.startContainer===node?range.endOffset:0);
      range.setStart(node,start);range.setEnd(node,start+line.length);
      const rows=range.getClientRects();
      if(rows.length===1){
       const b=rows[0];g.fillText(line.trim(),b.x+b.width/2,b.y+b.height/2+fontSize*.03,Math.max(1,b.width+1))
      }else{
       for(let i=start;i<start+line.length;i++){
        range.setStart(node,i);range.setEnd(node,i+1);const b=range.getBoundingClientRect();
        g.fillText(node.data[i],b.x+b.width/2,b.y+b.height/2)
       }
      }
     }
    }
   }
   if(el.id==='langList'){
    const k=el.clientHeight/el.scrollHeight;
    rect(x+w-10,y,10,h,'#3a354a');rect(x+w-9,y+el.scrollTop*k,8,h*k,'#ffd77a')
   }
   g.restore()
  }
  for(const id of ['hud','logo','version','toast','mapOverlay','pauseOverlay','dialog','curtain'])render($(id));
  g.restore()
 }
 return {paint,source}
}
