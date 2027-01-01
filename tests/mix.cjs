// Exercise the score scheduler on a simulated Web Audio clock, including rapid turns.
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'..','audio.js'),'utf8')
const score=vm.runInNewContext(source.slice(source.indexOf('const ChamberScore='))+';ChamberScore',{setTimeout:f=>f()})
let notes=0
function finite(...xs){for(const x of xs)assert(Number.isFinite(x))}
function node(){return {gain:{setValueAtTime:finite,linearRampToValueAtTime:finite,exponentialRampToValueAtTime:finite,setTargetAtTime:finite},pan:{},connect(){},disconnect(){}}}
const ctx={currentTime:0,state:'running',createPeriodicWave(){return{}},createGain:node,createStereoPanner:node,
 createOscillator(){return {...node(),frequency:{},setPeriodicWave(w){assert(w)},start(t){finite(t,this.frequency.value);assert(t>=ctx.currentTime);notes++},stop:finite}}}
const audio={ctx,musicGain:node(),noise:(t,d,f,v)=>finite(t,d,f,v)}
const tick=score.begin(audio)
function advance(cue,n){audio.cue=cue;for(let i=0;i<n;i++){ctx.currentTime+=.042;tick()}}
const list=[...Object.keys(score.cues),...[0,1,2,3].flatMap(i=>['axis/'+i,'return/'+i])]
for(const name of list){const before=notes;advance(name,3000);assert(notes>before+100)}
audio.inFilm=true
const before=notes
advance('title',300);assert.equal(notes,before)
audio.inFilm=false
for(const name of list)advance(name,3)
advance('title',120)
console.log(list.length,'arrangements,',notes,'notes')
