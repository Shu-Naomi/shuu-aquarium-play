// Work positions, route progress and patrol order belong to the employee in this save.
// Only the simulation clock completes a keeper's work at a reachable post.
import { CATALOG, directorFits, exitAccess, isStaffFacility, landBounds, openingAccess, staffUsePositions } from './model.js';
import { staffAssignments } from './staff-assignments.js';
import { clearStaffSegment, near, routeToFoot, staffStation, stationPose } from './staff-stations.js';
import { jointGroup } from './joint-tanks.js';
import { staffShiftPhase } from './staff-conditions.js';
import { taskMinutes, completedTask, clearAbandonedOrder } from './staff-service.js';
import { careUrgency, chooseKeeperCare, performKeeperCare } from './animal-care.js';

const speed = .22;
const checked = new WeakSet();
const directions = ['east','west','north','south'];
const actions = ['walk','idle','ticket','register','restock','cook','serve','feed','test','change','observe'];
const SERVICES_PER_STOP = 3;
const position = p => ({x:p.x,y:p.y});
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

function validWork(state,w) {
  const {w:width,h:height}=landBounds(state);
  const point=p=>p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x>=0 && p.x<width && p.y>=0 && p.y<height;
  const site=s=>s && point(s.spot) && point(s.entry) && point(s.bend) && directions.includes(s.facing);
  return point(w) && Array.isArray(w.path) && w.path.length<=width*height*16+12 &&
    w.path.every(p=>point(p) && (!p.enter || site(p.enter))) &&
    (!w.inside||site(w.inside)) && (!w.post||site(w.post)) &&
    actions.includes(w.action) && directions.includes(w.direction) && Number.isFinite(w.gait) &&
    Number.isSafeInteger(w.patrol) && w.patrol>=0 && Number.isSafeInteger(w.dwell) && w.dwell>=0;
}

// Choose a distinct waiting spot on the entrance side of the navigation graph.
// Also handles a newly hired employee whose old floor tile was built over.
function freeFoot(state,person,origin) {
  const gate=openingAccess(state).inside;
  const start=gate && {x:gate.x+.5,y:gate.y+.5};
  const {w,h}=landBounds(state);
  const centre=origin ?? start ?? {x:w/2,y:h/2};
  const taken=[...state.staff.filter(p=>p!==person).map(p=>p.work).filter(Boolean),...state.visitors];
  const choices=[];
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    for (const offset of [.24,.76]) {
      const p={x:x+offset,y:y+offset};
      if (directorFits(state,p.x,p.y) && !taken.some(q=>distance(p,q)<.34)) choices.push(p);
    }
  }
  choices.sort((a,b)=>distance(a,centre)-distance(b,centre));
  for(const p of choices) {
    const node={x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5};
    if (!start || (clearStaffSegment(state,node,p) && routeToFoot(state,start,node))) return p;
  }
  return start ?? choices[0] ?? null;
}
function actor(state,person,index) {
  if (person.work && checked.has(person)) return person.work;
  if (!validWork(state,person.work)) {
    const p=freeFoot(state,person);
    if (!p) return null;
    person.work={...p,prevX:p.x,prevY:p.y,gait:0,direction:'south',action:'idle',
      facilityId:null,request:null,post:null,inside:null,path:[],patrol:index,dwell:0,layout:-1};
  }
  checked.add(person);
  return person.work;
}

function append(path,p,properties) {
  const waypoint={...position(p),...properties};
  if (properties || !path.length || !near(path.at(-1),p)) path.push(waypoint);
}

