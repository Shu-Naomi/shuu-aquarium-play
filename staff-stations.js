// Positions are feet in world tiles. The staff graph includes service doors.
// Inside a shop only its measured, furniture-free staff passage is permitted.
import { CATALOG, directorFits, isStaffFacility, openingAccess, rotatedSize, staffUsePositions, staffRoute } from './model.js';

const halls = new WeakMap();
const front = ['south','west','north','east'];
const stations = {
  counter:    {x:.52, y:.24, right:true},
  shop:       {x:.86, y:.98, right:true},
  restaurant: {x:.87, y:.96},
  arcade:     {x:1.50, y:1.12, rear:true}
};

function local(item, x, y) {
  const {w,h} = CATALOG[item.type];
  switch (item.rot) {
    case 1: return {x:item.x+h-y, y:item.y+x};
    case 2: return {x:item.x+w-x, y:item.y+h-y};
    case 3: return {x:item.x+y, y:item.y+w-x};
    default:return {x:item.x+x, y:item.y+y};
  }
}
export function clearStaffSegment(state, a, b) {
  const steps = Math.max(1, Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)*10));
  for (let i=0;i<=steps;i++) {
    if (!directorFits(state,a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps)) return false;
  }
  return true;
}
export const near = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<.00001;
export const stationPose = item => [item.type,item.x,item.y,item.rot ?? 0].join(':');
export const routeToFoot = (state,from,to) =>
  staffRoute(state,from,{x:to.x-.5,y:to.y-.5})?.map(p=>({x:p.x+.5,y:p.y+.5})) ?? null;

// Placement hints must refer to the same side opening and turn that a
// worker will actually use, even for a rotated or half-obstructed counter.
export function stationEntrances(item) {
  const spec = stations[item.type];
  if (!spec) return [];
  const {w}=CATALOG[item.type];
  const entries=[[-.5,Math.floor(spec.y)+.5,-.5,spec.y]];
  if (spec.right) entries.push([w+.5,Math.floor(spec.y)+.5,w+.5,spec.y]);
  if (spec.rear) entries.push([spec.x,-.5,spec.x,-.5]);
  return entries.map(([ex,ey,bx,by]) => ({entry:local(item,ex,ey),bend:local(item,bx,by)}));
}

function inspectStation(state, item) {
  const inside = openingAccess(state).inside;
  if (!inside) return null;
  const spawn = {x:inside.x+.5,y:inside.y+.5};
  if (CATALOG[item.type]?.capacity || isStaffFacility(item.type)) {
    const sites = [];
    const size = rotatedSize(item), center = {x:item.x+size.w/2,y:item.y+size.h/2};
    for (const p of staffUsePositions(state,item)) {
      const entry = {x:p.x+.5,y:p.y+.5};
      if (!staffRoute(state,spawn,p)) continue;
      const dx=center.x-entry.x,dy=center.y-entry.y;
      const facing=Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
      // Stand beside the guest's viewing point, toward the glass. On a
      // partially occupied quarter-cell, keep whichever offset still fits.
      const sx=Math.sign(dx),sy=Math.sign(dy);
      const offsets=Math.abs(dx)>Math.abs(dy)?[[sx*.20,.25],[sx*.20,-.25],[sx*.22,0]]:[[.25,sy*.20],[-.25,sy*.20],[0,sy*.22]];
      const spot=offsets.map(([x,y])=>({x:entry.x+x,y:entry.y+y})).find(s=>clearStaffSegment(state,entry,s)) ?? entry;
      sites.push({entry,bend:entry,spot,facing});
    }
    return sites.length ? {sites} : null;
  }
  const spec=stations[item.type];
  if (!spec) return null;
  // Retain every other obstacle, including wall edges on the venue boundary.
  const aisleView={...state,items:state.items.filter(e=>e!==item)};
  const spot=local(item,spec.x,spec.y);
  const sites=[];
  for (const {entry,bend} of stationEntrances(item)) {
    if (routeToFoot(state,spawn,entry) && clearStaffSegment(state,entry,bend) && clearStaffSegment(aisleView,bend,spot))
      sites.push({entry,bend,spot,facing:front[item.rot||0]});
  }
  return sites.length ? {sites} : null;
}
export function staffStation(state,item) {
  if (!item) return null;
  let cache=halls.get(state);
  if (!cache||cache.version!==state.layoutVersion||cache.items!==state.items) {
    cache={version:state.layoutVersion,items:state.items,stations:new Map()};halls.set(state,cache);
  }
  if (!cache.stations.has(item)) cache.stations.set(item,inspectStation(state,item));
  return cache.stations.get(item);
}
export const staffStationReachable = (state,item) => !!staffStation(state,item);
