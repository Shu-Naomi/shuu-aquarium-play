import { SURVEYS, STUDY, coolerReady, surveyDue, hasNotes, onExpedition, fairLeft } from './harbor-study.js';
import { PORT, SPECIALISTS, RARE_FISH, SHU_GOOD, TREATS, harborDay, installed, stored, inLocker, treatCount, nextVisit,
  projectReady, savingRate, lockerCapacity } from './harbor-rules.js';
import { PRODUCTS, visiting, visitDate, visitTip, yen, orderStatus, orderPreview, orderFromPort, receiveSurvey,
  activeSaving, servedToday, feedBlock, treatEstimate, feedShu, treatMessages, startDesign, deliverDesign } from './harbor.js';
import { paintSpecialist } from './harbor-people.js';
import { paintHarbor, drawPortIcon, printMoment, paintJourney } from './harbor-art.js';
import { residentShu } from './shu.js';
import { petShu } from './shu-3d.js';
import { SHOP_GOODS } from './commerce.js';
import { CATALOG } from './model.js';

const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(act,label,value='',cls='',disabled=false)=>'<button type="button" data-port="'+act+'" data-id="'+esc(value)+
  '" class="'+cls+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const icon=id=>'<canvas width="80" height="80" data-icon="'+id+'" aria-hidden="true"></canvas>';
const head=(title,side='')=>'<div class="port-heading"><h3>'+title+'</h3><span>'+side+'</span></div>';
const tip=text=>'<p class="port-tip">'+text+'</p>';
const row=(key,value,cls='')=>'<div class="port-stat '+cls+'"><span>'+key+'</span><strong>'+value+'</strong></div>';
const ops=(...list)=>'<div class="port-actions">'+list.join('')+'</div>';
const text=(name,help,details='')=>'<div class="port-desc"><strong>'+name+'</strong><span>'+help+'</span>'+(details?'<small>'+details+'</small>':'')+'</div>';
const line=(id,content,action='')=>'<div class="port-line">'+icon(id)+content+action+'</div>';
const tabs={store:'訪問販売',shu:'シュウ',dates:'来館予定',studio:'商品開発',survey:'調査室'};
const greet={hug:'ぎゅうっ♡ もうちょっとこのまま。',pet:'耳のうしろ、そこそこ……♡',brush:'ふわっふわ！ しっぽまでお願いね。',give:'もぐもぐ……おいしいね、相棒♡'};
const labels={hug:'抱っこでぎゅうっ♡',pet:'なでなで、いい気持ち',brush:'ブラシでふわふわ',give:'おやつの時間'};
const suppliers={sam:['join','locker','bed','comb'],liao:['drive','filter'],dan:['pattern'],asual:['pearl','gold']};

