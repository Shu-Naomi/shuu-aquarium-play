import { CATALOG, SPECIES } from './model.js';
import { dateParts } from './simulation.js';
import { isCreator } from './modes.js';
import { CARE_BALANCE, CARE_LEVELS, CARE_PROFILES } from './care-balance.js';
import { animalCareStatus, tankCareSummaries } from './animal-care.js';
import { variantName } from './harbor-rules.js';
import { ensureAnimalRecords, RESERVE_LOCATION } from './animal-records.js';
import { FEEDS, feedSummary } from './care-supplies.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const button = (action, label, attrs = '') => '<button type="button" class="btn" data-action="' + action + '" ' + attrs + '>' + esc(label) + '</button>';
const pct = n => Math.round(n) + '％';
const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
const badge = level => '<strong class="care-badge" data-level="' + level + '">' + CARE_LEVELS[level] + '</strong>';
const metric = (label,value) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
const position = tank => '（' + (tank.x + 1) + ', ' + (tank.y + 1) + '）';
const tankName = tank => CATALOG[tank.type].name + position(tank);
const groupName = summary => summary.members.length > 1 ? 'ジョイント水槽 ' + summary.members.length + '区画' + position(summary.members[0]) : tankName(summary.members[0]);
const pageSize = 6;

function careDate(value) {
  if (value == null) return '未実施';
  const d = dateParts(value);
  return d.month + '/' + d.day + ' ' + String(d.hour).padStart(2,'0') + ':' + String(d.minute).padStart(2,'0');
}
function advice(causes) {
  if (!causes.length) return '';
  const list = rows => '<ul class="care-causes">' + rows.map(({reason,remedy}) => '<li><b>' + esc(reason) + '</b>　' + esc(remedy) + '</li>').join('') + '</ul>';
  const remaining = causes.slice(1);
  return list([causes[0]]) + (remaining.length ? '<details class="care-reasons"><summary>ほかの原因・対処 ' + remaining.length + '件</summary>' + list(remaining) + '</details>' : '');
}

export function tankStatusUI(state, tank, s) {
  const ids = new Set(s.members.map(m => m.id));
  const keepers = state.staff.filter(p => p.role === '飼育員' && (ids.has(p.assignmentId) || ids.has(p.work?.facilityId)));
  const keeperNames = keepers.map(p => p.name + (p.assignmentId ? '' : '（巡回）')).join('、');
  const keeperFallback = state.staff.some(p => p.role === '飼育員' && !p.assignmentId) ? '自動巡回待ち' : '担当なし';
  const hungriest = s.animals.reduce((value, animal) => Math.max(value, animal.hunger), 0);
  return '<div class="care-heading"><strong>' + esc(tank.water) + ' · ' + (s.members.length > 1 ? s.members.length + '区画の共有水域' : '飼育状況') + '</strong>' + badge(s.level) + '</div>'
    + '<dl class="care-metrics">' + metric('水質',pct(s.quality)) + metric('水温',s.temperature.toFixed(1) + ' ℃')
    + metric('平均健康度',s.count ? pct(s.health) : '—') + metric('収容',s.count + ' / ' + s.capacity + ' 匹')
    + metric('飼育密度',pct(s.density * 100)) + metric('環境適合',s.count ? pct(s.compatibility) : '—')
    + metric('最大空腹度',s.count ? pct(hungriest) : '—') + '</dl>'
    + '<div class="care-line"><span>担当飼育員</span><strong>' + esc(keeperNames || keeperFallback) + '</strong></div>'
    + '<div class="care-line"><span>最終給餌</span><strong>' + careDate(s.lastFed) + '</strong></div>' + advice(s.causes);
}
export function directorCareButtonsUI(tank) {
  const target = 'data-tank="' + esc(tank.id) + '"';
  return button('director-care','清掃する',target + ' data-value="change"')
    + button('director-care','給餌する',target + ' data-value="feed"');
}
export function tankControlsUI(tank, s) {
  return '<section class="detail-journal">'
    + '<form id="care-temperature-form" class="care-temperature"><label>目標水温（℃）<input type="number" inputmode="numeric" name="temperature" min="' + CARE_BALANCE.minTemperature + '" max="' + CARE_BALANCE.maxTemperature + '" step="1" required value="' + esc(s.targetTemperature) + '"></label><button class="btn" type="submit">適用</button></form>'
    + '<div id="care-work-log">' + tankWorkLogUI(tank,s) + '</div></section>';
}
export function tankWorkLogUI(tank, s) {
  return '<dl class="care-metrics">' + metric('濾過性能',pct(s.filtration)) + metric(s.members.length > 1 ? '区画耐久度' : '設備耐久度',pct(tank.durability ?? 100))
    + metric('最終水質検査',careDate(s.lastTest)) + metric('最終水換え',careDate(s.lastChange))
    + metric('最終健康確認',careDate(s.lastCheck)) + '</dl>';
}

