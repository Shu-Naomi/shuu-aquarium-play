// One resident, one offscreen WebGL context. The two existing scene painters
// still decide depth, occlusion, camera position and which object was tapped.
import { mapDogPose, walkDogPose } from './walk-shu.js';
import { restCue } from './shu-rest.js';
import { SHU_TILE_SCALE } from './walk-shu-light.js';

const actions = ['stand','sit','look','sniff','walk','wag'];
const actors = new WeakMap();
const size = 384, pixelsPerUnit = 224;
let renderer, started = false;
// A device preference, independent of the map slots and their save schema.
const flatKey = 'shuu-aquarium-game:display:shu-2d';
let flat = false;
try { flat = globalThis.localStorage?.getItem(flatKey) === '1'; } catch {}
export function shu2DOnly() { return flat; }
export function preferShu2D(value) {
  flat = !!value;
  try { globalThis.localStorage?.setItem(flatKey,flat?'1':'0'); } catch {}
}

async function loadRenderer() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const gl = canvas.getContext('webgl', {alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
    if (gl) canvas.addEventListener('webglcontextlost', () => { renderer = null; }, {once:true});
    const [{model,gpu,cpu}, response] = await Promise.all([
      import('./shu3d/shu.js'), fetch(new URL('./shu3d/shu.bin', import.meta.url))
    ]);
    if (!response.ok || gl?.isContextLost()) return;
    const mesh = model(await response.arrayBuffer());
    if (gl) {
      const paint = gpu(canvas,mesh);
      if (paint && !gl.isContextLost() && gl.getError() === gl.NO_ERROR)
        renderer = {mesh,paint,canvas,gl};
    } else if (canvas.getContext('2d')) {
      // Same triangles and depth buffer as the preview's software path.
      renderer = {mesh,cpu,gl:null,slow:0};
    }
  } catch {
    // An unavailable module, truncated mesh or shader error leaves 2D intact.
    renderer = null;
  }
}

function ready() {
  if (flat) return false;
  if (!started && typeof document !== 'undefined') {
    started = true;
    void loadRenderer();
  }
  return !!renderer;
}

function actor(dog) {
  if (!actors.has(dog)) actors.set(dog, {pat:-Infinity,release:-Infinity});
  return actors.get(dog);
}

export function petShu(dog, now) {
  if (!dog) return;
  const state = actor(dog);
  if (now > state.release) {
    // Start a new stroke at the current intensity if the last one is fading.
    const current = petStrength((now-state.pat)/1000,(now-state.release)/1000);
    state.pat = now + 125*Math.log(1-Math.min(.995,current));
  }
  state.release = now + 1650;
  // Pause only the transient resident, leaving its route and saved state alone.
  if(!dog.idle&&(!dog.trip||dog.trip.phase==='walk'))dog.rest = Math.max(dog.rest || 0, 2.2);
  dog.moving = false;
}

// The preview's ease-in, 1.65 s hold and release. Use real time so a player
// can still pet Shu with the management clock stopped.
export function petStrength(elapsed, sinceRelease = elapsed-1.65) {
  if (elapsed <= 0) return 0;
  return (1 - Math.exp(-8*elapsed)) * Math.exp(-8*Math.max(0,sinceRelease));
}