// Offset staff feet slightly from the public centre line where the full
// swept segment still clears walls. Keep the original graph nodes in tight turns.
function publicLeg(state,from,to) {
  const path=routeToFoot(state,from,to);
  if (!path) return null;
  let prev=from;
  for(let i=0;i<path.length-1;i++) {
    const candidate={x:path[i].x+.30,y:path[i].y+.30};
    if(clearStaffSegment(state,prev,candidate) && clearStaffSegment(state,candidate,path[i+1])) path[i]=candidate;
    prev=path[i];
  }
  return path;
}
function escapePost(state,w) {
  if (directorFits(state,w.x,w.y)) return [];
  const inside=w.inside, old=inside && state.items.find(e=>e.id===inside.id);
  if (!old || stationPose(old)!==inside.pose) return null;
  const usable=staffStation(state,old)?.sites;
  if (!usable?.length) return false; // Construction has sealed every staff access.
  const sameLane=usable.find(s=>near(s.entry,inside.entry));
  const exit=sameLane ?? usable[0], path=[];
  if (!sameLane) append(path,inside.spot);
  append(path,exit.bend);append(path,exit.entry,{outside:true});
  return path;
}
function shiftDestination(state,w,start,phase) {
  const gate=openingAccess(state).inside;
  const entry=gate && {x:gate.x+.5,y:gate.y+.5};
  const stops=[];
  if (phase==='break') {
    for(const item of state.items) {
      if(item.type!=='bench')continue;
      for(const p of staffUsePositions(state,item))stops.push({x:p.x+.5,y:p.y+.5});
    }
    stops.sort((a,b)=>distance(start,a)-distance(start,b));
  } else {
    for (const {inside} of exitAccess(state)) stops.push({x:inside.x+.5,y:inside.y+.5});
  }
  if(entry)stops.push(entry);
  for(const spot of stops) {
    const route=publicLeg(state,start,spot);
    if(!route)continue;
    w.path.push(...route);
    if (!near(w.path.at(-1)??start,spot)) append(w.path,spot);
    if(phase!=='break')w.exitPoint=spot;
    return;
  }
}
function plan(state,person,w,item,stations) {
  w.path=[];w.post=null;w.dwell=0;w.action='idle';
  delete w.careAction;delete w.careDuration;delete w.completedAtStop;delete w.customer;delete w.restockUntil;delete w.exitPoint;
  let escape=escapePost(state,w);
  if (escape===false) return;
  if (escape===null) {
    // A rotated solid can cover the previous foot. Move the displaced actor
    // to the nearest reachable free floor rather than walking through it.
    const clear=freeFoot(state,person,w);
    if (!clear) return;
    Object.assign(w,clear,{prevX:clear.x,prevY:clear.y});escape=[];
  }
  if (!escape.length) w.inside=null;
  const from=escape.at(-1) ?? w;
  if (w.request?.startsWith('shift:')) {
    w.path=escape;
    shiftDestination(state,w,from,w.request.slice(6));
    return;
  }
  if (!item) {
    // Leave the working aisle when another employee takes over.
    w.path=escape;
    if (escape.length) {
      const idle=freeFoot(state,person,from);
      if (idle) {
        const node={x:Math.floor(idle.x)+.5,y:Math.floor(idle.y)+.5};
        const leg=publicLeg(state,from,node);
        if (leg && clearStaffSegment(state,node,idle)) w.path.push(...leg,idle);
      }
    }
    return;
  }
  let best=null,bestScore=Infinity;
  for(const site of stations.sites) {
    const path=publicLeg(state,from,site.entry);
    if (!path) continue;
    // Keep patrol workers beside the viewing spots rather than on top of guests.
    const crowded=state.staff.some(p=>p!==person && p.work?.post && distance(p.work.post.spot,site.spot)<.35) ||
      state.visitors.some(p=>distance(p,site.spot)<.30);
    const score=path.length+(crowded?1000:0);
    if(score<bestScore){best={site,path};bestScore=score;}
  }
  if (!best) {w.path=escape;return;}
  const {site,path}=best;
  const post={...site,id:item.id,pose:stationPose(item)};
  w.path=[...escape,...path];
  const isPrivate=!CATALOG[item.type].capacity && !isStaffFacility(item.type);
  if(isPrivate) append(w.path,site.bend,{enter:post});
  append(w.path,site.spot);
  w.post=post;
}
function updateRoute(state,person,w,item,request) {
  const id=item?.id ?? null;
  if (w.facilityId===id && w.request===request && w.layout===state.layoutVersion) return;
  w.facilityId=id;w.request=request;w.layout=state.layoutVersion;
  // An unrelated build need not send a worker out of a still accessible post.
  const stations=staffStation(state,item);
  if (item && w.post?.id===id && stations?.sites.some(s=>near(s.spot,w) && near(s.entry,w.post.entry))) {
    w.path=[];return;
  }
  plan(state,person,w,stations ? item : null,stations);
}
// A connected display can be serviced at any accessible member. Preserve the
// destination while walking; two automatic keepers should cover different displays.
const patrolMaps=new WeakMap();
function patrolMap(state) {
  let map=patrolMaps.get(state);
  if (map?.items===state.items && map.layout===state.layoutVersion) return map;
  map={items:state.items,layout:state.layoutVersion,groups:[],byId:new Map()};
  for (const tank of state.items) {
    if (!CATALOG[tank.type]?.capacity || map.byId.has(tank.id)) continue;
    const members=jointGroup(state.items,tank);
    const group={key:tank.id,posts:members.filter(part=>staffStation(state,part))};
    for (const part of members) map.byId.set(part.id,group);
    if (group.posts.length) map.groups.push(group);
  }
  patrolMaps.set(state,map);
  return map;
}

