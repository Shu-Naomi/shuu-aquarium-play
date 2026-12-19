import { isCreator, supportsService } from './modes.js';
// A shift owns only guests who have actually reached its public service point.
// Reserved portions stay in consignment until service or disposal posts one receipt.
import { openingAccess, usePositions, visitorRoute } from './model.js';
import { OPEN, CLOSE, isOpen, isServiceRush, openingReadiness, advance, hasFutureReceptionArrivals, completeAdmission, finishCommercialVisit } from './simulation.js';
import { visitorIsChild } from './visitor-age.js';
import { visitingFromDisplay, PRODUCTS, openShopTrays, shopBasket, shopItems, shopRemaining, shopBasketName, shopStockCovers, validShopBasket,
  consumeShopGood, MAX_COMMERCE_PRICE, MAX_VISITOR_PURCHASES, commercialServicePoints, commerceSettings, restockCommerce } from './commerce.js';
import { recordCommercialSale, recordDirectorAdmission } from './commercial-ledger.js';
import { facilityStaff } from './staff-assignments.js';
import { staffAtPost } from './staff-work.js';
import { staffStationReachable, stationPose } from './staff-stations.js';
import { validBuns, KITCHEN_RECIPES, kitchenOrders, kitchenJobs, kitchenMenu, kitchenSpace, startKitchenDish, kitchenOffer, kitchenCapacity, sameDish, readyDishes, kitchenKind, shelfUse, plateKey, plateKitchenDish, kitchenGrade, finishKitchenOrder, resetKitchenCombo, validKitchenOrder } from './kitchen.js';

import { SERVICE_GRADES, newReceptionTotals, recordReceptionPayout, serviceGrade, servicePayout, validReceiptBonus, markServiceAction, finishServiceScore, serviceSummary, closeServiceScore,
  validShiftScore, validServiceRecords } from './service-performance.js';
export { SERVICE_GRADES };

const jobs = ['shop','restaurant','counter'];
const managementSpeeds = [0, 1, 2, 5, 10];
const maxOrders = 4, patience = 75, legacyPatience = 48;
const atPoint = (guest,p) => Math.abs(guest.x-p.x-.5)<1e-6 && Math.abs(guest.y-p.y-.5)<1e-6;
const whole = n => Number.isSafeInteger(n) && n>=0;
const shiftItem = state => state.items.find(item => item.id === state.directorShift?.facilityId);
const matches = (shift,item) => !!shift && !!item && shift.facilityId === item.id && shift.pose === stationPose(item);
export const directorAt = (state,item) => matches(state.directorShift,item);
export function reservedStock(state,item){
  if(!directorAt(state,item))return 0;
  const shift=state.directorShift;
  if(shift.type==='shop')return shift.orders.reduce((n,o)=>n+shopItems(o).length,0);
  return kitchenJobs(shift).length+(shift.held?.length??0)+(shift.surplus?.length??0);
}

// Prep uses a real portion and a shelf slot, never a visitor or a customer slip.
export function makeAheadProblem(state,item,recipeId){
  const shift=state.directorShift;
  if(!shift || shift.type!=='restaurant' || !directorAt(state,item) || !supportsService(state) ||
      state.bankrupt || !isOpen(state) || !state.items.includes(item))return '厨房の代行を開始してね。';
  if(item.durability<=0 || item.commerce?.enabled===false)return '故障・休業中は調理できないよ。';
  if(state.speed===0)return '再開してから調理しよう。';
  const recipe=KITCHEN_RECIPES[recipeId];
  if(!recipe || !kitchenMenu(item).includes(recipeId) || recipe.level>(item.level??1))return '提供メニューにある料理を選んでね。';
  const kind=kitchenKind({recipeId}),{used,limit}=shelfUse(shift,item,kind);
  if(used>=limit)return (kind==='drink'?'ドリンク棚':'作り置き')+'は満杯。提供するか設定から片付けよう。';
  const staffed=facilityStaff(state,item)?.work?.customer?.facilityId===item.id;
  if(commerceSettings(item).stock<=reservedStock(state,item)+Number(staffed))return '食材が足りないよ。補充しよう。';
  return kitchenSpace(item,kitchenJobs(shift),recipe.station);
}

function addPrep(shift,recipeId,startedAt){
  const recipe=KITCHEN_RECIPES[recipeId];
  shift.prepSerial=(shift.prepSerial??0)+1;
  const order={id:shift.facilityId+'/prep/'+shift.prepSerial,makeAhead:true,facilityId:shift.facilityId,
    recipeId,name:recipe.name,cost:recipe.cost,price:0,startedAt};
  (shift.prep??=[]).push(order);
  return order;
}

export function startMakeAhead(state,item,recipeId){
  const error=makeAheadProblem(state,item,recipeId);
  if(error)return {error};
  const shift=state.directorShift;
  const order=addPrep(shift,recipeId,state.minute);
  const failure=startKitchenDish(state,item,order,recipeId);
  if(failure){shift.prep.pop();return {error:failure};}
  return {error:'',order};
}

