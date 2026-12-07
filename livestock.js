import { addReserveAnimals } from './animal-records.js';
import { PLANNED_SPECIES, SPECIES } from './species-catalog.js';
import { isCreator } from './modes.js';

// Trial supplier prices per individual in management mode.
export const SUPPLIER_OFFERS = Object.freeze(Object.fromEntries(
  Object.values(SPECIES).filter(row => row.price !== null).map(row => [row.id, row.price])
));

const CREATOR_OFFERS = Object.freeze(Object.fromEntries(Object.keys(SPECIES).map(id => [id, 0])));
const NO_OFFERS = Object.freeze({});

export function livestockOffers(state) {
  if (isCreator(state)) return CREATOR_OFFERS;
  return state.mode === 'management' ? SUPPLIER_OFFERS : NO_OFFERS;
}

export const MAX_ORDER = 999;

export function buyLivestock(state, species, quantity = 1) {
  if (state.bankrupt) return '経営終了後は仕入れできないよ。';
  if (state.setupStage !== 'ready') return '入場ドアを設置してから生体を迎えられるよ。';
  const offers = livestockOffers(state);
  if (typeof species !== 'string' || !Object.hasOwn(offers, species)) {
    if (typeof species === 'string') {
      if (Object.hasOwn(PLANNED_SPECIES, species)) return PLANNED_SPECIES[species].requirements + '。';
      if (Object.hasOwn(SPECIES, species) && SPECIES[species].price === null) return SPECIES[species].requirements + '。';
    }
    return isCreator(state) ? '追加できる生体を選んでね。' : 'この生体は業者が取り扱っていないよ。';
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_ORDER) return `数量は1〜${MAX_ORDER}匹で選んでね。`;
  const price = offers[species] * quantity;
  if (price > 0 && state.cash < price) return '仕入れに必要な資金が足りないよ。';
  addReserveAnimals(state, species, quantity);
  state.cash -= price;
  state.expenses += price;
  state.profit -= price;
  return '';
}
