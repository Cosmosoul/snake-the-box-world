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
 window.addEventListener('keydown',()=>{hovered=null},true);
 document.addEventListener('focusin',e=>{if(e.target!==hovered)hovered=null});
 document.addEventListener('pointerleave',()=>hovered=null);
 function paint(g,dpr,now){
  g.clearRect(0,0,g.canvas.width,g.canvas.height);
  g.save();g.setTransform(dpr,0,0,dpr,0,0);g.textBaseline='middle';g.textAlign='center';
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function pointer(x,cy){
   rect(x,cy-5,10,10,'#fff0cd');rect(x+6,cy-3,2,4,'#211b25')
   rect(x-6,cy,4,5,'#ed6350');rect(x-6,cy-6,4,4,'#d59048')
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
   if(el.classList.contains('overlay'))rect(x,y,w,h,'#050710df')
   if(el.id==='langList'){rect(x,y,w,h,'#111528');g.beginPath();g.rect(x,y,w,h);g.clip()}
   if(el.matches('button,.hud-panel,.modal-box,.mapWindow,.notification,kbd')){
    if(el.matches('#idle kbd')){
     const t=(now%2650)/2650;g.translate(cx,cy);g.rotate(t<.52?0:.103*Math.sin((t-.52)*Math.PI*4/.48)*Math.sin((t-.52)*Math.PI/.48));g.translate(-cx,-cy)
    }
    const current=el===(hovered?.getClientRects().length?hovered:document.activeElement)
    if(el.matches('section,.notification')){
     rect(x,y,w,h,'#15192a')
     if(el.matches('section')){
      const header=el.querySelector('h2')
      if(header?.getClientRects().length){
       const a=header.getBoundingClientRect()
       rect(x+16,a.bottom+4,w-32,1,'#333747')
      }
     }
    }else if(el.matches('kbd')){
     rect(x,y+2,w,h,'#896351');rect(x,y,w,h,'#f6dfb7')
    }else if(el.matches('button')){
     if(el.matches('.mapButton,.square')){
      if(current)rect(x,y+h-2,w,2,'#ffc16b')
     }else{
      const primary=el.matches('#resumeButton,#ok')
      const col=el.disabled?'#191d2b':current?'#404052':primary?'#713938':'#22273a'
      rect(x,y,w,h,col)
      if(current){
       rect(x,y,3,h,'#ffc078')
       if(el.closest('.modal-actions')&&w>154&&el.textContent.length*parseFloat(style.fontSize)<w-60)pointer(x+14,cy)
      }
      if(el.matches('[aria-selected=true]'))rect(x+w-10,cy-3,6,6,'#8fe8c6')
     }
    }
    if(el.matches('.modal-box')){g.beginPath();g.rect(x,y,w,h);g.clip()}
   }
   if(el.id==='toast')rect(x,y,w,h,'#111523')
   if(el.id==='coin')g.imageSmoothingEnabled=false
   if(el.id==='pauseButton'){rect(cx-8,cy-9,6,18,'#ffdd96');rect(cx+2,cy-9,6,18,'#ffdd96')}
   else if(el instanceof HTMLCanvasElement){if(el.id==='logo')g.imageSmoothingEnabled=false;g.drawImage(el,x,y,w,h)}
   else if(el.type==='checkbox'){
    rect(x,cy-7,w,14,'#363d51')
    rect(el.checked?x+w-12:x,cy-7,12,14,el.checked?'#87dcb7':'#b8b1ae')
    if(el===document.activeElement)rect(x,cy+10,w,2,'#ffca78')
   }else if(el.type==='range'){
    const pos=(w-12)*(el.value-el.min)/(el.max-el.min)
    rect(x,cy-2,w,4,'#363d51');rect(x,cy-2,pos+6,4,el.disabled?'#5a5f6c':'#98d9bb')
    rect(x+pos,cy-7,12,14,el===document.activeElement?'#ffd078':el.disabled?'#7b7b8b':'#f5e3c7')
   }else{
    for(const node of el.childNodes){
     if(node.nodeType===1){render(node);continue}
     if(node.nodeType!==3||!node.data.trim())continue;
     const fontSize=parseFloat(style.fontSize);
     g.font=style.fontSize+' '+style.fontFamily;
     g.fillStyle=el.disabled?'#85899b':style.color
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
    rect(x+w-4,y+el.scrollTop*k,3,h*k,'#ffd77a')
   }
   g.restore()
  }
  for(const id of ['hud','logo','version','toast','mapOverlay','pauseOverlay','dialog','curtain'])render($(id));
  g.restore()
 }
 return {paint,source}
}
