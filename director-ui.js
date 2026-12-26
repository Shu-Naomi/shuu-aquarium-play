import { isCreator } from './modes.js';
import { mountHands, shopGoodNames } from './director-hands.js';
import { drawPlate } from './kitchen-plates.js';
import { foodPage, pantryFood } from './kitchen-food.js';
import { commerceSettings, storageCapacity, shopShelf, shopItems, shopTray, shopRemaining } from './commerce.js';
import { upgrade } from './model.js';
import { nextReceptionWaveMinute, directorIdleForward } from './simulation.js';
import { startDirectorShift, endDirectorShift, directorOrders, directorRestock, clearHeldPlates, kitchenRecipient, serveReadyDish, finishKitchenStep, settleDirectorOrder, wasteDirectorOrder, serviceDirectorOrder, directorSummary, directorOrderStage, receptionTarget, startMakeAhead } from './director-service.js';
import { kitchenKind, setKitchenBun, kitchenNumber, kitchenBlock, KITCHEN_RECIPES, ingredientOrder, kitchenSpace, kitchenMenu, setKitchenMenu, kitchenRequest, kitchenProgress, kitchenGuide, nextKitchenOrder, startKitchenDish, collectKitchenDish, kitchenJobs, kitchenCapacity, readyDishes, choiceName } from './kitchen.js';
import { paintDiningWindow, paintKitchenScene, KITCHEN_SIZE } from './kitchen-scene.js';
import { drawCounterScene, SHOP_SIZE, souvenir } from './counter-scene.js';
import { RECEPTION_SIZE, drawReceptionScene } from './reception-scene.js';
import { receptionGuestIcon } from './reception-guests.js';
import { directorGuestIcon } from './director-art.js';
import { directorAudioSettings, setDirectorAudioSettings, primeDirectorAudio, syncCookingAudio, playDirectorCue } from './director-audio.js';
import { esc, yen, pct, rate, gradeNames, button, settingsPanel, confirmPanel, scorePanel } from './director-ui-panels.js';

const titles={counter:'入館受付',shop:'ミュージアムショップ',restaurant:'レストラン厨房'};

const phases={waiting:'注文',heating:'調理中',turn:'返す',ready:'取り出す',finishing:'盛り付け',stock:'保管中',burnt:'廃棄'};
const dishNames={'aquarium-curry':'カレー',hamburger:'バーガー',fries:'ポテト','deep-blue-soda':'ソーダ',hotdog:'ドッグ',ramen:'ラーメン','paw-pancake':'パンケーキ'};
const shortPhase={waiting:'未',heating:'調理',turn:'返す',ready:'取る',finishing:'盛付',stock:'提供',burnt:'廃棄'};
const shortAction={'台待ち':'台待','混ぜる':'混ぜ','満タン':'満杯'};
function dishLabel(o,name,block){
  if(block&&name==='ready')return '台待ち';
  if(name==='turn'&&o.recipeId==='aquarium-curry')return '混ぜる';
  if(name==='ready'&&kitchenKind(o)==='drink')return '満タン';
  return name==='waiting'?'未着手':name==='finishing'?'仕上げ':phases[name];
}
function pairLine(o){
  return `<button type="button" class="dw-line" data-duty="select" data-order="${esc(o.id)}"><canvas width="96" height="72" aria-hidden="true"></canvas><span>${esc(dishNames[o.recipeId])}</span><span class="dw-flavor">${esc(choiceName(kitchenRequest(o)))}</span><strong></strong></button>`;
}
const stepNames={issue:'発券',pick:'商品選び',scan:'お会計',hand:'お渡し'};
function receptionWaitingText(game){
  const next=nextReceptionWaveMinute(game);
  if(next===null)return 'お客さんを待っているよ';
  if(next<=game.minute)return '入館口でご案内中';
  const minute=next%1440;
  return '次の入館予定 '+Math.floor(minute/60)+':'+String(minute%60).padStart(2,'0')+'頃';
}
const milestoneAt = combo=>[3,5,10].includes(combo) ? combo : 0;
const comboTier = combo=>combo>=10?10:combo>=5?5:combo>=3?3:0;
const sales=(k,v)=>`<div class="dw-stat"><dt>${k}</dt><dd data-stat="${v}">—</dd></div>`;
const identity = b=>[b?.dataset.duty,b?.dataset.order,b?.dataset.value].join('|');
function replaceControls(node,html) {
  if(node._dutyMarkup===html)return;
  const active=node.contains(document.activeElement)?identity(document.activeElement):null;
  const scroll=node.scrollTop;
  node.innerHTML=html;
  node._dutyMarkup=html;
  node.scrollTop=scroll;
  if(active)[...node.querySelectorAll('button')].find(b=>identity(b)===active)?.focus({preventScroll:true});
}
function setText(el,text) {
  if(el.textContent!==String(text))el.textContent=String(text);
}

// Check the finger's physical position, including when the browser adjusts a
// touch to a nearby button. A wrong ticket counts only inside its printed key.
export function receptionTapGuard(repeatDelay=360){
  const fingers=new Map();
  let last=null;
  const inside=(point,rect,margin=0)=>point.x>=rect.left+margin && point.x<=rect.right-margin &&
    point.y>=rect.top+margin && point.y<=rect.bottom-margin;
  return {
    press(target,orderStep,e){
      if(e.button===0 && target)fingers.set(e.pointerId,{target,orderStep,x:e.clientX,y:e.clientY});
      else fingers.delete(e.pointerId);
    },
    cancel(e){if(e)fingers.delete(e.pointerId);else fingers.clear();},
    accept(target,orderStep,e,wrongTicket,allowRepeat=false){

      // Keyboard and assistive technology activate the focused control directly.
      if(e.detail===0 && !e.pointerType)return true;
      const id=e.pointerId>0?e.pointerId:[...fingers.keys()].find(k=>fingers.get(k).target===target);
      const start=fingers.get(id);fingers.delete(id);
      if(!start || start.target!==target || start.orderStep!==orderStep)return false;
      const rect=target.getBoundingClientRect(),point={x:e.clientX,y:e.clientY};
      const safe=wrongTicket?Math.min(10,Math.min(rect.width,rect.height)*.2):0;
      if(!inside(start,rect,safe)||!inside(point,rect,safe)||Math.hypot(point.x-start.x,point.y-start.y)>16)return false;
      const time=e.timeStamp;
      if(!allowRepeat && last && time-last.time<repeatDelay && Math.hypot(point.x-last.x,point.y-last.y)<15)return false;
      last={...point,time};
      return true;
    }
  };
}

// UI paint order also determines which object receives a tap at an overlap.
export function syncWorkTargets(hits,buttons,regions,size,paused) {
  const key=r=>[r.action,r.order??'',r.value??''].join('|');
  const visible=new Set(regions.map(key));
  for(const [id,b] of buttons)if(!visible.has(id)){b.remove();buttons.delete(id);}
  for(const [index,r] of regions.entries()){
    const id=key(r);
    let b=buttons.get(id);
    if(!b){
      b=hits.ownerDocument.createElement('button');b.type='button';b.className='dw-hit';
      b.dataset.duty=r.action;b.dataset.value=r.value??'';b.dataset.order=r.order??'';
      buttons.set(id,b);
    }
    // Keep a pan or a finished dish above the wider station behind it. Reuse
    // the same buttons for unaffected orders, including a finger held on one.
    if(hits.children[index]!==b)hits.insertBefore(b,hits.children[index]??null);
    const rect=r.x+','+r.y+','+r.w+','+r.h;
    if(b._rect!==rect){
      b._rect=rect;b.style.left=100*r.x/size.width+'%';b.style.top=100*r.y/size.height+'%';
      b.style.width=100*r.w/size.width+'%';b.style.height=100*r.h/size.height+'%';
    }
    if(b.title!==r.label){b.title=r.label;b.setAttribute('aria-label',r.label);}
    b.disabled=Boolean(r.disabled||paused);
  }
}

