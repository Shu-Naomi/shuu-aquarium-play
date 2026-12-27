import { PORT } from './harbor-rules.js';
// Yen. Maintenance is the monthly equipment charge; payroll and food are separate.
export const INITIAL_CAPITAL = 10_000_000;
export const STAFF_SALARIES = { '受付係': 180_000, '飼育員': 240_000, '販売員': 190_000, '料理人': 250_000 };
export const DOOR_STYLES = {
  classic: { name: 'イルカのアーチ門' },
  tide: { name: '波紋のガラス門' },
  harbor: { name: '港の灯台門' }
};

export function normalizeDoorStyle(value) {
  return typeof value === 'string' && Object.hasOwn(DOOR_STYLES, value) ? value : 'classic';
}

export function monthlyPayroll(state) {
  return (state.staff || []).reduce((sum, member) => {
    const salary = Number.isFinite(member.salary) ? Math.max(0, member.salary) : STAFF_SALARIES[member.role] ?? 200_000;
    return sum + salary;
  }, 0);
}

// Keep the v0.2 acquisition cost of an individually owned fixture when migrating a save.
export const V2_PURCHASE_PRICES = {
  floor: 600, wall: 6500, door: 12000, small: 18000, medium: 46000, large: 105000,
  round: 36000, plant: 2200, bench: 5400, sign: 3400, lamp: 4400, shop: 56000
};

function fixture(name, price, upkeep, remove, w, h, height, extra = {}) {
  return { name, price, upkeep, remove, w, h, height, ...extra };
}

export const EQUIPMENT = {
  door: fixture('入場ドア', 100_000, 200, 800, 1, 1, 2.4, { solid: [] }),
  exit: fixture('退館ドア', 80_000, 200, 800, 1, 1, 2.4, { solid: [] }),
  partitionDoor: fixture('間仕切り扉', 15_000, 80, 300, 1, 1, 2.4, { solid: [] }),
  staffDoor: fixture('職員専用扉', 20_000, 100, 300, 1, 1, 2.4, { solid: [] }),
  counter: fixture('受付カウンター', 200_000, 1800, 2400, 2, 1, 1.24, { usable: true }),
  careStation: fixture('飼育作業台', 90_000, 800, 900, 1, 1, 1.15, { usable: true }),
  nursery: fixture('繁殖設備', 300_000, 2200, 1800, 1, 1, 1.25, { usable: true }),
  floor: fixture('モザイク床', 3000, 0, 100, 1, 1, 0, { layer: 'floor', solid: [] }),
  path: fixture('石畳の通路', 3000, 0, 100, 1, 1, 0, { layer: 'floor', solid: [] }),
  floorWood: fixture('チークのデッキ床', 4000, 0, 100, 1, 1, 0, { layer: 'floor', solid: [] }),
  floorCheck: fixture('市松タイル', 3500, 0, 100, 1, 1, 0, { layer: 'floor', solid: [] }),
  floorSlate: fixture('スレート床', 4500, 0, 100, 1, 1, 0, { layer: 'floor', solid: [] }),
  wallTile: fixture('館内の壁', 5000, 50, 200, 1, 1, 2.4),
  wallTank: fixture('壁一体型水槽', 240_000, 3000, 1200, 1, 1, 2.4, { capacity: 4, water: '海水' }),
  tiny: fixture('超小型水槽', 50_000, 1000, 600, 1, 1, .9, { capacity: 4, water: '淡水' }),
  small: fixture('小型水槽', 200_000, 3000, 1200, 2, 1, 1.2, { capacity: 8, water: '淡水' }),
  medium: fixture('中型水槽', 600_000, 8000, 2800, 3, 2, 1.6, { capacity: 16, water: '海水' }),
  large: fixture('大型水槽', 1_800_000, 20_000, 6300, 4, 2, 2.2, { capacity: 28, water: '海水' }),
  round: fixture('円形水槽', 1_500_000, 18_000, 2200, 2, 2, 1.65, { capacity: 12, water: '海水' }),
  jointStraight: fixture('ジョイント水槽・直線', 1_000_000, 10_000, 4000, 1, 1, 1.2,
    { capacity: 6, water: '海水' }),
  jointCurve: fixture('ジョイント水槽・曲線', 1_300_000, 13_000, 5200, 1, 1, 1.2,
    { capacity: 6, water: '海水' }),
  jointHub: fixture('ジョイント水槽・四方', 1_100_000, 11_000, 4400, 1, 1, 1.2,
    { capacity: 6, water: '海水' }),
  plantSmall: fixture('小型観葉植物', 10_000, 60, 100, 1, 1, .75, { subcell: true }),
  plant: fixture('中型観葉植物', 30_000, 100, 150, 1, 1, 1.5),
  plantLarge: fixture('大型観葉植物', 50_000, 180, 250, 1, 1, 1.95),
  bench: fixture('木製ベンチ', 30_000, 120, 300, 2, 1, .72, { usable: true }),
  trash: fixture('ゴミ箱', 10_000, 100, 150, 1, 1, .88, { subcell: true }),
  sign: fixture('館内案内板', 20_000, 90, 200, 1, 1, 1.15, { usable: true }),
  lamp: fixture('フロアライト', 20_000, 180, 250, 1, 1, 1.7, { subcell: true }),
  toilet: fixture('トイレ', 500_000, 3500, 3000, 2, 2, 2.2, { usable: true }),
  vending: fixture('自動販売機', 300_000, 1800, 2400, 1, 1, 1.64, { usable: true }),
  shop: fixture('ミュージアムショップ', 1_200_000, 2800, 3400, 2, 2, 2.02, { usable: true }),
  restaurant: fixture('レストラン', 2_500_000, 11_000, 12_000, 3, 2, 2.35, { usable: true }),
  arcade: fixture('ゲームセンター', 2_000_000, 8000, 9000, 3, 2, 2.4, { usable: true }),
  snackLocker: fixture('小型おやつ保存庫', PORT.locker, 0, 0, 1, 1, 1.26, { port:true, usable:true }),
  dogBed: fixture('犬用ベッド', PORT.bed, 0, 0, 1, 1, .34, { port:true, usable:true }),
  wall: fixture('館内の壁（旧2マス）', 10_000, 100, 400, 2, 1, 2.4)
};