// v0.4.25 could save a running shift at any management speed.
export function restoreDirectorClock(state) {
  const shift = state.directorShift;
  if (!shift) return;
  if (shift.type==='counter' && !shift.receptionTotals && !shift.served && !shift.revenue) {
    shift.receptionTotals={...newReceptionTotals(),unserved:shift.judged??0};
  }
  shift.previousSpeed ??= managementSpeeds.includes(state.speed) ? state.speed : 1;
  state.speed = state.speed === 0 ? 0 : 1;
}

export function pauseForAlert(state) {
  state.speed = 0;
  if (state.directorShift) state.directorShift.previousSpeed = 0;
}

function shiftProblem(state,item) {
  if (!supportsService(state)) return '試験営業を開始してから代行してね。';
  if (state.bankrupt) return 'この水族館の経営は終了したよ。';
  if (!item || !jobs.includes(item.type) || !state.items.includes(item)) return '代行する施設を選んでね。';
  if (item.type==='counter') {
    if (!state.hasOpened) return '初回の開館手続きを済ませてから受付に入ってね。';
    const problem=openingReadiness(state);
    if (problem) return problem;
  } else if (!isOpen(state)) return '開館中に業務を開始してね。';
  if (item.durability <= 0 || item.commerce?.enabled === false) return '故障・休業中は代行できないよ。';
  if (!staffStationReachable(state,item)) return '館長が働けるようにカウンターの内側まで通路を空けてね。';
  if (item.type === 'counter') {
    const inside=openingAccess(state).inside;
    if (!inside || !usePositions(state,item).some(p=>visitorRoute(state,{x:inside.x+.5,y:inside.y+.5},p))) return '受付前までの通路を空けてね。';
  } else if (!commercialServicePoints(state,item).length) return 'お客さんが使う正面まで通路を空けてね。';
  return '';
}

export function startDirectorShift(state,facilityId,{onAdvance}={}) {
  maintainDirectorShift(state);
  const item=state.items.find(entry=>entry.id===facilityId);
  if (state.directorShift) return directorAt(state,item) ? '' : '先に担当中の施設で代行を終了してね。';
  const time=state.minute%1440;
  if (item?.type==='counter' && time>=CLOSE) return '本日の受付は終了したよ。受付時間は9:00〜18:00だよ。';
  const error=shiftProblem(state,item);
  if (error) return error;
  const beforeOpening=item.type==='counter' && time<OPEN;
  const previousSpeed=state.speed;
  if (beforeOpening) {
    const result=advance(state,OPEN-time-(state.clockFraction??0),{stopOnEvent:true});
    onAdvance?.(result);
    if (result.event) return result.event;
    const changed=shiftProblem(state,item);
    if (changed) return changed;
  }
  if (item.type==='shop') {
    const employeeTicket=facilityStaff(state,item)?.work?.customer;
    if (employeeTicket?.facilityId===item.id && !employeeTicket.meal) {
      employeeTicket.meal={id:PRODUCTS.shop.id,price:commerceSettings(item).price};
    }
    openShopTrays(item);
  }
  state.directorShift={facilityId, type:item.type, pose:stationPose(item), startedAt:state.minute, orders:[], revenue:0, served:0};
  if(item.type==='restaurant')state.directorShift.separateDrinks=true;
  if (item.type==='counter') {
    state.directorShift.receptionTotals=newReceptionTotals();
    if (beforeOpening) {
      state.directorShift.previousSpeed=previousSpeed;
      state.speed=1;
    }
  }
  restoreDirectorClock(state);
  return '';
}

function guestAtFacility(state,item,v) {
  if (!item || !v || !state.visitors.includes(v) || v.path.length) return false;
  if (item.type==='counter') return v.phase==='reception' && v.receptionId===item.id &&
    usePositions(state,item).some(p=>atPoint(v,p));
  return v.phase==='commerce' && v.targetId===item.id &&
    !v.commercePurchases?.includes(item.type) && (v.commercePurchases?.length??0)<MAX_VISITOR_PURCHASES &&
    commercialServicePoints(state,item).some(p=>atPoint(v,p));
}

// Keep a ticket's number until that guest leaves, even when the queue
// slides left. Old saves first receive their existing visible numbers.
function numberKitchenOrders(shift){
  if(shift.type!=='restaurant')return;
  const taken=new Set(shift.orders.map(o=>o.slip));
  let n=1;
  for(const order of shift.orders)if(order.slip===undefined){
    while(taken.has(n))n++;
    order.slip=n++;
  }
  for(const o of shift.orders)if(o.side)o.side.slip=o.slip;
}

