// A visit is an optional opportunity, never a paying customer or a timed
// obligation. All actions recheck the current hall, day, open gate and funds.
import { SURVEYS, STUDY, canAssist, fairLeft, coolerReady, hasNotes, helpWithStudy,
  makeVoyage, onExpedition, surveyDue } from './harbor-study.js';
import { defaultItem, monthlyUpkeep, SPECIES } from './model.js';
import { isOpen, nextSettlement, dateParts, maintenanceRelief } from './simulation.js';
import { addReserveAnimals } from './animal-records.js';
import { introducePlush } from './commerce.js';
import { PORT, PORT_GOODS, TREATS, RARE_FISH, SHU_GOOD, harborDay, installed, stored, inLocker, lockerCapacity, treatCount,
  scheduled, rareArrival, specialCrate, nextCharge, savingRate, projectReady } from './harbor-rules.js';

export const yen=n=>(n<0?'−':'')+'¥'+Math.abs(n).toLocaleString('ja-JP');
export function visitDate(s,day) {
  const d=dateParts(day*1440);
  return (dateParts(s.minute).year===d.year?'':d.year+'年')+d.month+'月'+d.day+'日';
}
export function visiting(s){
  if(s.mode!=='management'||s.setupStage!=='ready'||!s.hasOpened||s.bankrupt||!isOpen(s))return null;
  return scheduled(harborDay(s));
}
export const PRODUCTS=Object.freeze({
  join:{name:'シュウを迎える',help:'館内を歩く相棒。いつでも無料で相談や抱っこができるよ'},
  locker:{name:'小型おやつ保存庫',type:'snackLocker',help:'床に置くとおやつを買えるよ。'+PORT.capacity+'個まで・移設無料'},
  bed:{name:'犬用ベッド',type:'dogBed',help:'床に置くとシュウが時々お昼寝に来るよ'},
  comb:{name:'犬用コーム',help:'何度でもブラッシングできる、赤柴用のくし'},
  drive:{name:'省電力制御装置',help:'設備維持費をずっと'+PORT.driveRate+'％節約。取り付けは僕に任せて'},
  filter:{name:'高効率濾過ユニット',help:'設備維持費をさらに'+PORT.filterRate+'％節約。省電力装置と併用できるよ',special:true},
  pattern:{name:'シュウのぬいぐるみ企画書',help:'手帳で開発すると売店に並べられるよ。開発は'+PORT.designDays+'日間'},
  pearl:{name:RARE_FISH.pearl.name,help:'淡水・超小型以上。真珠の光沢をまとうグッピーを予備水槽に1匹'},
  gold:{name:RARE_FISH.gold.name,help:'淡水・超小型以上。金のラインが光るテトラを予備水槽に1匹',special:true},
  ...Object.fromEntries(Object.entries(SURVEYS).map(([id,p])=>{
    const [a,b]=p.finds.map(key=>RARE_FISH[key].name);
    return [id,{name:p.name+'依頼書',help:p.days+'日間。'+a+' '+STUDY.odds+'％、'+b+' '+(100-STUDY.odds)+'％。1匹と調査資料が届く'}];
  })),
  study:{name:'保冷技術の研究',help:STUDY.days+'日後に沿岸調査が解禁。今の保存庫も'+STUDY.capacity+'個まで入る中型に改良するよ'},
  ...TREATS,feast:{...TREATS.feast,special:true},mystery:{...TREATS.mystery,special:true}
});
export function activeSaving(s) {
  const a=s.harbor?.support;
  return a && a.end>nextCharge(s)?{...a,left:a.end-nextCharge(s),rate:TREATS[a.id].rate}:null;
}
export function owns(s,id){
  if(!Object.hasOwn(PRODUCTS,id))return 0;
  const type=PRODUCTS[id].type;
  if(type)return Number(installed(s,type)||!!stored(s,type));
  if(onExpedition(id))return s.harbor?.log?.[id]??0;
  if(id==='study')return Number(!!s.harbor?.cooling);
  if(id==='join')return Number(!!s.advisor?.joined);
  if(Object.hasOwn(TREATS,id))return treatCount(s,id);
  if(Object.hasOwn(RARE_FISH,id))return s.animals?.filter(a=>a.coat===id).length??0;
  return Number(!!s.harbor?.[id]);
}
const busy=s=>s.bankrupt||s.mode!=='management'||s.setupStage!=='ready'||!s.hasOpened||s.directorShift||s.advisor?.choicePending;
const sold=(s,id)=>s.harbor?.sale?.day===harborDay(s)?s.harbor.sale.lines[id]??0:0;
export function orderStatus(s,id,qty=1) {
  const visit=visiting(s),study=id==='study',survey=onExpedition(id);
  if(typeof id!=='string'||!Object.hasOwn(PRODUCTS,id)||(!study&&(!visit||PORT_GOODS[id]!==visit.id))||busy(s)){
    return {error:'今日の訪問者の品を選んでね。',limit:0};
  }
  const p=PRODUCTS[id], owned=owns(s,id), snack=Object.hasOwn(TREATS,id), live=Object.hasOwn(RARE_FISH,id);
  const limit=snack?Math.min(lockerCapacity(s)-inLocker(s),PORT.perVisit-sold(s,id)):1-sold(s,id);
  const conditions=study?'河川の資料・保存庫設置':survey?(id==='coast'?'保冷研究後に派遣':'派遣は一度に1隊'):snack?'保存庫を設置':id==='filter'?'★2・省電力装置あり':live?'追加資格なし・1匹限定':id==='join'?'1館に1匹':'1館に1つ';
  const base={id,owned,limit,conditions,price:PORT[id],expense:snack||live||survey||study};
  let error='';
  if(study&&!hasNotes(s))error='河川調査の結果を受け取ろう';
  else if(study&&!installed(s,'snackLocker'))error='保存庫を設置してね';
  else if(survey&&s.harbor?.voyage)error=surveyDue(s)?'調査結果を受け取ろう':'調査隊が出発中';
  else if(id==='coast'&&!coolerReady(s))error='保冷技術の研究が必要';
  else if(!snack&&!live&&!survey&&owned)error=p.type&&stored(s,p.type)?'ストックに保管中':id==='join'?'一緒に暮らしているよ':'導入済み';
  else if(p.special&&!specialCrate(visit))error='今回は入荷なし';
  else if(id==='filter'&&((s.venueGrowth?.rank??1)<2||!s.harbor?.drive))error='★2と省電力装置が必要';
  else if(snack&&!installed(s,'snackLocker'))error=stored(s,'snackLocker')?'保存庫を館内に置いてね':'保存庫を購入して設置しよう';
  else if(snack&&inLocker(s)>=lockerCapacity(s))error='保存庫がいっぱい';
  else if(!limit)error='本日の分は完売';
  else if(!Number.isSafeInteger(qty)||qty<1||qty>limit)error='残りの数を確認してね。';
  else if(!Number.isFinite(s.cash)||s.cash<PORT[id]*qty)error='資金不足';
  else if(live&&SPECIES[RARE_FISH[id].species].price===null)error='資格が必要な生体だよ。';
  return {...base,error};
}

