import { petFixture, validHarbor } from './harbor-rules.js';
import { SPECIES } from './species-catalog.js';
import { acceptsFinish } from './finishes.js';
// The floor, placement geometry, solid cells, visitor access points and drawing height
// are independent. All cameras and visitors use these world coordinates.
import { EQUIPMENT, BUILD_TYPES, V2_PURCHASE_PRICES, INITIAL_CAPITAL, normalizeDoorStyle } from './economy.js';

import { isJoint, jointAvailable } from './joint-tanks.js';
import { isCreator, supportsService, bindMode, CREATOR_DEFAULTS, validCreatorSettings, MAX_VISITORS } from './modes.js';
import { isEdgeType, isEdgeWall, isPartitionDoor, besideWall, wallLine, edgeKey, WALL_HALF_THICKNESS } from './edge-walls.js';
import { mixedJointItems, validAnimalCareState } from './animal-care.js';
import { initializeCollection } from './species-collection.js';
import { animalsAt, ensureAnimalRecords, measureCollection, relocateAnimals, RESERVE_LOCATION, validAnimalRecords } from './animal-records.js';
import { tankContents, transferFish } from './joint-livestock.js';
import { storageCapacity, validShopLines, PRODUCTS, MAX_COMMERCE_PRICE, MAX_VISITOR_PURCHASES } from './commerce.js';
import { endDirectorShift, maintainDirectorShift, restoreDirectorClock, validDirectorService } from './director-service.js';
import { validKitchenItem } from './kitchen.js';
import { validFeedSupplies } from './care-supplies.js';
import { validCommercialLedger } from './commercial-ledger.js';
import { initializeStatusHistory, validStatusHistory } from './status-data.js';
import { initializeVenueGrowth, validVenueGrowth } from './venue-growth.js';
import { validPublicity } from './publicity.js';
import { validVenueRanking, validVenueHonors } from './venue-ranking.js';
import { initializeStaffPeople, validStaffPeople } from './staff-people.js';
import { validStaffConditions } from './staff-conditions.js';
import { validStaffRelations } from './staff-relations.js';
import { restoreRosterSettings } from './staff-assignments.js';
import { staffStation, stationPose } from './staff-stations.js';

export const W = 16;
export const H = 12;
export const SAVE_KEY = 'shuu-aquarium-game:prototype:1';
const SAVE_VERSION = 4;
export const AQUARIUM_NAME_LIMIT = 24;
export const STARTING_CAPITAL = INITIAL_CAPITAL;

const CENTERED_LAND = [{ w: 13, h: 9 }, { w: 15, h: 11 }, { w: 17, h: 13 }];
const FINE_LAND = [{ w: 12, h: 9 }, { w: 14, h: 10 }, { w: W, h: H }];
const ORIGINAL_LAND = [{ w: 8, h: 6 }, { w: 12, h: 9 }, { w: W, h: H }];
const LAND_PRICES = [0, 60000, 120000];

