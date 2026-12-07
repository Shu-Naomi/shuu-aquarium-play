// The reception counter, cash balance and closed monthly report remain the books of record.
// Keep just enough to recover daily receipts, long-term records and the last twelve closeouts.
import { exhibitionStatistics } from './animal-care.js';
import { isCreator } from './modes.js';
import { dateParts, nextSettlement, visitorDemand, visitorSatisfaction } from './simulation.js';
import { nextLoanPayment } from './operations.js';
import { monthlyFeedCost } from './care-supplies.js';

const DAY = 1440;
const MONTHS_KEPT = 12;
const dayIndex = minute => Math.floor(minute / DAY);
const monthIndex = date => (date.year - 1) * 12 + date.month - 1;
const count = n => Number.isSafeInteger(n) && n >= 0;
const money = Number.isSafeInteger;
const optional = (n, valid) => n === null || valid(n);
const diff = (now, before) => now == null || before == null ? null : now - before;
const highest = (a, b) => a === null ? b : b === null ? a : Math.max(a, b);
const beats = (now, previous) => now !== null && previous !== null && now > previous;

function ledgerRow(report, admissions = report?.visitors) {
  if (!report || !Number.isSafeInteger(report.year) || report.year < 1 ||
      !Number.isInteger(report.month) || report.month < 1 || report.month > 12) return null;
  return {
    year:report.year, month:report.month,
    revenue:count(report.revenue) ? report.revenue : null,
    expenses:count(report.expenses) ? report.expenses : null,
    profit:money(report.profit) ? report.profit : null,
    visitors:count(admissions) ? admissions : null
  };
}

function newHistory(state, fresh) {
  const date = dateParts(state.minute);
  const saved = ledgerRow(state.monthlyReport);
  const last = saved && monthIndex(saved) < monthIndex(date) ? saved : null;
  const previous = last && monthIndex(last) + 1 === monthIndex(date) ? last : null;
  // An old mid-month game can have its entire current month's receipt count, but no split by day.
  const unopened = !state.hasOpened && date.year === 1 && date.month === 1 && date.day === 1;
  const midnight = state.minute % DAY === 0;
  const monthExact = fresh || unopened || count(state.monthAdmissions) || (midnight && date.day === 1);
  const paid = state.monthAdmissions ?? 0;
  // dayBase is the monthly receipt counter at the beginning of this day.
  const allReceiptsToday = monthExact && (date.day === 1 || paid === 0);
  const dayBase = allReceiptsToday ? 0 : midnight ? paid : null;
  const priorMonthsKnown = monthIndex(date) === 0 || (monthIndex(date) === 1 && previous?.visitors != null);
  const reviewsExact = fresh || unopened || count(state.ratedVisits) || (midnight && date.day === 1);
  const previousCash = previous && money(state.monthlyReport.cash) ? state.monthlyReport.cash : null;
  return {
    since:state.minute, day:dayIndex(state.minute), dayBase, yesterday:null,
    dayPeak:null, monthPeak:last?.visitors ?? null, revenuePeak:last?.revenue ?? null,
    monthExact, reviewsExact, totalExact:monthExact && priorMonthsKnown,
    priorVisitors:last?.visitors ?? (monthExact && priorMonthsKnown ? 0 : null),
    openingCash:fresh ? state.cash : previousCash,
    months:last ? [last] : []
  };
}

export function initializeStatusHistory(state, fresh = false) {
  if (isCreator(state)) return;
  if (fresh || !state.statusHistory) state.statusHistory = newHistory(state, fresh);
}

function dailyCount(history, day, paid) {
  return history.day === day && history.dayBase !== null && paid >= history.dayBase ? paid - history.dayBase : null;
}

// Called at midnight before the monthly books are cleared, even when the simulation fast-forwards.
export function closeStatusDay(state) {
  const h = state.statusHistory, day = dayIndex(state.minute), paid = state.monthAdmissions;
  h.yesterday = dailyCount(h, day - 1, paid);
  h.dayPeak = highest(h.dayPeak, h.yesterday);
  h.day = day;
  h.dayBase = paid;
}

export function closeStatusMonth(state) {
  const h = state.statusHistory, report = state.monthlyReport;
  const row = ledgerRow(report, h.monthExact ? report.visitors : null);
  h.months.push(row);
  if (h.months.length > MONTHS_KEPT) h.months.shift();
  h.monthPeak = highest(h.monthPeak, row.visitors);
  h.revenuePeak = highest(h.revenuePeak, row.revenue);
  if (h.priorVisitors !== null || h.monthExact || report.visitors > 0) {
    h.priorVisitors = (h.priorVisitors ?? 0) + report.visitors;
  }
  h.monthExact = true;
  h.reviewsExact = true;
  h.openingCash = report.cash;
  h.dayBase = 0;
}

