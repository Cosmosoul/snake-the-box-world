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
  startMusic(){
    this.resume();if(!this.ctx||this.musicTimer)return;
    const ctx=this.ctx,bus=this.musicGain,beat=60/89/4;
    const tone=(m,t,d,amp,wave='sine')=>{
      const o=ctx.createOscillator(),e=ctx.createGain();
      o.type=wave;o.frequency.value=440*2**((m-69)/12);o.connect(e);e.connect(bus);
      e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(amp,t+(m>50?.032:.017));
      e.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.start(t);o.stop(t+d+.015)
    };
    const harmony=[[38,53,60,64,69],[43,53,59,64,69],[36,52,59,62,67],[41,52,57,60,67],
      [35,50,57,62,65],[40,50,56,62,65],[33,48,55,59,64],[45,55,61,65,71],
      [38,53,60,64,69],[43,53,59,62,69],[40,55,59,62,66],[45,55,61,64,71],
      [38,53,57,60,64],[37,52,55,59,64],[36,52,57,59,62],[33,49,55,58,64]];
    const lead=[[0,76,3,72,6,69,10,65,13,67],[2,71,5,74,11,76,14,71],[0,67,6,64,9,62,11,64],[4,69,7,72,12,76],
     [0,77,2,74,5,69,10,65,12,62],[3,68,6,71,9,77,14,74],[0,72,5,71,7,69,12,64],[6,67,10,70,13,73],
     [1,74,3,69,6,76,9,77,14,72],[1,71,6,67,8,69,11,74],[0,78,5,74,8,71,10,67,13,66],[2,64,5,67,9,73,12,76],
     [0,77,3,76,6,72,10,69,13,65],[2,64,4,67,9,71,14,67],[1,64,6,62,9,60,12,64],[2,61,5,64,10,70,14,73]];
    let n=0,at=ctx.currentTime+.08;
    // Keep the beat index and pitch in one table so a fill can never
    // schedule an oscillator with an undefined frequency.
    const sparse={0:0,10:0},normal={0:0,3:12,7:7,10:0,14:10},fill={0:0,5:12,7:7,12:0};
    this.musicTimer=setInterval(()=>{
      if(ctx.state!=='running'||this.inFilm)return;
      if(at<ctx.currentTime)at=ctx.currentTime+.018;
      while(at<ctx.currentTime+.30){
       const i=n%16,b=(n>>4)%16,cycle=Math.floor(n/256)%4,ch=harmony[b],a=lead[b],t=at+(i%2?.014:0);
       at+=beat;n++;
       const space=cycle===2||this.scene==='map'||this.scene==='menu';
       const bass=(space?sparse:cycle===3?fill:normal)[i];
       if(bass!==undefined){
        const root=ch[0]+(i===14&&b%2?12:bass);
        tone(root,t,i===0?.63:.34,.174,'triangle');tone(root-12,t,.32,.048)
       }
       if([0,6,11].includes(i))for(const note of ch.slice(1))tone(note,t+(note%5)*.005,i?.47:1.52,.037,'triangle');
       if((cycle!==2||b%4>1)&&this.scene!=='menu')for(let j=0;j<a.length;j+=2)if(i===a[j]){
        const m=a[j+1]+(cycle===3&&b%4===1?-12:0);
        tone(m,t,1.13,.094);tone(m+12,t,.38,.015);tone(m,t+.338,.67,.017);
        if(!space&&cycle===1&&j===0)tone(ch[2],t+.508,.84,.042);
        if(cycle===3&&j===2)tone(m-12,t+.17,.84,.031)
       }
       if(!space&&[0,7,10].includes(i))tone(35,t,.24,.095);
       if(!space&&[4,12].includes(i))this.noise(t,.18,1050,.043,bus);
       if(i%2===0&&!space)this.noise(t,i===14?.17:.09,4630,i%4?.016:.008,bus);
      }
    },48)
  }
};