function shopIcon(id){
  const picture=document.createElement('canvas');
  picture.width=48;picture.height=40;picture.setAttribute('aria-hidden','true');
  souvenir(picture.getContext('2d'),0,0,id,2);
  return picture;
}
const countGood=(goods,id)=>goods.filter(g=>g===id).length;
function setupShopSlip(card,o){
  const bubble=card.querySelector('.dw-bubble'),goods=shopItems(o);
  card.dataset.good=o.recipeId;
  if(goods.length===1){
    bubble.prepend(shopIcon(o.recipeId));
    return;
  }
  // One picture per unit, in ticket order. Keep the entire ticket selectable.
  bubble.classList.add('dw-basket');
  const strip=document.createElement('span');
  strip.className='dw-units';
  strip.setAttribute('aria-hidden','true');
  for(const id of goods){
    const unit=document.createElement('span');
    unit.className='dw-unit';
    unit.dataset.good=id;
    unit.append(shopIcon(id));
    strip.append(unit);
  }
  strip.append(document.createElement('strong'));
  bubble.querySelector('b').replaceWith(strip);
  bubble.querySelector('.dw-request').remove();
}
function updateShopSlip(bubble,o,left){
  const goods=shopItems(o),tray=shopTray(o),summary=[];
  // Match each picked unit once, even when the player starts with the last item.
  const picked=[...tray];
  for(const unit of bubble.querySelectorAll('.dw-unit')){
    const at=picked.indexOf(unit.dataset.good);
    if(at>=0)picked.splice(at,1);
    const filled=String(at>=0);
    if(unit.dataset.filled!==filled)unit.dataset.filled=filled;
  }
  setText(bubble.querySelector('.dw-units strong'),tray.length+'/'+goods.length);
  for(const id of new Set(goods)){
    summary.push(shopGoodNames[id]+countGood(goods,id)+'点のうち'+countGood(tray,id)+'点');
  }
  setText(bubble.querySelector('[data-phase]'),o.stage==='pick'?yen(o.price):stepNames[o.stage]);
  bubble.setAttribute('aria-label','お客さん'+o.visitorId+'を選ぶ。トレイ '+summary.join('、')+'。'+yen(o.price)+'、'+stepNames[o.stage]+'、残り'+left+'分');
}

// One register tap uses both normal service steps on one live
// ticket. Only the handoff settles the sale, preserving stock and grades.
export function checkoutShopOrder(state,order,value){
  const shift=state.directorShift;
  if(shift?.type!=='shop'||!shift.orders.includes(order))return 'この注文は終了しているよ。';
  const error=serviceDirectorOrder(state,order.id,'scan',value);
  return error||serviceDirectorOrder(state,order.id,'hand',String(order.visitorId));
}

