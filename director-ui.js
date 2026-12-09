import { commerceSettings, PRODUCTS, shopShelf } from './commerce.js';
import { upgrade } from './model.js';
import { nextReceptionWaveMinute } from './simulation.js';
import { startDirectorShift, endDirectorShift, directorOrders, directorRestock, settleDirectorOrder, wasteDirectorOrder, serviceDirectorOrder, directorSummary, directorOrderStage } from './director-service.js';
import { KITCHEN_RECIPES, kitchenMenu, setKitchenMenu, kitchenRequest, kitchenProgress, startKitchenDish, collectKitchenDish, plateKitchenDish, serveKitchenDish } from './kitchen.js';
import { paintKitchenScene, KITCHEN_SIZE } from './kitchen-scene.js';
import { drawCounterScene } from './counter-scene.js';
import { RECEPTION_SIZE, drawReceptionScene } from './reception-scene.js';
import { receptionGuestIcon } from './reception-guests.js';
import { directorGuestIcon } from './director-art.js';
import { directorAudioSettings, setDirectorAudioSettings, primeDirectorAudio, playDirectorCue } from './director-audio.js';
import { esc, yen, pct, rate, gradeNames, button, settingsPanel, confirmPanel, scorePanel } from './director-ui-panels.js';

const titles={counter:'入館受付',shop:'ミュージアムショップ',restaurant:'レストラン厨房'};
const logo={counter:'icon-people',shop:'icon-whale',restaurant:'icon-facility'};
const stationNames={grill:'グリル',fryer:'フライヤー',stove:'コンロ',drink:'ドリンク機'};
const phases={waiting:'注文',heating:'調理中',turn:'返す',ready:'取り出す',finishing:'盛り付け',stock:'提供可',burnt:'廃棄'};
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
export function receptionTapGuard(){
  let down=null,last=null;
  const inside=(point,rect,margin=0)=>point.x>=rect.left+margin && point.x<=rect.right-margin &&
    point.y>=rect.top+margin && point.y<=rect.bottom-margin;
  return {
    press(target,orderStep,e){
      down=e.isPrimary!==false && e.button===0 && target
        ? {target,orderStep,x:e.clientX,y:e.clientY,pointerId:e.pointerId} : null;
    },
    cancel(){down=null;},
    accept(target,orderStep,e,wrongTicket){
      const start=down;down=null;
      // Keyboard and assistive technology activate the focused control directly.
      if(e.detail===0 && !e.pointerType)return true;
      if(!start || start.target!==target || start.orderStep!==orderStep ||
         (e.pointerId>0 && e.pointerId!==start.pointerId))return false;
      const rect=target.getBoundingClientRect(),point={x:e.clientX,y:e.clientY};
      const safe=wrongTicket?Math.min(10,Math.min(rect.width,rect.height)*.2):0;
      if(!inside(start,rect,safe)||!inside(point,rect,safe)||Math.hypot(point.x-start.x,point.y-start.y)>16)return false;
      const time=e.timeStamp;
      if(last && time-last.time<360 && Math.hypot(point.x-last.x,point.y-last.y)<15)return false;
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

export function mountDirector(host,game,item,api) {
  const kind=item.type,kitchen=kind==='restaurant',reception=kind==='counter';
  const size=kitchen?KITCHEN_SIZE:reception?RECEPTION_SIZE:{width:320,height:128};
  const shell=document.createElement('section');
  shell.className='dw-board'; shell.dataset.kind=kind; shell.setAttribute('aria-label',titles[kind]);
  shell.innerHTML=`<header class="dw-header"><h2><i class="sprite ${logo[kind]}" aria-hidden="true"></i>${titles[kind]}</h2><span class="dw-shift-state"></span><div class="dw-tools"><button type="button" class="dw-btn" data-speed="0" aria-label="業務を一時停止">Ⅱ 一時停止</button>${button('tab','設定')}${button('exit','<span class="dw-long-action">業務を</span>終了')}</div></header>
    <div class="dw-queue" role="group" aria-label="お客さんと注文"></div>
    <div class="dw-play"><div class="dw-screen"><div class="dw-image"><canvas aria-hidden="true"></canvas><div class="dw-targets" role="group" aria-label="設備・食材と接客操作"></div></div>
    <div class="dw-feedback" aria-hidden="true" hidden></div></div>
    <aside class="dw-score" aria-label="業務スコア"><div class="dw-total-label">今回の売上</div><strong data-stat="revenue">¥0</strong><dl>${sales('コンボ','combo')}${sales('最高','bestCombo')}${sales('売上倍率','multiplier')}${sales('対応','served')}${sales('成功率','accuracy')}${sales('注文待ち','waiting')}</dl><div class="dw-utils"></div></aside></div>
    <div class="dw-foot"><span class="dw-status" role="status" aria-live="polite"></span><button class="dw-audio-control" type="button" data-duty="audio-settings" aria-haspopup="dialog"></button></div>
    <div class="dw-overlay" hidden><section class="dw-dialog" role="dialog" aria-label="業務メニュー"></section></div>`;
  host.replaceChildren(shell);
  const el=s=>shell.querySelector(s),queue=el('.dw-queue'),image=el('.dw-image'),canvas=el('canvas');
  canvas.width=size.width; canvas.height=size.height;
  image.style.setProperty('--scene-ratio',String(size.width/size.height));
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  const hits=el('.dw-targets'),status=el('.dw-status'),feedback=el('.dw-feedback'),overlay=el('.dw-overlay'),dialog=el('.dw-dialog');
  const metrics=Object.fromEntries([...shell.querySelectorAll('[data-stat]')].map(n=>[n.dataset.stat,n]));
  let destroyed=false,currentId='',ingredient='',dishId='',station='',lastRefresh=-Infinity,sceneTime=0,lastSceneTime=performance.now();
  let modal=null,lastSummary=null,unavailable='',notice='',noticeUntil=0,animation=null,feedbackUntil=0;
  let previousOrders=null,lastResultId='',exitFollowup=null,started=false;
  const cardsByOrder=new Map(), lineMoves=new Map(), hotSpots=new Map();
  const receptionEffects=[],tapGuard=reception?receptionTapGuard():null;
  const previousBest=game.directorRecords?.[kind]?.bestCombo??0;
  let recordNotified=(game.directorShift?.peakCombo??0)>previousBest;
  const phase=o=>kitchenProgress(game,o);
  const owned=()=>game.directorShift?.facilityId===item.id;
  const listOrders=()=>owned()?directorOrders(game):[];
  const visitor=o=>game.visitors.find(v=>v.id===o?.visitorId);
  const activeOrder=list=>list.find(o=>o.id===currentId)??list[0];
  const stage=o=>directorOrderStage(o,kind);
  function message(text,seconds=3) {notice=text;noticeUntil=performance.now()+seconds*1000;}
  function enter(){
    unavailable=owned()?'':startDirectorShift(game,item.id);
    started=owned();
    if(started){api.changed();lastSummary=directorSummary(game,item);lastResultId=game.directorShift.lastResult?.orderId??'';}
  }
  function close(after) {api.close();after?.();}
  function exit(after) {
    const hadWork=game.directorShift?.served || listOrders().some(o=>o.kitchen);
    endDirectorShift(game);api.changed();
    lastSummary=directorSummary(game,item)??lastSummary;
    if(after || !(hadWork || lastSummary?.attempts || lastSummary?.served)){close(after);return;}
    modal={type:'result'};exitFollowup=after;update(true);
  }
  function requestExit(after){
    if(!owned() || modal?.type==='result'){close(after??exitFollowup);return;}
    if(!listOrders().length){exit(after);return;}
    modal={type:'exit',after};update(true);
  }
  function activate(id) {
    if(currentId!==id){ingredient='';station='';}
    currentId=id;modal=null;
  }
  function animate(action,order,value,person,success=true) {
    animation={action,orderId:order?.id,recipeId:order?.recipeId,visitorId:person?.id,visitor:person,value,success,startedAt:sceneTime};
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
    const label=gradeNames[result.grade]??result.grade;
    const combo=result.combo??game.directorShift?.combo??0;
    const milestone=result.mode==='manual'?milestoneAt(combo):0;
    const record=result.mode==='manual' && !recordNotified && previousBest>0 && combo>previousBest;
    if(record) recordNotified=true;
    const paid=result.revenue>0?'＋'+yen(result.revenue):yen(0);
    const sale='売上 '+rate(result.multiplier)+'　'+paid;
    const bonus=result.comboBonus>0?'コンボボーナス ＋'+yen(result.comboBonus):'';
    burst(milestone?combo+' COMBO!':label,sale,result.grade!=='failure'&&result.grade!=='waste',result.revenue>0,milestone,record,label,result.comboBonus>0?'＋'+yen(result.comboBonus):'');
    const adjustment=result.adjustment??(result.revenue-(result.base??order?.price??result.revenue));
    const breakdown=kind==='counter'?' · 入場料 '+yen(result.base??order?.price)+' · 業務調整 '+(adjustment>=0?'+':'−')+yen(Math.abs(adjustment)):' · 原価 '+yen(result.cost);
    message(label+'　'+sale+(bonus?' · '+bonus:'')+breakdown,3);
    if(result.mode==='manual'){
      if(kind==='counter')playDirectorCue('register');
      const cue=milestone?'combo'+milestone:result.grade==='perfect'?'perfect':result.grade==='failure'?'wrong':combo>1?'combo':'correct';
      playDirectorCue(cue);
      if(result.revenue>0)playDirectorCue('coins');
    }
    animate(result.mode==='waste'?'wrong':'hand',order,order?.recipeId,person,result.mode!=='waste');
  }
  function progress(o){return kitchen?phase(o).phase:stage(o);}
  function updateQueue(list) {
    const states=new Map(list.map(o=>[o.id,progress(o)]));
    if(previousOrders && game.speed>0){
      if(list.some(o=>!previousOrders.has(o.id)))playDirectorCue('arrival');
      if(kitchen && list.some(o=>['ready','turn'].includes(states.get(o.id)) && previousOrders.get(o.id)!==states.get(o.id)))playDirectorCue('ready');
    }
    const before=previousOrders?Array.from(previousOrders.keys()):[];
    previousOrders=states;
    const key=list.map(o=>o.id).join('|');
    if(queue._orderKey!==key){
      queue._orderKey=key;
      queue.dataset.count=String(list.length);
      for(const [id,card] of cardsByOrder)if(!states.has(id)){card.remove();cardsByOrder.delete(id);lineMoves.delete(id);}
      if(list.length)queue.querySelector('.dw-wait')?.remove();
      else if(!queue.firstElementChild)queue.innerHTML='<div class="dw-wait"><i class="sprite icon-people" aria-hidden="true"></i> お客さんを待っているよ</div>';
      list.forEach((o,index)=>{
        const from=before.indexOf(o.id);
        if(from!==index)lineMoves.set(o.id,{from,start:sceneTime});
        let card=cardsByOrder.get(o.id);
        if(!card){
          card=document.createElement('div');card.className='dw-guest';
          card.innerHTML=`<button type="button" class="dw-portrait" data-duty="guest" data-order="${esc(o.id)}" aria-label="お客さん${o.visitorId}を選ぶ・渡す"><img alt=""></button>
            <button type="button" class="dw-bubble" data-duty="select" data-order="${esc(o.id)}"><b>${esc(o.name)}</b><span class="dw-request"></span><small><span data-time></span><span data-phase></span></small><i aria-hidden="true"></i></button>`;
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
        const text=arriving?'こちらへ移動中 '+arriving+'人':reception?receptionWaitingText(game):'お客さんを待っているよ';
        setText(wait.lastChild,' '+text+(combo?' · '+combo+'コンボ継続中':''));
      }
    }
    list.forEach(o=>{
      const card=cardsByOrder.get(o.id),p=visitor(o),left=Math.max(0,Math.ceil(o.expiresAt-game.minute));
      if(!p || !card)return;
      const mood=animation?.visitorId===p.id&&!animation.success?'confused':left<12?'impatient':'normal';
      const img=card.querySelector('img'),src=reception?receptionGuestIcon(p,mood):directorGuestIcon(p,mood);
      if(img.getAttribute('src')!==src)img.src=src;
      const name=states.get(o.id),bubble=card.querySelector('.dw-bubble');
      bubble.setAttribute('aria-pressed',String(o.id===currentId));
      card.dataset.current=String(o.id===currentId);card.dataset.phase=name;
      setText(card.querySelector('.dw-request'),kitchen?kitchenRequest(o):'お客 '+o.visitorId);
      setText(card.querySelector('[data-time]'),'残り'+left+'分');
      setText(card.querySelector('[data-phase]'),kitchen?(name==='burnt'?phase(o).label:phases[name]):stepNames[name]??'注文');
      bubble.style.setProperty('--patience',Math.min(100,100*left/Math.max(1,o.expiresAt-o.startedAt))+'%');
    });
  }
  function paint(list,order,now) {
    const dt=Math.max(0,Math.min(125,now-lastSceneTime));lastSceneTime=now;
    if(game.speed>0)sceneTime+=dt;
    if(animation && sceneTime-animation.startedAt>850)animation=null;
    while(receptionEffects.length && sceneTime-receptionEffects[0].startedAt>1300)receptionEffects.shift();
    const layout={state:game,game,item,facility:item,type:kind,orders:list,selectedOrder:order,selectedOrderId:order?.id,
      selectedIngredient:ingredient,selectedStation:station,selectedDishId:dishId,phaseFor:phase,
      records:item.kitchenRecords??{},effect:animation&&{...animation,type:({station:'start',work:'collect',hand:'serve'})[animation.action]??animation.action},now:sceneTime,lineMoves,receptionEffects,step:order&&!kitchen?stage(order):null,animation,receipt:game.directorShift?.lastResult};
    const regions=kitchen?paintKitchenScene(g,layout):reception?drawReceptionScene(g,layout):drawCounterScene(g,layout);
    syncWorkTargets(hits,hotSpots,regions??[],size,game.speed===0||!owned());
  }
  function hint(o) {
    if(game.speed===0)return '一時停止中。▶再開でお客さんと調理の時計が動くよ。';
    if(!o)return kitchen?'来店すると注文が届くよ。厨房設定で提供メニューを選べる。':kind==='counter'?'受付に着いたお客さんの注文に合わせて、発券機をタップ。':'商品棚から注文の品を取り、レジで読み取ってお渡ししよう。';
    if(!kitchen){return ({issue:'発券機で注文された券種を選ぼう。',pick:'棚にある注文の商品をタップ。',scan:'バーコードをレジのスキャナーで読み取ろう。',hand:'受け取るお客さんをタップ。'})[stage(o)]??'';}
    const p=phase(o);
    if(dishId)return '提供するお客さんの顔、または配膳口をタップ。';
    if(p.phase==='waiting')return ingredient?`${KITCHEN_RECIPES[ingredient]?.ingredient??''}を置く調理器具をタップ。`:'注文に使う食材を、手前の食材入れから取ろう。';
    if(p.phase==='heating')return p.label+' · 次の操作まで '+Math.ceil(p.remaining)+'分。別の注文も同時に調理できるよ。';
    if(p.phase==='turn'||p.phase==='ready')return p.label+' · 器具の上の料理をタップ。';
    if(p.phase==='finishing')return p.label+' · 盛り付け台の食材をタップ。';
    if(p.phase==='stock')return 'できた料理を提供台から取り、お客さんに渡そう。';
    return p.label+' · 失敗した料理をタップして廃棄。';
  }
  function update(force=false) {
    if(destroyed)return;
    const now=performance.now();if(!force && now-lastRefresh<75)return;lastRefresh=now;
    const list=listOrders(),active=owned(),o=activeOrder(list);
    if(o?.id!==currentId){ingredient='';station='';currentId=o?.id??'';}
    if(dishId&&!list.some(x=>x.id===dishId&&phase(x).phase==='stock'))dishId='';
    if(active)lastSummary=directorSummary(game,item,o);
    else if(started && (!modal || (reception && modal.type!=='result'))){
      lastSummary=directorSummary(game,item)??lastSummary;modal={type:'result'};
      if(reception)api.changed();
    }
    const summary=lastSummary??{}, result=game.directorShift?.lastResult;
    if(active && result && result.orderId!==lastResultId){lastResultId=result.orderId;receipt(result,null,null);}
    updateQueue(list);
    setText(metrics.combo,summary.combo??0);setText(metrics.bestCombo,summary.bestCombo??0);setText(metrics.revenue,yen(summary.revenue));
    setText(metrics.multiplier,o?(Number.isFinite(summary.projectedMultiplier)?rate(summary.projectedMultiplier):'—'):rate(summary.multiplier??1));
    metrics.multiplier.title=o?'選んだ注文の見込倍率':'直前の注文の売上倍率';
    setText(metrics.served,(summary.served??0)+'件');
    metrics.combo.dataset.tier=String(comboTier(summary.combo??0));
    const sound=directorAudioSettings(),level=Math.round(sound.volume*100),audioButton=el('.dw-audio-control');
    setText(audioButton,sound.enabled?'♪ 音 ON '+level+'%':'♪ 音 OFF');
    audioButton.setAttribute('aria-label','効果音 '+(sound.enabled?'オン 音量'+level+'パーセント':'オフ')+'。音量・試聴を開く');
    audioButton.dataset.muted=String(!sound.enabled||!level);
    setText(metrics.accuracy,pct(summary.successRate));setText(metrics.waiting,list.length+'人');
    const pace=el('.dw-tools [data-speed]');pace.dataset.speed=game.speed===0?'1':'0';pace.disabled=!active;
    setText(pace,game.speed===0?'▶ 再開':'Ⅱ 停止');pace.setAttribute('aria-label',game.speed===0?'業務を再開':'業務を一時停止');
    el('[data-duty="exit"]').setAttribute('aria-label','業務を終了');
    setText(el('.dw-shift-state'),active?(game.speed===0?'一時停止中':'館長が担当'):'業務終了');
    const buttons=[];
    if(active&&kind!=='counter'){
      const shelf=kind==='shop'?shopShelf(item):[{stock:commerceSettings(item).stock,capacity:PRODUCTS[kind].capacity}];
      const n=shelf.reduce((sum,g)=>sum+g.stock,0),cap=shelf.reduce((sum,g)=>sum+g.capacity,0);
      buttons.push(button('restock',(kitchen?'食材':'在庫')+' '+n+'/'+cap+' · 補充',{disabled:n>=cap||game.speed===0}));
    }
    if(active&&o&&!o.kitchen)buttons.push(button('ask-skip','スキップ 80%',{order:o.id,disabled:game.speed===0}));
    replaceControls(el('.dw-utils'),buttons.join(''));
    if(active&&modal?.type==='skip'&&!list.some(x=>x.id===modal.order)){modal=null;message('選んだ注文は終了したよ。');}
    if(!active&&modal?.type!=='result'&&started){modal={type:'result'};}
    if(modal || unavailable){
      overlay.hidden=false;
      let markup='';
      if(modal?.type==='result')markup=scorePanel(lastSummary??{},kind);
      else if(modal?.type==='settings')markup=settingsPanel(item);
      else if(modal)markup=confirmPanel(modal.type,game,item,list,list.find(x=>x.id===modal.order));
      else markup='<h3>業務を開始できないよ</h3><p>'+esc(unavailable)+'</p>'+button('close-result','館内に戻る');
      if(!dialog.querySelector('[data-duty-volume]:active'))replaceControls(dialog,markup);
    }else overlay.hidden=true;
    if(!active || now>=feedbackUntil)feedback.hidden=true;
    if(active && !modal)paint(list,o,now);else lastSceneTime=now;
    setText(status,now<noticeUntil?notice:hint(o));
    shell.dataset.paused=String(game.speed===0);shell.dataset.view=modal?.type??'work';
  }
  function perform(action,o,value,operation,cue) {
    if(game.speed===0){message('一時停止中だよ。');return false;}
    const person=visitor(o),shift=game.directorShift,prev=shift?.lastResult;
    const queueIndex=shift?.orders.indexOf(o)??0;
    const error=operation();
    if(error){
      // Wrong choices can break a combo or mark this ticket. Save the penalty too.
      api.changed();message(error);animate('wrong',o,value,person,false);
      burst('！',error,false);playDirectorCue('wrong');return false;
    }
    api.changed();noticeUntil=0;
    const result=shift?.lastResult;
    if(cue)playDirectorCue(cue);
    if(result && result!==prev){lastResultId=result.orderId;receipt(result,o,person);}
    else animate(action,o,value,person);
    if(animation)animation.queueIndex=queueIndex;
    if(reception && animation && (animation.action==='issue' || animation.action==='hand')){
      receptionEffects.push({...animation});
      if(receptionEffects.length>8)receptionEffects.shift();
    }
    return true;
  }
  function hand(dishOrder,guestOrder) {
    if(!dishOrder || !guestOrder)return;
    if(perform('hand',dishOrder,dishOrder.recipeId,()=>serveKitchenDish(game,item,dishOrder,guestOrder,settleDirectorOrder),'serve')){
      dishId='';ingredient='';
    }
  }
  function handleScene(action,v,o,list) {
    if(game.speed===0||!owned()){message('業務を再開してね。');return;}
    if(!o)return;
    if(!kitchen){
      if(!['issue','pick','scan','hand'].includes(action))return;
      if(reception){
        if(stage(o)!==action || o.id!==activeOrder(list)?.id)return;
        if(action==='hand' && String(o.visitorId)!==v){message('この券はお客さん'+o.visitorId+'に渡そう。',1.4);return;}
      }
      const cue=action==='scan'?'scan':action==='pick'?'correct':action;
      if(perform(action,o,v,()=>serviceDirectorOrder(game,o.id,action,v),cue)&&action==='scan')playDirectorCue('register');
      return;
    }
    const r=KITCHEN_RECIPES[o.recipeId],p=phase(o);
    switch(action){
      case 'ingredient':
        activate(o.id); ingredient=v;message((KITCHEN_RECIPES[v]?.ingredient??'食材')+'を選んだよ。次は調理器具。');break;
      case 'station':
        activate(o.id);station=v;
        if(ingredient){
          if(perform(action,o,v,()=>startKitchenDish(game,item,o,ingredient,v),v))ingredient='';
        }else if(o.kitchen && r.station===v){handleScene('work',v,o,list);}
        else message((stationNames[v]??'器具')+'に置く食材を選んでね。');
        break;
      case 'work':
        activate(o.id);station=r.station;ingredient='';
        if(p.phase==='ready'||p.phase==='turn')perform(action,o,v,()=>collectKitchenDish(game,item,o),'correct');
        else if(p.phase==='burnt')perform('waste',o,v,()=>wasteDirectorOrder(game,o.id),'wrong');
        else message(p.label+ (p.remaining?' · あと'+Math.ceil(p.remaining)+'分':''));
        break;
      case 'plate':activate(o.id);perform(action,o,v,()=>plateKitchenDish(game,item,o,v),'correct');break;
      case 'stock':
        if(p.phase==='stock'){dishId=o.id;activate(o.id);message(o.name+'を取ったよ。受け取るお客さんをタップ。');}break;
      case 'serve':hand(list.find(x=>x.id===(v||dishId)),o);break;
      case 'waste':perform('waste',o,v,()=>wasteDirectorOrder(game,o.id),'wrong');break;
    }
  }
  const guarded=new Set(['issue','hand','guest','select']);
  function binding(){
    const o=game.directorShift?.orders.find(o=>o.id===currentId);
    return o?o.id+'|'+stage(o):'';
  }
  function pointerDown(e){
    const b=e.target.closest('[data-duty]');
    tapGuard.press(b&&guarded.has(b.dataset.duty)?b:null,binding(),e);
  }
  function repeatedKey(e){
    if(e.repeat && (e.key==='Enter'||e.key===' ') && guarded.has(e.target.closest('[data-duty]')?.dataset.duty))e.preventDefault();
  }
  function click(e) {
    const b=e.target.closest('[data-duty]');
    if(!b || !shell.contains(b)||b.disabled)return;
    const action=b.dataset.duty,v=b.dataset.value,id=b.dataset.order;
    const list=listOrders(),o=list.find(x=>x.id===id);
    if(reception && guarded.has(action)){
      if(!o || !owned() || game.speed===0 || modal)return;
      if(!tapGuard.accept(b,binding(),e,action==='issue' && v!==o.recipeId))return;
    }
    if(id&&!o){message('この注文は終了したよ。');update(true);return;}
    primeDirectorAudio();
    switch(action){
      case 'select':activate(id);noticeUntil=0;break;
      case 'guest':{
        const current=activeOrder(list);
        if(dishId&&kitchen)hand(list.find(x=>x.id===dishId),o);
        else if(!kitchen&&current&&stage(current)==='hand')handleScene('hand',String(o.visitorId),current,list);
        else {activate(id);noticeUntil=0;}
        break;
      }
      case 'audio-settings':
      case 'tab':modal={type:'settings'};break;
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
  }
  function volume(e){
    if(!e.target.matches('[data-duty-volume]'))return;
    const value=Number(e.target.value);
    setDirectorAudioSettings({volume:value/100});
    setText(e.target.parentElement.querySelector('output'),value+'%');
    if(e.type==='change'){primeDirectorAudio();playDirectorCue('correct');}
  }
  enter();update(true);
  if(reception){
    shell.addEventListener('pointerdown',pointerDown);
    shell.addEventListener('pointercancel',tapGuard.cancel);
    shell.addEventListener('keydown',repeatedKey);
  }
  shell.addEventListener('click',click);shell.addEventListener('input',volume);shell.addEventListener('change',volume);
  return {update,requestExit,destroy(){
    destroyed=true;shell.removeEventListener('click',click);shell.removeEventListener('input',volume);
    if(reception){
      shell.removeEventListener('pointerdown',pointerDown);shell.removeEventListener('pointercancel',tapGuard.cancel);
      shell.removeEventListener('keydown',repeatedKey);
    }
    shell.removeEventListener('change',volume);shell.remove();
  }};
}
