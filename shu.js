import { CATALOG, directorFits, landBounds } from './model.js';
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
}

function chooseStep(state, dog) {
  const {x, y} = dog.position;
  const neighbours = directions.filter(([dx, dy]) => {
    const tx = x + dx, ty = y + dy;
    return (state.mapKind === 'sample' || dog.floor.has(key(Math.floor(tx), Math.floor(ty)))) &&
      directorFits(state, tx, ty) && directorFits(state, x + dx / 2, y + dy / 2);
  });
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
  if (dog.rest > 0) {
    dog.moving = false;
    dog.rest -= dt;
    return dog;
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
  if (remaining <= distance) {
    dog.position = dog.target;
    dog.target = null;
    if (++dog.steps >= 4 && Math.random() < .4) {
      dog.rest = 1.8 + Math.random() * 3;
      dog.steps = 0;
    }
  } else {
    dog.position.x += Math.sign(dx) * distance;
    dog.position.y += Math.sign(dy) * distance;
  }
  return dog;
}
