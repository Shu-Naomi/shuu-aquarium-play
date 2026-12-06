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

const outline=Array.from({length:14},(_,i)=>[Math.cos(i*Math.PI/7),Math.sin(i*Math.PI/7)]);
export function drawWalkShuShadow(dog,frame,light,clippedPoly,pawOnFloor) {
  const heading=Number.isFinite(frame?.heading)?frame.heading:Math.atan2(dog.dy,dog.dx);
  const fx=Math.cos(heading),fy=Math.sin(heading),{x,y}=dog.position;
  // Model +side points to the dog's right, as seen from above on the map.
  const world=(forward,side)=>[x+fx*forward-fy*side,y+fy*forward+fx*side];
  function oval(cx,cy,length,width,color){
    const corners=outline.map(([u,v])=>[cx+fx*u*length-fy*v*width,cy+fy*u*length+fx*v*width]);
    clippedPoly(corners,0,color);
  }
  for(const [spread,displacement,alpha] of [[1.26,1,.065],[1,.63,.10],[.78,.28,.12]]){
    oval(x+light.offsetX*displacement,y+light.offsetY*displacement,.25*spread,.115*spread,'rgba(17,29,42,'+alpha+')');
  }
  for(const {forward,side,lift} of frame?.contacts||[]){
    const elevation=Math.max(0,lift*SHU_TILE_SCALE),near=1-clamp(elevation/.10,0,1);
    const [footX,footY]=pawOnFloor?.(forward,side) || world(forward*SHU_TILE_SCALE,side*SHU_TILE_SCALE);
    const offset=(1-near)*.28;
    oval(footX+light.offsetX*offset,footY+light.offsetY*offset,.044+.014*(1-near),.027+.01*(1-near),
      'rgba(19,26,32,'+(.06+.30*near*near)+')');
  }
}
