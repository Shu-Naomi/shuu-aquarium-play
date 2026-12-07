// Keep fish in one real segment's inventory. Joined segments share spare room
// and the exhibit readout; disconnection never creates a copy or an overfull segment.
import { adoptInventoryAdditions, animalsAt, relocateAnimals, RESERVE_LOCATION } from './animal-records.js';
import { isJoint, jointCenterline, jointGroup, jointLinks, jointNeighbors, jointPorts } from './joint-tanks.js';

import { EQUIPMENT } from './economy.js';
import { SPECIES } from './species-catalog.js';

const layouts = new WeakMap();

// A level upgrade provides extra stocking space, but cannot widen the physical tank.
// Each member must still be able to house its own fish after a joint is disconnected.
const spaceUsed = fish => fish.reduce((sum, id) => sum + SPECIES[id].slots, 0);
function roomInMember(member, row, capacityOf) {
  if (EQUIPMENT[member.type].capacity < row.minTank) return 0;
  return Math.max(0, Math.floor((capacityOf(member) - spaceUsed(member.fish)) / row.slots));
}

export function stockRoom(members, species, capacityOf) {
  const row = SPECIES[species];
  return members.reduce((sum, member) => sum + roomInMember(member, row, capacityOf), 0);
}

export function tankContents(items, tank, capacityOf) {
  const members = jointGroup(items, tank);
  let capacity = 0;
  let totalQuality = 0;
  for (const member of members) {
    const volume = capacityOf(member);
    capacity += volume;
    totalQuality += volume * (member.quality ?? 100);
  }
  return {
    members, capacity, usedCapacity: members.reduce((sum, member) => sum + spaceUsed(member.fish), 0),
    quality: capacity ? Math.round(totalQuality / capacity) : 100,
    fish: members.length === 1 ? tank.fish : members.flatMap(member => member.fish)
  };
}

// Check the whole order before changing either inventory. Fish stay individually
// owned by a physical segment even when the player moves a whole shoal.
export function transferFish(items, tank, reserve, species, direction, quantity, capacityOf, state, individualId) {
  const members = jointGroup(items, tank);
  const incoming = direction === 'in';
  const reserveHolder = { id: RESERVE_LOCATION, fish: reserve };
  let sources = incoming ? [reserveHolder] : members;
  const count = sources.reduce((n, holder) => n + holder.fish.reduce((total, id) => total + (id === species ? 1 : 0), 0), 0);
  if (quantity > count) return '移動する個体の数が足りないよ。';
  const row = SPECIES[species];
  if (incoming && quantity > stockRoom(members, species, capacityOf)) {
    if (!members.some(member => EQUIPMENT[member.type].capacity >= row.minTank)) {
      return row.name + 'には' + row.minTankLabel + 'の広さが必要だよ。';
    }
    return '水槽の収容上限に達しているよ。' + row.name + 'は1匹につき' + row.slots + '枠使うよ。';
  }
  const chosen = [];
  if (state) {
    if (individualId !== undefined && quantity !== 1) return '指定した個体は1匹ずつ移してね。';
    if (individualId !== undefined && !state.animals) return '指定した個体が見つからないよ。';
    // Validate and select records before touching inventories, including for
    // a request made through a different segment of the same exhibit.
    const selectedSources = [];
    for (const source of sources) {
      let matches = 0;
      if (individualId === undefined) adoptInventoryAdditions(state, source.id, source.fish);
      for (const animal of animalsAt(state, source.id)) {
        if (animal.species === species && (individualId === undefined || animal.id === individualId)) {
          chosen.push(animal);
          matches++;
          if (chosen.length === quantity) break;
        }
      }
      if (matches) selectedSources.push(source);
      if (chosen.length === quantity) break;
    }
    if (chosen.length !== quantity) return '移動する個体の数が足りないよ。';
    sources = selectedSources;
  }
  let remaining = quantity;
  for (const { fish } of sources) {
    let keep = 0;
    for (const id of fish) {
      if (remaining && id === species) remaining--;
      else fish[keep++] = id;
    }
    fish.length = keep;
    if (!remaining) break;
  }
  let index = 0;
  for (const target of incoming ? members : [reserveHolder]) {
    const available = incoming ? roomInMember(target, row, capacityOf) : quantity;
    const moved = Math.min(quantity - index, available);
    if (!moved) continue;
    for (let i = 0; i < moved; i++) target.fish.push(species);
    if (state) relocateAnimals(state, chosen.slice(index, index + moved), target.id);
    index += moved;
    if (index === quantity) break;
  }
  const route = layouts.get(items)?.get(tank);
  if (route) {
    route.seconds = NaN;
    if (route.walk) route.walk.seconds = NaN;
  }
  return '';
}

