// Personnel relations are settled once per simulated day, after attendance. All deadlines are game days.
import { isCreator } from './modes.js';
import { releaseStaff } from './operations.js';
import { staffConditionSnapshot, setStaffConditions } from './staff-conditions.js';

export const RELATIONS_BALANCE = Object.freeze({
  historyDays:28, goodDays:21, goodScore:82, warningDays:3, requestDays:7, answerDays:12,
  resignationDays:14, recoveryDays:3, coolingDays:14, personalTenure:120, personalSpacing:28,
  personalOdds:450, legalAfter:12, legalGrace:12, legalTrial:6, legalCooldown:35, historyEvents:24,
  compensationPerPerson:140000, maxCompensation:700000, raiseRate:.12, retentionRate:.45,
  allowanceRate:.18, maxMonthlyPay:2000000
});
const B=RELATIONS_BALANCE, DAY=1440;
const dayNow=s=>Math.floor(s.minute/DAY);
const percent=n=>Math.round(Math.max(0,Math.min(100,n)));
const amount=n=>Math.round(n/1000)*1000;
const money=n=>'¥'+n.toLocaleString('ja-JP');
const average=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length);
const reasons={pay:'給与',time:'勤務時間と休日',load:'人員配置と負担',placement:'配属職種',personal:'一身上の都合'};
const factorLabels=['給与','勤務時間・休日','人員配置','疲労・ストレス','要望への対応'];
const personalReasons=['家族の暮らしに合わせて転居を検討している','家族と過ごす時間を増やしたい','別の地域で新しい仕事に挑戦したい'];

