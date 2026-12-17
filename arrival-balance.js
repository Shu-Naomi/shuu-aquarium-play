import { CATALOG, landBounds, openingAccess, usePositions, visitorReachability } from './model.js';
import { jointGroup } from './joint-tanks.js';
import { staffAssignments } from './staff-assignments.js';
import { growthDemandFactors } from './venue-growth.js';
import { publicityFactor, publicityInterval } from './publicity.js';
import { MAX_VISITORS } from './modes.js';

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
  const interval = Math.round(10 * b.baseInterval / (facilities * growthFactor)) / 10;
  const regularInterval = Math.max(b.minInterval, Math.min(b.maxInterval, interval));
  const campaignFactor = publicityFactor(state);
  const arrivalInterval = publicityInterval(regularInterval,campaignFactor);
  return {stockedExhibits, staffedDesks, capacity, arrivalInterval, regularInterval, campaignFactor, queueCapacity:b.baseQueue + b.queuePerDesk * staffedDesks,
    rankFactor, popularityFactor, awarenessFactor, growthFactor};
}