// A four-way junction can lead into several arms. A closed walk over its
// spanning tree visits every tank, including dead ends, without jumping a fish.
function branchSections(items, group) {
  const seen = new Set(), walk = [];
  function visit(part) {
    seen.add(part);
    walk.push(part);
    for (const {other} of jointLinks(items, part)) {
      if (!other || seen.has(other)) continue;
      visit(other);
      walk.push(part);
    }
  }
  visit(group[0]);
  if (walk.length === 1) return [{part:walk[0],from:3,to:1}];
  walk.pop(); // The route wraps back to the same first section.
  return walk.map((part,i) => {
    const edges = jointLinks(items,part);
    const sideOf = other => edges.find(link=>link.other===other).side;
    return {part, from:sideOf(walk[(i+walk.length-1)%walk.length]), to:sideOf(walk[(i+1)%walk.length])};
  });
}

function swimRoute(items, tank) {
  let routes = layouts.get(items);
  if (!routes) {
    routes = new Map();
    layouts.set(items, routes);
  }
  if (routes.has(tank)) return routes.get(tank);
  if (!items.includes(tank)) return null;
  const group = jointGroup(items, tank).sort((a, b) => a.y - b.y || a.x - b.x);
  const junction = group.some(part => part.type === 'jointHub');
  const route = { sections: [], owners: [], ring: false, seconds: NaN, byTank: new Map() };
  if (junction) {
    route.sections = branchSections(items,group);
    route.ring = group.length > 1;
  } else {
    // The original two-port pieces form simple paths or rings.
    const end = group.find(part => jointNeighbors(items, part).includes(null));
    let part = end ?? group[0], entry = end ? jointNeighbors(items, end).indexOf(null) : 0;
    route.ring = !end;
    for (let n = 0; part && n < group.length; n++) {
      route.sections.push({ part, entry });
      const next = jointNeighbors(items,part)[1-entry];
      if (next) entry=jointNeighbors(items,next).indexOf(part);
      part=next;
    }
  }
  for (const part of group) {
    route.owners.push({part, start:route.sections.findIndex(section=>section.part===part)});
    route.byTank.set(part,[]);
    routes.set(part,route);
  }
  return route;
}

const ends=[[.5,0],[1,.5],[.5,1],[0,.5]];
function swimPoint(section,t) {
  const {part,entry,from,to}=section;
  if (entry !== undefined) return jointCenterline(part.type,part.rot,entry===0?t:1-t);
  const side = t < .5 ? from : to;
  const outward=Math.abs(t*2-1);
  if (part.type==='jointCurve') {
    const end=jointPorts(part.type,part.rot).indexOf(side);
    return jointCenterline(part.type,part.rot,.5+(end-.5)*outward);
  }
  const [x,y]=ends[side];
  return {x:.5+(x-.5)*outward,y:.5+(y-.5)*outward};
}

