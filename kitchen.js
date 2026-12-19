import { supportsService } from './modes.js';
import { markServiceAction, serviceGrade } from './service-performance.js';
// Each guest has one slip. The cooking stations see each portion separately,
// including work started before any matching guest arrives.
export const kitchenOrders=shift=>shift.orders.flatMap(o=>o.side?[o,o.side]:[o]);
export const kitchenJobs=shift=>[...kitchenOrders(shift),...(shift.prep??[])];
const recipes = [
  {id:'aquarium-curry', name:'水族館カレー', level:1, station:'stove', ingredient:'カレー鍋', price:1400, cost:470,
    minutes:14, window:10, middle:'鍋をかき混ぜる', pickup:'火を止める',
    steps:[['ごはんにかける','バンズにはさむ'],['福神漬け','氷']]},
  {id:'hamburger', name:'ハンバーガー', level:1, station:'grill', ingredient:'パティ', price:900, cost:310,
    minutes:12, window:9, middle:'パティを返す', pickup:'焼き上がりを取る',
    steps:[['バンズにはさむ','器に盛る'],['レタス','福神漬け']]},
  {id:'fries', name:'フライドポテト', level:1, station:'fryer', ingredient:'カットポテト', price:480, cost:150,
    minutes:9, window:7, pickup:'油を切る', steps:[['塩を振る','ソーダを注ぐ']]},
  // The dispenser shuts off when full. No countdown or pickup penalty;
  // the guest still has their own deadline, independent of the glass.
  {id:'deep-blue-soda', name:'深海ブルーソーダ', level:1, station:'drink', ingredient:'青いシロップ', price:550, cost:160,
    minutes:6, window:Infinity, pickup:'グラスを取る', steps:[['氷','青ネギ'],['炭酸水','カレーソース']]},
  {id:'hotdog', name:'ホットドッグ', level:2, station:'grill', ingredient:'ソーセージ', price:800, cost:260,
    minutes:10, window:9, pickup:'ソーセージを取る', steps:[['ロールパン','麺の器'],['マスタード','粉糖']]},
  {id:'ramen', name:'ラーメン', level:3, station:'stove', ingredient:'生麺', price:1100, cost:380,
    minutes:10, window:6, pickup:'湯切りする', steps:[['しょうゆスープ','炭酸水'],['青ネギ','レタス']]},
  {id:'paw-pancake', name:'肉球パンケーキ', level:4, station:'grill', ingredient:'パンケーキ生地', price:1050, cost:290,
    minutes:14, window:7, middle:'生地を返す', pickup:'皿に取る', steps:[['肉球の型で粉糖','マスタード'],['メープル','しょうゆスープ']]}
];
const shelfNames = {fries:'ポテト','deep-blue-soda':'シロップ','paw-pancake':'生地'};
const choiceNames = {'バンズにはさむ':'バンズ','ごはんにかける':'ごはん','肉球の型で粉糖':'肉球粉糖','レモン炭酸水':'レモン炭酸','しょうゆスープ':'しょうゆ','カレーソース':'カレー'};
export const choiceName=choice=>choiceNames[choice]??choice.replace('を振る','');
const stationNames = {grill:'フライパン', fryer:'フライヤー', drink:'ドリンク機', stove:'鍋'};
export const KITCHEN_RECIPES = Object.freeze(Object.fromEntries(recipes.map(recipe => [recipe.id, Object.freeze({
  ...recipe, shelfName:shelfNames[recipe.id]??recipe.ingredient, stationName:stationNames[recipe.station], finish:recipe.steps[0][0], choices:recipe.steps[0]
})])));

export function availableRecipes(item) {
  return Object.values(KITCHEN_RECIPES).filter(recipe => recipe.level <= (item?.level ?? 1));
}
export function kitchenMenu(item) {
  return item.kitchenMenu ?? availableRecipes(item).map(recipe => recipe.id);
}
export function setKitchenMenu(item, id, enabled) {
  if (item?.type !== 'restaurant' || !availableRecipes(item).some(r => r.id === id)) return 'この料理はまだ提供できないよ。';
  const selection = new Set(kitchenMenu(item));
  if (enabled) selection.add(id);
  else selection.delete(id);
  if (!selection.size) return '提供する料理を1品以上残してね。';
  item.kitchenMenu = [...selection];
  return '';
}

