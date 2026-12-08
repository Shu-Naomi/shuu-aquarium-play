// Only work completed at a post earns experience. Durations are game minutes.
import { staffSkill, gainStaffExperience } from './staff-people.js';
import { staffConditionEfficiency } from './staff-conditions.js';
import { staffMoraleFactor, isGoodWorkplace } from './staff-relations.js';

export const SERVICE_BALANCE = Object.freeze({
  baseMinutes:{ticket:3,register:4,cook:8,care:6,restock:4},
  skillFloor:.64, skillWeight:.72, experienceLimit:2000, experienceBonus:.10,
  minimumRate:.50, maximumRate:1.6, goodWorkBonusEvery:8, qualityFloor:58, qualitySkillWeight:.42
});
const skills={ticket:'service',register:'service',cook:'cooking',restock:'service',care:'care'};

function pace(state,person,key) {
  if(state.mode==='creator' || !person?.profile) return 1;
  const b=SERVICE_BALANCE;
  const practiced=Math.min(b.experienceLimit,person.profile.experience)/b.experienceLimit;
  const rate=(b.skillFloor+b.skillWeight*staffSkill(person,key)/100+b.experienceBonus*practiced)
    *staffConditionEfficiency(state,person)*staffMoraleFactor(state,person);
  return Math.max(b.minimumRate,Math.min(b.maximumRate,rate));
}

export function taskMinutes(state,person,task,quantity=1) {
  const key=task==='restock' && person.role==='料理人' ? 'cooking' : skills[task];
  const minutes=SERVICE_BALANCE.baseMinutes[task];
  const volume=task==='restock'?Math.max(1,Math.ceil(quantity/8)):1;
  return Math.max(1,Math.round(minutes*volume/pace(state,person,key)));
}

export function mealQuality(state,cook) {
  const b=SERVICE_BALANCE;
  const rate=staffConditionEfficiency(state,cook)*staffMoraleFactor(state,cook);
  return Math.max(35,Math.min(100,Math.round((b.qualityFloor+b.qualitySkillWeight*staffSkill(cook,'cooking'))*rate)));
}

function awaitingService(guest,order) {
  const ticket=order.task==='ticket';
  return guest.id===order.visitorId && !guest.path.length &&
    (ticket ? guest.phase==='reception' && guest.receptionId===order.facilityId :
      guest.phase==='commerce' && guest.targetId===order.facilityId);
}
export function clearAbandonedOrder(state,work) {
  if(work.customer && !state.visitors.some(v=>awaitingService(v,work.customer)))delete work.customer;
}

// One employee can help one guest at a time. Both IDs and the due minute persist
// inside the worker's existing saved route, so reopening a menu cannot finish a job.
export function finishedGuestService(state,person,item,guest,task,meal=null) {
  const w=person.work;
  if(w.restockUntil>state.minute)return false;
  let current=w.customer;
  if(current && current.visitorId!==guest.id) {
    if(state.visitors.some(v=>awaitingService(v,current)))return false;
    delete w.customer;current=null;
  }
  if(!current || current.facilityId!==item.id || current.task!==task) {
    w.customer={visitorId:guest.id,facilityId:item.id,task,until:state.minute+taskMinutes(state,person,task)};
    if (meal) w.customer.meal={id:meal.id,price:meal.price};
    return false;
  }
  if(state.minute<current.until)return false;
  delete w.customer;
  return true;
}

export function completedTask(state,person,task) {
  if(state.mode!=='creator' && person?.profile) {
    const key=task==='restock' && person.role==='料理人' ? 'cooking' : skills[task];
    let earned=1;
    if(isGoodWorkplace(state)){
      const trained=(person.profile.goodWorkCount??0)+1;
      person.profile.goodWorkCount=trained%SERVICE_BALANCE.goodWorkBonusEvery;
      if(person.profile.goodWorkCount===0)earned++;
    }
    gainStaffExperience(person,key,earned);
  }
}
