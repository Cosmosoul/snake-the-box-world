/* Original Snake the Box Canvas material and entity rendering. */
const CELL = 80;
const COLOR_HEX = {white:'#f2ede4',blue:'#5a9ae0',red:'#e05555',green:'#5cc668',purple:'#b065d8',orange:'#f0a030',black:'#3a3a3a'};
const DIRS = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
// 调色板开关：只影响"画成什么颜色"，不影响关卡数据 / 碰撞 / 判定。
// PAL.hard = true 时，地板、墙砖、裂纹砖、方块、图标全部换成高难恐怖配色。
const PAL = {hard:false};
const _TX = {};
function hexToRgba(hex, a){
  if(!hex || hex[0] !== '#') return 'rgba(255,255,255,'+a+')';
  const h = hex.length===4 ? '#'+hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3] : hex;
  const r = parseInt(h.slice(1,3),16), g = parseInt(h.slice(3,5),16), b = parseInt(h.slice(5,7),16);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex, amt){
  if(!hex || hex[0] !== '#') return hex;
  const h = hex.length===4 ? '#'+hex[1]+hex[1]+hex[2]+hex[2]+hex[3]+hex[3] : hex;
  let r = parseInt(h.slice(1,3),16), g = parseInt(h.slice(3,5),16), b = parseInt(h.slice(5,7),16);
  if(amt > 0){ r = Math.min(255,r+(255-r)*amt); g = Math.min(255,g+(255-g)*amt); b = Math.min(255,b+(255-b)*amt); }
  else { r = Math.max(0,r*(1+amt)); g = Math.max(0,g*(1+amt)); b = Math.max(0,b*(1+amt)); }
  const toH = v => { v = Math.floor(v); return v<16 ? '0'+v.toString(16) : v.toString(16); };
  return '#' + toH(r) + toH(g) + toH(b);
}
function rRect(c,x,y,w,h,r){
  if(r > w/2) r = w/2; if(r > h/2) r = h/2;
  c.beginPath();
  c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  c.lineTo(x+r,y+h); c.quadraticCurveTo(x,y+h,x,y+h-r);
  c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
}
function getTileTex(s){
  const hd = PAL.hard;
  const k = 'tile_'+s+(hd?'_h':''); if(_TX[k]) return _TX[k];
  const cv = document.createElement('canvas'); cv.width = s; cv.height = s;
  const g = cv.getContext('2d');
  // 高难：暗紫灰石地——比黑底亮一档，保证"格子"读得出来，但不抢方块/数字
  g.fillStyle = hd ? '#312b3d' : '#3a4150'; g.fillRect(0,0,s,s);
  const img = g.getImageData(0,0,s,s); const d = img.data;
  for(let i = 0; i < d.length; i += 4){
    const h = Math.sin(i*12.9898)*43758.5453;
    const n = (h - Math.floor(h) - 0.5) * (hd ? 14 : 18);
    d[i] = Math.max(0,Math.min(255,d[i]+n));
    d[i+1] = Math.max(0,Math.min(255,d[i+1]+n));
    d[i+2] = Math.max(0,Math.min(255,d[i+2]+n));
  }
  g.putImageData(img,0,0);
  g.fillStyle = hd ? 'rgba(178,164,204,0.26)' : 'rgba(200,220,245,0.42)'; g.fillRect(0,0,s,1);
  g.fillStyle = hd ? 'rgba(178,164,204,0.20)' : 'rgba(200,220,245,0.32)'; g.fillRect(0,0,1,s);
  g.fillStyle = hd ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.42)'; g.fillRect(0,s-1,s,1);
  g.fillStyle = hd ? 'rgba(0,0,0,0.44)' : 'rgba(0,0,0,0.32)'; g.fillRect(s-1,0,1,s);
  _TX[k] = cv; return cv;
}
function getReflTex(){
  const hd = PAL.hard;
  const k = 'refl'+(hd?'_h':''); if(_TX[k]) return _TX[k];
  const N = 256; const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d');
  const c0 = hd ? 'rgba(120,96,150,0.14)' : 'rgba(210,230,255,0.18)';
  const c1 = hd ? 'rgba(120,96,150,0)' : 'rgba(210,230,255,0)';
  for(let i = 0; i < 24; i++){
    const px = ((Math.sin(i*12.9898)*43758.5453)%1+1)%1 * N;
    const py = ((Math.sin(i*78.233+1.7)*43758.5453)%1+1)%1 * N;
    const r = 10 + Math.abs(Math.sin(i*37.71))*20;
    const grad = g.createRadialGradient(px,py,0,px,py,r);
    grad.addColorStop(0,c0);
    grad.addColorStop(1,c1);
    g.fillStyle = grad; g.fillRect(0,0,N,N);
  }
  _TX[k] = cv; return cv;
}
function getWallTex(s, seed){
  const hd = PAL.hard;
  const k = 'wall_'+s+'_'+seed+(hd?'_h':''); if(_TX[k]) return _TX[k];
  const cv = document.createElement('canvas'); cv.width = s; cv.height = s;
  const g = cv.getContext('2d');
  // 高难：暗紫色砖墙——比黑底明显亮一档，既能从背景里"立"出来，
  // 又保持冷、脏、压抑的调子；砖缝压黑保留砌筑结构。
  g.fillStyle = hd ? '#4a3559' : '#5a1e1a'; g.fillRect(0,0,s,s);
  g.fillStyle = hd ? '#3c2a4a' : '#4a1512'; g.fillRect(2,2,s-4,s-4);
  const bh = Math.floor(s/2);
  g.fillStyle = hd ? '#150d1e' : '#2a0806';
  g.fillRect(1,bh,s-2,2);
  g.fillRect(Math.floor(s/2),1,2,bh-1);
  g.fillRect(Math.floor(s/4),bh+2,2,s-bh-3);
  g.fillStyle = hd ? 'rgba(178,146,214,0.46)' : 'rgba(230,130,110,0.75)'; g.fillRect(0,0,s,2);
  g.fillStyle = hd ? 'rgba(158,128,196,0.34)' : 'rgba(220,120,100,0.55)'; g.fillRect(0,0,2,s);
  g.fillStyle = hd ? 'rgba(0,0,0,0.50)' : 'rgba(20,5,3,0.65)'; g.fillRect(s-3,0,3,s);
  g.fillStyle = hd ? 'rgba(0,0,0,0.62)' : 'rgba(8,2,1,0.80)'; g.fillRect(0,s-4,s,4);
  _TX[k] = cv; return cv;
}
function getAOTex(dir){
  const k = 'ao_'+dir; if(_TX[k]) return _TX[k];
  const N = 8; const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d');
  let grad;
  if(dir === 'L') grad = g.createLinearGradient(0,0,N,0);
  else if(dir === 'R') grad = g.createLinearGradient(N,0,0,0);
  else if(dir === 'T') grad = g.createLinearGradient(0,0,0,N);
  else grad = g.createLinearGradient(0,N,0,0);
  grad.addColorStop(0,'rgba(0,0,0,0.26)');
  grad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0,0,N,N);
  _TX[k] = cv; return cv;
}

