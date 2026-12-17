// Native-pixel reception hall. All customers and hit regions belong to real orders.
import { R, polygon, frame, fish, label } from './venue-pixels.js';
import { pottedFern, cashRegister } from './counter-scene.js';
import { drawReceptionGuest, receptionGuestHeight } from './reception-guests.js';

export const RECEPTION_SIZE = Object.freeze({width:480,height:176});

const ink='#253b49', deep='#284c58', brass='#b69a68', gold='#ecd494', cream='#f7ebcd';
const clamp=t=>Math.max(0,Math.min(1,t));
const eased=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const gate={x:229,y:83};
const line=[[239,150],[305,145],[372,140],[440,135]];
const keys=[
  {id:'adult-ticket',x:14,y:46,w:57,h:47,kind:'大人'},
  {id:'child-ticket',x:84,y:46,w:59,h:47,kind:'こども'}
];
let background;

function wall(g){
  R(g,0,0,480,176,'#c4ad88');
  for(let y=5;y<72;y+=9){
    R(g,0,y+7,480,1,'#aa8d6a');R(g,0,y+8,480,1,'#edd2a0');
    for(let x=(y%2?9:0);x<480;x+=24)R(g,x,y,1,7,'#95785e');
  }
  R(g,0,0,480,4,deep);R(g,0,4,480,2,brass);R(g,0,6,480,1,'#f2dfb8');
  R(g,0,61,480,21,'#235068');R(g,0,62,480,2,'#a27853');
  for(let x=0;x<480;x+=15){
    frame(g,x,65,14,15,'#4b878a','#19384d','#326473');
    R(g,x+3,67,9,1,'#3d7484');R(g,x+7,71,1,3,'#dda66a');R(g,x+6,72,3,1,'#ffe0a9');
  }
  R(g,0,80,480,3,'#15344d');R(g,0,80,480,1,'#a78358');R(g,0,83,480,2,'#d0b897');
}

function terrazzo(g){
  const rows=[85,93,103,116,132,151,176];
  const stones=['#a6b8b4','#91aaab','#b7c7b9','#a5bbc1'];
  for(let row=0;row<rows.length-1;row++){
    const y=rows[row],h=rows[row+1]-y,w=24+row*4;
    R(g,0,y,480,h,'#718d95');
    for(let x=row%2?-w/2:0,i=0;x<480;x+=w,i++){
      R(g,x+1,y+1,w-1,h-1,stones[(row*3+i)%stones.length]);
      R(g,x+2,y+1,w-3,1,'#cadac9');
      if((row+i)%3===0){R(g,x+5,y+h-3,4,1,'#afb9ae');R(g,x+w-5,y+4,2,1,'#d0d4c1');}
    }
  }
  // Reflected window light brightens the polished tiles at the skirting.
  for(let i=0;i<16;i++){
    const x=277+12*i;
    for(let j=0;j<4;j++){
      g.globalAlpha=.22-j*.04;
      R(g,x+(i+j)%4,86+j*5,5+(i%5),4,'#bdf3e4');
    }
  }
  g.globalAlpha=1;
  // Two curved bands of the aquarium's wave mosaic lead the queue to the gate.
  for(let y=87;y<176;y++){
    const bend=Math.round(211+(y-87)*.47);
    R(g,bend,y,2,1,'#849a8f');R(g,bend+2,y,9,1,'#91aba0');
    R(g,bend+11,y,2,1,'#d4ceb1');
    if(y%10<2)R(g,bend+2+(y%5),y,4,1,'#bdd0b6');
  }
  const x=426,y=158;
  polygon(g,[[x-15,y],[x,y-8],[x+15,y],[x,y+8]],'#a0ad9c');
  polygon(g,[[x-12,y],[x,y-6],[x+12,y],[x,y+6]],'#d2ceb0');
  polygon(g,[[x-9,y],[x-2,y-1],[x,y-6],[x+1,y-1],[x+9,y],[x+1,y+1],[x,y+5],[x-2,y+1]],'#8fa598');
}