function animalRow(animal,status,tank){
  const place=tank?tankName(tank):'予備水槽';
  return '<button class="care-result" type="button" data-action="care-animal" data-id="'+esc(animal.id)+'"><span><b>'
    +esc(variantName(animal)??SPECIES[animal.species].name)+'</b><small>'+esc(animal.id)+' · '+esc(place)+'</small></span>'+badge(status.level)+'</button>';
}
const recordTabs={status:'状態',care:'飼育条件',move:'移動'};
function individualRecord(state,animal,tank,summary,tab){
  const status=animalCareStatus(state,animal,summary),profile=CARE_PROFILES[animal.species];
  const location=tank?tankName(tank):'予備水槽';
  const tabs=Object.entries(recordTabs).map(([value,label])=>button('care-record-tab',label,
    'data-value="'+value+'" aria-pressed="'+(value===tab)+'"')).join('');
  const head='<div class="individual-heading">'+button('care-list-back','一覧へ戻る')+'<div><strong>'+esc(variantName(animal)??SPECIES[animal.species].name)+'</strong><small>'
    +esc(animal.id)+' · '+esc(location)+'</small></div>'+badge(status.level)+'</div>';
  let content='';
  if(tab==='care'){
    content='<dl class="care-metrics">'+metric('水の種類',SPECIES[animal.species].water)
      +metric('適温',profile.temperature.join('–')+' ℃')+metric('飼料',FEEDS[profile.diet].name)+'</dl>'
      +(tank?'<div class="care-line"><span>現在の水温</span><strong>'+summary.temperature.toFixed(1)+' ℃</strong></div>'
        +button('care-tank','水槽の飼育状況','data-tank="'+esc(tank.id)+'"'):
        '<p class="note">予備水槽では健康状態が保たれるよ。</p>');
  }else if(tab==='move'){
    content='<div class="care-line"><span>現在の飼育場所</span><strong>'+esc(location)+'</strong></div>'
      +(tank?button('care-reserve','この個体を予備水槽へ','data-id="'+esc(animal.id)+'"')
        :button('choose-display','この個体の展示先を選ぶ','data-fish="'+esc(animal.species)+'" data-id="'+esc(animal.id)+'"'));
  }else{
    content='<dl class="care-metrics">'+metric('健康度',pct(animal.health))+metric('空腹度',pct(animal.hunger))
      +metric('ストレス',pct(animal.stress))+metric('体長',animal.lengthCm+' cm')+'</dl>'+advice(status.causes);
  }
  return '<article class="individual-record" data-record="'+esc(animal.id)+'">'+head
    +'<div class="detail-switches" role="group" aria-label="個体の表示">'+tabs+'</div>'+content+'</article>';
}
export function careListUI(state, opts) {
  const summaries = tankCareSummaries(state);
  const byTank = new Map();
  for (const s of summaries) for (const t of s.members) byTank.set(t.id,{tank:t,summary:s});
  // A changing severity filter or sort order must never replace the record
  // being inspected with the next animal from that row.
  if(opts.expanded){
    const animal=ensureAnimalRecords(state).find(a=>a.id===opts.expanded);
    if(!animal)return button('care-list-back','一覧へ戻る')+'<p class="note">この個体は見つかりません。</p>';
    const found=byTank.get(animal.locationId);
    return individualRecord(state,animal,found?.tank,found?.summary,opts.detailTab||'status');
  }
  const useTanks = opts.kind === 'tanks';
  let entries;
  if (useTanks) {
    entries = summaries.filter(s => s.members.length).map(s => ({level:s.level,summary:s}));
  } else {
    const animals = ensureAnimalRecords(state);
    const rows = opts.kind === 'reserve' ? animals.filter(a => a.locationId === RESERVE_LOCATION) : animals;
    entries = rows.map(animal => {
      const found = byTank.get(animal.locationId);
      const status = animalCareStatus(state,animal,found?.summary);
      return {animal,tank:found?.tank,status,level:status.level};
    });
  }
  const matching = entries.filter(entry => opts.level < 0 || entry.level === opts.level).sort((a,b) => b.level - a.level);
  const pages = Math.max(1,Math.ceil(matching.length / pageSize));
  const page = Math.min(opts.page,pages - 1);
  const counts = [0,0,0,0];
  for (const entry of entries) counts[entry.level]++;
  const select = (action,value,label,active) => button(action,label,'data-value="' + value + '" aria-pressed="' + active + '"');
  const switches = '<div class="care-buttons" role="group" aria-label="一覧の種類">' + select('care-kind','animals','全個体',opts.kind === 'animals') + select('care-kind','tanks','展示水槽',useTanks) + select('care-kind','reserve','予備水槽',opts.kind === 'reserve') + '</div>';
  const filters = '<div class="care-filters" role="group" aria-label="飼育状態">' + select('care-level',-1,'すべて',opts.level < 0)
    + CARE_LEVELS.map((label,i) => select('care-level',i,label + ' ' + counts[i],opts.level === i)).join('') + '</div>';
  const results = matching.slice(page * pageSize,(page + 1) * pageSize).map(entry => {
    if (!useTanks) return animalRow(entry.animal,entry.status,entry.tank);
    const s = entry.summary;
    return '<button class="care-result" type="button" data-action="care-tank" data-tank="' + esc(s.id) + '"><span><b>' + esc(groupName(s)) + '</b><small>水質 ' + pct(s.quality) + ' · ' + s.count + ' / ' + s.capacity + ' 匹</small></span>' + badge(s.level) + '</button>';
  }).join('');
  const nav = pages > 1 ? '<div class="care-pages">' + button('care-page','前へ','data-value="' + (page - 1) + '" ' + (page === 0 ? 'disabled' : '')) + '<span>' + (page + 1) + ' / ' + pages + '</span>'
    + button('care-page','次へ','data-value="' + (page + 1) + '" ' + (page + 1 === pages ? 'disabled' : '')) + '</div>' : '';
  const reserveNote = opts.kind === 'reserve' ? '<p class="note">予備水槽では現在の健康状態が保たれるよ。飼育員のケアを受けるには、適した展示水槽へ移そう。</p>' : '';
  return switches + filters + reserveNote + (results || '<p class="note">該当する' + (useTanks ? '展示水槽' : '個体') + 'はありません。</p>') + nav;
}

export function suppliesUI(state) {
  const s = feedSummary(state);
  return '<div class="care-line"><span>当月の飼料購入費</span><strong>' + yen(s.monthCost) + '</strong></div>'
    + '<div class="care-buttons">' + button('care-auto','自動発注 ' + (s.autoOrder ? 'ON' : 'OFF'),'aria-pressed="' + s.autoOrder + '"') + '</div>'
    + Object.entries(FEEDS).map(([key,feed]) => '<div class="care-feed"><span><b>' + esc(feed.name) + '</b><small>在庫 ' + s.stocks[key] + '食 · 展示全体の1回分 ' + s.required[key] + '食</small></span>'
    + button('care-buy',feed.packSize + '食 ' + yen(isCreator(state) ? 0 : feed.price),'data-value="' + key + '"') + '</div>').join('');
}
