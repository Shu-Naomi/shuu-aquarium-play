// Recognition never changes the ledger, the clock or the selected management screen.
import { rankPerk } from './publicity.js';
import { visitorSprite } from './life-art.js';

const SOUND_KEY='shuu-aquarium-game:rank-sound';
let audio=null, timer=0;
let sound=true;
try{sound=globalThis.localStorage?.getItem(SOUND_KEY)!=='off';}catch{}
export const rankSoundEnabled=()=>sound;
export function toggleRankSound(){
  sound=!sound;
  try{globalThis.localStorage?.setItem(SOUND_KEY,sound?'on':'off');}catch{}
  return sound;
}
export function primeRankSound(){
  if(!sound)return;
  const Context=globalThis.AudioContext || globalThis.webkitAudioContext;
  if(!Context)return;
  try{
    audio??=new Context();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function chime(){
  if(!sound || audio?.state!=='running')return;
  const start=audio.currentTime;
  for(const [step,hz] of [523.25,659.25,783.99,1046.50].entries()){
    const t=start+.095*step, tone=audio.createOscillator(), envelope=audio.createGain();
    tone.type='triangle';tone.frequency.value=hz;
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.exponentialRampToValueAtTime(.065,t+.018);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+(step===3?.5:.22));
    tone.connect(envelope);envelope.connect(audio.destination);
    tone.onended=()=>{tone.disconnect();envelope.disconnect();};
    tone.start(t);tone.stop(t+.53);
  }
}

export function clearVenueHonor(el){
  clearTimeout(timer);el.hidden=true;el.replaceChildren();
}
export function showVenueHonor(el,event){
  clearVenueHonor(el);
  const badge=document.createElement('b'), title=document.createElement('strong'), detail=document.createElement('span');
  badge.className='honor-medal';badge.textContent=event.level?'★'+event.level:'↑';badge.ariaHidden='true';
  title.textContent=event.heading;detail.textContent=event.detail;
  el.append(badge,title,detail);
  const note=[event.level?rankPerk(event.level):'',event.extra].filter(Boolean).join(' · ');
  if(note){const small=document.createElement('small');small.textContent=note;el.append(small);}
  el.hidden=false;
  if(event.level)chime();
  timer=setTimeout(()=>clearVenueHonor(el),event.level?4800:3000);
}
export function endingMarkup(){
  return '<article class="venue-ending"><div class="ending-picture" role="img" aria-label="青い大水槽を二人の子どもが見上げている"><img alt="" src="./assets/large-deep.webp"><canvas width="26" height="42"></canvas><canvas width="26" height="42"></canvas></div>'
    +'<div class="ending-copy"><div class="ending-stars" aria-label="五つ星">★★★★★</div><h3>あの日の水槽の前で</h3><strong data-ending-name></strong>'
    +'<p>水槽の前で、子どもが背伸びをした。「見て！　あの魚、またこっちに来たよ」</p>'
    +'<p>幼い頃、ガラスに手を寄せて魚を追ったこの場所に、いまは新しい小さな足音が響いている。</p>'
    +'<button class="btn primary" type="button" data-action="finance">経営を続ける</button></div></article>';
}
export function drawEnding(panel,name){
  panel.querySelector('[data-ending-name]').textContent=name;
  panel.querySelectorAll('.ending-picture canvas').forEach((canvas,i)=>{
    canvas.getContext('2d').drawImage(visitorSprite({skin:i===0?2:6},0,i===0?'back':'backLeft').image,0,0);
  });
}