export function kitchenOffer(state, item, visitor, openOrders = []) {
  const menu = kitchenMenu(item);
  // Vary the customer's request across visits and days, keeping the offer stable on reload.
  const seed = Math.imul(visitor.id + Math.floor(state.minute / 1440), 0x9e3779b1) >>> 0;
  const index = (seed >>> 16) % menu.length;
  let recipe = KITCHEN_RECIPES[menu[index]] ?? KITCHEN_RECIPES['aquarium-curry'];
  if (openOrders.length) {
    // New arrivals can order a cook-to-order special from an idle appliance.
    // Once three devices have work, upgraded burners can take a second dish.
    const capacity=kitchenCapacity(item).stations, load={grill:0,fryer:0,stove:0,drink:0};
    for (const o of openOrders) {
      if (!o.kitchen || o.kitchen.phase === 'heat') load[KITCHEN_RECIPES[o.recipeId].station]++;
    }
    const varyStations=Object.values(load).filter(Boolean).length<3;
    let available=null;
    for (let offset=0; offset<menu.length; offset++) {
      const choice=KITCHEN_RECIPES[menu[(index+offset)%menu.length]];
      if (load[choice.station]>=capacity[choice.station]) continue;
      available??=choice;
      if (!varyStations || load[choice.station]===0) { available=choice; break; }
    }
    if (available) recipe=available;
  }
  const price = Math.round((item.commerce?.price ?? 1400) * recipe.price / 1400);
  return {id:recipe.id, name:recipe.name, price, cost:recipe.cost};
}

export function kitchenCapacity(item) {
  // Owned vessels and live burners are separate resources. Drinks and
  // fryers have their own power, so they never occupy a stove ring.
  const i=Math.max(0,Math.min(4,(item?.level??1)-1));
  const pans=[1,2,2,3,4][i], pots=[1,2,2,2,2][i], burners=[2,2,3,4,4][i], drink=i>=1?2:1;
  return {pots,pans,burners,prep:[1,2,2,3,3][i],stock:[3,3,4,4,4][i],pantry:30+5*i,
    drinkPrep:drink,drinkStock:drink,stations:{grill:pans,stove:pots,fryer:i>=2?2:1,drink}};
}

// A bare bun marks a physical place on the food counter. The patty already
// reserves a whole portion, so placing/returning bread never charges one twice.
export const bunSlots=shift=>shift?.buns??[];
export const hasBun=(shift,order)=>order?.recipeId==='hamburger' && bunSlots(shift).length>0;
export function foodPrepSlots(shift,item){
  const board=Array(kitchenCapacity(item).prep).fill(null);
  for(const i of bunSlots(shift))board[i]='bun';
  const pending=[];
  for(const o of kitchenJobs(shift)){
    if(o.kitchen?.phase!=='finish'||KITCHEN_RECIPES[o.recipeId].station==='drink')continue;
    const i=o.kitchen.prepSlot;
    if(i===undefined)pending.push(o); // v0.4.42 saves
    else board[i]=o;
  }
  for(const o of pending)board[board.indexOf(null)]=o;
  return board;
}
export function validBuns(shift,item){
  if(shift.type!=='restaurant')return shift.buns===undefined;
  if(!item || item.type!=='restaurant' || (shift.buns!==undefined && !Array.isArray(shift.buns)))return false;
  const used=new Set(),limit=kitchenCapacity(item).prep;
  const claim=i=>{
    if(!Number.isInteger(i)||i<0||i>=limit||used.has(i))return false;
    used.add(i);
    return true;
  };
  if(!bunSlots(shift).every(claim))return false;
  let count=used.size;
  for(const o of kitchenJobs(shift)){
    const job=o.kitchen;
    if(job?.phase!=='finish'||KITCHEN_RECIPES[o.recipeId].station==='drink')continue;
    if(++count>limit || (job.prepSlot!==undefined&&!claim(job.prepSlot)))return false;
  }
  return true;
}
export function setKitchenBun(state,item,index,place){
  const shift=state.directorShift;
  if(!supportsService(state)||state.bankrupt||state.speed===0||shift?.type!=='restaurant'||
      shift.facilityId!==item?.id||!state.items.includes(item))return '厨房を再開してね。';
  const board=foodPrepSlots(shift,item);
  if(!Number.isInteger(index)||board[index]!== (place?null:'bun'))return 'この枠は使用中だよ。';
  if(place)(shift.buns??=[]).push(index);
  else shift.buns.splice(shift.buns.indexOf(index),1);
  return '';
}

