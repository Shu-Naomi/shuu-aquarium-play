import { staffSprite } from './staff-art.js';
import { staffPose, staffPixel } from './staff-display.js';
import { pointerInElement, onViewportChange, releasePointer } from './input-space.js';
import { CATALOG, W, H, landBounds, entrance, directorFits, rotatedSize } from './model.js';
import { fishFrame, visitorSprite } from './life-art.js';
import { residentShu, shuSprite } from './shu.js';
import { edgeBounds, isEdgeWall } from './edge-walls.js';
import { floorFinishes, floorTexture, wallFaceTexture } from './building-art.js';
import { drawAmbientLight } from './ambient.js';
import { fixtureKinds, fixtureDrawOrder, staffedFixtures, furnitureBounds } from './fixture-art.js';
import { entrancePlate, hasEntranceArt } from './entrance-art.js';
import { isJoint, jointOutline, jointEndSide, jointMask } from './joint-tanks.js';
import { jointSwimmers } from './joint-livestock.js';

const EYE = 1.18;
const NEAR = 0.065;
const FOV = Math.PI * 0.39;
// Distances in floor tiles. A visitor passing the camera should reveal the exhibit behind them.
const VISITOR_FADE_NEAR = 0.3;
const VISITOR_FADE_FAR = 1.8;
const WATER = new Set(['tiny','small', 'medium', 'large', 'round']);
const MODULAR = new Set(fixtureKinds);
const TAU = Math.PI * 2;

