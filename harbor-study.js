// A dispatch is paid once. Its catch is sealed at departure, so reloading the
// report or collecting it on another date cannot change which fish was found.
export const SURVEYS=Object.freeze({
  river:{name:'河川調査',days:3,price:50000,water:'淡水',finds:['dawn','gold'],label:'川霧の上流'},
  coast:{name:'沿岸調査',days:6,price:150000,water:'海水',finds:['snow','lilac'],label:'灯台沖の岩礁'}
});
export const STUDY=Object.freeze({
  cost:100000,days:6,capacity:100,tuna:2,bone:3,
  odds:60,festivalDays:7,festivalInterest:35
});
const today=s=>Math.floor(s.minute/1440);
export const surveyDue=s=>s.harbor?.voyage?.end<=today(s);
export const coolerReady=s=>s.harbor?.cooling?.end<=today(s);
export const hasNotes=s=>!!s.harbor?.log?.river;
export const fairActive=s=>s.mode==='management'&&s.harbor?.fair?.start<=today(s)&&today(s)<s.harbor.fair.end;
export const fairInterest=s=>fairActive(s)?1+STUDY.festivalInterest/100:1;
export const fairLeft=s=>s.harbor?.fair?Math.max(0,s.harbor.fair.end-Math.max(today(s),s.harbor.fair.start)):0;
export const onExpedition=id=>typeof id==='string'&&Object.hasOwn(SURVEYS,id);

export function makeVoyage(s,id){
  const plan=SURVEYS[id],start=today(s);
  const coat=plan.finds[Math.random()*100<STUDY.odds?0:1];
  return {id,start,end:start+plan.days,coat};
}
export function canAssist(s,id){
  const trip=id==='tuna',task=trip?s.harbor?.voyage:s.harbor?.cooling;
  if(!task||task.end<=today(s))return trip?'調査隊が出発してからあげよう。':'保冷技術を研究中にあげよう。';
  if(task.helped!==undefined)return trip?'この調査はお手伝い済みだよ。':'この研究はお手伝い済みだよ。';
  return '';
}
export function helpWithStudy(s,id){
  const task=id==='tuna'?s.harbor.voyage:s.harbor.cooling;
  task.end=Math.max(today(s),task.end-STUDY[id]);
  task.helped=today(s);
  // Day zero is a possible date, so use the presence of the field as a flag.
}
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
function timing(p,s,days,treat){
  if(!object(p)||!nat(p.start)||p.start>today(s)||!nat(p.end))return false;
  const normal=p.start+days;
  if(p.helped===undefined)return p.end===normal;
  return nat(p.helped)&&p.helped>=p.start&&p.helped<normal&&p.helped<=today(s)&&
    !!s.harbor.served[treat]&&p.end===Math.max(normal-STUDY[treat],p.helped);
}
export function validStudy(s,hasLocker){
  const {voyage,log,cooling,served,fair}=s.harbor;
  if(voyage!==undefined&&(!object(voyage)||!onExpedition(voyage.id)||
    !SURVEYS[voyage.id].finds.includes(voyage.coat)||
    !timing(voyage,s,SURVEYS[voyage.id].days,'tuna')||voyage.id==='coast'&&!coolerReady(s)))return false;
  if(log!==undefined){
    if(!object(log)||!nat(log.river)||!log.river||!nat(log.coast)||!object(log.last)||
       !onExpedition(log.last.id)||!nat(log.last.day)||log.last.day>today(s))return false;
    const fish=s.animals?.find(a=>a.id===log.last.animalId);
    if(!fish||fish.survey!==log.last.id||!log[log.last.id]||log.coast&&!coolerReady(s))return false;
  }
  const counts={river:0,coast:0};
  for(const a of s.animals??[]){
    if(a.survey===undefined)continue;
    if(!onExpedition(a.survey)||!SURVEYS[a.survey].finds.includes(a.coat))return false;
    counts[a.survey]++;
  }
  if(counts.river!==(log?.river??0)||counts.coast!==(log?.coast??0))return false;
  if(cooling!==undefined&&(!hasLocker||!hasNotes(s)||!timing(cooling,s,STUDY.days,'bone')))return false;
  if(served.bone&&(!cooling||cooling.helped===undefined||served.bone>1))return false;
  if((served.tuna??0)>counts.river+counts.coast+Number(voyage?.helped!==undefined))return false;
  if(fair===undefined)return !served.mystery;
  return object(fair)&&!!served.mystery&&nat(fair.sales)&&nat(fair.start)&&fair.start<=today(s)+1&&
    fair.end===fair.start+STUDY.festivalDays;
}