export function treatEstimate(s,id){
  const t=TREATS[id];
  if(!t?.rate||s.mode!=='management')return null;
  const firstDay=harborDay(s)+Number(servedToday(s)>=PORT.servings);
  const start=Math.max(firstDay,nextCharge(s),activeSaving(s)?.end??0);
  const support={id,start,end:start+t.days};
  return {...support,saved:maintenanceRelief(s,support)};
}

export function orderPreview(s,id,qty=1){
  const q=orderStatus(s,id,qty);
  if(q.error)return q;
  const cost=q.price*qty,cash=s.cash-cost;
  const h={...s.harbor};
  if(id==='drive'||id==='filter')h[id]=true;
  const due=nextSettlement({...s,harbor:h});
  return {...q,qty,cost,cash,due,estimate:treatEstimate(s,id),limit:Math.min(q.limit,Math.floor(s.cash/q.price)),after:cash-due.total,saved:nextSettlement(s).upkeep-due.upkeep};
}

export function orderFromPort(s,id,qty=1,day=harborDay(s)){
  if(day!==harborDay(s))return '来館日が変わったよ。もう一度確認してね。';
  const q=orderStatus(s,id,qty);
  if(q.error)return q.error;
  const h=s.harbor??={version:1,bought:0,treats:{},served:{}};
  const p=PRODUCTS[id];
  if(id==='join'){
    h.adopted=true;
    s.advisor={joined:true,adviceEnabled:true,choicePending:false};
  }else if(id==='study'){
    h.cooling={start:day,end:day+STUDY.days};
  }else if(onExpedition(id)){
    h.voyage=makeVoyage(s,id);
  }else if(p.type){
    s.stock.push(defaultItem('eq-'+s.nextId++,p.type,0,0));
  }else if(Object.hasOwn(TREATS,id)){
    h.treats[id]=q.owned+qty;
    h.bought+=qty;
  }else if(Object.hasOwn(RARE_FISH,id)){
    addReserveAnimals(s,RARE_FISH[id].species,1);
    s.animals.at(-1).coat=id;
  }else h[id]=true;
  if(id!=='study'){
    if(h.sale?.day!==day)h.sale={day,lines:{}};
    h.sale.lines[id]=(h.sale.lines[id]??0)+qty;
  }
  const cost=q.price*qty;
  s.cash-=cost;
  if(q.expense){
    s.expenses+=cost;
    s.profit-=cost;
  }
  return '';
}
export function receiveSurvey(s){
  if(busy(s)||!surveyDue(s))return '調査隊の帰着を待とう。';
  const h=s.harbor,{id,coat}=h.voyage,catchInfo=RARE_FISH[coat];
  if(!SURVEYS[id]?.finds.includes(coat)||!catchInfo||SPECIES[catchInfo.species]?.price==null)return 'お迎えの条件を確認しよう。';
  addReserveAnimals(s,catchInfo.species,1);
  const animal=s.animals.at(-1);
  Object.assign(animal,{coat,survey:id});
  h.log??={river:0,coast:0};
  h.log[id]++;
  h.log.last={id,day:harborDay(s),animalId:animal.id};
  delete h.voyage;
  return '';
}

