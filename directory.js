import { surveyDue, coolerReady } from './harbor-study.js';
import { guideIcon } from './guide-icons.js';
import { isCreator } from './modes.js';
import { openingAccess } from './model.js';
import { entranceTask } from './guide.js';
import { OPEN, CLOSE } from './simulation.js';

export const JOB_LABELS={counter:'受付',shop:'売店',restaurant:'厨房'};
const jobIcons={counter:'counter',shop:'shop',restaurant:'restaurant'};
const jobTasks={counter:'発券',shop:'会計',restaurant:'調理'};
const aliases={counter:'うけつけ はっけん 受付券 チケット 窓口 カウンター',shop:'ばいてん ショップ お土産 グッズ レジ ぬいぐるみ',restaurant:'ちゅうぼう レストラン 飲食店 りょうり 料理 食堂 キッチン'};
const entry=(id,icon,title,detail,terms='')=>({id,icon,title,detail,terms});

// The same information drives the map prompt, the directory and facility details.
export function serviceState(game){
  const {door,counter}=openingAccess(game);
  const creator=isCreator(game),started=!!game.hasOpened;
  const t=game.minute%1440;
  const phase=!door?'door':!counter?'counter':!started?'ready':t<OPEN||t>=CLOSE?'closed':'open';
  const task=phase==='counter'||phase==='door'?entranceTask(game,{door,counter}):null;
  const label=task?task.label:phase==='door'?'入口を置く'
    :phase==='ready'?(creator?'試験営業を開始':'開館する')
    :phase==='closed'?(creator?'9時に開館':'開館まで進める')
    :creator?'試験営業を終了':'経営操作';
  return {phase,label,creator,started,task};
}

export function directoryEntries(game){
  const {phase,label,creator,started,task}=serviceState(game);
  const service=entry('gate','gate',label,
    phase==='door'||phase==='counter'?'開館の準備':phase==='closed'?'午前9時':phase==='open'?
    (creator?'制作に戻る':'料金・融資・決算'):creator?'朝9時・収支なし':'営業条件の確認','入口 開館 閉館 営業 えいぎょう '+(creator?'試験営業 '+(started?'制作に戻る 終了 やめる':'営業開始'):'経営操作'));
  const duties=Object.keys(JOB_LABELS).map(id=>{
    const n=game.items.filter(e=>e.type===id).length;
    const ready=phase==='open';
    const detail=id==='counter' && task?(task.action==='opening'?task.caption:task.label)
      :!n?(game.stock.some(e=>e.type===id)?'ストックから戻す':'未設置・置く')
      :!ready?(phase==='closed'?'営業時間外':creator?'試験営業の準備':'開館の準備')
      :n>1?n+'か所から選ぶ':'ミニゲーム';
    return entry(id,jobIcons[id],JOB_LABELS[id]+'で'+jobTasks[id],detail,'接客 代行 館長 遊ぶ 働く ミニゲーム お店 '+aliases[id]);
  });
  const common=[
    entry('build','build','建築する','壁・床・設備','ドア 入口 仕切り ベンチ ライト 照明 トイレ 売店 厨房 店舗 受付 植物 看板 研究 繁殖 飼育 内装'),
    entry('tank','tank','水槽を置く','大きさから選ぶ','建築 展示 大型 ジョイント'),
    entry('supplier','fish',creator?'魚を追加':'魚を仕入れる',creator?'全種類から選ぶ':'業者から購入','生体 調達 仕入れ 購入'),
    entry('move','tank','魚を移す','予備水槽・展示','生体 移動 入れる 戻す 引っ越し'),
    entry('staff','crew','スタッフ',creator?'雇用・配置':'採用・配置','職員 給与 人事 シフト 募集 担当'),
    creator?entry('finance','settings','制作設定','時刻・人数・照明','時間 明るさ 来館者数 停止 健康 試験営業'):entry('ads','megaphone','宣伝・昇格','ランクと特典','広告 ポスター チラシ テレビ CM 花火 条件 星 ランクアップ 人気'),
    creator?entry('walk','walk','散策する','館長の視点','歩く 3D 見学'):game.advisor?.joined?entry('advisor','walk','シュウに相談','助言・なでる','柴犬 アドバイザー おやつ しゅう'):entry('finance','sales','経営を見る','売上・来館者','ステータス 集客 収支 評価 財務'),
    entry('maps','save','セーブ選択','別の館を開く','ニューゲーム やり直す 切替 ロード 続き')
  ];
  const more=[
    entry('facilities','gate','施設一覧','移動・強化・撤去','水槽 店舗 回転 位置 売店 厨房 受付 レベル 設備 改築 価格'),
    entry('care','fish','魚の世話','健康・飼育記録','個体 掃除 水質 病気 水温 管理 清掃'),
    entry('feed','fish','飼料','在庫・給餌','エサ 餌 えさ 食事'),
    entry('species-catalog','tank','生体図鑑','魚を調べる','魚種 図鑑 生体'),
    entry('land','build',creator?'土地拡張':'増築・土地',creator?'敷地を広げる':'部屋・敷地を拡張','追加 別館 廊下 解放 通路 改築'),
    entry('stocks','build','ストック','設備を再設置','撤去 保管 売却 収納 在庫 倉庫'),
    entry('studio','build','海の工房','内装を選ぶ','模様 床材 壁 模様替え 花'),
    entry('save','save','手動保存','この館を保存','セーブ 上書き'),
    entry('load','save','読み込む','保存した状態へ','セーブ ロード 復元'),
    entry('view','settings','視点・設定','回転・拡大縮小','カメラ 表示 壁透過 通行マス メニュー 位置')
  ];
  if(!creator){
    more.push(entry('port','map','港の訪問手帳',started?'来館予定・訪問販売':'開館後に来館',
        'サム リアオ ダン アスアル 予定表 シュウ 加入 迎える 犬 ベッド コーム おやつ 保存庫 用品 調達 希少 白金 黄金 開発 仕入れ'),
      entry('port-shu','walk',game.advisor?.joined?'シュウと遊ぶ':'シュウを迎える',
        game.advisor?.joined?'抱っこ・おやつ':'サムの訪問販売','犬 おやつ 抱っこ なでなで ブラシ コーム お迎え'),
      entry('port-studio','shop','商品開発','ぬいぐるみ','グッズ ダン 企画書 シュウ 売店 フェア'),
      entry('port-survey','map','調査室',surveyDue(game)?'調査結果が届いたよ':coolerReady(game)?'河川・沿岸調査':'調査隊・保冷研究','調査 派遣 帰着 河川 沿岸 海洋 資料 保冷 研究 サム 保存庫 生体'),
      entry('walk','walk','散策する','館長の視点','歩く 3D 見学'),
      entry('fares','counter','入場料','大人・子ども','価格 料金 入館料'),
      entry('management-books','sales','売上・決算','売上明細','経営 当月 収支 費用'),
      entry('management-bank','sales','銀行融資','借入・返済','経営 ローン お金'),
      entry('guest-voices','postcard','お客さんの声','展示の感想・絵はがき','来館者の声 お客様 感想 記録 絵葉書 おたより 口コミ 評価'),
      entry('ranking','sales','全国ランキング','順位を見る','ランク 人気 評価'),
      entry('stamp-book','map','スタンプ帳','目標・バッジ','記録 実績 ガイド'));
    if(game.advisor?.joined)more.push(entry('finance','sales','経営を見る','売上・来館者','ステータス 集客 収支 評価 財務'));
    if(started)more.push(entry('skip','settings','日付を指定','朝9時まで進める','スキップ 時間 翌日'));
  }
  return [service,...duties,...common,...more];
}

