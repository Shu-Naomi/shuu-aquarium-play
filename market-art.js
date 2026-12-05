// Open furniture sets for the aquarium gift shop and café. The same surfaces are
// sampled by the catalogue, the isometric map and the first-person walkthrough.
import {R,frame,label,planks,tiles,ink,deep,gleam,steel} from './venue-pixels.js';

const oak='#b8794f', honey='#efc68a', darkWood='#70493d', teal='#387b79';
const ivory='#f1e3c6', coral='#c96746', espresso='#724335';

const toys = [
  {
    // Whale plush with a pale belly, raised flukes and a stitched smile.
    colors:['#344e67','#5591bc','#8ac6df','#dbe7d7','#fbefd6'],
    rows:['  oo          o ', ' obbo        obo', 'oobbo  oooooobbo', ' obbooobbbbhbooo',
          '  obbbbhhhhbbbbo', '   obbhbbbbbbbbo', '   obbbbbbbboobo', '    obdddbbbobdo',
          '     odddddddwo ', '      oobboooo  ', '        obo     ']
  },
  {
    // Coral clownfish, cream stripes and a scalloped tail.
    colors:['#774a3e','#e8874c','#ffc27c','#f6dfaa','#fff1cc'],
    rows:['      ooo       ','    oobbbooo  oo','   obbdobbhboobo','  obbddobhbbodbo',
          ' obbddbbbdobddbo',' oboodbbbdobbboo',' obbobbbddobbbo ','  oddbbbdobbbbo ',
          '   owwddoobboo  ','    oooobboo    ','        oo      ']
  },
  {
    // Round octopus toy with a highlight and distinct little arms.
    colors:['#77475e','#c67c96','#eca7aa','#f8c4b0','#ffe1bf'],
    rows:['     ooooo      ','   oobhhhboo    ','  obbhhhbbbbo   ',' obbhhbbbbbbbo  ',
          ' obbbobbbobdbo  ',' obbbobbbohbbo  ','  obbbbdbbbbo   ',' oobbdddbbbboo  ',
          'obdbbdbobdbbbbo ',' oddooboboodbdo ','  oo  oo   ooo  ']
  }
];
function sprite(g, toy, x,y,w,h) {
  const pitch=Math.min(w/16,h/toy.rows.length), left=x+(w-16*pitch)/2, top=y+h-toy.rows.length*pitch;
  const chars='obhdw';
  toy.rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      const color=chars.indexOf(row[i]);
      if(color>=0) {
        const dx=Math.round(left+i*pitch),dy=Math.round(top+j*pitch);
        R(g,dx,dy,Math.round(left+(i+1)*pitch)-dx,Math.round(top+(j+1)*pitch)-dy,toy.colors[color]);
      }
    }
  });
}
function counterTimber(g,w,h,face) {
  if(face==='top'){planks(g,w,h,oak);return;}
  R(g,0,0,w,h,teal);
  for(let x=2;x<w;x+=5){R(g,x,0,1,h,'#2c6366');R(g,x+1,1,1,h-1,'#509089');}
  if(face==='front'||face==='back'){
    frame(g,2,3,w-4,h-7,deep,honey,face==='front'?'#5a948b':'#9a7457',2);
    if(face==='front'){
      const badgeW=Math.min(w*.67,43),bx=(w-badgeW)/2;
      frame(g,bx,h*.27,badgeW,h*.43,darkWood,'#ecce8d','#2a6567',2);
      label(g,'GIFTS',w*.5,h*.27+(h*.43-5)*.5,1,ivory);
    }else{
      for(let i=0;i<2;i++){const iw=(w-8)/2;frame(g,3+i*iw,6,iw-2,h-13,darkWood,honey,'#956e52');R(g,5+i*iw,9,6,2,gleam);}
    }
  }
  R(g,0,h-3,w,3,darkWood);R(g,0,h-3,w,1,honey);
}
function shelfWood(g,w,h,face){
  planks(g,w,h,face==='top'?'#d6a66e':oak);
  R(g,0,0,w,2,honey);R(g,0,h-2,w,2,darkWood);
}
function stockedShelf(g,w,h,face,upper) {
  if(face==='top'||face==='side'){shelfWood(g,w,h,face);return;}
  R(g,0,0,w,h,'#397477');
  const showToys=upper === (face==='front');
  if(showToys){
    for(let i=0;i<3;i++)sprite(g,toys[upper?i:2-i],2+i*(w-4)/3,1,(w-5)/3,h-2);
  }else if(upper){
    for(let i=0;i<2;i++) {
      const x=2+i*(w-4)*.5, pw=(w-6)*.5;
      frame(g,x,2,pw,h-3,darkWood,honey,i?'#bd95a3':'#83b9c1',2);
      sprite(g,toys[i+1],x+2,3,pw-4,h-6);
    }
  }else{
    for(let i=0;i<3;i++){
      const x=4+i*(w-8)/3, bookColors=['#d38470','#86b6a6','#edc38a','#8e9ec0'];
      for(let j=0;j<4;j++){
        const bh=h*(.58+.11*((i+j)%3)),bw=Math.max(2,Math.floor((w-18)/16)),by=h-1-bh;
        R(g,x+j*bw,by,bw-1,bh,bookColors[(i+j)%4]);R(g,x+j*bw+1,by+2,1,bh-4,ivory);
      }
    }
  }
}
const giftUpper=(g,w,h,face)=>stockedShelf(g,w,h,face,true);
const giftLower=(g,w,h,face)=>stockedShelf(g,w,h,face,false);
function giftCrest(g,w,h,face) {
  frame(g,0,0,w,h,darkWood,honey,teal,2);
  if(face==='front'||face==='back'){
    const k=Math.max(1,Math.min(2,Math.floor((h-2)/5),Math.floor((w-6)/19)));
    label(g,'GIFTS',w/2,(h-5*k)/2,k,ivory);
    for(const x of [2,w-4])R(g,x,h*.5,2,2,gleam);
  }
}
function giftWrap(g,w,h,face){
  R(g,0,0,w,h,'#d29c75');R(g,w*.42,0,w*.16,h,teal);
  if(face==='top'){R(g,0,h*.43,w,h*.16,'#64a49d');R(g,w*.41,h*.26,w*.22,h*.23,'#79b3a6');}
  else {R(g,0,0,w,2,honey);R(g,0,h-2,w,2,'#a47454');}
}
function glazed(g,w,h,face) {
  if(face==='top'){tiles(g,w,h,'#f0e0bf');return;}
  R(g,0,0,w,h,coral);
  if(h>9)for(let y=3;y<h-2;y+=8) {
    R(g,0,y,w,1,'#e4a185');
    for(let x=(y%16?5:0);x<w;x+=13)R(g,x,y,1,8,'#de957b');
  }
  R(g,0,0,w,2,'#f0c8a2');R(g,0,h-2,w,2,espresso);
}
function pantry(g,w,h,face) {
  if(face==='top'){tiles(g,w,h,ivory);return;}
  frame(g,0,0,w,h,espresso,'#ddc3a3','#a2b2ac',2);
  if(face==='front'||face==='back'){
    const half=(w-5)/2;
    for(let i=0;i<2;i++){
      const x=3+i*half;
      frame(g,x,4,half-2,h-9,ink,ivory,'#789598',2);
      R(g,x+half*.24,7,half*.48,2,'#d8e1cf');
      for(let j=0;j<3;j++)R(g,x+3,h*.66+j*2,half-8,1,'#506d74');
    }
  }else for(let y=5;y<h-4;y+=5)R(g,3,y,w-6,1,'#6e898b');
}
function pass(g,w,h,face){
  glazed(g,w,h,face);
  if(face==='front'||face==='back'){
    const panel=Math.min(w*.80,48);
    frame(g,(w-panel)/2,h*.19,panel,h*.55,espresso,honey,face==='front'?'#954b37':'#b96e50',2);
    if(face==='front')label(g,'CAFE',w/2,h*.19+(h*.55-5)*.5,1,ivory);
    else R(g,w*.43,h*.38,w*.14,2,honey);
  }
}
function oval(g,x,y,w,h,color) {
  for(let row=0;row<h;row++){
    const py=(2*row+1)/h-1,span=Math.sqrt(Math.max(0,1-py*py))*w;
    R(g,x+(w-span)*.5,y+row,span,1,color);
  }
}
function rangeTop(g,w,h,face){
  R(g,0,0,w,h,'#596c70');
  if(face!=='top'){R(g,0,0,w,2,steel);for(let i=0;i<3;i++)R(g,2+i*w*.28,3,2,2,'#d6b58e');return;}
  for(let i=0;i<2;i++){
    const x=2+i*w*.48;
    oval(g,x,2,w*.43,h-4,ink);oval(g,x+2,4,w*.43-4,h-8,'#ac7d60');
    oval(g,x+3,5,w*.43-6,h-10,'#3e535c');
  }
}
function stockpot(g,w,h,face){
  R(g,0,0,w,h,'#a05c42');R(g,0,0,w,2,'#e9ae7b');R(g,0,h-2,w,2,'#734437');
  if(face==='top'){
    oval(g,0,0,w,h,'#657980');oval(g,2,1,w-4,h-3,'#c6cbc1');oval(g,w*.35,h*.34,w*.32,h*.31,ink);
  }else {R(g,w*.14,2,3,h-5,'#e7a36b');R(g,w*.76,3,2,h-6,'#c98354');}
}
function menu(g,w,h,face){
  if(face==='side'||face==='top'){shelfWood(g,w,h,face);return;}
  frame(g,0,0,w,h,espresso,honey,'#38534d',2);
  const k=h>=21&&w>=37?2:1;
  label(g,'MENU',w*.5,3,k,ivory);
  for(let i=0;i<2;i++){
    const y=h*.59+i*h*.17;
    R(g,w*.14,y,w*(.36+.06*i),1,'#c7d4ae');R(g,w*.72,y,w*.13,1,'#e6ba7c');
  }
}
function diningWood(g,w,h,face){
  shelfWood(g,w,h,face);
  if(face==='top'){R(g,0,2,w,1,'#e0b77d');R(g,w*.2,3,w*.3,1,'#c59963');}
}
function chairPad(g,w,h,face) {
  frame(g,0,0,w,h,espresso,'#e4af79',face==='top'?'#cb7e57':'#aa5d49',1);
  if(face!=='top'||h>9)R(g,2,2,w-4,1,'#e39b6f');
}
function tableTop(g,w,h,face) {
  diningWood(g,w,h,face);if(face!=='top')return;
  R(g,w*.39,0,w*.23,h,'#d88059');R(g,w*.42,0,1,h,'#f7c7a1');R(g,w*.57,0,1,h,'#f7c7a1');
  for(let i=0;i<2;i++){
    const x=w*(i?.56:.08),y=h*(i?.09:.49),pw=w*.31,ph=h*.4;
    oval(g,x+1,y+1,pw,ph,'#927c67');oval(g,x,y,pw,ph,ivory);
    oval(g,x+2,y+2,pw-4,ph-4,'#d7ceb4');oval(g,x+2,y+2,pw*.49,ph-4,'#fff0cb');
    oval(g,x+pw*.44,y+2,pw*.41,ph-4,'#9f613c');R(g,x+pw*.58,y+ph*.34,2,2,'#78945e');
  }
}