export function validStatusHistory(state) {
  const h = state.statusHistory;
  if (h === undefined) return true;
  if (isCreator(state) || !h || !count(h.since) || h.since > state.minute || !count(h.day) ||
      h.day > dayIndex(state.minute) || h.day < dayIndex(h.since) ||
      ![h.dayBase,h.yesterday,h.dayPeak,h.monthPeak,h.revenuePeak].every(n => optional(n, count)) ||
      !optional(h.openingCash, money) || !optional(h.priorVisitors,count) ||
      typeof h.monthExact !== 'boolean' || typeof h.reviewsExact !== 'boolean' || typeof h.totalExact !== 'boolean' ||
      h.totalExact && !h.monthExact || !Array.isArray(h.months) || h.months.length > MONTHS_KEPT) return false;
  let last = -1;
  const now = monthIndex(dateParts(state.minute));
  return h.months.every(row => {
    if (!row || !Number.isSafeInteger(row.year) || row.year < 1 || !Number.isInteger(row.month) ||
        row.month < 1 || row.month > 12 || ![row.revenue,row.expenses,row.visitors].every(n => optional(n,count)) ||
        !optional(row.profit,money)) return false;
    const index = monthIndex(row);
    if (index <= last || index >= now) return false;
    last = index;
    return true;
  });
}

// A dashboard read never books a transaction. Cash change includes building and financing,
// while profit follows the existing ledger. Only consecutive closed months enter the profit comparison.
export function statusDashboard(state) {
  if (isCreator(state)) return null;
  const date = dateParts(state.minute), h = state.statusHistory ?? newHistory(state, false);
  const last = h.months.at(-1);
  const previous = last && monthIndex(last) + 1 === monthIndex(date) ? last : null;
  const paid = state.monthAdmissions ?? 0;
  const today = dailyCount(h, dayIndex(state.minute), paid);
  const yesterday = h.day === dayIndex(state.minute) ? h.yesterday : null;
  const month = h.monthExact ? paid : null;
  const penultimate = h.months.at(-2);
  const precedingProfit = previous && penultimate && monthIndex(penultimate) + 1 === monthIndex(previous) ?
    penultimate.profit : null;
  const bill = nextSettlement(state), loan = nextLoanPayment(state);
  const { species, animals, exhibitHealth, waterQuality } = exhibitionStatistics(state);
  const history = h.months.map(row => ({...row}));
  return {
    date, since:h.since, exhibits:{species, animals},
    finance:{
      cash:state.cash, available:state.cash - bill.total, cashChange:diff(state.cash,h.openingCash),
      revenue:state.revenue, expenses:state.expenses, bookedProfit:state.profit, profit:state.profit - bill.accrued,
      previousRevenue:previous?.revenue ?? null, revenueChange:diff(state.revenue,previous?.revenue),
      revenueRecord:highest(h.revenuePeak,state.revenue), revenueNewRecord:beats(state.revenue,h.revenuePeak),
      previousProfit:previous?.profit ?? null, profitChange:diff(previous?.profit,precedingProfit),
      accrued:bill.accrued, feedCost:monthlyFeedCost(state), settlement:bill.total, upkeep:bill.upkeep, payroll:bill.payroll,
      loanBalance:state.debt ?? 0, loanPrincipal:loan.principal, loanInterest:loan.interest, history
    },
    visitors:{
      present:state.visitors.length, today, yesterday, dayChange:diff(today,yesterday),
      month, previousMonth:previous?.visitors ?? null, monthChange:diff(month,previous?.visitors),
      total:h.priorVisitors !== null || h.monthExact || paid > 0 ? (h.priorVisitors ?? 0) + paid : null,
      totalExact:h.totalExact,
      dayRecord:highest(h.dayPeak,today), monthRecord:highest(h.monthPeak,month),
      todayRecord:beats(today,h.dayPeak), monthNewRecord:beats(month,h.monthPeak), history
    },
    rating:{
      satisfaction:visitorSatisfaction(state), reviews:h.reviewsExact || state.ratedVisits > 0 ? (state.ratedVisits ?? 0) : null,
      reviewsExact:h.reviewsExact, exhibitHealth, waterQuality, ...visitorDemand(state)
    }
  };
}
