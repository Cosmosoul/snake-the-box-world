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
      this.master.gain.value = 1.25;
      this.master.connect(this.comp);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = Save.data.musicVol; this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = Save.data.sfxVol; this.sfxGain.connect(this.master);
    }catch(e){ console.warn('Audio init failed', e); }
  },
  resume(){ this.init(); if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setMusicVol(v){ Save.data.musicVol = v; Save.save(); if(this.musicGain) this.musicGain.gain.value = v; },
  setSfxVol(v){ Save.data.sfxVol = v; Save.save(); if(this.sfxGain) this.sfxGain.gain.value = v; },
  playNote(freq, dur, type, vol, delay, dest){
    if(!this.ctx) return;
    const t = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.1, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(dest || this.sfxGain);
    osc.start(t); osc.stop(t + dur + 0.05);
  },
  fx(name){
    if(!this.ctx||!this.sfxGain)return;
    const t=this.ctx.currentTime;
    if(this.lastFx===name&&t-this.fxTime<(name==='bump'?.32:.075))return;
    this.fxTime=t;this.lastFx=name;
    if(name==='firework'){
      this.noise(t,.19,180,.21,this.sfxGain);
      this.noise(t+.03,.35,1950,.055,this.sfxGain);
      for(let i=1;i<5;i++)this.noise(t+.055*i,.068,2900+i*520,.026,this.sfxGain);
      return
    }
    const specs={
      walk:[125,62,.055,.045],push:[150,52,.122,.12],glass:[1240,890,.13,.058],bump:[83,57,.07,.025],
      portal:[310,790,.24,.07],world:[90,255,.26,.1],bean:[530,857,.105,.089],undo:[414,207,.095,.055],
      crumble:[238,48,.32,.092],dye:[602,944,.16,.076],relay:[252,480,.16,.08],bomb:[160,27,.34,.16],
      cut:[420,110,.135,.088],save:[660,880,.24,.067],medal:[660,1320,.4,.07],menu:[450,669,.11,.07],
      seam:[155,255,.12,.05],win:[330,660,.46,.09],complete:[550,1100,.65,.09],shadow:[285,149,.1,.054],
      door:[195,80,.18,.074],return:[392,594,.28,.075]
    };
    const [a,b,d,v]=specs[name]||specs.walk;
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=['walk','push','crumble','world','bomb','door'].includes(name)?'triangle':'sine';
    o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d*.76);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(this.sfxGain);o.start(t);o.stop(t+d+.01);
    if(['bomb','cut','crumble','push','door'].includes(name))this.noise(t,d*.8,name==='bomb'?390:1700,v*.65,this.sfxGain);
    if(name==='crumble'){
     this.noise(t+.054,.09,2650,.036,this.sfxGain);
     this.noise(t+.214,.18,380,.045,this.sfxGain)
    }
    if(['save','medal','win','complete','glass','relay'].includes(name))
     this.playNote(b*1.5,d*.86,'sine',v*.46,d*.36,this.sfxGain);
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
      if(ctx.state!=='running')return;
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
