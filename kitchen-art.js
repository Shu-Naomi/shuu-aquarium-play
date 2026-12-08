// The same 32 × 24 food sprites appear on tickets, the hob and the pass.
const c = {ink:'#2c2935', edge:'#55372f', bread:'#b56b36', gold:'#eaa857', bun:'#f7cb76', light:'#fff0bc',
  brown:'#7f4835', meat:'#b75337', red:'#e86342', darkGreen:'#357144', green:'#82ae53', pale:'#ecf3df',
  steel:'#8daac0', plate:'#cddbd2', blue:'#4889ab', navy:'#39566f', teal:'#61c8d1', snow:'#f9fbdf'};

// Build curved silhouettes with integer scanlines, so each edge keeps a deliberate pixel step.
export function drawKitchenIcon(g, id, phase = 'stock') {
  const r = (x,y,w,h,color) => { g.fillStyle = color; g.fillRect(x,y,w,h); };
  const rows = (x,y,widths,color) => widths.forEach((w,i) => r(x - Math.floor(w / 2), y+i, w, 1, color));
  const dots = (points,color) => points.forEach(([x,y]) => r(x,y,1,1,color));
  const stripes = (points,color) => points.forEach(([x,y,w]) => r(x,y,w,1,color));
  const dish = () => {
    rows(16,15,[15,22,27,28,26,21,13], c.navy);
    rows(16,14,[12,20,25,28,26,22,14], c.steel);
    rows(16,14,[12,20,24,24,20,13],c.pale);
    stripes([[4,17,4],[8,19,6],[20,19,3]],c.light);
  };
  const steam = () => {
    stripes([[12,5,2],[13,4,2],[14,2,1],[21,4,2],[20,3,2],[20,1,1]], '#c5e5da');
  };
  const pan = () => {
    rows(14,11,[12,18,21,23,23,22,19,14,9],c.ink);
    rows(14,11,[12,17,20,20,19,15,9],c.steel);
    rows(14,12,[14,17,18,16,12],c.navy);
    stripes([[22,12,4],[24,11,4],[26,10,4],[28,9,3]],c.ink);
    stripes([[25,11,3],[28,10,2]],c.brown);
  };
  const burger = () => {
    dish();
    rows(16,14,[19,22,21,18,13],c.edge);
    rows(16,15,[19,20,16],c.gold);
    rows(16,13,[19,23,22,17],c.darkGreen);
    stripes([[5,14,4],[11,15,5],[20,14,6]], c.green);
    rows(16,11,[17,21,23,19],c.edge);
    stripes([[5,12,8],[14,12,5],[20,13,4]],c.meat);
    rows(16,5,[7,13,17,19,21,23,21], c.edge);
    rows(16,5,[6,12,16,18,20,20],c.bread);
    rows(15,5,[5,11,14,15,15],c.gold);
    dots([[10,8],[14,6],[19,7],[22,9],[15,8]],c.light);
  };
  const hotdog = () => {
    dish();
    rows(16,9,[15,20,24,26,27,25,22,18,11],c.edge);
    rows(16,9,[13,20,23,25,25,23,18,10],c.gold);
    rows(16,10,[14,18,22,22,18,11],c.bread);
    rows(16,10,[13,17,22,20,13],c.meat);
    stripes([[6,12,4],[9,11,3],[12,12,3],[14,13,3],[17,12,3],[19,11,4],[22,12,3]],c.bun);
    stripes([[7,15,5],[13,16,9],[20,9,3]],c.light);
  };
  const fries = () => {
    for (const [x,y,h] of [[6,5,10],[9,3,12],[12,6,9],[15,2,13],[18,5,11],[21,4,11],[24,7,8]]) {
      r(x,y,3,h,c.bread); r(x,y,2,h-2,c.gold); r(x,y,1,h-3,c.bun); r(x,y,2,1,c.light);
    }
    rows(16,12,[22,22,21,20,20,19,18,18,16],c.edge);
    rows(16,12,[20,19,19,18,18,17,16,15],c.red);
    stripes([[6,11,4],[10,12,3],[13,13,6],[19,12,3],[22,11,4]],c.bun);
    stripes([[7,15,3],[8,16,2],[8,17,2],[9,19,2]],c.meat);
    stripes([[14,16,5],[13,17,5],[15,18,3],[19,16,1]],c.light);
  };
  const drink = () => {
    rows(16,7,[16,18,16,16,16,15,15,14,14,13,13,12,12,11,8],c.navy);
    rows(16,8,[15,14,14,14,13,13,12,12,11,11,10,10,8],c.steel);
    rows(16,11,[12,12,12,11,11,10,10,9,9,8],c.blue);
    stripes([[10,12,10],[11,13,11],[12,14,5],[15,15,6]],c.teal);
    r(10,10,2,6,c.pale); r(11,16,1,3,c.pale);
    dots([[16,18],[18,15],[15,12],[19,17],[14,16]],c.light);
    stripes([[8,8,16],[10,9,12]],c.pale);
    r(18,3,2,6,c.red); r(19,2,6,2,c.red); r(18,4,1,4,c.light);
    r(12,7,4,2,c.snow); r(16,8,3,2,c.teal);
  };
  const curry = () => {
    dish();
    rows(16,9,[12,18,22,23,23,21,16,12],c.edge);
    rows(16,9,[11,17,20,21,21,17,10],c.bread);
    rows(11,7,[5,9,11,13,13,12,9,7],c.plate);
    rows(11,7,[4,8,10,12,11,9],c.snow);
    dots([[8,9],[12,8],[10,12],[15,11]],'#d8d4ad');
    stripes([[18,11,3],[21,13,3],[15,14,2]],c.gold);
    stripes([[19,11,2],[22,13,2]],c.red);
    stripes([[23,9,3],[24,10,3],[22,11,3]],'#b64647');
  };
  const ramen = () => {
    rows(16,8,[13,20,25,26,25,24,22,20,18,14,10,8,7],c.navy);
    rows(16,9,[18,24,24,23,21,19,16,12,8],c.pale);
    rows(16,8,[11,19,23,21,15,9],c.meat);
    stripes([[9,10,9],[12,11,10],[10,12,7],[16,13,5]],c.bun);
    rows(21,7,[3,6,7,7,5,2],c.snow); rows(21,9,[3,4,3],c.gold);
    dots([[7,9],[11,8],[8,11],[9,8],[12,10]],c.green);
    stripes([[6,13,3],[8,15,3],[11,16,7],[20,15,3]],c.blue); steam();
  };
  const pancake = () => {
    dish();
    rows(16,10,[11,16,20,22,23,22,20,16],c.edge);
    rows(16,10,[10,15,19,21,21,20,16],c.gold);
    rows(16,8,[10,16,20,22,22,19,15],c.brown);
    rows(16,8,[9,15,18,20,20,17],c.bread);
    stripes([[10,10,2],[12,9,2],[16,9,2],[19,10,2],[13,11,4],[12,12,6],[13,13,4]],c.light);
    stripes([[7,14,4],[8,15,2],[23,13,2],[22,14,2],[22,15,1]],'#a85229');
  };
  if (phase === 'waiting') {
    dish();
    if (id === 'deep-blue-soda') {
      rows(16,5,[5,5,6,8,10,12,12,12,12,12,12,10,8],c.navy);
      r(13,3,6,3,c.gold); r(12,11,8,5,c.blue); r(13,12,2,3,c.teal); r(12,9,3,1,c.pale);
    } else if (id === 'fries' || id === 'ramen') {
      for (let i=0;i<4;i++) {
        r(6+i*3,8+i,11,2,c.bread); r(6+i*3,8+i,10,1,c.bun);
        if (id === 'ramen') { r(14+i*2,9+i,2,4,c.gold); r(10+i*2,12+i,4,1,c.bun); }
      }
    } else if (id === 'aquarium-curry') {
      rows(16,8,[15,18,18,18,18,17,15,12],c.navy);
      rows(16,8,[13,16,16,15,15,14,11],c.steel);
      rows(16,7,[9,14,15,12,8],c.brown); stripes([[10,8,3],[16,8,2],[18,9,2]],c.gold);
      r(5,10,3,2,c.navy);r(24,10,3,2,c.navy);
    } else {
      const widths = id === 'hotdog' ? [12,16,19,20,16,11] : [5,11,15,16,17,16,14,9];
      const color = id === 'paw-pancake' ? c.bun : id === 'hotdog' ? c.meat : '#ce8372';
      rows(16,8,widths,c.brown);rows(16,8,widths.map(w=>w-2),color);
      dots([[11,11],[15,10],[18,12],[13,13],[20,11]],id === 'paw-pancake' ? c.light : '#efa586');
    }
    return;
  }
  const burnt = phase === 'burnt';
  const cooking = ['heating','turn','ready','burnt'].includes(phase);
  if (cooking && ['hamburger','hotdog','paw-pancake','fries'].includes(id)) {
    pan();
    if (id === 'fries') {
      const food = burnt ? c.edge : phase === 'ready' ? c.gold : c.bun;
      stripes([[8,12,8],[10,13,10],[7,14,8],[12,15,7],[9,11,6]],food);
    } else {
      const base = burnt ? c.ink : phase === 'ready' ? c.bread : id === 'paw-pancake' ? c.bun : '#cf8069';
      const w = id === 'hotdog' ? [12,15,16,13] : [5,10,14,15,15,12,7];
      rows(14,8,w,burnt ? c.edge : c.brown); rows(14,8,w.map(n=>n-2),base);
      stripes([[10,10,2],[14,11,2],[17,10,2]], burnt ? '#575057' : c.brown);
    }
    if (phase !== 'heating') steam();
  } else {
    const draw = {'aquarium-curry':curry, hamburger:burger, hotdog, fries, 'deep-blue-soda':drink, ramen, 'paw-pancake':pancake}[id];
    if (draw) draw();
    if (cooking && id !== 'deep-blue-soda') steam();
    if (burnt) {
      if (id === 'deep-blue-soda') { r(7,11,2,8,c.teal); r(5,20,7,1,c.blue); }
      else { stripes([[11,12,6],[12,13,4],[19,12,4]],c.edge); }
    }
  }
}

