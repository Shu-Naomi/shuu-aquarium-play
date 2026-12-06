import { CARE_PROFILES } from './care-balance.js';
import { isCreator } from './modes.js';

// Game balance: one sealed pack of each diet accompanies an aquarium's first pantry.
export const FEEDS = {
  flakes: { name: 'フレーク飼料', packSize: 48, price: 480 },
  pellets: { name: '沈下性ペレット', packSize: 36, price: 720 },
  frozen: { name: '冷凍飼料', packSize: 32, price: 1280 }
};
const diets = Object.keys(FEEDS);
const units = value => Number.isSafeInteger(value) && value >= 0;

function newPantry() {
  return {
    stocks: Object.fromEntries(diets.map(key => [key, FEEDS[key].packSize])),
    autoOrder: true, monthCost: 0
  };
}

export function validFeedSupplies(state) {
  const pantry = state.feedSupplies;
  if (pantry !== undefined && (!pantry || !pantry.stocks || typeof pantry.autoOrder !== 'boolean' ||
      !units(pantry.monthCost) || (isCreator(state) && pantry.monthCost !== 0) ||
      !diets.every(key => units(pantry.stocks[key])))) return false;
  const latch = state.criticalCareAnimals;
  return (latch === undefined || (Array.isArray(latch) && latch.every(id => typeof id === 'string'))) &&
    (state.careAlertTankId === undefined || typeof state.careAlertTankId === 'string');
}

export function feedSummary(state) {
  const pantry = state.feedSupplies ?? newPantry();
  const required = Object.fromEntries(diets.map(key => [key, 0]));
  for (const tank of state.items) {
    for (const species of tank.fish ?? []) {
      const profile = CARE_PROFILES[species];
      if (profile) required[profile.diet] += profile.portion;
    }
  }
  return { stocks: { ...pantry.stocks }, autoOrder: pantry.autoOrder, monthCost: pantry.monthCost, required };
}

export const monthlyFeedCost = state => state.feedSupplies?.monthCost ?? 0;

export function closeFeedMonth(state) {
  const amount = monthlyFeedCost(state);
  if (state.feedSupplies) state.feedSupplies.monthCost = 0;
  return amount;
}

export function setAutoFeedOrder(state, enabled) {
  if (typeof enabled !== 'boolean') return '自動発注の設定を選んでね。';
  (state.feedSupplies ??= newPantry()).autoOrder = enabled;
  return '';
}

// Quote the entire delivery before charging or releasing any stock. The same
// quote is used when a keeper considers a visit and when the meal is served.
function deliveryCost(state, pantry, packs) {
  let cost = 0;
  for (const key of diets) {
    const number = packs[key] ?? 0;
    if (!units(number) || !units(pantry.stocks[key] + number * FEEDS[key].packSize)) return null;
    cost += number * FEEDS[key].price;
  }
  if (isCreator(state) || !cost) return 0;
  return units(cost) && units(pantry.monthCost + cost) && cost <= state.cash ? cost : null;
}

function deliver(state, pantry, packs, cost) {
  if (cost) {
    state.cash -= cost;
    state.expenses += cost;
    state.profit -= cost;
    pantry.monthCost += cost;
  }
  for (const key of diets) pantry.stocks[key] += (packs[key] ?? 0) * FEEDS[key].packSize;
  state.feedSupplies = pantry;
}

export function buyFeedPack(state, key) {
  if (!Object.hasOwn(FEEDS, key)) return '飼料を選んでね。';
  const pantry = state.feedSupplies ?? newPantry();
  const packs = { [key]: 1 };
  const cost = deliveryCost(state, pantry, packs);
  if (cost === null) return '飼料を仕入れる資金か在庫を確認してね。';
  deliver(state, pantry, packs, cost);
  return '';
}

function planMeal(state, demand) {
  if (!demand || !Object.keys(demand).every(key => Object.hasOwn(FEEDS, key) && units(demand[key]))) return null;
  const pantry = state.feedSupplies ?? newPantry();
  const packs = {};
  for (const key of diets) {
    const shortage = (demand[key] ?? 0) - pantry.stocks[key];
    if (shortage <= 0) continue;
    if (!pantry.autoOrder) return null;
    packs[key] = Math.ceil(shortage / FEEDS[key].packSize);
  }
  const cost = deliveryCost(state, pantry, packs);
  return cost === null ? null : { pantry, packs, cost };
}

export const canSupplyFeed = (state, demand) => planMeal(state, demand) !== null;

export function consumeFeed(state, demand) {
  const meal = planMeal(state, demand);
  if (!meal) return false;
  const { pantry, packs, cost } = meal;
  deliver(state, pantry, packs, cost);
  for (const key of diets) pantry.stocks[key] -= demand[key] ?? 0;
  return true;
}
