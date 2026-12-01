// The clock is minutes from 1/1/1, a Monday. All financial entries are in yen.
import { CATALOG, cells, entrance, monthlyUpkeep, pathTo, rotatedSize, walkable } from './model.js';

const MONTH_LENGTHS = [31,28,31,30,31,30,31,31,30,31,30,31];
const DAY = 1440;
const YEAR = 365 * DAY;
const OPEN = 9 * 60;
const CLOSE = 18 * 60;
const MAX_VISITORS = 18;
const EPSILON = 1e-8;

export function dateMinute(year, month, day) {
  if (![year, month, day].every(Number.isSafeInteger) || year < 1 || month < 1 ||
      month > 12 || day < 1 || day > MONTH_LENGTHS[month - 1]) return NaN;
  let days = (year - 1) * 365 + day - 1;
  for (let i = 0; i < month - 1; i++) days += MONTH_LENGTHS[i];
  return days * DAY;
}

export function dateParts(value) {
  const n = Math.max(0, Math.floor(value));
  const days = Math.floor(n / DAY);
  let dayOfYear = days % 365;
  let monthIndex = 0;
  while (dayOfYear >= MONTH_LENGTHS[monthIndex]) dayOfYear -= MONTH_LENGTHS[monthIndex++];
  return {
    year: 1 + Math.floor(n / YEAR), month: monthIndex + 1, day: dayOfYear + 1,
    hour: Math.floor((n % DAY) / 60), minute: n % 60, weekday: days % 7
  };
}

const readinessByLayout = new WeakMap();

export function openingReadiness(state) {
  const cached = readinessByLayout.get(state);
  if (cached?.version === state.layoutVersion && cached?.items === state.items) return cached.reason;
  const gate = entrance(state);
  let reason = '';
  if (!gate) {
    reason = '出入口を設置してね。';
  } else {
    const tanks = exhibits(state);
    if (!tanks.length) reason = '展示用の水槽を設置してね。';
    else if (!tanks.some(tank => cells(tank, 'use').some(point =>
      sameCell(point, gate) || pathTo(state, gate, point).length > 0))) {
      reason = '出入口から水槽までの通路を確保してね。';
    }
  }
  readinessByLayout.set(state, { version: state.layoutVersion, items: state.items, reason });
  return reason;
}

export function isOpen(state) {
  const m = state.minute % DAY;
  return !state.bankrupt && m >= OPEN && m < CLOSE && !openingReadiness(state);
}

// The optional future activities share this same clock; their speed factor is provisional.
export function timeRate(mode = 'management') {
  return mode === 'fishing' || mode === 'cooking' ? 2.5 : 5;
}

function initialize(state) {
  state.clockFraction ??= 0;
  state.admission ??= 1200;
  state.monthAdmissions ??= 0;
  state.nextVisitorId ??= 1;
  state.nextIncidentMinute ??= (Math.floor(state.minute / DAY) + 3) * DAY + 14 * 60;
  state.upkeepRemainder ??= 0;
  state.revenue ??= 0;
  state.expenses ??= 0;
  state.profit ??= 0;
  state.visitors ??= [];
}

function foot(v) {
  return { x: Math.floor(v.x), y: Math.floor(v.y) };
}

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

function exhibits(state) {
  return state.items.filter(item => CATALOG[item.type]?.capacity > 0);
}

function route(state, v, destination) {
  const start = foot(v);
  if (!walkable(state, destination.x, destination.y)) return false;
  const steps = pathTo(state, start, destination);
  if (!steps.length && !sameCell(start, destination)) return false;
  // A changed layout may catch a visitor between two cells. First return
  // to the centre of the current cell to avoid cutting a newly blocked corner.
  const offCentre = Math.abs(v.x - start.x - 0.5) + Math.abs(v.y - start.y - 0.5);
  v.path = offCentre > EPSILON ? [start, ...steps] : [...steps];
  v.destination = { x: destination.x, y: destination.y };
  return true;
}

function leave(state, v) {
  v.phase = 'exit';
  v.targetId = null;
  v.emotion = '';
  v.path = [];
  v.destination = null;
  const gate = entrance(state);
  if (gate) route(state, v, gate);
}

function approachExhibit(state, v, tank) {
  const sites = cells(tank, 'use');
  for (let j = 0; j < sites.length; j++) {
    const dest = sites[(v.id + v.views + j) % sites.length];
    if (!route(state, v, dest)) continue;
    v.phase = 'walk';
    v.targetId = tank.id;
    v.emotion = '';
    return true;
  }
  return false;
}

function chooseExhibit(state, v) {
  const tanks = exhibits(state);
  if (!tanks.length) return false;
  const offset = (v.id * 7 + v.views * 3) % tanks.length;
  for (let i = 0; i < tanks.length; i++) {
    const tank = tanks[(offset + i) % tanks.length];
    if (v.viewed.includes(tank.id)) continue;
    if (approachExhibit(state, v, tank)) return true;
  }
  return false;
}

