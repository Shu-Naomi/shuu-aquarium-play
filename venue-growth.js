// Recognition belongs to the aquarium. Licences and equipment unlocks have their own progression.
import { validGuestVoices } from './guest-voices.js';
import { recordPublicityGuest } from './publicity.js';
import { isCreator } from './modes.js';
import { exhibitionStatistics } from './animal-care.js';

const DAY = 1440;
const dayOf = state => Math.floor(state.minute / DAY);
const count = n => Number.isSafeInteger(n) && n >= 0;
export const VISITOR_MILESTONE = 100_000;

// Never backfill a historical time when loading a hall that already passed
// the milestone. The counter alone unlocks the ticket in that case.
export function admissionKeepsake(state) {
  const g = state.venueGrowth;
  if (isCreator(state) || !count(g?.visits) || g.visits < VISITOR_MILESTONE) return null;
  const when = g.hundredThousandAt;
  return { minute: Number.isSafeInteger(when) && when >= 0 && when <= state.minute ? when : null,
    exact: state.statusHistory?.totalExact === true };
}
const finite = Number.isFinite;
const bounded = (n, min, max) => Math.min(max, Math.max(min, n));
const scale = (value, limit) => bounded(value / limit, 0, 1);
const pct = n => Math.round(bounded(n, 0, 100));
const num = n => Number(n.toFixed(1)).toLocaleString('ja-JP');
const monthKey = row => (row.year - 1) * 12 + row.month - 1;
const validPeriod = row => row && count(row.year) && row.year > 0 && Number.isInteger(row.month) && row.month >= 1 && row.month <= 12;

// Provisional game balance. All six component scores must exist before an overall score is published.
export const GROWTH_BALANCE = {
  window:7, exhibitSpecies:4, exhibitAnimals:14, comfortKinds:3,
  exhibitSpeciesWeight:.65, careHealthWeight:.55, comfortVisitsWeight:.8,
  overallWeights:{exhibition:20,care:20,service:12,comfort:12,management:16,satisfaction:20},
  amenities:['bench','toilet','sign','trash','lamp'], praiseScore:85, praiseReach:2, monthlyReach:75,
  reachScale:120, reachCap:6500, popularDayVisitors:35, popularVisitWeight:.4,
  goodOverall:66, goodCare:65, goodSatisfaction:72,
  popularityFloor:.90, popularityCeiling:1.22, awarenessBoost:.26, rankBoost:.04
};
const B = GROWTH_BALANCE;
const rankNames = ['小さな街の水族館','地域で人気の水族館','県内有数の水族館','全国的に有名な水族館','世界に誇る水族館'];
const goals = [
  [],
  [['overall',45],['species',1],['satisfaction',55],['visits',30],['activeDays',3]],
  [['overall',60],['species',2],['care',55],['visits',140],['goodDays',5],['months',1]],
  [['overall',70],['species',3],['satisfaction',72],['visits',450],['goodDays',15],['months',2],['profitable',1]],
  [['overall',78],['species',3],['care',72],['satisfaction',78],['visits',900],
    ['goodDays',35],['streak',7],['months',3],['profitable',2],['awareness',42]]
];
const goalText = {
  overall:['総合評価','点'],species:['展示中の魚種','種'],satisfaction:['来館者満足度','点'],
  visits:['記録上の累計来館者','人'],activeDays:['来館を確認した営業日','日'],care:['飼育環境','点'],
  goodDays:['良好な営業日（累計）','日'],streak:['良好な営業日（連続）','日'],
  months:['営業実績のある決算','か月'],profitable:['黒字決算','回'],awareness:['知名度','点']
};
const labels = {overall:'総合評価',exhibition:'展示',care:'飼育環境',service:'接客',comfort:'快適性',management:'経営',satisfaction:'来館者満足度'};

function dayBook(day, complete) {
  return {day, complete, tickets:0, staffed:0, reviews:0, reviewSum:0, praise:0, views:0, crowded:0,
    receiptCursor:null, reviewCursor:null, visitors:null};
}

function activeClose(row) { return row.visitors > 0 || row.revenue > 0; }

