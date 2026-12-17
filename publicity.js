import { isCreator } from './modes.js';

const DAY=1440;
export const PUBLICITY_PLANS=Object.freeze({
  flyer:    {name:'街角チラシ',level:1,days:1,price:3000, boost:20},
  rail:     {name:'駅ポスター',level:2,days:3,price:16000,boost:35},
  tv:       {name:'テレビCM', level:3,days:5,price:40000,boost:50},
  festival: {name:'花火大会協賛',level:4,days:7,price:75000,boost:65}
});
const known=id=>typeof id==='string' && Object.hasOwn(PUBLICITY_PLANS,id);
const cost=(plan,level)=>level===5 ? Math.round(plan.price*.8) : plan.price;
const rank=state=>state.venueGrowth?.rank??1;
export function rankPerk(level) {
  if(level===5)return '全プランの宣伝費が20％引き';
  const plan=Object.values(PUBLICITY_PLANS).find(p=>p.level===level);
  return plan?plan.name+'が解禁':'';
}

// Time belongs to the aquarium clock, including fast-forward and save/reload.
export function currentPublicity(state) {
  const c=state.publicity;
  return c && !isCreator(state) && state.minute>=c.start && state.minute<c.until ? c : null;
}
export function publicityFactor(state){
  const active=currentPublicity(state);
  return active ? 1+PUBLICITY_PLANS[active.plan].boost/100 : 1;
}
export function publicityInterval(regular,factor){
  return Math.round(10*regular/factor)/10;
}
export function recordPublicityGuest(state){
  const active=currentPublicity(state);
  if(active)active.guests++;
}

function reason(state,plan,price){
  if(isCreator(state) || state.setupStage!=='ready')return '経営モードで入口を設置すると利用できるよ';
  if(state.bankrupt || state.directorShift)return '経営画面に戻ってから宣伝してね';
  if(currentPublicity(state))return '今の宣伝が終わると次を出せるよ';
  if(rank(state)<plan.level)return '★'+plan.level+'で解禁';
  if(state.cash<price)return '宣伝費が足りないよ';
  return '';
}

export function publicitySnapshot(state) {
  if(isCreator(state))return null;
  const level=rank(state);
  const offers=Object.entries(PUBLICITY_PLANS).map(([id,p])=>{
    const price=cost(p,level);
    return {id,...p,price,locked:p.level>level,error:reason(state,p,price)};
  });
  return {offers,minute:state.minute,cash:state.cash,active:!!currentPublicity(state),
    last:state.publicity ? {...state.publicity} : null};
}

export function startPublicity(state,id,quotedPrice){
  if(!known(id))return '宣伝方法を選んでね。';
  const plan=PUBLICITY_PLANS[id],level=rank(state),paid=cost(plan,level);
  const error=reason(state,plan,paid);
  if(error)return error;
  if(quotedPrice!==paid)return '料金が変わったよ。もう一度金額を確認してね。';
  state.cash-=paid;
  state.profit-=paid;
  state.expenses+=paid;
  const monthCost=(state.publicity?.monthCost??0)+paid;
  state.publicity={plan:id,level,paid,start:state.minute,until:state.minute+DAY*plan.days,guests:0,monthCost};
  return '';
}

// Only the latest placement is saved. Old saves have no campaign to migrate.
export function validPublicity(state){
  const c=state.publicity;
  if(c===undefined)return true;
  if(isCreator(state)||!c||!known(c.plan)||!Number.isInteger(c.level)||c.level>rank(state))return false;
  const plan=PUBLICITY_PLANS[c.plan];
  return c.level>=plan.level && c.paid===cost(plan,c.level) &&
    Number.isSafeInteger(c.monthCost) && c.monthCost>=0 && c.monthCost<=state.expenses &&
    Number.isSafeInteger(c.start) && c.start>=0 && c.start<=state.minute &&
    Number.isSafeInteger(c.until) && c.until===c.start+DAY*plan.days &&
    Number.isSafeInteger(c.guests) && c.guests>=0 && c.guests<=(state.venueGrowth?.visits??0);
}
