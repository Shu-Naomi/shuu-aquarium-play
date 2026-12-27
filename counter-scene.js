// The gift shop and the admissions hall share their furniture and people.
import { R, polygon, frame, fish, label } from './venue-pixels.js';
import { drawReceptionGuest, receptionGuestHeight } from './reception-guests.js';
import { shopShelf, shopItems, shopTray } from './commerce.js';

const navy='#243c4a', brass='#bb955e', gold='#eed69a', ivory='#f4ead0';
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
function ticket(g,x,y,id) {
  const adult=id==='adult-ticket', trim=adult?'#398b86':'#bd7f59';
  R(g,x-1,y+1,20,10,'#6f6454');R(g,x,y,18,10,'#f5e4b8');
  R(g,x+1,y+1,16,2,trim);R(g,x+1,y+8,16,1,trim);
  R(g,x+12,y+3,1,2,'#bcad8f');R(g,x+12,y+6,1,1,'#bcad8f');
  fish(g,x+2,y+3,.43,trim);R(g,x+14,y+4,2,3,trim);
}

// Marine gift shop. The stocked display bays share the item pictures
// used by the order slips and the left thumb controls.
export const SHOP_SIZE=Object.freeze({width:480,height:192});
const displays=[
  {id:'aquarium-plush',x:10,sky:'#b4e6de',sea:'#518cac',trim:'#245779'},
  {id:'ray-keyring',x:76,sky:'#ffe5a6',sea:'#cd9660',trim:'#934d32'},
  {id:'jelly-postcard',x:142,sky:'#f6d5de',sea:'#ae7da7',trim:'#6c456f'}
];
const expanded=[...displays,{id:'shu-plush',x:208,sky:'#ffe1a6',sea:'#cc745a',trim:'#894341'}];
const guestPositions=[[308,166],[357,153],[405,140],[453,127]];
const illustrations=new Map();
function canvasOf(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  paint(g);return c;
}
function whale(g){
  // Corduroy whale. Stitching follows the belly seam and tail fin.
  const p=(pts,c)=>polygon(g,pts,c);
  const ink='#21384c';
  const shape=[[1,22],[2,17],[6,12],[11,9],[17,8],[25,9],[29,11],[33,16],[35,21],[38,20],[39,13],[43,10],[47,10],[47,18],[45,21],[41,24],[38,25],[36,30],[31,34],[25,36],[14,36],[8,34],[3,30]];
  p(shape,ink);
  p([[3,21],[5,16],[11,11],[18,10],[25,11],[31,15],[34,23],[39,22],[41,14],[46,12],[44,19],[39,23],[35,24],[33,30],[28,33],[17,34],[11,33],[5,30]],'#366987');
  p([[3,22],[5,16],[11,11],[18,10],[25,11],[31,15],[33,21],[29,25],[20,27],[10,23]],'#499dc1');
  p([[5,18],[10,13],[16,10],[22,11],[18,13],[13,13],[9,16]],'#99dce2');
  p([[5,23],[11,24],[17,27],[25,28],[31,27],[35,25],[32,31],[26,34],[15,35],[8,32],[4,28]],'#a8c7c6');
  p([[4,22],[10,23],[17,26],[24,26],[29,25],[27,30],[20,33],[12,32],[7,30],[4,27]],'#fff3d5');
  for(const [x,y] of [[6,21],[10,22],[14,24],[18,25],[22,25],[26,24],[30,23],[38,22],[42,19]])R(g,x,y,2,1,'#2f6686');
  p([[20,22],[25,21],[30,23],[27,27],[22,30],[18,30],[17,28]],ink);
  p([[20,23],[25,22],[28,23],[23,27],[19,28]],'#559ec1');
  R(g,21,23,4,1,'#88d5ea');R(g,40,16,2,3,'#87d1d7');
  R(g,8,18,5,4,ink);R(g,9,17,3,6,ink);R(g,9,18,2,2,'#fffbdd');
  R(g,13,21,4,2,'#ed9389');R(g,14,21,2,1,'#f8b5ad');
  R(g,5,24,2,1,ink);R(g,7,25,3,1,ink);R(g,10,24,1,1,ink);
  for(const [x,y] of [[21,14],[24,12],[26,16],[28,18],[31,19]])R(g,x,y,2,2,'#93d7db');
  R(g,15,7,5,2,ink);
  for(const [x,y,w,h] of [[16,5,2,3],[14,3,3,3],[19,2,3,3],[11,2,3,2],[20,1,3,2],[24,3,2,2],[8,5,2,2]]) {
    R(g,x,y,w,h,'#468fc2');R(g,x,y,w-1,1,'#84e4ee');
  }
}
function ray(g){
  const outline='#422f42';
  for(const [x,y,w,h] of [[18,0,11,2],[16,2,3,3],[28,2,3,3],[15,5,3,5],[29,5,3,5],[16,9,3,3],[28,9,3,3],[18,11,11,2]]){
    R(g,x,y,w,h,'#834c2f');R(g,x,y,w-1,h-1,'#efb346');R(g,x,y,1,1,'#fff4b3');
  }
  R(g,21,9,5,9,outline);R(g,22,10,3,8,'#e7a246');R(g,22,10,1,6,'#fff4b3');
  const wing=[[0,21],[9,20],[13,18],[18,14],[23,12],[29,13],[34,16],[39,20],[47,21],[45,26],[41,28],[34,27],[30,30],[28,30],[31,34],[34,34],[36,32],[37,34],[35,37],[31,37],[26,35],[23,31],[19,30],[15,27],[6,28],[2,26]];
  polygon(g,wing,outline);
  polygon(g,[[2,22],[9,21],[14,19],[19,15],[23,14],[28,15],[34,18],[39,21],[45,22],[42,26],[33,25],[27,29],[23,29],[17,25],[7,26],[4,25]],'#a05532');
  polygon(g,[[3,22],[11,21],[17,17],[21,15],[28,15],[34,18],[41,22],[44,22],[41,24],[35,24],[28,27],[22,27],[14,24],[7,25]],'#df8738');
  polygon(g,[[12,22],[21,18],[28,18],[36,22],[31,23],[27,26],[23,26],[17,23]],'#f6b94b');
  polygon(g,[[17,23],[23,23],[26,24],[32,22],[28,26],[22,26]],'#fff0b8');
  for(const x of [19,28]){R(g,x,19,2,3,outline);R(g,x,19,1,1,'#fffbd7');}
  R(g,23,23,3,1,outline);R(g,17,22,2,1,'#de6c51');R(g,30,22,2,1,'#de6c51');
  for(const [x,y] of [[9,22],[14,20],[16,18],[20,16],[26,16],[32,18],[35,21],[39,22]])R(g,x,y,2,1,'#ffe398');
  R(g,28,33,2,1,'#ef9f3f');R(g,30,35,4,1,'#ef9f3f');
}
function jelly(g){
  frame(g,7,5,30,34,'#64506a','#f8efd7','#debea3',2);
  frame(g,11,1,30,36,'#473951','#fff9e6','#fff1cf',1);
  const water=['#378eaa','#366799','#475e96','#434979','#3b3670'];
  water.forEach((c,i)=>R(g,14,4+5*i,24,5,c));
  for(const [x,y] of [[16,7],[35,6],[32,9],[29,23],[16,18],[21,24],[35,19],[24,6]])R(g,x,y,1,1,'#c3faf1');
  for(let i=0;i<4;i++){
    const x=20+i*3;
    for(let y=0;y<7+(i%2)*3;y++)R(g,x+Math.round(Math.sin(y+i)),16+y,2,1,i%2?'#ec90d0':'#bf86d4');
  }
  polygon(g,[[17,16],[18,12],[21,9],[25,7],[29,8],[33,11],[34,16],[31,18],[20,18]],'#af6eac');
  polygon(g,[[18,15],[19,12],[22,9],[26,8],[30,10],[33,15],[30,16],[26,15],[22,16]],'#fcacd6');
  R(g,21,11,3,1,'#fff1ee');R(g,20,12,2,2,'#fff1ee');R(g,23,10,4,1,'#fff1ee');
  R(g,24,13,1,2,'#843972');R(g,29,13,1,2,'#843972');R(g,26,15,2,1,'#843972');
  R(g,14,31,12,1,'#725074');R(g,14,33,7,1,'#c59a99');R(g,33,30,5,4,'#9b406c');R(g,34,31,3,2,'#ffafaf');
}
// A little red Shiba with a curled tail, blue collar and brass tag.
function shiba(g){
  const colors={d:'#663633',r:'#b45335',o:'#eb8543',a:'#ffb964',w:'#fff1d2',u:'#e7b989',b:'#167d9b',m:'#87eff0',k:'#2a2232',g:'#ffd55e'};
  const pixels=[
    '     dd       dd','    daad     daad','    dowrdddddrowd','    dorooooooorod',
    '    dooaaaaaaaoord','   dooaooooooooood','   doowwooooowwood','   dooooooooooooord',
    '   dwowkkoowokkwwd dd','   dwwkwwwkwwwkwwddaod','   drwwwkkkkwwwwrdawod',
    '    drwwwwwwwwwrdoawod','     dbbmmgmmbbdorood','     droowwwworrrrd',
    '    dooowwwwwwooord','    droowwwwwworrord','    droowwwwwworrord',
    '    dwwwuwwwwuwwwurd','    dwwwudddduwwwudd','     dddd    dddd'
  ];
  pixels.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v])R(g,x*2,y*2,2,2,colors[v]);}));
}
function souvenir(g,x,y,id,scale=1){
  const painter=id==='aquarium-plush'?whale:id==='ray-keyring'?ray:id==='jelly-postcard'?jelly:id==='shu-plush'?shiba:null;
  if(!painter)return;
  if(!illustrations.has(id))illustrations.set(id,canvasOf(48,40,painter));
  g.drawImage(illustrations.get(id),Math.round(x),Math.round(y),Math.round(24*scale),Math.round(20*scale));
}