function archway(g){
  const x=gate.x;
  // Recessed entrance and brass-trimmed arch. The far tank stays visible as
  // the paying guest walks past the reader into the darker exhibition room.
  const arch=(half,top,feet,c)=>polygon(g,[[x-half,feet],[x-half,top+13],[x-half+4,top+6],[x-half+12,top+1],[x+half-12,top+1],[x+half-4,top+6],[x+half,top+13],[x+half,feet]],c);
  arch(32,15,88,'#392e3d');arch(30,15,87,'#f1bd75');arch(27,18,86,ink);
  arch(24,21,83,'#123848');R(g,x-19,43,37,23,'#347685');
  R(g,x-18,45,36,2,'#729e9c');R(g,x-13,50,16,1,'#5c9296');
  fish(g,x-11,53,.7,'#75ada9','#4e9192');fish(g,x+7,48,.4,'#99bdb0');
  for(let y=67;y<83;y+=4)R(g,x-21,y,42,1,y%3?'#4b746e':'#83978a');
  for(const side of [-1,1]){
    const sx=x+side*29;
    R(g,sx-3,35,7,49,brass);R(g,sx-2,37,2,45,'#e6cda0');R(g,sx+2,36,1,47,'#a58a62');
    R(g,sx-4,31,9,5,'#7c664c');R(g,sx-4,31,8,2,'#ffdd91');
    R(g,sx-3,35,7,1,'#e0a866');R(g,sx-1,41,1,28,'#ffedac');
    R(g,sx-4,81,8,5,'#c2ad86');R(g,sx-5,85,11,3,'#756e5d');
  }
  R(g,x-21,43,41,1,'#152937');R(g,x-18,46,35,2,'#45c3b7');
  for(let n=0;n<7;n++)R(g,x-17+n*5,63-n%3,2,n%3+2,'#294f55');
  for(const side of [-1,1]){
    const i=x+side*21;
    R(g,i-1,39,3,4,'#d79d59');R(g,i,39,1,3,'#fff8b4');R(g,i-2,42,5,1,'#835449');
  }
  R(g,x-17,15,34,10,deep);R(g,x-15,16,30,1,brass);label(g,'GATE',x,18,1,cream);
  R(g,x-25,86,50,2,'#9cae9d');R(g,x-24,88,48,1,'#748d83');
}

function reader(g,lit,t){
  const x=197,y=83;
  R(g,x-4,y+12,15,4,'#82968a');frame(g,x-2,y-9,12,23,ink,'#bdc8af','#809b93',1);
  R(g,x,y-5,7,6,'#34565b');R(g,x+1,y-4,5,2,lit?'#d6ffac':'#8eb8a2');
  R(g,x+1,y+3,6,1,brass);
  R(g,x-1,y+6,1,7,'#d6d6aa');R(g,x+7,y+6,2,8,'#5f7875');
  R(g,x-1,y+12,8,2,'#5d6e6b');
  polygon(g,[[x+10,y-2],[x+10,y+1],[x+26,y+(lit?-6:4)],[x+26,y+(lit?-8:2)]],'#5e7f7a');
  if(lit){R(g,x+1,y-12,4,2,'#bfe7a4');if(t<.6)R(g,x-2,y-14,1,2,'#f1e5b5');}
}

function counter(g){
  polygon(g,[[0,112],[177,112],[203,129],[198,176],[0,176]],'#7c6954');
  R(g,0,131,195,45,'#a67957');
  for(let x=-8;x<193;x+=32){
    frame(g,x,136,29,35,'#805841','#c39c6f','#a57552',2);
    R(g,x+5,141,1,21,'#b1855e');R(g,x+8,146,1,18,'#9b6d4f');
    R(g,x+18,139,1,16,'#bb9067');
  }
  R(g,0,171,195,5,'#805b46');R(g,0,171,195,1,'#d1a67a');
  polygon(g,[[0,109],[177,109],[202,125],[200,132],[0,132]],'#7a5f4b');
  polygon(g,[[0,108],[175,108],[201,124],[0,124]],'#d5af80');
  for(let n=0;n<12;n++){R(g,4+16*n,114+n%4,n%2?9:6,1,'#be9369');R(g,n*14,120,10,1,'#e1bd94');}
  R(g,0,124,201,3,'#edc899');R(g,0,128,198,2,'#b5865d');
  for(let x=1;x<195;x+=11){
    R(g,x,137+x%4,1,26-(x%5),'#9b664a');R(g,x+2,142,1,20,'#bd9061');
  }
  R(g,0,129,198,1,'#ffdd9d');R(g,0,132,196,3,'#644638');
  R(g,0,135,196,1,'#d59259');R(g,0,171,196,1,'#ffcf8d');
  engravedPanel(g);
  // The clerk's side, with receipt roll and lined handover tray.
  cashRegister(g,153,81);
  frame(g,143,114,40,6,'#8c7556','#e3d2a4','#b99873',1);
  R(g,147,116,32,1,'#ccb187');
  R(g,5,113,11,6,'#8b755c');R(g,6,111,10,6,'#e6ddc4');R(g,8,113,2,3,'#b7ad96');
}

