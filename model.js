// The floor, placement geometry, solid cells, visitor access points and drawing height
// are independent. All cameras and visitors use these world coordinates.
export const W = 16;
export const H = 12;
export const SAVE_KEY = 'shuu-aquarium-game:prototype:1';
const SAVE_VERSION = 2;

const LAND = [
  { w: 8, h: 6, price: 0 },
  { w: 12, h: 9, price: 60000 },
  { w: W, h: H, price: 120000 }
];

export function landBounds(state) {
  const { w, h } = LAND[state.landLevel];
  return { w, h };
}

export function nextExpansion(state) {
  const offer = LAND[state.landLevel + 1];
  return offer ? { ...offer } : null;
}

export function expandLand(state, expectedLevel) {
  if (state.landLevel !== expectedLevel) return '敷地が更新されたよ。現在の区画を確認してね。';
  const offer = nextExpansion(state);
  if (!offer) return 'すべての区画を開放したよ。';
  if (state.cash < offer.price) return '土地の拡張資金が足りないよ。';
  state.cash -= offer.price;
  state.landLevel++;
  state.layoutVersion++;
  return '';
}

export const SPECIES = {
  tang: { name: 'ナンヨウハギ', water: '海水' },
  clown: { name: 'カクレクマノミ', water: '海水' },
  ray: { name: 'マダラトビエイ', water: '海水' },
  shark: { name: 'ジンベエザメ', water: '海水' },
  jelly: { name: 'ミズクラゲ', water: '海水' },
  carp: { name: 'ニシキゴイ', water: '淡水' },
  tetra: { name: 'ネオンテトラ', water: '淡水' }
};

export const CATALOG = {
  floor: { name: 'モザイク床', w: 1, h: 1, height: 0, price: 600, upkeep: 0, remove: 100, layer: 'floor', solid: [] },
  wall: { name: '館内の壁', w: 2, h: 1, height: 2.4, price: 6500, upkeep: 100, remove: 400 },
  door: { name: 'アーチの出入口', w: 1, h: 1, height: 2.4, price: 12000, upkeep: 200, remove: 800, solid: [] },
  small: { name: '小型水槽', w: 2, h: 1, height: 1.2, price: 18000, upkeep: 900, remove: 1200, capacity: 8, water: '淡水' },
  medium: { name: '中型水槽', w: 3, h: 2, height: 1.6, price: 46000, upkeep: 2300, remove: 2800, capacity: 16, water: '海水' },
  large: { name: '大水槽', w: 4, h: 2, height: 2.2, price: 105000, upkeep: 5200, remove: 6300, capacity: 28, water: '海水' },
  round: { name: '円形水槽', w: 2, h: 2, height: 1.65, price: 36000, upkeep: 1650, remove: 2200, capacity: 12, water: '海水' },
  plant: { name: '観葉植物', w: 1, h: 1, height: 1.5, price: 2200, upkeep: 100, remove: 150 },
  bench: { name: '木製ベンチ', w: 2, h: 1, height: 0.72, price: 5400, upkeep: 120, remove: 300, usable: true },
  sign: { name: '館内案内板', w: 1, h: 1, height: 1.15, price: 3400, upkeep: 90, remove: 200, usable: true },
  lamp: { name: 'フロアライト', w: 1, h: 1, height: 1.7, price: 4400, upkeep: 180, remove: 250 },
  shop: { name: 'ミュージアムショップ', w: 3, h: 2, height: 2.15, price: 56000, upkeep: 2800, remove: 3400, usable: true }
};

const rect = (w, h) => Array.from({ length: w * h }, (_, n) => ({ x: n % w, y: Math.floor(n / w) }));
function accessPoints(def) {
  if (!def.capacity && !def.usable) return [];
  // Both tank faces remain reachable when another exhibit sits against one side.
  const points = [];
  for (let x = 0; x < def.w; x++) points.push({ x, y: def.h }, { x, y: -1 });
  for (let y = 0; y < def.h; y++) points.push({ x: def.w, y }, { x: -1, y });
  return points;
}
for (const def of Object.values(CATALOG)) {
  def.occupy = rect(def.w, def.h);
  def.solid ??= def.occupy;
  def.use = accessPoints(def);
}

