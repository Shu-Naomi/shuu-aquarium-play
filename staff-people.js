// A campaign owns its applicant list, its identities, and the seed for the next round.
import { STAFF_SALARIES } from './economy.js';
import { isCreator } from './modes.js';
import { isGoodWorkplace } from './staff-relations.js';
import { staffAppearance } from './staff-art.js';
import { initializeStaffConditions, recordPayrollChange } from './staff-conditions.js';

export const ROLES = Object.keys(STAFF_SALARIES);
export const SKILL_LABELS = {
  care:'飼育',breeding:'繁殖',service:'接客',cooking:'調理',research:'研究',
  equipment:'設備管理',cleaning:'清掃',stamina:'体力',resilience:'ストレス耐性'
};
export const ROLE_SKILL = {'受付係':'service','販売員':'service','飼育員':'care','料理人':'cooking'};
const SKILLS = Object.keys(SKILL_LABELS);
const PERSONALITIES = ['おだやか','几帳面','好奇心旺盛','社交的','慎重','マイペース'];
const FAMILY = ['水野','吉岡','榊','三浦','榎本','木下','若林','森','戸田','上田','日向','沢村','藤原','小森','浅田','河合'];
const GIVEN = ['ミオ','ケイ','ユイ','リツ','ナギ','ソラ','カナ','マコト','レン','アキ','サキ','ユウ','ミチ','ハル','トモ','チヒロ'];
const BADGES = { '受付係':'来館案内研修修了','販売員':'販売実務研修修了','飼育員':'水槽管理研修修了','料理人':'館内調理研修修了' };
export const PERSONNEL_BALANCE = Object.freeze({
  maxApplicants:5, experiencedRate:.24, goodWorkplaceBonus:.08, traineeRate:.31, baseTraining:12, wageBase:.62, wageSkill:.008, wageRounding:1000
});
const DAY = 1440, YEAR = 365 * DAY;
const whole = n => Number.isSafeInteger(n) && n >= 0;
const minuteOf = state => whole(state.minute) ? state.minute : 0;
const uint = n => whole(n) && n <= 0xffffffff;
const pick = (random,list) => list[Math.floor(random()*list.length)];
const between = (random,min,max) => min+Math.floor(random()*(max-min+1));

function hash(text) {
  let n=2166136261;
  for(const ch of text)n=Math.imul(n^ch.codePointAt(0),16777619);
  return n>>>0;
}
function stream(seed) {
  let n=seed;
  return ()=>{
    n=(n+0x6d2b79f5)>>>0;
    let r=Math.imul(n^(n>>>15),n|1);
    r^=r+Math.imul(r^(r>>>7),r|61);
    return ((r^(r>>>14))>>>0)/0x100000000;
  };
}

export function experiencedApplicantRate(state) {
  return PERSONNEL_BALANCE.experiencedRate+(isGoodWorkplace(state)?PERSONNEL_BALANCE.goodWorkplaceBonus:0);
}
function profileFor(role,seed,minute,experiencedRate=PERSONNEL_BALANCE.experiencedRate) {
  // Independent streams keep uniform colours, age and skills unrelated.
  const basic=stream(hash(seed+'/person')), skillsRoll=stream(hash(seed+'/skills'));
  const grade=skillsRoll(), skilled=grade<experiencedRate, junior=grade>1-PERSONNEL_BALANCE.traineeRate;
  const main=ROLE_SKILL[role], skills={};
  for(const key of SKILLS)skills[key]=between(skillsRoll,16,65);
  if(main)skills[main]=skilled?between(skillsRoll,66,87):junior?between(skillsRoll,19,38):between(skillsRoll,38,67);
  const wageScale=PERSONNEL_BALANCE.wageBase+(skills[main]??50)*PERSONNEL_BALANCE.wageSkill+between(skillsRoll,-5,6)/100;
  const step=PERSONNEL_BALANCE.wageRounding;
  const desiredSalary=Math.round((STAFF_SALARIES[role]??200000)*wageScale/step)*step;
  return {appearance:hash(seed+'/look'),age:between(basic,19,58),personality:pick(basic,PERSONALITIES),
    preferredRole:role,desiredSalary,skills,startSkills:{...skills},experience:skilled?between(skillsRoll,80,249):junior?0:between(skillsRoll,4,72),
    qualifications:main && skills[main]>=65?[BADGES[role]]:[],joinedMinute:null,trackedSince:minute,practice:{}};
}