// Brass-rimmed reef tank framed by beadboard, floor tiles and an oak sill.
function gallery(g){
  R(g,0,0,480,192,'#4c3640');
  for(let x=202;x<480;x+=17){
    R2(g,x,0,16,96,'#db9061',x%2?'#955749':'#ad694e');
    for(let y=0;y<92;y+=12)R(g,x+((y*3+x)%11),y,1,5,'#bb7658');
  }
  frame(g,221,7,248,79,'#382f41','#efb572','#ba7650',2);
  pane(g,225,11,240,70);
  for(let n=0;n<36;n++){
    const x=230+(n*31)%213,y=17+(n*7)%12;
    R(g,x,y,3+(n*3)%12,1,n%3?'#bce5d7':'#f0f4d9');
    R(g,x+2,y+1,2,1,'#94d9d3');
  }
  for(const x of [246,263,316,333,386,420,435]){
    polygon(g,[[x,18],[x+9,18],[x-12,60],[x-15,60]],'#ddfff335');
    R(g,x+2,23,3,1,'#f2ffe59e');
  }
  // Spires of red fan coral and swaying fronds in the foreground.
  for(const x of [234,243,275,316,370,411,440,454]){
    const h=11+(x*41)%14;
    for(let i=0;i<h;i++){
      const xx=Math.round(x+Math.sin(i*.3+x)*2),y=76-i;
      R(g,xx,y,4,1,'#286960');R(g,xx,y,2,1,'#7eaf6e');
      if(i%4===0)R(g,xx-2,y-1,2,2,'#acc681');
      if(i%5===0)R(g,xx+3,y-2,3,3,'#58995e');
    }
  }
  for(const x of [256,299,380,424]){
    for(const [dx,dy,w,h] of [[0,60,3,16],[-6,64,7,3],[-7,56,3,10],[3,68,6,3],[7,63,3,7],[9,59,2,5],[0,55,2,5],[-9,59,2,3]]){
      R(g,x+dx,dy,w,h,'#ba6050');R(g,x+dx,dy,1,h,'#fcad73');R(g,x+dx,dy,w,1,'#ffd797');
    }
  }
  for(let n=0;n<40;n++){
    const x=229+n*5.7,y=73+(n*3)%4;
    R(g,x,y,6,77-y,'#496d77');R(g,x,y,4,1,n%3?'#abc2a9':'#95ab99');
  }
  for(const x of [222,465]){
    for(const y of [10,76]){
      frame(g,x,y,4,4,'#422e31','#ffd598','#b3784a');
      R(g,x+1,y+1,1,1,'#fff4ac');
    }
  }
  frame(g,212,85,264,10,'#452d36','#ffdb93','#c97b46',2);
  R(g,218,89,245,2,'#8c5345');R(g,217,95,257,3,'#654747');
  for(let j=0;j<7;j++)for(let i=0;i<12;i++){
    const x=200+i*26-(j%2)*13,y=98+j*14;
    R2(g,x,y,25,13,'#f8dfae',i%2?'#c69778':'#d6b386');
    R(g,x+3,y+10,11,1,'#b58268');R(g,x+13,y+5,4,1,'#e3bf91');
  }
  polygon(g,[[270,164],[450,108],[480,114],[480,135],[297,191],[270,191]],'#714651');
  polygon(g,[[270,167],[450,111],[480,117],[480,131],[294,188],[270,188]],'#edb773');
  polygon(g,[[270,170],[450,114],[480,120],[480,128],[290,185],[270,185]],'#338b88');
  for(let i=0;i<11;i++){
    const x=288+i*18,y=175-i*5.6;
    R(g,x,y,5,1,'#84c0ac');R(g,x+5,y-2,4,2,'#5fa79b');R(g,x+9,y-3,7,1,'#93cbab');
  }
  fern(g,211,83,1.3);fern(g,456,88,1);
  lamp(g,230,16);lamp(g,350,10);lamp(g,460,16);
}
function marquee(g,bays){
  R(g,0,0,212,123,'#362b39');
  for(let i=0;i<13;i++){
    const x=i*16,w=16;
    const [lit,c,shadow]=i%2?['#f9e1aa','#ffefb9','#cb8d5a']:['#f99b73','#dd5c4a','#9f3941'];
    R(g,x,0,w,35,c);R(g,x,1,w,5,shadow);R(g,x,8,w,2,lit);
    R(g,x,27,w,6,shadow);R(g,x+2,33,w-4,3,shadow);R(g,x+4,36,w-8,1,shadow);
    R(g,x+1,27,w-2,4,c);R(g,x+3,30,w-6,3,c);R(g,x+5,33,w-10,1,c);
    R(g,x+2,27,3,3,lit);
  }
  frame(g,26,4,157,24,'#642f30','#f9cf79','#9d5638',2);
  frame(g,29,7,151,18,navy,'#4c9085','#214c59',1);
  for(const x of [34,170]){
    R(g,x,13,4,5,'#e39458');R(g,x+1,12,2,7,'#ffdd86');
    R(g,x-2,15,8,1,'#fff4c3');
  }
  label(g,'MARINE GIFTS',104,12,2,'#121f36');
  label(g,'MARINE GIFTS',104,11,2,'#fff1bf');
  g.save();
  if(bays===expanded){g.translate(2,0);g.scale(.75,1);}
  for(const b of bays){
    const x=b.x;
    frame(g,x-3,40,66,82,'#432f39','#f1ae68','#975745',2);
    frame(g,x,43,60,71,'#7e423a','#693940',b.sea,2);
    R(g,x+2,46,56,50,b.sky);
    polygon(g,[[x+7,46],[x+16,46],[x+2,77],[x+2,57]],'#fff4cd5e');
    polygon(g,[[x+49,46],[x+54,46],[x+34,92],[x+31,92]],'#fff4cc5c');
    for(const [dx,y] of [[8,66],[38,49],[51,78],[5,82],[17,52],[44,57]]){
      R(g,x+dx,y,2,2,'#fff3c8');R(g,x+dx+1,y+2,2,1,'#fff3c8');
    }
    R(g,x+2,46,56,2,'#48364947');R(g,x+12,45,36,2,'#f7d68c');R(g,x+14,46,32,1,'#fffad2');
    for(let k=0;k<14;k++){
      const lx=x+2+k*4,y=89+Math.round(Math.sin(k*.7)*2);
      R(g,lx,y,4,99-y,b.sea);R(g,lx,y,4,1,'#fff3c4');
    }
    R(g,x+4,95,52,4,b.trim);R(g,x+8,94,43,2,b.trim);
    frame(g,x,100,60,18,'#5a3841','#ffd586',b.trim,2);
    for(const xx of [x+4,x+53]){
      R(g,xx,108,3,3,'#cf9d60');R(g,xx,108,2,1,'#ffeaa5');
    }
  }
  g.restore();
}
function oakCounter(g){
  frame(g,-2,119,285,73,'#472d35','#e6a460','#864539',2);
  for(let x=0;x<276;x+=24){
    R2(g,x,154,23,38,'#ecac65','#b66345');
    R(g,x+4,157,2,35,'#c6774d');R(g,x+17,164,1,21,'#9a533c');
  }
  for(let i=0;i<4;i++){
    const y=121+i*7;
    R(g,0,y,281,6,i%2?'#cf804b':'#dd9458');R(g,0,y+1,281,1,'#f2b769');
    for(let n=0;n<12;n++)R(g,((n*31+i*47)%265),y+3,6+n%8,1,'#b5754b');
  }
  frame(g,-2,149,285,10,'#643338','#ffcf74','#b96341',2);R(g,1,154,280,1,'#723c3a');
  frame(g,8,162,263,27,'#603440','#ffbd67','#184455',2);
  for(let i=0;i<15;i++){
    const x=11+i*17;
    for(let k=0;k<17;k++){
      const h=Math.round(3+Math.sin(k*.37)*2);
      R(g,x+k,186-h,1,h,'#3c8689');R(g,x+k,186-h,1,1,'#87c6a9');
    }
    if(i%3===0)fish(g,x+3,170-i%2,.8,i%2?'#f2bc65':'#76c5bc');
    else{R(g,x+5,175,2,2,'#6dada9');R(g,x+9,169,1,1,gold);}
  }
  // Brass ribbon spool, wrapped sample and paper bags.
  for(const [x,y,color] of [[13,125,'#658886'],[42,128,'#bc5c5c']]){
    frame(g,x,y,24,17,'#713c3c','#f7da9f',color);
    R(g,x+9,y,5,16,'#e9af5d');R(g,x+10,y,1,16,'#fff7c8');
    R(g,x+1,y+5,21,3,'#efc072');R(g,x+1,y+5,21,1,'#fff6b0');
    R(g,x+5,y-3,6,4,'#ecbb68');R(g,x+12,y-4,6,4,'#ffe992');
    R(g,x+7,y-2,3,2,'#a66c3e');R(g,x+13,y-3,3,2,'#bc8243');
  }
  for(let i=0;i<3;i++){
    const x=78+12*i,y=129+(i%2)*3;
    frame(g,x,y,10,11,'#5a4242','#ffcd83',['#638d87','#bc5860','#65779c'][i]);
    R(g,x+2,y+4,6,1,'#ffe5a9');R(g,x-1,y+10,12,2,brass);
  }
  frame(g,131,125,67,20,'#844333','#f1c878','#335e61',2);
  for(const x of [137,190]){
    R(g,x,130,2,9,gold);R(g,x-2,133,6,2,gold);
  }
  g.save();g.translate(212,91);g.scale(2,2);till(g,0,0);g.restore();
  frame(g,225,96,36,11,'#243a47','#48645b','#113941',1);
}
const shopBackgrounds=new Map();
function swims(g,now){
  const seconds=now/1000;
  for(let i=0;i<7;i++){
    const x=245+(i*67)%192, y=67-((i*13+seconds*(4+i%3))%42);
    R(g,x,y,3,3,'#a4e5e3');R(g,x+1,y+1,1,1,'#74bfc6');R(g,x+2,y-4,1,1,ivory);
  }
  for(let n=0;n<5;n++){
    const x=453-((n*31+seconds*(9+n))%218),y=31+n%3*7+Math.sin(n+seconds)*4;
    const color=n%2?'#efb85b':'#85dada';
    fish(g,Math.round(x),Math.round(y),.77,navy);
    fish(g,Math.round(x)+1,Math.round(y)+1,.61,color);
    R(g,x+6,y+2,2,5,ivory);R(g,x+9,y+3,1,3,ivory);R(g,x+2,y+2,2,1,'#fff3bb');
    R(g,x+12,y+3,2,2,color);
  }
}
const figures=[0o75557,0o26227,0o71747,0o71717,0o55711,0o74717,0o74757,0o71111,0o75757,0o75717];
function numbers(g,n,x,y,size,c){
  const word=String(n),left=x-Math.floor((word.length*4-1)*size/2);
  for(let i=0;i<word.length;i++){
    const bits=figures[Number(word[i])];
    for(let b=0;b<15;b++)if(bits&(1<<(14-b)))R(g,left+(i*4+b%3)*size,y+Math.floor(b/3)*size,size,size,c);
  }
}
function shelves(g,item,order,step,hits,bays){
  const compact=bays===expanded;
  for(const good of shopShelf(item)){
    const b=bays.find(v=>v.id===good.id);
    if(!b)continue;
    const x=compact?Math.round(2+(b.x+30)*.75):b.x+30;
    if(good.stock){
      souvenir(g,x-(compact?19:24),compact?58:54,good.id,compact?1.6:2);
      numbers(g,good.stock,x,104,2,good.stock<=2?'#ffbe7a':'#fff7da');
    }else{
      frame(g,x-20,62,40,22,navy,'#ffd981','#85383b',2);
      label(g,'OUT',x,68,2,'#fff3d0');
      numbers(g,0,x,104,2,'#ffae9d');
    }
    if(order && step==='pick' && good.stock>0)hits.push({action:'pick',order:order.id,value:good.id,
      label:good.name+'を取る · 在庫 '+good.stock,x:x-(compact?24:32),y:39,w:compact?48:64,h:81});
  }
}
function bag(g,x,y){
  R(g,x+6,y-5,12,7,'#713839');R(g,x+8,y-3,8,5,'#f5cf85');
  R(g,x+9,y-2,6,4,navy);
  frame(g,x,y,24,25,'#4e3241','#ffdf98','#d98345',2);
  R(g,x+2,y+2,18,19,'#f8bd65');R(g,x+2,y+4,18,3,'#c35b45');R(g,x+2,y+5,18,1,'#ff9e71');
  fish(g,x+4,y+10,.75,'#315771');R(g,x+5,y+12,2,1,'#fff5c8');
}
function movement(layout,i){
  const o=layout.orders[i],move=layout.lineMoves?.get(o.id),[x,y]=guestPositions[i];
  if(!move)return {x,y,walking:false};
  const age=layout.now-move.start;
  const t=clamp((age-(move.from<0?0:160))/290);
  const [sx,sy]=guestPositions[move.from]??[Math.min(459,x+28),y-7];
  return {x:Math.round(sx+(x-sx)*t),y:Math.round(sy+(y-sy)*t),walking:t>0&&t<1};
}
function actors(g,layout,active,step,hits,a){
  const {game,orders,now}=layout;
  const roster=[];
  for(let i=orders.length-1;i>=0;i--){
    const o=orders[i],v=game.visitors.find(v=>v.id===o.visitorId);
    if(!v||!guestPositions[i])continue;
    const {x,y,walking}=movement(layout,i);
    const selected=o===active,wrong=o.id===a?.orderId&&a.success===false;
    const mood=wrong?'confused':o.expiresAt-game.minute<12?'impatient':'normal';
    roster.push({o,v,x,y,walking,mood,selected});
  }
  let gift;
  if(a?.action==='hand' && a.success!==false && a.visitor){
    const [x,y]=guestPositions[a.queueIndex]??guestPositions[0];
    const walking=a.t>.68,exit=clamp((a.t-.68)/.32);
    gift={v:a.visitor,x:x+Math.round(exit*14),y:y+Math.round(exit*20),walking,mood:'happy',exit};
    roster.push(gift);
  }
  for(const guest of roster){
    const {o,v,x,y,walking,mood,selected}=guest;
    const h=receptionGuestHeight(v);
    g.save();
    if(guest.exit)g.globalAlpha=1-guest.exit;
    const rim=selected?'#ffde69':'#6c544c';
    R(g,x-17,y-3,34,6,rim);R(g,x-13,y-5,26,10,rim);
    R(g,x-14,y-2,28,4,'#634b46');R(g,x-10,y-3,20,6,'#634b46');
    const pose=walking?'walk':guest===gift||selected&&step==='hand'?'receive':'wait';
    const cycle=walking?290:1800;
    drawReceptionGuest(g,v,x,y,{mood,pose,phase:((now+v.id*97)%cycle)/cycle});
    if(selected){
      const goods=shopItems(o),width=goods.length===1?40:goods.length*26+4;
      const cx=Math.min(SHOP_SIZE.width-width,x-width/2),cy=y-h-43;
      frame(g,cx,cy,width,35,navy,'#ffe794','#fff2c6',2);
      R(g,x-4,cy+34,9,3,navy);R(g,x-2,cy+37,5,2,navy);
      R(g,x-3,cy+32,7,3,'#fff2c6');R(g,x-1,cy+35,3,2,'#fff2c6');
      if(goods.length===1)souvenir(g,cx+2,cy+2,o.recipeId,1.5);
      else goods.forEach((id,i)=>souvenir(g,cx+3+26*i,cy+7,id));
      if(step==='hand')hits.push({action:'hand',order:o.id,value:String(o.visitorId),label:'お客さん'+o.visitorId+'にお渡し',
        x:Math.min(424,x-28),y:y-h-42,w:56,h:h+48});
    }
    g.restore();
  }
  return gift;
}
function drawTray(g,order,a,bays){
  const items=shopItems(order),placed=shopTray(order);
  // Only the active customer's tray is on the counter. Animate the actual
  // item tapped into the next bay; prior picks stay visible on fast taps.
  frame(g,6,121,197,33,'#54313a','#ffe2a1','#194956',2);
  for(let i=0;i<items.length;i++){
    const mid=104+(i-(items.length-1)/2)*62,id=placed[i];
    frame(g,mid-28,124,56,27,'#0e3245',id?'#80dba2':'#6f9d99',id?'#27665e':'#133743',1);
    if(!id){
      numbers(g,i+1,mid,132,2,'#81aea9');
      continue;
    }
    const moving=a?.action==='pick'&&a.success!==false&&a.orderId===order.id&&i===placed.length-1;
    const t=moving?clamp(a.t*2.5):1;
    const center=bays.find(v=>v.id===id).x+30;
    const x=bays===expanded?2+center*.75:center;
    souvenir(g,mid-15+(x-mid)*(1-t),125-66*(1-t)-18*Math.sin(Math.PI*t),id,1.25);
  }
}
function wrapping(g,order,step,a,gift,bays){
  const ready=step==='scan'||step==='hand';
  numbers(g,ready?order.price:0,243,99,1,ready?'#b4f8af':'#82bba8');
  if(step==='pick'||step==='scan')drawTray(g,order,a,bays);
  else if(step==='hand')bag(g,155,116);
  if(a?.action!=='scan'&&!gift)return;
  if(a.t<.47){
    R(g,142,119+36*a.t,45,3,'#d93555');R(g,139,119+36*a.t,52,1,'#fff2c8');
    R(g,226,97,34,9,'#beefab');
    R(g,217,93-22*a.t,8,8,'#fff6df');R(g,219,95-22*a.t,5,1,navy);
  }
  if(gift){
    const t=clamp(a.t/.68);
    const toY=gift.y-Math.round(receptionGuestHeight(gift.v)*.5);
    g.save();g.globalAlpha=1-gift.exit;
    bag(g,Math.round(155+(gift.x-176)*t),Math.round(116+(toY-116)*t-28*Math.sin(Math.PI*t)));
    g.restore();
  }
}

