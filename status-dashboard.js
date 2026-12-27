// Rendering only. The simulation supplies the same immutable snapshot to each tab.
import { trendChartMarkup, updateTrendChart } from './trend-chart.js';
import { mountVenueRanking, updateVenueRanking, unmountVenueRanking } from './ranking-view.js';
import { publicityMarkup, fillPublicity } from './publicity-view.js';
import { dateParts } from './simulation.js';
const dashboards = new WeakMap();
const tabs = {overview:'総合', finance:'財務', visitors:'集客', publicity:'宣伝・昇格', rating:'評価', ranking:'全国ランキング'};
const number = new Intl.NumberFormat('ja-JP');
const finite = Number.isFinite;

// Decide the compact layout from the open page. A hidden panel can still contain
// the old dashboard while it is being unmounted or after browser history restoration.
export function syncDashboardLayout(shell, panel, page, creator) {
  let dashboard = '';
  if (!creator) {
    if (page === 'finance') dashboard = 'management';
    else if (['staff', 'staff-person', 'commerce-staff'].includes(page)) dashboard = 'personnel';
  }
  panel.dataset.page = page;
  panel.hidden = !page;
  if (dashboard) shell.dataset.dashboard = dashboard;
  else delete shell.dataset.dashboard;
  return dashboard;
}

function formatValue(value, type) {
  if (!finite(value)) return '—';
  if (type === 'money') return (value < 0 ? '−¥' : '¥') + number.format(Math.abs(Math.round(value)));
  if (type === 'rate') return number.format(Math.round(value * 100)) + '%';
  if (type === 'factor') return '×' + value.toFixed(2);
  if (type === 'minutes') return number.format(Math.round(value * 10) / 10) + '分';
  const unit = {people:'人', reviews:'件', score:' / 100', points:'点', desks:'か所', exhibits:'展示', animals:'匹', species:'種'}[type] || '';
  return number.format(Math.round(value)) + unit;
}

function changeText(value, type) {
  const abs = formatValue(Math.abs(value), type);
  return value > 0 ? '+' + abs : value < 0 ? '−' + abs : abs;
}

const metric = (key,label,icon,type,change) =>
  '<section class="sd-metric"><h3><i class="sprite '+icon+'" aria-hidden="true"></i>'+label+'</h3>'
  + '<strong data-number="'+key+'" data-format="'+type+'"></strong><small data-note="'+change+'"></small></section>';

const row = (key,label,type) => '<div class="sd-row"><dt>'+label+'</dt><dd data-number="'+key+'" data-format="'+type+'"></dd></div>';
const axes = {overall:'総合評価', exhibition:'展示', care:'飼育環境', service:'接客', comfort:'快適性', management:'経営', satisfaction:'満足度'};
const sections = {
  overview:{growth:'館の成長', goals:'昇格条件', standing:'人気・知名度', operations:'運営の数字'},
  visitors:{counts:'来館実績', demand:'集客要因'}
};
const warningButton = '<button type="button" class="sd-priority-warning" data-action="notices" hidden><b></b><span></span><i aria-hidden="true">›</i></button>';

function sectionSelect(tab) {
  return '<div class="sd-section-head"><select data-section aria-label="'+tabs[tab]+'の表示項目">'
    +Object.entries(sections[tab]).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')
    +'</select><button type="button" class="sd-place" data-show-ranking hidden></button></div>';
}

function rankSection() {
  return '<div data-pane="growth"><div class="sd-rank-top"><div><span class="sd-stars" data-rank-stars></span>'
    +'<h3 class="sd-rank-name" data-rank-name></h3></div><div class="sd-points"><span>評価ポイント</span>'
    +'<strong data-number="overall" data-format="points"></strong></div></div>'
    +'<button type="button" class="sd-next" data-go-section="goals"><span data-next-label></span><b data-next-pct></b><i aria-hidden="true">›</i>'
    +'<span class="sd-track"><i data-rank-progress></i></span></button>'
    +'<button class="sd-ending" type="button" data-action="venue-ending" hidden>五つ星の記念エンディングを見る</button>'
    +'<div class="sd-social">'+['popularity','awareness'].map((key,i)=>'<button type="button" data-go-section="standing"><span>'
      +['人気度','知名度'][i]+'</span><b data-number="'+key+'" data-format="points"></b><small data-growth-delta="'+key+'"></small></button>').join('')+'</div>'
    +'</div><div data-pane="goals" hidden><label class="sd-goal-select">目標 <select data-goal-stage></select></label><h3 data-goal-heading></h3><ul class="sd-goals" data-goals></ul><p class="sd-ledger-note" data-goal-detail></p>'
    +'<details><summary>これまでの昇格</summary><ol class="sd-achieved" data-achieved></ol></details></div>'
    +'<div data-pane="standing" hidden>'+['popularity','awareness'].map((key,i)=>'<section class="sd-standing"><h3>'+['人気度','知名度'][i]
      +'<b data-number="'+key+'" data-format="points"></b></h3><small data-growth-delta="'+key+'"></small><p data-growth-reason="'+key+'"></p></section>').join('')+'</div>';
}

