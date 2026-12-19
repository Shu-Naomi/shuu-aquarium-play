import { isCreator } from './modes.js';
import { kitchenKind, availableRecipes, kitchenMenu, kitchenCapacity, kitchenRequest, choiceName } from './kitchen.js';
import { menuIcon } from './kitchen-plates.js';
import { upgradeCost } from './model.js';
import { directorAudioSettings } from './director-audio.js';
import { shopBasketName } from './commerce.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const yen = n => '¥'+Math.round(n??0).toLocaleString('ja-JP');
export const rate = n => '×'+Number(n??1).toFixed(2);
export const pct = n => Number.isFinite(n)?Math.round(n)+'%':'—';
export const gradeNames={perfect:'PERFECT!',great:'GREAT!',success:'GOOD!',failure:'FAILED',skip:'SKIP',waste:'廃棄'};
export function button(act,label,{value='',order='',kind='',pressed,disabled=false}={}) {
  return `<button type="button" class="dw-btn ${kind}" data-duty="${esc(act)}" data-order="${esc(order)}" data-value="${esc(value)}"${pressed===undefined?'':` aria-pressed="${pressed}"`}${disabled?' disabled':''}>${label}</button>`;
}
const detail=(label,text)=>`<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`;
const actions=(...buttons)=>'<div class="dw-modal-actions">'+buttons.join('')+'</div>';
const heading=(icon,title,body)=>`<div class="dw-modal-title"><span class="sprite ${icon}" aria-hidden="true"></span><h3>${esc(title)}</h3></div>${body}`;

function equipment(item){
  const c=kitchenCapacity(item);
  return '鍋 '+c.pots+'・パン '+c.pans+'・共用コンロ '+c.burners+'口・フライヤー '+c.stations.fryer+'・ドリンク '+c.stations.drink+'・料理台 '+c.prep+'・料理保管 '+c.stock+'皿・ドリンク保管 '+c.drinkStock+'杯・食材 '+c.pantry;
}

export function settingsPanel(item,guide=false,held=[],hands=true,quick=true,game) {
  const s=directorAudioSettings(),value=Math.round(s.volume*100);
  const sound=`<fieldset><legend>効果音</legend><div class="dw-sound">${button('sound',s.enabled?'音 ON':'音 OFF',{pressed:s.enabled})}<label>音量 <input type="range" min="0" max="100" step="5" data-duty-volume value="${value}"><output>${value}%</output></label>${button('preview','♪ 試聴',{disabled:!s.enabled||!value})}</div></fieldset>`;
  let kitchen='';
  if(item.type==='restaurant'){
    const enabled=kitchenMenu(item), rec=item.kitchenRecords??{};
    const cards=availableRecipes(item).map(r=>button('menu',`<img alt="" src="${menuIcon(r.id)}"><span>${esc(r.name)}<small>${enabled.includes(r.id)?'提供中':'休止中'} · 熟練 ${rec.mastery?.[r.id]??0}</small></span>`,{value:r.id,pressed:enabled.includes(r.id),kind:'dw-recipe'})).join('');
    const discard=['food','drink'].map(kind=>{
      const n=held.filter(d=>kitchenKind(d)===kind).length;
      return n?button('ask-clear',(kind==='drink'?'ドリンク '+n+'杯':'料理 '+n+'皿')+'を片付ける',{value:kind}):'';
    }).join(' ');
    const next=availableRecipes({...item,level:item.level+1}).filter(r=>r.level===item.level+1).map(r=>r.name);
    kitchen=`<fieldset><legend>厨房 Lv.${item.level} · 設定中は時間停止</legend>${button('guide','操作ガイド '+(guide?'ON':'OFF'),{pressed:guide})} <span>${equipment(item)}</span> ${discard} ${item.level<5?button('upgrade','設備強化 '+(isCreator(game)?'無料':yen(upgradeCost(item,game))),{kind:'dw-accent'}):''} ${next.length?'<small>次に解禁　'+esc(next.join('・'))+'</small>':''}</fieldset><fieldset class="dw-menus"><legend>提供メニュー</legend><div>${cards}</div></fieldset>`;
  }
  const checkout=item.type==='shop'?` ${button('quick','会計と同時にお渡し '+(quick?'ON':'OFF'),{pressed:quick})} <span>商品を1点ずつタップして、そろったらレジへ。上の注文票で切り替えても、トレイはお客さんごとに残るよ。OFFなら会計とお渡しは別々にタップ。</span>`:'';
  return heading('icon-facility','業務設定',`<div class="dw-settings-body">${kitchen?'':`<fieldset><legend>操作</legend>${button('hands','両手パネル '+(hands?'ON':'OFF'),{pressed:hands})} <span>左で選び、右で仕上げ。中央も直接タップできるよ。</span>${checkout}</fieldset>`}${sound}${kitchen}</div>`+actions(button('cancel','業務に戻る',{kind:'dw-accent'})));
}

