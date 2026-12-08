// Browser audio is unlocked by a real input gesture, including in an installed PWA.
const key = 'shuu-aquarium-game:director-audio';
const legacyKey = 'shuu-aquarium-game:kitchen-sound';
let settings = {enabled:true, volume:.55};
let context, master, noise, unlocking, installed=false;
let pending=[];
try {
  const saved = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null');
  const legacy = globalThis.localStorage?.getItem(legacyKey);
  if (typeof saved?.enabled === 'boolean') settings.enabled=saved.enabled;
  else if (legacy==='off' || legacy==='on') settings.enabled=legacy==='on';
  if (Number.isFinite(saved?.volume)) settings.volume=Math.max(0,Math.min(1,saved.volume));
} catch {}

const hidden = () => globalThis.document?.visibilityState==='hidden';
const gainLevel = () => settings.enabled ? settings.volume : 0;
export function directorAudioSettings() { return {...settings}; }

export function setDirectorAudioSettings(next = {}) {
  if (typeof next.enabled === 'boolean') settings.enabled=next.enabled;
  if (Number.isFinite(next.volume)) settings.volume=Math.max(0,Math.min(1,next.volume));
  if (!gainLevel()) pending=[];
  if (master) master.gain.value=gainLevel();
  try { globalThis.localStorage?.setItem(key,JSON.stringify(settings)); } catch {}
  return directorAudioSettings();
}

function flush() {
  if (!gainLevel() || hidden() || context?.state!=='running') return;
  const batch=pending, now=performance.now();
  pending=[];
  for (const {name,time} of batch) if (now-time<500) cues[name]();
}

export function primeDirectorAudio() {
  if (!gainLevel() || hidden()) return;
  const Context=globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context) return;
  try {
    if (!context || context.state==='closed') {
      context=new Context({latencyHint:'interactive'});
      noise=null;pending=[];unlocking=null;
      master=context.createGain();
      master.gain.value=gainLevel();
      master.connect(context.destination);
      context.addEventListener?.('statechange',flush);
    }
    if (context.state==='running') { flush();return; }
    // Touch activation can occur on release. Retry resume inside each trusted
    // gesture even if an earlier (pre-activation) request still awaits permission.
    const request=context.resume();
    unlocking=request;
    Promise.resolve(request).then(flush,()=>{}).finally(()=>{
      if (unlocking===request) unlocking=null;
    });
  } catch { unlocking=null; }
}

export function installDirectorAudioUnlock() {
  if (installed || !globalThis.document) return;
  installed=true;
  const unlock=e=>{ if (e.isTrusted) primeDirectorAudio(); };
  for (const type of ['pointerdown','pointerup','click','keydown']) {
    document.addEventListener(type,unlock,{capture:true,passive:true});
  }
  const hide=()=>{
    pending=[];unlocking=null;
    if (context?.state==='running') context.suspend().catch(()=>{});
  };
  document.addEventListener('visibilitychange',()=>{ if (hidden()) hide(); });
  globalThis.addEventListener('pagehide',hide);
}

function note(type,hz,end,delay,length,level) {
  const start=context.currentTime+delay;
  const voice=context.createOscillator(), gain=context.createGain();
  voice.type=type;
  voice.frequency.setValueAtTime(hz,start);
  voice.frequency.exponentialRampToValueAtTime(end,start+length);
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(level,start+.007);
  gain.gain.exponentialRampToValueAtTime(level*.48,start+length*.44);
  gain.gain.exponentialRampToValueAtTime(.0002,start+length);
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
  gain.gain.exponentialRampToValueAtTime(level*.53,at+length*.57);
  gain.gain.exponentialRampToValueAtTime(.0002,at+length);
  source.connect(band);band.connect(gain);gain.connect(master);
  source.onended=()=>{source.disconnect();band.disconnect();gain.disconnect();};
  source.start(at,0,length);
}

const ring=(hz,delay=0,duration=.16,level=.22)=>note('sine',hz,hz,delay,duration,level);
const pluck=(hz,end,delay=0,duration=.09,level=.21)=>note('triangle',hz,end,delay,duration,level);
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
  combo3(){[523,659,784].forEach((hz,i)=>pluck(hz,hz,i*.072,.16,.20));},
  combo5(){[659,784,988,1319].forEach((hz,i)=>ring(hz,i*.07,i===3?.27:.14,.18));},
  combo10(){[523,659,784,1046,1319,1568].forEach((hz,i)=>ring(hz,i*.06,i===5?.35:.13,.17));pluck(523,523,.30,.25,.15);},
  preview(){ring(784,0,.20);pluck(392,523,.20,.13);ring(1319,.34,.25);},
  perfect(){[784,988,1175,1568].forEach((hz,i)=>ring(hz,i*.065,i===3?.24:.115,.11));},
  coins(){ring(1720,.025,.08,.10);ring(2150,.085,.14,.08);}
};

export function playDirectorCue(event) {
  if (!gainLevel() || !master || hidden() || !Object.hasOwn(cues,event)) return;
  if (context.state==='running') { cues[event]();return; }
  // Do not lose the first tap's sound while the platform opens its output
  // device, or replay an old waiting line after an interruption.
  if (unlocking) {
    pending=pending.filter(cue=>cue.name!==event && performance.now()-cue.time<500).slice(-5);
    pending.push({name:event,time:performance.now()});
  }
}