function operationsSection() {
  return '<div data-pane="operations" hidden><div class="sd-metrics">'
      +metric('cash','現金残高','icon-coins','money','cashChange')
      +metric('present','現在の館内人数','icon-people','people','admissions')
      +metric('profit','当月利益','icon-profit','money','profitBasis')
      +metric('satisfaction','来館者満足度','icon-fish','score','reviews')+'</div>'
      +'<div class="sd-collection"><i class="sprite icon-fish" aria-hidden="true"></i><span>展示中</span>'
      +'<b data-number="species" data-format="species"></b><span class="sd-separator" aria-hidden="true">／</span>'
      +'<b data-number="animals" data-format="animals"></b></div></div>';
}

function tabMarkup(tab) {
  if (tab === 'overview') {
    return '<section class="sd-column sd-growth">'+rankSection()+operationsSection()+warningButton+'</section>'+trendChartMarkup('sales');
  }
  if (tab === 'finance') {
    return '<section class="sd-ledger"><h3>当月の収支</h3><dl>'
      +row('revenue','売上','money')+'</dl><p class="sd-same-day" data-note="salesCompare"></p><dl>'
      +row('bookedProfit','精算前利益','money')
      +row('profit','未払固定費を引いた利益','money')
      +'</dl><dl class="sd-previous">'+row('previousProfit','前月の確定利益','money')+'</dl>'
      +'<div class="sd-ledger-note" data-note="profitChange"></div>'
      +'<details><summary>費用の内訳</summary><dl>'+row('expenses','計上済み費用','money')+row('feedCost','うち当月の飼料費','money')
      +row('publicityCost','うち当月の宣伝費','money')+row('accrued','未払の設備維持費・給与','money')+'</dl></details></section>'
      +'<section class="sd-ledger"><h3>資金と次回の支払い</h3><dl>'
      +row('cash','現金残高','money')+row('settlement','次回支払見込','money')+row('payroll','うち給与','money')
      +row('available','支払後の現金見込','money')+row('loanBalance','借入残高','money')+'</dl>'
      +'<details><summary>支払見込の内訳</summary><dl>'+row('upkeep','設備維持費','money')+row('loanPrincipal','返済元本','money')+row('loanInterest','支払利息','money')+'</dl><p class="sd-ledger-note">現在の残高から、今の設備・人員・借入で翌月1日に支払う見込額を引いた金額。今後の売上や追加購入は含まない。</p></details></section>';
  }
  if (tab === 'visitors') {
    return '<section class="sd-column sd-visitor-summary"><div data-pane="counts"><div class="sd-metrics">'
      +metric('today','今日の来館者','icon-calendar','people','dayChange')
      +metric('month','今月の来館者','icon-people','people','monthCompare')
      +metric('dayRecord','1日の最多','icon-profit','people','dayRecord')
      +metric('monthRecord','月間の最多','icon-chart','people','monthRecord')+'</div>'
      +'<div class="sd-collection sd-attendance"><span data-total-label></span><span data-total-short></span><b data-number="total" data-format="people"></b>'
      +'<button class="sd-voices" type="button" data-action="guest-voices" aria-haspopup="dialog" aria-label="お客さんの声・感想" hidden><span>お客さんの声</span><span class="sd-short">感想</span></button>'
      +'<button class="sd-ticket" type="button" data-action="admission-ticket" aria-label="10万人の記念入館券を見る" hidden>記念<span>入館</span>券</button></div></div>'
      +'<div data-pane="demand" hidden><p class="sd-draw" data-note="draw"></p><dl class="sd-demand-facts">'
      +row('capacity','同時に滞在できる人数','people')+row('growthFactor','館の成長による集客倍率','factor')
      +row('exhibitFactor','展示による抽選頻度','factor')+row('arrivalInterval','入館抽選の間隔','minutes')+'</dl><p class="sd-same-day" data-note="visitorsCompare"></p>'
      +'<details><summary>倍率と入館の内訳</summary><dl>'+row('popularityFactor','人気度','factor')+row('awarenessFactor','知名度','factor')
      +row('campaignFactor','宣伝による抽選頻度','factor')+row('rankFactor','館のランク','factor')+row('stockedExhibits','見学できる展示','exhibits')+row('staffedDesks','担当者のいる受付','desks')
      +row('careFactor','健康・水質による来訪倍率','factor')
      +row('adultDemand','大人の成約率','rate')+row('childDemand','子どもの成約率','rate')+'</dl></details></div></section>'+trendChartMarkup('visitors');
  }
  if (tab === 'publicity') return publicityMarkup();
  if (tab === 'ranking') return '<div class="sd-ranking-host" data-venue-ranking></div>';
  const buttons=Object.entries(axes).map(([key,label])=>'<button type="button" class="sd-axis" data-axis="'+key+'">'
    +'<span data-axis-name>'+label+'</span><b data-axis-value></b><span class="sd-track"><i></i></span></button>').join('');
  return '<section class="sd-ledger sd-all-axes"><h3>評価項目</h3><div class="sd-axis-grid">'+buttons+'</div></section>'
    +'<section class="sd-ledger sd-axis-detail"><div class="sd-axis-head"><h3 data-axis-title></h3><strong data-axis-score></strong></div>'
    +'<p class="sd-axis-change" data-axis-change></p><p class="sd-reason" data-axis-reason></p><p class="sd-evidence" data-axis-evidence></p>'
    +'<details><summary>来館者の回答・展示の実測値</summary><dl>'
    +'<div class="sd-row"><dt data-review-label></dt><dd data-number="reviews" data-format="reviews"></dd></div>'
    +row('satisfaction','今月の来館者満足度','score')+row('reputation','評判による来訪倍率','factor')
    +row('waterQuality','展示水域の平均水質','score')+row('exhibitHealth','展示個体の平均健康度','score')
    +row('fishFactor','展示魚の有無による倍率','factor')+row('careFactor','健康・水質による来訪倍率','factor')+row('receptionFactor','受付職員による倍率','factor')
    +'</dl><p class="sd-ledger-note" data-note="source"></p></details></section>';
}

