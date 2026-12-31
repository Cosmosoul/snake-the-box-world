/* Starberry Studio. Original procedural samples and film score at 24 kHz.
   The same stereo PCM generator runs offline for the films and in a browser worker. */
function studioPCM(cue,seed=7){
 const hz=24000,opening=cue==='intro',ending=cue==='end',film=opening||ending;
 let secs=opening?6:ending?64:cue==='firework'?1.48:1;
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
 function shell(at,p,vol){
  const pitch=.86+rng()*.28;
  dust(at,.34,1.55*vol,385,p,7);
  sweep(at,.54,109*pitch,41,.27*vol,p);
  dust(at+.012,.72,.54*vol,1460,p,6,.012);
  dust(at+.085,.94,.45*vol,560,-p,5,.042);
  for(let i=0;i<34;i++){
   const t=rng()**.85;
   dust(at+.07+t*.86,.018+rng()*.065,(1-t*.75)*(.04+rng()*.12)*vol,1800+rng()*3100,.5*p+rng()-.5,5,.001)
  }
  dust(at+.35,1,.17*vol,580,0,4,.09)
 }
 if(opening){
  dust(.12,1.56,.15,2400,-.24,1,.8);
  for(let [i,m] of [91,88,84,81,76].entries())key(.31+i*.191,m,.59,.085+i*.011,0,-.55+i*.14);
  sweep(1.38,.26,228,74,.3);dust(1.38,.22,.34,680);
  for(let [i,m] of [50,57,62,66,69,76,81,86].entries())key(1.41+i*.052,m,2.56,.16-i*.011,0,(i-4)*.12);
  for(let [i,m] of [74,78,83,81].entries())key(2.52+[0,.17,.35,.73][i],m,2.2,.185,3);
  for(const m of [38,57,61,64,66])key(2.73,m,2.7,.074,2);
  key(3.28,93,1.72,.064)
 }else if(ending){
  // 24 bars at 96 BPM. Six bars for the pull-back, a lift into the last
  // chorus, then the studio motif returns in a sparse electric piano coda.
  const bar=2.5,b=.625;
  const chords=[[38,54,57,61,64],[35,50,54,57,61],[31,50,54,57,59],[33,52,55,59,62],[31,50,54,57,61],[33,49,55,57,64],
   [38,52,54,57,61],[37,52,57,59,64],[35,50,54,57,61],[33,52,55,59,62],[31,50,54,57,59],[42,52,57,61,64],[40,50,55,59,62],[33,49,55,59,64],
   [38,54,57,61,64],[42,52,57,61,64],[43,54,57,59,62],[45,55,59,62,64],[35,50,54,57,61],[40,50,55,59,62],[31,50,54,57,59],[33,49,55,59,64],[38,52,54,57,61],[38,54,57,61,64]];
  const lines=[[74,78,83,81],[78,73,71],[69,71,74,78],[76,74,71,73],[74,76,78,81,83],[81,76,73],
    [69,74,78,76],[73,71,69],[66,69,73,74],[76,71,69,64],[67,71,78,76],[73,69,66],[67,71,74,78,76],[73,76,81],
    [86,81,78,76,78],[81,78,73,76],[79,83,86,81,78],[76,79,83,81],[78,81,85,86],[83,78,76,74],[71,74,78],[76,73,69],[74,78,83,81],[74]];
  for(let j=0;j<24;j++){
   const ch=chords[j],t=bar*j,peak=j>=14&&j<20,groove=j>=6&&j<21;
   for(let k=1;k<5;k++){
    key(t+(k-1)*.038,ch[k],j===23?5.9:2.85,.071,0,k%2?.4:-.4);
    if(j<21)key(t-.0,ch[k],3.1,peak?.049:.028,2,(k-2.5)*.46)
   }
   key(t,ch[0],j===23?4:2.55,.173,1);
   if(groove){
    for(let [i,p] of [0,1.75,2.5,3.5].entries())key(t+p*b,ch[0]+[0,7,12,7][i],.56,.082,1);
    for(let p of [0,2.5])sweep(t+p*b,.24,130,45,.15);
    for(let p of [1,3]){dust(t+p*b,.21,.18,1900);sweep(t+p*b,.13,202,147,.05)}
    for(let i=0;i<8;i++){dust(t+i*b/2,.091,.031,5500,i%2?.42:-.42);if(peak||j%2)key(t+i*b/2,ch[1+i%4]+12,.47,.051,0,i%2?.57:-.57)}
   }
   const notes=lines[j],offset=notes.length===5?[0,.75,1.5,2,3]:notes.length===4?[0,1,1.5,2.75]:[0,1.5,2.5];
   notes.forEach((m,i)=>{
    const at=t+b*offset[i],d=j===23?5.25:i===notes.length-1?1.45:(offset[i+1]-offset[i])*.84;
    key(at,m,d,peak?.167:.135,3,-.08);key(at+.016,m,1.07,.069,0,.26);
    if(peak)key(at+.08,m-12,d,.083,3,.14)
   })
  }
  for(let i=0;i<5;i++)key(.75+i*.21,69+([0,5,9,14,12][i]),1.1,.08);
  for(let i=0;i<13;i++)shell(4.82+i*.594,i%2?.63:-.63,i%3?.23:.37)
 }else{
  const v=.925+rng()*.15,p=rng()*.17-.085;
  if(cue==='firework')shell(0,p*8,.72);
  else if(['walk','shadow','push','world','bump','door','seam'].includes(cue)){
   const hard=['world','push','door'].includes(cue),d=hard?.185:.087;
   dust(0,d,hard?.39:.205,(hard?810:1220)*v,p,5);
   sweep(.002,d,(hard?164:213)*v,(hard?65:94)*v,hard?.151:.089,p);
   if(hard){dust(.033,d,.19,490*v,-p,3,.032);sweep(.094,.109,145*v,97,.091)}
   if(cue==='world'||cue==='door')key(.085,cue==='world'?45:57,.48,.114,1);
   if(cue==='shadow')key(.053,59,.21,.045);
   if(cue==='seam')dust(.017,.28,.16,1020,p,4,.045)
  }else if(cue==='bomb'||cue==='crumble'||cue==='cut'){
   const big=cue==='bomb';
   sweep(0,big?.51:.156,big?128:318,52,big?.33:.15);
   dust(0,big?.75:.23,big?1.3:.49,big?345:1050);
   for(let i=0;i<(cue==='cut'?3:11);i++)dust(.02+rng()**2*.28,.043+rng()*.07,.13,870+rng()*2200,rng()-.5);
   if(cue==='crumble')sweep(.17,.21,117,63,.1)
  }else{
   const phrases={glass:[72,79],portal:[54,61,69,76],bean:[71,76],undo:[69,62],dye:[62,69,76],relay:[57,66,74],save:[62,69,73,78],medal:[74,78,81,86],menu:[69],win:[50,57,66,74,81],complete:[50,57,66,71,74,81]};
   let list=phrases[cue]||[64],prize=['save','medal','win','complete'].includes(cue);
   list.forEach((m,i)=>key(i*(prize?.067:.043),m,prize?.66:.32,(prize?.182:.119)/(1+i*.23),0,p));
   if(cue==='glass'||cue==='dye')for(let i=0;i<3;i++)sweep(i*.038,.092,340*v+i*80,590*v,.064);
   if(cue==='portal')dust(.01,.47,.15,960,.24,2,.16)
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
