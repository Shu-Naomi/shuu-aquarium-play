import { SURVEYS, STUDY, coolerReady, validStudy } from './harbor-study.js';

// Balance for the visiting specialists. No dependency on the renderer, the
// simulator, or the shop. Reading a timetable never mutates an old save.
export const PORT = Object.freeze({
  capacity:20, servings:3, dailyRate:15, chickenDays:7, feastRate:25, feastDays:14,
  driveRate:5, filterRate:3, maxRate:35, designDays:5, cookieDays:2,
  locker:30000, bed:5000, comb:2000, join:50000, drive:32000, filter:64000,
  pattern:18000, pearl:8500, gold:18000, basic:500, fish:2000, cookie:3500,
  chicken:5000, feast:50000, perVisit:20,
  study:STUDY.cost, river:SURVEYS.river.price, coast:SURVEYS.coast.price, tuna:12000, bone:30000, mystery:100000
});
export const SPECIALISTS = Object.freeze({
  sam:{name:'サム',role:'仕入れと犬用品',color:'#e38a45'},
  liao:{name:'リアオ',role:'設備と経費',color:'#439997'},
  dan:{name:'ダン',role:'売店の商品開発',color:'#c76566'},
  asual:{name:'アスアル',role:'珍しい魚と飼育',color:'#7274aa'}
});
export const TREATS = Object.freeze({
  basic:{name:'カリカリおやつ',help:'館の数字から、次の一手を一緒に考える'},
  fish:{name:'お魚ジャーキー',help:'アスアルの次の特別入荷日と魚を調べる'},
  cookie:{name:'サーモンクッキー',help:'開発中のぬいぐるみが最大'+PORT.cookieDays+'日早く完成'},
  chicken:{name:'高級ささみ',help:'設備維持費を'+PORT.chickenDays+'日間、'+PORT.dailyRate+'％節約',days:PORT.chickenDays,rate:PORT.dailyRate},
  tuna:{name:'特選まぐろジャーキー',help:'調査隊の帰着が最大'+STUDY.tuna+'日早まる。1回の調査につき1個'},
  bone:{name:'黄金の骨型クッキー',help:'保冷技術の研究を最大'+STUDY.bone+'日短縮。研究中に1個だけ使える'},
  mystery:{name:'幻のおやつ',help:'シュウ店長フェアを'+STUDY.festivalDays+'日間開催。売店への関心が'+STUDY.festivalInterest+'％上がる'},
  feast:{name:'超高級おやつセット',help:'維持費を'+PORT.feastDays+'日間、'+PORT.feastRate+'％節約。経営相談と特別入荷の予報も',days:PORT.feastDays,rate:PORT.feastRate}
});
export const RARE_FISH = Object.freeze({
  dawn:{name:'朝焼けグッピー',species:'guppy',water:'淡水',thought:'朝の空を切り取ったみたいな、桃色のしっぽ。ちょっぴり早起きした気分！'},
  snow:{name:'雪花カクレクマノミ',species:'clown',water:'海水',thought:'海の中に雪が降ってるみたい。小さな白い子が岩の間から顔を出したよ。'},
  lilac:{name:'藤色ナンヨウハギ',species:'tang',water:'海水',thought:'あの紫色の子、向きを変えると藤の花みたいだよ。もう一度こっちに来てくれるかな？'},
  pearl:{name:'白金グッピー',species:'guppy',water:'淡水',thought:'真珠みたいなしっぽ！ ひらくたびに、うっすら虹色になるね。'},
  gold:{name:'黄金ネオンテトラ',species:'tetra',water:'淡水',thought:'水草の間を金色の流れ星がすうっと通ったよ！'}
});
export const SHU_GOOD='shu-plush';
export const harborDay = s=>Math.floor(s.minute/1440);
export const nextCharge = s=>harborDay(s)+(s.minute%1440>=1080?1:0);
export const petFixture = type=>type==='snackLocker'||type==='dogBed';
export const installed = (s,type)=>s.items.some(e=>e.type===type);
export const stored = (s,type)=>s.stock.find(e=>e.type===type);
export const treatCount = (s,id)=>s.harbor?.treats[id]??0;
export const lockerCapacity=s=>coolerReady(s)?STUDY.capacity:PORT.capacity;
export const inLocker = s=>Object.keys(TREATS).reduce((n,id)=>n+treatCount(s,id),0);
export const projectReady = s=>s.harbor?.design?.end<=harborDay(s);
export const lastTreat = s=>s.harbor?.last;
export const variantName = animal=>RARE_FISH[animal?.coat]?.name;

