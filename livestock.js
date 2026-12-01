// Trial supplier prices per individual, in yen. Only listed species can be ordered.
export const SUPPLIER_OFFERS = Object.freeze({
  tetra: 1_200,
  carp: 12_000,
  clown: 6_000,
  tang: 18_000
});

export function buyLivestock(state, species) {
  if (state.bankrupt) return '経営終了後は仕入れできないよ。';
  if (state.setupStage !== 'ready') return '入場ドアを設置してから仕入れできるよ。';
  if (!Object.hasOwn(SUPPLIER_OFFERS, species)) return 'この生体は業者が取り扱っていないよ。';
  const price = SUPPLIER_OFFERS[species];
  if (state.cash < price) return '仕入れに必要な資金が足りないよ。';
  state.reserve.push(species);
  state.cash -= price;
  state.expenses += price;
  state.profit -= price;
  return '';
}
