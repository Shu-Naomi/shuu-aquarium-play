// The clock is minutes from 1/1/1, a Monday. All financial entries are in yen.
import { fairInterest } from './harbor-study.js';
import { maintenanceBasis, nextCharge } from './harbor-rules.js';
import { markAdmission } from './admission-pop.js';
import { CATALOG, exitAccess, openingAccess, landBounds, monthlyUpkeep, visitorRoute, rotatedSize, usePositions, walkable } from './model.js';
import { monthlyPayroll } from './economy.js';
import { STAFF_TERMS, advanceStaffAttendance, forecastStaffPayroll, postStaffPayroll, staffShiftPhase } from './staff-conditions.js';
import { closeStaffRelationsDay } from './staff-relations.js';
import { edgeBounds, isEdgeWall } from './edge-walls.js';
import { jointGroup } from './joint-tanks.js';
import { isCreator, supportsService, MAX_VISITORS } from './modes.js';
import { nextLoanPayment, settleMonthlyLoan } from './operations.js';
import { monthlyCommerce } from './commercial-ledger.js';
import { visitingFromDisplay, PRODUCTS, MAX_VISITOR_PURCHASES, commercialServicePoints, commerceStatus, purchaseAtFacility, serviceCommerceStock } from './commerce.js';
import { cueStaff, facilityStaff, staffAssignments } from './staff-assignments.js';
import { completedTask, finishedGuestService, mealQuality } from './staff-service.js';
import { staffAtPost, stepStaffWork } from './staff-work.js';
import { initializeCare, advanceCare, shiftCareClock, exhibitCareBonus } from './animal-care.js';
import { CARE_BALANCE } from './care-balance.js';
import { careCriticalEvent } from './care-alerts.js';
import { closeFeedMonth } from './care-supplies.js';
import { initializeStatusHistory, closeStatusDay, closeStatusMonth } from './status-data.js';
import { exhibitDraw, arrivalConditions } from './arrival-balance.js';
import { closeGrowthDay, closeGrowthMonth, recordGrowthAdmission, recordGrowthReview, recordGrowthViewing } from './venue-growth.js';
import { recordVenueRanking } from './venue-ranking.js';
import { emptyHallReaction, hearGuest, viewingReaction } from './guest-voices.js';
import { visitorIsChild } from './visitor-age.js';
import { directorAt, queueDirectorGuest, maintainDirectorShift, endDirectorShift, pauseForAlert } from './director-service.js';

const MONTH_LENGTHS = [31,28,31,30,31,30,31,31,30,31,30,31];
const DAY = 1440;
const YEAR = 365 * DAY;
export const OPEN = 9 * 60;
export const CLOSE = 18 * 60;
const FIRST_BOOKING = OPEN + 3;
const LAST_SLOT = CLOSE - 1 - FIRST_BOOKING;
export { MAX_VISITORS };
const REPUTATION = { fullDemandScore: 95, minimumDemand: .75, demandPerPoint: .008 };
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

// Creator edits the clock on the current date. Preserve timers' remaining time so
// jumping to an evening view does not trigger a backlog of inspections or end a visit.
export function setCreatorTime(state, minuteOfDay) {
  if (!isCreator(state)) return 'クリエイターモード専用の設定だよ。';
  if (state.directorShift) return '館長の業務を終えてから時刻を変更してね。';
  if (!Number.isInteger(minuteOfDay) || minuteOfDay < 0 || minuteOfDay >= DAY) return '時刻を確認してね。';
  advanceCare(state);
  const shift = minuteOfDay - state.minute % DAY;
  const wasOpen = state.hasOpened && isOpen(state);
  state.minute += shift;
  shiftCareClock(state, shift);
  state.clockFraction = 0;
  if (state.hasOpened && shift) {
    if (!wasOpen || !isOpen(state)) {
      clearTrialVisitors(state);
      if (isOpen(state)) admit(state, (state.nextVisitorId * 3) % 8);
    } else {
      for (const person of state.staff) {
        if (person.work?.customer) person.work.customer.until += shift;
        if (person.work?.restockUntil != null) person.work.restockUntil += shift;
        if (person.workCue) person.workCue.minute += shift;
      }
    }
  }
  for (const v of state.visitors) {
    if (v.phase === 'watch' || v.phase === 'using') v.watchUntil += shift;
    v.prevX = v.x;
    v.prevY = v.y;
  }
  if (Number.isFinite(state.nextIncidentMinute)) state.nextIncidentMinute += shift;
  return '';
}

export function setCreatorSetting(state, key, value) {
  if (!isCreator(state)) return 'クリエイターモード専用の設定だよ。';
  const settings = state.creatorSettings;
  if (key === 'visitors') {
    if (state.directorShift) return '館長の業務を終えてから人数を変更してね。';
    if (!Number.isInteger(value) || value < 0 || value > MAX_VISITORS) return '来館者数は0～18人で指定してね。';
    settings.visitors = value;
    syncVisitorRoutes(state);
    return '';
  }
  if (key === 'lighting') {
    if (!['normal', 'bright', 'dim'].includes(value)) return '照明の明るさを選んでね。';
    settings.lighting = value;
    return '';
  }
  if (!['incidents', 'complaints', 'pauseBuilding', 'careDeterioration'].includes(key) || typeof value !== 'boolean') {
    return '設定の内容を確認してね。';
  }
  settings[key] = value;
  if (key === 'complaints' && !value) {
    for (const v of state.visitors) {
      if (v.phase === 'watch' && ['!', '…'].includes(v.emotion)) enjoyScenery(v);
    }
  }
  return '';
}

export function openingReadiness(state) {
  const access = openingAccess(state);
  if (!access.door) return '敷地の外から入れる向きにドアを置いて、内側に歩ける空間を空けてね。';
  if (!access.counter) return '入場ドアから受付カウンターの正面まで通れるように配置してね。';
  return '';
}

export function openingChecklist(state) {
  const access = openingAccess(state), tanks = exhibits(state);
  const upkeep = monthlyUpkeep(state), payroll = monthlyPayroll(state);
  return { door: !!access.door, counter: !!access.counter, tanks: tanks.length,
    fish: tanks.reduce((n, tank) => n + tank.fish.length, 0), staff: state.staff.length,
    cash: state.cash, upkeep, payroll, fixed: upkeep + payroll };
}

