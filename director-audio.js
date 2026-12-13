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
  if (!gainLevel()) {pending=[];syncCookingAudio([]);}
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
      pans.clear();beds.clear();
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
    pending=[];unlocking=null;syncCookingAudio([]);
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
  bark(){texture(1050,.9,.16,0,.24);pluck(295,135,0,.19,.19);pluck(575,235,.012,.13,.07);},
  arrival(){ring(1046.5,0,.22);ring(784,.105,.24);},
  issue(){texture(1600,.8,.16,0,.3);pluck(175,260,.03,.1);pluck(340,285,.14,.06);},
  scan(){ring(1770,.01,.095);},
  register(){pluck(124,68,0,.08);ring(1244,.065,.12);},
  hand(){texture(1250,.7,.13,0,.18);pluck(440,560,.055);},
  grill(){texture(1700,.65,.57,0,.37);texture(3600,1.1,.14,.17,.23);},
  fryer(){texture(2800,.65,.49,0,.34);pluck(260,620,.06,.055);pluck(340,760,.19,.05);pluck(210,510,.31,.065);},
  stove(){[.01,.14,.23,.36].forEach((t,i)=>pluck(170+i*20,350+i*60,t,.085,.145));texture(840,.8,.44,0,.08);},
  drink(){texture(2600,.8,.31,0,.17);pluck(450,720,.03,.22,.085);},
  take(){texture(1060,.83,.10,0,.16);pluck(195,107,.026,.085,.13);},
  flip(){texture(2300,1.6,.16,0,.31);ring(1930,.026,.10,.055);pluck(167,68,.16,.09,.2);texture(3940,.62,.45,.17,.42);},
  stir(){[0,.13,.28].forEach((t,i)=>{texture(680+i*170,.6,.2,t,.26);pluck(138,290,t,.06,.086);});ring(1250,.35,.09,.05);},
  drain(){texture(3900,.68,.38,0,.24);[.13,.23,.35].forEach((t,i)=>note('sine',500+170*i,1020+180*i,t,.06,.09));},
  ice(){[0,.056,.14].forEach((t,i)=>{ring(2070+210*i,t,.156,.12);ring(3100-180*i,t,.096,.05);});},
  pour(){texture(1150,.83,.45,0,.23);[0,.065,.1,.17,.23,.29].forEach((t,i)=>note('sine',276+i*65,620+i*120,t,.07,.11));},
  season(){[0,.10,.21].forEach(t=>texture(5400,.85,.09,t,.24));},
  plate(){pluck(174,75,0,.086,.15);ring(1220,.034,.15,.09);ring(1860,.04,.12,.054);},
  almost(){pluck(600,780,0,.085,.085);ring(1046,.085,.1,.06);},
  urgent(){ring(988,0,.08,.13);ring(1568,.092,.12,.12);},
  ready(){ring(1318.5,0,.19);ring(1318.5,.16,.26,.105);},
  serve(){cues.plate();pluck(523,523,0,.1);ring(784,.08,.17);},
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

// Layer short transients over a continuous pan, oil, broth or soda bed.
// Circular writes carry the decay of individual pops over the loop boundary.
export function cookingSamples(station){
  const rate=24000,n=rate*4,pcm=new Float32Array(n);
  let seed=3691;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const grill=station==='grill',oil=station==='fryer',pour=station==='drink';
  let last=0,low=0,slow=0;
  for(let i=0;i<n;i++){
    const white=random()*2-1;
    low+=.42*(white-low);slow+=.09*(white-slow);
    const breath=1+.16*Math.sin(2*Math.PI*3*i/n)+.11*Math.sin(2*Math.PI*17*i/n);
    pcm[i]=breath*(grill ? .054*(white-last)+.085*(low-slow):oil ? .093*(white-slow)+.07*low:
      pour ? .054*(low-slow)+.02*white:.12*slow);
    last=white;
  }
  const bursts=grill?510:oil?880:pour?410:190;
  for(let i=0;i<bursts;i++){
    const at=Math.floor(random()*n),size=random(),crackle=grill||oil&&random()<.66;
    const hz=crackle?1700+random()*5100:pour?550+random()*1950:oil?310+random()*680:130+random()*450;
    const span=Math.floor(rate*(crackle ? .004+size*.014:.018+size*.052));
    const peak=(.022+.21*size**4)*(oil ? .74:1);
    let angle=0;
    for(let j=0;j<span;j++){
      const t=j/span;
      angle+=Math.PI*2*hz*(1+t*(crackle?-.24:.69))/rate;
      const tone=crackle?(random()*2-1)+.42*Math.sin(angle):Math.sin(angle)+.17*Math.sin(angle*2);
      pcm[(at+j)%n]+=peak*tone*(1-t)**4*Math.min(1,j/(crackle?3:18));
    }
  }
  for(let i=0;i<n;i++)pcm[i]=.61*Math.tanh(pcm[i]*1.95);
  return pcm;
}
const pans=new Map(),beds=new Map();
export function syncCookingAudio(stations){
  const active=new Set(gainLevel()&&!hidden()&&context?.state==='running'?stations:[]);
  const level=.86/Math.sqrt(Math.max(1,active.size));
  for(const [station,voice] of pans){
    const {source,gain}=voice;
    if(!active.has(station)){
      gain.gain.setTargetAtTime(0,context.currentTime,.017);
      source.stop(context.currentTime+.095);
      pans.delete(station);
    }else if(voice.level!==level){
      gain.gain.setTargetAtTime(level,context.currentTime,.05);voice.level=level;
    }
  }
  for(const station of active){
    if(pans.has(station))continue;
    if(!beds.has(station)){
      const data=cookingSamples(station),buffer=context.createBuffer(1,data.length,24000);
      buffer.getChannelData(0).set(data);beds.set(station,buffer);
    }
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=beds.get(station);source.loop=true;
    gain.gain.value=0;gain.gain.setTargetAtTime(level,context.currentTime,.042);
    source.connect(gain);gain.connect(master);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(0,Math.random()*source.buffer.duration);
    pans.set(station,{source,gain,level});
  }
}
