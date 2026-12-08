import { commerceSettings, PRODUCTS } from './commerce.js';
import { upgrade, upgradeCost } from './model.js';
import { startDirectorShift, endDirectorShift, directorOrders, directorRestock, settleDirectorOrder, wasteDirectorOrder } from './director-service.js';
import { KITCHEN_RECIPES, availableRecipes, kitchenCapacity, kitchenMenu, setKitchenMenu, kitchenRequest, kitchenProgress, startKitchenDish, collectKitchenDish, plateKitchenDish, serveKitchenDish } from './kitchen.js';
import { kitchenIcon, kitchenSoundEnabled, toggleKitchenSound, playKitchenSound } from './kitchen-art.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const yen = amount => '¥' + Math.round(amount ?? 0).toLocaleString('ja-JP');
const venueNames = {restaurant:'レストラン厨房', shop:'売店レジ', counter:'入館受付'};
const gradeNames = {perfect:'パーフェクト',great:'大成功',success:'成功',failure:'失敗',skip:'簡易処理',waste:'廃棄'};
const phaseNames = {waiting:'未着手', heating:'調理中', turn:'ひと手間', ready:'取り出し時', finishing:'盛り付け', stock:'提供可能', burnt:'焦げ'};
const button = (action, label, {value='', order='', kind='', disabled=false, pressed} = {}) =>
  `<button type="button" class="dw-btn ${kind}" data-duty="${action}" data-value="${esc(value)}" data-order="${esc(order)}"${disabled?' disabled':''}${pressed==null?'':` aria-pressed="${pressed}"`}>${label}</button>`;
const art = (id, phase) => KITCHEN_RECIPES[id]
  ? `<img class="dw-food" alt="" draggable="false" src="${esc(kitchenIcon(id,phase))}">`
  : `<span class="dw-token ${id==='aquarium-plush'?'dw-plush':'dw-ticket'}" aria-hidden="true">${id==='aquarium-plush'?'<i class="sprite icon-whale"></i>':'券'}</span>`;
const tag = (order) => `お客 ${String(order.visitorId).replace(/^.*?([0-9]+)$/,'$1')}`;
const choice = (action, value, order, label, icon, sublabel='') => button(action,
  `${icon}<span><b>${esc(label)}</b>${sublabel?`<small>${esc(sublabel)}</small>`:''}</span>`,{value, order, kind:'dw-choice'});
const cardTitle = text => `<h3>${esc(text)}</h3>`;
const note = text => `<p class="dw-note">${esc(text)}</p>`;

