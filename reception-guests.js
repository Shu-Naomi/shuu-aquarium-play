// The floor view and order cards use the same native-pixel character frame,
// with a common baseline. Children have a second set of head, torso and limbs.
import { visitorIsChild } from './visitor-age.js';

const W=40, H=72, FOOT=70;
const styles=[
  // Hair, gleam, shirt shade/base/light, accent, trouser shade/base/light.
  ['#333442','#667184','#284863','#477393','#88b5c3','#e1b075','#313e51','#515f73','#838999'],
  ['#613f47','#a47163','#8d495b','#bf6470','#e99c94','#f2c985','#3f4157','#5b5873','#8b8199'],
  ['#563938','#925b47','#aa5938','#e38c4c','#f9bd76','#e4ca72','#34445c','#536786','#8293a2'],
  ['#313a3a','#626e63','#2c605c','#4d8881','#9ac4a7','#e5b36e','#394653','#576571','#879593'],
  ['#776b76','#c3b0aa','#594b72','#897297','#c5a9be','#c9bf86','#463f53','#6c5e72','#998493'],
  ['#5b4842','#97806a','#967141','#c59f61','#e7cf94','#86b8b9','#3d485a','#586982','#8995a6'],
  ['#313a54','#616985','#435c8a','#6987b3','#a4c5dc','#eaaf83','#48435f','#6b6581','#a399ab'],
  ['#423737','#805b4c','#515f48','#78845f','#b3b98e','#e6ba75','#414b4e','#5f6c67','#90998a']
];
const complexions=[
  ['#f0be96','#bd816b','#ffe0b4'],['#f3c5a5','#c98c79','#ffe1bd'],
  ['#efb58d','#b87760','#ffd4a7'],['#ba825f','#8c594c','#dba783'],
  ['#ecc2a4','#bd8774','#ffdcbd'],['#d7a176','#ab755d','#f0c49a'],
  ['#dda27d','#a57261','#f6c8a4'],['#c38565','#905e50','#e9b38e']
];
const inks={F:'#f5bd8d',r:'#ce775a',A:'#a06e56',P:'#eef8e5',G:'#72999d',U:'#eaca8d',X:'#292f3b',D:'#36313c',E:'#352f38',Y:'#fbecd0',Z:'#775255',N:'#635144',O:'#997b66'};
const palettes=styles.map(([h,l,j,k,b,a,q,v,u],i)=>{
  const [s,t,w]=complexions[i];
  return {...inks,h,l,j,k,b,a,q,v,u,s,t,w};
});
const looksIndex=v=>Number.isInteger(v?.skin) && v.skin>=0 && v.skin<styles.length?v.skin:0;

