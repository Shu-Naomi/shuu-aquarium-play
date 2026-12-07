// A shift repeats weekly. Salaries are monthly contracts, including paid days off.
import { EQUIPMENT, STAFF_SALARIES } from './economy.js';
import { isCreator } from './modes.js';

export const STAFF_TERMS = Object.freeze({
  minSalary:50_000,maxSalary:2_000_000,minStart:7,maxStart:12,minHours:4,maxHours:12,maxDaysOff:4,
  startHour:9,hours:9,daysOff:2,breakMinutes:30,breakThreshold:6,checkpoint:15,
  tanksPerKeeper:3,guestsPerDesk:12,
  fatiguePerMinute:43,extraFatigue:43,restRecovery:27,breakRecovery:100,holidayRecovery:40,
  stressPerMinute:4,overloadStress:28,underpaidStress:24,noHolidayStress:24,longShiftStress:14,
  restCalming:8,breakCalming:30,holidayCalming:24
});
const B=STAFF_TERMS;
const DAY=1440, WEEKDAYS=['月','火','水','木','金','土','日'];
const REST_OFFSETS=[0,1,3,5];
const phaseNames={working:'勤務中',break:'休憩中',off:'勤務時間外',holiday:'休日'};
const statKeys=['workedMinutes','breakMinutes','overloadMinutes','restedMinutes'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const between=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const dayAt=minute=>Math.floor(minute/DAY);
const totals=()=>({workedMinutes:0,breakMinutes:0,overloadMinutes:0,restedMinutes:0});
const newDay=day=>({day,...totals(),measuredMinutes:0,salaryMinutes:0,hoursMinutes:0,daysOffMinutes:0,assignedMinutes:0});

export function salaryFor(person){
  return Number.isFinite(person.salary)? Math.max(0,person.salary) : STAFF_SALARIES[person.role]??200_000;
}
function baseContract(state,person){
  let slot=0;
  for(const letter of person.id)slot=(slot*31+letter.charCodeAt(0))>>>0;
  const joined=person.profile?.joinedMinute ?? person.profile?.trackedSince ?? state.minute;
  return {startHour:B.startHour,hours:B.hours,daysOff:B.daysOff,
    restAnchor:(dayAt(joined)+2+slot%4)%7,breakSlot:slot%3};
}
export function initializeStaffConditions(state,person){
  if(isCreator(state))return;
  person.contract??=baseContract(state,person);
  person.attendance??={lastMinute:state.minute,fatigueUnits:5000,stressUnits:3000,overloaded:false,shiftDays:0,
    totals:totals(),today:newDay(dayAt(state.minute)),dayRecord:null};
}
function isHoliday(contract,weekday){
  for(let i=0;i<contract.daysOff;i++)if((contract.restAnchor+REST_OFFSETS[i])%7===weekday)return true;
  return false;
}
function breakAt(c){
  if(c.hours<B.breakThreshold)return null;
  return c.startHour*60+30*(Math.floor(c.hours)-1+c.breakSlot-1);
}
function phaseAt(c,minute){
  if(isHoliday(c,dayAt(minute)%7))return 'holiday';
  const local=minute%DAY;
  if(local<c.startHour*60 || local>=(c.startHour+c.hours)*60)return 'off';
  const pause=breakAt(c);
  return pause!==null&&local>=pause&&local<pause+B.breakMinutes?'break':'working';
}
export function staffShiftPhase(state,person,minute=state.minute){
  if(isCreator(state)||!person?.contract)return 'working';
  return phaseAt(person.contract,minute);
}
function strainByRole(state,minute){
  const demand={'飼育員':0,'受付係':0,'販売員':0,'料理人':0};
  for(const item of state.items){
    if(EQUIPMENT[item.type]?.capacity && item.fish.length)demand['飼育員']++;
    if(item.durability<=0||item.commerce?.enabled===false)continue;
    if(item.type==='counter')demand['受付係']++;
    if(item.type==='shop'||item.type==='arcade')demand['販売員']++;
    if(item.type==='restaurant')demand['料理人']++;
  }
  demand['飼育員']=Math.ceil(demand['飼育員']/B.tanksPerKeeper);
  demand['受付係']=Math.max(demand['受付係'],Math.ceil(state.visitors.length/B.guestsPerDesk));
  const available={};
  for(const person of state.staff)if(staffShiftPhase(state,person,minute)==='working'){
    available[person.role]=(available[person.role]??0)+1;
  }
  for(const role of Object.keys(demand))demand[role]=demand[role]>(available[role]??0);
  return demand;
}
function morale(person,contract,a){
  const desired=person.profile?.desiredSalary || STAFF_SALARIES[person.role] || 200_000;
  const fatigue=Math.round(a.fatigueUnits/1000),stress=Math.round(a.stressUnits/1000);
  const salarySatisfaction=clamp(Math.round(75+85*(salaryFor(person)/desired-1)),0,100);
  const assignmentSatisfaction=person.profile?.preferredRole && person.profile.preferredRole!==person.role?44:90;
  const workplaceSatisfaction=clamp(Math.round(85+6*(contract.daysOff-2)-4*(contract.hours-9)-
    fatigue*.24-stress*.28-(a.overloaded?8:0)),0,100);
  const retention=clamp(Math.round(salarySatisfaction*.28+workplaceSatisfaction*.42+assignmentSatisfaction*.18+
    (100-stress)*.12),0,100);
  const retirementRisk=clamp(Math.round(78-retention+Math.max(0,stress-35)*.25+Math.max(0,fatigue-60)*.15),0,100);
  return {fatigue,stress,salarySatisfaction,workplaceSatisfaction,assignmentSatisfaction,retention,retirementRisk};
}

// Simulation checkpoints are on a 15-minute grid; every shift, break and day boundary lands on that grid.
// Contract edits first close the partial interval on the original terms.
export function advanceStaffAttendance(state){
  if(isCreator(state)||!state.hasOpened||!state.staff.length)return;
  const now=state.minute, day=dayAt(now);
  let pressure;
  for(const person of state.staff){
    if(!person.attendance)initializeStaffConditions(state,person);
    const a=person.attendance,c=person.contract;
    if(now<=a.lastMinute)continue;
    // A discontinuous external clock change carries no evidence of work in the skipped span.
    const start=Math.max(a.lastMinute,now-B.checkpoint), dt=now-start;
    const workDay=dayAt(start);
    if(a.today.day!==workDay)a.today=newDay(workDay);
    const phase=phaseAt(c,start);
    const working=phase==='working',breaking=phase==='break',holiday=phase==='holiday';
    if(working)pressure??=strainByRole(state,start);
    const overloaded=working&&!!pressure[person.role];
    const field=working?'workedMinutes':breaking?'breakMinutes':'restedMinutes';
    if(working && a.today.workedMinutes===0)a.shiftDays++;
    a.today[field]+=dt;a.totals[field]+=dt;
    a.today.measuredMinutes+=dt;
    a.today.salaryMinutes+=dt*salaryFor(person);
    a.today.hoursMinutes+=dt*c.hours;
    a.today.daysOffMinutes+=dt*c.daysOff;
    if(!person.profile?.preferredRole||person.profile.preferredRole===person.role)a.today.assignedMinutes+=dt;
    if(overloaded){a.today.overloadMinutes+=dt;a.totals.overloadMinutes+=dt;}
    const stamina=person.profile?.skills?.stamina??50, resilience=person.profile?.skills?.resilience??50;
    const wanted=person.profile?.desiredSalary||salaryFor(person)||1;
    const underpay=clamp(1-salaryFor(person)/wanted,0,1);
    const fatigueRate=working?Math.round((B.fatiguePerMinute+(overloaded?B.extraFatigue:0))*(1.2-stamina/250)):
      -(breaking?B.breakRecovery:holiday?B.holidayRecovery:B.restRecovery);
    const stressRate=working?Math.round((B.stressPerMinute+(overloaded?B.overloadStress:0)+
      underpay*B.underpaidStress+(c.daysOff===0?B.noHolidayStress:0)+(c.hours>9?B.longShiftStress:0))*(1.2-resilience/250)):
      -(breaking?B.breakCalming:holiday?B.holidayCalming:B.restCalming);
    a.fatigueUnits=clamp(a.fatigueUnits+dt*fatigueRate,0,100_000);
    a.stressUnits=clamp(a.stressUnits+dt*stressRate,0,100_000);
    a.overloaded=overloaded;
    a.lastMinute=now;
    if(workDay!==day){
      a.dayRecord=a.today;
      a.today=newDay(day);
    }
  }
}
export function staffConditionSnapshot(state,person){
  const c=person.contract??baseContract(state,person);
  const a=person.attendance??{fatigueUnits:0,stressUnits:0,overloaded:false,shiftDays:0,totals:totals()};
  const phase=staffShiftPhase(state,person);
  const breakStart=breakAt(c);
  return {salary:salaryFor(person),startHour:c.startHour,hours:c.hours,endHour:c.startHour+c.hours,
    daysOff:c.daysOff,holidayLabel:WEEKDAYS.filter((_,i)=>isHoliday(c,i)).join('・')||'なし',
    breakStart,breakEnd:breakStart===null?null:breakStart+B.breakMinutes,phase,phaseLabel:phaseNames[phase],
    ...morale(person,c,a),...a.totals,shiftDays:a.shiftDays,overloaded:phase==='working'&&a.overloaded};
}
export function staffConditionEfficiency(state,person){
  const a=person?.attendance;
  if(!a||isCreator(state))return 1;
  return clamp(1-Math.max(0,a.fatigueUnits-25_000)/260_000-
    Math.max(0,a.stressUnits-25_000)/320_000,.65,1);
}

// A common denominator for minute fractions of every permitted 4–12 hour contract.
// This preserves whole yen exactly across changes, employee departures and both daily closes.
const PAY_UNITS=27_720*60, CLOSE=18*60;
const defaultHours={startHour:B.startHour,hours:B.hours};
function earnedUnits(rate,c,minuteOfDay){
  const minutes=c.hours*60;
  const elapsed=clamp(minuteOfDay-c.startHour*60,0,minutes);
  return rate*elapsed*(PAY_UNITS/minutes);
}
function rosterUnits(state,minuteOfDay){
  return state.staff.reduce((sum,p)=>sum+earnedUnits(salaryFor(p),p.contract??defaultHours,minuteOfDay),0);
}
function payBook(state,day,afterClose){
  if(state.staffPayBook?.day===day)return state.staffPayBook;
  // Pre-update saves past closing already booked the default 09–18 contracts once.
  return {day,offset:0,posted:afterClose?rosterUnits(state,CLOSE):0};
}
export function recordPayrollChange(state,oldRate,newRate,oldContract=defaultHours,newContract=oldContract){
  if(isCreator(state)||!state.hasOpened||!Number.isSafeInteger(state.minute))return;
  // The caller still has the old roster on the floor. Include this partial interval
  // before a hire, departure or change of role alters the remaining staff's workload.
  advanceStaffAttendance(state);
  const minute=state.minute%DAY;
  const difference=earnedUnits(oldRate,oldContract??defaultHours,minute)-earnedUnits(newRate,newContract??defaultHours,minute);
  if(!difference)return;
  const book=payBook(state,dayAt(state.minute),minute>=CLOSE);
  book.offset+=difference;
  state.staffPayBook=book;
}
export function forecastStaffPayroll(state,monthDays,daysAfterToday,monthlyRate){
  const book=payBook(state,dayAt(state.minute),state.minute%DAY>=CLOSE);
  const restToday=Math.max(0,monthlyRate*PAY_UNITS+book.offset-book.posted);
  const dailyUnits=Math.floor((restToday+(state.staffPayFraction??0))/PAY_UNITS);
  return (state.pendingPayroll??0)+Math.floor(((state.payrollRemainder??0)+dailyUnits+daysAfterToday*monthlyRate)/monthDays);
}
export function postStaffPayroll(state,day,monthDays,atMidnight=false){
  const book=payBook(state,day,atMidnight);
  const earned=rosterUnits(state,atMidnight?DAY:CLOSE)+book.offset;
  const units=Math.max(0,earned-book.posted)+(state.staffPayFraction??0);
  const numerator=state.payrollRemainder+Math.floor(units/PAY_UNITS);
  const yen=Math.floor(numerator/monthDays);
  state.staffPayFraction=units%PAY_UNITS;
  state.payrollRemainder=numerator%monthDays;
  state.monthPayroll+=yen;
  state.pendingPayroll+=yen;
  if(atMidnight)delete state.staffPayBook;
  else {book.posted=earned;state.staffPayBook=book;}
}
export function setStaffConditions(state,id,patch){
  if(isCreator(state)||state.bankrupt||state.setupStage!=='ready')return '経営中の職員の勤務条件を選んでね。';
  const person=state.staff.find(member=>member.id===id);
  if(!person||!patch||typeof patch!=='object')return '在籍中の職員を選んでね。';
  if(person.salary!==patch.salary && patch.salary!==undefined && !between(patch.salary,B.minSalary,B.maxSalary))
    return '月給は5万円から200万円までの整数で指定してね。';
  if(patch.startHour!==undefined&&!between(patch.startHour,B.minStart,B.maxStart))return '開始時刻は7時から12時の間で選んでね。';
  if(patch.hours!==undefined&&!between(patch.hours,B.minHours,B.maxHours))return '勤務時間は4～12時間で選んでね。';
  if(patch.daysOff!==undefined&&!between(patch.daysOff,0,B.maxDaysOff))return '休日は週0～4日で選んでね。';
  if(patch.role!==undefined && !Object.hasOwn(STAFF_SALARIES,patch.role))return '実装済みの担当職種を選んでね。';
  initializeStaffConditions(state,person);
  const nextContract={...person.contract};
  for(const key of ['startHour','hours','daysOff'])if(patch[key]!==undefined)nextContract[key]=patch[key];
  const previousSalary=salaryFor(person);
  recordPayrollChange(state,previousSalary,patch.salary??previousSalary,person.contract,nextContract);
  person.contract=nextContract;
  if(patch.salary!==undefined)person.salary=patch.salary;
  if(patch.role!==undefined&&patch.role!==person.role){
    // Legacy salaries could be implicit in the job title. Reassignment keeps the actual contract.
    person.salary??=previousSalary;
    person.role=patch.role;
    delete person.assignmentId;delete person.workCue;
  }
  return '';
}
function validDaily(t){
  return validTotals(t) && between(t.measuredMinutes,0,DAY) &&
    t.measuredMinutes===t.workedMinutes+t.breakMinutes+t.restedMinutes && Number.isSafeInteger(t.salaryMinutes) &&
    t.salaryMinutes>=0 && between(t.assignedMinutes,0,t.measuredMinutes) &&
    between(t.hoursMinutes,0,B.maxHours*t.measuredMinutes) && between(t.daysOffMinutes,0,B.maxDaysOff*t.measuredMinutes);
}
function validTotals(t){
  return t && statKeys.every(k=>Number.isSafeInteger(t[k])&&t[k]>=0) && t.overloadMinutes<=t.workedMinutes;
}
export function validStaffConditions(state){
  const book=state.staffPayBook,day=dayAt(state.minute);
  if(book!==undefined && (isCreator(state)||!book||book.day!==day||!Number.isSafeInteger(book.offset)||
    !between(book.posted,0,Number.MAX_SAFE_INTEGER)||rosterUnits(state,DAY)+book.offset<book.posted))return false;
  if(state.staffPayFraction!==undefined && (isCreator(state)||!between(state.staffPayFraction,0,PAY_UNITS-1)))return false;
  return state.staff.every(person=>{
    const c=person.contract,a=person.attendance;
    if(c===undefined&&a===undefined)return true;
    if(isCreator(state)||!c||!a)return false;
    return between(c.startHour,B.minStart,B.maxStart)&&between(c.hours,B.minHours,B.maxHours)&&
      between(c.daysOff,0,B.maxDaysOff)&&between(c.restAnchor,0,6)&&between(c.breakSlot,0,2)&&
      between(a.lastMinute,0,state.minute)&&between(a.fatigueUnits,0,100_000)&&between(a.stressUnits,0,100_000)&&
      typeof a.overloaded==='boolean'&&between(a.shiftDays,0,day+1)&&validTotals(a.totals)&&
      a.today && a.today.day===dayAt(a.lastMinute)&&validDaily(a.today)&&
      (a.dayRecord===null||validDaily(a.dayRecord)&&Number.isSafeInteger(a.dayRecord.day)&&
        a.dayRecord.day>=0&&a.dayRecord.day<a.today.day);
  });
}
