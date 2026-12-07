import { initializeStaffPerson, nextStaffSerial } from './staff-people.js';
import { recordPayrollChange, salaryFor } from './staff-conditions.js';
import { isCreator } from './modes.js';
import { STAFF_SALARIES, monthlyPayroll } from './economy.js';

// All values are trial terms in game yen. A single outstanding balance shares one limit.
const LOAN_LIMIT = 5_000_000;
const INSTALMENT = 100_000;
const STAFF_NAMES = ['ユイ', 'レン', 'ハル', 'ソラ', 'ナギ', 'メイ', 'リオ', 'ケイ'];

export const debtOf = state => isCreator(state) ? 0 : state.debt ?? 0;

export function nextLoanPayment(state) {
  const debt = debtOf(state);
  const principal = Math.min(INSTALMENT, debt);
  const interest = Math.round(debt / 400); // Annual 3%, charged on the balance at month-end.
  return { principal, interest, total: principal + interest };
}

export function settleMonthlyLoan(state) {
  const payment = nextLoanPayment(state);
  if (payment.total) {
    state.debt -= payment.principal;
    state.cash -= payment.total;
    state.expenses += payment.interest;
    state.profit -= payment.interest;
  }
  return payment;
}

function canOperate(state) {
  return !state.bankrupt && state.setupStage === 'ready';
}

export function borrow(state, amount) {
  if (isCreator(state)) return '融資は経営モードで利用できるよ。';
  if (!canOperate(state)) return '営業の準備を確認してね。';
  if (!Number.isSafeInteger(amount) || amount < INSTALMENT || amount % INSTALMENT) return '借入は10万円単位だよ。';
  if (debtOf(state) + amount > LOAN_LIMIT) return '借入限度額を超えているよ。';
  state.debt = debtOf(state) + amount;
  state.cash += amount;
  return '';
}

export function repay(state, amount) {
  if (isCreator(state)) return '返済は経営モードで利用できるよ。';
  if (!canOperate(state)) return '営業の準備を確認してね。';
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > debtOf(state)) return '返済できる借入残高を確認してね。';
  if (state.cash < amount) return '繰上返済に必要な現金が足りないよ。';
  state.debt -= amount;
  state.cash -= amount;
  return '';
}

export function hireStaff(state, role) {
  if (!canOperate(state)) return '営業の準備を確認してね。';
  if (!Object.hasOwn(STAFF_SALARIES, role)) return '募集する職種を選んでね。';
  const staff = state.staff;
  const serial = nextStaffSerial(state);
  const name = STAFF_NAMES[(serial - 1) % STAFF_NAMES.length];
  const person = { id:'staff-'+serial, name, role, salary:isCreator(state)?0:STAFF_SALARIES[role] };
  if (!isCreator(state)) {
    initializeStaffPerson(state,person,true);
    recordPayrollChange(state,0,person.salary,person.contract);
  }
  staff.push(person);
  state.nextStaffId = serial + 1;
  return '';
}

export function releaseStaff(state, id, {confirmedCase=false} = {}) {
  if (!canOperate(state)) return '営業の準備を確認してね。';
  const at = state.staff.findIndex(person => String(person.id) === id);
  if (at < 0) return 'このスタッフは在籍していないよ。';
  const person=state.staff[at];
  if (!isCreator(state)) {
    if (!confirmedCase && (person.relation?.open || state.staffRelations?.legal?.affected?.includes(id))) return '職員の申し出を先に確認してね。';
    recordPayrollChange(state,salaryFor(person),0,person.contract);
  }
  state.staff.splice(at, 1);
  return '';
}

const money = n => '¥' + n.toLocaleString('ja-JP');
const escapeText = s => String(s).replace(/[&<>"']/g, ch =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
const row = (label, value) => '<div class="row"><span>' + label + '</span><strong>' + value + '</strong></div>';
function button(operation, value, label, disabled = false) {
  return '<button type="button" class="btn" data-operation="' + operation + '" data-value="' +
    escapeText(value) + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
}

export function staffControls(state) {
  const staff = state.staff;
  let body = row('在籍スタッフ', staff.length + ' 人') + row('月間予定給与', money(monthlyPayroll(state)));
  for (const person of staff) {
    body += '<button type="button" class="btn staff-entry" data-staff="'+escapeText(person.id)+'">'+
      '<canvas width="40" height="52" aria-hidden="true"></canvas>'+
      '<strong>'+escapeText(person.name)+'</strong><span>'+escapeText(person.role)+'</span></button>';
  }
  if (!isCreator(state)) return body + '<button type="button" class="btn" data-action="staff-recruit">応募者を募集・採用する</button>';
  body += '<div class="section-title">採用</div>';
  for (const [role, wage] of Object.entries(STAFF_SALARIES)) {
    body += '<div class="row"><span>' + role + '<br>月給 ' + money(isCreator(state) ? 0 : wage) + '</span>' +
      button('hire', role, role + 'を雇う', !canOperate(state)) + '</div>';
  }
  return body;
}

export function financeControls(state) {
  if (isCreator(state)) return '';
  const debt = debtOf(state);
  const payment = nextLoanPayment(state);
  const locked = !canOperate(state);
  let body = row('借入残高', money(debt)) +
    row('追加で借りられる額', money(LOAN_LIMIT - debt)) + row('翌月1日の返済額', money(payment.total));
  if (debt) body += row('うち利息', money(payment.interest));
  body += '<p class="note">試作金利は年3％。翌月1日に元本を最大10万円と、残高に応じた利息を支払う。</p>';
  for (const amount of [INSTALMENT, 10 * INSTALMENT]) {
    body += '<div class="actions">' + button('borrow', amount, money(amount) + ' 借りる', locked || debt + amount > LOAN_LIMIT) +
      button('repay', amount, money(amount) + ' 返す', locked || amount > debt || amount > state.cash) + '</div>';
  }
  return body;
}

export function handleOperation(state, element) {
  const { operation, value } = element.dataset;
  switch (operation) {
    case 'hire': if (!isCreator(state)) return '募集した応募者から採用してね。'; return hireStaff(state, value) || value + 'を雇用したよ。';
    case 'release': return releaseStaff(state, value) || '雇用を終了したよ。';
    case 'borrow': return borrow(state, Number(value)) || money(Number(value)) + 'を借り入れたよ。';
    case 'repay': return repay(state, Number(value)) || money(Number(value)) + 'を繰上返済したよ。';
    default: return '';
  }
}
