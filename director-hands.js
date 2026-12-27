// Both sides dispatch the same operations as the original work surface.
import { kitchenBlock, kitchenNumber, availableRecipes, kitchenProgress, kitchenSpace, ingredientOrder, KITCHEN_RECIPES, plateKey } from './kitchen.js';
import { shopShelf, shopItems, shopTray, shopRemaining } from './commerce.js';
import { paperTicket, souvenir } from './counter-scene.js';
import { pantryFood, garnishFood } from './kitchen-food.js';
import { drawKitchenIcon } from './kitchen-art.js';

const tickets=[['adult-ticket','大人'],['child-ticket','子ども']];
export const shopGoodNames={'aquarium-plush':'ぬいぐるみ','ray-keyring':'キーホルダー','jelly-postcard':'ポストカード','shu-plush':'シュウ'};
const miniGood={'aquarium-plush':'クジラ','ray-keyring':'エイ','jelly-postcard':'クラゲ','shu-plush':'シュウ'};
const foods={'aquarium-curry':'カレー鍋',hamburger:'パティ',fries:'ポテト','deep-blue-soda':'シロップ',
  hotdog:'ソーセージ',ramen:'生麺','paw-pancake':'生地'};
const short={'バンズにはさむ':'バンズ','ごはんにかける':'ごはん','肉球の型で粉糖':'肉球粉糖','レモン炭酸水':'レモン炭酸','しょうゆスープ':'しょうゆ','カレーソース':'カレー','ソーダを注ぐ':'ソーダ'};
const rightLabels={waiting:'注文',heating:'加熱中',ready:'取る',turn:'返す',finishing:'盛付',burnt:'廃棄',stock:'提供'};

export function handActions(game,item,list,active,showGuide=true,quick=true,shopHint=false){
  const live=game.speed>0 && !!active;
  const kind=item.type;
  if(kind!=='restaurant'){
    const desk=kind==='counter',stage=active?.stage??(desk?'issue':'pick');
    const shelf=desk?[]:shopShelf(item);
    const hint=!desk&&shopHint&&active&&stage==='pick'?shopRemaining(active)[0]:null;
    const left=desk?tickets.map(([value,label])=>({
      action:'issue',value,label,order:active?.id,enabled:live&&stage==='issue',icon:'ticket'
    })):shelf.map(({id,stock})=>({
      action:'pick',value:id,label:shopGoodNames[id],badge:String(stock),order:active?.id,
      enabled:live&&stage==='pick'&&stock>0,icon:'good',lit:hint===id
    }));
    const right=list.map(o=>{
      const current=o===active;
      const action=stage==='hand'&&(desk||current)?'hand':current&&stage==='scan'?'scan':'select';
      const label=action==='hand'?'渡す':action==='scan'?'会計':!current?'選ぶ':desk?'発券待ち':'商品待ち';
      return {action,label,order:action==='hand'?active.id:o.id,guest:o.id,
        value:action==='hand'?String(o.visitorId):action==='scan'?o.recipeId:'',
        sub:'お客 '+o.visitorId,enabled:live,current,lit:current&&action!=='select'};
    });
    if(!desk){
      // Keep the register under the same thumb as guests move up the queue.
      // Its waiting state accepts a staggered press on the same guest only.
      const target=right.find(a=>a.current), ready=stage==='scan'||stage==='hand';
      const total=active?shopItems(active).length:0;
      const sub=total>1?'トレイ '+shopTray(active).length+'/'+total+'点':active?shopGoodNames[active.recipeId]:'';
      const register={...target,enabled:live,sub,
        label:!active?'注文待ち':!ready?'棚のヒント':stage==='hand'?'お渡し':quick?'会計して渡す':'会計する'};
      const n=shelf.reduce((n,a)=>n+a.stock,0),cap=shelf.reduce((n,a)=>n+a.capacity,0);
      const refill={action:'restock',label:'全品補充',sub:'在庫 '+n+' / '+cap,
        enabled:game.speed>0&&n<cap,urgent:shelf.some(a=>a.stock===0)};
      return {left,right,head:'レジ',checkout:[register,refill]};
    }
    return {left,right,head:stage==='hand'?'お渡し':stage==='scan'?'レジで会計':'お客さん'};
  }
  const left=availableRecipes(item).map(r=>{
    const pending=list.filter(o=>!o.kitchen && o.recipeId===r.id);
    const ticket=ingredientOrder(list,r.id,active?.id);
    const free=pending.length&&!kitchenSpace(item,list,r.station);
    return {action:'ingredient',value:r.id,order:ticket?.id,label:foods[r.id],badge:pending.length||'',
      icon:'food',enabled:!!(live&&free),lit:!!(showGuide&&free)};
  });
  const prep=list.filter(o=>o.kitchen?.phase==='finish');
  const focus=prep.includes(active)?active:prep[0];
  const right=list.map(o=>{
    const p=kitchenProgress(game,o),r=KITCHEN_RECIPES[o.recipeId];
    const work=['turn','ready','burnt'].includes(p.phase),stock=p.phase==='stock';
    const action=stock?'stock':work?'work':'select';
    const blocked=p.phase==='ready'&&kitchenBlock(game,item,o);
    const label=blocked?'先に'+blocked.priority:p.phase==='heating'?p.label:p.phase==='turn'&&r.station==='stove'?'混ぜる':
      p.phase==='ready'&&r.station==='drink'?'満タン':rightLabels[p.phase];
    const remaining=p.remaining&&Number.isFinite(p.remaining)?' '+Math.ceil(p.remaining)+'分':'';
    return {action,value:stock?plateKey(o):work?r.station:'',order:o.id,
      sub:kitchenNumber(list,o)+' '+foods[r.id],label:label+remaining,
      enabled:live,current:o===active,lit:!blocked&&(work||stock),urgent:p.phase==='burnt'||(work&&p.remaining<=4),
      phase:p.phase};
  });
  const step=focus&&kitchenProgress(game,focus);
  const finish=step?.choices.map(value=>({
    action:'plate',value,label:short[value]??value.replace('を振る',''),icon:'garnish',
    order:focus.id,phase:focus.kitchen.finishStep,lit:showGuide&&step.finish===value,enabled:live
  }))??[];
  return {left,right,finish,head:focus?kitchenNumber(list,focus)+' 番の盛り付け':'調理・取り出し'};
}

