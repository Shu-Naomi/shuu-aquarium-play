import { variantName } from './harbor-rules.js';
import { dateParts } from './simulation.js';
import { EQUIPMENT } from './economy.js';
import { SPECIES } from './species-catalog.js';
import { RECENT_VOICES } from './guest-voices.js';
import { paintGuestPicture, postcardPNG } from './guest-picture.js';

function voiceDate(minute){
  const d=dateParts(minute), pad=n=>String(n).padStart(2,'0');
  return d.year+'年目 '+d.month+'月'+d.day+'日 '+pad(d.hour)+':'+pad(d.minute);
}

const headings={hall:'最初の展示を楽しみに',empty:'空の水槽で',crowd:'人だかりの向こう',care:'気になる様子',
  star:'会いたかった一匹',round:'丸いガラス越しに',large:'大水槽の前で',fish:'水槽の前で'};

// The destination is decided from the current hall. A recollection never
// restores a fish or equipment that has since been moved or sold.
export function voiceDestination(state,note,next){
  const tank=note?.target && state.items.find(e=>e.id===note.target && e.type===note.type);
  if(next.type || next.action==='setup')return {label:next.label,action:'guide-next'};
  if(!state.hasOpened)return {label:'開館の準備',action:'opening'};
  if(next.action==='guide-tank'){
    const stored=state.stock.some(e=>EQUIPMENT[e.type]?.capacity && !e.insertOnly);
    return {label:stored?'水槽を戻す ¥0':'超小型を仮置き',action:'guide-next'};
  }
  if(!['stamp-book','guide-desk'].includes(next.action))return {label:next.label,action:'guide-next'};
  if(tank)return {label:note.kind==='care'?'飼育状況を見る':'今の水槽へ',action:'tank',id:tank.id};
  return {label:'今の水槽一覧',action:'facilities'};
}

export function createGuestPostcard(onAction){
  const el=id=>document.getElementById(id);
  const panel=el('guest-voices'), hall=el('aquarium'), picture=el('voice-picture');
  const field=(id,value)=>{el('voice-'+id).textContent=value;};
  const btn=action=>panel.querySelector('[data-voice="'+action+'"]');
  const nav=panel.querySelector('nav');
  const print=btn('print');
  field('limit','最初の1件と直近'+RECENT_VOICES+'件を保存');
  let state,guide,previous,records,index,artFrame,card,destination;

  function paint(start){
    const note=records[index];
    if(paintGuestPicture(picture,note)){
      print.disabled=!note;
      picture.removeAttribute('aria-busy');
    }else if(performance.now()-start<5000){
      artFrame=requestAnimationFrame(()=>paint(start));
    }else{
      field('status','絵を読み込めなかったよ。感想はそのまま読めるよ。');
      picture.removeAttribute('aria-busy');
    }
  }

  function show(position){
    index=position;
    const note=records[index];
    const venue=state.aquariumName||'潮音水族館';
    const when=note?voiceDate(note.minute):voiceDate(state.minute);
    const seal=note?(index===0?'最初の記録':index===records.length-1?'最新の声':'観覧の記録'):'記録待ち';
    const heading=note?(variantName(note)??SPECIES[note.species]?.name??headings[note.kind]):'次のお客さんを待っています';
    const thought=note?.thought??(state.hasOpened?'新しく届いた展示の感想をここに残すよ。':'開館したら、展示を見たお客さんの声がここに届くよ。');
    card={venue,when,seal,heading,thought};
    nav.hidden=records.length<2;
    btn('first').disabled=btn('older').disabled=index<=0;
    btn('last').disabled=btn('newer').disabled=index===records.length-1;
    field('page',(index+1)+' / '+records.length);
    field('date',when);field('seal',seal);field('heading',heading);
    field('message',note?'「'+thought+'」':thought);
    field('caption',note?(note.ageGroup==='child'?'子ども':'大人')+'のお客さん　·　'+(EQUIPMENT[note.type]?.name??'受付前'):venue);
    field('status','');
    destination=voiceDestination(state,note,guide.next);
    btn('visit').textContent=destination.label;
    btn('plan').hidden=!!guide.next.type || guide.next.action==='tank-catalog';
    print.hidden=!note;print.disabled=true;
    cancelAnimationFrame(artFrame);
    picture.getContext('2d').clearRect(0,0,picture.width,picture.height);
    picture.setAttribute('aria-busy','true');
    paint(performance.now());
  }
  function open(game,currentGuide,summary,trigger){
    if(!panel.hidden || hall.inert || !currentGuide || game.mode!=='management')return;
    state=game;guide=currentGuide;previous=trigger;
    records=state.venueGrowth.guestVoices??[];
    const {visitors,finance}=summary;
    const yen=value=>(value<0?'−':'')+'¥'+Math.abs(value).toLocaleString('ja-JP');
    field('visits',visitors.today==null?'未集計':visitors.today+'人');
    field('profit',yen(finance.bookedProfit));
    field('available',yen(finance.available));
    hall.inert=true;panel.hidden=false;
    show(records.length-1);
    btn('close').focus({preventScroll:true});
  }
  function close(){
    cancelAnimationFrame(artFrame);
    panel.hidden=true;hall.inert=false;
    previous?.focus({preventScroll:true});
    state=guide=records=previous=card=null;
  }
  function flip(action){
    const pos={older:index-1,newer:index+1,first:0,last:records.length-1}[action];
    if(!Number.isInteger(pos)||pos===index||pos<0||pos>=records.length)return;
    const focused=document.activeElement;
    show(pos);
    if(focused?.disabled)btn(index===0?'newer':'older').focus({preventScroll:true});
  }
  function save(){
    if(!records[index] || print.disabled)return;
    try{
      const link=document.createElement('a');
      link.download='潮音水族館-お客さんの声-'+records[index].minute+'-'+(index+1)+'.png';
      link.href=postcardPNG(picture,card);
      link.click();
      field('status','絵はがきの保存をブラウザに頼んだよ。');
    }catch{
      field('status','画像を作れなかったよ。館の記録はそのままだよ。');
    }
  }
  panel.addEventListener('click',event=>{
    event.stopPropagation();
    const action=event.target.closest('button')?.dataset.voice;
    if(!action)return;
    if(action==='print'){save();return;}
    if(action==='close'){close();return;}
    if(['visit','plan','finance'].includes(action)){
      const target=action==='visit'?destination:{action:action==='plan'?'tank-catalog':'finance'};
      close();onAction(target);return;
    }
    flip(action);
  });
  panel.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='Tab'){
      event.preventDefault();
      const controls=[...panel.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
      const i=controls.indexOf(document.activeElement);
      controls[(i+controls.length+(event.shiftKey?-1:1))%controls.length].focus();
    }else if(event.key==='Escape'){event.preventDefault();close();}
    else{
      const action={ArrowLeft:'older',ArrowRight:'newer',Home:'first',End:'last'}[event.key];
      if(action){event.preventDefault();flip(action);}
    }
  });
  return {open,get visible(){return !panel.hidden;}};
}
