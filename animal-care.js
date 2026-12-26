// Aquarium husbandry runs on the saved game clock. Both cameras read these
// same records; only elapsed time and completed on-site duties change them.
import { capacityOf, SPECIES } from './model.js';
import { EQUIPMENT } from './economy.js';
import { isJoint, jointGroup } from './joint-tanks.js';
import { animalsAt, RESERVE_LOCATION } from './animal-records.js';
import { CARE_BALANCE as B, CARE_PROFILES, displayConcern } from './care-balance.js';
import { canSupplyFeed, consumeFeed } from './care-supplies.js';
import { observeAnimal } from './species-collection.js';
import { staffStationReachable } from './staff-stations.js';
import { staffShiftPhase } from './staff-conditions.js';

const clamp = (n, low = 0, high = 100) => Math.max(low, Math.min(high, n));
const stamp = { feed: 'lastFed', change: 'lastChange', test: 'lastTest', observe: 'lastCheck' };
const hasTank = tank => Boolean(tank && EQUIPMENT[tank.type]?.capacity);
const defaultTemp = tank => tank.water === '淡水' ? B.freshTemperature : B.marineTemperature;
const descending = (value, limits) => limits.filter(limit => value <= limit).length;
const ascending = (value, limits) => limits.filter(limit => value >= limit).length;

export function validAnimalCareState(state) {
  const clock = state.careClock;
  if (clock !== undefined && !(clock && Number.isSafeInteger(clock.lastMinute) &&
      clock.lastMinute <= state.minute && state.minute - clock.lastMinute < 2 * B.stepMinutes &&
      Number.isSafeInteger(clock.graceUntil) && clock.graceUntil >= Math.min(0, clock.lastMinute) &&
      clock.graceUntil <= clock.lastMinute + B.graceMinutes)) return false;
  return [...state.items, ...state.stock].every(tank => {
    const data = tank.care;
    if (data === undefined) return true;
    return hasTank(tank) && data && [data.temperature, data.targetTemperature].every(t =>
      Number.isFinite(t) && t >= B.minTemperature && t <= B.maxTemperature) &&
      Object.values(stamp).every(key => data[key] == null || (Number.isSafeInteger(data[key]) && data[key] <= state.minute)) &&
      [data.testedQuality, data.checkedHealth].every(n => n == null || (Number.isFinite(n) && n >= 0 && n <= 100));
  });
}

export function initializeCare(state) {
  state.careClock ??= { lastMinute: Math.floor(state.minute), graceUntil: Math.floor(state.minute) + B.graceMinutes };
}

export function shiftCareClock(state, delta) {
  state.careClock.lastMinute += delta;
  state.careClock.graceUntil += delta;
  for (const tank of [...state.items, ...state.stock]) {
    if (!tank.care) continue;
    for (const key of Object.values(stamp)) if (tank.care[key] != null) tank.care[key] += delta;
  }
}

function tankRecord(tank) {
  return tank.care ??= { temperature: defaultTemp(tank), targetTemperature: defaultTemp(tank) };
}

// Member cells own their contents. Only the connected water volume shares a
// temperature, water quality and service visit; disconnected displays diverge.
function sharedWater(members) {
  const e = {
    id: members[0].id, members, water: members[0].water,
    capacity: 0, quality: 0, temperature: 0, targetTemperature: 0, filtration: 0, weakestFilter: 100,
    lastFed: null, lastTest: null, lastCheck: null, lastChange: null
  };
  for (const member of members) {
    if (member.id < e.id) e.id = member.id;
    const volume = capacityOf(member);
    const data = member.care;
    const filter = Math.min(100, B.baseFiltration + (member.level - 1) * B.levelFiltration);
    e.capacity += volume;
    e.quality += clamp(Number.isFinite(member.quality) ? member.quality : B.initialQuality) * volume;
    e.temperature += (data?.temperature ?? defaultTemp(member)) * volume;
    e.targetTemperature += (data?.targetTemperature ?? defaultTemp(member)) * volume;
    const performance = filter * clamp(member.durability ?? 100) / 100;
    e.filtration += performance * volume;
    e.weakestFilter = Math.min(e.weakestFilter, performance);
    for (const key of Object.values(stamp)) {
      if (data?.[key] != null && (e[key] == null || data[key] > e[key])) e[key] = data[key];
    }
  }
  e.quality /= e.capacity;
  e.temperature /= e.capacity;
  e.targetTemperature = Math.round(e.targetTemperature / e.capacity);
  e.filtration /= e.capacity;
  return e;
}