function seedGrowth(state, fresh) {
  const h = state.statusHistory, day = dayOf(state);
  const periods = new Map();
  for (const row of h?.months ?? [state.monthlyReport]) {
    if (validPeriod(row)) periods.set(monthKey(row), row);
  }
  const months = [...periods.values()].filter(activeClose);
  const closedCount = count(h?.priorVisitors) ? h.priorVisitors : null;
  const monthCount = count(state.monthAdmissions) ? state.monthAdmissions : fresh || h?.monthExact ? 0 : null;
  const visits = closedCount !== null || monthCount !== null ? (closedCount ?? 0) + (monthCount ?? 0) : null;
  const legacyReviews = !fresh && count(state.ratedVisits) && state.ratedVisits > 0 && finite(state.visitScoreTotal)
    ? {count:state.ratedVisits,sum:state.visitScoreTotal} : null;
  return {
    version:1, rank:1, achieved:[fresh ? day : null], endingViewed:false, notifications:[],
    since:state.minute, lastDay:day-1, lastMonth:periods.size ? Math.max(...periods.keys()) : -1,
    visits, praise:0, months:months.length, profitable:months.filter(r => r.profit > 0).length,
    activeDays:0, goodDays:0, streak:0, today:dayBook(day,fresh || state.minute % DAY === 0),
    recent:[], legacyReviews, previous:null, latest:null
  };
}

export function initializeVenueGrowth(state, fresh = false) {
  if (isCreator(state)) return;
  if (fresh || !state.venueGrowth) state.venueGrowth = seedGrowth(state,fresh);
}

function liveBook(state) {
  if (isCreator(state)) return null;
  initializeVenueGrowth(state);
  const g = state.venueGrowth, day = dayOf(state);
  // No rerun can add measurements to a day that has already been published.
  if (day <= g.lastDay || day < g.today.day) return null;
  if (day !== g.today.day) g.today = dayBook(day,false);
  return g.today;
}

// The ledger writes and movement transitions are the source of these events.
// Receipt/review counters identify an already posted transaction even at the same game minute.
export function recordGrowthAdmission(state, staffed) {
  const book = liveBook(state);
  if (!book || (count(state.monthAdmissions) && state.monthAdmissions === book.receiptCursor)) return;
  book.receiptCursor = state.monthAdmissions ?? null;
  book.tickets++;
  if (staffed) book.staffed++;
  const g = state.venueGrowth;
  g.visits = (g.visits ?? 0) + 1;
  if (g.visits === VISITOR_MILESTONE) g.hundredThousandAt = state.minute;
  recordPublicityGuest(state);
}

export function recordGrowthReview(state, score) {
  if (!finite(score) || score < 0 || score > 100) return;
  const book = liveBook(state);
  if (!book || (count(state.ratedVisits) && state.ratedVisits === book.reviewCursor)) return;
  book.reviewCursor = state.ratedVisits ?? null;
  book.reviews++;
  book.reviewSum += score;
  if (score >= B.praiseScore) { book.praise++; state.venueGrowth.praise++; }
}

export function recordGrowthViewing(state, crowded) {
  const book = liveBook(state);
  if (book) { book.views++; if (crowded) book.crowded++; }
}

export function closeGrowthMonth(state, report) {
  if (isCreator(state) || !validPeriod(report)) return false;
  initializeVenueGrowth(state);
  const g = state.venueGrowth, key = monthKey(report);
  if (key <= g.lastMonth) return false;
  g.lastMonth = key;
  if (activeClose(report)) {
    g.months++;
    if (report.profit > 0) g.profitable++;
  }
  return true;
}