const glyphs={
  大:['0001000','0001000','1111111','0001000','0010100','0100010','1000001'],
  人:['0001000','0001000','0001000','0010100','0010100','0100010','1000001'],
  こ:['0000000','0111110','0000010','0000000','0100000','0100000','0011111'],
  ど:['0100101','0100000','0010010','0001100','0110000','0100000','0011111'],
  も:['0010000','0111110','0010000','0111100','0010001','0010001','0001110']
};
function stamp(g,text,x,y,factor){
  const left=Math.round(x-(text.length*8-1)*factor/2);
  [...text].forEach((ch,k)=>glyphs[ch].forEach((line,row)=>[...line].forEach((bit,column)=>{
    if(bit==='1')R(g,left+(k*8+column)*factor,y+row*factor,factor,factor,cream);
  })));
}

function ticketKey(g,key){
  const child=key.id==='child-ticket', x=key.x, y=key.y, cx=x+Math.floor(key.w/2);
  const [shade,base,mid,light,edge]=child ?
    ['#622f3d','#974137','#b75239','#d47847','#ffcb82']:
    ['#12384e','#125669','#126c79','#269694','#a3eddb'];
  frame(g,x-1,y-1,key.w+2,key.h+2,'#b5945e','#0f273d',shade);
  frame(g,x+1,y+1,key.w-2,key.h-4,base,edge,mid);
  R(g,x+2,y+3,key.w-5,20,light);R(g,x+1,y+3,2,38,mid);
  R(g,x+3,y+2,key.w-8,1,edge);
  R(g,x+4,y+24,key.w-9,1,base);
  R(g,x+3,y+25,key.w-7,18,base);R(g,x+4,y+26,key.w-9,1,mid);
  // Each tactile key carries a different shape as well as its colour.
  const icon=child?[
    '....aaa....','...aaaaa...','..aaaaaaa..','..aaaaaaaaa','...wwwww...',
    '...wwwww...','....www....','..wwwwwww..','.wwwwwwwww.','ww.wwwww.ww',
    'w..wwwww..w','...wwwww...','...ww.ww...','...ww.ww...','..www.www..'
  ]:[
    '....www....','...wwwww...','...wwwww...','...wwwww...','....www....',
    '..wwwwwww..','.wwwwwwwww.','wwwwwwwwwww','ww.wwwww.ww','ww.wwwww.ww',
    'ww.wwwww.ww','ww.wwwww.ww','...wwwww...','...ww.ww...','...ww.ww...',
    '...ww.ww...','...ww.ww...','...ww.ww...','..www.www..'
  ];
  const top=y+(child?8:4);
  g.drawImage(sprite('shadow'+key.id,icon,{a:shade,w:shade}),cx-4,top+1);
  g.drawImage(sprite(key.id,icon,{a:'#ffe697',w:'#fff5ce'}),cx-5,top);
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    R(g,cx+sign*(14+i*4),y+10+i%2*3,2,2,mid);
    R(g,cx+sign*(14+i*4),y+10+i%2*3,1,1,edge);
  }
  stamp(g,key.kind,cx,y+29,2);
}
function dispenser(g){
  R(g,7,25,146,89,'#735140');R(g,12,112,139,3,'#ae815c');
  brassTrim(g,4,21,148,92);
  frame(g,8,25,140,84,'#345061','#83b4ac','#436c78',1);
  frame(g,11,27,135,16,ink,'#789e99','#102e45',1);
  g.save();g.translate(76,30);g.scale(2,2);label(g,'TICKETS',0,0,1,'#ffdf9d');g.restore();
  for(let i=0;i<3;i++){
    R(g,16+i*5,32,4,5,'#0a1e33');R(g,16+i*5,33,3,3,i?'#50777c':'#58dbac');
    R(g,16+i*5,33,2,1,i?'#80978e':'#edffd5');
  }
  for(let i=0;i<5;i++)R(g,124+i*4,31,2,7,'#467479');
  for(const key of keys)ticketKey(g,key);
  frame(g,13,96,130,12,ink,'#bfcdc0','#668a8b',1);
  frame(g,42,98,70,7,'#96b4a9','#425b68','#12283a');
  R(g,44,102,66,1,'#2d4d58');R(g,44,105,66,1,'#d4d6af');
  for(let i=0;i<6;i++)R(g,17+i*3,100,2,4,'#395866');
  for(let i=0;i<3;i++){
    R(g,121+i*6,100,4,3,ink);R(g,121+i*6,100,3,2,'#90c2aa');
  }
  for(const x of [8,146])for(const y of [26,106]){R(g,x,y,2,2,deep);R(g,x,y,1,1,cream);}
}
function paperTicket(g,x,y,id){
  const stripe=id==='child-ticket'?'#ce6540':'#1a8083';
  R(g,x+1,y+1,21,11,ink);R(g,x,y,21,11,'#fff3cb');R(g,x,y,21,2,stripe);
  for(let i=0;i<3;i++)R(g,x+14,y+2+i*3,1,2,'#c39f71');
  R(g,x+2,y+4,9,1,stripe);R(g,x+2,y+6,7,1,deep);R(g,x+2,y+8,10,1,'#aa9277');
  R(g,x+16,y+4,3,3,stripe);R(g,x+17,y+5,1,1,cream);
}
function engravedPanel(g){
  brassTrim(g,23,137,147,31);
  R(g,27,141,139,23,'#194e65');R(g,27,143,139,6,'#23667b');
  for(let n=0;n<139;n++){
    const y=156+Math.round(2*Math.cos(n*.23));
    R(g,27+n,y,1,164-y,'#287d84');R(g,27+n,y,1,1,'#62bdb0');
    R(g,27+n,161+Math.sin(n*.21),1,1,'#8eb69f');
  }
  // An inlaid school of gilt fish and a relief shell in the centre.
  for(let j=0;j<2;j++){
    g.save();g.translate(j===0?89:104,0);if(j)g.scale(-1,1);
    for(let i=0;i<3;i++){
      const x=-19-i*19,y=146+i%2*5;
      R(g,x,y,9,5,gold);R(g,x-2,y+1,12,3,gold);
      R(g,x+1,y+4,8,1,cream);R(g,x+6,y-1,3,1,brass);
      R(g,x-1,y+1,1,1,deep);
      for(let t=0;t<3;t++)R(g,x+10+t,y+2-t,1,1+2*t,gold);
    }
    g.restore();
  }
  R(g,86,146,20,9,'#0f3950');
  for(let i=-4;i<=4;i++){
    const dx=i*2,dy=12-Math.floor(i*i*.3);
    for(let t=0;t<dy;t++)R(g,95+Math.round(dx*t/dy),157-t,2,1,i%2?gold:'#b37942');
    R(g,95+dx,157-dy,2,1,'#fff6cd');
  }
  R(g,92,157,8,2,brass);R(g,93,157,6,1,'#ffeeaf');
}

