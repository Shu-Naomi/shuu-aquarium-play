import { openingAccess, rotatedSize, usePositions, visitorRoute } from './model.js';
import { isOpen } from './simulation.js';
import { recordCommercialSale } from './commercial-ledger.js';
import { facilityStaff, cueStaff } from './staff-assignments.js';
import { staffShiftPhase } from './staff-conditions.js';
import { staffAtPost } from './staff-work.js';
import { completedTask, taskMinutes } from './staff-service.js';
import { staffStationReachable } from './staff-stations.js';
import { KITCHEN_RECIPES, kitchenOffer } from './kitchen.js';
import { directorAt, reservedStock, endDirectorShift } from './director-service.js';

// Each offer has a stable product ID independent of its fixture and selling price.
export const PRODUCTS = Object.freeze({
  shop: {id:'aquarium-plush', name:'水族館のぬいぐるみ', price:1800, cost:580, capacity:32, role:'販売員'},
  vending: {id:'bottled-tea', name:'ボトルのお茶', price:200, cost:75, capacity:48, role:null},
  restaurant: {id:'aquarium-curry', name:'水族館カレー', price:1400, cost:470, capacity:30, role:'料理人'},
  arcade: {id:'fish-game', name:'景品付き魚すくいゲーム', price:600, cost:150, capacity:36, role:'販売員'}
});
export const MAX_COMMERCE_PRICE = 100_000;
export const MAX_VISITOR_PURCHASES = 2;
const dayOf = state => Math.floor(state.minute / 1440);
const hasProduct = type => Object.hasOwn(PRODUCTS, type);

export function commerceSettings(item) {
  if (!item || !hasProduct(item.type)) return null;
  // The supplier provides the opening consignment. Wholesale is settled once, at sale.
  return item.commerce ?? {price:PRODUCTS[item.type].price, stock:PRODUCTS[item.type].capacity, enabled:true, autoRestock:true};
}

// Cache only geometry. Staffing, selling price, open switches and stock can change while paused.
const accessByLayout = new WeakMap();
function atCounterFace(item, point) {
  const {w, h} = rotatedSize(item);
  const x = Math.floor(point.x + .5), y = Math.floor(point.y + .5);
  switch (item.rot) {
    case 1: return x < item.x;
    case 2: return y < item.y;
    case 3: return x >= item.x + w;
    default: return y >= item.y + h;
  }
}

export function commercialServicePoints(state, item) {
  let access = accessByLayout.get(state);
  if (!access || access.items !== state.items || access.layout !== state.layoutVersion) {
    access = {items:state.items, layout:state.layoutVersion, points:new Map()};
    accessByLayout.set(state, access);
  }
  if (!access.points.has(item.id)) {
    const inside = openingAccess(state).inside;
    const start = inside && {x:inside.x + .5, y:inside.y + .5};
    const sites = start ? usePositions(state, item).filter(p => atCounterFace(item, p) && visitorRoute(state, start, p) !== null) : [];
    access.points.set(item.id, sites);
  }
  return access.points.get(item.id);
}

// Once an employee starts cooking, a menu or price edit applies only to later tickets.
function restaurantQuote(state,item,visitor,staff,accepted) {
  const ticket=staff?.work?.customer;
  const quoted=accepted ?? (ticket?.facilityId===item.id && ticket?.visitorId===visitor.id ? ticket.meal : null);
  if (quoted && Object.hasOwn(KITCHEN_RECIPES,quoted.id)) {
    const recipe=KITCHEN_RECIPES[quoted.id];
    if (Number.isSafeInteger(quoted.price) && quoted.price>=0 &&
        quoted.price<=Math.round(MAX_COMMERCE_PRICE*recipe.price/PRODUCTS.restaurant.price)) {
      return {id:recipe.id,name:recipe.name,cost:recipe.cost,price:quoted.price,basePrice:recipe.price,accepted:true};
    }
  }
  if (!item.kitchenMenu) return null;
  const offer=kitchenOffer(state,item,visitor);
  return {...offer,basePrice:KITCHEN_RECIPES[offer.id].price};
}

export function commerceStatus(state, item, visitor = null, acceptedMeal = null) {
  const settings = commerceSettings(item);
  const product = settings && PRODUCTS[item.type];
  const installed = product && state.items.includes(item);
  const staff = installed && product.role && state.mode === 'management' ? facilityStaff(state, item) : null;
  const meal = item?.type==='restaurant' && visitor ? restaurantQuote(state,item,visitor,staff,acceptedMeal) : null;
  const price = meal?.price ?? settings?.price, cost=meal?.cost ?? product?.cost;
  let label = '営業中';
  if (state.mode !== 'management') label = 'クリエイターモード';
  else if (!installed) label = '未設置';
  else if (!settings.enabled) label = '休業設定';
  else if (item.durability <= 0) label = '故障中';
  else if (!commercialServicePoints(state, item).length) label = '利用位置へ通行不可';
  else if (product.role && !staffStationReachable(state, item)) label = '職員用通路が塞がっている';
  else if (product.role && !staff && !directorAt(state,item)) {
    const off=state.staff.find(p=>p.role===product.role && (!p.assignmentId || p.assignmentId===item.id) && staffShiftPhase(state,p)!=='working');
    label=off ? '勤務中の'+product.role+'が不在' : product.role+'が未配置';
  }
  else if (!isOpen(state)) label = '水族館は閉館中';
  else if (!settings.stock) label = '在庫切れ';
  else if (item.type==='restaurant' && item.kitchenMenu && !visitor) {
    const canServe = item.kitchenMenu.some(id => {
      const recipe=KITCHEN_RECIPES[id];
      return state.cash+Math.round(settings.price*recipe.price/PRODUCTS.restaurant.price)>=recipe.cost;
    });
    if (!canServe) label='原価の支払資金不足';
  } else if (cost > price && state.cash < cost - price) label = '原価の支払資金不足';
  return {open:label === '営業中', label, staff, product, settings, meal};
}