export function kitchenSpace(item,orders,station){
  const c=kitchenCapacity(item),active=orders.filter(o=>o.kitchen?.phase==='heat').map(o=>KITCHEN_RECIPES[o.recipeId].station);
  if(active.filter(id=>id===station).length>=c.stations[station])return stationNames[station]+'は使用中だよ。';
  const hot=id=>id==='stove'||id==='grill';
  if(hot(station)&&active.filter(hot).length>=c.burners)return 'コンロが満杯。先に焼けたものを取り出そう';
  return '';
}

export const sameDish=(a,b)=>a.recipeId===b.recipeId && kitchenRequest(a)===kitchenRequest(b);
export const plateKey=o=>o.kitchen?.plateId??o.id;
export const kitchenKind=o=>KITCHEN_RECIPES[o?.recipeId]?.station==='drink'?'drink':'food';
export const readyDishes=(shift,kind='all')=>[...kitchenOrders(shift).filter(o=>o.kitchen?.phase==='stock'),...(shift.held??[])]
  .filter(o=>kind==='all'||kitchenKind(o)===kind)
  .sort((a,b)=>a.kitchen.platedAt-b.kitchen.platedAt);
// A glass left in the dispenser by a departing guest still uses one portion
// and a nozzle. It does not need a shelf reservation until picked up as prep.
export const prepReservations=(shift,kind='all')=>(shift.prep??[])
  .filter(o=>!o.onTap&&(kind==='all'||kitchenKind(o)===kind)).length;
export function shelfUse(shift,item,kind){
  const c=kitchenCapacity(item);
  return {used:readyDishes(shift,kind).length+prepReservations(shift,kind),limit:kind==='drink'?c.drinkStock:c.stock};
}

function activeTicket(state, item, order) {
  const shift = state.directorShift;
  return supportsService(state) && !state.bankrupt && state.speed !== 0 && item?.type === 'restaurant' &&
    shift?.facilityId === item.id && order?.facilityId === item.id && state.items.includes(item) &&
    (order.makeAhead ? shift.prep?.includes(order) : kitchenOrders(shift).includes(order) && state.minute < order.expiresAt);
}

// Choosing an ingredient is enough to start a real outstanding ticket.
// Prefer an explicitly selected ticket, otherwise keep acceptance order.
export function ingredientOrder(orders,recipeId,selectedId){
  const eligible=o=>o.recipeId===recipeId&&!o.kitchen;
  return orders.find(o=>o.id===selectedId&&eligible(o))??orders.find(eligible);
}

export function startKitchenDish(state, item, order, recipeId, station = null) {
  if (!activeTicket(state, item, order)) return '有効な厨房の注文を選んでね。';
  if (order.kitchen) return 'この伝票はすでに調理中だよ。';
  const recipe = KITCHEN_RECIPES[recipeId];
  if (!recipe || recipe.id !== order.recipeId || (station!==null && station!==recipe.station)) {
    markServiceAction(state,order,false);
    resetKitchenCombo(item);
    return '注文の食材と調理器具を確認してね。';
  }
  const error=kitchenSpace(item,kitchenJobs(state.directorShift),recipe.station);
  if(error)return error;
  markServiceAction(state,order,true);
  order.kitchen = {phase:'heat', startedAt:state.minute, finishStep:0, mistakes:0};
  return '';
}