function chance(text) {
  let h=2166136261;
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619);
  return (h>>>0)/4294967296;
}
function newLedger(day) {
  return {lastDay:day-1,history:[],events:[],lastPersonal:-1,legalCooldown:-1,legal:null,standing:null};
}
function newRelation() { return {observed:0,strain:0,severe:0,recovered:0,cooldown:-1,open:null}; }
function log(ledger,day,text) {
  ledger.events.push({day,text:text.slice(0,1023)});
  if(ledger.events.length>B.historyEvents) ledger.events.shift();
}
function spend(state,cost) {
  state.cash-=cost;state.expenses+=cost;state.profit-=cost;
}
function payTarget(p,c) { return p.profile?.desiredSalary || c.salary; }
// Use the contracts actually in force throughout the observed day. Editing the
// next shift just before midnight must not rewrite the preceding day's conditions.
function dayConditions(state,person,day) {
  const c=staffConditionSnapshot(state,person), r=person.attendance?.dayRecord;
  if(r?.day!==day || !(r.measuredMinutes>0))return c;
  const n=r.measuredMinutes;
  return {...c,salary:r.salaryMinutes/n,hours:r.hoursMinutes/n,daysOff:r.daysOffMinutes/n,
    assignmentSatisfaction:44+46*r.assignedMinutes/n};
}
function workingFacts(p,c) {
  const pay=c.salary/Math.max(1,payTarget(p,c));
  const record=p.attendance?.dayRecord;
  const overloaded=record?.workedMinutes>0 ? record.overloadMinutes/record.workedMinutes : 0;
  const heavy=c.hours>=10 || c.daysOff<.5;
  const severe=Number(pay<.65)+Number(c.hours>=10)+Number(c.daysOff<.5);
  const payProblem=pay<.78, timeProblem=c.daysOff<.5 || c.hours>=11;
  const reason=payProblem?'pay':timeProblem?'time':c.assignmentSatisfaction<48?'placement':'load';
  return {reason, severe:severe>=2, bad:payProblem || timeProblem || c.retirementRisk>=64 ||
    c.stress>=72 || c.fatigue>=78 || c.assignmentSatisfaction<48,
    factors:[percent(pay*85),percent(95-Math.max(0,c.hours-8)*10-(c.daysOff<.5?42:c.daysOff<1.5?10:0)),
      percent(100-55*overloaded-(heavy && c.fatigue>=70?12:0)),percent(100-(c.fatigue+c.stress)/2)]};
}
function openCase(p,day,kind,reason) {
  const id=[p.id,day,kind].join(':');
  return {id,kind,reason,day,deadline:day+(kind==='request'?B.answerDays:B.resignationDays),
    declined:false,roll:Math.floor(chance(id+p.profile?.personality+':offer')*100),
    motive:reason==='personal'?Math.floor(chance(id+':home')*personalReasons.length):0};
}
function resolvedReason(reason,p,c,f) {
  if(reason==='pay') return c.salary>=.94*payTarget(p,c);
  if(reason==='time') return c.daysOff>=1 && c.hours<=9;
  if(reason==='placement') return c.assignmentSatisfaction>=68;
  return !f.bad && c.fatigue<65 && c.stress<62 && (p.attendance?.dayRecord?.overloadMinutes??0)<60;
}
function closeCase(p,day) {
  p.relation.open=null;p.relation.recovered=0;p.relation.cooldown=day+B.coolingDays;
  p.relation.strain=0;
}
function employmentDay(s,p) {
  return Math.floor((p.profile?.joinedMinute??p.profile?.trackedSince??s.minute)/DAY);
}
function inspectPerson(s,p,c,f,day,ledger) {
  const rel=p.relation??=newRelation(), previousStrain=rel.strain;
  rel.observed++;
  rel.strain=f.bad?rel.strain+1:Math.max(0,rel.strain-2);
  rel.severe=f.severe?rel.severe+1:0;
  const issue=rel.open;
  if(issue) {
    const termsHelped=issue.kind==='request' && resolvedReason(issue.reason,p,c,f);
    rel.recovered=termsHelped?rel.recovered+1:0;
    if(rel.recovered>=B.recoveryDays) {
      closeCase(p,day);log(ledger,day,p.name+'の勤務記録に待遇改善が反映され、申し出が解決した。');
      return '';
    }
    if(day<issue.deadline || termsHelped)return '';
    if(issue.kind==='request') {
      rel.open=openCase(p,day,'resignation',issue.reason);
      return p.name+'が待遇改善を待った後、退職を申し出た。';
    }
    const error=releaseStaff(s,p.id,{confirmedCase:true});
    if(error)return '';
    return p.name+'が申出期間を終え、'+(issue.reason==='personal'?'一身上の都合':'労働環境を理由')+'で退職した。';
  }
  if(day<rel.cooldown)return '';
  if(rel.strain>=B.requestDays && rel.observed>=B.requestDays) {
    rel.open=openCase(p,day,'request',f.reason);
    return p.name+'から'+reasons[f.reason]+'の改善要求が届いた。';
  }
  if(rel.strain===B.warningDays && previousStrain<B.warningDays) return p.name+'の勤務負担が続いている。待遇を確認してね。';
  if(!f.bad && rel.observed>=B.personalTenure && day-employmentDay(s,p)>=B.personalTenure &&
      (ledger.lastPersonal<0 || day-ledger.lastPersonal>=B.personalSpacing) &&
      chance([s.aquariumName,p.id,day,'personal'].join('|'))<1/B.personalOdds) {
    rel.open=openCase(p,day,'resignation','personal');ledger.lastPersonal=day;
    return p.name+'から一身上の都合による退職の申し出が届いた。';
  }
  return '';
}
function inspectLegal(s,ledger,day) {
  if(s.difficulty!=='strict')return '';
  const legal=ledger.legal;
  if(!legal) {
    if(day<ledger.legalCooldown)return '';
    const affected=s.staff.filter(p=>p.relation?.severe>=B.legalAfter && p.relation.open && p.relation.open.reason!=='personal');
    if(!affected.length)return '';
    ledger.legal={stage:'notice',day,deadline:day+B.legalGrace,affected:affected.map(p=>p.id),recovered:0,
      amount:Math.min(B.maxCompensation,affected.length*B.compensationPerPerson)};
    return '労働環境について事前の是正要請が届いた。給与・勤務時間・休日の改善期限を確認してね。';
  }
  const active=s.staff.filter(p=>legal.affected.includes(p.id));
  // Leaving after a complaint does not erase a pending proceeding or its financial obligation.
  const fixed=active.length>0 && active.every(p=>{
    const c=dayConditions(s,p,day);
    return c.salary>=.8*payTarget(p,c) && c.hours<=9 && c.daysOff>=1;
  });
  legal.recovered=fixed?legal.recovered+1:0;
  if(legal.recovered>=B.recoveryDays) {
    ledger.legal=null;ledger.legalCooldown=day+B.legalCooldown;
    return '給与・勤務時間・休日の是正が確認され、労働環境に関する手続きが終了した。';
  }
  if(day<legal.deadline || fixed)return '';
  if(legal.stage==='notice') {
    legal.stage='filed';legal.deadline=day+B.legalTrial;
    return '是正期限を過ぎ、労働環境について訴訟が発生。期限までに改善が確認されると解決できる。';
  }
  spend(s,legal.amount);ledger.legal=null;ledger.legalCooldown=day+B.legalCooldown;
  return '労働環境の是正が確認できず、賠償金'+money(legal.amount)+'を当月の費用として支払った。';
}