function hall(){
  if(background)return background;
  const c=document.createElement('canvas');c.width=RECEPTION_SIZE.width;c.height=RECEPTION_SIZE.height;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  wall(g);terrazzo(g);
  tank(g,8,9,134,54);tank(g,147,11,44,48);
  tank(g,267,10,104,54);tank(g,377,10,99,54);
  archway(g);
  // Inlaid brass posts and a velvet rope behind the queue preserve its contours.
  for(const x of [286,347,408,467]){
    R(g,x-3,100,9,2,'#92a093');R(g,x,82,3,18,'#9f8965');R(g,x,82,1,17,'#d9c390');
    R(g,x-2,79,6,3,'#a08b66');R(g,x-1,78,4,2,'#e7d29d');
    R(g,x-2,98,8,2,'#5c4d48');R(g,x-1,98,5,1,gold);R(g,x+1,81,1,16,cream);
    if(x<467){
      for(let i=3;i<61;i++){
        const y=82+Math.round(5*Math.sin((i-3)/58*Math.PI));
        R(g,x+i,y,1,3,'#663b50');R(g,x+i,y,1,1,'#b95c59');
      }
    }
  }
  pottedFern(g,175,77,1);pendant(g,147);pendant(g,263);pendant(g,374);pendant(g,37);
  counter(g);dispenser(g);
  background=c;return c;
}