// Two-cell legacy walls remain valid in saved halls and stock.
export const BUILD_TYPES = Object.keys(EQUIPMENT).filter(type => type !== 'wall' && !EQUIPMENT[type].port);

// A wall aquarium can be found from either the exhibit or the construction side.
export const BUILD_CATEGORIES = {
  all: { label: 'すべて', types: BUILD_TYPES },
  floors: { label: '床材', types: BUILD_TYPES.filter(type => EQUIPMENT[type].layer === 'floor') },
  walls: { label: '壁材', types: ['wallTile', 'wallTank', 'partitionDoor', 'staffDoor', 'door', 'exit'] },
  tanks: { label: '水槽', types: BUILD_TYPES.filter(type => EQUIPMENT[type].capacity) },
  shops: { label: '店舗', types: ['shop', 'restaurant', 'arcade', 'vending'] },
  plants: { label: '植物', types: ['plantSmall', 'plant', 'plantLarge'] },
  facilities: { label: '館内設備', types: ['door', 'counter', 'exit', 'careStation', 'nursery', 'bench', 'trash', 'sign', 'lamp', 'toilet'] }
};

function futureTank(name, price, upkeep) {
  return { name, price, upkeep, locked: true };
}

// Specification prices can be inspected before the corresponding licences and research ship.
export const PRICE_BOOK = {
  ...Object.fromEntries(BUILD_TYPES.map(type => [type, EQUIPMENT[type]])),
  colossal: futureTank('超大型水槽', 5_000_000, 50_000),
  pelagic: futureTank('巨大回遊水槽', 20_000_000, 200_000),
  arch: futureTank('アーチ型水槽', 3_500_000, 35_000)
};