// Called from the regular visitor service loop. An employee already working on this
// guest retains the job, including its existing service time and experience credit.
export function queueDirectorGuest(state,item,v) {
  if (state.speed===0 || !directorAt(state,item) || !guestAtFacility(state,item,v) || v.directorSelfPay ||
      v.directorDeclined?.includes(item.type)) return false;
  const shift=state.directorShift;
  if (shift.orders.some(order=>order.visitorId===v.id)) return true;
  const employee=facilityStaff(state,item), employeeOrder=employee?.work?.customer;
  if (employeeOrder?.facilityId===item.id && employeeOrder.visitorId===v.id) return false;
  // The employee keeps their own customer. Lend a free till the next walk-up
  // once the director has a playable queue, with another place at peak hours.
  const freeEmployee=!employeeOrder && staffAtPost(employee,item) && !(employee.work.restockUntil>state.minute);
  if (freeEmployee && shift.orders.length >= (isServiceRush(state,item.type)?3:2)) return false;
  let offer,extra;
  if (item.type==='counter') {
    const child=visitorIsChild(v);
    offer={id:child?'child-ticket':'adult-ticket',name:child?'子ども入場券':'大人入場券',price:v.ticket,cost:0};
  } else {
    const settings=commerceSettings(item), reserve=employeeOrder?.facilityId===item.id?1:0;
    if (item.type==='shop') offer=shopBasket(state,item,v,employeeOrder);
    else {
      offer=kitchenOffer(state,item,v,kitchenOrders(shift));
      const kept=keptDish(shift,{recipeId:offer.id,visitorId:v.id});
      const free=settings.stock-reservedStock(state,item)-reserve;
      if (!kept && free<=0) return false;
      // Stable across reloads. Pair distinct dishes, preferably on separate appliances.
      if((v.id+Math.floor(state.minute/1440))%5===0){
        const options=kitchenMenu(item).filter(id=>id!==offer.id).map(id=>KITCHEN_RECIPES[id]);
        const other=options.filter(r=>r.station!==KITCHEN_RECIPES[offer.id].station);
        const choices=other.length?other:options;
        const recipe=choices.length?choices[Math.floor(v.id/5)%choices.length]:null;
        if(recipe){
          const fromShelf=keptDish(shift,{recipeId:recipe.id,visitorId:v.id});
          const price=Math.round(settings.price*recipe.price/PRODUCTS.restaurant.price);
          if((fromShelf||free>Number(!kept)) && (isCreator(state) ||
              state.cash>=Math.max(0,offer.cost-offer.price)+Math.max(0,recipe.cost-price))){
            extra={recipeId:recipe.id,name:recipe.name,price,cost:recipe.cost};
          }
        }
      }
    }
    if (!offer || (!isCreator(state) && offer.cost>offer.price && state.cash<offer.cost-offer.price)) return false;
  }
  // All four order slips are in use. The next real visitor waits at the
  // service point; billing, stock reservation and their timer start only
  // when a slip is free. Sell-outs still leave through the normal path above.
  if (shift.orders.length>=maxOrders) return true;
  shift.orders.push({id:item.id+'/'+v.id,facilityId:item.id,visitorId:v.id,recipeId:offer.id,
    name:offer.name,price:offer.price,cost:offer.cost,startedAt:state.minute,
    ...(offer.items?{items:offer.items,tray:[],shopPrice:offer.shopPrice}:{}),
    ...(item.type==='restaurant'?{}:{stage:item.type==='counter'?'issue':'pick'}),
    eligibleAt:state.minute+(item.type==='restaurant'?5:2),expiresAt:state.minute+patience});
  if(extra){
    const first=shift.orders.at(-1);
    first.pair=true;
    first.side={...first,...extra,id:first.id+'/2'};
  }
  // Only break up three matching fares when the last two visitors walk
  // up together, before the next frame. Never change the front two slots.
  if (item.type==='counter' && shift.orders.length===4) {
    const [first,second,third,last]=shift.orders;
    if (third.startedAt===last.startedAt && third.stage==='issue' && !third.mistakes &&
        first.recipeId===second.recipeId && second.recipeId===third.recipeId && third.recipeId!==last.recipeId) {
      shift.orders[2]=last;
      shift.orders[3]=third;
    }
  }
  numberKitchenOrders(shift);
  assignKeptMeals(shift);
  v.thought=(offer.items?shopBasketName(shift.orders.at(-1)):offer.name+(extra?'と'+extra.name:''))+'をお願い！';
  return true;
}

// Serve an exact garnish match first. An unclaimed drink on the machine
// has no garnish yet, so the next diner can choose either flavour.
function keptDish(shift,order){
  return shift.held?.find(d=>sameDish(order,d))??shift.prep?.find(d=>d.onTap&&d.recipeId===order.recipeId);
}

function assignKeptMeals(shift){
  if(!shift.held?.length&&!shift.prep?.some(d=>d.onTap))return;
  for(const order of kitchenOrders(shift)){
    if(order.kitchen)continue;
    const dish=keptDish(shift,order);
    if(!dish)continue;
    const source=dish.onTap?shift.prep:shift.held;
    source.splice(source.indexOf(dish),1);
    order.kitchen=dish.kitchen;
    order.mistakes=Math.max(order.mistakes??0,dish.mistakes??0);
  }
}