function setSection(d, key) {
  const options=sections[d.tab];
  if(!options || !Object.hasOwn(options,key))return;
  d.section[d.tab]=key;
  d.host.querySelector('[data-section]').value=key;
  for(const pane of d.body.querySelectorAll('[data-pane]'))pane.hidden=pane.dataset.pane!==key;
  d.body.scrollTop=0;
}

function fillGoals(d, rank) {
  const list=d.body.querySelector('[data-goals]');
  const stages=rank?.stages || [], select=d.body.querySelector('[data-goal-stage]');
  const options=JSON.stringify(stages.map(s=>s.name));
  if(select.dataset.stages!==options){
    select.replaceChildren(new Option('次の昇格先','next'),...stages.filter(s=>s.level>1)
      .map(s=>new Option('★'+s.level+' '+s.name,String(s.level))));
    select.dataset.stages=options;
  }
  const nextLabel=rank?.level===5?'達成した最終ランク':'次の昇格先';
  if(select.options[0].textContent!==nextLabel)select.options[0].textContent=nextLabel;
  if(select.value!==d.goalStage)select.value=d.goalStage;
  const selected=d.goalStage==='next'?(rank?.nextLevel ?? rank?.level):Number(d.goalStage);
  const stage=stages.find(s=>s.level===selected);
  const goals=stage?.conditions ?? rank?.conditions ?? [];
  d.body.querySelector('[data-goal-heading]').textContent=stage?'★'+stage.level+' '+stage.name+(stage.achieved?'（達成済み）':''):'昇格条件を集計中';
  const achieved=rank?.achieved ?? [];
  const signature=JSON.stringify([goals,achieved]);
  if(list.dataset.values===signature)return;
  list.dataset.values=signature;
  list.replaceChildren(...goals.map(goal=>{
    const li=document.createElement('li'), label=document.createElement('span'), value=document.createElement('b');
    label.textContent=goal.label;
    value.textContent=(goal.met?'✓ ':'')+formatValue(goal.value)+' / '+formatValue(goal.target)+(goal.unit || '');
    li.classList.toggle('met',goal.met);
    li.append(label,value);
    return li;
  }));
  d.body.querySelector('[data-goal-detail]').textContent=[...new Set(goals.map(c=>c.detail).filter(Boolean))].join('　');
  const history=d.body.querySelector('[data-achieved]');
  history.replaceChildren(...achieved.map(a=>{
    const li=document.createElement('li');
    const date=Number.isInteger(a.day)?dateParts(a.day*1440):null;
    li.textContent='★'+a.level+' '+a.name+'　'+(date?date.year+'年'+date.month+'月'+date.day+'日':'到達日の記録なし');
    return li;
  }));
  history.parentElement.hidden=achieved.length===0;
}

