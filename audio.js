/* Audio and SFX retained from the user's original Snake the Box. */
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
      this.master.gain.value = 2.4;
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
  sfxClick(){ this.resume(); this.playNote(660,0.06,'triangle',0.12); this.playNote(880,0.05,'sine',0.08,0.02); },
  sfxStep(){ this.playNote(180,0.03,'sine',0.03); },
  sfxPush(){ this.resume(); this.playNote(140,0.12,'sine',0.12); this.playNote(110,0.15,'sine',0.08,0.02); },
  sfxBean(){ this.resume(); this.playNote(880,0.08,'sine',0.09); this.playNote(1320,0.1,'sine',0.07,0.05); },
  sfxPortal(){ this.resume(); this.playNote(400,0.05,'sine',0.08); this.playNote(800,0.2,'sine',0.1,0.03); this.playNote(1200,0.15,'sine',0.06,0.08); },
  sfxUndo(){ this.resume(); this.playNote(500,0.08,'sine',0.07); this.playNote(350,0.12,'sine',0.06,0.05); },
  sfxWin(){ this.resume(); [523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>this.playNote(f,0.35,'triangle',0.14,i*0.1)); },
  sfxLose(){ this.resume(); [440,392,330,262].forEach((f,i)=>this.playNote(f,0.4,'sine',0.12,i*0.15)); },
  sfxBomb(){
    this.resume();
    this.playNote(80,0.3,'sawtooth',0.12);
    this.playNote(120,0.2,'sine',0.1,0.05);
    if(this.ctx){
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate*0.3, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for(let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/d.length, 2);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const g = this.ctx.createGain(); g.gain.value = 0.15;
      src.connect(g); g.connect(this.sfxGain); src.start();
    }
  },
  startMusic(type){
    this.resume();
    if(this.musicType === type) return;
    this.stopMusic();
    this.musicType = type;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.scheduler();
  },
  stopMusic(){
    if(this.musicTimer) clearTimeout(this.musicTimer);
    this.musicTimer = null; this.musicType = null;
  },
  scheduler(){
    if(!this.musicType) return;
    // 高难局内：76 BPM，推进感强；高难选关：46 BPM，空旷压抑；普通：88 BPM
    const bpm = this.musicType === 'menu' ? 60
      : (this.musicType === 'hard' ? 76
      : (this.musicType === 'hardmap' ? 46 : 88));
    const stepDur = 60 / bpm / 4;
    while(this.nextNoteTime < this.ctx.currentTime + 0.2){
      this.scheduleStep(this.musicType, this.musicStep, this.nextNoteTime);
      this.musicStep++;
      this.nextNoteTime += stepDur;
    }
    this.musicTimer = setTimeout(() => this.scheduler(), 50);
  },
  scheduleStep(type, idx, when){
    if(type === 'menu'){
      const mel = [0,-1,-1,2,-1,-1,4,-1,2,-1,0,-1,-1,3,-1,5,-1,2,-1,-1,4,-1,1,-1,0,-1,-1,2,-1,-1,3,-1];
      const notes = [261.63,329.63,392.00,440.00,523.25,659.25];
      const s = idx % mel.length; const m = mel[s];
      if(m >= 0) this.playMusic(notes[m], 1.2, 'sine', 0.06, when);
      if(s % 8 === 0) this.playMusic(s < 16 ? 130.81 : 174.61, 2.0, 'sine', 0.035, when);
    } else if(type === 'game'){
      const s = idx % 32;
      if(s % 8 === 0){
        const bass = [130.81,146.83,174.61,164.81];
        this.playMusic(bass[(s/8)|0], 0.8, 'triangle', 0.03, when);
      }
      const mel = [523.25,-1,587.33,-1,659.25,-1,587.33,-1,523.25,-1,440.00,-1,392.00,-1,440.00,-1,523.25,-1,587.33,-1,659.25,-1,783.99,-1,659.25,-1,587.33,-1,523.25,-1,-1,-1];
      const n = mel[s];
      if(n > 0) this.playMusic(n, 0.3, 'sine', 0.05, when);
    } else if(type === 'hard'){
      // 高难局内 BGM：a 和声小调，76 BPM。
      // 低音推进 + 心跳 + 一条成句的旋律（A-B-C-E-D-C-B-G#-A），有明确的起承转合。
      const s = idx % 64;
      // 1) 低频铺底：每 32 步换根音（A1 / C2）
      if(s % 32 === 0){
        const roots = [55.00, 65.41];
        const root = roots[((idx/32)|0) % 2];
        this.playMusic(root, 5.6, 'sine', 0.055, when);
        this.playMusic(root*1.007, 5.2, 'sine', 0.030, when);   // 微失谐 → 毛刺感
      }
      // 2) 心跳：每 8 步一记，第 3 步补一记更轻的
      if(s % 8 === 0) this.playMusic(41.20, 0.40, 'sine', 0.060, when);
      if(s % 8 === 3) this.playMusic(41.20, 0.26, 'sine', 0.032, when);
      // 3) 推进脉冲：每 4 步一个短促低音，A2 / E2 交替，制造"逼近"的紧张感
      if(s % 4 === 0) this.playMusic((s % 8 === 0) ? 110.00 : 82.41, 0.20, 'triangle', 0.028, when);
      // 4) 主旋律：两小节一句，音高走向清晰
      const HMEL = {
        0:[440.00,1.00], 4:[493.88,0.55], 8:[523.25,0.85], 12:[659.25,0.65],
        16:[587.33,0.80], 20:[523.25,0.55], 24:[493.88,1.05], 28:[415.30,0.90],
        32:[440.00,1.15], 36:[659.25,0.55], 40:[698.46,0.80], 44:[659.25,0.55],
        48:[587.33,1.00], 52:[523.25,0.55], 56:[493.88,0.70], 60:[440.00,1.40]
      };
      const hm = HMEL[s];
      if(hm){
        this.playMusic(hm[0], hm[1], 'triangle', 0.062, when);        // 主声部
        this.playMusic(hm[0]*1.006, hm[1]*0.9, 'sine', 0.022, when);  // 微失谐副声部
        this.playMusic(hm[0]*0.5, hm[1]*1.15, 'sine', 0.030, when);   // 低八度垫底
      }
    } else if(type === 'hardmap'){
      // 高难选关 BGM：d 小调八音盒，46 BPM。
      // 音符稀疏但旋律清楚（D-A-F-E-D-C-Bb-A），比局内安静，营造"空旷回响"的压迫感。
      const s = idx % 64;
      if(s % 32 === 0){
        this.playMusic(73.42, 9.0, 'sine', 0.045, when);        // D2 长音铺底
        this.playMusic(73.90, 8.4, 'sine', 0.024, when);        // 微失谐
      }
      const MMEL = {
        0:[587.33,1.90], 8:[440.00,1.50], 16:[698.46,1.70], 24:[659.25,1.30],
        32:[587.33,2.10], 40:[523.25,1.30], 48:[466.16,1.50], 56:[440.00,2.30]
      };
      const mm = MMEL[s];
      if(mm){
        this.playMusic(mm[0], mm[1], 'sine', 0.060, when);           // 八音盒主音
        this.playMusic(mm[0]*2, mm[1]*0.7, 'sine', 0.018, when);     // 泛音，金属质感
        this.playMusic(mm[0]*0.5, mm[1]*1.1, 'triangle', 0.020, when); // 低八度
      }
      // 远处的一声闷响，增加空旷感
      if(s === 28 || s === 60) this.playMusic(55.00, 1.6, 'sine', 0.030, when);
    }
  },
  playMusic(freq, dur, type, vol, when){
    const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, when + dur);
    osc.connect(g); g.connect(this.musicGain);
    osc.start(when); osc.stop(when + dur + 0.05);
  }
};