function environment(state, members) {
  const e = sharedWater(members);
  e.animals = [];
  let load = 0;
  for (const member of members) {
    for (const animal of animalsAt(state, member.id)) {
      e.animals.push(animal);
      load += CARE_PROFILES[animal.species].load;
    }
  }
  e.count = e.animals.length;
  e.density = load / e.capacity;
  return e;
}

// Construction previews share installed objects with the live map. Mix
// immediately on connection/disconnection using copies of changed cells.
export function mixedJointItems(items) {
  const seen = new Set(), replacements = new Map();
  for (const tank of items) {
    if (!isJoint(tank.type) || seen.has(tank)) continue;
    const members = jointGroup(items, tank);
    if (members.length < 2) continue;
    const water = sharedWater(members);
    for (const member of members) {
      seen.add(member);
      const data = member.care;
      const temperature = data?.temperature ?? defaultTemp(member);
      const target = data?.targetTemperature ?? defaultTemp(member);
      const reheat = Math.abs(temperature - water.temperature) > 1e-8 || target !== water.targetTemperature;
      if (!reheat && Math.abs((member.quality ?? B.initialQuality) - water.quality) <= 1e-8) continue;
      const copy = {...member, quality: water.quality};
      if (reheat) copy.care = {...data, temperature: water.temperature, targetTemperature: water.targetTemperature};
      replacements.set(member, copy);
    }
  }
  return replacements.size ? items.map(item => replacements.get(item) ?? item) : items;
}

function eachWaterGroup(state, visit) {
  const seen = new Set();
  for (const tank of state.items) {
    if (!hasTank(tank) || seen.has(tank)) continue;
    const members = jointGroup(state.items, tank);
    for (const part of members) seen.add(part);
    visit(members);
  }
}

function temperatureGap(animal, temperature) {
  const [lo, hi] = CARE_PROFILES[animal.species].temperature;
  return Math.max(0, lo - temperature, temperature - hi);
}

function causesForWater(e, add) {
  add('quality', descending(e.quality, B.quality), '水質が低下', '飼育員が水換えできる通路と担当を確保しよう。');
  add('filter', descending(e.weakestFilter, B.filtration), '設備の濾過性能が低下', '飼育員による水換え・濾過設備の整備が必要だよ。');
  add('density', ascending(e.density, B.density), '飼育密度が高い', '一部を予備水槽へ移すか、展示を増設・強化しよう。');
}

function causesForAnimal(animal, e, add) {
  const reserve = animal.locationId === RESERVE_LOCATION;
  add('health', descending(animal.health, B.health), '健康度が低下',
    reserve ? '予備水槽で保護中。環境の整った展示で飼育を再開すると徐々に回復するよ。' : '水質・空腹・適温を確認し、飼育員を配置しよう。');
  add('hunger', ascending(animal.hunger, B.hunger), '給餌が必要',
    reserve ? '予備水槽では空腹は進まないよ。展示で飼育員の給餌を受けられるよ。' : '飼料在庫・自動発注と飼育員の巡回を確認しよう。');
  add('stress', ascending(animal.stress, B.stress), 'ストレスが高い',
    reserve ? '環境の整った展示で休ませると落ち着いていくよ。' : '過密を避け、魚種に合う水と温度に整えよう。');
  if (!e) return;
  add('waterType', SPECIES[animal.species].water === e.water ? 0 : 2, '水質タイプが合わない',
    '生体を予備水槽に移し、適した淡水・海水の展示を選ぼう。');
  const gap = temperatureGap(animal, e.temperature);
  const range = CARE_PROFILES[animal.species].temperature;
  add('temperature', ascending(gap, B.temperatureGap), '水温が適温から外れている',
    SPECIES[animal.species].name + 'の適温は' + range.join('～') + '℃。設定を見直すか、別の水槽へ移そう。');
}

function issueList() {
  const issues = new Map();
  return {
    add(key, level, reason, remedy) {
      if (level && (issues.get(key)?.level ?? 0) < level) issues.set(key, {key, level, reason, remedy});
    },
    finish() {
      const causes = [...issues.values()].sort((a,b) => b.level - a.level);
      return { level: causes[0]?.level ?? 0, causes };
    }
  };
}