// Removing one item never frees the other half's slip, timer or cooking job.
function unlinkOrder(shift,order) {
  const index=shift.orders.findIndex(o=>o===order||o.side===order);
  if(index<0)return false;
  const parent=shift.orders[index];
  if(!parent.side){shift.orders.splice(index,1);return true;}
  if(parent===order)shift.orders[index]=parent.side;
  delete parent.side;
  return false;
}

function cancelOrder(state,shift,item,order,keep=false) {
  const last=unlinkOrder(shift,order);
  const v=state.visitors.find(guest=>guest.id===order.visitorId);
  if (last && v) {
    if (order.partial && !v.commercePurchases?.includes(shift.type) && (v.commercePurchases?.length??0)<MAX_VISITOR_PURCHASES) {
      (v.commercePurchases??=[]).push(shift.type);
    }
    if (shift.type==='counter') v.directorSelfPay=true;
    else if (!v.directorDeclined?.includes(shift.type)) (v.directorDeclined??=[]).push(shift.type);
  }
  if(keep && order.kitchen?.phase==='stock'){
    order.kitchen.plateId??=order.id;
    (shift.held??=[]).push(order);
    return;
  }
  if(keep && order.kitchen?.phase==='heat' && kitchenKind(order)==='drink'){
    const glass=addPrep(shift,order.recipeId,order.kitchen.startedAt);
    glass.onTap=true;
    glass.kitchen=order.kitchen;
    return;
  }
  // A walkaway still in line has no transaction and does not break the run.
  if (order.kitchen || order.mistakes || order.tray?.length || ['scan','hand'].includes(order.stage)) {
    if (shift.type==='restaurant') resetKitchenCombo(item);
    if (shift.receptionTotals) shift.receptionTotals.unserved++;
    finishServiceScore(shift,'waste');
  }
  if (!order.kitchen) return;
  chargeWaste(state,shift,item,order);
}

function chargeWaste(state,shift,item,order){
  // Moving/selling a facility ends its shift before inventory leaves the floor.
  const store=item??state.stock.find(e=>e.id===shift.facilityId);
  if (store) {
    const settings=commerceSettings(store);
    store.commerce={...settings,stock:Math.max(0,settings.stock-1)};
    if (!item) resetKitchenCombo(store);
  }
  recordCommercialSale(state,store??{id:shift.facilityId,type:shift.type},0,order.cost,{mode:'waste',price:0});
  shift.lastResult={orderId:order.id,mode:'waste',grade:'waste',name:order.name,revenue:0,cost:order.cost,multiplier:0};
}

export function endDirectorShift(state,endReason) {
  const shift=state.directorShift;
  if (!shift) return '';
  const item=shiftItem(state);
  for (const order of kitchenOrders(shift)) cancelOrder(state,shift,item,order);
  for(const dish of [...(shift.prep??[]),...(shift.held??[]),...(shift.surplus??[])])chargeWaste(state,shift,item,dish);
  if (shift.type==='restaurant') resetKitchenCombo(item);
  state.speed = state.bankrupt ? 0 : (shift.previousSpeed ?? state.speed);
  closeServiceScore(state,endReason);
  delete state.directorShift;
  return '';
}

export function maintainDirectorShift(state,{finishReception=true}={}) {
  const shift=state.directorShift;
  if (!shift) return;
  const item=shiftItem(state);
  if (!matches(shift,item) || shiftProblem(state,item)) { endDirectorShift(state); return; }
  numberKitchenOrders(shift);
  for (const order of kitchenOrders(shift)) {
    const guest=state.visitors.find(v=>v.id===order.visitorId);
    if (state.minute>=order.expiresAt || !guestAtFacility(state,item,guest)) cancelOrder(state,shift,item,order,true);
  }
  assignKeptMeals(shift);
  if (finishReception && shift.type==='counter' && !shift.orders.length &&
      !state.visitors.some(v=>v.phase==='reception' && v.receptionId===item.id) &&
      !hasFutureReceptionArrivals(state)) {
    endDirectorShift(state,state.minute%1440>=CLOSE?'closed':'last-admission');
  }
}

export function directorOrders(state) {
  maintainDirectorShift(state);
  return state.directorShift?.orders??[];
}

export function wasteDirectorOrder(state,id) {
  if (state.speed===0) return '再開してから作業してね。';
  maintainDirectorShift(state);
  const shift=state.directorShift;
  const order=shift&&kitchenJobs(shift).find(entry=>entry.id===id);
  if (!order?.kitchen) return '廃棄できる調理中の料理がないよ。';
  if(order.makeAhead){
    shift.prep.splice(shift.prep.indexOf(order),1);
    chargeWaste(state,shift,shiftItem(state),order);
  }else cancelOrder(state,shift,shiftItem(state),order);
  return '';
}