// For existing personnel the starting date was never recorded. Keep that distinction visible.
export function initializeStaffPerson(state,person,knownHire=false) {
  if(isCreator(state))return;
  const now=minuteOf(state);
  if(!person.profile){
    const p=profileFor(person.role,'legacy/'+person.id+'/'+person.name,now);
    p.appearance=staffAppearance(person);
    // The older simulation had one standard proficiency for the current job.
    // Start there so a legacy hire does not suddenly lose service capacity.
    const main=ROLE_SKILL[person.role];
    if(main)p.skills[main]=p.startSkills[main]=50;
    p.desiredSalary=Math.max(0,Math.round(person.salary??STAFF_SALARIES[person.role]??200000));
    p.joinedMinute=knownHire?now:null;
    p.qualifications=[];
    p.experience=0;
    person.profile=p;
  }
  initializeStaffConditions(state,person);
}
export function initializeStaffPeople(state, fresh=false) {
  if(isCreator(state))return;
  if(!state.recruitment){
    const seed=fresh ? Math.floor(Math.random()*0x100000000) : hash('roster/'+state.aquariumName+'/'+state.minute+'/'+state.nextId);
    state.recruitment={seed,sequence:0,active:null};
  }
  for(const person of state.staff)initializeStaffPerson(state,person);
}

function canRecruit(state) {return !isCreator(state) && !state.bankrupt && state.setupStage==='ready';}
export function openRecruitment(state,role='all') {
  if(!canRecruit(state))return '館名と入口を整えてから募集できるよ。';
  if(role!=='all'&&!ROLES.includes(role))return '募集する職種を選んでね。';
  initializeStaffPeople(state);
  const r=state.recruitment;
  if(r.active)return '今の募集の応募者を確認してね。';
  if(!Number.isSafeInteger(r.sequence+1))return '新しい募集番号を発行できないよ。';
  const sequence=r.sequence+1,id='recruit-'+sequence,minute=minuteOf(state);
  const random=stream(hash(r.seed+'/'+sequence));
  const size=between(random,1,PERSONNEL_BALANCE.maxApplicants);
  const applicants=[],used=new Set();
  const experiencedRate=experiencedApplicantRate(state);
  for(let index=0;index<size;index++){
    const preferred=role==='all'?pick(random,ROLES):role;
    let nameIndex=between(random,0,FAMILY.length*GIVEN.length-1);
    while(used.has(nameIndex))nameIndex=(nameIndex+1)%(FAMILY.length*GIVEN.length);
    used.add(nameIndex);
    const name=FAMILY[Math.floor(nameIndex/GIVEN.length)]+' '+GIVEN[nameIndex%GIVEN.length];
    const profile=profileFor(preferred,r.seed+'/'+sequence+'/'+index,minute,experiencedRate);
    applicants.push({id:id+'-'+(index+1),name,role:preferred,profile});
  }
  r.active={id,role,minute,applicants};
  r.sequence=sequence;
  return '';
}

export function nextStaffSerial(state) {
  const staff=state.staff;
  let serial=whole(state.nextStaffId) && state.nextStaffId>0 && state.nextStaffId<Number.MAX_SAFE_INTEGER-staff.length-1
    ? state.nextStaffId:1;
  while(staff.some(person=>person.id==='staff-'+serial))serial++;
  return serial;
}
export function hireApplicant(state,applicantId) {
  if(!canRecruit(state))return 'この水族館では今は採用できないよ。';
  const batch=state.recruitment?.active;
  const index=batch?.applicants.findIndex(candidate=>candidate.id===applicantId)??-1;
  if(index<0)return '現在の募集から応募者を選んでね。';
  const candidate=batch.applicants[index], serial=nextStaffSerial(state);
  const person={id:'staff-'+serial,name:candidate.name,role:candidate.role,salary:candidate.profile.desiredSalary,
    profile:{...candidate.profile,joinedMinute:minuteOf(state)}};
  initializeStaffConditions(state,person);
  recordPayrollChange(state,0,person.salary,person.contract);
  state.staff.push(person);
  state.nextStaffId=serial+1;
  batch.applicants.splice(index,1);
  if(!batch.applicants.length)state.recruitment.active=null;
  return '';
}