export function animalCareStatus(state, animal, summary) {
  let e = summary;
  if (!e && animal.locationId !== RESERVE_LOCATION) {
    const tank = state.items.find(t => t.id === animal.locationId);
    if (hasTank(tank)) e = environment(state, jointGroup(state.items, tank));
  }
  const issues = issueList();
  if (e) causesForWater(e, issues.add);
  causesForAnimal(animal, e, issues.add);
  return issues.finish();
}

function habitatSuitability(animal, water) {
  if (SPECIES[animal.species].water !== water.water) return 0;
  return clamp(100 - 12 * temperatureGap(animal, water.temperature) - 20 * Math.max(0, water.density - 1));
}

// Each species contributes once per exhibit, regardless of the cost or number bought.
function speciesInterest(species) {
  let points = 0;
  for (const id of species) {
    const { rarity, exhibitValue } = SPECIES[id];
    points += (rarity + exhibitValue) / 2;
  }
  return Math.min(1, points / 14);
}

function summarize(state, e) {
  const issues = issueList();
  causesForWater(e, issues.add);
  let health = 0, suitability = 0;
  for (const animal of e.animals) {
    health += animal.health;
    suitability += habitatSuitability(animal, e);
    causesForAnimal(animal, e, issues.add);
  }
  e.health = e.count ? health / e.count : 100;
  e.compatibility = e.count ? suitability / e.count : 100;
  Object.assign(e, issues.finish());
  e.priority = carePlan(state, e).score;
  return e;
}

export function tankCare(state, tank) {
  return summarize(state, environment(state, jointGroup(state.items, tank)));
}

export function tankCareSummaries(state) {
  const result = [];
  eachWaterGroup(state, members => result.push(summarize(state, environment(state, members))));
  return result;
}

// Status reads the physical inventory and current individual records without starting a care tick.
// Each populated body of water has one vote, and each displayed animal has one vote for health.
export function exhibitionStatistics(state) {
  const species = new Set(), displayedLocations = new Map();
  let animals = 0, waterTotal = 0, waters = 0;
  eachWaterGroup(state, members => {
    if (!members.some(member => member.fish.length)) return;
    const water = sharedWater(members);
    let load = 0;
    for (const member of members) {
      displayedLocations.set(member.id, water);
      animals += member.fish.length;
      for (const id of member.fish) {
        species.add(id);
        load += CARE_PROFILES[id].load;
      }
    }
    water.density = load / water.capacity;
    waterTotal += water.quality;
    waters++;
  });
  let healthTotal = 0, qualityTotal = 0, individuals = 0;
  for (const animal of state.animals ?? []) {
    const water = displayedLocations.get(animal.locationId);
    if (!water) continue;
    healthTotal += animal.health;
    qualityTotal += .45 * animal.health + .30 * water.quality + .25 * habitatSuitability(animal, water);
    individuals++;
  }
  const complete = individuals > 0 && individuals === animals;
  return { species:species.size, animals, appeal:speciesInterest(species),
    exhibitHealth:complete ? healthTotal / individuals : null,
    exhibitCondition:complete ? qualityTotal / individuals : null,
    waterQuality:waters ? waterTotal / waters : null };
}

export function setCareTemperature(state, tankId, value) {
  const tank = state.items.find(t => t.id === tankId);
  const target = Number(value);
  if (!hasTank(tank) || !Number.isInteger(target) || target < B.minTemperature || target > B.maxTemperature)
    return '展示水槽と10～32℃の整数を選んでね。';
  for (const member of jointGroup(state.items, tank)) tankRecord(member).targetTemperature = target;
  return '';
}

function due(e, action, minute) {
  const last = e[stamp[action]];
  return last == null || minute - last >= B.cooldown[action];
}

function feedCandidates(e) {
  const threshold = e.lastFed == null ? B.firstFeedAt : B.feedAt;
  return e.animals.filter(a => a.hunger >= threshold);
}

function feedDemand(animals) {
  const demand = {};
  for (const a of animals) {
    const {diet, portion} = CARE_PROFILES[a.species];
    demand[diet] = (demand[diet] ?? 0) + portion;
  }
  return demand;
}

