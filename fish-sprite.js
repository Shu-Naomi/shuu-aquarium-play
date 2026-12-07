// Packed, pre-rendered fish. Angles are camera-relative radians: the nose points
// at the observer at zero bearing, and positive elevation looks down on the back.
import { swimLayout, swimMirrorBeat } from './fish-sheet-layout.js';

const TAU = Math.PI * 2;
const STEPS = 6;
const PIXELS_PER_LENGTH = 112;
const ELEVATIONS = [-75, -35, 0, 35, 75].map(degrees => degrees * Math.PI / 180);
const sheets = new Map();
const masks = new Map();

function loadImage(id, cache, suffix) {
  if (!Object.hasOwn(swimLayout, id) || typeof Image === 'undefined') return null;
  let sheet = cache.get(id);
  if (sheet && (!sheet.retryAt || Date.now() < sheet.retryAt)) return sheet;
  const image = new Image();
  sheet = {image, ready: false, retryAt: 0};
  cache.set(id, sheet);
  image.decoding = 'async';
  image.onload = () => {
    // onload may fire with compressed pixels still pending. Let the browser
    // decode before the first draw, especially when a mixed tank enters view.
    const ready = () => { sheet.ready = true; };
    if (typeof image.decode === 'function') image.decode().then(ready, ready);
    else ready();
  };
  image.onerror = () => { sheet.retryAt = Date.now() + 30000; };
  image.src = 'assets/swim-' + id + suffix + '.png';
  return sheet;
}

export function fishDepthMask(id) {
  const mask = loadImage(id, masks, '-depth');
  return mask?.ready ? mask.image : null;
}

export function prepareSwimSprite(id) {
  const sheet = loadImage(id, sheets, '');
  if (sheet && !sheet.frames) {
    sheet.frames = [];
    sheet.mirrorBeat = swimMirrorBeat.includes(id);
  }
  return sheet;
}

export function swimSprite(id, bearing, elevation, phase) {
  const sheet = prepareSwimSprite(id);
  if (!sheet?.ready) return null;
  const yaw = bearing % TAU;
  const signed = yaw > Math.PI ? yaw - TAU : yaw < -Math.PI ? yaw + TAU : yaw;
  const direction = Math.min(8, Math.round(Math.abs(signed) * 8 / Math.PI));
  let pitch = 0;
  while (pitch + 1 < ELEVATIONS.length &&
         elevation > (ELEVATIONS[pitch] + ELEVATIONS[pitch + 1]) / 2) pitch++;
  const flip = signed < 0;
  // Reflect the tail beat, too. Its tip stays on the same side of the body
  // across the nose-on and tail-on seams of the mirrored angles.
  const frame = ((Math.round(phase * STEPS / TAU) % STEPS + (flip && sheet.mirrorBeat ? STEPS / 2 : 0)) + STEPS) % STEPS;
  const view = pitch * 9 + direction;
  const key = (view * STEPS + frame) * 2 + Number(flip);
  let sprite = sheet.frames[key];
  if (!sprite) {
    const [x, sy, sw, sh] = swimLayout[id][view];
    sprite = {image: sheet.image, sx: x + sw * frame, sy, sw, sh, flip,
              unitsWide: sw / PIXELS_PER_LENGTH, unitsHigh: sh / PIXELS_PER_LENGTH};
    sheet.frames[key] = sprite;
  }
  return sprite;
}