export function directorRestock(state) {
  if (state.speed===0) return '再開してから作業してね。';
  maintainDirectorShift(state);
  const item=shiftItem(state);
  if (!item || !['shop','restaurant'].includes(item.type)) return '補充する施設の代行を開始してね。';
  return restockCommerce(state,item.id,true);
}

export const directorOrderStage=(order,role)=>order.stage??(role==='counter'?'issue':role==='shop'?'pick':null);

export function directorMistake(state,order) {
  if (state.speed===0 || !state.directorShift?.orders.includes(order)) return '注文を確認してね。';
  markServiceAction(state,order,false);
  if (state.directorShift.type==='counter') {
    const guest='お客 '+order.visitorId;
    return order.stage==='hand'?guest+' に渡そう。':guest+' は「'+order.name+'」だよ。';
  }
  return '注文と違うよ。伝票を確認してね。';
}

export function serviceDirectorOrder(state,id,action,choice) {
  const order=directorOrders(state).find(o=>o.id===id), shift=state.directorShift;
  if (!order || !['shop','counter'].includes(shift.type)) return 'この注文は終了しているよ。';
  if (state.speed===0) return '再開してから作業してね。';
  const stage=directorOrderStage(order,shift.type);
  if (action!==stage) return 'いまの工程を確認してね。';
  if (stage==='hand') {
    if (String(choice)!==String(order.visitorId)) return directorMistake(state,order);
    return completeDirectorOrder(state,order,'manual');
  }
  if(stage==='pick'){
    const rest=shopRemaining(order);
    if(!rest.includes(choice))return directorMistake(state,order);
    order.tray?.push(choice);
    if(rest.length===1)order.stage='scan';
  }else{
    if(choice!==order.recipeId)return directorMistake(state,order);
    order.stage='hand';
  }
  markServiceAction(state,order,true);
  return '';
}

function counterDeadline(state,order,percent) {
  const combo=Math.min(4,state.directorShift.combo??0);
  return order.startedAt+Math.floor((order.expiresAt-order.startedAt)*(percent+2*combo)/100);
}

function gradeCounterService(state,order) {
  const mistakes=order.mistakes??0;
  if (mistakes>=2) return serviceGrade('failure');
  if (!mistakes && state.minute<=counterDeadline(state,order,28)) return serviceGrade('perfect');
  if (!mistakes && state.minute<=counterDeadline(state,order,65)) return serviceGrade('great');
  return serviceGrade('success');
}

function ticketRun(shift,order) {
  const last=shift.lastResult;
  return last?.mode==='manual' && last.name===order.name ? (last.ticketRun??1)+1 : 1;
}

// Use the very same clock and thresholds as the actual hand-off. A new
// target is only a cue, never an extra input, bonus, or shorter deadline.
export function receptionTarget(state,order) {
  const shift=state.directorShift,run=ticketRun(shift,order);
  if (run===1 && !(shift.lastResult?.ticketRun>=2)) return null;
  const {grade}=gradeCounterService(state,order);
  const left=grade==='perfect'?counterDeadline(state,order,28)-state.minute:
    grade==='great'?counterDeadline(state,order,65)-state.minute:null;
  return {run,grade,left};
}

export function directorSummary(state,item,order=null) {
  const summary=serviceSummary(state,item);
  if (!order || !state.directorShift || !kitchenOrders(state.directorShift).includes(order) || order.facilityId!==item?.id) {
    return {...summary,projectedMultiplier:null};
  }
  const grade=item.type==='restaurant'?kitchenGrade(state,item,order):gradeCounterService(state,order);
  return {...summary,projectedMultiplier:grade?servicePayout(state.directorShift,order.price,grade.grade).multiplier:null};
}

export function clearHeldPlates(state,kind='all'){
  const shift=state.directorShift,item=shiftItem(state);
  const matchesKind=d=>kind==='all'||kitchenKind(d)===kind;
  if(shift?.type!=='restaurant'||!item||!shift.held?.some(matchesKind))return '保管中の料理はないよ';
  assignKeptMeals(shift);
  const discarded=shift.held.filter(matchesKind);
  shift.held=shift.held.filter(d=>!matchesKind(d));
  for(const dish of discarded)chargeWaste(state,shift,item,dish);
  return '';
}

export function kitchenRecipient(state,plateId){
  const shift=state.directorShift;
  if(shift?.type!=='restaurant')return null;
  const dish=readyDishes(shift).find(o=>plateKey(o)===plateId);
  if(!dish)return null;
  const item=shiftItem(state);
  // Array order breaks ties when a group arrives in the same simulated minute.
  return kitchenOrders(shift).filter(o=>sameDish(o,dish) && state.minute<o.expiresAt &&
    guestAtFacility(state,item,state.visitors.find(v=>v.id===o.visitorId)))
    .sort((a,b)=>a.startedAt-b.startedAt)[0]??null;
}