// Amount payable on the next first of the month if equipment, staff and debt stay as they are.
export function nextSettlement(state) {
  if (isCreator(state)) return null;
  const date = dateParts(state.minute);
  const days = MONTH_LENGTHS[date.month - 1];
  const remaining = days - date.day + (state.minute % DAY < CLOSE ? 1 : 0);
  const accrued = (state.pendingUpkeep ?? 0) + (state.pendingPayroll ?? 0);
  const basis = maintenanceBasis(state, monthlyUpkeep(state), nextCharge(state), remaining);
  const upkeep = (state.pendingUpkeep ?? 0) + Math.floor(((state.upkeepRemainder ?? 0) + basis) / days);
  const payroll = forecastStaffPayroll(state,days,days-date.day,monthlyPayroll(state));
  const loan = nextLoanPayment(state).total;
  return { month: date.month % 12 + 1, accrued, upkeep, payroll, loan, total: upkeep + payroll + loan };
}

// Forecast the difference between two sets of actual month-end invoices.
// Preserve the current month's remainder and any existing support until the
// new one starts. Once a month rolls over, its rounding remainder is gone.
export function maintenanceRelief(state,support) {
  const base=monthlyUpkeep(state),from=nextCharge(state);
  const proposed={...state,harbor:{...state.harbor,support}};
  const current=dateParts(state.minute);
  let saved=0;
  for(let day=from;day<support.end;){
    const date=dateParts(day*DAY);
    const days=MONTH_LENGTHS[date.month-1],count=days-date.day+1;
    const carried=date.year===current.year&&date.month===current.month?state.upkeepRemainder??0:0;
    const normal=carried+maintenanceBasis(state,base,day,count);
    const start=Math.max(day,support.start),n=Math.min(support.end,day+count)-start;
    if(n>0){
      const difference=maintenanceBasis(state,base,start,n)-maintenanceBasis(proposed,base,start,n);
      saved+=Math.floor(normal/days)-Math.floor((normal-difference)/days);
    }
    day+=count;
  }
  return saved;
}

// The photo-mode crowd is positioned for a view, not a queue. A fresh
// rehearsal starts at the gate, with no outstanding customer or delivery.
function clearTrialVisitors(state) {
  state.visitors = [];
  for (const person of state.staff) {
    if (person.work) {
      delete person.work.customer;
      delete person.work.restockUntil;
    }
    delete person.workCue;
  }
}

export function stopCreatorBusiness(state) {
  if (!isCreator(state) || !state.hasOpened) return '試験営業は始まっていないよ。';
  endDirectorShift(state);
  clearTrialVisitors(state);
  delete state.directorRecords;
  for (const item of [...state.items, ...state.stock]) {
    delete item.commerce;
    delete item.kitchenRecords;
    delete item.kitchenMenu;
  }
  state.hasOpened = false;
  syncVisitorRoutes(state);
  return '';
}

export function startBusiness(state, acceptNoStaff = false) {
  if (state.bankrupt) return 'この水族館の経営は終了したよ。';
  if (state.hasOpened) return 'この水族館は開館済みだよ。';
  const reason = openingReadiness(state);
  if (reason) return reason;
  if (isCreator(state)) {
    if (state.setupStage !== 'ready') return '館名と入場ドアを決めてね。';
    initialize(state);
    clearTrialVisitors(state);
    setCreatorTime(state, OPEN);
    state.hasOpened = true;
    state.speed = 1;
    admit(state, (state.nextVisitorId * 3) % 8);
    return '';
  }
  if (!state.staff.length && !state.noStaffAcknowledged) {
    if (!acceptNoStaff) return 'no-staff';
    state.noStaffAcknowledged = true;
  }
  state.hasOpened = true;
  state.speed = 1;
  return '';
}

export function setAdmission(state, adult, child) {
  if (isCreator(state)) return '入場料は経営モードで設定できるよ。';
  if (![adult, child].every(n => Number.isSafeInteger(n) && n >= 0)) {
    return '入場料は0円以上の整数で入力してね。';
  }
  state.admission = adult;
  state.childAdmission = child;
  return '';
}

export function visitorSatisfaction(state) {
  return state.ratedVisits ? Math.round(state.visitScoreTotal / state.ratedVisits) : null;
}

export function isOpen(state) {
  if (isCreator(state) && !state.hasOpened) return !!openingAccess(state).door;
  const m = state.minute % DAY;
  return state.hasOpened && !state.bankrupt && m >= OPEN && m < CLOSE && !openingReadiness(state);
}

// The optional future activities share this same clock; their speed factor is provisional.
export function timeRate(mode = 'management', facilityType) {
  // Keep expiry, cooking and saving on one clock. A 75-minute kitchen ticket lasts 60 real seconds.
  if (mode === 'director' && facilityType === 'restaurant') return 1.25;
  return mode === 'director' || mode === 'fishing' || mode === 'cooking' ? 2.5 : 5;
}

function initialize(state) {
  initializeStatusHistory(state);
  initializeCare(state);
  state.clockFraction ??= 0;
  state.admission ??= 1200;
  state.childAdmission ??= 600;
  state.monthAdmissions ??= 0;
  state.nextVisitorId ??= 1;
  state.nextIncidentMinute ??= (Math.floor(state.minute / DAY) + 3) * DAY + 14 * 60;
  state.upkeepRemainder ??= 0;
  state.payrollRemainder ??= 0;
  state.monthPayroll ??= 0;
  if (!isCreator(state)) {
    // Older saves already paid every completed day. Only new closes accrue an unpaid balance.
    state.pendingUpkeep ??= 0;
    state.pendingPayroll ??= 0;
  }
  state.ratedVisits ??= 0;
  state.visitScoreTotal ??= 0;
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
  if (!destination) return false;
  const path = visitorRoute(state, v, destination);
  if (!path) return false;
  v.path = path;
  v.destination = { x: destination.x, y: destination.y };
  return true;
}

function leave(state, v) {
  v.phase = 'exit';
  v.targetId = null;
  v.emotion = '';
  v.path = [];
  v.destination = null;
  for (const {door,inside} of [...exitAccess(state), openingAccess(state)]) {
    if (!door || !route(state,v,inside)) continue;
    const lastLeg = visitorRoute(state, {x: inside.x + .5, y: inside.y + .5}, door);
    if (!lastLeg) continue;
    v.path.push(...lastLeg);
    v.destination = door;
    return;
  }
  // A migrated, already admitted guest may still need to leave via an old gate.
  for (const gate of state.items.filter(e => e.type === 'door')) if (route(state, v, gate)) break;
}

