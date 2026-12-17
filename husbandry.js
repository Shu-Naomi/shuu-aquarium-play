// Workstations use the existing exhibits and reserve. Neither stores fish.
import { isStaffFacility, SPECIES } from './model.js';
import { addReserveAnimals } from './animal-records.js';
import { animalCareStatus, performDirectorCare, tankCareSummaries } from './animal-care.js';
import { staffStationReachable } from './staff-stations.js';

const nurserySpecies = ['guppy','tetra','clown'];
const dayOf = state => Math.floor(state.minute / 1440);

function blocked(state, fixture) {
  if (!isStaffFacility(fixture?.type)) return '設置中の飼育作業台か繁殖設備を選んでね。';
  if (state.bankrupt) return '閉館後は作業できないよ。';
  if (state.directorShift?.facilityId) return '担当中の施設で代行を終了してね。';
  if (!staffStationReachable(state,fixture))
    return '入場ドアから設備までの通路を確保してね。';
  return '';
}

// Only first-generation pairs. Existing records have no sex or pedigree.
// Never pair a nursery descendant with its parents or siblings.
function nurseryOptions(state, waters) {
  const pairs = new Map();
  for (const water of waters) {
    if (water.count < 2 || !water.members.some(part => staffStationReachable(state,part))) continue;
    const first = new Map();
    for (const animal of water.animals) {
      const id = animal.species;
      if (!nurserySpecies.includes(id) || pairs.has(id) || animal.nursery ||
          animalCareStatus(state,animal,water).level !== 0) continue;
      if (first.has(id)) pairs.set(id, {id,name:SPECIES[id].name,parents:[first.get(id),animal.id]});
      else first.set(id,animal.id);
    }
  }
  return [...pairs.values()];
}

function inspect(state, fixtureId) {
  const fixture = state.items.find(item => item.id === fixtureId);
  let reason = blocked(state,fixture);
  const waters = reason ? [] : tankCareSummaries(state);
  let species = [];
  if (!reason && fixture.type === 'nursery') {
    // The daily limit follows the juvenile, including after transfer or sale of the fixture.
    if (state.animals?.some(a => a.nursery?.day === dayOf(state))) reason = '今日は稚魚を迎えたよ。次は明日だよ。';
    else {
      species = nurseryOptions(state,waters);
      if (!species.length) reason = 'グッピー、ネオンテトラ、カクレクマノミのいずれかで、館内生まれを除く同種の健康な2匹を同じ水域に展示してね。';
    }
  } else if (!reason && !waters.length) reason = '先に展示水槽を設置してね。';
  return {fixture,waters,reason,species};
}

export function husbandryStatus(state, fixtureId) {
  const {waters,reason,species} = inspect(state,fixtureId);
  return {groups:waters.length,reason,species};
}

export function performHusbandry(state, fixtureId, action, speciesId) {
  const {fixture,waters,reason,species} = inspect(state,fixtureId);
  if (reason) return {ok:false,message:reason};
  if (fixture.type === 'careStation' && (action === 'feed' || action === 'change')) {
    let count = 0, skipped = '';
    for (const water of waters) {
      const result = performDirectorCare(state,water.members[0],action);
      if (result.ok) count++;
      else skipped ||= result.message;
    }
    const label = action === 'feed' ? '給餌' : '清掃';
    return count ? {ok:true,message:waters.length+'水域のうち'+count+'水域で'+label+'したよ。'}
      : {ok:false,message:skipped};
  }
  if (fixture.type === 'nursery' && action === 'breed') {
    const pair = species.find(row => row.id === speciesId);
    if (!pair) return {ok:false,message:'今、繁殖できる魚種を選んでね。'};
    const entry = state.collection.entries[pair.id];
    const previousMax = entry.maxLengthCm;
    addReserveAnimals(state,pair.id,1);
    const child = state.animals.at(-1);
    child.nursery = {day:dayOf(state),parents:pair.parents};
    child.lengthCm = Math.round(SPECIES[pair.id].adultLengthCm * .25 * 10) / 10;
    // addReserveAnimals initially measures a supplier-sized fish. Preserve the actual record.
    entry.maxLengthCm = Math.max(previousMax,child.lengthCm);
    return {ok:true,message:pair.name+'の稚魚を1匹、予備水槽に迎えたよ。'};
  }
  return {ok:false,message:'この設備でできる作業を選んでね。'};
}