function saleLine(s,id){
  const p=PRODUCTS[id], q=orderStatus(s,id);
  const own=q.owned+(Object.hasOwn(TREATS,id)?'個':Object.hasOwn(RARE_FISH,id)?'匹':'');
  let buy=btn('inspect',yen(q.price),id,'port-buy',!!q.error);
  if(p.type&&stored(s,p.type))buy=hasFloor(s)?btn('place','館内に置く',p.type,'port-main'):btn('floor','床を敷く');
  else if(id==='join'&&q.owned)buy=btn('tab','会いに行く','shu');
  else if(id==='locker'&&q.owned)buy=btn('snacks','おやつを選ぶ');
  else if(id==='pattern'&&q.owned)buy=btn('tab','開発を見る','studio');
  const stock=onExpedition(id)?'受取 '+q.owned+'回':id==='study'?'研究費 '+yen(q.price):'所持 '+own;
  const showPrice=q.owned&&['join','locker','bed','pattern'].includes(id);
  return line(id,text(id==='locker'&&coolerReady(s)?'中型おやつ保存庫':p.name,id==='locker'&&coolerReady(s)?'研究で改良済み。'+STUDY.capacity+'個まで保管できるよ':p.help,stock+'　'+(q.error&&q.error!=='導入済み'?q.error:q.conditions)+
    (showPrice?'　'+yen(q.price):'')),buy);
}
function findSam(s){
  return visiting(s)?.id==='sam'?btn('tab','サムに会う','store','port-main'):btn('tab','サムの来館予定','dates');
}
function lockerAction(s){
  const locker=stored(s,'snackLocker');
  if(locker)return hasFloor(s)?btn('place','保存庫を置く　¥0','snackLocker','port-main'):btn('floor','床を敷く');
  return findSam(s);
}
const hasFloor=s=>s.mapKind==='sample'||s.items.some(e=>CATALOG[e.type].layer==='floor');
function shop(s,v,snacks){
  if(!v){
    const next=nextVisit(s,null,true);
    const when=next?visitDate(s,next.day)+'　'+next.name:'';
    return head('訪問販売はお休み',when)+tip(!s.hasOpened?'初めての開館日にサムが来てくれるよ。':
      '館にお客さんを迎えられる日の、朝9時から夕方6時まで。来館予定を見てみよう。')+
      ops(btn('tab','来館予定を見る','dates','port-main'),!s.hasOpened?btn('gate','開館の準備'):'');
  }
  const sam=v.id==='sam';
  const list=sam&&snacks?Object.keys(TREATS):suppliers[v.id];
  return '<div class="port-shopbar">'+(sam?
    btn('supplies','お迎え・用品','',snacks?'':'selected')+btn('snacks','おやつ '+inLocker(s)+'/'+lockerCapacity(s),'',snacks?'selected':''):
    '<strong>'+v.role+'</strong>')+'<span>資金 <b>'+yen(s.cash)+'</b></span></div>'+
    (sam&&snacks&&!installed(s,'snackLocker')?ops(lockerAction(s))+tip('保存庫を館内に設置すると、おやつを買えるよ。'):'')+
    list.map(id=>saleLine(s,id)).join('')+
    (sam&&!snacks?line('river',text('調査依頼書','川や海で暮らす魚を調査しよう。'),btn('tab','調査室へ','survey')):'')+
    tip('金額を押すと、買ったあとの残高を確認できるよ。見送っても大丈夫。');
}
function quote(s,id,n){
  const q=orderPreview(s,id,n),p=PRODUCTS[id];
  if(q.error)return head('品物を確認')+tip(q.error)+ops(btn('back','戻る'));
  const effect=q.estimate;
  const pay=(id==='join'?'迎える':id==='study'?'研究する':onExpedition(id)?'派遣する':'購入する')+'　'+yen(q.cost)+
    '<small>支払後の目安　'+yen(q.after)+'</small>';
  return head('購入の確認',q.expense?'当月の支出':'設備・投資')+
    line(id,text(p.name,p.help,(onExpedition(id)?'受取 '+q.owned+'回':id==='study'?'研究':'所持 '+q.owned)+'　'+q.conditions),'<b>'+yen(q.price)+'</b>')+
    (Object.hasOwn(TREATS,id)?'<div class="port-quantity"><strong>数量</strong>'+
      btn('count','−',-1,'',n<=1)+'<b>'+n+'個</b>'+btn('count','＋',1,'',n>=q.limit)+
      btn('count','最大 '+q.limit,q.limit,'',n===q.limit)+'</div>':'')+
    (effect?row('1個で浮く維持費の目安',yen(effect.saved))+
      tip('今の設備で'+visitDate(s,effect.start)+'から'+visitDate(s,effect.end-1)+'の締めまで。'+
        (effect.saved<q.price?'節約額よりおやつ代のほうが高いよ。':'')+'あげると効果が始まるよ。'):'')+
    row('残高',yen(s.cash)+' → '+yen(q.cash))+
    row('翌月1日の支払見込み',yen(q.due.total)+(q.saved?'（'+yen(q.saved)+' 減）':''))+
    tip((q.after<0?'資金不足に注意。':'')+'今の設備・人員で維持費、給与、返済を差し引いた額。今後の売上や餌代は含まないよ。')+
    '<div class="port-accept">'+btn('back','戻る')+btn('buy',pay,id,'port-main'+(q.after<0?' port-warn':''))+'</div>';
}
function receipt(s,r){
  const {id,qty}=r, p=PRODUCTS[id];
  let help=p.help,follow='',title='受け取りました';
  if(id==='join'){
    title='ようこそ、シュウ！';help='今日から一緒に経営しよう。相談と抱っこはいつでも無料だよ。';
    follow=btn('tab','シュウに会う','shu','port-main');
  }else if(onExpedition(id)||id==='study'){
    const research=id==='study';
    title=research?'研究を始めたよ':'調査隊が出発したよ';
    help=(research?'完成':'帰着')+'予定　'+visitDate(s,(research?s.harbor.cooling:s.harbor.voyage).end)+'。調査室で様子を見られるよ。';
    follow=btn('tab','調査室へ','survey','port-main');
  }else if(p.type){
    help='ストックに入れたよ。館内の床に置こう。移動も再設置も無料だよ。';
    follow=hasFloor(s)?btn('place','館内に置く　¥0',p.type,'port-main'):btn('floor','先に床を敷く','','port-main');
  }else if(Object.hasOwn(TREATS,id)){
    help='保存庫に'+qty+'個しまったよ。このおやつは今'+treatCount(s,id)+'個あるよ。';
    follow=s.advisor.joined?btn('tab','シュウにあげる','shu','port-main'):btn('supplies','シュウを迎える','','port-main');
  }else if(Object.hasOwn(RARE_FISH,id)){
    help='予備水槽に迎えたよ。淡水の水槽へ連れて行こう。';
    follow=btn('display','この子を展示する',s.animals.at(-1).id,'port-main');
  }else if(id==='pattern')follow=btn('tab','商品開発へ','studio','port-main');
  else if(id==='comb'&&s.advisor.joined)follow=btn('tab','ブラシを使う','shu','port-main');
  else if(id==='drive'||id==='filter')help='取り付け完了。次の締めから、維持費は合計'+savingRate(s)+'％引きだよ。';
  return head(title)+line(id,text(p.name,help))+row(id==='study'?'研究費':onExpedition(id)?'調査費':'購入額',yen(PORT[id]*qty))+row('残高',yen(s.cash))+
    ops(btn('back','買い物を続ける'),follow);
}