// A finishing tap and its sale form one UI action. Keep stock support for
// saved plates and failed payments. Never retry a stale finishing tap.
export function finishKitchenStep(state,item,order,choice){
  if(state.speed===0 || !order || order.kitchen?.phase!=='finish')
    return {error:'盛り付け中の料理を選んでね。'};
  maintainDirectorShift(state);
  const shift=state.directorShift;
  if(!shift)return {error:'代行が終了したよ。'};
  // A full shelf is not a reason to block a made-to-order meal. If checkout
  // fails, put it back on the prep counter rather than overfill the shelf.
  const job=order.kitchen;
  const error=plateKitchenDish(state,item,order,choice,!order.makeAhead);
  if(error || job.phase!=='stock')return {error};
  if(order.makeAhead){
    shift.prep.splice(shift.prep.indexOf(order),1);
    (shift.held??=[]).push(order);
    assignKeptMeals(shift);
    return {error:'',stored:true};
  }
  const key=plateKey(order),recipient=kitchenRecipient(state,key);
  const failure=recipient?serveReadyDish(state,key):'この料理は保管中。同じ注文を待とう。';
  if(failure){
    const {used,limit}=shelfUse(shift,item,kitchenKind(order));
    if(used>limit){
      job.phase='finish';job.finishStep--;
      delete job.platedAt;delete job.plateId;
    }
  }
  return failure?{error:failure}:{error:'',recipient};
}

export function serveReadyDish(state,plateId){
  if(!state.directorShift || state.speed===0)return '再開してから提供しよう';
  maintainDirectorShift(state);
  const target=kitchenRecipient(state,plateId);
  if(!target)return '該当する注文なし。料理は提供台で保管中';
  const shift=state.directorShift, source=readyDishes(shift).find(o=>plateKey(o)===plateId);
  if(source===target)return completeDirectorOrder(state,target,'manual');
  // Only the cooking job follows the plate. The customer, price, timer and
  // position in line stay on the ticket. Keep any second job in progress.
  const previous=target.kitchen, mistakes=target.mistakes;
  target.kitchen=source.kitchen;
  target.mistakes=source.mistakes??0;
  const error=completeDirectorOrder(state,target,'manual');
  if(error){
    if(previous)target.kitchen=previous;else delete target.kitchen;
    if(mistakes!==undefined)target.mistakes=mistakes;else delete target.mistakes;
    return error;
  }
  const held=shift.held?.indexOf(source)??-1;
  if(previous){
    if(previous.phase==='stock')previous.plateId??=target.id;
    source.kitchen=previous;
    source.mistakes=mistakes??0;
  }else{
    delete source.kitchen;
    delete source.mistakes;
  }
  if(held>=0 && previous?.phase!=='stock'){
    shift.held.splice(held,1);
    // A plate can be handed over while another portion is still on the stove.
    // Keep that pan and its exact cooking time in the newly freed prep slot.
    if(previous){
      const pan=addPrep(shift,source.recipeId,previous.startedAt);
      pan.kitchen=previous;
      pan.mistakes=mistakes??0;
    }
  }
  assignKeptMeals(shift);
  return '';
}

export function settleDirectorOrder(state,id,mode) {
  maintainDirectorShift(state);
  const order=state.directorShift&&kitchenOrders(state.directorShift).find(entry=>entry.id===id);
  if (!order || !['manual','skip'].includes(mode)) return 'この注文は終了しているよ。';
  if (mode==='manual' && state.directorShift.type!=='restaurant') return '商品か入場券を用意して、お客さんに手渡してね。';
  if(mode==='manual')return serveReadyDish(state,plateKey(order));
  return completeDirectorOrder(state,order,mode);
}

