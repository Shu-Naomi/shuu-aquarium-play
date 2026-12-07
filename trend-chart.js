// Selection belongs to the dashboard, so a redraw or a visit to another tab preserves it.
const charts = new WeakMap();
const modes = {daily:'日別', monthly:'月別確定', forecast:'月末予測'};
const numbers = new Intl.NumberFormat('ja-JP');
const finite = Number.isFinite;
const kindName = kind => kind === 'sales' ? '売上' : '来館者数';
const amount = (value, kind) => !finite(value) ? '—' :
  kind === 'sales' ? '¥'+numbers.format(value) : numbers.format(value)+'人';

export function trendChartMarkup(kind) {
  const buttons = Object.entries(modes).map(([key,label]) =>
    '<button type="button" data-trend-mode="'+key+'" aria-pressed="false">'+label+'</button>').join('');
  return '<figure class="sd-chart trend-chart" data-chart="'+kind+'">'
    +'<div class="sd-chart-head"><h3>'+kindName(kind)+'の推移</h3><div class="trend-modes" role="group" aria-label="'+kindName(kind)+'の集計期間">'+buttons+'</div></div>'
    +'<div class="trend-pick"><div class="sd-chart-readout"><b data-period-value></b><span data-period-caption></span></div><select data-period-select aria-label="表示する記録"></select></div>'
    +'<div class="sd-chart-data" data-observations><div class="sd-scale" aria-hidden="true"></div><div class="sd-chart-field" aria-hidden="true"></div>'
    +'<div class="sd-month-labels" aria-hidden="true"></div></div>'
    +'<div class="trend-projection" hidden><div class="trend-forecast-item"><span>当月実績</span><b></b><div class="trend-track"><i></i></div></div>'
    +'<div class="trend-forecast-item estimate"><span>月末予測</span><b></b><div class="trend-track"><i></i></div></div></div>'
    +'<p class="trend-empty" hidden></p><figcaption></figcaption></figure>';
}

function records(trends, kind, mode) {
  const daily = mode === 'daily';
  return (daily ? trends.daily : trends.monthly).map(entry => {
    const ym = entry.year+'年'+entry.month+'月';
    return {id:daily ? entry.day : entry.year*12+entry.month-1, value:entry[kind], open:daily && entry.open,
      shortLabel:daily ? entry.date+'日' : entry.month+'月', label:daily ? ym+entry.date+'日' : ym};
  });
}

function axisLabel(value) {
  if (value >= 1e8) return numbers.format(value / 1e8)+'億';
  if (value >= 1e4) return numbers.format(value / 1e4)+'万';
  return numbers.format(value);
}

function plot(chart, entries, picked, mode) {
  const kind = chart.dataset.chart;
  const length = mode === 'daily' ? 7 : 6;
  const first = entries[0].id, last = entries.at(-1).id;
  const start = Math.max(first,Math.min(last - length + 1, picked.id - Math.floor(length / 2)));
  const end = Math.min(last,start + length - 1);
  const byId = new Map(entries.map(e => [e.id,e]));
  const points = [];
  for (let id=start; id<=end; id++) {
    const entry = byId.get(id);
    points.push({id,entry,x:100*(id-start+0.5)/(end-start+1)});
  }
  const cacheKey = JSON.stringify([mode,picked.id,points.map(({id,entry})=>[id,entry?.value,entry?.open])]);
  if (chart.dataset.plot === cacheKey) return;
  chart.dataset.plot = cacheKey;
  const top = Math.max(1,...points.map(p=>p.entry?.value ?? 0));
  const power = 10 ** Math.floor(Math.log10(top));
  const cap = [1,2,4,5,8,10].map(n=>n*power).find(n=>n>=top) ?? top;
  const ticks = cap>1 ? [cap,Math.round(cap/2),0] : [1,0];
  const height = v => Math.max(0,100 - v*100/cap);
  chart.querySelector('.sd-scale').innerHTML = ticks.map(v=>'<span style="top:'+height(v)+'%">'+axisLabel(v)+'</span>').join('');
  let content = ticks.map(v=>'<i class="sd-gridline" style="top:'+height(v)+'%"></i>').join('');
  if (kind === 'sales') {
    let path = '', consecutive = false;
    for (const {entry,x} of points) {
      if (!finite(entry?.value)) { consecutive=false; continue; }
      path += (consecutive?' L ':' M ')+x+' '+height(entry.value);
      consecutive = true;
    }
    content += '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="sd-line" vector-effect="non-scaling-stroke" d="'+path+'"/></svg>';
  }
  const width = Math.min(19,55/points.length);
  for (const {id,x,entry} of points) {
    if (!entry) continue;
    if (finite(entry.value)) {
      const selected = (id===picked.id?' chosen':'')+(entry.open?' pending':'');
      const geometry = kind === 'sales' ? 'top:'+height(entry.value)+'%' : 'width:'+width+'%;height:'+(100-height(entry.value))+'%';
      content += '<i class="'+(kind==='sales'?'sd-dot':'sd-bar')+selected+'" style="left:'+x+'%;'+geometry+'"></i>';
    }
    content += '<span class="sd-hit" data-period="'+id+'" style="left:'+(x-50/points.length)+'%;width:'+(100/points.length)+'%"></span>';
  }
  chart.querySelector('.sd-chart-field').innerHTML = content;
  chart.querySelector('.sd-month-labels').innerHTML = points.map(({id,x,entry})=>
    '<span class="'+(id===picked.id?'chosen':'')+'" style="left:'+x+'%">'+(entry?.shortLabel ?? '·')+'</span>').join('');
}