function timetable(s,live){
  const all=Object.keys(SPECIALISTS).map(id=>nextVisit(s,id,true)).filter(Boolean).sort((a,b)=>a.day-b.day);
  return head('次に会える日','営業時間中　9時〜18時')+
    all.map(v=>{
      const here=live?.id===v.id;
      const label=here?'来館中':visitDate(s,v.day);
      const future=v.day*1440+540>s.minute;
      const action=here?btn('tab','話しかける','store','port-main'):
        s.hasOpened&&future?btn('date',label,v.day):btn('gate',s.hasOpened?'開館条件':label);
      return '<div class="port-line visit-slot"><canvas data-face="'+v.id+'" width="124" height="124" aria-hidden="true"></canvas>'+
        text(v.name+(here?'　<em>来館中</em>':''),v.role)+action+'</div>';
    }).join('')+tip(s.hasOpened?'日付を選ぶと「指定日まで進める」にその日を入れるよ。進める前に確認できるよ。':
      '入口と受付を整えて開館しよう。一人で始めても、4人は遊びに来るよ。');
}
function studio(s){
  const d=s.harbor?.design,good=SHOP_GOODS[SHU_GOOD];
  const shops=s.items.filter(e=>e.type==='shop');
  if(!s.harbor?.pattern)return head('ダンの企画書')+
    line('pattern',text('シュウのぬいぐるみ','ダンが来たら企画書を購入できるよ。'))+
    ops(visiting(s)?.id==='dan'?btn('tab','ダンに会う','store','port-main'):btn('tab','来館予定を見る','dates','port-main'));
  const price=yen(good.price)+'・原価 '+yen(good.cost);
  const intro=head('売店の商品開発',d?(projectReady(s)?'完成':'開発中'):'企画書あり')+
    line('pattern',text(good.name,'標準価格 '+price,'お店の販売価格に連動　棚に最大'+good.capacity+'個'));
  if(!d)return intro+tip('開発に'+PORT.designDays+'日。追加の費用や職員は不要だよ。')+ops(btn('design','開発を始める　¥0','','port-main'));
  if(!projectReady(s))return intro+row('完成予定',visitDate(s,d.end)+'　あと'+(d.end-harborDay(s))+'日')+
    tip('サーモンクッキーをあげると、シュウがモデルを手伝ってくれるよ。')+
    ops(btn('tab','シュウのところへ','shu'),btn('date','完成日を指定',d.end));
  return intro+tip('届けた売店に専用の棚を追加。原価は売れた時に支払い、自動補充がオフなら店舗で補充しよう。')+
    (shops.map((e,i)=>{
      const n=e.commerce?.shopLines?.[SHU_GOOD];
      return '<div class="port-shopbar"><b>売店 '+(i+1)+'　（'+(e.x+1)+', '+(e.y+1)+'）</b>'+
        (n===undefined?btn('deliver','売店に届ける',e.id,'port-main'):
          btn('shop','棚に'+n+'個　店へ',e.id))+'</div>';
    }).join('')||ops(btn('build-shop','売店を建てる','','port-main')));
}

