import { PUBLICITY_PLANS, publicityInterval, rankPerk } from './publicity.js';
import { publicityArt } from './publicity-art.js';
import { dateParts } from './simulation.js';

const money=n=>'¥'+n.toLocaleString('ja-JP');
const digits=n=>String(n).padStart(2,'0');
function deadline(minute) {
  const d=dateParts(minute);
  return d.month+'月'+d.day+'日 '+digits(d.hour)+':'+digits(d.minute);
}

// Mount once so the live game clock never replaces a button under a finger.
export function publicityMarkup() {
  const offers=Object.entries(PUBLICITY_PLANS).map(([id,p])=>
    '<button type="button" data-publicity-plan="'+id+'">'+publicityArt(id)
    +'<span><strong>'+p.name+'</strong><small data-price></small></span></button>'
  ).join('');
  return '<div class="ad-board"><section class="ad-options">'
    +'<button type="button" class="ad-rank" data-rank-goals><span><b data-grade></b><i data-grade-name></i></span>'
    +'<span class="ad-gauge"><i></i></span><span data-next-perk></span></button>'
    +'<div class="ad-plans">'+offers+'</div></section>'
    +'<section class="ad-quote"><h3><span data-ad-name></span><em data-ad-span></em></h3>'
    +'<dl><div><dt>入館抽選の間隔</dt><dd data-interval></dd></div>'
    +'<div><dt data-payout></dt><dd data-balance></dd></div></dl>'
    +'<p data-ad-notice></p><button class="ad-order" type="button" data-action="start-publicity"></button>'
    +'<p class="ad-history" data-ad-history hidden></p></section></div>';
}

function write(el,value){
  if(el.textContent!==value)el.textContent=value;
}

export function fillPublicity(d) {
  const {publicity:p,growth,rating}=d.snapshot;
  if(!p || !growth)return;
  const {rank}=growth, active=p.active?p.last:null;
  const selected=p.offers.find(o=>o.id===(active?.plan || d.campaign)) ?? p.offers[0];
  const node=key=>d.body.querySelector(key);
  const next=rank.nextLevel, completed=rank.conditions.filter(c=>c.met).length;
  write(node('[data-grade]'),'★'.repeat(rank.level)+'☆'.repeat(5-rank.level));
  write(node('[data-grade-name]'),rank.name);
  write(node('[data-next-perk]'),next
    ?'★'+next+'で'+rankPerk(next)+'　'+completed+'/'+rank.conditions.length+' 条件 ›'
    :'最高ランク · '+rankPerk(5)+' ›');
  node('.ad-gauge i').style.width=100*rank.progress+'%';
  node('[data-rank-goals]').setAttribute('aria-label','現在★'+rank.level+' '+rank.name+'。昇格条件と達成状況を見る');
  for(const offer of p.offers){
    const b=node('[data-publicity-plan="'+offer.id+'"]');
    b.setAttribute('aria-pressed',String(offer.id===selected.id));
    b.disabled=!!active;
    b.classList.toggle('ad-locked',offer.locked);
    const label=offer.locked?'★'+offer.level+'で解禁':money(offer.price)+' / '+offer.days+'日';
    write(b.querySelector('[data-price]'),label);
  }
  const interval=rating.regularInterval;
  const after=publicityInterval(interval,1+selected.boost/100);
  write(node('[data-ad-name]'),selected.name+(active?'　宣伝中':''));
  write(node('[data-ad-span]'),selected.days+'日間 · 頻度＋'+selected.boost+'％');
  write(node('[data-interval]'),interval+'分 → '+after+'分');
  write(node('[data-payout]'),active?'期間中の総入館者':'支払後の資金');
  write(node('[data-balance]'),active?active.guests.toLocaleString('ja-JP')+'人':money(p.cash-selected.price));
  const note=node('[data-ad-notice]'), order=node('.ad-order');
  const until=deadline(active?.until ?? p.minute+selected.days*1440);
  write(note,active?'入館数には通常の来館者も含むよ。'
    :selected.locked?'ランクをタップすると、次の昇格条件を確認できるよ。'
    :'混雑や入館料によって、実際の来館数は変わるよ。');
  order.disabled=!!selected.error;
  order.dataset.plan=selected.id;
  order.dataset.price=String(selected.price);
  order.classList.toggle('ad-live',!!active);
  write(order,active?until+' まで · 支払済 '+money(active.paid)
    :selected.locked?selected.error+' · '+money(selected.price)
    :selected.error || money(selected.price)+'で宣伝する');
  const history=node('[data-ad-history]');
  history.hidden=!p.last || !!active;
  if(!history.hidden)write(history,'前回の'+PUBLICITY_PLANS[p.last.plan].name+'期間中の総入館者　'+p.last.guests+'人');
}
