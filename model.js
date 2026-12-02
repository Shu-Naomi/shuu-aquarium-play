// The floor, placement geometry, solid cells, visitor access points and drawing height
// are independent. All cameras and visitors use these world coordinates.
import { EQUIPMENT, BUILD_TYPES, V2_PURCHASE_PRICES, INITIAL_CAPITAL, normalizeDoorStyle } from './economy.js';

import { isCreator, bindMode, CREATOR_DEFAULTS, validCreatorSettings } from './modes.js';

export const W = 16;
export const H = 12;
export const SAVE_KEY = 'shuu-aquarium-game:prototype:1';
const SAVE_VERSION = 4;
export const AQUARIUM_NAME_LIMIT = 24;
export const STARTING_CAPITAL = INITIAL_CAPITAL;

const FINE_LAND = [{ w: 12, h: 9 }, { w: 14, h: 10 }, { w: W, h: H }];
const ORIGINAL_LAND = [{ w: 8, h: 6 }, { w: 12, h: 9 }, { w: W, h: H }];
const LAND_PRICES = [0, 60000, 120000];

// A saved boundary can contain an entrance. Keep old parcels and their expansion
// sequence in their original coordinates, including saves made before this flag.
function landStages(state) {
  return state.landPlan === 'fine' ? FINE_LAND : ORIGINAL_LAND;
}

export function landBounds(state) {
  return { ...landStages(state)[state.landLevel] };
}

export function nextExpansion(state) {
  const nextLevel = state.landLevel + 1;
  const bounds = landStages(state)[nextLevel];
  return bounds ? { ...bounds, price: isCreator(state) ? 0 : LAND_PRICES[nextLevel] } : null;
}