function remainingLabel(s,end){
  return visitDate(s,end)+'　あと'+Math.max(0,end-harborDay(s))+'日';
}
function journeyPage(s){
  const {voyage,cooling,log}=s.harbor??{},here=visiting(s)?.id==='sam';
  const last=log?.last,animal=last&&s.animals?.find(a=>a.id===last.animalId);
  const due=surveyDue(s),cold=coolerReady(s),active=voyage&&SURVEYS[voyage.id];
  const subtitle=active?(due?'帰着':'調査中'):cold?'沿岸調査も解禁':cooling?'研究中':last?'資料あり':here?'サムに依頼':'調査案内';
  const title=head('調査室　'+subtitle,'資金 '+yen(s.cash));
  const stage=voyage||last?'<canvas id="port-trip" width="720" height="132" aria-label="調査隊の航路図"></canvas>':'';
  const report=animal?line(animal.coat,text(RARE_FISH[animal.coat].name,
      visitDate(s,last.day)+'　'+SURVEYS[last.id].label+'から到着',
      RARE_FISH[animal.coat].water+'　'+(animal.locationId==='reserve'?'予備水槽':'展示中')),
      animal.locationId==='reserve'?btn('display','展示する',animal.id,'port-main'):btn('tank','水槽へ',animal.locationId)):'';
  const results=log?head('最新の調査記録','河川 '+log.river+'回　沿岸 '+log.coast+'回')+report:'';
  const atSea=active?line(voyage.id,text(active.label,due?'調査隊が帰ってきたよ。1匹と資料を受け取ろう。':
      '帰着予定　'+remainingLabel(s,voyage.end),due?'受け取りに期限はないよ':voyage.helped!==undefined?'シュウが手伝ったよ':'特選まぐろジャーキーで短縮できるよ'),
    due?btn('receive','受け取る','','port-main'):btn('date','帰着日を指定',voyage.end)):'';
  const lab=hasNotes(s)?head('保冷技術の研究',cold?'研究完了':cooling?'研究中':'河川の資料あり')+
    (cold?tip('沿岸調査ができるよ。保存庫は中型に改良済み。おやつを'+STUDY.capacity+'個まで保管できるよ。'):
      cooling?row('完成予定',remainingLabel(s,cooling.end))+
        ops(btn('date','完成日を指定',cooling.end),cooling.helped===undefined&&s.advisor?.joined?btn('tab','黄金の骨型クッキー','shu'):''):
      saleLine(s,'study')+(!installed(s,'snackLocker')?ops(lockerAction(s)):'')):'';
  const jobs=active?'':here?Object.keys(SURVEYS).map(id=>saleLine(s,id)).join(''):
    tip('調査依頼書はサムの来館中に購入できるよ。'+(hasNotes(s)?'':'最初は河川調査から始めよう。'))+ops(findSam(s));
  const aids=voyage&&!due&&voyage.helped===undefined&&s.advisor?.joined?ops(btn('tab','シュウのところへ','shu')):'';
  return title+stage+atSea+aids+results+lab+jobs+
    tip('調査は同時に1隊。報告を待つ間も経営できるよ。帰ってきた魚は予備水槽へ。展示先の水質と空きを確かめよう。');
}
function fairNote(s){
  const fair=s.harbor?.fair;
  if(!fair)return '';
  const until=visitDate(s,fair.end-1),count='売店の会計 '+fair.sales.toLocaleString('ja-JP')+'件';
  if(!fairLeft(s))return tip('前回のシュウ店長フェア　'+until+'まで　'+count);
  return '<p class="port-support">シュウ店長フェア　'+until+'まで　'+count+'</p>';
}