function approachExhibit(state, v, tank) {
  const sites = usePositions(state, tank);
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
  // Give part of the opening crowd a real destination. Other parties
  // keep browsing, and a blocked route always falls back to the usual tour.
  if (!v.views && v.id%3!==0) {
    const {featureId} = exhibitDraw(state);
    const star = tanks.find(t => t.id===featureId);
    if (star && approachExhibit(state,v,star)) return true;
  }
  const offset = (v.id * 7 + v.views * 3) % tanks.length;
  for (let i = 0; i < tanks.length; i++) {
    const tank = tanks[(offset + i) % tanks.length];
    if (v.viewed.includes(tank.id)) continue;
    if (approachExhibit(state, v, tank)) return true;
  }
  return false;
}

// Stable individual tastes and rolls make a resumed or fast-forwarded visit
// produce the same choices as watching it minute by minute.
const BUSINESS_VISITS = {
  shop: { minutes: 7, thought: name => 'お土産に' + name + 'を買ったよ！' },
  vending: { minutes: 3, thought: name => name + 'でひと休み。' },
  restaurant: { minutes: 21, thought: name => name + '、いただきます！' },
  arcade: { minutes: 14, thought: name => name + 'で遊んでいこう！' }
};
const VISIT_TYPES = Object.keys(BUSINESS_VISITS);

// Each guest still makes a separate purchase. Families and groups share their
// travel time, while opening, lunch and the trip home favour different counters.
export function isServiceRush(state, type) {
  const time = state.minute % DAY;
  if (type === 'counter') return time >= OPEN && time < 11 * 60;
  if (type === 'restaurant') return time >= 11 * 60 + 30 && time < 14 * 60;
  return type === 'shop' && time >= 15 * 60 + 30 && time < CLOSE;
}

function shoppingInterest(state, v, item, status) {
  const typeIndex = VISIT_TYPES.indexOf(item.type);
  const favorite = v.id % VISIT_TYPES.length === typeIndex;
  const others = state.visitors.filter(guest => guest !== v && guest.targetId === item.id &&
    (guest.phase === 'commerce' || guest.phase === 'using')).length;
  const base = status.meal?.basePrice ?? status.product.price;
  const price = status.meal?.price ?? status.settings.price;
  // Repeated chances to shop on a single visit made extreme markups more
  // profitable than a busy shop. Keep discounts and standard prices intact.
  const markup = isCreator(state) ? 0 : Math.max(0, price / base - 1);
  const priceFactor = Math.min(1.6, base / Math.max(1, price)) / (1 + markup * markup);
  const appeal = (favorite ? .93 : .59) * (1 + .12 * (item.level - 1));
  // A real line is part of the director's service. People eating or holding a
  // finished purchase are no longer competitors for an order at this desk.
  const serving = directorAt(state,item);
  const interest = serving ? (favorite ? 1 : .88) * (isServiceRush(state,item.type) ? 1.16 : 1)
    * (1 + .06 * Math.min(3,item.level-1)) : appeal / (1 + .45 * others);
  // A convenient souvenir stop helps a sale, never bypasses the stock,
  // staffing, crowding or price checks, and does not grant extra purchases.
  const convenience = visitingFromDisplay(state,item,v) ? 1.25 : 1;
  const eventFactor = item.type==='shop'?fairInterest(state):1;
  const chance = Math.min(.98, interest * convenience * priceFactor * eventFactor);
  const roll = ((v.id * 43 + typeIndex * 67 + (v.skin ?? 0) * 13 + v.views * 19 +
    (v.commercePurchases?.length ?? 0) * 31) % 101 + .5) / 101;
  return chance - roll;
}

function approachBusiness(state, v, item) {
  const sites = [...commercialServicePoints(state, item)];
  const busy = state.visitors.filter(other => other !== v && other.targetId === item.id && other.destination);
  const positionScore = point => Math.hypot(v.x - point.x - .5, v.y - point.y - .5) +
    100 * busy.filter(guest => sameCell(guest.destination, point)).length;
  sites.sort((a, b) => positionScore(a) - positionScore(b));
  for (const site of sites) {
    if (!route(state, v, site)) continue;
    const fromDisplay = visitingFromDisplay(state,item,v);
    if (fromDisplay) v.displayStop = item.id;
    else delete v.displayStop;
    v.phase = 'commerce';
    v.targetId = item.id;
    v.emotion = '';
    v.thought = fromDisplay ? '水槽のすぐそばに売店がある！ 見ていこう。' :
      CATALOG[item.type].name + 'へ行ってみよう。';
    return true;
  }
  return false;
}

function visitDirectorCounter(state, v) {
  const shift=state.directorShift;
  if (!shift || shift.type==='counter' || v.commercePurchases?.includes(shift.type) ||
      v.directorDeclined?.includes(shift.type) || (v.commercePurchases?.length??0)>=MAX_VISITOR_PURCHASES) return false;
  const item=state.items.find(i=>i.id===shift.facilityId);
  if (!item) return false;
  const waiting=state.visitors.filter(other=>other.phase==='commerce' && other.targetId===item.id).length;
  if (waiting >= (isServiceRush(state,item.type)?6:5)) return false;
  const status=commerceStatus(state,item,v);
  return status.open && shoppingInterest(state,v,item,status)>0 && approachBusiness(state,v,item);
}

function chooseBusiness(state, v) {
  if (!supportsService(state) || (v.commercePurchases?.length ?? 0) >= MAX_VISITOR_PURCHASES) return false;
  const choices = [];
  for (const item of state.items) {
    if (!Object.hasOwn(PRODUCTS, item.type) || v.commercePurchases?.includes(item.type) || v.directorDeclined?.includes(item.type)) continue;
    const status = commerceStatus(state, item, v);
    if (!status.open) continue;
    const interest = shoppingInterest(state, v, item, status);
    if (interest > 0) choices.push({item, interest, distance: Math.hypot(v.x - item.x, v.y - item.y)});
  }
  choices.sort((a, b) => b.interest - a.interest || a.distance - b.distance);
  return choices.some(({item}) => approachBusiness(state, v, item));
}

function resumeExhibits(state, v) {
  if (v.views >= 1 + v.id % 3 || !chooseExhibit(state, v)) leave(state, v);
}