function evidence(state, g, books) {
  const display = exhibitionStatistics(state);
  let tickets=0, staffed=0, reviews=0, reviewSum=0, views=0, crowded=0, countedDays=0, visitors=0;
  for (const book of books) {
    tickets+=book.tickets; staffed+=book.staffed; reviews+=book.reviews; reviewSum+=book.reviewSum;
    views+=book.views; crowded+=book.crowded;
    if (count(book.visitors)) { visitors+=book.visitors; countedDays++; }
  }
  const adopted = reviews === 0 && g.legacyReviews && g.lastDay < Math.floor(g.since/DAY)+B.window;
  if (adopted) { reviews=g.legacyReviews.count; reviewSum=g.legacyReviews.sum; }
  const report = state.monthlyReport;
  const settled = Boolean(validPeriod(report) && [report.profit,report.revenue,report.expenses].every(finite) && activeClose(report));
  const revenue = settled ? report.revenue : state.revenue;
  const cost = settled ? report.expenses : state.expenses + (state.pendingUpkeep ?? 0) + (state.pendingPayroll ?? 0);
  const profit = settled ? report.profit : state.profit - (state.pendingUpkeep ?? 0) - (state.pendingPayroll ?? 0);
  const fiscalMeasured = settled || (state.monthAdmissions > 0 || revenue > 0);
  const amenities = new Set(state.items.filter(item => B.amenities.includes(item.type) && item.durability > 0).map(item=>item.type)).size;
  return {displayed:state.hasOpened || display.animals > 0, species:display.species, animals:display.animals,
    health:display.exhibitHealth, water:display.waterQuality, exhibitCondition:display.exhibitCondition, interest:display.appeal, tickets, staffed, views, crowded, amenities,
    reviews, reviewSum, legacy:!!adopted, revenue:fiscalMeasured && finite(revenue) ? revenue : null,
    cost:fiscalMeasured && finite(cost) ? cost : null, profit:fiscalMeasured && finite(profit) ? profit : null,
    settled, countedDays, visitors, lifetime:g.visits, praise:g.praise, profitable:g.profitable};
}

function values(f) {
  const satisfaction = f.reviews ? pct(f.reviewSum / f.reviews) : null;
  const displayCount = B.exhibitSpeciesWeight * scale(f.species,B.exhibitSpecies) +
    (1-B.exhibitSpeciesWeight) * scale(f.animals,B.exhibitAnimals);
  // Older published daily snapshots contain counts only. Keep their historical scores intact.
  const exhibition = finite(f.interest) && finite(f.exhibitCondition)
    ? (.85 * displayCount + .15 * f.interest) * (.55 + .45 * f.exhibitCondition / 100)
    : displayCount;
  const scores = {
    exhibition:f.displayed ? pct(100 * exhibition) : null,
    care:f.health !== null && f.water !== null ? pct(B.careHealthWeight*f.health + (1-B.careHealthWeight)*f.water) : null,
    service:f.tickets ? pct(100*f.staffed/f.tickets) : null,
    comfort:f.views ? pct(100*(B.comfortVisitsWeight*(1-f.crowded/f.views) + (1-B.comfortVisitsWeight)*scale(f.amenities,B.comfortKinds))) : null,
    management:[f.profit,f.cost,f.revenue].every(finite) ? pct(50 + 100*f.profit/Math.max(1,f.revenue,f.cost)) : null,
    satisfaction
  };
  scores.overall = Object.values(scores).every(finite)
    ? pct(Object.entries(B.overallWeights).reduce((n,[key,weight])=>n+scores[key]*weight/100,0)) : null;
  return {...scores, ...audienceValues(f,satisfaction)};
}

function audienceValues(f, satisfaction = f.reviews ? pct(f.reviewSum/f.reviews) : null) {
  let popularity = null;
  if (f.countedDays) {
    const attendance = 100*scale(f.visitors/f.countedDays,B.popularDayVisitors);
    // A whole observed period with no receipts represents real zero interest.
    // If visitors came but nobody reviewed, publish attendance alone until feedback exists.
    popularity = f.visitors === 0 || satisfaction === null ? pct(attendance) :
      pct(B.popularVisitWeight*attendance + (1-B.popularVisitWeight)*satisfaction);
  }
  const reach = (f.lifetime ?? 0) + B.praiseReach*f.praise + B.monthlyReach*f.profitable;
  const awareness = f.lifetime !== null || reach > 0 ? pct(100*Math.log1p(reach/B.reachScale)/Math.log1p(B.reachCap/B.reachScale)) : null;
  return {popularity,awareness};
}