// Two rounds in thirteen days with a gap of one or two days. All halls
// start at 9 on day zero. The schedule also works for existing older halls.
const tide=['sam','liao',null,'dan','asual',null,'sam',null,'liao','dan',null,'asual',null];
export function scheduled(day) {
  if(!Number.isSafeInteger(day)||day<0)return null;
  const i=day%tide.length, id=tide[i];
  if(!id)return null;
  const turn=2*Math.floor(day/tide.length)+(i>=6?1:0);
  return {day,id,turn,...SPECIALISTS[id]};
}
export function nextVisit(s,id,includeToday=false) {
  if(s.mode!=='management'||s.bankrupt)return null;
  const today=harborDay(s);
  for(let day=today+(includeToday&&s.minute%1440<1080?0:1);day<=today+tide.length;day++){
    const v=scheduled(day);
    if(v&&(!id||v.id===id))return v;
  }
  return null;
}

// A shipment is drawn once per visit, independently of frame timing and
// customer PRNGs. The first and every third crate guarantee a rare item.
export function specialCrate(v){
  if(!v)return false;
  if(v.turn%3===0)return true;
  // Stable integer math keeps a saved forecast identical across devices.
  let roll=Math.imul(v.turn+1,0x9e3779b1)^Math.imul(v.id.charCodeAt(0),0x7feb352d);
  roll=Math.imul(roll^(roll>>>16),0x45d9f3b);
  return ((roll^(roll>>>16))>>>0)%100<40;
}
export function rareArrival(s) {
  const soldOut=s.harbor?.sale?.day===harborDay(s)&&s.harbor.sale.lines.gold;
  const visit=nextVisit(s,'asual',!soldOut);
  if(!visit)return null;
  for(let d=visit.day;d<=visit.day+2*tide.length;d++){
    const v=scheduled(d);
    if(v?.id==='asual'&&specialCrate(v))return v;
  }
  return null;
}

export function savingRate(s,day=nextCharge(s)){
  if(s.mode!=='management'||!s.harbor)return 0;
  const {drive,filter,support}=s.harbor;
  const bonus=support && day>=support.start && day<support.end ? TREATS[support.id].rate:0;
  return Math.min(PORT.maxRate,(drive?PORT.driveRate:0)+(filter?PORT.filterRate:0)+bonus);
}
// Each closing accrues a fraction of that day's monthly fee. Never apply a
// new kit to amounts that have already been accrued, even across a new month.
export function maintenanceBasis(s,base,start,count=1){
  if(!s.harbor || s.mode!=='management')return base*count;
  let amount=0;
  for(let day=start;day<start+count;day++)amount+=Math.floor(base*(100-savingRate(s,day))/100);
  return amount;
}