export function expandLand(state, expectedLevel) {
  if (state.setupStage !== 'ready') return '入場ドアを確定してから敷地を広げられるよ。';
  if (state.landLevel !== expectedLevel) return '敷地が更新されたよ。現在の区画を確認してね。';
  const offer = nextExpansion(state);
  if (!offer) return 'すべての区画を開放したよ。';
  if (offer.price > 0 && state.cash < offer.price) return '土地の拡張資金が足りないよ。';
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

export const CATALOG = EQUIPMENT;

const rect = (w, h) => Array.from({ length: w * h }, (_, n) => ({ x: n % w, y: Math.floor(n / w) }));
function accessPoints(def) {
  if (def === CATALOG.counter) return Array.from({ length: def.w }, (_, x) => ({ x, y: def.h }));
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
  const land = landStages(state)[state.landLevel];
  return inside(x, y) && x < land.w && y < land.h;
}
function edge(state, x, y) {
  const { w, h } = landStages(state)[state.landLevel];
  return x === 0 || y === 0 || x === w - 1 || y === h - 1;
}
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const navCache = new WeakMap();

function makeGrid(state, items) {
  const grid = new Uint8Array(W * H);
  const { w, h } = landStages(state)[state.landLevel];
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
export function directorFits(state, x, y, grid = gridOf(state)) {
  const radius = 0.14;
  const left = Math.floor(x-radius), right = Math.floor(x+radius);
  const top = Math.floor(y-radius), bottom = Math.floor(y+radius);
  return inside(left, top) && inside(right, bottom) &&
    !grid[cellIndex(left, top)] && !grid[cellIndex(right, top)] &&
    !grid[cellIndex(left, bottom)] && !grid[cellIndex(right, bottom)];
}
// Turn zero faces into the grounds along local +Y. A former boundary gate
// keeps its outside approach after expansion while the corridor to the edge is clear.
const INWARD = [[0, 1], [-1, 0], [0, -1], [1, 0]];
function validDoor(state, item, grid) {
  const [dx, dy] = INWARD[item.legacyInward ?? quarterTurn(item.rot || 0)];
  const inner = { x: item.x + dx, y: item.y + dy };
  if (!isUnlocked(state, inner.x, inner.y) || grid[cellIndex(inner.x, inner.y)]) return null;
  const x = item.x - dx, y = item.y - dy;
  if (!isUnlocked(state, x, y)) return inner;
  if (edge(state, item.x, item.y) || grid[cellIndex(x, y)]) return null;
  // Land expansion may move the property line past an old entrance. A winding
  // approach still works, provided guests can reach the boundary without first
  // crossing the very door they are trying to enter.
  const outsideGrid = grid.slice();
  outsideGrid[cellIndex(item.x, item.y)] = 1;
  const exterior = search(outsideGrid, cellIndex(x, y));
  const { w, h } = landStages(state)[state.landLevel];
  for (let xx = 0; xx < w; xx++) {
    if (exterior[cellIndex(xx, 0)] !== -1 || exterior[cellIndex(xx, h - 1)] !== -1) return inner;
  }
  for (let yy = 1; yy < h - 1; yy++) {
    if (exterior[cellIndex(0, yy)] !== -1 || exterior[cellIndex(w - 1, yy)] !== -1) return inner;
  }
  return null;
}
function inspectAccess(state, items, grid) {
  const result = { door: null, inside: null, counter: null, deskPoint: null };
  const counters = items.filter(item => item.type === 'counter');
  for (const gate of items) {
    if (gate.type !== 'door') continue;
    const inner = validDoor(state, gate, grid);
    if (!inner) continue;
    const door = { x: gate.x, y: gate.y };
    if (!result.door) { result.door = door; result.inside = inner; }
    if (!counters.length) break;
    const area = search(grid, cellIndex(inner.x, inner.y));
    for (const counter of counters) {
      const deskPoint = cells(counter, 'use').find(p => isUnlocked(state, p.x, p.y) &&
        area[cellIndex(p.x, p.y)] !== -1);
      if (deskPoint) return { door, inside: inner, counter, deskPoint };
    }
  }
  return result;
}
const accessCache = new WeakMap();
export function openingAccess(state) {
  const cached = accessCache.get(state);
  if (cached && cached.version === state.layoutVersion && cached.items === state.items) return cached.result;
  const result = inspectAccess(state, state.items, gridOf(state));
  accessCache.set(state, { version: state.layoutVersion, items: state.items, result });
  return result;
}
export function entrance(state) {
  return openingAccess(state).door;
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

function defaultItem(id, type, x, y, rot = 0, doorStyle) {
  const base = { id, type, x, y, rot, level: 1, durability: 100, purchasePrice: CATALOG[type].price, fish: [] };
  if (type === 'door') base.doorStyle = normalizeDoorStyle(doorStyle);
  if (CATALOG[type].capacity) {
    base.quality = 96;
    base.water = CATALOG[type].water;
  }
  return base;
}

export function createGame(mode = 'management') {
  const state = {
    schema: SAVE_VERSION, mapKind: 'player', landPlan: 'fine', landLevel: 0,
    setupStage: 'name', aquariumName: '', hasOpened: false, noStaffAcknowledged: false,
    cash: 0, debt: 0, profit: 0, revenue: 0, expenses: 0, minute: 9 * 60, speed: 0,
    items: [], stock: [], reserve: [], visitors: [],
    staff: [],
    nextId: 1, layoutVersion: 0, player: { x: 4.5, y: 3.5, angle: -2.0 }
  };
  if (mode === 'creator') state.creatorSettings = { ...CREATOR_DEFAULTS };
  return bindMode(state, mode);
}

export function nameAquarium(state, input) {
  if (state.setupStage !== 'name') return '水族館の名称と資本金は設定済みだよ。';
  const name = typeof input === 'string' ? input.trim() : '';
  if (!name || name.length > AQUARIUM_NAME_LIMIT || /[\u0000-\u001f\u007f]/.test(name)) {
    return '水族館の名前を1〜' + AQUARIUM_NAME_LIMIT + '文字で入力してね。';
  }
  state.aquariumName = name;
  state.cash = isCreator(state) ? 0 : STARTING_CAPITAL;
  state.setupStage = 'entrance';
  return '';
}

export function createSampleGame() {
  const state = createGame();
  state.mapKind = 'sample';
  state.landPlan = 'original';
  state.aquariumName = '潮音水族館';
  state.setupStage = 'ready';
  state.hasOpened = true;
  state.cash = 325000;
  state.reserve = ['tetra', 'clown', 'tang', 'jelly'];
  state.speed = 1;
  state.staff = [{ id: 's-1', name: 'ミナ', role: '飼育員' }, { id: 's-2', name: 'アオ', role: '受付係' }];
  state.landLevel = ORIGINAL_LAND.length - 1;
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
  // Append the desk so all original sample equipment keeps its ID.
  place('counter', 11, 2);
  return state;
}

export function monthlyUpkeep(state) {
  if (isCreator(state)) return 0;
  return state.items.reduce((sum, e) => sum + CATALOG[e.type].upkeep, 0);
}
function sourceOf(state, draft) {
  if (draft.kind === 'new') return null;
  const list = draft.kind === 'stock' ? state.stock : state.items;
  return list.find(e => e.id === draft.id);
}
export function buildCost(state, draft) {
  if (!draft || isCreator(state)) return { cost: 0, upkeep: 0 };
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
  if (draft.kind === 'new' && !BUILD_TYPES.includes(type)) return { error: 'この設備は購入できないよ。' };
  if (!Object.hasOwn(CATALOG, type)) return { error: '設備を選んでね。' };
  let items = state.items;
  if (draft.kind === 'move' || draft.kind === 'remove') items = items.filter(e => e.id !== src.id);
  if (draft.kind === 'remove') return { items, src, item: null };
  if (!Number.isInteger(draft.x) || !Number.isInteger(draft.y) || !Number.isInteger(draft.rot ?? 0)) {
    return { error: '置きたいマスを選んでね。' };
  }
  const item = src ? { ...src, x: draft.x, y: draft.y, rot: quarterTurn(draft.rot ?? src.rot) }
    : defaultItem('eq-' + state.nextId, type, draft.x, draft.y, quarterTurn(draft.rot || 0), draft.doorStyle);
  if (!src && isCreator(state)) item.purchasePrice = 0;
  if (item.type === 'door') delete item.legacyInward;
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
  if (collides) return { error: layer === 'floor' ? 'このマスにはすでに床か通路が敷いてあるよ。' : 'ほかの設備と重なっているよ。' };
  return { items: [...items, item], item, src };
}

function review(state, draft) {
  if (!draft || !['new', 'move', 'remove', 'stock'].includes(draft.kind)) return { error: '操作を選んでね。' };
  if (state.setupStage === 'name') return { error: '最初に水族館の名前を決めてね。' };
  if (state.setupStage === 'entrance' && (draft.kind !== 'new' || draft.type !== 'door')) {
    return { error: '最初に入場ドアを確定してね。' };
  }
  const proposal = candidate(state, draft);
  if (proposal.error) return proposal;
  const { cost } = buildCost(state, draft);
  if (cost > 0 && state.cash < cost) return { error: '確定に必要な資金が足りないよ。' };
  const grid = makeGrid(state, proposal.items);
  const accessAfter = inspectAccess(state, proposal.items, grid);
  const exit = accessAfter.door;
  const time = state.minute % 1440;
  const currentlyTrading = !isCreator(state) && state.hasOpened && !state.bankrupt && time >= 540 && time < 1080 &&
    openingAccess(state).counter;
  if (!exit && (state.visitors.length || currentlyTrading)) {
    return { error: '営業中や来館者の滞在中は、有効な入場ドアを1か所残してね。' };
  }
  if (currentlyTrading && !accessAfter.counter) {
    return { error: '営業中は、入場ドアから歩いて行ける受付を1か所残してね。' };
  }
  if (proposal.item?.type === 'door' && !validDoor(state, proposal.item, grid)) {
    return { error: 'ドアの矢印を敷地の内側に向け、前後に通路を空けてね。' };
  }
  if (state.items.some(e => e.type === 'door' && validDoor(state, e, gridOf(state)) &&
    proposal.items.includes(e) && !validDoor(state, e, grid))) {
    return { error: '入場ドアの内側と館外への通路を空けてね。' };
  }
  // Before opening, the director's foot anchors the accessible construction area.
  const start = exit || { x: Math.floor(state.player.x), y: Math.floor(state.player.y) };
  if (grid[cellIndex(start.x, start.y)]) return { error: '人が立っているマスには置けないよ。' };
  const access = search(grid, cellIndex(start.x, start.y));
  const canReach = ({ x, y }) => inside(x, y) && access[cellIndex(x, y)] !== -1;
  // Even an empty hall must have a route leading out from its entrance.
  if (!DIRECTIONS.some(([dx, dy]) => canReach({ x: start.x + dx, y: start.y + dy }))) {
    return { error: exit ? '出入口の前に通路を残してね。' : '館長が歩ける通路を残してね。' };
  }
  const director = state.player;
  if (directorFits(state, director.x, director.y) && !directorFits(state, director.x, director.y, grid)) {
    return { error: '館長の足元に設備がかかっているよ。少し離れた場所を選んでね。' };
  }
  for (const p of [director, ...state.visitors]) {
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
  if (state.setupStage === 'entrance') {
    state.setupStage = 'ready';
    const [dx, dy] = INWARD[proposal.item.rot];
    state.player = { x: proposal.item.x + .5, y: proposal.item.y + .5, angle: Math.atan2(dy, dx) };
  }
  state.layoutVersion++;
  return '';
}

export function salePrice(item, state) {
  if (isCreator(state)) return 0;
  const condition = Math.max(0, Math.min(100, item.durability));
  return Math.floor((item.purchasePrice ?? CATALOG[item.type].price) * condition / 200);
}

export function sellStock(state, id) {
  const index = state.stock.findIndex(e => e.id === id);
  if (index < 0) return 'この設備はストックにないよ。';
  const item = state.stock[index];
  state.cash += salePrice(item, state);
  state.stock.splice(index, 1);
  return '';
}

export const upgradeCost = (e, state) => isCreator(state) ? 0 : Math.round(CATALOG[e.type].price * (0.30 + 0.12 * (e.level - 1)));
export function capacityOf(e) {
  const base = CATALOG[e.type].capacity || 0;
  return base + (base ? (e.level - 1) * 2 : 0);
}
export function upgrade(state, id) {
  const e = state.items.find(item => item.id === id);
  if (!e) return '設備が見つからないよ。';
  if (e.level >= 5) return '試作での最高レベルに到達しているよ。';
  const cost = upgradeCost(e, state);
  if (cost > 0 && state.cash < cost) return '強化資金が足りないよ。';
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
// New and existing browser slots pin a mode independently of the JSON's own mode field.
// Unnamed test/legacy keys use the historical management format.
function saveSlot(key) {
  const prefix = 'shuu-aquarium-game:maps:';
  if (!key.startsWith(prefix)) return { mode: 'management' };
  const match = /^(player|sample|legacy|creator):(auto|manual)$/.exec(key.slice(prefix.length));
  if (!match) return null;
  const creator = match[1] === 'creator';
  return { mode: creator ? 'creator' : 'management', mapKind: creator ? 'player' : match[1] };
}

function validSave(state, slot) {
  if (!state || Object.hasOwn(state, 'blueprints') || Object.hasOwn(state, 'creatorBlueprints')) return false;
  if (state.schema !== SAVE_VERSION || state.mode !== slot.mode ||
      (slot.mapKind && state.mapKind !== slot.mapKind) || !['player', 'sample', 'legacy'].includes(state.mapKind)) return false;
  if (isCreator(state)) {
    if (state.mapKind !== 'player' || !validCreatorSettings(state.creatorSettings) ||
        state.cash !== 0 || state.debt !== 0) return false;
  } else if (Object.hasOwn(state, 'creatorSettings')) return false;
  if (!Number.isInteger(state.landLevel) || !landStages(state)[state.landLevel] ||
      !['name', 'entrance', 'ready'].includes(state.setupStage) || typeof state.aquariumName !== 'string' ||
      !Array.isArray(state.items) || !Array.isArray(state.stock) || !Array.isArray(state.reserve) ||
      !Array.isArray(state.visitors) || !Array.isArray(state.staff) || !state.player ||
      ![state.player.x, state.player.y, state.player.angle, state.cash, state.debt, state.profit,
        state.revenue, state.expenses, state.minute].every(Number.isFinite) ||
      !Number.isSafeInteger(state.nextId) || state.nextId < 1) return false;
  const pointOnLand = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    isUnlocked(state, Math.floor(p.x), Math.floor(p.y));
  const knownSpecies = id => typeof id === 'string' && Object.hasOwn(SPECIES, id);
  if (!pointOnLand(state.player) || !state.reserve.every(knownSpecies)) return false;
  if (!state.staff.every(member => member && typeof member.id === 'string' &&
      typeof member.role === 'string' && typeof member.name === 'string' &&
      (member.salary == null || Number.isFinite(member.salary)))) return false;
  if (!state.visitors.every(v => pointOnLand(v) && Number.isSafeInteger(v.id) &&
      Array.isArray(v.path) && v.path.every(p => pointOnLand(p) && Number.isInteger(p.x) && Number.isInteger(p.y)) &&
      Array.isArray(v.viewed) && typeof v.phase === 'string')) return false;
  const ids = new Set();
  for (const e of [...state.items, ...state.stock]) {
    if (!e || !Object.hasOwn(CATALOG, e.type) || typeof e.id !== 'string' || !e.id || ids.has(e.id) || !Array.isArray(e.fish) ||
        !e.fish.every(knownSpecies) || !Number.isInteger(e.x) || !Number.isInteger(e.y) ||
        !Number.isInteger(e.rot) || e.rot < 0 || e.rot > 3 || !Number.isInteger(e.level) || e.level < 1 ||
        !Number.isFinite(e.durability)) return false;
    const {w,h} = rotatedSize(e);
    if (!isUnlocked(state,e.x,e.y) || !isUnlocked(state,e.x+w-1,e.y+h-1)) return false;
    const serial = /^eq-(\d+)$/.exec(e.id);
    if (serial && Number(serial[1]) >= state.nextId) return false;
    ids.add(e.id);
  }
  return true;
}

function decodeSave(raw, slot) {
  const state = JSON.parse(raw);
  if (!state || ![1, 2, 3, SAVE_VERSION].includes(state.schema)) return null;
  // Only pre-mode files can enter legacy migration, and only in a management slot.
  if (state.schema < SAVE_VERSION && (slot.mode !== 'management' ||
      Object.hasOwn(state, 'mode') || Object.hasOwn(state, 'creatorSettings'))) return null;
  if (state.schema === 1) {
    // Every v0.1.1 hall used the entire gallery. Preserve its layout, fish, visitors and accounts.
    state.schema = 2;
    state.landLevel = ORIGINAL_LAND.length - 1;
    state.mapKind = 'legacy';
  }
  if (state.schema === 2) {
    state.schema = 3;
    state.setupStage = 'ready';
    state.aquariumName = state.mapKind === 'sample' ? '潮音水族館' : 'わたしの水族館';
    state.noStaffAcknowledged = false;
    state.debt ??= 0;
    state.hasOpened = !!(state.monthAdmissions || state.visitors?.length || state.revenue ||
      state.nextVisitorId > 1 || state.monthlyReport?.visitors || state.monthlyReport?.revenue);
    for (const e of [...state.items, ...state.stock]) e.purchasePrice ??= V2_PURCHASE_PRICES[e.type] ?? CATALOG[e.type].price;
    // Older doors had no facing rule. Keep their visuals and choose the working
    // interior approach from their installation boundary until explicitly edited.
    const grid = makeGrid(state, state.items);
    for (const e of state.items.filter(e => e.type === 'door')) {
      if (validDoor(state, e, grid)) continue;
      const level = ORIGINAL_LAND.slice(0, state.landLevel + 1).find(l => e.x < l.w && e.y < l.h &&
        (e.x === 0 || e.y === 0 || e.x === l.w - 1 || e.y === l.h - 1));
      if (!level) continue;
      const turn = INWARD.findIndex(([dx, dy], i) => {
        const ox = e.x - dx, oy = e.y - dy;
        return (ox < 0 || oy < 0 || ox >= level.w || oy >= level.h) &&
          validDoor(state, { ...e, legacyInward: i }, grid);
      });
      if (turn >= 0) e.legacyInward = turn;
    }
  }
  if (state.schema === 3) {
    state.schema = SAVE_VERSION;
    state.mode = 'management';
  }
  if (!validSave(state, slot)) return null;
  for (const item of [...state.items, ...state.stock]) {
    if (item.type === 'door') item.doorStyle = normalizeDoorStyle(item.doorStyle);
  }
  return bindMode(state, state.mode);
}

export function saveGame(state, storage, key = SAVE_KEY, expectedMode) {
  try {
    const slot = saveSlot(key);
    if (!slot || (expectedMode !== undefined && slot.mode !== expectedMode) || !validSave(state, slot)) return false;
    const destination = storage || globalThis.localStorage;
    // A rejected load must never let the next autosave replace the original file.
    const existing = destination.getItem(key);
    if (existing != null && !decodeSave(existing, slot)) return false;
    destination.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(storage, key = SAVE_KEY, expectedMode) {
  try {
    const slot = saveSlot(key);
    if (!slot || (expectedMode !== undefined && slot.mode !== expectedMode)) return null;
    const raw = (storage || globalThis.localStorage).getItem(key);
    return raw ? decodeSave(raw, slot) : null;
  } catch {
    return null;
  }
}