function drawPositions(route, seconds) {
  for (const fish of route.byTank.values()) fish.length = 0;
  const count = route.sections.length;
  // Leave space to turn before a closed glass end. A ring has no end caps.
  const margin = route.ring ? 0 : .14;
  const length = count - 2 * margin;
  for (const {part:owner, start:home} of route.owners) {
    const serial = parseInt(owner.id?.split('-').pop(), 10) || 0;
    for (let i = 0; i < owner.fish.length; i++) {
      const seed = (serial * 131 + i * 379) % 997;
      const speed = .18 + (seed % 23) * .007;
      const forward = seed % 2 === 0 ? 1 : -1;
      const period = route.ring ? length : length * 2;
      const distance = home + (i + .5) / owner.fish.length + seconds * speed * forward;
      const phase = ((distance % period) + period) % period;
      const returning = !route.ring && phase >= length;
      const along = margin + (returning ? period - phase : phase);
      const section = Math.min(count - 1, Math.floor(along));
      const segment = route.sections[section], part = segment.part, t = along - section;
      const p = swimPoint(segment,t);
      const before = swimPoint(segment,Math.max(0,t-.001));
      const after = swimPoint(segment,Math.min(1,t+.001));
      const span = Math.hypot(after.x-before.x,after.y-before.y) || 1;
      const dx = (after.x-before.x)/span, dy = (after.y-before.y)/span;
      const direction = returning ? -forward : forward;
      // Bring lanes together where a fish turns into an arm or reverses at a dead end.
      const convergence = segment.entry === undefined ? Math.min(1, Math.abs(t-.5)*6) : 1;
      const lane = (.08 * Math.sin(seed) + .024 * Math.sin(seconds * 1.5 + seed))*convergence;
      route.byTank.get(part).push({
        species: owner.fish[i], x: p.x - dy * lane, y: p.y + dx * lane,
        dx: dx * direction, dy: dy * direction,
        facing: (dx - dy) * direction >= 0 ? 1 : -1,
        depth: .48 + .18 * Math.sin(seed + seconds * .7), seed
      });
    }
  }
  route.seconds = seconds;
}

// The overhead display keeps its established two-port animation. For the
// walking camera, sample the same connected route in *world* coordinates.
// Rounding both offset lanes through turns also gives a real U-turn at a
// closed end, where merely reversing the sign would spin the fish in place.
function makeWalkRoute(route) {
  const count=route.sections.length, margin=route.ring?0:.24;
  const span=count-2*margin, period=route.ring?span:span*2;
  const n=Math.max(20,Math.ceil(period*20)), points=new Float32Array(n*2);
  const byCell=new Map(),byTank=new Map();
  for(const {part} of route.owners){
    byCell.set(part.x+','+part.y,part);
    byTank.set(part,[]);
  }
  function center(distance) {
    const progress=(distance%period+period)%period;
    const along=margin+(progress<=span?progress:period-progress);
    const i=Math.min(count-1,Math.floor(along));
    const segment=route.sections[i],p=swimPoint(segment,along-i);
    return {x:segment.part.x+p.x,y:segment.part.y+p.y};
  }
  const turns=route.ring?[]:[0,span];
  for(let i=0;i<count;i++){
    const {from,to}=route.sections[i];
    if(from!==undefined&&from===to)turns.push(i+.5-margin);
  }
  const radius=.095,turnLength=radius*Math.PI/2;
  const caps=turns.map(at=>{
    const p=center(at),before=center(at-.002);
    const vx=p.x-before.x,vy=p.y-before.y,len=Math.hypot(vx,vy)||1;
    return {at,p,dx:vx/len,dy:vy/len};
  });
  for(let i=0;i<n;i++){
    const d=i*period/n,p=center(d),next=center(d+.003);
    const dx=next.x-p.x,dy=next.y-p.y,mag=Math.hypot(dx,dy)||1;
    points[i*2]=p.x-radius*dy/mag;
    points[i*2+1]=p.y+radius*dx/mag;
  }
  for(const cap of caps){
    const start=Math.ceil((cap.at-turnLength)*n/period),end=Math.floor((cap.at+turnLength)*n/period);
    for(let k=start;k<=end;k++){
      // An actual half-circle joins the incoming and outgoing lanes and
      // keeps their velocities tangent through the slowest part of a turn.
      const i=(k+n)%n,angle=(k*period/n-cap.at)/radius;
      const forward=radius*Math.cos(angle)-turnLength,side=-radius*Math.sin(angle);
      points[i*2]=cap.p.x+cap.dx*forward-cap.dy*side;
      points[i*2+1]=cap.p.y+cap.dy*forward+cap.dx*side;
    }
  }
  const raw=points.slice(),axes=new Float32Array(n*2);
  for(let i=0;i<n;++i){
    for(let channel=0;channel<2;++channel){
      let sum=0;
      for(let j=-2;j<=2;j++)sum+=raw[2*((i+j+n)%n)+channel]*(3-Math.abs(j));
      points[2*i+channel]=sum/9;
      axes[2*i+channel]=raw[2*((i+2)%n)+channel]-raw[2*((i-2+n)%n)+channel];
    }
  }
  return {points,axes,n,period,margin,byCell,byTank,seconds:NaN};
}

