// The map owns the milestones. The receipt, sound and animation never change
// the save, the ledger or the focus of the next tap.
import { playDirectorCue } from './director-audio.js';
import { rankSoundEnabled } from './venue-honors.js';
import { stampIcon } from './stamp-book.js';

const awards = {
  entrance:   { stamp:'gate', cue:'correct', short:true },
  counter:    { stamp:'desk', cue:'serve', short:true },
  tank:       { stamp:'tank', cue:'combo3' },
  fish:       { stamp:'fish', cue:'perfect' },
  open:       { stamp:'open', cue:'combo5' },
  guest:      { stamp:'guest', cue:'combo5' },
  collection: { stamp:'collection', cue:'combo10' },
  daily:      { cue:'combo3' }
};

// Daily attendance thresholds earn a gold fish medallion. Permanent stamps
// always show the exact pin the player can then wear from the stamp book.
function dailyMedal() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=26;
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d');
  function disk(r,lit,shade) {
    for(let j=-r;j<=r;j++){
      const half=Math.floor(Math.sqrt(r*r-j*j));
      g.fillStyle=j<0 ? lit : shade;
      g.fillRect(13-half,13+j,half*2+1,1);
    }
  }
  disk(12,'#11243d','#11243d');
  disk(11,'#ffe687','#bf6e2c');
  disk(10,'#fffbdb','#ffbf49');
  disk(9,'#b66824','#ffe687');
  disk(8,'#ffbf49','#f7a63a');
  const relief={k:'#99501e', w:'#fffbdb', a:'#ffe687', r:'#efa03a'};
  const fish=[
    '.....kkkk........',
    '...kkwaarkk....kk',
    '..kaarwaawrk..kak',
    '.kaaaawaaawrkkwak',
    'kaakaarwaarwaaaak',
    'kaaaaarwaawakkwrk',
    '.kwwwwwaarwk..krk',
    '..krrrwarkk....kk',
    '...kkkrak........',
    '......kkk........'
  ];
  fish.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      if(row[i]==='.') continue;
      g.fillStyle=relief[row[i]];
      g.fillRect(5+i,8+j,1,1);
    }
  });
  return canvas;
}

let pending, ribbon, timer, shownAt;
const busy = '#panel:not(:empty), #draftbar:not([hidden]), #walk-layer:not([hidden]), '
  +'#venue-honor:not([hidden]), #display-message:not([hidden]), #closure-screen:not([hidden]), '
  +'#tools-toggle[aria-expanded="true"]';

export function clearHarborReward() {
  clearTimeout(timer);
  timer=null;
  pending=null;
  ribbon?.remove();
  ribbon=null;
}

function nextReward() {
  ribbon?.remove();
  ribbon=null;
  timer=null;
  if(!pending) return;
  if(document.hidden || pending.until<performance.now()){
    pending=null;
    return;
  }
  if(document.querySelector(busy)){
    timer=setTimeout(nextReward,240);
    return;
  }
  const {id,kind,title,detail,tier}=pending, award=awards[kind];
  pending=null;
  shownAt=performance.now();
  const duration=award.short ? 1120 : 1640;
  ribbon=document.createElement('div');
  ribbon.id='harbor-reward';
  ribbon.setAttribute('role','status');
  ribbon.style.setProperty('--reward-duration',duration+'ms');
  const emblem=document.createElement('div');
  emblem.className='harbor-emblem';
  if(id || award.stamp) emblem.innerHTML=stampIcon(id || award.stamp);
  else emblem.append(dailyMedal());
  const label=document.createElement('strong');
  label.textContent=title;
  ribbon.append(emblem,label);
  if(detail){
    const description=document.createElement('span');
    description.textContent=detail;
    ribbon.append(description);
  }
  document.getElementById('world-wrap').append(ribbon);
  if(rankSoundEnabled()){
    const cue=kind==='daily' && tier>=2 ? (tier>=3 ? 'combo10' : 'combo5') : award.cue;
    playDirectorCue(cue);
    if(kind==='guest') playDirectorCue('coins');
  }
  timer=setTimeout(nextReward,duration);
}

export function showHarborReward({id,kind,title,detail,tier=1}) {
  if(!Object.hasOwn(awards,kind) || !title || document.hidden) return;
  // In fast-forward or when a single action earns multiple stamps, avoid
  // a backlog of old messages. Every stamp remains visible in the book.
  pending={id,kind,title,detail,tier,until:performance.now()+15000};
  if(ribbon){
    clearTimeout(timer);
    timer=setTimeout(nextReward,Math.max(0,shownAt+810-performance.now()));
  } else if(!timer) nextReward();
}
