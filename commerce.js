import { SHU_GOOD, projectReady } from './harbor-rules.js';
import { isCreator, supportsService } from './modes.js';
import { jointGroup } from './joint-tanks.js';
import { CATALOG, cells, openingAccess, rotatedSize, usePositions, visitorRoute } from './model.js';
import { isOpen } from './simulation.js';
import { recordCommercialSale } from './commercial-ledger.js';
import { facilityStaff, cueStaff } from './staff-assignments.js';
import { staffShiftPhase } from './staff-conditions.js';
import { staffAtPost } from './staff-work.js';
import { completedTask, taskMinutes } from './staff-service.js';
import { staffStationReachable } from './staff-stations.js';
import { KITCHEN_RECIPES, kitchenOffer, kitchenCapacity } from './kitchen.js';
import { directorAt, reservedStock, endDirectorShift } from './director-service.js';

// Each offer has a stable product ID independent of its fixture and selling price.
export const PRODUCTS = Object.freeze({
  shop: {id:'aquarium-plush', name:'水族館のぬいぐるみ', price:1800, cost:580, capacity:32, role:'販売員'},
  vending: {id:'bottled-tea', name:'ボトルのお茶', price:200, cost:75, capacity:48, role:null},
  restaurant: {id:'aquarium-curry', name:'水族館カレー', price:1400, cost:470, capacity:30, role:'料理人'},
  arcade: {id:'fish-game', name:'景品付き魚すくいゲーム', price:600, cost:150, capacity:36, role:'販売員'}
});
// The original plush shelf retains its exact saved balance. The two new trays
// are independent consignment stock, opened when the director starts retail work.
export const SHOP_GOODS=Object.freeze({
  'aquarium-plush':PRODUCTS.shop,
  'ray-keyring':{id:'ray-keyring',name:'エイのキーホルダー',price:750,cost:220,capacity:8},
  'jelly-postcard':{id:'jelly-postcard',name:'クラゲのポストカード',price:300,cost:80,capacity:10},
  [SHU_GOOD]:{id:SHU_GOOD,name:'シュウのぬいぐるみ',price:1680,cost:510,capacity:6}
});
export function shopShelf(item) {
  const settings=commerceSettings(item);
  if (item?.type!=='shop') return [];
  return Object.values(SHOP_GOODS).filter(g=>g.id!==SHU_GOOD || settings.shopLines?.[g.id]!==undefined).map(good=>({...good,basePrice:good.price,
    price:Math.round(settings.price*good.price/PRODUCTS.shop.price),
    stock:good.id===PRODUCTS.shop.id?settings.stock:settings.shopLines?.[good.id]??0}));
}
export function openShopTrays(item) {
  const settings=commerceSettings(item);
  if (settings.shopLines) return;
  const initial=settings.stock>0 && settings.autoRestock;
  updateSettings(item,{shopLines:{'ray-keyring':initial?8:0,'jelly-postcard':initial?10:0}});
}
// A developed design is an optional fourth shelf. Existing trays and
// accepted orders retain their balances, prices and product IDs.
export function introducePlush(state,item) {
  if(isCreator(state)||!projectReady(state)||item?.type!=='shop'||!state.items.includes(item)||
      item.commerce?.shopLines?.[SHU_GOOD]!==undefined)return false;
  openShopTrays(item);
  const settings=commerceSettings(item);
  const units=settings.autoRestock?SHOP_GOODS[SHU_GOOD].capacity:0;
  updateSettings(item,{shopLines:{...settings.shopLines,[SHU_GOOD]:units}});
  return true;
}
// Keep one ticket per shopper. Old saves encode a single item in the stage.
export const shopItems=o=>o?(o.items??[o.recipeId]):[];
export const shopTray=o=>o?(o.tray??(['scan','hand'].includes(o.stage)?[o.recipeId]:[])):[];
export function shopRemaining(order) {
  const rest=[...shopItems(order)];
  for(const id of shopTray(order)){
    const i=rest.indexOf(id);
    if(i>=0)rest.splice(i,1);
  }
  return rest;
}
export function shopBasketName(order) {
  const items=shopItems(order);
  return [...new Set(items)].map(id=>{
    const count=items.filter(key=>key===id).length;
    return SHOP_GOODS[id].name+(count>1?'×'+count:'');
  }).join('と');
}

