import { tankCareSummaries } from './animal-care.js';
import { RESERVE_LOCATION } from './animal-records.js';
import { CARE_BALANCE, CARE_LEVELS } from './care-balance.js';
import { FEEDS, canSupplyFeed, feedSummary } from './care-supplies.js';
import { EQUIPMENT } from './economy.js';
import { isCreator } from './modes.js';

function feedWarnings(state) {
  const { stocks, required, autoOrder } = feedSummary(state);
  const short = Object.keys(FEEDS).filter(key => required[key] > stocks[key]);
  if (!short.length || canSupplyFeed(state, required)) return [];
  const stock = short.map(key => FEEDS[key].name + ' ' + stocks[key] + '食分').join('、');
  const action = autoOrder ? '自動発注の資金を確保してね。' : '「生体管理」の飼料欄で仕入れるか、自動発注を有効にしてね。';
  return [{ id: 'feed-shortage', severity: 'warning', careLevel: 2, title: '展示用の飼料が不足',
    message: '在庫は' + stock + '。展示全体の給餌1回分に足りないよ。' + action }];
}

// Keeping these conditions in the system notification center makes the same
// information available with or without the advisor. A joint exhibit has one row.
export function careSystemWarnings(state) {
  if (isCreator(state) && !state.creatorSettings?.careDeterioration) return [];
  const warnings = [];
  const reserve = (state.animals ?? []).filter(animal =>
    animal.locationId === RESERVE_LOCATION && animal.health <= CARE_BALANCE.health[0]);
  if (reserve.length) {
    const health = reserve.reduce((lowest, animal) => Math.min(lowest, animal.health), 100);
    const level = CARE_BALANCE.health.filter(threshold => health <= threshold).length;
    warnings.push({ id: 'care-reserve', tankId: RESERVE_LOCATION, careLevel: level,
      severity: level === 3 ? 'critical' : 'warning', title: '予備水槽の健康状態・' + CARE_LEVELS[level],
      message: '健康度が低い個体が' + reserve.length + '匹いるよ。予備水槽では状態を保護しているよ。回復には適温・水質の合う展示水槽へ移して、飼育員に任せてね。' });
  }
  if (!state.items.some(item => EQUIPMENT[item.type]?.capacity)) return warnings;
  for (const tank of tankCareSummaries(state)) {
    const item = tank.members.find(member => member.id === tank.id) ?? tank.members[0];
    const name = EQUIPMENT[item.type].name + '（' + (item.x + 1) + ', ' + (item.y + 1) + '）';
    if (!tank.count) {
      if (tank.quality < 60) {
        warnings.push({ id: 'water-' + tank.id, tankId: tank.id, severity: 'warning', title: '水槽の水質が低下',
          message: name + 'の展示水質は' + Math.round(tank.quality) + '％だよ。' });
      }
      if (tank.weakestFilter <= CARE_BALANCE.filtration[0]) {
        warnings.push({ id: 'filter-' + tank.id, tankId: tank.id, severity: 'warning', title: '空き水槽の濾過性能が低下',
          message: name + 'に生体を移す前に濾過性能と飼育員の配置を確認してね。' });
      }
      continue;
    }
    if (!tank.level) continue;
    const reasons = tank.causes.map(cause => cause.reason).join('、');
    warnings.push({ id: 'care-' + tank.id, tankId: tank.id, careLevel: tank.level,
      severity: tank.level === 3 ? 'critical' : 'warning', title: '飼育状況・' + CARE_LEVELS[tank.level],
      message: name + '。' + reasons + '。' + tank.causes[0].remedy });
  }
  return warnings.concat(feedWarnings(state));
}

// Latch by individual: moving an animal or reconfiguring a joint exhibit
// cannot announce the same episode again. Recovery re-arms only that animal.
export function careCriticalEvent(state) {
  if (isCreator(state) && !state.creatorSettings?.careDeterioration) return '';
  const previous = new Set(state.criticalCareAnimals ?? []);
  const critical = (state.animals ?? []).filter(animal => animal.health <= CARE_BALANCE.health[2]);
  const first = critical.find(animal => !previous.has(animal.id));
  if (critical.length || previous.size) state.criticalCareAnimals = critical.map(animal => animal.id);
  if (!first) return '';
  state.careAlertTankId = first.locationId;
  return '生体の健康状態が危険になったよ。生体管理で対象の個体と水槽を確認してね。';
}