function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function polygon(ctx, pts, fill) {
  if (!pts.length) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
}
function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function rng(seed) {
  let state = seed >>> 0;
  return () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
}
function meadowTexture() {
  const pixels = new Int8Array(128 * 128), rand = rng(14073);
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.floor(rand() * 5) - 2;
  for (let i = 0; i < 320; i++) {
    const x = Math.floor(rand() * 128), y = Math.floor(rand() * 128);
    pixels[y * 128 + x] = -6;
    pixels[((y - 1) & 127) * 128 + ((x + 1) & 127)] = 8;
    if (i % 3 === 0) pixels[y * 128 + ((x + 2) & 127)] = 6;
  }
  return pixels;
}
function speckle(ctx, rand, w, h, colors, n, y0 = 0) {
  for (let i = 0; i < n; i++) {
    box(ctx, rand()*w, y0 + rand()*h, rand() > .8 ? 2 : 1, 1, colors[i % colors.length]);
  }
}
function roomTexture(kind) {
  const tex = surface(112,96), g=tex.getContext('2d'), rand=rng(51);
  if (kind === 'wall') {
    box(g,0,0,112,96,'#507689');
    for (let y=0; y<74; y+=12) {
      for(let x=-22+(y/12%2)*16; x<112; x+=31) {
        const k=Math.floor(rand()*5);
        box(g,x,y,30,11,['#618292','#66859a','#7194a0','#7392a1','#587d91'][k]);
        box(g,x+1,y+1,28,1,'#84a2ab');
      }
    }
    speckle(g,rand,112,72,['#6b879a','#8195a0','#7796a3'],320);
    box(g,0,9,112,4,'#24374d'); box(g,0,9,112,1,'#c59556');
    box(g,0,71,112,24,'#26465d');
    for(let x=3;x<112;x+=20) {
      box(g,x,75,16,15,'#355970');box(g,x+1,76,14,1,'#698691');
      box(g,x+2,78,12,10,'#2d4d64');
    }
    box(g,0,69,112,3,'#b78855'); box(g,0,69,112,1,'#dfbd79');
    box(g,0,93,112,3,'#17283b');
    // Backlit brass wall lantern, drawn into the regular wall module.
    box(g,50,20,12,26,'#28394b');box(g,53,19,6,2,'#c5a46c');
    box(g,48,23,16,4,'#a08152');box(g,50,27,12,13,'#ffd57a');
    box(g,52,27,8,11,'#fff1be');box(g,55,27,2,13,'#b79064');
    box(g,49,40,14,3,'#b68c52');box(g,52,43,8,3,'#3b5264');
  } else if (kind === 'door') {
    box(g,0,0,112,96,'#25455b');
    box(g,8,6,96,23,'#294f70');box(g,9,7,93,1,'#d7ba76');
    box(g,20,13,72,9,'#96dacb');
    for (let i=0;i<4;i++) box(g,25+i*15,15,8,4,'#315c6b');
    box(g,11,31,90,65,'#102c43');
    box(g,15,33,82,60,'#3d7587');box(g,20,36,72,43,'#244e60');
    for(let x=21;x<95;x+=18) box(g,x,33,2,59,'#678b98');
    box(g,13,80,86,3,'#c3a066');
  } else if(kind==='bench') {
    box(g,0,0,112,96,'#5b3c3b');
    for(let y=0;y<96;y+=16){box(g,0,y,112,12,'#af8150');box(g,0,y,112,3,'#dfb56c');}
    for(const x of [8,99]) box(g,x,0,4,96,'#405061');
  } else {
    box(g,0,0,112,96,'#243953');box(g,3,3,106,90,'#b29b68');
    box(g,6,6,100,84,'#315779');
    for(let i=0;i<3;i++){const y=20+i*23;polygon(g,[[12,y+4],[19,y],[19,y+3],[32,y+3],[32,y+7],[19,y+7],[19,y+10]],'#d6dfb8');box(g,42,y+2,46-i*6,3,'#99c7c6');}
  }
  return tex;
}
function waterBed(type) {
  const tex=surface(192,108), g=tex.getContext('2d'), rand=rng(173 + type.length*31);
  const freshwater=type==='small', jelly=type==='round';
  const gradient=g.createLinearGradient(0,0,0,108);
  gradient.addColorStop(0, jelly?'#5595ce':freshwater?'#53bbb1':'#3fc9e8');
  gradient.addColorStop(.32,jelly?'#354b9b':freshwater?'#207f85':'#086998');
  gradient.addColorStop(.8,jelly?'#242c69':freshwater?'#145565':'#074b73');
  gradient.addColorStop(1,'#24374c');g.fillStyle=gradient;g.fillRect(0,0,192,108);
  for(let i=0;i<16;i++){
    const x=rand()*220-10;
    polygon(g,[[x,3],[x+3+rand()*6,3],[x-14,64],[x-23,76]],'rgba(148,241,249,'+(.045+rand()*.05)+')');
  }
  for(let i=0;i<80;i++){let x=rand()*192,y=rand()*18+1;box(g,x,y,2+Math.floor(rand()*10),1,i%5===0?'#a0eced':'rgba(139,229,234,.45)');}
  for(let i=0;i<25;i++){
    const x=rand()*192,y=78+rand()*20;
    polygon(g,[[x-9,y+5],[x-7,y-4],[x-1,y-8],[x+7,y-6],[x+12,y+5]],i%2?'#387387':'#315d70');
    polygon(g,[[x-7,y-4],[x-1,y-8],[x+7,y-6],[x+2,y-4]],'#74a4a0');
  }
  function branch(x,y,length,drift,color,highlight,depth){
    if(length<2||depth<0)return;
    const midX=x+drift*.45,midY=y-length*.5;
    polygon(g,[[x-1.6,y],[x+1.5,y],[midX+1,midY],[x+drift,y-length],[midX-1,midY]],color);
    box(g,x+drift,y-length,1,2,highlight);
    if(depth>0){
      branch(midX,midY,length*.54,drift-2-rand()*4,color,highlight,depth-1);
      branch(x+drift*.72,y-length*.73,length*.38,drift+2+rand()*3,color,highlight,depth-1);
    }
  }
  for(let i=0;i<46;i++){
    const x=rand()*192, h=6+rand()*(x<38||x>155?38:21);
    const colors=freshwater?['#337653','#54ac68','#6ab479','#89c770']:['#167e82','#57b2a2','#bb829b','#e4a780','#765b98'];
    const color=colors[i%colors.length];branch(x,94-rand()*4,h,rand()*10-5,color,'#b9d3ac',2);
  }
  polygon(g,[[0,95],[27,92],[69,95],[105,93],[130,91],[159,95],[192,91],[192,107],[0,107]],'#acaa8b');
  speckle(g,rand,192,11,['#688b89','#e0cca1','#777d79','#c1b697'],330,94);
  return tex;
}
function tankTexture(beds, entity, now, side, previous) {
  const tex=previous || surface(384,216), g=tex.getContext('2d');
  g.setTransform(2,0,0,2,0,0);g.imageSmoothingEnabled=false;
  g.drawImage(beds[entity.type],0,0,192,108);
  const fish=entity.fish||[], phase=side ? 1.8 : 0;
  for(let i=0;i<fish.length;i++){
    const kind=typeof fish[i]==='string'?fish[i]:fish[i].species;
    const jelly=kind==='jelly', shark=kind==='shark';
    const speed=jelly?.12:shark?.15:.25+(i%4)*.035;
    const a=now*speed+i*2.29+phase, direction=Math.cos(a);
    const visual=fishFrame(kind,(Math.floor(now*(jelly?3.5:shark?4.5:7))+i)%8);
    const size=68*Math.pow(visual.length,1.28)*(.97+(i%3)*.055);
    const squeeze=jelly?1:Math.min(1,.33+Math.abs(direction)*2.6);
    const x=jelly?28+(i*31)%137+Math.sin(a)*5:95+Math.sin(a)*(shark?53:59+(i%4)*5);
    const y=jelly?29+(i*17)%43+Math.sin(now*.42+i*1.7)*10
      : 27+(i*17)%49+Math.sin(a*1.6+.5)*(shark?2.8:4.8);
    const spriteW=size*squeeze, spriteH=size*visual.image.height/visual.image.width;
    g.save();g.translate(x,y);g.scale(jelly||direction>=0?1:-1,1);
    g.drawImage(visual.image,-spriteW*.5,-spriteH*.5,spriteW,spriteH);g.restore();
  }
  for(let j=0;j<22;j++){
    const y=90-(now*(7+j%4)+j*19)%83,x=12+(j*43)%167+Math.sin(j+now*2)*1.9;
    box(g,x,y,1,1,'#aeebea');if(j%4===0)box(g,x+1,y-1,1,1,'#70bfd3');
  }
  for(let x=0;x<192;x+=7){const y=3+Math.sin(x*.15+now*1.7)*1.5;box(g,x,y,4,1,'#c5f6ef');}
  box(g,0,0,192,2,'#d2e3c5');box(g,0,2,192,1,'#4aa1aa');
  box(g,0,103,192,5,'#2b4554');box(g,0,103,192,1,'#e4ce89');
  if(side) {g.fillStyle='rgba(17,48,79,.12)';g.fillRect(0,0,192,108);}
  return tex;
}
function fixtureSprite(kind) {
  const c=surface(36,54),g=c.getContext('2d'), rand=rng(63);
  const p=(pts,color)=>polygon(g,pts,color), b=(x,y,w,h,color)=>box(g,x,y,w,h,color);
  if(kind==='plant') {
    p([[9,43],[27,43],[24,52],[12,52]],'#74544b');b(9,41,18,4,'#b88161');b(11,42,12,1,'#d3a57d');
    for(let i=0;i<19;i++){
      const x=3+rand()*30,y=3+rand()*28,k=rand()>.5?1:-1;
      p([[17,42],[18,42],[x+1,y+2],[x,y]],'#586744');
      p([[x-1,y+7],[x-4*k,y+1],[x+2*k,y-3],[x+6*k,y-1],[x+5*k,y+4]],['#326054','#427d65','#518963','#72a56e'][i%4]);
      b(x,y,3,1,'#8db273');
    }
  } else if(kind==='lamp') {
    b(11,51,14,3,'#303b46');b(14,48,8,3,'#a78a5e');b(17,19,3,31,'#46535b');
    b(18,19,1,29,'#b7a77c');p([[10,12],[18,5],[27,12]],'#68746e');b(11,12,15,3,'#303b46');
    p([[12,15],[25,15],[23,25],[14,25]],'#ffdb83');b(17,16,3,8,'#fff2b3');b(13,24,11,3,'#856849');
  }
  return c;
}
function nearestOpen(state) {
  const p=entrance(state);
  if(p && directorFits(state,p.x+.5,p.y+.5))return [p.x+.5,p.y+.5];
  const {w,h}=landBounds(state);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(directorFits(state,x+.5,y+.5))return [x+.5,y+.5];
  for(let y=.25;y<h;y+=.5)for(let x=.25;x<w;x+=.5)if(directorFits(state,x,y))return [x,y];
  return [.5,.5];
}
function bounds(e) {
  return isEdgeWall(e)?edgeBounds(e):{x:e.x,y:e.y,...rotatedSize(e)};
}
// A long shelf's nearest corner may be closer than the clerk even when the
// whole shelf stands beyond the clerk. Compare the floor planes which actually
// separate the bodies, using the walking camera's side of each plane.
function staffDepthOrder(objects,cam){
  objects.sort((a,b)=>b.dist-a.dist);
  if(!objects.some(o=>o.person))return objects;
  const edges=objects.map(()=>[]),incoming=new Uint16Array(objects.length);
  function nearer(a,b,axis,size,eye){
    return (a[axis]+a[size]<=b[axis]+.0001 && eye<=a[axis]+a[size]) ||
      (b[axis]+b[size]<=a[axis]+.0001 && eye>=a[axis]);
  }
  for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++){
    const p=objects[i],q=objects[j];
    if(!p.person&&!q.person && !(p.group!==undefined && p.entity===q.entity))continue;
    const a=p.box,b=q.box;
    const first=nearer(a,b,'x','w',cam.x)||nearer(a,b,'y','h',cam.y);
    const second=nearer(b,a,'x','w',cam.x)||nearer(b,a,'y','h',cam.y);
    if(first===second)continue;
    const far=first?j:i,near=first?i:j;
    edges[far].push(near);incoming[near]++;
  }
  const ordered=[],used=new Uint8Array(objects.length);
  while(ordered.length<objects.length){
    let i=objects.findIndex((_,n)=>!used[n]&&!incoming[n]);
    if(i<0)i=used.indexOf(0);
    ordered.push(objects[i]);used[i]=1;
    for(const next of edges[i])incoming[next]--;
  }
  return ordered;
}
function createPad(host) {
  const pad=document.createElement('div');
  pad.className='aquarium-walk-pad';pad.setAttribute('aria-label','移動パッド');
  pad.style.cssText='position:absolute;z-index:5;left:16px;bottom:12px;width:clamp(80px,18cqh,112px);height:clamp(80px,18cqh,112px);border-radius:50%;border:2px solid #a9dbdeaa;box-shadow:0 0 0 3px #061e35aa,inset 0 0 14px #07182f;background:#102e4abd;color:#e8e2c9;touch-action:none;user-select:none;display:none;';
  for(const [glyph,x,y] of [['▴','50%','13%'],['▾','50%','86%'],['◂','13%','50%'],['▸','86%','50%']]) {
    const span=document.createElement('span');span.textContent=glyph;
    span.style.cssText='position:absolute;left:'+x+';top:'+y+';transform:translate(-50%,-50%);font:14px sans-serif;opacity:.9;pointer-events:none';
    pad.append(span);
  }
  const knob=document.createElement('span');knob.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:38%;height:38%;border-radius:50%;background:#799dacb8;border:1px solid #c3dfd9;pointer-events:none';
  pad.append(knob);host.append(pad);
  return {pad,knob};
}