function patrolTarget(state,w,map,claimed) {
  // Every listed post connects to the entrance graph. A worker cut off from
  // that graph cannot serve any of them until construction restores access.
  if (w.blockedPatrolLayout===state.layoutVersion) return null;
  const active=map.byId.get(w.facilityId);
  if (w.post && !w.finishedPatrol && w.request==='patrol' && active && !claimed.has(active)) {
    const current=active.posts.find(part=>part.id===w.facilityId);
    if (current) return current;
  }
  const available=map.groups.filter(group=>!claimed.has(group));
  if (!available.length) return null;
  // Complete a circuit even when one severely stressed tank needs longer-term
  // changes. Within the circuit the greatest outstanding need gets the next visit.
  if (!Array.isArray(w.served)) w.served=[];
  let next=available.filter(group=>!w.served.includes(group.key));
  if (!next.length) {w.served=[];next=available;}
  let target=null, highest=-Infinity, shortest=Infinity;
  for (const group of next) {
    const urgency=careUrgency(state,group.posts[0]);
    for (const part of group.posts) {
      const d=distance(w,part);
      if (urgency>highest || (urgency===highest && d<shortest)) {
        target=part;highest=urgency;shortest=d;
      }
    }
  }
  delete w.finishedPatrol;
  return target;
}

function planRoster(state) {
  const duties=staffAssignments(state);
  const map=state.staff.some(p=>p.role==='飼育員' && !p.assignmentId) ? patrolMap(state) : null;
  const claimed=new Set();
  if (map) for (const p of state.staff) {
    if (p.role==='飼育員' && duties.has(p.id)) claimed.add(map.byId.get(duties.get(p.id).id));
  }
  // Retain a colleague's in-progress route when a previous worker completes
  // their tour on this same minute.
  const ongoing=new Map();
  if (map) for (const p of state.staff) {
    const w=p.work, group=map.byId.get(w?.facilityId);
    if (p.role!=='飼育員' || staffShiftPhase(state,p)!=='working' || p.assignmentId || !w?.post || w.request!=='patrol' || w.finishedPatrol ||
        !group?.posts.some(part=>part.id===w.facilityId) || claimed.has(group)) continue;
    ongoing.set(p,group);claimed.add(group);
  }
  for(const [i,person] of state.staff.entries()) {
    const phase=staffShiftPhase(state,person);
    if (!person.work && (phase==='off' || phase==='holiday'))continue;
    const w=actor(state,person,i);
    if (!w) continue;
    if (phase!=='working') {
      // An employee at home should stay there when their day off begins.
      if(w.away && phase!=='break')continue;
      updateRoute(state,person,w,null,'shift:'+phase);
      continue;
    }
    if(w.away)delete w.away;
    let item=duties.get(person.id);
    let request=person.assignmentId ?? null;
    if(person.role==='飼育員' && !request) {
      if (ongoing.has(person)) claimed.delete(ongoing.get(person));
      item=patrolTarget(state,w,map,claimed);
      request='patrol';
    }
    updateRoute(state,person,w,item,request);
    if (request==='patrol' && item) {
      if (w.post) claimed.add(map.byId.get(item.id));
      else w.blockedPatrolLayout=state.layoutVersion;
    }
  }
}
function aisleStep(state,w,p,amount) {
  if(w.inside || !state.visitors.length) return null;
  const nearby=state.visitors.filter(v=>distance(w,v)<.85);
  if(!nearby.length) return null;
  const angle=Math.atan2(p.y-w.y,p.x-w.x);
  const option=turn=>({x:w.x+amount*Math.cos(angle+turn),y:w.y+amount*Math.sin(angle+turn)});
  const space=spot=>Math.min(...nearby.map(v=>distance(v,spot)));
  const direct=option(0);
  if(space(direct)>=.34) return null;
  // A resting guest may be standing on a public route node. It is a waypoint,
  // not a required stop: pass it as soon as the next leg has a clear sightline.
  const next=w.path[1];
  if(next && !p.enter && !p.outside && !next.enter && distance(w,p)<.9 &&
    space(p)<.37 && clearStaffSegment(state,w,next)) {
    w.path.shift();return w;
  }
  let best=direct,score=-Infinity;
  for(const turn of [0,.65,-.65,1.2,-1.2,1.65,-1.65]) {
    const s=option(turn);
    if(!clearStaffSegment(state,w,s) || !clearStaffSegment(state,s,p)) continue;
    const value=Math.min(.43,space(s))*2.6-distance(s,p);
    if(value>score){best=s;score=value;}
  }
  return near(best,direct)?null:best;
}
function stepAlong(state,w) {
  let remaining=speed;
  while(w.path.length && remaining>0.000001) {
    const p=w.path[0];
    if (p.enter) w.inside=p.enter;
    const dx=p.x-w.x,dy=p.y-w.y,l=Math.hypot(dx,dy);
    if (l>.000001) {
      const moved=Math.min(remaining,l);
      const detour=aisleStep(state,w,p,moved);
      if(detour===w) continue;
      if(detour) {
        const tx=detour.x-w.x,ty=detour.y-w.y;
        w.direction=Math.abs(tx)>Math.abs(ty)?(tx>0?'east':'west'):(ty>0?'south':'north');
        w.x=detour.x;w.y=detour.y;w.gait+=moved;
        break;
      }
      w.direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
      w.x+=dx*moved/l;w.y+=dy*moved/l;w.gait+=moved;remaining-=moved;
    }
    if (!near(w,p)) break;
    w.x=p.x;w.y=p.y;if(p.outside)w.inside=null;w.path.shift();
  }
}
export const staffAtPost = (person,item) => !!(item && person?.work?.post?.id===item.id && !person.work.path.length && near(person.work,person.work.post.spot));