// A finger owns its original control and ticket until release. Another finger
// can finish an unrelated dish, but cannot redirect this press to a new guest.
export function handPresses(){
  const pressed=new Map();
  return {
    start(button,event){
      if(button.disabled||event.button!==0)return;
      pressed.set(event.pointerId,{button,key:button._actionKey,x:event.clientX,y:event.clientY});
    },
    cancel(event){pressed.delete(event.pointerId);},
    end(event){
      const start=pressed.get(event.pointerId);
      pressed.delete(event.pointerId);
      if(!start)return;
      const {button,key,x,y}=start;
      if(!button.isConnected||button.disabled)return;
      const next=button._nextFor;
      if(key!==button._actionKey && !(next&&key==='waiting|'+next))return;
      const rect=button.getBoundingClientRect();
      if(Math.hypot(x-event.clientX,y-event.clientY)>16)return;
      const inside=(x,y)=>x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
      if(inside(x,y)&&inside(event.clientX,event.clientY))return button;
    }
  };
}

function illustration(canvas,icon,value){
  const g=canvas.getContext('2d');
  g.clearRect(0,0,64,48);g.imageSmoothingEnabled=false;
  if(icon==='food'){
    if(pantryFood(g,value,32,24,60,48))return true;
    g.save();g.scale(2,2);drawKitchenIcon(g,value);g.restore();return false;
  }
  if(icon==='garnish')return garnishFood(g,value,32,24,58,46);
  g.save();
  if(icon==='ticket'){g.scale(3,3);paperTicket(g,2,3,value);}
  else souvenir(g,7,2,value,2);
  g.restore();return true;
}