const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
export function findEntries(entries,query){
  const words=normalize(query.trim()).split(/\s+/);
  const score=item=>words.filter(word=>normalize(item.title).includes(word)).length;
  return entries.filter(item=>{
    const terms=normalize(item.title+' '+item.detail+' '+item.terms);
    return words.every(word=>terms.includes(word));
  }).sort((a,b)=>score(b)-score(a));
}
export function directoryMarkup(){
  return '<section class="directory"><header><h2>館内案内</h2><span id="dir-state"></span>'
    +'<input type="search" id="dir-query" placeholder="検索　例：レジ" aria-label="機能を探す" autocomplete="off">'
    +'<button type="button" data-action="dir-more">すべて</button>'
    +'<button type="button" aria-label="閉じる" data-action="close">×</button></header>'
    +'<div id="dir-links"></div></section>';
}
export function fillDirectory(root,game){
  const query=root.querySelector('#dir-query').value;
  const more=root.querySelector('[data-action=dir-more]');
  const all=more.getAttribute('aria-pressed')==='true', filtered=!!query.trim();
  more.textContent=filtered?'解除':all?'よく使う':'すべて';
  const {phase,creator,started}=serviceState(game);
  root.querySelector('#dir-state').textContent=(creator?'クリエイター':'経営')+' ・ '+(phase==='open'?(creator?'試験営業中':'営業中'):phase==='closed'?'閉館中':started?'設備を確認':'開館準備');
  const links=root.querySelector('#dir-links');
  const items=directoryEntries(game);
  const results=filtered?findEntries(items,query):all?items:items.slice(0,12);
  links.innerHTML=results.map(({id,icon,title,detail})=>{
    const kind=id==='gate'?(creator && phase==='open'?'stop':'gate'):Object.hasOwn(JOB_LABELS,id)?'job':'other';
    return '<button type="button" data-dir="'+id+'" data-kind="'+kind+'">'+guideIcon(icon)
      +'<span><b>'+title+'</b><small>'+detail+'</small></span></button>';
  }).join('')||'<p>見つからなかったよ。「水槽」「受付」などで探してね。</p>';
  links.scrollTop=0;
}
