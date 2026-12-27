// One book belongs to one aquarium. A stamp records a first, even if the
// corresponding exhibit is later moved into storage. Only the current layout
// determines which action the guide offers.
import { CATALOG, SPECIES, openingAccess, capacityOf } from './model.js';
import { stockRoom } from './joint-livestock.js';
import { livestockOffers } from './livestock.js';

const stamps = [
  ['gate', '海への入口', '入口を置く', 1, 'entrance', '入口が完成！'],
  ['desk', 'お出迎え', '受付まで道を通す', 1, 'counter', '受付の準備完了！'],
  ['tank', '小さな海', '水槽を置く', 1, 'tank', 'はじめての水槽！'],
  ['fish', 'はじめての展示', '魚を展示する', 1, 'fish', '初展示！'],
  ['open', '開館記念', '営業を始める', 1, 'open', 'いよいよ開館！'],
  ['guest', 'ようこそ', '最初の来館者を迎える', 1, 'guest', '初めてのお客さん！'],
  ['school', 'にぎやかな海', '合計5匹を展示', 5, 'fish', 'にぎやかな水槽！'],
  ['crowd', '街の人気者', '累計30人が入館', 30, 'daily', '来館30人達成！'],
  ['service', 'おもてなし名人', '館長の接客で5コンボ', 5, 'collection', 'おもてなし名人！'],
  ['collection', '海の探検家', '5種の生体を入手', 5, 'collection', '図鑑が5種に！']
];

function dailyGoal(count) {
  if (count < 3) return 3;
  if (count < 5) return 5;
  return (Math.floor(count / 10) + 1) * 10;
}

// A missing fixture, a stored one and a blocked one require different
// instructions. Never suggest a second purchase to repair a blocked route.
export function entranceTask(state, access=openingAccess(state)) {
  if (state.setupStage!=='ready' || access.counter) return null;
  const type=access.door?'counter':'door', name=access.door?'受付':'入口';
  const placed=state.items.find(e=>e.type===type);
  const stored=state.stock.find(e=>e.type===type);
  const cost=placed || stored || state.mode==='creator' ? 0 : CATALOG[type].price;
  const shortfall=Math.max(0,cost-state.cash);
  const yen=amount=>'¥'+amount.toLocaleString('ja-JP');
  const hint=type==='counter'?'「客」の側を入口から歩いて行ける通路に向けてね。':'敷地の端で矢印を内側に向けて、通路を空けてね。';
  if (placed) return {type,label:name+'を直す',caption:'通路を確認',action:'service-gate',
    hint:name+'の移設や回転は無料だよ。'+hint};
  if (stored) return {type,label:name+'を戻す ¥0',caption:'ストックから',action:'service-gate',
    hint:'ストックの'+name+'は無料で戻せるよ。'+hint};
  if (shortfall) return {type,label:name+'の資金を確認',caption:'あと'+yen(shortfall),action:'opening',
    hint:name+'は'+yen(cost)+'。あと'+yen(shortfall)+'必要だよ。ストックの売却や銀行融資を検討してね。'};
  return {type,label:name+'を置く',caption:cost?'確定時 '+yen(cost):'開館の準備',
    action:type==='counter'?'prepare-counter':'service-gate',hint};
}

function guideStep(state, access, tanks, fish, visits) {
  const step=(label,action,caption='開館の準備')=>({label,action,caption});
  if (state.setupStage==='name') return step('館名を決める','setup');
  if (state.setupStage==='entrance') return step('入口を置く','setup');
  const task=entranceTask(state,access);
  if (task) return task;
  if (!fish) {
    if (!tanks.length) return step('水槽を置く','guide-tank','最初の展示');
    if (state.reserve.length) {
      const id=state.reserve.find(s=>tanks.some(t=>stockRoom([t],s,capacityOf)>0));
      if (id) return {...step('魚を展示する','guide-transfer','予備水槽にいるよ'), species:id};
      return step('展示できる水槽を探す','tank-catalog','水槽の広さを確認');
    }
    return step('魚を選ぶ','guide-fish','最初の展示');
  }
  if (!state.hasOpened) return step('開館する','opening','準備完了');
  if (!visits && state.minute%1440>=540 && state.minute%1440<1080) {
    return step('受付を手伝う','guide-desk','自動でも入館できるよ');
  }
  return step('スタンプ帳','stamp-book','本日の入館');
}

export function starterOffers(state) {
  const tanks=state.items.filter(t=>CATALOG[t.type]?.capacity);
  const offers=livestockOffers(state);
  const ids=['guppy','tetra','clown','tang','carp'];
  const available=ids.filter(id=>Object.hasOwn(offers,id));
  const matches = id=>tanks.some(t=>stockRoom([t],id,capacityOf)>0 && t.water===SPECIES[id].water);
  const switchable = id=>tanks.some(t=>stockRoom([t],id,capacityOf)>0 && !t.fish.length);
  return [...available.filter(matches),...available.filter(id=>!matches(id)&&switchable(id))]
    .slice(0,3).map(id=>({id,price:offers[id],switchWater:!matches(id)}));
}

export function syncGuide(state) {
  if (state.mode!=='management' || state.bankrupt) return null;
  const access=openingAccess(state);
  const tanks=state.items.filter(t=>CATALOG[t.type]?.capacity);
  const fish=tanks.reduce((sum,t)=>sum+t.fish.length,0);
  const visits=state.venueGrowth?.visits ?? state.monthAdmissions ?? 0;
  const day=Math.floor(state.minute/1440);
  const today=state.venueGrowth?.today;
  const count=today?.day===day ? today.tickets : 0;
  const target=dailyGoal(count);
  const combo=Math.max(state.directorShift?.peakCombo??0,
    ...Object.values(state.directorRecords??{}).map(r=>r.bestCombo));
  const species=Object.keys(state.collection?.entries??{}).length;
  const values={gate:Number(!!access.door),desk:Number(!!access.counter),tank:tanks.length,
    fish,open:Number(state.hasOpened),guest:visits,school:fish,crowd:visits,service:combo,collection:species};
  const old=state.harborBook;
  const known=Array.isArray(old?.earned) ? old.earned : [];
  const rewards=[];
  const rows=stamps.map(([id,label,description,goal,kind,title])=>{
    const unlocked=known.includes(id), earned=unlocked || values[id]>=goal;
    if (old && earned && !unlocked) rewards.push({id,kind,title});
    return {id,label,description,earned,now:earned?goal:values[id],target:goal};
  });
  const earned=rows.filter(s=>s.earned).map(s=>s.id);
  const badge=earned.includes(old?.badge)?old.badge:earned.at(-1)??'gate';
  const compact=old?.compact===true;
  const book={earned,badge,compact,day,count,layout:state.layoutVersion};
  state.harborBook=book;
  for (const reward of rewards) reward.detail='スタンプ '+earned.length+' / '+rows.length;
  // Seed old saves silently. A fast-forward only celebrates the last crossed
  // threshold. Passing midnight starts a new tally, never another first visit.
  const previously=old?.day===day ? old.count : 0;
  if (old && count>=dailyGoal(previously) && !rewards.length) {
    rewards.push({kind:'daily',title:'本日'+count+'人達成！',detail:'次は'+target+'人を目指そう',tier:count>=20?3:count>=10?2:1});
  }
  return {stamps:rows,daily:{count,target},total:earned.length,compact,badge,rewards,
    next:guideStep(state,access,tanks,fish,visits),canOpen:!state.hasOpened && !!access.counter};
}
