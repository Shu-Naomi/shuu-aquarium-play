import { CATALOG, commitBuild } from './model.js';

// New purchases replace the item list and advance the balance, ID and layout
// revision. Existing equipment, visitors, stock and reserves stay read-only
// while the proposed purchases are checked against one another.
function planPurchases(state, drafts) {
  if (!Array.isArray(drafts) || drafts.length === 0) {
    return { error: '置きたいマスをタップしてね。' };
  }
  const plan = { ...state };
  for (const draft of drafts) {
    if (draft?.kind !== 'new' || !CATALOG[draft.type]?.repeatable) {
      return { error: '連続して建築できる設備を選んでね。' };
    }
    const error = commitBuild(plan, draft);
    if (error) return { error };
  }
  return { plan };
}

export function validateBatch(state, drafts) {
  return planPurchases(state, drafts).error || '';
}

export function commitBatch(state, drafts) {
  const { plan, error } = planPurchases(state, drafts);
  if (error) return error;
  state.items = plan.items;
  state.cash = plan.cash;
  state.nextId = plan.nextId;
  state.layoutVersion++;
  return '';
}