function treats(s){
  if(!s.advisor.joined)return head('シュウを迎えよう')+tip('サムの訪問販売で、あとから迎えられるよ。最初の選択をやり直す必要はないよ。')+
    row('お迎え費用',yen(PORT.join))+ops(findSam(s));
  const active=activeSaving(s),stock=inLocker(s);
  const intro=head('おやつ保存庫　'+stock+' / '+lockerCapacity(s),'今日 '+servedToday(s)+' / '+PORT.servings+'回')+
    (active?'<p class="port-support">'+TREATS[active.id].name+'　維持費 −'+active.rate+'％　'+visitDate(s,active.end-1)+'の締めまで</p>':'');
  const memo=treatMessages(s);
  const notes=memo.length?'<div class="port-advice"><b>シュウのメモ</b>'+memo.map(tip).join('')+'</div>':'';
  const priority=['feast','chicken','mystery','tuna','bone','cookie','fish','basic'];
  const items=priority.filter(id=>treatCount(s,id)>0).map(id=>{
    const t=TREATS[id],error=feedBlock(s,id);
    const estimate=!error&&treatEstimate(s,id);
    const note=estimate?'今あげると維持費が約'+yen(estimate.saved)+'浮くよ':error;
    return line(id,text(t.name+'　×'+treatCount(s,id),t.help,note),btn('give','あげる',id,'port-main',!!error));
  }).join('');
  const open=installed(s,'snackLocker'),can=visiting(s)?.id==='sam';
  const step=!open?lockerAction(s):can?btn('snacks','サムから買う'):btn('tab','次の来館日','dates');
  return intro+fairNote(s)+(!open?tip(stock?'中身はそのままだよ。保存庫を置いてからあげよう。':'サムから保存庫を買って、館内に設置しよう。'):
    !stock?tip('保存庫は空っぽ。サムの訪問販売でおやつを選ぼう。'):'')+
    (open?items:'')+ops(step,btn('advisor','無料で相談'),btn('print','記念写真 PNG'))+
    notes+tip('おやつをあげなくても大丈夫。なでなでも抱っこも、いつでもできるよ。');
}

function greeting(s,page,person,action){
  const shu=person==='shu';
  const who=shu?'シュウ':SPECIALISTS[person].name;
  const label=shu?'相棒':SPECIALISTS[person].role;
  const line=shu?(action?greet[action.id]:s.harbor?.comb?'今日はブラシもあるね。どれにする？':'なでなでも、抱っこも大好きだよ。'):
    page==='survey'?(surveyDue(s)?'おかえり、調査隊！ どんな子が来たか、一緒に報告を読もう。':
      s.harbor?.voyage?'わしらの船は、のんびり安全第一じゃ。おやつで手伝ってもいいし、待つだけでもいいんじゃよ。':
      coolerReady(s)?'海の子は海水、川の子は淡水。展示したら、お客さんがどんな顔をするか見てやっておくれ。':
      hasNotes(s)?'温度を保てるようになると、遠くの海からも魚を連れて帰れるぞ。':'まず川を調べて、持ち帰った資料で保冷技術を研究しよう。海へ出るのはその後じゃ。'):
    page==='dates'?'いつでも遊びに来るぞ。急がず、館のペースでのう。':visitTip(s,person);
  return '<div class="port-plate"><canvas id="port-scene" width="576" height="336" aria-label="'+who+'"></canvas>'+
    '<span><b>'+who+'</b>　'+label+'</span>'+
    (shu?'<button type="button" data-port="snapshot" class="port-camera" title="記念写真を保存" aria-label="記念写真をPNGで保存">'+
      '<svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true"><path fill="currentColor" d="M2 4h4l2-3h8l2 3h4v15H2Z"/>'+
      '<circle cx="12" cy="11" r="5" fill="#163b4e"/><circle cx="12" cy="11" r="3" fill="currentColor"/><path fill="#de7457" d="M18 6h2v2h-2z"/></svg></button>':'')+'</div>'+
    '<div class="port-speech" aria-live="polite">'+esc(line)+'</div>'+
    (shu?'<div class="port-cuddle">'+btn('pet','なでる')+btn('hug','抱っこ')+
      btn('brush','ブラシ','','',!s.harbor?.comb)+'</div>':'');
}

