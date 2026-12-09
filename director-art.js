// Service views use the same eight hair, coat and accessory palettes as the
// guests in the gallery. Anchor at the feet so children stand on the same floor.
import { visitorIsChild } from './visitor-age.js';
import { R, polygon } from './venue-pixels.js';

const looks = [
  ['#203046','#405372','#326182','#77acc0','#f4c59b','#b47e65','#304866','#bf9360'],
  ['#402d3a','#784b4e','#ad4d61','#f2a49a','#f8cfac','#c38d77','#543c54','#edc872'],
  ['#372e39','#79513e','#ad6740','#ffc77f','#f1b484','#b6755b','#344762','#f1c872'],
  ['#25383f','#50635f','#427e77','#98d8bb','#ab795d','#815341','#3b4d5c','#b69762'],
  ['#574655','#a08b92','#745e8d','#c8acca','#f2bd96','#bd836f','#50536b','#b18b70'],
  ['#443b47','#745647','#c5a260','#ffe3a1','#dfad80','#a17558','#505978','#7d97ac'],
  ['#2c3651','#536583','#496e9b','#a0c3df','#dfae89','#a07564','#474767','#f3b96f'],
  ['#493532','#845743','#738250','#c0ca8a','#b58160','#875e46','#48565a','#c4a165']
];
const outline = '#202d3b';
const portraits = new Map();
const styleOf = v => Math.max(0,Math.min(7,Number(v?.skin)||0))|0;
export { visitorIsChild as serviceGuestIsChild };