export function closeStaffRelationsDay(state,day) {
  if(isCreator(state)||!state.hasOpened||state.bankrupt||!Number.isSafeInteger(day)||day<0||day>=dayNow(state))return '';
  const l=state.staffRelations??=newLedger(day);
  if(day<=l.lastDay)return '';
  const consecutive=day===l.lastDay+1;
  l.lastDay=day;l.history=l.history.filter(r=>r.day>day-B.historyDays);
  const factorRows=[],notices=[];
  // A single persistently mistreated employee must not disappear into the staff average.
  let serious=!!l.legal;
  for(const p of [...state.staff]) {
    if(!p.profile || !p.attendance?.dayRecord || p.attendance.dayRecord.day!==day)continue;
    const c=dayConditions(state,p,day), f=workingFacts(p,c);
    if(!consecutive && p.relation){p.relation.strain=0;p.relation.severe=0;p.relation.recovered=0;}
    const issue=p.relation?.open;
    const response=issue && issue.reason!=='personal'?Math.max(0,90-(day-issue.day)*6):100;
    factorRows.push([...f.factors,response]);
    const message=inspectPerson(state,p,c,f,day,l);
    if(p.relation.severe>=B.requestDays || (issue && issue.reason!=='personal' &&
        !issue.agreed && (issue.kind==='resignation'||day-issue.day>=B.warningDays)))serious=true;
    if(message){log(l,day,message);notices.push(message);}
  }
  if(factorRows.length) {
    const factors=factorLabels.map((_,i)=>average(factorRows.map(row=>row[i])));
    l.history.push({day,staff:factorRows.length,score:average(factors),factors,serious});
  }
  l.standing=l.history.length>=B.goodDays?average(l.history.map(r=>r.score)):null;
  const legalMessage=inspectLegal(state,l,day);
  if(serious || l.legal)l.lastConcern=day;
  if(legalMessage){log(l,day,legalMessage);notices.push(legalMessage);}
  return notices.length>1?notices[0]+' ほか'+(notices.length-1)+'件は職員画面へ。':notices[0]??'';
}