function drawFloor(c,x,y,s,cx,cy,wallSet){
  c.drawImage(getTileTex(s),x,y);
  const refl = getReflTex();
  const ox = (cx*71)%256, oy = (cy*41)%256;
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = PAL.hard ? 0.10 : 0.20;
  c.drawImage(refl, ox, oy, s*1.2, s*1.2, x, y, s, s); c.restore();
  if(wallSet){
    const N = 6; c.save(); c.globalAlpha = PAL.hard ? 0.72 : 0.55;
    if(wallSet.has((cx-1)+','+cy)) c.drawImage(getAOTex('L'),x,y,N,s,x,y,N,s);
    if(wallSet.has((cx+1)+','+cy)) c.drawImage(getAOTex('R'),x+s-N,y,N,s,x+s-N,y,N,s);
    if(wallSet.has(cx+','+(cy-1))) c.drawImage(getAOTex('T'),x,y,s,N,x,y,s,N);
    if(wallSet.has(cx+','+(cy+1))) c.drawImage(getAOTex('B'),x,y+s-N,s,N,x,y+s-N,s,N);
    c.restore();
  }
  c.strokeStyle = PAL.hard ? 'rgba(12,9,18,0.55)' : 'rgba(0,0,0,0.22)'; c.lineWidth = 1;
  c.strokeRect(x+0.5,y+0.5,s-1,s-1);
}
function drawWall(c,x,y,s,wallSet,cx,cy){
  const seed = Math.floor(cx*7.31 + cy*13.77) & 0xFF;
  c.drawImage(getWallTex(s,seed),x,y);
  const gA = PAL.hard ? 'rgba(26,16,36,0.92)' : 'rgba(74,21,18,0.85)';
  const gB = PAL.hard ? 'rgba(18,11,26,0.92)' : 'rgba(58,18,16,0.85)';
  if(wallSet && wallSet.has(cx+','+(cy+1))){ c.fillStyle=gA; c.fillRect(x,y+s-4,s,4); }
  if(wallSet && wallSet.has((cx-1)+','+cy)){ c.fillStyle=gA; c.fillRect(x,y,2,s); }
  if(wallSet && wallSet.has((cx+1)+','+cy)){ c.fillStyle=gB; c.fillRect(x+s-3,y,3,s); }
}
function drawTarget(c,x,y,s,color){
  drawFloor(c,x,y,s);
  const cx = x+s/2, cy = y+s/2;
  const col = COLOR_HEX[color] || '#fff';
  c.strokeStyle = col; c.lineWidth = 2;
  c.setLineDash([4,3]);
  c.strokeRect(x+6.5,y+6.5,s-13,s-13);
  c.setLineDash([]);
  c.fillStyle = col;
  rRect(c,cx-8,cy-8,16,16,3); c.fill();
  c.strokeStyle = '#111'; c.lineWidth = 1;
  rRect(c,cx-8.5,cy-8.5,17,17,3); c.stroke();
}
function drawBean(c,x,y,s,color,t){
  const cx = x+s/2;
  const bob = Math.sin(t*3+x*0.3+y*0.5)*1.5;
  const cy = y+s/2+bob; const r = s*0.20;
  const col = COLOR_HEX[color] || '#fff';
  c.save(); c.globalAlpha = 0.4; c.fillStyle = '#000';
  c.beginPath(); c.ellipse(cx,y+s-6,r*1.1,r*0.28,0,0,Math.PI*2); c.fill(); c.restore();
  const glow = c.createRadialGradient(cx,cy,r*0.3,cx,cy,r*2.2);
  glow.addColorStop(0,hexToRgba(col,0.5)); glow.addColorStop(1,hexToRgba(col,0));
  c.fillStyle = glow; c.beginPath(); c.arc(cx,cy,r*2.2,0,Math.PI*2); c.fill();
  const sph = c.createRadialGradient(cx-r*0.35,cy-r*0.4,r*0.1,cx,cy,r);
  sph.addColorStop(0,shade(col,0.55)); sph.addColorStop(0.55,col); sph.addColorStop(1,shade(col,-0.35));
  c.fillStyle = sph; c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath(); c.arc(cx-r*0.35,cy-r*0.4,r*0.3,0,Math.PI*2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.stroke();
}
function drawBox(c,x,y,s,color,opts){
  opts = opts || {};
  const col = COLOR_HEX[color] || '#f2ede4';
  const pad = s*0.10;
  const bw = s-pad*2, bh = bw-2;
  const bx = x+pad, by = y+pad;
  const r = s*0.10;
  c.save(); c.globalAlpha = 0.5; c.fillStyle = '#000';
  rRect(c,bx+2,by+4,bw,bh,r); c.fill(); c.restore();
  c.fillStyle = shade(col,-0.4); rRect(c,bx,by+2,bw,bh,r); c.fill();
  const grad = c.createLinearGradient(bx,by,bx,by+bh);
  grad.addColorStop(0,shade(col,0.18));
  grad.addColorStop(0.55,col);
  grad.addColorStop(1,shade(col,-0.12));
  c.fillStyle = grad; rRect(c,bx,by,bw,bh,r); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)';
  rRect(c,bx+1.5,by+1.5,bw*0.65,2,1); c.fill();
  c.strokeStyle = '#0a0806'; c.lineWidth = 2;
  rRect(c,bx,by,bw,bh,r); c.stroke();
  if(opts.eyes){
    const dir = DIRS[opts.facing || 'right'] || DIRS.right;
    const cx2 = bx+bw*0.5, cy2 = by+bh*0.5;
    const eOff = bw*(opts.counter ? .305 : .24), eR = bw*(opts.counter ? .132 : .17), glance=bw*(opts.counter ? .312 : .14);
    let e1x,e1y,e2x,e2y;
    if(dir.x !== 0){
      e1x = cx2+dir.x*glance; e1y = cy2-eOff;
      e2x = cx2+dir.x*glance; e2y = cy2+eOff;
    } else {
      e1x = cx2-eOff; e1y = cy2+dir.y*glance;
      e2x = cx2+eOff; e2y = cy2+dir.y*glance;
    }
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(e1x,e1y,eR,0,Math.PI*2); c.fill();
    c.beginPath(); c.arc(e2x,e2y,eR,0,Math.PI*2); c.fill();
    const pOff = eR*0.4;
    c.fillStyle = '#0a0806';
    c.beginPath(); c.arc(e1x+dir.x*pOff,e1y+dir.y*pOff,eR*0.55,0,Math.PI*2); c.fill();
    c.beginPath(); c.arc(e2x+dir.x*pOff,e2y+dir.y*pOff,eR*0.55,0,Math.PI*2); c.fill();
    c.strokeStyle = '#0a0806'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(e1x,e1y,eR,0,Math.PI*2); c.stroke();
    c.beginPath(); c.arc(e2x,e2y,eR,0,Math.PI*2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.beginPath(); c.arc(e1x+dir.x*pOff-eR*0.22,e1y+dir.y*pOff-eR*0.22,eR*0.22,0,Math.PI*2); c.fill();
    c.beginPath(); c.arc(e2x+dir.x*pOff-eR*0.22,e2y+dir.y*pOff-eR*0.22,eR*0.22,0,Math.PI*2); c.fill();
  }
}
/* ===== 颜料瓶（paintbottle）绘制 =====
 * 造型：细颈玻璃瓶，瓶身里装着该颜色的颜料，液面微微晃动。
 * 只用 hexToRgba / shade 两个既有工具，不引入新依赖。
 * 和箱子刻意做出区分：箱子是方形的，瓶子是圆的 + 有瓶颈，一眼就能分。
 */
function drawPaintBottle(c, x, y, s, color, t){
  const col = COLOR_HEX[color] || '#f2ede4';
  const cx = x + s*0.5;
  const bob = Math.sin((t||0)*2.2 + x*0.4 + y*0.3) * s*0.012;
  const cy = y + s*0.5 + bob;
  const bw = s*0.34;              // 瓶身宽
  const bh = s*0.36;              // 瓶身高
  const nw = s*0.14;              // 瓶颈宽
  const nh = s*0.13;              // 瓶颈高
  const r  = bw*0.30;             // 瓶身圆角
  const bodyTop = cy - bh*0.5 + nh*0.55;
  const bodyY = bodyTop;
  const neckY = bodyY - nh;

  // 地面投影
  c.save();
  c.globalAlpha = 0.35;
  c.fillStyle = '#000';
  c.beginPath();
  c.ellipse(cx, y + s*0.86, bw*0.52, s*0.07, 0, 0, Math.PI*2);
  c.fill();
  c.restore();

  // 外发光（颜料在发亮）
  const glow = c.createRadialGradient(cx, cy, bw*0.2, cx, cy, bw*1.5);
  glow.addColorStop(0, hexToRgba(col, 0.35));
  glow.addColorStop(0.6, hexToRgba(col, 0.12));
  glow.addColorStop(1, hexToRgba(col, 0));
  c.fillStyle = glow;
  c.beginPath(); c.arc(cx, cy, bw*1.5, 0, Math.PI*2); c.fill();

  // 瓶身玻璃外轮廓（先铺一层浅色玻璃底）
  c.save();
  rRect(c, cx-bw*0.5, bodyY, bw, bh, r);
  const glass = c.createLinearGradient(cx-bw*0.5, bodyY, cx+bw*0.5, bodyY+bh);
  glass.addColorStop(0, 'rgba(255,255,255,0.55)');
  glass.addColorStop(0.45, 'rgba(235,240,245,0.30)');
  glass.addColorStop(1, 'rgba(200,210,220,0.42)');
  c.fillStyle = glass;
  c.fill();
  c.restore();

  // 瓶内颜料（从瓶底往上装到 78%，液面轻微晃动）
  const liquidH = bh*0.78;
  const liquidY = bodyY + bh - liquidH;
  c.save();
  rRect(c, cx-bw*0.5, bodyY, bw, bh, r);
  c.clip();
  const lg = c.createLinearGradient(cx, liquidY, cx, bodyY+bh);
  lg.addColorStop(0, shade(col, 0.30));
  lg.addColorStop(0.5, col);
  lg.addColorStop(1, shade(col, -0.30));
  c.fillStyle = lg;
  const wave = Math.sin((t||0)*3.1 + x*0.5) * bh*0.035;
  c.beginPath();
  c.moveTo(cx-bw*0.5, bodyY+bh);
  c.lineTo(cx-bw*0.5, liquidY + wave);
  c.quadraticCurveTo(cx, liquidY - wave*1.6, cx+bw*0.5, liquidY + wave);
  c.lineTo(cx+bw*0.5, bodyY+bh);
  c.closePath();
  c.fill();
  // 液面高光
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = Math.max(1, s*0.016);
  c.beginPath();
  c.moveTo(cx-bw*0.44, liquidY + wave*0.9);
  c.quadraticCurveTo(cx, liquidY - wave*1.4, cx+bw*0.44, liquidY + wave*0.9);
  c.stroke();
  // 玻璃上的竖向高光
  c.fillStyle = 'rgba(255,255,255,0.55)';
  rRect(c, cx-bw*0.34, bodyY+bh*0.12, bw*0.13, bh*0.62, bw*0.065);
  c.fill();
  c.restore();

  // 瓶颈 + 瓶口
  c.fillStyle = 'rgba(240,244,248,0.55)';
  rRect(c, cx-nw*0.5, neckY, nw, nh+bh*0.06, nw*0.30);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.55)';
  c.lineWidth = Math.max(1, s*0.014);
  rRect(c, cx-nw*0.5, neckY, nw, nh+bh*0.06, nw*0.30);
  c.stroke();
  // 瓶颈里也装一点颜料
  c.fillStyle = col;
  c.globalAlpha = 0.85;
  rRect(c, cx-nw*0.5+s*0.014, neckY+bh*0.03, nw-s*0.028, nh*0.55, nw*0.2);
  c.fill();
  c.globalAlpha = 1;
  // 瓶塞
  c.fillStyle = '#c8a06a';
  rRect(c, cx-nw*0.62, neckY-nh*0.30, nw*1.24, nh*0.34, nw*0.20);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.6)';
  c.lineWidth = Math.max(1, s*0.012);
  rRect(c, cx-nw*0.62, neckY-nh*0.30, nw*1.24, nh*0.34, nw*0.20);
  c.stroke();

  // 瓶身描边
  c.strokeStyle = 'rgba(0,0,0,0.72)';
  c.lineWidth = Math.max(1.5, s*0.022);
  rRect(c, cx-bw*0.5, bodyY, bw, bh, r);
  c.stroke();

  // 标签（腰带）——让"这是一瓶颜料"更明确
  c.save();
  rRect(c, cx-bw*0.5, bodyY, bw, bh, r);
  c.clip();
  c.fillStyle = 'rgba(252,248,240,0.88)';
  c.fillRect(cx-bw*0.5, bodyY+bh*0.44, bw, bh*0.20);
  c.fillStyle = 'rgba(0,0,0,0.55)';
  c.fillRect(cx-bw*0.5, bodyY+bh*0.44, bw, Math.max(1, s*0.008));
  c.fillRect(cx-bw*0.5, bodyY+bh*0.64, bw, Math.max(1, s*0.008));
  // 标签上的小色点
  c.fillStyle = col;
  c.beginPath(); c.arc(cx, bodyY+bh*0.54, bw*0.11, 0, Math.PI*2); c.fill();
  c.restore();
  // 玻璃底部反光
  c.fillStyle = 'rgba(255,255,255,0.35)';
  rRect(c, cx-bw*0.22, bodyY+bh*0.82, bw*0.44, bh*0.08, bh*0.04);
  c.fill();
}