function dailyChange(stat) {
  return finite(stat?.delta)?(stat.comparisonLabel || '前日の締め比')+' '+changeText(stat.delta,'points'):'前日との比較なし';
}

function sameDay(comparison, key, type, withChange) {
  const observation=comparison?.[key];
  if(!finite(observation?.previous)){
    return comparison?.status==='short-month'?'前月に同日なし':'前月同日の記録なし';
  }
  const baseline='前月'+comparison.date+'日締め '+formatValue(observation.previous,type);
  return withChange && finite(observation.change)?baseline+'（現在との差 '+changeText(observation.change,type)+'）':baseline;
}

function fillGrowth(d) {
  const {growth,ranking}=d.snapshot;
  const body=d.body, place=d.host.querySelector('[data-show-ranking]');
  if(place){
    place.hidden=!finite(ranking?.place);
    if(!place.hidden){
      const change=ranking.change>0?' ↑'+ranking.change:ranking.change<0?' ↓'+Math.abs(ranking.change):'';
      place.textContent='全国 '+ranking.place+'位'+change+' ›';
      place.setAttribute('aria-label','全国ランキングを開く。現在'+ranking.place+'位。'
        +(change?'前回から'+Math.abs(ranking.change)+'位'+(ranking.change>0?'上昇':'下降'):''));
    }
  }
  if(d.tab==='overview'){
    const rank=growth?.rank, level=rank?.level, next=rank?.nextLevel;
    const stars=body.querySelector('[data-rank-stars]');
    stars.textContent=level?'★'.repeat(level)+'☆'.repeat(5-level):'';
    stars.setAttribute('aria-label',level?'水族館ランク、星'+level:'ランク未集計');
    body.querySelector('[data-rank-name]').textContent=rank?.name??'ランク未集計';
    body.querySelector('.sd-next').hidden=level===5;
    body.querySelector('[data-next-label]').textContent=next?'次は ★'+next+' '+rank.nextName:level===5?'最高ランク達成':'昇格条件を確認';
    const fraction=rank?.progress;
    body.querySelector('[data-next-pct]').textContent=finite(fraction)?formatValue(fraction,'rate'):'';
    body.querySelector('[data-rank-progress]').style.width=(finite(fraction)?Math.min(100,Math.max(0,fraction*100)):0)+'%';
    body.querySelector('[data-action="venue-ending"]').hidden=!growth?.ending?.unlocked;
    for(const node of body.querySelectorAll('[data-growth-delta]')){
      const stat=growth?.[node.dataset.growthDelta];
      const compact=node.closest('.sd-social') && finite(stat?.delta);
      node.textContent=compact?(node.dataset.growthDelta==='popularity'?'日次の前回比 ':'前日締め比 ')+changeText(stat.delta,'points'):dailyChange(stat);
    }
    for(const node of body.querySelectorAll('[data-growth-reason]')){
      const stat=growth?.[node.dataset.growthReason];
      node.textContent=[stat?.reason,stat?.evidence].filter(Boolean).join('　') || '実測記録待ち';
    }
    fillGoals(d,rank);
  }
  if(d.tab!=='rating')return;
  for(const btn of body.querySelectorAll('[data-axis]')){
    const key=btn.dataset.axis, stat=growth?.scores?.[key];
    btn.setAttribute('aria-pressed',String(key===d.axis));
    btn.querySelector('[data-axis-name]').textContent=stat?.label ?? axes[key];
    btn.querySelector('[data-axis-value]').textContent=finite(stat?.value)?formatValue(stat.value,'points'):'未測定';
    btn.querySelector('.sd-track').classList.toggle('unmeasured',!finite(stat?.value));
    btn.querySelector('.sd-track i').style.width=(finite(stat?.value)?stat.value:0)+'%';
  }
  const stat=growth?.scores?.[d.axis];
  body.querySelector('[data-axis-title]').textContent=stat?.label ?? axes[d.axis];
  body.querySelector('[data-axis-score]').textContent=finite(stat?.value)?formatValue(stat.value,'points'):'実測なし';
  body.querySelector('[data-axis-change]').textContent=dailyChange(stat);
  body.querySelector('[data-axis-reason]').textContent=stat?.reason || '実測記録を待っています。';
  body.querySelector('[data-axis-evidence]').textContent=stat?.evidence || '';
}