function movingClock(state) {
  // Creator employees retain their original 09:00–18:00 working clock.
  const t=state.minute%1440;
  return !state.bankrupt && (state.mode!=='creator' || (t>=540 && t<1080));
}
export function refreshStaffPose(state,person) {
  const w=person.work;
  if (!w) return;
  w.action='idle';
  if (!movingClock(state) || w.away) return;
  if (w.path.length) {w.action='walk';return;}
  if (!w.post || !near(w,w.post.spot)) return;
  w.direction=w.post.facing;
  if(w.restockUntil>state.minute) {w.action='restock';}
  else if(w.customer) {w.action=w.customer.task;}
  const cue=person.workCue;
  if (w.action==='idle' && cue?.facilityId===w.facilityId && cue.minute<=state.minute && state.minute-cue.minute<5) {
    w.action=cue.action;
  } else if(w.action==='idle' && person.role==='飼育員') w.action=w.careAction || 'idle';
  else if(w.action==='idle' && person.role==='料理人') w.action='cook';
  // Shelves, prize cabinets and the cooking range face the back of the work aisle.
  if(w.action==='cook'||w.action==='restock') w.direction={north:'south',south:'north',east:'west',west:'east'}[w.post.facing];
}
export function syncStaffWork(state) {
  if (!state?.staff?.length) return;
  planRoster(state);
  for (const person of state.staff) refreshStaffPose(state,person);
}
export function stepStaffWork(state) {
  if (!state.staff.length) return;
  planRoster(state);
  for (const person of state.staff) {
    const w=person.work;
    if (!w) continue;
    clearAbandonedOrder(state,w);
    if (w.restockUntil!=null && w.restockUntil<=state.minute) {
      if(w.post && !w.path.length && near(w,w.post.spot))completedTask(state,person,'restock');
      delete w.restockUntil;
    }
    w.prevX=w.x;w.prevY=w.y;
    if (movingClock(state) && !w.away) {
      if (w.path.length) stepAlong(state,w);
      else if (w.exitPoint && near(w,w.exitPoint)) w.away=true;
      else if (person.role==='飼育員' && w.post) {
        const tank=state.items.find(item=>item.id===w.post.id);
        if (staffAtPost(person,tank)) {
          if (!w.dwell || !w.careDuration) {
            // Older saves used six-minute service cycles within each 18-minute stop.
            if(w.dwell && !w.careDuration) {
              w.completedAtStop=Math.floor(w.dwell/6);w.dwell%=6;w.careDuration=6;
            } else w.careDuration=taskMinutes(state,person,'care');
            if(!w.dwell)w.careAction=chooseKeeperCare(state,tank);
          }
          w.dwell++;
          if (w.dwell>=w.careDuration) {
            if(w.careAction && performKeeperCare(state,tank,w.careAction)) completedTask(state,person,'care');
            w.dwell=0;w.completedAtStop=(w.completedAtStop??0)+1;
            if (w.completedAtStop>=SERVICES_PER_STOP) {
              w.completedAtStop=0;
              if (!person.assignmentId) {
                const key=patrolMap(state).byId.get(tank.id)?.key;
                if (key && !w.served?.includes(key)) (w.served ??=[]).push(key);
                w.patrol++;w.finishedPatrol=true;
              }
            }
          }
        }
      }
    }
    refreshStaffPose(state,person);
  }
}