export function confirmPanel(type,game,item,list,order,kind='all') {
  const trial=isCreator(game);
  let title,body,act,primary,disabled=false;
  if(type==='skip' && order){
    title=order.pair?'この1品を簡易処理する？':'この注文を簡易処理する？';
    const revenue=Math.round(order.price*.8);
    const name=item.type==='shop'?shopBasketName(order):order.name;
    body=`<p>${esc(name)} · 基準 ${yen(order.price)} × 0.80 ＝ <b>${yen(revenue)}</b>${trial?' · 模擬売上':order.cost?' · 原価 '+yen(order.cost):''}</p>`;
    act='skip';primary='この注文を処理';disabled=game.speed===0 || game.minute<order.eligibleAt;
    if(disabled)body+='<p>'+ (game.speed===0?'再開してから処理しよう。':'受付処理中だよ。')+'</p>';
  }else if(type==='clear'){
    const held=(game.directorShift?.held??[]).filter(d=>kind==='all'||kitchenKind(d)===kind);
    title=kind==='drink'?'注文待ちのドリンクを廃棄する？':'注文待ちの料理を廃棄する？';
    body='<p>'+held.map(d=>esc(d.name)+'（'+esc(choiceName(kitchenRequest(d)))+'）').join('・')+(trial?'': '　原価 '+yen(held.reduce((sum,d)=>sum+d.cost,0)))+'</p>';
    act='clear-held';primary='廃棄する';disabled=!held.length;
  }else if(type==='upgrade'){
    title='厨房設備を強化';
    body=trial?`<p>Lv.${item.level} → ${item.level+1}　無料で強化できるよ。強化した設備は試験営業の終了後も残るよ。</p>`:`<p>Lv.${item.level} → ${item.level+1}　強化費 ${yen(upgradeCost(item,game))}　現金 ${yen(game.cash)}</p>`;
    body+='<p>現在　'+equipment(item)+'</p><p>強化後　'+equipment({...item,level:item.level+1})+'</p><p>鍋とフライパンはコンロを共用。増えた食材枠は補充で使えるよ。</p>';
    act='buy-upgrade';primary=trial?'無料で強化する':'資金で強化する';disabled=!trial && game.cash<upgradeCost(item,game);
  }else{
    title='館長の業務を終了する？';
    const waste=[...list,...(game.directorShift?.held??[]),...(game.directorShift?.surplus??[])].filter(o=>o.kitchen).reduce((n,o)=>n+o.cost,0);
    const waiting=item.type==='restaurant'?'未提供 '+list.filter(o=>!o.makeAhead).length+'品。作り置きや調理中の料理は片付けるよ。':'未処理 '+list.length+'件。';
    body=`<p>${waiting}${item.type==='counter'?'お客さんはセルフ支払いに戻るよ。':'未提供の注文の売上は0円。'}${waste&&!trial?'調理に使った食材の原価 '+yen(waste)+' を精算するよ。':''}</p>`;
    act='finish';primary='業務を終了';
  }
  return heading('icon-facility',title,body+actions(button('cancel','業務に戻る'),button(act,primary,{order:order?.id??'',kind:'dw-accent',disabled})));
}

export function scorePanel(stats,kind,game) {
  const trial=isCreator(game);
  const badges=[stats.newBestSales?'売上新記録':'',stats.newBestCombo?'コンボ新記録':''].filter(Boolean);
  const header=badges.length?'<p class="dw-record"><b>最高記録更新！</b> '+badges.join('・')+'</p>':'';
  if(kind==='counter'){
    const moneyOrUnknown=amount=>Number.isFinite(amount)?yen(amount):'旧版集計なし';
    const count=value=>Number.isFinite(value)?value+'件':'—';
    const title=stats.endReason==='closed'?'閉館 · 受付の成績':stats.endReason==='last-admission'?'本日の受付終了':'受付の成績';
    const performance=detail('対応件数',count(stats.handled))+detail('成功件数',count(stats.passed))+
      detail('失敗件数',count(stats.failed))+detail('最終成功率（手動）',pct(stats.successRate))+
      detail('最高コンボ',stats.peakCombo??0)+detail('簡易対応',count(stats.skipped));
    const inputs=Number.isFinite(stats.attempts)&&Number.isFinite(stats.successes)?
      '<p class="dw-retries">操作の正確率 '+pct(stats.accuracy)+'　操作ミス '+(stats.attempts-stats.successes)+
        '回　やり直し成功 '+count(stats.recovered)+'</p>':'';
    const accounts=detail('今回の売上（基準入場料）',moneyOrUnknown(stats.baseSales))+
      detail('売上ボーナス',moneyOrUnknown(stats.salesBonus))+
      detail('値引額',Number.isFinite(stats.discount)&&stats.discount>0?'−'+yen(stats.discount):moneyOrUnknown(stats.discount));
    return heading('icon-coins',title,header+'<dl class="dw-score-grid">'+performance+'</dl>'+inputs+
      '<dl class="dw-score-grid dw-accounts">'+accounts+'</dl>'+
      '<p class="dw-final-sales">'+(trial?'試験営業の模擬売上':'最終獲得金額')+' <strong>'+yen(stats.revenue)+'</strong></p>'+
      actions(button('close-result','館内に戻る',{kind:'dw-accent'})));
  }
  return heading('icon-coins','館長の業務成績',header+
    `<p class="dw-final-sales">${trial?'試験営業の模擬売上':'今回の売上'} <strong>${yen(stats.revenue)}</strong></p><dl class="dw-score-grid">${detail('対応件数',stats.served+'件')}${detail('成功率',pct(stats.successRate))}${detail('操作の正確率',pct(stats.accuracy))}${detail('今回の最大コンボ',stats.peakCombo)}${detail('過去最高コンボ',stats.bestCombo)}${detail('過去最高売上',yen(stats.bestSales))}</dl>`+
    actions(button('close-result','館内に戻る',{kind:'dw-accent'})));
}
