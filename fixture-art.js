import { R, polygon, frame, fish, label, planks, noise, ink, deep, aqua, gold, gleam, pale, steel } from './venue-pixels.js';
import { petPaints, petFurniture } from './harbor-furniture.js';
import { buildMarket, marketPaints } from './market-art.js';
import { buildAmenity, amenityPaints } from './amenity-art.js';

// The management view and the walkthrough share the same furniture and surface artwork.
const specs = {
  snackLocker:{ w: 1, d: 1, h: 1.26, base: '#246668' },
  dogBed:     { w: 1, d: 1, h: .34, base: '#da6053' },
  counter:    { w: 2, d: 1, h: 1.24, base: '#315664' },
  trash:      { w: 1, d: 1, h: .88, base: '#506b70' },
  vending:    { w: 1, d: 1, h: 1.64, base: '#9b5151' },
  toilet:     { w: 2, d: 2, h: 2.20, base: '#507a83' },
  shop:       { w: 2, d: 2, h: 2.02, base: '#477e7d' },
  restaurant: { w: 3, d: 2, h: 2.35, base: '#ab7354' },
  arcade:     { w: 3, d: 2, h: 2.40, base: '#465770' }
};
export const fixtureKinds = Object.keys(specs);
export const fixtureArtKeys = fixtureKinds.flatMap(type => [0,1,2,3].map(r => type + '-' + r));
export const staffedFixtures = new Set(['counter','shop','restaurant','arcade']);
export const openVenues = new Set(['counter','shop','restaurant','arcade','toilet']);

