// The management journal reads the same people and employment cases as the simulation.
import { monthlyPayroll } from './economy.js';
import { releaseStaff } from './operations.js';
import { eligibleStaffFacility, setStaffAssignment, staffAssignment } from './staff-assignments.js';
import { staffSprite } from './staff-art.js';
import { openRecruitment, hireApplicant, finishRecruitment, ROLES, SKILL_LABELS, ROLE_SKILL, staffAge, tenureText, experiencedApplicantRate } from './staff-people.js';
import { setStaffConditions, staffConditionSnapshot, STAFF_TERMS } from './staff-conditions.js';
import { workplaceSnapshot, respondStaffCase } from './staff-relations.js';
import { dateParts } from './simulation.js';

const mainTabs={summary:'総合',roster:'職員一覧',recruit:'募集・採用',terms:'給与・待遇',workplace:'職場評価'};
const personTabs={profile:'プロフィール',skills:'能力',terms:'勤務条件',health:'健康・意欲'};
const states={fatigue:'疲労',stress:'ストレス',salarySatisfaction:'給与満足度',workplaceSatisfaction:'職場満足度',
  assignmentSatisfaction:'配属満足度',retention:'定着意欲',retirementRisk:'退職リスク'};
const actions={idle:'待機中',walk:'移動中',ticket:'発券',register:'会計',restock:'補充',cook:'調理',serve:'提供',
  feed:'給餌',test:'水質検査',observe:'健康確認',change:'水換え'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const number=value=>Math.round(value??0).toLocaleString('ja-JP');
const money=value=>'¥'+number(value);
const dateText=minute=>{const d=dateParts(minute);return d.year+'年'+d.month+'月'+d.day+'日';};
const option=(value,text,selected=false)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(text)+'</option>';
const button=(action,label,value='',kind='')=>'<button type="button" class="pr-btn '+kind+'" data-pact="'+action+'" data-pval="'+esc(value)+'">'+esc(label)+'</button>';
const field=(caption,body)=>'<label class="pr-field"><span>'+esc(caption)+'</span>'+body+'</label>';
const section=(heading,body)=>'<section class="pr-card">'+(heading?'<h3>'+heading+'</h3>':'')+body+'</section>';
const text=(key)=>'<output data-ptext="'+esc(key)+'"></output>';
const line=(label,value)=>'<div class="pr-line"><span>'+esc(label)+'</span><b>'+value+'</b></div>';
const metric=(label,key)=>'<div class="pr-metric"><span>'+esc(label)+'</span>'+text(key)+'</div>';
const meter=(key,label)=>'<div class="pr-meter"><div><span>'+esc(label)+'</span>'+text(key)+(key.startsWith('skill-')?'<em>'+text(key+'-gain')+'</em>':'')+'</div><meter min="0" max="100" data-pmeter="'+esc(key)+'" aria-label="'+esc(label)+'"></meter></div>';
const portrait=(person)=>'<canvas class="pr-face" width="40" height="52" data-pface="'+esc(person.id)+'" aria-hidden="true"></canvas>';
const pageSize=3;
const primary=p=>ROLE_SKILL[p.profile.preferredRole];
const focusedPerson=(s,u)=>s.staff.find(p=>p.id===u.employee)||s.staff[0];
const formatTime=h=>String(h).padStart(2,'0')+':00';
const minutes=n=>number(Math.floor(n/60))+'時間 '+number(n%60)+'分';
const small=message=>'<p class="pr-note">'+esc(message)+'</p>';
const choose=(key,options,label)=>'<select data-psel="'+key+'" aria-label="'+esc(label)+'">'+options+'</select>';
const nowDoing=(p,c)=>c.phaseLabel+(p.work?.action && p.work.action!=='idle' && ['work','working','duty'].includes(c.phase)?' · '+(actions[p.work.action]??'勤務中'):'');
export function personnelSelection(){
  return {tab:'summary',personTab:'profile',employee:null,candidate:null,rosterPage:0,recruitPage:0,recruitRole:'all',
    compare:'primary',hiringInfo:'profile',termsGroup:'pay',caseId:null,caseOption:null,confirm:'',workplacePart:'rating'};
}
function selectedPerson(s,u,p){
  return choose('employee',s.staff.map(x=>option(x.id,x.name+'　'+x.role,x===p)).join(''),'待遇を確認する職員');
}
function navigation(tabs,active){
  return Object.entries(tabs).map(([key,label])=>'<button type="button" class="pr-tab" data-pact="tab" data-pval="'+key
    +'" role="tab" id="personnel-tab-'+key+'" aria-controls="personnel-body" aria-selected="'+(key===active)+'" tabindex="'+(key===active?'0':'-1')+'">'+label+'</button>').join('');
}
function pager(kind,page,total){
  const count=Math.ceil(total/pageSize);
  if(count<=1)return '';
  return '<div class="pr-pager">'+(page>0?button('page','前の3人',kind+'-prev'):'')+'<span>'+(page+1)+' / '+count+'</span>'
    +(page+1<count?button('page','次の3人',kind+'-next'):'')+'</div>';
}
function overview(s,w){
  const issues=w.cases.length;
  return section('在籍と給与','<div class="pr-metrics">'+metric('在籍職員','count')+metric('勤務中','onDuty')+metric('月間予定給与','wages')+metric('計上済みの未払給与','accrued')+'</div>')
    +section('職場の様子','<div class="pr-score">'+text('grade')+'<small>'+text('score')+'</small></div>'+line('評価に使った日数',text('days'))
      +'<div class="pr-actions">'+button('go','応募者を募集','recruit','primary')+button('go',issues?'面談 '+issues+'件':'職場評価を見る',issues?'cases':'workplace')+'</div>');
}
function identity(p){
  return '<div class="pr-identity">'+portrait(p)+'<div><strong>'+esc(p.name)+'</strong><span>'+esc(p.role)+' · '+esc(p.profile.personality)+'</span></div></div>';
}
function roster(s,u,p){
  if(!p)return section('職員一覧',small('まだ職員がいないよ。')+button('go','応募者を募集','recruit','primary'));
  const page=Math.min(u.rosterPage,Math.ceil(s.staff.length/pageSize)-1);
  const list=s.staff.slice(page*pageSize,(page+1)*pageSize).map(x=>'<button type="button" class="pr-person" data-pact="pick" data-pval="'+esc(x.id)
     +'" aria-pressed="'+(x.id===p.id)+'">'+portrait(x)+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(x.role)+'</small></span>'+text('phase-'+x.id)+'</button>').join('');
  return section('職員一覧 <small>'+s.staff.length+'人</small>','<div class="pr-people">'+list+'</div>'+pager('roster',page,s.staff.length))
    +section(esc(p.name),line('月給',text('salary'))+line('勤続',text('tenure'))+line('定着意欲',text('retention'))+line('担当施設',text('facility'))
      +'<div class="pr-actions">'+button('person','職員詳細',p.id,'primary')+button('go','待遇を見る','terms')+'</div>');
}
function recruitment(s,u){
  const b=s.recruitment?.active;
  if(!b)return section('応募者を募集',field('募集する職種',choose('recruitRole',option('all','全職種',u.recruitRole==='all')+ROLES.map(r=>option(r,r,r===u.recruitRole)).join(''),'募集する職種'))
    +small('1回の募集で1〜5人が応募するよ。希望月給と得意な仕事を見比べて採用できる。')
    +button('start','この条件で募集','','primary'))
    +section('採用後の人件費',line('在籍職員',text('count'))+line('月間予定給与',text('wages'))+line('即戦力の応募率',number(100*experiencedApplicantRate(s))+'％')+small('応募者の希望月給が採用時の月給になるよ。'));
  const all=b.applicants,p=all.find(x=>x.id===u.candidate)||all[0];
  if(!p)return section('募集を終了する',button('finish','募集を終了',b.id));
  const page=Math.min(u.recruitPage,Math.max(0,Math.ceil(all.length/pageSize)-1));
  const index=u.compare;
  const compareName=index==='primary'?'希望職種の能力':SKILL_LABELS[index];
  const rows=all.slice(page*pageSize,(page+1)*pageSize).map(c=>'<tr class="'+(c.id===p.id?'pr-chosen':'')+'"><th scope="row">'+button('candidate',c.name,c.id)+'</th><td>'+esc(c.role)+'</td><td>'+number(c.profile.skills[index==='primary'?primary(c):index])+'</td><td>'+money(c.profile.desiredSalary)+'</td></tr>').join('');
  const compare=choose('compare',option('primary','希望職種の能力',index==='primary')+Object.entries(SKILL_LABELS).map(([k,l])=>option(k,l,k===index)).join(''),'比較する能力');
  const profiles=u.confirm==='hired'?small('続けて検討する応募者を左の一覧で選んでね。'):u.hiringInfo==='skills' ? '<div class="pr-skills pr-candidate-skills">'+Object.entries(SKILL_LABELS).map(([k,l])=>line(l,number(p.profile.skills[k]))).join('')+'</div>'
    : identity(p)+'<div class="pr-mini">'+line('年齢',staffAge(s,p)+'歳')+line('経験値',number(p.profile.experience))+line('保有資格',esc(p.profile.qualifications.join('・')||'なし'))+'</div>';
  const confirm=u.confirm==='finish' ? '<div class="pr-confirm"><b>残りの応募者を見送る？</b>'+button('cancel','戻る')+button('finish','募集を終了',b.id)+'</div>':'';
  return section('','<div class="pr-card-top"><h3>応募者比較 <small>'+all.length+'人</small></h3>'+compare+'</div><table class="pr-compare" aria-label="'+esc(compareName)+'で比較"><thead><tr><th>名前</th><th>希望職</th><th>能力</th><th>希望月給</th></tr></thead><tbody>'+rows+'</tbody></table>'+pager('recruit',page,all.length))
    +section('', '<div class="pr-card-top"><h3>'+esc(u.hiringInfo==='skills'?p.name:'応募者の記録')+'</h3>'+button('candidateInfo',u.hiringInfo==='skills'?'基本情報':'全能力')+'</div>'
      +profiles+ (confirm||'<div class="pr-actions">'+(u.confirm==='hired'?'':button('hire','採用する',p.id,'primary'))+button('askFinish','募集終了')+'</div>'));
}
function profile(s,p){
  return section('職員プロフィール',identity(p)+line('年齢',text('age'))+line('勤続',text('tenure')))
    +section('雇用と配属',line('希望職種',esc(p.profile.preferredRole))+line('担当施設',text('facility'))+line('保有資格',esc(p.profile.qualifications.join('・')||'なし'))
      +line('現在の仕事',text('phase'))+line('月給',text('salary')));
}
function skills(p){
  const keys=Object.keys(SKILL_LABELS);
  return section('業務能力','<div class="pr-skills">'+keys.filter(k=>!['stamina','resilience'].includes(k)).map(k=>meter('skill-'+k,SKILL_LABELS[k])).join('')+'</div>')
    +section('経験と適性','<div class="pr-score">'+text('xp')+'<small>経験値</small></div>'+meter('skill-stamina',SKILL_LABELS.stamina)+meter('skill-resilience',SKILL_LABELS.resilience)+line('希望職種',esc(p.profile.preferredRole)));
}
function health(){
  return section('体調と意欲','<div class="pr-skills">'+['fatigue','stress','retention','retirementRisk'].map(k=>meter(k,states[k])).join('')+'</div>'+line('勤務状態',text('phase')))
    +section('待遇への満足度',['salarySatisfaction','workplaceSatisfaction','assignmentSatisfaction'].map(k=>meter(k,states[k])).join('')+line('勤務実績',text('workTime'))+line('うち人手不足の勤務',text('overloadTime')));
}
function facilityOptions(s,p,role,label,current){
  const sites=s.items.filter(item=>eligibleStaffFacility({role},item));
  return option('','自動配置',!current)+sites.map(item=>{
    const owner=s.staff.find(x=>x!==p && x.assignmentId===item.id);
    return '<option value="'+esc(item.id)+'"'+(item.id===current?' selected':'')+(owner?' disabled':'')+'>'+esc(label(item)+(owner?' · '+owner.name+'が担当':''))+'</option>';
  }).join('');
}
function terms(s,u,p,individual,api){
  if(!p)return section('給与・待遇',small('職員を採用すると、一人ずつ勤務条件を設定できるよ。')+button('go','応募者を募集','recruit','primary'));
  const c=staffConditionSnapshot(s,p),m=u.termsGroup;
  const stepSelect=(name,a,b,format,selected)=>'<select name="'+name+'">'+Array.from({length:b-a+1},(_,i)=>option(a+i,format(a+i),selected===a+i)).join('')+'</select>';
  const pay=field('月給（円）','<input type="number" name="salary" min="'+Math.min(c.salary,STAFF_TERMS.minSalary)+'" max="'+Math.max(c.salary,STAFF_TERMS.maxSalary)+'" value="'+esc(c.salary)+'" step="1" required inputmode="numeric">')
    +field('始業',stepSelect('startHour',STAFF_TERMS.minStart,STAFF_TERMS.maxStart,formatTime,c.startHour))+field('勤務時間',stepSelect('hours',STAFF_TERMS.minHours,STAFF_TERMS.maxHours,v=>v+'時間',c.hours))
    +field('週の休日',stepSelect('daysOff',0,STAFF_TERMS.maxDaysOff,v=>v+'日',c.daysOff));
  const post=field('担当職種','<select name="role">'+ROLES.map(r=>option(r,r,p.role===r)).join('')+'</select>')
    +field('担当施設','<select name="assignment">'+facilityOptions(s,p,p.role,api.facility,p.assignmentId)+'</select>');
  const contract=m==='pay'?pay:post;
  const form='<form class="pr-terms-form" data-pform="'+m+'" data-id="'+esc(p.id)+'"><div class="pr-inputs">'+contract+'</div>'
    +'<div class="pr-actions"><button type="submit" class="pr-btn primary">'+(m==='pay'?'待遇を反映':'配属を反映')+'</button></div></form>';
  const terminate=u.confirm==='release'?'<div class="pr-confirm"><b>'+esc(p.name)+'の雇用を終了する？</b>'+button('cancel','戻る')+button('release','終了する',p.id)+'</div>':button('askRelease','雇用を終了',p.id);
  return section('',(individual?'<h3>現在の条件</h3>':'<div class="pr-card-top"><h3>職員</h3>'+selectedPerson(s,u,p)+'</div>')+line('月給',text('salary'))+line('勤務',text('schedule'))+line('休日',text('rest'))+line('休憩',text('break'))+line('担当施設',text('facility'))
    +(individual?'<div class="pr-actions">'+terminate+'</div>':''))
    +section('', '<div class="pr-card-top"><h3>条件を変更</h3>'+choose('termsGroup',option('pay','給与・勤務',m==='pay')+option('post','職種・施設',m==='post'),'変更する条件')+'</div>'+form);
}
function workplace(s,u,w){
  const part=u.workplacePart;
  const switcher=choose('workplacePart',option('rating','評価・推移',part==='rating')+option('cases','面談・対応 ('+w.cases.length+')',part==='cases')
    +option('history','対応履歴',part==='history'),'職場評価の項目');
  const head='<div class="pr-card-top"><h3>職場環境</h3>'+switcher+'</div>';
  if(part==='rating'){
    const bars=w.history.slice(-14);
    const recent=bars.at(-1),prev=bars.at(-2);
    const change=recent&&prev?recent.score-prev.score:null;
    const caption=recent?'直近の日次評価 '+recent.score+'点'+(change===null?'':'（前回比 '+(change>0?'+':'')+change+'）'):'';
    const trend=bars.length?'<div class="pr-history" role="img" aria-label="'+esc(caption)+'">'+bars.map(h=>'<i title="'+esc(dateText(h.day*1440)+' '+h.score+'点')+'" style="height:'+Math.max(2,h.score)+'%"></i>').join('')+'</div><small class="pr-trend-caption">'+esc(caption)+'</small>':'';
    return section('',head+'<div class="pr-score">'+text('grade')+'<small>'+text('score')+'</small></div>'+line('継続記録',text('days'))+trend+(w.note?small(w.note):'')+
      (w.legal?small(w.legal.label+'　'+w.legal.description):'')+button('go','面談 '+w.cases.length+'件','cases'))
      +section('評価の内訳',w.factors.some(x=>Number.isFinite(x.value))?'<div class="pr-skills">'+w.factors.map((x,i)=>meter('factor-'+i,x.label)).join('')+'</div>':small('営業日の記録を集計すると、内訳が表示されるよ。'));
  }
  if(part==='history')return section('',head+(w.events.length?'<ol class="pr-events">'+w.events.slice(-12).reverse().map(e=>'<li><time>'+dateText(e.day*1440)+'</time> '+esc(e.text)+'</li>').join('')+'</ol>':small('まだ面談や対応の記録はないよ。')));
  const c=w.cases.find(x=>x.id===u.caseId)||w.cases[0];
  if(!c)return section('',head+small('現在、対応を待っている申し出はないよ。')+(w.note?small(w.note):'')+(w.legal?small(w.legal.label+'　'+w.legal.description):''));
  const offers=c.options??[],choice=offers.find(o=>o.key===u.caseOption)||offers[0];
  return section('',head+choose('caseId',w.cases.map(x=>option(x.id,x.name+'　'+(x.kind==='request'?'改善要求':'退職申し出'),x===c)).join(''),'面談を選ぶ')
    +'<h4>'+esc(c.reason)+'</h4>'+small(c.description)+button('subject','本人の待遇を見る',c.personId)+line('対応期限',c.deadline==null?'未定':dateText(c.deadline*1440)))
    +section('対応を選ぶ', choice?choose('caseOption',offers.map(o=>option(o.key,o.label,o===choice)).join(''),'提案の内容')+small(choice.detail)+(u.confirm==='case-'+c.id+'-'+choice.key?'<div class="pr-confirm"><b>'+esc(c.name)+'にこの対応を確定する？</b>'+button('cancel','戻る')+button('respond','確定する',c.id,'primary')+'</div>':button('respond',choice.label,c.id,'primary')):'');
}

function liveValues(s,p,w,u,active,api){
  const members=s.staff, values={count:number(members.length)+'人',wages:money(monthlyPayroll(s)),accrued:money(s.pendingPayroll),
    days:number(w.days)+'日',score:w.score==null?'':number(w.score)+' / 100',grade:w.grade};
  let duty=0;
  const visible=active==='summary'?members:active==='roster'?members.slice(u.rosterPage*pageSize,(u.rosterPage+1)*pageSize):[];
  for(const member of visible){
    const c=staffConditionSnapshot(s,member);
    if(c.phase==='working')duty++;
    values['phase-'+member.id]=c.phaseLabel;
  }
  values.onDuty=number(duty)+'人';
  w.factors.forEach((factor,i)=>{values['factor-'+i]=factor.value;});
  if(p&&['roster','profile','terms','skills','health'].includes(active)){
    const c=staffConditionSnapshot(s,p);
    const assigned=['roster','profile','terms'].includes(active) && (s.items.find(x=>x.id===(p.assignmentId||p.work?.facilityId))||staffAssignment(s,p));
    Object.assign(values,{salary:money(c.salary),facility:assigned?api.facility(assigned):'自動配置 · 担当待ち',
      tenure:tenureText(s,p),age:staffAge(s,p)+'歳',phase:nowDoing(p,c),xp:number(p.profile.experience),
      workTime:minutes(c.workedMinutes),overloadTime:minutes(c.overloadMinutes),schedule:formatTime(c.startHour)+'–'+formatTime(c.endHour)+' ／ 週休'+c.daysOff+'日'});
    for(const key of Object.keys(states))values[key]=c[key];
    for(const key of Object.keys(SKILL_LABELS)){
      const v=p.profile.skills[key];
      values['skill-'+key]=v;
      const gain=v-(p.profile.startSkills?.[key]??v);
      if(gain>0)values['skill-'+key+'-gain']=' +'+number(gain);
    }
    values.rest=c.holidayLabel||'休日なし';
    values.break=c.breakStart==null?'なし':formatTime(Math.floor(c.breakStart/60)).slice(0,3)+String(c.breakStart%60).padStart(2,'0')+'〜'
      +formatTime(Math.floor(c.breakEnd/60)).slice(0,3)+String(c.breakEnd%60).padStart(2,'0');
  }
  return values;
}

// Rebuild editable controls only on an explicit navigation action or a change to the entities shown.
export function mountPersonnel(host,s,u,api){
  const abort=new AbortController(), opts={signal:abort.signal};
  let structure='',lastMinute=-1,tabKey='',individual=false,bindings=[],meters=[];
  function tab(){return individual?u.personTab:u.tab;}
  function datasetAttribute(node){
    return [node?.tagName,node?.type,node?.name,node?.dataset.action,node?.dataset.pact,node?.dataset.psel].join('/');
  }
  function render(force=false){
    const directId=api.personId();
    individual=directId!==null;
    if(individual)u.employee=directId;
    u.rosterPage=Math.max(0,Math.min(u.rosterPage,Math.ceil(s.staff.length/pageSize)-1));
    u.recruitPage=Math.max(0,Math.min(u.recruitPage,Math.ceil((s.recruitment?.active?.applicants.length||0)/pageSize)-1));
    const person=focusedPerson(s,u),w=workplaceSnapshot(s);
    if(individual&&person?.id!==directId){api.departed();return;}
    const b=s.recruitment?.active,active=tab(), tabs=individual?personTabs:mainTabs;
    const mark=JSON.stringify([individual,directId,active,u.employee,b?.id,b?.applicants.map(p=>p.id),s.staff.map(p=>p.id),
      active==='workplace'?[w.cases.map(c=>[c.id,c.kind]),w.legal?.label,w.history.at(-1)?.day,w.events.length,w.events.at(-1)?.text]:null,
      active==='summary'?w.cases.length:0]);
    const heading=individual?person.name:'職員管理';
    if(force||mark!==structure){
      structure=mark;
      const previousActive=document.activeElement,scroll=[...host.querySelectorAll('.pr-card')].map(card=>card.scrollTop);
      const focus=host.contains(previousActive)?{key:datasetAttribute(previousActive),val:previousActive.dataset?.pval}:null;
      let form=null;
      if(!force&&active==='terms'){
        const old=host.querySelector('form[data-pform]');
        if(old?.dataset.id===person?.id)form=new FormData(old);
      }
      let content;
      if(individual&&active==='profile')content=profile(s,person);
      else if(individual&&active==='skills')content=skills(person);
      else if(individual&&active==='health')content=health();
      else if(active==='roster')content=roster(s,u,person);
      else if(active==='recruit')content=recruitment(s,u);
      else if(active==='terms')content=terms(s,u,person,individual,api);
      else if(active==='workplace')content=workplace(s,u,w);
      else content=overview(s,w);
      host.innerHTML='<header class="pr-header"><div><i class="sprite icon-staff" aria-hidden="true"></i><h2>'+esc(heading)+'</h2></div>'
        +'<time data-ptext="date"></time><button type="button" class="pr-close" data-action="close" aria-label="'+(individual?'職員詳細を閉じる':'職員管理を閉じる')+'">×</button></header>'
        +'<nav class="pr-tabs" role="tablist" aria-label="職員情報">'+navigation(tabs,active)+'</nav>'
        +'<div id="personnel-body" class="pr-body" role="tabpanel" aria-labelledby="personnel-tab-'+active+'">'+content+'</div>';
      const all=[...s.staff,...(b?.applicants??[])];
      for(const canvas of host.querySelectorAll('[data-pface]')){
        const member=all.find(p=>p.id===canvas.dataset.pface);
        if(member)canvas.getContext('2d').drawImage(staffSprite(member,'idle',0,'front'),0,0,40,52);
      }
      bindings=[...host.querySelectorAll('[data-ptext]')];meters=[...host.querySelectorAll('[data-pmeter]')];
      if(form){const el=host.querySelector('form[data-pform]');for(const [key,value] of form){
        if(el?.elements[key])el.elements[key].value=value;
      }}
      if(tabKey===active){
        [...host.querySelectorAll('.pr-card')].forEach((card,i)=>{card.scrollTop=scroll[i]||0;});
      }
      if(focus){
        const el=[...host.querySelectorAll('button,select,input')].find(x=>datasetAttribute(x)===focus.key&&x.dataset.pval===focus.val);
        el?.focus({preventScroll:true});
      }
      tabKey=active;
    }
    const values=liveValues(s,person,w,u,active,api);
    values.date=dateText(s.minute);
    for(const el of bindings){
      const key=el.dataset.ptext,raw=values[key];
      const v=(typeof raw==='number'?number(raw):raw)??'';
      if(el.textContent!==v)el.textContent=v;
    }
    for(const el of meters)el.value=Number(values[el.dataset.pmeter])||0;
    lastMinute=s.minute;
  }
  function go(key){
    u.tab=key==='cases'?'workplace':key;
    if(key==='cases')u.workplacePart='cases';
    u.confirm='';render(true);
  }
  function commit(result,notice){
    if(result){api.notice(result);return false;}
    u.confirm='';api.changed(notice);render(true);return true;
  }
  host.addEventListener('click',e=>{
    const btn=e.target.closest('button[data-pact]');if(!btn||!host.contains(btn))return;
    const a=btn.dataset.pact,value=btn.dataset.pval;
    const p=focusedPerson(s,u);
    if(a==='tab'){
      if(tab()===value)return;
      if(individual)u.personTab=value;else u.tab=value;
      u.confirm='';render(true);
      host.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});return;
    }
    if(a==='go'){go(value);return;}
    if(a==='person'){api.openPerson(value);return;}
    if(a==='subject'){u.employee=value;u.termsGroup='pay';go('terms');return;}
    if(a==='pick'){u.employee=value;u.confirm='';render(true);return;}
    if(a==='candidate'){u.candidate=value;u.confirm='';render(true);return;}
    if(a==='candidateInfo'){u.hiringInfo=u.hiringInfo==='skills'?'profile':'skills';u.confirm='';render(true);return;}
    if(a==='page'){
      const step=value.endsWith('next')?1:-1;
      if(value.startsWith('recruit')){
        u.recruitPage+=step;u.candidate=s.recruitment.active?.applicants[u.recruitPage*pageSize]?.id;
      }else{u.rosterPage+=step;u.employee=s.staff[u.rosterPage*pageSize]?.id;}
      u.confirm='';render(true);return;
    }
    if(a==='start'){
      const err=openRecruitment(s,u.recruitRole);
      if(!err){u.candidate=null;u.recruitPage=0;u.hiringInfo='profile';}
      commit(err,'応募者が届いたよ');return;
    }
    if(a==='hire'){
      const batch=s.recruitment?.active,app=batch?.applicants.find(x=>x.id===value);
      if(!app){render(true);return;}
      const err=hireApplicant(s,value);
      if(err){api.notice(err);return;}
      u.candidate=null;u.recruitPage=0;u.confirm=s.recruitment.active?'hired':'';
      api.changed(app.name+'を採用したよ');render(true);return;
    }
    if(a==='askFinish'||a==='askRelease'){u.confirm=a==='askFinish'?'finish':'release';render(true);return;}
    if(a==='cancel'){u.confirm='';render(true);return;}
    if(a==='finish'&&u.confirm==='finish'){commit(finishRecruitment(s,value),'募集を終了したよ');return;}
    if(a==='release'&&u.confirm==='release'&&p?.id===value){commit(releaseStaff(s,value),p.name+'の雇用を終了したよ');return;}
    if(a==='respond'){
      const w=workplaceSnapshot(s),c=w.cases.find(x=>x.id===value);
      if(!c){render(true);return;}
      const key=u.caseOption&&c.options.some(o=>o.key===u.caseOption)?u.caseOption:c.options[0]?.key;
      if(!key)return;
      if(c.kind==='resignation'&&u.confirm!=='case-'+c.id+'-'+key){
        u.caseId=c.id;u.caseOption=key;u.confirm='case-'+c.id+'-'+key;render(true);return;
      }
      const err=respondStaffCase(s,c.id,key);
      if(!err){u.caseOption=null;u.caseId=null;}
      commit(err,workplaceSnapshot(s).events.at(-1)?.text||'対応を記録したよ');
    }
  },opts);
  host.addEventListener('change',e=>{
    const el=e.target;
    if(el.name==='role'){
      const p=focusedPerson(s,u),site=el.form.elements.assignment;
      site.innerHTML=facilityOptions(s,p,el.value,api.facility,el.value===p.role?p.assignmentId:null);
      return;
    }
    const key=el.dataset.psel;
    if(!['employee','recruitRole','compare','termsGroup','workplacePart','caseId','caseOption'].includes(key))return;
    u[key]=el.value;u.confirm='';
    if(key==='caseId')u.caseOption=null;
    render(true);
  },opts);
  host.addEventListener('submit',e=>{
    const form=e.target;if(!form.dataset.pform)return;
    e.preventDefault();e.stopPropagation();
    const p=s.staff.find(x=>x.id===form.dataset.id);if(!p){render(true);return;}
    if(form.dataset.pform==='pay'){
      const changes={};
      for(const name of ['salary','startHour','hours','daysOff']){
        const el=form.elements[name],before=el.tagName==='SELECT'?[...el.options].find(o=>o.defaultSelected)?.value:el.defaultValue;
        if(before!==el.value)changes[name]=Number(el.value);
      }
      commit(setStaffConditions(s,p.id,changes),p.name+'の待遇を更新したよ');return;
    }
    const role=form.elements.role.value,assignment=form.elements.assignment.value||null;
    const site=s.items.find(x=>x.id===assignment);
    if(assignment&&(!eligibleStaffFacility({role},site)||s.staff.some(x=>x!==p&&x.assignmentId===assignment))){
      api.notice('この施設の担当状況が変わったよ。配置先を選び直してね');return;
    }
    const err=setStaffConditions(s,p.id,{role});
    commit(err||setStaffAssignment(s,p.id,assignment),p.name+'の配属を更新したよ');
  },opts);
  host.addEventListener('keydown',e=>{
    if(!e.target.matches('.pr-tab'))return;
    const tabs=Object.keys(individual?personTabs:mainTabs),at=tabs.indexOf(tab());
    const keys={ArrowLeft:(at+tabs.length-1)%tabs.length,ArrowRight:(at+1)%tabs.length,Home:0,End:tabs.length-1};
    if(Object.hasOwn(keys,e.key)){
      e.preventDefault();host.querySelector('[data-pact=tab][data-pval="'+tabs[keys[e.key]]+'"]').click();
    }
  },opts);
  render(true);
  return {update(force=false){if(force||s.minute!==lastMinute||api.personId()!==(individual?u.employee:null))render(force);},destroy(){abort.abort();}};
}