export const marketPaints={
  counterTimber,shelfWood,giftUpper,giftLower,giftCrest,giftWrap,
  glazed,pantry,pass,rangeTop,stockpot,menu,diningWood,chairPad,tableTop
};

function buildGift(part,next){
  // A stocked double-sided display, including shelves that project beyond its backboard.
  part(.078,.041,0,.84,.20,.13,'shelfWood');
  part(.078,.041,.13,.84,.20,.053,'shelfWood');
  for(const [z,h,stock] of [[.183,.48,'giftLower'],[.716,.65,'giftUpper']]){
    part(.104,.056,z,.787,.17,h,stock);
    for(const x of [.078,.892])part(x,.042,z,.025,.198,h,'shelfWood');
    part(.078,.041,z+h,.84,.20,.053,'shelfWood');
  }
  part(.24,.095,1.419,.51,.082,.235,'giftCrest');

  // The till and wrapping station stand opposite the shelving, leaving a clerk-sized opening.
  next();
  part(.13,.725,0,.73,.21,.59,'counterTimber');
  part(.105,.705,.59,.78,.25,.076,'shelfWood');
  part(.19,.755,.666,.17,.14,.06,'tillBase');
  part(.195,.757,.726,.16,.045,.16,'register');
  part(.195,.818,.726,.16,.075,.036,'keys');
  part(.66,.76,.666,.12,.12,.105,'giftWrap');
  part(.70,.80,.771,.074,.074,.071,'giftWrap');
}
function diningChair(part,x,y,backToRoom){
  part(x+.041,y+.052,0,.075,.08,.30,'diningWood');
  part(x,y,.29,.16,.18,.08,'chairPad');
  part(x+.008,backToRoom?y:y+.16,.37,.144,.026,.27,'diningWood');
}
function buildCafe(part,next){
  // Rear prep range and menu, front serving pass. No countertop crosses the cook's standing area.
  part(.035,.046,0,.48,.21,.64,'pantry');
  part(.025,.038,.64,.50,.235,.065,'marble');
  part(.052,.063,.705,.227,.155,.045,'rangeTop');
  part(.067,.066,.75,.11,.143,.161,'stockpot');
  part(.055,.115,.846,.012,.049,.034,'tillBase');
  part(.177,.115,.846,.012,.049,.034,'tillBase');
  part(.326,.061,.705,.025,.045,.33,'diningWood');
  part(.475,.061,.705,.025,.045,.33,'diningWood');
  part(.302,.057,1.015,.218,.057,.38,'menu');
  next();
  part(.045,.737,0,.47,.195,.58,'pass');
  part(.027,.716,.58,.505,.24,.077,'marble');
  for(const x of [.075,.209])part(x,.766,.657,.096,.129,.06,'bowl');

  // Two seats, shared table and curry plates make the dining area visible in plan and elevation.
  next();
  diningChair(part,.736,.095,true);
  next();
  diningChair(part,.736,.748,false);
  next();
  part(.776,.456,0,.092,.10,.46,'diningWood');
  part(.638,.345,.46,.355,.308,.084,'tableTop');
}
export function buildMarket(type,part,next=()=>{}){
  if(type==='shop')buildGift(part,next);
  else if(type==='restaurant')buildCafe(part,next);
}