function fillDashboard(d, animate) {
  const {finance,visitors,rating,exhibits,date,growth,trends} = d.snapshot;
  const values = {...finance,...visitors,...rating,...exhibits,
    overall:growth?.scores?.overall?.value, popularity:growth?.popularity?.value, awareness:growth?.awareness?.value};
  const comparison=trends?.comparison;
  const notes = {
    cashChange:finite(finance.cashChange)?'月初比 '+changeText(finance.cashChange,'money'):'月初残高の記録待ち',
    admissions:finite(visitors.today)?'今日の来館 '+formatValue(visitors.today,'people'):'今日の来館者は未集計',
    profitBasis:'未払固定費を控除',
    draw:rating.careFactor < 1 ? '健康・水質の低下で来訪倍率 '+formatValue(rating.careFactor,'factor')+'。生体の「飼育」で給餌と清掃を確認しよう。'
      :(rating.feature?'★ 目玉展示　'+rating.feature+'　':'')+
      (rating.variety?'元気な展示魚は'+rating.variety+'種。':'入口から見学できる水槽と魚の調子を確認しよう。')+
      (rating.variety && rating.variety<5?' あと1種で展示の集客効果＋3%。':'')+
      (rating.variety && !rating.feature?' レア度3以上でさらに＋10%。':''),
    reviews:rating.reviews>0?(rating.reviewsExact===false?'記録分 ':'今月 ')+formatValue(rating.reviews,'reviews')+'の回答':'来館者の回答待ち',
    dayChange:finite(visitors.yesterday)?'前日計 '+formatValue(visitors.yesterday,'people'):'前日の記録待ち',
    monthCompare:sameDay(comparison,'visitors','people',false),
    salesCompare:sameDay(comparison,'sales','money',true),visitorsCompare:sameDay(comparison,'visitors','people',true),
    dayRecord:visitors.todayRecord?'記録を更新':'記録上の最多', monthRecord:visitors.monthNewRecord?'記録を更新':'記録上の最多',
    profitChange:finite(finance.profitChange)?'前々月の確定利益比 '+changeText(finance.profitChange,'money'):'',
    source:({current:'今月の回答を反映',previous:'前回の月次決算を反映',baseline:'回答が届くまでは標準の倍率'})[rating.reviewSource] || ''
  };
  d.host.querySelector('.sd-venue').textContent=d.snapshot.name||'';
  const alerts=d.snapshot.warnings||[], warning=d.host.querySelector('.sd-alert');
  warning.hidden=!alerts.length;
  const priority=alerts.find(w=>w.severity==='critical')||alerts[0];
  if(alerts.length){
    warning.textContent='経営通知 '+alerts.length;
    warning.title=priority.title;
    warning.setAttribute('aria-label','経営通知'+alerts.length+'件。'+priority.title);
  }
  const priorityButton=d.body.querySelector('.sd-priority-warning');
  if(priorityButton){
    priorityButton.hidden=!priority;
    if(priority){
      priorityButton.dataset.severity=priority.severity;
      priorityButton.querySelector('b').textContent=priority.severity==='critical'?'重大':'注意';
      priorityButton.querySelector('span').textContent=priority.title;
    }
  }
  d.date.textContent=date.year+'年'+date.month+'月'+date.day+'日';
  const totalLabel=d.body.querySelector('[data-total-label]');
  if(totalLabel)totalLabel.textContent=visitors.totalExact?'累計来館者数':'記録で確認できた来館者数';
  const shortLabel=d.body.querySelector('[data-total-short]');
  if(shortLabel)shortLabel.textContent=visitors.totalExact?'累計':'記録分';
  const voices=d.body.querySelector('.sd-voices');
  if(voices)voices.hidden=!d.snapshot.canReadVoices;
  const ticket=d.body.querySelector('.sd-ticket');
  if(ticket)ticket.hidden=!d.snapshot.hasTicket;
  const reviewLabel=d.body.querySelector('[data-review-label]');
  if(reviewLabel)reviewLabel.textContent=rating.reviewsExact===false?'記録開始後の回答数':'今月の回答数';
  for(const node of d.body.querySelectorAll('[data-note]')) {
    const key=node.dataset.note;
    if(node.textContent!==notes[key])node.textContent=notes[key] || '';
    node.classList.toggle('sd-record',(key==='dayRecord'&&visitors.todayRecord)||(key==='monthRecord'&&visitors.monthNewRecord));
    const delta=key==='cashChange'||key==='profitChange'?finance[key]:null;
    node.classList.toggle('sd-up',finite(delta)&&delta>0);
    node.classList.toggle('sd-down',finite(delta)&&delta<0);
  }
  const now=performance.now();
  for(const node of d.body.querySelectorAll('[data-number]')) {
    const value=values[node.dataset.number], type=node.dataset.format;
    const item=d.values.get(node);
    if(item && item.target===value)continue;
    const canTween=animate && !d.motion.matches && finite(value) && finite(item?.display)
      && ['money','people'].includes(type) && item.display!==value;
    const display=canTween?item.display:value;
    d.values.set(node,{display,from:display,target:value,start:now,type,running:canTween});
    node.textContent=formatValue(display,type);
    node.classList.toggle('sd-negative',finite(value)&&value<0);
    node.classList.toggle('sd-long',formatValue(value,type).length>11);
  }
  const chart=d.body.querySelector('[data-chart]');
  if(chart)updateTrendChart(chart,d.snapshot,d.trendState);
  if(d.ranking)updateVenueRanking(d.ranking,d.snapshot);
  if(d.tab==='publicity')fillPublicity(d);
  fillGrowth(d);
  if(!d.frame && [...d.values.values()].some(v=>v.running))d.frame=requestAnimationFrame(t=>drawNumbers(d,t));
}

