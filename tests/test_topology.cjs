const assert=require('node:assert/strict'),D=require('../world-data.js'),{K,dxy}=require('../engine.js');
const floor=new Set(D.floor),walls=new Set(D.walls);
for(const [id,r] of Object.entries(D.rooms)){
 assert.equal(r.rows.length,5);assert(r.rows.every(row=>row.length===5));
 for(let x=r.x;x<=r.x+6;x++)for(let y=r.y;y<=r.y+6;y++){
  const k=K(x,y);assert(!(floor.has(k)&&walls.has(k)));
  if(!floor.has(k))continue;
  for(const [dx,dy] of Object.values(dxy)){
   const n=K(x+dx,y+dy);
   if(D.id(x+dx,y+dy)!==id&&floor.has(n))assert(r.ports.some(p=>p.x===x&&p.y===y&&p.dx===dx&&p.dy===dy));
  }
 }
 for(const p of r.ports){
  assert(floor.has(K(p.x-p.dx,p.y-p.dy)),id+' has a blocked entrance');
  assert(floor.has(K(p.x+p.dx,p.y+p.dy)));
 }
}
console.log('Paired seams and 7x7 bounds verified');