export function finishRecruitment(state,batchId) {
  if(!canRecruit(state)||!state.recruitment?.active||state.recruitment.active.id!==batchId)return 'この募集は終了したよ。';
  state.recruitment.active=null;
  return '';
}

export const staffSkill = (person,key)=>person?.profile?.skills?.[key]??50;
export function gainStaffExperience(person,key,amount=1) {
  const p=person?.profile;
  if(!p || !SKILLS.includes(key) || !Number.isSafeInteger(amount) || amount<=0)return;
  p.experience=Math.min(Number.MAX_SAFE_INTEGER,p.experience+amount);
  if(p.skills[key]>=100)return;
  let practice=(p.practice[key]??0)+amount;
  while(p.skills[key]<100){
    const cost=PERSONNEL_BALANCE.baseTraining+Math.floor(p.skills[key]/2);
    if(practice<cost)break;
    practice-=cost;p.skills[key]++;
  }
  p.practice[key]=p.skills[key]===100?0:practice;
}
export function staffAge(state,person){
  const p=person?.profile;
  return p?p.age+Math.max(0,Math.floor((minuteOf(state)-p.trackedSince)/YEAR)):null;
}
export function tenureText(state,person){
  const p=person?.profile;
  if(!p)return '未記録';
  const days=Math.max(0,Math.floor((minuteOf(state)-(p.joinedMinute??p.trackedSince))/DAY));
  const elapsed=(days>=365?Math.floor(days/365)+'年 ':'')+(days%365)+'日';
  return p.joinedMinute===null?'記録開始から '+elapsed:elapsed;
}

function validProfile(p,minute) {
  return !!p && uint(p.appearance) && Number.isInteger(p.age) && p.age>=18 && p.age<=100 &&
    PERSONALITIES.includes(p.personality) && typeof p.preferredRole==='string' && whole(p.desiredSalary) &&
    whole(p.trackedSince) && p.trackedSince<=minute && (p.joinedMinute===null || whole(p.joinedMinute) && p.joinedMinute<=minute) &&
    p.skills && SKILLS.every(k=>Number.isInteger(p.skills[k]) && p.skills[k]>=0 && p.skills[k]<=100) &&
    p.startSkills && SKILLS.every(k=>Number.isInteger(p.startSkills[k]) && p.startSkills[k]>=0 && p.startSkills[k]<=p.skills[k]) &&
    whole(p.experience) && (p.goodWorkCount===undefined || whole(p.goodWorkCount) && p.goodWorkCount<8) && Array.isArray(p.qualifications) && p.qualifications.every(q=>typeof q==='string') &&
    !!p.practice && !Array.isArray(p.practice) && typeof p.practice==='object' &&
    Object.entries(p.practice).every(([k,v])=>SKILLS.includes(k) && whole(v));
}
export function validStaffPeople(state) {
  const r=state.recruitment,minute=minuteOf(state);
  if(isCreator(state))return r===undefined && state.staff.every(p=>p.profile===undefined);
  if(!state.staff.every(p=>p.profile===undefined||validProfile(p.profile,minute)))return false;
  if(r===undefined)return true;
  if(!r||!uint(r.seed)||!whole(r.sequence))return false;
  const batch=r.active;
  if(batch===null)return true;
  if(!batch || !r.sequence || batch.id!=='recruit-'+r.sequence || !whole(batch.minute) || batch.minute>minute ||
    !(batch.role==='all'||ROLES.includes(batch.role)) || !Array.isArray(batch.applicants) ||
    !batch.applicants.length || batch.applicants.length>PERSONNEL_BALANCE.maxApplicants)return false;
  const available=new Set(Array.from({length:PERSONNEL_BALANCE.maxApplicants},(_,i)=>batch.id+'-'+(i+1)));
  for(const p of batch.applicants){
    if(!p || !available.delete(p.id) ||
      typeof p.name!=='string'||!p.name.trim()||!ROLES.includes(p.role)||
      (batch.role!=='all'&&p.role!==batch.role)||!validProfile(p.profile,minute)||
      p.profile.preferredRole!==p.role||p.profile.joinedMinute!==null||p.profile.trackedSince!==batch.minute)return false;
  }
  return true;
}