export function createWalk(canvas,{getState,onExit,onStaff,isStaffPanelOpen=()=>false}) {
  let g=canvas.getContext('2d',{alpha:false});
  const textures=Object.fromEntries(['wall','door','bench','sign'].map(k=>[k,roomTexture(k)]));
  const beds=Object.fromEntries([...WATER,'jointStraight'].map(k=>[k,waterBed(k)]));
  const jointGlass={id:'joint-glass',type:'jointStraight',fish:[]};
  const sprites={plant:fixtureSprite('plant'),lamp:fixtureSprite('lamp')};
  // Sample a vertical face from the same modular art used by the overhead view.
  // Coordinates describe left/right edge and their top and bottom heights.
  const facesFromArt={
    small:[11,96,43,60,112,132], medium:[12,211,35,76,99,138],
    large:[24,339,43,95,185,233], round:[11,137,63,63,195,195],
    wall:[4,153,12,55,98,146],
    sign:[16,69,6,13,42,50], 'sign-back':[7,70,5,15,40,50]
  };
  const oldWall=textures.wall;
  for(const kind of [...Object.keys(facesFromArt),'plant','lamp']){
    const picture=new Image();
    picture.onload=()=>{
      if(!facesFromArt[kind]){sprites[kind]=picture;return;}
      const [left,right,topL,topR,btmL,btmR]=facesFromArt[kind];
      const dest=surface(WATER.has(kind)?384:128,WATER.has(kind)?216:96);
      const cg=dest.getContext('2d');cg.imageSmoothingEnabled=false;
      for(let u=0;u<dest.width;u++){
        const t=(u+.5)/dest.width, y=topL+(topR-topL)*t;
        const bottom=btmL+(btmR-btmL)*t;
        cg.drawImage(picture,Math.floor(left+(right-left)*t),Math.floor(y),1,Math.ceil(bottom-y),u,0,1,dest.height);
      }
      if(WATER.has(kind)){beds[kind]=dest;if(kind==='small')beds.tiny=dest;tankCache.clear();}
      else textures[kind]=dest;
    };
    picture.src=new URL('./assets/'+kind+'.webp',import.meta.url).href;
  }
  const tankCache=new Map(), keys=new Set(), stick={x:0,y:0};
  const {pad,knob}=createPad(canvas.parentElement);
  let active=false,last=0,pitch=0,lookId=null,padId=null,lookX=0,lookY=0;
  let cam,dirX,dirY,rightX,rightY,focal,horizon,w,h,sec;
  const eye=EYE;
  const camera=(x,y)=>({x:(x-cam.x)*rightX+(y-cam.y)*rightY,z:(x-cam.x)*dirX+(y-cam.y)*dirY});
  const sx=(p)=> w*.5+p.x*focal/p.z;
  const sy=(p,z)=>horizon+(eye-z)*focal/p.z;
  function clippedPoly(points,z,color) {
    const projected=points.map(p=>camera(p[0],p[1]));
    const clipped=[];
    for(let i=0;i<projected.length;i++){
      const a=projected[i],b=projected[(i+1)%projected.length];
      if(a.z>=NEAR)clipped.push(a);
      if((a.z>=NEAR)!==(b.z>=NEAR)){
        const t=(NEAR-a.z)/(b.z-a.z);clipped.push({x:a.x+(b.x-a.x)*t,z:NEAR});
      }
    }
    if(clipped.length>2)polygon(g,clipped.map(p=>[sx(p),sy(p,z)]),color);
  }
  function panel(start,end,bottom,top,tex,repeat=1,col=null,offset=0) {
    let a=camera(...start),b=camera(...end),ua=offset,ub=offset+repeat;
    if(a.z<NEAR&&b.z<NEAR)return;
    if(a.z<NEAR){const t=(NEAR-a.z)/(b.z-a.z);a={x:a.x+(b.x-a.x)*t,z:NEAR};ua=offset+t*repeat;}
    if(b.z<NEAR){const t=(NEAR-b.z)/(a.z-b.z);b={x:b.x+(a.x-b.x)*t,z:NEAR};ub+=(ua-ub)*t;}
    let xA=sx(a),xB=sx(b);
    if(xA>xB){[a,b]=[b,a];[xA,xB]=[xB,xA];[ua,ub]=[ub,ua];}
    if(xA>=w || xB<=0 || xB-xA<.12)return;
    if(!tex){
      polygon(g,[[xA,sy(a,top)],[xB,sy(b,top)],[xB,sy(b,bottom)],[xA,sy(a,bottom)]],col);return;
    }
    const lo=Math.max(0,Math.floor(xA)), hi=Math.min(w,Math.ceil(xB)), invA=1/a.z,invB=1/b.z;
    const step=tex.width<256 && w>460 ? 2 : 1;
    for(let x=lo;x<hi;x+=step){
      const width=Math.min(step,hi-x),t=Math.max(0,Math.min(1,(x+width*.5-xA)/(xB-xA)));
      const iz=invA+(invB-invA)*t, u=(ua*invA+(ub*invB-ua*invA)*t)/iz;
      const topY=horizon+(eye-top)*focal*iz,botY=horizon+(eye-bottom)*focal*iz;
      if(topY>h||botY<0)continue;
      const tx=Math.min(tex.width-1,Math.floor((u-Math.floor(u))*tex.width));
      g.drawImage(tex,tx,0,1,tex.height,x,Math.floor(topY),width,Math.max(1,Math.ceil(botY)-Math.floor(topY)));
    }
  }
  function texturedTank(e,side) {
    const key=e.id+':'+side,stamp=Math.floor(sec*12),old=tankCache.get(key);
    if(old?.stamp===stamp&&old.fish===e.fish?.length)return old.tex;
    const tex=tankTexture(beds,e,sec,side,old?.tex);
    tankCache.set(key,{stamp,tex,fish:e.fish?.length});return tex;
  }
  // A horizontal textured face projects to a trapezoid; split it along one diagonal.
  function fixtureTop(corners,z,texture){
    const cameraPoints=corners.map(([x,y])=>camera(x,y));
    if(cameraPoints.some(p=>p.z<NEAR)){
      clippedPoly(corners,z,'#a7afa2');
      return;
    }
    const pts=cameraPoints.map(p=>[sx(p),sy(p,z)]);
    for(const opposite of [false,true]){
      const a=pts[opposite?2:0],b=pts[opposite?3:1],c=pts[opposite?1:3];
      g.save();g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.closePath();g.clip();
      g.transform((b[0]-a[0])/texture.width,(b[1]-a[1])/texture.width,
        (c[0]-a[0])/texture.height,(c[1]-a[1])/texture.height,a[0],a[1]);
      if(opposite){g.translate(texture.width,texture.height);g.scale(-1,-1);}
      g.drawImage(texture,0,0);g.restore();
    }
  }
  function drawFixture(e,group){
    const def=CATALOG[e.type], turn=e.rot||0, scale=e.subcell?.5:1;
    const point=(u,v)=>{
      const x=u*scale,y=v*scale;
      switch(turn){
        case 1: return [e.x+def.h*scale-y,e.y+x];
        case 2: return [e.x+def.w*scale-x,e.y+def.h*scale-y];
        case 3: return [e.x+y,e.y+def.w*scale-x];
        default: return [e.x+x,e.y+y];
      }
    };
    // Depth relationships are defined in the fixture's own axes. Undo its
    // placement transform so a walk around the shop also turns the draw order.
    const dx=(cam.x-e.x)/scale,dy=(cam.y-e.y)/scale;
    let eyeX=dx,eyeY=dy;
    if(turn===1){eyeX=dy;eyeY=def.h-dx;}
    if(turn===2){eyeX=def.w-dx;eyeY=def.h-dy;}
    if(turn===3){eyeX=def.w-dy;eyeY=dx;}
    for(const part of fixtureDrawOrder(e.type,eyeX,eyeY,eye/scale)){
      if(group!==undefined && part.group!==group)continue;
      const {x,y,w,d,faces}=part,z=part.z*scale,top=(part.z+part.h)*scale;
      const corners=[point(x,y),point(x+w,y),point(x+w,y+d),point(x,y+d)];
      const materials=[faces.back,faces.side,faces.front,faces.side];
      for(let i=0;i<4;i++){
        const a=corners[i],b=corners[(i+1)%4];
        const facing=(b[1]-a[1])*(cam.x-a[0])-(b[0]-a[0])*(cam.y-a[1]);
        if(facing>0)panel(b,a,z,top,materials[i]);
      }
      if(eye>top)fixtureTop(corners,top,faces.top);
      else if(eye<z)clippedPoly(corners,z,'#465459');
    }
  }
  function drawEntrance(e){
    const p=entrancePlate(e.doorStyle),rot=e.rot||0;
    const center=[e.x+.5,e.y+.5],ux=[1,0,-1,0][rot],uy=[0,1,0,-1][rot];
    const depth=p.depth*.5,height=2.3;
    const point=(u,d)=>[center[0]+(u-.5)*ux-d*uy,center[1]+(u-.5)*uy+d*ux];
    const uCam=.5+(cam.x-center[0])*ux+(cam.y-center[1])*uy;
    const dCam=-(cam.x-center[0])*uy+(cam.y-center[1])*ux;
    const face=d=>panel(point(0,d),point(1,d),0,height,p.art);
    const inside=Math.abs(dCam)<depth,near=dCam>=0?depth:-depth;
    // Only the opaque rim has thickness; the open passage and gaps in the lantern gallery
    // show whatever is physically behind the entrance.
    if(!inside)face(-near);
    for(const edge of p.sides){
      const z=(1-edge.v)*height;
      if(edge.dx){
        if((uCam-edge.u)*edge.dx<=0)continue;
        panel(point(edge.u,-depth),point(edge.u,depth),(1-edge.v2)*height,z,null,1,edge.color);
      }else if((eye-z)*(-edge.dy)>0){
        clippedPoly([point(edge.u,-depth),point(edge.u2,-depth),point(edge.u2,depth),point(edge.u,depth)],z,edge.color);
      }
    }
    if(!inside)face(near);
  }
  function addGlassToClip(path,start,end,top,bottom){
    let a=camera(...start),b=camera(...end);
    if(a.z<NEAR&&b.z<NEAR)return;
    if(a.z<NEAR){
      const f=(NEAR-a.z)/(b.z-a.z);a={x:a.x+(b.x-a.x)*f,z:NEAR};
    }else if(b.z<NEAR){
      const f=(NEAR-b.z)/(a.z-b.z);b={x:b.x+(a.x-b.x)*f,z:NEAR};
    }
    const left=sx(a),right=sx(b);
    if(right<left)[a,b]=[b,a];
    path.moveTo(sx(a),sy(a,top));path.lineTo(sx(b),sy(b,top));
    path.lineTo(sx(b),sy(b,bottom));path.lineTo(sx(a),sy(a,bottom));path.closePath();
  }
  function drawJoint(e,items,z){
    const mask=jointMask(items,e),outline=jointOutline(e.type,e.rot,mask);
    const pts=outline.map(([u,v])=>[e.x+u,e.y+v]);
    const faces=[];
    let offset=0;
    for(let i=0;i<pts.length;i++){
      const j=(i+1)%pts.length,a=pts[i],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1];
      const length=Math.hypot(dx,dy),side=jointEndSide(outline[i],outline[j]);
      if(dy*(cam.x-a[0])-dx*(cam.y-a[1])>0 && (side<0||!(mask&(1<<side)))){
        const dist=camera((a[0]+b[0])*.5,(a[1]+b[1])*.5).z;
        faces.push({a,b,length,offset,dist});
      }
      offset+=length;
    }
    faces.sort((a,b)=>b.dist-a.dist);
    const fish=jointSwimmers(items,e,sec),clip=fish.length?new Path2D():null;
    const texture=texturedTank(jointGlass,0);
    for(const {a,b,length,offset} of faces){
      panel(a,b,0,.19,null,1,'#263e57');
      panel(a,b,.06,.084,null,1,'#c5a876');
      panel(a,b,.17,.19,null,1,'#6cb0b6');
      panel(a,b,.19,z-.055,texture,length,null,offset);
      panel(a,b,z-.055,z-.02,null,1,'#447e95');
      panel(a,b,z-.02,z,null,1,'#c1ead9');
      if(clip)addGlassToClip(clip,a,b,z-.055,.19);
    }
    if(eye>z)clippedPoly(pts,z,'#81d3d4');
    if(!clip)return;
    g.save();g.clip(clip);
    for(const f of fish){
      const p=camera(e.x+f.x,e.y+f.y);
      if(p.z<=NEAR)continue;
      const {image,length}=fishFrame(f.species,(Math.floor(sec*7)+f.seed)%8);
      const size=focal*.46*length/p.z, orientation=f.dx*rightX+f.dy*rightY;
      g.save();g.translate(sx(p),sy(p,.25+(z-.38)*f.depth));
      g.scale((orientation<0?-1:1)*(.42+.58*Math.abs(orientation)),1);
      g.drawImage(image,-size/2,-size/4,size,size/2);g.restore();
    }
    g.restore();
  }
  function drawBlock(e,items,group){
    const type=e.type, tank=WATER.has(type), cat=CATALOG[type];
    if(!cat)return;
    let {x,y,w:bw,h:bh}=bounds(e),z=cat.height||1;
    if(isJoint(type)){drawJoint(e,items,z);return;}
    if(MODULAR.has(type)){drawFixture(e,group);return;}
    if(type==='plant'||type==='plantSmall'||type==='plantLarge'||type==='lamp'){
      if(e.subcell)z*=.5;
      billboard(x+bw*.5,y+bh*.5,z,type==='lamp'?.47*bw:z*.60,sprites[type==='lamp'?'lamp':'plant']);return;
    }
    if(type==='sign'){const inset=.18;x+=inset;y+=inset;bw-=inset*2;bh-=inset*2;z=1.04;}
    if(type==='bench'){
      const across=e.rot%2===0;
      const corners=[[x+.08,y+.08],[x+bw-.08,y+.08],[x+bw-.08,y+bh-.08],[x+.08,y+bh-.08]];
      const back=[corners[e.rot%4],corners[(e.rot+1)%4]];
      const front=[corners[(e.rot+2)%4],corners[(e.rot+3)%4]];
      const edge=across ? .045 : .07;
      for(const [px,py] of corners) {
        panel([px-edge,py],[px+edge,py],0,.34,null,1,'#33404e');
        panel([px,py-edge],[px,py+edge],0,.34,null,1,'#233243');
      }
      clippedPoly(corners,.34,'#b88a53');
      panel(front[0],front[1],.28,.34,null,1,'#8f6b4f');
      for(let j=0;j<3;j++)panel(back[0],back[1],.39+.12*j,.48+.12*j,null,1,['#af8051','#bd8c57','#d6a369'][j]);
      return;
    }
    if(type==='sign'){
      const px=x+bw*.5,py=y+bh*.5;
      panel([px-.08,py],[px+.08,py],0,.59,null,1,'#3a4b57');
      panel([px,py-.07],[px,py+.07],0,.59,null,1,'#647077');
      const [dx,dy]=[[.3,0],[0,.3],[-.3,0],[0,-.3]][e.rot||0];
      const front=(cam.x-px)*(-dy)+(cam.y-py)*dx>=0;
      const a=[px-dx,py-dy],b=[px+dx,py+dy];
      panel(front?a:b,front?b:a,.48,z,(front?textures.sign:textures['sign-back'])||textures.sign);
      return;
    }
    if(type==='door'){
      if(hasEntranceArt(e.doorStyle)){drawEntrance(e);return;}
      const tangent=e.rot%2===0 ? [1,0] : [0,1];
      const center=[x+bw*.5,y+bh*.5],half=.5;
      const a=[center[0]-tangent[0]*half,center[1]-tangent[1]*half],b=[center[0]+tangent[0]*half,center[1]+tangent[1]*half];
      // The passable opening is always visible between the two jambs.
      panel(a,[a[0]+tangent[0]*.075,a[1]+tangent[1]*.075],0,2.24,null,1,'#bb9966');
      panel([b[0]-tangent[0]*.075,b[1]-tangent[1]*.075],b,0,2.24,null,1,'#bb9966');
      panel(a,b,2.02,2.24,textures.door);return;
    }
    const wall=type==='wall'||type==='wallTile';
    const gap=isEdgeWall(e)?0:tank?.04:wall?0:.055;
    x+=gap;y+=gap;bw-=2*gap;bh-=2*gap;
    const pts=type==='round'
      ? Array.from({length:18},(_,i)=>[x+bw*(.5+.5*Math.cos(i/18*TAU)),y+bh*(.5+.5*Math.sin(i/18*TAU))])
      : [[x,y],[x+bw,y],[x+bw,y+bh],[x,y+bh]];
    const faces=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1];
      if(dy*(cam.x-a[0])-dx*(cam.y-a[1])<=0)continue;
      faces.push({a,b,i});
    }
    for(const {a,b,i} of faces){
      if(isEdgeWall(e)){
        const longFace=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>.5;
        if(longFace)panel(a,b,0,z,wallFaceTexture(e,sec));
        else panel(a,b,0,z,null,1,'#788781');
      }else if(tank){
        const foot=Math.min(.29,z*.23);
        panel(a,b,0,foot,null,1,i%2?'#314b5b':'#3b5962');
        panel(a,b,foot*.73,foot*.84,null,1,'#ad9967');
        if(type==='round'){
          // Continuous glass keeps the fish from repeating on each narrow face.
          panel(a,b,foot,z-.045,texturedTank(e,0),2/pts.length,null,i*2/pts.length);
        }else{
          panel(a,b,foot,z-.045,texturedTank(e,(i+(e.rot||0))%2));
        }
        panel(a,b,z-.045,z,null,1,'#afbc9d');
      }else{
        const tex=textures[type]||textures.wall;
        panel(a,b,0,z,tex,wall?Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1]))):1);
      }
    }
    if(eye>z)clippedPoly(pts,z,isEdgeWall(e)?'#d9d4b5':tank?'#72cbd3':type==='bench'?'#cfa575':'#819aa0');
  }
  function billboard(x,y,z,width,tex) {
    const p=camera(x,y);if(p.z<.14)return;
    const center=sx(p),base=sy(p,0),widthPx=width*focal/p.z,ht=z*focal/p.z;
    if(center+widthPx*.5<0||center-widthPx*.5>w||base<horizon-h*2 || base-ht>h)return;
    if(tex===sprites.lamp){
      const r=Math.min(52,widthPx*.9),ly=base-ht*.66;
      if(r>1){const grad=g.createRadialGradient(center,ly,0,center,ly,r);grad.addColorStop(0,'#ffe09b72');grad.addColorStop(1,'#ffe09b00');g.fillStyle=grad;g.fillRect(center-r,ly-r,r*2,r*2);}
    }
    const rect={x:Math.round(center-widthPx*.5),y:Math.round(base-ht),w:Math.max(1,Math.ceil(widthPx)),h:Math.max(1,Math.ceil(ht))};
    g.drawImage(tex,rect.x,rect.y,rect.w,rect.h);
    return rect;
  }
  let backdrop=null,lastPaint=0,mapFloor=null,lastState=null,lastVersion=null;
  let shore=null;
  const grass = meadowTexture();
  const mosaic = 1, pathAcross = 2, pathAlong = 3, firstFinish = 4;
  const finishPixels = floorFinishes.flatMap(type=>[0,1,2,3].map(turn=>
    floorTexture(type,turn).getContext('2d').getImageData(0,0,48,48).data));
  function roomPlanes(state,land,outdoors) {
    if(!backdrop || backdrop.width!==w || backdrop.height!==h){backdrop=g.createImageData(w,h);shore=new Int16Array(w);}
    if(lastState!==state || lastVersion!==state.layoutVersion){
      mapFloor=new Uint8Array(land.w*land.h);
      for(const item of state.items){
        if(CATALOG[item.type]?.layer!=='floor')continue;
        const finish=floorFinishes.indexOf(item.type);
        mapFloor[item.y*land.w+item.x]=finish>=0?firstFinish+finish*4+(item.rot&3)
          :item.type==='path'?(item.rot%2?pathAlong:pathAcross):mosaic;
      }
      lastState=state;lastVersion=state.layoutVersion;
    }
    if(outdoors)for(let x=0;x<w;x++){
      const bearing=cam.angle+Math.atan((x-w*.5)/focal);
      shore[x]=Math.round(horizon-h*(.053+.017*Math.sin(bearing*12)+.008*Math.cos(bearing*23)+.005*Math.sin(bearing*39)));
    }
    const data=backdrop.data;
    for(let row=0;row<h;row++){
      const d=row-horizon, floor=d>0;
      const z=Math.min(60,Math.abs((floor?eye:2.9-eye)*focal/(d || .001)));
      const sx0=-w*.5/focal*z, stepX=rightX*z/focal,stepY=rightY*z/focal;
      let wx=cam.x+dirX*z+rightX*sx0, wy=cam.y+dirY*z+rightY*sx0;
      const shade=Math.min(28,z*1.7);
      const detail=Math.min(1,4/z);
      for(let col=0,idx=row*w*4;col<w;col++,idx+=4,wx+=stepX,wy+=stepY){
        const bx=Math.floor(wx),by=Math.floor(wy), fx=wx-bx,fy=wy-by;
        const a=Math.floor(fx*48),b=Math.floor(fy*48);
        const n=((a*31+b*51+(a^b)*7)&15)-8;
        let r,gr,bl;
        if(floor){
          const inside=bx>=0&&by>=0&&bx<land.w&&by<land.h;
          const installed=inside&&mapFloor[by*land.w+bx];
          const tint=((bx*19+by*7)&7)*2;
          const seam=a===0||b===0;
          if(installed>=firstFinish){
            const rgb=finishPixels[installed-firstFinish], n=(b*48+a)*4;
            r=rgb[n]-shade;gr=rgb[n+1]-shade;bl=rgb[n+2]-shade;
          }else if(installed===pathAcross||installed===pathAlong){
            const u=installed===pathAcross?a:b, v=installed===pathAcross?b:a;
            const row=v>>4, joint=(u+12*(row%2))%24;
            const mortar=seam || joint===0 || (v%16)===0;
            const bevel=joint===1 || (v%16)===1;
            const grain=n*.45*detail-shade+(mortar?-24:bevel?12:0);
            r=185+grain;gr=171+grain;bl=134+grain;
          }else if(outdoors&&installed===mosaic){
            // Mirrors the nested blue-and-brass mosaic in the isometric floor sprite.
            const inset=Math.min(a,b,47-a,47-b);
            const gold=inset===4 || (inset>=17&&inset<21);
            const lightBand=inset>=9&&inset<17;
            const grain=n*.6-shade-(seam?16:0);
            r=(gold?214:lightBand?139:116)+grain;
            gr=(gold?192:lightBand?166:149)+grain;
            bl=(gold?145:lightBand?176:164)+grain;
          }else if(outdoors){
            // The meadow extends beyond the survey boundary. Land purchases move the
            // walkable boundary only; the scenery and its texture stay in world space.
            const coastX=(wx-W*.5)/(W*.87), coastY=(wy-H*.5)/(H*.88);
            const coast=coastX*coastX+coastY*coastY;
            if(coast>1){
              const rowPatch=Math.floor(wy*10);
              const ripple=(Math.floor(wx*2+rowPatch*.71)*37+rowPatch*113)&63;
              const glint=ripple<5&&Math.floor(wy*80)%8<2 ? Math.max(0,24-z) : 0;
              const haze=Math.min(20,z*.8);
              r=65+haze*.9+glint;gr=107+haze*.7+glint;bl=120+haze*.42+glint;
            }else{
              const tx=Math.floor(wx*22),ty=Math.floor(wy*22);
              const blade=grass[(ty&127)*128+(tx&127)];
              const variation=grass[((ty>>4)&127)*128+((tx>>4)&127)]*.7;
              const grain=blade*detail+variation-shade*.56;
              const sand=Math.max(0,(coast-.85)/.15);
              r=129+grain+sand*52;gr=150+grain+sand*21;bl=111+grain+sand*24;
            }
          }else{
            const line=seam?-20:(a===1||b===1)?14:0;
            const grain=n*.53+line-shade+tint;
            r=(installed?105:96)+grain;gr=(installed?131:122)+grain;bl=(installed?141:142)+grain;
          }
        }else if(outdoors){
          if(row>=shore[col]){
            const near=row>shore[col]+h*.014;
            r=near?88:110;gr=near?116:135;bl=near?123:136;
          }else{
            const mist=Math.max(0,1+(row-horizon)/(h*.65));
            r=61+105*mist;gr=93+96*mist;bl=122+69*mist;
          }
        }else{
          const beam=(a<4&&bx%2===0)||(b<3&&by%2===0);
          const grain=(a===0||b===0?-8:0)+n*.28-shade*.6;
          r=(beam?66:101)+grain;gr=(beam?55:89)+grain;bl=(beam?56:84)+grain;
        }
        data[idx]=r;data[idx+1]=gr;data[idx+2]=bl;data[idx+3]=255;
      }
    }
    g.putImageData(backdrop,0,0);
  }
  function backgroundWalls(land){
    const {w,h}=land;
    const edge=[[[0,0],[w,0]],[[w,0],[w,h]],[[w,h],[0,h]],[[0,h],[0,0]]];
    for(const [a,b]of edge){
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      panel(a,b,0,2.92,oldWall,len*.6);
    }
  }
  function safeMove(state,dx,dy) {
    const p=state.player;
    if(directorFits(state,p.x+dx,p.y))p.x+=dx;
    if(directorFits(state,p.x,p.y+dy))p.y+=dy;
  }
  function update(state,dt) {
    const p=state.player;
    const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    p.angle=(p.angle+dt*turn*1.9)%TAU;
    const forward=(Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')))-stick.y;
    const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stick.x;
    const length=Math.max(1,Math.hypot(forward,strafe)),step=dt*2.25/length;
    if(forward||strafe)safeMove(state,(Math.cos(p.angle)*forward-Math.sin(p.angle)*strafe)*step,(Math.sin(p.angle)*forward+Math.cos(p.angle)*strafe)*step);
  }
  let drawnObjects=[];
  function draw(now) {
    if(!active)return;
    const state=getState(), dt=last?Math.max(0,Math.min(.075,(now-last)/1000)):0;
    last=now;if(!isStaffPanelOpen())update(state,dt);
    if(lastPaint && now-lastPaint<1000/30)return;
    lastPaint=now;
    const layoutWidth=canvas.clientWidth,layoutHeight=canvas.clientHeight;
    if(!layoutWidth||!layoutHeight)return;
    w=Math.max(160,Math.min(520,Math.round(layoutWidth*.8)));
    h=Math.max(90,Math.round(w*layoutHeight/layoutWidth));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    g.imageSmoothingEnabled=false;cam=state.player;sec=now*.001;
    dirX=Math.cos(cam.angle);dirY=Math.sin(cam.angle);rightX=-dirY;rightY=dirX;
    focal=w*.5/Math.tan(FOV/2);horizon=h*(.49+pitch);
    const land=landBounds(state),outdoors=state.mapKind==='player';
    roomPlanes(state,land,outdoors);
    if(!outdoors)backgroundWalls(land);
    const objects=[];
    for(const e of state.items){
      if(!CATALOG[e.type]||CATALOG[e.type].layer==='floor')continue;
      const b=bounds(e), x=b.x+b.w*.5,y=b.y+b.h*.5;
      const pt=camera(x,y),r=Math.hypot(b.w,b.h)*.5;
      if(pt.z+r<NEAR || Math.abs(pt.x)>Math.max(0,pt.z)*Math.tan(FOV*.5)+r*2)continue;
      const add=(b,group)=>{
        const nearX=Math.max(b.x,Math.min(cam.x,b.x+b.w)),nearY=Math.max(b.y,Math.min(cam.y,b.y+b.h));
        objects.push({dist:Math.hypot(nearX-cam.x,nearY-cam.y),entity:e,group,box:b});
      };
      if(staffedFixtures.has(e.type) && state.staff?.length){
        for(const [group,part] of furnitureBounds(e.type,e.rot).entries()){
          add({x:e.x+part.x,y:e.y+part.y,w:part.w,h:part.h},group);
        }
      }else add(b);
    }
    for(const v of state.visitors||[]){
      if(camera(v.x,v.y).z>.14)objects.push({dist:Math.hypot(cam.x-v.x,cam.y-v.y),visitor:v,box:{x:v.x,y:v.y,w:0,h:0}});
    }
    for(const person of state.staff||[]){
      const pose=staffPose(person,state);
      if(pose && camera(pose.x,pose.y).z>.14)objects.push({person,pose,box:{x:pose.x,y:pose.y,w:0,h:0},dist:Math.hypot(cam.x-pose.x,cam.y-pose.y)});
    }
    const shu=residentShu(state,now);
    if(shu && camera(shu.position.x,shu.position.y).z>.14){
      objects.push({dist:Math.hypot(cam.x-shu.position.x,cam.y-shu.position.y),shu,box:{...shu.position,w:0,h:0}});
    }
    drawnObjects=staffDepthOrder(objects,cam);
    for(const o of drawnObjects)drawObject(o,state);
    drawAmbientLight(g,state,0,0,w,h);
  }
  function drawObject(o,state){
      if(o.entity){drawBlock(o.entity,state.items,o.group);return;}
      if(o.shu){
        const dog=o.shu,{x,y}=dog.position;
        const distance=Math.max(.001,Math.hypot(cam.x-x,cam.y-y));
        const toViewerX=(cam.x-x)/distance,toViewerY=(cam.y-y)/distance;
        const sideways=dog.dx*toViewerY-dog.dy*toViewerX;
        const toward=dog.dx*toViewerX+dog.dy*toViewerY;
        const image=shuSprite(dog,sideways,toward);
        billboard(x,y,.62,.62*image.width/image.height,image);
        return;
      }
      const v=o.visitor||o.person.work;
      if(!o.person && o.dist<=VISITOR_FADE_NEAR)return;
      const fx=v.direction==='east'?1:v.direction==='west'?-1:0;
      const fy=v.direction==='south'?1:v.direction==='north'?-1:0;
      const position=o.pose||v,dx=cam.x-position.x,dy=cam.y-position.y;
      const behind=(dx*fx+dy*fy)<-.35*Math.hypot(dx,dy);
      const left=fx*rightX+fy*rightY<0;
      const face=behind?(left?'backLeft':'back'):(left?'left':'right');
      if(o.person){
        const image=staffSprite(o.person,v.action,o.pose.frame,face),height=1.59;
        o.image=image;o.rect=billboard(position.x,position.y,height,height*image.width/image.height,image);
        return;
      }
      const step=(v.phase==='watch'||v.phase==='using')?0:Math.floor((v.gait||0)*6)%4;
      const sprite=visitorSprite(v,step,face), height=sprite.child?1.12:1.52;
      const fade=Math.min(1,(o.dist-VISITOR_FADE_NEAR)/(VISITOR_FADE_FAR-VISITOR_FADE_NEAR));
      g.save();
      g.globalAlpha*=fade*fade*(3-2*fade);
      billboard(v.x,v.y,height,height*sprite.image.width/sprite.image.height,sprite.image);
      g.restore();
  }
  // Test a single pixel against the same painted objects, front to back, only on
  // taps over a worker. A foreground shelf, tank or visitor covers only its ink.
  const probe=surface(1,1).getContext('2d',{willReadFrequently:true});
  function pickStaff(point){
    const target={x:Math.floor(point.x*w/canvas.clientWidth),y:Math.floor(point.y*h/canvas.clientHeight)};
    const touches=o=>o.person && o.rect && staffPixel(o.image,o.rect,target);
    if(!drawnObjects.some(touches))return;
    const previous=g;let person=null;
    try{
      g=probe;g.save();g.translate(-target.x,-target.y);g.imageSmoothingEnabled=false;
      for(let i=drawnObjects.length-1;i>=0;i--){
        const obj=drawnObjects[i];
        if(obj.person){if(touches(obj)){person=obj.person;break;}continue;}
        g.clearRect(target.x,target.y,1,1);drawObject(obj,getState());
        if(g.getImageData(0,0,1,1).data[3]>128)break;
      }
    }finally{probe.restore();g=previous;}
    if(person)onStaff?.(person.id);
  }
  function setStick(ev){
    const point=pointerInElement(pad,ev),rad=pad.offsetWidth*.5;
    let x=(point.x-rad)/(rad*.75),y=(point.y-pad.offsetHeight*.5)/(rad*.75);
    const d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;stick.x=x;stick.y=y;
    knob.style.left=(50+x*27)+'%';knob.style.top=(50+y*27)+'%';
  }
  function downPad(ev){if(padId!==null||isStaffPanelOpen())return;ev.preventDefault();padId=ev.pointerId;pad.setPointerCapture(padId);setStick(ev);}
  function movePad(ev){if(padId===ev.pointerId){ev.preventDefault();setStick(ev);}}
  function upPad(ev){if(ev.pointerId!==padId)return;padId=null;stick.x=stick.y=0;knob.style.left=knob.style.top='50%';}
  let lookStart=null;
  function downLook(ev){
    if(!active||lookId!==null||isStaffPanelOpen()||ev.button!==0)return;
    ev.preventDefault();lookId=ev.pointerId;
    const point=pointerInElement(canvas,ev);lookStart=point;lookX=point.x;lookY=point.y;
    canvas.setPointerCapture(lookId);
  }
  function moveLook(ev){
    if(!active||ev.pointerId!==lookId)return;
    const point=pointerInElement(canvas,ev);
    if(lookStart && Math.hypot(lookStart.x-point.x,lookStart.y-point.y)>5)lookStart=null;
    const gain=1.95/Math.max(200,canvas.clientWidth);
    const p=getState().player;p.angle=(p.angle+(point.x-lookX)*gain*2.4)%TAU;
    pitch=Math.max(-.26,Math.min(.26,pitch+(point.y-lookY)*.49/Math.max(100,canvas.clientHeight)));
    lookX=point.x;lookY=point.y;ev.preventDefault();
  }
  function upLook(ev){
    if(ev.pointerId!==lookId)return;
    const start=lookStart;lookId=null;lookStart=null;
    if(ev.type!=='pointerup'||!start||padId!==null||isStaffPanelOpen())return;
    const end=pointerInElement(canvas,ev);
    if(Math.hypot(start.x-end.x,start.y-end.y)<=5)pickStaff(end);
  }
  function keyDown(ev){
    const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    if(isStaffPanelOpen())return;
    if(ev.code==='Escape'&&active){ev.preventDefault();onExit?.();return;}
    if(active&&allowed.includes(ev.code)){ev.preventDefault();keys.add(ev.code);}
  }
  function keyUp(ev){keys.delete(ev.code);}
  function resetInput(){
    releasePointer(pad,padId);releasePointer(canvas,lookId);
    padId=lookId=null;lookStart=null;keys.clear();stick.x=stick.y=0;
    knob.style.left=knob.style.top='50%';
  }
  let events=null;
  function enter(){
    if(active)return;active=true;last=lastPaint=0;
    const state=getState();
    pitch=state.mapKind==='player'?-.16:0;
    if(!state.player||!directorFits(state,state.player.x,state.player.y)){
      const [x,y]=nearestOpen(state);state.player={x,y,angle:-Math.PI*.5};
      const target=state.items.find(e=>e.type==='large');
      if(target){const b=bounds(target);state.player.angle=Math.atan2(b.y+b.h*.5-y,b.x+b.w*.5-x);}
    }
    if(!Number.isFinite(state.player.angle))state.player.angle=-Math.PI*.5;
    canvas.style.touchAction='none';canvas.style.imageRendering='pixelated';
    pad.style.display='block';events=new AbortController();const o={signal:events.signal};
    pad.addEventListener('pointerdown',downPad,o);pad.addEventListener('pointermove',movePad,o);
    pad.addEventListener('pointerup',upPad,o);pad.addEventListener('pointercancel',upPad,o);
    pad.addEventListener('lostpointercapture',upPad,o);
    canvas.addEventListener('pointerdown',downLook,o);canvas.addEventListener('pointermove',moveLook,o);
    canvas.addEventListener('touchend',ev=>ev.preventDefault(),{...o,passive:false});
    canvas.addEventListener('pointerup',upLook,o);canvas.addEventListener('pointercancel',upLook,o);
    canvas.addEventListener('lostpointercapture',upLook,o);
    window.addEventListener('keydown',keyDown,o);window.addEventListener('keyup',keyUp,o);window.addEventListener('blur',resetInput,o);
    onViewportChange(resetInput,o);
    draw(performance.now());
  }
  function leave(){
    if(!active)return;active=false;events?.abort();events=null;resetInput();pad.style.display='none';tankCache.clear();
  }
  return {enter,leave,draw};
}