function managedFacility(state, id) {
  if (state.mode !== 'management' || state.bankrupt) return null;
  return state.items.find(item => item.id === id && hasProduct(item.type)) ?? null;
}
function updateSettings(item, changes) {
  item.commerce = {...commerceSettings(item), ...changes};
}

export function setCommercePrice(state, id, price) {
  const item = managedFacility(state, id);
  if (!item) return '営業する施設を選んでね。';
  if (!Number.isSafeInteger(price) || price < 0 || price > MAX_COMMERCE_PRICE) return '販売価格は0～100,000円で設定してね。';
  updateSettings(item, {price});
  return '';
}
export function setCommerceOpen(state, id, enabled) {
  const item = managedFacility(state, id);
  if (!item || typeof enabled !== 'boolean') return '営業する施設を選んでね。';
  if (!enabled && directorAt(state,item)) endDirectorShift(state);
  updateSettings(item, {enabled});
  return '';
}
export function setAutoRestock(state, id, autoRestock) {
  const item = managedFacility(state, id);
  if (!item || typeof autoRestock !== 'boolean') return '在庫を管理する施設を選んでね。';
  updateSettings(item, {autoRestock});
  return '';
}

function deliveryProblem(state, item, director = false) {
  const product = PRODUCTS[item.type];
  if (!commerceSettings(item).enabled || item.durability <= 0) return '休業中の施設には納品できないよ。';
  if (!commercialServicePoints(state, item).length) return '納品場所までの通路を空けてね。';
  if (product.role && !staffStationReachable(state, item)) return '職員がカウンターの内側に入れるように、職員用通路を空けてね。';
  if (!director && product.role && !facilityStaff(state, item)) return product.role + 'を配置してね。';
  return '';
}

function receiveDelivery(state,item,staffed,units) {
  updateSettings(item,{stock:PRODUCTS[item.type].capacity,lastDeliveryDay:dayOf(state)});
  if(!staffed || !units)return;
  const person=facilityStaff(state,item);
  cueStaff(state,item,'restock');
  if(staffAtPost(person,item)){
    // The supplier delivers the goods now; the employee must finish shelving them to earn credit.
    person.work.restockUntil=Math.max(state.minute,person.work.restockUntil??0)+taskMinutes(state,person,'restock',units);
  }
}

export function restockCommerce(state, id, director = false) {
  const item = managedFacility(state, id);
  if (!item) return '在庫を管理する施設を選んでね。';
  if (director && (!directorAt(state,item) || !isOpen(state))) return 'この施設の代行を開始してね。';
  const error = deliveryProblem(state, item, director);
  if (error) return error;
  const product=PRODUCTS[item.type], units=product.capacity-commerceSettings(item).stock;
  if (units<=0) return '在庫は満杯だよ。';
  receiveDelivery(state,item,!director && product.role,units);
  return '';
}

export function serviceCommerceStock(state) {
  if (state.mode !== 'management' || !isOpen(state)) return;
  const day = dayOf(state);
  for (const item of state.items) {
    const settings = commerceSettings(item);
    if (!settings?.autoRestock || settings.lastDeliveryDay === day || deliveryProblem(state, item)) continue;
    const product = PRODUCTS[item.type];
    const units=product.capacity-settings.stock;
    if (units && product.role && !staffAtPost(facilityStaff(state,item),item))continue;
    receiveDelivery(state,item,product.role,units);
  }
}

export function purchaseAtFacility(state, item, visitor, acceptedMeal = null) {
  if (state.mode !== 'management' || !visitor || visitor.phase !== 'commerce' ||
      !item || visitor.targetId !== item.id || visitor.path.length || !state.visitors.includes(visitor)) return false;
  const purchases = visitor.commercePurchases ?? [];
  if (purchases.length >= MAX_VISITOR_PURCHASES || purchases.includes(item.type)) return false;
  const {open, product, settings, meal} = commerceStatus(state,item,visitor,acceptedMeal);
  if (!open || (directorAt(state,item) && (!facilityStaff(state,item) ||
      state.directorShift.orders.some(order => order.visitorId === visitor.id) || settings.stock <= reservedStock(state,item))) ||
      !commercialServicePoints(state, item).some(p =>
    Math.abs(visitor.x - p.x - .5) < 1e-6 && Math.abs(visitor.y - p.y - .5) < 1e-6)) return false;
  recordCommercialSale(state, item, meal?.price ?? settings.price, meal?.cost ?? product.cost);
  updateSettings(item, {stock:settings.stock - 1});
  visitor.commercePurchases = [...purchases, item.type];
  if (product.role) {
    const person=facilityStaff(state,item);
    cueStaff(state, item, item.type === 'restaurant' ? 'serve' : 'register');
    if(staffAtPost(person,item))completedTask(state,person,item.type==='restaurant'?'cook':'register');
  }
  return true;
}