function quarterTurn(rotation) {
  return ((rotation % 4) + 4) % 4;
}

export function cells(item, kind = 'occupy') {
  const def = CATALOG[item.type];
  if (!def) return [];
  const points = kind === 'walk' ? def.solid : kind === 'use' ? def.use : def.occupy;
  const rotation = quarterTurn(item.rot || 0);
  return points.map(({ x, y }) => {
    switch (rotation) {
      case 1: return { x: item.x + def.h - 1 - y, y: item.y + x };
      case 2: return { x: item.x + def.w - 1 - x, y: item.y + def.h - 1 - y };
      case 3: return { x: item.x + y, y: item.y + def.w - 1 - x };
      default: return { x: item.x + x, y: item.y + y };
    }
  });
}

export function rotatedSize(item) {
  const def = CATALOG[item.type];
  return (quarterTurn(item.rot || 0) % 2) ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

const inside = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < W && y < H;
const cellIndex = (x, y) => y * W + x;
export function isUnlocked(state, x, y) {
  const land = LAND[state.landLevel];
  return inside(x, y) && x < land.w && y < land.h;
}
function edge(state, x, y) {
  const { w, h } = LAND[state.landLevel];
  return x === 0 || y === 0 || x === w - 1 || y === h - 1;
}
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const navCache = new WeakMap();

function makeGrid(state, items) {
  const grid = new Uint8Array(W * H);
  const { w, h } = LAND[state.landLevel];
  for (let y = 0; y < h; y++) grid.fill(1, y * W + w, (y + 1) * W);
  grid.fill(1, h * W);
  for (const item of items) {
    for (const { x, y } of cells(item, 'walk')) {
      if (inside(x, y)) grid[cellIndex(x, y)] = 1;
    }
  }
  return grid;
}
function gridOf(state) {
  const cached = navCache.get(state);
  if (cached && cached.version === state.layoutVersion && cached.items === state.items) return cached.grid;
  const grid = makeGrid(state, state.items);
  navCache.set(state, { grid, version: state.layoutVersion, items: state.items });
  return grid;
}
export function walkable(state, x, y) {
  return inside(x, y) && gridOf(state)[cellIndex(x, y)] === 0;
}
function doorPoint(items) {
  // A gate that originally bordered the parcel remains a working entrance after expansion.
  const item = items.find(e => e.type === 'door');
  return item ? { x: item.x, y: item.y } : null;
}
export function entrance(state) {
  return doorPoint(state.items);
}
function search(grid, start, goal = -1) {
  const prev = new Int16Array(W * H).fill(-1);
  const queue = new Int16Array(W * H);
  queue[0] = start;
  prev[start] = start;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const current = queue[head];
    if (current === goal) break;
    const cx = current % W, cy = Math.floor(current / W);
    for (const [dx, dy] of DIRECTIONS) {
      const x = cx + dx, y = cy + dy;
      if (!inside(x, y)) continue;
      const next = cellIndex(x, y);
      if (grid[next] || prev[next] !== -1) continue;
      prev[next] = current;
      queue[tail++] = next;
    }
  }
  return prev;
}
export function pathTo(state, from, to) {
  if (!from || !to) return [];
  const x = Math.floor(from.x), y = Math.floor(from.y), gx = Math.floor(to.x), gy = Math.floor(to.y);
  if (!walkable(state, x, y) || !walkable(state, gx, gy)) return [];
  const start = cellIndex(x, y), goal = cellIndex(gx, gy);
  const previous = search(gridOf(state), start, goal);
  if (previous[goal] === -1) return [];
  const route = [];
  for (let c = goal; c !== start; c = previous[c]) route.push({ x: c % W, y: Math.floor(c / W) });
  return route.reverse();
}

