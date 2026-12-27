import { BUILD_CATEGORIES } from './economy.js';
import { fairActive } from './harbor-study.js';
import { isCreator } from './modes.js';

const dayOf = state => Math.floor(state.minute / 1440);
const emptySales = () => ({units:0, revenue:0, cost:0});
const isStore = type => BUILD_CATEGORIES.shops.types.includes(type);
const emptyTickets = () => ({count:0, base:0, revenue:0});

function currentLedger(state){
  const day=dayOf(state);
  const ledger=state.commercialLedger ??= {day,facilities:[]};
  if(ledger.day!==day){
    ledger.day=day;
    for(const facility of ledger.facilities)facility.day=emptySales();
  }
  return ledger;
}

// The admission transaction already credited the guest's actual payment.
// Keep the quoted fare here so the monthly books can explain the difference.
export function recordDirectorAdmission(state,baseFare,actualRevenue,mode){
  if(isCreator(state) || !['manual','skip'].includes(mode))return;
  const ledger=currentLedger(state);
  const service=ledger.receptionService ??= {};
  const line=service[mode] ??= emptyTickets();
  line.count++;
  line.base+=baseFare;
  line.revenue+=actualRevenue;
}

function ticketTotals(service){
  const all=emptyTickets();
  for(const line of Object.values(service)){
    all.count+=line.count;all.base+=line.base;all.revenue+=line.revenue;
  }
  return all;
}

// Receipts stay with the facility ID for the whole month, including after sale or storage.
export function recordCommercialSale(state, item, revenue, cost, directorReceipt = null, fromDisplay = false) {
  if (isCreator(state)) return;
  if (item.type==='shop' && directorReceipt?.mode!=='waste' && fairActive(state)) state.harbor.fair.sales++;
  const ledger = currentLedger(state);
  let account = ledger.facilities.find(facility => facility.id === item.id);
  if (!account) {
    account = {id:item.id, type:item.type, day:emptySales(), month:emptySales()};
    ledger.facilities.push(account);
  }
  for (const period of [account.day, account.month]) {
    if (directorReceipt?.mode !== 'waste') {
      period.units++;
      if (fromDisplay && item.type==='shop') period.fromDisplay=(period.fromDisplay??0)+1;
    }
    if (directorReceipt) {
      const byMode = period.director ??= {};
      const receipt = byMode[directorReceipt.mode] ??= {count:0, base:0, revenue:0, cost:0};
      receipt.count++;
      receipt.base += directorReceipt.mode === 'waste' ? 0 : directorReceipt.price;
      receipt.revenue += revenue;
      receipt.cost += cost;
    }
    period.revenue += revenue;
    period.cost += cost;
  }
  // Consigned stock is paid once when sold or discarded.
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
  const report={admissionRevenue:state.revenue-totals.revenue,...totals,facilities:[...accounts.values()]};
  const service=state.commercialLedger?.receptionService;
  if(service){
    const tickets=ticketTotals(service);
    report.receptionAdjustment=tickets.revenue-tickets.base;
    report.admissionRevenue-=report.receptionAdjustment;
    report.receptionService=Object.fromEntries(Object.entries(service).map(([mode,line])=>[mode,{...line}]));
  }
  return report;
}

const validAmount = n => Number.isSafeInteger(n) && n >= 0;
function validTickets(service,admissionsPaid,admissionsCount){
  if(!service || typeof service!=='object' || Array.isArray(service))return false;
  for(const [mode,line] of Object.entries(service)){
    if(!['manual','skip'].includes(mode) || !line || !validAmount(line.count) || !line.count ||
        !validAmount(line.base) || !validAmount(line.revenue))return false;
  }
  const totals=ticketTotals(service);
  return totals.count>0 && totals.count<=admissionsCount && validAmount(totals.base) &&
    validAmount(totals.revenue) && totals.revenue<=admissionsPaid;
}
function validSales(sales) {
  if (!sales || !validAmount(sales.units) || !validAmount(sales.revenue) || !validAmount(sales.cost)) return false;
  if (sales.fromDisplay !== undefined && (!validAmount(sales.fromDisplay) || sales.fromDisplay > sales.units)) return false;
  if (sales.director === undefined) return true;
  if (!sales.director || typeof sales.director !== 'object' || Array.isArray(sales.director)) return false;
  let units=0, revenue=0, cost=0;
  for (const [mode, entry] of Object.entries(sales.director)) {
    if (!['manual','skip','waste'].includes(mode) || !entry ||
        ![entry.count,entry.base,entry.revenue,entry.cost].every(validAmount)) return false;
    if (mode === 'waste' && (entry.base || entry.revenue)) return false;
    if (mode !== 'waste') units += entry.count;
    revenue += entry.revenue; cost += entry.cost;
  }
  return units <= sales.units && revenue <= sales.revenue && cost <= sales.cost;
}
function validateAndSum(entries, monthly) {
  if (!Array.isArray(entries)) return null;
  const ids = new Set(), sum = emptySales();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) || !isStore(entry.type)) return null;
    const sale = monthly ? entry.month : entry;
    if (!validSales(sale)) return null;
    if (monthly && (!validSales(entry.day) || entry.day.units > sale.units || (entry.day.fromDisplay??0) > (sale.fromDisplay??0) ||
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
    if(ledger.receptionService!==undefined &&
        !validTickets(ledger.receptionService,state.revenue-sum.revenue,state.monthAdmissions))return false;
  }
  if (closed !== undefined) {
    if (!validSales(closed) || !validAmount(closed.admissionRevenue)) return false;
    const sum = validateAndSum(closed.facilities, false);
    const adjustment=closed.receptionAdjustment ?? 0;
    if(closed.receptionService!==undefined){
      if(!validTickets(closed.receptionService,closed.admissionRevenue+adjustment,state.monthlyReport.visitors))return false;
      const totals=ticketTotals(closed.receptionService);
      if(adjustment!==totals.revenue-totals.base)return false;
    }else if(closed.receptionAdjustment!==undefined)return false;
    if (!sum || closed.units !== sum.units || closed.revenue !== sum.revenue || closed.cost !== sum.cost ||
        closed.admissionRevenue + adjustment + sum.revenue !== state.monthlyReport.revenue ||
        sum.cost > state.monthlyReport.expenses) return false;
  }
  return true;
}