// Reserve all requested units, including those still on the shelf. Picking
// moves goods onto a guest's tray without posting a partial sale.
function shopReserved(orders,id){
  return orders.reduce((n,o)=>n+shopItems(o).filter(key=>key===id).length,0);
}
export function shopStockCovers(item,orders) {
  if(item?.type!=='shop')return false;
  const shelf=shopShelf(item);
  return orders.every(o=>shopItems(o).every(id=>shelf.some(g=>g.id===id))) &&
    shelf.every(g=>g.stock>=shopReserved(orders,g.id));
}
function availableShopGoods(state,item,v,employeeOrder) {
  const reserved=directorAt(state,item)?state.directorShift.orders:[];
  const shelf=[];
  for(const good of shopShelf(item)){
    const employeeUnit=employeeOrder?.facilityId===item.id && employeeOrder.visitorId!==v.id &&
      (employeeOrder.meal?.id??PRODUCTS.shop.id)===good.id ? 1:0;
    const free=good.stock-shopReserved(reserved,good.id)-employeeUnit;
    if(free>0 && (isCreator(state) || good.price>=good.cost || state.cash>=good.cost-good.price)){
      shelf.push({...good,free});
    }
  }
  return shelf;
}
export function shopOffer(state,item,v,employeeOrder=null) {
  const shelf=availableShopGoods(state,item,v,employeeOrder);
  return shelf.length?shelf[(v.id+shelf.length-1)%shelf.length]:null;
}

// Only the director's counter supports baskets. Staff and unattended sales
// keep their original one-product quote and inventory transaction.
export function shopBasket(state,item,v,employeeOrder) {
  const shelf=availableShopGoods(state,item,v,employeeOrder);
  if(!shelf.length)return null;
  const index=(v.id+shelf.length-1)%shelf.length,first=shelf[index];
  // With a full shelf, half ask for one item, three in eight ask for
  // two, and one in eight asks for two of one good plus a different one.
  const pattern=(v.id+3*dayOf(state))%8;
  if(![0,4,5,6].includes(pattern))return first;
  const items=[first.id];
  let cost=first.cost,price=first.price;
  first.free--;
  const next=shelf[(index+1)%shelf.length];
  const add=good=>{
    if(!good.free || (!isCreator(state) && state.cash+price+good.price<cost+good.cost))return false;
    good.free--;
    items.push(good.id);
    cost+=good.cost;
    price+=good.price;
    return true;
  };
  // If the desired second unit is unavailable, fall back to another
  // affordable combination or the original single item.
  if(pattern===5||pattern===6){
    if(!add(first)||pattern===6)add(next);
  }else if(!add(next))add(first);
  if(items.length===1)return first;
  return {id:first.id,name:first.name,price,cost,items,shopPrice:commerceSettings(item).price};
}

export function validShopBasket(o) {
  const good=Object.hasOwn(SHOP_GOODS,o.recipeId)&&SHOP_GOODS[o.recipeId];
  if(!good||o.name!==good.name)return false;
  if(o.items===undefined)return o.tray===undefined && o.shopPrice===undefined &&
    o.cost===good.cost && o.price<=Math.round(MAX_COMMERCE_PRICE*good.price/PRODUCTS.shop.price);
  if(!Array.isArray(o.items)||o.items.length<2||o.items.length>3||o.items[0]!==o.recipeId||
      !Array.isArray(o.tray)||o.tray.length>o.items.length||new Set(o.items).size>2||
      !Number.isSafeInteger(o.shopPrice)||o.shopPrice<0||o.shopPrice>MAX_COMMERCE_PRICE)return false;
  let cost=0, price=0;
  for(const id of o.items){
    if(typeof id!=='string'||!Object.hasOwn(SHOP_GOODS,id))return false;
    cost+=SHOP_GOODS[id].cost;
    price+=Math.round(o.shopPrice*SHOP_GOODS[id].price/PRODUCTS.shop.price);
  }
  const remaining=shopRemaining(o).length;
  return cost===o.cost && price===o.price && remaining+o.tray.length===o.items.length &&
    (remaining?o.stage==='pick':['scan','hand'].includes(o.stage));
}
export function consumeShopGood(item,id) {
  const settings=commerceSettings(item);
  if (id===PRODUCTS.shop.id) updateSettings(item,{stock:settings.stock-1});
  else updateSettings(item,{shopLines:{...settings.shopLines,[id]:settings.shopLines[id]-1}});
}
export function validShopLines(item) {
  const lines=item.commerce?.shopLines;
  if (lines===undefined) return true;
  if(item.type!=='shop'||!lines||Array.isArray(lines))return false;
  const ids=['ray-keyring','jelly-postcard'];
  if(Object.hasOwn(lines,SHU_GOOD))ids.push(SHU_GOOD);
  return Object.keys(lines).length===ids.length &&
    ids.every(id=>Number.isInteger(lines[id]) && lines[id]>=0 && lines[id]<=SHOP_GOODS[id].capacity);
}