// A guest's finishing request follows their ticket throughout the shift and through a reload.
const alternatives = {'aquarium-curry':'らっきょう', hamburger:'トマト', fries:'のり塩を振る',
  'deep-blue-soda':'レモン炭酸水', hotdog:'ケチャップ', ramen:'焼きのり', 'paw-pancake':'はちみつ'};
export function kitchenRequest(order) {
  const recipe = KITCHEN_RECIPES[order?.recipeId];
  if (!recipe) return '';
  if(order.request!==undefined)return order.request;
  if(order.makeAhead)return recipe.steps.at(-1)[0];
  return order.visitorId % 2 === 0 ? alternatives[recipe.id] : recipe.steps.at(-1)[0];
}
export function kitchenProgress(state, order) {
  const job = order?.kitchen, recipe = KITCHEN_RECIPES[order?.recipeId];
  const status = (phase, label, progress = 0, remaining = 0) => ({phase, label, progress, remaining});
  if (!job || !recipe) return status('waiting', '食材を選ぶ');
  if (job.phase === 'stock') return status('stock', '提供できるよ', 1);
  if (job.phase === 'finish') {
    const last = job.finishStep === recipe.steps.length - 1;
    const step = recipe.steps[job.finishStep];
    const choices = last ? [step[0], alternatives[recipe.id]] : step;
    const finish = last ? kitchenRequest(order) : step[0];
    const freeChoice=last&&!!order.makeAhead;
    return {...status('finishing',freeChoice?'仕上げを選んで作り置き':'仕上げ ' + (job.finishStep + 1) + '/' + recipe.steps.length + '・' + finish),
      choices:[...choices], finish,freeChoice};
  }
  const elapsed = state.minute - job.startedAt;
  const end = recipe.minutes + recipe.window;
  if (elapsed >= end) return status('burnt', recipe.station==='stove' ? (recipe.id==='ramen' ? '麺がのびた' : '煮詰まった') : '焦げた', 1);
  if (recipe.middle && job.turnedAt === undefined && elapsed >= Math.ceil(recipe.minutes / 2)) {
    return status('turn', recipe.middle, Math.min(1, elapsed / recipe.minutes), end - elapsed);
  }
  if (elapsed >= recipe.minutes) return status('ready', recipe.pickup, 1, end - elapsed);
  const next = recipe.middle && job.turnedAt === undefined ? Math.ceil(recipe.minutes / 2) : recipe.minutes;
  return status('heating', {grill:'焼き中', fryer:'揚げ中', drink:'注ぎ中', stove:recipe.id === 'ramen' ? '茹で中' : '煮込み中'}[recipe.station],
    Math.min(1, elapsed / recipe.minutes), next - elapsed);
}

// A full prep counter is a temporary bottleneck, not a bad input.
// The canvas, tickets and hint all point to the same actionable dish.
export const kitchenNumber=(orders,o)=>o.makeAhead?'作':(o.slip??orders.indexOf(o)+1);
export function kitchenBlock(state,item,selected){
  const shift=state.directorShift;
  if(!shift)return null;
  const jobs=kitchenJobs(shift),kind=kitchenKind(selected),drink=kind==='drink';
  const prep=jobs.filter(o=>o.kitchen?.phase==='finish'&&kitchenKind(o)===kind);
  const capacity=kitchenCapacity(item);
  if(drink?prep.length<capacity.drinkPrep:prep.length+bunSlots(shift).length<capacity.prep)return null;
  if(selected?.kitchen?.phase==='heat' && hasBun(shift,selected))return null;
  let waiting,minutes=Infinity;
  for(const o of jobs){
    if(o.kitchen?.phase!=='heat'||kitchenKind(o)!==kind||hasBun(shift,o))continue;
    const p=kitchenProgress(state,o);
    if(p.phase==='ready'&&(!waiting||p.remaining<minutes)){waiting=o;minutes=p.remaining;}
  }
  if(!waiting)return null;
  const first=prep.includes(selected)?selected:prep[0]??null;
  const number=first&&kitchenNumber(jobs,first);
  const stockFull=!!first?.makeAhead && readyDishes(shift,kind).length>=(drink?capacity.drinkStock:capacity.stock);
  const priority=!first?'バンズ':stockFull?(drink?'ドリンク棚':'保管皿'):first.makeAhead?'作り置き':number+'番';
  const timer=KITCHEN_RECIPES[waiting.recipeId].stationName+(Number.isFinite(minutes)?'あと'+Math.ceil(minutes)+'分':'は満タン');
  return {first,number,stockFull,priority,timer};
}