// The order ID stays attached to every action while the simulation advances. A stale
// tap cannot silently switch its charge, ingredient, or delivery to a different guest.
export function mountDirector(host, game, item, api) {
  const isKitchen = item.type === 'restaurant';
  const isDesk = item.type === 'counter';
  const title = venueNames[item.type];
  let currentId = '', tab = 'work', prompt = null, notice = '', lastRender = -Infinity;
  let unavailable = '', destroyed = false;
  const shell = document.createElement('section');
  shell.className = 'dw-board';
  shell.setAttribute('aria-label', title);
  shell.innerHTML = `<header class="dw-header"><h2>${title}</h2><span class="dw-totals"></span><div class="dw-tools">${isKitchen?button('sound','調理音 OFF')+button('tab','厨房設定'):''}${button('exit','業務を終了')}</div></header>
    <div class="dw-queue" role="group" aria-label="来館者の注文"></div>
    <div class="dw-main"><section class="dw-work"></section><aside class="dw-side"></aside></div>
    <div class="dw-foot"><span class="dw-status" role="status" aria-live="polite"></span></div>`;
  host.replaceChildren(shell);
  const el = selector => shell.querySelector('.dw-'+selector);
  const queue = el('queue'), work = el('work'), side = el('side'), status = el('status');
  const slots = new Map();
  function write(node, html) {
    if (slots.get(node) === html) return;
    // Keep keyboard focus and scroll in the same control when a neighboring order changes.
    const focus = node.contains(document.activeElement) ? document.activeElement : null;
    const top = node.scrollTop;
    node.innerHTML = html;
    slots.set(node, html);
    node.scrollTop = top;
    if (focus?.dataset.duty) {
      [...node.querySelectorAll('button')].find(b => b.dataset.duty===focus.dataset.duty && b.dataset.value===focus.dataset.value && b.dataset.order===focus.dataset.order)?.focus({preventScroll:true});
    }
  }
  const ownShift = () => game.directorShift?.facilityId === item.id ? game.directorShift : null;
  const orders = () => ownShift() ? directorOrders(game) : [];
  const phase = o => kitchenProgress(game,o);
  function enter() {
    if (!ownShift()) {
      unavailable = startDirectorShift(game,item.id);
      if (!unavailable) api.changed();
    }
  }
  function exit(afterExit) {
    if (ownShift()) { endDirectorShift(game); api.changed(); }
    api.close();
    afterExit?.();
  }
  function requestExit(afterExit) {
    if (!ownShift() || !orders().length) { exit(afterExit); return; }
    prompt = {type:'exit',afterExit};
    notice = '';
    update(true);
  }
  function updateQueue(list) {
    write(queue, list.map(o =>
      `<button type="button" class="dw-order" data-duty="select" data-order="${esc(o.id)}">${art(o.recipeId,'stock')}<span><small>${esc(tag(o))} · <span data-time></span></small><b>${esc(o.name)}</b><small data-phase></small></span><i class="dw-patience" aria-hidden="true"></i></button>`
    ).join('') || `<p class="dw-no-orders">${ownShift()?'注文待ち':'業務案内'}</p>`);
    [...queue.querySelectorAll('.dw-order')].forEach((card,i) => {
      const o = list[i], left = Math.max(0,Math.ceil(o.expiresAt-game.minute));
      card.setAttribute('aria-pressed',String(o.id===currentId));
      card.querySelector('[data-time]').textContent=`残り${left}分`;
      const name = isKitchen ? phase(o).phase : 'waiting';
      const orderState=isKitchen?(name==='burnt'?phase(o).label:phaseNames[name]):'未対応';
      card.querySelector('[data-phase]').textContent=isKitchen ? orderState+' · '+kitchenRequest(o) : orderState;
      card.dataset.phase=name;
      card.style.setProperty('--patience',Math.min(100,100*left/Math.max(1,o.expiresAt-o.startedAt))+'%');
    });
  }
  function prepare(o) {
    const p = phase(o);
    // Keep every ingredient reachable as the menu grows. The ticket always has its
    // own ingredient and up to three neighboring alternatives on the preparation tray.
    const available = availableRecipes(item), start = Math.max(0,available.findIndex(r=>r.id===o.recipeId) - o.visitorId%4);
    const first = Math.min(start, Math.max(0,available.length-4));
    const tray = available.slice(first,first+4);
    const stages = {
      waiting: () => cardTitle('食材・器具を選ぶ') + `<div class="dw-choices">${tray.map(r=>choice('start',r.id,o.id,r.ingredient,art(r.id,'waiting'),r.stationName)).join('')}</div>`,
      finishing: () => cardTitle(p.label) + `<div class="dw-choices dw-toppings">${p.choices.map(f=>button('plate',esc(f),{value:f,order:o.id})).join('')}</div>`,
      stock: () => cardTitle('盛り付け完了') + note('注文を選び、提供台の料理をタップして渡そう。'),
      burnt: () => cardTitle(p.label) + note('廃棄すると食材1食分の原価を精算するよ。') + button('waste',`廃棄する　${yen(o.cost)}`,{order:o.id,kind:'dw-warn'})
    };
    if (stages[p.phase]) return stages[p.phase]();
    const canAct = p.phase==='ready' || p.phase==='turn';
    return `<div class="dw-stove">${art(o.recipeId,p.phase)}<div>${cardTitle(p.label)}<div class="dw-track" role="progressbar" aria-label="調理の進み具合" aria-valuemin="0" aria-valuemax="100"><i></i></div><small data-duty-count></small></div></div>`
      + button('collect',esc(canAct?p.label:'調理中'),{order:o.id,kind:'dw-primary',disabled:!canAct});
  }
  function service(o) {
    const choices = isDesk ? [['adult-ticket','大人券'],['child-ticket','子ども券']] : [['aquarium-plush','水族館のぬいぐるみ'],['bottled-tea','ボトルのお茶']];
    return cardTitle(isDesk?'券種を確認して発券':'注文の商品を確認して会計') + `<div class="dw-choices">${choices.map(([id,name])=>button('sell',esc(name),{order:o.id,value:id,kind:'dw-primary'})).join('')}</div>`;
  }
  function kitchenSettings() {
    const menu = kitchenMenu(item), capacity = kitchenCapacity(item), rec = item.kitchenRecords ?? {};
    const next = availableRecipes({...item,level:item.level+1}).filter(r=>r.level===item.level+1).map(r=>r.name);
    write(work,cardTitle('提供メニュー')+`<div class="dw-choices dw-menu">${availableRecipes(item).map(r=>button('menu',`${art(r.id,'stock')}<span><b>${esc(r.name)}</b><small>${menu.includes(r.id)?'提供中':'休止中'} · ${Math.floor(rec.mastery?.[r.id]??0)}回</small></span>`,{value:r.id,kind:'dw-choice',pressed:menu.includes(r.id)})).join('')}</div>`);
    write(side,cardTitle(`厨房設備 Lv.${item.level}`)
      +(item.level<5?button('upgrade',`強化　${yen(upgradeCost(item,game))}`,{kind:'dw-primary'}):note('最高レベル'))
      +(next.length?note('次に解禁　'+next.join('・')):'')
      +note(`グリル ${capacity.stations.grill}　フライヤー ${capacity.stations.fryer}　提供台 ${capacity.stock}枠`)
      +note(`提供 ${rec.served??0}食 · 最長 ${rec.bestCombo??0}コンボ · 最高売上 ${yen(rec.bestSale)}`));
  }
  function confirmation(list, o) {
    write(side,cardTitle('確認')+button('cancel','業務に戻る'));
    if (prompt.type==='exit') {
      const cost = isKitchen?list.filter(x=>phase(x).phase!=='waiting').reduce((sum,x)=>sum+x.cost,0):0;
      write(work,cardTitle('館長の業務を終了する？')+note(`未処理 ${list.length}件。`+(isDesk?'待っているお客さんはセルフ支払いに戻るよ。':`未提供の売上は0円。${isKitchen?'調理済み・調理中の食材原価 '+yen(cost)+' を精算するよ。':''}`))+button('finish','終了して館内へ',{kind:'dw-primary'}));
    } else if (prompt.type==='upgrade') {
      write(work,cardTitle(`厨房設備 Lv.${item.level} → ${item.level+1}`)+note(`強化費 ${yen(upgradeCost(item,game))}　手元資金 ${yen(game.cash)}`)+button('buy-upgrade','資金で強化する',{kind:'dw-primary',disabled:game.cash<upgradeCost(item,game)}));
    } else if (o) {
      const amount=isDesk?o.price:Math.round(o.price*.8);
      write(work,cardTitle('この注文をスキップする？')+note(`${tag(o)}　${o.name} · 売上 ${yen(amount)}（${isDesk?'通常の入場料':'基準の80%'}）${isDesk?'':' · 原価 '+yen(o.cost)}`)+button('skip','この注文を簡易処理',{order:o.id,kind:'dw-primary',disabled:game.minute<o.eligibleAt}));
    } else {
      prompt=null;
      notice='対象の注文は終了したよ。';
      update(true);
    }
  }
  function workStation(o,list) {
    if (!o) {
      write(work,cardTitle(isKitchen?'厨房で注文を待とう':isDesk?'受付で来館者を待とう':'売店で注文を待とう')+note(isDesk?'受付に着いたお客さんの券種を確認して発券しよう。':'お客さんがこの施設に来ると注文が入るよ。') + (game.speed===0?'<button type="button" class="dw-btn dw-primary" data-speed="1">時計を進める</button>':''));
    } else {
      write(work, isKitchen?prepare(o):service(o));
      if(isKitchen) {
        const gauge=work.querySelector('.dw-track');
        if(gauge){const p=phase(o),pc=Math.round(p.progress*100);gauge.setAttribute('aria-valuenow',String(pc));gauge.firstElementChild.style.width=pc+'%';work.querySelector('[data-duty-count]').textContent=`${Math.max(0,Math.ceil(p.remaining))}分`;}
      }
    }
    let shelf = '';
    if (isKitchen) {
      const settings=commerceSettings(item), cap=PRODUCTS.restaurant.capacity;
      const stock=list.filter(x=>phase(x).phase==='stock');
      shelf=cardTitle(`提供台 ${stock.length}/${kitchenCapacity(item).stock}`) + (stock.length? `<div class="dw-stock">${stock.map(d=>choice('serve',d.id,o?.id??'',d.name,art(d.recipeId,'stock'), tag(d)+'の伝票')).join('')}</div>`:(o?'':note('盛り付けた料理をここから提供')))
        + button('restock',`食材 ${settings.stock}/${cap} · 補充`,{disabled:settings.stock>=cap});
    } else if (!isDesk) {
      const settings=commerceSettings(item), cap=PRODUCTS.shop.capacity;
      shelf=cardTitle('商品棚')+note(`在庫 ${settings.stock} / ${cap}`)+button('restock','商品を補充',{disabled:settings.stock>=cap});
    } else {
      shelf=cardTitle('入場券')+note(`大人 ${yen(game.admission)}　子ども ${yen(game.childAdmission)}`);
    }
    if(o && !o.kitchen)shelf+=button('ask-skip',isDesk?'発券をスキップ':'簡易処理 80%',{order:o.id,kind:'dw-skip'});
    write(side,shelf);
  }
  function update(force=false) {
    if(destroyed)return;
    const now=performance.now();
    if(!force && now-lastRender<160)return;
    lastRender=now;
    const list=orders(),shift=ownShift();
    const order=list.find(o=>o.id===currentId) ?? list[0];
    currentId=order?.id??'';
    updateQueue(list);
    const settingsButton=shell.querySelector('[data-duty="tab"]');
    if(settingsButton) {
      settingsButton.textContent=tab==='settings'?'調理に戻る':'厨房設定';
      settingsButton.hidden=!shift;
      const soundButton=shell.querySelector('[data-duty="sound"]');
      soundButton.hidden=!shift || tab!=='settings' || !!prompt;
      if(!soundButton.hidden) {
        const soundOn=kitchenSoundEnabled();
        soundButton.textContent='調理音 '+(soundOn?'ON':'OFF');
        soundButton.setAttribute('aria-pressed',String(soundOn));
      }
    }
    const actionButton=shell.querySelector('[data-duty="exit"]');
    actionButton.textContent=shift?'業務を終了':'館内へ戻る';
    const records=item.kitchenRecords??{};
    el('totals').textContent=shift?`館長 · 売上 ${yen(shift.revenue)}${isKitchen?' · '+(records.combo??0)+'コンボ':''}`:'';
    shell.dataset.view=prompt?'confirm':tab;
    if(!shift){
      write(work,cardTitle(unavailable?'業務を開始できないよ':'業務終了')+note(unavailable || '閉館や施設の状態が変わると、館長の業務は終了するよ。')+button('retry','業務を開始する'));
      write(side,'');
    }else if(prompt){confirmation(list,list.find(x=>x.id===prompt.order));}
    else if(tab==='settings'){kitchenSettings();}
    else workStation(order,list);
    const result=shift?.lastResult;
    const resultText=result?`${result.name}　${gradeNames[result.grade]??''} ${Math.round(100*result.multiplier)}%　売上 ${yen(result.revenue)}${result.cost?' · 原価 '+yen(result.cost):''}`:'';
    const selectedText=order ? tag(order)+'　'+order.name+(isKitchen?' · '+kitchenRequest(order):'')+'　基準 '+yen(order.price):'';
    const text=notice||resultText||selectedText||(isKitchen?'注文を選んで調理。加熱中も別の注文に切り替えられるよ。':'注文カードを選んで対応しよう。');
    if(status.textContent!==text)status.textContent=text;
  }
  function changed(error, success, saveOnError=false) {
    notice=error||success||'';
    if(!error || saveOnError)api.changed();
    return !error;
  }
  function onClick(e) {
    const b=e.target.closest('[data-duty]');
    if(!b || !shell.contains(b) || b.disabled)return;
    const action=b.dataset.duty,v=b.dataset.value,id=b.dataset.order;
    const list=orders(),o=list.find(x=>x.id===id);
    if(id && !o){notice='この注文の受付は終了したよ。';update(true);return;}
    switch(action){
      case 'select': currentId=id;prompt=null;tab='work';notice='';break;
      case 'tab': tab=tab==='work'?'settings':'work';prompt=null;notice='';break;
      case 'sound': if(toggleKitchenSound())playKitchenSound('serve');break;
      case 'exit': requestExit();return;
      case 'finish': exit(prompt?.afterExit);return;
      case 'retry': enter();notice='';break;
      case 'cancel': prompt=null;break;
      case 'upgrade': prompt={type:'upgrade'};break;
      case 'buy-upgrade': changed(upgrade(game,item.id),'厨房設備を強化したよ。');prompt=null;break;
      case 'menu': changed(setKitchenMenu(item,v,!kitchenMenu(item).includes(v)),'次の注文から新しいメニューで受け付けるよ。');break;
      case 'ask-skip': prompt={type:'skip',order:id};notice='';break;
      case 'skip': changed(settleDirectorOrder(game,id,'skip'));prompt=null;break;
      case 'sell': changed(settleDirectorOrder(game,id,'manual',v));break;
      case 'restock': changed(directorRestock(game),isKitchen?'食材を補充したよ。':'商品棚に補充したよ。');break;
      case 'start': if(changed(startKitchenDish(game,item,o,v)))playKitchenSound('start',KITCHEN_RECIPES[o.recipeId].station);break;
      case 'collect': if(changed(collectKitchenDish(game,item,o)))playKitchenSound('collect',KITCHEN_RECIPES[o.recipeId].station);break;
      case 'plate': changed(plateKitchenDish(game,item,o,v),'',true);break;
      case 'waste': changed(wasteDirectorOrder(game,id),'料理を廃棄したよ。');break;
      case 'serve': {
        const dish=list.find(x=>x.id===v);
        const error=dish ? serveKitchenDish(game,item,dish,o,settleDirectorOrder) : 'この料理は提供台にないよ。';
        if(changed(error,'',true))playKitchenSound('serve',KITCHEN_RECIPES[dish.recipeId].station);
        break;
      }
    }
    update(true);
  }
  enter();
  update(true);
  shell.addEventListener('click',onClick);
  return {update,requestExit,destroy(){destroyed=true;shell.removeEventListener('click',onClick);shell.remove();}};
}