function progressConditions(g, f, scores, target) {
  const measured = {...scores, species:f.species, visits:g.visits, activeDays:g.activeDays, goodDays:g.goodDays,
    streak:g.streak, months:g.months, profitable:g.profitable};
  return (goals[target-1] ?? []).map(([key,threshold]) => {
    const value = measured[key], [label,unit] = goalText[key];
    const condition = {key,label,unit,value,target:threshold,met:finite(value) && value >= threshold,
      progress:finite(value) ? scale(value,threshold) : 0};
    if (key === 'goodDays' || key === 'streak') {
      condition.detail = '受付のあった日に総合'+B.goodOverall+'点・飼育環境'+B.goodCare+'点・満足度'+B.goodSatisfaction+'点以上を記録';
    }
    return condition;
  });
}

export function closeGrowthDay(state) {
  if (isCreator(state)) return false;
  initializeVenueGrowth(state);
  const g = state.venueGrowth, now = dayOf(state), day = now-1;
  if (day <= g.lastDay) return false;
  const contiguous = g.lastDay === day-1, book = g.today.day === day ? g.today : dayBook(day,false);
  book.visitors = state.statusHistory?.day === now ? state.statusHistory.yesterday : book.complete ? book.tickets : null;
  g.recent = g.recent.filter(b => b.day > day-B.window && b.day < day);
  g.recent.push(book);
  const f = evidence(state,g,g.recent), scores = values(f);
  const open = (book.visitors ?? book.tickets) > 0;
  const good = open && book.complete && scores.overall >= B.goodOverall && scores.care >= B.goodCare && scores.satisfaction >= B.goodSatisfaction;
  if (open) g.activeDays++;
  if (good) g.goodDays++;
  g.streak = good ? (contiguous ? g.streak + 1 : 1) : 0;
  g.previous = contiguous ? g.latest : null;
  g.latest = f;
  g.lastDay = day;
  g.today = dayBook(now,true);
  if (day >= Math.floor(g.since / DAY) + B.window) g.legacyReviews = null;
  const next = g.rank + 1;
  if (!state.bankrupt && state.hasOpened && open && next <= rankNames.length &&
      progressConditions(g,f,scores,next).every(c => c.met)) {
    g.rank = next;
    g.achieved.push(now);
    g.notifications.push({id:'growth-rank-'+next,type:'promotion',day:now,message:'★'+next+'「'+rankNames[next-1]+'」に昇格したよ。'});
    if (next === rankNames.length) g.notifications.push({id:'growth-ending',type:'ending',day:now,message:'再建の記念エンディングを見られるようになったよ。'});
  }
  return true;
}

export function growthDemandFactors(state) {
  const g = state.venueGrowth, v = g?.latest && audienceValues(g.latest);
  return {rankFactor:1+B.rankBoost*((g?.rank ?? 1)-1),
    popularityFactor:v?.popularity == null ? 1 : B.popularityFloor + (B.popularityCeiling-B.popularityFloor)*v.popularity/100,
    awarenessFactor:1+B.awarenessBoost*(v?.awareness ?? 0)/100};
}

export function markGrowthEndingViewed(state) {
  const g = state.venueGrowth;
  if (isCreator(state) || !g || g.rank !== rankNames.length || g.endingViewed) return false;
  g.endingViewed = true;
  return true;
}

function describe(key, f) {
  switch (key) {
    case 'exhibition': return f.displayed ? '展示中 '+f.species+'種・'+f.animals+'匹'+
      (finite(f.exhibitCondition) ? '／健康・水質・環境 '+num(f.exhibitCondition)+'点' : '') : '展示中の魚を記録すると集計';
    case 'care': return f.health === null || f.water === null ? '展示個体の健康度と水域の水質を計測後に集計' :
      '展示個体の健康度 '+num(f.health)+'／展示水域の水質 '+num(f.water);
    case 'service': return f.tickets ? '受付 '+f.tickets+'人中、職員が対応 '+f.staffed+'人' : '来館者の受付対応を記録後に集計';
    case 'comfort': return f.views ? '観覧 '+f.views+'回中、混雑 '+f.crowded+'回／館内設備 '+f.amenities+'種類' : '実際の展示観覧を記録後に集計';
    case 'management': return f.profit === null ? '来館・売上のある営業を記録後に集計' :
      (f.settled ? '直近決算' : '当月の途中経過（未払固定費を控除）')+'　利益 '+num(f.profit)+'円／売上 '+num(f.revenue)+'円';
    case 'satisfaction': return f.reviews ? (f.legacy ? '引き継いだ当月回答 ' : '直近の退館時回答 ')+f.reviews+'件の平均' : '退館時の回答待ち';
    case 'popularity': return f.countedDays ? '直近'+f.countedDays+'日間の平均来館 '+num(f.visitors/f.countedDays)+'人／'+
      (f.reviews ? '退館時回答 '+f.reviews+'件' : '回答待ちのため来館数のみで集計') : '営業日の締めを待って集計';
    case 'awareness': return '確認できた来館 '+(f.lifetime === null ? '未集計' : num(f.lifetime)+'人')+
      '／記録した好意的な口コミ '+num(f.praise)+'件／確認済みの黒字決算 '+num(f.profitable)+'回';
    default: return '展示・飼育環境・接客・快適性・経営・満足度の6項目から算出';
  }
}