export function collectKitchenDish(state, item, order) {
  if (!activeTicket(state, item, order)) return '有効な厨房の注文を選んでね。';
  const progress = kitchenProgress(state, order), job = order.kitchen;
  if (progress.phase === 'turn') { job.turnedAt = state.minute; markServiceAction(state,order,true); return ''; }
  if (progress.phase !== 'ready') return progress.phase === 'burnt' ? 'この材料は廃棄しよう。' : '取り出せるタイミングを待ってね。';
  const block=kitchenBlock(state,item,order);
  if(block)return '盛り付け台が満杯。先に'+block.priority+'・'+block.timer;
  if(order.onTap){
    const {used,limit}=shelfUse(state.directorShift,item,'drink');
    if(used>=limit)return 'ドリンク棚が満杯。グラスはこのまま次の注文にも使えるよ。';
    delete order.onTap;
  }
  markServiceAction(state,order,true);
  if(KITCHEN_RECIPES[order.recipeId].station!=='drink'){
    const shift=state.directorShift;
    if(hasBun(shift,order)){
      job.prepSlot=shift.buns.shift();
      job.finishStep=1; // The patty lands directly on the first bun laid out.
    }else job.prepSlot=foodPrepSlots(shift,item).indexOf(null);
  }
  job.collectedAt = state.minute;
  job.phase = 'finish';
  return '';
}

export function plateKitchenDish(state, item, order, choice, direct=false) {
  if (!activeTicket(state, item, order)) return '有効な厨房の注文を選んでね。';
  const progress = kitchenProgress(state, order);
  if (progress.phase !== 'finishing') return '取り出した料理を選んでね。';
  const job = order.kitchen;
  // A make-ahead portion has already reserved its spot, including old
  // saves with extra drinks from the formerly shared shelf.
  if(!direct && !order.makeAhead && job.finishStep+1===KITCHEN_RECIPES[order.recipeId].steps.length){
    const kind=kitchenKind(order),{used,limit}=shelfUse(state.directorShift,item,kind);
    if(used>=limit)return kind==='drink'?'ドリンク棚が満杯。先にグラスを渡そう':'提供台が満杯。先に完成皿をタップしよう';
  }
  const correct=progress.freeChoice?progress.choices.includes(choice):choice===progress.finish;
  markServiceAction(state,order,correct);
  if (!correct) {
    job.mistakes = Math.min(3, job.mistakes + 1);
    resetKitchenCombo(item);
    return '注文と違う仕上げだよ。伝票をもう一度見てね。';
  }
  if(progress.freeChoice)order.request=choice;
  job.finishStep++;
  if (job.finishStep === KITCHEN_RECIPES[order.recipeId].steps.length) {
    job.phase = 'stock';
    job.platedAt = state.minute;
    job.plateId = order.id+'@'+state.minute;
  }
  return '';
}

export function kitchenGrade(state, item, order) {
  if (!activeTicket(state, item, order) || order.kitchen?.phase !== 'stock') return null;
  const recipe = KITCHEN_RECIPES[order.recipeId], job = order.kitchen;
  const wait = (state.minute - order.startedAt) / Math.max(1, order.expiresAt - order.startedAt);
  const late = (job.collectedAt - job.startedAt - recipe.minutes) / recipe.window;
  const turnDelay = recipe.middle ? (job.turnedAt - job.startedAt - Math.ceil(recipe.minutes / 2)) / recipe.window : 0;
  const combo=state.directorShift.combo??0;
  const mistakes=Math.max(order.mistakes??0,job.mistakes);
  if (mistakes>=2) return serviceGrade('failure');
  if (!mistakes && wait<=.65 && late<=.35 && turnDelay<=.55) return serviceGrade('perfect');
  if (!mistakes && wait<=.82 && late<=.65+Math.min(3,combo)*.05) return serviceGrade('great');
  return serviceGrade('success');
}