const sprites = new Map();
export function kitchenIcon(id, phase = 'stock') {
  const key = id + '/' + phase;
  if (!sprites.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 24;
    drawKitchenIcon(canvas.getContext('2d'), id, phase);
    sprites.set(key, canvas.toDataURL('image/png'));
  }
  return sprites.get(key);
}

const soundKey = 'shuu-aquarium-game:kitchen-sound';
let kitchenAudio, volume, fryingNoise, soundOn = false;
try { soundOn = globalThis.localStorage?.getItem(soundKey) === 'on'; } catch {}
export const kitchenSoundEnabled = () => soundOn;
export function toggleKitchenSound() {
  soundOn = !soundOn;
  if (volume) volume.gain.value = soundOn ? 1 : 0;
  try { globalThis.localStorage?.setItem(soundKey, soundOn ? 'on' : 'off'); } catch {}
  return soundOn;
}

function kitchenTone(hz, endHz, offset, duration, level) {
  const now = kitchenAudio.currentTime + offset;
  const tone = kitchenAudio.createOscillator(), envelope = kitchenAudio.createGain();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(hz, now);
  tone.frequency.exponentialRampToValueAtTime(endHz, now + duration);
  envelope.gain.setValueAtTime(.0001, now);
  envelope.gain.exponentialRampToValueAtTime(level, now + .008);
  envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
  tone.connect(envelope); envelope.connect(volume);
  tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
  tone.start(now); tone.stop(now + duration);
}

