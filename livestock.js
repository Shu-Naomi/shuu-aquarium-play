import { SPECIES } from './model.js';
import { isCreator } from './modes.js';

// Trial supplier prices per individual in management mode.
export const SUPPLIER_OFFERS = Object.freeze({
  tetra: 1_200,
  carp: 12_000,
  clown: 6_000,
  tang: 18_000
});

const CREATOR_OFFERS = Object.freeze(Object.fromEntries(Object.keys(SPECIES).map(id => [id, 0])));
const NO_OFFERS = Object.freeze({});

export function livestockOffers(state) {
  if (isCreator(state)) return CREATOR_OFFERS;
  return state.mode === 'management' ? SUPPLIER_OFFERS : NO_OFFERS;
}

export function buyLivestock(state, species) {
  if (state.bankrupt) return '経営終了後は仕入れできないよ。';
  if (state.setupStage !== 'ready') return '入場ドアを設置してから生体を迎えられるよ。';
  const offers = livestockOffers(state);
  if (typeof species !== 'string' || !Object.hasOwn(offers, species)) {
    return isCreator(state) ? '追加できる生体を選んでね。' : 'この生体は業者が取り扱っていないよ。';
  }
  const price = offers[species];
  if (price > 0 && state.cash < price) return '仕入れに必要な資金が足りないよ。';
  state.reserve.push(species);
  state.cash -= price;
  state.expenses += price;
  state.profit -= price;
  return '';
}
