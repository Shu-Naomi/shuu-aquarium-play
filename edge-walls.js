// North, east, south, west, in map coordinates (before isometric projection).
const outward = [[0,-1], [1,0], [0,1], [-1,0]];
const THICKNESS = .10;

export function isPartitionDoor(type) { return type === 'partitionDoor' || type === 'staffDoor'; }
export function isEdgeType(type) { return type === 'wallTile' || type === 'wallTank' || isPartitionDoor(type); }

export function isEdgeWall(item) {
  if (!item || !isEdgeType(item.type)) return false;
  return item.type !== 'wallTile' || item.edge === true || ['new','stock','move','rotate'].includes(item.kind);
}

// The returned anchor is the smaller-coordinate endpoint of the shared edge.
// A wall and the opposite side of its neighbouring tile have the same key.
export function wallLine(item) {
  const {x, y, rot = 0} = item;
  return {x: rot === 1 ? x + 1 : x, y: rot === 2 ? y + 1 : y, vertical: rot % 2 === 1};
}

export function edgeKey(item) {
  const line = wallLine(item);
  return (line.vertical ? 'v' : 'h') + line.x + ',' + line.y;
}

export function besideWall(item) {
  const [dx, dy] = outward[item.rot ?? 0];
  return [{x:item.x, y:item.y}, {x:item.x + dx, y:item.y + dy}];
}

export function edgeBounds(item) {
  const {x, y, vertical} = wallLine(item);
  return vertical ? {x:x - THICKNESS / 2, y, w:THICKNESS, h:1}
    : {x, y:y - THICKNESS / 2, w:1, h:THICKNESS};
}

export function wallSideAt(xFraction, yFraction) {
  const distances = [yFraction, 1 - xFraction, 1 - yFraction, xFraction];
  return distances.indexOf(Math.min(...distances));
}

export const WALL_HALF_THICKNESS = THICKNESS / 2;
