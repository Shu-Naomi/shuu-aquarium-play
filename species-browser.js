// The browser only reads the catalog, collection and prices. The existing purchase
// transaction remains responsible for charging the account and adding each animal.
import { SPECIES, PLANNED_SPECIES, GAME_CARE_NOTE } from './species-catalog.js';
import { CARE_PROFILES } from './care-balance.js';
import { FEEDS } from './care-supplies.js';
import { collectionSummary } from './animal-records.js';
import { livestockOffers } from './livestock.js';
import { dateParts } from './simulation.js';
import { isCreator } from './modes.js';
import { swimLayout } from './fish-sheet-layout.js';
import { overviewPortrait } from './fish-sprite.js';

const species = {...SPECIES, ...PLANNED_SPECIES};
const currency = value => '¥' + value.toLocaleString('ja-JP');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const yenOrFree = price => price ? currency(price) : '無料';
const isPlanned = id => Object.hasOwn(PLANNED_SPECIES, id);
const normalizeQuery = value => value.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const groupOptions = [
  ['', 'すべての分類'],
  ...[...new Set(Object.values(species).map(s => s.water))].map(w => ['water/' + w, w]),
  ...[...new Set(Object.values(species).map(s => s.classification))].map(c => ['class/' + c, c])
];
const recordOptions = [['', 'すべての状態'], ['registered', '入手済み'], ['unregistered', '未入手'], ['available', '迎えられる'], ['locked', '未解禁'], ['planned', '実装予定']];
const sortOptions = [['default', '標準順'], ['name', '名前順'], ['price', '価格の安い順'], ['rarity', '希少な順']];

export function newSpeciesBrowser() {
  return {query:'', group:'', record:'', sort:'default', selected:'', detail:'care', scroll:0};
}

export function speciesBrowserData(game) {
  return {collection:collectionSummary(game, SPECIES), offers:livestockOffers(game), creator:isCreator(game)};
}