function beginUsing(state, v) {
  const item = state.items.find(entry => entry.id === v.targetId);
  if (item && Object.hasOwn(PRODUCTS, item.type)) {
    const status = commerceStatus(state, item, v);
    if (v.directorDeclined?.includes(item.type)) { resumeExhibits(state,v); return; }
    if (directorAt(state,item)) {
      const pending=state.directorShift.orders.some(order=>order.visitorId===v.id);
      if ((pending || status.open) && queueDirectorGuest(state,item,v)) return;
      if (!status.staff) { resumeExhibits(state,v); return; }
    }
    if (status.open && status.staff && !staffAtPost(status.staff,item)) {
      // An employee en route can serve shortly. If a build has stranded
      // the actual employee on a different island, the guest continues on.
      const w=status.staff.work;
      if (w?.facilityId===item.id && !w.post && w.layout===state.layoutVersion) resumeExhibits(state,v);
      return;
    }
    if (status.open && (status.meal?.accepted || shoppingInterest(state, v, item, status) > 0)) {
      const task=item.type==='restaurant'?'cook':'register';
      if(status.staff && !finishedGuestService(state,status.staff,item,v,task,status.meal))return;
      if(purchaseAtFacility(state,item,v,status.meal)){
        finishCommercialVisit(state,v,item,status.meal?.name ?? status.product.name);
        if(task==='cook' && status.staff){
          const quality=mealQuality(state,status.staff);
          recordExperience(v,quality);
          v.thought+=(quality>=82?' 出来たてでおいしい！':quality<62?' もう少し丁寧だとうれしいな。':'');
        }
        return;
      }
    }
  }
  // The till can close, sell out, or change its price while a guest walks.
  resumeExhibits(state, v);
}

// Dining, browsing and walking in the background normally run on the faster
// management clock. Preserve their real-time dwell while the slower work clock
// is active; customer patience and all cooking still use the shared game minute.
function galleryDwell(state, minutes) {
  return state.directorShift ? Math.ceil(minutes*timeRate('director',state.directorShift.type)/timeRate()) : minutes;
}

export function finishCommercialVisit(state,v,item,name) {
  const visit=BUSINESS_VISITS[item.type];
  v.phase='using';
  v.watchUntil=state.minute+galleryDwell(state,visit.minutes);
  v.emotion='♪';
  v.thought=visit.thought(name);
  faceExhibit(v,item);
}

function recordExperience(v, score) {
  v.scoreSum = (v.scoreSum ?? 0) + score;
  v.scoreCount = (v.scoreCount ?? 0) + 1;
}

function enjoyScenery(v) {
  v.emotion = '♪';
  v.thought = 'ゆっくり散策を楽しんでいるよ。';
}

function emptyHall(state, v) {
  v.phase = 'watch';
  v.targetId = null;
  v.watchUntil = state.minute + galleryDwell(state,9);
  if (isCreator(state) && !state.creatorSettings.complaints) {
    enjoyScenery(v);
    recordExperience(v, 85);
    return;
  }
  hearGuest(state,v,null,emptyHallReaction(v,isCreator(state)));
  recordExperience(v, 15);
}

function beginWatching(state, v) {
  const tank = state.items.find(item => item.id === v.targetId);
  if (!tank) {
    if (!chooseExhibit(state, v)) leave(state, v);
    return;
  }
  v.phase = 'watch';
  const exhibit = jointGroup(state.items, tank);
  const firstView = !v.viewed.includes(tank.id);
  if (firstView) v.views++;
  for (const part of exhibit) {
    if (!v.viewed.includes(part.id)) v.viewed.push(part.id);
  }
  v.watchUntil = state.minute + galleryDwell(state,13 + (v.id * 7 % 18));
  const count = exhibit.reduce((total, part) => total + part.fish.length, 0);
  const neighbours = state.visitors.filter(other => other !== v && other.phase === 'watch' &&
    other.targetId === tank.id && Math.hypot(v.x-other.x, v.y-other.y) < 1.2).length;
  if (firstView) recordGrowthViewing(state, neighbours >= 3);
  const calm = isCreator(state) && !state.creatorSettings.complaints;
  const careScore = count ? exhibitCareBonus(state, tank) : 0;
  const draw = exhibitDraw(state);
  if (calm && (!count || neighbours >= 3)) {
    enjoyScenery(v);
  } else {
    const reaction=viewingReaction(v,tank,exhibit,neighbours,careScore,draw,calm,state);
    hearGuest(state,v,tank,reaction,firstView);
  }
  const score = calm ? 90 : !count ? 30 : neighbours >= 3 ? 64 : 90;
  recordExperience(v, score + (calm ? Math.max(0, careScore) : careScore));
  faceExhibit(v, tank);
}

function faceExhibit(v, tank) {
  const bounds = isEdgeWall(tank) ? edgeBounds(tank) : {x:tank.x, y:tank.y, ...rotatedSize(tank)};
  const dx = bounds.x + bounds.w / 2 - v.x;
  const dy = bounds.y + bounds.h / 2 - v.y;
  v.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
}

function routeToReception(state, v) {
  const {door, inside, counter, deskPoint} = openingAccess(state);
  if (!supportsService(state)) return !!door && route(state, v, inside);
  if (!door || !deskPoint) return false;
  const atGate=sameCell(foot(v),door);
  if (atGate && !route(state,v,inside)) return false;
  const from=atGate?{x:inside.x+.5,y:inside.y+.5}:v;
  const staffed=[...staffAssignments(state).values()].filter(item=>item.type==='counter');
  const desks=staffed.map((_,i)=>staffed[(v.id+i)%staffed.length]);
  const director=state.items.find(item=>item.type==='counter' && directorAt(state,item));
  if (director) {
    // Prefer the player's reachable desk while it has room. Existing employee
    // tickets keep their own desk and overflow uses the other available posts.
    const waiting=state.visitors.filter(other=>other!==v && other.phase==='reception' && other.receptionId===director.id).length;
    if (waiting<4) {
      const index=desks.indexOf(director);
      if (index>=0) desks.splice(index,1);
      desks.unshift(director);
    } else if (!desks.includes(director)) desks.push(director);
  }
  if(!desks.length){
    // Leave the counter on its regular route available for self-payment during a break.
    for(const worker of state.staff){
      if(worker.role!=='受付係'||!worker.assignmentId)continue;
      const pinned=state.items.find(e=>e.type==='counter' && e.id===worker.assignmentId && e.durability>0);
      if(pinned && !desks.includes(pinned))desks.push(pinned);
    }
  }
  if (!desks.includes(counter)) desks.push(counter); // Self-service remains available.
  for (const item of desks) {
    for (const point of usePositions(state,item)) {
      const toDesk=visitorRoute(state,from,point);
      if (!toDesk) continue;
      v.path=atGate?[...v.path,...toDesk]:toDesk;
      v.destination=point;
      v.receptionId=item.id;
      return true;
    }
  }
  return false;
}