function changeReason(key, delta, f, before, now, prior) {
  if (delta === null) return now[key] === null ? '実績の集計待ち' : '比較できる前回値を記録中';
  if (delta === 0) return '比較した評価点は同じ';
  const effect = delta > 0 ? '上昇' : '低下';
  if (key === 'overall') {
    const drivers = Object.keys(B.overallWeights).filter(k=>finite(now[k]) && finite(prior[k]))
      .sort((a,b) => (now[b]-prior[b])*Math.sign(delta)*B.overallWeights[b] -
        (now[a]-prior[a])*Math.sign(delta)*B.overallWeights[a]);
    return (drivers[0] ? labels[drivers[0]]+'の変化を反映して' : '')+effect;
  }
  if (key === 'popularity') {
    const arrivals = num(before.visitors/before.countedDays)+'人から '+num(f.visitors/f.countedDays)+'人';
    const feedback = before.reviews && f.reviews ? '、退館時の感想は '+num(before.reviewSum/before.reviews)+'点から '+num(f.reviewSum/f.reviews)+'点' : '';
    return '1日平均の来館は '+arrivals+feedback;
  }
  const previous = describe(key,before);
  if (key === 'satisfaction') return '退館時の回答平均が '+prior[key]+'点から '+now[key]+'点に変化';
  return effect+'。前回は'+previous;
}

export function growthSnapshot(state) {
  if (isCreator(state)) return null;
  const g = state.venueGrowth ?? seedGrowth(state,false), day = dayOf(state);
  const recent = g.recent.filter(book => book.day > day-B.window);
  if (g.today.day === day) recent.push(g.today);
  const f = evidence(state,g,recent), now = values(f);
  const latest = g.latest && values(g.latest), previous = g.previous && values(g.previous);
  const scores = {};
  for (const key of [...Object.keys(labels),'popularity','awareness']) {
    // Popularity is published only at midnight. The other values can respond to today's actual activity.
    const source = key === 'popularity' ? g.latest : f;
    const sampled = key === 'popularity' ? latest : now;
    const value = sampled?.[key] ?? null;
    const daily = key === 'popularity';
    const reference = daily ? previous : latest;
    const before = daily ? g.previous : g.latest;
    const delta = finite(value) && finite(reference?.[key]) ? value - reference[key] : null;
    scores[key] = {label:labels[key] ?? (key === 'popularity' ? '人気度':'知名度'),value,delta,
      comparisonLabel:daily ? '日次集計の前回比' : '前日の締め比',
      reason:changeReason(key,delta,source ?? f,before,sampled ?? {...now,[key]:null},reference),
      evidence:describe(key,source ?? f)};
  }
  const stages = rankNames.map((name,i) => {
    const level = i+1, achieved = level <= g.rank;
    const conditions = progressConditions(g,f,now,level);
    return {level,name,achieved,day:g.achieved[i] ?? null,conditions,
      progress:achieved ? 1 : conditions.reduce((n,c)=>n+c.progress,0)/conditions.length};
  });
  const next = stages[g.rank], {popularity,awareness,...axes} = scores;
  return {scores:axes,popularity,awareness,
    rank:{level:g.rank,name:rankNames[g.rank-1],nextLevel:next?.level ?? null,nextName:next?.name ?? null,
      conditions:next?.conditions ?? [],progress:next?.progress ?? 1,stages,
      achieved:stages.filter(s=>s.achieved).map(({level,name,day})=>({level,name,day}))},
    ending:{unlocked:g.rank === rankNames.length,viewed:g.endingViewed},
    notifications:g.notifications.map(event=>({...event}))};
}

