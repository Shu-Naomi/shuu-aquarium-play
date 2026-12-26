import { CATALOG, landBounds, openingAccess, usePositions, visitorReachability } from './model.js';
import { jointGroup } from './joint-tanks.js';
import { staffAssignments } from './staff-assignments.js';
import { growthDemandFactors } from './venue-growth.js';
import { publicityFactor, publicityInterval } from './publicity.js';
import { SPECIES } from './species-catalog.js';
import { CARE_BALANCE, displayConcern } from './care-balance.js';
import { MAX_VISITORS, isCreator } from './modes.js';

// Provisional capacity and arrival rules. Durations are simulated minutes per arrival attempt.
export const ARRIVAL_BALANCE = Object.freeze({
  baseCapacity:4, areaPerPlace:48, exhibitSlots:2, maxExhibitSlots:7,
  deskSlots:2, maxDeskSlots:4, baseQueue:3, queuePerDesk:2,
  minGrowth:.85, maxGrowth:1.85, extraExhibitBonus:.05, maxExtraExhibits:4,
  extraDeskBonus:.10, maxExtraDesks:2, baseInterval:16, minInterval:8, maxInterval:20
});
const layouts = new WeakMap();

function arrivalLayout(state) {
  const previous = layouts.get(state);
  if (previous?.items === state.items && previous.version === state.layoutVersion) return previous;
  const {inside, deskPoint} = openingAccess(state);
  const layout = {items:state.items, version:state.layoutVersion, groups:[], counters:new Set()};
  if (inside && deskPoint) {
    const reachable = visitorReachability(state, {x:inside.x + .5, y:inside.y + .5});
    const hasApproach = item => usePositions(state, item).some(reachable);
    const seen = new Set();
    for (const item of state.items) {
      if (item.type === 'counter' && hasApproach(item)) layout.counters.add(item);
      if (!CATALOG[item.type]?.capacity || seen.has(item)) continue;
      const group = jointGroup(state.items, item);
      for (const member of group) seen.add(member);
      if (group.some(hasApproach)) layout.groups.push(group);
    }
  }
  layouts.set(state, layout);
  return layout;
}

// Count species, not heads or individual segments of a joined tank.
// A change to stock or animal care takes effect without invalidating the map.
export function exhibitDraw(state) {
  const neutral = {variety:0, feature:null, featureId:null, exhibitFactor:1, careFactor:1};
  if (isCreator(state)) return neutral;
  const {groups} = arrivalLayout(state);
  const visible = new Map();
  for (const group of groups) {
    const quality = Math.min(...group.map(part => part.quality ?? CARE_BALANCE.initialQuality));
    for (const part of group) if (part.fish.length) visible.set(part.id, quality);
  }
  if (!visible.size) return neutral;
  const seen = new Set();
  let feature = null, featureId = null;
  let concern = 0, displayed = 0;
  for (const animal of state.animals ?? []) {
    const quality = visible.get(animal.locationId);
    if (quality == null) continue;
    concern += displayConcern(animal.health, quality);
    displayed++;
    if (quality < CARE_BALANCE.quality[0] || animal.health < CARE_BALANCE.health[0] || animal.stress >= CARE_BALANCE.stress[0]) continue;
    const species = SPECIES[animal.species];
    if (!species) continue;
    seen.add(species.id);
    if (species.rarity >= 3 && (!feature || species.rarity > feature.rarity)) {
      feature = species;
      featureId = animal.locationId;
    }
  }
  const variety = seen.size;
  const bonus = Math.min(4,Math.max(0,variety-1))*3 + (feature ? 10 : 0);
  // Every visible fish counts once, even in a multi-segment tank. At the
  // worst extreme retain the same admission opportunity as an empty hall.
  const careFactor = displayed ? 1 - .65 * concern / displayed : 1;
  return {variety, feature:feature?.name ?? null, featureId, exhibitFactor:(100+bonus)/100, careFactor};
}

export function arrivalConditions(state) {
  const {groups, counters} = arrivalLayout(state);
  // Fish transfers and roster edits can change capacity without moving any walls.
  const stockedExhibits = groups.filter(group => group.some(item => item.fish.length)).length;
  let staffedDesks = 0;
  if (counters.size && state.staff.some(person => person.role === '受付係')) {
    for (const item of staffAssignments(state).values()) if (counters.has(item)) staffedDesks++;
  }
  const {w,h} = landBounds(state);
  const b = ARRIVAL_BALANCE;
  const space = Math.max(0, Math.floor(w * h / b.areaPerPlace) - 1);
  const exhibitSlots = Math.min(b.maxExhibitSlots, b.exhibitSlots * stockedExhibits);
  const deskSlots = Math.min(b.maxDeskSlots, b.deskSlots * staffedDesks);
  const capacity = counters.size ? Math.min(MAX_VISITORS, b.baseCapacity + space + exhibitSlots + deskSlots) : 0;
  const {rankFactor, popularityFactor, awarenessFactor} = growthDemandFactors(state);
  const growthFactor = Math.min(b.maxGrowth, Math.max(b.minGrowth, rankFactor * popularityFactor * awarenessFactor));
  const facilities = 1 + b.extraExhibitBonus * Math.min(b.maxExtraExhibits, Math.max(0, stockedExhibits - 1))
    + b.extraDeskBonus * Math.min(b.maxExtraDesks, Math.max(0, staffedDesks - 1));
  const draw = exhibitDraw(state);
  const interval = Math.round(10 * b.baseInterval / (facilities * growthFactor * draw.exhibitFactor)) / 10;
  const regularInterval = Math.max(b.minInterval, Math.min(b.maxInterval, interval));
  const campaignFactor = publicityFactor(state);
  const arrivalInterval = publicityInterval(regularInterval,campaignFactor);
  return {...draw, stockedExhibits, staffedDesks, capacity, arrivalInterval, regularInterval, campaignFactor, queueCapacity:b.baseQueue + b.queuePerDesk * staffedDesks,
    rankFactor, popularityFactor, awarenessFactor, growthFactor};
}
