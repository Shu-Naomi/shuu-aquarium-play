import { harborBook } from './harbor-book.js';
import { visiting } from './harbor.js';
import { surveyDue, coolerReady } from './harbor-study.js';
import { petFixture, stored, SPECIALISTS, variantName, savingRate, inLocker, lockerCapacity } from './harbor-rules.js';
import { paintSpecialist } from './harbor-people.js';
import { openingAccess, CATALOG, SPECIES, AQUARIUM_NAME_LIMIT, createGame, createSampleGame, loadGame, saveGame, landBounds, nextExpansion, expandLand, salePrice, sellStock, upgradeCost as upgradePrice, capacityOf as capacity, previewBuild, validateBuild, commitBuild, buildCost, upgrade, transfer, setTankWater } from './model.js';
import { advance, advanceDirectorWork, bootstrapVisitors, dateParts, dateMinute, isOpen, openingReadiness, openingChecklist, startBusiness, stopCreatorBusiness, setAdmission, syncVisitorRoutes, timeRate, setCreatorSetting, setCreatorTime, MAX_VISITORS, OPEN, CLOSE } from './simulation.js';
import { isCreator, supportsService } from './modes.js';
import { guideIcon } from './guide-icons.js';
import { serviceState, directoryMarkup, fillDirectory, JOB_LABELS } from './directory.js';
import { chooseLegacyAdvisor, setAdvisorAdvice, systemWarnings, advisorConsultation, proactiveAdvice } from './advisor.js';
import { monthlyCommerce, getFacilitySales } from './commercial-ledger.js';
import { BUILD_CATEGORIES, BUILD_TYPES, PRICE_BOOK, DOOR_STYLES, STAFF_SALARIES, normalizeDoorStyle } from './economy.js';
import { livestockOffers, buyLivestock, MAX_ORDER } from './livestock.js';
import { staffControls, financeControls, handleOperation } from './operations.js';
import { eligibleStaffFacility, staffAssignment, setStaffAssignment } from './staff-assignments.js';
import { syncStaffWork } from './staff-work.js';
import { staffSprite } from './staff-art.js';
import { mountPersonnel, personnelSelection } from './personnel-ui.js';
import { staffPose } from './staff-display.js';
import { createScene, equipmentView, equipmentAsset } from './scene.js';
import { designNames, designGroup, designGroups, acceptsFinish, applyFinish } from './finishes.js';
import { designChoice, studioPanel } from './studio.js';
import { floorSwatchURL } from './building-art.js';
import { createWalk } from './walk.js';
import { currentShu } from './shu.js';
import { drawShuPortrait, petShu, preferShu2D, shu2DOnly } from './shu-3d.js';
import { growthSnapshot, markGrowthEndingViewed, admissionKeepsake, VISITOR_MILESTONE } from './venue-growth.js';
import { createAdmissionTicket, ticketNotice } from './admission-ticket.js';
import { createGuestPostcard } from './guest-postcard.js';
import { rankingSnapshot, takeVenueHonor } from './venue-ranking.js';
import { showVenueHonor, clearVenueHonor, primeRankSound, rankSoundEnabled, toggleRankSound, endingMarkup, drawEnding } from './venue-honors.js';
import { statusDashboard } from './status-data.js';
import { currentPublicity, publicitySnapshot, startPublicity } from './publicity.js';
import { syncDashboardLayout, setStatusDashboardTab, mountStatusDashboard, updateStatusDashboard, unmountStatusDashboard } from './status-dashboard.js';
import { DEFAULT_LOOK_SETTINGS, loadLookSettings, normalizeLookSettings, saveLookSettings } from './walk-settings.js';
import { constructionAccess } from './build-access.js';
import { planPurchases, commitBatch, strokeGridPoints, strokeWallEdges } from './build-batch.js';
import { isJoint, orientJointDraft } from './joint-tanks.js';
import { isEdgeType, edgeKey, wallSideAt } from './edge-walls.js';
import { stockRoom, tankContents } from './joint-livestock.js';
import { newSpeciesBrowser, speciesBrowserData, speciesBrowserPanel, refreshSpeciesBrowser } from './species-browser.js';
import { tankStatusUI, tankControlsUI, tankWorkLogUI, careListUI, suppliesUI, directorCareButtonsUI } from './care-ui.js';
import { setCareTemperature, tankCare, performDirectorCare } from './animal-care.js';
import { startDirectorShift, endDirectorShift, pauseForAlert } from './director-service.js';
import { mountDirector } from './director-ui.js';
import { installDirectorAudioUnlock, primeDirectorAudio } from './director-audio.js';
import { ensureAnimalRecords } from './animal-records.js';
import { buyFeedPack, feedSummary, setAutoFeedOrder } from './care-supplies.js';
import { exhibitDraw } from './arrival-balance.js';
import { nearbyDisplays, storageCapacity, PRODUCTS, MAX_COMMERCE_PRICE, commerceStatus, shopShelf, setCommercePrice, setCommerceOpen, setAutoRestock, restockCommerce } from './commerce.js';

import { entranceTask, syncGuide, starterOffers } from './guide.js';
import { stampBookMarkup, stampIcon } from './stamp-book.js';
import { showHarborReward, clearHarborReward } from './harbor-fx.js';
import { setAdmissionView } from './admission-pop.js';
import { swimLayout } from './fish-sheet-layout.js';

import { newManagement, finishNewMap, managementOptions, roomMenu } from './hall-menu.js';
import { ROOM_PRESETS, planRoom, commitRoom, suggestRoom } from './hall-templates.js';
import { husbandryStatus, performHusbandry } from './husbandry.js';
import { refloorCost, refloor } from './refloor.js';
import { showOpening } from './opening.js';

