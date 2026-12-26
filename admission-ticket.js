import { admissionKeepsake, VISITOR_MILESTONE } from './venue-growth.js';
import { currentShu, walkShuSprite } from './shu.js';
import { drawShuPortrait, petShu } from './shu-3d.js';
import { dateParts } from './simulation.js';

// The record lives with the hall. The pending presentation and the dog's
// reaction are transient, so switching halls or loading a save cannot replay
// an old celebration or carry one over to another hall.
export function ticketNotice(initial) {
  let last = initial.venueGrowth?.visits, pending = false;
  return (state, ready) => {
    const count = state.venueGrowth?.visits;
    if (last < VISITOR_MILESTONE && count >= VISITOR_MILESTONE) pending = true;
    last = count;
    if (!ready || !pending) return false;
    pending = false;
    return true;
  };
}

function ticketTime(minute) {
  if (minute === null) return '累計来館者数 10万人達成';
  const date = dateParts(minute);
  const pad = n => String(n).padStart(2,'0');
  return date.year+'年目　'+date.month+'月'+date.day+'日　'+pad(date.hour)+':'+pad(date.minute);
}

export function createAdmissionTicket() {
  const el = id => document.getElementById(id);
  const panel = el('souvenir'), hall = el('aquarium'), back = el('pass-return'), pet = el('pass-shu');
  const portrait = el('pass-canvas').querySelector('canvas'), pixel = el('pass-pixel');
  const note = el('pass-note'), label = pet.querySelector('.pass-pat');
  let dog, previous, patUntil = 0, lastSprite;

  function open(state, trigger) {
    const record = admissionKeepsake(state);
    if (!record || !panel.hidden || hall.inert) return false;
    previous = trigger || hall.querySelector('.pace [data-speed="1"]');
    dog = currentShu(state);
    el('pass-name').textContent = state.aquariumName || '潮音水族館';
    el('pass-rank').textContent = '★'.repeat(state.venueGrowth.rank);
    el('pass-unit').textContent = record.exact ? '人目' : '人';
    el('pass-date').textContent = record.exact ? ticketTime(record.minute) : '記録で確認できた来館者数';
    el('pass-status').textContent = state.speed ? '見ている間は一時停止' : 'ただいま一時停止中';
    back.textContent = trigger ? '集客に戻る　→' : '館に戻る　→';
    note.textContent = record.exact
      ? '館長、最初の水槽、覚えてる？\nふたりで10万人目をお迎えできたね。'
      : '記録に残っているだけで10万人。\nたくさんのお客さんに会えたね。';
    pet.removeAttribute('data-happy');
    label.textContent = 'なでなで ♡';
    patUntil = 0;
    hall.inert = true;
    panel.hidden = false;
    paint(performance.now());
    back.focus({preventScroll:true});
    return true;
  }

  function close() {
    panel.hidden = true;
    hall.inert = false;
    previous?.focus({preventScroll:true});
    previous = dog = null;
  }

  function paint(now) {
    if (dog) drawShuPortrait(portrait,dog,now);
    else portrait.parentElement.hidden = true;
    pixel.hidden = !portrait.parentElement.hidden;
    if (pixel.hidden) return;
    // Print the pixel mascot even when no advisor was hired. Do not adopt
    // a resident or change any settings just to show the ticket.
    const sprite = walkShuSprite({moving:false,activeSeconds:now<patUntil ? 3.68 : now/1000},0,1);
    if (lastSprite === sprite) return;
    const g = pixel.getContext('2d');
    g.clearRect(0,0,pixel.width,pixel.height);
    g.drawImage(sprite,0,0);
    lastSprite = sprite;
  }

  panel.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'Tab') {
      event.preventDefault();
      (document.activeElement===pet ? back : pet).focus({preventScroll:true});
    }
  });
  panel.addEventListener('click', event=>event.stopPropagation());
  back.addEventListener('click',close);
  pet.addEventListener('click',()=>{
    const now = performance.now();
    petShu(dog,now);
    patUntil = now+1650;
    pet.setAttribute('data-happy','');
    note.textContent = 'むぎゅむぎゅ、もふりん♡\n次のお客さんも、いっしょに迎えようね。';
    label.textContent = 'もう一回 ♡';
  });
  return {open, paint, get visible(){ return !panel.hidden; }};
}
