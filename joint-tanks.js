// Port order on the shared map: north, east, south, west. A connection
// requires a port on each side of the boundary and compatible water.
const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ports = {
  jointStraight: [3, 1],
  jointCurve: [0, 1]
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
    const cells = new Map();
    for (const e of items) if (isJoint(e.type)) cells.set(e.x + ',' + e.y, e);
    index = { count: items.length, cells };
    tileIndexes.set(items, index);
  }
  return index.cells;
}

export function jointNeighbors(items, item) {
  if (!isJoint(item.type)) return [];
  const index = jointIndex(items);
  return jointPorts(item.type, item.rot).map(side => {
    const [dx, dy] = steps[side];
    const other = index.get((item.x + dx) + ',' + (item.y + dy));
    if (!other || (other.id !== undefined && other.id === item.id) ||
        (other.water ?? '海水') !== (item.water ?? '海水')) return null;
    return jointPorts(other.type, other.rot).includes((side + 2) & 3) ? other : null;
  });
}

export function jointMask(items, item) {
  if (!isJoint(item.type)) return 0;
  const sides = jointPorts(item.type, item.rot);
  const [first, second] = jointNeighbors(items, item);
  return (first ? 1 << sides[0] : 0) | (second ? 1 << sides[1] : 0);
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
  jointCurve: [...arc(.18), ...arc(.82).reverse()]
};
const outlines = Object.fromEntries(Object.entries(shapes).map(([key, shape]) =>
  [key, [0, 1, 2, 3].map(rot => shape.map(([x, y]) => turnPoint(x, y, rot)))]));
export function jointOutline(type, rot) {
  return outlines[type][rot & 3];
}

// Exact border coordinates: only the two cross-sections are port faces.
export function jointEndSide([x, y], [u, v]) {
  if (y === 0 && v === 0) return 0;
  if (x === 1 && u === 1) return 1;
  if (y === 1 && v === 1) return 2;
  if (x === 0 && u === 0) return 3;
  return -1;
}