function showHistory(chart, trends, state, mode) {
  const kind = chart.dataset.chart, list = records(trends,kind,mode);
  const saved = state[mode];
  const picked = saved == null ? list.at(-1) : list.find(e=>e.id>=saved) ?? list.at(-1);
  const select = chart.querySelector('[data-period-select]');
  const optionKey = mode+'|'+list.map(e=>e.id).join(',');
  if (select.dataset.options !== optionKey) {
    select.replaceChildren(...list.map(e=>new Option(e.label,String(e.id))));
    select.dataset.options = optionKey;
  }
  select.hidden = !picked;
  chart.querySelector('.trend-projection').hidden = true;
  chart.querySelector('[data-observations]').hidden = !picked;
  const empty = chart.querySelector('.trend-empty');
  empty.hidden = !!picked;
  empty.textContent = '月末決算が終わると、ここに確定値が並ぶよ。';
  chart.querySelector('[data-period-value]').textContent = picked ? amount(picked.value,kind) : '—';
  chart.querySelector('[data-period-caption]').textContent = !picked || !finite(picked.value) ? '記録なし' :
    picked.open ? '本日途中' : mode==='daily' ? '日計確定' : '月末確定';
  const unit = kind==='sales' ? '円' : '人';
  chart.querySelector('figcaption').textContent = mode==='monthly' ? '月次決算（'+unit+'）' :
    (kind==='sales'?'入館料・店舗売上':'受付を通った人数')+'（'+unit+'） · 空欄は未記録';
  if (picked) {
    if (select.value !== String(picked.id)) select.value = String(picked.id);
    plot(chart,list,picked,mode);
  }
}

function showForecast(chart, trends, date) {
  const kind = chart.dataset.chart, f = trends.forecast[kind];
  chart.querySelector('[data-period-select]').hidden = true;
  chart.querySelector('[data-observations]').hidden = true;
  chart.querySelector('.trend-empty').hidden = true;
  chart.querySelector('.trend-projection').hidden = false;
  chart.querySelector('[data-period-value]').textContent = date.month+'月';
  chart.querySelector('[data-period-caption]').textContent = date.day+'日時点';
  const scale = Math.max(1,f.actual ?? 0,f.estimate ?? 0);
  const bars = chart.querySelectorAll('.trend-forecast-item');
  [f.actual,f.estimate].forEach((value,i)=>{
    bars[i].querySelector('b').textContent = amount(value,kind);
    const track = bars[i].querySelector('.trend-track');
    track.classList.toggle('unmeasured',!finite(value));
    track.firstElementChild.style.width = (finite(value)?100*value/scale:0)+'%';
  });
  const caption = chart.querySelector('figcaption');
  if (finite(f.estimate)) {
    const raw = Math.round(f.closedTotal / f.days * trends.monthDays);
    caption.textContent = '確定日計 '+amount(f.closedTotal,kind)+' ÷ '+f.days+'日 × '+trends.monthDays+'日'+(finite(f.actual) && raw<f.actual?'（当月実績を下限に表示）':'');
  } else if (f.days < trends.minForecastDays) {
    caption.textContent = '予測には確定した日計が'+trends.minForecastDays+'日分必要（現在'+f.days+'日分）。';
  } else {
    caption.textContent = '当月の累計が未記録のため、予測は翌月から集計。';
  }
}

function draw(chart, context) {
  const {snapshot,state} = context, mode = state.mode;
  chart.dataset.trendView = mode;
  for (const btn of chart.querySelectorAll('[data-trend-mode]')) {
    btn.setAttribute('aria-pressed',String(mode===btn.dataset.trendMode));
  }
  if (mode==='forecast') showForecast(chart,snapshot.trends,snapshot.date);
  else showHistory(chart,snapshot.trends,state,mode);
}

export function updateTrendChart(chart, snapshot, selection) {
  if (!chart || !snapshot?.trends) return;
  const kind = chart.dataset.chart;
  const state = selection[kind] ??= {mode:'daily'};
  if (!charts.has(chart)) {
    chart.addEventListener('click', event => {
      const button = event.target.closest('[data-trend-mode],[data-period]');
      if (!button) return;
      const current = charts.get(chart);
      if (button.hasAttribute('data-trend-mode')) current.state.mode = button.dataset.trendMode;
      else current.state[current.state.mode] = Number(button.dataset.period);
      draw(chart,current);
    });
    chart.addEventListener('change', event => {
      if (!event.target.hasAttribute('data-period-select')) return;
      const current = charts.get(chart);
      current.state[current.state.mode] = Number(event.target.value);
      draw(chart,current);
    });
  }
  const context = {snapshot,state};
  charts.set(chart,context);
  draw(chart,context);
}
