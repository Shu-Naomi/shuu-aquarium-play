import { CATALOG, directorFits, landBounds, staffUsePositions } from './model.js';
import { restAfterStroll } from './shu-rest.js';
export { shuSprite, walkShuSprite } from './shu-art.js';

// The actor is scenery for construction and visitor routing. Its position belongs
// to the current hall session, so loading a save always checks the latest layout.
const residents = new WeakMap();
// Consult the same resident without advancing its movement a second time.
export function currentShu(state) {
  return state.mode !== 'creator' && state.advisor?.joined ? residents.get(state) : null;
}
const directions = [[.5, 0], [0, .5], [-.5, 0], [0, -.5]];
const key = (x, y) => x + ',' + y;

function nearestQuarter(state, origin, floorOnly, floors) {
  const {w, h} = landBounds(state);
  let nearest = null, distance = Infinity;
  for (let y = .25; y < h; y += .5) for (let x = .25; x < w; x += .5) {
    if (floorOnly && !floors.has(key(Math.floor(x), Math.floor(y)))) continue;
    const d = (x - origin.x) ** 2 + (y - origin.y) ** 2;
    if (d < distance && directorFits(state, x, y)) {
      nearest = {x, y};
      distance = d;
    }
  }
  return nearest;
}

function refreshLayout(state, dog) {
  const floors = new Set(state.items.filter(e => CATALOG[e.type]?.layer === 'floor')
    .map(e => key(e.x, e.y)));
  const {w, h} = landBounds(state);
  const current = dog.position || {x: w / 2, y: h / 2};
  // A completed sample gallery already has an integrated floor. A new player's
  // parcel gains its walking area tile by tile, including paved paths.
  const gallery = state.mapKind === 'sample';
  const floor = gallery || floors.size ? nearestQuarter(state, current, !gallery, floors) : null;
  dog.position = floor || nearestQuarter(state, current, false, floors);
  dog.floor = floors;
  dog.canRoam = !!floor;
  dog.target = null;
  dog.moving = false;
  dog.rest = .8;
  dog.version = state.layoutVersion;
  dog.trip=null;dog.idle=null;
  dog.marks=[];dog.nextMark=dog.gait+.38;
  dog.outingAfter=dog.activeSeconds+3;
  dog.furniture=state.items.filter(e=>e.type==='snackLocker'||e.type==='dogBed');
}

function clearStep(state,dog,x,y,dx,dy) {
  const tx=x+dx, ty=y+dy;
  return (state.mapKind==='sample'||dog.floor.has(key(Math.floor(tx),Math.floor(ty)))) &&
    directorFits(state,tx,ty) && directorFits(state,x+dx/2,y+dy/2);
}

// Stay on the resident's half-tile network. A guest's route can include
// bare ground and is not a valid shortcut for a dog inside the gallery.
function reachFurniture(state,dog,item){
  const faces=staffUsePositions(state,item);
  const front=directions[(item.rot+1)%4];
  const bowl=item.type==='snackLocker';
  let stop=null,priority=Infinity;
  const queue=[{...dog.position,depth:0}],seen=new Set([key(dog.position.x,dog.position.y)]);
  for(let i=0;i<queue.length;i++){
    const p=queue[i],dx=item.x+.5-p.x,dy=item.y+.5-p.y;
    // Prefer the open side of a bed and leave room to put down the bowl
    // in front of the cabinet. A side aisle is fine in a crowded hall.
    if(stop&&p.depth>stop.depth+12)break;
    const span=Math.max(Math.abs(dx),Math.abs(dy));
    if(span<=(bowl?1.25:.75)&&Math.min(Math.abs(dx),Math.abs(dy))<.5&&
        faces.some(q=>Math.abs(q.x+.5-p.x)<=.25&&Math.abs(q.y+.5-p.y)<=.25)){
      const facing=dx*front[0]+dy*front[1]<-.25;
      const rank=(facing?0:2)+Number(bowl&&span<1);
      if(rank<priority){stop=p;priority=rank;}
      if(!rank)break;
    }
    for(const [a,b] of directions){
      const x=p.x+a,y=p.y+b,k=key(x,y);
      if(seen.has(k)||!clearStep(state,dog,p.x,p.y,a,b))continue;
      seen.add(k);queue.push({x,y,previous:p,depth:p.depth+1});
    }
  }
  if(!stop)return null;
  const path=[];
  for(let at=stop;at.previous;at=at.previous)path.push({x:at.x,y:at.y});
  return path.reverse();
}
function chooseTrip(state,dog) {
  dog.outingAfter=dog.activeSeconds+10+Math.random()*12;
  const targets=dog.furniture.filter(e=>e.type==='dogBed'||state.harbor?.last);
  if(!targets.length)return;
  // Alternate destinations when both can be reached. Vary the time and
  // direction of the next stroll, without making it a compulsory prompt.
  if(targets.length===2 && (targets[0].type===dog.lastTrip || (!dog.lastTrip&&targets[1].type==='snackLocker')))targets.reverse();
  for(const item of targets){
    const path=reachFurniture(state,dog,item);
    if(path){
      dog.trip={item,path,bowl:item.type==='snackLocker',phase:'walk'};
      dog.lastTrip=item.type;break;
    }
  }
}
function followTrip(dog){
  const trip=dog.trip,dest=trip.path.shift();
  if(dest){
    dog.dx=dest.x-dog.position.x;dog.dy=dest.y-dog.position.y;
    return dest;
  }
  // Present the bowl toward the aisle, with the tail safely clear of the
  // cabinet. Curl along the cushion, turning toward the aisle to get off.
  const dx=dog.position.x-trip.item.x-.5,dy=dog.position.y-trip.item.y-.5;
  trip.out=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx)*.5,0]:[0,Math.sign(dy)*.5];
  [dog.dx,dog.dy]=trip.bowl?trip.out:[-trip.out[1],trip.out[0]];
  trip.phase=trip.bowl?'sit':'sleep';
  dog.rest=trip.bowl?6:7;
  if(!trip.bowl)trip.tail=Math.random()<.5;
  dog.steps=0;dog.moving=false;
  return null;
}

