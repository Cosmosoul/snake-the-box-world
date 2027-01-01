/* Snake the Box. Music and sample attribution in credits.txt. */
const Save={data:{musicVol:.28,sfxVol:.4},save(){try{localStorage.setItem('snack-world-audio',JSON.stringify(this.data))}catch(e){}}};
try{Object.assign(Save.data,JSON.parse(localStorage.getItem('snack-world-audio')||'{}'))}catch(e){}
let pianoData;
window.addEventListener('pianoReady',e=>{
  pianoData=e.detail;
  if(AUDIO.ctx) AUDIO.loadPiano();
},{once:true});
const AUDIO = {
  async loadPiano(){
    if(!pianoData||this.decoding||this.bank.has('end'))return;
    this.decoding=true;
    try{
      const raw=Uint8Array.from(atob(pianoData),c=>c.charCodeAt(0));
      const track=await this.ctx.decodeAudioData(raw.buffer);
      this.bank.set('end',[track]);pianoData=null;
    }catch(err){console.warn('Piano decode failed',err)}
    finally{this.decoding=false}
  },
  loadCelebrations(){
    this.tracks=new Map();
    for(const [key,data] of Object.entries(victorySounds)){
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      this.tracks.set(key,this.ctx.decodeAudioData(bytes.buffer).then(buffer=>{
        this.bank.set(key,[buffer]);return buffer
      }).catch(err=>console.warn('Celebration decode failed',key,err)))
    }
  },
  ambience(context){
    if(!this.ctx)return;
    this.scene=context;
    const t=this.ctx.currentTime;
    this.arrangement.gain.cancelScheduledValues(t);
    this.arrangement.gain.setTargetAtTime(context==='menu'?.52:context==='map'?.61:.88,t,.18)
  },
  stopCelebration(){
    this.skyToken=null;this.cancel('sky',.12)
  },
  celebration(key,offset=0){
    if(!this.ctx||this.ctx.state!=='running')return;
    if(key==='room'){
      this.roomTake=!this.roomTake;
      if(!this.roomTake)key='room2'
    }
    this.stopCelebration();
    const token=this.skyToken={},start=this.ctx.currentTime;
    if(key!=='creditsSky'){
      const t=this.ctx.currentTime,g=this.arrangement.gain;
      g.cancelScheduledValues(t);g.setTargetAtTime(.58,t,.18);
      g.setTargetAtTime(.88,t+(key==='goal'?4.9:2.85),.5)
    }
    const play=clip=>{
      if(clip&&token===this.skyToken)
        this.emit('sky',clip,this.sfxGain,key==='creditsSky'?.435:key==='goal'?.43:.36,offset+this.ctx.currentTime-start)
    };
    if(this.bank.has(key))play(this.bank.get(key)[0]);
    else this.tracks?.get(key)?.then(play)
  },
  loadMotion(){
    const bytes=Uint8Array.from(atob(motionSounds.data),c=>c.charCodeAt(0));
    const sample=new DataView(bytes.buffer);
    for(const [key,cuts] of Object.entries(motionSounds.cuts)){
      this.bank.set(key,cuts.map(([start,len])=>{
        const b=this.ctx.createBuffer(2,len,44100);
        for(let c=0;c<2;c++){
          const ch=b.getChannelData(c);
          for(let i=0;i<len;i++)ch[i]=sample.getInt16((start+i)*4+2*c,true)/(32767*2.69)
        }
        return b
      }))
    }
  },
  bags:new Map(),
  nextMotion(key,bank){
    let bag=this.bags.get(key);
    if(!bag||!bag.length){
      bag=bank.slice();
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [bag[i],bag[j]]=[bag[j],bag[i]]
      }
      if(bag.at(-1)===this.recent.get(key))bag.reverse();
      this.bags.set(key,bag)
    }
    const out=bag.pop();this.recent.set(key,out);return out
  },
  ctx: null, master: null, musicGain: null, sfxGain: null,
  musicType: null, musicStep: 0, nextNoteTime: 0, musicTimer: null,
  init(){
    if(this.ctx) return;
    try{
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -8;
      this.comp.knee.value = 6;
      this.comp.ratio.value = 12;
      this.comp.attack.value = 0.003;
      this.comp.release.value = 0.25;
      this.comp.connect(this.ctx.destination);
      this.master = this.ctx.createGain();
      this.master.gain.value = 1.08;
      this.master.connect(this.comp);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = Save.data.musicVol; this.arrangement=this.ctx.createGain();
      this.musicGain.connect(this.arrangement);this.arrangement.connect(this.master);
      this.arrangement.gain.value=.88;
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = Save.data.sfxVol; this.filmBus=this.ctx.createGain();this.filmBus.gain.value=Save.data.musicVol;this.filmBus.connect(this.master);
      const hp=this.ctx.createBiquadFilter(),lp=this.ctx.createBiquadFilter();
      hp.type='highpass';hp.frequency.value=44;hp.Q.value=.45;
      lp.frequency.value=5950;lp.Q.value=.47;
      this.sfxGain.connect(hp);hp.connect(lp);lp.connect(this.master);this.prepare();
    }catch(e){ console.warn('Audio init failed', e); }
  },
  resume(){ this.init(); if(this.ctx && !document.hidden && ['suspended','interrupted'].includes(this.ctx.state)) this.ctx.resume().catch(()=>{}); },
  setMusicVol(v){ Save.data.musicVol = v; Save.save(); if(this.musicGain){this.musicGain.gain.setTargetAtTime(this.inFilm?0:v,this.ctx.currentTime,.035);this.filmBus.gain.setTargetAtTime(v,this.ctx.currentTime,.035)} },
  setSfxVol(v){ Save.data.sfxVol = v; Save.save(); if(this.sfxGain) this.sfxGain.gain.setTargetAtTime(v,this.ctx.currentTime,.025); },
  bank:new Map(),voices:new Map(),last:new Map(),recent:new Map(),
  prepare(){
    if(this.prepared)return;this.prepared=true;
    this.install=(name,list)=>{
      this.bank.set(name,list.map(a=>{const b=this.ctx.createBuffer(2,a[0].length,24000);a.forEach((ch,i)=>b.copyToChannel(ch,i));return b}))
    };
    this.install('intro',[studioPCM('intro')]);
    this.loadMotion();this.loadPiano();this.loadCelebrations();
    const workerText='const make='+studioPCM.toString()+';onmessage=e=>{for(const [name,n] of e.data){const set=Array.from({length:n},(_,i)=>make(name,17+7919*i));postMessage([name,set],set.flat().map(a=>a.buffer))}}';
    const names=Object.entries({bump:4,seam:4,menu:1,undo:1,shadow:4,cut:4,door:4,world:4,glass:5,portal:1,dye:3,bean:1,crumble:4,bomb:3,save:1,relay:1,medal:1,win:1,complete:1});
    const url=URL.createObjectURL(new Blob([workerText],{type:'text/javascript'}));
    const worker=new Worker(url);
    worker.onmessage=({data:[name,set]})=>{this.install(name,set);if(name==='complete'){worker.terminate();URL.revokeObjectURL(url)}};
    worker.postMessage(names)
  },
  cancel(group,ramp=.025){
    const v=this.voices.get(group);if(!v)return;
    const t=this.ctx.currentTime;
    v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,ramp/4);v.src.stop(t+ramp);this.voices.delete(group)
  },
  emit(group,buffer,bus,level,offset=0){
    if(!buffer||offset>=buffer.duration)return;
    this.cancel(group);
    const src=this.ctx.createBufferSource(),g=this.ctx.createGain();
    src.buffer=buffer;g.gain.value=level;src.connect(g);g.connect(bus);
    const voice={src,g};this.voices.set(group,voice);
    src.onended=()=>{src.disconnect();g.disconnect();if(this.voices.get(group)===voice)this.voices.delete(group)};
    src.start(0,Math.max(0,offset))
  },
  film(cue,offset=0){
    if(!this.ctx||this.ctx.state!=='running'||!this.bank.has(cue))return false;
    this.musicGain.gain.setTargetAtTime(0,this.ctx.currentTime,.055);
    if(cue==='end')this.celebration('creditsSky',offset);
    this.inFilm=true;this.emit('film',this.bank.get(cue)[0],this.filmBus,.91,offset);return true
  },
  finishFilm(){
    if(!this.ctx)return;
    this.stopCelebration();this.cancel('film',.26);this.inFilm=false;
    this.musicGain.gain.setTargetAtTime(Save.data.musicVol,this.ctx.currentTime,.23)
  },
  fx(name){
    const bank=this.bank.get(name);if(!bank||!this.ctx||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime,prize=['save','medal','win','complete'].includes(name);
    const frequent=['push','glass','walk','bump','shadow','seam'].includes(name);
    const bus=prize?'prize':frequent?'motion':'action';
    const gap=name==='bump'?.36:prize?.19:frequent?.071:.096;
    if(t-(this.last.get(bus)??-9)<gap||frequent&&t-(this.last.get('prize')??-9)<.135)return;
    this.last.set(bus,t);
    if(name==='walk'||name==='push'){
      this.emit('motion',this.nextMotion(name,bank),this.sfxGain,.76);
      return
    }
    const past=this.recent.get(name)||[],pool=bank.filter(x=>!past.includes(x));
    const chosen=pool[Math.floor(Math.random()*pool.length)];
    this.recent.set(name,[chosen,...past].slice(0,Math.min(3,bank.length-1)));
    if(prize)this.cancel('motion');
    this.emit(bus,chosen,this.sfxGain,frequent?.7:prize?.78:.74);
  },
  noise(time,dur,freq,volume,bus){
    const c=this.ctx;
    if(!this.buf){this.buf=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=this.buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
    const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=this.buf;f.type='bandpass';f.frequency.value=freq;f.Q.value=.72;
    g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(volume,time+.01);g.gain.exponentialRampToValueAtTime(.0001,time+dur);
    n.connect(f);f.connect(g);g.connect(bus);n.start(time,.07);n.stop(time+dur);
  },
  fracture(final){
    if(!this.ctx||this.ctx.state!=='running'||window.__clock?.scrub)return
    const t=this.ctx.currentTime
    this.noise(t,.41,760,.16,this.sfxGain)
    for(let i=0;i<5;i++)this.noise(t+i*.049,.12,1200+i*235,.055,this.sfxGain)
    for(const [i,m] of (final?[42,57,61,64,69,76]:[45,57,64,71]).entries()){
      const o=this.ctx.createOscillator(),e=this.ctx.createGain(),s=t+i*.064
      o.frequency.value=440*2**((m-69)/12)
      e.gain.setValueAtTime(.0001,s);e.gain.linearRampToValueAtTime(i?.084:.19,s+.01)
      e.gain.exponentialRampToValueAtTime(.0001,s+1.38)
      o.connect(e);e.connect(this.sfxGain);o.start(s);o.stop(s+1.4)
    }
  },
  startMusic(){
    this.resume();if(!this.ctx||this.musicTimer)return
    const update=ChamberScore.begin(this)
    update();this.musicTimer=setInterval(update,42)
  }
};
// The conductor keeps independent phrases alive only during a transition.
const ChamberScore=(()=>{
 // Tone centre, BPM, metre (sixteenths), groove, voicing, bass, harmonic steps, two-bar melodic cells
 const cues={
  title:[62,76,16,0,0,'0.10.0..', [0,3,5,4,2,3,1,4],['42.7..6.','..54..2.','1.3.6..4','2..1....']],
  seal:[60,70,12,0,4,'0..1..',[0,5,3,4,2,3,5,4],['4.6.9.','..7.6.','3..24.','1..0..']],
  brick:[60,96,16,1,1,'0..212.1',[0,3,1,4,2,5,1,4],['2.4.65.4','..72.34.','6.87.53.','..42..1.']],
  ice:[62,83,12,2,2,'0.2..1',[0,2,3,6,5,1,3,4],['7..469','..8.4.','..65.2','1..4..']],
  shade:[57,74,16,0,3,'0...21..',[0,5,1,4,0,2,3,6],['4..3..0.','..2.61..','..5.4.2.','3..0....']],
  forge:[57,108,14,3,1,'0.21.02',[0,3,6,2,5,1,3,4],['024..31','..6.24.','3.6..75','42..1..']],
  trial:[59,92,16,3,4,'01.02..1',[0,5,3,1,0,6,5,4],['0..4.6.3','..21..4.','6..73.1.','4.2...1.']],
  fold:[62,66,12,0,2,'0..2..',[0,1,5,3,2,1,3,4],['0...2.','4.7...','9..5..','4...1.']],
  axis:[60,89,16,1,4,'0..21..2',[0,1,2,3,5,4,1,4],['42..7.9.','..6.45..','2.3.6..4','1..20...']],
  return:[62,102,16,1,1,'0.211.02',[0,3,6,2,5,1,4,0],['..42.64.','7.6..42.','1.34..76','..54.2..']],
  rift:[64,79,12,2,3,'0.1..2',[0,3,5,1,0,6,2,4],['6..24.','7..6..','..2.40','3.1...']],
  dawn:[60,64,12,0,0,'0..1..',[0,2,3,4,5,3,1,0],['2.4.6.','7..6..','4..21.','0.....']]
 }
 const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10]
 function begin(audio){
  const ctx=audio.ctx,voices=[]
  const wave=[[1,.19,.06,.015],[1,.29,.095,.065,.02],[1,.09,.19,.04,.008],[1,.05,.033,.009],[1,.32,.12,.035]].map(a=>ctx.createPeriodicWave(new Float32Array(a.length+1),Float32Array.from([0,...a])))
  function note(m,t,d,a,bus,color,pan,attack=.018){
   const osc=ctx.createOscillator(),env=ctx.createGain(),lr=ctx.createStereoPanner()
   lr.pan.value=pan;osc.setPeriodicWave(wave[color]);osc.frequency.value=440*2**((m-69)/12)
   env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(a,t+attack)
   env.gain.exponentialRampToValueAtTime(.00001,t+d)
   osc.connect(env);env.connect(lr);lr.connect(bus);osc.start(t);osc.stop(t+d+.02)
   osc.onended=()=>{osc.disconnect();env.disconnect();lr.disconnect()}
  }
  function start(id,now){
   const [key,z]=id.split('/'),arr=cues[key]||cues.seal
   const [k,bpm,bar,style,tone,bass,progress,theme]=arr
   const intervals=['trial','rift','shade'].includes(key)?minor:['forge','ice','fold'].includes(key)?dorian:major
   const num=z===undefined?-1:+z,root=k+(num>=0?[2,0,-2,3][num]:0),rate=15/(bpm+(num>=0?[2,7,-4,10][num]:0))
   const bus=ctx.createGain();bus.gain.value=.00001;bus.connect(audio.musicGain)
   const pitch=i=>root+intervals[(i%7+7)%7]+12*Math.floor(i/7)
   const lead=num<0?tone:[1,2,3,4][num]
   let at=now+.045,n=0
   function play(){
    const i=n%bar,b=Math.floor(n/bar),era=(b>>3)%4,deg=progress[b%8]
    const t=at+(style===1&&i%2?.024:0)
    const sparse=era===2||audio.scene==='menu',amp=sparse?.78:1
    const step=bass[i/2]
    if(i===0||!sparse&&step&&step!=='.'&&style!==0){
     const low=pitch(deg+[0,4,7][+step])-24
     note(low<32?low+12:low,t,style?1.14:2.38,.165,bus,3,0,.035)
    }
    if(!i||style===1&&i===10&&!sparse){
     for(let j=0;j<4;j++){
      const m=pitch(deg+j*2),delay=style===2?j*rate*1.5:j*.017
      note(m>71?m-12:m,t+delay,style===1?1.44:3.22,.047*amp,bus,tone,(j-1.5)*.28,style===1?.033:.13)
     }
    }
    const phrase=theme[(b+(era===3?2:0))%4],v=phrase[i/2]
    if(v&&v!=='.'&&(!sparse||b%2)){
     const degree=Number(v)+(b%8>=4&&era===1?2:0)
     const m=pitch(degree)+(degree<3?12:0)
     note(m,t,style===3?1.03:1.95,.103,bus,lead,-.18,lead===3?.082:.018)
     note(m,t+rate*3,1.42,.022,bus,3,.46)
     if(lead===2)note(m+12,t,.62,.012,bus,0,.022)
    }
    if(era!==0&&i===bar-3&&b%2&&key!=='dawn')note(pitch(deg+4),t,1,.045,bus,0,.34)
    if(style&&!sparse){
     if(i===0||i===(style===3?6:8))note(37,t,.26,.101,bus,3,0)
     if(i===4||i===bar-4)audio.noise(t,.225,1120,.036,bus)
     if(i%4===2||style===1&&i===15)audio.noise(t,.09,3780,.013,bus)
    }
    at+=rate;n++
   }
   return {id,bus,theta:0,target:1,tick(t){at=Math.max(t+.012,at);while(at<t+.21)play()}}
  }
  let last=ctx.currentTime
  return ()=>{
   if(ctx.state!=='running'||audio.inFilm)return
   const t=ctx.currentTime,dt=Math.min(.15,t-last),want=audio.cue||'title'
   last=t
   if(!voices.some(v=>v.id===want))voices.push(start(want,t))
   for(const v of [...voices]){
    const up=v.id===want
    v.theta=Math.max(0,Math.min(1,v.theta+(up?1:-1)*dt/1.35))
    v.bus.gain.setTargetAtTime(Math.sin(v.theta*Math.PI/2)*.84,t,.037)
    if(!up&&v.theta===0){
     voices.splice(voices.indexOf(v),1);setTimeout(()=>v.bus.disconnect(),230)
    }else v.tick(t)
   }
  }
 }
 return {begin,cues}
})()

