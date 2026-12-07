// The national table is a local league. Every venue is scored on the same scale.
import { growthSnapshot } from './venue-growth.js';
import { isCreator } from './modes.js';

export const LEAGUE_RULES = Object.freeze({ interval:7, popularityWeight:.70, awarenessWeight:.30 });
// Each fictional venue has a characteristic draw and a seasonal tourism cycle.
const rivals = [
  ['sazanami','さざなみ学舎','川の生き物とふれあえる小さな学舎',27,12,3,1],
  ['haru','春瀬の水辺館','里山の小川をたどる淡水展示',34,21,5,4],
  ['shiohama','汐浜海岸水族館','干潟を間近で観察できる海辺の館',43,29,6,7],
  ['tomoshibi','灯台岬海洋館','灯台の下に広がる沿岸生物の展示',51,42,4,2],
  ['enoki','榎の森水族園','水草と木漏れ日の淡水回廊',59,47,5,10],
  ['asagi','浅葱湾水族館','青い入り江を再現した群泳展示',66,55,3,12],
  ['hoshiumi','星海クラゲ館','夜光クラゲと暗い海の回廊',72,64,6,6],
  ['tsukumo','九十九珊瑚園','島々のサンゴ礁をつないだ大水槽',78,72,4,11],
  ['hakuun','白雲海峡水族館','冷たい海峡をめぐる海中トンネル',83,79,3,3],
  ['ao','碧洋大水族館','外洋の群れを見渡す海洋ホール',89,85,3,9],
  ['nagi','凪の環海洋博物館','世界の海をたどる自然史コレクション',92,92,2,0]
];
export const LEAGUE_SIZE = rivals.length + 1;
const inScale = n => Number.isInteger(n) && n >= 0 && n <= 100;
const isDay = n => Number.isSafeInteger(n) && n >= 0;
const isPlace = n => Number.isInteger(n) && n >= 1 && n <= LEAGUE_SIZE;
const rounded = n => Math.max(0,Math.min(100,Math.round(n)));

function indexScore(popularity,awareness){
  return Math.round((popularity*LEAGUE_RULES.popularityWeight+awareness*LEAGUE_RULES.awarenessWeight)*10)/10;
}
function entries(day,popularity,awareness){
  const week=Math.floor(day/LEAGUE_RULES.interval);
  const listings=rivals.map(([id,name,description,pop,fame,amplitude,offset])=>{
    const season=(week+offset)*Math.PI/7;
    const popularity=rounded(pop+Math.sin(season)*amplitude);
    const awareness=rounded(fame+Math.sin(season/2)*amplitude*.4);
    return {id,name,description,popularity,awareness,score:indexScore(popularity,awareness)};
  });
  listings.push({id:'player',popularity,awareness,score:indexScore(popularity,awareness)});
  listings.sort((a,b)=>b.score-a.score || (a.id<b.id?-1:1));
  for(let i=0;i<listings.length;i++){
    listings[i].place=i && listings[i].score===listings[i-1].score ? listings[i-1].place : i+1;
  }
  return listings;
}

export function recordVenueRanking(state,completedDay,knownGrowth){
  if(isCreator(state)||!state.hasOpened||state.bankrupt||!isDay(completedDay))return;
  const old=state.venueRanking;
  if(old && completedDay-old.latestDay<LEAGUE_RULES.interval)return;
  const growth=knownGrowth === undefined ? growthSnapshot(state) : knownGrowth;
  const pop=growth?.popularity?.value, fame=growth?.awareness?.value;
  if(!Number.isFinite(pop)||!Number.isFinite(fame))return;
  const popularity=rounded(pop), awareness=rounded(fame);
  const place=entries(completedDay,popularity,awareness).find(v=>v.id==='player').place;
  state.venueRanking={latestDay:completedDay,popularity,awareness,place,previous:old?.place??null,
    best:Math.min(old?.best??place,place)};
}

export function validVenueRanking(state){
  const r=state.venueRanking;
  if(r===undefined)return true;
  return !isCreator(state) && !!r && isDay(r.latestDay) && r.latestDay<=Math.floor(state.minute/1440)
    && inScale(r.popularity)&&inScale(r.awareness)&&isPlace(r.place)&&isPlace(r.best)
    && r.best<=r.place && (r.previous===null || isPlace(r.previous)&&r.best<=r.previous);
}

const tables=new WeakMap();
export function rankingSnapshot(state){
  const r=state.venueRanking;
  if(!r)return {place:null,change:null,best:null,size:LEAGUE_SIZE,rows:[],day:null,nextDay:null};
  let rows=tables.get(r);
  if(!rows){rows=entries(r.latestDay,r.popularity,r.awareness);tables.set(r,rows);}
  return {place:r.place,change:r.previous===null?null:r.previous-r.place,best:r.best,
    day:r.latestDay,nextDay:r.latestDay+LEAGUE_RULES.interval,size:LEAGUE_SIZE,rows};
}

export function validVenueHonors(state){
  const read=state.venueHonors;
  if(read===undefined)return true;
  return !isCreator(state) && !!read && Number.isInteger(read.level) && read.level>=1 &&
    read.level<=(state.venueGrowth?.rank??1) && Number.isInteger(read.rankingDay) && read.rankingDay>=-1 &&
    read.rankingDay<=(state.venueRanking?.latestDay??-1);
}

export function takeVenueHonor(state){
  const g=state.venueGrowth, league=state.venueRanking;
  if(isCreator(state)||state.bankrupt||!g)return null;
  const seen=state.venueHonors??{level:1,rankingDay:-1};
  const rise=league?.previous!=null && league.previous>league.place && league.latestDay>seen.rankingDay;
  const promotion=g.rank>seen.level ? g.notifications.find(e=>e.id==='growth-rank-'+g.rank) : null;
  if(!promotion && !rise)return null;
  state.venueHonors={level:g.rank,rankingDay:league?.latestDay??-1};
  const move=rise?'全国 '+league.previous+'位 → '+league.place+'位':'';
  return {level:promotion?g.rank:null,heading:promotion?'経営ランク昇格':'全国人気ランキング上昇',
    detail:promotion?promotion.message:move,
    extra:promotion && g.rank===5?'総合から再建のエンディングを見られるよ':promotion?move:''};
}
