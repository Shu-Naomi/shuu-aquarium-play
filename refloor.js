import { BUILD_CATEGORIES } from './economy.js';
import { buildCost, CATALOG, defaultItem } from './model.js';

// Swapping two walkable one-cell floors keeps the support under a wall intact.
function isTile(type) {
  return BUILD_CATEGORIES.floors.types.includes(type) && CATALOG[type].w === 1 &&
    CATALOG[type].h === 1 && !CATALOG[type].solid.length;
}

function quote(state, id, type) {
  const old = state.items.find(e => e.id === id);
  if (!isTile(old?.type) || !isTile(type)) return {error:'張り替える床と新しい床材を選んでね。'};
  if (old.type === type) return {error:'今と違う床材を選んでね。'};
  const removal = buildCost(state, {kind:'remove', id}).cost;
  const price = buildCost(state, {kind:'new', type}).cost;
  return {old, removal, price, cost:removal + price};
}

export function refloorCost(state, id, type) {
  return quote(state, id, type).cost ?? 0;
}

export function refloor(state, id, type) {
  if (state.bankrupt || state.setupStage !== 'ready') return '今は床を張り替えられないよ。';
  const {old, removal, price, cost, error} = quote(state, id, type);
  if (error) return error;
  if (cost > 0 && state.cash < cost) return '張り替えに必要な資金が足りないよ。';

  const tile = defaultItem(id, type, old.x, old.y, old.rot);
  tile.purchasePrice = price;
  if (old.backyard) tile.backyard = true;
  const stored = {...old, id:'eq-' + state.nextId++};
  delete stored.backyard;
  state.stock.push(stored);
  state.items = state.items.map(item => item === old ? tile : item);
  state.cash -= cost;
  state.expenses += removal;
  state.profit -= removal;
  state.layoutVersion++;
  return '';
}