export function harborBook(save,leave){
  const root=document.getElementById('port-book'),hall=document.getElementById('aquarium');
  let s,tab,previous,order,receiptInfo,dog,action,portray,lastPaint,notice='',unsaved=false,snacks=false;
  const closeButton=()=>root.querySelector('[data-port="close"]');
  let layout;
  function render(focus='close'){
    const previousTop=['pet','hug','brush'].includes(focus)?root.querySelector('.port-list')?.scrollTop:0;
    const v=visiting(s);
    portray=tab==='shu'&&s.advisor?.joined?'shu':tab==='dates'||tab==='shu'||tab==='survey'?'sam':tab==='studio'?'dan':v?.id??'sam';
    const nav=Object.keys(tabs).map(id=>'<button type="button" data-port="tab" data-id="'+id+
      '" aria-pressed="'+(tab===id)+'">'+tabs[id]+(id==='survey'&&surveyDue(s)?'<i class="port-dot" aria-label="帰着"></i>':'')+'</button>').join('');
    const content=order?quote(s,order.id,order.n):receiptInfo?receipt(s,receiptInfo):
      tab==='store'?shop(s,v,snacks):tab==='shu'?treats(s):tab==='studio'?studio(s):tab==='survey'?journeyPage(s):timetable(s,v);
    root.innerHTML='<div class="port-cover"><header><h2 id="port-title">港の訪問手帳</h2><nav aria-label="訪問手帳">'+nav+
      '</nav><button type="button" data-port="close" aria-label="手帳を閉じる">×</button></header>'+
      '<div class="port-pages"><div class="port-left">'+greeting(s,tab,portray,action)+'</div>'+
      '<div class="port-right"><div class="port-live" role="status">'+(unsaved?'保存できなかったよ。空き容量を確認してね。':esc(notice))+'</div>'+
      '<section class="port-list" aria-label="'+tabs[tab]+'">'+content+'</section>'+
      '<div class="port-rail" hidden aria-hidden="true"><i></i></div></div></div></div>';
    const list=root.querySelector('.port-list');
    const rail=root.querySelector('.port-rail');
    list.scrollTop=previousTop||0;
    const position=()=>{
      const range=list.scrollHeight-list.clientHeight;
      rail.hidden=range<=2;
      if(rail.hidden)return;
      const size=Math.max(18,list.clientHeight**2/list.scrollHeight);
      rail.style.top=list.offsetTop+'px';
      rail.style.height=list.clientHeight+'px';
      rail.firstElementChild.style.height=size+'px';
      rail.firstElementChild.style.transform='translateY('+((list.clientHeight-size)*list.scrollTop/range)+'px)';
    };
    list.addEventListener('scroll',position,{passive:true});
    layout?.disconnect();
    layout=typeof ResizeObserver==='function'?new ResizeObserver(position):null;
    layout?.observe(list);
    position();
    for(const c of root.querySelectorAll('[data-icon]'))drawPortIcon(c,c.dataset.icon);
    for(const c of root.querySelectorAll('[data-face]'))paintSpecialist(c.getContext('2d'),c.dataset.face,0,0,c.width,c.height);
    const chart=root.querySelector('#port-trip');
    if(chart)paintJourney(chart,s,performance.now());
    const scene=root.querySelector('#port-scene');
    lastPaint=performance.now();
    if(portray==='shu')dog??=residentShu(s,lastPaint);
    paintHarbor(scene,portray,s,dog,lastPaint,action);
    const target=focus==='tab'?root.querySelector('[aria-pressed=true]'):root.querySelector('[data-port="'+focus+'"]:enabled');
    (target??closeButton()).focus({preventScroll:true});
  }
  function clear(){
    order=null;receiptInfo=null;action=null;notice='';
  }
  function close(act,id){
    layout?.disconnect();layout=null;
    hall.inert=false;root.hidden=true;root.replaceChildren();
    if(previous?.isConnected)previous.focus({preventScroll:true});
    s=dog=previous=null;
    leave(act,id);
  }
  function commit(result){
    if(result){notice=result;render();return false;}
    unsaved=!save();
    return true;
  }
  root.addEventListener('click',ev=>{
    const b=ev.target.closest('button[data-port]');
    if(!s||!b||b.disabled||!root.contains(b))return;
    const act=b.dataset.port,id=b.dataset.id;
    if(act==='close'){close();return;}
    if(act==='tab'||act==='snacks'||act==='supplies'){
      clear();snacks=act==='snacks';tab=act==='tab'?id:'store';
      render('tab');return;
    }
    if(act==='back'){clear();render('tab');return;}
    if(act==='inspect'){
      if(orderStatus(s,id).error)return;
      clear();order={id,n:1,day:harborDay(s)};render('back');return;
    }
    if(act==='count'&&order){
      const max=orderPreview(s,order.id).limit;
      order.n=Math.min(max,Math.max(1,Number(id)>1?max:order.n+Number(id)));
      render('count');return;
    }
    if(act==='buy'&&order&&order.id===id){
      if(!commit(orderFromPort(s,id,order.n,order.day)))return;
      receiptInfo={id,qty:order.n};order=null;render('back');return;
    }
    if(['pet','hug','brush','give'].includes(act)&&tab==='shu'&&dog&&s.advisor.joined){
      if(act==='brush'&&!s.harbor?.comb)return;
      if(act==='give'&&!commit(feedShu(s,id)))return;
      action={id:act,at:performance.now(),snack:id};
      petShu(dog,action.at);
      if(act==='give'){
        const notes=treatMessages(s);
        notice=TREATS[id].name+'を1個あげたよ。'+(notes.length?notes.join(' '):'');
      }else notice='';
      render(act==='give'?'pet':act);return;
    }
    if((act==='print'||act==='snapshot')&&tab==='shu'&&dog){
      const scene=root.querySelector('#port-scene').cloneNode(false);
      const now=performance.now(),moment={id:'hug',...action,at:now-950,snapshot:true};
      paintHarbor(scene,'shu',s,dog,now,moment);
      printMoment(scene,s,moment.snack?TREATS[moment.snack].name+'、もぐもぐ♡':labels[moment.id]);
      if(!unsaved)root.querySelector('.port-live').textContent='記念写真を作ったよ。端末のダウンロードを確認してね。';
      return;
    }
    if(act==='receive'&&tab==='survey'){
      if(commit(receiveSurvey(s))){
        notice=RARE_FISH[s.animals.at(-1).coat].name+'を予備水槽に迎えたよ。調査資料も届いたよ！';
        render('display');
      }
      return;
    }
    if(act==='design'||act==='deliver'){
      if(commit(act==='design'?startDesign(s):deliverDesign(s,id))){
        const units=s.items.find(e=>e.id===id)?.commerce?.shopLines?.[SHU_GOOD];
        notice=act==='design'?'商品開発を始めたよ。':units?'シュウのぬいぐるみが棚に並んだよ！':'専用の棚を作ったよ。お店で商品を補充しよう。';render('tab');
      }
      return;
    }
    if(['date','place','floor','shop','tank','build-shop','display','advisor','gate'].includes(act))close(act,id);
  });
  root.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){
      ev.preventDefault();ev.stopPropagation();
      if(order||receiptInfo){clear();render('tab');}else close();
    }else if(ev.key==='Tab'){
      const controls=Array.from(root.querySelectorAll('button:enabled'));
      const edge=ev.shiftKey?0:controls.length-1;
      if(document.activeElement===controls[edge]){
        ev.preventDefault();controls[controls.length-1-edge].focus();
      }
    }
  });
  return {
    get visible(){return !root.hidden;},
    open(game,start,trigger){
      if(!root.hidden||hall.inert||game.mode!=='management'||game.bankrupt||game.directorShift||
          game.setupStage!=='ready'||game.advisor?.choicePending)return;
      s=game;previous=trigger??document.activeElement;
      clear();snacks=start==='snacks';unsaved=false;
      tab=snacks?'store':start??(visiting(s)?'store':'dates');
      hall.inert=true;root.hidden=false;render();
    },
    paint(now){
      if(!s||now-lastPaint<50)return;
      if(tab==='survey'&&now-lastPaint>=125){
        lastPaint=now;
        const chart=root.querySelector('#port-trip');
        if(chart)paintJourney(chart,s,now);
      }
      if(portray!=='shu')return;
      lastPaint=now;
      paintHarbor(root.querySelector('#port-scene'),'shu',s,dog,now,action);
    }
  };
}
