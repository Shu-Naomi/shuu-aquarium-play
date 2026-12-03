import { CATALOG, directorFits, landBounds } from './model.js';

// The actor is scenery for construction and visitor routing. Its position belongs
// to the current hall session, so loading a save always checks the latest layout.
const residents = new WeakMap();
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
  const [dx, dy] = options[Math.floor(Math.random() * options.length)];
  dog.dx = dx;
  dog.dy = dy;
  return {x: x + dx, y: y + dy};
}

export function residentShu(state, now) {
  if (state.mode === 'creator' || state.advisor?.joined !== true) return null;
  let dog = residents.get(state);
  if (!dog) {
    dog = {version: -1, last: now, dx: .5, dy: 0, gait: 0, steps: 0};
    residents.set(state, dog);
  }
  if (dog.version !== state.layoutVersion) refreshLayout(state, dog);
  const dt = Math.min(.08, Math.max(0, (now - dog.last) / 1000));
  dog.last = now;
  if (!dog.position) return null;
  if (!state.speed || !dog.canRoam) return dog;
  if (dog.rest > 0) {
    dog.rest -= dt;
    return dog;
  }
  dog.target ??= chooseStep(state, dog);
  if (!dog.target) {
    dog.rest = 2;
    return dog;
  }
  const dx = dog.target.x - dog.position.x, dy = dog.target.y - dog.position.y;
  const remaining = Math.abs(dx) + Math.abs(dy);
  const distance = Math.min(remaining, dt * .74);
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

const coat = {
  k: '#513a37', d: '#985735', r: '#c8733c', o: '#e19450', h: '#f2b46d',
  s: '#cba77d', c: '#f1d9a7', w: '#fff0c9', e: '#2a292b', p: '#ce8776',
  b: '#245071', a: '#4eace0', l: '#dcefff', g: '#e2ae58'
};
const frontHead = [
  '...kk.......kk...', '..krhk.....khrk..', '..koprk...krpok..',
  '..kopsrkkrhspok..', '..koroohhooork...', '...khooohooohk...',
  '..khooohhhhoook..', '.krohccohoccook..', '.krooohhooohook..',
  '.kroekhooookerk..', '.krwlecoooclewk..', '.krccccweecccck..',
  '..kscwwweewwwck..', '...kswwwwkwwck...', '....ksswwccck....',
  '.....kksscckk....'
];
const backHead = [
  '...kk.......kk...', '..krhk.....khrk..', '..korrk...krrok..',
  '..korrhhkrhhrok..', '..korroohhooork..', '...khoohhhoook...',
  '..khooohhhhoook..', '.kroohhhhoooook..', '.krooooooooorrk..',
  '.kroooooooorrrk..', '.krooroooorrdrk..', '.krrorrorrdrddk..',
  '..krrrrrrrdddk...', '...kdrrrddddk....', '....kddddddk.....'
];
const tail = [
  '..kkkkk...', '.khohhok..', 'khoocccrk.', 'koockkcrk.',
  'krrckdcrk.', 'krrcccook.', '.krooordk.', '..kdrddk..', '...kkkk...'
];
const sitting = [
  '....kkkkkk....', '..kkrrooook...', '.krrrooohook..',
  'krrroooohccck.', 'krrrooocwwwck.', 'kdrrroocwwwck.',
  'kddrroocwccck.', 'kdrroorccssck.', '.kddrrrccksck.',
  '.ksssrrcckwck.', '..kcckkwwkwwk.', '..kkkkkkkkkkk.'
];
const body = [
  '....kkkkkkkkkk...', '..kkrrroohhhook..', '.kroooooohhhoook.',
  'krooooooooohccck.', 'krrrooooorrwwwck.', 'kddrrrorrccwwck..',
  '.kddrrrsssscck...', '..kkdddkkkkkk....'
];
const images = new Map();
function stamp(ctx, rows, x, y) {
  rows.forEach((row, j) => Array.from(row).forEach((part, i) => {
    if (coat[part]) {
      ctx.fillStyle = coat[part];
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  }));
}

export function shuSprite(dog, left = false, back = false) {
  const stride = dog.target ? 1 + Math.floor(dog.gait * 8) % 4 : 0;
  const id = [stride, left, back].join('/');
  if (images.has(id)) return images.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = 30; canvas.height = 29;
  const g = canvas.getContext('2d');
  if (left) { g.translate(30, 0); g.scale(-1, 1); }
  const bob = stride === 2 || stride === 4 ? -1 : 0;
  if (stride) {
    const fore = [0, -1, 0, 1, 0][stride], rear = [0, 1, 0, -1, 0][stride];
    const leg = ['krrk', 'kdck', 'ksck', 'kwwck', '.kkkk'];
    stamp(g, leg, 6 - rear, 20);
    stamp(g, leg, 15 - fore, 20);
    stamp(g, body, 3, 13 + bob);
    stamp(g, tail, 0, 8 + bob);
    stamp(g, leg, 7 + rear, 21 + bob);
    stamp(g, leg, 17 + fore, 21 + bob);
  } else {
    stamp(g, sitting, 6, 15);
    stamp(g, tail, 0, 14);
  }
  const hx = stride ? 11 : 8, hy = (stride ? 3 : 2) + bob;
  stamp(g, ['.bbbbbbbbb..', 'baaaaaalaab.', '.baaaaabb...', '...bbbgk....'], hx + 1, hy + 14);
  stamp(g, back ? backHead : frontHead, hx, hy);
  images.set(id, canvas);
  return canvas;
}
