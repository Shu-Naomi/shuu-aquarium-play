// The cash register, staff menu and moving workers all use the same duty roster.
import { EQUIPMENT } from './economy.js';
import { PRODUCTS, commercialServicePoints } from './commerce.js';
import { staffStationReachable } from './staff-stations.js';
import { staffShiftPhase } from './staff-conditions.js';
import { refreshStaffPose } from './staff-work.js';

export function eligibleStaffFacility(person, item) {
  if (!person || !item) return false;
  if (person.role === '飼育員') return Boolean(EQUIPMENT[item.type]?.capacity);
  if (person.role === '受付係') return item.type === 'counter';
  return Boolean(PRODUCTS[item.type]?.role && PRODUCTS[item.type].role === person.role);
}

function available(state, item) {
  // Animals still need their keeper when a tank's filter has failed.
  if (item.durability <= 0 && !EQUIPMENT[item.type]?.capacity) return false;
  if (PRODUCTS[item.type] && (item.commerce?.enabled === false || !commercialServicePoints(state, item).length)) return false;
  return staffStationReachable(state, item);
}

// Staff may stay assigned to a temporarily closed or blocked venue. Their pin
// survives reopening; only reachable, operational posts appear in the duty map.
export function staffAssignments(state) {
  const assignments = new Map();
  const occupied = new Set();
  const staff = (state.staff ?? []).filter(person=>staffShiftPhase(state,person)==='working');
  for (const person of staff) {
    if (!person.assignmentId || occupied.has(person.assignmentId)) continue;
    const item = state.items.find(item => item.id === person.assignmentId);
    if (!eligibleStaffFacility(person, item)) continue;
    occupied.add(item.id);
    if (available(state, item)) assignments.set(person.id, item);
  }
  for (const person of staff) {
    if (person.assignmentId || person.role === '飼育員') continue;
    const item = state.items.find(item => !occupied.has(item.id) &&
      eligibleStaffFacility(person, item) && available(state, item));
    if (item) {
      occupied.add(item.id);
      assignments.set(person.id, item);
    }
  }
  return assignments;
}

export function staffAssignment(state, person) {
  return person ? staffAssignments(state).get(person.id) ?? null : null;
}

export function facilityStaff(state, item) {
  if (!item) return null;
  const assignments = staffAssignments(state);
  return state.staff.find(person => assignments.get(person.id) === item) ?? null;
}

export function setStaffAssignment(state, staffId, itemId) {
  if (state.bankrupt || state.setupStage !== 'ready') return '営業の準備を確認してね。';
  const person = state.staff.find(member => member.id === staffId);
  if (!person) return 'この職員は在籍していないよ。';
  if (itemId != null && itemId !== '') {
    const item = state.items.find(item => item.id === itemId);
    if (!eligibleStaffFacility(person, item)) return 'この職種に合う館内の施設を選んでね。';
    if (state.staff.some(other => other !== person && other.assignmentId === itemId)) {
      return 'この施設には別の職員が指定されているよ。';
    }
    if (person.assignmentId === itemId) return '';
    person.assignmentId = itemId;
  } else {
    if (!person.assignmentId) return '';
    delete person.assignmentId;
  }
  delete person.workCue;
  return '';
}

export function cueStaff(state, item, action) {
  const person = facilityStaff(state, item);
  if (!person) return;
  person.workCue = { facilityId: item.id, action, minute: state.minute };
  refreshStaffPose(state, person);
}

// Legacy files did not need unique staff IDs for rendering. Keep every hire
// and salary; only repair ambiguous IDs and invalid optional visual metadata.
export function restoreRosterSettings(state) {
  const existing = new Set(state.staff.map(person => person.id));
  const seen = new Set(), claimed = new Set();
  const installed = new Map(state.items.map(item => [item.id, item]));
  let next = Number.isSafeInteger(state.nextStaffId) && state.nextStaffId > 0 &&
    state.nextStaffId < Number.MAX_SAFE_INTEGER - state.staff.length - 1 ? state.nextStaffId : 1;
  for (const person of state.staff) {
    if (!person.id || seen.has(person.id)) {
      while (existing.has('staff-' + next)) next++;
      person.id = 'staff-' + next++;
      existing.add(person.id);
      state.nextStaffId = next;
    }
    seen.add(person.id);
    const item = installed.get(person.assignmentId);
    if (eligibleStaffFacility(person, item) && !claimed.has(item.id)) claimed.add(item.id);
    else delete person.assignmentId;
    const cue = person.workCue;
    if (!cue || !eligibleStaffFacility(person, installed.get(cue.facilityId)) ||
      !['ticket', 'register', 'serve', 'restock'].includes(cue.action) ||
      !Number.isSafeInteger(cue.minute) || cue.minute < 0 || cue.minute > state.minute) delete person.workCue;
  }
}