function admit(state, skin) {
  const {door: gate, deskPoint} = openingAccess(state);
  if (!gate || (supportsService(state) && !deskPoint) || state.visitors.length >= MAX_VISITORS) return null;
  const id = state.nextVisitorId++;
  const v = {
    id, x: gate.x + 0.5, y: gate.y + 0.5, prevX: gate.x + 0.5, prevY: gate.y + 0.5,
    skin, direction: 'south', phase: 'reception', emotion: '', thought: '',
    gait: id / 17, views: 0, viewed: [], path: [], destination: null,
    targetId: null, watchUntil: 0, layoutVersion: state.layoutVersion ?? 0
  };
  if (!routeToReception(state, v)) return null;
  // The visitor pays the price offered at the entrance after reaching the desk.
  if (supportsService(state)) {
    v.ageGroup = visitorIsChild(skin) ? 'child' : 'adult';
    v.ticket = visitorIsChild(v) ? state.childAdmission : state.admission;
  }
  state.visitors.push(v);
  return v;
}

function payAtReception(state, v, alreadyAdmitted=false) {
  if (supportsService(state)) {
    const counter=state.items.find(e=>e.id===v.receptionId) ?? openingAccess(state).counter;
    const worker=facilityStaff(state,counter);
    const staffed=staffAtPost(worker,counter);
    if (!alreadyAdmitted && queueDirectorGuest(state,counter,v)) return;
    if(staffed && !alreadyAdmitted && !v.directorSelfPay){
      if(!finishedGuestService(state,worker,counter,v,'ticket'))return;
      cueStaff(state,counter,'ticket');
      completedTask(state,worker,'ticket');
    }
    completeAdmission(state,v,staffed && !v.directorSelfPay,v.ticket);
    return;
  }
  if (!chooseExhibit(state, v) && !chooseBusiness(state, v)) emptyHall(state, v);
}

// Admission is settled only once as the guest transitions away from reception.
export function completeAdmission(state,v,staffed,fare) {
  if (!supportsService(state) || v.phase!=='reception') return;
  if (!isCreator(state)) {
    markAdmission(state,v.receptionId,fare);
    state.cash += fare;
    state.revenue += fare;
    state.profit += fare;
    state.monthAdmissions=(state.monthAdmissions??0)+1;
    recordGrowthAdmission(state, staffed);
  }
  delete v.receptionId;
  delete v.directorSelfPay;
  if (visitDirectorCounter(state,v)) return;
  if (!chooseExhibit(state, v) && !chooseBusiness(state, v)) emptyHall(state, v);
}

// These factors belong to the existing arrival simulation. The status panel reads the same result.
export function visitorDemand(state) {
  const conditions = arrivalConditions(state);
  // A staffed work counter has actual places outside the exhibition floor.
  // Count only publicly reachable service tiles; the global visitor limit is shared.
  const shift=state.directorShift;
  if (shift) {
    const venue=state.items.find(i=>i.id===shift.facilityId);
    if (venue) {
      const spots=commercialServicePoints(state,venue).length;
      // The next arrival can approach through the entrance as patrons are
      // already filing out; keep at most one replacement per service tile.
      const leaving=state.visitors.filter(v=>v.phase==='exit').length;
      conditions.capacity=Math.min(MAX_VISITORS,conditions.capacity+spots+Math.min(spots,leaving));
    }
  }
  const fishFactor = conditions.stockedExhibits ? 1 : .35;
  const receptionFactor = conditions.staffedDesks ? 1 : .65;
  const current = visitorSatisfaction(state), previous = state.monthlyReport?.satisfaction;
  const reviews = current ?? previous ?? REPUTATION.fullDemandScore;
  const reviewSource = current != null ? 'current' : previous != null ? 'previous' : 'baseline';
  const reputation = Math.min(1, Math.max(REPUTATION.minimumDemand,
    1 + (reviews - REPUTATION.fullDemandScore) * REPUTATION.demandPerPoint));
  const fishReceptionFactor = fishFactor * receptionFactor;
  const appeal = fishReceptionFactor * conditions.careFactor * reputation;
  return {...conditions, fishFactor, receptionFactor, reputation, fishReceptionFactor, reviewSource,
    adultDemand:appeal * Math.min(1, 1200 / Math.max(1, state.admission ?? 1200)),
    childDemand:appeal * Math.min(1, 600 / Math.max(1, state.childAdmission ?? 600))};
}

// Release small parties throughout the day, from the original finite admission
// calendar. The opening allowance tapers off instead of borrowing a fixed four
// hours of future visitors. Leave the last party time to walk in, pay at the
// desk, then reach the shop or have its meal prepared before the doors close.
function workWaves(lead) {
  const last = LAST_SLOT - lead;
  const waves = [];
  for (let release = 0; release < last; release += release<60 ? 12 : 30) {
    const allowance = Math.min(108+release, 190 * (LAST_SLOT - release) / LAST_SLOT);
    waves.push({release, through:Math.floor(release + allowance)});
  }
  waves.push({release:last, through:LAST_SLOT});
  return waves;
}
const bookings = {counter:workWaves(12), shop:workWaves(28), restaurant:workWaves(36)};

function scheduledWaves(state,demand,role) {
  const waves = bookings[role];
  if (Math.max(demand.adultDemand,demand.childDemand) >= .4) return waves;
  // A quiet hall might have only six visits all day. Space those actual
  // bookings out individually, staying within the existing advance window.
  const slots = [];
  for (let t=0;t<=LAST_SLOT;t+=2) {
    if (admissionOpportunity(state,demand,t)?.accepted) slots.push(t);
  }
  if (slots.length < 2) return waves;
  const interval = waves.at(-1).release / (slots.length - 1);
  return slots.map((through,i)=>({through,release:Math.max(through-240,2*Math.round(i*interval/2))}));
}

function bookingLimit(state,demand,role,elapsed) {
  let through = -1;
  for (const wave of scheduledWaves(state,demand,role)) {
    if (wave.release > elapsed) break;
    through = wave.through;
  }
  return through;
}