// The room and the reef are baked once. Only the fish, lights and air
// bubbles move. Their animation follows the service clock, including pause.
const seaGlass=['#77d7d0','#51c4c7','#33abb8','#2689a6','#226e8e','#255774','#203e59'];
function brassTrim(g,x,y,w,h){
  frame(g,x,y,w,h,'#182e41','#835844','#efc881');
  frame(g,x+1,y+1,w-2,h-2,'#9a6d48','#ffe6a1','#bd8e59');
  frame(g,x+3,y+3,w-6,h-6,'#648989','#162c40','#193a4b');
  for(const i of [x+1,x+w-3])for(const j of [y+1,y+h-3]){
    R(g,i,j,2,2,'#755843');R(g,i,j,1,1,'#fff5c9');
  }
}
function tank(g,x,y,w,h){
  R(g,x+2,y+2,w,h,'#385360');
  brassTrim(g,x,y,w,h);
  g.save();g.beginPath();g.rect(x+4,y+4,w-8,h-8);g.clip();
  const bottom=y+h-4;
  for(let i=0;i<7;i++){
    const a=Math.floor((h-8)*i/7),b=Math.floor((h-8)*(i+1)/7);
    R(g,x+4,y+4+a,w-8,b-a,seaGlass[i]);
  }
  // Layered caustics and sunbeams under the waterline.
  g.globalAlpha=.17;
  for(let i=0;i<5;i++){
    const a=x+13+i*26;
    for(let j=0;j<h-9;j++){
      const l=a-Math.floor(j*.55);
      R(g,l,y+4+j,Math.max(1,10-j/6),1,'#c8fff3');
      R(g,l-4,y+4+j,2,1,'#90e8d5');
    }
  }
  g.globalAlpha=1;
  for(let i=0;i<w-8;i+=3){
    const a=x+4+i,b=y+4+(i*11+x)%4;
    R(g,a,b,4,1,i%2?'#72dace':'#b1f2df');
    R(g,a,b+3,2,1,'#63d2cd');
  }
  for(let i=0;i<11;i++){
    const px=x+(13*i+4)%(w-8),py=bottom-11-(i*3+x)%7;
    R(g,px,py,4,1,'#225874');R(g,px+4,py-1,1,3,'#225874');
  }
  // Shelves, star coral and sea fans, deliberately dark behind moving fish.
  for(let i=0;i<w;i+=3){
    const ledge=1+Math.round(Math.pow(Math.cos(i*.083+x),4)*6)+(i*5+x)%4;
    R(g,x+i,bottom-ledge,4,ledge,'#1a435a');
    R(g,x+i,bottom-ledge,4,1,'#316886');
    R(g,x+i,bottom-2-(i%3),3,4,'#173249');
  }
  for(let i=0;i<5;i++){
    const a=x+8+Math.round((w-15)*i/4);
    for(let j=0;j<4;j++){
      const top=bottom-3-((a+j*5)%9),c=['#3a9994','#63b89b','#b17979','#cd9b77'][(i+x)%4];
      R(g,a+j*2,top,1,bottom-top-1,c);
      R(g,a+j*2-1,top+2,3,1,c);
      R(g,a+j*2,top-1,1,1,'#f3d2a2');
    }
  }
  g.restore();
  R(g,x-1,y+h,w+2,1,'#dcc08a');R(g,x,y+h+1,w,2,'#3f6065');
}
function pendant(g,x){
  R(g,x-1,0,3,10,'#1b3546');R(g,x,1,1,9,'#c49c61');
  R(g,x-3,7,7,3,'#6c4a3b');R(g,x-2,7,5,1,cream);
  const trim=['#f6d792','#ffeabc',gold,'#987957','#345467'];
  for(let i=4;i>=0;i--)R(g,x-2-i,13+i,5+2*i,1,trim[i]);
  for(let i=0;i<6;i++){
    R(g,x-3-i,9+i,7+2*i,1,ink);R(g,x-2-i,9+i,5+2*i,1,'#365a68');R(g,x-1-i,9+i,2,1,'#71a29c');
  }
  R(g,x-8,14,17,1,brass);R(g,x-7,15,15,1,'#ffe0a0');
  R(g,x-4,16,9,1,'#fff5c7');R(g,x-2,17,5,1,'#fffddb');
}
const sprites=new Map();
// Compile each sprite into an unscaled, transparent frame on first use.
function sprite(key,rows,palette){
  if(!sprites.has(key)){
    const c=document.createElement('canvas');c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;
    const ctx=c.getContext('2d');
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++)if(row[x]!=='.')R(ctx,x,y,1,1,palette[row[x]]);
    });
    sprites.set(key,c);
  }
  return sprites.get(key);
}
const whalePalette={d:'#172f4b',n:'#24476b',b:'#39769c',a:'#5eaecc',o:'#b5e3dc',s:'#7eb4bf',w:'#ddedd8'};
const whale=[
  '..........................aa.............................aa',
  '.........................aba...........................aab.',
  '.......................aabbb.........................aabb..',
  '.....................aabbbbba......................aabbb...',
  '.................aaaabbbbbbbbaaa.................aabbbb....',
  '..........aaaaaaabbobbobbbbbbbbbaaaaa..........aabbbnb.....',
  '.....aaaaabobbbobbbbbbbbbobbbobbbbobbaaaa.....abbobnb......',
  '...aaabobbbbbbbbbobbobbbbbbobbbbbbbbbbobbaaaabbbnbnd.......',
  '..abbbbbbbobbbobbbbbbbobbbbbbbbobbobbbbbbobbbbnnbnd........',
  '.abbbobbbbbbbbbbbbnnnbbbbobbbbbbbbbbbbbbbbbnnonnnd.........',
  '.abbnnddobnbbbbnbnnbnbnbbbbbbbbnbbnbbnnbnbnnnnsnnb.........',
  'baabnnwdnnnnnbnbnbnnnnnonnbnnbnnnnnnnnnssssss..anbb........',
  'ddddnnnnnnnnnsnsnsonnnnnnnsssssssssssss....sd....asb.......',
  'swwwwssnnnnnssnsnssnnnnnnbbbbbbbbs...sd............asb.....',
  '..swwwwwwwwwwwwwwwwssnnnnnnbbbba......ssd............asb...',
  '.....sssswwwwwwwwwwwwsssnnnnnbbba.......sd.............sa..',
  '.........sssssssssss.....aannnnbba.........................',
  '...........................sannbbba........................',
  '..............................sannbb.......................',
  '.................................sss.......................'
];
const jelly=[
  '.....wwww.....','...wwooooww...','..woooaoooow..','.woboaoboaoww.',
  '.oaaobbbboaaow','oaobooooooaooo','wabbbaaabbbaaw','oobbaabbaabboo',
  '.wwowwoowwoww.','...p..aab..p..'
];
const reefFish=[
  '...kyyyy.....k','..kyywwyk...yk','.koywkwoyk.yok','koowwkooykyyok',
  'kwdwwkoowkkook','koowwkoowkyyok','.kywwkwyk..yok','..kyyyyyk...yk','....kkk......k'
];
const fishColors=[
  {k:'#523f46',y:'#ffca75',o:'#ef7b48',w:'#fff2cd',d:'#182d45'},
  {k:'#213e60',y:'#a0e1e9',o:'#4e96cf',w:'#fee580',d:'#152942'}
];
function livingReef(g,now){
  const time=now/1000;
  const swim=Math.sin(time*.9);
  // Both display windows stay inside the frame even at the end of a stroke.
  const shark=sprite('whale',whale,whalePalette);
  const x=288+Math.round(10*swim),y=25+Math.round(2*Math.cos(time*1.2));
  g.drawImage(shark,0,0,47,20,x,y,47,20);
  g.drawImage(shark,47,0,shark.width-47,20,x+47,y+Math.round(Math.sin(time*3.7)),shark.width-47,20);
  const bell=sprite('jelly',jelly,{w:'#ffe6ef',o:'#dbbcf2',a:'#ae91d9',b:'#978ede',p:'#afc4e8'});
  for(let i=0;i<2;i++){
    const a=391+i*20+Math.round(3*Math.sin(time+i)),b=23+i*8+Math.round(3*Math.sin(time*1.7+i));
    g.drawImage(bell,a,b);
    for(let j=0;j<4;j++)for(let k=0;k<9+(j%2)*3;k++){
      R(g,a+2+j*3+Math.sin(k*.7+time*3+j),b+9+k,1,1,j%2?'#edaed6':'#98ceeb');
    }
  }
  for(let i=0;i<4;i++){
    const a=[431,451,432,161][i]+Math.round(Math.sin(time+i)*(i<3?4:3)),b=(i<3?22+i*10:29)+Math.round(Math.cos(time*2+i)*2);
    g.drawImage(sprite('fish'+(i%2),reefFish,fishColors[i%2]),a,b);
  }
  for(let i=0;i<10;i++){
    const a=(i<5?274:383)+((i*37)%78),b=54-((Math.floor(now/107)+i*13)%34);
    R(g,a,b,1,1,'#b4e7de');R(g,a+1,b+1,1,1,'#74bcc9');
    if(i%2)R(g,a+3,b+4,1,1,'#8bd6d9');
  }
}

