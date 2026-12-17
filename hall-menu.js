import {createGame, nameAquarium} from './model.js';
import {installStarterHall, ROOM_PRESETS} from './hall-templates.js';

// Only a new management slot can opt into a template. Keep its selection
// through a reload on the naming screen, then store just normal equipment.
export function newManagement(options) {
  const state=createGame('management',options);
  if(options.start==='tide')state.startingHall='tide';
  return state;
}

export function finishNewMap(state,name) {
  if(state.startingHall!=='tide' || state.mode!=='management')return nameAquarium(state,name);
  // Both operations must succeed before the naming screen can be dismissed.
  const draft={...state};
  const error=nameAquarium(draft,name) || installStarterHall(draft,state.startingHall);
  if(error)return error;
  // Mode and difficulty are bound by createGame and cannot be reassigned.
  for(const key of Object.keys(draft))if(draft[key]!==state[key])state[key]=draft[key];
  delete state.startingHall;
  return '';
}

function miniature(type) {
  const base='<path fill="#146070" d="M0 20h32v4H0z"/><path fill="#76e4de" d="M0 20h12v1H0zm19 1h13v1H19zM6 23h13v1H6z"/>';
  const art=type==='tide'
    ? '<path fill="#09223d" d="M1 20V9h5V6h3V4h5V1h4v3h5v2h3v3h5v11z"/><path fill="#f8dfa1" d="M2 10h28v10H2zM10 5h12v6H10z"/><path fill="#f3a256" d="M15 0h1v5h-1zm1 0h5v2h-5z"/><path fill="#39b7c6" d="M2 10h6V7h16v3h6v2H2z"/><path fill="#104568" d="M3 13h3v5H3zm5 0h3v5H8zm5 7v-7h1v-2h4v2h1v7zm8-7h3v5h-3zm5 0h3v5h-3z"/><path fill="#84f4ea" d="M3 13h3v2H3zm5 0h3v2H8zm13 0h3v2h-3zm5 0h3v2h-3zm-12 1h4v3h-4z"/><path fill="#fffde2" d="M13 7h6v2h-6zm-2-1h2v4h-2zm9 1h1v1h-1z"/>'
    : '<path fill="#79b35e" d="M1 15h3v-3h3V9h18v3h3v3h3v5H1z"/><path fill="#daea82" d="M4 16h3v-3h3v-3h12v3h3v3h3v2H4z"/><path fill="#e9b56c" d="M9 3h2v10H9zm12 0h2v10h-2zM2 11h2v9H2zm26 0h2v9h-2z"/><path fill="#fff0bb" d="M9 3h2v2H9zm12 0h2v2h-2zM2 11h2v2H2zm26 0h2v2h-2z"/><path fill="#f08a54" d="M11 3h6v3h-6z"/><path fill="#6b9857" d="M8 14h2v1H8zm9 2h2v1h-2zm2-5h1v1h-1z"/>';
  return '<svg viewBox="0 0 32 24" aria-hidden="true" shape-rendering="crispEdges">'+base+art+'</svg>';
}

export function managementOptions() {
  return '<form id="management-options-form" class="management-options">'
    +'<fieldset class="start-plan"><legend>最初の敷地</legend><div class="option-pair">'
    +'<label><input required type="radio" name="start" value="tide" checked>'+miniature('tide')
    +'<span>建物ありスタート<small><b>おすすめ</b> 内装から</small></span></label>'
    +'<label><input required type="radio" name="start" value="empty">'+miniature('empty')
    +'<span>更地スタート<small>外壁から自由に設計</small></span></label></div></fieldset>'
    +'<fieldset><legend>経営の難易度</legend><div class="option-pair">'
    +'<label><input type="radio" name="difficulty" value="normal" checked>普通</label>'
    +'<label><input type="radio" name="difficulty" value="strict">厳しめ</label></div>'
    +'<p class="note">開始後は変更できないよ。厳しめでは、職場の問題の放置で訴訟も。</p></fieldset>'
    +'<fieldset><legend>豆柴のシュウに相談する？</legend><div class="option-pair">'
    +'<label><input required type="radio" name="advisor" value="on" checked>迎える</label>'
    +'<label><input required type="radio" name="advisor" value="off">迎えない</label></div>'
    +'<p class="note">相談は無料。どちらを選んでも重要な警告は届くよ。</p></fieldset>'
    +'<button class="btn primary" type="submit">この設定で進む</button></form>';
}

const details={gallery:'展示室の壁に接続',annex:'通路を自動で敷設',backyard:'職員専用扉つき'};
export function roomMenu(){
  return '<div class="room-presets">'+Object.entries(ROOM_PRESETS).map(([id,p])=>
    '<button type="button" class="btn" data-action="preview-room" data-room="'+id+'"><b>'+p.name+'</b><small>'+p.w+' × '+p.h+' マス</small><small>'+details[id]+'</small></button>'
  ).join('')+'</div><p class="note">タップで見積もり。確定後も床や壁を改築できるよ。</p>';
}