function completeDirectorOrder(state,order,mode) {
  if (state.speed===0) return '再開してから作業してね。';
  if (mode==='skip' && state.minute<order.eligibleAt) return '受付処理中だよ。少し待ってね。';
  const shift=state.directorShift,item=shiftItem(state);
  const v=state.visitors.find(guest=>guest.id===order.visitorId);
  const ticket=item.type==='counter';
  let graded;
  if (mode==='skip') {
    if (order.kitchen) return '調理を始めた料理は、仕上げて提供するか廃棄してね。';
    graded=serviceGrade('skip');
  } else if (item.type==='restaurant') {
    graded=kitchenGrade(state,item,order);
    if (!graded) return '注文に合う料理を完成させてね。';
  } else graded=gradeCounterService(state,order);
  const payout=servicePayout(shift,order.price,graded.grade);
  const {revenue}=payout;
  const stock=item.type==='shop'?shopStockCovers(item,shift.orders):commerceSettings(item)?.stock;
  if (!ticket && (!stock || (!isCreator(state) && order.cost>revenue && state.cash<order.cost-revenue))) return '在庫か原価の支払資金が不足しているよ。';
  if (mode==='manual') markServiceAction(state,order,true);
  const name=order.items?shopBasketName(order):order.name;
  const last=unlinkOrder(shift,order);
  if (ticket) {
    completeAdmission(state,v,true,revenue);
    recordDirectorAdmission(state,order.price,revenue,mode);
    recordReceptionPayout(shift,order.price,revenue,mode);
    // A retry is one completed admission. Older shifts lack a reliable count.
    if (graded.grade==='success' && order.mistakes && shift.receptionTotals?.recovered!==undefined) {
      shift.receptionTotals.recovered++;
    }
  } else {
    if (item.type==='shop') {
      for(const id of shopItems(order))consumeShopGood(item,id);
    }
    else {
      const settings=commerceSettings(item);
      item.commerce={...settings,stock:settings.stock-1};
    }
    recordCommercialSale(state,item,revenue,order.cost,{mode,price:order.price},visitingFromDisplay(state,item,v));
    if(last){
      (v.commercePurchases??=[]).push(item.type);
      finishCommercialVisit(state,v,item,name);
    }else{
      const pending=shift.orders.find(o=>o.visitorId===order.visitorId);
      pending.partial=true;
      v.thought='あと'+pending.name+'を待ってるよ。';
    }
    if (item.type==='restaurant') {
      if (mode==='skip') resetKitchenCombo(item);
      else finishKitchenOrder(state,item,order,graded,revenue);
    }
  }
  finishServiceScore(shift,graded.grade);
  if(last)shift.served++;
  shift.revenue+=revenue;
  shift.lastResult={orderId:order.id,mode,name,cost:order.cost,base:order.price,
    ...(ticket && mode==='manual'?{ticketRun:ticketRun(shift,order)}:{}),
    adjustment:revenue-order.price,grade:graded.grade,...payout};
  return '';
}

function validPortionFlags(o){
  return !o.makeAhead && o.onTap===undefined && (o.pair===undefined || o.pair===true) &&
    (o.partial===undefined || (o.partial===true && o.pair && !o.side));
}

function validSide(o,shift,minute){
  if(!validPortionFlags(o))return false;
  const base=shift.facilityId+'/'+o.visitorId;
  if(o.id!==base && !(o.pair && o.id===base+'/2' && !o.side))return false;
  if(o.side===undefined)return true;
  const side=o.side;
  return !!side && o.pair && side.pair && !side.partial && validPortionFlags(side) &&
    side.side===undefined && side.stage===undefined && side.id===base+'/2' && side.recipeId!==o.recipeId &&
    ['slip','visitorId','facilityId','startedAt','expiresAt','eligibleAt'].every(key=>side[key]===o[key]) &&
    (side.mistakes===undefined || (whole(side.mistakes)&&side.mistakes<=3)) &&
    validKitchenOrder(side,minute,shift.startedAt);
}

function validPrep(shift,dish,seen){
  const prefix=shift.facilityId+'/prep/';
  if(!dish || dish.makeAhead!==true || dish.visitorId!==undefined || dish.side!==undefined ||
    dish.facilityId!==shift.facilityId || dish.price!==0 ||
    !dish.kitchen || !whole(dish.startedAt) || dish.startedAt<shift.startedAt ||
    (dish.mistakes!==undefined && (!whole(dish.mistakes)||dish.mistakes>3)) ||
    typeof dish.id!=='string' || seen.has(dish.id) || !shift.prepSerial)return false;
  if(dish.onTap!==undefined && (dish.onTap!==true || kitchenKind(dish)!=='drink' ||
      dish.kitchen.phase!=='heat'||dish.request!==undefined))return false;
  const serial=Number(dish.id.slice(prefix.length));
  seen.add(dish.id);
  return whole(serial) && serial>0 && serial<=shift.prepSerial && dish.id===prefix+serial;
}

