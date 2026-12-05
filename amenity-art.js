// Furniture for the open arcade and washroom, in the facility's local coordinates.
import { R, frame, fish, label, tiles, ink, deep, aqua, gold, gleam, pale, steel } from './venue-pixels.js';

const shell = '#eee2bf', coral = '#d77469', coralShadow = '#994f58';
const navy = '#333957', violet = '#6e6695', lilac = '#bcacd2', mint = '#70cbbd';

function pixelStamp(g, pattern, x, y, size, colors) {
  pattern.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (colors[row[i]]) R(g, x + i * size, y + j * size, size, size, colors[row[i]]);
    }
  });
}

// Small soft toys recognizable through the prize machine's glass.
const octopus = ['..hhh..', '.hppph.', 'hppppph', 'hpqpqph', '.ppppp.', 'pp.p.pp'];
const whale = ['......h.', '..hhhhp.', '.hppppp.', 'hpqppphh', '.plllp..', '..lll...'];
function toys(g, w, h) {
  const size = Math.max(1, Math.min(2, Math.floor((w - 6) / 20), Math.floor((h - 6) / 10)));
  pixelStamp(g, whale, w * .13, h - size * 6 - 3, size,
    { h:'#4897a7', p:'#8ad3d2', l:'#f0dfb5', q:ink });
  pixelStamp(g, octopus, w * .51, h - size * 6 - 2, size,
    { h:'#aa5982', p:'#ed98a3', q:ink });
}
function craneGlass(g, w, h, face) {
  if (face === 'top') {
    frame(g, 0, 0, w, h, coralShadow, shell, '#86bab9', 2);
    return;
  }
  frame(g, 0, 0, w, h, '#844e5d', shell, '#346476', 3);
  R(g, 4, 3, w - 8, 2, '#8ad1cc');
  R(g, 4, h * .68, w - 8, h * .24, '#456d83');
  const x = Math.round(w * (face === 'side' ? .63 : .45));
  R(g, x - 2, 4, 4, 4, steel);
  R(g, x, 6, 1, h * .23, '#e0e7d3');
  const y = Math.round(h * .23 + 6);
  R(g, x - 3, y, 7, 2, pale);
  R(g, x - 4, y + 2, 2, 4, steel);
  R(g, x + 3, y + 2, 2, 4, steel);
  R(g, x - 3, y + 6, 2, 1, pale);
  R(g, x + 2, y + 6, 2, 1, pale);
  toys(g, w, h);
  R(g, 3, h - 3, w - 6, 2, '#ceb99d');
  R(g, w - 9, 7, 2, h * .26, '#83c6cb');
  R(g, w - 7, 6, 1, h * .11, '#c9ddd4');
}
function craneBase(g, w, h, face) {
  frame(g, 0, 0, w, h, coralShadow, shell, coral, 2);
  if (face === 'front') {
    frame(g, w * .12, h * .33, w * .54, h * .44, '#813e50', shell, ink, 2);
    R(g, w * .15, h * .4, w * .48, 2, '#697683');
    frame(g, w * .74, h * .21, w * .14, h * .42, coralShadow, gleam, steel);
    R(g, w * .79, h * .29, 2, 3, ink);
  } else {
    R(g, w * .1, h * .56, w * .80, 2, shell);
    for (let i = 0; i < 3; i++) R(g, w * .18 + i * 4, h * .29, 2, 3, gleam);
  }
}
function marquee(g, w, h, face, fill, accent, title) {
  frame(g, 0, 0, w, h, navy, accent, fill, 2);
  if (face === 'top') {
    R(g, 3, 3, w-6, 1, accent);
    for(let i=0;i<4;i++) R(g,w*.57+i*3,h*.28,1,h*.44,navy);
  } else if (face === 'front' || face === 'back') {
    const size = Math.max(1, Math.min(2, Math.floor((w-8) / (title.length * 4)), Math.floor((h-3)/5)));
    label(g, title, w / 2, (h - size * 5) / 2, size, shell);
    R(g, 3, h*.45, 2, 2, gleam);
    R(g, w-5, h*.45, 2, 2, gleam);
  }
}
function cabinetShell(g, w, h, face) {
  frame(g, 0, 0, w, h, ink, lilac, navy, 2);
  if (face === 'front') {
    frame(g, w * .20, h * .21, w * .60, h * .54, '#181f34', violet, '#42435e');
    R(g, w * .33, h * .37, w * .25, 2, '#a0aab1');
  } else {
    for (let i = 0; i < 3; i++) {
      R(g, w * (.14 + i * .22), h * (.57 - i * .12), w * .23, 3, i === 1 ? mint : violet);
    }
    if (face === 'back') {
      for (let i = 0; i < 3; i++) R(g, w * .19, h * .18 + i * 3, w * .53, 1, steel);
    }
  }
}
function fishingScreen(g, w, h, face) {
  if (face !== 'front') {
    cabinetShell(g, w, h, face);
    if (face === 'side') fish(g, w * .18, h * .30, Math.min(w * .035, h * .037), mint);
    return;
  }
  frame(g, 0, 0, w, h, ink, lilac, navy, 2);
  frame(g, 3, 2, w - 6, h - 4, '#2e233d', '#8b88a6', '#327e9a', 2);
  R(g, 5, 5, w - 10, h * .18, '#69b8b5');
  R(g, 7, 5, w * .22, 1, shell);
  R(g, w * .70, h * .16, 1, h * .28, '#e3d29f');
  R(g, w * .70 - 3, h * .44, 4, 1, gleam);
  const size=Math.min(w / 39, h / 25);
  fish(g, w * .19, h * .39, size, '#efb470');
  R(g,w*.19+6*size,h*.39+3*size,2*size,5*size,'#f3dcb0');
  R(g,w*.19+10*size,h*.39+3*size,2*size,4*size,'#c67a5e');
  R(g,w*.19+3*size,h*.39+4*size,size,size,ink);
  R(g,w*.76,h*.52,2,2,'#98d3ce');
  for (let i = 0; i < 5; i++) {
    R(g, w * .13 + i * w * .14, h * .80 - i % 2 * 2, 3, 2, '#73bc98');
  }
}
function controller(g, w, h, face) {
  frame(g, 0, 0, w, h, ink, lilac, violet);
  if (face !== 'top') return;
  R(g, w * .23, h * .35, 5, 5, navy);
  R(g, w * .23 + 1, h * .35 - 2, 3, 4, coral);
  R(g, w * .23 + 1, h * .35 - 2, 2, 1, shell);
  R(g, w * .63, h * .45, 4, 3, gleam);
  R(g, w * .78, h * .35, 4, 3, mint);
}
function prizeDesk(g, w, h, face) {
  frame(g, 0, 0, w, h, '#324956', '#86acaa', '#497c84', 2);
  if (face === 'front') {
    frame(g, w*.08, h*.18, w*.84, h*.62, deep, gold, '#285062');
    const size = Math.max(1, Math.min(2, Math.floor(w / 35), Math.floor(h / 11)));
    label(g, 'PRIZE', w*.5, h*.48 - size * 2.5, size, gleam);
  } else if (face === 'back') {
    frame(g, w*.10, h*.22, w*.8, h*.56, deep, pale, '#40525d');
    R(g, w*.12, h*.48, w*.76, 2, gold);
  }
}
function washTile(g, w, h, face) {
  tiles(g, w, h, face === 'top' ? '#d2d4be' : '#aebfb4');
  if (face !== 'top') {
    R(g, 0, h*.13, w, 3, '#5d9c9d');
    R(g, 0, h - 4, w, 4, '#69918f');
  }
}
function cubicle(g, w, h, face) {
  frame(g, 0, 0, w, h, '#385b63', '#cbd7bf', '#739a99', 2);
  if (face === 'top') return;
  R(g, 0, h*.78, w, h*.15, '#5f898e');
  R(g, 0, h*.78, w, 2, '#98b5aa');
  R(g, 3, h*.16, w-6, 1, '#8eaead');
  R(g, 3, h*.19, w-6, 1, '#81a6a4');
  if (face === 'front') {
    frame(g, 3, 3, w - 6, h - 6, '#496c71', '#a3bbb1', '#7faaa7');
    for (let i = 0; i < 3; i++) R(g, w*.22, h*.19+i*3, w*.56, 1, '#4e7379');
    frame(g, w*.72, h*.53, 6, 6, '#526667', pale, '#657c78');
    R(g, w*.72 + 1, h*.53+1, 4, 2, '#cbd9a5');
    R(g, w*.65, h*.60, w*.17, 2, shell);
    R(g, w*.68, h*.60+2, w*.15, 1, '#4e6567');
  }
}
function porcelain(g,w,h,face) {
  R(g,0,0,w,h,face==='top'?'#e4e3cf':'#acc1b9');
  if(face==='top'){
    frame(g,w*.16,h*.14,w*.68,h*.74,'#9bada7','#f2efdc','#b5d2c8',2);
    R(g,w*.37,h*.24,w*.26,2,'#9ebbb5');
  }else { R(g,0,0,w,2,'#e2e7d0'); R(g,0,h-2,w,2,'#93aaa4'); }
}
function mirror(g, w, h, face) {
  if (face === 'front') {
    frame(g, 0, 0, w, h, '#47696e', shell, '#7bb4be', 3);
    for (let j = 0; j < 5; j++) {
      const x = w * .11 + 3*j, y = h * .46 - 3*j;
      R(g, x, y, 7, 3, '#b9d9d5');
      R(g, x+6, y+5, 5, 2, '#92c6cd');
    }
    R(g, 3, h - 5, w - 6, 2, '#86a9a7');
  } else {
    washTile(g, w, h, face);
  }
}
function vanity(g, w, h, face) {
  frame(g, 0, 0, w, h, '#466870', '#b5cebe', '#688c8e', 2);
  if (face === 'front') {
    R(g, w * .49, 2, 1, h - 4, '#456c74');
    R(g, w * .36, h * .25, 4, 1, pale);
    R(g, w * .56, h * .25, 4, 1, pale);
  }
}
function basin(g, w, h, face) {
  R(g, 0, 0, w, h, face === 'top' ? '#dedfc9' : '#acbfb8');
  R(g, 0, 0, w, 2, '#faf0d4');
  if (face !== 'top') return;
  const x = w * .12, y = h * .22, bw = w * .74, bh = h * .62;
  R(g, x+3, y, bw-6, bh, '#aabbb3');
  R(g, x, y+2, bw, bh-4, '#aabbb3');
  R(g, x+3, y+2, bw-6, bh-5, '#b8d6cd');
  R(g, x+4, y+bh-4, bw-8, 2, '#eef0d7');
  R(g, x+bw*.5, y+bh*.59, 2, 2, '#718888');
}
function restroomSign(g, w, h, face) {
  frame(g, 0, 0, w, h, deep, shell, '#387a85', 2);
  if (face !== 'front' && face !== 'back') return;
  const size = Math.max(1, Math.min(3, Math.floor((h-4)/5), Math.floor((w-6)/8)));
  label(g, 'WC', w / 2, (h - size * 5) / 2, size, '#f3efcc');
}

