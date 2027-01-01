/* Starberry Studio. Original procedural samples and opening cue at 24 kHz.
   The same stereo PCM generator runs offline for the films and in a browser worker. */
function studioPCM(cue,seed=7){
 const hz=24000,opening=cue==='intro',film=opening;
 let secs=opening?6:1.28;
 let L=new Float32Array(secs*hz),R=new Float32Array(L.length),end=0;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const tau=Math.PI*2,sin=Math.sin,freq=m=>440*2**((m-69)/12);
 function voice(at,dur,amp,pan,f,attack=.004){
  const a=Math.round(at*hz),n=Math.min(Math.round(dur*hz),L.length-a),left=amp*Math.sqrt(.5-pan*.49),right=amp*Math.sqrt(.5+pan*.49);
  end=Math.max(end,a+n);
  for(let i=0;i<n;i++){
   const t=i/hz,v=f(t,i/n)*Math.min(1,t/attack,(n-i)/250);
   L[a+i]+=v*left;R[a+i]+=v*right
  }
 }
 function key(at,m,dur,amp,style=0,pan=0){
  let w=tau*freq(m);
  voice(at,dur,amp,pan,(t,u)=>{
   const a=t*w;
   if(style===1)return (sin(a)+.23*sin(2*a)+.09*sin(3*a))*Math.exp(-u*3.8);
   if(style===2)return (sin(a+.18*sin(28*t))+.45*sin(1.004*a)+.2*sin(2*a))*Math.sin(Math.PI*u)**1.6;
   if(style===3)return (sin(a+.035*sin(30*t))+.25*sin(2*a)*Math.exp(-u*5)+.07*sin(3*a))*(1-u)**1.7;
   return (sin(a+.5*sin(2*a)*Math.exp(-9*t))+.19*sin(a*3.003)*Math.exp(-13*t)+.09*sin(a*5.013)*Math.exp(-15*t))*Math.exp(-u*4.7)
  },style===3?.03:.006)
 }
 function dust(at,dur,amp,cut,pan=0,decay=6,attack=.003){
  let x=0,y=0;const k=1-Math.exp(-tau*cut/hz);
  voice(at,dur,amp,pan,(t,u)=>{x+=(rng()*2-1-x)*k;y+=(x-y)*k*.19;return (x-y)*Math.exp(-decay*u)},attack)
 }
 function sweep(at,dur,f,to,v,pan=0){
  let phase=0;
  voice(at,dur,v,pan,(t,u)=>{phase+=tau*(to+(f-to)*(1-u)**3)/hz;return sin(phase)*Math.exp(-4.5*u)})
 }
 if(opening){
  dust(.12,1.56,.15,2400,-.24,1,.8);
  for(let [i,m] of [91,88,84,81,76].entries())key(.31+i*.191,m,.59,.085+i*.011,0,-.55+i*.14);
  sweep(1.38,.26,228,74,.3);dust(1.38,.22,.34,680);
  for(let [i,m] of [50,57,62,66,69,76,81,86].entries())key(1.41+i*.052,m,2.56,.16-i*.011,0,(i-4)*.12);
  for(let [i,m] of [74,78,83,81].entries())key(2.52+[0,.17,.35,.73][i],m,2.2,.185,3);
  for(const m of [38,57,61,64,66])key(2.73,m,2.7,.074,2);
  key(3.28,93,1.72,.064)
 }else{
  const v=.84+rng()*.3,p=rng()*.23-.11;
  // A rounded attack and a separate release for wood, felt, air and glass.
  function hush(at,dur,vol,cut,pan=p){
   let a=0,b=0,c=0,dc=0;
   const k=1-Math.exp(-tau*cut/hz);
   voice(at,dur,vol,pan,(t,u)=>{
    a+=k*(rng()*2-1-a);b+=k*(a-b);c+=k*(b-c);dc+=.015*(c-dc);
    return (c-dc)*Math.sin(Math.PI*u)**1.43*(1-.42*u)
   },.019)
  }
  function felt(at,m,dur,vol,pan=p){
   const w=tau*freq(m);
   voice(at,dur,vol,pan,(t,u)=>Math.exp(-u*3.6)*(sin(w*t)+.14*sin(w*t*2.001)+.042*sin(w*t*3.02))*Math.sin(Math.min(1,t/.032)*Math.PI/2)**2,.018)
  }
  if(cue==='door'||cue==='seam'){
   const lift=cue==='door';
   hush(.001,.218*v,.145,420*v,p);
   hush(.025,.287*v,.067,780/v,-p);
   if(lift)felt(.026,47,.26,.034);
  }else if(cue==='shadow'||cue==='bump'){
   hush(0,.14*v,.113,390*v);
   felt(.009,cue==='shadow'?52:42,.147,.023);
  }else if(cue==='world'||cue==='crumble'||cue==='cut'||cue==='bomb'){
   const big=cue==='bomb',stone=cue==='crumble';
   const d=big?.76:stone?.4:cue==='world'?.31:.216;
   hush(0,d*.84,big?.7:.27,big?315:480*v);
   hush(.04,d,big?.3:.106,720/v,-p);
   if(big)voice(.012,.62,.144,0,(t,u)=>sin(tau*(57*t+1.45*(1-Math.exp(-t*38))))*Math.exp(-4*u),.018);
   else felt(.014,stone?38:cue==='world'?43:50,d,.056);
   if(stone||big)for(let j=0;j<6;j++)hush(.037+rng()*d*.65,.095+rng()*.11,.093,480+rng()*612,rng()-.5);
   if(cue==='cut')felt(.082,62,.21,.032,-p)
  }else{
   const phrases={glass:[60,67],portal:[54,61,69,76],bean:[66,71],undo:[64,57],dye:[57,62,71],relay:[57,66,74],save:[62,69,73,78],medal:[74,78,81,86],menu:[62],win:[50,57,66,74,81],complete:[50,57,66,71,74,81]};
   const list=phrases[cue]||[57],prize=['save','medal','win','complete'].includes(cue);
   const amp=prize?.119:cue==='glass'?.039:cue==='menu'?.056:.073;
   list.forEach((m,i)=>felt(i*(prize?.079:.056),m,prize?.62:.275,amp/(1+i*.25),p+(i%2?.11:-.11)));
   if(cue==='glass'||cue==='dye')hush(0,.154*v,.142,479/v);
   if(cue==='portal')hush(.012,.47,.245,980,.22)
  }
 }
 const length=film?L.length:end;
 for(let i=0;i<length;i++){
  if(film&&i>7861){L[i]+=R[i-7861]*.174;R[i]+=L[i-6587]*.169}
  const k=film?Math.min(1,(length-i)/hz):1;
  L[i]=Math.tanh(L[i]*1.25)*k;R[i]=Math.tanh(R[i]*1.25)*k
 }
 return [L.slice(0,length),R.slice(0,length)]
}
if(typeof module!=='undefined')module.exports=studioPCM;
