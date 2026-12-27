import { staffSystemWarnings } from './staff-relations.js';
import { careSystemWarnings } from './care-alerts.js';
import { nextLoanPayment } from './operations.js';
import { isCreator } from './modes.js';
import { entranceTask } from './guide.js';

export function chooseLegacyAdvisor(state, enabled) {
  if (isCreator(state) || !state.advisor?.choicePending || typeof enabled !== 'boolean') return false;
  state.advisor = { joined: enabled, adviceEnabled: enabled, choicePending: false };
  return true;
}

export function setAdvisorAdvice(state, enabled) {
  if (isCreator(state) || !state.advisor?.joined || typeof enabled !== 'boolean') return false;
  state.advisor.adviceEnabled = enabled;
  return true;
}

const yen = value => Math.abs(value).toLocaleString('ja-JP') + '円';
const INSPECTION_NOTICE_MINUTES = 24 * 60;

// Active conditions have stable IDs so the interface can update an existing
// warning as amounts change. Only distinct completed inspections get their own ID.
export function systemWarnings(state) {
  if (state.setupStage === 'name') return [];
  if (isCreator(state)) return careSystemWarnings(state);
  const warnings = [];
  if (state.bankrupt) {
    warnings.push({ id: 'bankrupt', severity: 'critical', title: '月末の資金不足',
      message: '決算後の残高が不足して営業を終了したよ。「経営」で最後の決算を確認できるよ。' });
  } else if (state.cash <= 0) {
    warnings.push({ id: 'cash', severity: 'critical', title: '経営資金が不足',
      message: state.cash < 0 ? '現金残高が' + yen(state.cash) + 'のマイナスだよ。' : '現金残高が0円だよ。' });
  } else {
    const payment = nextLoanPayment(state).total;
    const accrued = (state.pendingUpkeep ?? 0) + (state.pendingPayroll ?? 0);
    if (accrued > 0 && state.cash < accrued + payment) {
      warnings.push({ id: 'fixed-payment', severity: 'warning', title: '翌月1日の支払資金に注意',
        message: '今日までの未払い維持費・給与と融資返済の合計' + yen(accrued + payment) + 'が現金残高を上回っているよ。' });
    } else if (state.cash < payment) {
      warnings.push({ id: 'repayment', severity: 'warning', title: '翌月1日の返済資金に注意',
        message: '今の現金残高は、翌月1日に必要な返済額' + yen(payment) + 'を下回っているよ。' });
    }
  }
  if (state.hasOpened !== false && state.profit < 0) {
    warnings.push({ id: 'deficit', severity: 'warning', title: '当月の収支が赤字',
      message: '今月は支出が売上を' + yen(state.profit) + '上回っているよ。' });
  } else if (state.monthlyReport?.profit < 0) {
    const report = state.monthlyReport;
    warnings.push({ id: 'report-' + report.year + '-' + report.month, severity: 'warning', title: '前月の決算が赤字',
      message: report.year + '年' + report.month + '月は' + yen(report.profit) + 'の赤字だったよ。' });
  }
  warnings.push(...careSystemWarnings(state), ...staffSystemWarnings(state));
  const event = state.lastEvent;
  if (event?.type === 'inspection' && state.minute >= event.minute && state.minute - event.minute < INSPECTION_NOTICE_MINUTES) {
    warnings.push({ id: 'inspection-' + event.minute, severity: 'warning', title: '設備の緊急点検', message: event.message });
  }
  return warnings;
}

function adviceFor(state, warning) {
  switch (warning?.id.split('-')[0]) {
    case 'bankrupt': return '最後の決算の売上・人件費・維持費を見比べると、経営の負担が大きかった項目を確認できるよ。';
    case 'cash': return 'まず「経営」で借入可能額と返済額を確認しよう。使う予定のないストック設備は売却して現金にできるよ。';
    case 'repayment': return '次の返済分を残せるよう、大きな設備の購入や繰上返済を待って、入場料収入を確かめよう。';
    case 'fixed': return '「経営」で翌月1日の支払見込を確認して、支払いに充てる現金を確保しよう。';
    case 'report':
    case 'deficit': return '「経営」で売上と維持費・給与を見比べよう。来館者が少ないときは受付から展示までの通路や入場料を確認してみて。';
    case 'water': return '水槽を選んで水質を確認しよう。展示を移す場合は「生体管理」で予備水槽を経由して、同じ水質タイプの水槽を選んでね。';
    case 'care': return '「生体管理」の要対応表示で原因を確認しよう。水槽と飼育員の作業場所をつなぐ通路も見てね。';
    case 'feed': return '「生体管理」の飼料欄で不足している種類を仕入れよう。自動発注には飼料代の現金が必要だよ。';
    case 'labor': return '「スタッフ」で申し出と勤務記録を見よう。人数・給与・勤務時間・休日を見直して、改善が続くか確かめてね。';
    case 'inspection': return '「経営」に点検費が記録されたよ。新しい設備を買う前に、次の点検に使える現金を残しておこう。';
  }
  if (state.setupStage === 'name') return '最初に館名を決めると、資本金1,000万円で建築を始められるよ。';
  if (state.setupStage === 'entrance') return 'まずは敷地の端に入口を置こう。矢印は館内に向けてね。';
  const task=entranceTask(state);
  if (task) return '「経営操作」の「'+task.label+'」から進めるよ。'+task.hint;
  if (!state.hasOpened) return '入口と受付がつながったよ。展示は開館してからでも増やせるよ。';
  return '「経営」の売上と支出を確認して、次に置く水槽の購入費と毎月の維持費を見積もってみよう。';
}

export function advisorConsultation(state, warnings = systemWarnings(state)) {
  return !isCreator(state) && state.advisor?.joined ? adviceFor(state, warnings[0]) : '';
}

export function proactiveAdvice(state, warnings = systemWarnings(state)) {
  return state.advisor?.adviceEnabled && warnings.length ? advisorConsultation(state, warnings) : '';
}