function drawBomb(c,x,y,s,t){
  const cx = x+s*0.48, cy = y+s*0.52, r = s*0.28;
  const pulse = 0.12 + 0.10*Math.sin(t*4);
  const d = c.createRadialGradient(cx,cy,0,cx,cy,r*2.5);
  d.addColorStop(0,`rgba(255,68,102,${pulse})`); d.addColorStop(1,'rgba(255,68,102,0)');
  c.fillStyle = d; c.beginPath(); c.arc(cx,cy,r*2.5,0,Math.PI*2); c.fill();
  const sph = c.createRadialGradient(cx-r*0.35,cy-r*0.4,r*0.1,cx,cy,r);
  sph.addColorStop(0,'#6a6a70'); sph.addColorStop(0.35,'#3a3a40');
  sph.addColorStop(0.75,'#1a1a20'); sph.addColorStop(1,'#08080a');
  c.fillStyle = sph; c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  c.beginPath(); c.arc(cx-r*0.35,cy-r*0.42,r*0.2,0,Math.PI*2); c.fill();
  const stringX = cx+r*0.55, stringY = cy-r*0.55;
  const endX = cx+r*0.95, endY = cy-r*1.35;
  c.strokeStyle = '#2a1406'; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(stringX,stringY); c.quadraticCurveTo(cx+r*1.05,cy-r*0.95,endX,endY); c.stroke();
  const sp = 0.7 + 0.3*Math.sin(t*8);
  const sg = c.createRadialGradient(endX,endY,0,endX,endY,r*0.6);
  sg.addColorStop(0,`rgba(255,255,220,${sp})`);
  sg.addColorStop(0.5,`rgba(255,180,60,${sp*0.7})`);
  sg.addColorStop(1,'rgba(255,60,0,0)');
  c.fillStyle = sg; c.beginPath(); c.arc(endX,endY,r*0.6,0,Math.PI*2); c.fill();
  c.fillStyle = '#ffdd44'; c.beginPath(); c.arc(endX,endY,3,0,Math.PI*2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(endX,endY,1.5,0,Math.PI*2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.stroke();
}
function drawPortal(c,x,y,s,color,t){
  const cx = x+s*0.5, cy = y+s*0.5, r = s*0.34;
  const col = COLOR_HEX[color] || '#8a7cff';
  const bg = c.createRadialGradient(cx,cy,0,cx,cy,r*1.9);
  bg.addColorStop(0,hexToRgba(col,0.6)); bg.addColorStop(1,hexToRgba(col,0));
  c.fillStyle = bg; c.beginPath(); c.arc(cx,cy,r*1.9,0,Math.PI*2); c.fill();
  c.fillStyle = '#0a0a14'; c.beginPath(); c.arc(cx,cy,r*1.15,0,Math.PI*2); c.fill();
  const ring = c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
  ring.addColorStop(0,hexToRgba(col,0.75)); ring.addColorStop(0.5,hexToRgba(col,0.25)); ring.addColorStop(1,hexToRgba(col,0.55));
  c.strokeStyle = ring; c.lineWidth = 2;
  c.beginPath(); c.arc(cx,cy,r*1.08,0,Math.PI*2); c.stroke();
  const ig = c.createRadialGradient(cx,cy,0,cx,cy,r);
  ig.addColorStop(0,'#030308'); ig.addColorStop(0.6,'#0a0a18'); ig.addColorStop(1,hexToRgba(col,0.35));
  c.fillStyle = ig; c.beginPath(); c.arc(cx,cy,r,0,Math.PI*2); c.fill();
  for(let L = 0; L < 3; L++){
    c.save(); c.translate(cx,cy);
    c.rotate(t*(1.2+L*0.5)*(L%2===0?1:-1));
    const arcR = r*(0.82-L*0.16);
    c.strokeStyle = hexToRgba(col,0.9-L*0.22);
    c.lineWidth = 3-L*0.6; c.lineCap = 'round';
    for(let i = 0; i < 3; i++){
      const sa = i*Math.PI*2/3;
      c.beginPath(); c.arc(0,0,arcR,sa,sa+Math.PI*0.55); c.stroke();
    }
    c.restore();
  }
  const cp = 0.6 + 0.4*Math.sin(t*5);
  const cg = c.createRadialGradient(cx,cy,0,cx,cy,r*0.55);
  cg.addColorStop(0,`rgba(255,255,255,${cp})`);
  cg.addColorStop(0.4,hexToRgba(col,cp*0.75));
  cg.addColorStop(1,hexToRgba(col,0));
  c.fillStyle = cg; c.beginPath(); c.arc(cx,cy,r*0.55,0,Math.PI*2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx,cy,2.2,0,Math.PI*2); c.fill();
}
function makeMiniThumbGame(room, size){
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const c = cv.getContext('2d');
  c.fillStyle = '#0a0e1a';
  c.fillRect(0, 0, size, size);
  if(!room) return cv;
  const sc = Math.min((size - 4) / (room.w * CELL), (size - 4) / (room.h * CELL));
  const ox = (size - room.w * CELL * sc) / 2;
  const oy = (size - room.h * CELL * sc) / 2;
  for(let y = 0; y < room.h; y++){
    for(let x = 0; x < room.w; x++){
      const px = ox + x * CELL * sc;
      const py = oy + y * CELL * sc;
      const cw = CELL * sc, ch = CELL * sc;
      const terr = room.terrain[y] && room.terrain[y][x];
      const obj = room.objects[y] && room.objects[y][x];
      if(terr && terr.t === 'wall'){ c.fillStyle = '#5a1e1a'; c.fillRect(px, py, cw, ch); }
      else if(terr && terr.t === 'target'){ c.fillStyle = '#3a4150'; c.fillRect(px, py, cw, ch); c.fillStyle = COLOR_HEX[terr.color] || '#fff'; c.fillRect(px+cw*0.2, py+ch*0.2, cw*0.6, ch*0.6); }
      else if(terr && terr.t === 'door'){ c.fillStyle = '#8a5a1e'; c.fillRect(px, py, cw, ch); }
      else { c.fillStyle = '#3a4150'; c.fillRect(px, py, cw, ch); }
      if(obj){
        if(obj.o === 'bean'){ c.fillStyle = COLOR_HEX[obj.color] || '#fff'; c.beginPath(); c.arc(px+cw/2, py+ch/2, cw*0.25, 0, Math.PI*2); c.fill(); }
        else if(obj.o === 'box'){ c.fillStyle = COLOR_HEX[obj.color] || '#fff'; c.fillRect(px+cw*0.15, py+ch*0.15, cw*0.7, ch*0.7); }
        else if(obj.o === 'bomb'){ c.fillStyle = '#222'; c.beginPath(); c.arc(px+cw/2, py+ch/2, cw*0.28, 0, Math.PI*2); c.fill(); }
        else if(obj.o === 'portal'){ c.strokeStyle = COLOR_HEX[obj.color] || '#8a7cff'; c.lineWidth = Math.max(1, cw*0.15); c.beginPath(); c.arc(px+cw/2, py+ch/2, cw*0.3, 0, Math.PI*2); c.stroke(); }
        else if(obj.o === 'worldbox'){ c.fillStyle = '#00ffaa'; c.fillRect(px+cw*0.2, py+ch*0.2, cw*0.6, ch*0.6); }
      }
    }
  }
  return cv;
}

function drawDoor(c,x,y,s,num,open){
  drawFloor(c,x,y,s);
  const cy = y+s*0.5;
  c.fillStyle = '#2a1a08'; c.fillRect(x+2,y+2,s-4,5); c.fillRect(x+2,y+s-7,s-4,5);
  c.fillStyle = '#8a6a30'; c.fillRect(x+2,y+2,s-4,1); c.fillRect(x+2,y+s-7,s-4,1);
  c.fillStyle = '#2a1a08'; c.fillRect(x+2,y+2,3,s-4); c.fillRect(x+s-5,y+2,3,s-4);
  const dY = y+7, dH = s-14, dC = x+s*0.5;
  if(open < 1){
    const fw = s-14;
    const sl = open*fw/2*0.95;
    const pw = fw/2*(1-open*0.85);
    c.fillStyle = '#8a5a1e';
    c.fillRect(x+5-sl,dY,pw,dH); c.fillRect(x+s-5-pw+sl,dY,pw,dH);
  }
  c.fillStyle = 'rgba(0,0,0,0.7)';
  c.beginPath(); c.arc(dC,cy,s*0.2,0,Math.PI*2); c.fill();
  c.strokeStyle = '#8a6a30'; c.lineWidth = 1; c.stroke();
  c.font = 'bold '+Math.floor(s*0.34)+'px "Fusion Pixel 12px Monospaced SC", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = '#000'; c.lineWidth = 3;
  c.strokeText(String(num),dC,cy+1);
  c.fillStyle = '#ffdd88'; c.fillText(String(num),dC,cy+1);
}
function getCrumbleTex(s, seed){
  const hd = PAL.hard;
  const k = 'crb_'+s+'_'+seed+(hd?'_h':''); if(_TX[k]) return _TX[k];
  const cv = document.createElement('canvas'); cv.width = s; cv.height = s;
  const g = cv.getContext('2d');
  let st = (seed*9301+49297)&0x7FFFFFFF;
  const rnd = () => { st = (st*9301+49297)%233280; return st/233280; };
  const cl = v => v < 0 ? 0 : (v > 255 ? 255 : v);

  // ---- 1. 碎片种子点：冲击点 + 环绕点（中心密、外围疏），四角补点保证边缘也碎 ----
  const cx = s*(0.34+rnd()*0.32), cy = s*(0.34+rnd()*0.32);
  const pts = [{x:cx, y:cy}];
  const N = 11+Math.floor(rnd()*5);
  for(let i=0;i<N;i++){
    const a = (i/N)*Math.PI*2 + (rnd()-0.5)*0.7;
    const r = s*(0.15 + Math.pow(rnd(),0.6)*0.95);
    pts.push({x:cx+Math.cos(a)*r, y:cy+Math.sin(a)*r});
  }
  pts.push({x:-s*0.14,y:-s*0.14},{x:s*1.14,y:-s*0.14},{x:-s*0.14,y:s*1.14},{x:s*1.14,y:s*1.14});

  // ---- 2. 逐像素 Voronoi：碎块归属 + 到裂缝的距离 ----
  const total = s*s;
  const idmap = new Int16Array(total);
  const bstr = new Float32Array(total);
  const CRACK = Math.max(1.6, s*0.034);
  for(let y=0;y<s;y++){
    for(let x=0;x<s;x++){
      let b1=1e18, b2=1e18, i1=0;
      for(let i=0;i<pts.length;i++){
        const dx=x-pts[i].x, dy=y-pts[i].y, dd=dx*dx+dy*dy;
        if(dd<b1){ b2=b1; b1=dd; i1=i; } else if(dd<b2){ b2=dd; }
      }
      const idx=y*s+x;
      idmap[idx]=i1;
      const gap=Math.sqrt(b2)-Math.sqrt(b1);
      if(gap<CRACK) bstr[idx]=1-gap/CRACK;
    }
  }

  // ---- 3. 上色：每块碎片独立明暗（最关键：让人一眼看出是分开的碎块）+ 裂缝压黑 ----
  const img = g.createImageData(s,s), d = img.data;
  const tint = pts.map(()=> (rnd()-0.5)*26);
  const baseL = hd ? 26+rnd()*6 : 52+rnd()*8;
  for(let y=0;y<s;y++){
    for(let x=0;x<s;x++){
      const idx=y*s+x, p=idx*4;
      const nz = Math.sin((x*12.9898+y*78.233)+seed*0.37)*43758.5453;
      const n = (nz-Math.floor(nz)-0.5)*9;
      const L = baseL + n + tint[idmap[idx]];
      // 高难：碎块压成冷灰紫，只在边缘留一点骨白高光
      let r = hd ? 92+L*0.66 : 116+L*0.74;
      let gg = hd ? 86+L*0.64 : 124+L*0.74;
      let b = hd ? 102+L*0.70 : 138+L*0.74;
      const a = bstr[idx];
      if(a>0){
        const t = Math.pow(a,1.15);
        r = r*(1-0.94*t); gg = gg*(1-0.94*t); b = b*(1-0.90*t);
      }
      d[p]=cl(r); d[p+1]=cl(gg); d[p+2]=cl(b); d[p+3]=255;
    }
  }
  // ---- 4. 倒角高光：裂缝右下侧提亮 1px，碎块看起来是浮起的独立块 ----
  for(let y=0;y<s-1;y++){
    for(let x=0;x<s-1;x++){
      const idx=y*s+x;
      if(bstr[idx]>0.30){
        const ni=(y+1)*s+(x+1);
        if(bstr[ni]===0){
          const p=ni*4;
          d[p]=cl(d[p]+30); d[p+1]=cl(d[p+1]+30); d[p+2]=cl(d[p+2]+26);
        }
      }
    }
  }
  g.putImageData(img,0,0);

  // ---- 5. 主裂口：从冲击点向外 3 条更深的裂，带分叉、逐渐变细 ----
  g.lineCap='round'; g.lineJoin='round';
  const mains = 3+Math.floor(rnd()*2);
  for(let i=0;i<mains;i++){
    let a = (i/mains)*Math.PI*2 + (rnd()-0.5)*0.9;
    let px=cx, py=cy, wid=s*0.028;
    const segs = 5+Math.floor(rnd()*3);
    for(let j=0;j<segs;j++){
      a += (rnd()-0.5)*0.45;
      const step = s*(0.09+rnd()*0.07);
      const nx2 = px+Math.cos(a)*step, ny2 = py+Math.sin(a)*step;
      g.strokeStyle='rgba(4,6,10,0.9)'; g.lineWidth=Math.max(1.1,wid);
      g.beginPath(); g.moveTo(px,py); g.lineTo(nx2,ny2); g.stroke();
      const vx=-Math.sin(a), vy=Math.cos(a), o=wid*0.8;
      g.strokeStyle = hd ? 'rgba(178,166,198,0.15)' : 'rgba(200,216,240,0.26)'; g.lineWidth=Math.max(0.7,wid*0.5);
      g.beginPath(); g.moveTo(px+vx*o,py+vy*o); g.lineTo(nx2+vx*o,ny2+vy*o); g.stroke();
      px=nx2; py=ny2; wid*=0.78;
    }
  }
  // 冲击点小坑
  const pit = s*0.05;
  const pg = g.createRadialGradient(cx,cy,0,cx,cy,pit*1.7);
  pg.addColorStop(0,'rgba(0,0,0,0.85)'); pg.addColorStop(0.55,'rgba(8,10,16,0.5)'); pg.addColorStop(1,'rgba(8,10,16,0)');
  g.fillStyle=pg; g.beginPath(); g.arc(cx,cy,pit*1.7,0,Math.PI*2); g.fill();

  // ---- 6. 边角崩缺：让砖块边缘出现真实缺口 ----
  const edgeN = 3+Math.floor(rnd()*3);
  for(let i=0;i<edgeN;i++){
    const side=Math.floor(rnd()*4), t=(0.15+rnd()*0.7)*s, w=s*(0.04+rnd()*0.06);
    g.fillStyle='rgba(8,11,17,0.7)';
    g.beginPath();
    if(side===0){ g.moveTo(t,0); g.lineTo(t-w,0); g.lineTo(t-w*0.4,w); }
    else if(side===1){ g.moveTo(t,s); g.lineTo(t+w,s); g.lineTo(t+w*0.4,s-w); }
    else if(side===2){ g.moveTo(0,t); g.lineTo(0,t-w); g.lineTo(w,t-w*0.4); }
    else { g.moveTo(s,t); g.lineTo(s,t+w); g.lineTo(s-w,t+w*0.4); }
    g.closePath(); g.fill();
  }

  // ---- 7. 砖块立体感 ----
  g.fillStyle = hd ? 'rgba(200,190,215,0.18)' : 'rgba(255,255,255,0.38)'; g.fillRect(0,0,s,Math.max(1,s*0.026));
  g.fillStyle='rgba(0,0,0,0.40)'; g.fillRect(0,s-Math.max(2,s*0.045),s,Math.max(2,s*0.045));

  cv.pieces=idmap;
  _TX[k]=cv; return cv;
}
function drawCrumbleBricks(c,x,y,s){
  const gx = Math.floor(x/s), gy = Math.floor(y/s);
  const seed = ((gx*73+gy*131)&0xFF)+1;
  c.drawImage(getCrumbleTex(s,seed),x,y);
}
function drawCrumbleNumber(c,x,y,s,n){
  const cx = x+s/2, cy = y+s/2;
  c.fillStyle = 'rgba(0,0,0,0.78)';
  c.beginPath(); c.arc(cx,cy,s*0.19,0,Math.PI*2); c.fill();
  c.font = 'bold '+Math.floor(s*0.3)+'px "Fusion Pixel 12px Monospaced SC", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = '#000'; c.lineWidth = 3;
  c.strokeText(String(n),cx,cy+1);
  c.fillStyle = '#ffc040'; c.fillText(String(n),cx,cy+1);
}
function drawPit(c,x,y,s){
  const N = Math.max(6,s*0.22);
  let gr = c.createLinearGradient(0,y,0,y+N);
  gr.addColorStop(0,'rgba(0,0,0,0.92)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(x,y,s,N);
  gr = c.createLinearGradient(x,0,x+N,0);
  gr.addColorStop(0,'rgba(0,0,0,0.78)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(x,y,N,s);
  gr = c.createLinearGradient(0,y+s,0,y+s-N);
  gr.addColorStop(0,'rgba(0,0,0,0.55)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(x,y+s-N,s,N);
  gr = c.createLinearGradient(x+s,0,x+s-N,0);
  gr.addColorStop(0,'rgba(0,0,0,0.50)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle = gr; c.fillRect(x+s-N,y,N,s);
}
