// Port order on the shared map: north, east, south, west. A connection
// requires a port on each side of the boundary and compatible water.
import { edgeKey, isEdgeWall } from './edge-walls.js';

const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ports = {
  jointStraight: [3, 1],
  jointCurve: [0, 1],
  jointHub: [0, 1, 2, 3]
};
const tileIndexes = new WeakMap();
export const isJoint = type => Object.hasOwn(ports, type);
export const jointAvailable = state => state.mode === 'creator' ||
  (state.mode === 'management' && state.setupStage === 'ready');

export function jointPorts(type, rot = 0) {
  return ports[type].map(side => (side + rot) & 3);
}

// Construction replaces the placement array atomically on move, rotation and
// demolition. A draft can query the installed grid without joining that array.
function jointIndex(items) {
  let index = tileIndexes.get(items);
  if (!index || index.count !== items.length) {
    const cells = new Map(), walls = new Set();
    for (const item of items) {
      if (isJoint(item.type)) cells.set(item.x + ',' + item.y, item);
      else if (isEdgeWall(item)) walls.add(edgeKey(item));
    }
    index = { count: items.length, cells, walls };
    tileIndexes.set(items, index);
  }
  return index;
}

// A four-way unit also opens the matching side of a straight unit. Existing
// straight/curve layouts only open their original two ports when loaded.
export function jointLinks(items, item) {
  if (!isJoint(item.type)) return [];
  const index = jointIndex(items), ports = jointPorts(item.type, item.rot);
  const sides = item.type === 'jointStraight' ? ports.concat([0,1,2,3].filter(side => !ports.includes(side))) : ports;
  return sides.flatMap(side => {
    const [dx, dy] = steps[side], other = index.cells.get((item.x + dx) + ',' + (item.y + dy));
    const basePort = ports.includes(side);
    if (!other || index.walls.has(edgeKey({x:item.x,y:item.y,rot:side})) || (item.id != null && other.id === item.id) || (other.water ?? '海水') !== (item.water ?? '海水'))
      return basePort ? [{side, other:null}] : [];
    const reciprocal = jointPorts(other.type, other.rot).includes((side + 2) & 3);
    const open = (basePort && reciprocal) || (item.type === 'jointHub' && other.type === 'jointStraight') ||
      (other.type === 'jointHub' && item.type === 'jointStraight');
    return open || basePort ? [{side, other:open ? other : null}] : [];
  });
}

export function jointNeighbors(items, item) {
  return jointLinks(items, item).map(link => link.other);
}

export function jointMask(items, item) {
  return jointLinks(items, item).reduce((mask, link) => link.other ? mask | (1 << link.side) : mask, 0);
}

export function orientJointDraft(items, staged, candidate) {
  if (!isJoint(candidate.type) || candidate.type === 'jointHub') return candidate;
  const previous = staged.at(-1);
  const dx = candidate.x - (previous?.x ?? NaN), dy = candidate.y - (previous?.y ?? NaN);
  const side = steps.findIndex(([x,y]) => x === dx && y === dy);
  if (side >= 0 && staged.length === 1 && previous.type === 'jointStraight' &&
      !jointMask(items,previous) && !jointPorts(previous.type,previous.rot).includes(side)) {
    staged[0] = {...previous,rot:(previous.rot+1)&3};
  }
  const adjacent = [...items, ...staged];
  let best = candidate, score = 0;
  for (let turn = 0; turn < 4; turn++) {
    const piece = {...candidate, rot:(candidate.rot+turn)&3};
    const links = jointLinks(adjacent,piece);
    const weight = links.reduce((n, {other}) => n + (other ? (other === staged.at(-1) ? 5 : 1) : 0), 0);
    if (weight > score) { best = piece; score = weight; }
  }
  return best;
}

export function jointGroup(items, item) {
  const group = [item];
  if (!isJoint(item.type)) return group;
  const seen = new Set(group);
  for (let i = 0; i < group.length; i++) {
    for (const next of jointNeighbors(items, group[i])) {
      if (next && !seen.has(next)) {
        seen.add(next);
        group.push(next);
      }
    }
  }
  return group;
}

function turnPoint(x, y, rot) {
  switch (rot & 3) {
    case 1: return [1 - y, x];
    case 2: return [1 - x, 1 - y];
    case 3: return [y, 1 - x];
    default: return [x, y];
  }
}

// The bend sweeps an actual quarter circle. Both the art and the fish use
// these local coordinates, so opposite ends meet exactly at the cell border.
export function jointCenterline(type, rot, t) {
  const a = t * Math.PI / 2;
  const bend = type === 'jointCurve';
  const [x, y] = turnPoint(bend ? 1 - .5 * Math.cos(a) : t, bend ? .5 * Math.sin(a) : .5, rot);
  return { x, y };
}

function arc(radius) {
  return Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 24;
    return [i === 12 ? 1 : 1 - radius * Math.cos(a), i === 0 ? 0 : radius * Math.sin(a)];
  });
}

const shapes = {
  jointStraight: [[0, .18], [1, .18], [1, .82], [0, .82]],
  jointCurve: [...arc(.18), ...arc(.82).reverse()],
  jointHub: [[.18,0],[.82,0],[.82,.18],[1,.18],[1,.82],[.82,.82],[.82,1],[.18,1],[.18,.82],[0,.82],[0,.18],[.18,.18]]
};
const outlines = Object.fromEntries(Object.entries(shapes).map(([key, shape]) =>
  [key, [0, 1, 2, 3].map(rot => shape.map(([x, y]) => turnPoint(x, y, rot)))]));
const withArms = new Map();
export function jointOutline(type, rot, mask=0) {
  if (type !== 'jointStraight') return outlines[type][rot & 3];
  const north=!!(mask & (1<<(rot&3))), south=!!(mask & (1<<((rot+2)&3)));
  if (!north && !south) return outlines[type][rot & 3];
  const key=(rot&3) + '/' + north + south;
  if (!withArms.has(key)) {
    const path=[[0,.18]];
    if(north) path.push([.18,.18],[.18,0],[.82,0],[.82,.18]);
    path.push([1,.18],[1,.82]);
    if(south) path.push([.82,.82],[.82,1],[.18,1],[.18,.82]);
    path.push([0,.82]);
    withArms.set(key,path.map(([x,y])=>turnPoint(x,y,rot)));
  }
  return withArms.get(key);
}

// Only a cross-section on an exact cell boundary can join its neighbour.
export function jointEndSide([x, y], [u, v]) {
  if (y === 0 && v === 0) return 0;
  if (x === 1 && u === 1) return 1;
  if (y === 1 && v === 1) return 2;
  if (x === 0 && u === 0) return 3;
  return -1;
}
