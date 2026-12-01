import { CATALOG, SPECIES, W, H, createGame, loadGame, saveGame, upgradeCost as upgradePrice, capacityOf as capacity, monthlyUpkeep as calculateUpkeep, validateBuild, commitBuild, buildCost, upgrade, transfer } from './model.js';
import { advance, bootstrapVisitors, dateParts, dateMinute, isOpen, syncVisitorRoutes, timeRate } from './simulation.js';
import { createScene, equipmentView } from './scene.js';
import { createWalk } from './walk.js';

const $ = id => document.getElementById(id);
const yen = n => '¥' + Math.round(n || 0).toLocaleString('ja-JP');
const signedYen = n => n < 0 ? '−' + yen(-n) : n > 0 ? '+' + yen(n) : yen(0);
const esc = value => String(value ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const initial = loadGame();
let game = initial || createGame();
if (!initial) bootstrapVisitors(game);
const view = {selectedId:null, draft:null, debug:false, zoom:1};
let page = '', stockTab = false, visitorNote = null, walking = false, skipTarget = null;
let lastFrame = null, hudKey = '', draftKey = '', toastTimer, lastSave = 0, backgrounded = document.hidden;
const item = id => game.items.find(e => String(e.id) === String(id));
const savedItem = id => game.stock.find(e => String(e.id) === String(id));
const selected = () => item(view.selectedId);
const tanks = () => game.items.filter(e => CATALOG[e.type]?.capacity);
const monthlyUpkeep = () => calculateUpkeep(game);
const kinds = ['small','medium','large','round','plant','bench','sign','lamp','shop','wall','door','floor'];
const fallbackNames = {clown:'クマノミ',ray:'エイ',shark:'サメ',jelly:'クラゲ',carp:'コイ',tetra:'テトラ',tang:'ナンヨウハギ'};
const fishName = id => SPECIES[id]?.name || fallbackNames[id] || String(id);
function thumb(type, equipment=null, cls='') {
  if (type === 'floor') return '<span class="floor-swatch '+cls+'" aria-hidden="true"></span>';
  const { key, flip, shear } = equipmentView(type, equipment?.rot ?? 0);
  const dir = flip ? -1 : 1;
  return '<span class="equipment-thumb '+cls+'" aria-hidden="true">'
    +'<img src="./assets/'+esc(key)+'.webp" alt="" data-shear="'+shear
    +'" style="transform:matrix('+dir+','+(dir*shear)+',0,1,0,0)"></span>';
}
// Fit the projected sprite (including its raised and lowered corners) inside the menu slot.
document.addEventListener('load', event => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-shear')) return;
  const height = img.naturalHeight + Math.abs(Number(img.dataset.shear)) * img.naturalWidth;
  if (height > 0) img.style.setProperty('--projected-ratio', img.naturalWidth / height);
}, true);
const btn = (action,label,cl='',attrs='') => '<button type="button" class="btn '+cl+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';
const row = (key,val) => '<div class="row"><span>'+key+'</span><strong>'+val+'</strong></div>';
const title = (text,body,back='') => '<header class="panel-head"><h2 class="panel-title">'+text+'</h2><button class="close" type="button" aria-label="閉じる" data-action="close">×</button></header><div class="panel-body">'+(back?btn(back,'戻る','back-btn'):'')+body+'</div>';
const speciesCounts = a => { const counts=new Map(); for(const s of a||[])counts.set(s,(counts.get(s)||0)+1); return counts; };
function toast(text) {
  const e=$('toast'); e.textContent=text; e.hidden=false; e.classList.add('show','visible');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>{e.classList.remove('show','visible');e.hidden=true;},3300);
}
const MANUAL_KEY = 'shuu-aquarium-game:prototype:manual:1';
function readCheckpoint(){
  return loadGame({getItem:()=>localStorage.getItem(MANUAL_KEY)}) || loadGame();
}
function storeGame(announce=false) {
  if(game.bankrupt){if(announce)toast('営業終了前のセーブを保持しています');return;}
  try {
    const result=saveGame(game);
    if(result===false || (typeof result==='string' && result))throw new Error();
    if(announce){localStorage.setItem(MANUAL_KEY,JSON.stringify(game));toast('現在の展示と経営状況を保存したよ');}
  } catch { if(announce)toast('このブラウザでは保存できません'); }
}
function closePanel(){page='';view.selectedId=null;visitorNote=null;renderPanel();}
function clearDraft(){view.draft=null;draftKey='';renderDraft();}
function setPage(p){clearDraft();page=p;visitorNote=null;if(!['detail','fish'].includes(p))view.selectedId=null;renderPanel();}
function select(id){
  if(!item(id)){closePanel();return;}
  view.selectedId=id;page='detail';visitorNote=null;renderPanel();
}
const scene=createScene($('world'),{
  getState:()=>game,getView:()=>view,onPick:select,
  onCell:(x,y)=>{if(view.draft && view.draft.kind!=='remove'){view.draft.x=x;view.draft.y=y;renderDraft();}},
  onVisitor:id=>{const v=game.visitors.find(a=>String(a.id)===String(id));if(!v)return;view.selectedId=null;visitorNote=v.thought||'どの水槽から見ようかな。';page='visitor';renderPanel();},
  onZoom:z=>{view.zoom=Math.min(1.8,Math.max(.7,z));}
});
const walk=createWalk($('walk-canvas'),{getState:()=>game,onExit:()=>exitWalk()});
function enterWalk(){
  if(walking)return;closePanel();clearDraft();skipTarget=null;walking=true;$('walk-layer').hidden=false;
  document.body.classList.add('is-walking');walk.enter();navState();
}
function exitWalk(){
  if(!walking)return;walk.leave();walking=false;$('walk-layer').hidden=true;document.body.classList.remove('is-walking');navState();storeGame();
}
function navState(){
  const active=walking?'walk':view.draft?'build':({build:'build',animals:'animals',fish:'animals',facilities:'facilities',staff:'staff',finance:'finance',detail:'facilities',skip:'finance'})[page];
  document.querySelectorAll('[data-menu]').forEach(b=>{const ok=b.dataset.menu===active;b.classList.toggle('selected',ok);b.setAttribute('aria-pressed',String(ok));});
  const dbg=document.querySelector('[data-action="debug"]');if(dbg){dbg.classList.toggle('selected',view.debug);dbg.setAttribute('aria-pressed',String(view.debug));}
}
function setHud(){
  const d=dateParts(game.minute),open=isOpen(game),speed=skipTarget!==null?'skip':game.speed;
  const key=[game.minute,game.cash,game.profit,game.visitors.length,speed,open].join('|');if(key===hudKey)return;hudKey=key;
  $('date').textContent=d.year+'年 '+d.month+'月'+d.day+'日';
  $('time').textContent=String(d.hour).padStart(2,'0')+':'+String(d.minute).padStart(2,'0');
  $('cash').textContent=yen(game.cash);$('profit').textContent=signedYen(game.profit);
  $('profit').classList.toggle('negative',game.profit<0);
  $('count').textContent=game.visitors.length+'人';$('open-status').textContent=open?'営業中':'閉館中';
  $('open-status').classList.toggle('closed',!open);
  document.querySelectorAll('[data-speed]').forEach(b=>{const yes=Number(b.dataset.speed)===speed;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',String(yes));});
}
function catalog(){
  const tabs='<div class="panel-tabs">'+btn('catalog','建築素材',stockTab?'':'primary')+btn('stocks','ストック '+game.stock.length,stockTab?'primary':'')+'</div>';
  if(stockTab){
    return tabs+(game.stock.length?'<div class="tiles">'+game.stock.map(e=>'<button class="tile" data-reuse="'+esc(e.id)+'">'+thumb(e.type,e)+'<strong>'+esc(CATALOG[e.type].name)+'</strong><small>再設置 ¥0</small></button>').join('')+'</div>':'<p class="note">撤去した設備をここから再設置できるよ。</p>');
  }
  return tabs+'<div class="tiles">'+kinds.map(k=>'<button class="tile" data-build="'+k+'">'+thumb(k)+'<strong>'+esc(CATALOG[k].name)+'</strong><small>'+yen(CATALOG[k].price)+'</small></button>').join('')+'</div>';
}
function detail(e){
  const c=CATALOG[e.type],cap=capacity(e);
  let s='<div class="item-preview">'+thumb(e.type,e,'panel-img')+'</div>';
  if(c.capacity)s+=row('展示生体',(e.fish||[]).length+' 匹')+row('飼育可能容量',cap+' 匹')+row('水質タイプ',waterName(c.water))+row('水質',esc(e.quality??100)+'％');
  s+=row('耐久度',Math.round(e.durability??100)+'％')+row('設備レベル','Lv.'+e.level)+row('月間維持費',yen(c.upkeep));
  s+='<div class="actions">'+(c.capacity?btn('fish','生体管理','primary'):'')+btn('upgrade','設備強化')+btn('move','移設')+btn('turn','向き変更')+btn('remove','撤去・ストック','danger')+'</div>';
  return title(esc(c.name),s);
}
function waterName(w){return ({sea:'海水',salt:'海水',fresh:'淡水',brackish:'汽水'})[w]||esc(w)||'海水';}
function animals(){
  const list=tanks().map(e=>'<button class="facility-row" data-fish-tank="'+esc(e.id)+'">'+thumb(e.type,e)+'<span>'+esc(CATALOG[e.type].name)+'</span><strong>'+e.fish.length+' 匹</strong></button>').join('');
  return '<div class="section-title">展示水槽</div>'+list+'<div class="section-title">予備水槽 · '+game.reserve.length+' 匹</div>'+fishSummary(game.reserve);
}
function fishSummary(a){return [...speciesCounts(a)].map(([k,n])=>row(esc(fishName(k)),n+' 匹')).join('')||'<p class="note">生体はいません。</p>';}
function fishPanel(e){
  const list=(a,dir)=>[...speciesCounts(a)].map(([k,n])=>'<div class="row"><span>'+esc(fishName(k))+' × '+n+'</span>'+btn('transfer',dir==='out'?'予備へ':'展示へ','', 'data-fish="'+esc(k)+'" data-dir="'+dir+'"')+'</div>').join('')||'<p class="note">生体はいません。</p>';
  return title(esc(CATALOG[e.type].name)+'の生体','<div class="section-title">展示中 · '+e.fish.length+' / '+capacity(e)+'</div>'+list(e.fish,'out')+'<div class="section-title">予備水槽</div>'+list(game.reserve,'in'),'detail');
}
function finances(){
  let s=row('現金残高',yen(game.cash))+row('当月売上',yen(game.revenue))+row('当月支出',yen(game.expenses))+row('当月利益',signedYen(game.profit))+row('設備の月間維持費',yen(monthlyUpkeep()))+row('営業時間','09:00 – 18:00');
  if(game.monthlyReport){const r=game.monthlyReport;s+='<div class="section-title">'+r.year+'年 '+r.month+'月の決算</div>'+row('月間利益',signedYen(r.profit))+row('月末残高',yen(r.cash));}
  if(game.lastEvent)s+='<p class="note">'+esc(game.lastEvent.message)+'</p>';
  s+='<div class="actions">'+btn('skip','指定日まで進める')+btn('save','保存')+btn('load','セーブを読み込む')+'</div>';return s;
}
function dayForm(){
  const next=dateParts((Math.floor(game.minute/1440)+1)*1440);
  return '<form id="skip-form"><div class="day-fields">'+[['年','year',next.year,1,9999],['月','month',next.month,1,12],['日','day',next.day,1,31]].map(([label,k,val,min,max])=>'<label><input type="number" name="'+k+'" value="'+val+'" min="'+min+'" max="'+max+'" required inputmode="numeric">'+label+'</label>').join('')+'</div><p class="note">指定日の午前9時まで進める。重大なトラブルが起きたら、その時点で停止。</p><button class="btn primary" type="submit">スキップ開始</button></form>';
}
function renderPanel(){
  const p=$('panel');p.dataset.page=page;p.hidden=!page;navState();if(!page){p.replaceChildren();return;}
  let html='';
  if(page==='build')html=title('建築',catalog());
  else if(page==='detail' && selected())html=detail(selected());
  else if(page==='fish' && selected())html=fishPanel(selected());
  else if(page==='animals')html=title('生体管理',animals());
  else if(page==='facilities')html=title('施設一覧',game.items.filter(e=>!['floor','wall'].includes(e.type)).map(e=>'<button class="facility-row" data-select="'+esc(e.id)+'">'+thumb(e.type,e)+'<span>'+esc(CATALOG[e.type].name)+'</span><small>Lv.'+e.level+'</small></button>').join(''));
  else if(page==='staff')html=title('スタッフ',staffInfo());
  else if(page==='finance')html=title('経営',finances());
  else if(page==='skip')html=title('指定日までスキップ',dayForm(),'finance');
  else if(page==='visitor')html=title('来館者の感想','<blockquote class="thought">'+esc(visitorNote)+'</blockquote>');
  else if(page==='upgrade' && selected()){const e=selected();html=title('設備強化',row('対象',esc(CATALOG[e.type].name))+row('レベル',e.level+' → '+(e.level+1))+row('強化費',yen(upgradePrice(e)))+'<div class="actions">'+btn('do-upgrade','強化する','primary')+btn('detail','取消')+'</div>');}
  else if(page==='load')html=title('セーブを読み込む','<p class="note">このブラウザに保存した館内と日時に戻る。</p><div class="actions">'+btn('do-load','読み込む','primary')+btn('finance','取消')+'</div>');
  else {closePanel();return;}p.innerHTML=html;p.scrollTop=0;
}
function firstSpot(d){
  const mx=Math.round(W*.55),my=Math.round(H*.65),positions=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)positions.push({x,y});
  positions.sort((a,b)=>Math.abs(a.x-mx)+Math.abs(a.y-my)-Math.abs(b.x-mx)-Math.abs(b.y-my));
  for(const pt of positions){Object.assign(d,pt);if(!validateBuild(game,d))return;}d.x=mx;d.y=my;
}
function beginDraft(kind,type,e=null){
  const d={kind,type,x:e?.x??0,y:e?.y??0,rot:e?.rot??0};if(e)d.id=e.id;
  if(kind==='new'||kind==='stock')firstSpot(d);
  if(kind==='rotate'){d.kind='move';d.rot=(d.rot+1)%4;}
  view.draft=d;page='';view.selectedId=null;renderPanel();renderDraft();
}
function renderDraft(){
  const d=view.draft,b=$('draftbar');b.hidden=!d;if(!d){b.replaceChildren();return;}
  const problem=validateBuild(game,d),price=buildCost(game,d);
  const key=JSON.stringify([d,problem,price]);if(key===draftKey)return;draftKey=key;
  const nm=esc(CATALOG[d.type].name),names={new:'仮置き',move:'移設・回転',remove:'撤去',stock:'再設置'};
  const feeLabel=d.kind==='remove'?'撤去費':'予定額';
  b.innerHTML='<div class="draft-copy"><strong>'+nm+' · '+names[d.kind]+'</strong><span>'+feeLabel+' '+yen(price.cost)+'　維持費 '+signedYen(price.upkeep)+'/月</span><small class="'+(problem?'invalid':'')+'">'+(problem?esc(problem):d.kind==='remove'?'設備はストック、生体は予備水槽へ':'配置したい床をタップ')+'</small></div><div class="draft-buttons">'+(d.kind!=='remove'?btn('rotate','回転'):'')+btn('cancel','取消')+btn('confirm','確定','primary',problem?'disabled':'')+'</div>';
}
function submitDraft(){
  const d=view.draft;if(!d)return;const err=commitBuild(game,d);if(err){toast(err);renderDraft();return;}
  syncVisitorRoutes(game);clearDraft();navState();setHud();storeGame();toast(d.kind==='remove'?'設備をストックに移したよ':d.kind==='move'?'配置を更新したよ':'設備を設置したよ');
}
function staffInfo(){
  const staff=game.staff||[];
  return row('在籍スタッフ',staff.length+' 人')+staff.map(s=>row(esc(s.role),esc(s.name))).join('')+'<p class="note">試作では初期スタッフを配置。雇用・研修と日常業務の詳細は今後追加予定。</p>';
}
function doAction(action,b){
  const e=selected();
  switch(action){
    case 'close':closePanel();break;
    case 'catalog':stockTab=false;renderPanel();break;
    case 'stocks':stockTab=true;renderPanel();break;
    case 'detail':if(e)select(e.id);break;
    case 'fish':if(e){page='fish';renderPanel();}break;
    case 'transfer':if(e){const err=transfer(game,e.id,b.dataset.fish,b.dataset.dir);if(err)toast(err);else storeGame();renderPanel();}break;
    case 'upgrade':if(e){page='upgrade';renderPanel();}break;
    case 'do-upgrade':if(e){const err=upgrade(game,e.id);if(err)toast(err);else{storeGame();toast('設備レベルが上がったよ');}page='detail';renderPanel();setHud();}break;
    case 'move':case 'turn':case 'remove':if(e)beginDraft(action==='turn'?'rotate':action,e.type,e);break;
    case 'rotate':if(view.draft){view.draft.rot=(view.draft.rot+1)%4;renderDraft();}break;
    case 'cancel':clearDraft();navState();break;
    case 'confirm':submitDraft();break;
    case 'zoom-in':case 'zoom-out':view.zoom=Math.max(.7,Math.min(1.8,view.zoom+(action==='zoom-in'?.15:-.15)));break;
    case 'debug':view.debug=!view.debug;navState();toast(view.debug?'判定表示 · 緑は通路、赤は障害物':'判定表示を終了');break;
    case 'save':storeGame(true);break;
    case 'load':setPage('load');break;
    case 'do-load':{const s=readCheckpoint();if(!s){toast('読み込めるセーブが見つかりません');break;}game=s;skipTarget=null;lastFrame=null;clearDraft();scene.resetCamera?.();closePanel();setHud();toast('セーブを読み込んだよ');break;}
    case 'finance':setPage('finance');break;
    case 'skip':if(game.bankrupt){toast('この経営は終了しました');break;}setPage('skip');break;
    case 'exit-walk':exitWalk();break;
  }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-speed')){
    if(game.bankrupt){toast('この経営は終了しました');return;}
    skipTarget=null;game.speed=Number(b.dataset.speed);lastFrame=null;setHud();return;
  }
  if(b.dataset.menu){
    if(b.dataset.menu==='walk'){enterWalk();return;}
    if(walking)exitWalk();if(page===b.dataset.menu){closePanel();return;}
    if(b.dataset.menu==='build')stockTab=false;
    setPage(b.dataset.menu);return;
  }
  if(b.dataset.build){beginDraft('new',b.dataset.build);return;}
  if(b.dataset.reuse){const obj=savedItem(b.dataset.reuse);if(obj)beginDraft('stock',obj.type,obj);return;}
  if(b.dataset.select){const obj=item(b.dataset.select);if(obj){select(obj.id);scene.centerOn?.(obj.id);}return;}
  if(b.dataset.fishTank){const obj=item(b.dataset.fishTank);if(obj){page='fish';view.selectedId=obj.id;renderPanel();}return;}
  if(b.dataset.action)doAction(b.dataset.action,b);
});
document.addEventListener('submit',ev=>{
  if(ev.target.id!=='skip-form')return;ev.preventDefault();const f=new FormData(ev.target);
  const t=dateMinute(Number(f.get('year')),Number(f.get('month')),Number(f.get('day')))+540;
  if(!Number.isFinite(t)||t<=game.minute){toast('現在より後の、実在する日付を選んでね');return;}
  skipTarget=t;game.speed=1;closePanel();toast('指定日へ進行中 · 停止ボタンで中断できるよ');lastFrame=null;setHud();
});
document.addEventListener('keydown',ev=>{
  if(ev.target.closest('input,select,textarea'))return;
  if(ev.key==='Escape'){if(walking)exitWalk();else if(view.draft){clearDraft();navState();}else closePanel();}
  if((ev.key==='r'||ev.key==='R')&&view.draft){view.draft.rot=(view.draft.rot+1)%4;renderDraft();}
});
document.addEventListener('visibilitychange',()=>{
  backgrounded=document.hidden;lastFrame=null;
  if(backgrounded){skipTarget=null;storeGame();}
});
window.addEventListener('pagehide',()=>{storeGame();});
function frame(now){
  const delta=lastFrame===null?0:Math.max(0,(now-lastFrame)/1000);lastFrame=now;
  if(!backgrounded && !game.bankrupt){
    const skipping=skipTarget!==null;
    const amount=skipping?Math.min(720,Math.max(0,skipTarget-game.minute-(game.clockFraction||0))):delta*timeRate(walking?'walk':'management')*game.speed;
    if(amount>0){
      const res=advance(game,amount,{stopOnEvent:skipping||game.speed>1});
      if(res.event){skipTarget=null;toast(res.event);storeGame();}
      else if(skipping && game.minute>=skipTarget){skipTarget=null;game.speed=0;storeGame();toast('指定日の午前9時に到着');}
    }
    if(game.bankrupt){game.speed=0;skipTarget=null;setPage('finance');toast('月末の現金不足により経営を終了しました');}
    if(now-lastSave>=12000){storeGame();lastSave=now;}
  }
  if(walking)walk.draw(now);else scene.draw(now);
  setHud();if(view.draft && now-lastDraftCheck>=300){renderDraft();lastDraftCheck=now;}
  if(page==='finance' && now-lastPanelCheck>=1600){
    const p=$('panel').querySelector('.panel-body');const top=p?.scrollTop||0;
    if(!p?.contains(document.activeElement)){renderPanel();const n=$('panel').querySelector('.panel-body');if(n)n.scrollTop=top;}
    lastPanelCheck=now;
  }
  requestAnimationFrame(frame);
}
let lastDraftCheck=0,lastPanelCheck=0;
renderPanel();renderDraft();setHud();requestAnimationFrame(frame);
