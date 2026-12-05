import { BUILD_CATEGORIES } from './economy.js';
import { isCreator } from './modes.js';

const dayOf = state => Math.floor(state.minute / 1440);
const emptySales = () => ({units:0, revenue:0, cost:0});
const isStore = type => BUILD_CATEGORIES.shops.types.includes(type);

// Receipts stay with the facility ID for the whole month, including after sale or storage.
export function recordCommercialSale(state, item, revenue, cost) {
  if (isCreator(state)) return;
  const day = dayOf(state);
  const ledger = state.commercialLedger ??= {day, facilities:[]};
  if (ledger.day !== day) {
    ledger.day = day;
    for (const facility of ledger.facilities) facility.day = emptySales();
  }
  let account = ledger.facilities.find(facility => facility.id === item.id);
  if (!account) {
    account = {id:item.id, type:item.type, day:emptySales(), month:emptySales()};
    ledger.facilities.push(account);
  }
  for (const period of [account.day, account.month]) {
    period.units++;
    period.revenue += revenue;
    period.cost += cost;
  }
  // Consigned goods become a cash expense only when a visitor buys one.
  state.cash += revenue - cost;
  state.profit += revenue - cost;
  state.revenue += revenue;
  state.expenses += cost;
}

export function getFacilitySales(state, id) {
  const ledger = state.commercialLedger;
  const facility = ledger?.facilities.find(f => f.id === id);
  return {
    today: facility && ledger.day === dayOf(state) ? {...facility.day} : emptySales(),
    month: facility ? {...facility.month} : emptySales()
  };
}

export function monthlyCommerce(state) {
  const totals = emptySales();
  const accounts = new Map();
  for (const item of state.items) {
    if (isStore(item.type)) accounts.set(item.id, {id:item.id, type:item.type, ...emptySales()});
  }
  for (const entry of state.commercialLedger?.facilities ?? []) {
    const sale = entry.month;
    accounts.set(entry.id, {id:entry.id, type:entry.type, ...sale});
    totals.units += sale.units;
    totals.revenue += sale.revenue;
    totals.cost += sale.cost;
  }
  // Admission is the only other revenue source in this release. All v0.4.5
  // revenue was admission, irrespective of fare changes or the mix of tickets.
  return {admissionRevenue:state.revenue - totals.revenue, ...totals, facilities:[...accounts.values()]};
}

const validAmount = n => Number.isSafeInteger(n) && n >= 0;
const validSales = sales => sales && validAmount(sales.units) && validAmount(sales.revenue) && validAmount(sales.cost);
function validateAndSum(entries, monthly) {
  if (!Array.isArray(entries)) return null;
  const ids = new Set(), sum = emptySales();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) || !isStore(entry.type)) return null;
    const sale = monthly ? entry.month : entry;
    if (!validSales(sale)) return null;
    if (monthly && (!validSales(entry.day) || entry.day.units > sale.units ||
        entry.day.revenue > sale.revenue || entry.day.cost > sale.cost)) return null;
    ids.add(entry.id);
    sum.units += sale.units;
    sum.revenue += sale.revenue;
    sum.cost += sale.cost;
  }
  return validSales(sum) ? sum : null;
}

export function validCommercialLedger(state) {
  const ledger = state.commercialLedger;
  const closed = state.monthlyReport?.commerce;
  if (isCreator(state)) return ledger === undefined && closed === undefined;
  if (ledger !== undefined) {
    if (!ledger || !validAmount(ledger.day) || ledger.day > dayOf(state)) return false;
    const sum = validateAndSum(ledger.facilities, true);
    if (!sum || sum.revenue > state.revenue || sum.cost > state.expenses) return false;
  }
  if (closed !== undefined) {
    if (!validSales(closed) || !validAmount(closed.admissionRevenue)) return false;
    const sum = validateAndSum(closed.facilities, false);
    if (!sum || closed.units !== sum.units || closed.revenue !== sum.revenue || closed.cost !== sum.cost ||
        closed.admissionRevenue + sum.revenue !== state.monthlyReport.revenue ||
        sum.cost > state.monthlyReport.expenses) return false;
  }
  return true;
}
