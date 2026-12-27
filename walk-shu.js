import { shuSheetPath } from './shu-sheets.js';
import { footPositions } from './shu-footprints.js';

const FRAME_WIDTH = 168, FRAME_HEIGHT = 168;
const TURN = Math.PI * 2, SECTORS = 16, ANGLE_STEP = TURN / SECTORS;
const STRIDE_TILES = .78 * .59;
const POSES = {walk:0, stand:8, sit:12, look:16, sniff:20, wag:24};
const rests = ['look','wag','sniff','sit','stand'];
const duration = {stand:2.1, look:1.45, sniff:1.65, sit:2.7, wag:1.4};
const actors = new WeakMap();
const atlases = new Map();
const contacts = footPositions.map(frame=>frame.map(([forward,left,lift])=>({forward,side:-left,lift})));

function signedAngle(delta) {
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}

function restPose(action, elapsed, remaining) {
  if (action === 'sit') {
    if (elapsed < .22) return 0;
    if (remaining < .24 || elapsed > duration.sit - .24) return 3;
    return elapsed>=1.42 && elapsed<1.53 ? 2 : 1;
  }
  if (action === 'stand') {
    if (elapsed>=1.53 && elapsed<1.64) return 2;
    return elapsed<.55 ? 0 : elapsed<1.64 ? 1 : 3;
  }
  if (action === 'wag') return Math.floor(elapsed * 6) % 4;
  // A quick glance followed by a tilted hold. Sniff twice before raising the
  // muzzle. Use the lifting cel before a short rest ends so he can step off.
  const t=elapsed/duration[action];
  if (remaining<.18) return 3;
  if (action==='sniff') return [0,1,2,1,2,2,1,3][Math.min(7,Math.floor(8*t))];
  return t<.15 ? 0 : t<.32 ? 1 : t<.77 ? 2 : t<.9 ? 1 : 3;
}

// Visual state stays with this resident. Route choices, running speed, rest
// timers and saves remain under the simulation's control.
export function walkDogPose(dog, sideways, toward, view) {
  const yaw = Math.atan2(dog.dy, dog.dx);
  const walking = !!(dog.canRoam && dog.moving && dog.rest <= 0);
  const relative = Math.atan2(sideways, toward);
  const elevation = view.viewElevation ?? Math.atan2(.88, Math.max(.01, view.distance));
  let state = actors.get(dog);
  if (!state) {
    state = {heading:yaw, sector:Math.round(relative/ANGLE_STEP), last:view.now,
      wasWalking:walking, idleTime:0, restIndex:!walking && view.distance<2.5 ? 1 : 0,
      action:view.distance<2.5?'look':'stand',
      close:elevation > .39};
    actors.set(dog,state);
  }
  const dt = Math.max(0,Math.min(.12,view.now-state.last));
  state.last=view.now;
  // Curve an abrupt turn in the resident's route. The viewer can still orbit
  // a stationary dog immediately, including while the management clock is paused.
  const turn = signedAngle(yaw-state.heading);
  if (!view.paused) state.heading += Math.sign(turn) * Math.min(Math.abs(turn), 8*dt);
  const angle = signedAngle(relative+yaw-state.heading);
  if (Math.abs(signedAngle(angle-state.sector*ANGLE_STEP)) > ANGLE_STEP*.54)
    state.sector=Math.round(angle/ANGLE_STEP);
  state.close = elevation > (state.close ? .36 : .415);

  let action, phase;
  if (walking) {
    action='walk';
    phase=Math.floor(dog.gait/STRIDE_TILES*8) % 8;
  } else {
    const remaining=dog.canRoam && dog.rest>0 ? dog.rest : Infinity;
    if (state.wasWalking) {
      state.action=rests[state.restIndex++ % rests.length];
      state.idleTime=0;
    }
    if (!view.paused) state.idleTime+=dt;
    if (state.idleTime >= duration[state.action]) {
      state.idleTime-=duration[state.action];
      const next=rests[state.restIndex%rests.length];
      if (next==='sit' && remaining<1.20) state.action='stand';
      else { state.action=next; state.restIndex++; }
    }
    action=state.action;
    phase=restPose(action,state.idleTime,remaining);
  }
  if(dog.trip?.phase==='sit'){
    action='sit';phase=dog.rest>5.8?0:dog.rest<3.9&&dog.rest>3.75?2:1;
  }
  state.wasWalking=walking;
  return {action, phase, index:POSES[action]+phase, heading:state.heading,
    direction:(state.sector+SECTORS)%SECTORS, close:state.close};
}

// Same feet, ears and expression on both sides of the camera switch. The
// overview's eight directions use every second walk-sector angle.
export function mapDogPose(dog, sideways, toward) {
  const pose=walkDogPose(dog,sideways,toward,{
    now:dog.last/1000, distance:4, paused:dog.paused, viewElevation:Math.asin(15/36)
  });
  return {...pose,direction:Math.round(pose.direction/2)%8};
}

