import { dateParts } from './simulation.js';
import { LEAGUE_RULES } from './venue-ranking.js';

const views=new WeakMap();
function dayText(day){
  const d=dateParts(day*1440);
  return d.year+'年'+d.month+'月'+d.day+'日';
}
function comparison(view){
  const self=view.ranking.rows.find(r=>r.id==='player');
  const rival=view.ranking.rows.find(r=>r.id===view.select.value);
  if(!self||!rival)return;
  view.caption.textContent=rival.description;
  view.self.textContent=view.name;
  view.rival.textContent=rival.name;
  for(const key of ['popularity','awareness','score']){
    const cells=view.table.querySelectorAll('[data-value="'+key+'"]');
    const print=value=>key==='score'?value.toFixed(1):String(value);
    cells[0].textContent=print(self[key]);cells[1].textContent=print(rival[key]);
  }
}
export function mountVenueRanking(host,snapshot,preferredRivalId){
  unmountVenueRanking(host);
  host.innerHTML='<section class="league-card"><h3>全国人気ランキング</h3><div class="league-hero"><strong data-place></strong><span data-move></span></div><div class="league-best"></div><p class="league-period"></p><p class="league-rules">ゲーム内の水族館を7日ごとに集計。人気度'+Math.round(LEAGUE_RULES.popularityWeight*100)+'％と知名度'+Math.round(LEAGUE_RULES.awarenessWeight*100)+'％で順位を決めるよ。</p></section>'
    +'<section class="league-card league-comparison"><label>ライバル館と比較 <select aria-label="比較するライバル館"></select></label><p class="league-caption"></p>'
    +'<table><thead><tr><th scope="col">集計日の指標</th><th scope="col" data-player></th><th scope="col" data-rival></th></tr></thead><tbody>'
    +[['popularity','人気度'],['awareness','知名度'],['score','順位ポイント']].map(([k,label])=>'<tr><th scope="row">'+label+'</th><td data-value="'+k+'"></td><td data-value="'+k+'"></td></tr>').join('')
    +'</tbody></table></section>';
  const q=s=>host.querySelector(s), events=new AbortController();
  const view={events,preferredRivalId,place:q('[data-place]'),move:q('[data-move]'),best:q('.league-best'),period:q('.league-period'),
    panel:q('.league-comparison'),select:q('select'),table:q('table'),caption:q('.league-caption'),self:q('[data-player]'),rival:q('[data-rival]')};
  views.set(host,view);
  view.select.addEventListener('change',()=>comparison(view),{signal:events.signal});
  updateVenueRanking(host,snapshot);
}
export function updateVenueRanking(host,snapshot){
  const view=views.get(host),r=snapshot?.ranking;
  if(!view||!r||view.ranking?.day===r.day && view.name===snapshot.name)return;
  view.ranking=r;view.name=snapshot.name;
  view.panel.hidden=r.place===null;
  view.place.textContent=r.place===null?'集計待ち':r.place+'位';
  view.move.textContent=r.change===null?(r.place===null?'':'初登場'):r.change===0?'前回と同順位':(r.change>0?'↑ ':'↓ ')+Math.abs(r.change)+'位';
  view.move.dataset.sign=r.change>0?'up':r.change<0?'down':'';
  view.best.textContent=r.place===null?'参加館 '+r.size+'館':'記録上の最高 '+r.best+'位 ／ '+r.size+'館';
  view.period.textContent=r.day===null?'開館後、最初の日次評価で全国順位を集計するよ。':dayText(r.day)+' 締め　次回 '+dayText(r.nextDay);
  if(r.place===null)return;
  const selected=view.select.value || view.preferredRivalId;
  const rivals=r.rows.filter(row=>row.id!=='player');
  const nearest=rivals.filter(row=>row.place<=r.place).at(-1)||rivals[0];
  view.select.replaceChildren(...rivals.map(row=>new Option(row.place+'位　'+row.name,row.id)));
  view.select.value=rivals.some(row=>row.id===selected)?selected:nearest.id;
  comparison(view);
}
export function unmountVenueRanking(host){
  views.get(host)?.events.abort();views.delete(host);
}