export function resetKitchenCombo(item) { if (item?.kitchenRecords) item.kitchenRecords.combo = 0; }

// Called only by the transaction that actually removes and settles this ticket.
export function finishKitchenOrder(state, item, order, graded, revenue) {
  if (!graded || order.kitchen?.phase !== 'stock' || item.type !== 'restaurant') return;
  const records = item.kitchenRecords ??= {combo:0, bestCombo:0, served:0, bestSale:0, mastery:{}};
  records.served++;
  records.combo = graded.grade === 'failure' ? 0 : Math.min(99, records.combo + 1);
  records.bestCombo = Math.max(records.bestCombo, records.combo);
  records.bestSale = Math.max(records.bestSale, revenue);
  records.mastery[order.recipeId] = Math.min(99, (records.mastery[order.recipeId] ?? 0) + (graded.grade === 'failure' ? 0 : 1));
}

// Legacy callers still pass a guest. The transaction resolves the actual
// recipient from the live queue, never from a portrait or selected ticket.
export function serveKitchenDish(state,item,dishOrder,guestOrder,settleDirectorOrder){
  if(!activeTicket(state,item,dishOrder)||dishOrder.kitchen?.phase!=='stock')return 'この料理は提供できないよ。';
  return settleDirectorOrder(state,dishOrder.id,'manual');
}

const natural = n => Number.isSafeInteger(n) && n >= 0;
export function validKitchenItem(item) {
  const r = item.kitchenRecords, menu = item.kitchenMenu;
  if (r === undefined && menu === undefined) return true;
  if (item.type !== 'restaurant') return false;
  const allowed = availableRecipes(item).map(recipe => recipe.id);
  if (menu !== undefined && (!Array.isArray(menu) || !menu.length || new Set(menu).size !== menu.length ||
      !menu.every(id => allowed.includes(id)))) return false;
  if (r === undefined) return true;
  return r && [r.combo, r.bestCombo, r.served, r.bestSale].every(natural) && r.combo <= r.bestCombo &&
    r.bestCombo <= 99 && r.bestCombo <= r.served && r.mastery && typeof r.mastery === 'object' && !Array.isArray(r.mastery) &&
    Object.entries(r.mastery).every(([key, count]) => Object.hasOwn(KITCHEN_RECIPES, key) && natural(count) && count <= Math.min(99, r.served));
}
export function validKitchenOrder(order, minute, shiftStart=order.startedAt) {
  if (!Object.hasOwn(KITCHEN_RECIPES, order.recipeId)) return false;
  const recipe = KITCHEN_RECIPES[order.recipeId];
  if(order.request!==undefined && ![recipe.steps.at(-1)[0],alternatives[recipe.id]].includes(order.request))return false;
  if (order.name !== recipe.name || order.cost !== recipe.cost || !natural(order.price) || order.price > Math.round(100_000 * recipe.price / 1400)) return false;
  const job = order.kitchen;
  if (job === undefined) return true;
  if (!job || !natural(job.startedAt) || job.startedAt < shiftStart || job.startedAt > minute ||
      !natural(job.mistakes) || job.mistakes > 3 || !natural(job.finishStep)) return false;
  if(job.plateId!==undefined && (job.phase!=='stock'||typeof job.plateId!=='string'||job.plateId.length>120||!job.plateId))return false;
  const end = job.startedAt + recipe.minutes + recipe.window;
  if (job.turnedAt !== undefined && (!recipe.middle || !natural(job.turnedAt) ||
      job.turnedAt < job.startedAt + Math.ceil(recipe.minutes / 2) || job.turnedAt >= end || job.turnedAt > minute)) return false;
  if (job.phase === 'heat') return job.finishStep === 0 && job.collectedAt === undefined && job.platedAt === undefined;
  if (!natural(job.collectedAt) || job.collectedAt < job.startedAt + recipe.minutes || job.collectedAt >= end || job.collectedAt > minute ||
      (recipe.middle && (job.turnedAt === undefined || job.turnedAt > job.collectedAt))) return false;
  if (job.phase === 'finish') return job.finishStep < recipe.steps.length && job.platedAt === undefined;
  return job.phase === 'stock' && job.finishStep === recipe.steps.length && natural(job.platedAt) && job.platedAt >= job.collectedAt && job.platedAt <= minute;
}