function queuePoint(index,move,now){
  const [x,y]=line[index];
  if(!move)return {x,y};
  const t=eased(clamp((now-move.start)/235));
  if(t>=1)return {x,y};
  const previous=line[move.from]??[x+18,y+2];
  return {x:Math.round(lerp(previous[0],x,t)),y:Math.round(lerp(previous[1],y,t))};
}
const exitDuration=850;
function visitorPose(g,person,x,y,options){
  x=Math.round(x);y=Math.round(y);
  const w=receptionGuestHeight(person)>50?23:18;
  R(g,x-w/2,y-2,w,5,'#799597');R(g,x-w/2-3,y-1,w+6,3,'#799597');
  R(g,x-w/2+2,y-1,w-4,2,'#465a68');
  drawReceptionGuest(g,person,x,y,options);
}
function movingPaper(age){
  const t=clamp(age/310), slide=eased(clamp((t-.48)/.52));
  return {x:Math.round(lerp(68,153,slide)),y:Math.round(lerp(102,113,slide)-9*Math.sin(slide*Math.PI)),t};
}
function departure(g,a,now,issued){
  const t=clamp((now-a.startedAt)/exitDuration), [x,y]=line[a.queueIndex]??line[0];
  const walk=eased(clamp((t-.2)/.8));
  const px=lerp(x,gate.x,walk), py=lerp(y,gate.y-5,walk)-Math.sin(walk*Math.PI)*14;
  g.save();
  g.globalAlpha=1-clamp((walk-.85)/.15);
  visitorPose(g,a.visitor,px,py,{mood:'happy',pose:t<.11?'receive':t<.22?'bow':'walk',phase:t<.2?t*5:(t*5)%1,face:'left'});
  if(t<.34){const ty=y-receptionGuestHeight(a.visitor)-6-Math.round(5*t);
    R(g,x+13,ty,2,2,gold);R(g,x+14,ty-2,1,6,cream);R(g,x+12,ty+1,5,1,cream);}
  if(t<.34){
    const pass=eased(clamp((now-a.startedAt)/135));
    const origin=issued?movingPaper(a.startedAt-issued.startedAt):{x:153,y:113};
    paperTicket(g,Math.round(lerp(origin.x,x-15,pass)),Math.round(lerp(origin.y,y-receptionGuestHeight(a.visitor)*.48,pass)-8*Math.sin(pass*Math.PI)),a.recipeId);
  }
  g.restore();
}
function paperAnimation(g,a,now){
  const {x,y,t}=movingPaper(now-a.startedAt);
  if(t<.48){
    g.save();g.beginPath();g.rect(64,102,24,Math.max(1,Math.round(11*t/.48)));g.clip();paperTicket(g,68,102,a.recipeId);g.restore();
  }else{
    paperTicket(g,x,y,a.recipeId);
  }
  const lampX=a.recipeId==='child-ticket'?134:62;
  R(g,lampX,50,4,2,'#fff1aa');R(g,lampX,45,1,3,'#f4e39a');R(g,lampX+6,49,3,1,'#fff0b0');
}