function chooseStep(state, dog) {
  const {x, y} = dog.position;
  const neighbours = directions.filter(([dx, dy]) => clearStep(state,dog,x,y,dx,dy));
  if (!neighbours.length) return null;
  const forward = neighbours.filter(([dx, dy]) => dx !== -dog.dx || dy !== -dog.dy);
  const options = forward.length ? forward : neighbours;
  const straight = options.find(([dx, dy]) => dx === dog.dx && dy === dog.dy);
  const [dx, dy] = straight && Math.random() < .72 ? straight : options[Math.floor(Math.random() * options.length)];
  dog.dx = dx;
  dog.dy = dy;
  return {x: x + dx, y: y + dy};
}

export function residentShu(state, now) {
  if (state.mode === 'creator' || state.advisor?.joined !== true) return null;
  let dog = residents.get(state);
  if (!dog) {
    dog = {version: -1, last: now, dx: .5, dy: 0, gait: 0, steps: 0, activeSeconds: 0};
    residents.set(state, dog);
  }
  if (dog.version !== state.layoutVersion) refreshLayout(state, dog);
  const dt = Math.min(.08, Math.max(0, (now - dog.last) / 1000));
  dog.last = now;
  if (!dog.position) return null;
  dog.paused=!state.speed;
  if (!dog.paused) dog.activeSeconds=(dog.activeSeconds??0)+dt;
  if (dog.paused || !dog.canRoam) return dog;
  while(dog.marks.length&&dog.activeSeconds-dog.marks[0].time>=4)dog.marks.shift();
  if (dog.rest > 0) {
    dog.moving = false;
    dog.rest -= dt;
    if(dog.trip?.phase==='sit'&&dog.rest<2.5)dog.trip.phase='down';
    if(dog.trip?.phase==='sleep'&&dog.rest<1.85)[dog.dx,dog.dy]=dog.trip.out;
    return dog;
  }
  dog.idle=null;
  if(dog.trip&&dog.trip.phase!=='walk'){
    dog.trip=null;dog.outingAfter=dog.activeSeconds+9+Math.random()*13;
  }
  if(!dog.target && !dog.trip && dog.furniture.length && dog.activeSeconds>=dog.outingAfter)chooseTrip(state,dog);
  if(!dog.target && dog.trip){
    dog.target=followTrip(dog);
    if(!dog.target)return dog;
  }
  dog.target ??= chooseStep(state, dog);
  if (!dog.target) {
    dog.moving = false;
    dog.rest = 2;
    return dog;
  }
  const dx = dog.target.x - dog.position.x, dy = dog.target.y - dog.position.y;
  const remaining = Math.abs(dx) + Math.abs(dy);
  const distance = Math.min(remaining, dt * .74);
  if (distance > 0) dog.moving = true;
  dog.gait += distance;
  if(dog.gait>=dog.nextMark){
    const side=dog.rightPaw?.07:-.07;
    dog.rightPaw=!dog.rightPaw;
    dog.marks.push({x:dog.position.x-side*2*dog.dy,y:dog.position.y+side*2*dog.dx,
      dx:dog.dx,dy:dog.dy,time:dog.activeSeconds});
    if(dog.marks.length>8)dog.marks.shift();
    dog.nextMark=dog.gait+(dog.rightPaw?.35:.69);
  }
  if (remaining <= distance) {
    dog.position = dog.target;
    dog.target = null;
    if (!dog.trip && ++dog.steps >= 4 && Math.random() < .4) {
      restAfterStroll(dog);
    }
  } else {
    dog.position.x += Math.sign(dx) * distance;
    dog.position.y += Math.sign(dy) * distance;
  }
  return dog;
}