export const MAX_COMMERCE_PRICE = 100_000;
export const MAX_VISITOR_PURCHASES = 2;
const dayOf = state => Math.floor(state.minute / 1440);
const hasProduct = type => Object.hasOwn(PRODUCTS, type);

export const storageCapacity=item=>item.type==='restaurant'?kitchenCapacity(item).pantry:PRODUCTS[item.type].capacity;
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

export function counterFront(item) {
  return cells(item,'use').filter(p => atCounterFace(item,p));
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

// Near means no more than four walkable tiles from a viewing point to
// a working counter face. Cache geometry only: transfers never rebuild a map.
const SHOP_WALK = 4;
export function nearbyDisplays(state, shop) {
  if (shop.type !== 'shop' || isCreator(state)) return [];
  const desks = commercialServicePoints(state,shop);
  if (!desks.length) return [];
  const cache = accessByLayout.get(state);
  cache.links ??= new Map();
  if (!cache.links.has(shop.id)) {
    const groups = [], seen = new Set();
    const close = from => desks.some(to => {
      if (Math.abs(from.x-to.x)+Math.abs(from.y-to.y)>SHOP_WALK) return false;
      const start = {x:from.x+.5,y:from.y+.5};
      const path = visitorRoute(state,start,to);
      if (!path) return false;
      let length = 0, prev = from;
      for (const p of path) {
        length += Math.hypot(p.x-prev.x,p.y-prev.y);
        prev = p;
      }
      return length <= SHOP_WALK;
    });
    for (const tank of state.items) {
      if (!CATALOG[tank.type]?.capacity || seen.has(tank)) continue;
      const group = jointGroup(state.items,tank);
      for (const member of group) seen.add(member);
      const spots = group.flatMap(part => usePositions(state,part)).filter(close);
      if (spots.length) groups.push({group,spots});
    }
    cache.links.set(shop.id,groups);
  }
  return cache.links.get(shop.id).filter(({group}) => group.some(part => part.fish.length));
}

export function visitingFromDisplay(state, shop, guest) {
  if (shop.type!=='shop' || !guest || isCreator(state)) return false;
  // At checkout, keep the origin selected when the guest set off. A purchase
  // at a different stop must not be attributed to earlier visits to the tank.
  if (guest.phase==='commerce') return guest.targetId===shop.id && guest.displayStop===shop.id;
  if (guest.phase!=='watch' || !guest.targetId) return false;
  return nearbyDisplays(state,shop).some(({group,spots}) =>
    group.some(part => part.id===guest.targetId) &&
    spots.some(p => Math.hypot(guest.x-p.x-.5,guest.y-p.y-.5)<1e-5));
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
  const staff = installed && product.role && supportsService(state) ? facilityStaff(state, item) : null;
  let meal = item?.type==='restaurant' && visitor ? restaurantQuote(state,item,visitor,staff,acceptedMeal) : null;
  const assorted=item?.type==='shop' && !!settings?.shopLines;
  if (assorted && visitor) {
    const current=staff?.work?.customer;
    const assigned=acceptedMeal ?? (current?.facilityId===item.id && current?.visitorId===visitor.id ? current.meal:null);
    if (assigned) {
      const known=shopShelf(item).find(g=>g.id===assigned.id && g.stock>0);
      if (known && Number.isSafeInteger(assigned.price) && assigned.price>=0 &&
          assigned.price<=Math.round(MAX_COMMERCE_PRICE*known.basePrice/PRODUCTS.shop.price)) {
        meal={...known,price:assigned.price,accepted:true};
      }
    } else meal=shopOffer(state,item,visitor);
  }
  const price = meal?.price ?? settings?.price, cost=meal?.cost ?? product?.cost;
  let label = '営業中';
  if (!supportsService(state)) label = 'クリエイターモード';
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
  else if (assorted ? (visitor ? !meal : !shopShelf(item).some(g=>g.stock>0)) : !settings.stock) label = '在庫切れ';
  else if (!isCreator(state) && assorted && !visitor) {
    if (!shopShelf(item).some(g=>g.stock>0 && (g.price>=g.cost || state.cash>=g.cost-g.price))) label='原価の支払資金不足';
  } else if (!isCreator(state) && item.type==='restaurant' && item.kitchenMenu && !visitor) {
    const canServe = item.kitchenMenu.some(id => {
      const recipe=KITCHEN_RECIPES[id];
      const paid=Math.round(settings.price*recipe.price/PRODUCTS.restaurant.price);
      return paid>=recipe.cost || state.cash>=recipe.cost-paid;
    });
    if (!canServe) label='原価の支払資金不足';
  } else if (!isCreator(state) && cost > price && state.cash < cost - price) label = '原価の支払資金不足';
  return {open:label === '営業中', label, staff, product, settings, meal};
}

function managedFacility(state, id) {
  if (!supportsService(state) || state.bankrupt) return null;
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

function missingUnits(item) {
  if (item.type==='shop' && item.commerce?.shopLines) return shopShelf(item).reduce((sum,g)=>sum+g.capacity-g.stock,0);
  return storageCapacity(item)-commerceSettings(item).stock;
}
function receiveDelivery(state,item,staffed,units) {
  const shopLines=item.commerce?.shopLines;
  updateSettings(item,{stock:storageCapacity(item),lastDeliveryDay:dayOf(state),
    ...(shopLines?{shopLines:Object.fromEntries(Object.keys(shopLines).map(id=>[id,SHOP_GOODS[id].capacity]))}:{})});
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
  const product=PRODUCTS[item.type], units=missingUnits(item);
  if (units<=0) return '在庫は満杯だよ。';
  receiveDelivery(state,item,!director && product.role,units);
  return '';
}

export function serviceCommerceStock(state) {
  if (!supportsService(state) || !isOpen(state)) return;
  const day = dayOf(state);
  for (const item of state.items) {
    const settings = commerceSettings(item);
    if (!settings?.autoRestock || settings.lastDeliveryDay === day || deliveryProblem(state, item)) continue;
    const product = PRODUCTS[item.type];
    const units=missingUnits(item);
    if (units && product.role && !staffAtPost(facilityStaff(state,item),item))continue;
    receiveDelivery(state,item,product.role,units);
  }
}

export function purchaseAtFacility(state, item, visitor, acceptedMeal = null) {
  if (!supportsService(state) || !visitor || visitor.phase !== 'commerce' ||
      !item || visitor.targetId !== item.id || visitor.path.length || !state.visitors.includes(visitor)) return false;
  const purchases = visitor.commercePurchases ?? [];
  if (purchases.length >= MAX_VISITOR_PURCHASES || purchases.includes(item.type)) return false;
  const {open, product, settings, meal} = commerceStatus(state,item,visitor,acceptedMeal);
  if (!open) return false;
  if (directorAt(state,item)) {
    const orders=state.directorShift.orders;
    const portions=item.type==='shop' && meal
      ? meal.stock-shopReserved(orders,meal.id)
      : settings.stock-reservedStock(state,item);
    if (!facilityStaff(state,item) || orders.some(o=>o.visitorId===visitor.id) || portions<=0) return false;
  }
  if (!commercialServicePoints(state,item).some(p=>
    Math.abs(visitor.x-p.x-.5)<1e-6 && Math.abs(visitor.y-p.y-.5)<1e-6)) return false;
  recordCommercialSale(state, item, meal?.price ?? settings.price, meal?.cost ?? product.cost,
    null, visitingFromDisplay(state,item,visitor));
  if (item.type==='shop') consumeShopGood(item,meal?.id??PRODUCTS.shop.id);
  else updateSettings(item, {stock:settings.stock - 1});
  visitor.commercePurchases = [...purchases, item.type];
  if (product.role) {
    const person=facilityStaff(state,item);
    cueStaff(state, item, item.type === 'restaurant' ? 'serve' : 'register');
    if(staffAtPost(person,item))completedTask(state,person,item.type==='restaurant'?'cook':'register');
  }
  return true;
}