const cachedGeometry=new Map(), cachedSprites=new Map(), cachedFaces=new Map(), textures=new Map();
const surface=(w,h)=>{const c=document.createElement('canvas'); c.width=w;c.height=h;return c;};
function slats(g,x,y,w,h){frame(g,x,y,w,h,ink,steel,'#455f6b');for(let b=2;b<h-1;b+=3)R(g,x+2,y+b,w-4,1,'#253e4c');}
function material(key,face,w,h,paint) {
  const id=key+'/'+face+'/'+w+'/'+h;if(textures.has(id))return textures.get(id);
  const c=surface(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;paint(g,w,h,face);
  textures.set(id,c);return c;
}
function plain(key,base,edge=base,highlight=base){
  return (g,w,h,face)=>{R(g,0,0,w,h,face==='top'?highlight:base);noise(g,w,h,31+key.length*99,.09);
    R(g,0,0,w,1,highlight);R(g,0,h-1,w,1,edge);};
}
function counterBody(g,w,h,face){
  if(face==='top'){planks(g,w,h,'#a18464');return;}planks(g,w,h,'#927652');
  if(face==='front'){
    R(g,2,4,w-4,h-9,'#ada791');
    for(let i=0;i<3;i++){const step=(w-6)/3;frame(g,3+i*step,5,step-1,h-12,'#4f6065','#b7af8a','#47626c',2);}
    const sw=Math.round(w*.66),sh=Math.max(15,Math.round(h*.50)), x=Math.round((w-sw)/2),y=Math.round((h-sh)/2);
    frame(g,x,y,sw,sh,ink,gleam,deep,2);fish(g,x+5,y+(sh-10)/2,1,aqua);label(g,'TICKETS',x+sw*.65,y+(sh-5)/2,1,gleam);
  }else if(face==='back'){
    for(let i=0;i<3;i++){const step=(w-8)/3;frame(g,3+i*step,5,step-2,h-11,'#51493e','#c3a980','#8d7156',2);
      R(g,10+i*step,10,8,2,gold);}
  }else{frame(g,3,4,w-6,h-9,'#5b5044','#c1a681','#97795a',2);slats(g,6,h*.55,w-12,8);}
  R(g,0,h-4,w,2,'#3b494c');R(g,0,h-2,w,2,gold);
}
function marble(g,w,h,face){
  R(g,0,0,w,h,face==='top'?'#aabbb0':'#647e83');noise(g,w,h,214,.23);
  for(let x=3;x<w;x+=7){const y=(x*29)%h;R(g,x,y,4,1,'#d3ceaa');}
  R(g,0,0,w,2,'#eddbac');R(g,0,h-2,w,1,gold);
}
function register(g,w,h,face){
  frame(g,0,0,w,h,ink,'#a6b5a5','#52646d');
  if(face==='front'||face==='back'){frame(g,3,3,w-6,h*.63,ink,'#6f9298','#80c6bc',2);
    R(g,6,6,w*.33,2,'#d0edd5');R(g,w*.62,h*.3,w*.17,3,'#477968');}
  if(face==='top'||face==='back')for(let i=0;i<8;i++)R(g,3+i%4*4,h-6+Math.floor(i/4)*2,3,1,steel);
}
function keys(g,w,h,face){
  frame(g,0,0,w,h,ink,steel,'#405765');
  if(face==='top'){
    for(let r=0;r<3;r++)for(let n=0;n<5;n++){const dx=3+n*(w-6)/5,dy=2+r*(h-4)/3;
      R(g,dx,dy,(w-8)/5,(h-5)/3,n===4?'#99c9bd':'#9aa8a3');R(g,dx,dy,2,1,pale);}
  }
}
function bowl(g,w,h,face){
  R(g,0,0,w,h,'#4a8996');
  if(face==='top'){frame(g,0,0,w,h,'#366678',pale,'#c89358',2);
    for(let i=0;i<6;i++)R(g,3+(i*7)%(w-5),3+(i*3)%Math.max(1,h-4),3,2,i%2?'#6a9b68':'#e1b974');}
  else{R(g,0,0,w,2,pale);R(g,0,h-2,w,1,gold);}
}
function paper(g,w,h){R(g,0,0,w,h,pale);if(h<5)return;R(g,0,0,w,h*.24,'#557e8b');for(let y=h*.36;y<h-1;y+=4)R(g,2,y,w*.61,1,'#9daba3');}
function roof(g,w,h,face){
  R(g,0,0,w,h,face==='top'?'#587482':'#405767');noise(g,w,h,929);
  if(face==='top')for(let x=3;x<w;x+=11){R(g,x,0,2,h,'#394f5c');R(g,x+2,0,1,h,'#91a3a1');}
  else {R(g,0,0,w,2,steel);R(g,0,h-3,w,2,gold);}
}
function vendingBody(g,w,h,face){
  R(g,0,0,w,h,'#af6056');noise(g,w,h,638);
  if(face==='front'){
    frame(g,2,2,w-4,h-4,'#703e41','#e69c7c','#954e4b',2);
    frame(g,4,5,w-8,h*.11,ink,gleam,deep);fish(g,7,6,.72,aqua);label(g,'SODA',w*.67,7,1,pale);
    const x0=6,y0=Math.round(h*.22),ww=Math.round(w*.73),hh=Math.round(h*.42);
    frame(g,x0-2,y0-2,ww+4,hh+4,'#593e41','#e0a173','#234458',2);
    for(let row=0;row<2;row++){
      const y=y0+row*hh/2;
      for(let n=0;n<4;n++){
        const x=x0+n*ww/4+1, bw=Math.max(3,Math.round(ww/4-3)),bh=Math.round(hh*.34);
        const c=['#8bd5c5','#e8a660','#d57d75','#a9bddb'][(n+row)%4];
        R(g,x+1,y+1,bw-2,2,pale);R(g,x,y+3,bw,bh,c);R(g,x,y+bh*.6,bw,2,'#e1d9b7');
        R(g,x+1,y+4,1,bh-3,'#e5e1bc');}
      R(g,x0,y+hh/2-2,ww,2,'#9db9ae');
    }
    for(let i=0;i<3;i++)R(g,w*.89,h*.29+4*i,2,2,i?'#dfb56b':aqua);
    frame(g,w*.66,h*.71,w*.23,7,ink,gold,'#374957');frame(g,w*.16,h*.80,w*.52,h*.12,'#714f48','#bcad8c',ink);
  }else if(face==='side'){
    R(g,w*.17,0,w*.14,h,'#d39a75');R(g,w*.34,0,2,h,gleam);fish(g,w*.16,h*.48,Math.min(1.1,w/24),pale);
  }else{frame(g,3,3,w-6,h-6,ink,'#cf8e75','#9a5850');slats(g,5,h*.68,w-10,h*.19);}
}
function bin(g,w,h,face){
  frame(g,0,0,w,h,'#344a54','#a5b3a2','#55767a',2);
  if(face==='front'){
    frame(g,w*.13,h*.15,w*.74,h*.58,'#36545b','#c5ad73',deep);
    // Pictogram: hand dropping litter into a slatted bin.
    const x=w*.31,y=h*.32;R(g,x+2,y-1,6,3,aqua);R(g,x+6,y+2,4,2,aqua);
    R(g,x+10,y+5,2,2,gleam);R(g,x+1,y+9,14,2,pale);
    polygon(g,[[x+2,y+12],[x+14,y+12],[x+12,y+19],[x+4,y+19]],'#8cbaad');
    R(g,x+6,y+13,1,5,'#466572');R(g,x+10,y+13,1,5,'#466572');
  }else if(face==='side'){for(let x=4;x<w;x+=5)R(g,x,4,1,h-8,'#819594');}
  R(g,0,h-5,w,2,'#9ca49a');
}
function binLid(g,w,h,face){
  frame(g,0,0,w,h,ink,'#c8ccb0','#7f9791',2);
  if(face==='top'){frame(g,w*.12,h*.26,w*.76,h*.47,'#a7b0a0','#536c70',ink,2);R(g,w*.16,h*.34,w*.67,2,'#314751');}
}
const paints = {
  counterBody, marble, register, keys, bowl, paper, roof, vendingBody, bin, binLid,
  plinth: plain('plinth','#45565e','#31424a','#748788'),
  brass: plain('brass',gold,'#7b704f',gleam),
  tillBase: plain('tillBase','#526975',ink,'#98a7a1'),
  ...marketPaints, ...amenityPaints, ...petPaints
};
function components(type){
  // Horizontal quantities are fractions of the footprint, vertical quantities are absolute metres.
  const all=[],size=specs[type];
  let group=0;
  const nextFurniture=()=>{group++;};
  function part(x,y,z,w,d,h,painter){
    if(type==='counter'){y=.48+.52*y;d*=.52;}
    const faces={}; const ww=size.w*w,dd=size.d*d;
    for(const face of ['front','back','side','top']){
      const tw=Math.max(9,Math.round((face==='side'?dd:ww)*58));
      const th=Math.max(5,Math.round((face==='top'?dd:h)*55));
      faces[face]=material(painter,face,tw,th,paints[painter]);
    }
    all.push({x:x*size.w,y:y*size.d,z,w:ww,d:dd,h,faces,group});
  }
  if(type==='counter'){
    part(.035,.11,0,.93,.78,.10,'plinth');part(.03,.07,.10,.94,.85,.69,'counterBody');
    part(0,.02,.79,1,.96,.10,'marble');
    part(.14,.36,.89,.20,.37,.08,'tillBase');part(.14,.30,.97,.20,.11,.27,'register');
    part(.14,.45,.97,.20,.21,.045,'keys');part(.61,.38,.89,.13,.29,.036,'paper');
    part(.79,.25,.89,.09,.17,.028,'tillBase');part(.805,.27,.918,.06,.13,.045,'brass');part(.82,.30,.963,.03,.06,.026,'brass');
  }else if(type==='snackLocker'||type==='dogBed'){
    petFurniture(type,part);
  }else if(type==='trash'){
    part(.15,.16,0,.70,.69,.09,'plinth');part(.12,.12,.09,.76,.76,.64,'bin');
    part(.10,.10,.73,.80,.80,.15,'binLid');
  }else if(type==='vending'){
    part(.08,.10,0,.84,.80,.10,'plinth');part(.05,.06,.10,.90,.88,1.48,'vendingBody');
    part(.04,.05,1.58,.92,.89,.06,'roof');
  }else if(type==='shop'||type==='restaurant'){
    buildMarket(type,part,nextFurniture);
  }else{
    buildAmenity(type,part,nextFurniture);
  }return all;
}
export function fixtureGeometry(type){
  if(!Object.hasOwn(specs,type))return null;
  if(!cachedGeometry.has(type))cachedGeometry.set(type,components(type));
  return cachedGeometry.get(type);
}

// Find planes between pieces of furniture once. At draw time the eye determines
// which side to draw first, including when a visitor walks around a counter.
const partitions = new Map();
const axes = [['x','w'], ['y','d'], ['z','h']];
function partition(parts) {
  let split, bestBalance = 0;
  for (const [axis, size] of axes) {
    const sorted = [...parts].sort((a,b) => a[axis] - b[axis]);
    let end = -Infinity;
    for (let i = 1; i < sorted.length; i++) {
      const previous = sorted[i-1];
      end = Math.max(end, previous[axis] + previous[size]);
      const start = sorted[i][axis], balance = Math.min(i, sorted.length-i);
      if (start + .00001 >= end && balance > bestBalance) {
        split = {axis, cut:(end+start)/2, sorted, i};
        bestBalance = balance;
      }
    }
  }
  if (!split) return {parts};
  const {axis, cut, sorted, i} = split;
  return {axis, cut, low:partition(sorted.slice(0,i)), high:partition(sorted.slice(i))};
}
export function fixtureDrawOrder(type, eyeX, eyeY, eyeZ) {
  if (!partitions.has(type)) partitions.set(type, partition(fixtureGeometry(type)));
  const result = [], eye = {x:eyeX, y:eyeY, z:eyeZ};
  function distance(part) {
    return (part.x + part.w/2 - eyeX)**2 + (part.y + part.d/2 - eyeY)**2 + (part.z + part.h/2 - eyeZ)**2;
  }
  function visit(node) {
    if (node.parts) {
      // Interlocking trim without a separating plane is small and local.
      if (node.parts.length === 1) result.push(node.parts[0]);
      else result.push(...[...node.parts].sort((a,b) => distance(b) - distance(a)));
      return;
    }
    const nearHigh = eye[node.axis] >= node.cut;
    visit(nearHigh ? node.low : node.high);
    visit(nearHigh ? node.high : node.low);
  }
  visit(partitions.get(type));
  return result;
}

// Project each nearest-neighbour surface in its local horizontal and vertical axes.
function paintFace(ctx,texture,p0,p1,p2,shade,outline){
  const ax=p1[0]-p0[0],ay=p1[1]-p0[1],bx=p2[0]-p0[0],by=p2[1]-p0[1];
  if(Math.abs(ax*by-ay*bx)<.2)return;
  const fourth=[p1[0]+bx,p1[1]+by];
  ctx.save();ctx.transform(ax/texture.width,ay/texture.width,bx/texture.height,by/texture.height,p0[0],p0[1]);
  ctx.drawImage(texture,0,0);
  if(shade){ctx.fillStyle='rgba(19,38,61,'+shade+')';ctx.fillRect(0,0,texture.width,texture.height);}
  ctx.restore();
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...p0);ctx.lineTo(...p1);ctx.lineTo(...fourth);ctx.lineTo(...p2);ctx.closePath();ctx.stroke();}
}
function corners(p){
  return [[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.d],[p.x,p.y+p.d]];
}
function turn(x,y,r,s){
  return r===1?[s.d-y,x]:r===2?[s.w-x,s.d-y]:r===3?[y,s.w-x]:[x,y];
}
// Floor bounds of each physical piece of furniture, in the installed orientation.
const furnitureBoundsCache = new Map();
export function furnitureBounds(type, rotation) {
  const key=type+'-'+rotation;
  if(furnitureBoundsCache.has(key))return furnitureBoundsCache.get(key);
  const groups=[];
  for(const part of fixtureGeometry(type)){
    const points=corners(part).map(([x,y])=>turn(x,y,rotation,specs[type]));
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const box=groups[part.group]??={x:Infinity,y:Infinity,right:-Infinity,bottom:-Infinity};
    box.x=Math.min(box.x,...xs);box.y=Math.min(box.y,...ys);
    box.right=Math.max(box.right,...xs);box.bottom=Math.max(box.bottom,...ys);
  }
  const result=groups.map(b=>({x:b.x,y:b.y,w:b.right-b.x,h:b.bottom-b.y}));
  furnitureBoundsCache.set(key,result);return result;
}
const faceName=['back','side','front','side'];
export function fixtureProjection(type,rotation=0,group=null){
  const s=specs[type];if(!s)return null;
  const r=((rotation%4)+4)%4,key=type+'-'+r+'-'+group;if(cachedSprites.has(key))return cachedSprites.get(key);
  const step=type==='trash'||type==='vending'?77:54, rise=step*.98,slope=step*15/36;
  const coords=(x,y,z)=>{const [a,b]=turn(x,y,r,s);return [(a-b)*step,(a+b)*slope-z*rise];};
  const parts=fixtureGeometry(type),geometry=group===null?parts:parts.filter(p=>p.group===group),all=[];
  for(const p of geometry)for(const [x,y]of corners(p)){all.push(coords(x,y,p.z),coords(x,y,p.z+p.h));}
  const minX=Math.floor(Math.min(...all.map(p=>p[0])))-1,minY=Math.floor(Math.min(...all.map(p=>p[1])))-1;
  const maxX=Math.ceil(Math.max(...all.map(p=>p[0])))+1,maxY=Math.ceil(Math.max(...all.map(p=>p[1])))+1;
  const c=surface(maxX-minX,maxY-minY),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const proj=(p,z)=>{const v=coords(p[0],p[1],z);return [v[0]-minX,v[1]-minY];};
  if(openVenues.has(type)){
    // Separate contact shadows leave the player's own floor visible in the aisles.
    for(const p of geometry){
      if(p.z>.05)continue;
      polygon(g,corners(p).map(corner=>{const [x,y]=proj(corner,0);return [x+2,y+1];}),
        'rgba(39,50,56,.19)');
    }
  }
  const far = 10000;
  const ordered=fixtureDrawOrder(type,(r<2?1:-1)*far,(r===0||r===3?1:-1)*far,far*2*slope/rise);
  for(const p of ordered){
    if(group!==null && p.group!==group)continue;
    const cs=corners(p),z=p.z,top=z+p.h;
    for(let i=0;i<4;i++){
      const a=cs[i],b=cs[(i+1)%4],va=turn(...a,r,s),vb=turn(...b,r,s);
      const nx=vb[1]-va[1],ny=va[0]-vb[0];if(nx+ny<=0)continue;
      paintFace(g,p.faces[faceName[i]],proj(b,top),proj(a,top),proj(b,z),nx>0?.16:0,'#344751');
    }
    paintFace(g,p.faces.top,proj(cs[0],top),proj(cs[1],top),proj(cs[3],top),0,'#596563');
  }
  const scale=36/step;
  const projection={image:c,left:minX*scale,top:minY*scale,width:c.width*scale,height:c.height*scale};
  cachedSprites.set(key,projection);return projection;
}
export function fixtureSprite(type,rotation=0){
  return fixtureProjection(type,rotation)?.image ?? null;
}
export function fixtureFaces(type){
  const s=specs[type];if(!s)return null;if(cachedFaces.has(type))return cachedFaces.get(type);
  const out={};
  for(const side of ['front','back','side','top']){
    const w=Math.ceil((side==='side'?s.d:s.w)*72),h=Math.ceil((side==='top'?s.d:s.h)*70);
    const c=surface(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;
    g.fillStyle=s.base;g.fillRect(0,0,w,h);
    const parts=fixtureGeometry(type).slice().sort((a,b)=>side==='side'?a.x-b.x:side==='top'?a.z-b.z:side==='front'?a.y-b.y:b.y-a.y);
    for(const p of parts){
      const x=side==='side'?s.d-p.y-p.d:side==='back'?s.w-p.x-p.w:p.x;
      const y=side==='top'?p.y:s.h-p.z-p.h,z=side==='side'?p.d:p.w;
      const xScale=w/(side==='side'?s.d:s.w),yScale=h/(side==='top'?s.d:s.h);
      g.drawImage(p.faces[side],Math.round(x*xScale),Math.round(y*yScale),Math.ceil(z*xScale),Math.ceil((side==='top'?p.d:p.h)*yScale));
    }
    out[side]=c;
  }cachedFaces.set(type,out);return out;
}