// Scores combine severity with an actionable duty. One overdue routine test
// must not send a keeper away from animals that urgently need a meal or clean water.
function carePlan(state, e) {
  const minute = state.minute;
  let action = null, score = 0;
  const consider = (key, weight) => {
    if (weight > score && due(e, key, minute)) { action = key; score = weight; }
  };
  if (e.count) {
    let hungriest = 0, lowestHealth = 100;
    for (const a of e.animals) { hungriest = Math.max(hungriest, a.hunger); lowestHealth = Math.min(lowestHealth, a.health); }
    if (due(e, 'feed', minute) && hungriest >= (e.lastFed == null ? B.firstFeedAt : B.feedAt) &&
        canSupplyFeed(state, feedDemand(feedCandidates(e)))) consider('feed', 20 + hungriest);
    consider('observe', 8 + Math.max(0, B.health[0] - lowestHealth));
  }
  if (e.quality <= B.waterChangeAt || e.weakestFilter <= B.filtration[0]) {
    const lowFilter = e.weakestFilter <= B.filtration[0] ? e.weakestFilter : 100;
    consider('change', 30 + 1.5 * (B.waterChangeAt - Math.min(e.quality, lowFilter)));
  }
  consider('test', e.count ? 10 : 2);
  return {action, score};
}

export function careUrgency(state, tank) {
  return carePlan(state, environment(state, jointGroup(state.items, tank))).score;
}

export function chooseKeeperCare(state, tank) {
  return carePlan(state, environment(state, jointGroup(state.items, tank))).action;
}

// Both the director and keepers settle the same water group's work here.
// Every segment receives the completion stamp so splitting or reloading the
// tank during the cooldown cannot consume another meal or repeat a cleaning.
function completeCare(state, e, action) {
  if (!due(e, action, state.minute)) {
    const remaining = e[stamp[action]] + B.cooldown[action] - state.minute;
    return {ok:false, message:'この水域は作業済みだよ。次回までゲーム内であと' + remaining + '分。'};
  }
  let message = '';
  if (action === 'feed') {
    const candidates = feedCandidates(e);
    if (!e.count) return {ok:false, message:'この水域には給餌する生体がいないよ。'};
    if (!candidates.length) return {ok:false, message:'まだお腹を空かせた生体はいないよ。'};
    if (!consumeFeed(state, feedDemand(candidates))) {
      return {ok:false, message:'必要な飼料が足りないよ。飼料在庫と発注資金を確認してね。'};
    }
    for (const a of candidates) a.hunger = Math.min(a.hunger, B.fedHunger);
    message = candidates.length + '匹に給餌したよ。';
  } else if (action === 'change') {
    if (e.quality > B.waterChangeAt && e.weakestFilter > B.filtration[0]) {
      return {ok:false, message:'水質と濾過性能は良好だよ。今は清掃の必要がないよ。'};
    }
    const quality = clamp(e.quality + B.waterChangeGain);
    for (const member of e.members) {
      member.quality = quality;
      member.durability = clamp((member.durability ?? 100) + B.serviceRepair);
    }
    message = '清掃したよ。水質 ' + Math.round(e.quality) + '％ → ' + Math.round(quality) + '％';
  } else if (action === 'observe' && !e.count) {
    return {ok:false, message:'この水域には観察する生体がいないよ。'};
  }
  for (const member of e.members) {
    const data = tankRecord(member);
    data[stamp[action]] = state.minute;
    if (action === 'test') data.testedQuality = Math.round(e.quality);
    if (action === 'observe') data.checkedHealth = Math.round(e.animals.reduce((n,a) => Math.min(n, a.health), 100));
  }
  return {ok:true, message};
}

export function performKeeperCare(state, tank, action) {
  if (!hasTank(tank) || !state.items.includes(tank) || !Object.hasOwn(stamp, action)) return false;
  return completeCare(state, environment(state, jointGroup(state.items, tank)), action).ok;
}

export function performDirectorCare(state, tank, action) {
  if (!hasTank(tank) || !state.items.includes(tank) || !['feed', 'change'].includes(action))
    return {ok:false, message:'設置中の展示水槽と作業を選んでね。'};
  if (state.bankrupt) return {ok:false, message:'経営破綻で閉館したため作業できないよ。'};
  if (state.directorShift?.facilityId) return {ok:false, message:'担当中の施設で代行を終了してから水槽に戻ってね。'};
  const members = jointGroup(state.items, tank);
  if (!members.some(part => staffStationReachable(state, part))) {
    return {ok:false, message:'この水域へ行ける通路を確保してね。'};
  }
  const activeKeeper = state.staff.find(person => {
    const work = person.work;
    return person.role === '飼育員' && staffShiftPhase(state, person) === 'working' &&
      !work?.away && work?.dwell > 0 && work.careAction === action &&
      !work.path.length && members.some(part => part.id === work.post?.id);
  });
  if (activeKeeper) return {ok:false, message:activeKeeper.name + 'がこの水域で同じ作業を担当中だよ。'};
  return completeCare(state, environment(state, members), action);
}