// A saved boundary can contain an entrance. Keep old parcels and their expansion
// sequence in their original coordinates, including saves made before this flag.
function landStages(state) {
  if (state.landPlan === 'centered') return CENTERED_LAND;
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

export { SPECIES };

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

export function isSmallFixture(type) { return CATALOG[type]?.subcell === true; }

export function cells(item, kind = 'occupy') {
  const def = CATALOG[item.type];
  if (!def) return [];
  if (isEdgeWall(item)) {
    if (kind === 'walk') return [];
    if (kind === 'use') return def.capacity ? besideWall(item) : [];
    return [{x:item.x, y:item.y}];
  }
  const points = kind === 'walk' ? def.solid : kind === 'use' ? def.use : def.occupy;
  if (item.subcell === true && isSmallFixture(item.type)) return points.length ? [{x:item.x,y:item.y}] : [];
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
  if (item.subcell === true && isSmallFixture(item.type)) return { w: .5, h: .5 };
  const def = CATALOG[item.type];
  return (quarterTurn(item.rot || 0) % 2) ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

export function isUnlocked(state, x, y) {
  const land = landStages(state)[state.landLevel];
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x < land.w && y < land.h;
}
function edge(state, x, y) {
  const { w, h } = landStages(state)[state.landLevel];
  return x === 0 || y === 0 || x === w - 1 || y === h - 1;
}
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const navCache = new WeakMap();

// Static solids are half-cell squares. The director and the routing graph both
// query this same mask with the same foot clearance, including at the plot edge.
const FOOT_RADIUS = .14;
function wallBetween(grid, x, y, dx, dy) {
  if (dx) return grid.vertical[y * (grid.w + 1) + x + (dx > 0 ? 1 : 0)];
  return grid.horizontal[(y + (dy > 0 ? 1 : 0)) * grid.w + x];
}
function touchesWall(grid, x, y) {
  const clearance = FOOT_RADIUS + WALL_HALF_THICKNESS;
  const vertical = Math.round(x), horizontal = Math.round(y);
  if (Math.abs(x - vertical) < clearance) {
    for (let row = Math.floor(y - FOOT_RADIUS); row <= Math.floor(y + FOOT_RADIUS); row++) {
      if (grid.vertical[row * (grid.w + 1) + vertical]) return true;
    }
  }
  if (Math.abs(y - horizontal) < clearance) {
    for (let col = Math.floor(x - FOOT_RADIUS); col <= Math.floor(x + FOOT_RADIUS); col++) {
      if (grid.horizontal[horizontal * grid.w + col]) return true;
    }
  }
  return false;
}
function fits(grid, x, y) {
  const left = Math.floor(2 * (x - FOOT_RADIUS)), right = Math.floor(2 * (x + FOOT_RADIUS));
  const top = Math.floor(2 * (y - FOOT_RADIUS)), bottom = Math.floor(2 * (y + FOOT_RADIUS));
  if (left < 0 || top < 0 || right >= grid.w * 2 || bottom >= grid.h * 2) return false;
  const topRow = top * grid.w * 2, bottomRow = bottom * grid.w * 2;
  return !touchesWall(grid, x, y) && !grid.solid[topRow + left] && !grid.solid[topRow + right] &&
    !grid.solid[bottomRow + left] && !grid.solid[bottomRow + right];
}

function makeGrid(state, items, staff = false) {
  const { w, h } = landBounds(state);
  // Full-size fixtures only need tile centres. Quarter-step navigation also
  // includes doorway centres and all four subcell centres on a mixed-size map.
  const scale = items.some(e => e.subcell === true) ? 4 : 1;
  const grid = {
    w, h, scale, cols: w * scale, rows: h * scale,
    vertical: new Uint8Array((w + 1) * h), horizontal: new Uint8Array(w * (h + 1)),
    solid: new Uint8Array(w * h * 4), blocked: new Uint8Array(w * h * scale * scale)
  };
  for (const item of items) {
    if (isEdgeWall(item)) {
      // Interior doors occupy a wall edge without occupying either tile.
      // The staff-only threshold is a wall in the public graph alone.
      if (item.type === 'partitionDoor' || (staff && item.type === 'staffDoor')) continue;
      const {x, y, vertical} = wallLine(item);
      if (vertical) grid.vertical[y * (w + 1) + x] = 1;
      else grid.horizontal[y * w + x] = 1;
      continue;
    }
    const size = item.subcell === true ? 1 : 2;
    for (const { x, y } of cells(item, 'walk')) {
      for (let row = 2 * y; row < 2 * y + size; row++) {
        const start = row * w * 2 + x * 2;
        grid.solid.fill(1, start, start + size);
      }
    }
  }
  for (let i = 0; i < grid.blocked.length; i++) {
    const { x, y } = nodePosition(grid, i);
    if (!fits(grid, x, y)) grid.blocked[i] = 1;
  }
  return grid;
}
function gridOf(state, staff = false) {
  let cached = navCache.get(state);
  if (!cached || cached.version !== state.layoutVersion || cached.items !== state.items) {
    cached = { grid: makeGrid(state, state.items), version: state.layoutVersion, items: state.items };
    navCache.set(state, cached);
  }
  if (!staff) return cached.grid;
  // Ordinary halls keep one shared grid, including all existing saves.
  return cached.staff ??= state.items.some(e => e.type === 'staffDoor')
    ? makeGrid(state, state.items, true) : cached.grid;
}
function nodeIndex(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.w || y >= grid.h) return -1;
  const nx = grid.scale === 1 ? Math.floor(x) : Math.round(x * grid.scale);
  const ny = grid.scale === 1 ? Math.floor(y) : Math.round(y * grid.scale);
  if (nx >= grid.cols || ny >= grid.rows) return -1;
  return ny * grid.cols + nx;
}
function tileNode(grid, p) { return nodeIndex(grid, p.x + .5, p.y + .5); }
function clearPoint(grid, p) {
  const id = tileNode(grid, p);
  return id >= 0 && !grid.blocked[id];
}
export function walkable(state, x, y) { return clearPoint(gridOf(state), {x, y}); }
export function directorFits(state, x, y) { return fits(gridOf(state, true), x, y); }

// Interaction points and saved routes use world position minus (.5,.5).
// Prefer the tile centre. If a small fixture occupies a corner, its neighbours
// can still stand in the free part of the tile to see a tank or visit the desk.
function interactionPoints(grid, item) {
  const result = [];
  const size = rotatedSize(item);
  for (const {x, y} of cells(item, 'use')) {
    // A visitor on the other side of a partition cannot use a counter or see a tank through it.
    if (!isEdgeWall(item)) {
      const dx = x < item.x ? 1 : x >= item.x + size.w ? -1 : 0;
      const dy = y < item.y ? 1 : y >= item.y + size.h ? -1 : 0;
      if (x < 0 || y < 0 || x >= grid.w || y >= grid.h || ((dx || dy) && wallBetween(grid, x, y, dx, dy))) continue;
    }
    if (clearPoint(grid, {x, y})) {
      result.push({x, y});
    } else if (grid.scale > 1) {
      for (const dx of [-.25, .25]) for (const dy of [-.25, .25]) {
        const point = {x: x + dx, y: y + dy};
        if (clearPoint(grid, point)) result.push(point);
      }
    }
  }
  return result;
}
export const isStaffFacility = type => type === 'careStation' || type === 'nursery';
export function usePositions(state, item) {
  return isStaffFacility(item.type) ? [] : interactionPoints(gridOf(state), item);
}
export function staffUsePositions(state, item) { return interactionPoints(gridOf(state, true), item); }

const INWARD = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const isGate = item => item?.type === 'door' || item?.type === 'exit';
function clearThreshold(grid, item) {
  // Check the same strip on both sides. Two staggered half-tile obstacles
  // can't provide a passage merely by leaving a different half free each.
  const {x,y,vertical} = wallLine(item);
  return [.5,.25,.75].some(along => [-.25,0,.25].every(across =>
    vertical ? fits(grid,x+across,y+along) : fits(grid,x+along,y+across)));
}
function doorApproaches(grid, gate, dx, dy) {
  if (wallBetween(grid, gate.x, gate.y, dx, dy)) return [];
  const center = {x: gate.x + dx, y: gate.y + dy};
  if (clearPoint(grid, center)) return [center];
  if (grid.scale === 1) return [];
  // Only the two near quarters open onto the threshold. A clear far corner
  // behind a solid strip cannot count as a working doorway.
  return [-.25, .25].map(side => ({
    x: gate.x + .75 * dx + side * dy, y: gate.y + .75 * dy - side * dx
  })).filter(point => clearPoint(grid, point));
}
function validDoor(state, item, grid) {
  const [dx, dy] = INWARD[item.legacyInward ?? quarterTurn(item.rot || 0)];
  const [inner] = doorApproaches(grid, item, dx, dy);
  if (!inner) return null;
  const x = item.x - dx, y = item.y - dy;
  if (!isUnlocked(state, x, y)) return wallBetween(grid, item.x, item.y, -dx, -dy) ? null : inner;
  if (edge(state, item.x, item.y)) {
    // An expanded corner may still border the street on the other axis.
    const wasOutside = landStages(state).slice(0,state.landLevel).some(({w,h}) =>
      item.x < w && item.y < h && (x >= w || y >= h));
    if (!wasOutside) return null;
  }
  // An old gate may sit inside an expanded lot. Its street-side approach must
  // connect to the new property line without crossing the gate from the inside.
  const outer = doorApproaches(grid, item, -dx, -dy);
  if (!outer.length) return null;
  const exteriorGrid = { ...grid, blocked: grid.blocked.slice() };
  for (let i = 0; i < grid.blocked.length; i++) {
    const p = nodePosition(grid, i);
    if (Math.floor(p.x) === item.x && Math.floor(p.y) === item.y) exteriorGrid.blocked[i] = 1;
  }
  for (const point of outer) {
    const exterior = search(exteriorGrid, tileNode(grid, point));
    for (let i = 0; i < exterior.length; i++) {
      if (exterior[i] === -1) continue;
      const p = nodePosition(grid, i);
      const bx = Math.floor(p.x), by = Math.floor(p.y);
      if (edge(state, bx, by) && DIRECTIONS.some(([ox, oy]) =>
        !isUnlocked(state, bx + ox, by + oy) && !wallBetween(grid, bx, by, ox, oy))) return inner;
    }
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
    const area = search(grid, tileNode(grid,inner));
    for (const counter of counters) {
      const deskPoint = interactionPoints(grid, counter).find(p => area[tileNode(grid, p)] >= 0);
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
// Exit-only gates never supply an arrival point or satisfy opening readiness.
export function exitAccess(state) {
  openingAccess(state);
  const cached = accessCache.get(state);
  return cached.exits ??= state.items.filter(e => e.type === 'exit').flatMap(gate => {
    const inside = validDoor(state, gate, gridOf(state));
    return inside ? [{door:{x:gate.x,y:gate.y},inside}] : [];
  });
}
function search(grid, start, goal = -1) {
  const previous = new Int16Array(grid.blocked.length).fill(-1);
  if (start < 0 || grid.blocked[start]) return previous;
  const queue = new Int16Array(previous.length);
  queue[0] = start;
  previous[start] = start;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const current = queue[head];
    if (current === goal) break;
    const cx = current % grid.cols, cy = Math.floor(current / grid.cols);
    for (const [dx, dy] of DIRECTIONS) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) continue;
      const next = y * grid.cols + x;
      if (grid.blocked[next] || previous[next] !== -1) continue;
      // On the finer graph the nodes on the wall itself are already blocked by fits().
      if (grid.scale === 1 && wallBetween(grid, cx, cy, dx, dy)) continue;
      previous[next] = current;
      queue[tail++] = next;
    }
  }
  return previous;
}
function nodePosition(grid, id) {
  const offset = grid.scale === 1 ? .5 : 0;
  return {x: (id % grid.cols) / grid.scale + offset, y: Math.floor(id / grid.cols) / grid.scale + offset};
}
function routeNodes(grid, start, goal) {
  if (start < 0 || goal < 0 || grid.blocked[start] || grid.blocked[goal]) return null;
  const previous = search(grid, start, goal);
  if (previous[goal] === -1) return null;
  const path = [];
  for (let id = goal; id !== start; id = previous[id]) {
    const {x, y} = nodePosition(grid, id);
    path.push({x: x - .5, y: y - .5});
  }
  return path.reverse();
}
export function pathTo(state, from, to) {
  if (!from || !to) return [];
  const grid = gridOf(state);
  const start = tileNode(grid, {x: Math.floor(from.x), y: Math.floor(from.y)});
  return routeNodes(grid, start, tileNode(grid, to)) || [];
}

// A layout edit can find a guest halfway between old route nodes. Snap toward
// the nearest clear node; the same half cell's centre is a safe fallback.
function footNode(grid, foot) {
  const nearest = nodeIndex(grid, foot.x, foot.y);
  if (nearest >= 0 && !grid.blocked[nearest]) return nearest;
  if (grid.scale === 1) return -1;
  const x = (Math.floor(foot.x * 2) + .5) / 2, y = (Math.floor(foot.y * 2) + .5) / 2;
  const center = nodeIndex(grid, x, y);
  return center >= 0 && !grid.blocked[center] ? center : -1;
}
function routeFromFoot(grid, foot, destination) {
  const start = footNode(grid, foot);
  const path = routeNodes(grid, start, tileNode(grid, destination));
  if (!path) return null;
  const p = nodePosition(grid, start);
  if (Math.abs(foot.x - p.x) + Math.abs(foot.y - p.y) > 1e-8) path.unshift({x: p.x - .5, y: p.y - .5});
  return path;
}
export function visitorRoute(state, foot, destination) {
  return routeFromFoot(gridOf(state), foot, destination);
}
export function staffRoute(state, foot, destination) {
  return routeFromFoot(gridOf(state, true), foot, destination);
}

// One flood fill answers all viewing-point and counter queries for this entrance.
export function visitorReachability(state, foot) {
  const grid = gridOf(state), reachable = search(grid, footNode(grid, foot));
  return destination => reachable[tileNode(grid, destination)] >= 0;
}

export function defaultItem(id, type, x, y, rot = 0, doorStyle) {
  const base = { id, type, x, y, rot, level: 1, durability: 100, purchasePrice: CATALOG[type].price, fish: [] };
  if (isGate(base)) base.doorStyle = normalizeDoorStyle(doorStyle);
  if (isEdgeType(type)) base.edge = true;
  if (CATALOG[type].capacity) {
    base.quality = 96;
    base.water = CATALOG[type].water;
  }
  return base;
}

const difficulties = ['normal', 'strict'];

function bindDifficulty(state, difficulty) {
  if (!difficulties.includes(difficulty)) throw new TypeError('Unknown management difficulty');
  Object.defineProperty(state, 'difficulty', { value: difficulty, enumerable: true, writable: false, configurable: false });
}

function initialAdvisor(joined, choicePending = false) {
  return { joined, adviceEnabled: joined, choicePending };
}

function validAdvisor(advisor) {
  return !!advisor && ['joined', 'choicePending', 'adviceEnabled'].every(key => typeof advisor[key] === 'boolean') &&
    (!advisor.adviceEnabled || advisor.joined) && !(advisor.joined && advisor.choicePending);
}

export function createGame(mode = 'management', { difficulty = 'normal', advisorEnabled = true } = {}) {
  const state = {
    schema: SAVE_VERSION, mapKind: 'player', landPlan: 'centered', landLevel: 0,
    setupStage: 'name', aquariumName: '', hasOpened: false, noStaffAcknowledged: false,
    cash: 0, debt: 0, profit: 0, revenue: 0, expenses: 0, minute: 9 * 60, speed: 0,
    items: [], stock: [], reserve: [], visitors: [],
    staff: [],
    nextId: 1, layoutVersion: 0, player: { x: 4.5, y: 3.5, angle: -2.0 }
  };
  if (mode === 'creator') {
    state.creatorSettings = { ...CREATOR_DEFAULTS };
  } else {
    if (typeof advisorEnabled !== 'boolean') throw new TypeError('Invalid advisor selection');
    bindDifficulty(state, difficulty);
    state.advisor = initialAdvisor(advisorEnabled);
  }
  bindMode(state, mode);
  initializeCollection(state, true);
  initializeStaffPeople(state,true);
  initializeStatusHistory(state, true);
  initializeVenueGrowth(state, true);
  return state;
}

export function nameAquarium(state, input) {
  if (state.setupStage !== 'name') return '水族館の名称と資本金は設定済みだよ。';
  const name = typeof input === 'string' ? input.trim() : '';
  if (!name || name.length > AQUARIUM_NAME_LIMIT || /[\u0000-\u001f\u007f]/.test(name)) {
    return '水族館の名前を1〜' + AQUARIUM_NAME_LIMIT + '文字で入力してね。';
  }
  state.aquariumName = name;
  state.cash = isCreator(state) ? 0 : STARTING_CAPITAL;
  initializeStatusHistory(state, true);
  initializeVenueGrowth(state, true);
  state.setupStage = 'entrance';
  return '';
}

export function createSampleGame() {
  const state = createGame();
  state.mapKind = 'sample';
  // The demonstration hall is one reproducible scenario, including its recruitment rounds.
  state.recruitment.seed = 0x53484f41;
  state.landPlan = 'original';
  state.aquariumName = '潮音水族館';
  state.setupStage = 'ready';
  state.hasOpened = true;
  state.cash = 325000;
  initializeStatusHistory(state, true);
  initializeVenueGrowth(state, true);
  state.reserve = ['tetra', 'clown', 'tang', 'jelly'];
  state.speed = 1;
  state.staff = [{ id: 's-1', name: 'ミナ', role: '飼育員' }, { id: 's-2', name: 'アオ', role: '受付係' }];
  initializeStaffPeople(state);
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
  // Decorate only a freshly created sample. Players' saved designs are never reset.
  for(const e of state.items){
    if(e.type==='plant')e.finish=e.x===5?'bloom':e.x===9?'palm':'coral';
    if(e.type==='lamp')e.finish=e.x===10?'beacon':'medusa';
    if(e.type==='floor')e.finish=e.x===8?'floorCompass':'floorWave';
  }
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
function isWallInsert(draft, source) {
  return (source?.type ?? draft.type) === 'wallTank' &&
    (draft.kind === 'new' || (draft.kind === 'stock' && source?.insertOnly === true));
}
export function buildCost(state, draft) {
  if (!draft || isCreator(state)) return { cost: 0, upkeep: 0 };
  const item = sourceOf(state, draft);
  const def = CATALOG[item ? item.type : draft.type];
  if (!def) return { cost: 0, upkeep: 0 };
  if (isWallInsert(draft, item)) {
    const wall = CATALOG.wallTile;
    return { cost: draft.kind === 'new' ? def.price - wall.price : 0, upkeep: def.upkeep - wall.upkeep };
  }
  switch (draft.kind) {
    case 'detach': return { cost: def.remove - CATALOG.wallTile.remove, upkeep: CATALOG.wallTile.upkeep - def.upkeep };
    case 'new': return { cost: def.price, upkeep: def.upkeep };
    case 'stock': return { cost: 0, upkeep: def.upkeep };
    case 'remove': return { cost: def.remove, upkeep: -def.upkeep };
    default: return { cost: 0, upkeep: 0 };
  }
}

function isWall(type) { return isEdgeType(type) || type === 'wall'; }
function wallSupports(wall) { return isEdgeWall(wall) ? besideWall(wall) : cells(wall); }
function wallHasFloor(wall, items) {
  const support = wallSupports(wall);
  const hasFloor = point => items.some(e => CATALOG[e.type].layer === 'floor' && e.x === point.x && e.y === point.y);
  return isEdgeWall(wall) ? support.some(hasFloor) : support.every(hasFloor);
}
function cutsFixture(wall, fixture) {
  // Neighbouring fixtures can abut a wall. A multi-tile fixture cannot straddle it.
  if (CATALOG[fixture.type].layer === 'floor') return false;
  const {x, y, vertical} = wallLine(wall), size = rotatedSize(fixture);
  return vertical
    ? fixture.x < x && x < fixture.x + size.w && y < fixture.y + size.h && fixture.y < y + 1
    : fixture.y < y && y < fixture.y + size.h && x < fixture.x + size.w && fixture.x < x + 1;
}
function gridAligned(x, compact) {
  return Number.isFinite(x) && Number.isInteger(x * (compact ? 2 : 1));
}

function candidate(state, draft) {
  const src = sourceOf(state, draft);
  if (draft.kind !== 'new' && !src) return { error: '対象の設備が見つからないよ。' };
  const type = src ? src.type : draft.type;
  if (petFixture(type) && (isCreator(state) || !state.harbor)) return { error:'サムの訪問販売から迎えてね。' };
  if (draft.kind === 'new' && !BUILD_TYPES.includes(type)) return { error: 'この設備は購入できないよ。' };
  if (!Object.hasOwn(CATALOG, type)) return { error: '設備を選んでね。' };
  let items = state.items;
  if (draft.kind === 'move' || draft.kind === 'remove') items = items.filter(e => e.id !== src.id);
  const movingFloor = src && CATALOG[type].layer === 'floor' && (draft.kind === 'move' || draft.kind === 'remove');
  if (movingFloor) {
    const remaining = draft.kind === 'move' ? [...items, {...src, x:draft.x, y:draft.y}] : items;
    if (items.some(e => isWall(e.type) && wallSupports(e).some(p => p.x === src.x && p.y === src.y) && !wallHasFloor(e, remaining))) {
      return { error: '先にこの床で支えている壁を移設するか撤去してね。' };
    }
  }
  if (draft.kind === 'remove') return { items, src, item: null };
  if (draft.kind === 'detach') {
    if (type !== 'wallTank' || !isEdgeWall(src)) return { error: '壁に取り付けた水槽を選んでね。' };
    const wall = defaultItem(src.id, 'wallTile', src.x, src.y, src.rot);
    const assemblyPrice = src.purchasePrice ?? (isCreator(state) ? 0 : CATALOG.wallTank.price);
    const base = src.wallBase || { level: 1, durability: src.durability,
      purchasePrice: Math.min(assemblyPrice, CATALOG.wallTile.price) };
    Object.assign(wall, base, { edge: true });
    return { items: items.map(e => e === src ? wall : e), src, item: wall };
  }
  if (draft.kind === 'new' && isJoint(type) && !jointAvailable(state)) {
    return { error: '入場ドアを設置してからジョイント水槽を建築してね。' };
  }
  const compact = src ? src.subcell === true : isSmallFixture(type);
  if (!gridAligned(draft.x, compact) || !gridAligned(draft.y, compact) || !Number.isInteger(draft.rot ?? 0)) {
    return { error: '置きたいマスを選んでね。' };
  }
  const item = src ? { ...src, x: draft.x, y: draft.y, rot: quarterTurn(draft.rot ?? src.rot) }
    : defaultItem('eq-' + state.nextId, type, draft.x, draft.y, quarterTurn(draft.rot || 0), draft.doorStyle);
  if (isEdgeType(type)) item.edge = true;
  if (!src && draft.finish) {
    if (!acceptsFinish(item,draft.finish)) return { error: 'この設備には使えないデザインだよ。' };
    item.finish=draft.finish;
  }
  if (compact) item.subcell = true;
  if (!src && isCreator(state)) item.purchasePrice = 0;
  if (isGate(item)) delete item.legacyInward;
  if (isWallInsert(draft, src)) {
    const mount = items.find(e => e.type === 'wallTile' && isEdgeWall(e) && edgeKey(e) === edgeKey(item));
    if (!mount) return { error: '先に館内の壁を建てて、水槽を取り付ける壁をタップしてね。' };
    const wallPrice = mount.purchasePrice ?? (isCreator(state) ? 0 : CATALOG.wallTile.price);
    const insertPrice = src ? src.purchasePrice : buildCost(state, draft).cost;
    Object.assign(item, { id: mount.id, x: mount.x, y: mount.y, rot: mount.rot,
      purchasePrice: wallPrice + insertPrice,
      wallBase: { level: mount.level, durability: mount.durability, purchasePrice: wallPrice,
        ...(mount.facade?{facade:true}:{}),
        ...(mount.finish?{finish:mount.finish}:{}) } });
    delete item.insertOnly;
    return { items: [...items.filter(e => e !== mount), item], src, item, mount };
  }
  const footprint = cells(item);
  if (footprint.some(p => !isUnlocked(state, p.x, p.y))) return { error: '設備全体を開放済みの敷地に収めてね。' };
  const rotatingGate = draft.kind === 'move' && src.x === item.x && src.y === item.y;
  if (isGate(item) && !rotatingGate && !edge(state, item.x, item.y)) {
    return { error: '出入口は開放済みの敷地の外周に置けるよ。' };
  }
  const layer = CATALOG[type].layer || 'fixture';
  if (isWall(type) && !wallHasFloor(item, items)) {
    return { error: '壁を支える床か通路を敷いて、その辺を選んでね。' };
  }
  const size = compact ? .5 : 1;
  const collides = items.some(e => {
    if (isEdgeWall(item)) return isEdgeWall(e) ? edgeKey(e) === edgeKey(item) : cutsFixture(item, e);
    if (isEdgeWall(e)) return cutsFixture(e, item);
    if ((CATALOG[e.type].layer || 'fixture') !== layer) return false;
    const otherSize = e.subcell === true ? .5 : 1;
    return cells(e).some(q => footprint.some(p =>
      p.x < q.x + otherSize && q.x < p.x + size && p.y < q.y + otherSize && q.y < p.y + size));
  });
  if (collides) return { error: layer === 'floor' ? 'このマスにはすでに床か通路が敷いてあるよ。' : 'ほかの設備と重なっているよ。' };
  return { items: [...items, item], item, src };
}

function review(state, draft) {
  if (!draft || !['new', 'move', 'remove', 'detach', 'stock'].includes(draft.kind)) return { error: '操作を選んでね。' };
  if (state.setupStage === 'name') return { error: '最初に水族館の名前を決めてね。' };
  if (state.setupStage === 'entrance' && (draft.kind !== 'new' || draft.type !== 'door')) {
    return { error: '最初に入場ドアを確定してね。' };
  }
  const proposal = candidate(state, draft);
  if (proposal.error) return proposal;
  const { cost } = buildCost(state, draft);
  if (cost > 0 && state.cash < cost) return { error: '確定に必要な資金が足りないよ。' };
  // Check all actors against the same proposed layout without touching live
  // routes, assignments, the current save, or another draft in a batch.
  const next = {...state, items:proposal.items};
  if (state.mapKind!=='sample' && proposal.items.some(item=>petFixture(item.type) &&
    !proposal.items.some(tile=>CATALOG[tile.type].layer==='floor' && tile.x===item.x && tile.y===item.y))) {
    return { error:'シュウの用品は館内の床か通路に置いてね。床を外すときは先に用品を移そう。' };
  }
  const grid = gridOf(next), staffGrid = gridOf(next, true);
  const accessAfter = openingAccess(next);
  const exit = accessAfter.door;
  const time = state.minute % 1440;
  const currentlyTrading = state.hasOpened && !state.bankrupt && time >= 540 && time < 1080 &&
    openingAccess(state).counter;
  if (!exit && (state.visitors.length || currentlyTrading)) {
    return { error: '営業中や来館者の滞在中は、有効な入場ドアを1か所残してね。' };
  }
  if (currentlyTrading && !accessAfter.counter) {
    return { error: '営業中は、入場ドアから歩いて行ける受付を1か所残してね。' };
  }
  if (isGate(proposal.item) && !validDoor(state, proposal.item, grid)) {
    return { error: 'ドアの矢印を敷地の内側に向け、前後に通路を空けてね。' };
  }
  if (state.items.some(e => isGate(e) && validDoor(state, e, gridOf(state)) &&
    proposal.items.includes(e) && !validDoor(state, e, grid))) {
    return { error: '出入口の内側と館外への通路を空けてね。' };
  }
  if (proposal.items.some(e => isPartitionDoor(e.type) && !clearThreshold(staffGrid,e))) {
    return { error: '館内ドアの両側に歩ける通路を空けてね。' };
  }
  // Before opening, the director's foot anchors the accessible construction area.
  const start = exit ? tileNode(grid, exit) : footNode(grid, state.player);
  if (start < 0 || grid.blocked[start]) return { error: '人が立っているマスには置けないよ。' };
  const access = search(grid, start);
  const canReach = p => access[tileNode(grid, p)] >= 0;
  const staffAccess = grid === staffGrid ? access : search(staffGrid, start);
  const first = nodePosition(grid, start);
  const hasPassage = access.some((previous, i) => {
    if (previous < 0) return false;
    const p = nodePosition(grid, i);
    return Math.floor(p.x) !== Math.floor(first.x) || Math.floor(p.y) !== Math.floor(first.y);
  });
  if (!hasPassage) return { error: exit ? '出入口の前に通路を残してね。' : '館長が歩ける通路を残してね。' };
  for (const person of [state.player, ...state.visitors]) {
    if (!person || !isUnlocked(state, person.x, person.y)) continue;
    const actorGrid = person === state.player ? staffGrid : grid;
    const reachable = person === state.player ? staffAccess : access;
    if (!fits(actorGrid, person.x, person.y)) {
      // Historic saves may put a director against a wall. Continue to permit
      // unrelated edits if their original standing spot remains accessible.
      if (person !== state.player) return { error: '人が立っているマスには置けないよ。' };
      if (directorFits(state, person.x, person.y)) return { error: '館長の足元に設備がかかっているよ。少し離れた場所を選んでね。' };
    }
    if (!(reachable[footNode(actorGrid, person)] >= 0)) return { error: '館内の人が出入口へ戻れる通路を残してね。' };
  }
  for (const person of state.staff) {
    const foot = person.work;
    if (!foot || foot.away || !isUnlocked(state, foot.x, foot.y)) continue;
    const onFloor = fits(staffGrid,foot.x,foot.y);
    if (onFloor && staffAccess[footNode(staffGrid,foot)] >= 0) continue;
    // A clerk inside a counter deliberately stands inside its solid footprint.
    // The measured private aisle must still connect to a reachable side door.
    const post = !onFloor && foot.inside && proposal.items.find(e => e.id === foot.inside.id);
    // The 'inside' flag starts on the approach. Exempt only the counter
    // itself, never a new fixture or wall on the clerk's current foot.
    if (post && stationPose(post) === foot.inside.pose && staffStation(next,post) &&
        directorFits({...next,items:proposal.items.filter(e=>e!==post)},foot.x,foot.y)) continue;
    return {error:'職員の足元と出入口へ戻れる通路を空けてね。'};
  }
  for (const equipment of proposal.items) {
    const staffOnly = isStaffFacility(equipment.type);
    const usable = staffOnly ? p => staffAccess[tileNode(staffGrid,p)] >= 0 : canReach;
    if (CATALOG[equipment.type].use.length && !interactionPoints(staffOnly ? staffGrid : grid, equipment).some(usable)) {
      return { error: CATALOG[equipment.type].name + 'まで歩ける通路を残してね。' };
    }
    if (isGate(equipment) && !canReach(equipment)) return { error: '出入口をふさぐ配置にはできないよ。' };
  }
  return {...proposal, plan:next};
}
// The proposed layout has already passed the full geometry review. Keep it
// separate from a purchase so a preview cannot change cash or cancel a shift.
export function previewBuild(state, draft) {
  const {error, plan} = review(state,draft);
  return {error:error || '', plan};
}
export function validateBuild(state, draft) {
  return review(state, draft).error || '';
}
export function commitBuild(state, draft) {
  const type = draft && (sourceOf(state, draft)?.type ?? draft.type);
  const reconnectsWater = isJoint(type) || isEdgeType(type);
  const prior = reconnectsWater ? mixedJointItems(state.items) : state.items;
  let proposal = review(prior === state.items ? state : {...state, items: prior}, draft);
  if (proposal.error) return proposal.error;
  if (state.directorShift && state.directorShift.facilityId === draft.id && (draft.kind === 'move' || draft.kind === 'remove')) {
    // Cancel at the old location. A moved item's preview predates any kitchen waste charged on cancellation.
    endDirectorShift(state);
    if (draft.kind === 'move') proposal = candidate(state, draft);
  }
  const { cost } = buildCost(state, draft);
  if (draft.kind === 'new' && !proposal.mount) state.nextId++;
  if (draft.kind === 'stock') state.stock = state.stock.filter(e => e.id !== draft.id);
  if (draft.kind === 'remove' || draft.kind === 'detach') {
    const removed = proposal.src;
    if (removed.fish.length) {
      relocateAnimals(state, animalsAt(state, removed.id), RESERVE_LOCATION);
      for (const species of removed.fish) state.reserve.push(species);
    }
    for (const person of state.staff) {
      if (person.assignmentId === removed.id) delete person.assignmentId;
      if (person.workCue?.facilityId === removed.id) delete person.workCue;
    }
    const stockItem = { ...removed, fish: [] };
    if (draft.kind === 'detach') {
      stockItem.id = 'eq-' + state.nextId++;
      stockItem.insertOnly = true;
      const assemblyPrice = removed.purchasePrice ?? (isCreator(state) ? 0 : CATALOG.wallTank.price);
      stockItem.purchasePrice = assemblyPrice - proposal.item.purchasePrice;
      delete stockItem.wallBase;
    }
    state.stock.push(stockItem);
    state.expenses += cost;
    state.profit -= cost;
  }
  // Purchase outlays are capital investment, only demolition is a current expense.
  state.cash -= cost;
  state.items = reconnectsWater ? mixedJointItems(proposal.items) : proposal.items;
  if (state.setupStage === 'entrance') {
    state.setupStage = 'ready';
    const [dx, dy] = INWARD[proposal.item.rot];
    state.player = { x: proposal.item.x + .5, y: proposal.item.y + .5, angle: Math.atan2(dy, dx) };
  }
  state.layoutVersion++;
  return '';
}

export function salePrice(item, state) {
  if (isCreator(state) || petFixture(item.type)) return 0;
  const condition = Math.max(0, Math.min(100, item.durability));
  return Math.floor((item.purchasePrice ?? CATALOG[item.type].price) * condition / 200);
}

export function sellStock(state, id) {
  const index = state.stock.findIndex(e => e.id === id);
  if (index < 0) return 'この設備はストックにないよ。';
  const item = state.stock[index];
  if (petFixture(item.type)) return 'シュウの用品はストックから無料で戻せるよ。';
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
  if (petFixture(e.type)) return 'シュウの用品は強化の対象外だよ。';
  if (e.level >= 5) return '試作での最高レベルに到達しているよ。';
  const cost = upgradeCost(e, state);
  if (cost > 0 && state.cash < cost) return '強化資金が足りないよ。';
  state.cash -= cost;
  e.level++;
  return '';
}
export function setTankWater(state, id, water) {
  const tank = state.items.find(item => item.id === id);
  if (!tank || !CATALOG[tank.type].capacity || !['淡水', '海水'].includes(water)) return '水槽と水質を選んでね。';
  if (water === tank.water) return '';
  if (tankContents(state.items, tank, capacityOf).fish.length) return '先にこの展示の生体を予備水槽へ移してね。';
  updateExhibitWater(state, [tank], water);
  return '';
}

function updateExhibitWater(state, members, water) {
  // Re-key the joint route and layout caches when water opens or closes a port.
  const changed = new Set(members.map(tank => tank.id));
  const reconnectsWater = members.some(tank => isJoint(tank.type));
  const prior = reconnectsWater ? mixedJointItems(state.items) : state.items;
  const next = prior.map(item => changed.has(item.id) ? {...item, water} : item);
  state.items = reconnectsWater ? mixedJointItems(next) : next;
  state.layoutVersion++;
}

export function transfer(state, id, species, direction, quantity = 1, requestedWater, individualId) {
  const e = state.items.find(item => item.id === id);
  if (!e || !CATALOG[e.type].capacity) return '展示水槽を選んでね。';
  if (!Object.hasOwn(SPECIES, species)) return '移動する生体を選んでね。';
  if (direction !== 'in' && direction !== 'out') return '移動先を選んでね。';
  if (!Number.isSafeInteger(quantity) || quantity < 1) return '移動する匹数を選んでね。';
  let waterChange;
  if (direction === 'in' && SPECIES[species].water !== e.water) {
    if (requestedWater !== SPECIES[species].water) return '飼育する水質タイプが違うよ。';
    const area = tankContents(state.items, e, capacityOf);
    if (area.fish.length) return '先にこの展示の生体を予備水槽へ移してね。';
    waterChange = area.members;
  }
  // Use this exhibit's own free space before a water change can open new joint ports.
  const error = transferFish(state.items, e, state.reserve, species, direction, quantity, capacityOf, state, individualId);
  if (!error && waterChange) updateExhibitWater(state, waterChange, requestedWater);
  return error;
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

// V0.4.5 and earlier have no trade state. Missing settings use the facility's
// defaults; malformed settings must never refill stock or discard a paid sale.
function validFacilityCommerce(state, item) {
  if (!Object.hasOwn(item, 'commerce')) return true;
  if (!validShopLines(item)) return false;
  if (!supportsService(state) || !Object.hasOwn(PRODUCTS, item.type)) return false;
  const s = item.commerce;
  return s != null && Number.isSafeInteger(s.price) && s.price >= 0 && s.price <= MAX_COMMERCE_PRICE &&
    Number.isSafeInteger(s.stock) && s.stock >= 0 && s.stock <= storageCapacity(item) &&
    typeof s.autoRestock === 'boolean' && typeof s.enabled === 'boolean' &&
    (!Object.hasOwn(s, 'lastDeliveryDay') || (Number.isSafeInteger(s.lastDeliveryDay) && s.lastDeliveryDay >= 0));
}

function validTradeVisit(state, v, validWaypoint) {
  if (Object.hasOwn(v, 'directorDeclined')) {
    const declined = v.directorDeclined;
    if (!supportsService(state) || !Array.isArray(declined) || declined.length > 2 ||
        new Set(declined).size !== declined.length || !declined.every(type => type === 'shop' || type === 'restaurant')) return false;
  }
  if (Object.hasOwn(v, 'directorSelfPay') && (!supportsService(state) || typeof v.directorSelfPay !== 'boolean')) return false;
  const purchases = v.commercePurchases;
  if (Object.hasOwn(v, 'commercePurchases') && (!supportsService(state) || !Array.isArray(purchases) ||
      purchases.length > MAX_VISITOR_PURCHASES || new Set(purchases).size !== purchases.length ||
      !purchases.every(type => typeof type === 'string' && Object.hasOwn(PRODUCTS, type)))) return false;
  if (v.phase !== 'commerce' && v.phase !== 'using') return true;
  // A pending layout update may have removed the destination. The walker
  // resolves that at the next tick without rolling back its purchase history.
  if (!supportsService(state) || typeof v.targetId !== 'string' || !v.targetId || !validWaypoint(v.destination)) return false;
  return v.phase !== 'using' || (!!purchases?.length && Number.isSafeInteger(v.watchUntil) && v.watchUntil >= 0);
}

function validSave(state, slot) {
  if (!state || Object.hasOwn(state, 'blueprints') || Object.hasOwn(state, 'creatorBlueprints')) return false;
  if (state.schema !== SAVE_VERSION || state.mode !== slot.mode ||
      (slot.mapKind && state.mapKind !== slot.mapKind) || !['player', 'sample', 'legacy'].includes(state.mapKind)) return false;
  if (isCreator(state)) {
    if ((state.hasOpened !== undefined && typeof state.hasOpened !== 'boolean') ||
        (state.hasOpened && (state.setupStage !== 'ready' || state.profit !== 0 || state.revenue !== 0 ||
          state.expenses !== 0 || state.monthlyReport !== undefined)) ||
        state.mapKind !== 'player' || !validCreatorSettings(state.creatorSettings) ||
        Object.hasOwn(state, 'difficulty') || Object.hasOwn(state, 'advisor') ||
        state.cash !== 0 || state.debt !== 0) return false;
  } else if (Object.hasOwn(state, 'creatorSettings') || !difficulties.includes(state.difficulty) ||
      !validAdvisor(state.advisor)) return false;
  if (!Number.isInteger(state.landLevel) || !landStages(state)[state.landLevel] ||
      !['name', 'entrance', 'ready'].includes(state.setupStage) || typeof state.aquariumName !== 'string' ||
      !Array.isArray(state.items) || !Array.isArray(state.stock) || !Array.isArray(state.reserve) ||
      !Array.isArray(state.visitors) || state.visitors.length > MAX_VISITORS || !Array.isArray(state.staff) || !state.player ||
      ![state.player.x, state.player.y, state.player.angle, state.cash, state.debt, state.profit,
        state.revenue, state.expenses, state.minute].every(Number.isFinite) ||
      !Number.isSafeInteger(state.nextId) || state.nextId < 1) return false;
  if (state.admissionBookedThrough !== undefined &&
      (isCreator(state) || !Number.isSafeInteger(state.admissionBookedThrough) || state.admissionBookedThrough<0 ||
       state.admissionBookedThrough>state.minute+260)) return false;
  for (const key of ['pendingUpkeep', 'pendingPayroll']) {
    if (Object.hasOwn(state, key) && (!Number.isSafeInteger(state[key]) || state[key] < 0)) return false;
  }
  const pointOnLand = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    isUnlocked(state, Math.floor(p.x), Math.floor(p.y));
  const knownSpecies = id => typeof id === 'string' && Object.hasOwn(SPECIES, id);
  if (!pointOnLand(state.player) || !state.reserve.every(knownSpecies)) return false;
  if (!state.staff.every(member => member && typeof member.id === 'string' &&
      typeof member.role === 'string' && typeof member.name === 'string' &&
      (member.salary == null || Number.isFinite(member.salary)))) return false;
  const validWaypoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    Number.isInteger(p.x * 4) && Number.isInteger(p.y * 4) && isUnlocked(state, p.x + .5, p.y + .5);
  if (!state.visitors.every(v => pointOnLand(v) && Number.isSafeInteger(v.id) &&
      Array.isArray(v.path) && v.path.every(validWaypoint) &&
      Array.isArray(v.viewed) && typeof v.phase === 'string' && validTradeVisit(state, v, validWaypoint))) return false;
  const ids = new Set();
  for (const e of [...state.items, ...state.stock]) {
    if (!e || !Object.hasOwn(CATALOG, e.type) || typeof e.id !== 'string' || !e.id || ids.has(e.id) || !Array.isArray(e.fish) ||
        !e.fish.every(knownSpecies) || (e.subcell !== undefined && (e.subcell !== true || !isSmallFixture(e.type))) ||
        !gridAligned(e.x, e.subcell) || !gridAligned(e.y, e.subcell) ||
        !Number.isInteger(e.rot) || e.rot < 0 || e.rot > 3 || !Number.isInteger(e.level) || e.level < 1 ||
        !Number.isFinite(e.durability) ||
        (e.edge !== undefined && (e.edge !== true || !isEdgeType(e.type))) || !validFacilityCommerce(state, e)) return false;
    if (Object.hasOwn(e, 'kitchenRecords') || Object.hasOwn(e, 'kitchenMenu')) {
      if (!supportsService(state) || e.type !== 'restaurant' || !validKitchenItem(e)) return false;
    }
    const {w, h} = rotatedSize(e), lot = landBounds(state);
    if (e.x < 0 || e.y < 0 || e.x + w > lot.w || e.y + h > lot.h) return false;
    const serial = /^eq-(\d+)$/.exec(e.id);
    if (serial && Number(serial[1]) >= state.nextId) return false;
    ids.add(e.id);
  }
  return validDirectorService(state) && validAnimalRecords(state) && validAnimalCareState(state) && validFeedSupplies(state) && validCommercialLedger(state) && validStatusHistory(state) && validVenueGrowth(state) && validVenueRanking(state) && validVenueHonors(state) && validPublicity(state)
    && validStaffPeople(state) && validStaffConditions(state) && validStaffRelations(state) && validHarbor(state);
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
  // Pre-v0.4 management saves contain neither field. Defer adoption until the
  // player chooses, without unlocking a second difficulty selection on resume.
  if (state.mode === 'management' && !Object.hasOwn(state, 'difficulty') && !Object.hasOwn(state, 'advisor')) {
    state.difficulty = 'normal';
    state.advisor = initialAdvisor(false, state.mapKind !== 'sample');
  }
  if (state.mode === 'creator' && state.creatorSettings && !Object.hasOwn(state.creatorSettings, 'careDeterioration')) {
    state.creatorSettings.careDeterioration = false;
  }
  if (!validSave(state, slot)) return null;
  initializeStatusHistory(state);
  initializeVenueGrowth(state);
  ensureAnimalRecords(state);
  restoreRosterSettings(state);
  initializeStaffPeople(state);
  if (!isCreator(state)) bindDifficulty(state, state.difficulty);
  for (const item of [...state.items, ...state.stock]) {
    if (item.finish !== undefined && !acceptsFinish(item,item.finish)) delete item.finish;
    if (item.wallBase?.finish && !acceptsFinish({type:'wallTile'},item.wallBase.finish)) delete item.wallBase.finish;
    if (isGate(item)) item.doorStyle = normalizeDoorStyle(item.doorStyle);
    if (CATALOG[item.type].capacity) item.water ??= CATALOG[item.type].water;
  }
  restoreDirectorClock(state);
  // Keep a valid finished reception on its screen until the first view can
  // present its scorecard, including older saves with all bookings consumed.
  maintainDirectorShift(state,{finishReception:false});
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
    measureCollection(state);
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