function drawNumbers(d, time) {
  d.frame=0;
  let running=false;
  for(const [node,item] of d.values) {
    if(!item.running)continue;
    const t=d.motion.matches?1:Math.min(1,(time-item.start)/350);
    item.display=t===1?item.target:Math.round(item.from+(item.target-item.from)*(1-(1-t)**3));
    node.textContent=formatValue(item.display,item.type);
    item.running=t<1;
    running ||= item.running;
  }
  if(running)d.frame=requestAnimationFrame(t=>drawNumbers(d,t));
}

export function setStatusDashboardTab(host, tab) {
  const d=dashboards.get(host);
  if(!d || !Object.hasOwn(tabs,tab))return;
  if(d.tab===tab)return;
  cancelAnimationFrame(d.frame); d.frame=0; d.values.clear();
  if(d.ranking){
    d.rivalId=d.ranking.querySelector('select')?.value || d.rivalId;
    unmountVenueRanking(d.ranking);
  }
  d.ranking=null;
  d.tab=tab;
  host.dataset.activeTab=tab;
  for(const btn of host.querySelectorAll('[data-status-tab]')) {
    const selected=btn.dataset.statusTab===tab;
    btn.setAttribute('aria-selected',String(selected));
    btn.tabIndex=selected?0:-1;
  }
  d.body.setAttribute('aria-labelledby',host.id+'-tab-'+tab);
  d.host.querySelector('.sd-pane-tools').innerHTML=sections[tab]?sectionSelect(tab):'';
  d.body.innerHTML=tabMarkup(tab);
  d.body.scrollTop=0;
  if(sections[tab])setSection(d,d.section[tab]);
  if(tab==='ranking'){
    d.ranking=d.body.querySelector('[data-venue-ranking]');
    mountVenueRanking(d.ranking,d.snapshot,d.rivalId);
  }
  fillDashboard(d,false);
}

export function updateStatusDashboard(host, snapshot) {
  const d=dashboards.get(host);
  if(!d || !snapshot)return;
  d.snapshot=snapshot;
  fillDashboard(d,true);
}