// Once per game day, an observed, healthy display animal approaches its species' adult reference.
function growAnimal(state, animal, tankSize) {
  const species = SPECIES[animal.species];
  const remaining = species.adultLengthCm - animal.lengthCm;
  if (remaining <= 0 || tankSize < species.minTank || animal.health <= B.health[0] ||
      animal.stress >= B.stress[0] || animal.hunger >= B.hunger[0]) return;
  const increment = Math.max(.1, remaining * B.dailyGrowthFraction);
  animal.lengthCm = Math.min(species.adultLengthCm, Math.round((animal.lengthCm + increment) * 10) / 10);
  observeAnimal(state, animal);
}

function stepDisplay(state, e, deteriorate, acclimating, newDay) {
  const deltaT = clamp(e.targetTemperature - e.temperature, -B.temperatureStep, B.temperatureStep);
  e.temperature += deltaT;
  if (deteriorate && e.count) {
    const waste = B.baseWaste + B.densityWaste * e.density;
    e.quality = clamp(e.quality - waste * (1.2 - e.filtration / 125));
  }
  for (const member of e.members) {
    const record = tankRecord(member);
    member.quality = e.quality;
    record.temperature = e.temperature;
    record.targetTemperature = e.targetTemperature;
    if (deteriorate && e.count && !acclimating)
      member.durability = clamp((member.durability ?? 100) - B.wearPerHour * e.density);
  }
  let critical = false;
  const habitats = newDay && deteriorate && e.count && e.quality > B.quality[0] && e.density <= 1
    ? new Map(e.members.map(tank => [tank.id, EQUIPMENT[tank.type].capacity])) : null;
  for (const animal of e.animals) {
    if (!deteriorate) continue;
    animal.hunger = clamp(animal.hunger + B.hungerPerHour);
    const thermal = temperatureGap(animal, e.temperature);
    const wrongWater = SPECIES[animal.species].water !== e.water;
    const burden = Math.max(0, (animal.hunger - 60) / 30) + Math.max(0, (77 - e.quality) / 25)
      + Math.max(0, e.density - 1) + thermal / 4 + (wrongWater ? 2 : 0);
    const previous = animal.health;
    if (!acclimating) {
      animal.stress = clamp(animal.stress + clamp(burden * .8 - .35, -.35, 2));
      animal.health = clamp(animal.health + clamp(.24 - burden * .55 - Math.max(0, animal.stress - 60) / 70, -1.35, .24));
    }
    if (habitats && !wrongWater && !thermal) growAnimal(state, animal, habitats.get(animal.locationId));
    if (previous > B.health[2] && animal.health <= B.health[2]) critical = true;
  }
  return critical;
}

export function advanceCare(state) {
  initializeCare(state);
  if (!Number.isSafeInteger(state.minute)) return null;
  const clock = state.careClock;
  const deteriorate = state.mode !== 'creator' || state.creatorSettings.careDeterioration;
  let critical = null;
  while (clock.lastMinute + B.stepMinutes <= state.minute) {
    clock.lastMinute += B.stepMinutes;
    const newDay = Math.floor(clock.lastMinute / 1440) > Math.floor((clock.lastMinute - B.stepMinutes) / 1440);
    eachWaterGroup(state, members => {
      const e = environment(state, members);
      if (stepDisplay(state, e, deteriorate, clock.lastMinute <= clock.graceUntil, newDay)) critical ??= e.id;
    });
    clock.graceUntil = Math.max(clock.lastMinute, clock.graceUntil);
  }
  // The reserve is a protected holding environment. No deterioration, free
  // meals, recovery, expenses or unobserved keeper jobs are simulated there.
  return critical;
}

export function exhibitCareBonus(state, tank) {
  const e = tankCare(state, tank);
  if (!e.count) return 0;
  const experience = e.health * .45 + e.quality * .35 + e.compatibility * .20;
  const interest = speciesInterest(new Set(e.animals.map(animal => animal.species)));
  const bonus = clamp(Math.round((experience - 70) / 5 + 4 * interest * experience / 100), -10, 10);
  if (state.mode === 'creator') return bonus;
  const concern = e.animals.reduce((sum, animal) => sum + displayConcern(animal.health, e.quality), 0) / e.count;
  return bonus - Math.round(45 * concern);
}