function defaultItem(id, type, x, y, rot = 0) {
  const base = { id, type, x, y, rot, level: 1, durability: 100, fish: [] };
  if (CATALOG[type].capacity) {
    base.quality = 96;
    base.water = CATALOG[type].water;
  }
  return base;
}

export function createGame() {
  return {
    schema: SAVE_VERSION, mapKind: 'player', landLevel: 0,
    cash: 325000, profit: 0, revenue: 0, expenses: 0, minute: 9 * 60, speed: 1,
    items: [], stock: [], reserve: ['tetra', 'clown', 'tang', 'jelly'], visitors: [],
    staff: [{ id: 's-1', name: 'ミナ', role: '飼育員' }, { id: 's-2', name: 'アオ', role: '受付係' }],
    nextId: 1, layoutVersion: 0, player: { x: 4.5, y: 3.5, angle: -2.0 }
  };
}

export function createSampleGame() {
  const state = createGame();
  state.mapKind = 'sample';
  state.landLevel = LAND.length - 1;
  state.player = { x: 8.5, y: 7.5, angle: -2.0 };
  function place(type, x, y, rot = 0, fish = []) {
    const e = defaultItem('eq-' + state.nextId++, type, x, y, rot);
    e.fish = fish;
    state.items.push(e);
  }
  // A door in the northeast wall leaves the central promenade clear.
  for (const x of [0, 2, 4, 6, 8, 10, 14]) place('wall', x, 0);
  for (const y of [1, 3, 5, 7, 9]) place('wall', 0, y, 1);
  place('door', 12, 0);
  place('large', 4, 3, 0, ['shark', 'ray', 'tang', 'tang', 'clown', 'tang', 'clown']);
  place('medium', 10, 4, 0, ['tang', 'tang', 'clown', 'clown', 'tang']);
  place('round', 2, 6, 0, ['jelly', 'jelly', 'jelly', 'jelly']);
  place('small', 8, 8, 0, ['carp', 'tetra', 'tetra', 'tetra']);
  place('shop', 13, 3);
  for (const [x,y] of [[2,2],[9,2],[5,7],[14,6],[1,9]]) place('plant', x, y);
  place('bench', 5, 9);
  place('bench', 8, 1);
  place('sign', 7, 5);
  place('sign', 11, 7);
  place('lamp', 3, 4);
  place('lamp', 10, 9);
  place('lamp', 13, 1);
  for (const [x,y] of [[3,9],[4,9],[7,9],[8,9],[9,9],[10,7],[10,8]]) place('floor', x, y);
  return state;
}

export function monthlyUpkeep(state) {
  return state.items.reduce((sum, e) => sum + CATALOG[e.type].upkeep, 0);
}
function sourceOf(state, draft) {
  if (draft.kind === 'new') return null;
  const list = draft.kind === 'stock' ? state.stock : state.items;
  return list.find(e => e.id === draft.id);
}
export function buildCost(state, draft) {
  if (!draft) return { cost: 0, upkeep: 0 };
  const item = sourceOf(state, draft);
  const def = CATALOG[item ? item.type : draft.type];
  if (!def) return { cost: 0, upkeep: 0 };
  switch (draft.kind) {
    case 'new': return { cost: def.price, upkeep: def.upkeep };
    case 'stock': return { cost: 0, upkeep: def.upkeep };
    case 'remove': return { cost: def.remove, upkeep: -def.upkeep };
    default: return { cost: 0, upkeep: 0 };
  }
}

