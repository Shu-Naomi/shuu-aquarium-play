import { supportsService } from './modes.js';
// All three director stations use the same prices for an actually delivered order.
export const SERVICE_GRADES=Object.freeze({
  perfect:{label:'PERFECT',multiplier:1.5},great:{label:'GREAT',multiplier:1.25},
  success:{label:'GOOD',multiplier:1.1},auto:{label:'AUTO',multiplier:1},
  skip:{label:'SKIP',multiplier:.8},failure:{label:'FAILED',multiplier:.6}
});
export const serviceGrade=grade=>({grade,multiplier:SERVICE_GRADES[grade].multiplier});
export const serviceRoles=['counter','shop','restaurant'];
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const optionalCount=(obj,key)=>obj[key]===undefined||whole(obj[key]);

const MAX_COMBO = 99;
const MAX_COMBO_PERCENT = 15;
const maxMultiplier = SERVICE_GRADES.perfect.multiplier + MAX_COMBO_PERCENT / 100;

// This completed delivery earns the step it reaches. Waiting for the next
// visitor never spends or decays the streak.
function nextServiceCombo(current, grade) {
  return ['perfect','great','success'].includes(grade) ? Math.min(MAX_COMBO,current+1) : 0;
}

function payoutForCombo(base, grade, combo) {
  const comboPercent = combo >= 10 ? MAX_COMBO_PERCENT : combo >= 5 ? 10 : combo >= 3 ? 5 : 0;
  const gradeMultiplier = SERVICE_GRADES[grade].multiplier;
  const gradePercent = Math.round(100 * gradeMultiplier);
  const totalPercent = gradePercent + comboPercent;
  // Round only the final receipt to yen. Its bonus is the actual difference
  // from the same sale without the streak, including for odd-priced goods.
  const revenue = Math.round(base * totalPercent / 100);
  const comboBonus = revenue - Math.round(base * gradePercent / 100);
  return {combo, comboPercent, comboBonus, gradeMultiplier, multiplier:totalPercent/100, revenue};
}

export function servicePayout(shift, base, grade) {
  return payoutForCombo(base,grade,nextServiceCombo(shift.combo??0,grade));
}

export function validReceiptBonus(receipt) {
  const fields=['combo','comboPercent','comboBonus','gradeMultiplier'];
  if (!fields.some(key=>Object.hasOwn(receipt,key))) return true; // previous save format
  if (!whole(receipt.base) || !whole(receipt.combo) || receipt.combo>MAX_COMBO ||
      !Object.hasOwn(SERVICE_GRADES,receipt.grade) || !['manual','skip'].includes(receipt.mode)) return false;
  if ((receipt.mode==='skip') !== (receipt.grade==='skip') || receipt.grade==='auto' ||
      (receipt.combo>0) !== (nextServiceCombo(0,receipt.grade)>0)) return false;
  const expected=payoutForCombo(receipt.base,receipt.grade,receipt.combo);
  return Object.entries(expected).every(([key,value])=>receipt[key]===value) &&
    receipt.adjustment===receipt.revenue-receipt.base;
}

export function markServiceAction(state,order,correct) {
  const shift=state.directorShift;
  if (!shift || state.speed===0 || (!shift.orders.includes(order) &&
      !shift.orders.some(o=>o.side===order) && !shift.prep?.includes(order))) return;
  shift.attempts=(shift.attempts??0)+1;
  if (correct) shift.successes=(shift.successes??0)+1;
  else {
    shift.combo=0;
    order.mistakes=Math.min(3,(order.mistakes??0)+1);
  }
}

export function finishServiceScore(shift,grade) {
  if (grade!=='skip') {
    shift.judged=(shift.judged??0)+1;
    if (grade!=='failure' && grade!=='waste') shift.passed=(shift.passed??0)+1;
  }
  shift.combo=nextServiceCombo(shift.combo??0,grade);
  shift.peakCombo=Math.max(shift.peakCombo??0,shift.combo);
}

export function newReceptionTotals() {
  return {baseSales:0,salesBonus:0,discount:0,skipped:0,unserved:0,recovered:0};
}

// The guest has already paid. These counters explain the shift's income
// without adding it to the aquarium cash a second time.
export function recordReceptionPayout(shift,base,revenue,mode) {
  const totals=shift.receptionTotals;
  if (!totals) return;
  totals.baseSales+=base;
  totals.salesBonus+=Math.max(0,revenue-base);
  totals.discount+=Math.max(0,base-revenue);
  if (mode==='skip') totals.skipped++;
}

