// Short, local instrument voices for the three workplaces. Clock ticks may play an
// arrival or a ready bell only after a gesture has unlocked the shared audio bus.
const key = 'shuu-aquarium-game:director-audio';
const legacyKey = 'shuu-aquarium-game:kitchen-sound';
let settings = {enabled:false, volume:.55};
let context, master, noise;
try {
  const saved = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null');
  if (saved && typeof saved.enabled === 'boolean' && Number.isFinite(saved.volume)) {
    settings = {enabled:saved.enabled, volume:Math.max(0,Math.min(1,saved.volume))};
  } else {
    settings.enabled = globalThis.localStorage?.getItem(legacyKey) === 'on';
  }
} catch {}

export function directorAudioSettings() { return {...settings}; }
export function setDirectorAudioSettings(next = {}) {
  if (typeof next.enabled === 'boolean') settings.enabled = next.enabled;
  if (Number.isFinite(next.volume)) settings.volume = Math.max(0, Math.min(1, next.volume));
  if (master) master.gain.value = settings.enabled ? settings.volume : 0;
  try { globalThis.localStorage?.setItem(key, JSON.stringify(settings)); } catch {}
  return directorAudioSettings();
}

export function primeDirectorAudio() {
  if (!settings.enabled) return;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return;
  try {
    if (!context) {
      context = new Context();
      master = context.createGain();
      master.gain.value = settings.volume;
      master.connect(context.destination);
    }
    if (context.state === 'suspended' || context.state === 'interrupted') context.resume().catch(()=>{});
  } catch {}
}

function note(type,hz,end,delay,length,level) {
  const start=context.currentTime+delay;
  const voice=context.createOscillator(), gain=context.createGain();
  voice.type=type;
  voice.frequency.setValueAtTime(hz,start);
  voice.frequency.exponentialRampToValueAtTime(end,start+length);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(level,start+.007);
  gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  voice.connect(gain);gain.connect(master);
  voice.onended=()=>{voice.disconnect();gain.disconnect();};
  voice.start(start);voice.stop(start+length);
}

function texture(frequency,width,length,delay,level) {
  if (!noise) {
    noise=context.createBuffer(1,Math.ceil(context.sampleRate*.62),context.sampleRate);
    const data=noise.getChannelData(0);
    let seed=1989;
    for (let i=0;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=seed/2147483648-1;
    }
  }
  const at=context.currentTime+delay, source=context.createBufferSource();
  const band=context.createBiquadFilter(), gain=context.createGain();
  source.buffer=noise;band.type='bandpass';band.frequency.value=frequency;band.Q.value=width;
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(level,at+.018);
  gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  source.connect(band);band.connect(gain);gain.connect(master);
  source.onended=()=>{source.disconnect();band.disconnect();gain.disconnect();};
  source.start(at,0,length);
}

const ring=(hz,delay=0,duration=.16,level=.14)=>note('sine',hz,hz,delay,duration,level);
const pluck=(hz,end,delay=0,duration=.09,level=.13)=>note('triangle',hz,end,delay,duration,level);
const cues = {
  arrival(){ring(1046.5,0,.22);ring(784,.105,.24);},
  issue(){texture(1600,.8,.16,0,.3);pluck(175,260,.03,.1);pluck(340,285,.14,.06);},
  scan(){ring(1770,.01,.095);},
  register(){pluck(124,68,0,.08);ring(1244,.065,.12);},
  hand(){texture(1250,.7,.13,0,.18);pluck(440,560,.055);},
  grill(){texture(1700,.65,.57,0,.37);texture(3600,1.1,.14,.17,.23);},
  fryer(){texture(2800,.65,.49,0,.34);pluck(260,620,.06,.055);pluck(340,760,.19,.05);pluck(210,510,.31,.065);},
  stove(){[.01,.14,.23,.36].forEach((t,i)=>pluck(170+i*20,350+i*60,t,.085,.145));texture(840,.8,.44,0,.08);},
  drink(){texture(2600,.8,.31,0,.17);pluck(450,720,.03,.22,.085);},
  ready(){ring(1318.5,0,.19);ring(1318.5,.16,.26,.105);},
  serve(){pluck(523,523,0,.1);ring(784,.08,.17);},
  correct(){pluck(660,880,0,.095,.10);},
  wrong(){pluck(240,168,0,.11);pluck(164,122,.082,.105);},
  combo(){[659.3,830.6,987.8].forEach((hz,i)=>pluck(hz,hz,i*.065,.125,.10));},
  perfect(){[784,988,1175,1568].forEach((hz,i)=>ring(hz,i*.065,i===3?.24:.115,.11));},
  coins(){ring(1720,.025,.08,.10);ring(2150,.085,.14,.08);}
};

export function playDirectorCue(event) {
  if (!settings.enabled || settings.volume===0 || !master || context.state!=='running' || !Object.hasOwn(cues,event)) return;
  try { cues[event](); } catch {}
}