export function drawCounterScene(ctx,layout){
  const {selectedOrder:order,item,now}=layout,step=order&&(layout.step??order.stage??'pick'),hits=[];
  const age=now-layout.animation?.startedAt;
  const animation=age>=0&&age<520?{...layout.animation,t:age/520}:null;
  const bays=item.commerce?.shopLines?.['shu-plush']===undefined?displays:expanded;
  if(!shopBackgrounds.has(bays))shopBackgrounds.set(bays,canvasOf(SHOP_SIZE.width,SHOP_SIZE.height,g=>{
    gallery(g);marquee(g,bays);oakCounter(g);
  }));
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(shopBackgrounds.get(bays),0,0);swims(ctx,now);
  shelves(ctx,item,order,step,hits,bays);
  const gift=actors(ctx,layout,order,step,hits,animation);
  wrapping(ctx,order,step,animation,gift,bays);
  if(step==='scan')hits.push({action:'scan',order:order.id,value:order.recipeId,
    label:shopItems(order).length+'点をレジで'+(layout.quick?'会計して渡す':'会計する'),x:206,y:81,w:75,h:78});
  ctx.restore();return hits;
}

// Furniture shared by the shop and the admissions hall.
export { souvenir, pane as hallWindow, lamp as pendantLamp, fern as pottedFern, till as cashRegister, ticket as paperTicket };