function candidate(state, draft) {
  const src = sourceOf(state, draft);
  if (draft.kind !== 'new' && !src) return { error: '対象の設備が見つからないよ。' };
  const type = src ? src.type : draft.type;
  if (!Object.hasOwn(CATALOG, type)) return { error: '設備を選んでね。' };
  let items = state.items;
  if (draft.kind === 'move' || draft.kind === 'remove') items = items.filter(e => e.id !== src.id);
  if (draft.kind === 'remove') return { items, src, item: null };
  if (!Number.isInteger(draft.x) || !Number.isInteger(draft.y) || !Number.isInteger(draft.rot ?? 0)) {
    return { error: '置きたいマスを選んでね。' };
  }
  const item = src ? { ...src, x: draft.x, y: draft.y, rot: quarterTurn(draft.rot ?? src.rot) }
    : defaultItem('eq-' + state.nextId, type, draft.x, draft.y, quarterTurn(draft.rot || 0));
  const footprint = cells(item);
  if (footprint.some(p => !isUnlocked(state, p.x, p.y))) return { error: '設備全体を開放済みの敷地に収めてね。' };
  const rotatingGate = draft.kind === 'move' && src.x === item.x && src.y === item.y;
  if (item.type === 'door' && !rotatingGate && !edge(state, item.x, item.y)) {
    return { error: '出入口は開放済みの敷地の外周に置けるよ。' };
  }
  const layer = CATALOG[type].layer || 'fixture';
  const occupied = new Set(footprint.map(p => cellIndex(p.x, p.y)));
  const collides = items.some(e => (CATALOG[e.type].layer || 'fixture') === layer &&
    cells(e).some(p => occupied.has(cellIndex(p.x, p.y))));
  if (collides) return { error: layer === 'floor' ? 'このマスには床タイルがあるよ。' : 'ほかの設備と重なっているよ。' };
  return { items: [...items, item], item, src };
}

