import { markServiceAction, serviceGrade } from './service-performance.js';
// Cooking uses the aquarium clock. Each ticket owns its ingredients until served or discarded.
const recipes = [
  {id:'aquarium-curry', name:'水族館カレー', level:1, station:'stove', ingredient:'カレー鍋', price:1400, cost:470,
    minutes:14, window:10, middle:'鍋をかき混ぜる', pickup:'火を止める',
    steps:[['ごはんにかける','バンズにはさむ'],['福神漬け','氷']]},
  {id:'hamburger', name:'ハンバーガー', level:1, station:'grill', ingredient:'パティ', price:900, cost:310,
    minutes:12, window:9, middle:'パティを返す', pickup:'焼き上がりを取る',
    steps:[['バンズにはさむ','器に盛る'],['レタス','福神漬け']]},
  {id:'fries', name:'フライドポテト', level:1, station:'fryer', ingredient:'カットポテト', price:480, cost:150,
    minutes:9, window:7, pickup:'油を切る', steps:[['塩を振る','ソーダを注ぐ']]},
  {id:'deep-blue-soda', name:'深海ブルーソーダ', level:1, station:'drink', ingredient:'青いシロップ', price:550, cost:160,
    minutes:6, window:12, pickup:'注ぎ口を閉じる', steps:[['氷','青ネギ'],['炭酸水','カレーソース']]},
  {id:'hotdog', name:'ホットドッグ', level:2, station:'grill', ingredient:'ソーセージ', price:800, cost:260,
    minutes:10, window:9, pickup:'ソーセージを取る', steps:[['ロールパン','麺の器'],['マスタード','粉糖']]},
  {id:'ramen', name:'ラーメン', level:3, station:'stove', ingredient:'生麺', price:1100, cost:380,
    minutes:10, window:6, pickup:'湯切りする', steps:[['しょうゆスープ','炭酸水'],['青ネギ','レタス']]},
  {id:'paw-pancake', name:'肉球パンケーキ', level:4, station:'grill', ingredient:'パンケーキ生地', price:1050, cost:290,
    minutes:14, window:7, middle:'生地を返す', pickup:'皿に取る', steps:[['肉球の型で粉糖','マスタード'],['メープル','しょうゆスープ']]}
];
const stationNames = {grill:'グリル', fryer:'フライヤー', drink:'ドリンク機', stove:'コンロ'};
export const KITCHEN_RECIPES = Object.freeze(Object.fromEntries(recipes.map(recipe => [recipe.id, Object.freeze({
  ...recipe, stationName:stationNames[recipe.station], finish:recipe.steps[0][0], choices:recipe.steps[0]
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
  const level = item.level ?? 1;
  return {stations:{grill:Math.min(4, level), fryer:level >= 3 ? 2 : 1, drink:level >= 2 ? 2 : 1,
    stove:level >= 4 ? 2 : 1}, stock:Math.min(5, 1 + level)};
}

function activeTicket(state, item, order) {
  const shift = state.directorShift;
  return state.mode === 'management' && !state.bankrupt && state.speed !== 0 && item?.type === 'restaurant' &&
    shift?.facilityId === item.id && order?.facilityId === item.id && shift.orders.includes(order) &&
    state.minute < order.expiresAt && state.items.includes(item);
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
  const used = state.directorShift.orders.filter(o => o.kitchen?.phase === 'heat' &&
    KITCHEN_RECIPES[o.recipeId]?.station === recipe.station).length;
  if (used >= kitchenCapacity(item).stations[recipe.station]) return recipe.stationName + 'は使用中だよ。';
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
  return order.visitorId % 2 === 0 ? alternatives[recipe.id] : recipe.steps.at(-1)[0];
}
function orderedChoices(step, seed) {
  return seed % 2 ? [...step].reverse() : [...step];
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
    return {...status('finishing', '仕上げ ' + (job.finishStep + 1) + '/' + recipe.steps.length + '・' + finish),
      choices:orderedChoices(choices, order.visitorId + job.finishStep), finish};
  }
  const elapsed = state.minute - job.startedAt;
  const end = recipe.minutes + recipe.window;
  if (elapsed >= end) return status('burnt', {drink:'あふれた', stove:recipe.id === 'ramen' ? '麺がのびた' : '煮詰まった'}[recipe.station] ?? '焦げた', 1);
  if (recipe.middle && job.turnedAt === undefined && elapsed >= Math.ceil(recipe.minutes / 2)) {
    return status('turn', recipe.middle, Math.min(1, elapsed / recipe.minutes), end - elapsed);
  }
  if (elapsed >= recipe.minutes) return status('ready', recipe.pickup, 1, end - elapsed);
  const next = recipe.middle && job.turnedAt === undefined ? Math.ceil(recipe.minutes / 2) : recipe.minutes;
  return status('heating', {grill:'焼き中', fryer:'揚げ中', drink:'注ぎ中', stove:recipe.id === 'ramen' ? '茹で中' : '煮込み中'}[recipe.station],
    Math.min(1, elapsed / recipe.minutes), next - elapsed);
}

export function collectKitchenDish(state, item, order) {
  if (!activeTicket(state, item, order)) return '有効な厨房の注文を選んでね。';
  const progress = kitchenProgress(state, order), job = order.kitchen;
  if (progress.phase === 'turn') { job.turnedAt = state.minute; markServiceAction(state,order,true); return ''; }
  if (progress.phase !== 'ready') return progress.phase === 'burnt' ? 'この材料は廃棄しよう。' : '取り出せるタイミングを待ってね。';
  const occupied = state.directorShift.orders.filter(o => o.kitchen && o.kitchen.phase !== 'heat').length;
  if (occupied >= kitchenCapacity(item).stock) return '盛り付け台がいっぱい。できた料理を先に提供しよう。';
  markServiceAction(state,order,true);
  job.collectedAt = state.minute;
  job.phase = 'finish';
  return '';
}

export function plateKitchenDish(state, item, order, choice) {
  if (!activeTicket(state, item, order)) return '有効な厨房の注文を選んでね。';
  const progress = kitchenProgress(state, order);
  if (progress.phase !== 'finishing') return '取り出した料理を選んでね。';
  const job = order.kitchen;
  markServiceAction(state,order,choice===progress.finish);
  if (choice !== progress.finish) {
    job.mistakes = Math.min(3, job.mistakes + 1);
    resetKitchenCombo(item);
    return '注文と違う仕上げだよ。伝票をもう一度見てね。';
  }
  job.finishStep++;
  if (job.finishStep === KITCHEN_RECIPES[order.recipeId].steps.length) {
    job.phase = 'stock';
    job.platedAt = state.minute;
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

export function serveKitchenDish(state, item, dishOrder, guestOrder, settleDirectorOrder) {
  if (!activeTicket(state, item, dishOrder) || !activeTicket(state, item, guestOrder)) return '料理とお客さんを選んでね。';
  if (dishOrder.kitchen?.phase !== 'stock') return '先に盛り付けを仕上げよう。';
  if (dishOrder !== guestOrder) {
    markServiceAction(state,dishOrder,false);
    dishOrder.kitchen.mistakes = Math.min(3, dishOrder.kitchen.mistakes + 1);
    resetKitchenCombo(item);
    return '伝票番号とお客さんが違うよ。';
  }
  return settleDirectorOrder(state, guestOrder.id, 'manual');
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
export function validKitchenOrder(order, minute) {
  if (!Object.hasOwn(KITCHEN_RECIPES, order.recipeId)) return false;
  const recipe = KITCHEN_RECIPES[order.recipeId];
  if (order.name !== recipe.name || order.cost !== recipe.cost || !natural(order.price) || order.price > Math.round(100_000 * recipe.price / 1400)) return false;
  const job = order.kitchen;
  if (job === undefined) return true;
  if (!job || !natural(job.startedAt) || job.startedAt < order.startedAt || job.startedAt > minute ||
      !natural(job.mistakes) || job.mistakes > 3 || !natural(job.finishStep)) return false;
  const end = job.startedAt + recipe.minutes + recipe.window;
  if (job.turnedAt !== undefined && (!recipe.middle || !natural(job.turnedAt) ||
      job.turnedAt < job.startedAt + Math.ceil(recipe.minutes / 2) || job.turnedAt >= end || job.turnedAt > minute)) return false;
  if (job.phase === 'heat') return job.finishStep === 0 && job.collectedAt === undefined && job.platedAt === undefined;
  if (!natural(job.collectedAt) || job.collectedAt < job.startedAt + recipe.minutes || job.collectedAt >= end || job.collectedAt > minute ||
      (recipe.middle && (job.turnedAt === undefined || job.turnedAt > job.collectedAt))) return false;
  if (job.phase === 'finish') return job.finishStep < recipe.steps.length && job.platedAt === undefined;
  return job.phase === 'stock' && job.finishStep === recipe.steps.length && natural(job.platedAt) && job.platedAt >= job.collectedAt && job.platedAt <= minute;
}
