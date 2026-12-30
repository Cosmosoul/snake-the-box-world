const {run,mv,errs}=require('./test_vm.cjs');
const seq=s=>[...s].map(c=>({u:'up',d:'down',l:'left',r:'right'}[c]));
function fresh(){run('WORLD.startFresh(); WORLD.started=true; WORLD.suppress=true; WORLD.skipAnim=true; WORLD.closeDialog();');}
function assert(ok,msg){if(!ok)throw Error(msg);console.log('PASS',msg);}
function state(){return run('WORLD.test.state()');}
function warp(id,x,y,body=[]){run(`WORLD.test.room('${id}'); G.head={roomId:'${id}',x:${x},y:${y}}; G.roomId='${id}'; G.path=[G.head]; G.bodyColors=${JSON.stringify(body)}; G.transition=null;`);}
// Starting route uses the game's actual move / passage functions.
fresh();mv(seq('rrrrrrrrrrr'));console.log('start normal route',state());assert(state().room==='coil','cross room seam under ordinary movement');assert(run('WORLD.signals.has("coilPlate")'),'push-box relay is latched');
// Body extends through a real room boundary before the remote target activates.
fresh();warp('coil',5,7);run(`G.path=[{roomId:'coil',x:2,y:7},{roomId:'coil',x:3,y:7},{roomId:'coil',x:4,y:7},{roomId:'coil',x:5,y:7}]; G.bodyColors=['white','white','red'];`);mv(seq('ddd'));console.log('span',state());assert(run('WORLD.signals.has("spanPlate")'),'cross-room body circuit');
// Original portal alias behavior can now reach a distant surface room.
fresh();warp('portal',2,4);mv(seq('rrr'));console.log('portal',state());assert(run('WORLD.signals.has("aliasPlate")'),'remote double-sided portal circuit');assert(run('getRoomP("echo").objects[6][8].coveredBox.color')==='red','box transported to a distant room');
// A box changes the map's remote destination rather than granting an ability.
fresh();warp('cart',3,4);mv(seq('rr'));assert(run('findPortalPair("atlas-hub","cart",5,2).roomId')==='atlas','atlas route A aligns');mv(seq('rr'));assert(run('findPortalPair("atlas-hub","cart",5,2).roomId')==='mirror','atlas route B reconfigures');
// Native shadow movement, dye and length relays.
fresh();warp('mirror',1,4);mv(seq('rrr'));assert(run('WORLD.signals.has("mirrorPlate")'),'shadow circuit');
fresh();warp('dye',3,4);mv(seq('rrrr'));assert(run('WORLD.signals.has("pigmentPlate")'),'dye circuit');
fresh();warp('tail',3,4);mv(seq('rrrr'));assert(run('WORLD.signals.has("tailPlate")'),'body color circuit');
// Save persistence, fold return, undo/recover and reset.
fresh();warp('atrium',2,3);mv(seq('u'));assert(state().active==='p0','automatic physical arch crossing');mv(seq('rurd'));assert(run('WORLD.signals.has("p0")'),'source puzzle completed without game-over modal');const solvedHead=state().head;run('WORLD.recall()');assert(state().active==='world','return to world anchor');run('WORLD.test.enter("p0")');assert(JSON.stringify(state().head)===JSON.stringify(solvedHead),'fold state persists after leaving');run('WORLD.undo()');assert(run('WORLD.active')==='p0','undo preserves active space');run('WORLD.recall()');
run('WORLD.suppress=false; WORLD.write(); WORLD.suppress=true; WORLD.active="world"; WORLD.signals.clear(); WORLD.load();');assert(run('WORLD.signals.has("p0")'),'persistent autosave restores relay state');
// Verify every interior can mount, render every room scene, perform a move and rewind.
fresh();let mounted=0,rendered=0,undo=0;
for(const id of run('Object.keys(WORLD_DATA.folds)')){run(`WORLD.test.enter('${id}');`);assert(run('G.level.rooms.length>0'),id+' mounts');mounted++;
  run('for(const r of G.level.rooms) drawRoomScene(r,G.head,G.path,G.bodyColors,G.facing,1);');rendered+=run('G.level.rooms.length');
  const good=run('Boolean(["up","right","down","left"].find(d=>WORLD.test.move(d)))');if(good&&run('WORLD.active')===id){run('WORLD.undo()');undo++;}
  if(run('WORLD.active')!=='world')run('WORLD.recall()');
}
console.log('Mounted',mounted,'Rendered',rendered,'Undo',undo,'Runtime errors',errs);
assert(mounted===55,'all fold interiors mounted');assert(errs.length===0,'no runtime errors in tested engine flows');