const nat=n=>Number.isSafeInteger(n)&&n>=0;
const object=x=>x && typeof x==='object'&&!Array.isArray(x);
const validCount=(map,limit)=>object(map)&&Object.entries(map).every(([id,n])=>Object.hasOwn(TREATS,id)&&nat(n)&&n<=limit);
export function validHarbor(s){
  const h=s.harbor;
  const all=[...s.items,...s.stock], pets=all.filter(e=>petFixture(e.type));
  const special=all.some(e=>e.commerce?.shopLines?.[SHU_GOOD]!==undefined);
  const rare=s.animals?.filter(a=>a.coat!==undefined)??[];
  if(h===undefined)return !pets.length&&!special&&!rare.length&&!s.animals?.some(a=>a.survey!==undefined);
  if(s.mode!=='management'||!s.hasOpened||!object(h)||h.version!==1||
    !validCount(h.treats,lockerCapacity(s))||!validCount(h.served,Number.MAX_SAFE_INTEGER)||
    inLocker(s)>lockerCapacity(s)||!nat(h.bought)||h.bought!==inLocker(s)+Object.values(h.served).reduce((n,x)=>n+x,0))return false;
  const today=harborDay(s);
  if(['comb','drive','filter','pattern','adopted'].some(k=>h[k]!==undefined&&h[k]!==true)||
    h.adopted&&!s.advisor?.joined||h.filter&&!h.drive)return false;
  if(pets.some(e=>e.level!==1||e.fish.length||e.purchasePrice!==(e.type==='snackLocker'?PORT.locker:PORT.bed))||
    new Set(pets.map(e=>e.type)).size!==pets.length ||
    (h.bought>0&&!pets.some(e=>e.type==='snackLocker')))return false;
  if(rare.some(a=>typeof a.coat!=='string'||!Object.hasOwn(RARE_FISH,a.coat)||RARE_FISH[a.coat].species!==a.species||
      (!a.survey&&!['pearl','gold'].includes(a.coat))))return false;
  if(!validStudy(s,pets.some(e=>e.type==='snackLocker')))return false;
  if(h.design!==undefined){
    const d=h.design;
    if(!h.pattern||!object(d)||!nat(d.start)||d.start>today||!nat(d.end)||d.end<d.start||
       d.end>d.start+PORT.designDays||d.end<d.start+PORT.designDays-(h.served.cookie??0)*PORT.cookieDays)return false;
  }
  if(special&&!projectReady(s))return false;
  if(h.served.cookie && !h.design)return false;
  if(h.last!==undefined){
    const t=h.last;
    if(!object(t)||!s.advisor?.joined||!nat(t.day)||t.day>today||!nat(t.count)||t.count<1||t.count>PORT.servings||
       typeof t.id!=='string'||!Object.hasOwn(TREATS,t.id)||!h.served[t.id]||t.count>h.bought-inLocker(s)||
       h.bought-inLocker(s)>t.day*PORT.servings+t.count)return false;
  }else if(h.bought>inLocker(s))return false;
  if(h.support!==undefined){
    const a=h.support;
    if(!object(a)||!['chicken','feast'].includes(a.id)||!h.served[a.id]||!nat(a.start)||
       a.start>nextCharge(s)||a.start>h.last.day+1||a.end!==a.start+TREATS[a.id].days)return false;
  }else if(h.served.chicken||h.served.feast)return false;
  if(h.sale!==undefined){
    const v=h.sale;
    if(!object(v)||!nat(v.day)||v.day>today||!scheduled(v.day)||!object(v.lines)||!Object.keys(v.lines).length||
      !Object.entries(v.lines).every(([id,n])=>Object.hasOwn(PORT_GOODS,id)&&PORT_GOODS[id]===scheduled(v.day).id&&nat(n)&&n>=1&&
        n<=(Object.hasOwn(TREATS,id)?Math.min(PORT.perVisit,(h.treats[id]??0)+(h.served[id]??0)):1)))return false;
    const goods=v.lines;
    if(goods.locker&&!pets.some(e=>e.type==='snackLocker')||goods.bed&&!pets.some(e=>e.type==='dogBed')||
       goods.join&&!h.adopted||['drive','filter','pattern','comb'].some(k=>goods[k]&&!h[k]))return false;
  }else return false;
  return true;
}
export const PORT_GOODS=Object.freeze({
  join:'sam',locker:'sam',bed:'sam',comb:'sam',basic:'sam',fish:'sam',cookie:'sam',chicken:'sam',feast:'sam',
  river:'sam',coast:'sam',tuna:'sam',bone:'sam',mystery:'sam',
  drive:'liao',filter:'liao',pattern:'dan',pearl:'asual',gold:'asual'
});
