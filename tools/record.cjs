// Record successful, timestamped input. Sparse checkpoints are for seeking only.
const fs=require('node:fs'),V=require('../voyage'),D=require('../world-data')
const tour=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const v=new V(D),base=v.snapshot()
const actions=[],frames=[],marks=[],steps=[],seen=new Set(),rooms=[]
let ms=7000,n=0,until=0,last=-200
const mark=(name,t=ms)=>marks.push([Math.round(t),name])
const action=code=>actions.push([ms,code])
function checkpoint(){
 const s=v.snapshot(),dif={}
 for(const k of new Set([...Object.keys(base.objects),...Object.keys(s.objects)])){
  if(JSON.stringify(base.objects[k])!==JSON.stringify(s.objects[k]))dif[k]=s.objects[k]||null
 }
 delete s.objects
 for(const prop of ['shadows','cracks']){
  for(const k in s[prop])if(JSON.stringify(base[prop][k])===JSON.stringify(s[prop][k]))delete s[prop][k]
 }
 frames.push({t:ms,i:actions.length,s,dif,seen:[...seen]});last=n
}
const view=(full=false)=>{ms+=160;action(full?'wide':'map');ms+=2200;action('close');ms+=380}
mark('工作室片头',0);mark('出发')
for(const {part,p} of tour){
 if(/^zone/.test(part))mark(['Ⅰ  红砖','Ⅱ  传送','Ⅲ  影子','Ⅳ  世界箱'][part.at(-1)])
 if(['Z2.2','Z2.11','Z3.5'].includes(part))mark(({'Z2.2':'双蛇断身','Z2.11':'借影成箱','Z3.5':'断身跨室染色'})[part])
 if(part==='Z0.17')mark('染色瓶',ms-460)
 if(part==='overview')view()
 if(['Z3.2','Z3.11','Z3.20','I0.8','I1.8','I2.8','I3.8'].includes(part))mark(({'Z3.2':'跨室运箱','Z3.11':'换向接驳','Z3.20':'三室接力','I0.8':'爆破与换轨','I1.8':'断尾与影子接力','I2.8':'染色与传送','I3.8':'最后的换轨'})[part])
 if(part==='crossing'){mark('两岸长廊');view()}
 if(part==='trials'){mark('中央试炼');view(true)}
 if(part==='isles'){mark('世界重构',ms-2020);view(true)}
 if(part==='explore'){mark('二次探索');view(true)}
 if(/^star[0123]0$/.test(part))mark('秘室 '+(+part.slice(4)+1))
 for(const ch of p){
  if(ch==='m'){mark('地图反转');action('fold');if(!v.beginFold())throw Error('fold');ms+=2040;continue}
  if(!v.q.map&&ms>until&&n-last>=72)checkpoint()
  const prev=v.room(v.state.head),wasMap=!!v.q.map
  if(!v.move(V.directions['rdlu'.indexOf(ch)])||v.state.dead)throw Error(part)
  const k=v.room(v.state.head);seen.add(k);n++
  action(ch);steps.push(ms)
  let delay=prev!==k?330:wasMap?250:155
  if(prev!==k)rooms.push([ms,n,D.rooms[k].name])
  if(v.events.some(e=>['cut','dye','world','portal','bomb'].includes(e.type)))delay=Math.max(delay,265)
  if(D.milestones[prev]===k)delay=740
  const ev=v.events.find(e=>['rebirth','trial','seal','chest','feed','gem','ending','truth','enter','rune'].includes(e.type))
  if(ev){
   const type=ev.type
   if(type==='ending'||type==='truth'){
    mark(type==='ending'?'普通结局':'真结局',ms-440)
    if(type==='ending'){
     ms+=65400;action('again');delay=480
    }else{
     mark('最后的衔尾蛇',ms+15000)
     const lengths=JSON.parse(fs.readFileSync(__dirname+'/../epilogue.js','utf8').match(/const lengths=(\[[\d,]+\])/)[1])
     mark('片尾字幕',ms+15000+lengths.reduce((a,b)=>a+b,0)*1000)
     delay=64000+lengths.reduce((a,b)=>a+b,0)*1000+550
    }
   }else{
    delay=({rebirth:2140,chest:2060,feed:1200,seal:7110,gem:1340,enter:550,rune:570})[type]||2100
    if(type==='seal'||type==='chest')mark((type==='seal'?'神印 ':'宝箱 ')+(ev.i+1),ms-500)
   }
   until=ms+delay+150
  }
  ms+=delay
 }
}
if(!v.q.trueEnd||v.count!==100||v.state.steps!==steps.length)throw Error('incomplete')
console.log(n,ms,frames.length)
fs.writeFileSync(process.argv[3],JSON.stringify({actions,marks,frames,steps,rooms,duration:ms}))