const adultHead=[
  '.....XXXXXXX....','...XXhhhhlhhXX..','..XhhhllllhhhhX.',
  '.XhhlllhhhhhlhhX','.XhhhDDhhhhhDDhX','XhhDhhswwwstsshX',
  'XhhDhsswssswssX.','XhhDssswssssssX.','XhXXtssssswwssX.',
  '.XsttssssssswwwX','.XtstssssssssstX','..XXtsssssssstX.',
  '...XXtssssssssX.','.....XttsssstX..','......XttsstX...',
  '.......XXXXX....'
];
const childHead=[
  '......XXXXXX......','....XXhhhhlhXX....','..XXhhhllllhhhXX..',
  '.XhhlllhhhhhhlhhX.','.XhhhDDhhhlhhhhhX.','XlhDDhhhwwssttsshX',
  'XhhDhhswwwssswsshX','XhDDhsswsssssssstX','XhDhstsssssswssssX',
  'XhXtsstssssssssssX','.XwstssssssssssswX','.XtstssswwssssswtX',
  '..XXtssssssssssstX','...XttssssssssswtX','....XttssssssssstX','....XttsssssssstX.','.....XtttssssttX..',
  '.......XXXXXXX....'
];
const trouserLeg=[
  '.XXXXXX.','XvvvvvqX','XuvvvvqX','XuvvvvqX','XvvvuvqX','XvvvuvqX',
  'XuvvvqqX','XvvvvqqX','XvvvvqqX','XvvvvqqX','XvvvqqX.',
  'XvvvqqX.','XuvvvqX.','XuvuqvX.','XuvvqqX.','XvvvqqX.',
  'XvvvqqX.','XvvvuqX.','XuvvqqX.','XuvvqX..','XvvqqX..','XuuuqX..','XqqqqX..'
];
const shoe=['.XXXXX....','.XONNNXX..','XOOONYNNX.','XNNNOOOOXX','.XXXXXXXX.'];
const adultCoat=[
  '.....XXXXXX....','...XXbbtsbbXX..','..XbbkbwwbkjjX.',
  '.XbbkkbtYbkkjjX','XbbkkkbYYbkkkjX','XbkkkjkYbkkkjjX','XbkkjjbYbkkkjjX',
  'XbkkjkbYbkkkjjX','XbkkjkkbkkkkjjX','XbkkkkkbkkkkjjX','XbkkkkkbkkkkjjX',
  'XbkkkkkjkkkkjjX','XbkkkkkjkkkkjjX','XbkkkkkjkkkkjjX','XbkkkkkjkkkkjjX',
  'XbkkjjkjkkbkjjX','XbkkkbkjkkjjjjX','XbkkkkkjkkkjjjX','XbkkkkkjkkkjjjX',
  'XbkkkkkjkkkjjjX','XbkkkkkjkkkjjjX','XbkkkbkjkkbkjjX','XbkkjjkjkkkjjjX','XbkkkkkjkkkjjjX','XbkbbkkjkkkkjjX','XbkkjjkjjkkkkjX',
  '.XjjjjjXjjjjjX.','..XXXXX.XXXXX..'
];
const childShirt=[
  '....XXXXXX....','..XXbbswbbXX..','.XbkkbYYbkkjX.',
  'XbbkkkbYbkkjjX','XbkkkkbbkkkjjX','XbkkkkkkkkkjjX','XbkkkkkkkkkjjX',
  'XbkkkkkkkkkjjX','XbkkkkkkkkkjjX','XbkkkbbkkkkjjX','XbkkkkkbkkkjjX','.XbkkkbbkkjjX.','.XbbkkkkkkjjX.',
  '.XjjjjjjjjjjX.','..XXXXXXXXXX..'
];
const adultArm=[
  '..XXX..','.XbbkX.','XbbkkjX','XbkkkjX','XbkakjX','XbkkjjX',
  'XbkkjjX','XbkkjX.','XbkkjX.','XbkkjX.','XjkkjX.','XbbkjX.',
  'XbkkjX.','XkkjjX.','XjjjjX.','XuuuDX.','XwssX..','XwstX..','.XssX..','..XX...'
];
const childArm=['.XXX.','XbbkX','XbkkX','XbkjX','XjjjX','XuaDX','XwstX','.XstX','..XX.'];
const childLeg=['.XXXXXX','XvvvvqX','XuvvvqX','XuvvvqX','XuvvvqX','XqqqqqX','.XwstX.','.XwstX.','.XwstX.','.XwsXX.','.XYYuX.','.XYuuX.'];
const caps=[
  '....XXXXXXX.....','..XXaaaabbbXX...','.XaabbbaaaaabX..',
  'XabbbbaaabbaajX.','XaaaaaajjjjjjjX.','XjjjjjjXXXXXXX..','........XXaabbXX','..........XXXjXX'
];
const accessory={
  curls:['...XXX.XX......','.XXllhXlhXXX...','XlhhhhhhllhhXX.', 'XhhDhDhhlhhhhhX','.XD.D.hDhDhDhX.', '......X..X..X..'],
  scarf:['..baabbbaa..','.jabbbbbbaaj.','.jkaaakkkbbj.','..jjjjjbakkj.','........bakj.','........bakj.','........jbbj.','........jkaj.','.........jj..'],
  shoalCap:['...XXXXXXX....','..XbbbaaaaXX..','.XbbaaakaaabX.','XaaakaaakkkaXX','XjjjjjkaaaabbX','XXXXXXXjjkkkkX'],
  camera:['..XXbbbbXX..','.XbaaaaabbX.','XkkkXXXvvuuX','XkkXGPPXkkkX','XkkXqGGXjjjX','XjjjXXXjjjjX','.XXXXXXXXXX.'],
  pony:['...XXXX..','..XlhhhX.','.XhhhDhhX','.XhhDDhhX','XhllhDhX.','XhhhDhX..','XhhDDX...','.XhhX....','..XX.....'],
  bun:['..XXXX..','.XllhhX.','XlhhlhhX','XhhDDhhX','.XhhDhX.','..XXXX..'],
  bow:['a...a','aa.aa','baabb','a.X.a'],
  satchel:['..XXXXXX.','.XaaaabbX','XOOOaOOOX','XONYYNOOX','XONNNNNNX','.XONNNNX.','..XXXXX..'],
  backpack:['.XXXXXX.','XbbaakjX','XbakkjjX','XbkkkkkX','XbaaakkX','XbkYkjjX','.XjkkjX.','..XXXX..'],
  flaredHem:['...XXXXXXX.....','..XkbbkkkjX....','..XbkkkbbkjX...','.XbkbbkjbkjX...',
    '.XbkkkjkbkkjX..','XkbkkkjkbkkjjX.','XbkbbkjkbkkjjjX','XkkkjbkkjkkjjjX','.XjjjjjjjjjjXX.','..XXXXXXXXXX...'],
  coatTails:['.XbkkkbjXkjjjX.','.XbkkkbjXkkjjjX','XbbkkkjX.XkkjjX','XbkkkjjX..XkjjX','XjjjjjX...XjjX.','.XXXXXX....XX..'],
  longFringe:['.....XXXX....','...XXllhhXX..','..XlhhhhhhhX.','.XhhhlhhhhhX.','XhlhhDDhhDhhX','XhhDh..DD.hX.']
};