function validBook(b) {
  return b && count(b.day) && typeof b.complete === 'boolean' &&
    [b.tickets,b.staffed,b.reviews,b.reviewSum,b.praise,b.views,b.crowded].every(count) &&
    b.staffed <= b.tickets && b.reviewSum <= 100*b.reviews && b.praise <= b.reviews && b.crowded <= b.views &&
    [b.receiptCursor,b.reviewCursor,b.visitors].every(n=>n === null || count(n));
}
function validEvidence(f) {
  if (f === null) return true;
  return f && [f.displayed,f.settled,f.legacy].every(n=>typeof n === 'boolean') &&
    [f.species,f.animals,f.tickets,f.staffed,f.views,f.crowded,f.amenities,f.reviews,f.reviewSum,
      f.countedDays,f.visitors,f.praise,f.profitable].every(count) &&
    f.staffed <= f.tickets && f.crowded <= f.views && f.reviewSum <= 100*f.reviews &&
    (f.interest === undefined || (finite(f.interest) && f.interest >= 0 && f.interest <= 1)) &&
    [f.health,f.water,f.exhibitCondition ?? null].every(n=>n === null || (finite(n) && n >= 0 && n <= 100)) &&
    [f.revenue,f.cost,f.lifetime].every(n=>n === null || count(n)) &&
    (f.profit === null || Number.isSafeInteger(f.profit));
}

export function validVenueGrowth(state) {
  const g = state.venueGrowth;
  if (g === undefined) return true;
  const now = dayOf(state);
  if (isCreator(state) || !g || g.version !== 1 || !count(g.since) || g.since > state.minute ||
      !validGuestVoices(g.guestVoices,state.minute) ||
      !Number.isInteger(g.lastDay) || g.lastDay < -1 || g.lastDay >= now ||
      !Number.isSafeInteger(g.lastMonth) || g.lastMonth < -1 ||
      !Number.isInteger(g.rank) || g.rank < 1 || g.rank > rankNames.length ||
      ![g.praise,g.months,g.profitable,g.activeDays,g.goodDays,g.streak].every(count) ||
      (g.visits !== null && !count(g.visits)) || g.profitable > g.months ||
      g.goodDays > g.activeDays || g.streak > g.goodDays ||
      typeof g.endingViewed !== 'boolean' || (g.endingViewed && g.rank !== rankNames.length) ||
      !Array.isArray(g.achieved) || g.achieved.length !== g.rank ||
      !g.achieved.every((d,i)=>i===0 && d===null || count(d) && d<=now && (!i || d>=(g.achieved[i-1] ?? 0))) ||
      !validBook(g.today) || g.today.day > now || g.today.day <= g.lastDay ||
      !Array.isArray(g.recent) || g.recent.length > B.window ||
      !g.recent.every((b,i)=>validBook(b) && b.day <= g.lastDay && (!i || b.day > g.recent[i-1].day)) ||
      !(g.legacyReviews === null || g.legacyReviews && count(g.legacyReviews.count) && g.legacyReviews.count>0 &&
        count(g.legacyReviews.sum) && g.legacyReviews.sum <= 100*g.legacyReviews.count) ||
      !validEvidence(g.latest) || !validEvidence(g.previous) ||
      !Array.isArray(g.notifications) || g.notifications.length !== g.rank-1+(g.rank===rankNames.length ? 1 : 0)) return false;
  return g.notifications.every((event,i) => {
    const ending = i === rankNames.length-1;
    return event && event.type === (ending ? 'ending':'promotion') && event.id === (ending ? 'growth-ending':'growth-rank-'+(i+2)) &&
      event.day === g.achieved[Math.min(i+1,rankNames.length-1)] && typeof event.message === 'string';
  });
}
