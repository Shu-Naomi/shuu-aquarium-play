// The panes which light the walking dog are in floor coordinates, including
// wall-mounted aquariums and the open ends of connected exhibits.
import { CATALOG, rotatedSize } from './model.js';
import { edgeBounds, isEdgeWall } from './edge-walls.js';
import { isJoint, jointEndSide, jointMask, jointOutline } from './joint-tanks.js';

export const SHU_TILE_SCALE = .59;
const layouts=new WeakMap();
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

function lamp(e,items) {
  const b=isEdgeWall(e)?edgeBounds(e):{x:e.x,y:e.y,...rotatedSize(e)};
  let points=[[0,0],[1,0],[1,1],[0,1]], mask=0;
  if(e.type==='round'){
    points=Array.from({length:16},(_,i)=>[.5+.5*Math.cos(i*Math.PI/8),.5+.5*Math.sin(i*Math.PI/8)]);
  }else if(isJoint(e.type)){
    mask=jointMask(items,e);points=jointOutline(e.type,e.rot||0,mask);
  }
  const edges=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],z=points[(i+1)%points.length];
    if(mask){const side=jointEndSide(a,z);if(side>=0 && (mask&(1<<side)))continue;}
    const x=b.x+a[0]*b.w,y=b.y+a[1]*b.h,dx=(z[0]-a[0])*b.w,dy=(z[1]-a[1])*b.h;
    const length=dx*dx+dy*dy;
    if(e.type==='wallTank' && length<.5)continue;
    edges.push({x,y,dx,dy,length});
  }
  // Large and tall viewing panes illuminate a wider strip of the gallery.
  const height=CATALOG[e.type].height;
  return {bounds:b,edges,reach:1.35+.54*height+.16*Math.max(b.w,b.h),strength:clamp(.40+.20*height,.45,.84)};
}

function hallLights(state){
  const cached=layouts.get(state);
  if(cached && cached.version===state.layoutVersion && cached.items===state.items)return cached;
  const lamps=[],walls=[];
  for(const e of state.items){
    if(CATALOG[e.type]?.capacity)lamps.push(lamp(e,state.items));
    else if(e.type==='wall'||e.type==='wallTile'){
      walls.push(isEdgeWall(e)?edgeBounds(e):{x:e.x,y:e.y,...rotatedSize(e)});
    }
  }
  const layout={version:state.layoutVersion,items:state.items,lamps,walls};layouts.set(state,layout);return layout;
}

// Clip the segment to the interior of an opaque wall. Touching either end
// of a pane is allowed, so a window built flush with a wall can still glow.
function wallBetween(wall,x,y,dx,dy) {
  let start=.006,end=.994;
  for(const [p,d,min,max] of [[x,dx,wall.x,wall.x+wall.w],[y,dy,wall.y,wall.y+wall.h]]){
    if(Math.abs(d)<1e-7){if(p<=min||p>=max)return false;continue;}
    const a=(min-p)/d,b=(max-p)/d;
    start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
    if(start>=end)return false;
  }
  return true;
}

export function walkShuLight(state,x,y,rightX,rightY){
  const {lamps,walls}=hallLights(state);
  let lx=0,ly=0,total=0;
  for(const {bounds:b,edges,reach,strength} of lamps){
    if(x<b.x-reach||x>b.x+b.w+reach||y<b.y-reach||y>b.y+b.h+reach)continue;
    let best=reach*reach, dx=0,dy=0;
    for(const face of edges){
      const u=clamp(((x-face.x)*face.dx+(y-face.y)*face.dy)/face.length,0,1);
      const fx=face.x+u*face.dx-x,fy=face.y+u*face.dy-y,d=fx*fx+fy*fy;
      if(d<best){best=d;dx=fx;dy=fy;}
    }
    if(best>=reach*reach||walls.some(wall=>wallBetween(wall,x,y,dx,dy)))continue;
    const distance=Math.sqrt(best),near=1-distance/reach,energy=near*near*(3-2*near)*strength;
    total+=energy;
    if(distance>.001){lx+=dx/distance*energy;ly+=dy/distance*energy;}
  }
  const direction=Math.hypot(lx,ly),balance=direction/Math.max(total,.001);
  const tankLight=Math.min(1,total),tankSide=direction>.001?(lx*rightX+ly*rightY)/direction*balance:0;
  // The fixed room lights still cast a short shadow away from the northwest.
  return {tankLight,tankSide,
    offsetX:.035-(direction>.001?lx/direction:0)*.16*tankLight*balance,
    offsetY:.038-(direction>.001?ly/direction:0)*.16*tankLight*balance};
}