export const amenityPaints = {
  craneGlass, craneBase, cabinetShell, fishingScreen, controller, prizeDesk, washTile, cubicle,
  mirror, vanity, basin, restroomSign, porcelain,
  arcadeSeat:(g,w,h,f)=>frame(g,0,0,w,h,navy,lilac,f==='top'?'#9080ad':violet,2),
  craneMarquee: (g,w,h,f) => marquee(g,w,h,f,coralShadow,'#edb99c','CLAW'),
  fishMarquee: (g,w,h,f) => marquee(g,w,h,f,violet,mint,'FISH'),
};

export function buildAmenity(type, part, next=()=>{}) {
  if (type === 'arcade') {
    // Two freestanding machines and a redemption counter leave a clear space between them.
    part(.045,.055,0,.31,.33,.50,'craneBase');
    part(.045,.055,.50,.31,.30,.92,'craneGlass');
    part(.038,.049,1.42,.324,.318,.19,'craneMarquee');
    part(.055,.35,.47,.29,.10,.08,'controller');

    next();
    part(.647,.085,0,.30,.34,.53,'cabinetShell');
    part(.663,.095,.53,.268,.25,.38,'cabinetShell');
    part(.635,.30,.82,.323,.15,.10,'controller');
    part(.695,.365,.92,.024,.03,.07,'brass');
    part(.685,.352,.99,.045,.055,.054,'craneBase');
    part(.650,.07,.91,.30,.24,.63,'fishingScreen');
    part(.641,.065,1.54,.32,.27,.18,'fishMarquee');
    next();
    part(.746,.53,0,.10,.13,.04,'plinth');
    part(.78,.562,.04,.033,.06,.22,'tillBase');
    part(.721,.508,.26,.15,.17,.085,'arcadeSeat');

    next();
    part(.35,.77,0,.33,.18,.61,'prizeDesk');
    part(.34,.76,.61,.35,.20,.065,'marble');
    part(.395,.818,.675,.084,.076,.047,'tillBase');
    part(.399,.796,.722,.078,.035,.10,'register');
    part(.586,.812,.675,.05,.068,.025,'paper');
  } else if (type === 'toilet') {
    // Full-height partitions surround the cubicle even when seen from its rear or sides.
    part(.035,.05,0,.455,.58,.065,'washTile');
    part(.17,.12,.065,.18,.10,.45,'basin');
    part(.195,.215,.065,.13,.18,.20,'vanity');
    part(.16,.207,.265,.20,.235,.095,'porcelain');
    part(.035,.05,.065,.455,.045,1.48,'washTile');
    part(.035,.095,.065,.035,.485,1.48,'cubicle');
    part(.455,.095,.065,.035,.485,1.48,'cubicle');
    part(.055,.58,.065,.420,.05,1.48,'cubicle');
    part(.165,.580,1.545,.20,.05,.19,'restroomSign');

    part(.49,.08,0,.46,.06,1.49,'washTile');
    part(.55,.141,.85,.34,.033,.54,'mirror');
    part(.53,.16,.04,.38,.28,.48,'vanity');
    part(.51,.15,.52,.42,.30,.095,'basin');
    part(.68,.18,.615,.027,.08,.10,'tillBase');
    part(.676,.198,.715,.035,.093,.031,'marble');
    part(.854,.18,.615,.038,.053,.080,'vanity');
    part(.860,.185,.695,.026,.035,.030,'marble');
  }
}