export function unmountStatusDashboard(host) {
  const d=dashboards.get(host);
  if(!d)return;
  if(d.ranking)unmountVenueRanking(d.ranking);
  d.events.abort();
  cancelAnimationFrame(d.frame);
  dashboards.delete(host);
  delete host.dataset.activeTab;
  host.replaceChildren();
}

export function mountStatusDashboard(host, snapshot, tab='overview') {
  unmountStatusDashboard(host);
  if(!snapshot)return;
  const events=new AbortController();
  const tabButtons=Object.entries(tabs).map(([key,label])=>
    '<button type="button" role="tab" id="'+host.id+'-tab-'+key+'" aria-controls="'+host.id+'-tab-content" data-status-tab="'+key+'">'+label+'</button>').join('');
  host.innerHTML='<header class="sd-header"><div class="sd-title"><i class="sprite icon-chart" aria-hidden="true"></i><h2>経営ステータス</h2><div class="sd-title-info"><span class="sd-venue"></span><time></time></div></div>'
    +'<div class="sd-header-actions"><button type="button" class="sd-alert" data-action="notices" hidden></button><button type="button" class="sd-manage" data-action="management-tools">経営操作</button>'
    +'<button type="button" class="sd-close" aria-label="経営ステータスを閉じる" data-action="close">×</button></div></header>'
    +'<div class="sd-navigation"><nav class="sd-tabs" role="tablist" aria-label="経営ステータス">'+tabButtons+'</nav><div class="sd-pane-tools"></div></div>'
    +'<div class="sd-tab-body" role="tabpanel" id="'+host.id+'-tab-content"></div>';
  const d={host,snapshot,events,values:new Map(),frame:0,tab:null,trendState:{},section:{overview:'growth',visitors:'counts'},axis:'overall',goalStage:'next',ranking:null,rivalId:null,
    date:host.querySelector('time'),body:host.querySelector('.sd-tab-body'),motion:matchMedia('(prefers-reduced-motion: reduce)')};
  dashboards.set(host,d);
  host.addEventListener('click',event=>{
    const tabButton=event.target.closest('[data-status-tab]');
    if(tabButton){setStatusDashboardTab(host,tabButton.dataset.statusTab);return;}
    const offer=event.target.closest('[data-publicity-plan]');
    if(offer && d.tab==='publicity'){
      d.campaign=offer.dataset.publicityPlan;fillPublicity(d);return;
    }
    if(event.target.closest('[data-rank-goals]')){
      d.goalStage='next';d.section.overview='goals';
      setStatusDashboardTab(host,'overview');
      host.querySelector('[data-goal-stage]').focus({preventScroll:true});return;
    }
    const axis=event.target.closest('[data-axis]');
    if(axis){d.axis=axis.dataset.axis;fillGrowth(d);return;}
    const section=event.target.closest('[data-go-section]');
    if(section){
      if(section.dataset.goSection==='goals'){d.goalStage='next';fillGoals(d,d.snapshot.growth?.rank);}
      setSection(d,section.dataset.goSection);
      d.host.querySelector('[data-section]').focus({preventScroll:true});
      return;
    }
    if(event.target.closest('[data-show-ranking]')){
      setStatusDashboardTab(host,'ranking');
      host.querySelector('[data-status-tab="ranking"]').focus({preventScroll:true});
    }
  },{signal:events.signal});
  host.addEventListener('change',event=>{
    if(event.target.hasAttribute('data-section'))setSection(d,event.target.value);
    if(event.target.hasAttribute('data-goal-stage')){
      d.goalStage=event.target.value;
      fillGoals(d,d.snapshot.growth?.rank);
    }
  },{signal:events.signal});
  host.addEventListener('keydown',event=>{
    if(!event.target.hasAttribute('data-status-tab'))return;
    const keys=Object.keys(tabs), i=keys.indexOf(d.tab);
    const positions={ArrowRight:(i+1)%keys.length,ArrowLeft:(i+keys.length-1)%keys.length,Home:0,End:keys.length-1};
    if(!Object.hasOwn(positions,event.key))return;
    event.preventDefault();
    const next=keys[positions[event.key]];
    setStatusDashboardTab(host,next);
    host.querySelector('[data-status-tab="'+next+'"]').focus();
  },{signal:events.signal});
  setStatusDashboardTab(host,Object.hasOwn(tabs,tab)?tab:'overview');
}