function beginWatching(state, v) {
  const tank = state.items.find(item => item.id === v.targetId);
  if (!tank) {
    if (!chooseExhibit(state, v)) leave(state, v);
    return;
  }
  v.phase = 'watch';
  if (!v.viewed.includes(tank.id)) {
    v.views++;
    v.viewed.push(tank.id);
  }
  v.watchUntil = state.minute + 13 + (v.id * 7 % 18);
  const count = tank.fish?.length ?? 0;
  const neighbours = state.visitors.filter(other => other !== v && other.phase === 'watch' &&
    other.targetId === tank.id && Math.hypot(v.x-other.x, v.y-other.y) < 1.2).length;
  if (!count) {
    v.emotion = '…';
    v.thought = 'この水槽には、これからどんな魚が来るのかな。';
  } else if (neighbours >= 3) {
    v.emotion = '!';
    v.thought = 'ここは人が集まってるね。少し横から見てみよう。';
  } else if (tank.type === 'round') {
    v.emotion = '♥';
    v.thought = '丸いガラスの向こうを、ゆっくり漂ってる！';
  } else if (tank.type === 'large') {
    v.emotion = '♥';
    v.thought = '大水槽を端から端まで泳ぐ姿、ずっと見ていたいな。';
  } else if (count === 1) {
    v.emotion = '♪';
    v.thought = 'あの一匹、さっきから同じ岩のまわりを泳いでるよ。';
  } else {
    v.emotion = '♪';
    v.thought = '魚が向きを変えると、うろこの色まで変わって見える！';
  }
  faceExhibit(v, tank);
}

function faceExhibit(v, tank) {
  const size = rotatedSize(tank);
  const dx = tank.x + size.w / 2 - v.x;
  const dy = tank.y + size.h / 2 - v.y;
  v.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
}

function admit(state) {
  const gate = entrance(state);
  if (!gate || state.visitors.length >= MAX_VISITORS || !walkable(state, gate.x, gate.y)) return null;
  const id = state.nextVisitorId++;
  const v = {
    id, x: gate.x + 0.5, y: gate.y + 0.5, prevX: gate.x + 0.5, prevY: gate.y + 0.5,
    skin: (id * 3) % 8, direction: 'south', phase: 'walk', emotion: '', thought: '',
    gait: id / 17, views: 0, viewed: [], path: [], destination: null,
    targetId: null, watchUntil: 0, layoutVersion: state.layoutVersion ?? 0
  };
  if (!chooseExhibit(state, v)) return null;
  state.visitors.push(v);
  state.cash += state.admission;
  state.revenue += state.admission;
  state.profit += state.admission;
  state.monthAdmissions++;
  return v;
}

export function bootstrapVisitors(state) {
  initialize(state);
  if (state.visitorsBootstrapped) return;
  state.visitorsBootstrapped = true;
  if (!isOpen(state) || state.visitors.length) return;
  for (let n = 0; n < 6; n++) {
    const v = admit(state);
    if (!v) break;
    // Opening tableau: actual reachable positions on the same routes used for new arrivals.
    const steps = v.path.length;
    const travelled = n < 3 ? steps : Math.floor(steps * (n - 2) / 4);
    if (travelled) {
      const dest = v.path[travelled - 1];
      v.prevX = v.x = dest.x + 0.5;
      v.prevY = v.y = dest.y + 0.5;
      v.path.splice(0, travelled);
    }
    if (!v.path.length) beginWatching(state, v);
  }
}

export function syncVisitorRoutes(state) {
  for (const v of state.visitors) {
    if (v.layoutVersion === (state.layoutVersion ?? 0)) continue;
    v.layoutVersion = state.layoutVersion ?? 0;
    if (v.phase === 'exit' || !isOpen(state)) {
      leave(state, v);
      continue;
    }
    const tank = state.items.find(item => item.id === v.targetId);
    const reachable = tank && v.destination && cells(tank, 'use').some(c => sameCell(c, v.destination))
      && route(state, v, v.destination);
    if (reachable) {
      if (v.phase === 'watch') faceExhibit(v, tank);
      continue;
    }
    if (tank && approachExhibit(state, v, tank)) continue;
    if (!chooseExhibit(state, v)) leave(state, v);
  }
}

