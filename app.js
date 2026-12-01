import { CATALOG, SPECIES, AQUARIUM_NAME_LIMIT, nameAquarium, createGame, createSampleGame, loadGame, saveGame, landBounds, nextExpansion, expandLand, salePrice, sellStock, upgradeCost as upgradePrice, capacityOf as capacity, monthlyUpkeep as calculateUpkeep, validateBuild, commitBuild, buildCost, upgrade, transfer } from './model.js';
import { advance, bootstrapVisitors, dateParts, dateMinute, isOpen, openingReadiness, openingChecklist, startBusiness, setAdmission, visitorSatisfaction, syncVisitorRoutes, timeRate } from './simulation.js';
import { BUILD_TYPES, PRICE_BOOK } from './economy.js';
import { SUPPLIER_OFFERS, buyLivestock } from './livestock.js';
import { staffControls, financeControls, handleOperation } from './operations.js';
import { createScene, equipmentView, equipmentAsset } from './scene.js';
import { createWalk } from './walk.js';

const $ = id => document.getElementById(id);
const yen = n => '¥' + Math.round(n || 0).toLocaleString('ja-JP');
const signedYen = n => n < 0 ? '−' + yen(-n) : n > 0 ? '+' + yen(n) : yen(0);
const esc = value => String(value ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const SLOT_PREFIX = 'shuu-aquarium-game:maps:';
const LEGACY_AUTO = 'shuu-aquarium-game:prototype:1';
const LEGACY_MANUAL = 'shuu-aquarium-game:prototype:manual:1';
const mapNames = { player:'自分の水族館', sample:'開発者用サンプル', legacy:'v0.1.1の水族館' };
const slotKey = (name, checkpoint='auto') => SLOT_PREFIX + name + ':' + checkpoint;
function rememberedMap() {
  try { return localStorage.getItem(SLOT_PREFIX + 'active'); } catch { return null; }
}
function loadSlot(name, checkpoint='auto') {
  return loadGame(undefined, slotKey(name, checkpoint)) ||
    (name === 'legacy' ? loadGame(undefined, checkpoint === 'manual' ? LEGACY_MANUAL : LEGACY_AUTO) : null);
}
const hasLegacy = !!(loadSlot('legacy') || loadSlot('legacy','manual'));
let slot = rememberedMap();
if (!Object.hasOwn(mapNames, slot) || (slot==='legacy' && !hasLegacy)) slot = hasLegacy ? 'legacy' : 'player';
function openSlot(name) {
  const stored = loadSlot(name) || loadSlot(name, 'manual');
  if (stored) return stored;
  if (name !== 'sample') return createGame();
  const sample = createSampleGame();
  bootstrapVisitors(sample);
  return sample;
}
let game = openSlot(slot);
const view = {selectedId:null, draft:null, debug:false, zoom:1};
let page = '', buildTab = 'catalog', stockId = null, offerSpecies = '', expansionLevel = null, visitorNote = null, walking = false, skipTarget = null;
let lastFrame = null, hudKey = '', draftKey = '', toastTimer, lastSave = 0, backgrounded = document.hidden;
const item = id => game.items.find(e => String(e.id) === String(id));
const savedItem = id => game.stock.find(e => String(e.id) === String(id));
const selected = () => item(view.selectedId);
const tanks = () => game.items.filter(e => CATALOG[e.type]?.capacity);
const monthlyUpkeep = () => calculateUpkeep(game);
const preparing = () => !game.hasOpened && !game.bankrupt;
const entrancePrompt = 'まず入口を設置してください';
const fallbackNames = {clown:'クマノミ',ray:'エイ',shark:'サメ',jelly:'クラゲ',carp:'コイ',tetra:'テトラ',tang:'ナンヨウハギ'};
const fishName = id => SPECIES[id]?.name || fallbackNames[id] || String(id);
function thumb(type, equipment=null, cls='') {
  if (CATALOG[type]?.layer === 'floor') {
    const material = type === 'path' ? 'path-swatch' : 'mosaic-swatch';
    return '<span class="floor-swatch '+material+' '+cls+'" aria-hidden="true"></span>';
  }
  const rot = equipment?.rot ?? 0;
  const { flip, shear } = equipmentView(type, rot);
  const dir = flip ? -1 : 1;
  return '<span class="equipment-thumb '+cls+'" aria-hidden="true">'
    +'<img src="'+esc(equipmentAsset(type,rot))+'" alt="" data-shear="'+shear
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
function readCheckpoint(){
  return loadSlot(slot,'manual') || loadSlot(slot);
}
function storeGame(announce=false) {
  if(game.bankrupt){if(announce)toast('営業終了前のセーブを保持しています');return true;}
  const saved = saveGame(game,undefined,slotKey(slot)) && (!announce || saveGame(game,undefined,slotKey(slot,'manual')));
  if(announce)toast(saved ? mapNames[slot]+'を保存したよ' : 'このブラウザでは保存できません');
  return saved;
}
function showMap(state){
  game=state;skipTarget=null;lastFrame=null;hudKey='';buildTab='catalog';offerSpecies='';view.zoom=1;
  clearDraft();closePanel();scene.resetCamera?.();resumeSetup();setHud();
}
function switchMap(name){
  if(!Object.hasOwn(mapNames,name) || (name==='legacy'&&!hasLegacy))return;
  if(name===slot){closePanel();return;}
  if(!storeGame()){toast('現在の水族館を保存できなかったので、切替を中止したよ');return;}
  const state=openSlot(name);
  try{localStorage.setItem(SLOT_PREFIX+'active',name);}catch{toast('このブラウザでは保存できません');return;}
  slot=name;showMap(state);storeGame();toast(mapNames[name]+'に切り替えたよ');
}
function restartMap(){
  if(slot==='legacy')return;
  const fresh = slot==='sample' ? createSampleGame() : createGame();
  if(slot==='sample')bootstrapVisitors(fresh);
  if(!saveGame(fresh,undefined,slotKey(slot))){toast('このブラウザでは保存できません');return;}
  showMap(fresh);toast(slot==='sample'?'サンプルを初期配置に戻したよ':'更地で新しい経営を始めたよ');
}
function closePanel(){page='';view.selectedId=null;visitorNote=null;renderPanel();}
function clearDraft(){view.draft=null;draftKey='';renderDraft();}
function setPage(p){clearDraft();page=p;visitorNote=null;if(!['detail','fish'].includes(p))view.selectedId=null;renderPanel();}
function resumeSetup(){
  if(game.setupStage==='name'){setPage('name');return;}
  if(game.setupStage==='entrance')beginDraft('new','door');
}
function select(id){
  if(!item(id)){closePanel();return;}
  view.selectedId=id;page='detail';visitorNote=null;renderPanel();
}
const scene=createScene($('world'),{
  getState:()=>game,getView:()=>view,onPick:select,
  onCell:(x,y)=>{
    const d=view.draft;
    if(!d || d.kind==='remove')return;
    if(d.type==='door' && (x!==d.x || y!==d.y)){
      const {w,h}=landBounds(game);
      if(game.setupStage==='entrance' && (x<0 || y<0 || x>=w || y>=h)){
        toast('敷地の枠に接するマスをタップしてね');return;
      }
      const sides=[y===0,x===w-1,y===h-1,x===0];
      const inward=sides.indexOf(true);
      if(inward>=0 && !sides[d.rot])d.rot=inward;
    }
    d.x=x;d.y=y;renderDraft();
  },
  onVisitor:id=>{const v=game.visitors.find(a=>String(a.id)===String(id));if(!v)return;view.selectedId=null;visitorNote=v.thought||'どの水槽から見ようかな。';page='visitor';renderPanel();},
  onZoom:z=>{view.zoom=Math.min(1.8,Math.max(.7,z));}
});
const walk=createWalk($('walk-canvas'),{getState:()=>game,onExit:()=>exitWalk()});
function enterWalk(){
  if(walking || game.setupStage!=='ready')return;closePanel();clearDraft();skipTarget=null;walking=true;$('walk-layer').hidden=false;
  document.body.classList.add('is-walking');walk.enter();navState();
}
function exitWalk(){
  if(!walking)return;walk.leave();walking=false;$('walk-layer').hidden=true;document.body.classList.remove('is-walking');navState();storeGame();
}
function navState(){
  const active=walking?'walk':view.draft?'build':({build:'build',expand:'build',sell:'build',animals:'animals',fish:'animals',supplier:'animals',purchase:'animals',facilities:'facilities',staff:'staff',finance:'finance',maps:'finance',restart:'finance',opening:'finance',noStaff:'finance',fares:'finance',detail:'facilities',skip:'finance'})[page];
  const customName=slot==='player' && game.aquariumName;
  const headerName=customName || '潮音水族館';
  $('venue-title').textContent=headerName;
  $('venue-title').title=headerName;
  $('venue-subtitle').textContent=customName?'AQUARIUM':'SHIONE AQUARIUM';
  $('map-name').textContent=mapNames[slot];
  $('map-switch').title=mapNames[slot]+' · 水族館の切替';
  const setup=game.setupStage!=='ready';
  const missingAccess=game.hasOpened && !game.bankrupt && !!openingReadiness(game);
  const prompt=$('start-building');
  prompt.hidden=(!preparing() && !missingAccess) || !!(page || view.draft || walking);
  prompt.textContent=setup?(game.setupStage==='name'?'館名を決める':entrancePrompt):missingAccess?'営業条件を確認':'営業開始';
  prompt.dataset.action=setup?'setup':'opening';
  for(const b of document.querySelectorAll('[data-menu]')){
    const ok=b.dataset.menu===active;
    b.disabled=setup && !['build','finance'].includes(b.dataset.menu);
    b.classList.toggle('selected',ok);b.setAttribute('aria-pressed',String(ok));
  }
  const dbg=document.querySelector('[data-action="debug"]');if(dbg){dbg.classList.toggle('selected',view.debug);dbg.setAttribute('aria-pressed',String(view.debug));}
}
function setHud(){
  const d=dateParts(game.minute),open=isOpen(game),locked=preparing(),missingAccess=game.hasOpened && !!openingReadiness(game),speed=locked?0:skipTarget!==null?'skip':game.speed;
  const key=[game.minute,game.cash,game.profit,game.visitors.length,speed,open,locked,missingAccess,game.bankrupt].join('|');if(key===hudKey)return;hudKey=key;
  $('date').textContent=d.year+'年 '+d.month+'月'+d.day+'日';
  $('time').textContent=String(d.hour).padStart(2,'0')+':'+String(d.minute).padStart(2,'0');
  $('cash').textContent=yen(game.cash);$('profit').textContent=signedYen(game.profit);
  $('profit').classList.toggle('negative',game.profit<0);
  $('count').textContent=game.visitors.length+'人';$('open-status').textContent=game.bankrupt?'営業終了':missingAccess?'設備不足':locked?'開館準備':open?'営業中':'閉館中';
  $('open-status').classList.toggle('closed',!open);
  document.querySelector('.pace [data-action="skip"]').disabled=locked || game.bankrupt;
  document.querySelectorAll('[data-speed]').forEach(b=>{b.disabled=locked || game.bankrupt;const yes=Number(b.dataset.speed)===speed;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',String(yes));});
}
function catalog(){
  const tabs='<div class="panel-tabs">'+[['catalog','建築素材'],['stocks','ストック '+game.stock.length],['land','土地拡張'],['prices','価格表']].map(([action,label])=>btn(action,label,buildTab===action?'primary':'','aria-pressed="'+(buildTab===action)+'"')).join('')+'</div>';
  if(buildTab==='prices'){
    function prices(entries){
      return '<table class="price-table"><thead><tr><th scope="col">設備</th><th scope="col">購入費</th><th scope="col">月額維持費</th></tr></thead><tbody>'
        +entries.map(e=>'<tr><th scope="row">'+esc(e.name)+'</th><td>'+yen(e.price)+'</td><td>'+yen(e.upkeep)+'</td></tr>').join('')+'</tbody></table>';
    }
    const upcoming=Object.values(PRICE_BOOK).filter(e=>e.locked);
    return tabs+prices(BUILD_TYPES.map(type=>CATALOG[type]))+'<h3 class="section-title">解禁予定の水槽</h3>'+prices(upcoming);
  }
  if(buildTab==='stocks'){
    return tabs+(game.stock.length?game.stock.map(e=>'<div class="stock-card"><div class="stock-summary">'+thumb(e.type,e)+'<div><strong>'+esc(CATALOG[e.type].name)+'</strong><small>Lv.'+e.level+' · 耐久度 '+Math.round(e.durability)+'％</small></div></div><div class="stock-actions"><button class="btn primary" data-reuse="'+esc(e.id)+'">再設置 ¥0</button><button class="btn" data-sale="'+esc(e.id)+'">売却 '+yen(salePrice(e))+'</button></div></div>').join(''):'<p class="note">撤去した設備はここに保管されるよ。再設置は無料。</p>');
  }
  if(buildTab==='land'){
    const {w,h}=landBounds(game), next=nextExpansion(game);
    let panel=row('現在の敷地',w+' × '+h+' マス');
    if(next){
      panel+=row('拡張後の敷地',next.w+' × '+next.h+' マス')+row('土地代',yen(next.price));
      panel+='<div class="actions">'+btn('expand','拡張の確認へ','primary',game.cash<next.price?'disabled':'')+'</div>';
      if(game.cash<next.price)panel+='<p class="note">土地代が現金残高を上回っているよ。</p>';
    } else panel+='<p class="note">敷地は最大まで開放されているよ。</p>';
    return tabs+panel;
  }
  const prep=openingReadiness(game);
  return tabs+(prep?'<p class="build-hint">'+esc(prep)+'</p>':'')+'<div class="tiles">'+BUILD_TYPES.map(k=>'<button class="tile" data-build="'+k+'">'+thumb(k)+'<strong>'+esc(CATALOG[k].name)+'</strong><small>'+yen(CATALOG[k].price)+'</small></button>').join('')+'</div>';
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
  return btn('supplier','仕入れ業者から購入','primary')+'<div class="section-title">展示水槽</div>'
    +(list||'<p class="note">展示水槽はまだないよ。</p>')+'<div class="section-title">予備水槽 · '+game.reserve.length+' 匹</div>'+fishSummary(game.reserve);
}
function supplierPanel(){
  const held=speciesCounts(game.reserve);
  let offers='';
  for(const [species,price] of Object.entries(SUPPLIER_OFFERS)){
    offers+='<button type="button" class="facility-row animal-offer" data-offer="'+esc(species)+'"><span><strong>'+esc(fishName(species))+'</strong><small>'+esc(SPECIES[species].water)+' · 予備 '+(held.get(species)||0)+' 匹</small></span><b>'+yen(price)+'</b></button>';
  }
  return row('現金残高',yen(game.cash))+offers;
}
function purchasePanel(){
  const price=SUPPLIER_OFFERS[offerSpecies], enough=game.cash>=price;
  return row('生体',esc(fishName(offerSpecies))+' · 1 匹')+row('水質',esc(SPECIES[offerSpecies].water))+row('移送先','予備水槽')
    +row('現在の残高',yen(game.cash))+row('購入費',yen(price))+row('購入後の残高',yen(game.cash-price))
    +(!enough?'<p class="note">購入資金が足りないよ。</p>':'')+'<div class="actions">'+btn('buy-livestock','購入を確定','primary',enough && !game.bankrupt?'':'disabled')+btn('supplier','取消')+'</div>';
}
function fishSummary(a){return [...speciesCounts(a)].map(([k,n])=>row(esc(fishName(k)),n+' 匹')).join('')||'<p class="note">生体はいません。</p>';}
function fishPanel(e){
  const list=(a,dir)=>[...speciesCounts(a)].map(([k,n])=>'<div class="row"><span>'+esc(fishName(k))+' × '+n+'</span>'+btn('transfer',dir==='out'?'予備へ':'展示へ','', 'data-fish="'+esc(k)+'" data-dir="'+dir+'"')+'</div>').join('')||'<p class="note">生体はいません。</p>';
  return title(esc(CATALOG[e.type].name)+'の生体','<div class="section-title">展示中 · '+e.fish.length+' / '+capacity(e)+'</div>'+list(e.fish,'out')+'<div class="section-title">予備水槽</div>'+list(game.reserve,'in'),'detail');
}
function nameForm(){
  return '<form id="name-form" class="setup-form"><label for="aquarium-name">水族館の名前</label>'
    +'<input id="aquarium-name" name="name" type="text" required maxlength="'+AQUARIUM_NAME_LIMIT+'" placeholder="例：潮音水族館" enterkeyhint="done" autocomplete="off">'
    +'<button type="submit" class="btn primary">館名を決める</button>'
    +'<p class="setup-next">館名を決めたら、'+entrancePrompt+'。</p></form>';
}
function fareForm(){
  const field=(id,label,value)=>'<label>'+label+'（円）<input type="number" name="'+id+'" inputmode="numeric" min="0" step="1" required value="'+value+'"></label>';
  return '<form id="fares-form" class="setup-form"><div class="fare-pair">'+field('adult','大人',game.admission??1200)+field('child','子供',game.childAdmission??600)+'</div>'
    +'<button type="submit" class="btn primary">入場料を決定</button></form>';
}
function openingPanel(){
  const info=openingChecklist(game);
  const condition=(label,ok)=>'<div class="opening-check '+(ok?'valid':'missing')+'"><strong>'+label+'</strong><span>'+(ok?'✓ 有効':'未達成')+'</span></div>';
  return '<h3 class="check-heading">開館に必要な設備</h3><div class="opening-checks">'+condition('入場ドア',info.door)+condition('受付カウンター',info.counter)+'</div>'
    +'<h3 class="check-heading">経営の参考情報</h3><div class="opening-figures">'+row('展示水槽',info.tanks+' 基')+row('展示生体',info.fish+' 匹')+row('スタッフ',info.staff+' 人')+row('現金残高',yen(info.cash))
    +row('月間予定維持費',yen(info.upkeep))+row('月間予定給与',yen(info.payroll))+row('月間予定固定支出',yen(info.fixed))+'</div>'
    +(!info.door || !info.counter?'<p class="build-hint">'+esc(openingReadiness(game))+'</p>':'')
    +'<div class="actions">'+(!game.hasOpened?btn('start-business','営業を開始する','primary', !info.door || !info.counter?'disabled':''):'')+btn('build','建築へ')+'</div>';
}
function attemptOpen(approved=false){
  const result=startBusiness(game,approved);
  if(result==='no-staff'){setPage('noStaff');return;}
  if(result){toast(result);setPage('opening');return;}
  lastFrame=null;setHud();closePanel();storeGame();toast('開館したよ');
}
function finances(){
  let s=row('現金残高',yen(game.cash))+row('当月売上',yen(game.revenue))+row('当月支出',yen(game.expenses))+row('当月利益',signedYen(game.profit))+row('設備の月間維持費',yen(monthlyUpkeep()))+row('営業時間','09:00 – 18:00');
  const score=visitorSatisfaction(game);
  s+=row('来館者満足度',score===null?'—':score+' / 100')+row('大人 / 子供の入場料',yen(game.admission??1200)+' / '+yen(game.childAdmission??600));
  if(game.setupStage!=='ready'){
    return row('現金残高',yen(game.cash))+'<div class="actions">'+btn('setup',game.setupStage==='name'?'館名を決める':'入場ドアを設置','primary')+btn('load','セーブを読み込む')+btn('maps','水族館の切替')+'</div>';
  }
  if(game.monthlyReport){const r=game.monthlyReport;s+='<div class="section-title">'+r.year+'年 '+r.month+'月の決算</div>'+row('月間利益',signedYen(r.profit))+row('月末残高',yen(r.cash));}
  if(game.lastEvent)s+='<p class="note">'+esc(game.lastEvent.message)+'</p>';
  s+='<div class="actions">'+(game.setupStage==='ready' && preparing()?btn('opening','営業開始の確認','primary'):game.hasOpened && openingReadiness(game)?btn('opening','営業条件を確認','primary'):'')+btn('fares','入場料を設定')+btn('skip','指定日まで進める','',preparing()?'disabled':'')+btn('save','保存')+btn('load','セーブを読み込む')+btn('maps','水族館の切替')+'</div>';return s+financeControls(game);
}
function mapChoices(){
  const descriptions={sample:'完成済み展示室を開く',legacy:'更新前の記録を開く',
    player:slot!=='player' && !loadSlot('player') && !loadSlot('player','manual')?'更地から新規ゲーム':'続きを開く'};
  let body='<div class="map-choices">'+Object.entries(mapNames).filter(([name])=>name!=='legacy'||hasLegacy).map(([name,label])=>'<button type="button" data-slot="'+name+'" class="btn map-choice '+(name===slot?'selected':'')+'"><strong>'+label+'</strong><small>'+(name===slot?'選択中':descriptions[name])+'</small></button>').join('')+'</div>';
  if(slot!=='legacy')body+='<div class="actions">'+btn('restart',slot==='sample'?'サンプルを初期配置に戻す':'更地から新規ゲーム','')+'</div>';
  return body;
}
function dayForm(){
  const next=dateParts((Math.floor(game.minute/1440)+1)*1440);
  return '<form id="skip-form"><div class="day-fields">'+[['年','year',next.year,1,9999],['月','month',next.month,1,12],['日','day',next.day,1,31]].map(([label,k,val,min,max])=>'<label><input type="number" name="'+k+'" value="'+val+'" min="'+min+'" max="'+max+'" required inputmode="numeric">'+label+'</label>').join('')+'</div><p class="note">指定日の午前9時まで進める。重大なトラブルが起きたら、その時点で停止。</p><button class="btn primary" type="submit">スキップ開始</button></form>';
}
function renderPanel(){
  const p=$('panel');p.dataset.page=page;p.hidden=!page;navState();if(!page){p.replaceChildren();return;}
  let html='';
  if(page==='name')html=title('新しい水族館',nameForm());
  else if(page==='opening')html=title(game.hasOpened?'営業条件の確認':'営業開始の確認',openingPanel());
  else if(page==='noStaff')html=title('スタッフ未雇用','<p class="staff-warning">現在、対応可能なスタッフが一人も居ませんが、営業開始しますか？</p><div class="actions">'+btn('accept-no-staff','このまま営業を開始する','primary')+btn('opening','取り消す')+'</div>');
  else if(page==='fares')html=title('入場料の設定',fareForm(),'finance');
  else if(page==='build')html=title('建築',catalog());
  else if(page==='detail' && selected())html=detail(selected());
  else if(page==='fish' && selected())html=fishPanel(selected());
  else if(page==='animals')html=title('生体管理',animals());
  else if(page==='supplier')html=title('仕入れ業者',supplierPanel(),'animals');
  else if(page==='purchase' && Object.hasOwn(SUPPLIER_OFFERS,offerSpecies))html=title('生体購入の確認',purchasePanel());
  else if(page==='facilities')html=title('施設一覧',game.items.map(e=>'<button class="facility-row" data-select="'+esc(e.id)+'">'+thumb(e.type,e)+'<span>'+esc(CATALOG[e.type].name)+'</span><small>Lv.'+e.level+'</small></button>').join('')||'<p class="note">設置済みの設備はまだないよ。</p>'+btn('build','建築素材を選ぶ','primary'));
  else if(page==='staff')html=title('スタッフ',staffControls(game));
  else if(page==='finance')html=title('経営',finances());
  else if(page==='maps')html=title('水族館の切替',mapChoices());
  else if(page==='restart'){
    const sample=slot==='sample';
    html=title(sample?'初期配置に戻す':'更地から新規ゲーム','<p class="note">'+(sample?'サンプルの自動セーブを、最初の展示室に置き換える。':'自分の水族館の自動セーブを、新しい更地に置き換える。')+'手動で保存した記録は「経営」から読み込めるよ。</p><div class="actions">'+btn('do-restart',sample?'初期配置に戻す':'更地から始める','primary')+btn('maps','取消')+'</div>');
  }
  else if(page==='expand' && nextExpansion(game)){
    const next=nextExpansion(game);
    html=title('土地拡張の確認',row('拡張後の敷地',next.w+' × '+next.h+' マス')+row('土地代',yen(next.price))+row('購入後の残高',yen(game.cash-next.price))+'<div class="actions">'+btn('do-expand','拡張を確定','primary')+btn('land','取消')+'</div>');
  }
  else if(page==='sell' && savedItem(stockId)){
    const stored=savedItem(stockId);
    html=title('ストック設備の売却',row('設備',esc(CATALOG[stored.type].name))+row('売却代金',yen(salePrice(stored)))+'<div class="actions">'+btn('do-sell','売却を確定','primary')+btn('stocks','取消')+'</div>');
  }
  else if(page==='skip')html=title('指定日までスキップ',dayForm(),'finance');
  else if(page==='visitor')html=title('来館者の感想','<blockquote class="thought">'+esc(visitorNote)+'</blockquote>');
  else if(page==='upgrade' && selected()){const e=selected();html=title('設備強化',row('対象',esc(CATALOG[e.type].name))+row('レベル',e.level+' → '+(e.level+1))+row('強化費',yen(upgradePrice(e)))+'<div class="actions">'+btn('do-upgrade','強化する','primary')+btn('detail','取消')+'</div>');}
  else if(page==='load')html=title('セーブを読み込む','<p class="note">このブラウザに保存した館内と日時に戻る。</p><div class="actions">'+btn('do-load','読み込む','primary')+btn('finance','取消')+'</div>');
  else {closePanel();return;}p.innerHTML=html;p.scrollTop=0;
}
function firstSpot(d){
  const {w,h}=landBounds(game),mx=Math.floor(w/2),my=Math.floor(h/2),positions=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)positions.push({x,y});
  positions.sort((a,b)=>Math.abs(a.x-mx)+Math.abs(a.y-my)-Math.abs(b.x-mx)-Math.abs(b.y-my));
  for(const pt of positions){Object.assign(d,pt);if(!validateBuild(game,d))return;}d.x=mx;d.y=my;
}
function beginDraft(kind,type,e=null){
  const firstGate=game.setupStage==='entrance' && type==='door' && kind==='new';
  if(game.setupStage!=='ready' && !firstGate)return;
  const d={kind,type,x:e?.x??null,y:e?.y??null,rot:e?.rot??(firstGate?2:0)};if(e)d.id=e.id;
  if(!firstGate && (kind==='new'||kind==='stock'))firstSpot(d);
  if(kind==='rotate'){d.kind='move';d.rot=(d.rot+1)%4;}
  view.draft=d;page='';view.selectedId=null;renderPanel();renderDraft();
}
function renderDraft(){
  const d=view.draft,b=$('draftbar');b.hidden=!d;if(!d){b.replaceChildren();return;}
  const problem=validateBuild(game,d),price=buildCost(game,d);
  const firstGate=game.setupStage==='entrance' && d.type==='door';
  const key=JSON.stringify([d,problem,price,firstGate,game.cash]);if(key===draftKey)return;draftKey=key;
  const nm=esc(CATALOG[d.type].name),names={new:'仮置き',move:'移設・回転',remove:'撤去',stock:'再設置'};
  if(firstGate){
    const unplaced=d.x===null;
    const hint=unplaced?'敷地の外周をタップして位置を選んでね。':problem || '矢印が館内を向いたら設置確定。';
    b.innerHTML='<div class="gate-guide"><strong>'+entrancePrompt+'</strong><small class="'+(problem&&!unplaced?'invalid':'')+'">'+esc(hint)+'</small></div>'
      +'<div class="gate-ledger"><div><span>初期資本金</span><b>'+yen(game.cash)+'</b></div><div><span>ドア購入費</span><b>−'+yen(price.cost)+'</b></div><div><span>確定後の残高</span><b>'+yen(game.cash-price.cost)+'</b></div></div>'
      +'<div class="draft-buttons">'+btn('rotate','回転')+btn('cancel','取消')+btn('confirm','設置確定','primary',problem?'disabled':'')+'</div>';
    return;
  }
  const feeLabel=d.kind==='remove'?'撤去費':'予定額';
  b.innerHTML='<div class="draft-copy"><strong>'+nm+' · '+names[d.kind]+'</strong><span>'+feeLabel+' '+yen(price.cost)+'　維持費 '+signedYen(price.upkeep)+'/月</span><small class="'+(problem?'invalid':'')+'">'+(problem?esc(problem):d.kind==='remove'?'設備はストック、生体は予備水槽へ':'配置したいマスをタップ')+'</small></div><div class="draft-buttons">'+(d.kind!=='remove'?btn('rotate','回転'):'')+btn('cancel','取消')+btn('confirm','確定','primary',problem?'disabled':'')+'</div>';
}
function submitDraft(){
  const d=view.draft;if(!d)return;const wasFirstGate=game.setupStage==='entrance';const err=commitBuild(game,d);if(err){toast(err);renderDraft();return;}
  syncVisitorRoutes(game);clearDraft();navState();setHud();storeGame();
  if(wasFirstGate){buildTab='catalog';setPage('build');toast('入場ドアを設置したよ。自由建築を始めよう');return;}
  toast(d.kind==='remove'?'設備をストックに移したよ':d.kind==='move'?'配置を更新したよ':'設備を設置したよ');
}
function doAction(action,b){
  const e=selected();
  switch(action){
    case 'close':closePanel();break;
    case 'setup':clearDraft();resumeSetup();break;
    case 'opening':if(game.setupStage==='ready' && !game.bankrupt)setPage('opening');break;
    case 'start-business':if(page==='opening')attemptOpen();break;
    case 'accept-no-staff':if(page==='noStaff')attemptOpen(true);break;
    case 'fares':setPage('fares');break;
    case 'animals':setPage('animals');break;
    case 'supplier':setPage('supplier');break;
    case 'buy-livestock':{
      if(page!=='purchase' || !Object.hasOwn(SUPPLIER_OFFERS,offerSpecies))break;
      const species=offerSpecies, error=buyLivestock(game,species);
      if(error){toast(error);renderPanel();break;}
      offerSpecies='';storeGame();setHud();setPage('supplier');toast(fishName(species)+' 1匹を予備水槽に迎えたよ');break;
    }
    case 'build':if(game.setupStage!=='ready'){resumeSetup();break;}buildTab='catalog';setPage('build');break;
    case 'catalog':case 'stocks':case 'land':case 'prices':buildTab=action;setPage('build');break;
    case 'expand':expansionLevel=game.landLevel;setPage('expand');break;
    case 'do-expand':{
      if(page!=='expand')break;
      const err=expandLand(game,expansionLevel);
      if(err){toast(err);break;}
      syncVisitorRoutes(game);scene.resetCamera?.();storeGame();setHud();setPage('build');
      const {w,h}=landBounds(game);toast('敷地が '+w+' × '+h+' マスに広がったよ');break;
    }
    case 'do-sell':{
      if(page!=='sell')break;
      const err=sellStock(game,stockId);
      if(err){toast(err);break;}
      stockId=null;setPage('build');storeGame();setHud();toast('設備を売却したよ');break;
    }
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
    case 'do-load':{const s=readCheckpoint();if(!s){toast('読み込めるセーブが見つかりません');break;}showMap(s);storeGame();toast(mapNames[slot]+'のセーブを読み込んだよ');break;}
    case 'maps':setPage('maps');break;
    case 'restart':if(slot!=='legacy')setPage('restart');break;
    case 'do-restart':if(page==='restart')restartMap();break;
    case 'finance':setPage('finance');break;
    case 'skip':if(preparing())break;if(game.bankrupt){toast('この経営は終了しました');break;}setPage('skip');break;
    case 'exit-walk':exitWalk();break;
  }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.operation){
    const message=handleOperation(game,b);
    if(message){toast(message);storeGame();renderPanel();setHud();}
    return;
  }
  if(b.hasAttribute('data-speed')){
    if(preparing())return;
    if(game.bankrupt){toast('この経営は終了しました');return;}
    skipTarget=null;game.speed=Number(b.dataset.speed);lastFrame=null;setHud();return;
  }
  if(b.dataset.menu){
    if(game.setupStage!=='ready' && b.dataset.menu==='build'){resumeSetup();return;}
    if(b.dataset.menu==='walk'){enterWalk();return;}
    if(walking)exitWalk();if(page===b.dataset.menu){closePanel();return;}
    if(b.dataset.menu==='build')buildTab='catalog';
    setPage(b.dataset.menu);return;
  }
  if(b.dataset.offer && Object.hasOwn(SUPPLIER_OFFERS,b.dataset.offer)){offerSpecies=b.dataset.offer;setPage('purchase');return;}
  if(b.dataset.build){beginDraft('new',b.dataset.build);return;}
  if(b.dataset.reuse){const obj=savedItem(b.dataset.reuse);if(obj)beginDraft('stock',obj.type,obj);return;}
  if(b.dataset.sale){const obj=savedItem(b.dataset.sale);if(obj){stockId=obj.id;setPage('sell');}return;}
  if(b.dataset.slot){switchMap(b.dataset.slot);return;}
  if(b.dataset.select){const obj=item(b.dataset.select);if(obj){select(obj.id);scene.centerOn?.(obj.id);}return;}
  if(b.dataset.fishTank){const obj=item(b.dataset.fishTank);if(obj){page='fish';view.selectedId=obj.id;renderPanel();}return;}
  if(b.dataset.action)doAction(b.dataset.action,b);
});
document.addEventListener('submit',ev=>{
  const id=ev.target.id;
  if(!['name-form','fares-form','skip-form'].includes(id))return;
  ev.preventDefault();
  const f=new FormData(ev.target);
  if(id==='name-form'){
    const error=nameAquarium(game,f.get('name'));
    if(error){toast(error);return;}
    storeGame();setHud();resumeSetup();return;
  }
  if(id==='fares-form'){
    const error=setAdmission(game,Number(f.get('adult')),Number(f.get('child')));
    if(error){toast(error);return;}
    storeGame();setPage('finance');toast('入場料を更新したよ');return;
  }
  if(preparing() || game.bankrupt)return;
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
  if(!backgrounded && !game.bankrupt && game.hasOpened){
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
renderPanel();renderDraft();resumeSetup();setHud();requestAnimationFrame(frame);
