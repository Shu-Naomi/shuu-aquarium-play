// Rendering only. The simulation supplies the same immutable snapshot to each tab.
const dashboards = new WeakMap();
const tabs = {overview:'総合', finance:'財務', visitors:'集客', rating:'評価'};
const number = new Intl.NumberFormat('ja-JP');
const finite = Number.isFinite;

function formatValue(value, type) {
  if (!finite(value)) return '—';
  if (type === 'money') return (value < 0 ? '−¥' : '¥') + number.format(Math.abs(Math.round(value)));
  if (type === 'rate') return number.format(Math.round(value * 100)) + '%';
  if (type === 'factor') return '×' + value.toFixed(2);
  const unit = {people:'人', reviews:'件', score:' / 100', animals:'匹', species:'種'}[type] || '';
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
const meter = (key,label,type) => '<div class="sd-meter"><div><span>'+label+'</span><b data-number="'+key+'" data-format="'+type+'"></b></div>'
  + '<div class="sd-track" aria-hidden="true"><i data-meter="'+key+'"></i></div></div>';

function historyChart(kind) {
  const visits = kind === 'visitors';
  return '<figure class="sd-chart" data-chart="'+kind+'"><div class="sd-chart-head"><h3>'
    +(visits?'月間来館者数の推移':'月間売上の推移')+'</h3><select aria-label="グラフの表示月" data-period-select></select></div>'
    +'<div class="sd-chart-readout"><b data-period-value></b><span data-period-caption></span></div>'
    +'<div class="sd-chart-data"><div class="sd-scale" aria-hidden="true"></div><div class="sd-chart-field"></div>'
    +'<div class="sd-month-labels" aria-hidden="true"></div></div><figcaption data-chart-comparison></figcaption></figure>';
}

function tabMarkup(tab) {
  if (tab === 'overview') {
    return '<div class="sd-column"><div class="sd-metrics">'
      +metric('cash','現金残高','icon-coins','money','cashChange')
      +metric('present','現在の館内人数','icon-people','people','admissions')
      +metric('profit','当月利益','icon-profit','money','profitBasis')
      +metric('satisfaction','来館者満足度','icon-fish','score','reviews')+'</div>'
      +'<div class="sd-collection"><i class="sprite icon-fish" aria-hidden="true"></i><span>展示中</span>'
      +'<b data-number="species" data-format="species"></b><span class="sd-separator" aria-hidden="true">／</span>'
      +'<b data-number="animals" data-format="animals"></b></div>'
      +'<button type="button" class="sd-priority-warning" data-action="notices" hidden><b></b><span></span><i aria-hidden="true">›</i></button></div>'+historyChart('sales');
  }
  if (tab === 'finance') {
    return '<section class="sd-ledger"><h3>当月の収支</h3><dl>'
      +row('revenue','売上','money')+row('expenses','計上済み費用','money')+row('bookedProfit','精算前利益','money')
      +row('accrued','未払の設備維持費・給与','money')+row('profit','未払固定費を引いた利益','money')
      +'</dl><dl class="sd-previous">'+row('previousProfit','前月の確定利益','money')+'</dl>'
      +'<div class="sd-ledger-note" data-note="profitChange"></div>'
      +'<details><summary>飼料費の内訳</summary><dl>'+row('feedCost','当月の飼料費','money')+'</dl></details></section>'
      +'<section class="sd-ledger"><h3>資金と次回の支払い</h3><dl>'
      +row('cash','現金残高','money')+row('settlement','次回支払見込','money')+row('payroll','うち給与','money')
      +row('available','支払後の現金見込','money')+row('loanBalance','借入残高','money')+'</dl>'
      +'<details><summary>支払見込の内訳</summary><dl>'+row('upkeep','設備維持費','money')+row('loanPrincipal','返済元本','money')+row('loanInterest','支払利息','money')+'</dl><p class="sd-ledger-note">現在の残高から、今の設備・人員・借入で翌月1日に支払う見込額を引いた金額。今後の売上や追加購入は含まない。</p></details></section>';
  }
  if (tab === 'visitors') {
    return '<div class="sd-column"><div class="sd-metrics">'
      +metric('today','今日の来館者','icon-calendar','people','dayChange')
      +metric('month','今月の来館者','icon-people','people','monthChange')
      +metric('dayRecord','1日の最多','icon-profit','people','dayRecord')
      +metric('monthRecord','月間の最多','icon-chart','people','monthRecord')+'</div>'
      +'<div class="sd-collection"><span data-total-label></span><b data-number="total" data-format="people"></b></div></div>'+historyChart('visitors');
  }
  return '<section class="sd-rating"><h3>来館者の評価</h3><div class="sd-score"><strong data-number="satisfaction" data-format="score"></strong>'
    +'<span>今月の満足度</span></div><div class="sd-track" aria-hidden="true"><i data-meter="satisfaction"></i></div>'
    +'<div class="sd-row sd-review-count"><span data-review-label></span><b data-number="reviews" data-format="reviews"></b></div>'
    +'<div class="sd-row"><span>評判による来訪倍率</span><b data-number="reputation" data-format="factor"></b></div>'
    +'<p class="sd-ledger-note" data-note="source"></p></section>'
    +'<section class="sd-ledger sd-demand"><h3>展示の飼育環境</h3>'
    +meter('waterQuality','展示水域の平均水質','score')+meter('exhibitHealth','展示個体の平均健康度','score')
    +'<details><summary>来訪の見込み</summary>'
    +meter('adultDemand','大人','rate')+meter('childDemand','子ども','rate')
    +'<dl>'+row('fishFactor','展示魚による倍率','factor')+row('receptionFactor','受付職員による倍率','factor')+'</dl></details></section>';
}

function chartSeries(snapshot, kind) {
  const sales=kind==='sales', stat=sales?snapshot.finance:snapshot.visitors;
  const field=sales?'revenue':'visitors';
  const current=snapshot.date.year*12+snapshot.date.month-1;
  const byMonth=new Map();
  for(const entry of stat.history||[]) {
    const id=entry.year*12+entry.month-1;
    if(Number.isInteger(id)&&id<current)byMonth.set(id,entry[field]);
  }
  byMonth.set(current,sales?stat.revenue:stat.month);
  return [...byMonth].sort((a,b)=>a[0]-b[0]).map(([id,value])=>({
    id,year:Math.floor(id/12),month:id%12+1,value,open:id===current
  }));
}

function chartWindow(d,months,picked) {
  const first=months[0].id,last=months.at(-1).id;
  if(d.period==null || d.chartEnd==null)d.chartEnd=last;
  if(picked.id>d.chartEnd || picked.id<d.chartEnd-5){
    d.chartEnd=Math.min(last,Math.max(first+5,picked.id+2));
  }
  const window=[];
  for(let id=Math.max(first,d.chartEnd-5);id<=d.chartEnd;id++){
    window.push(months.find(entry=>entry.id===id)||{
      id,year:Math.floor(id/12),month:id%12+1,value:null,open:false
    });
  }
  return window;
}

function axisFormat(value, kind) {
  if (value === 0) return '0';
  if (value >= 1e8) return number.format(Math.round(value / 1e7) / 10) + '億';
  if (value >= 1e4) return number.format(Math.round(value / 1e3) / 10) + '万';
  return number.format(kind === 'visitors' ? Math.round(value) : value);
}

function plotChart(d, chart) {
  const kind = chart.dataset.chart;
  const months = chartSeries(d.snapshot,kind);
  const ids = months.map(e=>e.id).join(',');
  const select = chart.querySelector('select');
  if (select.dataset.months !== ids) {
    select.replaceChildren(...months.map(e => new Option(e.year+'年'+e.month+'月'+(e.open?'（当月）':''),String(e.id))));
    select.dataset.months = ids;
  }
  const picked = months.find(e => e.id === d.period) || months.at(-1);
  const data = chartWindow(d,months,picked), key=JSON.stringify(data);
  select.value = String(picked.id);
  const chosen = chart.querySelector('[data-period-value]');
  chosen.textContent = formatValue(picked.value,kind==='sales'?'money':'people');
  chart.querySelector('[data-period-caption]').textContent = !finite(picked.value)?'記録なし':picked.open?'当月の途中経過':'月末確定';
  const diff = kind==='sales' ? d.snapshot.finance.revenueChange : d.snapshot.visitors.monthChange;
  const record = kind==='sales' ? d.snapshot.finance.revenueNewRecord : d.snapshot.visitors.monthNewRecord;
  const comparison=chart.querySelector('[data-chart-comparison]');
  comparison.textContent=picked.open && record?'記録を更新':picked.open && finite(diff)?'前月の確定値比 '+changeText(diff,kind==='sales'?'money':'people'):'';
  comparison.classList.toggle('sd-record',picked.open && record);
  if (chart.dataset.series === key && chart.dataset.picked === String(picked.id)) return;
  chart.dataset.series = key;
  chart.dataset.picked = String(picked.id);
  const maximum = Math.max(1,...data.map(e=>finite(e.value)?e.value:0));
  // Use a real zero baseline and readable whole-unit ticks even for a single visitor.
  const power = Math.pow(10,Math.floor(Math.log10(maximum)));
  const cap = [1,2,4,5,8,10].map(n=>n*power).find(n=>n>=maximum) || maximum;
  const ticks = cap > 1 ? [cap,Math.round(cap/2),0] : [1,0];
  chart.querySelector('.sd-scale').innerHTML = ticks.map(v=>'<span style="top:'+(100-100*v/cap)+'%">'+axisFormat(v,kind)+'</span>').join('');
  const coords = data.map((e,i)=>({x:100*(i+.5)/data.length, y:finite(e.value)?100-100*e.value/cap:null, e}));
  const grid = ticks.map(v=>'<i class="sd-gridline" style="top:'+(100-100*v/cap)+'%"></i>').join('');
  let drawing = '';
  if (kind === 'sales') {
    let line='',area='',run=[];
    const finish = () => {
      if (run.length>1) {
        const start=run[0], end=run[run.length-1];
        const points=run.map(p=>p.x+' '+p.y).join(' L ');
        line+=' M '+points;
        area+=' M '+start.x+' 100 L '+points+' L '+end.x+' 100 Z';
      }
      run=[];
    };
    for (const point of coords) {
      if (point.y===null) finish();
      else run.push(point);
    }
    finish();
    drawing='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'
      +'<path class="sd-area" d="'+area+'"/><path class="sd-line" vector-effect="non-scaling-stroke" d="'+line+'"/></svg>';
  }
  const marks=coords.map(({x,y,e})=>{
    if(y===null)return '';
    if(kind==='sales'){
      return '<i class="sd-dot'+(e.open?' pending':'')+(e.id===picked.id?' chosen':'')+'" style="left:'+x+'%;top:'+y+'%"></i>';
    }
    return '<i class="sd-bar'+(e.open?' pending':'')+(e.id===picked.id?' chosen':'')+'" style="left:'+x+'%;height:'+(100-y)+'%;width:'+Math.min(24,54/data.length)+'%"></i>';
  }).join('');
  const idsWithRecord=new Set(months.map(e=>e.id));
  const hit=coords.filter(({e})=>idsWithRecord.has(e.id)).map(({e,x})=>'<span class="sd-hit" aria-hidden="true" data-period="'+e.id
    +'" style="left:'+(x-50/data.length)+'%;width:'+(100/data.length)+'%"></span>').join('');
  chart.querySelector('.sd-chart-field').innerHTML=grid+drawing+marks+hit;
  chart.querySelector('.sd-month-labels').innerHTML=coords.map(({e,x})=>'<span class="'+(e.id===picked.id?'chosen':'')+'" style="left:'+x+'%">'+e.month+'月</span>').join('');
}

function fillDashboard(d, animate) {
  const {finance,visitors,rating,exhibits,date} = d.snapshot;
  const values = {...finance,...visitors,...rating,...exhibits};
  const notes = {
    cashChange:finite(finance.cashChange)?'月初比 '+changeText(finance.cashChange,'money'):'月初残高の記録待ち',
    admissions:finite(visitors.today)?'今日の来館 '+formatValue(visitors.today,'people'):'今日の来館者は未集計',
    profitBasis:'未払固定費を控除',
    reviews:rating.reviews>0?(rating.reviewsExact===false?'記録分 ':'今月 ')+formatValue(rating.reviews,'reviews')+'の回答':'来館者の回答待ち',
    dayChange:finite(visitors.dayChange)?'前日比 '+changeText(visitors.dayChange,'people'):'前日の記録待ち',
    monthChange:finite(visitors.monthChange)?'前月比 '+changeText(visitors.monthChange,'people'):'前月の記録待ち',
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
  const reviewLabel=d.body.querySelector('[data-review-label]');
  if(reviewLabel)reviewLabel.textContent=rating.reviewsExact===false?'記録開始後の回答数':'今月の回答数';
  for(const node of d.body.querySelectorAll('[data-note]')) {
    const key=node.dataset.note;
    if(node.textContent!==notes[key])node.textContent=notes[key] || '';
    node.classList.toggle('sd-record',(key==='dayRecord'&&visitors.todayRecord)||(key==='monthRecord'&&visitors.monthNewRecord));
    const delta=key==='cashChange'||key==='profitChange'?finance[key]:['dayChange','monthChange'].includes(key)?visitors[key]:null;
    node.classList.toggle('sd-up',finite(delta)&&delta>0);
    node.classList.toggle('sd-down',finite(delta)&&delta<0);
  }
  for(const node of d.body.querySelectorAll('[data-meter]')) {
    const key=node.dataset.meter, value=values[key];
    const width=finite(value)?Math.min(100,Math.max(0,['adultDemand','childDemand'].includes(key)?value*100:value)):0;
    node.style.width=width+'%';
    node.parentElement.classList.toggle('unmeasured',!finite(value));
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
  if(chart)plotChart(d, chart);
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
  d.tab=tab; d.period=null; d.chartEnd=null; host.dataset.activeTab=tab;
  for(const btn of host.querySelectorAll('[data-status-tab]')) {
    const selected=btn.dataset.statusTab===tab;
    btn.setAttribute('aria-selected',String(selected));
    btn.tabIndex=selected?0:-1;
  }
  d.body.setAttribute('aria-labelledby',host.id+'-tab-'+tab);
  d.body.innerHTML=tabMarkup(tab);
  d.body.scrollTop=0;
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
    +'<nav class="sd-tabs" role="tablist" aria-label="経営ステータス">'+tabButtons+'</nav>'
    +'<div class="sd-tab-body" role="tabpanel" id="'+host.id+'-tab-content"></div>';
  const d={host,snapshot,events,values:new Map(),frame:0,tab:null,period:null,
    date:host.querySelector('time'),body:host.querySelector('.sd-tab-body'),motion:matchMedia('(prefers-reduced-motion: reduce)')};
  dashboards.set(host,d);
  host.addEventListener('click',event=>{
    const tabButton=event.target.closest('[data-status-tab]');
    if(tabButton){setStatusDashboardTab(host,tabButton.dataset.statusTab);return;}
    const target=event.target.closest('[data-period]');
    if(target){d.period=Number(target.dataset.period);plotChart(d,d.body.querySelector('[data-chart]'));}
  },{signal:events.signal});
  host.addEventListener('change',event=>{
    if(event.target.hasAttribute('data-period-select')){
      d.period=Number(event.target.value);plotChart(d,d.body.querySelector('[data-chart]'));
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
