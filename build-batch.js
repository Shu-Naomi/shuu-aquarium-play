import { commitBuild } from './model.js';
import { BUILD_TYPES } from './economy.js';
import { wallLine } from './edge-walls.js';

// New purchases replace the item list and advance the balance, ID and layout
// revision. Existing equipment, visitors, stock and reserves stay read-only
// while the proposed purchases are checked against one another.
export function planPurchases(state, drafts) {
  if (!Array.isArray(drafts) || drafts.length === 0) {
    return { error: '置きたいマスをタップしてね。' };
  }
  if (state.setupStage !== 'ready') return { error: '最初に入場ドアを確定してね。' };
  const plan = { ...state };
  // Only a successful placement occupies its space in the preview. This lets
  // later unrelated pieces keep their own status after an earlier collision.
  const problems = drafts.map(draft => {
    if (draft?.kind !== 'new' || !BUILD_TYPES.includes(draft.type)) {
      return '連続して建築できる設備を選んでね。';
    }
    return commitBuild(plan, draft);
  });
  const error = problems.find(Boolean);
  return error ? { error, problems } : { plan, problems };
}

export function validateBatch(state, drafts) {
  return planPurchases(state, drafts).error || '';
}

export function commitBatch(state, drafts) {
  const { plan, error } = planPurchases(state, drafts);
  if (error) return error;
  state.items = plan.items;
  state.cash = plan.cash;
  state.nextId = plan.nextId;
  state.layoutVersion++;
  return '';
}

// Walk grid boundaries in pointer order even when one event crosses several
// tiles. At an exact corner, include one elbow so a painted line stays joined.
export function strokeGridPoints(from, to, step) {
  const ix = Math.floor(from.x / step), iy = Math.floor(from.y / step);
  const endX = Math.floor(to.x / step), endY = Math.floor(to.y / step);
  const dx = to.x - from.x, dy = to.y - from.y;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const tx = dx ? step / Math.abs(dx) : Infinity;
  const ty = dy ? step / Math.abs(dy) : Infinity;
  let x = ix, y = iy;
  let nextX = dx ? ((ix + (sx > 0 ? 1 : 0)) * step - from.x) / dx : Infinity;
  let nextY = dy ? ((iy + (sy > 0 ? 1 : 0)) * step - from.y) / dy : Infinity;
  const cells = [{x: (x + .5) * step, y: (y + .5) * step}];
  while (x !== endX || y !== endY) {
    if (x !== endX && (y === endY || nextX <= nextY)) {
      x += sx;
      nextX += tx;
    } else {
      y += sy;
      nextY += ty;
    }
    cells.push({x: (x + .5) * step, y: (y + .5) * step});
  }
  return cells;
}


// A stroke follows connected edges. The dead zone around a vertex lets a
// finger round the corner without also purchasing a short spur past it.
export function strokeWallEdges(guide, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const samples = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / .16);
  const edges = [guide.edge];
  for (let i = 1; i <= samples; i++) {
    const x = from.x + dx * i / samples, y = from.y + dy * i / samples;
    const line = wallLine(guide.edge);
    const along = line.vertical ? y : x, normal = line.vertical ? x : y;
    const start = line.vertical ? line.y : line.x, axis = line.vertical ? line.x : line.y;
    const corner = Math.round(along);
    const turning = line.vertical ? Math.abs(dx) > Math.abs(dy) : Math.abs(dy) > Math.abs(dx);
    if (turning && (corner === start || corner === start + 1) && Math.abs(along - corner) <= .32 &&
        Math.abs(normal - axis) >= .33 && Math.abs(normal - guide.normal) >= .28) {
      const next = normal < axis ? axis - 1 : axis;
      if (line.vertical) {
        guide.edge = {x: next, y: along < corner ? corner - 1 : corner, rot: along < corner ? 2 : 0};
      } else {
        guide.edge = {x: along < corner ? corner - 1 : corner, y: next, rot: along < corner ? 1 : 3};
      }
      guide.normal = along;
    } else {
      const advance = along > start + 1.32 ? 1 : along < start - .32 ? -1 : 0;
      if (!advance) continue;
      const edge = guide.edge;
      guide.edge = {x: edge.x + (line.vertical ? 0 : advance),
        y: edge.y + (line.vertical ? advance : 0), rot: edge.rot};
      guide.normal = normal;
    }
    edges.push(guide.edge);
  }
  return edges;
}
