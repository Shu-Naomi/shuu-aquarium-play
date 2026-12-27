// Species arrays remain the building/rendering inventory. Each animal has one
// permanent record attached to its physical tank segment or the reserve.
import { CARE_BALANCE, CARE_PROFILES } from './care-balance.js';

import { initializeCollection, observeAnimal, recordArrival, summarizeCollection, validCollection } from './species-collection.js';

export const RESERVE_LOCATION = 'reserve';
const indexes = new WeakMap();

function addRecord(state, species, locationId, dated = false) {
  const serial = state.nextAnimalId++;
  // Fixed variation prevents reloading an old save from rerolling its animals.
  const scale = .85 + (serial * 17 % 31) / 100;
  const lengthCm = Math.round(CARE_PROFILES[species].lengthCm * scale * 10) / 10;
  const record = {
    id: 'fish-' + serial, species, lengthCm, locationId, hunger: CARE_BALANCE.initialHunger,
    health: CARE_BALANCE.initialHealth, stress: CARE_BALANCE.initialStress
  };
  state.animals.push(record);
  recordArrival(state, record, dated);
  return record;
}

export function ensureAnimalRecords(state) {
  initializeCollection(state);
  if (state.animals !== undefined) return state.animals;
  state.animals = [];
  state.nextAnimalId = 1;
  // A legacy file may still contain fish in an uninstalled tank. Unpack
  // these into the reserve, where the existing inventory UI can reach them.
  for (const item of state.stock ?? []) {
    for (const species of item.fish) state.reserve.push(species);
    if (item.fish.length) item.fish = [];
  }
  for (const species of state.reserve) addRecord(state, species, RESERVE_LOCATION);
  for (const tank of state.items) {
    for (const species of tank.fish) addRecord(state, species, tank.id);
  }
  return state.animals;
}

export function collectionSummary(state, catalog) {
  ensureAnimalRecords(state);
  return summarizeCollection(state, catalog);
}

export function measureCollection(state) {
  for (const animal of ensureAnimalRecords(state)) observeAnimal(state, animal);
}

export function animalsAt(state, locationId) {
  const records = ensureAnimalRecords(state);
  let index = indexes.get(state);
  if (!index || index.records !== records) {
    index = { records, locations: new Map() };
    for (const animal of records) {
      const group = index.locations.get(animal.locationId);
      if (group) group.push(animal);
      else index.locations.set(animal.locationId, [animal]);
    }
    indexes.set(state, index);
  }
  return index.locations.get(locationId) ?? [];
}

// The tank stores species names. Match the nth visible fish of a species
// to the nth individual of that species in this specific tank.
export function displayCoat(state,locationId,species,index,fish){
  if(!state?.harbor||!state.animals||!['tetra','guppy','clown','tang'].includes(species))return;
  let n=0;
  if(fish){
    for(let i=0;i<index;i++)if(fish[i]===species)n++;
  }else n=index;
  for(const a of animalsAt(state,locationId)){
    if(a.species===species && n--===0)return a.coat;
  }
}

// Older callers can append species to the inventory before requesting a
// transfer. Adopt these additions at the transaction boundary.
export function adoptInventoryAdditions(state, locationId, fish) {
  const records = animalsAt(state, locationId);
  if (fish.length <= records.length) return;
  const accounted = new Map();
  for (const animal of records) accounted.set(animal.species, (accounted.get(animal.species) ?? 0) + 1);
  for (const species of fish) {
    const count = accounted.get(species) ?? 0;
    if (count) accounted.set(species, count - 1);
    else addRecord(state, species, locationId);
  }
  indexes.delete(state);
}

export function addReserveAnimals(state, species, quantity) {
  ensureAnimalRecords(state);
  for (let i = 0; i < quantity; i++) {
    addRecord(state, species, RESERVE_LOCATION, true);
    state.reserve.push(species);
  }
  indexes.delete(state);
}

export function relocateAnimals(state, records, destination) {
  for (const animal of records) {
    animal.locationId = destination;
    observeAnimal(state, animal);
  }
  indexes.delete(state);
}

const meter = value => Number.isFinite(value) && value >= 0 && value <= 100;

// Refuse inconsistent new-format saves before replacing an existing slot.
// Optional, later individual metadata stays on the original record during moves.
export function validAnimalRecords(state) {
  if (!validCollection(state, CARE_PROFILES)) return false;
  if (!Object.hasOwn(state, 'animals')) return !Object.hasOwn(state, 'nextAnimalId');
  if (!Array.isArray(state.animals) || !Number.isSafeInteger(state.nextAnimalId) || state.nextAnimalId < 1 ||
      state.stock.some(item => item.fish.length)) return false;
  const counts = new Map();
  function count(locationId, fish) {
    const group = new Map();
    for (const species of fish) group.set(species, (group.get(species) ?? 0) + 1);
    counts.set(locationId, group);
  }
  count(RESERVE_LOCATION, state.reserve);
  let total = state.reserve.length;
  for (const item of state.items) {
    if (item.id === RESERVE_LOCATION) return false;
    if (item.fish.length) count(item.id, item.fish);
    total += item.fish.length;
  }
  if (total !== state.animals.length) return false;
  const ids = new Set();
  return state.animals.every(animal => {
    if (!animal || typeof animal.id !== 'string' || ids.has(animal.id) ||
        !Number.isFinite(animal.lengthCm) || animal.lengthCm <= 0 ||
        !meter(animal.hunger) || !meter(animal.health) || !meter(animal.stress)) return false;
    const serial = /^fish-([1-9]\d*)$/.exec(animal.id);
    const group = counts.get(animal.locationId);
    const amount = group?.get(animal.species);
    if (!serial || Number(serial[1]) >= state.nextAnimalId || !amount) return false;
    ids.add(animal.id);
    group.set(animal.species, amount - 1);
    return true;
  });
}