function walkingPositions(route,seconds,clock) {
  const walk=route.walk, {points,axes,n,period}=walk;
  for(const fish of walk.byTank.values())fish.length=0;
  for(const {part:owner,start} of route.owners){
    const serial=parseInt(owner.id?.split('-').pop(),10)||0;
    const sameSpecies=new Map();
    for(let i=0;i<owner.fish.length;i++){
      const species=owner.fish[i],speciesIndex=sameSpecies.get(species)||0;
      sameSpecies.set(species,speciesIndex+1);
      const seed=(serial*131+i*379)%997,sign=(seed&1)?-1:1;
      const gait=clock(species,seed,seconds);
      const distance=start+(i+.5)/owner.fish.length-walk.margin+sign*gait.distance;
      const step=((distance%period+period)%period)*n/period,k=Math.floor(step);
      const a=2*((k+n-1)%n),b=2*(k%n),c=2*((k+1)%n),d=2*((k+2)%n);
      const t=step-k,u=1-t;
      const wa=u*u*u/6,wb=(4-6*t*t+3*t*t*t)/6,wc=(1+3*t+3*t*t-3*t*t*t)/6,wd=t*t*t/6;
      const tx=wa*axes[a]+wb*axes[b]+wc*axes[c]+wd*axes[d];
      const ty=wa*axes[a+1]+wb*axes[b+1]+wc*axes[c+1]+wd*axes[d+1];
      const norm=Math.hypot(tx,ty)||1,dx=tx/norm,dy=ty/norm;
      const lane=.024*Math.sin(seed*.77)+.009*Math.sin(seconds*.85+seed);
      const x=wa*points[a]+wb*points[b]+wc*points[c]+wd*points[d]-dy*lane;
      const y=wa*points[a+1]+wb*points[b+1]+wc*points[c+1]+wd*points[d+1]+dx*lane;
      const part=walk.byCell.get(Math.floor(x)+','+Math.floor(y));
      if(part)walk.byTank.get(part).push({species,seed,ownerId:owner.id,ownerIndex:i,speciesIndex,
        x:x-part.x,y:y-part.y,dx:dx*sign,dy:dy*sign,speed:gait.speed,activity:gait.activity,phase:gait.phase});
    }
  }
  walk.seconds=seconds;
}

export function jointSwimmers(items, tank, seconds, walkClock) {
  if (!isJoint(tank.type)) return [];
  const route = swimRoute(items, tank);
  if (!route) return [];
  if (walkClock) {
    route.walk??=makeWalkRoute(route);
    if(route.walk.seconds!==seconds)walkingPositions(route,seconds,walkClock);
    return route.walk.byTank.get(tank);
  }
  if (route.seconds !== seconds) drawPositions(route, seconds);
  return route.byTank.get(tank);
}