function render(dog, mode, now, pose, angle, pitch) {
  if (!renderer || renderer.gl?.isContextLost()) return null;
  const state = actor(dog);
  const sinceRelease = (now-state.release)/1000;
  const pet = mode==='snapshot'?1:petStrength((now-state.pat)/1000,sinceRelease);
  const portrait = mode === 'portrait'||mode==='snapshot';
  const step = mode === 'map' ? 1000/16 : 1000/30;
  const action = actions.indexOf(pose.action);
  const last = state[mode];
  if (last && now-last.stamp < step-.6 && now>=last.stamp) return last.frame;
  if (last && !portrait && dog.paused && sinceRelease>=.85 && last.settled &&
      last.angle===angle && last.pitch===pitch && last.action===action) return last.frame;
  try {
    const {mesh,paint,canvas,gl} = renderer;
    const start = performance.now();
    const image = last?.frame.image || document.createElement('canvas');
    if (!last) image.width = image.height = mode === 'map' ? 144 : gl ? size : 288;
    const weights = last?.weights || actions.map((_,i)=>Number(i===action));
    const dt = last ? Math.max(0,(now-last.stamp)/1000) : 0;
    for (let i=0;i<weights.length;i++) {
      const target = (i===action ? 1-pet : 0) + (i===1 ? pet : 0);
      weights[i] += (target-weights[i]) * (last ? 1-Math.exp(-9*dt) : 1);
    }
    // The sixth model's stride is .66 model units at 1.45 cycles/sec.
    const clock = portrait ? now*.001 : pose.action==='walk' ? dog.gait/(SHU_TILE_SCALE*.66*1.45) :
      dog.activeSeconds + (dog.paused && sinceRelease<.85 ? (now-state.pat)/1000 : 0);
    const view = {a:portrait ? .22 : angle*(1-pet),pitch,rest:portrait?null:restCue(dog)};
    const projected = mesh.animate(clock,view,weights,pet);
    const scale=view.rest?.bowl?pixelsPerUnit*.9:pixelsPerUnit;
    const unit = image.width*scale/size;
    let software = last?.software;
    if (gl) {
      paint(scale);
      if (gl.isContextLost() || (!last && gl.getError() !== gl.NO_ERROR)) throw Error('WebGL');
      // Preserve alpha for picking after the GL back buffer is discarded.
      const g = image.getContext('2d');
      g.clearRect(0,0,image.width,image.height);
      g.drawImage(canvas,0,0,image.width,image.height);
    } else {
      // Keep a fixed depth buffer per view, even with map and portrait visible.
      software ??= renderer.cpu(image,mesh);
      software(unit);
      renderer.slow = performance.now()-start>42 ? renderer.slow+1 : 0;
      if (renderer.slow>=6) throw Error('Software rendering cannot keep up');
    }
    const [x,y] = projected.project(0,0,0);
    const frame = {
      image, sx:0, sy:0, width:image.width, height:image.height, pixelsPerUnit:unit,
      anchorX:image.width/2+x*unit, anchorY:image.height/2+y*unit,
      action:weights[1]>.5?'sit':pose.action, phase:weights[1]>.5?1:pose.phase,
      heading:pose.heading+view.a-angle,
      contacts:projected.feet.map(([fx,fy,,lift])=>({forward:fx-x,side:fy-y,lift})),
      projected:true
    };
    state[mode] = {stamp:now,weights,frame,angle,pitch,action,software,
      settled:sinceRelease>=.85 && weights[action]>.999};
    return frame;
  } catch {
    renderer = null;
    return null;
  }
}

export function shu3DFrame(dog, sideways, toward, view) {
  if (!ready()) return null;
  const pose = view ? walkDogPose(dog,sideways,toward,view) : mapDogPose(dog,sideways,toward);
  const angle = pose.heading - Math.atan2(dog.dy,dog.dx) - Math.atan2(sideways,toward);
  const yaw = Math.atan2(Math.sin(angle),Math.cos(angle));
  const pitch = view ? Math.min(.58,view.viewElevation) : Math.asin(15/36);
  return render(dog,view?'walk':'map',dog.last,pose,yaw,pitch);
}

export function drawShuPortrait(canvas, dog, now) {
  if (!canvas || !dog) return;
  const frame = ready() && render(dog,'portrait',now,{action:'sit',phase:1,heading:0},0,.175);
  if (canvas.parentElement.hidden !== !frame) canvas.parentElement.hidden = !frame;
  if (!frame || canvas.lastImageTime === actor(dog).portrait.stamp) return;
  const g = canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.drawImage(frame.image,0,0,canvas.width,canvas.height);
  canvas.lastImageTime = actor(dog).portrait.stamp;
}

// Reuse the one resident and its existing renderer in the visit book.
export function companionPortrait(dog,now,snapshot=false) {
  if(!dog || !ready())return null;
  // A held smile makes the saved print independent of the device's download delay.
  return render(dog,snapshot?'snapshot':'portrait',snapshot?1875:now,{action:'sit',phase:1,heading:0},0,.175)?.image??null;
}