export function drawReceptionScene(g,layout){
  const order=layout.selectedOrder, now=layout.now??0, stage=order?.stage??'issue';
  const visitors=layout.state.visitors;
  const effects=layout.receptionEffects??(layout.animation?[layout.animation]:[]);
  const served=effects.filter(a=>a.action==='hand'&&a.success!==false&&a.visitor&&now-a.startedAt<exitDuration);
  const issued=effects.filter(a=>a.action==='issue'&&a.success!==false);
  const printed=issued.filter(a=>now-a.startedAt<310 && !served.some(s=>s.orderId===a.orderId));
  const hits=[];
  g.save();g.imageSmoothingEnabled=false;g.drawImage(hall(),0,0);livingReef(g,now);
  reader(g,served.length>0,served.length?(now-served[served.length-1].startedAt)/exitDuration:0);
  // Walk behind those still at the desk; a successful exit never occupies a target.
  for(const a of served)departure(g,a,now,issued.find(p=>p.orderId===a.orderId));
  const people=[];
  for(const [index,o] of layout.orders.slice(0,4).entries()){
    const person=visitors.find(v=>v.id===o.visitorId);
    if(!person)continue;
    const move=layout.lineMoves?.get(o.id);
    const {x,y}=queuePoint(index,move,now);
    people.push({o,person,x,y,move});
  }
  for(const {o,person,x,y,move} of [...people].reverse()){
    if(o===order){
      const glow=stage==='hand'?'#ffe999':'#defff0';
      const ay=y-receptionGuestHeight(person)-14+Math.round(1.5*Math.sin(now/190));
      for(let i=0;i<7;i++)R(g,x-7+i,ay+i,15-i*2,3,ink);
      for(let i=0;i<6;i++)R(g,x-5+i,ay+1+i,11-i*2,1,glow);
      R(g,x-15,y+2,8,2,glow);R(g,x+8,y+2,8,2,glow);R(g,x-17,y,2,2,glow);R(g,x+16,y,2,2,glow);
    }
    const trouble=layout.animation?.action==='wrong' && layout.animation.visitorId===person.id && now-layout.animation.startedAt<480;
    const moving=move&&now-move.start<235;
    visitorPose(g,person,x,y,{mood:trouble?'confused':o.expiresAt-layout.state.minute<12?'impatient':'normal',
      pose:moving?'walk':o===order && stage==='hand'?'receive':'wait',phase:moving?(now-move.start)/235:((now+x*53)%3110)/3110,face:'left'});
  }
  if(stage==='hand' && order){
    R(g,146,114,35,1,'#ffed9f');
    R(g,121,100,3,2,'#76ffb0');R(g,127,100,3,2,'#76ffb0');R(g,133,100,3,2,'#76ffb0');
  }
  if(printed.length){paperAnimation(g,printed[printed.length-1],now);}
  else if(stage==='hand'&&order)paperTicket(g,153,113,order.recipeId);
  if(order&&stage==='issue'){
    for(const k of keys){
      // The margin around each face leaves a neutral space between the physical keys.
      hits.push({action:'issue',order:order.id,value:k.id,label:k.kind+'の入場券を発券する',x:k.x-2,y:k.y-3,w:k.w+4,h:k.h+6});
    }
  }
  if(order&&stage==='hand'){
    for(const [i,{person,x,y}] of people.entries()){
      // Expand the person by a finger-width margin, then split moving neighbours
      // at the actual midpoint. A missed tap in the gap never selects a different guest.
      const half=23, top=y-receptionGuestHeight(person)-3;
      const left=Math.max(x-half,i?Math.ceil((people[i-1].x+x)/2)+3:0);
      const right=Math.min(x+half,i+1<people.length?Math.floor((people[i+1].x+x)/2)-3:RECEPTION_SIZE.width);
      if(right>left)hits.push({action:'hand',order:order.id,value:String(person.id),label:'お客さん'+person.id+'に入場券を渡す',
        x:left,y:top,w:right-left,h:y-top+4});
    }
  }
  g.restore();return hits;
}