export const servedToday=s=>s.harbor?.last?.day===harborDay(s)?s.harbor.last.count:0;
export function feedBlock(s,id){
  if(busy(s)||!s.advisor?.joined)return 'シュウを迎えてからあげよう。';
  if(!installed(s,'snackLocker'))return '保存庫を館内に置いてね。';
  if(typeof id!=='string'||!Object.hasOwn(TREATS,id)||!treatCount(s,id))return '保存庫にないよ。';
  if(servedToday(s)>=PORT.servings)return '今日はおなかいっぱい。明日またね！';
  if(TREATS[id].rate&&activeSaving(s))return '節約中だよ。期間が終わるまで取っておこう。';
  if(id==='tuna'||id==='bone')return canAssist(s,id);
  if(id==='mystery'){
    if(fairLeft(s))return 'フェア開催中だよ。次の機会まで取っておこう。';
    if(!s.items.some(e=>e.type==='shop'&&e.commerce?.shopLines?.[SHU_GOOD]!==undefined))return 'シュウのぬいぐるみを売店に届けよう。';
  }
  if(id==='cookie'&&(!s.harbor?.design||projectReady(s)))return 'ぬいぐるみの開発中にあげよう。';
  return '';
}
export function feedShu(s,id){
  const error=feedBlock(s,id);
  if(error)return error;
  const h=s.harbor, t=TREATS[id];
  h.treats[id]--;
  h.served[id]=(h.served[id]??0)+1;
  h.last={id,day:harborDay(s),count:servedToday(s)+1};
  if(t.rate)h.support={id,start:nextCharge(s),end:nextCharge(s)+t.days};
  if(id==='tuna'||id==='bone')helpWithStudy(s,id);
  if(id==='mystery')h.fair={start:nextCharge(s),end:nextCharge(s)+STUDY.festivalDays,sales:0};
  if(id==='cookie')h.design.end=Math.max(harborDay(s),h.design.end-PORT.cookieDays);
  return '';
}
export function startDesign(s){
  if(busy(s)||!s.harbor?.pattern||s.harbor.design)return '開発できる企画書を確認してね。';
  const start=harborDay(s);
  s.harbor.design={start,end:start+PORT.designDays};
  return '';
}
export function deliverDesign(s,shopId){
  const item=s.items.find(e=>e.id===shopId&&e.type==='shop');
  if(busy(s)||!projectReady(s)||!item||item.commerce?.shopLines?.[SHU_GOOD]!==undefined)return '完成した商品と納品先を確認してね。';
  introducePlush(s,item);
  return '';
}