function hasEnoughCleanDays(ledger) {
  return (ledger.history.at(-B.goodDays)?.day??-1)>(ledger.lastConcern??-1);
}
export function isGoodWorkplace(state) {
  const l=state.staffRelations;
  return !isCreator(state) && !!l && !l.legal && l.standing>=B.goodScore && hasEnoughCleanDays(l);
}
export function staffMoraleFactor(state,person) {
  if(isCreator(state)||!person)return 1;
  const q=person.relation?.open;
  const penalty=q && q.reason!=='personal'?Math.min(.18,Math.max(0,dayNow(state)-q.day)*.012+(q.kind==='resignation'?.07:0)):0;
  const gain=isGoodWorkplace(state) ? .04 : 0;
  return 1+gain-penalty;
}

function offers(p,c,issue) {
  const raised=Math.min(B.maxMonthlyPay,Math.max(payTarget(p,c),amount(c.salary*(1+B.raiseRate))));
  const hours=Math.max(4,Math.min(8,c.hours-1)), daysOff=Math.min(4,Math.max(2,c.daysOff+1));
  const wage={key:'raise',label:'月給を上げる',detail:'月給 '+money(c.salary)+' → '+money(raised),patch:{salary:raised}};
  const time={key:'schedule',label:'勤務条件を改善',detail:'1日'+hours+'時間・週'+daysOff+'休に変更',patch:{hours,daysOff}};
  if(issue.kind==='request') {
    if(issue.agreed)return [];
    if(issue.reason==='pay')return raised>c.salary?[wage]:[];
    if(issue.reason==='placement')return p.role!==p.profile.preferredRole?
      [{key:'role',label:'希望職へ配属',detail:p.profile.preferredRole+'に変更（施設は再配置）',patch:{role:p.profile.preferredRole}}]:[];
    return hours!==c.hours || daysOff!==c.daysOff?[time]:[];
  }
  const choices=[{key:'accept',label:'退職を承認',detail:'承認すると退職。計上済みの給与は次回決算で支払う。'}];
  if(issue.declined)return choices;
  const bonus=Math.max(1000,amount(c.salary*B.retentionRate)), allowance=Math.max(1000,amount(c.salary*B.allowanceRate));
  choices.push({key:'bonus',label:'慰留金を提示',detail:'承諾時に一度だけ '+money(bonus)+' を支給',cost:bonus});
  if(raised>c.salary)choices.push(wage);
  if(hours!==c.hours || daysOff!==c.daysOff)choices.push(time);
  choices.push({key:'allowance',label:'特別手当を提示',detail:'承諾時に一度だけ生活支援手当 '+money(allowance)+' を支給',cost:allowance});
  return choices;
}
function acceptance(issue,option,p) {
  const personality=p.profile.personality;
  let chanceOfAccept=option.key==='bonus'?52:option.key==='allowance'?38:57;
  if(issue.reason==='personal') {
    if(issue.motive===0){chanceOfAccept-=24;if(option.key==='allowance')chanceOfAccept+=23;}
    if(issue.motive===1 && option.key==='schedule')chanceOfAccept+=25;
    if(issue.motive===2 && option.key==='raise')chanceOfAccept-=12;
  } else {
    const addresses=issue.reason==='pay'?option.key==='raise':option.key==='schedule';
    chanceOfAccept+=addresses?24:-24;
  }
  if(personality==='慎重'&&option.key==='raise' || personality==='マイペース'&&option.key==='schedule')chanceOfAccept+=12;
  if(personality==='好奇心旺盛' && issue.reason==='personal' && issue.motive===2)chanceOfAccept-=18;
  if(personality==='おだやか' || personality==='社交的')chanceOfAccept+=4;
  return issue.roll<Math.max(8,Math.min(92,chanceOfAccept));
}
export function respondStaffCase(state,id,key) {
  if(isCreator(state)||state.bankrupt||!state.staffRelations)return 'この館では職員の申し出を受け付けていないよ。';
  const p=state.staff.find(person=>person.relation?.open?.id===id);
  if(!p)return 'この申し出は対応済みだよ。';
  const q=p.relation.open, c=staffConditionSnapshot(state,p);
  const choice=offers(p,c,q).find(o=>o.key===key);
  if(!choice)return 'この申し出ではその提案を選べないよ。';
  const l=state.staffRelations,day=dayNow(state);
  if(key==='accept') {
    const error=releaseStaff(state,p.id,{confirmedCase:true});if(error)return error;
    log(l,day,p.name+'の'+(q.reason==='personal'?'一身上の都合による':'待遇を理由とした')+'退職を承認した。');
    return '';
  }
  if(choice.cost && state.cash<choice.cost)return '提案に必要な現金が不足しているよ。';
  if(q.kind==='resignation' && !acceptance(q,choice,p)){
    q.declined=true;log(l,day,p.name+'は事情を考え、今回の慰留を辞退した。');
    return '';
  }
  if(choice.patch) {
    const error=setStaffConditions(state,p.id,choice.patch);
    if(error)return error;
  }
  if(choice.cost)spend(state,choice.cost);
  if(q.kind==='request'){
    q.agreed=true;
    log(l,day,p.name+'と'+choice.detail+'で合意。勤務記録で改善を確認する。');
  }else{
    closeCase(p,day);
    log(l,day,p.name+'が「'+choice.label+'」を受け入れ、勤務を続けることになった。');
  }
  return '';
}
function describeCase(s,p) {
  const q=p.relation.open;
  let description=q.reason==='personal'?personalReasons[q.motive]+'。':reasons[q.reason]+'について改善を希望している。';
  if(q.declined)description+='慰留を辞退し、退職を希望している。';
  if(q.agreed)description+='合意済み。改善した勤務記録を3日分確認中。';
  const opts=offers(p,staffConditionSnapshot(s,p),q).map(({key,label,detail})=>({key,label,detail}));
  return {id:q.id,personId:p.id,name:p.name,day:q.day,deadline:q.deadline,kind:q.kind,reason:reasons[q.reason],
    description,options:opts};
}
function legalDetails(s) {
  const a=s.staffRelations?.legal;
  if(!a)return null;
  const days=Math.max(0,a.deadline-dayNow(s)+1);
  return {label:a.stage==='notice'?'労働環境の是正要請':'労働環境の訴訟',deadline:a.deadline,
    description:'対象 '+a.affected.length+'人。希望額の8割以上の月給、1日9時間以内、週1休以上を3日継続して是正。'+
      (a.stage==='notice'?'未改善の場合は訴訟へ。':'未改善の場合は賠償金'+money(a.amount)+'。')+'期限まで'+days+'日。'};
}
export function workplaceSnapshot(s) {
  const l=s.staffRelations, history=l?.history??[];
  const score=history.length?average(history.map(row=>row.score)):null;
  const recentIssue=l?.lastConcern!==undefined && !hasEnoughCleanDays(l);
  let grade='勤務記録待ち';
  if(score!==null){
    if(history.length<B.goodDays)grade='経過観察';
    else if(l.legal?.stage==='filed'||score<50)grade='ブラック企業';
    else if(l.legal||recentIssue)grade=l.lastConcern===l.lastDay?'要改善':'改善を確認中';
    else grade=isGoodWorkplace(s)?'ホワイト企業':score>=65?'安定':'要改善';
  }
  const note=recentIssue?'勤務負担の長期化を記録。ホワイト企業への再評価には、是正後21日分の勤務実績が必要。':'';
  return {score,grade,note,days:history.length,
    history:history.map(({day,score,staff})=>({day,score,staff})),
    factors:factorLabels.map((label,i)=>({label,value:history.length?average(history.map(row=>row.factors[i])):null})),
    cases:(s.staff??[]).filter(p=>p.relation?.open).map(p=>describeCase(s,p)),events:(l?.events??[]).map(e=>({...e})),legal:legalDetails(s)};
}
export function staffSystemWarnings(s) {
  if(isCreator(s))return [];
  const warnings=[],legal=legalDetails(s);
  if(legal)warnings.push({id:'labor-legal',severity:'critical',title:legal.label,message:legal.description,personnel:true});
  for(const p of s.staff??[]) {
    const rel=p.relation, issue=rel?.open;
    if(issue) {
      const name=issue.kind==='request'?'待遇改善の要求':'退職の申し出';
      warnings.push({id:'labor-'+issue.id,caseId:issue.id,staffId:p.id,personnel:true,
        severity:issue.kind==='request'?'warning':'critical',title:p.name+'から'+name,
        message:reasons[issue.reason]+'。職員画面から対応できるよ。期限まで'+Math.max(0,issue.deadline-dayNow(s)+1)+'日。'});
    }else if(rel?.strain>=B.warningDays || p.attendance?.fatigueUnits>=85000 || p.attendance?.stressUnits>=85000) {
      warnings.push({id:'labor-strain-'+p.id,severity:'warning',staffId:p.id,personnel:true,title:p.name+'の勤務負担が高い',
        message:'休日日数、勤務時間、給与と担当者の人数を確認してね。'});
    }
  }
  return warnings;
}
const count=n=>Number.isSafeInteger(n)&&n>=0;
const dayOrMinus=n=>Number.isSafeInteger(n)&&n>=-1;
const scoreValid=n=>count(n)&&n<=100;
function validRelation(p,day) {
  const r=p.relation;if(r===undefined)return true;
  if(!r || ![r.observed,r.strain,r.severe,r.recovered].every(count) || !dayOrMinus(r.cooldown) || r.strain>r.observed || r.severe>r.observed)return false;
  const q=r.open;
  return q===null || !!q && ['request','resignation'].includes(q.kind) && Object.hasOwn(reasons,q.reason) &&
    (q.reason!=='personal'||q.kind==='resignation') && q.id===[p.id,q.day,q.kind].join(':') && count(q.day) && q.day<=day &&
    count(q.deadline) && q.deadline>q.day && typeof q.declined==='boolean' &&
    (q.agreed===undefined || typeof q.agreed==='boolean') && count(q.roll) && q.roll<100 && count(q.motive) && q.motive<personalReasons.length;
}
export function validStaffRelations(state) {
  const l=state.staffRelations;
  if(l===undefined)return state.staff.every(p=>p.relation===undefined);
  const now=dayNow(state);
  if(isCreator(state)||!l||!dayOrMinus(l.lastDay)||l.lastDay>now||!dayOrMinus(l.lastPersonal)||l.lastPersonal>now||
    !dayOrMinus(l.legalCooldown)||!Array.isArray(l.history)||l.history.length>B.historyDays||!Array.isArray(l.events)||
    l.events.length>B.historyEvents||!(l.standing===null||scoreValid(l.standing))||!state.staff.every(p=>validRelation(p,now)))return false;
  if(l.lastConcern!==undefined && (!count(l.lastConcern)||l.lastConcern>l.lastDay))return false;
  if(!l.history.every((r,i)=>r&&count(r.day)&&r.day<=l.lastDay&&(!i||r.day>l.history[i-1].day)&&count(r.staff)&&r.staff>0&&
    (r.serious===undefined||typeof r.serious==='boolean')&&scoreValid(r.score)&&Array.isArray(r.factors)&&r.factors.length===factorLabels.length&&r.factors.every(scoreValid)))return false;
  if(!l.events.every(e=>e && count(e.day)&&e.day<=now&&typeof e.text==='string'&&e.text.length<1024))return false;
  const a=l.legal;
  return a===null || state.difficulty==='strict' && a && ['notice','filed'].includes(a.stage) && count(a.day) && a.day<=l.lastDay &&
    count(a.deadline)&&a.deadline>a.day && Array.isArray(a.affected) && a.affected.length>0 && a.affected.every(id=>typeof id==='string') &&
    new Set(a.affected).size===a.affected.length && count(a.recovered) && count(a.amount) && a.amount>0;
}