function firstUnprocessedBookingSlot(state, origin) {
  // Pre-booking saves can already contain a running shift with many paid guests.
  // Without a cursor, start with today's next live tick, never replay past slots.
  const booked = state.admissionBookedThrough ?? state.minute - 1;
  // Ticks through the shift's starting minute were processed before the player
  // took the till. Keep later unissued slots eligible when the gallery is full.
  const consumed = Math.max(booked, state.directorShift.startedAt);
  return Math.max(0, 2 * (Math.floor((consumed - origin) / 2) + 1));
}

function admissionOpportunity(state, demand, elapsed) {
  const opportunity = Math.floor(elapsed / demand.arrivalInterval);
  if (opportunity === Math.floor((elapsed - 2) / demand.arrivalInterval)) return null;
  const slot = Math.floor(state.minute / DAY) * 90 + opportunity;
  const skin = (slot * 3) % 8;
  const probability = visitorIsChild(skin) ? demand.childDemand : demand.adultDemand;
  return {skin, accepted: ((slot * 37 + 11) % 101 + .5) / 101 < probability};
}

// Arrival at the entrance can be delayed by available room and the walk to the
// desk. Reading the next appointment never spends it or fabricates a visitor.
export function nextReceptionWaveMinute(state) {
  const today = state.minute % DAY;
  if (state.directorShift?.type !== 'counter' || today >= CLOSE) return null;
  if (isCreator(state)) return isOpen(state) && today < CLOSE - 1 ? state.minute + 1 : null;
  const demand = visitorDemand(state);
  const origin = state.minute - today + FIRST_BOOKING;
  for (let t = firstUnprocessedBookingSlot(state, origin); t <= LAST_SLOT; t += 2) {
    if (!admissionOpportunity(state, demand, t)?.accepted) continue;
    const wave = scheduledWaves(state,demand,'counter').find(group => group.through >= t);
    return Math.max(state.minute, origin + wave.release);
  }
  return null;
}

// Rehearsals use a target audience instead of the paid admission calendar.
// Zero keeps an empty editor scene but supplies a small party on opening.
function tryTrialArrival(state) {
  if (state.visitors.length >= (state.creatorSettings.visitors || 6) || !isOpen(state)) return;
  if (!state.directorShift && state.minute % 3 !== 0) return;
  // Don't stack all 18 people behind the four playable ticket windows.
  if (state.directorShift?.type === 'counter' &&
      state.visitors.filter(v => v.phase === 'reception').length >= 4) return;
  admit(state, (state.nextVisitorId * 3) % 8);
}

export function hasFutureReceptionArrivals(state) {
  return nextReceptionWaveMinute(state) !== null;
}

function shiftCanServe(state) {
  const shift = state.directorShift;
  if (!shift) return false;
  if (shift.type === 'counter') return true;
  const item = state.items.find(e => e.id === shift.facilityId);
  return !!item && commerceStatus(state,item).open;
}

function tryArrival(state, elapsed) {
  if (state.visitors.length >= MAX_VISITORS) return;
  const demand = visitorDemand(state);
  if (state.visitors.length >= demand.capacity) return;
  // A closed or sold-out till has no reason to spend its afternoon bookings.
  const shift=shiftCanServe(state) ? state.directorShift : null;
  const reception=state.visitors.filter(v=>v.phase==='reception').length;
  const rush=shift && isServiceRush(state,shift.type);
  const lineTarget=rush?4:3;
  // Leave two people in transit behind the visible line. They still have to
  // walk from the entrance to the workplace before a ticket can be written.
  const approachSlots=2;
  const lineLimit=shift ? Math.max(demand.queueCapacity,lineTarget+(shift.type==='counter'?approachSlots:0)) : demand.queueCapacity;
  if (reception>=lineLimit) return;
  const dayStart=state.minute-elapsed, booked=state.admissionBookedThrough??-1;
  // Positions in the existing two-minute admission calendar are drawn once.
  // Returning to ordinary operation skips the already-used slots, including
  // bookings taken by another shift at the same or a different workplace.
  if (!shift && state.minute<=booked) return;
  const limit = shift ? bookingLimit(state,demand,shift.type,elapsed) : elapsed;
  let room=1;
  if (shift) {
    const busy=shift.type==='counter'?reception:reception+state.visitors.filter(v=>v.phase==='commerce' && v.targetId===shift.facilityId).length;
    room=Math.min(lineTarget+approachSlots-busy, demand.capacity-state.visitors.length,lineLimit-reception);
    if (room<=0) return;
  }
  const start = shift ? firstUnprocessedBookingSlot(state, dayStart) : elapsed;
  for (let t=start; t<=limit && room>0; t+=2) {
    const offer=admissionOpportunity(state,demand,t);
    if (!offer) continue;
    if (state.directorShift) state.admissionBookedThrough=dayStart+t;
    if (offer.accepted && admit(state,offer.skin)) room--;
  }
}

