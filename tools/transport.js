// Compiled into the replay page only, in the scope of the game renderer.
{
 const clock=window.__clock
 let i=0,tape,sounding=false
 function audio(on){
  sounding=clock.audible=on
  if(on){
   AUDIO.resume()
   AUDIO.startMusic()
  }else AUDIO.ctx?.suspend?.()?.catch(()=>{})
 }
 function rewind(target){
  const f=tape.frames.findLast(frame=>frame.t<=target-6200)
  clock.t=f?.t||0
  if(AUDIO.voices instanceof Map)for(const group of [...AUDIO.voices.keys()])AUDIO.cancel(group,.01)
  AUDIO.finishFilm()
  movie=null;skipSince=null;filmScreen.style.opacity='';filmScreen.hidden=true
  $('#hud').style.opacity='';$('#skip').hidden=true;$('#toast').hidden=true
  document.body.classList.remove('folding')
  title();lastRoom=null;doorAnim={};effects=[];particles=[];falls=[];movingHead=slide=null
  if(!f){i=0;startFilm('intro');return}
  i=f.i
  const s=game.state
  const shadows=s.shadows,cracks=s.cracks
  Object.assign(s,clone(f.s))
  s.shadows=Object.assign(shadows,s.shadows);s.cracks=Object.assign(cracks,s.cracks)
  for(const [k,o] of Object.entries(f.dif)){
   if(o)s.objects[k]=clone(o);else delete s.objects[k]
  }
  game.recompute()
  for(const id of f.seen){
   const r=D.rooms[id];if(r.entry)visited.add(r.entry)
  }
  syncCount();reveal();idle=clock.t
 }
 function settle(ms){
  clock.t=ms
  if(movie&&ms-movie.start>=(movie.mode==='intro'?6000:64000+(movie.truth?Ouroboros.end*1000:0)))stopFilm()
  if(flights.length&&ms>=flights.at(-1).at+flights.at(-1).time+flights.at(-1).hold)medalsInFlight(ms)
  if(!game.q.map&&ms>=bornAt+1900&&document.body.classList.contains('folding')){
   document.body.classList.remove('folding');$('#mapOverlay').hidden=true;AUDIO.ambience('game')
  }
 }
 function frame(ms,jump=false,paint=true){
  if(jump||ms<clock.t){
   clock.scrub=true
   rewind(ms)
  }
  while(i<tape.actions.length&&tape.actions[i][0]<=ms){
   const [ts,a]=tape.actions[i++]
   settle(ts)
   if(a==='again')$('#ok').onclick()
   else if(a==='map'||a==='fold'||a==='close'||a==='wide'){
    toggleMap()
    if(a==='wide'){pan={x:0,y:0};zoom=1;renderBig()}
   }else if(!move(Voyage.directions['rdlu'.indexOf(a)])){
    throw Error('Playback interrupted at '+game.state.steps+' / '+current().name+' / '+a)
   }
  }
  settle(ms)
  if(clock.scrub){
   clock.scrub=false;hud()
   if(movie)movie.sound=false
   if(!sounding)audio(false)
  }
  if(paint)tick(ms)
  return [game.state.steps,game.count,current().name,game.q.trueEnd]
 }
 window.screening={load(data){tape=data;audio(false);return frame(0)},frame,audio}
}