function nativeSelect(key, label, choices, current) {
  return '<select aria-label="'+label+'" data-species-filter="'+key+'">'+choices.map(([value, text]) =>
    '<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select>';
}

export function speciesBrowserPanel(state, page, data) {
  const catalog = page==='species-catalog';
  const navButton = (action, name, on) => '<button type="button" class="btn" data-action="'+action+'" aria-pressed="'+on+'">'+name+'</button>';
  return '<header class="panel-head sb-heading"><h2 class="panel-title">'+(catalog?'生体図鑑':data.creator?'生体を迎える':'仕入れ業者')+'</h2>'
    +'<div class="sb-nav" role="group" aria-label="生体の表示">'+navButton('supplier',data.creator?'追加':'仕入れ',!catalog)
    +navButton('species-catalog','図鑑',catalog)+navButton('animals','生体管理',false)+'</div>'
    +'<button type="button" class="close" aria-label="閉じる" data-action="close">×</button></header>'
    +'<div class="sb-tools"><input type="search" autocomplete="off" placeholder="生体名を検索" aria-label="生体名を検索" data-species-filter="query" value="'+esc(state.query)+'">'
    +nativeSelect('group','生体の分類',groupOptions,state.group)+nativeSelect('record','収集・調達状態',recordOptions,state.record)
    +nativeSelect('sort','並べ替え',sortOptions,state.sort)+'</div>'
    +'<div class="sb-columns"><section class="sb-index" aria-label="生体の一覧"><div class="sb-index-head"><span data-sb-count></span>'
    +'<button type="button" data-sb-summary>総合記録</button></div><div class="sb-list" data-sb-list></div></section>'
    +'<section class="sb-entry" data-sb-entry aria-label="選択中の生体"></section></div>';
}

function filterSpecies(state, data) {
  const query = normalizeQuery(state.query.trim());
  const hasOffer = id => Object.hasOwn(data.offers, id);
  const ids = Object.keys(species).filter(id => {
    const s = species[id];
    if (state.group && !['water/'+s.water,'class/'+s.classification].includes(state.group)) return false;
    if (query && !normalizeQuery(s.name).includes(query)) return false;
    const registered = !!data.collection.species[id]?.registered;
    switch (state.record) {
      case 'registered': return registered;
      case 'unregistered': return !isPlanned(id) && !registered;
      case 'available': return hasOffer(id);
      case 'locked': return !hasOffer(id) && !isPlanned(id);
      case 'planned': return isPlanned(id);
      default: return true;
    }
  });
  const jpName = (a,b) => species[a].name.localeCompare(species[b].name,'ja');
  switch (state.sort) {
    case 'name': return ids.sort(jpName);
    case 'price': return ids.sort((a,b) => (data.offers[a]??Infinity)-(data.offers[b]??Infinity) || jpName(a,b));
    case 'rarity': return ids.sort((a,b) => (species[b].rarity??0)-(species[a].rarity??0) || jpName(a,b));
    default: return ids.sort((a,b) => Number(isPlanned(a))-Number(isPlanned(b)) || Number(hasOffer(b))-Number(hasOffer(a)));
  }
}

function thumbnail(id, silhouette) {
  const frame = overviewPortrait(id);
  if (!frame) return '<span class="sb-thumb sb-unillustrated" aria-hidden="true">…</span>';
  // Use one small shared sheet for the scrollable list. Full swim sheets are
  // requested only when that species is selected.
  const size=38, scale=size/frame.size;
  return '<span class="sb-thumb'+(silhouette?' sb-silhouette':'')+'" aria-hidden="true" style="background-image:url('+esc(frame.src)+');background-size:'
    +(frame.width*scale)+'px '+(frame.height*scale)+'px;background-position:'+(-frame.x*scale)+'px '+(-frame.y*scale)+'px"></span>';
}

function portrait(id, silhouette) {
  const view = swimLayout[id]?.[22]; // Side-on, at eye level.
  if (!view) return '';
  const [x, y, w, h] = view;
  const scale=Math.min(128/w,78/h);
  return '<div class="sb-portrait" role="img" aria-label="'+esc(species[id].name)+(silhouette?'のシルエット':'のドット絵')+'">'
    +'<span class="'+(silhouette?'sb-silhouette':'')+'" style="width:'+w+'px;height:'+h+'px;background-image:url(assets/swim-'+id+'.png);background-position:'
    +(-x)+'px '+(-y)+'px;transform:translate(-50%,-50%) scale('+scale+')"></span></div>';
}

function cells(entries) {
  return '<dl class="sb-cells">'+entries.map(([key,val])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl>';
}

function dayText(day) {
  if (day===null || day===undefined) return '記録なし';
  const date=dateParts(day*1440);
  return date.year+'年 '+date.month+'月'+date.day+'日';
}

function status(id, data, catalog) {
  if (isPlanned(id)) return '実装予定';
  if (catalog) return data.collection.species[id]?.registered?'登録済':'未入手';
  return Object.hasOwn(data.offers,id)?yenOrFree(data.offers[id]):'未解禁';
}

function collectionOverview(data) {
  const s=data.collection;
  const waterRows=Object.entries(s.byWater).map(([water, row]) =>
    '<li><span>'+esc(water)+'</span><progress max="100" value="'+row.percent+'"></progress><b>'+row.registered+' / '+row.total+'種（'+row.percent+'%）</b></li>').join('');
  return '<div class="sb-info"><h3>図鑑の総合記録</h3><p class="sb-mode">'+(data.creator?'クリエイター':'経営')+'モード</p>'
    +cells([['登録種類数',s.registered+' / '+s.total+' 種'],['収集率',s.percent+'%'],['展示水槽で飼育経験',s.everKept+' 種'],['現在展示中',s.exhibited+' 種']])
    +'<ul class="sb-rates">'+waterRows+'</ul></div>';
}

function specimenDetail(id, page, state, data) {
  const s=species[id], planned=isPlanned(id), profile=CARE_PROFILES[id], record=data.collection.species[id];
  const catalog=page==='species-catalog', forSale=Object.hasOwn(data.offers,id);
  const collectionOpen=catalog && state.detail==='record';
  const conditions=profile ? profile.temperature.join('〜')+'℃ · '+s.minTankLabel+' · '+s.slots+'枠 / 匹' : '';
  let html='<div class="sb-detail-scroll"><div class="sb-hero">'+(collectionOpen?'':portrait(id,catalog&&!record?.registered))
    +'<div><p>'+esc(s.water)+' · '+esc(s.classification)+'</p><h3>'+esc(s.name)+'</h3>'
    +'<p>'+esc(!catalog&&forSale?conditions:status(id,data,catalog))+'</p></div></div>';
  if (planned) return html+'<p class="sb-route">調達予定　'+esc(s.source)+'</p><p>'+esc(s.requirements)+'</p></div>';
  if (catalog) html+='<div class="sb-detail-tabs" role="group" aria-label="生体詳細">'
    +['care','record'].map((tab,i)=>'<button type="button" data-sb-detail="'+tab+'" aria-pressed="'+((i===1)===collectionOpen)+'">'+['特徴と飼育','収集記録'][i]+'</button>').join('')+'</div>';
  if (collectionOpen) {
    const amount=record.minimumOnly && !record.totalAcquired?'記録なし':record.totalAcquired+' 匹'+(record.minimumOnly?'以上':'');
    html+=cells([['初回入手日',dayText(record.firstDay)],['累計入手数',amount],['現在の飼育数',record.held+' 匹'],['うち展示中',record.exhibited+' 匹'],
      ['記録上の最大体長',record.maxLengthCm==null?'記録なし':record.maxLengthCm+' cm']]);
    if (record.minimumOnly) html+='<p class="sb-note">過去の入手履歴が残っていない期間は、確認できた個体数を表示。</p>';
  } else {
    html+='<p>'+esc(s.description)+'</p>'+cells([
      ['迎え入れ時の基準体長', profile.lengthCm+' cm'],['成長時の目安', s.adultLengthCm+' cm'],
      ['適正水温',profile.temperature.join('〜')+' ℃'],['飼料',FEEDS[profile.diet]?.name||profile.diet],
      ['必要な水槽', s.minTankLabel],['飼育難易度',s.difficulty+' / 5'],['遊泳層',s.layer],['希少性',s.rarity+' / 5'],
      ['展示価値',s.exhibitValue+' / 5'],['1匹の必要容量',s.slots+' 枠']
    ])+'<p>'+esc(s.behavior)+'</p><p class="sb-note">'+esc(GAME_CARE_NOTE)+'</p>';
  }
  html+='</div><div class="sb-acquire"><div><strong>'+esc(data.creator?'クリエイターで自由に追加':s.source)+'</strong>'
    +(s.requirements?'<small>'+esc(data.creator?'経営では '+s.requirements:s.requirements)+'</small>':'')+'</div>';
  if (forSale) html+='<button type="button" class="btn primary" data-offer="'+id+'">'+(data.creator?'迎える':'購入へ')+' · '+yenOrFree(data.offers[id])+'</button>';
  else html+='<b class="sb-locked">未解禁</b>';
  return html+'</div>';
}

export function refreshSpeciesBrowser(host, page, state, data, resetList=false) {
  const list=host.querySelector('[data-sb-list]'), entry=host.querySelector('[data-sb-entry]');
  if (!list || !entry) return;
  const ids=filterSpecies(state,data), scroll=resetList?0:list.childElementCount?list.scrollTop:state.scroll;
  if (!ids.includes(state.selected)) state.selected=ids[0]||'';
  const catalog=page==='species-catalog';
  list.innerHTML=ids.map(id => {
    const s=species[id], selected=state.detail!=='summary'&&id===state.selected;
    return '<button type="button" data-species-pick="'+id+'" aria-pressed="'+selected+'">'+thumbnail(id,catalog&&!data.collection.species[id]?.registered)
      +'<span><strong>'+esc(s.name)+'</strong><small>'+esc(s.water)+' · '+esc(status(id,data,catalog))+'</small></span></button>';
  }).join('') || '<p>該当する生体はまだいないよ。</p>';
  list.scrollTop=scroll;state.scroll=list.scrollTop;
  host.querySelector('[data-sb-count]').textContent=ids.length+'種類';
  host.querySelector('[data-sb-summary]').setAttribute('aria-pressed',String(state.detail==='summary'));
  entry.innerHTML=state.detail==='summary'?collectionOverview(data):state.selected?specimenDetail(state.selected,page,state,data):'';
}