export function visitTip(s,id){
  if(id==='sam'){
    if(!s.advisor?.joined)return 'シュウに会いに来たんか？ あの子なら、もう入口でしっぽを振っとるぞ。';
    if(!owns(s,'locker'))return 'おやつは潮風が苦手でのう。まずは保存庫をひとつ、館内に置いてやりなされ。';
    if(!installed(s,'snackLocker'))return '保存庫はストックにあるぞ。好きな床に置いたら、わしのところへおいで。';
    return '今日はあと'+(lockerCapacity(s)-inLocker(s))+'個、保存庫に入るぞ。おやつを選ぶのも楽しみじゃな。';
  }
  if(id==='liao'){
    const basis=monthlyUpkeep(s),cut=savingRate(s);
    return '僕の手帳では、設備の維持費は月額'+yen(basis)+'。'+(cut?'次の締めは日割りの前に'+cut+'％引きだね。':'装置の値段と、月に浮く'+yen(Math.ceil(basis*PORT.driveRate/100))+'を比べてみて。');
  }
  if(id==='dan'){
    const shops=s.items.filter(e=>e.type==='shop').length;
    return shops?'お店が'+shops+'軒あるなら、新しい仲間を棚に並べてみようぜ！ シュウの巻き尾までふかふかだぞ。':'お土産に小さなシュウを連れて帰れたら、うれしいよな。売店は開発のあとに建ててもいいぜ！';
  }
  return '今日は淡水の子を連れてきたわ。'+(s.items.some(e=>e.water==='淡水')?'水槽の空きと水質を確かめてから移してあげてね。':'まずは超小型以上の淡水の水槽を用意してあげてね。');
}

export function treatMessages(s){
  const id=s.harbor?.last?.id,out=[];
  if(!id)return out;
  if(id==='basic'||id==='feast'){
    const due=nextSettlement(s), balance=s.cash-due.total, admits=s.venueGrowth?.today?.tickets??0;
    const voice=s.venueGrowth?.guestVoices?.at(-1);
    const idea=balance<0?'支払いにあと'+yen(-balance)+'。先に経営で返済と給与を確認しよう。':
      !s.items.some(e=>e.fish.length)?'展示がまだ空だよ。淡水の小さな魚から始めてみよう。':
      voice?.kind==='crowd'?'人が集まってるよ。その水槽の反対側にも通路を作ってみよう。':
      voice?.kind==='care'?'お客さんも気づいてるよ。水質とお魚の体調を見にいこう。':
      '次の支払い分を引くと'+yen(balance)+'。'+(admits?'今日は'+admits+'人来たよ。展示の感想も読んでみよう。':'開館中に入口から展示まで歩いてみよう。');
    out.push(idea);
  }
  if(id==='fish'||id==='feast'){
    const v=rareArrival(s);
    if(v)out.push(visitDate(s,v.day)+'はアスアルが黄金ネオンテトラを連れてくるよ。淡水の空きを1匹分と'+yen(PORT.gold)+'を用意しよう。');
  }
  if(id==='tuna'&&s.harbor.voyage)out.push(surveyDue(s)?'調査隊が帰ってきたよ！ 調査室で結果を見よう。':visitDate(s,s.harbor.voyage.end)+'に調査隊が帰ってくるよ。');
  if(id==='bone')out.push(coolerReady(s)?'研究完了！ 沿岸調査に出かけられるよ。':visitDate(s,s.harbor.cooling.end)+'に保冷技術が完成するよ。');
  if(id==='mystery'&&fairLeft(s))out.push('シュウ店長、売店でお待ちしてます！ '+visitDate(s,s.harbor.fair.end-1)+'まで、フェアの記念写真を残せるよ。');
  if(id==='cookie'){
    const delivered=s.items.some(e=>e.commerce?.shopLines?.[SHU_GOOD]!==undefined);
    out.push(delivered?'売店にぼくがいたよ！ どのお客さんが連れて帰ってくれるかな。':projectReady(s)?
      'ぬいぐるみができたよ！ 売店へ届けよう。':visitDate(s,s.harbor.design.end)+'にぬいぐるみが完成するよ。');
  }
  return out;
}
