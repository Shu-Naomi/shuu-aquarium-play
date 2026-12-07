// A collection belongs to one saved aquarium. Keep historical observations
// per species, so moving or losing an individual cannot erase its entry.
const preJournalSpecies = new Set(['tang', 'clown', 'ray', 'shark', 'jelly', 'carp', 'tetra']);
const dayOf = state => Math.floor(state.minute / 1440);

export function initializeCollection(state, newAquarium = false) {
  if (state.collection) return;
  state.collection = { version: 1, mode: state.mode, legacy: !newAquarium, entries: {} };
  for (const animal of state.animals ?? []) recordArrival(state, animal, false);
}

function unknownHistory(state, species) {
  return state.collection.legacy && preJournalSpecies.has(species);
}

export function recordArrival(state, animal, dated) {
  const { entries } = state.collection;
  const entry = entries[animal.species] ??= {
    firstDay: dated && !unknownHistory(state, animal.species) ? dayOf(state) : null,
    totalAcquired: 0, minimumOnly: !dated || unknownHistory(state, animal.species),
    everKept: false, maxLengthCm: animal.lengthCm
  };
  entry.totalAcquired++;
  observeAnimal(state, animal);
}

export function observeAnimal(state, animal) {
  const entry = state.collection.entries[animal.species];
  if (animal.locationId !== 'reserve') entry.everKept = true;
  entry.maxLengthCm = Math.max(entry.maxLengthCm, animal.lengthCm);
}

export function validCollection(state, profiles) {
  if (!Object.hasOwn(state, 'collection')) return true;
  const journal = state.collection;
  if (!journal || journal.version !== 1 || journal.mode !== state.mode ||
      typeof journal.legacy !== 'boolean' || !journal.entries ||
      typeof journal.entries !== 'object' || Array.isArray(journal.entries)) return false;
  if (state.animals === undefined) return Object.keys(journal.entries).length === 0;
  if (!Array.isArray(state.animals)) return false;
  const held = new Map();
  for (const animal of state.animals) {
    if (!animal || !Object.hasOwn(journal.entries, animal.species)) return false;
    held.set(animal.species, (held.get(animal.species) ?? 0) + 1);
  }
  return Object.entries(journal.entries).every(([species, entry]) =>
    Object.hasOwn(profiles, species) && entry != null &&
    Number.isSafeInteger(entry.totalAcquired) && entry.totalAcquired >= Math.max(1, held.get(species) ?? 0) &&
    typeof entry.minimumOnly === 'boolean' && typeof entry.everKept === 'boolean' &&
    Number.isFinite(entry.maxLengthCm) && entry.maxLengthCm > 0 &&
    (entry.firstDay === null || (Number.isSafeInteger(entry.firstDay) && entry.firstDay >= 0 && entry.firstDay <= dayOf(state)))
  );
}

const percent = (count, total) => total ? Math.round(100 * count / total) : 0;

export function summarizeCollection(state, catalog) {
  const result = {total: 0, registered: 0, percent: 0, everKept: 0, exhibited: 0, species: {}, byWater: {}};
  for (const [id, info] of Object.entries(catalog)) {
    const entry = state.collection.entries[id];
    const registered = Boolean(entry);
    result.species[id] = {
      registered, everKept: entry?.everKept ?? false, firstDay: entry?.firstDay ?? null,
      totalAcquired: entry?.totalAcquired ?? 0, minimumOnly: entry?.minimumOnly ?? unknownHistory(state, id),
      held: 0, exhibited: 0, maxLengthCm: entry?.maxLengthCm ?? null
    };
    result.total++;
    result.registered += Number(registered);
    const group = result.byWater[info.water] ??= {total: 0, registered: 0, percent: 0};
    group.total++;
    group.registered += Number(registered);
  }
  for (const animal of state.animals) {
    const row = result.species[animal.species];
    if (!row) continue;
    observeAnimal(state, animal);
    row.held++;
    if (animal.locationId !== 'reserve') row.exhibited++;
    row.maxLengthCm = state.collection.entries[animal.species].maxLengthCm;
    row.everKept = state.collection.entries[animal.species].everKept;
  }
  for (const row of Object.values(result.species)) {
    result.everKept += Number(row.everKept);
    result.exhibited += Number(row.exhibited > 0);
  }
  for (const group of Object.values(result.byWater)) group.percent = percent(group.registered, group.total);
  result.percent = percent(result.registered, result.total);
  return result;
}