function stamp(g,rows,x,y,colors) {
  rows.forEach((row,v)=>{
    let i=0;
    while (i<row.length) {
      const symbol=row[i]; let end=i+1;
      while (end<row.length && row[end]===symbol) end++;
      if(symbol!=='.'){g.fillStyle=colors[symbol];g.fillRect(x+i,y+v,end-i,1);}
      i=end;
    }
  });
}
function mark(g,p,c,x,y,w=1,h=1){g.fillStyle=p[c];g.fillRect(x,y,w,h);}
function eyes(g,p,x,y,child,mood,blink){
  const space=child?7:5;
  for(const ex of [x,x+space]){
    if(mood==='happy'){
      mark(g,p,'E',ex,y+1);mark(g,p,'E',ex+1,y,2);
    }else{
      if(!child)mark(g,p,'h',ex-1,y-2,3);
      if(mood==='confused' || mood==='impatient')mark(g,p,'E',ex+1,y-2);
      if(blink){mark(g,p,'E',ex-1,y+1,3);continue;}
      mark(g,p,'Y',ex-1,y,3,2);
      mark(g,p,'E',ex+1,y,1,2);
      mark(g,p,'E',ex,y+1);
      if(child)mark(g,p,'h',ex,y+2,2);
    }
  }
  const mouth=x+(child?5:4);
  mark(g,p,'t',mouth+1,y+2);
  mark(g,p,'w',mouth,y+2);
  mark(g,p,child||mood==='happy'?'r':'t',x-2,y+3,2);
  if(mood==='happy'){
    mark(g,p,'Z',mouth-1,y+4,4);mark(g,p,'Z',mouth,y+5,2);
    mark(g,p,'t',x-2,y+3,2);
  }else{
    mark(g,p,mood==='normal'?'t':'Z',mouth,y+4,2);
    if(mood==='confused')mark(g,p,'t',mouth+2,y+5);
  }
}
function head(g,p,index,child,x,y,mood,blink){
  if(index===1)stamp(g,accessory.pony,x-4,y+5,p);
  if(index===4)stamp(g,accessory.bun,x-3,y+2,p);
  if(index===6)stamp(g,accessory.bun,x-2,y+4,p);
  stamp(g,child?childHead:adultHead,x,y,p);
  if(index===7)stamp(g,accessory.longFringe,x+1,y-1,p);
  if(index===3 || index===6)stamp(g,accessory.curls,x+1,y,p);
  if(index===1){
    mark(g,p,'l',x+5,y+3,2);mark(g,p,'h',x+9,y+3,2,3);
    mark(g,p,'h',x+8,y+4,2,2);mark(g,p,'h',x+7,y+5,1,2);
    mark(g,p,'U',x+3,y+11,1,2);
  }
  eyes(g,p,x+(child?6:7),y+(child?8:7),child,mood,blink);
  mark(g,p,'w',x+(child?17:15),y+(child?11:9));
  if(index===2 || index===5)stamp(g,index===2?accessory.shoalCap:caps,x+1,y-1,p);
  if(index===2){mark(g,p,'X',x+9,y+5,9);mark(g,p,'k',x+10,y+4,7);mark(g,p,'P',x+9,y+1,2,2);}
  if(index===1 || index===6)stamp(g,accessory.bow,x+(index===1?-1:0),y+5,p);
  if(index===3) { // Close-cropped sides and a swept, silver-edged curl.
    mark(g,p,'l',x+2,y+5,2,2);mark(g,p,'h',x+6,y+2,4,2);mark(g,p,'l',x+8,y+1,3);
  }
  if(index===4){ // Half-rim spectacles on a silver-haired face.
    mark(g,p,'h',x+5,y+7,4);mark(g,p,'h',x+11,y+7,4);mark(g,p,'h',x+9,y+8,2);
    mark(g,p,'b',x+5,y+8);mark(g,p,'b',x+11,y+8);
  }
  if(index===7){
    mark(g,p,'h',x+7,y+12,3);mark(g,p,'t',x+10,y+13,3);
    mark(g,p,'h',x+4,y+11,1,2);mark(g,p,'h',x+5,y+13,2,1);
  }
  if(index===0){mark(g,p,'l',x+6,y+2,6);mark(g,p,'h',x+5,y+5,2,1);}
}
function frontArm(g,p,x,y,child,pose){
  const reaching=pose==='receive',folded=pose==='bow';
  if(!reaching && !folded){stamp(g,child?childArm:adultArm,x,y,p);return;}
  const upper=child?
    ['.XXX.','XbkkX','XbkjX','XkkjX','.XjjX']:
    ['..XXX.','.XbkkX','XbbkkX','XbkkjX','XbkkjX','XbkkjX','.XbkjX','.XbkjX','..XjjX'];
  stamp(g,upper,x,y,p);
  if(folded){
    stamp(g,['....XXX','..XXwwX','.XwssX.','XusstX.','XjjXX..','.XX....'],x-2,y+upper.length-3,p);
  }else{
    stamp(g,['......XX.','..XXX.XwX','.XbbjXssX','XbkkbsstX','XjjjXXtX.','.XXX..X..'],x+1,y+upper.length-4,p);
  }
}
function outfit(g,p,i,child,y){
  if(child) {
    // Parka pockets and a sewn fish on one jacket, dungarees on the other.
    if(i===2){
      mark(g,p,'a',15,y+5,4,2);mark(g,p,'a',19,y+4,1,3);mark(g,p,'X',15,y+5);
      mark(g,p,'j',12,y+8,3);mark(g,p,'b',12,y+7,2);
    }else{
      mark(g,p,'u',13,y+1,2,5);mark(g,p,'u',21,y+1,2,5);
      mark(g,p,'v',13,y+5,10,5);mark(g,p,'a',14,y+5);mark(g,p,'a',21,y+5);
      mark(g,p,'q',16,y+7,4,2);
    }
    mark(g,p,'P',12,y+12,3);mark(g,p,'b',18,y+12,3);
    return;
  }
  if(i===0 || i===7){ // Leather shoulder strap crosses the padded coat.
    for(let n=0;n<7;n++){mark(g,p,'N',21-n,y+2+n*2,2,3);mark(g,p,'O',21-n,y+2+n*2);}
    stamp(g,accessory.satchel,7,y+15,p);
    mark(g,p,'Y',12,y+17,3);mark(g,p,'N',13,y+18);
    if(i===7)stamp(g,accessory.scarf,11,y+1,p);
  }else if(i===3){
    mark(g,p,'a',13,y+5,5,2);mark(g,p,'b',12,y+6,2,6);
    mark(g,p,'k',21,y+12,2,3);mark(g,p,'b',20,y+11,3);
    for(let n=0;n<7;n++){
      mark(g,p,'q',12+Math.floor(n/2),y+1+n);mark(g,p,'q',22-Math.ceil(n/2),y+1+n);
    }
    stamp(g,accessory.camera,12,y+7,p);
  }else if(i===4){
    for(let n=0;n<4;n++){mark(g,p,'a',14,y+7+n*4);mark(g,p,'a',18,y+7+n*4);}
    mark(g,p,'j',12,y+18,3);mark(g,p,'b',12,y+19,2);
  }else if(i===1){
    mark(g,p,'a',11,y+14,12,2);mark(g,p,'N',17,y+14,3);mark(g,p,'a',18,y+14);
    mark(g,p,'b',13,y+19,1,3);mark(g,p,'j',19,y+18,1,5);
  }else{
    mark(g,p,'b',14,y+5,3,8);mark(g,p,'q',14,y+7,3,2);
    mark(g,p,'a',20,y+9,3);mark(g,p,'j',20,y+10,3,2);
  }
}
function paintFrame(g,index,child,mood,pose,step,blink){
  const p=palettes[index];
  const bob=pose==='walk' && step===1 ? 1:0, bend=pose==='bow'?2:0;
  const stride=pose==='walk'?(step?-2:2):0;
  if(child){
    g.translate(0,20);
    stamp(g,childLeg,10+stride,32,p);stamp(g,shoe,9+stride,44,p);
    stamp(g,childLeg,18-stride,32,p);stamp(g,shoe,17-stride,45,p);
    mark(g,p,'X',9,21+bob,17,4);mark(g,p,'k',10,21+bob,15,3);
    stamp(g,childArm,7,20+bob,p);
    mark(g,p,'k',11,20+bob,12,3);
    stamp(g,childShirt,10,18+bob,p);outfit(g,p,index,true,18+bob);
    stamp(g,accessory.backpack,5,21+bob,p);
    mark(g,p,'a',9,25+bob,3);mark(g,p,'P',9,26+bob);
    frontArm(g,p,22,20+bob,true,pose);
    mark(g,p,'k',22,21+bob,2,3);
    head(g,p,index,true,8+bend,1+bob+bend,mood,blink);
  }else{
    const stance=index===3 || index===7?1:0;
    stamp(g,trouserLeg,10+stride-stance,42,p);stamp(g,shoe,9+stride-stance,64,p);
    stamp(g,trouserLeg,18-stride+stance,42,p);stamp(g,shoe,17-stride+stance,65,p);
    mark(g,p,'X',6,23+bob,22,4);mark(g,p,'k',7,23+bob,20,3);
    stamp(g,adultArm,5,21+bob,p);
    mark(g,p,'X',21,23+bob,5,19);mark(g,p,'j',21,22+bob,4,19);
    stamp(g,adultCoat,9,18+bob,p);outfit(g,p,index,false,18+bob);
    if(index===1)stamp(g,accessory.flaredHem,9,41+bob,p);
    if(index===4)stamp(g,accessory.coatTails,9,43+bob,p);
    if(index===3 || index===5)stamp(g,accessory.backpack,4,25+bob,p);
    frontArm(g,p,22,21+bob,false,pose);
    mark(g,p,'k',22,22+bob,2,3);mark(g,p,'b',22,21+bob,2);
    mark(g,p,'k',9,22+bob,2,3);mark(g,p,'b',9,21+bob,2);
    mark(g,p,'t',15+bend,15+bob,5,5);mark(g,p,'s',17+bend,15+bob,3,4);
    head(g,p,index,false,9+bend,1+bob+bend,mood,blink);
  }
}
const frames=new Map(), portraits=new Map();
export const receptionGuestHeight=v=>visitorIsChild(v)?49:69;
function getFrame(visitor,mood,pose,phase){
  const look=looksIndex(visitor),child=visitorIsChild(visitor);
  const step=pose==='walk' && phase>=.5?1:0,blink=mood==='normal' && phase>.965;
  const key=[look,child,mood,pose,step,blink].join('/');
  let c=frames.get(key);
  if(!c){
    c=document.createElement('canvas');c.width=W;c.height=H;
    const g=c.getContext('2d');paintFrame(g,look,child,mood,pose,step,blink);frames.set(key,c);
  }
  return c;
}
export function drawReceptionGuest(g,visitor,x,feetY,{mood='normal',pose='wait',phase=0,face='left'}={}){
  if(!visitor) return;
  g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(feetY));
  if(face==='left')g.scale(-1,1);
  g.drawImage(getFrame(visitor,mood,pose,phase),-18,-FOOT);g.restore();
}
export function receptionGuestIcon(visitor,mood='normal'){
  if(!visitor) return '';
  const key=[looksIndex(visitor),visitorIsChild(visitor),mood].join('/');
  if(!portraits.has(key)){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    drawReceptionGuest(c.getContext('2d'),visitor,20,FOOT,{mood,face:'left'});
    portraits.set(key,c.toDataURL());
  }
  return portraits.get(key);
}