// A hint is a projection of the live ticket, never another saved progress flag.
export function kitchenGuide(state,item,o,block=kitchenBlock(state,item,o)){
  const p=kitchenProgress(state,o), r=KITCHEN_RECIPES[o.recipeId];
  const guide=(action,value,text)=>({action,value,text});
  const orders=kitchenJobs(state.directorShift),kind=kitchenKind(o),drink=kind==='drink';
  const stock=readyDishes(state.directorShift,kind);
  const clear=()=>{
    const first=stock.find(d=>orders.some(t=>!t.makeAhead&&sameDish(d,t)));
    if(drink)return first?guide('stock',plateKey(first),'ドリンク棚が満杯。グラスをタップして渡そう'):guide('','','グラスはこのまま次の注文にも使えるよ');
    return first?guide('stock',plateKey(first),'提供台が満杯。完成皿をタップして渡そう'):guide('','','注文待ちの皿が満杯。設定から片付けられるよ');
  };
  if(block && p.phase!=='turn' && p.phase!=='burnt'){
    if(!block.first)return guide('return-bun',String(bunSlots(state.directorShift)[0]),'バンズをタップで戻せるよ');
    if(block.stockFull)return clear();
    const step=kitchenProgress(state,block.first);
    const text='先に'+block.priority+(step.freeChoice?'の仕上げを選択':'の「'+choiceName(step.finish)+'」')+'・'+block.timer;
    return {...guide('plate',step.finish,text),order:block.first.id};
  }
  switch(p.phase){
    case 'waiting':{
      const space=kitchenSpace(item,orders,r.station);
      if(space)return guide('','',space);
      return guide('ingredient',r.id,'下の「'+r.shelfName+'」で調理開始');
    }
    case 'heating':{
      // Keep the chosen ticket on screen, but point to a different pan
      // if its burger needs turning before the selected dish is ready.
      const next=nextKitchenOrder(state,orders);
      if(next && next!==o && ['turn','ready'].includes(kitchenProgress(state,next).phase)){
        const urgent=kitchenGuide(state,item,next);
        return {...urgent,order:urgent.order??next.id};
      }
      const free=orders.some(other=>!other.kitchen&&!kitchenSpace(item,orders,KITCHEN_RECIPES[other.recipeId].station));
      return guide('','',free?'番号のついた食材で同時に調理できるよ':drink?'満タンで自動停止するよ':'器具に「今」と出たらタップ');
    }
    case 'turn':
    case 'ready':{
      if(o.onTap){
        const {used,limit}=shelfUse(state.directorShift,item,kind);
        if(used>=limit)return clear();
      }
      return guide('work',r.station,(o.makeAhead?'作り置きの':kitchenNumber(orders,o)+'番の')+r.stationName+'をタップして'+p.label);
    }
    case 'finishing':
      if(p.freeChoice)return guide('plate',p.finish,'仕上げを選んで作り置き');
      return guide('plate',p.finish,o.kitchen.finishStep+1===r.steps.length
        ?'「'+choiceName(p.finish)+'」で仕上げて自動お届け':'「'+choiceName(p.finish)+'」');
    case 'stock':return guide('stock',plateKey(o),drink?'ドリンク棚をタップしてお届け':'保管皿をタップしてお届け');
    default:return guide('work',r.station,p.label+'料理をタップして片付けよう');
  }
}

// Only suggest a new ticket after the previous one leaves. Never take the
// spatula out of the player's hand while another dish is selected.
export function nextKitchenOrder(state,orders){
  let first,least=Infinity;
  for(const order of orders){
    const p=kitchenProgress(state,order);
    if((p.phase==='turn'||p.phase==='ready') && (!first||p.remaining<least)){
      first=order;least=p.remaining;
    }
  }
  return first??orders[0];
}