function sheet(direction, close) {
  const key=direction+(close?SECTORS:0);
  let entry=atlases.get(key);
  if (entry && !(entry.failedAt && performance.now()-entry.failedAt>5000)) {
    atlases.delete(key); atlases.set(key,entry);
    return entry;
  }
  if (entry) atlases.delete(key);
  if ([...atlases.values()].filter(s=>s.loading).length >= 2) return null;
  if (atlases.size >= 4) {
    for (const [id,old] of atlases) {
      if (!old.loading) { atlases.delete(id); break; }
    }
  }
  const image=new Image();
  entry={image,direction,close,loading:true,ready:false,failedAt:0};
  atlases.set(key,entry);
  image.onload=()=>{entry.ready=image.naturalWidth===FRAME_WIDTH*4 && image.naturalHeight===FRAME_HEIGHT*7;
    entry.loading=false;if(!entry.ready)entry.failedAt=performance.now();};
  image.onerror=()=>{entry.loading=false;entry.failedAt=performance.now();};
  image.src=new URL(shuSheetPath(direction,close),import.meta.url).href;
  return entry;
}

function availableSheet(direction, close) {
  const requested=sheet(direction,close);
  if (requested?.ready) return requested;
  let nearest=null, best=Infinity;
  for (const entry of atlases.values()) {
    if (!entry.ready) continue;
    const d=Math.abs(direction-entry.direction);
    const delta=Math.min(d,SECTORS-d)+(entry.close===close?0:.65);
    if (delta < best) {nearest=entry;best=delta;}
  }
  return nearest;
}

let reflected=null, rim=null, lastTint=null;
const gradients=new Map();
function reflectedCell(atlas,index,sx,sy,light,side) {
  if (!reflected) {
    reflected=document.createElement('canvas');
    reflected.width=FRAME_WIDTH; reflected.height=FRAME_HEIGHT;
    rim=document.createElement('canvas');
    rim.width=FRAME_WIDTH; rim.height=FRAME_HEIGHT;
  }
  const ctx=reflected.getContext('2d');
  const level=Math.min(4,Math.round(light*4)), facing=Math.round(Math.max(-1,Math.min(1,side))*2);
  const key=level*5+facing+2;
  const sheetId=atlas.direction+(atlas.close?SECTORS:0);
  if (lastTint?.sheetId===sheetId && lastTint.index===index && lastTint.key===key) return reflected;
  ctx.clearRect(0,0,FRAME_WIDTH,FRAME_HEIGHT);
  ctx.drawImage(atlas.image,sx,sy,FRAME_WIDTH,FRAME_HEIGHT,0,0,FRAME_WIDTH,FRAME_HEIGHT);
  if (!gradients.has(key)) {
    const middle=FRAME_WIDTH*.5, offset=FRAME_WIDTH*.43*facing/2;
    const gradient=ctx.createLinearGradient(middle+offset,34,middle-offset,119);
    gradient.addColorStop(0,'rgba(99,192,255,'+(.019*level)+')');
    gradient.addColorStop(.57,'rgba(105,171,222,'+(.008*level)+')');
    gradient.addColorStop(1,'rgba(81,140,210,0)');
    gradients.set(key,gradient);
  }
  ctx.globalCompositeOperation='source-atop';ctx.fillStyle=gradients.get(key);
  ctx.fillRect(0,0,FRAME_WIDTH,FRAME_HEIGHT);ctx.globalCompositeOperation='source-over';
  // The pane catches the tips of the nearer ear, cheek and legs. Derive the
  // narrow light-facing edge from this cel's silhouette, including the gaps
  // between legs, so the muzzle and chest keep their own shadow values.
  const edge=rim.getContext('2d');
  edge.clearRect(0,0,FRAME_WIDTH,FRAME_HEIGHT);
  edge.drawImage(atlas.image,sx,sy,FRAME_WIDTH,FRAME_HEIGHT,0,0,FRAME_WIDTH,FRAME_HEIGHT);
  edge.globalCompositeOperation='destination-out';
  edge.drawImage(atlas.image,sx,sy,FRAME_WIDTH,FRAME_HEIGHT,-facing,1,FRAME_WIDTH,FRAME_HEIGHT);
  edge.globalCompositeOperation='source-in';
  edge.fillStyle='rgba(126,211,242,'+(.048*level)+')';
  edge.fillRect(0,0,FRAME_WIDTH,FRAME_HEIGHT);
  edge.globalCompositeOperation='source-over';
  ctx.drawImage(rim,0,0);
  lastTint={sheetId,index,key};
  return reflected;
}

// The renderer consumes the chosen crop and the corresponding physical
// footprint. The same projection is used at every distance.
export function walkDogFrame(dog, sideways, toward, view) {
  const pose=walkDogPose(dog,sideways,toward,view);
  const atlas=availableSheet(pose.direction,pose.close);
  if (!atlas) return null;
  let sx=pose.index%4*FRAME_WIDTH, sy=Math.floor(pose.index/4)*FRAME_HEIGHT, image=atlas.image;
  if (view.tankLight>=.125) {
    image=reflectedCell(atlas,pose.index,sx,sy,view.tankLight,view.tankSide||0);
    sx=sy=0;
  }
  return {...pose,direction:atlas.direction,close:atlas.close,image,sx,sy,width:FRAME_WIDTH,
    height:FRAME_HEIGHT,anchorX:84,anchorY:130,pixelsPerUnit:109,
    contacts:contacts[pose.index]};
}