export function mountDirector(host,game,item,api) {
  const kind=item.type,kitchen=kind==='restaurant',reception=kind==='counter',shop=kind==='shop';
  const salesLabel=isCreator(game)?'模擬売上':'売上';
  if(kitchen){foodPage('specials');foodPage('market');}
  const size=kitchen?KITCHEN_SIZE:reception?RECEPTION_SIZE:SHOP_SIZE;
  const shell=document.createElement('section');
  shell.className='dw-board'; shell.dataset.kind=kind; shell.setAttribute('aria-label',titles[kind]);
  shell.innerHTML=`
    ${kitchen?'<div class="dw-dining"><canvas width="520" height="51" aria-hidden="true"></canvas>':''}
    <div class="dw-queue" role="group" aria-label="お客さんと注文"></div>
    ${kitchen?'</div>':''}
    <div class="dw-play"><div class="dw-screen"><div class="dw-image"><canvas aria-hidden="true"></canvas><div class="dw-targets" role="group" aria-label="設備・食材と接客操作"></div></div>
    <div class="dw-feedback" aria-hidden="true" hidden></div></div>
    </div>
    <div class="dw-foot"><span class="dw-status" role="status" aria-live="polite"></span><div class="dw-utils"></div><button class="dw-audio-control" type="button" data-duty="audio-settings" aria-haspopup="dialog"></button>${button('exit','終了')}</div>
    <div class="dw-overlay" hidden><section class="dw-dialog" role="dialog" aria-label="業務メニュー"></section>
      <section class="dw-dialog dw-progress" role="dialog" aria-label="${titles[kind]}の成績" hidden>
        <h3>${titles[kind]}の成績${isCreator(game)?'（試験営業）':''}</h3>
        <dl class="dw-score-grid">${sales('対応件数','served')}${sales(reception?'操作の正確率':'成功率','accuracy')}${sales('最高コンボ','bestCombo')}${sales('注文待ち','waiting')}${sales('直近の倍率','lastRate')}${sales('見込倍率','multiplier')}${kitchen?sales('直前のお届け','slip'):''}</dl>
        <div class="dw-modal-actions">${button('cancel','業務に戻る',{kind:'dw-accent'})}</div>
      </section></div>`;
  host.replaceChildren(shell);
  const el=s=>shell.querySelector(s),queue=el('.dw-queue'),image=el('.dw-image'),canvas=el('.dw-image canvas');
  const dining=el('.dw-dining canvas')?.getContext('2d');
  // Keep the fish in proportion when a tablet has room for a taller tank.
  const resizeTank=dining && new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect;
    if(width) dining.canvas.height=Math.max(42,Math.round(height*520/width));
  });
  if(resizeTank)resizeTank.observe(dining.canvas);
  const density=kitchen?2:1;
  canvas.width=size.width*density; canvas.height=size.height*density;
  image.style.setProperty('--scene-ratio',String(size.width/size.height));
  const g=canvas.getContext('2d');
  g.scale(density,density);
  g.imageSmoothingEnabled=false;
  const hits=el('.dw-targets'),status=el('.dw-status'),feedback=el('.dw-feedback'),overlay=el('.dw-overlay'),dialog=el('.dw-dialog');
  // Share the existing clock bar, keeping the cooking surface free of overlays.
  const tally=document.createElement('button');
  {
    tally.type='button';tally.className='dw-tally';tally.setAttribute('aria-haspopup','dialog');
    tally.innerHTML='<i class="sprite icon-coins" aria-hidden="true"></i><span class="dw-sales-label">'+salesLabel+'</span><strong data-stat="revenue"></strong><span class="dw-chain"><b data-stat="combo"></b> COMBO</span><span aria-hidden="true">▾</span>';
    tally.addEventListener('click',openProgress);
    const hud=host.closest('#aquarium').querySelector('#hud');
    hud.insertBefore(tally,hud.querySelector('#notice-shortcut'));
  }
  const fields=[...shell.querySelectorAll('[data-stat]'),...tally.querySelectorAll('[data-stat]')];
  const metrics=Object.fromEntries(fields.map(n=>[n.dataset.stat,n]));
  let destroyed=false,currentId='',lastRefresh=-Infinity,sceneTime=0,lastSceneTime=performance.now();
  let modal=null,lastSummary=null,unavailable='',notice='',noticeUntil=0,animation=null,feedbackUntil=0;
  const guideKey='shuu-aquarium-game:kitchen-highlight';
  let showGuide=false;
  try { showGuide=localStorage.getItem(guideKey)==='on'; } catch {}
  let previousOrders=null,lastResultId='',exitFollowup=null,started=false;
  const anchors=new Map(),launches=new Map(),slotByJob=new WeakMap(),shelfSlots=new WeakMap();
  const cardsByOrder=new Map(), lineMoves=new Map(), hotSpots=new Map();
  const receptionEffects=[],tapGuard=kitchen?null:receptionTapGuard(shop?125:360);
  const quickKey='shuu-aquarium-game:shop-auto-hand';
  let quick=true,shopHint=null;
  try { quick=localStorage.getItem(quickKey)!=='off'; } catch {}
  const layoutKey='shuu-aquarium-game:director-hands';
  // Only the ticket desk and shop have an optional two-handed keypad.
  let hands=!kitchen;
  if(!kitchen)try { hands=localStorage.getItem(layoutKey)!=='off'; } catch {}
  const updateHands=kitchen?null:mountHands(shell,item,cardsByOrder,(b,e)=>{
    if(tapGuard && b._nextFor && (b.dataset.duty==='hand'||shop&&b.dataset.duty==='scan') && b.dataset.order===currentId){
      // The per-finger guard has already checked the original guest, edges and movement.
      tapGuard.press(b,binding(),{pointerId:e.pointerId,button:0,clientX:e.clientX,clientY:e.clientY});
    }
    click({target:b,clientX:e.clientX,clientY:e.clientY,pointerType:'touch',pointerId:e.pointerId,timeStamp:e.timeStamp,detail:1});
  });
  const previousBest=game.directorRecords?.[kind]?.bestCombo??0;
  let recordNotified=(game.directorShift?.peakCombo??0)>previousBest;
  const phase=o=>kitchenProgress(game,o);
  const owned=()=>game.directorShift?.facilityId===item.id;
  // The queue counts guests. Cooking and touch targets instead track individual
  // dishes, including prep jobs made while the restaurant is empty.
  function listOrders(){
    if(!owned())return [];
    const list=directorOrders(game);
    return kitchen&&owned()?kitchenJobs(game.directorShift):list;
  }
  const visitor=o=>game.visitors.find(v=>v.id===o?.visitorId);
  const activeOrder=list=>list.find(o=>o.id===currentId)??(kitchen?nextKitchenOrder(game,list):list[0]);
  const stage=o=>directorOrderStage(o,kind);
  function message(text,seconds=3) {notice=text;noticeUntil=performance.now()+seconds*1000;}
  function openProgress(){
    if(destroyed || modal || !owned())return;
    modal={type:'progress'};update(true);
    el('.dw-progress button').focus({preventScroll:true});
  }
  function enter(){
    unavailable=owned()?'':startDirectorShift(game,item.id);
    started=owned();
    if(started){api.changed();lastSummary=directorSummary(game,item);lastResultId=game.directorShift.lastResult?.orderId??'';}
  }
  function close(after) {api.close();after?.();}
  function exit(after) {
    const hadWork=game.directorShift?.served || game.directorShift?.held?.length || listOrders().some(o=>o.kitchen);
    endDirectorShift(game);api.changed();
    lastSummary=directorSummary(game,item)??lastSummary;
    if(after || !(hadWork || lastSummary?.attempts || lastSummary?.served)){close(after);return;}
    modal={type:'result'};exitFollowup=after;update(true);
  }
  function requestExit(after){
    if(!owned() || modal?.type==='result'){close(after??exitFollowup);return;}
    if(!listOrders().length && !game.directorShift?.held?.length && !game.directorShift?.surplus?.length){exit(after);return;}
    modal={type:'exit',after};update(true);
  }
  function activate(id) {
    currentId=id;modal=null;
  }
  function animate(action,order,value,person,success=true) {
    const origin=anchors.get(order?.id);
    animation={action,origin,orderId:order?.id,recipeId:order?.recipeId,visitorId:person?.id,visitor:person,value,success,startedAt:sceneTime};
  }
  function burst(text,sub,good=true,coins=false,milestone=0,record=false,grade='',bonus='') {
    const count=coins?({3:5,5:8,10:12}[milestone]??3):0;
    let particles='';
    for(let i=0;i<count;i++){
      const angle=(i+.5)*Math.PI/count;
      const dx=Math.round(Math.cos(angle)*(milestone?82:45));
      const dy=-Math.round(Math.sin(angle)*(milestone?35:19));
      particles+=`<i style="--fly-x:${dx}px;--fly-y:${dy}px;--delay:${(i%3)*36}ms"></i>`;
    }
    feedback.innerHTML=(milestone?`<span class="dw-grade">${esc(grade)}${bonus?' · 売上ボーナス '+esc(bonus):''}</span>`:'')+
      `<b>${esc(text)}</b><small>${esc(sub)}</small>`+
      (record?'<em>最高記録更新！</em>':'')+particles;
    feedback.dataset.good=String(good);feedback.dataset.milestone=String(milestone);feedback.hidden=false;
    feedback.classList.remove('dw-pop');void feedback.offsetWidth;feedback.classList.add('dw-pop');
    feedbackUntil=performance.now()+(milestone?1350:1000);
  }
  function receipt(result,order,person) {
    let label=gradeNames[result.grade]??result.grade;
    if(reception && order?.mistakes){
      if(result.grade==='success')label='やり直し成功！';
      if(result.grade==='failure')label=result.revenue<order.price?'ミスで減額':'受付ミス';
    }
    const combo=result.combo??game.directorShift?.combo??0;
    const milestone=result.mode==='manual'?milestoneAt(combo):0;
    const record=result.mode==='manual' && !recordNotified && previousBest>0 && combo>previousBest;
    if(record) recordNotified=true;
    const paid=result.revenue>0?'＋'+yen(result.revenue):yen(0);
    const sale=salesLabel+' '+rate(result.multiplier)+'　'+paid;
    const bonus=result.comboBonus>0?'コンボボーナス ＋'+yen(result.comboBonus):'';
    burst(milestone?combo+' COMBO!':label,sale,result.grade!=='failure'&&result.grade!=='waste',result.revenue>0,milestone,record,label,result.comboBonus>0?'＋'+yen(result.comboBonus):'');
    const adjustment=result.adjustment??(result.revenue-(result.base??order?.price??result.revenue));
    const breakdown=isCreator(game)?'':kind==='counter'?' · 入場料 '+yen(result.base??order?.price)+' · 業務調整 '+(adjustment>=0?'+':'−')+yen(Math.abs(adjustment)):' · 原価 '+yen(result.cost);
    message(label+'　'+sale+(bonus?' · '+bonus:'')+breakdown,kitchen || shop ? .85 : 3);
    if(result.mode==='manual'){
      if(kind==='counter')playDirectorCue('register');
      const cue=milestone?'combo'+milestone:result.grade==='perfect'?'perfect':result.grade==='failure'?'wrong':combo>1?'combo':'correct';
      playDirectorCue(cue);
      if(result.revenue>0)playDirectorCue('coins');
    }
    animate(result.mode==='waste'?'wrong':'hand',order,order?.recipeId,person,result.mode!=='waste');
  }
  function progress(o){return kitchen?phase(o).phase:stage(o);}
  function updateQueue(list,jobs) {
    const states=new Map(jobs.map(o=>[o.id,progress(o)]));
    if(previousOrders && game.speed>0){
      if(list.some(o=>!previousOrders.has(o.id)))playDirectorCue('arrival');
      if(kitchen && jobs.some(o=>['ready','turn'].includes(states.get(o.id)) && previousOrders.get(o.id)!==states.get(o.id)))playDirectorCue('ready');
    }
    const before=Array.from(queue.children,c=>c.querySelector('.dw-portrait')?.dataset.order);
    previousOrders=states;
    const key=list.map(o=>o.side?o.id+'+'+o.side.id:o.id).join('|');
    if(queue._orderKey!==key){
      queue._orderKey=key;
      queue.dataset.count=String(list.length);
      for(const [id,card] of cardsByOrder)if(!list.some(o=>o.id===id&&o.side?.id===card.dataset.side)){
        card.remove();cardsByOrder.delete(id);lineMoves.delete(id);
      }
      if(list.length)queue.querySelector('.dw-wait')?.remove();
      else if(!queue.firstElementChild)queue.innerHTML='<div class="dw-wait"><i class="sprite icon-people" aria-hidden="true"></i> お客さんを待っているよ</div>';
      list.forEach((o,index)=>{
        const from=before.indexOf(o.id);
        if(kitchen && from>index && !matchMedia('(prefers-reduced-motion: reduce)').matches){
          cardsByOrder.get(o.id)?.animate([{transform:'translateX(15%)'},{transform:'translateX(0)'}],{duration:130,easing:'ease-out'});
        }
        if(from!==index)lineMoves.set(o.id,{from,start:sceneTime});
        let card=cardsByOrder.get(o.id);
        if(!card){
          card=document.createElement('div');card.className='dw-guest';
          if(reception)card.dataset.fare=o.recipeId;
          card.innerHTML=`<button type="button" class="dw-portrait" data-duty="guest" data-order="${esc(o.id)}" aria-label="お客さん${o.visitorId}${kitchen?'を選ぶ':'を選ぶ・渡す'}"><img alt=""></button>
            <button type="button" class="dw-bubble" data-duty="select" data-order="${esc(o.id)}"><b>${esc(shop?shopGoodNames[o.recipeId]:o.name)}</b><span class="dw-request"></span><small><span data-time></span><span data-phase></span></small><i aria-hidden="true"></i></button>`;
          if(kitchen){
            card.dataset.place=String(kitchenNumber(list,o));
            card.querySelector('.dw-portrait').setAttribute('aria-label',card.dataset.place+'番・'+o.name+(o.side?'と'+o.side.name:'')+'のお客さんを選ぶ');
            const bubble=card.querySelector('.dw-bubble');
            if(o.side){
              card.dataset.side=o.side.id;
              bubble.outerHTML=`<div class="dw-bubble dw-pair" role="group" aria-label="${card.dataset.place}番・2品">${pairLine(o)}${pairLine(o.side)}<small><span data-time></span><span>2品</span></small><i aria-hidden="true"></i></div>`;
            }else {
              bubble.insertAdjacentHTML('afterbegin','<span class="dw-sample"><canvas width="96" height="72" aria-hidden="true"></canvas></span>');
            }
          }
          if(shop)setupShopSlip(card,o);
          cardsByOrder.set(o.id,card);
        }
        // Retain each guest's actual button when someone else joins or leaves.
        if(queue.children[index]!==card)queue.insertBefore(card,queue.children[index]??null);
      });
    }
    if(!list.length){
      const arriving=game.visitors.filter(v=>v.path?.length && (kind==='counter'
        ?v.phase==='reception' && v.receptionId===item.id
        :v.phase==='commerce' && v.targetId===item.id)).length;
      const wait=queue.querySelector('.dw-wait');
      const combo=game.directorShift?.combo??0;
      if(wait){
        const empty=shop?shopShelf(item).every(g=>!g.stock):kitchen&&!commerceSettings(item).stock;
        const text=empty?'在庫切れ · 補充してね':!modal&&directorIdleForward(game)?'次のお客さんまで早送り中':arriving?'こちらへ移動中 '+arriving+'人':reception?receptionWaitingText(game):'お客さんを待っているよ';
        const prep=kitchen&&!empty&&!jobs.length&&!game.directorShift?.held?.length?' · 食材をタップで作り置き':'';
        setText(wait.lastChild,' '+text+prep+(combo?' · '+combo+'コンボ継続中':''));
      }
    }
    const nextGuest=reception?list.find(o=>o.id!==currentId):null;
    list.forEach(o=>{
      const card=cardsByOrder.get(o.id),p=visitor(o),left=Math.max(0,Math.ceil(o.expiresAt-game.minute));
      if(!p || !card)return;
      const mood=animation?.visitorId===p.id&&!animation.success?'confused':left<12?'impatient':'normal';
      const img=card.querySelector('img'),src=!kitchen?receptionGuestIcon(p,mood):directorGuestIcon(p,mood);
      if(img.getAttribute('src')!==src)img.src=src;
      const bubble=card.querySelector('.dw-bubble'),parts=o.side?[o,o.side]:[o];
      const selected=parts.find(d=>d.id===currentId);
      const name=states.get((selected??o).id);
      if(kitchen && !card._plated){
        const fresh=foodPage('specials');
        bubble.querySelectorAll('canvas').forEach((picture,i)=>{
          const thumb=picture.getContext('2d');
          thumb.clearRect(0,0,96,72);
          drawPlate(thumb,parts[i],48,37,96);
        });
        card._plated=!!fresh;
      }
      card.dataset.current=String(!!selected);card.dataset.phase=name;
      if(o.side){
        bubble.querySelectorAll('.dw-line').forEach((line,i)=>{
          const d=parts[i],step=states.get(d.id),label=dishLabel(d,step,step==='ready'&&kitchenBlock(game,item,d));
          line.setAttribute('aria-pressed',String(d===selected));
          line.setAttribute('aria-label',card.dataset.place+'番・'+d.name+'・'+kitchenRequest(d)+'・'+label);
          line.dataset.step=step;
          setText(line.querySelector('strong'),shortAction[label]??shortPhase[step]);
        });
      }else if(shop && bubble.classList.contains('dw-basket')){
        bubble.setAttribute('aria-pressed',String(!!selected));
        updateShopSlip(bubble,o,left);
      }else{
        bubble.setAttribute('aria-pressed',String(!!selected));
        const guestLabel=(o===nextGuest?'次は ':'')+'お客 '+o.visitorId;
        setText(card.querySelector('.dw-request'),kitchen?kitchenRequest(o):shop?yen(o.price):guestLabel);
        setText(card.querySelector('[data-phase]'),kitchen?dishLabel(o,name,name==='ready'&&kitchenBlock(game,item,o)):stepNames[name]??'注文');
      }
      setText(card.querySelector('[data-time]'),(o.pair&&!o.side?'残り1品 · ':kitchen?'期限 ':'残り')+left+'分');
      const urgent=kitchen&&parts.some(d=>['ready','turn'].includes(states.get(d.id))&&phase(d).remaining<=4);
      const near=kitchen&&parts.some(d=>states.get(d.id)==='heating'&&phase(d).remaining<=2);
      if(near && card.dataset.near==='false' && game.speed>0 && !modal)playDirectorCue('almost');
      card.dataset.near=String(near);
      if(urgent && card.dataset.urgent==='false' && game.speed>0 && !modal)playDirectorCue('urgent');
      card.dataset.urgent=String(urgent);
      bubble.style.setProperty('--patience',Math.min(100,100*left/Math.max(1,o.expiresAt-o.startedAt))+'%');
    });
  }
  function paint(list,order,now,guide,block) {
    const dt=Math.max(0,Math.min(125,now-lastSceneTime));lastSceneTime=now;
    if(game.speed>0)sceneTime+=dt;
    if(dining)paintDiningWindow(dining,sceneTime);
    if(animation && sceneTime-animation.startedAt>850)animation=null;
    while(receptionEffects.length && sceneTime-receptionEffects[0].startedAt>1300)receptionEffects.shift();
    for(const [id,startedAt] of launches)if(sceneTime-startedAt>260)launches.delete(id);
    anchors.clear();
    const layout={anchors,state:game,game,item,facility:item,type:kind,orders:list,selectedOrder:order,selectedOrderId:order?.id,
      launches,slotByJob,shelfSlots,showGuide,quick,phaseFor:phase,
      records:item.kitchenRecords??{},effect:animation&&{...animation,type:({station:'start',work:'collect',hand:'serve'})[animation.action]??animation.action},now:sceneTime,lineMoves,receptionEffects,step:order&&!kitchen?stage(order):null,animation,receipt:game.directorShift?.lastResult};
    const regions=kitchen?paintKitchenScene(g,layout):reception?drawReceptionScene(g,layout):drawCounterScene(g,layout);
    syncWorkTargets(hits,hotSpots,regions??[],size,game.speed===0||!owned());
    const freeChoice=guide?.action==='plate'&&phase(block?.first??order).freeChoice;
    for(const b of hotSpots.values()){
      const {duty,value}=b.dataset;
      const focus=!!guide && (!kitchen||showGuide) && duty===guide.action && (freeChoice||value===String(guide.value))
        && (!['work','plate','ingredient'].includes(duty)||b.dataset.order===(guide.order??order.id));
      if(focus!==b.hasAttribute('data-focus'))b.toggleAttribute('data-focus',!!focus);
    }
  }
  function hint(o,guide) {
    if(game.speed===0)return '一時停止中。▶再開でお客さんと調理の時計が動くよ。';
    if(kitchen && game.directorShift && (!showGuide || (!o && game.directorShift.held?.length))){
      const shift=game.directorShift,c=kitchenCapacity(item);
      return '料理 '+readyDishes(shift,'food').length+'/'+c.stock+'皿　ドリンク '+readyDishes(shift,'drink').length+'/'+c.drinkStock+'杯';
    }
    if(shop){
      if(!o)return shopShelf(item).some(g=>!g.stock)?'「'+(hands?'全品補充':'補充')+'」で棚をいっぱいにしよう':'左の棚から注文の品を選んで、レジでお会計';
      if(stage(o)==='pick'){
        const pending=shopRemaining(o);
        if(shopItems(o).length>1)return 'あと '+[...new Set(pending)].map(id=>shopGoodNames[id]+'×'+countGood(pending,id)).join('・');
        return (hands?'左から':'棚から')+'「'+shopGoodNames[o.recipeId]+'」を選ぼう';
      }
      if(stage(o)==='scan')return (hands?'右のボタン':'レジ')+'をタップして'+(quick?'会計・お渡し':'お会計');
      return hands?'右の「お渡し」をタップ':'選んだお客さんに渡そう';
    }
    if(!o&&hands)return '左で発券、右でお渡し';
    if(!o)return kitchen?'注文前にも作れるよ。下の食材をタップ':'受付に着いたお客さんの注文に合わせて、発券機をタップ。';
    if(reception){
      const issue=stage(o)==='issue',fare=o.recipeId==='child-ticket'?'子ども券':'大人券';
      const action=issue?(hands?'左で':'発券機で')+fare+'を発券':(hands?'右で':'')+'お客 '+o.visitorId+' に渡そう';
      const target=receptionTarget(game,o);
      if(!target||o.mistakes)return action;
      if(target.run===1)return '券種が変わったよ！　'+action;
      const goal=target.left===null?action:(target.left===0?'今':target.left+'分以内に')+'渡せば '+target.grade.toUpperCase();
      return fare+' '+target.run+'人目　'+goal;
    }
    return guide?.text??'';
  }
  function update(force=false) {
    if(destroyed)return;
    const now=performance.now();if(!force && now-lastRefresh<75)return;lastRefresh=now;
    const list=listOrders(),active=owned(),o=activeOrder(list);
    if(o?.id!==currentId){noticeUntil=0;currentId=o?.id??'';}
    if(active)lastSummary=directorSummary(game,item,o);
    else if(started && (!modal || (reception && modal.type!=='result'))){
      lastSummary=directorSummary(game,item)??lastSummary;modal={type:'result'};
      if(reception)api.changed();
    }
    const summary=lastSummary??{}, result=game.directorShift?.lastResult;
    if(active && result && result.orderId!==lastResultId){lastResultId=result.orderId;receipt(result,null,null);}
    const block=kitchen&&active?kitchenBlock(game,item,o):null;
    const guests=kitchen?game.directorShift?.orders??[]:list;
    updateQueue(guests,list);
    setText(metrics.combo,summary.combo??0);setText(metrics.bestCombo,summary.bestCombo??0);setText(metrics.revenue,yen(summary.revenue));
    setText(metrics.lastRate,result?rate(result.multiplier):'—');
    setText(metrics.multiplier,o||kitchen?(Number.isFinite(summary.projectedMultiplier)?rate(summary.projectedMultiplier):'—'):rate(summary.multiplier??1));
    metrics.multiplier.title=o||kitchen?'選んだ注文の見込倍率':'直前の注文の売上倍率';
    setText(metrics.served,(summary.served??0)+'件');
    if(kitchen)setText(metrics.slip,result?.revenue?result.name+' '+yen(result.revenue):'—');
    metrics.combo.dataset.tier=String(comboTier(summary.combo??0));
    const sound=directorAudioSettings(),level=Math.round(sound.volume*100),audioButton=el('.dw-audio-control');
    setText(audioButton,'設定 ♪ '+(sound.enabled?level+'%':'OFF'));
    audioButton.setAttribute('aria-label',titles[kind]+'設定・効果音 '+(sound.enabled?'オン 音量'+level+'パーセント':'オフ')+'。音量・試聴を開く');
    audioButton.dataset.muted=String(!sound.enabled||!level);
    setText(metrics.accuracy,pct(reception?summary.accuracy:summary.successRate));setText(metrics.waiting,guests.length+'人');
    tally.disabled=!!modal || !active;
    tally.setAttribute('aria-label',titles[kind]+'の成績を開く　'+salesLabel+yen(summary.revenue)+'　'+(summary.combo??0)+'コンボ');
    el('[data-duty="exit"]').setAttribute('aria-label','業務を終了');
    const buttons=[];
    if(active&&!reception&&(!shop||!hands)){
      const shelf=kind==='shop'?shopShelf(item):[{stock:commerceSettings(item).stock,capacity:storageCapacity(item)}];
      const n=shelf.reduce((sum,g)=>sum+g.stock,0),cap=shelf.reduce((sum,g)=>sum+g.capacity,0);
      buttons.push(button('restock','補充 '+n+'/'+cap,{disabled:n>=cap||game.speed===0}));
    }
    if(active&&o&&!o.kitchen)buttons.push(button('ask-skip','スキップ 80%',{
      order:o.id,disabled:game.speed===0 || (kitchen && game.minute<o.eligibleAt)
    }));
    replaceControls(el('.dw-utils'),buttons.join(''));
    if(active&&modal?.type==='skip'&&!list.some(x=>x.id===modal.order)){modal=null;message('選んだ注文は終了したよ。');}
    if(!active&&modal?.type!=='result'&&started){modal={type:'result'};}
    if(modal || unavailable){
      overlay.hidden=false;
      const progress=modal?.type==='progress';
      el('.dw-progress').hidden=!progress;
      dialog.hidden=progress;
      let markup='';
      if(modal?.type==='result')markup=scorePanel(lastSummary??{},kind,game);
      else if(modal?.type==='settings')markup=settingsPanel(item,showGuide,game.directorShift?.held,hands,quick,game);
      else if(progress)markup='';
      else if(modal)markup=confirmPanel(modal.type,game,item,list,list.find(x=>x.id===modal.order),modal.kind);
      else markup='<h3>業務を開始できないよ</h3><p>'+esc(unavailable)+'</p>'+button('close-result','館内に戻る');
      if(!dialog.querySelector('[data-duty-volume]:active'))replaceControls(dialog,markup);
    }else overlay.hidden=true;
    if(!active || now>=feedbackUntil)feedback.hidden=true;
    const live=active && !modal && game.speed>0;
    el('.dw-play').inert=!!modal||!active;
    queue.inert=!!modal||!active;
    el('.dw-foot').inert=!!modal||!active;
    if(kitchen)syncCookingAudio(live?list.filter(t=>['heating','turn'].includes(phase(t).phase)).map(t=>KITCHEN_RECIPES[t.recipeId].station):[]);
    // Shelf help is explicit, temporary and tied to one guest. It never picks
    // a product, updates the score or transfers to the next order.
    if(shopHint && (o!==shopHint.order||stage(o)!=='pick'||sceneTime>=shopHint.until))shopHint=null;
    const guide=!o||!active||modal||(kitchen&&!showGuide)?null:kitchen?kitchenGuide(game,item,o,block):
      {action:stage(o)==='hand'?'hand':stage(o)==='scan'?'scan':shopHint?'pick':'',value:stage(o)==='hand'?o.visitorId:shopHint?shopRemaining(o)[0]:o.recipeId};
    shell.dataset.hands=hands?'on':'off';
    if(active && !modal){
      paint(list,o,now,guide,block);
      if(hands)updateHands(game,list,o,showGuide,quick,!!shopHint);
    }else lastSceneTime=now;
    setText(status,game.speed>0 && now<noticeUntil?notice:hint(o,guide));
    shell.dataset.paused=String(game.speed===0);shell.dataset.view=modal?.type??'work';
  }
  function perform(action,o,value,operation,cue) {
    if(game.speed===0){message('一時停止中だよ。');return false;}
    const person=visitor(o),shift=game.directorShift,prev=shift?.lastResult;
    const queueIndex=shift?.orders.indexOf(o)??0;
    const resultOfAction=operation();
    const error=resultOfAction?.error??resultOfAction;
    if(error){
      // Wrong choices can break a combo or mark this ticket. Save the penalty too.
      api.changed();message(error,kitchen?1.2:3);animate('wrong',o,value,person,false);
      burst('！',error,false);playDirectorCue('wrong');return false;
    }
    api.changed();noticeUntil=0;
    const result=shift?.lastResult;
    if(cue)playDirectorCue(cue);
    if(result && result!==prev){
      const recipient=resultOfAction?.recipient;
      const guest=recipient?visitor(recipient):person;
      lastResultId=result.orderId;
      receipt(result,recipient??o,guest);
      if(recipient){
        const [x,y]=anchors.get(o.id)??[227,42],box=canvas.getBoundingClientRect();
        playDirectorCue('serve');
        showDelivery(recipient,guest,box.left+x*box.width/size.width,box.top+y*box.height/size.height);
      }
    }
    else if(resultOfAction?.stored){
      const kind=kitchenKind(o),n=readyDishes(shift,kind).length,c=kitchenCapacity(item);
      animate(action,o,value,null);
      currentId=activeOrder(kitchenJobs(shift))?.id??'';
      message('作り置き '+n+'/'+(kind==='drink'?c.drinkStock+'杯':c.stock+'皿')+' ｜ '+dishNames[o.recipeId]+'・'+choiceName(kitchenRequest(o)),1.5);
    }
    else animate(action,resultOfAction?.order??o,value,person);
    if(animation)animation.queueIndex=queueIndex;
    if(reception && animation && (animation.action==='issue' || animation.action==='hand')){
      receptionEffects.push({...animation});
      if(receptionEffects.length>8)receptionEffects.shift();
    }
    return true;
  }
  let lastPlateTap=null,drag=null,ignoreClickUntil=0;
  function servePlate(key,button,event){
    const now=performance.now();
    if(game.speed===0 || modal || !owned() || !button.isConnected)return;
    if(lastPlateTap && now-lastPlateTap.at<330 &&
      Math.hypot(event.clientX-lastPlateTap.x,event.clientY-lastPlateTap.y)<20)return;
    const recipient=kitchenRecipient(game,key);
    if(!recipient){message('注文待ち ｜ この皿は提供台で保管するよ',1.8);return;}
    const person=visitor(recipient),from=button.getBoundingClientRect();
    if(!perform('hand',recipient,recipient.recipeId,()=>serveReadyDish(game,key),'serve'))return;
    lastPlateTap={at:now,x:event.clientX,y:event.clientY};
    showDelivery(recipient,person,from.left+from.width/2,from.top+from.height/2);
  }
  function showDelivery(recipient,person,startX,startY){
    const card=cardsByOrder.get(recipient.id)??[...cardsByOrder.values()].find(c=>c.dataset.side===recipient.id);
    const remaining=game.directorShift?.orders.find(t=>t.visitorId===recipient.visitorId);
    if(remaining){
      if(currentId===recipient.id)currentId=remaining.id;
      message('1品お届け！　'+remaining.slip+'番はあと1品',1.2);
    }
    const to=card?.getBoundingClientRect();
    if(!to || !card.animate || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const layer=shell.getBoundingClientRect();
    const flight=document.createElement('canvas');
    flight.width=256;flight.height=192;flight.className='dw-flight dw-dish';
    drawPlate(flight.getContext('2d'),recipient,128,96,250);
    const dx=to.left+to.width*.23-layer.left,dy=to.top+to.height*.5-layer.top;
    const sx=startX-layer.left,sy=startY-layer.top;
    shell.append(flight);
    const pos=(x,y,z)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+z+')'});
    flight.animate([pos(sx,sy,.65),{...pos(sx,sy-7,1.08),offset:.24},
      {...pos(sx,sy-9,1),offset:.5},pos((sx+dx)/2,(sy+dy)/2-15,.82),pos(dx,dy,.38)],{duration:580,easing:'ease-in-out'}).onfinish=()=>flight.remove();
    // One item can arrive before the other. Keep the remaining dish tappable.
    if(remaining)return;
    const happy=document.createElement('div');
    happy.className='dw-served';happy.style.cssText='left:'+(to.left-layer.left)+'px;top:'+(to.top-layer.top)+'px;width:'+to.width+'px;height:'+to.height+'px';
    const img=new Image();img.src=directorGuestIcon(person,'happy');img.alt='';
    happy.append(img,'ありがとう！');shell.append(happy);
    happy.animate([{opacity:1},{opacity:1,offset:.64},{opacity:0,transform:'translateY(-12px)'}],650).onfinish=()=>happy.remove();
  }
  function cook(ticket,id,dragged=false){
    if(!owned()||modal||game.speed===0)return;
    if(ticket?.kitchen||!Object.hasOwn(KITCHEN_RECIPES,id))return;
    const station=KITCHEN_RECIPES[id].station;
    const busy=kitchenSpace(item,kitchenJobs(game.directorShift),station);
    if(busy){message(busy,1.2);return;}
    let job=ticket;
    const start=()=>{
      if(ticket)return startKitchenDish(game,item,ticket,id,station);
      const result=startMakeAhead(game,item,id);
      job=result.order;
      return result;
    };
    if(perform('station',ticket,station,start,station)){
      activate(job.id);
      if(!dragged)launches.set(job.id,sceneTime);
      if(!ticket)message('作り置き ｜ '+job.name+'を調理中',1);
    }
  }
  function stopDrag(e){
    if(!drag || (e && drag.pointer!==e.pointerId))return;
    drag.ghost?.remove();drag.zone?.removeAttribute('data-drop');
    drag=null;
  }
  function beginDrag(e){
    const b=e.target.closest('[data-duty="ingredient"]');
    if(!b || b.closest('.dw-pad') || b.disabled || drag || modal || !e.isPrimary || e.button!==0)return;
    ignoreClickUntil=0;
    const list=listOrders(),id=b.dataset.value;
    const ticket=ingredientOrder(list,id,currentId);
    drag={id,ticket,pointer:e.pointerId,x:e.clientX,y:e.clientY,b};
    b.setPointerCapture(e.pointerId);
  }
  function moveDrag(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(!drag.ghost && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<13)return;
    if(!drag.ghost){
      const ghost=document.createElement('canvas');
      ghost.width=128;ghost.height=96;ghost.className='dw-flight';
      pantryFood(ghost.getContext('2d'),drag.id,64,48,126,96);
      shell.append(ghost);drag.ghost=ghost;
      drag.zone=el('[data-duty="station"][data-value="'+KITCHEN_RECIPES[drag.id].station+'"]');
      drag.zone?.setAttribute('data-drop','');
      primeDirectorAudio();playDirectorCue('take');
    }
    const area=shell.getBoundingClientRect();
    drag.ghost.style.transform='translate('+(e.clientX-area.left)+'px,'+(e.clientY-area.top-18)+'px) translate(-50%,-50%)';
  }
  function drop(e){
    if(!drag || drag.pointer!==e.pointerId)return;
    const {id,ticket,ghost,zone}=drag;
    stopDrag();
    if(!ghost)return;
    ignoreClickUntil=performance.now()+350;
    if(!zone?.isConnected || modal || game.speed===0 || (ticket&&(!listOrders().includes(ticket)||ticket.kitchen)))return;
    const r=zone.getBoundingClientRect();
    if(e.clientX<r.left-3||e.clientX>r.right+3||e.clientY<r.top-3||e.clientY>r.bottom+3)return;
    cook(ticket,id,true);update(true);
  }
  function handleScene(action,v,o,list) {
    if(game.speed===0||!owned()){message('業務を再開してね。');return;}
    if(!o)return;
    if(!kitchen){
      if(!['issue','pick','scan','hand'].includes(action))return;
      if(stage(o)!==action || o.id!==activeOrder(list)?.id)return;
      if(action==='hand' && String(o.visitorId)!==v){message('お客さん'+o.visitorId+'に渡そう。',1.4);return;}
      const cue=action==='scan'?'scan':action==='pick'?'correct':action;
      const serve=()=>shop&&quick&&action==='scan'?checkoutShopOrder(game,o,v):serviceDirectorOrder(game,o.id,action,v);
      if(perform(action,o,v,serve,cue)&&action==='scan')playDirectorCue('register');
      return;
    }
    const r=KITCHEN_RECIPES[o.recipeId],p=phase(o);
    switch(action){
      case 'station':
        if(showGuide&&!o.kitchen)message('下の「'+r.shelfName+'」をタップ',1);
        break;
      case 'work':{
        const block=p.phase==='ready'&&kitchenBlock(game,item,o);
        if(block){
          // Retain the current prep choice. A blocked tap must not flash
          // an error over the plate or break the player's combo.
          if(block.first && showGuide)activate(block.first.id);
          message(!block.first?'バンズをタップで戻せるよ':kitchenKind(o)==='drink'?'グラスの仕上げ台は満杯':'料理の仕上げ台は満杯',1);
          break;
        }
        activate(o.id);
        if(p.phase==='ready'||p.phase==='turn')perform(action,o,v,()=>collectKitchenDish(game,item,o),p.phase==='turn'?(r.station==='grill'?'flip':'stir'):['fryer','stove'].includes(r.station)?'drain':'take');
        else if(p.phase==='burnt')perform('waste',o,v,()=>wasteDirectorOrder(game,o.id),'wrong');
        else noticeUntil=0;
        break;
      }
      case 'plate':activate(o.id);perform(action,o,v,()=>finishKitchenStep(game,item,o,v),v==='氷'?'ice':/塩|粉糖/.test(v)?'season':/ソース|スープ|はちみつ|メープル|炭酸水|マスタード|ケチャップ/.test(v)?'pour':'plate');break;
      case 'waste':perform('waste',o,v,()=>wasteDirectorOrder(game,o.id),'wrong');break;
    }
  }
  const guarded=new Set(['issue','pick','scan','hand','guest','select']);
  function binding(){
    const o=game.directorShift?.orders.find(o=>o.id===currentId);
    return o?o.id+'|'+stage(o):'';
  }
  function pointerDown(e){
    const b=e.target.closest('[data-duty]');
    tapGuard.press(b&&guarded.has(b.dataset.duty)?b:null,binding(),e);
  }
  function repeatedKey(e){
    if(kitchen){
      if(e.repeat && e.target.closest('[data-duty="bun"],[data-duty="return-bun"],[data-duty="ingredient"],[data-duty="stock"],[data-duty="plate"]'))e.preventDefault();
      return;
    }
    if(e.repeat && (e.key==='Enter'||e.key===' ') && guarded.has(e.target.closest('[data-duty]')?.dataset.duty))e.preventDefault();
  }
  let lastIngredientTap=null;
  function click(e) {
    const b=e.target.closest('[data-duty]');
    if(!b || !shell.contains(b)||b.disabled || (modal && !overlay.contains(b)))return;
    const action=b.dataset.duty,v=b.dataset.value,id=b.dataset.order;
    const list=listOrders(),o=list.find(x=>x.id===id);
    if(b.closest('.dw-pad') && (!owned()||game.speed===0||modal))return;
    if(tapGuard && guarded.has(action)){
      if(!o || !owned() || game.speed===0 || modal)return;
      const picking=shop&&action==='pick';
      const wrong=picking?!shopRemaining(o).includes(v):action==='issue'&&v!==o.recipeId;
      // Two postcards require two real presses. A completed line and a
      // replacement ticket still keep the protection against a stray double tap.
      const repeat=picking&&!wrong&&shopTray(o).includes(v);
      if(!tapGuard.accept(b,binding(),e,wrong,repeat))return;
    }
    if(kitchen && action==='ingredient' && !b.closest('.dw-pad') && performance.now()<ignoreClickUntil){
      ignoreClickUntil=0;return;
    }
    if(kitchen && action==='ingredient'){
      primeDirectorAudio();
      const ticket=ingredientOrder(list,v,currentId);
      if((ticket?.id??'')!==id)return;
      // A double tap on the last ordered patty must not start another portion.
      const now=performance.now();
      if(!ticket&&lastIngredientTap?.id===v&&now-lastIngredientTap.at<250)return;
      lastIngredientTap={id:v,at:now};
      cook(ticket,v);
      update(true);return;
    }
    if(kitchen && (action==='bun'||action==='return-bun')){
      if(!owned()||modal||game.speed===0||!b.isConnected)return;
      const error=setKitchenBun(game,item,Number(v),action==='bun');
      if(error)message(error,1);
      else {primeDirectorAudio();playDirectorCue('take');api.changed();noticeUntil=0;}
      update(true);return;
    }
    if(kitchen && action==='plate'){
      if(!o || modal || !owned() || phase(o).phase!=='finishing')return;
      const now=performance.now();
      // A second tap at the old position must not season the next ticket.
      if(lastPlateTap && now-lastPlateTap.at<260 &&
        Math.hypot(e.clientX-lastPlateTap.x,e.clientY-lastPlateTap.y)<20)return;
      const job=o.kitchen;
      primeDirectorAudio();handleScene(action,v,o,list);
      if(job.phase==='stock')lastPlateTap={at:now,x:e.clientX,y:e.clientY};
      update(true);return;
    }
    if(kitchen && action==='stock'){
      primeDirectorAudio();servePlate(v,b,e);update(true);return;
    }
    if(id&&!o){message('この注文は終了したよ。');update(true);return;}
    primeDirectorAudio();
    const returnToTally=action==='cancel' && modal?.type==='progress';
    switch(action){
      case 'select':
        activate(id);noticeUntil=0;
        if(shop && b.closest('.dw-right') && stage(o)==='pick'){
          shopHint={order:o,until:sceneTime+1600};
          message('光っている「'+shopGoodNames[shopRemaining(o)[0]]+'」をタップ',1.6);
        }
        break;
      case 'guest':{
        const current=activeOrder(list);
        if(!kitchen&&current&&stage(current)==='hand'&&(!shop||current===o))handleScene('hand',String(o.visitorId),current,list);
        else {activate(id);noticeUntil=0;}
        break;
      }
      case 'audio-settings':
      case 'tab':modal={type:'settings'};break;
      case 'quick':
        quick=!quick;
        try {localStorage.setItem(quickKey,quick?'on':'off');} catch {}
        break;
      case 'hands':
        if(kitchen)return;
        hands=!hands;
        try {localStorage.setItem(layoutKey,hands?'on':'off');} catch {}
        break;
      case 'guide':
        showGuide=!showGuide;
        try {localStorage.setItem(guideKey,showGuide?'on':'off');} catch {}
        break;
      case 'preview':primeDirectorAudio();playDirectorCue('preview');break;
      case 'sound':{
        const on=!directorAudioSettings().enabled;setDirectorAudioSettings({enabled:on});
        if(on){primeDirectorAudio();playDirectorCue('correct');}
        break;
      }
      case 'cancel':modal=modal?.type==='upgrade'?{type:'settings'}:null;break;
      case 'exit':requestExit();return;
      case 'finish':exit(modal?.after);return;
      case 'close-result':close(exitFollowup);return;
      case 'ask-skip':modal={type:'skip',order:id};break;
      case 'skip':perform('skip',o,'',()=>settleDirectorOrder(game,id,'skip'),'register');modal=null;break;
      case 'restock':if(perform('restock',null,'',()=>directorRestock(game),'correct'))message(kitchen?'食材を補充したよ。':'商品を棚に補充したよ。');break;
      case 'ask-clear':modal={type:'clear',kind:v};break;
      case 'clear-held':
        clearHeldPlates(game,modal.kind);api.changed();modal={type:'settings'};break;
      case 'upgrade':modal={type:'upgrade'};break;
      case 'buy-upgrade':{
        const error=upgrade(game,item.id);if(!error){api.changed();playDirectorCue('correct');}
        message(error||'厨房設備を強化したよ。');modal={type:'settings'};break;
      }
      case 'menu':{
        const error=setKitchenMenu(item,v,!kitchenMenu(item).includes(v));if(!error)api.changed();
        message(error||'次の注文からメニューに反映するよ。');break;
      }
      default:handleScene(action,v,o??activeOrder(list),list);break;
    }
    update(true);
    if(returnToTally)tally.focus({preventScroll:true});
  }
  function volume(e){
    if(!e.target.matches('[data-duty-volume]'))return;
    const value=Number(e.target.value);
    setDirectorAudioSettings({volume:value/100});
    setText(e.target.parentElement.querySelector('output'),value+'%');
    if(e.type==='change'){primeDirectorAudio();playDirectorCue('correct');}
  }
  if(kitchen){
    shell.addEventListener('keydown',repeatedKey);
    shell.addEventListener('pointerdown',beginDrag);
    shell.addEventListener('pointermove',moveDrag);
    shell.addEventListener('pointerup',drop);
    shell.addEventListener('pointercancel',stopDrag);
    shell.addEventListener('lostpointercapture',stopDrag);
  }
  enter();update(true);
  if(tapGuard){
    shell.addEventListener('pointerdown',pointerDown);
    shell.addEventListener('pointercancel',tapGuard.cancel);
    shell.addEventListener('keydown',repeatedKey);
  }
  shell.addEventListener('click',click);shell.addEventListener('input',volume);shell.addEventListener('change',volume);
  return {update,requestExit,holdsClock:()=>!!modal && owned() && (kitchen || modal.type!=='skip'),destroy(){
    tally.remove();
    if(kitchen){resizeTank?.disconnect();shell.removeEventListener('keydown',repeatedKey);stopDrag();syncCookingAudio([]);}
    destroyed=true;shell.removeEventListener('click',click);shell.removeEventListener('input',volume);
    if(tapGuard){
      shell.removeEventListener('pointerdown',pointerDown);shell.removeEventListener('pointercancel',tapGuard.cancel);
      shell.removeEventListener('keydown',repeatedKey);
    }
    shell.removeEventListener('change',volume);shell.remove();
  }};
}