function stepVisitor(state, v) {
  v.prevX = v.x;
  v.prevY = v.y;
  if (v.phase === 'watch') {
    if (state.minute >= v.watchUntil) {
      if (v.views >= 1 + v.id % 3 || !chooseExhibit(state, v)) leave(state, v);
    }
    return true;
  }
  let distance = 0.15 + (v.id % 5) * 0.014;
  while (v.path.length && distance > EPSILON) {
    const next = v.path[0];
    const dx = next.x + 0.5 - v.x;
    const dy = next.y + 0.5 - v.y;
    const length = Math.hypot(dx, dy);
    const step = Math.min(distance, length);
    if (length > EPSILON) {
      v.x += dx * step / length;
      v.y += dy * step / length;
      v.gait += step;
      v.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
    }
    distance -= step;
    if (length <= step + EPSILON) {
      v.x = next.x + 0.5;
      v.y = next.y + 0.5;
      v.path.shift();
    }
  }
  if (v.path.length) return true;
  if (v.phase === 'exit') return !v.destination || !sameCell(foot(v), v.destination);
  beginWatching(state, v);
  return true;
}

function expense(state, cost) {
  state.cash -= cost;
  state.expenses += cost;
  state.profit -= cost;
}

function closeDoors(state) {
  const days = MONTH_LENGTHS[dateParts(state.minute).month - 1];
  // Carry the numerator so a whole stable month costs exactly the listed amount.
  const numerator = (state.upkeepRemainder ?? 0) + monthlyUpkeep(state);
  const cost = Math.floor(numerator / days);
  state.upkeepRemainder = numerator % days;
  expense(state, cost);
  for (const v of state.visitors) leave(state, v);
}

function closeMonth(state) {
  const last = dateParts(state.minute - 1);
  state.monthlyReport = {
    year: last.year, month: last.month, revenue: state.revenue, expenses: state.expenses,
    profit: state.profit, cash: state.cash, visitors: state.monthAdmissions
  };
  state.revenue = state.expenses = state.profit = state.monthAdmissions = state.upkeepRemainder = 0;
  if (state.cash >= 0) return '';
  state.bankrupt = true;
  return '月末決算後の現金残高が不足し、営業を終了した。保存済みの記録は残るよ。';
}

function inspectEquipment(state) {
  const index = Math.floor(state.minute / DAY);
  state.nextIncidentMinute += (11 + index % 8) * DAY;
  const tanks = exhibits(state);
  const tank = tanks.length ? tanks[index % tanks.length] : null;
  if (!tank && !state.items.some(e => e.type === 'shop' || e.type === 'lamp')) return '';
  const cost = tank ? Math.max(600, Math.round(CATALOG[tank.type].upkeep * 0.12)) : 650;
  const what = tank ? CATALOG[tank.type].name + 'の循環ポンプ' : '館内の配電盤';
  expense(state, cost);
  state.lastEvent = { type: 'inspection', minute: state.minute, cost,
    message: what + 'に異常を検知。緊急点検を完了し、' + cost.toLocaleString('ja-JP') + '円を計上した。' };
  return state.lastEvent.message;
}

function tick(state) {
  const minuteOfDay = state.minute % DAY;
  let report = '';
  if (minuteOfDay === 0 && dateParts(state.minute).day === 1) report = closeMonth(state);
  if (state.bankrupt) return report;
  if (minuteOfDay === CLOSE) closeDoors(state);
  if ((minuteOfDay - OPEN) % 16 === 3 && isOpen(state)) admit(state);
  if (state.visitors.length) {
    syncVisitorRoutes(state);
    state.visitors = state.visitors.filter(v => stepVisitor(state, v));
  }
  if (state.minute >= state.nextIncidentMinute) return inspectEquipment(state);
  return report;
}

export function advance(state, deltaMinutes, { stopOnEvent = false } = {}) {
  initialize(state);
  if (!(deltaMinutes > 0) || !Number.isFinite(deltaMinutes) || state.bankrupt) return { advanced: 0 };
  const start = state.minute + state.clockFraction;
  const amount = state.clockFraction + deltaMinutes;
  const whole = Math.floor(amount + EPSILON);
  const target = state.minute + whole;
  state.clockFraction = Math.max(0, amount - whole);
  let event = '';
  while (state.minute < target) {
    // Jump over unoccupied dark hours. Stop immediately before opening
    // or the next midnight so the normal tick still performs its transition.
    const withinDay = state.minute % DAY;
    if (!state.visitors.length && (withinDay < OPEN || withinDay >= CLOSE)) {
      const nextBoundary = state.minute - withinDay + (withinDay < OPEN ? OPEN : DAY);
      const until = Math.min(target, nextBoundary - 1, state.nextIncidentMinute - 1);
      if (until > state.minute) {
        state.minute = until;
        continue;
      }
    }
    state.minute++;
    const result = tick(state);
    if (!result) continue;
    event = result;
    if (stopOnEvent || state.bankrupt) {
      state.speed = 0;
      state.clockFraction = 0;
      break;
    }
  }
  return { advanced: state.minute + state.clockFraction - start, ...(event ? { event } : {}) };
}
