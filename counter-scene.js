// Native 320 × 128 scenes. The same coordinates position working equipment
// and its touch target. Only a real, present customer receives a handoff.
import { R, polygon, frame, fish, label } from './venue-pixels.js';
import { drawServiceVisitor, serviceGuestIsChild } from './director-art.js';
import { shopShelf } from './commerce.js';

const navy='#243c4a', dark='#192f3e', teal='#477c78', brass='#bb955e', gold='#eed69a', ivory='#f4ead0';
const backgrounds=new Map();
const shelfX={'aquarium-plush':17,'ray-keyring':54,'jelly-postcard':87};
const binY=48;
const stockNames={'aquarium-plush':'水族館のぬいぐるみ','ray-keyring':'エイのキーホルダー','jelly-postcard':'クラゲのポストカード'};
const positions=[[232,99],[257,83],[280,74],[304,66]];
const R2=(g,x,y,w,h,hi,lo)=>{R(g,x,y,w,h,lo);R(g,x,y,w,1,hi);R(g,x,y,1,h,hi);};
const clamp=n=>Math.max(0,Math.min(1,n));
function lamp(g,x,y) {
  R(g,x,0,2,y,navy);R(g,x-3,y-1,8,2,brass);
  polygon(g,[[x-3,y],[x+4,y],[x+9,y+6],[x-8,y+6]],navy);
  R(g,x-7,y+5,15,2,'#b99059');R(g,x-5,y+7,11,2,'#ffe2a1');R(g,x-2,y+9,5,1,'#fff0c2');
}
function pane(g,x,y,w,h) {
  frame(g,x,y,w,h,'#5e605b','#ebce96','#477475',2);
  frame(g,x+2,y+2,w-4,h-4,'#495d5a','#72908a','#457d86',1);
  const bands=['#a8dcd5','#91cace','#77b4bd','#62a4ae','#4e95a1','#458591'];
  const iw=w-8,ih=h-8;
  for(let i=0;i<bands.length;i++) R(g,x+4,y+4+Math.floor(ih*i/6),iw,Math.ceil(ih/6),bands[i]);
  for (let n=0;n<iw;n+=9) {
    const s=(n*17+13)%7;
    R(g,x+n+4,y+h-8-s,Math.min(5,iw-n),2,'#44828a');
    R(g,x+n+4,y+h-7-s,2,s+2,'#417a82');
  }
  // Back reef, kelp and glass caustics behind the fish window.
  for(let i=0;i<iw;i+=6){
    const root=x+5+i, bottom=y+h-4, length=3+((i*13+w)%8);
    if(i%3===0){R(g,root,bottom-length,1,length,'#39838a');R(g,root+1,bottom-length-2,1,3,'#589e9d');R(g,root-1,bottom-4,1,2,'#7caea5');}
    if(i%4===0){R(g,root-1,bottom-3,3,2,'#628e88');R(g,root,bottom-4,3,1,'#97b8a6');}
  }
  for(let i=0;i<4;i++){
    const xx=x+7+i*(iw-15)/4, yy=y+8+(i*9)%Math.max(3,ih-12);
    fish(g,Math.round(xx),Math.round(yy),i%2?.40:.31,'#548d95','#39727f');
  }
  for(let i=0;i<3;i++) {
    const xx=x+11+i*13, yy=y+5, deep=Math.min(h-10,11);
    if(xx+7<x+w-4)polygon(g,[[xx,yy],[xx+5,yy],[xx-1,yy+deep],[xx-6,yy+deep]],'#9bcdd0');
  }
}
// Three-dimensional silhouettes are shaded in discrete pixel ramps. Scene pieces
// stay behind their live actors so their labels, paper and hands remain readable.
function fern(g,x,y,size=1) {
  g.save();g.translate(x,y);g.scale(size,size);
  polygon(g,[[1,0],[12,0],[11,8],[9,10],[4,10],[2,8]],'#7f5848');
  R2(g,0,-1,14,3,'#e9bd82','#ac7c58');R(g,4,3,2,5,'#c49b6f');R(g,8,5,3,3,'#97694f');
  for(const [dx,dy] of [[-7,-13],[-4,-18],[0,-16],[3,-22],[6,-16],[10,-13],[9,-8],[-8,-8]]){
    polygon(g,[[6,0],[5+dx,dy+5],[6+dx,dy],[8+dx,dy+3],[7,-1]],'#42665d');
    polygon(g,[[6,-1],[5+dx,dy+3],[6+dx,dy],[7+dx,dy+5]],dx%2?'#7da17c':'#8bb192');
  }g.restore();
}
function porthole(g,x,y) {
  const p=(pts,col)=>polygon(g,pts.map(([u,v])=>[x+u,y+v]),col);
  p([[4,0],[11,0],[15,4],[15,11],[11,15],[4,15],[0,11],[0,4]],'#6e6652');
  p([[4,1],[10,1],[14,5],[14,10],[10,14],[4,14],[1,10],[1,5]],'#d4b175');
  p([[5,3],[10,3],[12,5],[12,10],[9,12],[5,12],[3,10],[3,5]],'#457b86');
  R(g,x+4,y+5,7,2,'#8fc6bf');R(g,x+4,y+6,3,1,'#c9dfce');R(g,x+5,y+10,6,1,'#366775');
  for(const [u,v] of [[3,3],[11,3],[3,11],[11,11]])R(g,x+u,y+v,1,1,'#f6db91');
}
function floorInlay(g) {
  // The guest lane has an inset blue/cream wave mosaic; the service side
  // ends in a small bronze compass star, visible even between customers.
  polygon(g,[[256,60],[275,60],[222,128],[193,128]],'#84998f');
  polygon(g,[[258,60],[271,60],[218,128],[197,128]],'#819f9a');
  for(let y=65;y<128;y+=8){
    const x=Math.round(258-(y-60)*.83);
    R(g,x,y,3,1,'#bec8ad');R(g,x+3,y-1,3,1,'#bec8ad');R(g,x+6,y-2,3,1,'#bec8ad');
  }
  const x=273,y=112;
  polygon(g,[[x-12,y],[x,y-7],[x+12,y],[x,y+7]],'#8b9e96');
  polygon(g,[[x-10,y],[x,y-5],[x+10,y],[x,y+5]],'#c4c7a9');
  polygon(g,[[x-8,y],[x-1,y-1],[x,y-7],[x+1,y-1],[x+7,y],[x+1,y+1],[x,y+6],[x-1,y+1]],'#809389');
  R(g,x,y-2,1,5,'#d6c99e');
}
function tiledHall(g) {
  R(g,0,0,320,128,'#c8baa0');
  for(let y=2;y<56;y+=8){
    R(g,0,y+6,320,1,'#bba98c');R(g,0,y+7,320,1,'#dfcfb1');
    for(let x=-(y%16?8:0);x<320;x+=20)R(g,x,y,1,6,'#b5a78d');
  }
  R(g,0,0,320,3,'#31505c');R(g,0,3,320,2,'#c4ab7d');R(g,0,5,320,1,'#f2dfab');
  R(g,0,42,320,16,'#70968d');R(g,0,43,320,1,'#9bbcb0');
  for(let x=0;x<320;x+=7){R(g,x,45,1,11,'#5d827d');R(g,x+1,45,1,11,'#82a499');}
  R(g,0,55,320,3,'#436b69');R(g,0,58,320,2,'#c5ae83');
  R(g,0,60,320,68,'#a3aaaa');
  const rows=[60,66,74,84,98,114,128];
  for(let j=0;j<rows.length-1;j++){
    const y=rows[j],h=rows[j+1]-y,wide=17+j*3;
    R(g,0,y,320,h,'#9baaa7');
    for(let x=-wide+(j%2?8:2),i=0;x<320;x+=wide,i++){
      const c=['#b3bbac','#b9bbae','#abb7ae','#b8c1b1'][(j*3+i)%4];
      R(g,x+1,y+1,wide-1,h-1,c);R(g,x+2,y+1,wide-2,1,'#cbd0be');
      if((i+j)%3===0)R(g,x+6,y+h-3,4,1,'#aeb7a9');
    }
  }
  floorInlay(g);
}
function rail(g,x,y,span) {
  R(g,x,y,span,2,'#7d6860');R(g,x,y,span,1,'#e5c88c');
  for(const px of [x,x+span]){R(g,px-2,y-3,5,4,navy);R(g,px-1,y-4,3,2,gold);R(g,px,y,2,12,brass);R(g,px-2,y+12,6,2,'#687d7b');}
}
function counterTop(g,shop) {
  const right=shop?203:197;
  polygon(g,[[0,86],[right-4,86],[right+12,98],[right+8,102],[0,102]],'#5c645a');
  R(g,0,96,right+9,32,'#9b6c4d');R(g,0,99,right+9,2,'#d8ac7b');
  for(let x=4;x<right;x+=22){
    frame(g,x,103,20,25,'#7c5746','#c49869','#a97954',1);
    R(g,x+3,107,1,16,'#ac8159');R(g,x+6,107,1,10,'#9c6e4d');R(g,x+16,114,1,8,'#b88a60');
  }
  polygon(g,[[0,81],[right-9,81],[right+6,92],[right+6,96],[0,96]],'#704e44');
  polygon(g,[[0,80],[right-9,80],[right+6,91],[0,91]],'#d1a578');
  for(let i=0;i<7;i++){R(g,3+i*28,83+i%3,15-i%5,1,'#be9268');R(g,8+i*27,87,12,1,'#ddba88');}
  R(g,0,91,right+6,2,'#f2d3a1');R(g,0,94,right+6,2,'#a07851');
  // White enamel inlay, brass fasteners, and a small shoal on the cabinet fascia.
  frame(g,35,102,90,19,'#775f50','#ebc994',shop?'#497e7a':'#477782',2);
  for(let i=0;i<3;i++)fish(g,44+i*21,107-i%2*2,.53,i%2?'#e5dfb2':'#a3d5c8','#527283');
  for(let j=0;j<4;j++){
    R(g,41+j*17,116,5,1,'#6b9f98');R(g,45+j*17,115,3,1,'#7fb1a6');
    R(g,56+j*16,106,1,1,'#bfd1b3');
  }
  for(const x of [38,120]){R(g,x,105,1,1,gold);R(g,x,117,1,1,gold);}
}
function till(g,x,y) {
  R(g,x-2,y+25,34,4,'#8a795f');
  frame(g,x,y+20,30,8,navy,'#b3b7a9','#7a9291',1);
  R(g,x+3,y+24,24,2,'#40565b');R(g,x+13,y+24,6,1,gold);
  polygon(g,[[x+3,y+13],[x+24,y+13],[x+29,y+19],[x+28,y+21],[x,y+21]],navy);
  polygon(g,[[x+4,y+14],[x+24,y+14],[x+27,y+19],[x+2,y+19]],'#c0c5b5');
  for(let row=0;row<2;row++)for(let i=0;i<5;i++)R(g,x+5+4*i-row,y+15+3*row,3,2,i===4?'#b68862':'#627c7a');
  R(g,x+12,y+8,5,6,'#687e7d');frame(g,x+5,y,22,11,navy,'#becbb8','#54716e',1);
  // Receipt spool, parallel paper ribs and the merchant-facing display.
  R2(g,x+1,y+8,5,6,'#d9dcca','#657b7b');R(g,x+2,y+6,4,5,'#f5ebcd');
  R(g,x+3,y+7,2,1,'#a3ae9f');R(g,x+3,y+9,2,1,'#b6afa0');
  R(g,x+7,y+2,17,6,'#254d51');R(g,x+8,y+3,11,1,'#99d3b1');R(g,x+14,y+6,7,1,'#bbdfb4');
}
function deskBase(g) {
  tiledHall(g);
  pane(g,112,10,50,30);pane(g,168,10,50,30);
  // Curved service portal and glazed side door overlooking the aquarium.
  frame(g,226,7,88,54,'#726e60','#ecd6a4','#4b7371',2);
  pane(g,230,10,38,44);pane(g,270,10,39,44);
  R2(g,266,10,5,47,'#e7d5b0','#66817b'); R(g,233,53,74,3,brass);
  R(g,230,57,82,4,teal);R(g,231,59,80,2,'#627c73');
  // Ticket dispenser with two individual physical keys and a paper tray.
  R(g,7,18,92,66,'#8d836e');frame(g,8,13,89,68,'#2a4e5b','#e3cd9a','#7f9b99',2);
  frame(g,11,16,83,19,'#40585e','#b7c5b2','#275765',1);label(g,'TICKETS',52,22,1,'#eff2d3');
  R(g,13,31,79,1,'#71a8a0');R(g,16,18,2,1,'#aac4ac');R(g,90,17,1,1,gold);
  R(g,15,20,7,2,brass);R(g,16,23,5,1,gold); fish(g,77,20,.6,'#a3d3ca','#4e898a');
  frame(g,12,37,39,30,navy,'#d0ddba','#4c8b84',2);frame(g,53,37,39,30,navy,'#edd7ae','#b98160',2);
  // The type labels are engraved pixel kana, legible without a device font.
  const glyphs={
    '大':['0001000','0001000','1111111','0001000','0010100','0100010','1000001'],
    '人':['0001000','0001000','0001000','0010100','0010100','0100010','1000001'],
    'こ':['0000000','0111110','0000010','0000000','0100000','0100000','0011111'],
    'ど':['0100010','0100001','0010010','0001100','0110000','0100000','0011111'],
    'も':['0010000','0111110','0010000','0111100','0010001','0010001','0001110']
  };
  for(const [x,child] of [[31,false],[73,true]]){
    const headY=child?43:41;
    R(g,x-2,headY,4,4,ivory);R(g,x-3,headY+5,6,3,ivory);
    R(g,x-4,headY+5,1,3,ivory);R(g,x+3,headY+5,1,3,ivory);
    R(g,x-2,headY+8,2,child?2:3,ivory);R(g,x+1,headY+8,2,child?2:3,ivory);
    if(child){R(g,x-3,headY-1,5,1,gold);R(g,x-3,headY,7,1,gold);}
    const text=child?'こども':'大人',left=x-Math.floor((text.length*8-1)/2);
    [...text].forEach((ch,n)=>glyphs[ch].forEach((row,v)=>[...row].forEach((bit,u)=>{
      if(bit==='1')R(g,left+8*n+u,55+v,1,1,ivory);
    })));
  }
  for(const [x,c] of [[14,'#84b7a0'],[55,'#dbac88']]){
    R(g,x,39,34,1,c);R(g,x,40,1,22,c);R(g,x+2,64,31,1,'#53706a');R(g,x+31,60,2,2,'#e3d5a0');
  }
  frame(g,14,69,76,9,navy,'#bbbeaa','#5d7978',1);R(g,29,72,45,3,dark);R(g,30,74,44,1,'#aeb49f');
  for(let i=0;i<4;i++)R(g,13+i*4,79,2,1,'#4e6967');
  fern(g,193,54,.78);
  frame(g,114,42,23,10,'#666454','#dbc28e','#517778',1);R(g,116,45,8,1,'#c7d4ac');
  R(g,130,45,4,1,gold);R(g,132,44,1,3,gold);
  lamp(g,106,9);lamp(g,202,8);
  rail(g,263,72,31);
  // A green lamp and rotating turnstile mark the real admission handoff.
  frame(g,291,78,15,20,'#425955','#c4cbb3','#829b93',1);
  R(g,293,77,11,3,navy);R(g,295,78,6,1,'#8fd29f');
  polygon(g,[[293,87],[277,94],[276,93],[292,85]],'#58716b');R(g,281,91,3,1,'#e6d9a9');
  counterTop(g,false);till(g,111,58);
  frame(g,156,80,32,8,'#796c55','#f1dfb4','#caae80',1);R(g,159,82,25,1,'#ae936b');
  // Brass desk bell and ticket stub receptacle.
  // Paper roll and stamped strip lying on the far corner of the desk.
  R(g,3,84,9,5,'#997c60');R(g,4,82,7,5,'#eadcb6');R(g,4,82,2,4,'#c4b291');
  R(g,6,83,1,2,'#847d6c');R(g,9,85,10,2,'#e9ddc2');R(g,13,85,3,1,'#5e978e');
  R(g,149,78,5,2,navy);R(g,150,75,3,3,brass);R(g,151,74,1,2,gold);
}
function shopBase(g) {
  tiledHall(g);
  pane(g,143,10,61,31);pane(g,248,11,60,32);
  R2(g,209,13,34,25,'#d8bd88','#685d50');R(g,212,16,28,19,'#5d9499');fish(g,217,20,.87,'#d1e4c6');
  R(g,214,32,22,1,'#99c2b0');
  // Display case. Each band and hook is aligned to its actual product bay.
  frame(g,4,10,108,72,'#624c40','#e5bc86','#ac7a56',2);
  frame(g,8,14,100,15,'#745846','#e1c391','#365e65',1);
  label(g,'MARINE GIFTS',58,19,1,'#f8e6b0');
  R(g,8,31,100,44,'#617b74');
  for(let i=0;i<8;i++){R(g,9+i*13,32,2,41,'#72887a');R(g,11+i*13,32,1,41,'#5a706a');}
  for(const x of [7,44,77,108]){R(g,x-1,30,3,46,'#875e46');R(g,x-1,30,1,44,'#e4bf8b');}
  for(const y of [37,71,78]){R(g,5,y,107,4,'#7c5b48');R(g,5,y,107,1,'#ebc697');R(g,7,y+1,103,1,'#c79969');}
  // Slender gold display pegs and a lined paper backing.
  for(const x of [15,37,49,65,85,98]){
    R(g,x,34,1,5,'#53665b');R(g,x,35,3,1,'#d6bb83');
  }
  for(const x of [22,53,85]){R(g,x,73,12,4,'#eee2bc');R(g,x+2,74,7,1,'#8c7863');}
  fern(g,124,60,.88);
  // A striped canvas valance casts a shadow onto the goods case.
  for(let x=4;x<111;x+=10){
    R2(g,x,8,10,5,'#ead3a0',(x-4)%20?'#d3b77e':'#5c8c86');
    R(g,x+1,12,8,2,(x-4)%20?'#aa8b61':'#456f70');
  }
  lamp(g,125,8);lamp(g,225,8);rail(g,267,73,33);
  counterTop(g,true);till(g,148,61);
  // Scanner window is set into a sloped black surround with a coiled lead.
  polygon(g,[[116,78],[130,76],[138,83],[136,88],[116,89],[111,85]],navy);
  polygon(g,[[116,79],[129,78],[134,83],[118,86],[114,84]],'#779098');
  polygon(g,[[118,80],[128,79],[132,82],[120,84]],'#263f51');
  // Invoice pad and small brass pen, separated from the scanner glass.
  R(g,13,81,18,8,'#998163');R(g,14,80,16,7,'#c9a679');R(g,16,80,13,6,'#eaddb8');
  R(g,18,81,7,1,'#a3a492');R(g,18,83,9,1,'#aba48e');R(g,26,79,7,1,'#906949');R(g,32,78,2,1,gold);
  R(g,120,81,8,1,'#d48f8b');R(g,135,84,4,2,'#4b6264');R(g,139,82,6,2,'#4b6264');
}
function base(type) {
  if(backgrounds.has(type))return backgrounds.get(type);
  const c=document.createElement('canvas'); c.width=320;c.height=128;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  (type==='shop'?shopBase:deskBase)(g);backgrounds.set(type,c);return c;
}
function ticket(g,x,y,id) {
  const adult=id==='adult-ticket', trim=adult?'#398b86':'#bd7f59';
  R(g,x-1,y+1,20,10,'#6f6454');R(g,x,y,18,10,'#f5e4b8');
  R(g,x+1,y+1,16,2,trim);R(g,x+1,y+8,16,1,trim);
  R(g,x+12,y+3,1,2,'#bcad8f');R(g,x+12,y+6,1,1,'#bcad8f');
  fish(g,x+2,y+3,.43,trim);R(g,x+14,y+4,2,3,trim);
}
function souvenir(g,x,y,id,scale=1) {
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
  const r=(x,y,w,h,c)=>R(g,x,y,w,h,c), p=(pts,c)=>polygon(g,pts,c);
  if(id==='aquarium-plush'){
    p([[0,10],[2,7],[5,5],[10,4],[15,5],[17,8],[18,10],[20,7],[22,7],[23,4],[25,4],[25,10],[23,13],[19,14],[17,16],[12,18],[7,18],[3,16],[1,13]],'#2c5066');
    p([[1,10],[4,7],[8,5],[12,5],[16,7],[17,10],[20,11],[24,7],[24,10],[21,13],[17,13],[13,16],[7,16],[3,14]],'#5994a5');
    p([[2,11],[5,11],[8,13],[13,13],[17,12],[15,15],[12,17],[7,17],[4,15]],'#d5e4d4');
    r(5,7,5,1,'#8bc2c2');r(4,9,1,2,'#253d48');r(4,9,1,1,'#f7f4db');
    r(7,11,2,1,'#d79b8a');r(13,9,1,2,'#6ea8b3');r(14,10,1,1,'#a1c4bf');
    p([[12,11],[15,11],[14,14],[11,15],[10,14]],'#44768a');r(11,13,2,1,'#6da3af');
    r(8,5,2,1,'#385c6a');r(8,3,1,2,'#8fd4d4');r(6,2,2,1,'#b4e6dc');r(10,2,1,1,'#c2ecdf');
  }else if(id==='ray-keyring'){
    r(10,0,5,1,gold);r(9,1,1,4,brass);r(14,1,1,4,'#846e56');r(10,4,4,1,gold);
    r(11,5,2,3,'#a7a49c');r(12,7,2,1,'#ebd9aa');
    p([[1,11],[7,10],[11,7],[14,8],[16,11],[22,13],[24,15],[19,15],[14,14],[13,18],[14,21],[12,20],[10,15],[6,14],[1,14]],'#354b64');
    p([[2,12],[8,11],[12,8],[14,10],[16,12],[21,14],[16,13],[13,14],[12,16],[11,14],[7,13],[2,13]],'#668faf');
    r(10,10,3,1,'#94b6be');r(11,11,1,1,'#243b50');r(14,11,1,1,'#243b50');r(4,12,2,1,'#9bb3be');r(17,13,2,1,'#aac4ca');
  }else if(id==='jelly-postcard'){
    r(2,2,17,20,'#776b63');r(1,1,17,20,'#eee9cc');r(3,3,13,14,'#4b8194');r(3,3,13,3,'#6eacc1');
    p([[5,9],[6,7],[7,6],[10,5],[12,6],[14,9],[14,10],[5,10]],'#deb9cf');
    r(7,7,4,1,'#f8dfdd');r(5,10,9,1,'#997baf');
    for(let i=0;i<3;i++){r(6+i*3,11,1,2,'#e7cddd');r(7+i*3,13,1,i%2?3:2,'#a6adce');}
    r(3,18,8,1,'#788f8f');r(13,18,3,1,'#bf9581');
  }
  g.restore();
}
function basket(g,x,y,contents) {
  polygon(g,[[x,y+5],[x+22,y+5],[x+20,y+16],[x+4,y+16]],'#4f6769');
  R(g,x+4,y+1,15,2,'#4f6769');R(g,x+2,y+2,3,6,'#5a7978');R(g,x+18,y+2,3,6,'#5a7978');
  if(contents)souvenir(g,x+5,y-3,contents,.64);
  R2(g,x,y+6,23,3,'#d07f62','#a26454');
  polygon(g,[[x+2,y+9],[x+21,y+9],[x+20,y+15],[x+4,y+15]],'#a1705d');
  for(let i=0;i<5;i++)R(g,x+4+i*3,y+10,1,4,'#644e4b');
}
function floatingMark(g,x,y,kind,amount) {
  const lift=Math.round(4*amount);
  if(kind==='happy'){
    for(const [dx,dy] of [[0,2],[6,-3],[-4,-2]]){
      const xx=x+dx,yy=y+dy-lift;
      R(g,xx,yy-1,1,3,gold);R(g,xx-1,yy,3,1,ivory);
    }
  }else if(kind==='confused'){
    R(g,x-2,y-4-lift,4,1,'#91605b');R(g,x+1,y-3-lift,1,2,'#783e44');R(g,x-1,y-1-lift,2,1,'#783e44');R(g,x-1,y+2-lift,1,1,'#783e44');
  }
}
function sceneClock(layout){
  const a=layout.animation;
  if(!a || !Number.isFinite(a.startedAt))return null;
  const duration=a.action==='hand'?430:a.action==='issue'||a.action==='scan'?330:420;
  const t=(layout.now-a.startedAt)/duration;
  return t>=0 && t<1 ? {...a,t} : null;
}
function addHit(regions,action,order,value,label,x,y,w,h) {
  if(order)regions.push({action,order:order.id,value:String(value),label,x,y,w,h});
}
function customerStage(ctx,layout,order,stage,a,hits) {
  const desk=layout.type==='counter', orders=layout.orders??[];
  const people=layout.game?.visitors??[];
  const guests=orders.map(o=>({order:o,visitor:people.find(v=>v.id===o.visitorId)})).filter(entry=>entry.visitor);
  // The simulation may remove a served guest on the same tick as the receipt.
  // Use the actual person captured at handoff for their last step away.
  const hand=a?.action==='hand' && a.success!==false;
  let handTo=null;
  for(let i=Math.min(guests.length,4)-1;i>=0;i--){
    const {visitor,order:guestOrder}=guests[i], [sx,sy]=positions[i];
    const who=a?.visitorId??a?.visitor?.id;
    const reaction=!!a && ((who!=null && String(who)===String(visitor.id)) || (guestOrder && a.orderId===guestOrder.id));
    let x=sx,y=sy;
    const move=layout.lineMoves?.get(guestOrder.id);
    if(move){
      const t=clamp(((layout.now??0)-move.start)/220),remaining=(1-t)*(1-t);
      const [startX,startY]=positions[move.from]??[sx+9,sy-2];
      x+=Math.round((startX-sx)*remaining);y+=Math.round((startY-sy)*remaining);
    }
    if(hand && reaction)handTo={x,y,visitor};
    const waiting=guestOrder && layout.game.minute>=guestOrder.expiresAt-10;
    const mood=reaction?(a.success===false || a.action==='wrong'?'confused':hand?'happy':'normal'):waiting?'impatient':'normal';
    const phase=((layout.now??0)/1700+visitor.id*.32)%1;
    drawServiceVisitor(ctx,x,y,visitor,{mood,pose:stage==='hand' && guestOrder?.id===order?.id || (hand && reaction)?'receive':'wait',phase,face:'left'});
    if(reaction && (mood==='happy' || mood==='confused'))floatingMark(ctx,x+7,y-(serviceGuestIsChild(visitor)?33:40),mood,a.t);
    if(guestOrder?.id===order?.id && !hand){
      const markerY=y-(serviceGuestIsChild(visitor)?35:41);
      polygon(ctx,[[x-3,markerY],[x+3,markerY],[x,markerY+3]],'#744f41');
      R(ctx,x-2,markerY,4,1,gold);
    }
    if(guestOrder && stage==='hand')addHit(hits,'hand',order,visitor.id,(serviceGuestIsChild(visitor)?'子ども':'大人')+'のお客 '+visitor.id+' に渡す',sx-12,sy-35,24,40);
  }
  if(hand && a.visitor && !guests.some(entry=>entry.visitor.id===a.visitor.id)){
    const [sx,sy]=positions[Math.min(3,Math.max(0,a.queueIndex??0))];
    const x=sx+Math.round(14*a.t),y=sy+Math.round(8*a.t),visitor=a.visitor;
    handTo={x,y,visitor};
    ctx.save();ctx.globalAlpha=Math.min(1,(1-a.t)*2.5);
    drawServiceVisitor(ctx,x,y,visitor,{mood:'happy',pose:'receive',phase:a.t,face:'left'});
    floatingMark(ctx,x+7,y-(serviceGuestIsChild(visitor)?33:40),'happy',a.t);ctx.restore();
  }
  // Staggered portrait locations are close in depth. Shared edges keep even a
  // tall adult's tap from landing on the next person in line.
  if(desk){
    R(ctx,210,96,5,24,'#66847a');R(ctx,210,96,2,25,'#abb8a0');R(ctx,207,121,12,3,'#7a8982');
    R(ctx,207,93,12,5,navy);R(ctx,209,93,8,2,'#d3c093');
    R(ctx,208,91,10,2,stage==='hand'?'#bddeb3':'#bac8ab');
  }
  return handTo;
}
function livingWindow(g,shop,now) {
  const x=shop?148:118, y=shop?17:18, span=shop?50:34;
  g.save();g.beginPath();g.rect(x,y,span,16);g.clip();
  for(let i=0;i<3;i++){
    const progress=(now/2400+i*2.2)%(Math.PI*2),dx=Math.round((Math.sin(progress)*.42+.5)*(span-7));
    const yy=y+2+4*i+Math.round(Math.sin(progress*2));
    const body=i===0?'#e0a071':i===1?'#e7ce78':'#78acc2';
    g.save();g.translate(x+dx,yy);
    if(Math.cos(progress)<0){g.translate(8,0);g.scale(-1,1);}
    polygon(g,[[0,0],[3,2],[5,1],[7,1],[9,3],[7,4],[4,4],[3,3],[0,5]],body);
    R(g,4,2,1,2,i===0?'#fae8cc':'#d9dfbc');R(g,7,2,1,1,'#365e6a');g.restore();
  }
  for(let i=0;i<3;i++){
    const h=Math.floor((now/(400+i*50)+i*5)%16);
    R(g,x+7+i*11+(h%6>3?1:0),y+15-h,1,1,'#c7e7d8');
  }
  g.restore();
}
function shopItems(g,item,stage,selected,order,hits) {
  const goods=shopShelf(item);
  for(const good of goods){
    const x=shelfX[good.id];if(x==null)continue;
    if(good.stock>0) {
      const offset=good.id==='ray-keyring'?4:0;
      if(good.stock>2 && good.id!=='ray-keyring')souvenir(g,x-7,binY+2,good.id,.76);
      if(good.stock>1 && good.id==='ray-keyring')souvenir(g,x-6,binY-3,good.id,.75);
      souvenir(g,x-3,binY-offset,good.id);
      if(stage==='pick')addHit(hits,'pick',order,good.id,good.name+'を取る',x-11,36,31,39);
    }else{
      R(g,x-2,62,16,6,'#ded3b6');R(g,x,64,12,2,'#988770');
    }
  }
  // In-flight pieces are separate from stock on the shelf. They remain attached
  // to their order until the simulation confirms payment and delivery.
  if(stage==='scan')addHit(hits,'scan',order,selected,'スキャナーで会計する',110,67,65,25);
}
export function drawCounterScene(ctx,layout) {
  const {type,orders=[],item}=layout, desk=type==='counter', hits=[];
  const order=typeof layout.selectedOrder==='object'?layout.selectedOrder:orders.find(o=>o.id===layout.selectedOrder);
  const stage=order?.stage??(desk?'issue':'pick'), selected=order?.recipeId;
  const a=sceneClock(layout);
  const picked=a?.value && (stockNames[a.value] || String(a.value).endsWith('-ticket'));
  const good=a?.recipeId??(picked?a.value:selected);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(base(type),0,0);livingWindow(ctx,!desk,layout.now??0);
  if(desk){
    if(stage==='issue'){
      addHit(hits,'issue',order,'adult-ticket','大人の入場券を発券する',12,36,39,32);
      addHit(hits,'issue',order,'child-ticket','子どもの入場券を発券する',52,36,40,32);
    }
  }else{
    shopItems(ctx,item,stage,selected,order,hits);
    basket(ctx,74,77,stage==='scan' && !(a?.action==='pick' && a.success!==false)?selected:null);
  }
  const destination=customerStage(ctx,layout,order,stage,a,hits);
  const phase=a?.t??1;
  if(desk && a?.action==='issue' && a.success!==false){
    const extension=Math.round(9*Math.min(1,phase/.40));
    if(phase<.42){
      ctx.save();ctx.beginPath();ctx.rect(38,74,24,extension);ctx.clip();ticket(ctx,42,74,good);ctx.restore();
    }else{
      const t=clamp((phase-.42)/.58); ticket(ctx,42+120*t,74+4*t-Math.sin(t*Math.PI)*8,good);
    }
  }else if(desk && stage==='hand' && selected)ticket(ctx,162,78,selected);
  if(!desk){
    if(a?.action==='pick' && a.success!==false && shelfX[good]!=null){
      const t=clamp(phase*1.25);souvenir(ctx,shelfX[good]+(83-shelfX[good])*t,binY+(79-binY)*t-10*Math.sin(t*Math.PI),good,.82);
    }else if(a?.action==='scan' && a.success!==false){
      const t=clamp(phase*1.4);souvenir(ctx,83+80*t,78-6*Math.sin(t*Math.PI),good,.82);
      if(t>.22 && phase<.8){R(ctx,118,81,15,1,'#fff0c0');R(ctx,120,82,10,1,'#f07767');}
    }else if(stage==='hand' && selected)souvenir(ctx,177,75,selected,.74);
  }
  if(a?.action==='hand' && a.success!==false && destination){
    const t=clamp(phase/.74),endX=destination.x-14,endY=destination.y-(serviceGuestIsChild(destination.visitor)?13:18);
    const sx=desk?162:178, sy=desk?78:77, x=sx+(endX-sx)*t,y=sy+(endY-sy)*t-9*Math.sin(t*Math.PI);
    if(desk)ticket(ctx,x,y,good);else souvenir(ctx,x,y,good,.68);
    if(phase<.8){
      R(ctx,desk?118:155,desk?61:64,14,1,'#ccf2bd');
      for(let i=0;i<3;i++)R(ctx,(desk?123:162)+3*i,(desk?58:61)-3-Math.round(phase*5),1,2,gold);
    }
  }
  ctx.restore();return hits;
}

// Furniture shared by the shop and the admissions hall.
export { souvenir, pane as hallWindow, lamp as pendantLamp, fern as pottedFern, till as cashRegister, ticket as paperTicket };