export function validDirectorService(state) {
  const shift=state.directorShift;
  if (!validServiceRecords(state)) return false;
  if (shift===undefined) return true;
  if (shift && Object.hasOwn(shift, 'previousSpeed') &&
      (!managementSpeeds.includes(shift.previousSpeed) || ![0, 1].includes(state.speed))) return false;
  if (!supportsService(state) || !shift || !jobs.includes(shift.type) ||
      typeof shift.facilityId!=='string' || !shift.facilityId || typeof shift.pose!=='string' ||
      !whole(shift.startedAt) || shift.startedAt>state.minute || !whole(shift.revenue) || !whole(shift.served) ||
      !validShiftScore(shift) || !Array.isArray(shift.orders) || shift.orders.length>maxOrders) return false;
  const restaurant=shift.type==='restaurant',prepIds=new Set();
  if(shift.separateDrinks!==undefined && (!restaurant || shift.separateDrinks!==true))return false;
  if(shift.prepSerial!==undefined && (!restaurant || !whole(shift.prepSerial) || shift.prepSerial>=Number.MAX_SAFE_INTEGER))return false;
  if(shift.prep!==undefined){
    if(!restaurant || !Array.isArray(shift.prep) || shift.prep.length>8)return false;
    for(const d of shift.prep){
      if(!validPrep(shift,d,prepIds) || d.startedAt!==d.kitchen.startedAt ||
        !['heat','finish'].includes(d.kitchen.phase) || !validKitchenOrder(d,state.minute,shift.startedAt))return false;
    }
  }
  const ids=new Set(),slips=new Set();
  for (const o of shift.orders) {
    if (!o || !whole(o.visitorId) || ids.has(o.visitorId) || o.facilityId!==shift.facilityId ||
        (restaurant ? !validSide(o,shift,state.minute) :
          o.id!==shift.facilityId+'/'+o.visitorId || o.side!==undefined || o.pair!==undefined || o.makeAhead!==undefined) ||
        typeof o.name!=='string' ||
        typeof o.recipeId!=='string' || ![o.price,o.cost,o.startedAt,o.expiresAt,o.eligibleAt].every(whole) ||
        o.startedAt<shift.startedAt || o.startedAt>state.minute || ![patience,legacyPatience].includes(o.expiresAt-o.startedAt) ||
        o.eligibleAt!==o.startedAt+(shift.type==='restaurant'?5:2)) return false;
    if (shift.type==='counter' && (o.cost!==0 || !['adult-ticket','child-ticket'].includes(o.recipeId))) return false;
    if (o.mistakes!==undefined && (!whole(o.mistakes) || o.mistakes>3)) return false;
    if (o.stage!==undefined && !(shift.type==='shop'?['pick','scan','hand']:shift.type==='counter'?['issue','hand']:[]).includes(o.stage)) return false;
    if (shift.type==='shop' ? !validShopBasket(o) :
        o.items!==undefined||o.tray!==undefined||o.shopPrice!==undefined)return false;
    if (shift.type==='restaurant') {
      if (o.slip!==undefined) {
        if(!whole(o.slip)||o.slip<1||o.slip>maxOrders||slips.has(o.slip))return false;
        slips.add(o.slip);
      }
      const recipe=KITCHEN_RECIPES[o.recipeId];
      if (!recipe || o.cost!==recipe.cost || o.price>Math.round(MAX_COMMERCE_PRICE*recipe.price/PRODUCTS.restaurant.price)) return false;
    }
    if (shift.type==='restaurant' ? !validKitchenOrder(o,state.minute,shift.startedAt) : o.kitchen!==undefined) return false;
    ids.add(o.visitorId);
  }
  if(shift.type==='shop' && !shopStockCovers(shiftItem(state),shift.orders))return false;
  if(!validBuns(shift,shiftItem(state)))return false;
  for(const key of ['held','surplus']){
    if(shift[key]===undefined)continue;
    if(shift.type!=='restaurant'||!Array.isArray(shift[key])||shift[key].length>50)return false;
    for(const dish of shift[key]){
      if(!dish || dish.onTap!==undefined || !whole(dish.startedAt) || dish.startedAt>state.minute || dish.side!==undefined ||
        !dish.kitchen || (dish.kitchen.phase==='stock')!==(key==='held') ||
        !validKitchenOrder(dish,state.minute,shift.startedAt))return false;
      if(dish.makeAhead){
        if(!validPrep(shift,dish,prepIds) || (key==='held' && !dish.request))return false;
      }else if(!whole(dish.visitorId) || dish.facilityId!==shift.facilityId || !validSide(dish,shift,state.minute))return false;
    }
  }
  if(shift.type==='restaurant'){
    const plates=readyDishes(shift),item=shiftItem(state);
    if(item?.type!=='restaurant'||new Set(plates.map(plateKey)).size!==plates.length)return false;
    const capacity=kitchenCapacity(item),drinks=kitchenJobs(shift).filter(o=>kitchenKind(o)==='drink');
    // A pre-split shift can already contain three or four finished sodas.
    // Keep those portions valid until served. All new prep uses shelfUse.
    const legacy=Math.max(Math.min(4,1+(item.level??1)),capacity.stock);
    if(drinks.filter(o=>o.kitchen?.phase==='heat').length>capacity.stations.drink ||
      drinks.filter(o=>o.kitchen?.phase==='finish').length>capacity.drinkPrep ||
      shelfUse(shift,item,'food').used>(shift.separateDrinks?capacity.stock:legacy) ||
      shelfUse(shift,item,'drink').used>(shift.separateDrinks?capacity.drinkStock:legacy) ||
      reservedStock(state,item)>commerceSettings(item).stock)return false;
  }
  const r=shift.lastResult;
  if (r?.ticketRun!==undefined && (shift.type!=='counter' || !whole(r.ticketRun) ||
      r.ticketRun<1 || r.ticketRun>shift.served)) return false;
  return r===undefined || (!!r && ['manual','skip','waste'].includes(r.mode) && typeof r.name==='string' &&
    typeof r.orderId==='string' && typeof r.grade==='string' && whole(r.cost) && whole(r.revenue) &&
    Number.isFinite(r.multiplier) && r.multiplier>=0 && r.multiplier<=2 && validReceiptBonus(r));
}