installDirectorAudioUnlock();
const $ = id => document.getElementById(id);
const opening = $('opening');
function unlockRankAudio(){
  if(slot && !isCreator(game) && rankSoundEnabled())primeRankSound();
}
document.addEventListener('pointerup',unlockRankAudio,{passive:true});
document.addEventListener('keydown',unlockRankAudio);
const yen = n => '¥' + Math.round(n || 0).toLocaleString('ja-JP');
const signedYen = n => n < 0 ? '−' + yen(-n) : n > 0 ? '+' + yen(n) : yen(0);
const esc = value => String(value ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
$('directory-icon').innerHTML=guideIcon('map');
const SLOT_PREFIX = 'shuu-aquarium-game:maps:';
const LEGACY_AUTO = 'shuu-aquarium-game:prototype:1';
const LEGACY_MANUAL = 'shuu-aquarium-game:prototype:manual:1';
const mapNames = { player:'経営モード', creator:'クリエイターモード', sample:'開発者用サンプル', legacy:'旧版の水族館' };
const slotMode = name => name === 'creator' ? 'creator' : 'management';
const playableSlot = name => name === 'player' || name === 'creator';
const slotKey = (name, checkpoint='auto') => SLOT_PREFIX + name + ':' + checkpoint;
function savedValue(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
const dockPositionKey = 'shuu-aquarium-game:display:dock-position';
function setDockPosition(atTop) {
  $('aquarium').dataset.dockPosition = atTop ? 'top' : 'bottom';
  $('dock-position').textContent = atTop ? 'メニューを下へ' : 'メニューを上へ';
}
setDockPosition(savedValue(dockPositionKey) === 'top');
function inspectCheckpoint(name, checkpoint='auto') {
  const keys=[slotKey(name,checkpoint)];
  if(name==='legacy')keys.push(checkpoint==='manual'?LEGACY_MANUAL:LEGACY_AUTO);
  for(const key of keys){
    if(savedValue(key)===null)continue;
    const state=loadGame(undefined,key,slotMode(name));
    return {state,present:true};
  }
  return {state:null,present:false};
}
function inspectSlot(name){
  const auto=inspectCheckpoint(name),manual=inspectCheckpoint(name,'manual');
  return {state:auto.state||manual.state, exists:auto.present||manual.present,
    protectedAuto:auto.present&&!auto.state};
}
function loadSlot(name,checkpoint='auto'){return inspectCheckpoint(name,checkpoint).state;}
function protectedSlot(data){
  return data.protectedAuto || (data.exists && !data.state);
}
function initialSlot(){
  const last=savedValue(SLOT_PREFIX+'active');
  if(last==='title')return null;
  if(Object.hasOwn(mapNames,last) && inspectSlot(last).exists)return last;
  return ['player','legacy','creator','sample'].find(name=>inspectSlot(name).exists)||null;
}
let slot=initialSlot();
const initial=slot && inspectSlot(slot);
if(!initial || protectedSlot(initial))slot=null;
// A fresh field behind the chooser is never saved before a mode is selected.
let game=slot?initial.state:createGame('management',{difficulty:'normal',advisorEnabled:false});
const ticket=createAdmissionTicket();
const postcards=createGuestPostcard(({action,id})=>{
  if(action==='tank'){
    select(id);scene.centerOn(id);
  }else if(action==='finance'){
    setPage('finance');setStatusDashboardTab(dashboardHost,'finance');
  }else if(action==='facilities'){
    facilityCategory='tanks';facilityScroll=0;setPage('facilities');
  }else doAction(action);
});
const book=harborBook(()=>{
  const saved=storeGame();
  hudKey='';setHud();refreshNotifications(performance.now());
  return saved;
},(action,id)=>{
  lastFrame=null;
  if(!action){
    if(page==='advisor'||page==='management-tools'||page==='detail')renderPanel();
    return;
  }
  if(walking)exitWalk(false);
  if(action==='place'){
    const unit=stored(game,id);
    if(unit)beginDraft('stock',unit.type,unit,null,true);
  }else if(action==='date'){
    const d=dateParts(Number(id)*1440);
    setPage('skip');
    const form=$('skip-form');
    for(const k of ['year','month','day'])form.elements.namedItem(k).value=d[k];
  }else if(action==='gate')serviceGate();
  else if(action==='shop'||action==='tank'){select(id);scene.centerOn(id);}
  else if(action==='build-shop')placeFromGuide('shop');
  else if(action==='floor'){buildTab='catalog';buildCategory='floors';setPage('build');}
  else if(action==='display'){
    const a=game.animals?.find(a=>a.id===id&&a.locationId==='reserve');
    if(a){
      displaySpecies=a.species;displayAnimalId=a.id;displayQuantity=1;setPage('choose-display');
    }
  }else if(action==='advisor')setPage('advisor');
});
function openPort(start,trigger){
  if(!slot||game.directorShift||skipTarget!==null)return;
  if(game.advisor?.choicePending){setPage('legacy-advisor');return;}
  book.open(game,start,trigger);
}
function showPortCall(){
  const call=$('port-call');
  const available=slot&&!page&&!walking&&!view.draft&&!game.directorShift&&skipTarget===null&&!game.bankrupt;
  const visitor=available&&visiting(game),ready=available&&surveyDue(game);
  call.hidden=!visitor&&!ready;
  if(call.hidden)return;
  const person=visitor?.id??'report';
  const key=person+(ready?' ready':'');
  if(call.dataset.display===key)return;
  call.dataset.display=key;call.dataset.person=person;
  call.dataset.action=visitor?'port':'port-survey';
  call.querySelector('small').textContent=ready?'調査隊が帰着':'来館中';
  call.querySelector('b').textContent=(visitor?visitor.name:'調査室')+'　›';
  call.setAttribute('aria-label',(visitor?visitor.name+'が来館中　':'')+(ready?'調査隊が帰着　':'')+'訪問手帳を開く');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  call.querySelector('canvas').replaceWith(canvas);
  paintSpecialist(canvas.getContext('2d'),visitor?.id??'sam',0,0,96,96);
}
let announceTicket=ticketNotice(game);
let pendingSlot=null;
let pendingManagement=null;
let warningSignature='', adviceText='', adviceUntil=0;
const view = {selectedId:null, draft:null, batchDrafts:[], idleView:false, debug:false, zoom:1};
let fadeObstructions = false;
let batchProblem = '', batchCheckMinute = -1;
let paintStroke=null, manualJointRotation=false, suspendedDraft=null;
let orderQuantity = 1, displayQuantity = 1, lastOrderQuantity = 1, quotedBalance;
let page = '', buildTab = 'catalog', stockId = null, offerSpecies = '', displaySpecies = '', expansionLevel = null, visitorNote = null, walking = false, skipTarget = null;
let dashboardTab='overview', dashboardHost=null, noticeBack='', currentWarnings=[];
let lookSettings = loadLookSettings();
let lookSettingsSaved = true;
let buildCategory = 'all';
let studio = null;
const facilityCategories={all:'すべて',tanks:'水槽',shops:'受付・店舗',interior:'内装・設備'};
let facilityCategory='all', facilityScroll=0, detailFromFacilities=false;
let staffId=null, staffReturnPage='', staffTab='basic';
let personnelState=personnelSelection(), personnelView=null;
let directorView=null;
let speciesBrowser=newSpeciesBrowser(), browserData=null, purchaseBack='supplier';
let commerceTab='sales', tankTab='care', animalTab='care', displayAnimalId=null, careReturn=false;
const defaultCareList=()=>({kind:'animals',level:-1,page:0,expanded:null,detailTab:'status',listScroll:0});
let careList=defaultCareList(), lastCareMinute=-1;
let lastFrame = null, hudKey = '', draftKey = '', toastTimer, lastSave = 0, backgrounded = document.hidden;
const item = id => game.items.find(e => String(e.id) === String(id));
const savedItem = id => game.stock.find(e => String(e.id) === String(id));
const selected = () => item(view.selectedId);
const readingReceptionResult = () => page==='director' && !game.directorShift && selected()?.type==='counter';
function receptionEntryLabel() {
  const time=game.minute%1440;
  if(game.hasOpened && time<OPEN)return '9:00まで進めて受付に入る';
  if(time>=CLOSE)return '本日の受付は終了（18:00閉館）';
  return '館長が働く';
}
const tanks = () => game.items.filter(e => CATALOG[e.type]?.capacity);
const preparing = () => !isCreator(game) && !game.hasOpened && !game.bankrupt;
const funds = value => isCreator(game)?'∞':yen(value);
const fallbackNames = {clown:'クマノミ',ray:'エイ',shark:'サメ',jelly:'クラゲ',carp:'コイ',tetra:'テトラ',tang:'ナンヨウハギ'};
const fishName = id => SPECIES[id]?.name || fallbackNames[id] || String(id);
function equipmentName(e){
  if(e.kind==='room')return ROOM_PRESETS[e.roomId].name;
  if(e.finish && acceptsFinish(e,e.finish))return designNames[e.finish]+(e.type==='plantSmall'?'（小）':e.type==='plantLarge'?'（大）':'');
  if(e.insertOnly || e.mountOnly)return '後付け壁水槽';
  if(e.type==='snackLocker'&&coolerReady(game))return '中型おやつ保存庫';
  return e.type==='door' ? DOOR_STYLES[normalizeDoorStyle(e.doorStyle)].name : CATALOG[e.type].name;
}
function locationLabel(e){return '（'+(e.x+1)+', '+(e.y+1)+'）';}
function thumb(type, equipment=null, cls='') {
  const rot = equipment?.rot ?? 0;
  if (CATALOG[type]?.layer === 'floor') {
    if (equipment?.finish || (type !== 'floor' && type !== 'path')) {
      return '<span class="floor-swatch material-swatch '+cls+'" aria-hidden="true"><img src="'+esc(floorSwatchURL(equipment?.finish||type,rot))+'" alt=""></span>';
    }
    const material = type === 'path' ? 'path-swatch' : 'mosaic-swatch';
    return '<span class="floor-swatch '+material+' '+cls+'" aria-hidden="true"></span>';
  }
  const edge = equipment ? equipment.edge === true : undefined;
  const { flip, shear } = equipmentView(type, rot, equipment?.doorStyle, edge,equipment?.finish);
  const dir = flip ? -1 : 1;
  return '<span class="equipment-thumb '+cls+'" aria-hidden="true">'
    +'<img src="'+esc(equipmentAsset(type,rot,equipment?.doorStyle,edge,equipment?.finish))+'" alt="" data-shear="'+shear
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
const title = (text,body,back='',toolbar='') => '<header class="panel-head"><h2 class="panel-title">'+text+'</h2>'+(slot||page!=='modes'?'<button class="close" type="button" aria-label="閉じる" data-action="close">×</button>':'')+'</header>'+toolbar+'<div class="panel-body">'+(back?btn(back,'戻る','back-btn'):'')+body+'</div>';
const speciesCounts = a => { const counts=new Map(); for(const s of a||[])counts.set(s,(counts.get(s)||0)+1); return counts; };
function toast(text) {
  const e=$('toast'); e.classList.remove('trial-feedback'); e.textContent=text; e.hidden=false; e.classList.add('show','visible');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>{e.classList.remove('show','visible');e.hidden=true;},3300);
}
function readCheckpoint(){
  return loadSlot(slot,'manual') || loadSlot(slot);
}
function beforeClosure(){
  for(const kind of ['manual','auto']){
    const saved=loadSlot(slot,kind);
    if(saved && !saved.bankrupt)return saved;
  }
  return null;
}
function showClosure(){
  if(!$('closure-screen').hidden)return;
  pauseForAlert(game);skipTarget=null;
  if(walking)exitWalk();
  clearDraft();closePanel();
  $('closure-statement').open=false;
  $('closure-statement').hidden=!game.monthlyReport;
  $('closure-figures').innerHTML=game.monthlyReport?monthReport(game.monthlyReport,'closure-commerce-report'):'';
  $('closure-recover').hidden=!beforeClosure();
  $('aquarium').inert=true;
  $('closure-screen').hidden=false;
  $('closure-title').focus({preventScroll:true});
}
$('closure-home').addEventListener('click',()=>{
  slot=null;pendingSlot=null;pendingManagement=null;
  try{localStorage.setItem(SLOT_PREFIX+'active','title');}catch{}
  showMap(createGame('management',{difficulty:'normal',advisorEnabled:false}));
  showOpening({intro:false, onStart(){
    $('panel').querySelector('[data-action=maps]')?.focus({preventScroll:true});
  }});
});
$('closure-recover').addEventListener('click',()=>{
  const saved=beforeClosure();
  if(!saved){$('closure-recover').hidden=true;$('closure-home').focus();return;}
  pauseForAlert(saved);
  showMap(saved);
  $('world').focus({preventScroll:true});
  toast('閉館前のセーブを一時停止で再開したよ');
});
let guide=null, guideKey='', dutyStamp=null;
function refreshGuide(allowEffects=true){
  const wrap=$('map-guide'), prompt=$('start-building'), stamp=$('stamp-toggle');
  const creator=isCreator(game);
  const setup=game.setupStage!=='ready';
  const visible=!!slot && !game.bankrupt && !(page || view.draft || walking);
  $('directory-toggle').hidden=!visible || setup;
  wrap.hidden=!visible;
  if(!slot || game.bankrupt)return;
  guide=syncGuide(game);
  if(guide && allowEffects && !skipTarget && !walking){
    // Leave the minigame and its result sheet clear. Keep the most recent
    // permanent achievement for the first unobstructed frame back on the map.
    if(game.directorShift || page==='director'){
      for(const reward of guide.rewards)if(reward.id)dutyStamp=reward;
    }else{
      if(visible && dutyStamp){showHarborReward(dutyStamp);dutyStamp=null;}
      for(const reward of guide.rewards)showHarborReward(reward);
    }
  }
  if(!visible)return;
  if(creator && !setup){
    const {phase,label}=serviceState(game);
    const key='creator/'+phase+'/'+label;
    if(guideKey===key)return;
    guideKey=key;
    wrap.dataset.stage=phase;
    prompt.dataset.action='guide-next';
    prompt.removeAttribute('aria-haspopup');
    stamp.hidden=true;prompt.hidden=false;$('open-early').hidden=true;$('map-voices').hidden=true;
    const caption=phase==='open'?'試験営業中':phase==='ready'?'朝9時から・収支なし':phase==='closed'?'試験営業・閉館中':'試験営業の準備';
    prompt.innerHTML='<span>'+caption+'</span><strong>'+(phase==='open'?'接客で遊ぶ':label)+'</strong>';
    return;
  }
  delete wrap.dataset.stage;
  const next=guide?.next ?? {label:game.setupStage==='name'?'館名を決める':'入口を置く',caption:'制作の準備'};
  const daily=guide?.daily;
  const attendance=next.action==='stamp-book';
  const voices=!!game.venueGrowth?.guestVoices?.length;
  const key=[next.label,next.caption,guide?.total,guide?.compact,guide?.badge,daily?.count,guide?.canOpen,setup,voices].join('/');
  if(key===guideKey)return;
  guideKey=key;
  stamp.hidden=creator || setup;
  if(!stamp.hidden){
    stamp.innerHTML=stampIcon(guide.badge)+'<span>'+guide.total+'/'+guide.stamps.length+'</span>';
    stamp.setAttribute('aria-label','海のスタンプ帳　'+guide.total+'個獲得');
  }
  const collapsed=guide?.compact && !setup;
  prompt.hidden=!!collapsed;
  const letter=attendance && voices;
  prompt.dataset.action=letter?'guest-voices':'guide-next';
  if(letter)prompt.setAttribute('aria-haspopup','dialog');
  else prompt.removeAttribute('aria-haspopup');
  $('map-voices').hidden=!!collapsed || !voices || attendance || setup;
  $('open-early').hidden=!!collapsed || !guide?.canOpen || next.action==='opening';
  const caption=attendance?'今日の入館　'+daily.count+' / '+daily.target+'人':next.caption;
  const progress=attendance?daily.count/daily.target:(guide?.stamps.slice(0,6).filter(s=>s.earned).length??0)/6;
  prompt.innerHTML='<span>'+esc(caption)+'</span><strong>'+(letter?'お客さんの声':esc(next.label))+' <b>›</b></strong>';
  prompt.style.setProperty('--progress',(progress*100)+'%');
}
function storeGame(announce=false) {
  if(!opening.hidden || !slot)return true;
  if(game.bankrupt){if(announce)toast('営業終了前のセーブを保持しています');return true;}
  refreshGuide();
  const saved = saveGame(game,undefined,slotKey(slot),slotMode(slot)) && (!announce || saveGame(game,undefined,slotKey(slot,'manual'),slotMode(slot)));
  if(announce)toast(saved ? mapNames[slot]+'を保存したよ' : 'このブラウザでは保存できません');
  return saved;
}
function showMap(state){
  directorView?.destroy();directorView=null;
  clearVenueHonor($('venue-honor'));
  clearHarborReward();guideKey='';guide=null;dutyStamp=null;
  $('closure-screen').hidden=true;$('aquarium').inert=false;
  buildCategory='all';
  speciesBrowser=newSpeciesBrowser();browserData=null;
  animalTab='care';careList=defaultCareList();displayAnimalId=null;careReturn=false;lastCareMinute=-1;
  personnelView?.destroy();personnelView=null;personnelState=personnelSelection();
  game=state;announceTicket=ticketNotice(game);syncGuide(game);syncStaffWork(game);staffId=null;skipTarget=null;lastFrame=null;hudKey='';buildTab='catalog';offerSpecies='';displaySpecies='';view.zoom=1;
  warningSignature='';adviceText='';adviceUntil=0;
  clearDraft();closePanel();dashboardTab='overview';noticeBack='';scene.resetCamera?.();resumeSetup();setHud();
  facilityCategory='all';facilityScroll=0;
  refreshNotifications(performance.now());
}
function enterSlot(name,state,write=false){
  if(!Object.hasOwn(mapNames,name)||!state||state.mode!==slotMode(name))return;
  if(!storeGame()){toast('現在の水族館を保存できなかったよ');return;}
  if(write && !saveGame(state,undefined,slotKey(name),slotMode(name))){toast('この保存枠には書き込めません');return;}
  slot=name;pendingSlot=null;showMap(state);
  try{localStorage.setItem(SLOT_PREFIX+'active',name);}catch{toast('次回起動時はセーブ選択からこの館を選んでね');}
}
function switchMap(name){
  if(!Object.hasOwn(mapNames,name))return;
  if(name===slot){if(!resumeDraft()){closePanel();resumeSetup();}return;}
  const data=inspectSlot(name);
  if(protectedSlot(data)){toast('読み込めない記録を保護しているよ');return;}
  if(data.state){enterSlot(name,data.state);return;}
  if(name==='sample')startNewMap(name);
}
function startNewMap(name){
  if(!playableSlot(name)&&name!=='sample')return;
  const data=inspectSlot(name);
  if(protectedSlot(data)){toast('読み込めない記録を保護しているよ');return;}
  if(name==='player' && page!=='management-options' && page!=='restart'){
    pendingSlot=name;pendingManagement=null;setPage('management-options');return;
  }
  if(name==='player' && !pendingManagement)return;
  if(data.exists && (pendingSlot!==name||page!=='restart')){
    pendingSlot=name;setPage('restart');return;
  }
  const fresh=name==='sample'?createSampleGame():name==='player'?newManagement(pendingManagement):createGame('creator');
  if(name==='sample')bootstrapVisitors(fresh);
  enterSlot(name,fresh,true);
}
function closePanel(){page=slot?'':'modes';view.selectedId=null;visitorNote=null;renderPanel();}
function dismissPanel(){
  const previous=page;
  if(previous==='studio'){if(selected())select(view.selectedId,detailFromFacilities);else setPage('build');return;}
  if(previous==='director' && directorView){directorView.requestExit();return;}
  if(previous==='purchase'){setPage(purchaseBack);return;}
  if(previous==='commerce-staff'&&view.selectedId){select(view.selectedId,detailFromFacilities);return;}
  if(previous==='management-tools'||previous==='venue-ending'){setPage('finance');return;}
  if(previous==='management-bank'||previous==='management-books'){setPage('management-tools');return;}
  if(previous==='notices' && noticeBack){const next=noticeBack;noticeBack='';setPage(next);return;}
  if(previous==='walk-settings'){
    walk.resetInput();
    closePanel();
    $('walk-settings-toggle').focus({preventScroll:true});
    return;
  }
  if(previous==='staff-person'){
    if(staffReturnPage){
      page=staffReturnPage;renderPanel();
      const entry=Array.from($('panel').querySelectorAll('[data-staff], [data-pact="pick"]')).find(button=>(button.dataset.staff||button.dataset.pval)===staffId);
      entry?.focus({preventScroll:true});
      return;
    }
    closePanel();return;
  }
  if(previous==='animals' && animalTab==='care' && careList.expanded){backToAnimalList();return;}
  if(previous==='choose-display' && displayAnimalId && displayAnimalId===careList.expanded){setPage('animals');return;}
  if(careReturn && previous==='detail'){careReturn=false;setPage('animals');return;}
  if(detailFromFacilities){
    if(previous==='detail'){backToFacilities();return;}
    if(['fish','upgrade','commerce-staff'].includes(previous)){select(view.selectedId,true);return;}
  }
  closePanel();
  if(previous==='legacy-advisor')resumeSetup(false);
  else if(previous==='management-options')setPage('modes');
  else resumeDraft();
}
function clearDraft(){suspendedDraft=null;paintStroke=null;view.draft=null;view.batchDrafts=[];draftKey='';renderDraft();}
function suspendDraft(){
  if(!view.draft)return;
  const plan={tool:view.draft,pieces:view.batchDrafts,manualJointRotation};
  clearDraft();
  suspendedDraft=plan;
}
function resumeDraft(){
  if(!suspendedDraft)return false;
  const {tool,pieces,manualJointRotation:manual}=suspendedDraft;
  suspendedDraft=null;
  // A stored fixture may have been sold while the catalog was open.
  if(tool.id && !(tool.kind==='stock'?savedItem(tool.id):item(tool.id)))return false;
  view.draft=tool;view.batchDrafts=pieces;manualJointRotation=manual;
  draftKey='';closePanel();renderDraft();return true;
}
function setPage(p){suspendDraft();page=p;visitorNote=null;if(!['detail','fish'].includes(p))view.selectedId=null;renderPanel();}
function resumeSetup(checkAdvisor=true){
  if(!slot){setPage('modes');return;}
  if(!isCreator(game) && game.bankrupt){showClosure();return;}
  if(checkAdvisor && game.advisor?.choicePending){setPage('legacy-advisor');return;}
  if(game.setupStage==='name'){setPage('name');return;}
  if(game.directorShift && !page){
    const facility=item(game.directorShift.facilityId);
    if(facility){view.selectedId=facility.id;page='director';renderPanel();return;}
    endDirectorShift(game);storeGame();
  }
  if(game.setupStage==='entrance')beginDraft('new','door');
}
function select(id,fromFacilities=false,fromCare=false){
  if(!item(id)){if(page)dismissPanel();else closePanel();return;}
  detailFromFacilities=fromFacilities;
  if(view.selectedId!==id){commerceTab='sales';tankTab='care';}
  careReturn=fromCare;
  view.selectedId=id;page='detail';visitorNote=null;renderPanel();
}
let overlapChoices=[];
function showVisitor(id){
  const v=game.visitors.find(a=>String(a.id)===String(id));
  if(!v){closePanel();return;}
  view.selectedId=null;visitorNote=v.thought||'どの水槽から見ようかな。';page='visitor';renderPanel();
}
function showStaff(id){
  if(!game.staff.some(person=>person.id===id) || (page==='staff-person' && id===staffId))return;
  if(page!=='staff-person')staffReturnPage=page==='commerce-staff'||page==='staff'?page:'';
  if(!staffReturnPage)view.selectedId=null;
  staffId=id;staffTab='basic';personnelState.employee=id;personnelState.personTab='profile';personnelState.confirm='';
  page='staff-person';renderPanel();
  ($('personnel-tab-profile')||$('staff-tab-basic'))?.focus({preventScroll:true});
}
const workLabels={
  idle:'待機中', walk:'移動中', ticket:'受付で発券中', register:'レジで接客中', restock:'商品を補充中',
  cook:'厨房で調理中', serve:'料理を提供中', feed:'水槽で給餌中', test:'水質を確認中', observe:'生体を観察中', change:'水換え中'
};
const staffFacilityName=e=>equipmentName(e)+' '+locationLabel(e);
const staffTabs={basic:'基本',assignment:'配属',employment:'雇用'};
function staffPanel(person){
  const choices=game.items.filter(e=>eligibleStaffFacility(person,e));
  const options=choices.map(e=>{
    const assigned=game.staff.find(other=>other!==person && other.assignmentId===e.id);
    const label=staffFacilityName(e)+(assigned?' · '+assigned.name+'が担当':'');
    return '<option value="'+esc(e.id)+'"'+(assigned?' disabled':'')+(person.assignmentId===e.id?' selected':'')+'>'+esc(label)+'</option>';
  }).join('');
  const salary=isCreator(game)?0:person.salary??STAFF_SALARIES[person.role]??200000;
  const panels={
    basic:row('担当施設','<span id="staff-target"></span>')+
      row('配置方法','<span id="staff-method"></span>')+row('月給',yen(salary)),
    assignment:'<label class="staff-assignment">配置先を選ぶ<select id="staff-assignment"><option value="">自動配置</option>'+options+'</select></label>'+
      (!choices.length?'<p class="note">この職種を配置できる施設がまだないよ。</p>':
        person.role==='飼育員'?'<p class="note">自動配置では飼育状態に応じて巡回するよ。担当を固定すると、その水槽を受け持つよ。</p>':''),
    employment:row('月給',yen(salary))+'<button type="button" class="btn danger" data-operation="release" data-value="'+esc(person.id)+'">雇用を終了する</button>'
  };
  const tabs=Object.entries(staffTabs).map(([key,label])=>
    '<button type="button" role="tab" id="staff-tab-'+key+'" aria-controls="staff-info-'+key+'" data-staff-tab="'+key+
    '" aria-selected="'+(key===staffTab)+'" tabindex="'+(key===staffTab?'0':'-1')+'">'+label+'</button>'
  ).join('');
  const sheets=Object.entries(panels).map(([key,body])=>
    '<section role="tabpanel" class="staff-tab-content" id="staff-info-'+key+'" aria-labelledby="staff-tab-'+key+'"'+(key===staffTab?'':' hidden')+'>'+body+'</section>'
  ).join('');
  return title(esc(person.name),
    '<div class="staff-sheet"><div class="staff-identity"><div class="staff-portrait-frame"><canvas id="staff-portrait" width="40" height="52" aria-hidden="true"></canvas></div>'+
    '<div class="staff-profile-lines"><strong>'+esc(person.role)+'</strong><span>現在の仕事</span><b id="staff-task"></b></div></div>'+
    '<div class="staff-record"><div class="staff-tabs" role="tablist" aria-label="職員の情報">'+tabs+'</div>'+sheets+'</div></div>');
}
function selectStaffTab(key){
  if(page!=='staff-person' || !Object.hasOwn(staffTabs,key))return;
  staffTab=key;
  for(const button of $('panel').querySelectorAll('[data-staff-tab]')){
    const open=button.dataset.staffTab===key;
    button.setAttribute('aria-selected',String(open));
    button.tabIndex=open?0:-1;
    $(button.getAttribute('aria-controls')).hidden=!open;
    if(open)button.focus({preventScroll:true});
  }
}
function refreshStaffPanel(){
  const person=game.staff.find(s=>s.id===staffId);
  if(!person){dismissPanel();return;}
  const action=person.work?.action||'idle';
  const target=item(person.assignmentId)||item(person.work?.facilityId)||staffAssignment(game,person);
  // Keep the same controls while the actor moves, including an open assignment picker.
  $('staff-task').textContent=workLabels[action]||workLabels.idle;
  $('staff-target').textContent=target?staffFacilityName(target):'担当待ち';
  $('staff-method').textContent=person.assignmentId?'担当固定':'自動配置';
  const portrait=$('staff-portrait');
  const g=portrait.getContext('2d');
  const frame=staffPose(person,game)?.frame||0;
  g.clearRect(0,0,portrait.width,portrait.height);
  g.drawImage(staffSprite(person,action,frame,'right'),0,0,portrait.width,portrait.height);
}
function overlapPanel(){
  return overlapChoices.map((choice,i)=>{
    const e=choice.type==='item' && item(choice.id);
    const person=choice.type==='staff' && game.staff.find(s=>s.id===choice.id);
    const label=person?person.name+' · '+person.role:e?equipmentName(e):choice.type==='port'?SPECIALISTS[choice.id].name:choice.type==='advisor'?'シュウ':'来館者';
    const position=e?'（'+(e.x+1)+', '+(e.y+1)+'）':'';
    return btn('pick-overlap',esc(label+position),'','data-index="'+i+'"');
  }).join('');
}
const scene=createScene($('world'),{
  getState:()=>game,getView:()=>view,onPick:select,
  onOverlap:choices=>{overlapChoices=choices;setPage('overlap');},
  onPort:()=>openPort('store'),
  onAdvisor:()=>{if(game.advisor?.joined)setPage('advisor');},
  canPaint:()=>!page && isRepeatTool(view.draft),onStroke:handleStroke,
  onCell:(x,y,point)=>{
    const d=view.draft;
    if(!d || ['remove','detach'].includes(d.kind) || page==='single-placement')return;
    if(page==='door-styles')closePanel();
    previewPiece(d,pieceAt(d,point));
  },
  onWallMountPick:id=>{
    const wall=item(id), d=view.draft;
    if(page==='single-placement' || !d?.mountOnly || !wall || wall.type!=='wallTile' || !wall.edge)return;
    previewPiece(d,{...d,x:wall.x,y:wall.y,rot:wall.rot});
  },
  onVisitor:showVisitor,onStaff:showStaff,
  onZoom:z=>{view.zoom=Math.min(1.8,Math.max(.7,z));}
});
const walk=createWalk($('walk-canvas'),{
  getState:()=>game, getLookSettings:()=>lookSettings, onStaff:showStaff,
  onPort:()=>openPort('store'),
  onFacility:id=>{exitWalk(false);select(id);},
  isStaffPanelOpen:()=>book.visible||page==='staff-person'||page==='walk-settings', onExit:()=>exitWalk()
});
let walkClockTipShown=false;
function enterWalk(){
  if(!slot || walking || (!isCreator(game) && game.setupStage!=='ready'))return;suspendDraft();closePanel();skipTarget=null;walking=true;$('walk-layer').hidden=false;
  document.body.classList.add('is-walking');walk.enter();navState();
  if(!walkClockTipShown&&!isCreator(game)){
    toast('時間を止めても館内を歩けるよ');
    walkClockTipShown=true;
  }
}
function exitWalk(restorePlan=true){
  if(!walking)return;walk.leave();walking=false;$('walk-layer').hidden=true;document.body.classList.remove('is-walking');
  if(page==='staff-person'||page==='walk-settings')closePanel();
  if(!(restorePlan && resumeDraft()) && game.setupStage!=='ready')resumeSetup();
  navState();storeGame();
}
function navState(){
  showPortCall();
  const active=walking?'walk':view.draft?'build':({build:'build',studio:'build',expand:'build',sell:'build',animals:'animals',fish:'animals',supplier:'animals','species-catalog':'animals',purchase:'animals',bought:'animals','choose-display':'animals',facilities:'facilities',staff:'staff','commerce-staff':'staff','staff-person':'staff',finance:'finance','management-tools':'finance','management-bank':'finance','management-books':'finance',advisor:'finance',notices:'finance',maps:'finance',restart:'finance',opening:'finance',noStaff:'finance',fares:'finance',detail:'facilities',skip:'finance'})[page];
  const customName=playableSlot(slot) && game.aquariumName;
  const headerName=customName || '潮音水族館';
  $('venue-title').textContent=headerName;
  $('venue-title').title=headerName;
  venueBadge();
  $('map-name').textContent='セーブ選択';
  $('map-switch').title='セーブデータを選ぶ';
  const setup=game.setupStage!=='ready';
  const creator=isCreator(game);
  const neutralManagement=!!slot && !creator && !setup && !page && !walking && !view.draft;
  $('dock-position').hidden=!slot || !!(page || walking || view.draft);
  $('advisor-note').hidden=!slot || !!(page || walking || view.draft) || !game.advisor?.adviceEnabled || performance.now()>=adviceUntil;
  view.idleView=neutralManagement && fadeObstructions;
  const fade=$('idle-view');
  fade.hidden=!neutralManagement;
  fade.setAttribute('aria-pressed',String(fadeObstructions));
  fade.textContent=fadeObstructions?'壁透過 ON':'壁透過 OFF';
  $('aquarium').classList.toggle('creator-mode',creator);
  $('venue-subtitle').classList.toggle('mode-label',!!slot);
  $('finance-label').textContent=creator?'制作設定':'経営';
  $('finance-help').textContent=creator?'営業・時刻':'収支・宣伝';
  $('animal-help').textContent=creator?'飼育・追加':'飼育・仕入れ';
  document.querySelector('.toolbar [data-action=save]').disabled=!slot;
  $('return-label').textContent=creator?'制作画面に戻る':'経営に戻る';
  $('walk-settings-toggle').setAttribute('aria-expanded',String(page==='walk-settings'));
  $('aquarium').classList.toggle('foyer',!slot || ['modes','management-options','name','restart'].includes(page));
  refreshGuide();
  for(const b of document.querySelectorAll('[data-menu]')){
    const ok=b.dataset.menu===active;
    b.disabled=!slot || (setup && !['build','finance'].includes(b.dataset.menu) && !(creator && b.dataset.menu==='walk'));
    b.classList.toggle('selected',ok);b.setAttribute('aria-pressed',String(ok));
  }
  const dbg=document.querySelector('[data-action="debug"]');if(dbg){dbg.classList.toggle('selected',view.debug);dbg.setAttribute('aria-pressed',String(view.debug));}
}
const dutyLabels={counter:'入館受付',shop:'売店',restaurant:'厨房'};
function venueBadge(){
  const ready=slot && !isCreator(game) && game.setupStage==='ready' && !game.bankrupt;
  $('venue-badge').disabled=!ready || !!game.directorShift || walking || !!view.draft || !!page;
  const duty=dutyLabels[game.directorShift?.type];
  const detail=duty ? duty+'を代行中' : (currentPublicity(game)?'宣伝中':'宣伝・昇格')+($('venue-badge').disabled?'':' ›');
  const label=ready?'★'+game.venueGrowth.rank+'　'+detail:slot?mapNames[slot]:'SHIONE AQUARIUM';
  if($('venue-subtitle').textContent!==label)$('venue-subtitle').textContent=label;
}
function setHud(){
  const readingResult=readingReceptionResult();
  const d=dateParts(game.minute),open=isOpen(game),locked=!slot||preparing(),missingAccess=game.hasOpened && !!openingReadiness(game),speed=locked||readingResult?0:skipTarget!==null?'skip':game.speed;
  const onDuty=!!game.directorShift;
  const key=[game.minute,game.hasOpened,game.creatorSettings?.visitors,game.cash,game.profit,game.visitors.length,speed,open,locked,missingAccess,game.bankrupt,onDuty,readingResult].join('|');if(key===hudKey)return;hudKey=key;
  showPortCall();
  venueBadge();
  if(slot && game.setupStage==='ready'){
    const phase=serviceState(game).phase;
    if(isCreator(game) && !page && $('map-guide').dataset.stage!==phase)refreshGuide();
    if(page==='directory' && $('panel').dataset.phase!==phase){
      $('panel').dataset.phase=phase;fillDirectory($('panel'),game);
    }
  }
  if(page==='detail' && selected()?.type==='counter'){
    const enter=$('panel').querySelector('[data-action="director-start"]');
    if(enter)enter.textContent=receptionEntryLabel();
  }
  $('date').textContent=d.year+'年 '+d.month+'月'+d.day+'日';
  $('time').textContent=String(d.hour).padStart(2,'0')+':'+String(d.minute).padStart(2,'0');
  $('cash').textContent=slot?funds(game.cash):'—';
  $('gain-caption').textContent=isCreator(game)?'来館設定':'当月利益';
  $('profit').textContent=isCreator(game)?(game.hasOpened&&!game.creatorSettings.visitors?'自動':game.creatorSettings.visitors+'人'):!slot?'—':signedYen(game.profit);
  $('profit').classList.toggle('negative',game.profit<0);
  $('count').textContent=game.visitors.length+'人';$('open-status').textContent=!slot?'開始前':isCreator(game)&&!game.hasOpened?'制作中':game.bankrupt?'営業終了':missingAccess?'設備不足':locked?'開館準備':open?(isCreator(game)?'試験営業中':'営業中'):'閉館中';
  $('open-status').classList.toggle('closed',!open);
  document.querySelector('.pace [data-action="skip"]').disabled=locked || game.bankrupt || isCreator(game) || onDuty || readingResult;
  const play=document.querySelector('.pace [data-speed="1"]');
  play.title=onDuty?'業務速度':'通常速度';play.setAttribute('aria-label',play.title);
  document.querySelectorAll('[data-speed]').forEach(b=>{
    const requested=Number(b.dataset.speed);
    b.disabled=locked || game.bankrupt || readingResult || (onDuty && requested>1);
    b.classList.toggle('selected',requested===speed);
    b.setAttribute('aria-pressed',String(requested===speed));
  });
}
function catalogTiles() {
  function tile(type) {
    const fixture = CATALOG[type];
    const price = isCreator(game) ? '無料' : yen(buildCost(game,{kind:'new',type}).cost);
    const footprint=fixture.subcell?'¼マス':fixture.w+'×'+fixture.h;
    const size=type==='wallTank'?'壁に設置':isEdgeType(type)?'床の辺':footprint;
    const water=fixture.water?'<span class="build-water">'+esc(fixture.water)+'</span>':'';
    return '<button class="tile" data-build="'+type+'">'+thumb(type)
      +'<span class="build-name">'+esc(type==='wallTank'?'後付け壁水槽':fixture.name)+water+'</span>'
      +'<small><b>'+price+'</b><span>'+size+'</span></small></button>';
  }
  if(buildCategory!=='all'){
    const types=BUILD_CATEGORIES[buildCategory].types;
    // Show reception in both lists without adding it to the retail ledger.
    if(buildCategory==='shops')return ['counter',...types].map(tile).join('');
    // Standalone tanks can be built on a new plot without a supporting wall.
    if(buildCategory==='tanks')return types.filter(type=>type!=='wallTank').map(tile).join('')+tile('wallTank');
    return types.map(tile).join('');
  }
  // Keep frequently used pieces together and list each fixture only once,
  // including the wall aquarium available under both walls and tanks.
  const basics=game.items.some(e=>e.type==='counter')?['tiny','small','counter','bench']:['counter','tiny','small','bench'];
  const remaining=new Set(BUILD_TYPES);
  function section(label,types) {
    const rows=types.filter(type=>remaining.delete(type)).map(tile);
    return rows.length?'<h3 class="build-section">'+label+'</h3>'+rows.join(''):'';
  }
  const groups=Object.entries(BUILD_CATEGORIES).filter(([key])=>key!=='all');
  return section('基本設備',basics)+groups.map(([,category])=>section(category.label,category.types)).join('');
}
function catalogNavigation(){
  const tabs='<div class="panel-tabs build-tabs">'+[['catalog','建築素材'],['studio','海の工房'],['stocks','ストック '+game.stock.length],['land',isCreator(game)?'土地拡張':'増築・土地'],['prices','価格表']].map(([action,label])=>btn(action,label,buildTab===action?'primary':'','aria-pressed="'+(buildTab===action)+'"')).join('')+'</div>';
  if(buildTab!=='catalog')return tabs;
  const filters=Object.entries(BUILD_CATEGORIES).map(([key,category])=>
    btn('build-filter',key==='shops'?'受付・店舗':category.label,'','data-value="'+key+'" aria-pressed="'+(key===buildCategory)+'" aria-controls="catalog-tiles"'));
  return tabs+'<div class="build-categories" role="group" aria-label="建築素材の分類">'+filters.join('')+'</div>';
}
function catalog(){
  if(buildTab==='prices'){
    function prices(entries){
      return '<table class="price-table"><thead><tr><th scope="col">設備</th><th scope="col">購入費</th><th scope="col">月額維持費</th></tr></thead><tbody>'
        +entries.map(e=>'<tr><th scope="row">'+esc(e.name)+'</th><td>'+yen(isCreator(game)?0:e.price)+'</td><td>'+yen(isCreator(game)?0:e.upkeep)+'</td></tr>').join('')+'</tbody></table>';
    }
    const upcoming=Object.values(PRICE_BOOK).filter(e=>e.locked);
    return prices(BUILD_TYPES.map(type=>{
      if(type!=='wallTank')return CATALOG[type];
      const {cost,upkeep}=buildCost(game,{kind:'new',type});
      return {name:'後付け壁水槽',price:cost,upkeep};
    }))+(isCreator(game)?'':'<h3 class="section-title">解禁予定の水槽</h3>'+prices(upcoming));
  }
  if(buildTab==='stocks'){
    return (game.stock.length?game.stock.map(e=>'<div class="stock-card"><div class="stock-summary">'+thumb(e.type,e)+'<div><strong>'+esc(equipmentName(e))+'</strong><small>Lv.'+e.level+' · 耐久度 '+Math.round(e.durability)+'％</small></div></div><div class="stock-actions"><button class="btn primary" data-reuse="'+esc(e.id)+'">再設置 ¥0</button>'+(petFixture(e.type)?'':'<button class="btn" data-sale="'+esc(e.id)+'">売却 '+yen(salePrice(e,game))+'</button>')+'</div></div>').join(''):'<p class="note">撤去した設備はここに保管されるよ。再設置は無料。</p>');
  }
  if(buildTab==='land'){
    const {w,h}=landBounds(game), next=nextExpansion(game);
    const current=w+' × '+h;
    const land=next?'<div class="land-size"><span>敷地 '+current+' → '+next.w+' × '+next.h+'</span>'
      +btn('expand','土地拡張 '+yen(next.price),'primary',game.cash<next.price?'disabled':'')+'</div>'
      +(game.cash<next.price?'<p class="note">土地代が現金残高を上回っているよ。</p>':'')
      :row('敷地はすべて開放済み',current+' マス');
    return land+(isCreator(game)?'':roomMenu());
  }
  const next=firstExhibitGuide();
  const prep=(next || isCreator(game))?'':openingReadiness(game);
  const guide=next||(prep?'<p class="build-hint">'+esc(prep)+'</p>':'');
  const intro=guide?'<div id="catalog-guide"'+(buildCategory==='all'?'':' hidden')+'>'+guide+'</div>':'';
  return intro+'<div class="tiles" id="catalog-tiles">'+catalogTiles()+'</div>';
}
const commerceTabs={sales:'営業成績',settings:'価格・在庫',equipment:'設備・配置'};
const tankTabs={care:'飼育状況',fish:'生体移動',journal:'水温・記録',equipment:'設備・配置'};
function directorSalesRows(period){
  const receipts=period.director;
  if(!receipts)return '';
  let html='';
  for(const [mode,label] of [['manual','館長の手動提供'],['skip','スキップ提供']]){
    const receipt=receipts[mode];
    if(receipt)html+=row(label,receipt.count+'件 · '+yen(receipt.revenue)+'（基準との差 '+signedYen(receipt.revenue-receipt.base)+'）');
  }
  if(receipts.waste)html+=row('厨房の廃棄原価',yen(receipts.waste.cost));
  return html;
}
function detailTabs(labels,current,action){
  const tabs=Object.entries(labels).map(([key,label])=>action==='commerce'
    ? '<button type="button" class="btn" data-commerce-tab="'+key+'" aria-pressed="'+(current===key)+'">'+label+'</button>'
    : btn(action,label,'','data-value="'+key+'" aria-pressed="'+(current===key)+'"')).join('');
  return '<div class="detail-switches" role="group" aria-label="施設の表示">'+tabs+'</div>';
}
function commerceFigures(e,status){
  const {today,month}=getFacilitySales(game,e.id);
  const {product,settings,staff}=status;
  const shelf=e.type==='shop' && settings.shopLines?shopShelf(e):[];
  const nearby=nearbyDisplays(game,e).length;
  return {
    status:status.label==='利用位置へ通行不可'?'通行不可 · 施設の正面に通路をつなぐか、向きを変えてね。'
      :status.label==='職員用通路が塞がっている'?'職員口がふさがっているよ。「設備・配置」から移設を選んで「！」の場所を確認しよう。':status.label,
    staff:product.role?(staff?staff.name+'（'+product.role+'）':product.role+'が未配置'):'無人販売',
    stock:settings.stock+' / '+storageCapacity(e), price:yen(settings.price),
    full:shelf.length?shelf.every(g=>g.stock===g.capacity):settings.stock>=storageCapacity(e),
    gallery:nearby ? '近くに展示が'+nearby+'か所。見学後に立ち寄りやすい配置だよ。'
      : '水槽の観覧場所からレジまで、歩いて4マス以内が目安だよ。',
    todayWalkIns:(today.fromDisplay??0)+'人',monthWalkIns:(month.fromDisplay??0)+'人',
    stockLines:shelf.map(g=>g.name+' '+g.stock+'/'+g.capacity).join('、'),
    todayUsers:today.units+(e.type==='restaurant'?'品':'人'),monthUsers:month.units+(e.type==='restaurant'?'品':'人'),todayRevenue:yen(today.revenue),monthRevenue:yen(month.revenue),
    todayCost:yen(today.cost),monthCost:yen(month.cost),todayGross:yen(today.revenue-today.cost),monthGross:yen(month.revenue-month.cost),
    toggle:settings.enabled?'営業を休止':'営業を再開',auto:'自動補充 '+(settings.autoRestock?'ON':'OFF')
  };
}
function commercePanel(e){
  const status=commerceStatus(game,e);
  const {product,settings}=status;
  const figures=commerceFigures(e,status);
  const value=key=>'<span data-commerce-field="'+key+'">'+esc(figures[key])+'</span>';
  const label='<p class="commercial-state" data-trading="'+status.open+'">'+value('status')+'</p>';
  if(commerceTab==='sales'){
    if(isCreator(game)){
      return '<section class="commercial-panel">'+label+'<p class="note">館長が代行すれば、スタッフなしでも接客できるよ。模擬売上は資金に影響しないよ。</p>'
        +row('担当',value('staff'))+(figures.stockLines?row('商品別の在庫',value('stockLines')):row(e.type==='restaurant'?'共通食材':'在庫',value('stock')))
        +row('基準売価',value('price'))+'</section>';
    }
    const periodRow=(name,day,month)=>'<tr><th scope="row">'+name+'</th><td>'+value(day)+'</td><td>'+value(month)+'</td></tr>';
    return '<section class="commercial-panel">'+label
      +'<table class="commercial-sales" aria-label="施設の販売成績"><thead><tr><th scope="col">販売成績</th><th scope="col">本日</th><th scope="col">当月</th></tr></thead><tbody>'
      +periodRow(e.type==='restaurant'?'提供数':'利用者数','todayUsers','monthUsers')
      +(e.type==='shop'?periodRow('うち近くの展示から','todayWalkIns','monthWalkIns'):'')
      +periodRow('売上','todayRevenue','monthRevenue')
      +periodRow('商品原価','todayCost','monthCost')+periodRow('粗利益','todayGross','monthGross')+'</tbody></table>'
      +(e.type==='shop'?'<p class="note">'+value('gallery')+'</p>':'')
      +'<div data-director-receipts>'+directorSalesRows(getFacilitySales(game,e.id).month)+'</div>'
      +row('月間維持費',yen(CATALOG[e.type].upkeep))+(figures.stockLines?row('商品別の在庫',value('stockLines')):row(e.type==='restaurant'?'共通食材の在庫（食分）':esc(product.name)+'の在庫',value('stock')))
      +row('担当',value('staff'))+(product.role?btn('commerce-staff','スタッフ管理'):'')+'</section>';
  }
  const priceLabel=e.type==='restaurant' || figures.stockLines?'基準売価':e.type==='arcade'?'利用料金':'販売価格';
  return '<section class="commercial-panel">'+label
    +'<form id="commerce-price-form"><label for="commerce-price">'+esc(product.name)+'の'+priceLabel+'（円）</label>'
    +'<input id="commerce-price" type="number" inputmode="numeric" min="0" max="'+MAX_COMMERCE_PRICE+'" step="1" required value="'+settings.price+'">'
    +'<button type="submit" class="btn primary">価格を反映</button></form>'
    +(!isCreator(game)?'<p class="note">標準価格 '+yen(product.price)+'。大幅に値上げすると買う人が減るよ。</p>':'')
    +row('現在の'+priceLabel,value('price'))+row(e.type==='restaurant'?'カレー1食の原価':'1回あたりの原価',yen(product.cost))
    +(figures.stockLines?row('商品別の在庫',value('stockLines')):row('在庫 / 上限',value('stock')))
    +'<div class="commercial-controls">'+btn('commerce-auto',value('auto'),'','aria-pressed="'+settings.autoRestock+'"')
    +btn('commerce-restock','満数まで補充','',figures.full?'disabled':'')+'</div>'
    +(isCreator(game)?'<p class="note">試験営業の価格と在庫は、試験を終了するとリセットされるよ。</p>':'<p class="note">'+(e.type==='restaurant'?'料理の売価はカレーの基準売価に連動するよ。調理済みの食材を廃棄したときも原価がかかるよ。':'')
    +(e.type==='vending'?'自販機は納入業者が補充するよ。':'担当スタッフが補充するよ。')+'自動補充は1日1回。原価は販売時に精算するよ。</p>')
    +btn('commerce-toggle',value('toggle'))+'</section>';
}
function refreshCommercePanel(){
  const panel=$('panel').querySelector('.commercial-panel'),e=selected();
  if(!panel || !e)return;
  const status=commerceStatus(game,e),figures=commerceFigures(e,status);
  for(const node of panel.querySelectorAll('[data-commerce-field]')){
    const next=figures[node.dataset.commerceField];
    if(node.textContent!==next)node.textContent=next;
  }
  panel.querySelector('.commercial-state').dataset.trading=String(status.open);
  const receipts=panel.querySelector('[data-director-receipts]');
  if(receipts){
    const html=directorSalesRows(getFacilitySales(game,e.id).month);
    if(receipts.innerHTML!==html)receipts.innerHTML=html;
  }
  const refill=panel.querySelector('[data-action="commerce-restock"]');
  if(refill){
    refill.disabled=figures.full;
    panel.querySelector('[data-action="commerce-auto"]').setAttribute('aria-pressed',String(status.settings.autoRestock));
  }
}
function applyCommerceChange(error,message){
  if(error){toast(error);return;}
  syncStaffWork(game);storeGame();setHud();refreshCommercePanel();toast(message);
}
function facilityMetrics(e){
  const c=CATALOG[e.type];
  const metric=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  return '<dl class="care-metrics facility-metrics">'+metric('耐久度','<span data-durability>'+Math.round(e.durability??100)+'％</span>')
    +metric('設備レベル','Lv.'+e.level)+metric('月間維持費',yen(isCreator(game)?0:c.upkeep))+'</dl>';
}
function facilityActions(e){
  return '<div class="detail-actions">'+(designGroup(e)?btn('redesign','模様替え','primary'):'')+(petFixture(e.type)?'':btn('upgrade','設備強化'))+btn('move','移設')+btn('turn','向き変更')
    +(e.type==='wallTile' && e.edge?btn('fit-wall','水槽を後付け'):'')
    +(e.type==='wallTank'?btn('detach-wall','水槽だけ外す'):'')
    +btn('remove',e.type==='wallTank'?'壁ごと撤去':'撤去・ストック','danger')+'</div>';
}
function equipmentWork(e){
  if(petFixture(e.type))return '<div class="actions">'+btn('port-shu',game.advisor?.joined?'シュウと遊ぶ':'シュウを迎える','primary')+
    btn('port','訪問手帳')+'</div>'+row(e.type==='snackLocker'?'おやつ':'お昼寝',e.type==='snackLocker'?inLocker(game)+' / '+lockerCapacity(game)+' 個':'通れる床をつなごう');
  if(CATALOG[e.type].layer==='floor'){
    const choices=BUILD_CATEGORIES.floors.types.filter(type=>type!==e.type).map(type=>
      btn('refloor',thumb(type)+'<span>'+esc(CATALOG[type].name)+'<br>'+yen(refloorCost(game,e.id,type))+'</span>','','data-material="'+type+'"'));
    return '<details><summary class="btn">床材を張り替える</summary><p class="note">旧床はストックへ。表示額には撤去費を含むよ。</p>'
      +'<div class="refloor-actions">'+choices.join('')+'</div></details>';
  }
  if(e.type==='staffDoor')return '<p class="note">職員と館長が通れる扉。来館者は通らないよ。</p>';
  if(e.type==='partitionDoor')return '<p class="note">展示室の間を、来館者も職員も通り抜けられるよ。</p>';
  if(e.type==='exit')return '<p class="note">来館者が帰るときに使う出口だよ。</p>';
  if(e.type!=='careStation' && e.type!=='nursery')return '';
  const {reason,species,groups}=husbandryStatus(game,e.id);
  if(reason)return '<p class="note">'+esc(reason)+'</p>';
  if(e.type==='careStation')return '<p class="note">'+groups+'水域をまとめてお世話。給餌には飼料を使うよ。</p>'
    +'<div class="care-buttons">'+btn('husbandry','一括給餌','primary','data-work="feed"')+btn('husbandry','一括清掃','','data-work="change"')+'</div>';
  return '<p class="note">1日に1匹、選んだ種類の稚魚を予備水槽に迎えられるよ。</p><div class="care-buttons">'
    +species.map(f=>btn('husbandry',esc(f.name)+'を繁殖','primary','data-work="breed" data-species="'+esc(f.id)+'"')).join('')+'</div>';
}
function detail(e){
  const c=CATALOG[e.type],commercial=supportsService(game) && Object.hasOwn(PRODUCTS,e.type);
  const tab=commercial?commerceTab:c.capacity?tankTab:'equipment';
  const tabs=commercial?detailTabs(isCreator(game)?{...commerceTabs,sales:'試験営業'}:commerceTabs,tab,'commerce'):detailTabs(tankTabs,tab,'tank-tab');
  const back=careReturn?'animals':detailFromFacilities?'facilities':'';
  const heading='<span class="detail-heading">'+thumb(e.type,e,'detail-thumb')+'<span>'+esc(equipmentName(e))
    +' <small>'+esc(locationLabel(e))+'</small></span></span>';
  const returnButton=back?btn(back,back==='facilities'?'施設一覧へ':careList.expanded?'個体へ':'生体管理へ','detail-return'):'';
  const toolbar='<div class="detail-toolbar">'+returnButton+((c.capacity||commercial)?tabs:'')+'</div>';
  let body;
  if(tab==='equipment'){
    body=equipmentWork(e)+facilityMetrics(e)+facilityActions(e);
  }else if(commercial){
    body=commercePanel(e);
  }else if(c.capacity){
    if(tab==='fish')body=tankFishContents(e);
    else if(tab==='journal')body=tankControlsUI(e,tankCare(game,e));
    else{
      body='<section class="tank-care"><div class="care-buttons">'+(isCreator(game)?'':directorCareButtonsUI(e))+btn('care-supplies','飼料在庫')+'</div>'
        +'<div id="care-status">'+tankStatusUI(game,e,tankCare(game,e))+'</div></section>';
    }
  }
  if(Object.hasOwn(JOB_LABELS,e.type) && !game.hasOpened){
    const step=entranceTask(game);
    body='<div class="care-buttons">'+(step?btn(step.action,step.label,'primary'):btn('opening',isCreator(game)?'試験営業の準備':'開館の準備','primary'))+'</div>'+body;
  }else if(Object.hasOwn(JOB_LABELS,e.type) && (tab==='sales' || e.type==='counter')){
    const label=e.type==='counter'?receptionEntryLabel():e.type==='restaurant'?'館長が厨房に入る':'館長が働く';
    body='<div class="care-buttons">'+btn('director-start',label,'primary')+'</div>'+body;
  }
  return title(heading,body,'',returnButton||c.capacity||commercial?toolbar:'');
}
function facilitiesPanel(){
  if(!game.items.length)return title('施設一覧','<p class="note">設置済みの設備はまだないよ。</p>'+btn('build','建築素材を選ぶ','primary'));
  const filters=Object.entries(facilityCategories).map(([key,label])=>{
    const active=facilityCategory===key;
    return btn('filter-facilities',label,active?'primary':'','data-category="'+key+'" aria-pressed="'+active+'"');
  }).join('');
  const toolbar='<div class="panel-tabs facility-filters" role="group" aria-label="施設のカテゴリ">'+filters+'</div>';
  const rows=game.items.filter(e=>{
    const category=CATALOG[e.type].capacity?'tanks':e.type==='counter'||Object.hasOwn(PRODUCTS,e.type)?'shops':'interior';
    return facilityCategory==='all' || facilityCategory===category;
  }).map(e=>'<button type="button" class="facility-row" data-select="'+esc(e.id)+'">'+thumb(e.type,e)
    +'<span>'+esc(equipmentName(e))+' <small>'+esc(locationLabel(e))+'</small></span><small>'+(Object.hasOwn(JOB_LABELS,e.type)?'接客・設定':'Lv.'+e.level)+'</small></button>');
  return title('施設一覧',rows.join('')||'<p class="note">このカテゴリの施設はまだないよ。</p>','',toolbar);
}
function backToFacilities(){
  const id=view.selectedId;
  setPage('facilities');
  if(id!=null)$('panel').querySelector('[data-select="'+CSS.escape(String(id))+'"]')?.focus({preventScroll:true});
}
function waterName(w){return ({sea:'海水',salt:'海水',fresh:'淡水',brackish:'汽水'})[w]||esc(w)||'海水';}
function exhibitName(tank,area){
  const name=area.members.length>1?'ジョイント水槽（'+area.members.length+'区画）':equipmentName(tank);
  return name+locationLabel(tank);
}
function exhibitTanks(){
  const shown=new Set(), entries=[];
  for(const tank of tanks()){
    if(shown.has(tank.id))continue;
    const area=tankContents(game.items,tank,capacity);
    area.members.forEach(member=>shown.add(member.id));
    entries.push({tank,area,name:exhibitName(tank,area)});
  }
  return entries;
}
function firstExhibitGuide(){
  if(game.setupStage!=='ready')return '';
  const step=entranceTask(game);
  if(step)return '<div class="catalog-service">'+btn(step.action,step.label,'primary')+'<span>'+esc(step.hint)+'</span></div>';
  if(isCreator(game)){
    const {label,phase}=serviceState(game);
    return phase==='ready'?'<div class="catalog-service">'+btn('service-gate',label,'primary')+'<span>朝9時から接客で遊べるよ</span></div>':'';
  }
  if(!preparing())return '';
  const info=openingChecklist(game);
  if(!info.counter || info.fish>0)return '';
  let next;
  if(!info.tanks)next='<p class="note">超小型水槽なら1マスに置けるよ。</p>'+btn('guide-tank','水槽を置く');
  else if(!game.reserve.length)next='<p class="note">水槽に合う魚を選ぼう。</p>'+btn('guide-fish','魚を選ぶ');
  else next='<p class="note">予備水槽の魚を選んで移そう。</p>'+btn('animals','展示先を選ぶ','','data-tab="move"');
  return '<div class="section-title">最初の展示を作る</div>'+next;
}
function quantityControl(amount,max){
  return '<div class="fish-quantity"><label for="fish-quantity">匹数</label>'
    +btn('fish-step','−','', 'data-step="-1" aria-label="1匹減らす"')
    +'<input id="fish-quantity" type="number" inputmode="numeric" min="1" max="'+max+'" step="1" value="'+amount+'">'
    +btn('fish-step','＋','', 'data-step="1" aria-label="1匹増やす"')+'</div>';
}
function exhibitChoices(){
  const valid=Number.isSafeInteger(displayQuantity) && displayQuantity>0
    && displayQuantity<=speciesCounts(game.reserve).get(displaySpecies);
  return exhibitTanks().map(({tank,area,name})=>{
    const free=stockRoom(area.members,displaySpecies,capacity);
    const water=SPECIES[displaySpecies].water;
    const needsChange=water!==tank.water;
    const reason=needsChange && area.fish.length?'水質が違う':free===0?'サイズまたは空き容量が不足（'+SPECIES[displaySpecies].minTankLabel+'）':displayQuantity>free?'この種はあと '+free+' 匹':'';
    const change=needsChange && !area.fish.length;
    const action=(change?(area.members.length>1?'全区画を':'')+water+'に切り替えて':'')+(valid?displayQuantity+'匹を展示':'ここに展示');
    return '<div class="row"><span>'+esc(name)+' · '+waterName(tank.water)+' · '+area.fish.length+' 匹 · '+area.usedCapacity+' / '+area.capacity+' 枠'+(reason?' · '+reason:'')+'</span>'
      +btn('display-in',action,'','data-tank="'+esc(tank.id)+'" '+(change?'data-water="'+water+'" ':'')+(reason||!valid?'disabled':''))+'</div>';
  }).join('')||'<p class="note">展示水槽がまだないよ。</p>';
}
function exhibitPicker(){
  const held=speciesCounts(game.reserve).get(displaySpecies);
  const selectedName=displayAnimalId&&variantName(game.animals?.find(a=>a.id===displayAnimalId));
  return row(esc(selectedName||fishName(displaySpecies)),'予備 '+held+' 匹')+(displayAnimalId?row('展示する個体',esc(displayAnimalId)):quantityControl(displayQuantity,held))
    +'<div id="fish-quote">'+exhibitChoices()+'</div>'+btn('tank-catalog','水槽を建てる');
}
function backToAnimalList(){
  const id=careList.expanded;
  careList.expanded=null;careList.detailTab='status';renderPanel();
  const body=$('panel').querySelector('.panel-body');
  body.scrollTop=careList.listScroll;
  if(id)body.querySelector('[data-action="care-animal"][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
}
function animals(){
  if(animalTab==='care' && careList.expanded)return '<section id="care-list">'+careListUI(game,careList)+'</section>';
  const tabs=['care','move','feed'].map((key,i)=>btn('animal-tab',['飼育状況','移動・仕入れ','飼料'][i],'','data-value="'+key+'" aria-pressed="'+(animalTab===key)+'"')).join('');
  const switcher='<div class="care-buttons animal-tabs" role="group" aria-label="生体管理の表示">'+tabs+btn('species-catalog','生体図鑑')+'</div>';
  const supplier=btn('supplier',isCreator(game)?'生体を追加':'仕入れ業者から購入','primary');
  if(animalTab==='care' && !game.reserve.length && !tanks().some(t=>t.fish.length)){
    const setup=!tanks().length ? btn('tank-catalog','水槽を建てる','primary') :
      isCreator(game)?'':btn('guide-fish','水槽に合う魚を選ぶ','primary');
    return switcher+'<div class="empty-fish"><p>魚は仕入れたあと、予備水槽から展示水槽に移せるよ。</p>'
      +'<div class="actions">'+setup+supplier+'</div></div>';
  }
  if(animalTab==='feed')return switcher+'<section id="care-supplies">'+suppliesUI(game)+'</section>';
  if(animalTab==='care')return switcher+'<section id="care-list">'+careListUI(game,careList)+'</section>'+supplier;
  const list=exhibitTanks().map(({tank,area,name})=>'<button class="facility-row" data-fish-tank="'+esc(tank.id)+'">'+thumb(tank.type,tank)+'<span>'+esc(name)+'</span><strong>'+area.fish.length+' 匹</strong></button>').join('');
  return switcher+supplier+'<div class="section-title">展示水槽</div>'
    +(list||'<p class="note">展示水槽はまだないよ。</p>')+'<div class="section-title">予備水槽 · '+game.reserve.length+' 匹</div>'+([...speciesCounts(game.reserve)].map(([k,n])=>'<div class="row"><span>'+esc(fishName(k))+' × '+n+'</span>'+btn('choose-display','展示先を選ぶ','', 'data-fish="'+esc(k)+'"')+'</div>').join('')||'<p class="note">生体はいません。</p>');
}
function isSpeciesPage(value){return value==='supplier'||value==='species-catalog';}
function updateSpeciesList(reset=false){
  refreshSpeciesBrowser($('panel'),page,speciesBrowser,browserData,reset);
}
function starterPanel(){
  const cards=starterOffers(game).map(({id,price,switchWater})=>{
    const fish=SPECIES[id], [x,y,w,h]=swimLayout[id][22];
    const scale=Math.min(92/w,44/h);
    const picture='<span class="starter-fish"><i style="width:'+w+'px;height:'+h+'px;background-image:url(assets/swim-'+id+'.png);background-position:'+(-x)+'px '+(-y)+'px;transform:translate(-50%,-50%) scale('+scale+')"></i></span>';
    const water=switchWater?'空の水槽を'+fish.water+'に変更':fish.water+'のまま展示';
    return btn('choose-starter',picture+'<strong>'+esc(fish.name)+'</strong><small>'+water+'</small><b>'+yen(price)+' / 匹</b>',
      'starter-option','data-value="'+id+'"');
  }).join('');
  const list=cards?'<div class="starter-list">'+cards+'</div>':'<p>展示できる空きがないよ。</p>'+btn('tank-catalog','水槽を建てる');
  return list+'<div class="starter-more">'+btn('supplier','全種類から探す')+'</div>';
}
function purchaseQuote(){
  const valid=Number.isSafeInteger(orderQuantity) && orderQuantity>=1 && orderQuantity<=MAX_ORDER;
  const cost=livestockOffers(game)[offerSpecies]*orderQuantity;
  const enough=isCreator(game)||cost<=game.cash;
  quotedBalance=game.cash;
  return row('合計金額',valid?yen(cost):'—')+row('購入後の残高',valid?funds(game.cash-cost):'—')
    +(!valid?'<p class="note">1〜'+MAX_ORDER+'匹で入力してね。</p>':!enough?'<p class="note">購入資金が足りないよ。</p>':'')
    +'<div class="actions">'+btn('buy-livestock',isCreator(game)?'追加を確定':'購入を確定','primary',valid && enough && !game.bankrupt?'':'disabled')+btn(purchaseBack,'取消')+'</div>';
}
function purchasePanel(){
  const price=livestockOffers(game)[offerSpecies], held=speciesCounts(game.reserve).get(offerSpecies)||0;
  const space=exhibitTanks().reduce((n,{tank,area})=>{
    if(area.fish.length && tank.water!==SPECIES[offerSpecies].water)return n;
    return n+stockRoom(area.members,offerSpecies,capacity);
  },0);
  return row(esc(fishName(offerSpecies)),esc(SPECIES[offerSpecies].water)+' · '+yen(price)+' / 匹')
    +row('展示の空き '+space+' 匹','予備に同種 '+held+' 匹')+row('現在の残高','<span id="purchase-funds">'+funds(game.cash)+'</span>')
    +quantityControl(orderQuantity,MAX_ORDER)+'<div id="fish-quote">'+purchaseQuote()+'</div>';
}
function updateFishQuantity(control){
  if(page!=='purchase' && page!=='choose-display')return;
  if(page==='purchase')orderQuantity=control.valueAsNumber;
  else displayQuantity=control.valueAsNumber;
  $('fish-quote').innerHTML=page==='purchase'?purchaseQuote():exhibitChoices();
}
function tankFishContents(e){
  const area=tankContents(game.items,e,capacity);
  const list=(a,dir)=>[...speciesCounts(a)].map(([k,n])=>{
    const free=stockRoom(area.members,k,capacity);
    const movable=dir==='out'?n:(SPECIES[k].water===e.water?Math.min(n,free):0);
    const attrs='data-fish="'+esc(k)+'" data-dir="'+dir+'"';
    const dest=dir==='out'?'予備へ':'展示へ';
    return '<div class="row"><span>'+esc(fishName(k))+' × '+n+'</span><span class="fish-moves">'
      +btn('transfer','1匹'+dest,'',attrs+(movable?'':' disabled'))
      +(movable>1?btn('transfer',movable+'匹'+dest,'',attrs+' data-quantity="'+movable+'"'):'')+'</span></div>';
  }).join('')||'<p class="note">生体はいません。</p>';
  const nextWater=e.water==='淡水'?'海水':'淡水';
  const water=row('現在の水質',waterName(e.water))+btn('tank-water',nextWater+'に切替','', 'data-water="'+nextWater+'" '+(area.fish.length?'disabled':''))
    +(area.fish.length?'<p class="note">水質を変えるには展示中の生体を予備水槽へ移してね。</p>':'')
    +(isJoint(e.type)?'<p class="note">この区画の水質を変更するよ。同じ水質で接する区画はつながるよ。</p>':'');
  return '<div class="detail-fish">'+water+'<div class="section-title">展示中 · '+area.fish.length+' 匹 · '+area.usedCapacity+' / '+area.capacity+' 枠</div>'+list(area.fish,'out')+'<div class="section-title">予備水槽</div>'+list(game.reserve,'in')+'</div>';
} 
function fishPanel(e){
  return title(esc(exhibitName(e,tankContents(game.items,e,capacity)))+'の生体',tankFishContents(e),'detail');
}
function nameForm(){
  return '<form id="name-form" class="setup-form"><label for="aquarium-name">水族館の名前</label>'
    +'<input id="aquarium-name" name="name" type="text" required maxlength="'+AQUARIUM_NAME_LIMIT+'" placeholder="例：潮音水族館" enterkeyhint="done" autocomplete="off">'
    +'<button type="submit" class="btn primary">館名を決める</button>'
    +'<p class="setup-next">'+(game.startingHall==='tide'
      ?'建物あり · 建設費 ¥0<br>入口・出口と奥の職員区画は完成済み。まずは受付を置こう。'
      :'次は、地図に入口を置こう。')+'</p></form>';
}
function legacyAdvisorPanel(){
  return '<p class="note">この館の難易度は「普通」。これまでの施設・生体・資金を引き継いで、経営アドバイザーのシュウを迎えられるよ。</p>'
    +'<div class="actions">'+btn('legacy-join','シュウを迎える','primary')+btn('legacy-decline','迎えずに続ける')+'</div>'
    +'<p class="note">どちらを選んでも重要な警告は届くよ。</p>';
}
function warningAction(warning){
  if(warning.personnel || warning.caseId || warning.staffId){
    const attrs=warning.caseId?'data-case="'+esc(warning.caseId)+'"':'';
    return btn('personnel-notice',warning.caseId?'本人と相談する':'職場の状態を見る','',attrs);
  }
  if(warning.tankId)return btn('care-tank','飼育状況を確認','','data-tank="'+esc(warning.tankId)+'"');
  if(warning.id?.startsWith('feed'))return btn('care-supplies','飼料在庫を確認');
  return '';
}
function warningList(warnings){
  if(!warnings.length)return '<p class="note">現在、対応が必要な警告はないよ。</p>';
  return warnings.map(w=>'<article class="notice-entry" data-warning="'+esc(w.id)+'" data-severity="'+esc(w.severity)+'"><h3><span>'
    +(w.severity==='critical'?'重大':'警告')+'</span> '+esc(w.title)+'</h3><p>'+esc(w.message)+'</p>'+warningAction(w)+'</article>').join('');
}
function noticesPanel(){
  return '<div id="warning-list">'+warningList(systemWarnings(game))+'</div>'
    +(game.advisor?.joined?'<div class="actions">'+btn('advisor','シュウに相談する（無料）')+'</div>':'');
}
function advisorPanel(){
  const enabled=game.advisor.adviceEnabled;
  return '<div class="shu-consult"><button type="button" data-action="pet-shu" aria-label="シュウをなでる" hidden>'
    +'<canvas id="shu-portrait" width="320" height="320"></canvas><span>なでる</span></button>'
    +'<blockquote class="thought" id="consultation">'+esc(advisorConsultation(game))+'</blockquote></div>'
    +'<div class="actions">'+btn('toggle-advice','自発的な助言 '+(enabled?'ON':'OFF'),'','aria-pressed="'+enabled+'"')
    +btn('notices','経営通知を見る')+btn('port-shu','抱っこ・おやつ','primary')+btn('port','訪問手帳')+'</div>';
}
function refreshNotifications(now){
  const management=!!slot && !isCreator(game);
  const enabled=management || !!(slot && isCreator(game) && game.creatorSettings.careDeterioration);
  const warnings=enabled?systemWarnings(game):[];
  currentWarnings=warnings;
  const shortcut=$('notice-shortcut'), count=$('notice-count');
  shortcut.disabled=!enabled;
  const critical=warnings.filter(w=>w.severity==='critical').length;
  const label=critical?'重大 '+critical+'件':warnings.length?'警告 '+warnings.length+'件':management?'経営通知 ▾':enabled?'飼育通知 ▾':'営業状況';
  if(count.textContent!==label)count.textContent=label;
  shortcut.dataset.severity=critical?'critical':warnings.length?'warning':'';
  if(enabled)shortcut.title=warnings.length?warnings[0].title+' · 通知を開く':'通知を開く';
  else shortcut.removeAttribute('title');
  const signature=JSON.stringify(warnings);
  if(signature!==warningSignature){
    warningSignature=signature;
    if(page==='notices'){
      const list=$('warning-list'), selected=document.activeElement?.closest('[data-warning]')?.dataset.warning;
      const scroll=list.closest('.panel-body'), top=scroll.scrollTop;
      list.innerHTML=warningList(warnings);
      if(selected)list.querySelector('[data-warning="'+CSS.escape(selected)+'"] button')?.focus({preventScroll:true});
      scroll.scrollTop=top;
    }
  }
  const advice=proactiveAdvice(game,warnings);
  const note=$('advisor-note');
  if(advice!==adviceText){
    adviceText=advice;adviceUntil=advice?now+12000:0;
    note.textContent=advice?'シュウ「'+advice+'」':'';
  }
  note.hidden=!advice || now>=adviceUntil || !!(page || walking || view.draft);
  if(page==='advisor' && game.advisor?.joined){
    const tip=advisorConsultation(game,warnings), consultation=$('consultation');
    if(consultation.textContent!==tip)consultation.textContent=tip;
  }
}
function fareForm(){
  const field=(id,label,value)=>'<label>'+label+'（円）<input type="number" name="'+id+'" inputmode="numeric" min="0" step="1" required value="'+value+'"></label>';
  return '<form id="fares-form" class="setup-form"><div class="fare-pair">'+field('adult','大人',game.admission??1200)+field('child','子供',game.childAdmission??600)+'</div>'
    +'<button type="submit" class="btn primary">入場料を決定</button></form>';
}
function openingPanel(){
  const info=openingChecklist(game);
  const condition=(label,ok)=>'<div class="opening-check '+(ok?'valid':'missing')+'"><strong>'+label+'</strong><span>'+(ok?'✓ 有効':'未達成')+'</span></div>';
  if(isCreator(game)){
    const {phase,label}=serviceState(game);
    const copy=openingReadiness(game)||'朝9時から夕方6時まで来館者を迎えるよ。スタッフや魚がいなくても、館長が接客できるよ。';
    return '<div class="opening-checks">'+condition('入口',info.door)+condition('受付',info.counter)+'</div>'
      +'<p class="note">'+esc(copy)+'</p><p class="note">試験営業では資金も経営ランクも変わらないよ。来館設定が0人なら、自動でお客さんが来るよ。</p>'
      +'<div class="actions open-actions">'+btn('service-gate',label,'primary')+btn('finance','制作設定')+'</div>';
  }
  const task=entranceTask(game,info);
  const optional=!task && !game.hasOpened && !info.fish;
  const actions=task?.action==='opening'?btn('management-bank','銀行融資を見る','primary')+btn('stocks','ストックを見る')
    :task?btn(task.action,task.label,'primary')+btn('build','建築へ')
    :(!game.hasOpened?btn('start-business','営業を開始する','primary'):'')
      +(optional?btn('guide-next',esc(guide.next.label)):btn('build','建築へ'));
  return '<div class="opening-checks">'+condition('入場ドア',info.door)+condition('受付カウンター',info.counter)+'</div>'
    +(task?'<p class="build-hint">'+esc(task.hint)+'</p>':optional?'<p class="build-hint">展示は開館後でも作れるよ。</p>':'')
    +'<div class="opening-figures">'+row('展示水槽',info.tanks+' 基')+row('展示生体',info.fish+' 匹')+row('スタッフ',info.staff+' 人')+row('現金残高',yen(info.cash))
    +row('月間予定維持費',yen(info.upkeep))+row('月間予定給与',yen(info.payroll))+row('月間予定固定支出',yen(info.fixed))+'</div>'
    +'<div class="actions open-actions">'+actions+'</div>';
}
function attemptOpen(approved=false){
  const info=openingChecklist(game);
  if(isCreator(game)){
    if(game.hasOpened)return;
    const error=startBusiness(game);
    if(error){toast(error);return;}
    refreshTrial('試験営業を開始！「接客で遊ぶ」からお店に入ろう');
    return;
  }
  if(!approved && !info.fish && info.door && info.counter){
    setPage('empty-exhibit');return;
  }
  const result=startBusiness(game,approved);
  if(result==='no-staff'){setPage('noStaff');return;}
  if(result){toast(result);setPage('opening');return;}
  lastFrame=null;setHud();closePanel();storeGame();
}
function facilityReport(summary, id, current){
  if(!summary.facilities.length)return '';
  const open=document.getElementById(id)?.open?' open':'';
  const entries=summary.facilities.map(f=>{
    const e=item(f.id), where=e?'（'+(e.x+1)+', '+(e.y+1)+'）':current?'（撤去済み）':'';
    const label=esc(CATALOG[f.type].name+' '+f.id+where);
    const heading=current && e?'<button type="button" class="btn" data-select="'+esc(e.id)+'">'+label+'</button>':label;
    return '<div class="section-title">'+heading+'</div>'+row(f.type==='restaurant'?'提供数 / 売上':'利用者 / 売上',f.units+(f.type==='restaurant'?'品':'人')+' / '+yen(f.revenue))
      +row('商品原価 / 粗利益',yen(f.cost)+' / '+signedYen(f.revenue-f.cost))+directorSalesRows(f);
  }).join('');
  return '<details id="'+id+'"'+open+'><summary class="btn">施設別の成績（'+summary.facilities.length+'施設）</summary>'+entries+'</details>';
}
function admissionRows(commerce){
  if(!commerce.receptionService)return row('入場料収入',yen(commerce.admissionRevenue));
  let html=row('入場料（基準額）',yen(commerce.admissionRevenue))
    +row('館長の受付による増減',signedYen(commerce.receptionAdjustment));
  for(const [mode,label] of [['manual','手動発券'],['skip','簡易発券']]){
    const line=commerce.receptionService[mode];
    if(line)html+=row('　'+label+'の内訳',line.count+'件 · '+signedYen(line.revenue-line.base));
  }
  return html;
}
function monthReport(r,detailsId){
  const entry=(label,value,format=yen)=>Number.isFinite(value)?row(label,format(value)):'';
  const period=Number.isInteger(r.year)&&Number.isInteger(r.month)?r.year+'年 '+r.month+'月の決算':'月次決算';
  let s='<h3 class="section-title">'+period+'</h3>'+entry('売上',r.revenue);
  const c=r.commerce;
  if(c){
    s+=admissionRows(c)+entry('商業施設売上',c.revenue)
      +entry('商品原価',c.cost)+entry('商業粗利益',c.revenue-c.cost,signedYen)
      +facilityReport(c,detailsId,false);
  }
  s+=entry('飼料購入費',r.feedCost)+(r.publicityCost?entry('宣伝費',r.publicityCost):'')+entry('費用合計',r.expenses)+entry('確定利益',r.profit,signedYen)
    +entry('翌月1日払いの維持費',r.fixedPayment?.upkeep)+entry('翌月1日払いの給与',r.fixedPayment?.payroll);
  if(r.loanPayment?.total)s+=entry('返済元本',r.loanPayment.principal)+entry('支払利息',r.loanPayment.interest);
  return s+entry('精算後の現金残高',r.cash);
}
function managementSnapshot(){
  return {...statusDashboard(game),hasTicket:!!admissionKeepsake(game),canReadVoices:game.setupStage==='ready' && !!guide,
    publicity:publicitySnapshot(game),growth:growthSnapshot(game),ranking:rankingSnapshot(game),name:game.aquariumName||'潮音水族館',warnings:currentWarnings};
}
function managementTools(){
  const controls=[];
  const task=entranceTask(game);
  if(game.setupStage!=='ready'){
    controls.push(btn('setup',game.setupStage==='name'?'館名を決める':'入場ドアを設置','primary'));
  }else{
    if(task)controls.push(btn(task.action,task.label,'primary'));
    else if(preparing())controls.push(btn('opening','営業開始の確認','primary'));
    controls.push(btn('port','港の訪問手帳'),btn('port-shu',game.advisor?.joined?'シュウと遊ぶ':'シュウを迎える'));
    controls.push(btn('fares','入場料を設定'),btn('management-bank','銀行融資'),
      btn('management-books','売上・決算の明細'),btn('skip','指定日まで進める','',preparing()?'disabled':''));
  }
  controls.push(btn('notices','経営通知'),btn('venue-sound','昇格音 '+(rankSoundEnabled()?'ON':'OFF'),'','aria-pressed="'+rankSoundEnabled()+'"'));
  if(game.advisor?.joined)controls.push(btn('advisor','シュウに相談する'));
  else if(game.advisor?.choicePending)controls.push(btn('legacy-advisor','シュウの加入を選ぶ'));
  return '<div class="management-tool-grid">'+controls.join('')+'</div>'
    +'<div class="management-file-tools">'+btn('save','保存')+btn('load','読み込み')+btn('maps','セーブ選択')+'</div>'
    +row('経営難易度',game.difficulty==='strict'?'厳しめ':'普通')+(task?btn('opening','営業条件を確認'):firstExhibitGuide());
}
function managementBooks(){
  const sales=monthlyCommerce(game);
  return '<h3 class="section-title">当月の売上明細</h3>'+admissionRows(sales)
    +(savingRate(game)?row('次の締めの維持費','装置・おやつで '+savingRate(game)+'％引き'):'')
    +row('商業施設売上',yen(sales.revenue))+row('商品原価',yen(sales.cost))
    +row('商業粗利益',signedYen(sales.revenue-sales.cost))+facilityReport(sales,'current-commerce-report',true)
    +(game.monthlyReport?monthReport(game.monthlyReport,'last-commerce-report'):'<p class="note">最初の月次決算は翌月1日に確定するよ。</p>')
    +(game.lastEvent?'<p class="note">'+esc(game.lastEvent.message)+'</p>':'');
}
function modeChoices(){
  const option=(name,icon,description)=>{
    const saved=inspectSlot(name);
    const blocked=protectedSlot(saved);
    return '<button type="button" class="btn mode-choice" data-start-slot="'+name+'" '+(blocked?'disabled':'')+'>'
      +'<span class="sprite '+icon+'" aria-hidden="true"></span><strong>'+mapNames[name]+'</strong>'
      +'<small>'+(blocked?'読み込めないセーブを保護中':description)+'</small></button>';
  };
  return '<div class="mode-choices">'+option('player','icon-chart','資本金1,000万円で館を育てる')+option('creator','icon-build','自由に建築・試験営業で接客')
    +'</div><p class="mode-note">セーブはモードごとに分かれるよ。</p>'
    +'<div class="actions">'+btn('maps','続きから・お手本の館を見る')+'</div>';
}
function mapChoices(){
  let body='<div class="map-choices">';
  for(const [name,label] of Object.entries(mapNames)){
    const saved=inspectSlot(name);
    if(!saved.exists && name!=='sample')continue;
    const blocked=protectedSlot(saved);
    const desc=blocked?'読み込めないセーブを保護中':name===slot?'プレイ中':saved.state?esc(saved.state.aquariumName||'館名設定前')+' · 続きを開く':'完成済み展示室を開く';
    const mode=playableSlot(name)?label:label+'（経営）';
    body+='<button type="button" data-slot="'+name+'" class="btn map-choice '+(name===slot?'selected':'')+'" '+(blocked?'disabled':'')+'><strong>'+mode+'</strong><small>'+desc+'</small></button>';
  }
  return body+'</div><div class="actions">'+btn('new-game','ニューゲーム','primary')+(slot==='sample'?btn('restart-sample','サンプルを初期配置に戻す'):'')+'</div>';
}
function creatorPanel(){
  const settings=game.creatorSettings;
  const date=dateParts(game.minute);
  const clock=String(date.hour).padStart(2,'0')+':'+String(date.minute).padStart(2,'0');
  const toggles=[['incidents','設備の異常・点検'],['complaints','来館者の不満'],['pauseBuilding','建築中は時間停止'],['careDeterioration','飼育環境・健康の悪化']];
  const {phase,label}=serviceState(game);
  const ready=game.setupStage==='ready';
  const gateLabel=ready?label:game.setupStage==='name'?'館名を決める':'入口を置く';
  const hint=phase==='ready'?'午前9時から。接客はスタッフなしでもOK':phase==='open'?'受付・売店・厨房で遊べるよ':phase==='closed'?'9時に戻せば接客できるよ':'入口と受付をつなぐと営業できるよ';
  const status=!game.hasOpened?'クリエイターの試験営業':phase==='open'?'試験営業中':phase==='closed'?'試験営業・閉館中':'試験営業・設備不足';
  // Enter in a field applies settings. Starting or ending a trial needs an explicit tap.
  return '<form id="creator-form" class="setup-form"><button type="submit" hidden></button><div class="service-strip"><div><b>'+status+'</b><small>'+hint+'</small></div>'
    +(phase==='open'?btn('directory','接客で遊ぶ','primary'):'')
    +(phase==='open'?'':'<button class="btn primary" type="submit" name="trial" value="gate">'+gateLabel+'</button>')
    +(game.hasOpened?btn('confirm-stop','試験営業を終了'):'')+'</div><div class="creator-fields">'
    +'<label>時刻<input id="creator-time" type="time" name="time" required value="'+clock+'"></label>'
    +'<label>来館者（営業時0で自動）<input id="creator-visitors" type="number" name="visitors" min="0" max="'+MAX_VISITORS+'" step="1" required inputmode="numeric" value="'+settings.visitors+'"></label>'
    +'<label>照明の明るさ<select id="creator-lighting" name="lighting">'+[['normal','標準'],['bright','明るめ'],['dim','暗め']].map(([value,label])=>'<option value="'+value+'" '+(settings.lighting===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label></div>'
    +toggles.map(([key,label])=>'<label class="creator-toggle"><span>'+label+'</span><input type="checkbox" name="'+key+'" data-setting="'+key+'" '+(settings[key]?'checked':'')+'></label>').join('')
    +'<div class="actions"><button class="btn primary" data-action="apply-creator" type="submit">設定を反映</button>'
    +btn('save','保存')+btn('load','読み込み')+btn('maps','セーブ選択')+'</div></form>';
}
// An interrupted jump stays available on this hall until its date passes.
// This is a local shortcut, never a saved request to restart the clock.
const selectedMorning=new WeakMap();
function dayForm(){
  const saved=selectedMorning.get(game);
  const d=saved>game.minute&&skipTarget===null?dateParts(saved):null;
  const resume=d?'<button class="btn" type="button" data-action="previous-date">前の指定日を入力　'+d.year+'年 '+d.month+'月'+d.day+'日</button>':'';
  const next=dateParts((Math.floor(game.minute/1440)+(game.minute%1440<OPEN?0:1))*1440);
  return '<form id="skip-form">'+resume+'<div class="day-fields">'+[['年','year',next.year,1,9999],['月','month',next.month,1,12],['日','day',next.day,1,31]].map(([label,k,val,min,max])=>'<label><input type="number" name="'+k+'" value="'+val+'" min="'+min+'" max="'+max+'" required inputmode="numeric">'+label+'</label>').join('')+'</div><p class="note">指定日の開館時刻（午前9時）まで進めるよ。重大なトラブルが起きたら途中で停止するよ。</p><button class="btn primary" type="submit">スキップ開始</button></form>';
}
function walkSettingsPanel() {
  return title('散策の視点設定',
    '<div><label class="look-invert-row"><span>上下反転</span><input type="checkbox" id="look-invert" aria-describedby="look-direction"></label>'
    +'<p class="look-description" id="look-direction"></p></div>'
    +'<div><div class="look-sensitivity-row"><label for="look-sensitivity">視点感度</label><output id="look-sensitivity-value" for="look-sensitivity"></output></div>'
    +'<input type="range" id="look-sensitivity" min="50" max="200" step="5"></div>'
    +(game.advisor?.joined?'<label class="look-invert-row">シュウを2Dで表示<input type="checkbox" id="shu-2d"'+(shu2DOnly()?' checked':'')+'></label>':'')
    +'<div class="look-footer">'+btn('default-look-settings','標準に戻す')
    +'<span id="look-save-status" role="status"></span></div>');
}
function refreshLookControls() {
  const percent=Math.round(lookSettings.sensitivity*100);
  $('look-invert').checked=lookSettings.invertY;
  $('look-direction').textContent=lookSettings.invertY?'上にスワイプすると下を向く':'上にスワイプすると上を向く';
  $('look-sensitivity').value=String(percent);
  $('look-sensitivity').setAttribute('aria-valuetext',percent+'%');
  $('look-sensitivity-value').value=percent+'%';
  $('look-save-status').textContent=lookSettingsSaved?'':'この端末に保存できなかったため、今回のプレイ中だけ反映するよ。';
}
function applyLookSettings(settings) {
  lookSettings=normalizeLookSettings(settings);
  lookSettingsSaved=saveLookSettings(lookSettings);
  refreshLookControls();
}
function openPersonnelCase(id){
  if(isCreator(game))return;
  if(walking)exitWalk(false);
  personnelState.tab='workplace';personnelState.workplacePart=id?'cases':'rating';
  personnelState.caseId=id;personnelState.caseOption=null;personnelState.confirm='';
  setPage('staff');
}
function showPersonnelPanel(p){
  if(personnelView){personnelView.update(true);return;}
  const host=document.createElement('div');host.id='personnel-dashboard';p.replaceChildren(host);
  personnelView=mountPersonnel(host,game,personnelState,{
    personId:()=>page==='staff-person'?staffId:null,openPerson:showStaff,facility:staffFacilityName,
    notice:toast,changed(message){
      syncStaffWork(game);
      const saved=storeGame();
      setHud();refreshNotifications(performance.now());
      toast(saved?message:message+'（未保存。ゲームを開いたまま、保存をもう一度試してね）');
    },
    departed(){
      staffId=null;personnelState.employee=null;personnelState.confirm='';
      if(walking){closePanel();return;}
      personnelState.tab='roster';setPage('staff');
    }
  });
}
function renderPanel(){
  const p=$('panel');
  if(page && $('toast').classList.contains('trial-feedback'))$('toast').hidden=true;
  if(directorView && page!=='director'){
    directorView.destroy();directorView=null;
    if(game.directorShift){endDirectorShift(game);storeGame();}
  }
  if(isSpeciesPage(p.dataset.page))speciesBrowser.scroll=p.querySelector('[data-sb-list]')?.scrollTop ?? speciesBrowser.scroll;
  if(p.dataset.page==='facilities' && page!=='facilities')facilityScroll=p.querySelector('.panel-body')?.scrollTop ?? facilityScroll;
  if(!['detail','fish','upgrade','commerce-staff','staff-person'].includes(page))detailFromFacilities=false;
  const dashboard=syncDashboardLayout($('aquarium'),p,page,isCreator(game));
  navState();
  $('draftbar').querySelector('[data-action=door-styles]')?.setAttribute('aria-expanded',String(page==='door-styles'));
  if(personnelView && dashboard!=='personnel'){personnelView.destroy();personnelView=null;}
  if(dashboardHost && (dashboard!=='management' || dashboardHost.parentNode!==p)){
    dashboardTab=dashboardHost.dataset.activeTab || 'overview';
    unmountStatusDashboard(dashboardHost);
    dashboardHost=null;
  }
  if(dashboard==='management'){
    if(dashboardHost){updateStatusDashboard(dashboardHost,managementSnapshot());return;}
    dashboardHost=document.createElement('div');dashboardHost.id='management-dashboard';
    p.replaceChildren(dashboardHost);p.scrollTop=0;
    mountStatusDashboard(dashboardHost,managementSnapshot(),dashboardTab);
    return;
  }
  if(dashboard==='personnel'){showPersonnelPanel(p);return;}
  if(page==='director' && selected()){
    if(!directorView)directorView=mountDirector(p,game,selected(),{
      close(){closePanel();$('dock').querySelector('[data-menu="facilities"]').focus({preventScroll:true});},
      changed(){storeGame();setHud();refreshNotifications(performance.now());}
    });
    return;
  }
  if(!page){p.replaceChildren();return;}
  let html='';
  if(page==='directory'){
    p.innerHTML=directoryMarkup();p.dataset.phase=serviceState(game).phase;
    fillDirectory(p,game);return;
  }
  if(page==='creator-stop')html=title('試験営業を終了する？',
    '<p class="note">建物・生体・スタッフはそのまま残るよ。試験中の在庫、価格、厨房メニュー、接客記録をリセットして、制作時の来館者数に戻すよ。</p>'
    +'<div class="actions">'+btn('close','試験を続ける')+btn('stop-trial','終了して制作に戻る','primary')+'</div>');
  else if(page==='workplaces')html=workplaceChoices();
  else if(page==='modes')html=title('遊び方を選ぶ',modeChoices());
  else if(page==='stamp-book' && guide)html=stampBookMarkup(guide,guide.next?.action==='stamp-book' && !!openingAccess(game).counter);
  else if(page==='guide-fish')html=title('水槽に合う魚を選ぼう',starterPanel());
  else if(page==='walk-settings' && walking)html=walkSettingsPanel();
  else if(page==='management-options')html=title('経営モードの設定',managementOptions());
  else if(page==='legacy-advisor' && game.advisor?.choicePending)html=title('シュウを迎える？',legacyAdvisorPanel());
  else if(page==='notices' && slot)html=title(isCreator(game)?'飼育通知':'経営通知',noticesPanel());
  else if(page==='advisor' && game.advisor?.joined)html=title('シュウの経営相談',advisorPanel());
  else if(page==='name')html=title('新しい水族館',nameForm());
  else if(page==='opening')html=title(isCreator(game)?'試験営業の準備':game.hasOpened || entranceTask(game)?'営業条件の確認':'営業開始の確認',openingPanel());
  else if(page==='empty-exhibit')html=title('魚を展示せずに開館する？','<p class="staff-warning">まだ展示している魚がいないよ。</p>'
    +(!game.staff.length?'<p class="note">スタッフもまだ雇っていないよ。</p>':'')
    +'<div class="actions">'+btn('accept-empty-exhibit','このまま営業を開始する','primary')+btn('opening','戻る')+'</div>');
  else if(page==='noStaff')html=title('スタッフ未雇用','<p class="staff-warning">スタッフがいなくても入館できるよ。採用は開館後でも大丈夫。</p><div class="actions">'+btn('accept-no-staff','このまま営業を開始する','primary')+btn('opening','取り消す')+'</div>');
  else if(page==='fares')html=title('入場料の設定',fareForm(),'finance');
  else if(page==='studio' && studio)html=studioPanel(studio,selected(),isCreator(game)?'無料':yen(buildCost(game,{kind:'new',type:studio.type}).cost),thumb);
  else if(page==='build')html=title('建築',(suspendedDraft?btn('resume-draft','仮置きに戻る（'+esc(equipmentName(suspendedDraft.tool))+'）','primary'):'')+catalog(),'',catalogNavigation());
  else if(page==='replace-draft' && suspendedDraft)html=title('別の配置を始める？',
    '<p class="note">'+esc(equipmentName(suspendedDraft.tool))+'の仮置き'+(suspendedDraft.pieces.length||1)+'個があるよ。</p>'
    +'<div class="actions">'+btn('resume-draft','仮置きに戻る','primary')+btn('replace-draft','仮置きを取り消して切り替える')+'</div>');
  else if(page==='single-placement' && isRepeatTool(view.draft))html=title('単発配置に切り替える？',
    '<p class="note">'+view.batchDrafts.length+'個を仮置き中。最後の1個を残して、ほかの仮置きを取り消すよ。</p>'
    +'<div class="actions">'+btn('placement-single','最後の1個を残す','primary')+btn('keep-batch','連続配置に戻る')+'</div>');
  else if(page==='door-styles' && view.draft?.kind==='new' && view.draft.type==='door'){
    const d=view.draft;
    const choices=Object.entries(DOOR_STYLES).map(([key,style])=>
      '<button type="button" class="tile" data-door-style="'+key+'" aria-pressed="'+(d.doorStyle===key)+'">'
      +thumb('door',{rot:d.rot,doorStyle:key})+'<span>'+esc(style.name)+'</span></button>').join('');
    html=title('入口のデザイン','<div class="door-choices">'+choices+'</div>');
  }
  else if(page==='detail' && selected())html=detail(selected());
  else if(page==='fish' && selected())html=fishPanel(selected());
  else if(page==='care-emergency'){
    const target=game.careAlertTankId, tank=item(target);
    const name=target==='reserve'?'予備水槽':tank?equipmentName(tank)+locationLabel(tank):'飼育中の生体';
    html=title('飼育の重大警告', '<p class="staff-warning">'+esc(name)+'で生体の健康が危険な状態になったため、時間を停止したよ。</p>'
      +btn('care-tank','状態と対処方法を確認','primary','data-tank="'+esc(target)+'"'));
  }
  else if(page==='animals')html=animalTab==='care' && careList.expanded
    ? title('個体詳細',animals()) : title('生体管理',animals());
  else if(page==='bought' && game.reserve.includes(displaySpecies))html=title('魚を迎えたよ','<p class="note">'+esc(fishName(displaySpecies))+' '+lastOrderQuantity+'匹が予備水槽に入ったよ。</p>'
    +'<div class="actions">'+(tanks().length?btn('choose-display','展示先を選ぶ','primary', 'data-fish="'+esc(displaySpecies)+'"'):btn('tank-catalog','水槽を建てる','primary'))
    +btn('supplier',isCreator(game)?'続けて生体を追加':'続けて仕入れる')+'</div>','animals');
  else if(page==='choose-display' && game.reserve.includes(displaySpecies))html=title('展示先を選ぶ',exhibitPicker(),'animals');
  else if(isSpeciesPage(page)){
    browserData=speciesBrowserData(game);
    html=speciesBrowserPanel(speciesBrowser,page,browserData);
  }
  else if(page==='purchase' && Object.hasOwn(livestockOffers(game),offerSpecies))html=title(isCreator(game)?'生体追加の確認':'生体購入の確認',purchasePanel());
  else if(page==='facilities')html=facilitiesPanel();
  else if(page==='commerce-staff' && selected())html=title('スタッフ',staffControls(game),'detail');
  else if(page==='staff')html=title('スタッフ',staffControls(game));
  else if(page==='staff-person' && game.staff.some(s=>s.id===staffId))html=staffPanel(game.staff.find(s=>s.id===staffId));
  else if(page==='finance')html=title('制作設定',creatorPanel());
  else if(page==='management-tools')html=title('経営操作',managementTools(),'finance');
  else if(page==='venue-ending' && game.venueGrowth?.rank===5)html=title('再建の記念',endingMarkup());
  else if(page==='management-bank')html=title('銀行融資','<section id="finance-ledger">'+financeControls(game)+'</section>','management-tools');
  else if(page==='management-books')html=title('売上・決算の明細','<section id="finance-ledger">'+managementBooks()+'</section>','management-tools');
  else if(page==='maps')html=title('セーブデータを選ぶ',mapChoices());
  else if(page==='restart'){
    const saved=inspectSlot(pendingSlot);
    const name=esc(saved.state?.aquariumName||mapNames[pendingSlot]);
    html=title('新しい館を始める','<p class="note">'+mapNames[pendingSlot]+'の「'+name+'」の自動セーブを、新しい館で置き換えるよ。手動セーブは引き継げるよ。</p>'
      +'<div class="actions">'+btn('do-restart','自動セーブを置き換えて開始','primary')+btn('maps','取消')+'</div>');
  }
  else if(page==='expand' && nextExpansion(game)){
    const next=nextExpansion(game);
    html=title('土地拡張の確認',row('拡張後の敷地',next.w+' × '+next.h+' マス')+row('土地代',yen(next.price))+row('拡張後の残高',funds(game.cash-next.price))+'<div class="actions">'+btn('do-expand','拡張を確定','primary')+btn('land','取消')+'</div>');
  }
  else if(page==='sell' && savedItem(stockId)){
    const stored=savedItem(stockId);
    html=title('ストック設備の売却',row('設備',esc(equipmentName(stored)))+row('売却代金',yen(salePrice(stored,game)))+'<div class="actions">'+btn('do-sell','売却を確定','primary')+btn('stocks','取消')+'</div>');
  }
  else if(page==='skip')html=title('指定日までスキップ',dayForm(),'finance');
  else if(page==='overlap')html=title('タップした場所の候補','<div class="actions">'+overlapPanel()+'</div>');
  else if(page==='visitor')html=title('来館者の感想','<blockquote class="thought">'+esc(visitorNote)+'</blockquote>'
    +(guide && !walking?btn('guest-voices','展示の感想を読み返す'):''));
  else if(page==='upgrade' && selected()){const e=selected();html=title('設備強化',row('対象',esc(equipmentName(e)))+row('レベル',e.level+' → '+(e.level+1))+row('強化費',yen(upgradePrice(e,game)))+'<div class="actions">'+btn('do-upgrade','強化する','primary')+btn('detail','取消')+'</div>');}
  else if(page==='load')html=title('セーブを読み込む','<p class="note">このブラウザに保存した館内と日時に戻る。</p><div class="actions">'+btn('do-load','読み込む','primary')+btn('finance','取消')+'</div>');
  else {closePanel();return;}p.innerHTML=html;p.scrollTop=0;
  if(isSpeciesPage(page)){p.querySelector('[data-sb-list]').scrollTop=speciesBrowser.scroll;updateSpeciesList();}
  if(page==='venue-ending')drawEnding(p,game.aquariumName||'潮音水族館');
  if(page==='facilities')p.querySelector('.panel-body').scrollTop=facilityScroll;
  if(page==='staff-person')refreshStaffPanel();
  if(page==='walk-settings')refreshLookControls();
  if(page==='staff'||page==='commerce-staff'){
    const portraits=p.querySelectorAll('.staff-entry canvas');
    game.staff.forEach((person,i)=>portraits[i].getContext('2d').drawImage(staffSprite(person,'idle',0,'front'),0,0));
  }
}
function canSwitchPlacement(d){return d?.kind==='new' && game.setupStage==='ready' && BUILD_TYPES.includes(d.type);}
function isRepeatTool(d){return canSwitchPlacement(d) && !d.single;}
function previewPiece(d,piece){
  if(isRepeatTool(d)){
    if(!insideParcel(piece)){toast('敷地内のマスを選んでね');return;}
    const index=view.batchDrafts.findIndex(other=>samePlace(other,piece));
    if(index>=0)view.batchDrafts.splice(index,1);
    else view.batchDrafts.push(autoOrient(piece));
    showLastBatchDraft();
  }else{
    Object.assign(d,d.kind==='new'?autoOrient(piece):piece);renderDraft();
  }
}
function switchPlacement(confirmed=false){
  const d=view.draft;
  if(!canSwitchPlacement(d))return;
  if(!d.single && view.batchDrafts.length>1 && !confirmed){
    page='single-placement';renderPanel();return;
  }
  if(d.single){
    d.single=false;
    view.batchDrafts=d.x===null?[]:[{...d}];
  }else{
    const last=view.batchDrafts.at(-1);
    if(last)Object.assign(d,last);
    view.batchDrafts=[];d.single=true;
  }
  paintStroke=null;page='';renderPanel();renderDraft();
}
function placementChoice(d){
  return canSwitchPlacement(d)?btn('placement-toggle',d.single?'単発 ⇄':'連続 ⇄','placement-choice',
    'aria-label="'+(d.single?'連続配置に切り替える':'単発配置に切り替える')+'"'):'';
}
function insideParcel({x,y}){
  const {w,h}=landBounds(game);return x>=0 && y>=0 && x<w && y<h;
}
function pieceAt(tool,point,edgeLine=null){
  const step=tool.subcell ? .5 : 1, piece={...tool,x:Math.floor(point.x/step)*step,y:Math.floor(point.y/step)*step};
  if(isEdgeType(tool.type)){
    const rot=edgeLine?.rot??wallSideAt(point.x-piece.x,point.y-piece.y);
    piece.rot=rot;
    if(edgeLine){piece.x=edgeLine.x;piece.y=edgeLine.y;}
    // A shared edge can be selected from either side of a finger, even on
    // the outer border. Save the adjacent paved tile as its anchor.
    const hasFloor=(x,y)=>game.items.some(e=>CATALOG[e.type].layer==='floor' && e.x===x && e.y===y);
    if(!hasFloor(piece.x,piece.y)){
      const dx=[0,1,0,-1][rot], dy=[-1,0,1,0][rot];
      if(hasFloor(piece.x+dx,piece.y+dy)){
        piece.x+=dx;piece.y+=dy;piece.rot=(rot+2)%4;
      }
    }
  }else if(tool.type==='door' || tool.type==='exit'){
    const {w,h}=landBounds(game);
    if(point.x>=-.35 && point.y>=-.35 && point.x<=w+.35 && point.y<=h+.35){
      piece.x=Math.min(w-1,Math.max(0,piece.x));piece.y=Math.min(h-1,Math.max(0,piece.y));
    }
    const sides=[piece.y===0,piece.x===w-1,piece.y===h-1,piece.x===0];
    if(!sides[piece.rot] && sides.includes(true))piece.rot=sides.indexOf(true);
  }
  return piece;
}
function samePlace(a,b){
  return isEdgeType(b.type) && isEdgeType(a.type) ? edgeKey(a)===edgeKey(b) : a.x===b.x && a.y===b.y;
}
function autoOrient(piece){
  return isJoint(piece.type) && !manualJointRotation ? orientJointDraft(game.items,view.batchDrafts,piece) : piece;
}
function handleStroke(phase,point){
  const d=view.draft;
  if(!isRepeatTool(d)){paintStroke=null;return;}
  if(phase==='start'){
    // Geometry uses the normal placement rules. Let cost exceed the balance
    // in a preview, so the whole requested order can be priced and reviewed.
    const plan={...game,cash:Number.MAX_SAFE_INTEGER};
    for(const piece of view.batchDrafts){
      const problem=commitBuild(plan,piece);
      if(problem){toast(problem);return;}
    }
    const edge=isEdgeType(d.type)?pieceAt(d,point):null;
    paintStroke={tool:d,previous:point,plan,before:view.batchDrafts.slice(),beforeTool:{...d},
      wall:edge?{edge,normal:edge.rot%2?point.x:point.y}:null,visited:new Set(),lastProblem:''};
  }
  const stroke=paintStroke;if(!stroke || stroke.tool!==d)return;
  if(phase==='cancel'){
    view.batchDrafts=stroke.before;Object.assign(d,stroke.beforeTool);paintStroke=null;
    draftKey='';renderDraft();return;
  }
  if(phase==='end'){
    paintStroke=null;draftKey='';renderDraft();
    if(view.batchDrafts.length===stroke.before.length && stroke.lastProblem)toast(stroke.lastProblem);
    return;
  }
  const points=stroke.wall?strokeWallEdges(stroke.wall,stroke.previous,point):
    strokeGridPoints(stroke.previous,point,d.subcell ? .5 : 1);
  stroke.previous=point;
  let changed=false;
  for(const at of points){
    const target=pieceAt(d,at,stroke.wall?at:null);
    const key=isEdgeType(d.type)?edgeKey(target):target.x+','+target.y;
    if(stroke.visited.has(key) || !insideParcel(target))continue;
    stroke.visited.add(key);
    if(view.batchDrafts.some(other=>samePlace(other,target)))continue;
    // A joint can turn the first unpaid segment to meet its neighbour. If
    // this candidate cannot fit, keep the earlier preview exactly as drawn.
    const first=view.batchDrafts[0], piece=autoOrient(target);
    const error=commitBuild(stroke.plan,piece);
    if(error){
      if(first)view.batchDrafts[0]=first;
      stroke.lastProblem=error;continue;
    }
    view.batchDrafts.push(piece);changed=true;
  }
  if(changed)showLastBatchDraft();
}
function showLastBatchDraft(){
  const last=view.batchDrafts.at(-1), d=view.draft;
  d.x=last?.x??null;d.y=last?.y??null;
  if(last){d.type=last.type;d.rot=last.rot;}
  renderDraft();
}
function rotateDraft(){
  const d=view.draft;if(!d || d.kind==='remove' || d.kind==='detach' || d.mountOnly)return;
  d.rot=(d.rot+1)%4;
  if(isJoint(d.type))manualJointRotation=true;
  if(isRepeatTool(d) && d.x!==null && view.batchDrafts.length)view.batchDrafts.at(-1).rot=d.rot;
  renderDraft();
}
function toggleStepper(open){
  view.stepping=open;
  const toggle=$('step-toggle');
  $('step-buttons').hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  toggle.textContent=open?(view.draft.subcell?'半マス':'1マス')+' ▾':'微調整';
  toggle.setAttribute('aria-label',open?'微調整を閉じる':'仮置きの位置を微調整');
}
function stepDraft(direction){
  const d=view.draft;
  if(!d || page || paintStroke || $('placement-stepper').hidden)return;
  const pos=scene.stepDraft(d,direction);
  if(!insideParcel(pos)){toast('敷地の端だよ');return;}
  // Preserve the chosen edge for walls. Gates can turn at a corner as
  // they do on a tap. In a batch only the last uncommitted piece moves.
  const piece=d.type==='door'||d.type==='exit'?pieceAt(d,pos):{...d,...pos};
  if(isRepeatTool(d)){
    const prior=view.batchDrafts.slice(0,-1);
    if(prior.some(p=>samePlace(p,piece))){toast('そこにはもう仮置きがあるよ');return;}
    view.batchDrafts[prior.length]=isJoint(d.type) && !manualJointRotation
      ?orientJointDraft(game.items,prior,piece):piece;
    showLastBatchDraft();
  }else previewPiece(d,piece);
}
function firstSpot(d){
  const {w,h}=landBounds(game),mx=Math.floor(w/2),my=Math.floor(h/2),positions=[];
  // Keep the first exhibit and its fish visible beside the desk in projection.
  // The same placement checks still apply, and the proposed tile is movable.
  if(d.single && d.type==='tiny'){
    const desk=openingAccess(game).counter;
    if(desk)for(const offset of [2,-2,1,-1]){
      d.x=desk.x+offset;d.y=desk.y-offset;
      if(!validateBuild(game,d))return;
    }
  }
  const step=d.subcell ? 0.5 : 1;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step)positions.push({x,y});
  positions.sort((a,b)=>Math.abs(a.x-mx)+Math.abs(a.y-my)-Math.abs(b.x-mx)-Math.abs(b.y-my));
  for(const pt of positions){Object.assign(d,pt);if(!validateBuild(game,d))return;}d.x=mx;d.y=my;
}
function beginDraft(kind,type,e=null,mountWall=null,guided=false,finish='',roomId=''){
  const firstGate=game.setupStage==='entrance' && type==='door' && kind==='new';
  if(game.setupStage!=='ready' && !firstGate)return;
  if(suspendedDraft){
    const previous=suspendedDraft.tool;
    if(!mountWall && previous.kind===kind && (previous.roomId||'')===roomId && previous.type===type && (previous.finish||'')===finish && previous.id===e?.id && resumeDraft())return;
    if(suspendedDraft && (previous.x!==null || suspendedDraft.pieces.length)){
      suspendedDraft.replacement={kind,type,e,mountWall,guided,finish,roomId};page='replace-draft';renderPanel();return;
    }
    suspendedDraft=null;
  }
  const d={kind,type,x:e?.x??null,y:e?.y??null,rot:e?.rot??(firstGate?2:0)};if(e)d.id=e.id;
  if(finish && acceptsFinish(d,finish))d.finish=finish;
  if(e?.finish)d.finish=e.finish;
  if(guided)d.single=true;
  if(kind==='room'){
    Object.assign(d,{roomId,single:true},suggestRoom(game,roomId) || {x:0,y:0,rot:0});
  }
  if(firstGate){
    const {w,h}=landBounds(game);
    d.x=Math.floor(w/2);d.y=h-1;
  }
  d.mountOnly=type==='wallTank' && (kind==='new' || (kind==='stock' && e?.insertOnly===true));
  if(d.mountOnly){d.x=null;d.y=null;}
  if(type==='door')d.doorStyle=normalizeDoorStyle(e?.doorStyle);
  if(e ? e.subcell===true : CATALOG[type].subcell===true)d.subcell=true;
  view.batchDrafts=[];paintStroke=null;manualJointRotation=false;
  if(!d.mountOnly && !firstGate && !isRepeatTool(d) && (kind==='new'||kind==='stock'))firstSpot(d);
  if(kind==='rotate'){d.kind='move';d.rot=(d.rot+1)%4;}
  view.draft=d;page='';view.selectedId=null;renderPanel();renderDraft();
  if(mountWall){
    d.single=true;previewPiece(d,{...d,x:mountWall.x,y:mountWall.y,rot:mountWall.rot});
  }
}
function showConstructionAccess(plan) {
  const {marks,warnings,restored}=constructionAccess(game,plan);
  view.accessMarks=marks;
  if(!marks.length)return;
  const hint=$('draft-hint');
  if(warnings.length){
    hint.classList.add('route-warning');
    hint.textContent='！ '+warnings[0]+(warnings.length>1?'　ほか'+(warnings.length-1)+'施設':'');
  }else if(restored.length){
    hint.textContent=restored[0];
  }else{
    hint.textContent=marks.some(m=>m.role==='職')?'「客」は来館者用、「職」は職員用の通路だよ':'「客」の側を通路に向けてね';
  }
  $('draftbar').querySelector('[data-action=confirm]').setAttribute('aria-describedby','draft-hint');
}
function renderRoomDraft(d,b){
  const key=JSON.stringify([d,game.layoutVersion,game.cash]);
  if(key===draftKey && (!batchProblem || batchCheckMinute===game.minute))return;
  const {drafts,cost,upkeep,error,plan}=planRoom(game,d.roomId,d.x,d.y,d.rot);
  draftKey=key;batchProblem=error;batchCheckMinute=game.minute;
  view.batchDrafts=drafts;view.batchProblems=drafts.map(()=>error);
  b.classList.remove('choose-gate');
  const hint=error || 'タップで位置を変更 · 既存の壁に扉をつけて接続';
  const estimate=cost?'計 '+yen(cost)+'　月額 '+signedYen(upkeep):'設置場所を選んでね';
  b.innerHTML='<div class="draft-copy batch-copy"><strong>'+esc(equipmentName(d))+'</strong><span>'+estimate+'</span>'
    +'<small id="draft-hint" role="status" class="'+(error?'invalid':'')+'">'+esc(hint)+'</small></div>'
    +'<div class="draft-buttons">'+btn('suggest-room','おまかせ')+btn('rotate','回転')+btn('cancel','取消')
    +btn('confirm','増築確定','primary',error?'disabled':'')+'</div>';
  showConstructionAccess(plan);
}
function renderDraft(){
  const d=view.draft,b=$('draftbar');
  b.hidden=!d;
  const stepper=$('placement-stepper');
  const hideSteps=!d || !Number.isFinite(d.x) || d.mountOnly || ['remove','detach'].includes(d.kind);
  if(stepper.hidden!==hideSteps){
    stepper.hidden=hideSteps;
    toggleStepper(false);
  }
  const firstGate=game.setupStage==='entrance' && d?.type==='door';
  b.toggleAttribute('data-first-entrance',Boolean(firstGate));
  if(!d){view.accessMarks=[];b.replaceChildren();return;}
  if(d.kind==='room'){renderRoomDraft(d,b);return;}
  if(isRepeatTool(d)){
    const drafts=view.batchDrafts,count=drafts.length;
    // A visitor can step away from a blocked plan. A valid plan is rechecked
    // against current positions when the player confirms it.
    const key=JSON.stringify([d,drafts,game.layoutVersion,game.cash]);
    if(key===draftKey && (!batchProblem || batchCheckMinute===game.minute))return;
    draftKey=key;batchCheckMinute=game.minute;
    b.classList.remove('choose-gate');
    let cost=0, upkeep=0;
    for(const piece of drafts){
      const price=buildCost(game,piece);cost+=price.cost;upkeep+=price.upkeep;
    }
    // An active stroke has already checked the geometry of every added piece.
    // Reuse that work unless costs or a fresh edit require an item-by-item review.
    const review=count && (!paintStroke || cost>game.cash) ? planPurchases(game,drafts) : null;
    const problem=review?.error || '';
    batchProblem=problem;
    view.batchProblems=review?.problems || [];
    const joint=isJoint(d.type),direction=(d.type!=='floor'||!!d.finish) && !d.mountOnly;
    const hint=problem ? problem+' 赤い仮置きを再タップで外す'
      :count?'仮置きは再タップで外せるよ。決まったら「確定」'
      :d.mountOnly?'館内の壁をタップして水槽を後付け'
      :isEdgeType(d.type)?'床の辺をなぞって仮置き · 2本指で地図移動'
      :joint?'なぞって接続 · 2本指で地図移動'
      :'タップかスライドで仮置き · 2本指で地図移動';
    const unit=buildCost(game,d);
    const estimate=count?'計 '+yen(cost)+'　月額 '+signedYen(upkeep):'1個 '+yen(unit.cost)+'　月額 '+signedYen(unit.upkeep);
    b.innerHTML='<div class="draft-copy batch-copy"><strong>'+esc(equipmentName(d))+'</strong>'+placementChoice(d)
      +'<span>'+estimate+'</span>'
      +'<small id="draft-hint" role="status" class="'+(problem?'invalid':'')+'">'+esc(hint)+'</small></div>'
      +'<div class="draft-buttons">'+(d.type==='door'?btn('door-styles','デザイン'):joint?btn('joint-shape',{'jointStraight':'次は曲線','jointCurve':'次は四方','jointHub':'次は直線'}[d.type]):'')
      +(direction?btn('rotate','回転'):'')+btn('undo-build','1個戻す','',count?'':'disabled')
      +btn('cancel',count?'取消':'終了')+btn('confirm',count?count+'個を確定':'確定','primary',count&&!problem?'':'disabled')+'</div>';
    showConstructionAccess(review?.plan);return;
  }
  const {error:problem,plan}=previewBuild(game,d),price=buildCost(game,d);
  const key=JSON.stringify([d,problem,price,firstGate,game.cash,game.layoutVersion]);if(key===draftKey)return;draftKey=key;
  const names={new:'単発配置',move:'移設・回転',remove:'撤去',detach:'水槽だけ外す',stock:'再設置'};
  const chooseStyle=d.type==='door' && d.kind==='new';
  b.classList.toggle('choose-gate',chooseStyle);
  const design=chooseStyle?btn('door-styles',thumb('door',d)+'<span>デザイン ▾<strong>'+esc(equipmentName(d))+'</strong></span>',
    'gate-style','aria-label="入口のデザインを選ぶ：'+esc(equipmentName(d))+'" aria-controls="panel" aria-expanded="'+(page==='door-styles')+'"'):'';
  const buttons='<div class="draft-buttons">'+(firstGate && isCreator(game)?btn('walk','散策'):'')
    +(!['remove','detach'].includes(d.kind) && !d.mountOnly?btn('rotate','回転'):'')+btn('cancel','取消')
    +btn('confirm',firstGate?'設置確定':'確定','primary',problem?'disabled aria-describedby="draft-hint"':'')+'</div>';
  if(firstGate){
    view.accessMarks=[];
    const unplaced=d.x===null;
    const hint=unplaced?'敷地の外周にある点線のマスをタップ':problem || '外周をタップで移動 · ここでよければ確定';
    b.innerHTML=design+'<div class="gate-guide"><strong>入口を置く</strong><small id="draft-hint" role="status" class="'+(problem&&!unplaced?'invalid':'')+'">'+esc(hint)+'</small>'
      +'<div class="gate-ledger"><span>購入 '+yen(price.cost)+'</span><span>月額 '+yen(price.upkeep)+'</span><span>確定後 '+funds(game.cash-price.cost)+'</span></div></div>'+buttons;
    return;
  }
  const removal=['remove','detach'].includes(d.kind);
  const unplaced=d.x===null;
  const hint=unplaced ? (d.mountOnly?'館内の壁をタップしてね':'置きたいマスをタップしてね')
    : problem || (d.kind==='detach'?'壁を残し、水槽はストック、生体は予備水槽へ'
    : d.kind==='remove'?'設備はストック、生体は予備水槽へ'
    : d.mountOnly?'この壁に水槽を取り付ける':d.subcell?'この位置で確定、または小さい区画をタップ':'この位置で確定、または別のマスをタップ');
  b.innerHTML=design+'<div class="draft-copy batch-copy"><strong>'+esc(equipmentName(d))+(canSwitchPlacement(d)?'':' · '+names[d.kind])+'</strong>'+placementChoice(d)
    +'<span>'+(removal?'撤去費':'予定額')+' '+yen(price.cost)+'　維持費 '+signedYen(price.upkeep)+'/月</span>'
    +'<small id="draft-hint" role="status" class="'+(problem&&!unplaced?'invalid':'')+'">'+esc(hint)+'</small></div>'+buttons;
  showConstructionAccess(plan);
}
function submitDraft(){
  const d=view.draft;if(!d || page==='single-placement')return;
  if(d.kind==='room'){
    const error=commitRoom(game,d.roomId,d.x,d.y,d.rot);
    if(error){toast(error);draftKey='';renderDraft();return;}
    syncVisitorRoutes(game);syncStaffWork(game);clearDraft();closePanel();setHud();storeGame();
    toast(equipmentName(d)+'を増築したよ');return;
  }
  if(isRepeatTool(d)){
    const count=view.batchDrafts.length;
    if(!count)return;
    const error=commitBatch(game,view.batchDrafts);
    if(error){toast(error);draftKey='';renderDraft();return;}
    view.batchDrafts=[];showLastBatchDraft();
    syncVisitorRoutes(game);syncStaffWork(game);setHud();storeGame();
    const name=isJoint(d.type)?'ジョイント水槽':equipmentName(d);
    toast(name+'を'+count+'個設置したよ');return;
  }
  const wasFirstGate=game.setupStage==='entrance';const err=commitBuild(game,d);if(err){toast(err);renderDraft();return;}
  syncVisitorRoutes(game);syncStaffWork(game);clearDraft();closePanel();setHud();storeGame();
  if(wasFirstGate){
    if(isCreator(game)){buildTab='catalog';setPage('build');}
    return;
  }
  if(d.kind==='stock'&&petFixture(d.type)&&d.single){
    openPort(d.type==='snackLocker'&&visiting(game)?.id==='sam'?'snacks':'shu');return;
  }
  if(preparing() && d.single && (d.type==='counter'||d.type==='tiny'))return;
  toast(d.kind==='detach'?'壁を残して、水槽をストックに移したよ':d.kind==='remove'?'設備をストックに移したよ':d.kind==='move'?'配置を更新したよ':'設備を設置したよ');
}
// Directory actions use the normal placement, opening and shift paths. A missing
// facility is always a preview; this menu never commits a construction expense.
function refreshTrial(message){
  lastFrame=null;hudKey='';skipTarget=null;
  syncVisitorRoutes(game);syncStaffWork(game);closePanel();setHud();
  if(storeGame()){
    toast(message);
    $('toast').classList.add('trial-feedback');
  }else toast('状態を変更したけど、保存できなかったよ');
}
function placeFromGuide(type){
  const stored=game.stock.find(e=>e.type===type);
  beginDraft(stored?'stock':'new',type,stored,null,true);
}
function serviceGate(){
  if(!slot||game.directorShift||game.bankrupt)return;
  if(game.setupStage!=='ready'){resumeSetup();return;}
  const {phase,creator}=serviceState(game);
  if(phase==='door'||phase==='counter'){
    if(entranceTask(game)?.action==='opening'){setPage('opening');return;}
    const blocked=game.items.find(e=>e.type===phase);
    if(!blocked){placeFromGuide(phase);return;}
    beginDraft('move',phase,blocked,null,true);scene.centerOn(blocked.id);return;
  }
  if(!creator){
    setPage(phase==='ready'?'opening':phase==='closed'?'skip':'management-tools');return;
  }
  if(phase==='ready'){attemptOpen();return;}
  if(phase==='closed'){
    const message=setCreatorTime(game,OPEN);
    if(message){toast(message);return;}
    game.speed=1;refreshTrial('朝9時に戻して試験営業を再開したよ');return;
  }
  setPage('creator-stop');
}
let workplaceType='';
function workplaceChoices(){
  const rows=game.items.filter(e=>e.type===workplaceType).map(e=>
    '<button type="button" class="facility-row" data-workplace="'+esc(e.id)+'">'+thumb(e.type,e)
      +'<span>'+esc(equipmentName(e)+locationLabel(e))+'</span><small>接客</small></button>');
  return title(JOB_LABELS[workplaceType]+'を選ぶ',rows.join(''),'directory');
}
function workAt(e){
  if(!e||!Object.hasOwn(JOB_LABELS,e.type))return;
  const {phase,creator}=serviceState(game);
  if(phase!=='open' && !(phase==='closed' && !creator && e.type==='counter' && game.minute%1440<OPEN)){
    if(phase==='closed'&&!creator)setPage('skip');else setPage('opening');
    return;
  }
  // Keep the facility visible for repairs, restocking or reopening if entry fails.
  select(e.id);scene.centerOn(e.id);
  doAction('director-start');
}
function openDestination(id){
  if(!slot || game.setupStage!=='ready' || game.directorShift || game.bankrupt)return;
  if(Object.hasOwn(JOB_LABELS,id)){
    if(id==='counter' && entranceTask(game)){serviceGate();return;}
    const places=game.items.filter(e=>e.type===id);
    if(!places.length){placeFromGuide(id);return;}
    if(places.length>1){workplaceType=id;setPage('workplaces');return;}
    workAt(places[0]);return;
  }
  switch(id){
    case 'gate':serviceGate();break;
    case 'tank':case 'build':
      buildCategory=id==='tank'?'tanks':'all';buildTab='catalog';setPage('build');break;
    case 'care':case 'feed':case 'move':
      animalTab=id;careList=defaultCareList();careReturn=false;setPage('animals');break;
    case 'facilities':facilityCategory='all';facilityScroll=0;setPage(id);break;
    case 'ads':case 'ranking':
      if(!isCreator(game)){setPage('finance');setStatusDashboardTab(dashboardHost,id==='ads'?'publicity':'ranking');}
      break;
    case 'staff':case 'finance':case 'maps':setPage(id);break;
    case 'view':closePanel();$('tools-toggle').click();break;
    case 'save':storeGame(true);break;
    case 'port':case 'port-shu':case 'port-survey':case 'port-studio':doAction(id,$('panel').querySelector('[data-dir="'+id+'"]'));break;
    case 'guest-voices':doAction(id,$('panel').querySelector('[data-dir=guest-voices]'));break;
    case 'fares':case 'management-bank':case 'management-books':case 'skip':case 'stamp-book':
      if(!isCreator(game))doAction(id);break;
    case 'supplier':case 'species-catalog':case 'walk':case 'advisor':
    case 'land':case 'stocks':case 'studio':case 'load':doAction(id);break;
  }
}

function doAction(action,b){
  const e=selected();
  switch(action){
    case 'close':dismissPanel();break;
    case 'port':openPort(null,b);break;
    case 'port-shu':openPort('shu',b);break;
    case 'port-studio':openPort('studio',b);break;
    case 'port-survey':openPort('survey',b);break;
    case 'directory':if(game.setupStage==='ready' && !walking && !game.directorShift)setPage('directory');break;
    case 'dir-more':{
      const query=$('dir-query');
      if(query.value.trim())query.value='';
      else b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
      fillDirectory($('panel'),game);break;
    }
    case 'service-gate':serviceGate();break;
    case 'confirm-stop':if(isCreator(game) && game.hasOpened)setPage('creator-stop');break;
    case 'stop-trial':{
      if(page!=='creator-stop'||!isCreator(game))break;
      const error=stopCreatorBusiness(game);
      if(error)toast(error);else refreshTrial('試験営業を終えて、制作に戻ったよ');
      break;
    }
    case 'husbandry':{
      if(page!=='detail' || !e)break;
      const result=performHusbandry(game,e.id,b.dataset.work,b.dataset.species);
      if(result.ok){storeGame();setHud();refreshNotifications(performance.now());}
      renderPanel();toast(result.message);break;
    }
    case 'refloor':{
      if(page!=='detail' || !e)break;
      const error=refloor(game,e.id,b.dataset.material);
      if(error){toast(error);break;}
      storeGame();setHud();renderPanel();toast('床材を張り替えたよ');break;
    }
    case 'director-care':{
      if(page!=='detail' || !e || String(e.id)!==b.dataset.tank)break;
      const result=performDirectorCare(game,e,b.dataset.value);
      if(result.ok){storeGame();setHud();refreshCareDisplay();refreshNotifications(performance.now());}
      toast(result.message);break;
    }
    case 'director-start':{
      if(page!=='detail' || !e)break;
      if(isCreator(game) && serviceState(game).phase!=='open'){setPage('opening');break;}
      primeDirectorAudio();
      let morning;
      const problem=startDirectorShift(game,e.id,{onAdvance(result){
        morning=result;skipTarget=null;lastFrame=null;
      }});
      if(problem){
        if(morning){
          if(game.bankrupt)showClosure();
          else if(morning.careEmergency){pauseForAlert(game);setPage('care-emergency');}
          setHud();storeGame();
        }
        if(!morning?.careEmergency && !game.bankrupt)toast(problem);
        break;
      }
      skipTarget=null;lastFrame=null;page='director';renderPanel();setHud();storeGame();break;
    }
    case 'legacy-advisor':if(game.advisor?.choicePending)setPage('legacy-advisor');break;
    case 'legacy-join':case 'legacy-decline':{
      const previous=game.advisor;
      if(page==='legacy-advisor' && chooseLegacyAdvisor(game,action==='legacy-join')){
        if(!storeGame()){
          game.advisor=previous;toast('加入の選択を保存できなかったよ。もう一度選んでね');break;
        }
        closePanel();resumeSetup();refreshNotifications(performance.now());
      }break;
    }
    case 'personnel-notice':
      if(page==='notices' && !isCreator(game))openPersonnelCase(b.dataset.case || null);
      break;
    case 'notices':case 'advisor':
      if(action==='notices')noticeBack=['finance','management-tools'].includes(page)?page:'';
      if(!slot || (action==='advisor' && !game.advisor?.joined) || (isCreator(game) && !game.creatorSettings.careDeterioration))break;
      if(walking)exitWalk();
      setPage(action);break;
    case 'pet-shu':
      if(page==='advisor')petShu(currentShu(game),performance.now());
      break;
    case 'toggle-advice':{
      const previous=game.advisor?.adviceEnabled;
      if(page==='advisor' && setAdvisorAdvice(game,!game.advisor.adviceEnabled)){
        if(!storeGame()){
          setAdvisorAdvice(game,previous);toast('助言設定を保存できなかったよ。もう一度試してね');break;
        }
        renderPanel();refreshNotifications(performance.now());
      }break;
    }
    case 'door-styles':
      if(view.draft?.kind==='new' && view.draft.type==='door'){
        page=page==='door-styles'?'':'door-styles';renderPanel();
        if(page==='door-styles')$('panel').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      }
      break;
    case 'stamp-book':if(guide)setPage('stamp-book');break;
    case 'guide-counter':{
      const desk=openingAccess(game).counter;
      if(desk){select(desk.id);scene.centerOn(desk.id);}
      break;
    }
    case 'wear-badge':case 'toggle-guide':{
      if(page!=='stamp-book' || !guide)break;
      if(action==='toggle-guide')game.harborBook.compact=!guide.compact;
      else if(game.harborBook.earned.includes(b.dataset.value))game.harborBook.badge=b.dataset.value;
      else break;
      storeGame();renderPanel();
      const selector=action==='toggle-guide'?'[data-action=toggle-guide]':'[data-action=wear-badge][aria-pressed=true]';
      $('panel').querySelector(selector)?.focus({preventScroll:true});break;
    }
    case 'guide-next':{
      if(isCreator(game) && game.setupStage==='ready'){
        if(serviceState(game).phase==='open')setPage('directory');else serviceGate();
        break;
      }
      const next=guide?.next ?? {action:'setup'};
      if(next.action==='guide-transfer'){
        displayAnimalId=null;displayQuantity=1;displaySpecies=next.species;setPage('choose-display');
      }else if(next.action==='guide-desk'){
        const desk=openingAccess(game).counter;
        if(desk){select(desk.id);scene.centerOn(desk.id);}
      }else doAction(next.action,b);
      break;
    }
    case 'guide-fish':setPage('guide-fish');break;
    case 'choose-starter':{
      if(page!=='guide-fish' || !starterOffers(game).some(o=>o.id===b.dataset.value))break;
      purchaseBack=page;offerSpecies=b.dataset.value;orderQuantity=1;setPage('purchase');break;
    }
    case 'guide-tank':{
      const stored=game.stock.find(i=>CATALOG[i.type]?.capacity && !i.insertOnly);
      beginDraft(stored?'stock':'new',stored?.type??'tiny',stored,null,true);break;
    }
    case 'setup':clearDraft();resumeSetup();break;
    case 'prepare-counter':{
      if(entranceTask(game)?.type==='counter')serviceGate();
      break;
    }
    case 'opening':if(game.setupStage==='ready' && !game.bankrupt)setPage('opening');break;
    case 'start-business':if(page==='opening')attemptOpen();break;
    case 'accept-empty-exhibit':if(page==='empty-exhibit')attemptOpen(true);break;
    case 'accept-no-staff':if(page==='noStaff')attemptOpen(true);break;
    case 'fares':setPage('fares');break;
    case 'animals':careReturn=false;if(b.dataset.tab==='move')animalTab='move';setPage('animals');break;
    case 'animal-tab':
      if(page==='animals' && ['care','move','feed'].includes(b.dataset.value)){animalTab=b.dataset.value;renderPanel();}break;
    case 'tank-tab':
      if(page==='detail' && Object.hasOwn(tankTabs,b.dataset.value)){tankTab=b.dataset.value;renderPanel();}break;
    case 'care-list-back':if(page==='animals' && careList.expanded)backToAnimalList();break;
    case 'care-record-tab':
      if(page==='animals' && careList.expanded && ['status','care','move'].includes(b.dataset.value)){
        careList.detailTab=b.dataset.value;refreshCareDisplay();
      }break;
    case 'care-kind':case 'care-level':case 'care-page':case 'care-animal':
      if(page!=='animals' || animalTab!=='care')break;
      if(action==='care-animal'){
        careList.listScroll=$('panel').querySelector('.panel-body').scrollTop;
        careList.expanded=b.dataset.id;careList.detailTab='status';renderPanel();
        $('panel').querySelector('[data-action="care-record-tab"][aria-pressed="true"]')?.focus({preventScroll:true});break;
      }
      else if(action==='care-page')careList.page=Math.max(0,Number(b.dataset.value)||0);
      else{
        if(action==='care-kind')careList.kind=b.dataset.value;else careList.level=Number(b.dataset.value);
        careList.page=0;careList.expanded=null;
      }
      refreshCareDisplay();break;
    case 'care-reserve':{
      if(page!=='animals')break;
      const a=ensureAnimalRecords(game).find(record=>record.id===b.dataset.id);
      if(!a || a.locationId==='reserve')break;
      const error=transfer(game,a.locationId,a.species,'out',1,undefined,a.id);
      if(error)toast(error);
      else{storeGame();refreshCareDisplay();toast(fishName(a.species)+' '+a.id+' を予備水槽へ移したよ');}
      break;
    }
    case 'care-tank':{
      const tank=item(b.dataset.tank);
      if(tank){select(tank.id,false,page==='animals');scene.centerOn?.(tank.id);}
      else{careList=defaultCareList();if(b.dataset.tank==='reserve')careList.kind='reserve';animalTab='care';setPage('animals');}
      break;
    }
    case 'care-supplies':animalTab='feed';setPage('animals');break;
    case 'care-buy':case 'care-auto':{
      if(page!=='animals' || animalTab!=='feed')break;
      const error=action==='care-buy'?buyFeedPack(game,b.dataset.value):setAutoFeedOrder(game,!feedSummary(game).autoOrder);
      if(error){toast(error);break;}
      storeGame();setHud();renderPanel();refreshNotifications(performance.now());
      if(action==='care-buy')toast('飼料が届いたよ');
      break;
    }
    case 'species-catalog':case 'supplier':
      if(page!==action){speciesBrowser.detail='care';setPage(action);}break;
    case 'buy-livestock':{
      if(page!=='purchase' || !Object.hasOwn(livestockOffers(game),offerSpecies))break;
      const species=offerSpecies, error=buyLivestock(game,species,orderQuantity);
      if(error){toast(error);renderPanel();break;}
      lastOrderQuantity=orderQuantity;offerSpecies='';displaySpecies=species;storeGame();setHud();setPage('bought');break;
    }
    case 'fish-step':{
      const control=$('fish-quantity');
      if(!control || !['purchase','choose-display'].includes(page))break;
      control.value=Math.max(1,Math.min(Number(control.max),(Math.trunc(control.valueAsNumber)||0)+Number(b.dataset.step)));
      updateFishQuantity(control);break;
    }
    case 'choose-display':if(game.reserve.includes(b.dataset.fish)){
      displaySpecies=b.dataset.fish;
      displayAnimalId=b.dataset.id||null;
      const held=speciesCounts(game.reserve).get(displaySpecies);
      displayQuantity=!displayAnimalId && page==='bought'?Math.min(lastOrderQuantity,held):1;
      setPage('choose-display');
    }break;
    case 'display-in':{
      if(page!=='choose-display')break;
      const id=b.dataset.tank;
      const firstExhibit=!isCreator(game) && !tanks().some(t=>t.fish.length);
      const previousDraw=exhibitDraw(game);
      const error=transfer(game,id,displaySpecies,'in',displayQuantity,b.dataset.water,displayAnimalId||undefined);
      if(error){toast(error);renderPanel();break;}
      storeGame();
      if(firstExhibit && !displayAnimalId){
        closePanel();scene.centerOn(id);break;
      }
      if(displayAnimalId && displayAnimalId===careList.expanded){animalTab='care';setPage('animals');}
      else{view.selectedId=id;page='fish';renderPanel();}
      const draw=exhibitDraw(game);
      const effect=draw.exhibitFactor>previousDraw.exhibitFactor ?
        '　展示の集客効果 ＋'+Math.round((draw.exhibitFactor-1)*100)+'%' : '';
      toast(fishName(displaySpecies)+' '+displayQuantity+'匹を展示したよ'+effect);break;
    }
    case 'tank-catalog':buildCategory='tanks';
      // fall through to the same ready/entrance checks as the construction menu
    case 'build':if(game.setupStage!=='ready'){resumeSetup();break;}buildTab='catalog';setPage('build');break;
    case 'studio':case 'redesign':{
      if(action==='redesign' && (page!=='detail' || !designGroup(e)))break;
      if(action==='studio' && page!=='build' && page!=='directory')break;
      studio=designChoice('floor',action==='redesign'?e:null);
      page='studio';renderPanel();break;
    }
    case 'studio-group':case 'studio-size':case 'studio-swatch':{
      if(page!=='studio')break;
      const id=b.dataset.value;
      if(!e && action==='studio-group' && Object.hasOwn(designGroups,id))studio=designChoice(id);
      if(!e && action==='studio-size' && studio.group==='plant' && designGroups.plant.types.includes(id))studio.type=id;
      if(action==='studio-swatch' && (e || id) && acceptsFinish(studio,id))studio.finish=id;
      renderPanel();
      $('panel').querySelector('[data-action="'+action+'"][aria-pressed=true]')?.focus({preventScroll:true});
      break;
    }
    case 'studio-apply':{
      if(page!=='studio'|| !studio)break;
      if(e){
        if(applyFinish(game,e.id,studio.finish)){
          storeGame();select(e.id,detailFromFacilities);toast('模様替えしたよ');
        }
      }else beginDraft('new',studio.type,null,null,false,studio.finish);
      break;
    }
    case 'build-filter':{
      if(page!=='build' || buildTab!=='catalog' || !Object.hasOwn(BUILD_CATEGORIES,b.dataset.value))break;
      buildCategory=b.dataset.value;
      for(const key of b.parentElement.children)key.setAttribute('aria-pressed',String(key===b));
      const guide=$('catalog-guide');
      if(guide)guide.hidden=buildCategory!=='all';
      const tiles=$('catalog-tiles');
      tiles.innerHTML=catalogTiles();
      tiles.closest('.panel-body').scrollTop=0;
      break;
    }
    case 'catalog':case 'stocks':case 'land':case 'prices':buildTab=action;setPage('build');break;
    case 'preview-room':
      if(!isCreator(game) && page==='build' && buildTab==='land' && Object.hasOwn(ROOM_PRESETS,b.dataset.room)){
        beginDraft('room','floor',null,null,false,'',b.dataset.room);
      }
      break;
    case 'suggest-room':{
      const d=view.draft;
      if(d?.kind!=='room')break;
      const site=suggestRoom(game,d.roomId);
      if(!site){toast('空き地や接続できる壁を確認してね');break;}
      Object.assign(d,site);renderDraft();break;
    }
    case 'expand':expansionLevel=game.landLevel;setPage('expand');break;
    case 'do-expand':{
      if(page!=='expand')break;
      const err=expandLand(game,expansionLevel);
      if(err){toast(err);break;}
      syncVisitorRoutes(game);syncStaffWork(game);scene.resetCamera?.();storeGame();setHud();setPage('build');
      const {w,h}=landBounds(game);toast('敷地が '+w+' × '+h+' マスに広がったよ');break;
    }
    case 'do-sell':{
      if(page!=='sell')break;
      const err=sellStock(game,stockId);
      if(err){toast(err);break;}
      stockId=null;setPage('build');storeGame();setHud();toast('設備を売却したよ');break;
    }
    case 'detail':if(e)select(e.id,detailFromFacilities,careReturn);break;
    case 'facilities':backToFacilities();break;
    case 'filter-facilities':
      if(page==='facilities' && Object.hasOwn(facilityCategories,b.dataset.category) && facilityCategory!==b.dataset.category){
        facilityCategory=b.dataset.category;facilityScroll=0;renderPanel();
        $('panel').querySelector('[data-category="'+facilityCategory+'"]').focus({preventScroll:true});
      }break;
    case 'commerce-staff':if(e && !isCreator(game)){
      personnelState.tab='roster';personnelState.employee=game.staff.find(p=>p.assignmentId===e.id||p.work?.facilityId===e.id)?.id||null;
      page='commerce-staff';renderPanel();
    }break;
    case 'staff-recruit':personnelState.tab='recruit';setPage('staff');break;
    case 'commerce-toggle':case 'commerce-auto':case 'commerce-restock':{
      if(page!=='detail' || !e || !Object.hasOwn(PRODUCTS,e.type) || !supportsService(game))break;
      const {settings}=commerceStatus(game,e);
      if(action==='commerce-toggle')applyCommerceChange(setCommerceOpen(game,e.id,!settings.enabled),'営業設定を更新したよ');
      else if(action==='commerce-auto')applyCommerceChange(setAutoRestock(game,e.id,!settings.autoRestock),'補充設定を更新したよ');
      else applyCommerceChange(restockCommerce(game,e.id),'在庫を補充したよ');
      break;
    }
    case 'fish':if(e){page='fish';renderPanel();}break;
    case 'tank-water':if(e && (page==='fish'||page==='detail' && tankTab==='fish')){const err=setTankWater(game,e.id,b.dataset.water);if(err)toast(err);else{storeGame();toast(b.dataset.water+'に切り替えたよ');}renderPanel();}break;
    case 'transfer':if(e){const err=transfer(game,e.id,b.dataset.fish,b.dataset.dir,Number(b.dataset.quantity||1));if(err)toast(err);else storeGame();renderPanel();}break;
    case 'upgrade':if(e){page='upgrade';renderPanel();}break;
    case 'do-upgrade':if(e){const err=upgrade(game,e.id);if(err)toast(err);else{storeGame();toast('設備レベルが上がったよ');}page='detail';renderPanel();setHud();}break;
    case 'move':case 'turn':case 'remove':if(e)beginDraft(action==='turn'?'rotate':action,e.type,e);break;
    case 'placement-toggle':switchPlacement();break;
    case 'resume-draft':if(!resumeDraft())setPage('build');break;
    case 'replace-draft':if(page==='replace-draft' && suspendedDraft?.replacement){
      const {kind,type,e,mountWall,guided,finish,roomId}=suspendedDraft.replacement;
      suspendedDraft=null;beginDraft(kind,type,e,mountWall,guided,finish,roomId);
    }break;
    case 'placement-single':if(page==='single-placement')switchPlacement(true);break;
    case 'keep-batch':page='';renderPanel();break;
    case 'fit-wall':if(e?.type==='wallTile' && e.edge){
      const insert=game.stock.find(stored=>stored.type==='wallTank' && stored.insertOnly);
      beginDraft(insert?'stock':'new','wallTank',insert,e);
    }break;
    case 'detach-wall':if(e?.type==='wallTank')beginDraft('detach',e.type,e);break;
    case 'rotate':rotateDraft();break;
    case 'step-toggle':toggleStepper($('step-buttons').hidden);break;
    case 'step-draft':stepDraft(b.dataset.step);break;
    case 'joint-shape':
      if(isRepeatTool(view.draft) && isJoint(view.draft.type)){
        const d=view.draft;
        d.type={jointStraight:'jointCurve',jointCurve:'jointHub',jointHub:'jointStraight'}[d.type];manualJointRotation=false;
        d.x=null;d.y=null;renderDraft();
      }break;
    case 'undo-build':
      if(isRepeatTool(view.draft)){view.batchDrafts.pop();showLastBatchDraft();}break;
    case 'idle-view':fadeObstructions=!fadeObstructions;navState();break;
    case 'dock-position':{
      const atTop = $('aquarium').dataset.dockPosition !== 'top';
      setDockPosition(atTop);
      try { localStorage.setItem(dockPositionKey, atTop ? 'top' : 'bottom'); } catch {}
      break;
    }
    case 'cancel':clearDraft();closePanel();break;
    case 'confirm':submitDraft();break;
    case 'camera-left':case 'camera-right':scene.rotateCamera(action==='camera-right'?1:-1);break;
    case 'pick-overlap':{
      const choice=overlapChoices[Number(b.dataset.index)];
      if(choice?.type==='item')select(choice.id);
      if(choice?.type==='port')openPort('store',b);
      if(choice?.type==='visitor')showVisitor(choice.id);
      if(choice?.type==='staff')showStaff(choice.id);
      if(choice?.type==='advisor' && game.advisor?.joined)setPage('advisor');
      break;
    }
    case 'zoom-in':case 'zoom-out':scene.changeZoom(action==='zoom-in'?.15:-.15);break;
    case 'debug':view.debug=!view.debug;navState();toast(view.debug?'判定表示 · 緑は通路、赤は障害物':'判定表示を終了');break;
    case 'save':storeGame(true);break;
    case 'load':setPage('load');break;
    case 'do-load':{const s=readCheckpoint();if(!s){toast('読み込めるセーブが見つかりません');break;}showMap(s);storeGame();toast(mapNames[slot]+'のセーブを読み込んだよ');break;}
    case 'maps':setPage('maps');break;
    case 'new-game':pendingSlot=null;setPage('modes');break;
    case 'restart-sample':if(slot==='sample')startNewMap('sample');break;
    case 'do-restart':if(page==='restart')startNewMap(pendingSlot);break;
    case 'publicity':
      if(!isCreator(game) && !page && !walking && !game.directorShift && game.setupStage==='ready'){
        setPage('finance');
        setStatusDashboardTab(dashboardHost,'publicity');
      }
      break;
    case 'start-publicity':{
      if(page!=='finance' || dashboardHost?.dataset.activeTab!=='publicity' || !dashboardHost.contains(b))break;
      const error=startPublicity(game,b.dataset.plan,Number(b.dataset.price));
      if(!error){
        const saved=storeGame();
        setHud();refreshNotifications(performance.now());
        toast(saved?'宣伝を始めたよ':'宣伝を始めたけれど、保存できなかったよ');
      } else toast(error);
      updateStatusDashboard(dashboardHost,managementSnapshot());break;
    }
    case 'finance':setPage('finance');break;
    case 'guest-voices':
      if(guide && !walking && !game.directorShift && game.setupStage==='ready'){
        postcards.open(game,guide,statusDashboard(game),b);
      }
      break;
    case 'admission-ticket':
      if(page==='finance' && dashboardHost?.dataset.activeTab==='visitors' && dashboardHost.contains(b)){
        ticket.open(game,b);
      }
      break;
    case 'venue-ending':
      if(page==='finance' && !isCreator(game) && game.venueGrowth?.rank===5){
        if(markGrowthEndingViewed(game))storeGame();
        setPage('venue-ending');
      }break;
    case 'venue-sound':
      if(page==='management-tools'){
        if(toggleRankSound())primeRankSound();
        renderPanel();$('panel').querySelector('[data-action="venue-sound"]')?.focus({preventScroll:true});
      }break;
    case 'management-tools':case 'management-bank':case 'management-books':
      if(!isCreator(game))setPage(action);break;
    case 'previous-date':{
      const when=selectedMorning.get(game);
      if(page!=='skip'||!(when>game.minute))break;
      const d=dateParts(when);
      for(const k of ['year','month','day'])$('skip-form').elements.namedItem(k).value=d[k];
      $('skip-form').querySelector('button[type="submit"]').focus();
      break;
    }
    case 'skip':if(preparing())break;if(game.bankrupt){toast('この経営は終了しました');break;}setPage('skip');break;
    case 'walk':enterWalk();break;
    case 'walk-settings':
      if(walking){
        walk.resetInput();
        setPage('walk-settings');
        $('look-invert').focus({preventScroll:true});
      }
      break;
    case 'default-look-settings':
      if(page==='walk-settings'){
        if($('shu-2d')){preferShu2D(false);$('shu-2d').checked=false;}
        applyLookSettings(DEFAULT_LOOK_SETTINGS);
      }
      break;
    case 'exit-walk':exitWalk();break;
  }
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||b.disabled)return;
  if(directorView && (b.dataset.menu || ['maps','skip','notices','advisor'].includes(b.dataset.action))){
    directorView.requestExit(()=>b.click());return;
  }
  if(b.dataset.dir && page==='directory'){openDestination(b.dataset.dir);return;}
  if(b.dataset.workplace && page==='workplaces'){workAt(item(b.dataset.workplace));return;}
  if(b.dataset.startSlot && page==='modes'){startNewMap(b.dataset.startSlot);return;}
  if(!slot && !b.dataset.slot && !['maps','new-game','close','do-restart'].includes(b.dataset.action))return;
  if(page==='detail' && Object.hasOwn(commerceTabs,b.dataset.commerceTab)){
    commerceTab=b.dataset.commerceTab;renderPanel();return;
  }
  if(b.dataset.staffTab){selectStaffTab(b.dataset.staffTab);return;}
  if(b.dataset.staff){showStaff(b.dataset.staff);return;}
  if(b.dataset.operation){
    const message=handleOperation(game,b);
    if(message){
      if(b.dataset.operation==='hire'||b.dataset.operation==='release')syncStaffWork(game);
      toast(message);storeGame();
      if(page==='staff-person' && !game.staff.some(person=>person.id===staffId))dismissPanel();
      else renderPanel();
      setHud();
    }
    return;
  }
  if(b.hasAttribute('data-speed')){
    if(preparing() || readingReceptionResult())return;
    if(game.bankrupt){toast('この経営は終了しました');return;}
    if(game.directorShift && !['0','1'].includes(b.dataset.speed))return;
    skipTarget=null;game.speed=Number(b.dataset.speed);lastFrame=null;
    // Re-enable both thumb panels with the clock so a quick first tap is accepted.
    directorView?.update(true);
    setHud();return;
  }
  if(b.dataset.menu){
    if(b.dataset.menu==='walk'){enterWalk();return;}
    if(walking)exitWalk(false);
    if(b.dataset.menu==='build' && resumeDraft())return;
    if(game.setupStage!=='ready' && b.dataset.menu==='build'){resumeSetup();return;}
    if(page===b.dataset.menu){dismissPanel();return;}
    if(b.dataset.menu==='build')buildTab='catalog';
    setPage(b.dataset.menu);return;
  }
  if(isSpeciesPage(page)){
    if(b.dataset.speciesPick){
      speciesBrowser.selected=b.dataset.speciesPick;
      if(speciesBrowser.detail==='summary')speciesBrowser.detail='care';
      updateSpeciesList();
      $('panel').querySelector('[data-species-pick="'+CSS.escape(speciesBrowser.selected)+'"]')?.focus({preventScroll:true});
      return;
    }
    if(b.dataset.sbDetail){
      speciesBrowser.detail=b.dataset.sbDetail;updateSpeciesList();
      $('panel').querySelector('[data-sb-detail="'+CSS.escape(speciesBrowser.detail)+'"]')?.focus({preventScroll:true});
      return;
    }
    if(b.hasAttribute('data-sb-summary')){speciesBrowser.detail='summary';updateSpeciesList();return;}
  }
  if(b.dataset.offer && isSpeciesPage(page) && Object.hasOwn(livestockOffers(game),b.dataset.offer)){
    purchaseBack=page;offerSpecies=b.dataset.offer;orderQuantity=1;setPage('purchase');return;
  }
  if(b.dataset.doorStyle && page==='door-styles' && view.draft?.kind==='new' && view.draft.type==='door'
    && Object.hasOwn(DOOR_STYLES,b.dataset.doorStyle)){
    view.draft.doorStyle=b.dataset.doorStyle;
    if(isRepeatTool(view.draft) && view.batchDrafts.length)view.batchDrafts.at(-1).doorStyle=b.dataset.doorStyle;
    closePanel();renderDraft();
    $('draftbar').querySelector('[data-action=door-styles]')?.focus({preventScroll:true});
    return;
  }
  if(b.dataset.build){beginDraft('new',b.dataset.build);return;}
  if(b.dataset.reuse){const obj=savedItem(b.dataset.reuse);if(obj)beginDraft('stock',obj.type,obj);return;}
  if(b.dataset.sale){const obj=savedItem(b.dataset.sale);if(obj){stockId=obj.id;setPage('sell');}return;}
  if(b.dataset.slot){switchMap(b.dataset.slot);return;}
  if(b.dataset.select){const obj=item(b.dataset.select);if(obj){select(obj.id,page==='facilities');scene.centerOn?.(obj.id);}return;}
  if(b.dataset.fishTank){const obj=item(b.dataset.fishTank);if(obj){page='fish';view.selectedId=obj.id;renderPanel();}return;}
  if(b.dataset.action)doAction(b.dataset.action,b);
});
document.addEventListener('input',ev=>{
  if(page==='directory' && ev.target.id==='dir-query'){fillDirectory($('panel'),game);return;}
  if(isSpeciesPage(page) && ev.target.dataset.speciesFilter==='query'){
    speciesBrowser.query=ev.target.value;speciesBrowser.detail='care';updateSpeciesList(true);return;
  }
  if(page==='walk-settings' && ev.target.id==='look-sensitivity'){
    applyLookSettings({...lookSettings,sensitivity:ev.target.valueAsNumber/100});
  }else if(ev.target.id==='fish-quantity')updateFishQuantity(ev.target);
});
document.addEventListener('change',ev=>{
  const control=ev.target;
  if(isSpeciesPage(page) && ['group','record','sort'].includes(control.dataset.speciesFilter)){
    speciesBrowser[control.dataset.speciesFilter]=control.value;speciesBrowser.detail='care';updateSpeciesList(true);return;
  }
  if(page==='walk-settings' && control.id==='shu-2d'){
    preferShu2D(control.checked);return;
  }
  if(page==='walk-settings' && control.id==='look-invert'){
    applyLookSettings({...lookSettings,invertY:control.checked});return;
  }
  if(control.id==='staff-assignment' && page==='staff-person'){
    const result=setStaffAssignment(game,staffId,control.value||null);
    if(result){
      toast(result);control.value=game.staff.find(person=>person.id===staffId)?.assignmentId||'';
      return;
    }
    syncStaffWork(game);storeGame();refreshStaffPanel();return;
  }
});
document.addEventListener('submit',ev=>{
  const id=ev.target.id;
  if(id==='care-temperature-form'){
    ev.preventDefault();
    const tank=selected();
    if(page!=='detail' || !tank || !CATALOG[tank.type].capacity)return;
    const error=setCareTemperature(game,tank.id,ev.target.elements.temperature.valueAsNumber);
    if(error)toast(error);else{storeGame();refreshCareDisplay();toast('目標水温を更新したよ');}
    return;
  }
  if(id==='commerce-price-form'){
    ev.preventDefault();
    const e=selected();
    if(page==='detail' && e && supportsService(game)){
      applyCommerceChange(setCommercePrice(game,e.id,$('commerce-price').valueAsNumber),'価格を更新したよ');
    }
    return;
  }
  if(id==='management-options-form'){
    ev.preventDefault();
    if(page!=='management-options' || pendingSlot!=='player')return;
    const form=new FormData(ev.target), difficulty=form.get('difficulty'), advisor=form.get('advisor');
    const start=form.get('start');
    if(!['normal','strict'].includes(difficulty) || !['on','off'].includes(advisor) || !['tide','empty'].includes(start))return;
    pendingManagement={difficulty,advisorEnabled:advisor==='on',start};
    startNewMap('player');return;
  }
  if(!slot || !['name-form','fares-form','skip-form','creator-form'].includes(id))return;
  ev.preventDefault();
  const f=new FormData(ev.target);
  if(id==='creator-form'){
    if(!isCreator(game))return;
    const form=ev.target;
    const changes=[['visitors',Number(f.get('visitors'))],['lighting',f.get('lighting')],...['incidents','complaints','pauseBuilding','careDeterioration'].map(key=>[key,f.has(key)])];
    for(const [key,value] of changes){
      const error=setCreatorSetting(game,key,value);
      if(error){toast(error);return;}
    }
    if(ev.submitter?.name!=='trial' && form.elements.time.value!==form.elements.time.defaultValue){
      const [h,m]=form.elements.time.value.split(':').map(Number);
      const error=setCreatorTime(game,h*60+m);
      if(error){toast(error);return;}
    }
    lastFrame=null;storeGame();setHud();
    if(ev.submitter?.name==='trial'){serviceGate();return;}
    renderPanel();toast('制作設定を反映したよ');return;
  }
  if(id==='name-form'){
    const withHall=game.startingHall==='tide';
    const error=finishNewMap(game,f.get('name'));
    if(error){toast(error);return;}
    $('aquarium-name').blur();
    if(withHall){closePanel();scene.resetCamera?.();}
    storeGame();setHud();resumeSetup();return;
  }
  if(id==='fares-form'){
    const error=setAdmission(game,Number(f.get('adult')),Number(f.get('child')));
    if(error){toast(error);return;}
    storeGame();setPage('finance');toast('入場料を更新したよ');return;
  }
  if(preparing() || game.bankrupt || game.directorShift)return;
  const t=dateMinute(Number(f.get('year')),Number(f.get('month')),Number(f.get('day')))+540;
  if(!Number.isFinite(t)||t<=game.minute){toast('現在より後の、実在する日付を選んでね');return;}
  selectedMorning.set(game,t);
  skipTarget=t;game.speed=1;closePanel();toast('指定日へ進行中 · 停止ボタンで中断できるよ');lastFrame=null;setHud();
});
document.addEventListener('keydown',ev=>{
  if(!opening.hidden || postcards.visible || book.visible)return;
  if(page==='staff-person' && ev.target.matches('[data-staff-tab]')){
    const keys=Object.keys(staffTabs), at=keys.indexOf(staffTab);
    const directions={ArrowLeft:(at+keys.length-1)%keys.length,ArrowRight:(at+1)%keys.length,Home:0,End:keys.length-1};
    if(Object.hasOwn(directions,ev.key)){
      ev.preventDefault();selectStaffTab(keys[directions[ev.key]]);return;
    }
  }
  if(!$('closure-screen').hidden)return;
  if(ev.key==='Escape' && walking && (page==='walk-settings'||page==='staff-person')){
    ev.preventDefault();ev.stopPropagation();dismissPanel();return;
  }
  if(ev.target.closest('input,select,textarea'))return;
  if(ev.key==='Escape'){if(page)dismissPanel();else if(walking)exitWalk();else if(view.draft){clearDraft();navState();}else closePanel();}
  if(ev.key==='r'||ev.key==='R')rotateDraft();
});
document.addEventListener('visibilitychange',()=>{
  backgrounded=document.hidden;lastFrame=null;
  if(backgrounded){skipTarget=null;storeGame();}
});
window.addEventListener('pagehide',()=>{storeGame();});
window.addEventListener('pageshow',event=>{
  if(event.persisted && opening.hidden){syncDashboardLayout($('aquarium'),$('panel'),page,isCreator(game));navState();}
});
let liveCareSection=null,liveCareHTML='';
function refreshCareDisplay(){
  const tank=selected();
  if(page==='detail' && tank && ($('care-status') || $('care-work-log'))){
    const summary=tankCare(game,tank),status=$('care-status'),log=$('care-work-log');
    if(status){
      const previous=status.querySelector('.care-reasons');
      const open=previous?.open,focused=previous?.contains(document.activeElement);
      status.innerHTML=tankStatusUI(game,tank,summary);
      const reasons=status.querySelector('.care-reasons');
      if(open && reasons)reasons.open=true;
      if(focused)reasons?.querySelector('summary')?.focus({preventScroll:true});
    }
    // Keep the temperature input, focus and any unsubmitted number in place.
    if(log)log.innerHTML=tankWorkLogUI(tank,summary);
  }
  if(page==='animals' && animalTab!=='move'){
    const section=animalTab==='feed'?$('care-supplies'):$('care-list');
    if(!section)return;
    const html=animalTab==='feed'?suppliesUI(game):careListUI(game,careList);
    // Keep focus and scroll on a reviewed record when a care tick changes its meters.
    if(section===liveCareSection && html===liveCareHTML)return;
    const focused=section.contains(document.activeElement)?document.activeElement:null;
    const key=focused?['action','id','value','tank'].filter(k=>focused.dataset[k]!=null).map(k=>'[data-'+k+'="'+CSS.escape(focused.dataset[k])+'"]').join(''):null;
    const reasonsFor=section.querySelector('[data-record]')?.dataset.record;
    const open=section.querySelector('.care-reasons')?.open;
    section.innerHTML=html;liveCareSection=section;liveCareHTML=html;
    const reasons=section.querySelector('.care-reasons');
    if(open && reasons && reasonsFor===careList.expanded)reasons.open=true;
    if(key)section.querySelector(key)?.focus({preventScroll:true});
    else if(focused?.tagName==='SUMMARY')reasons?.querySelector('summary')?.focus({preventScroll:true});
  }
}
function refreshFinanceLedger(){
  const ledger=$('finance-ledger');
  if(!ledger)return;
  const html=page==='management-bank'?financeControls(game):managementBooks();
  if(ledgerMarkup.get(ledger)===html)return;
  const focus=ledger.contains(document.activeElement)?document.activeElement:null;
  const detailId=focus?.closest('details')?.id;
  const {select,operation,value}=focus?.dataset||{};
  const body=ledger.closest('.panel-body'),top=body.scrollTop;
  ledger.innerHTML=html;ledgerMarkup.set(ledger,html);
  const button=select?ledger.querySelector('[data-select="'+CSS.escape(select)+'"]')
    :operation?ledger.querySelector('[data-operation="'+CSS.escape(operation)+'"][data-value="'+CSS.escape(value)+'"]')
    :detailId?$(detailId)?.querySelector('summary'):null;
  button?.focus({preventScroll:true});body.scrollTop=top;
}
const ledgerMarkup=new WeakMap();
function canShowTicket(){
  return slot && !backgrounded && !game.bankrupt && !game.directorShift && !directorView &&
    !walking && !view.draft && (!page || page==='finance');
}
function frame(now){
  if(!opening.hidden){lastFrame=null;requestAnimationFrame(frame);return;}
  if(book.visible){book.paint(now);lastFrame=null;requestAnimationFrame(frame);return;}
  if(postcards.visible){lastFrame=null;requestAnimationFrame(frame);return;}
  if(ticket.visible){ticket.paint(now);lastFrame=null;requestAnimationFrame(frame);return;}
  const delta=lastFrame===null?0:Math.max(0,(now-lastFrame)/1000);lastFrame=now;
  const placingPet=view.draft?.kind==='stock'&&petFixture(view.draft.type);
  if(slot && !placingPet && !backgrounded && !game.bankrupt && !directorView?.holdsClock() && !readingReceptionResult() && (game.hasOpened || isCreator(game))){
    const onDuty=!!game.directorShift;
    const skipping=skipTarget!==null && !onDuty;
    setAdmissionView(game,!skipping && !onDuty && !page && !walking && !view.draft);
    const clockMode=onDuty?'director':walking?'walk':'management';
    const amount=skipping?Math.min(720,Math.max(0,skipTarget-game.minute-(game.clockFraction||0))):delta*timeRate(clockMode,game.directorShift?.type)*game.speed;
    if(amount>0){
      const accelerated=skipping||game.speed>1;
      const stopAtVisits=canShowTicket() ? VISITOR_MILESTONE : null;
      const hadVoices=!!game.venueGrowth?.guestVoices?.length;
      const res=(onDuty?advanceDirectorWork:advance)(game,amount,{stopAtVisits,stopOnEvent:accelerated, building:!!view.draft || ['build','expand','sell','upgrade'].includes(page)});
      if(onDuty && readingReceptionResult())storeGame();
      if(guide && (hadVoices!==!!game.venueGrowth?.guestVoices?.length || game.harborBook.count!==game.venueGrowth?.today.tickets ||
          game.harborBook.day!==Math.floor(game.minute/1440) || game.harborBook.layout!==game.layoutVersion)){
        refreshGuide(!skipping);
        if(page==='stamp-book')renderPanel();
      }
      if(res.careEmergency && (onDuty || accelerated) && !game.bankrupt){
        skipTarget=null;pauseForAlert(game);if(walking)exitWalk(false);setPage('care-emergency');storeGame();
      }else if(res.event){skipTarget=null;if(!game.bankrupt)toast(res.event);storeGame();}
      else if(skipping && game.minute>=skipTarget){skipTarget=null;game.speed=0;storeGame();toast('指定日の午前9時に到着');}
    }
    if(game.bankrupt)showClosure();
    if(now-lastSave>=12000){storeGame();lastSave=now;}
  }
  if(!$('closure-screen').hidden){requestAnimationFrame(frame);return;}
  if(walking)walk.draw(now);else if(!personnelView && !directorView && (page!=='finance' || isCreator(game)))scene.draw(now);
  if(announceTicket(game,canShowTicket())){
    skipTarget=null;
    game.speed=0;
    storeGame();
    ticket.open(game);
  }
  if(page==='advisor')drawShuPortrait($('shu-portrait'),currentShu(game),now);
  directorView?.update();
  setHud();if(view.draft && now-lastDraftCheck>=300){renderDraft();lastDraftCheck=now;}
  if(now-lastNoticeCheck>=600){
    refreshNotifications(now);lastNoticeCheck=now;
    if(slot && !backgrounded && page!=='care-emergency' && !directorView && skipTarget===null){
      const honor=takeVenueHonor(game);
      if(honor){showVenueHonor($('venue-honor'),honor);storeGame();}
    }
  }
  if(page==='finance' && !isCreator(game) && now-lastPanelCheck>=400){
    updateStatusDashboard(dashboardHost,managementSnapshot());
    lastPanelCheck=now;
  }
  if((page==='management-bank'||page==='management-books') && now-lastPanelCheck>=800){
    refreshFinanceLedger();lastPanelCheck=now;
  }
  if(personnelView && now-lastPanelCheck>=450){personnelView.update();lastPanelCheck=now;}
  if(page==='staff-person' && isCreator(game) && now-lastPanelCheck>=250){
    refreshStaffPanel();lastPanelCheck=now;
  }
  if(page==='detail' && now-lastPanelCheck>=700){
    const durability=$('panel').querySelector('[data-durability]');
    if(durability && selected())durability.textContent=Math.round(selected().durability??100)+'％';
    refreshCommercePanel();lastPanelCheck=now;
  }
  if((page==='animals' || (page==='detail' && ($('care-status')||$('care-work-log')))) && lastCareMinute!==game.minute && now-lastCareCheck>=750){
    lastCareMinute=game.minute;lastCareCheck=now;refreshCareDisplay();
  }
  if(page==='purchase' && game.cash!==quotedBalance && $('fish-quote')){
    $('purchase-funds').textContent=funds(game.cash);$('fish-quote').innerHTML=purchaseQuote();
  }
  requestAnimationFrame(frame);
}
let lastDraftCheck=0,lastPanelCheck=0,lastNoticeCheck=0,lastCareCheck=0;
showOpening({resume:!!slot, onStart(){
  syncGuide(game);syncStaffWork(game);renderPanel();renderDraft();
  resumeSetup();setHud();refreshNotifications(performance.now());
  requestAnimationFrame(frame);
}});