function receptionSummary(shift) {
  const totals=shift.receptionTotals;
  // v0.4.27 captured the actual receipts, but not a per-shift fare split.
  return {baseSales:totals?.baseSales??null,salesBonus:totals?.salesBonus??null,
    discount:totals?.discount??null,skipped:totals?.skipped??null,recovered:totals?.recovered??null,
    handled:totals?(shift.served??0)+totals.unserved:null,failed:(shift.judged??0)-(shift.passed??0)};
}

export function serviceSummary(state,item) {
  const shift=state.directorShift, role=item?.type??shift?.type;
  const record=state.directorRecords?.[role], bestSales=record?.bestSales??0, bestCombo=record?.bestCombo??0;
  const active=shift && shift.type===role && (!item || item.id===shift.facilityId);
  if (!active && record?.last) return {...(role==='counter'?receptionSummary(record.last):{}),...record.last,bestCombo,bestSales};
  const s=active?shift:{}, attempts=s.attempts??0, successes=s.successes??0, judged=s.judged??0, passed=s.passed??0;
  const peakCombo=s.peakCombo??0, revenue=s.revenue??0;
  return {combo:s.combo??0,peakCombo,bestCombo:Math.max(bestCombo,peakCombo),bestSales:Math.max(bestSales,revenue),
    revenue,served:s.served??0,attempts,successes,judged,passed,
    accuracy:attempts?Math.round(100*successes/attempts):null,successRate:judged?Math.round(100*passed/judged):null,
    multiplier:s.lastResult?.multiplier??1,newBestSales:revenue>bestSales,newBestCombo:peakCombo>bestCombo,
    waiting:s.orders?.length??0,...(role==='counter'?receptionSummary(s):{})};
}

export function closeServiceScore(state,endReason) {
  const shift=state.directorShift, last=serviceSummary(state);
  if (shift.type==='counter' && endReason) last.endReason=endReason;
  const records=state.directorRecords??={};
  records[shift.type]={bestSales:last.bestSales,bestCombo:last.bestCombo,last};
}

// Each successful retry requires both a mistaken input and a passed order.
function validRecoveries(n,score) {
  return whole(n) && n<=(score.passed??0) && n<=(score.attempts??0)-(score.successes??0);
}

export function validShiftScore(shift) {
  const t=shift.receptionTotals;
  if (t!==undefined && (shift.type!=='counter' || !t ||
      !['baseSales','salesBonus','discount','skipped','unserved'].every(k=>whole(t[k])) ||
      (t.recovered!==undefined && !validRecoveries(t.recovered,shift)) ||
      t.baseSales+t.salesBonus-t.discount!==shift.revenue || t.discount>t.baseSales ||
      t.skipped>shift.served || t.unserved>(shift.judged??0)-(shift.passed??0))) return false;
  return ['combo','peakCombo','attempts','successes','judged','passed'].every(k=>optionalCount(shift,k)) &&
    (shift.combo??0)<=(shift.peakCombo??0) && (shift.peakCombo??0)<=99 &&
    (shift.successes??0)<=(shift.attempts??0) && (shift.passed??0)<=(shift.judged??0);
}

function validReceptionResult(last) {
  if (last.recovered!=null && !validRecoveries(last.recovered,last)) return false;
  if (last.endReason!==undefined && !['closed','last-admission'].includes(last.endReason)) return false;
  if (last.baseSales===undefined) return true; // saved before receipt totals existed
  if (!whole(last.failed) || last.failed!==last.judged-last.passed) return false;
  if (last.baseSales===null) return [last.salesBonus,last.discount,last.skipped,last.handled].every(n=>n===null);
  return [last.baseSales,last.salesBonus,last.discount,last.skipped,last.handled].every(whole) &&
    last.baseSales+last.salesBonus-last.discount===last.revenue && last.discount<=last.baseSales &&
    last.skipped<=last.served && last.handled===last.judged+last.skipped;
}

export function validServiceRecords(state) {
  const records=state.directorRecords;
  if (records===undefined) return true;
  if (!supportsService(state) || !records || typeof records!=='object' || Array.isArray(records)) return false;
  return Object.entries(records).every(([role,r])=>{
    const last=r?.last;
    return serviceRoles.includes(role) && whole(r.bestSales) && whole(r.bestCombo) && r.bestCombo<=99 &&
      last && validShiftScore(last) && (role!=='counter' || validReceptionResult(last)) &&
      ['served','revenue','waiting','bestSales','bestCombo'].every(k=>whole(last[k])) &&
      last.revenue<=r.bestSales && last.peakCombo<=r.bestCombo && last.waiting===0 &&
      [last.accuracy,last.successRate].every(n=>n===null || (whole(n) && n<=100)) &&
      typeof last.newBestSales==='boolean' && typeof last.newBestCombo==='boolean' &&
      Number.isFinite(last.multiplier) && last.multiplier>=0 && last.multiplier<=maxMultiplier;
  });
}
