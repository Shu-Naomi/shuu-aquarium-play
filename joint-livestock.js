// Keep fish in one real segment's inventory. Joined segments share spare room
// and the exhibit readout; disconnection never creates a copy or an overfull segment.
import { isJoint, jointCenterline, jointGroup, jointNeighbors } from './joint-tanks.js';

const layouts = new WeakMap();

export function tankContents(items, tank, capacityOf) {
  const members = jointGroup(items, tank);
  let capacity = 0;
  let totalQuality = 0;
  for (const member of members) {
    const volume = capacityOf(member);
    capacity += volume;
    totalQuality += volume * (member.quality ?? 100);
  }
  return {
    members, capacity,
    quality: capacity ? Math.round(totalQuality / capacity) : 100,
    fish: members.length === 1 ? tank.fish : members.flatMap(member => member.fish)
  };
}

export function transferPool(items, tank, species, direction, capacityOf) {
  const members = jointGroup(items, tank);
  const member = direction === 'in'
    ? members.find(part => part.fish.length < capacityOf(part))
    : members.find(part => part.fish.includes(species));
  if (!member) return null;
  const route = layouts.get(items)?.get(tank);
  if (route) route.seconds = NaN;
  return member.fish;
}

// Every component has exactly two ports per segment and forms a line or a ring.
// Trace it once per installed layout, independently of the segment the camera draws first.
function swimRoute(items, tank) {
  let routes = layouts.get(items);
  if (!routes) {
    routes = new Map();
    layouts.set(items, routes);
  }
  if (routes.has(tank)) return routes.get(tank);
  if (!items.includes(tank)) return null; // Unconfirmed previews do not change the live route.
  const group = jointGroup(items, tank).sort((a, b) => a.y - b.y || a.x - b.x);
  const end = group.find(part => jointNeighbors(items, part).includes(null));
  let part = end ?? group[0];
  let entry = end ? jointNeighbors(items, end).indexOf(null) : 0;
  const route = { sections: [], ring: !end, seconds: NaN, byTank: new Map() };
  for (let n = 0; part && n < group.length; n++) {
    route.sections.push({ part, entry });
    route.byTank.set(part, []);
    routes.set(part, route);
    const next = jointNeighbors(items, part)[1 - entry];
    if (next) entry = jointNeighbors(items, next).indexOf(part);
    part = next;
  }
  return route;
}

function drawPositions(route, seconds) {
  for (const fish of route.byTank.values()) fish.length = 0;
  const count = route.sections.length;
  // Leave space to turn before a closed glass end. A ring has no end caps.
  const margin = route.ring ? 0 : .14;
  const length = count - 2 * margin;
  for (let home = 0; home < count; home++) {
    const owner = route.sections[home].part;
    const serial = parseInt(owner.id?.split('-').pop(), 10) || 0;
    for (let i = 0; i < owner.fish.length; i++) {
      const seed = (serial * 131 + i * 379) % 997;
      const speed = .18 + (seed % 23) * .007;
      const forward = seed % 2 === 0 ? 1 : -1;
      const period = route.ring ? length : length * 2;
      const distance = home + (i + .5) / owner.fish.length + seconds * speed * forward;
      const phase = ((distance % period) + period) % period;
      const returning = !route.ring && phase >= length;
      const along = margin + (returning ? period - phase : phase);
      const section = Math.min(count - 1, Math.floor(along));
      const {part, entry} = route.sections[section];
      const t = entry === 0 ? along - section : 1 - (along - section);
      const p = jointCenterline(part.type, part.rot, t);
      const before = jointCenterline(part.type, part.rot, Math.max(0, t - .001));
      const after = jointCenterline(part.type, part.rot, Math.min(1, t + .001));
      const span = Math.hypot(after.x - before.x, after.y - before.y);
      const dx = (after.x - before.x) / span, dy = (after.y - before.y) / span;
      const orientation = entry === 0 ? 1 : -1;
      const direction = (returning ? -forward : forward) * orientation;
      const lane = orientation * (.08 * Math.sin(seed) + .024 * Math.sin(seconds * 1.5 + seed));
      route.byTank.get(part).push({
        species: owner.fish[i], x: p.x - dy * lane, y: p.y + dx * lane,
        dx: dx * direction, dy: dy * direction,
        facing: (dx - dy) * direction >= 0 ? 1 : -1,
        depth: .48 + .18 * Math.sin(seed + seconds * .7), seed
      });
    }
  }
  route.seconds = seconds;
}

export function jointSwimmers(items, tank, seconds) {
  if (!isJoint(tank.type)) return [];
  const route = swimRoute(items, tank);
  if (!route) return [];
  if (route.seconds !== seconds) drawPositions(route, seconds);
  return route.byTank.get(tank);
}