export function mountHands(shell,item,cards,activate){
  // The kitchen owns a single ingredient row on its worktop.
  if(item.type==='restaurant')return null;
  const presses=handPresses();
  function side(name,title,count){
    const pad=document.createElement('div');
    pad.className='dw-pad dw-'+name;
    pad.setAttribute('role','group');
    pad.setAttribute('aria-label',(name==='left'?'左手 ':'右手 ')+title);
    pad.innerHTML='<strong></strong><div class="dw-keys"></div>';
    const keys=pad.lastElementChild;
    keys.dataset.count=count;
    const slots=Array.from({length:count},()=>{
      const b=document.createElement('button');
      b.type='button';b.disabled=true;b.className='dw-key';
      b.innerHTML='<canvas width="64" height="48" aria-hidden="true"></canvas><img alt=""><span><small></small><b></b></span><i></i>';
      keys.append(b);
      return {b,canvas:b.children[0],img:b.children[1],sub:b.querySelector('small'),label:b.querySelector('b'),badge:b.lastElementChild};
    });
    const header=pad.firstElementChild;
    header.textContent=title;
    const play=shell.querySelector('.dw-play');
    if(name==='left')play.prepend(pad);else play.append(pad);
    pad.addEventListener('pointerdown',event=>{
      const b=event.target.closest('.dw-key');
      if(!b||b.disabled||event.pointerType!=='touch')return;
      presses.start(b,event);
      b.setPointerCapture(event.pointerId);
      b.dataset.down='true';
    });
    function release(e){
      const b=e.target.closest('.dw-key');
      if(b)delete b.dataset.down;
      presses.cancel(e);
    }
    pad.addEventListener('pointercancel',release);
    pad.addEventListener('lostpointercapture',release);
    pad.addEventListener('pointerup',event=>{
      if(event.pointerType!=='touch')return;
      const b=presses.end(event);
      release(event);
      if(b)activate(b,event);
    });
    // Physical touches already ran on pointerup (including non-primary ones).
    // Preserve keyboard, mouse, stylus and assistive clicks.
    pad.addEventListener('click',event=>{
      if(event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents)event.stopPropagation();
    });
    function paint(actions,nextTitle=title){
      if(header.textContent!==nextTitle)header.textContent=nextTitle;
      slots.forEach(({b,canvas,img,sub,label,badge},i)=>{
        const a=actions[i];
        const src=a?.guest?cards.get(a.guest)?.querySelector('img').getAttribute('src'):'';
        const state=JSON.stringify(a)??'empty';
        if(b._display!==state){
          b._display=state;
          // Allow the right thumb to land just before the left one lifts.
          // This exception only follows the same selected guest, never a new order.
          b._actionKey=a?.current&&a.guest&&a.action!=='hand'&&a.action!=='scan'
            ? 'waiting|'+a.guest : a?[a.action,a.order,a.value,a.phase].join('|'):'';
          b._nextFor=a?.current&&a.guest&&['hand','scan'].includes(a.action)?a.guest:null;
          b.disabled=!a?.enabled;
          b.className='dw-key'+(!a?' empty':'')+(a?.current?' current':'')+(a?.lit?' lit':'')+(a?.urgent?' urgent':'');
          b.dataset.duty=a?.action??'';b.dataset.value=a?.value??'';b.dataset.order=a?.order??'';
          sub.textContent=a?.sub??'';label.textContent=a?.label??'';badge.textContent=a?.badge??'';
          if(a?.icon==='good')label.dataset.mini=miniGood[a.value];
          canvas.hidden=!a?.icon;img.hidden=!src;
          b.setAttribute('aria-label',a?[a.sub,a.label,a.icon==='good'?'在庫 '+a.badge:''].filter(Boolean).join(' '):'空き');
        }
        if(src&&img.getAttribute('src')!==src)img.src=src;
        if(a?.icon&&canvas._icon!==a.icon+a.value&&illustration(canvas,a.icon,a.value))canvas._icon=a.icon+a.value;
      });
    }
    return paint;
  }
  const left=side('left',item.type==='shop'?'商品を取る':'発券',item.type==='shop'?shopShelf(item).length:2);
  const right=side('right',item.type==='shop'?'レジ':'お客さん',item.type==='shop'?2:4);
  return (game,list,current,guide,quick,shopHint)=>{
    const model=handActions(game,item,list,current,guide,quick,shopHint);
    const ticket=item.type==='counter' && current && model.left.find(a=>a.value===current.recipeId);
    left(model.left,ticket?'#'+current.visitorId+'　'+ticket.label+'券':undefined);
    right(model.checkout??model.right,model.head);
  };
}
