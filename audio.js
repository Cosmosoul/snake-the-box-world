/* Original score for Snake the Box. Local Web Audio instruments. */
const Save={data:{musicVol:.28,sfxVol:.4},save(){try{localStorage.setItem('snack-world-audio',JSON.stringify(this.data))}catch(e){}}};
try{Object.assign(Save.data,JSON.parse(localStorage.getItem('snack-world-audio')||'{}'))}catch(e){}
const AUDIO = {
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
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = Save.data.musicVol; this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = Save.data.sfxVol; this.filmBus=this.ctx.createGain();this.filmBus.gain.value=Save.data.musicVol;this.filmBus.connect(this.master);
      const hp=this.ctx.createBiquadFilter(),lp=this.ctx.createBiquadFilter();
      hp.type='highpass';hp.frequency.value=44;hp.Q.value=.45;
      lp.frequency.value=5950;lp.Q.value=.47;
      this.sfxGain.connect(hp);hp.connect(lp);lp.connect(this.master);this.prepare();
    }catch(e){ console.warn('Audio init failed', e); }
  },
  resume(){ this.init(); if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setMusicVol(v){ Save.data.musicVol = v; Save.save(); if(this.musicGain){this.musicGain.gain.setTargetAtTime(this.inFilm?0:v,this.ctx.currentTime,.035);this.filmBus.gain.setTargetAtTime(v,this.ctx.currentTime,.035)} },
  setSfxVol(v){ Save.data.sfxVol = v; Save.save(); if(this.sfxGain) this.sfxGain.gain.value = v; },
  bank:new Map(),voices:new Map(),last:new Map(),recent:new Map(),
  prepare(){
    if(this.prepared)return;this.prepared=true;
    this.install=(name,list)=>{
      this.bank.set(name,list.map(a=>{const b=this.ctx.createBuffer(2,a[0].length,24000);a.forEach((ch,i)=>b.copyToChannel(ch,i));return b}))
    };
    this.install('intro',[studioPCM('intro')]);
    const workerText='const make='+studioPCM.toString()+';onmessage=e=>{for(const [name,n] of e.data){const set=Array.from({length:n},(_,i)=>make(name,17+7919*i));postMessage([name,set],set.flat().map(a=>a.buffer))}}';
    const names=Object.entries({walk:9,push:8,bump:4,seam:4,menu:1,undo:1,shadow:4,cut:4,door:4,world:4,glass:5,portal:1,dye:3,bean:1,crumble:4,bomb:3,save:1,relay:1,medal:1,firework:5,win:1,complete:1,end:1});
    const url=URL.createObjectURL(new Blob([workerText],{type:'text/javascript'}));
    const worker=new Worker(url);
    worker.onmessage=({data:[name,set]})=>{this.install(name,set);if(name==='end'){worker.terminate();URL.revokeObjectURL(url)}};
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
    this.inFilm=true;this.emit('film',this.bank.get(cue)[0],this.filmBus,.91,offset);return true
  },
  finishFilm(){
    if(!this.ctx)return;
    this.cancel('film',.26);this.inFilm=false;
    this.musicGain.gain.setTargetAtTime(Save.data.musicVol,this.ctx.currentTime,.23)
  },
  fx(name){
    const bank=this.bank.get(name);if(!bank||!this.ctx||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime,fire=name==='firework',prize=['save','medal','win','complete'].includes(name);
    const frequent=['push','glass','walk','bump','shadow','seam'].includes(name);
    const bus=fire?'sky':prize?'prize':frequent?'motion':'action';
    const gap=fire?.41:name==='bump'?.36:prize?.19:frequent?.071:.096;
    if(t-(this.last.get(bus)??-9)<gap||frequent&&t-(this.last.get('prize')??-9)<.135)return;
    this.last.set(bus,t);
    const past=this.recent.get(name)||[],pool=bank.filter(x=>!past.includes(x));
    const chosen=pool[Math.floor(Math.random()*pool.length)];
    this.recent.set(name,[chosen,...past].slice(0,Math.min(3,bank.length-1)));
    if(prize)this.cancel('motion');
    const group=fire?'sky'+(this.skyIndex=1-(this.skyIndex||0)):bus;
    this.emit(group,chosen,this.sfxGain,fire?.72:frequent?.76:1);
  },
  noise(time,dur,freq,volume,bus){
    const c=this.ctx;
    if(!this.buf){this.buf=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=this.buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
    const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=this.buf;f.type='bandpass';f.frequency.value=freq;f.Q.value=.72;
    g.gain.setValueAtTime(volume,time);g.gain.exponentialRampToValueAtTime(.0001,time+dur);
    n.connect(f);f.connect(g);g.connect(bus);n.start(time,.07);n.stop(time+dur);
  },
  startMusic(){
    this.resume();if(!this.ctx||this.musicTimer)return;
    const ctx=this.ctx,bus=this.musicGain,beat=60/89/4;
    const tone=(m,t,d,amp,wave='sine')=>{
      const o=ctx.createOscillator(),e=ctx.createGain();
      o.type=wave;o.frequency.value=440*2**((m-69)/12);o.connect(e);e.connect(bus);
      e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(amp,t+.012);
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
    this.musicTimer=setInterval(()=>{
      if(ctx.state!=='running'||this.inFilm)return;
      if(at<ctx.currentTime)at=ctx.currentTime+.015;
      while(at<ctx.currentTime+.16){
       const i=n%16,b=(n>>4)%16,cycle=Math.floor(n/256)%4,ch=harmony[b],a=lead[b],t=at+(i%2?.014:0);
       if([0,3,7,10,14].includes(i)){
        const root=ch[0]+({0:0,3:12,7:7,10:0,14:b%2?10:12}[i]);
        tone(root,t,i===0?.63:.34,.23,'triangle');tone(root-12,t,.28,.062)
       }
       if([0,6,11].includes(i))for(const note of ch.slice(1))tone(note,t+(note%5)*.005,i?.47:1.32,.046,'triangle');
       if(cycle!==2||b%4>1)for(let j=0;j<a.length;j+=2)if(i===a[j]){
        const m=a[j+1]+(cycle===3&&b%4===1?-12:0);
        tone(m,t,.89,.106);tone(m+12,t,.23,.025);tone(m,t+.32,.42,.017)
       }
       if([0,7,10].includes(i))tone(35,t,.22,.14);
       if([4,12].includes(i))this.noise(t,.133,1550,.085,bus);
       if(i%2===0&&cycle!==2)this.noise(t,i===14?.14:.055,8200,i%4?.041:.019,bus);
       at+=beat;n++;
      }
    },48)
  }
};
