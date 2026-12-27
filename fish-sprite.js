// Packed, pre-rendered fish. Angles are camera-relative radians: the nose points
// at the observer at zero bearing, and positive elevation looks down on the back.
import { paintCell } from './fish-coats.js';
import { swimLayout, swimMirrorBeat } from './fish-sheet-layout.js';

const TAU = Math.PI * 2;
const STEPS = 6;
const PIXELS_PER_LENGTH = 112;
const ELEVATIONS = [-75, -35, 0, 35, 75].map(degrees => degrees * Math.PI / 180);
const sheets = new Map();
const masks = new Map();
let nextAtlasSweep = 0;

// Full walk sheets take several MiB apiece after decoding. Keep every visible
// species resident and release sheets left behind in another exhibit.
function releaseUnusedAtlases(now) {
  if (now < nextAtlasSweep) return;
  nextAtlasSweep = now + 15000;
  for (const cache of [sheets, masks]) {
    for (const [id, sheet] of cache) {
      if (now - sheet.lastUsed > 30000) cache.delete(id);
    }
  }
}

function loadImage(id, cache, suffix) {
  if (typeof Image === 'undefined') return null;
  const now = Date.now();
  let sheet = cache.get(id);
  if (sheet) sheet.lastUsed = now;
  releaseUnusedAtlases(now);
  if (sheet && (!sheet.retryAt || now < sheet.retryAt)) return sheet;
  const image = new Image();
  sheet = {image, ready: false, retryAt: 0, lastUsed: now};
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
  if (!Object.hasOwn(swimLayout, id)) return null;
  const mask = loadImage(id, masks, '-depth');
  return mask?.ready ? mask.image : null;
}

export function prepareSwimSprite(id) {
  if (!Object.hasOwn(swimLayout, id)) return null;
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
  const view = pitch * 9 + direction;
  const cell = swimLayout[id][view];
  // The half-beat strips contain real intermediate poses. At grazing angles
  // there are six key poses only. Each pose has the same projected anchor.
  const count = cell.length === 6 ? STEPS * 2 : STEPS;
  const beat = Math.round(phase * count / TAU) + (flip && sheet.mirrorBeat ? count / 2 : 0);
  const frame = ((beat % count) + count) % count;
  const key = (view * STEPS * 2 + frame) * 2 + Number(flip);
  let sprite = sheet.frames[key];
  if (!sprite) {
    const [x, y, sw, sh, midX, midY] = cell;
    const between = count > STEPS && (frame & 1);
    const step = count > STEPS ? frame >> 1 : frame;
    sprite = {image: sheet.image, sx: (between ? midX : x) + sw * step,
              sy: between ? midY : y, sw, sh, flip,
              unitsWide: sw / PIXELS_PER_LENGTH, unitsHigh: sh / PIXELS_PER_LENGTH};
    sheet.frames[key] = sprite;
  }
  return sprite;
}


// One small shared atlas for the isometric room and collection list. Decoding it
// doesn't bring the full walk sheets or the underwater shading masks into RAM.
const CELL = 56;
const overviewIDs = Object.keys(swimLayout).sort();
const overviewCells = new Map(overviewIDs.map((id, row) => [id, {
  x: 12 * CELL, y: row * CELL * 2, size: CELL, width: 30 * CELL, height: overviewIDs.length * CELL * 2,
  src: 'assets/swim-overview.png'
}]));
const overviewCache = new Map();

export function overviewPortrait(id) {
  return overviewCells.get(id) || null;
}

export function drawOverviewFish(g, id, bearing, phase, x, y, length,coat) {
  const row = overviewCells.get(id);
  if (!row) return false;
  const sheet = loadImage('overview', overviewCache, '');
  if (!sheet?.ready) return false;
  const yaw = bearing % TAU;
  const angle = yaw > Math.PI ? yaw - TAU : yaw < -Math.PI ? yaw + TAU : yaw;
  const direction = Math.round(Math.abs(angle) * 4 / Math.PI);
  const flip = angle < 0;
  const beat = Math.round(phase * STEPS * 2) + (flip && swimMirrorBeat.includes(id) ? STEPS : 0);
  const frame = ((Math.floor(beat / 2) % STEPS) + STEPS) % STEPS;
  const size = length * row.size / 42;
  g.save();
  g.translate(x,y);
  if (flip) g.scale(-1,1);
  paintCell(g,coat,sheet.image,(direction * STEPS + frame) * row.size,row.y + (beat & 1) * row.size,row.size,row.size,
    -size / 2,-size / 2,size,size);
  g.restore();
  return true;
}