// Both stamps have fully transparent edges. Their alpha is sampled on the floor
// before furniture and actors are drawn, so the paving pattern stays visible.
const shadowStamps=new Map();
export function shuShadowStamp(kind){
  if(shadowStamps.has(kind))return shadowStamps.get(kind);
  const c=document.createElement('canvas');c.width=72;c.height=48;
  const g=c.getContext('2d'),pixels=g.createImageData(c.width,c.height);
  for(let row=0;row<c.height;row++)for(let col=0;col<c.width;col++){
    const u=(col+.5)/c.width*2-1,v=(row+.5)/c.height*2-1;
    // The ribcage is wider than the flanks. A paw has a compact pressure
    // centre; the surrounding penumbra fades smoothly into the same stamp.
    const width=kind==='body'? .85+.15*Math.exp(-(((u-.27)/.48)**2)):1;
    const falloff=Math.max(0,1-u*u-v*v/(width*width));
    const i=(row*c.width+col)*4;
    pixels.data[i]=23;pixels.data[i+1]=33;pixels.data[i+2]=43;
    pixels.data[i+3]=Math.round(255*falloff*falloff);
  }
  g.putImageData(pixels,0,0);shadowStamps.set(kind,c);return c;
}

export function drawWalkShuShadow(dog,frame,light,paint,pawOnFloor) {
  const heading=Number.isFinite(frame?.heading)?frame.heading:Math.atan2(dog.dy,dog.dx);
  const fx=Math.cos(heading),fy=Math.sin(heading),{x,y}=dog.position;
  const sitting=frame?.action==='sit' && (frame.phase===1 || frame.phase===2);
  const sniffing=frame?.action==='sniff';
  const forward=sitting?-.042:sniffing?.045:.008;
  // A lowered body brings a denser, shorter shadow towards its supporting
  // paws. Keep the ribcage as one diffuse shape rather than nested flat rings.
  const cast=sitting?.42:.68;
  paint(x+fx*forward+light.offsetX*cast,y+fy*forward+light.offsetY*cast,
    fx,fy,sitting?.255:sniffing?.345:.32,sitting?.166:.173,sitting?.37:.32,'body');

  for(const foot of frame?.contacts||[]){
    const {forward,side,lift}=foot;
    // FK supplies the sole clearance in model lengths. A walking paw is
    // already swinging freely at roughly 0.04 tile above the floor.
    const clearance=Math.max(0,lift*SHU_TILE_SCALE);
    const airborne=clamp(clearance/.05,0,1);
    const pressure=clamp(1-clearance/.013,0,1);
    const [footX,footY]=pawOnFloor?.(forward,side) ||
      [x+SHU_TILE_SCALE*(fx*forward-fy*side),y+SHU_TILE_SCALE*(fy*forward+fx*side)];
    // The airborne paw casts a broader, fainter patch away from the lamp.
    // The small dark core belongs only to the part of a sole touching down.
    const drift=.29*airborne;
    paint(footX+light.offsetX*drift,footY+light.offsetY*drift,fx,fy,
      .061+.035*airborne,.038+.028*airborne,.055+.15*(1-airborne)**2,'paw');
    if(pressure>0)paint(footX,footY,fx,fy,.034,.021,.37*pressure*pressure,'paw');
  }
}