function person(g,guest,mood,pose,phase) {
  const k=styleOf(guest), child=visitorIsChild(guest);
  const [hair,hairLight,coat,coatLight,skin,shade,pants,accent]=looks[k];
  const p=(pts,c)=>polygon(g,pts,c), r=(x,y,w,h,c)=>R(g,x,y,w,h,c);
  // Head size stays the same while a younger visitor has shorter limbs and shoulders.
  const headY=child ? 6 : 0, waist=child ? 27 : 26;
  const bob=(mood==='happy' && phase>.32 && phase<.63) ? -1 : 0;
  r(6,35,15,2,'#47585e'); r(4,36,19,1,'#677977');
  r(7,waist,5,34-waist,outline); r(8,waist,3,34-waist,pants);
  r(14,waist,5,34-waist,outline); r(14,waist,3,34-waist,pants);
  r(8,waist+1,1,4,'#818c93'); r(15,waist+1,1,3,'#717d84');
  r(6,33,6,3,outline);r(6,33,5,1,'#b5967d');r(13,33,7,3,outline);r(14,33,5,1,'#ab907c');
  g.save(); g.translate(0,bob);
  const neck=15+headY;
  p([[8,neck],[15,neck-1],[19,neck+1],[20,waist],[17,waist+3],[7,waist+2],[5,waist]],outline);
  p([[8,neck+1],[13,neck],[17,neck+1],[18,waist],[15,waist+1],[7,waist],[6,neck+4]],coat);
  r(7,neck+2,2,waist-neck-2,coatLight);r(12,neck+3,2,1,coatLight);
  if(k===1 || k===4) {
    p([[8,waist-3],[16,waist-3],[19,waist+3],[6,waist+3]],k===1?'#b2606d':'#706888');
    r(9,waist-1,1,3,coatLight);r(14,waist,1,2,coatLight);
  } else {r(7,waist,11,1,'#425263');r(12,waist,2,1,accent);}
  // A diagonal satchel strap, a backpack or a small collar differentiates outfits.
  if ([0,3,6].includes(k)) {
    r(7,neck+1,2,7,'#735740');r(6,neck+5,5,5,outline);r(7,neck+5,3,4,accent);r(7,neck+6,2,1,'#f4d799');
  } else {
    r(16,neck,1,3,accent);r(15,neck+2,1,3,accent);r(14,neck+4,1,3,accent);r(12,neck+6,3,2,accent);
  }
  r(4,neck+2,4,5,outline);r(5,neck+2,3,4,coat);r(4,neck+6,4,3,shade);r(4,neck+6,3,2,skin);
  const out=pose==='receive' || (mood==='happy' && phase<.6);
  if(out) {
    p([[17,neck+1],[20,neck+2],[21,neck+5],[23,neck+4],[23,neck+8],[18,neck+8],[16,neck+4]],outline);
    r(17,neck+2,3,3,coatLight);r(19,neck+5,4,2,skin);r(22,neck+3,2,3,skin);
  } else {r(16,neck+2,4,6,outline);r(17,neck+2,3,4,coatLight);r(17,neck+6,3,3,skin);r(17,neck+8,3,1,shade);}
  g.translate(0,headY);
  r(10,13,5,4,shade);r(11,14,3,2,skin);
  // Stepped hairline, ears and chin read at native resolution.
  p([[6,4],[9,1],[14,0],[18,2],[20,5],[20,11],[18,13],[15,15],[10,15],[7,13],[5,9]],outline);
  p([[7,6],[10,3],[16,3],[19,6],[19,11],[16,14],[12,15],[8,12]],shade);
  p([[9,6],[15,4],[18,6],[18,11],[16,13],[12,13],[10,11]],skin);
  r(6,8,3,4,shade);r(7,9,2,2,skin);r(10,11,2,1,shade);
  p([[6,5],[8,2],[12,1],[16,1],[19,4],[19,6],[16,5],[14,7],[12,6],[10,8],[8,7],[8,11],[6,10]],hair);
  r(9,3,5,1,hairLight);r(8,4,3,1,hairLight);r(15,3,2,1,hairLight);
  if(k===1 || k===4){r(4,5,4,6,hair);r(3,8,4,4,hair);r(4,8,2,2,hairLight);r(5,5,3,1,accent);}
  if(k===2 || k===5){
    r(8,1,7,2,k===2?'#d78c54':'#9d8763');r(7,3,10,2,k===2?'#f6bf79':'#d1b78a');
    r(11,4,10,1,k===2?'#936344':'#70674f');
  }
  if(k===6){r(6,4,3,4,accent);r(6,5,3,1,'#ffe4a1');}
  const blink=phase>.95 || mood==='happy';
  if(mood==='confused' || mood==='impatient') {
    r(11,7,3,1,hair);r(16,8,3,1,hair);r(12,8,1,2,outline);r(17,9,1,1,outline);
    r(13,12,3,1,'#8f5353');r(16,13,1,1,shade);
  } else {
    r(12,8,blink?2:1,blink?1:2,outline);r(17,8,blink?2:1,blink?1:2,outline);
    if(!blink){r(11,8,1,1,'#fff0d7');r(16,8,1,1,'#fff0d7');}
    r(14,11,3,1,mood==='happy'?'#964f4e':shade);
    if(mood==='happy'){r(15,12,2,1,'#b36c60');r(10,10,2,1,'#e79a81');}
  }
  g.restore();
}

export function drawServiceVisitor(ctx,x,y,visitor,{mood='normal',pose='wait',phase=.25,scale=1,face='right'}={}) {
  if(!visitor) return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(x),Math.round(y));ctx.scale(face==='left'?-scale:scale,scale);ctx.translate(-13,-37);
  person(ctx,visitor,mood,pose,phase);ctx.restore();
}

export function directorGuestIcon(visitor,expression='normal') {
  if(!visitor) return '';
  const key=styleOf(visitor)+'/'+expression;
  if(portraits.has(key)) return portraits.get(key);
  const canvas=document.createElement('canvas');canvas.width=24;canvas.height=22;
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  g.translate(-1,visitorIsChild(visitor)?-6:0);
  person(g,visitor,expression,'wait',.25);
  const url=canvas.toDataURL();portraits.set(key,url);return url;
}