export function bootstrapVisitors(state) {
  initialize(state);
  if (state.visitorsBootstrapped) return;
  state.visitorsBootstrapped = true;
  if (isCreator(state)) { syncVisitorRoutes(state); return; }
  if (!isOpen(state) || state.visitors.length) return;
  const sampleGuests = Math.min(6, arrivalConditions(state).capacity);
  for (let n = 0; n < sampleGuests; n++) {
    const v = admit(state, (state.nextVisitorId * 3) % 8);
    if (!v) break;
    // Sample guests have already crossed reception before the camera appears.
    v.prevX = v.x = v.destination.x + .5;
    v.prevY = v.y = v.destination.y + .5;
    v.path = [];
    payAtReception(state, v, true);
    if (v.phase !== 'walk') continue;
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

function syncCreatorVisitors(state, placeImmediately = false) {
  const { door, inside } = openingAccess(state);
  const target = door ? state.creatorSettings.visitors : 0;
  if (state.visitors.length > target) state.visitors.length = target;
  if (state.visitors.length >= target) return;
  initialize(state);
  // A headcount edit also works in a paused photo/architecture view. Place new
  // guests on reachable ground throughout the lot rather than stacking them all at the gate.
  const spots = [];
  if (placeImmediately) {
    const {w, h} = landBounds(state);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (walkable(state, x, y)) spots.push({ x, y });
    }
  }
  while (state.visitors.length < target) {
    const v = admit(state, (state.nextVisitorId * 3) % 8);
    if (!v) break;
    if (spots.length) {
      const start = Math.floor((v.id * .61803398875 % 1) * spots.length);
      for (let i = 0; i < spots.length; i++) {
        const point = spots[(start + i) % spots.length];
        if (!visitorRoute(state, {x: inside.x + .5, y: inside.y + .5}, point)) continue;
        v.prevX = v.x = point.x + .5;
        v.prevY = v.y = point.y + .5;
        v.destination = point;
        v.path = [];
        if (!chooseExhibit(state, v)) emptyHall(state, v);
        break;
      }
    }
  }
}

// People already admitted to this day's entrance line can finish crossing
// the gate after closing. Other guests follow the usual closing routine.
function inClosingReceptionLine(state, v) {
  return state.directorShift?.type === 'counter' && v.phase === 'reception' &&
    v.receptionId === state.directorShift.facilityId;
}

export function syncVisitorRoutes(state) {
  if (isCreator(state) && !state.hasOpened) syncCreatorVisitors(state, true);
  for (const v of state.visitors) {
    if (v.layoutVersion === (state.layoutVersion ?? 0)) continue;
    v.layoutVersion = state.layoutVersion ?? 0;
    if (v.phase === 'exit' || (!isOpen(state) && !inClosingReceptionLine(state,v))) {
      leave(state, v);
      continue;
    }
    if (v.phase === 'reception') {
      if (!routeToReception(state, v)) leave(state, v);
      continue;
    }
    if (v.phase === 'commerce' || v.phase === 'using') {
      const item = state.items.find(entry => entry.id === v.targetId);
      if (item && Object.hasOwn(PRODUCTS, item.type)) {
        if (v.phase === 'commerce' && commerceStatus(state, item, v).open && approachBusiness(state, v, item)) continue;
        // Guests who have already paid may finish at their current position.
        if (v.phase === 'using' && commercialServicePoints(state, item).some(p =>
          Math.hypot(p.x + .5 - v.x, p.y + .5 - v.y) < EPSILON)) continue;
      }
      resumeExhibits(state, v);
      continue;
    }
    if (v.phase === 'watch' && !v.targetId) continue;
    const tank = state.items.find(item => item.id === v.targetId);
    const reachable = tank && v.destination && usePositions(state, tank).some(c => sameCell(c, v.destination))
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
  if (v.phase !== 'exit' && !isOpen(state) && !inClosingReceptionLine(state,v)) leave(state, v);
  if (v.phase === 'watch' || v.phase === 'using') {
    if (v.phase==='watch' && state.directorShift && (state.minute-state.directorShift.startedAt)%8===1 &&
        visitDirectorCounter(state,v)) return true;
    if (state.minute >= v.watchUntil) {
      if (!chooseBusiness(state, v)) resumeExhibits(state, v);
    }
    return true;
  }
  const shift=state.directorShift;
  const approaching=shift && (v.phase==='reception' || (v.phase==='commerce' && v.targetId===shift.facilityId));
  // Work uses half as many aquarium minutes per second. Keep the surrounding
  // gallery walking at its usual on-screen pace while a party heads to service.
  const pace=approaching ? .8 : shift ? .32 : .15;
  let distance=pace+(v.id%5)*.014;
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
  if (v.phase === 'exit') {
    if (!v.destination || !sameCell(foot(v), v.destination)) return true;
    if (!isCreator(state) && v.scoreCount) {
      const score = Math.round(v.scoreSum / v.scoreCount);
      state.visitScoreTotal += score;
      state.ratedVisits++;
      recordGrowthReview(state, score);
    }
    return false;
  }
  if (v.phase === 'reception') payAtReception(state, v);
  else if (v.phase === 'commerce') beginUsing(state, v);
  else beginWatching(state, v);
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
  const numerator = (state.upkeepRemainder ?? 0) + maintenanceBasis(state, monthlyUpkeep(state), Math.floor(state.minute/DAY));
  state.pendingUpkeep += Math.floor(numerator / days);
  state.upkeepRemainder = numerator % days;
  postStaffPayroll(state,Math.floor(state.minute/DAY),days);
  for (const v of state.visitors) if (!inClosingReceptionLine(state,v)) leave(state, v);
}

function closeMonth(state) {
  const last = dateParts(state.minute - 1);
  const fixedPayment = { upkeep: state.pendingUpkeep, payroll: state.pendingPayroll };
  expense(state, fixedPayment.upkeep + fixedPayment.payroll);
  const loanPayment = settleMonthlyLoan(state);
  state.monthlyReport = {
    year: last.year, month: last.month, revenue: state.revenue, expenses: state.expenses,
    profit: state.profit, cash: state.cash, visitors: state.monthAdmissions, commerce: monthlyCommerce(state),
    payroll: state.monthPayroll, feedCost: closeFeedMonth(state), fixedPayment, loanPayment,
    debt: state.debt ?? 0, satisfaction: visitorSatisfaction(state)
  };
  if(state.publicity){
    state.monthlyReport.publicityCost=state.publicity.monthCost;
    state.publicity.monthCost=0;
  }
  closeStatusMonth(state);
  closeGrowthMonth(state, state.monthlyReport);
  delete state.commercialLedger;
  state.pendingUpkeep = state.pendingPayroll = 0;
  state.revenue = state.expenses = state.profit = state.monthAdmissions = state.upkeepRemainder = 0;
  state.monthPayroll = state.payrollRemainder = state.ratedVisits = state.visitScoreTotal = 0;
  state.staffPayFraction = 0;
  if (state.cash >= 0) return '';
  state.bankrupt = true;
  return '月末決算後の現金残高が不足し、営業を終了した。保存済みの記録は残るよ。';
}

function inspectEquipment(state) {
  const index = Math.floor(state.minute / DAY);
  state.nextIncidentMinute += (11 + index % 8) * DAY;
  if (isCreator(state) && !state.creatorSettings.incidents) return '';
  const tanks = exhibits(state);
  const tank = tanks.length ? tanks[index % tanks.length] : null;
  if (!tank && !state.items.some(e => e.type === 'shop' || e.type === 'lamp')) return '';
  const cost = tank ? Math.max(600, Math.round(CATALOG[tank.type].upkeep * 0.12)) : 650;
  const what = tank ? CATALOG[tank.type].name + 'の循環ポンプ' : '館内の配電盤';
  if (isCreator(state)) {
    state.lastEvent = { type: 'inspection', minute: state.minute, cost: 0,
      message: what + 'に異常を検知。設備の点検を終えたよ。' };
    return state.lastEvent.message;
  }
  expense(state, cost);
  const inHouse = state.staff.some(person => ['整備員', '設備管理員'].includes(person.role));
  const charge = inHouse ? '設備担当が点検。部品代' : '外部業者に点検を依頼。緊急点検費';
  state.lastEvent = { type: 'inspection', minute: state.minute, cost,
    message: what + 'に異常を検知。' + charge + cost.toLocaleString('ja-JP') + '円を計上した。' };
  return state.lastEvent.message;
}

function tick(state) {
  const minuteOfDay = state.minute % DAY;
  const creator = isCreator(state);
  let report = '';
  if (!creator && minuteOfDay % STAFF_TERMS.checkpoint === 0) advanceStaffAttendance(state);
  if (!creator && minuteOfDay === 0) {
    closeStatusDay(state);
    const yesterday=dateParts(state.minute-1);
    postStaffPayroll(state,Math.floor(state.minute/DAY)-1,MONTH_LENGTHS[yesterday.month-1],true);
    if (dateParts(state.minute).day === 1) report = closeMonth(state);
    if (closeGrowthDay(state)) recordVenueRanking(state, Math.floor(state.minute / DAY) - 1);
    if (!state.bankrupt) {
      const personnelEvent=closeStaffRelationsDay(state,Math.floor(state.minute/DAY)-1);
      if(personnelEvent)report=[report,personnelEvent].filter(Boolean).join('\n');
    }
  }
  maintainDirectorShift(state);
  if (state.bankrupt) return report;
  let emergency = '';
  if (state.minute >= state.careClock.lastMinute + CARE_BALANCE.stepMinutes) {
    advanceCare(state);
    emergency = careCriticalEvent(state);
  }
  if (!creator && minuteOfDay === CLOSE) closeDoors(state);
  if (minuteOfDay % 60 === 0 && isOpen(state)) serviceCommerceStock(state);
  const elapsed = minuteOfDay - FIRST_BOOKING;
  if (!creator && elapsed >= 0 && elapsed % 2 === 0 && isOpen(state)) tryArrival(state, elapsed);
  if (creator && state.hasOpened) tryTrialArrival(state);
  if (state.visitors.length) {
    syncVisitorRoutes(state);
    state.visitors = state.visitors.filter(v => stepVisitor(state, v));
  }
  stepStaffWork(state);
  if (creator && !state.hasOpened && state.visitors.length !== state.creatorSettings.visitors) syncCreatorVisitors(state);
  if (state.minute >= state.nextIncidentMinute) report = inspectEquipment(state);
  return emergency ? {event:[emergency, report].filter(Boolean).join('\n'), careEmergency:true} : report;
}

// The foreground work screen can compress genuinely idle gaps. Never shorten
// a playable ticket, a prepared dish, a restocking decision or a pause. The
// normal simulation, scheduled skips and saves still use ordinary minutes.
export function directorIdleForward(state) {
  const shift = state.directorShift;
  if (!shift || state.speed !== 1 || shift.orders.length || shift.buns?.length || shift.prep?.length || shift.held?.length ||
      shift.surplus?.length || !isOpen(state)) return false;
  return shiftCanServe(state);
}

export function advanceDirectorWork(state, deltaMinutes, options) {
  if (!state.directorShift || !Number.isFinite(deltaMinutes)) return advance(state,deltaMinutes,options);
  // A stalled browser frame must not skip a timely cooking cue.
  if (!directorIdleForward(state)) return advance(state,Math.min(1,deltaMinutes),options);
  // The caller already converted frame time to work minutes. Use the same
  // idle tempo at every post. Bound catch-up cost on slow phones and resume
  // normal pacing on the exact minute the first order reaches the counter.
  const seconds = deltaMinutes/timeRate('director',state.directorShift.type);
  return advance(state,Math.min(6,seconds*30),{...options,stopOnEvent:true,untilOrder:true});
}

export function advance(state, deltaMinutes, { stopOnEvent = false, building = false, untilOrder = false, stopAtVisits = null } = {}) {
  const onDuty = !!state.directorShift;
  const paused = isCreator(state) ? building && state.creatorSettings.pauseBuilding : !state.hasOpened;
  if (paused || (onDuty && state.speed === 0) || !(deltaMinutes > 0) || !Number.isFinite(deltaMinutes) || state.bankrupt) return { advanced: 0 };
  initialize(state);
  const watchVisits = !onDuty && stopAtVisits !== null && state.venueGrowth?.visits < stopAtVisits;
  const start = state.minute + state.clockFraction;
  const amount = state.clockFraction + deltaMinutes;
  const whole = Math.floor(amount + EPSILON);
  const target = state.minute + whole;
  state.clockFraction = Math.max(0, amount - whole);
  let event = '';
  let careEmergency = false;
  while (state.minute < target) {
    // Jump over unoccupied dark hours. Stop immediately before opening
    // or the next midnight so the normal tick still performs its transition.
    const withinDay = state.minute % DAY;
    if (!state.visitors.length && (withinDay < OPEN || withinDay >= CLOSE)) {
      const nextBoundary = state.minute - withinDay + (withinDay < OPEN ? OPEN : DAY);
      const nextCareHour = state.careClock.lastMinute + CARE_BALANCE.stepMinutes;
      const roster = !isCreator(state) && state.staff.length;
      const onShift = roster && state.staff.some(person => {
        const phase=staffShiftPhase(state,person);
        return phase==='working' || phase==='break' || person.work?.path?.length;
      });
      const nextAttendance = roster ? state.minute - withinDay % STAFF_TERMS.checkpoint + STAFF_TERMS.checkpoint : Infinity;
      const until = Math.min(target, nextBoundary - 1, nextCareHour - 1, nextAttendance - 1, state.nextIncidentMinute - 1);
      if (!onShift && until > state.minute) {
        state.minute = until;
        continue;
      }
    }
    state.minute++;
    const result = tick(state);
    // Stop map fast-forward at the actual admission, even when an
    // equipment notice coincides with the same tick. Never end a shift.
    const reached = watchVisits && state.venueGrowth.visits >= stopAtVisits;
    if (!result) {
      if (reached || (untilOrder && !directorIdleForward(state))) {
        state.clockFraction = 0;
        break;
      }
      continue;
    }
    if (!careEmergency || result.careEmergency) event = result.event ?? result;
    careEmergency ||= result.careEmergency === true;
    if (reached || stopOnEvent || state.bankrupt || (careEmergency && (onDuty || state.speed > 1))) {
      pauseForAlert(state);
      state.clockFraction = 0;
      break;
    }
  }
  return { advanced: state.minute + state.clockFraction - start, ...(event ? { event } : {}), ...(careEmergency ? {careEmergency} : {}) };
}
