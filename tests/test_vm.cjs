const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8');
const els=new Map();
const noop=()=>{};
function style(){return new Proxy({setProperty:noop,removeProperty:noop},{get:(t,k)=>t[k]??'',set:(t,k,v)=>(t[k]=v,true)})}
function context(){const grad={addColorStop:noop};return new Proxy({canvas:{width:1280,height:800},createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:s=>({width:String(s).length*8}),getImageData:()=>({data:new Uint8ClampedArray(16)}),createImageData:()=>({data:new Uint8ClampedArray(16)}),getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})},{get:(t,k)=>t[k]??noop,set:(t,k,v)=>(t[k]=v,true)})}
class El{constructor(id=''){this.id=id;this.style=style();this.classList={add:noop,remove:noop,toggle:noop,contains:()=>false};this.dataset={};this.children=[];this.innerHTML='';this.textContent='';this.width=1280;this.height=800;this.clientWidth=1280;this.clientHeight=800;this.offsetWidth=1280;this.offsetHeight=800;this.value='50';this.hidden=false;this.tagName='DIV';this._c=context();}appendChild(e){this.children.push(e);if(e.id)els.set(e.id,e);return e}removeChild(){}addEventListener(){}removeEventListener(){}getContext(t){return t==='webgl'?null:this._c}querySelector(s){return el(s)}querySelectorAll(){return []}setAttribute(k,v){this[k]=v}getAttribute(){return null}hasAttribute(){return false}removeAttribute(){}closest(){return null}focus(){}blur(){}click(){}getBoundingClientRect(){return {width:1280,height:800,left:0,right:1280,top:0,bottom:800}}toDataURL(){return ''} }
function el(id){if(!els.has(id))els.set(id,new El(id));return els.get(id)}
const store={}; const document={body:el('body'),head:el('head'),documentElement:el('html'),createElement:t=>new El(),getElementById:s=>el(s),querySelector:s=>el(s),querySelectorAll:s=>[],addEventListener:noop,removeEventListener:noop,readyState:'complete',fullscreenElement:null,hidden:false};
const errs=[];const c={window:null,document,console:{log:noop,warn:noop,error:(...m)=>errs.push(m.map(String).join(' '))},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v},removeItem:k=>delete store[k]},navigator:{language:'en-US',userAgent:'Node test',getGamepads:()=>[]},performance:{now:()=>Date.now()},devicePixelRatio:1,innerWidth:1280,innerHeight:800,outerWidth:1280,outerHeight:800,screen:{width:1280,height:800},location:{href:'file:///test'},requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,addEventListener:noop,removeEventListener:noop,getComputedStyle:()=>style(),MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}disconnect(){}},Element:El,HTMLElement:El,HTMLCanvasElement:El,Image:class{},structuredClone:global.structuredClone,confirm:()=>true,alert:noop,matchMedia:()=>({matches:false,addEventListener:noop}),Uint8ClampedArray,Uint8Array,Float32Array,Math,Date,JSON,Map,Set,Array,Object,Promise,parseInt,parseFloat};
c.window=c;c.globalThis=c;vm.createContext(c);
let n=0;for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){const src=/src="([^"]+)"/.exec(m[1]);const code=src?fs.readFileSync(root+'/'+src[1],'utf8'):m[2];n++;try{vm.runInContext(code,c,{filename:src?src[1]:'inline'+n+'.js',timeout:10000});}catch(e){console.error('SCRIPT',n,src?.[1],e.stack.slice(0,1800));if(src?.[1]==='world.js'||src?.[1]==='world-data.js')throw e;}}
const run=s=>vm.runInContext(s,c,{timeout:60000});
console.log('boot',run('typeof WORLD'),Object.keys(c.WORLD_DATA.folds).length);
run('WORLD.test.start()');console.log('start',run('WORLD.test.state()'));
const mv=seq=>run(''+JSON.stringify(seq)+'.map(d=>WORLD.test.move(d))');
console.log('moved',mv(['right','left']),run('WORLD.test.state()'));
console.log('errors',errs.slice(0,10));
module.exports={c,run,mv,errs};