function review(state, draft) {
  if (!draft || !['new', 'move', 'remove', 'stock'].includes(draft.kind)) return { error: '操作を選んでね。' };
  const proposal = candidate(state, draft);
  if (proposal.error) return proposal;
  const { cost } = buildCost(state, draft);
  if (cost > 0 && state.cash < cost) return { error: '確定に必要な資金が足りないよ。' };
  const exit = doorPoint(proposal.items);
  if (!exit && state.visitors.length) return { error: '来館者が退館するまで、出入口を1か所残してね。' };
  const grid = makeGrid(state, proposal.items);
  // Before opening, the director's foot anchors the accessible construction area.
  const start = exit || { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
  if (grid[cellIndex(start.x, start.y)]) return { error: '人が立っているマスには置けないよ。' };
  const access = search(grid, cellIndex(start.x, start.y));
  const canReach = ({ x, y }) => inside(x, y) && access[cellIndex(x, y)] !== -1;
  // Even an empty hall must have a route leading out from its entrance.
  if (!DIRECTIONS.some(([dx, dy]) => canReach({ x: start.x + dx, y: start.y + dy }))) {
    return { error: exit ? '出入口の前に通路を残してね。' : '館長が歩ける通路を残してね。' };
  }
  for (const p of [state.player, ...state.visitors]) {
    if (!p) continue;
    const x = Math.floor(p.x), y = Math.floor(p.y);
    if (!inside(x, y)) continue;
    if (grid[cellIndex(x, y)]) return { error: '人が立っているマスには置けないよ。' };
    if (!canReach({ x, y })) return { error: '館内の人が出入口へ戻れる通路を残してね。' };
  }
  for (const equipment of proposal.items) {
    const points = cells(equipment, 'use');
    if (points.length && !points.some(canReach)) return { error: CATALOG[equipment.type].name + 'まで歩ける通路を残してね。' };
    if (equipment.type === 'door' && !canReach(equipment)) return { error: '出入口をふさぐ配置にはできないよ。' };
  }
  return proposal;
}
export function validateBuild(state, draft) {
  return review(state, draft).error || '';
}
export function commitBuild(state, draft) {
  const proposal = review(state, draft);
  if (proposal.error) return proposal.error;
  const { cost } = buildCost(state, draft);
  if (draft.kind === 'new') state.nextId++;
  if (draft.kind === 'stock') state.stock = state.stock.filter(e => e.id !== draft.id);
  if (draft.kind === 'remove') {
    const removed = proposal.src;
    state.reserve.push(...removed.fish);
    state.stock.push({ ...removed, fish: [] });
    state.expenses += cost;
    state.profit -= cost;
  }
  // Purchase outlays are capital investment, only demolition is a current expense.
  state.cash -= cost;
  state.items = proposal.items;
  state.layoutVersion++;
  return '';
}

export function salePrice(item) {
  const condition = Math.max(0, Math.min(100, item.durability));
  return Math.floor(CATALOG[item.type].price * condition / 200);
}

export function sellStock(state, id) {
  const index = state.stock.findIndex(e => e.id === id);
  if (index < 0) return 'この設備はストックにないよ。';
  const item = state.stock[index];
  state.cash += salePrice(item);
  state.stock.splice(index, 1);
  return '';
}

export const upgradeCost = e => Math.round(CATALOG[e.type].price * (0.30 + 0.12 * (e.level - 1)));
export function capacityOf(e) {
  const base = CATALOG[e.type].capacity || 0;
  return base + (base ? (e.level - 1) * 2 : 0);
}
export function upgrade(state, id) {
  const e = state.items.find(item => item.id === id);
  if (!e) return '設備が見つからないよ。';
  if (e.level >= 5) return '試作での最高レベルに到達しているよ。';
  const cost = upgradeCost(e);
  if (state.cash < cost) return '強化資金が足りないよ。';
  state.cash -= cost;
  e.level++;
  return '';
}
export function transfer(state, id, species, direction) {
  const e = state.items.find(item => item.id === id);
  if (!e || !CATALOG[e.type].capacity) return '展示水槽を選んでね。';
  if (!Object.hasOwn(SPECIES, species)) return '移動する生体を選んでね。';
  if (direction !== 'in' && direction !== 'out') return '移動先を選んでね。';
  if (direction === 'in') {
    if (SPECIES[species].water !== e.water) return '飼育する水質タイプが違うよ。';
    if (e.fish.length >= capacityOf(e)) return '水槽の収容上限に達しているよ。';
  }
  const source = direction === 'in' ? state.reserve : e.fish;
  const target = direction === 'in' ? e.fish : state.reserve;
  const index = source.indexOf(species);
  if (index === -1) return '移動できる個体がいないよ。';
  source.splice(index, 1);
  target.push(species);
  return '';
}
export function saveGame(state, storage, key = SAVE_KEY) {
  try {
    (storage || globalThis.localStorage).setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
export function loadGame(storage, key = SAVE_KEY) {
  try {
    const raw = (storage || globalThis.localStorage).getItem(key);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (state.schema === 1) {
      // Every v0.1.1 hall used the entire gallery. Preserve its layout, fish, visitors and accounts.
      state.schema = SAVE_VERSION;
      state.landLevel = LAND.length - 1;
      state.mapKind = 'legacy';
    }
    if (state.schema !== SAVE_VERSION || !Number.isInteger(state.landLevel) || !LAND[state.landLevel] ||
        !['player', 'sample', 'legacy'].includes(state.mapKind) || !Array.isArray(state.items) || !Array.isArray(state.stock) ||
        !Array.isArray(state.reserve) || !Array.isArray(state.visitors) || !state.player ||
        !Number.isFinite(state.cash) || !Number.isFinite(state.minute) || !Number.isInteger(state.nextId)) return null;
    const ids = new Set();
    for (const e of [...state.items, ...state.stock]) {
      if (!e || !Object.hasOwn(CATALOG, e.type) || !Array.isArray(e.fish) || ids.has(e.id)) return null;
      ids.add(e.id);
    }
    return state;
  } catch {
    return null;
  }
}