function sizzle(station) {
  if (!fryingNoise) {
    const length = Math.ceil(kitchenAudio.sampleRate * .26);
    fryingNoise = kitchenAudio.createBuffer(1, length, kitchenAudio.sampleRate);
    const noise = fryingNoise.getChannelData(0);
    for (let i=0;i<length;i++) noise[i] = Math.random() * 2 - 1;
  }
  const source = kitchenAudio.createBufferSource(), filter = kitchenAudio.createBiquadFilter(), envelope = kitchenAudio.createGain();
  const now = kitchenAudio.currentTime;
  source.buffer = fryingNoise;
  filter.type = 'bandpass'; filter.frequency.value = station === 'fryer' ? 2900 : 1900; filter.Q.value = .65;
  envelope.gain.setValueAtTime(.0001, now);
  envelope.gain.exponentialRampToValueAtTime(.14, now + .025);
  envelope.gain.exponentialRampToValueAtTime(.0001, now + .26);
  source.connect(filter); filter.connect(envelope); envelope.connect(volume);
  source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
  source.start(now);
}

// Invoked by a successful tap. The clock, notifications and simulation never open audio.
export function playKitchenSound(action, station) {
  if (!soundOn || !['start','collect','serve'].includes(action)) return;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return;
  try {
    if (!kitchenAudio) {
      kitchenAudio = new Context(); volume = kitchenAudio.createGain(); volume.connect(kitchenAudio.destination);
    }
    if (kitchenAudio.state === 'suspended') kitchenAudio.resume().catch(() => {});
    if (action === 'serve') {
      kitchenTone(659, 659, 0, .11, .05); kitchenTone(880, 880, .085, .19, .04);
    } else if (action === 'collect') {
      kitchenTone(1280, 810, 0, .085, .035);
    } else if (station === 'grill' || station === 'fryer') {
      sizzle(station);
    } else {
      const hz = station === 'drink' ? 370 : 205;
      kitchenTone(hz, hz * 1.5, 0, .075, .047); kitchenTone(hz * 1.3, hz * 1.65, .06, .10, .03);
    }
  } catch {}
}
