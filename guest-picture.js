// Little prints of a visit. The fish and the visitor use the same frames
// as the walk view and reception desk. The seafront is for an empty hall.
import { paintCell } from './fish-coats.js';
import { swimSprite } from './fish-sprite.js';
import { reefCluster } from './walk-reef.js';
import { drawReceptionGuest } from './reception-guests.js';
import { SPECIES } from './species-catalog.js';

function rect(g,ink,x,y,w=1,h=1){
  g.fillStyle=ink;g.fillRect(Math.round(x),Math.round(y),w,h);
}
function gradient(g,top,bottom,h){
  const ink=g.createLinearGradient(0,0,0,h);
  ink.addColorStop(0,top);ink.addColorStop(1,bottom);
  rect(g,ink,0,0,256,h);
}
function glint(g,x,y,ink){
  rect(g,ink,x-2,y,5);rect(g,ink,x,y-2,1,5);
  rect(g,'#fffde2',x,y);
}
function bay(g){
  gradient(g,'#4299c4','#ffe8ab',76);
  // A few ribbons of clouds and a headland under the afternoon sun.
  for(const [x,y,l] of [[9,24,75],[62,31,41],[126,16,35],[180,41,24],[200,43,74],[90,52,49]]){
    rect(g,'#fff5d6bb',x,y,l,2);rect(g,'#fff9e4aa',x+10,y-2,Math.floor(l/2),2);
    rect(g,'#fff9e4aa',x+16,y-4,Math.floor(l/4),2);
  }
  for(let y=-15;y<=15;y++){
    const r=Math.round(Math.sqrt(235-y*y));
    rect(g,'#fff7c9',114-r,43+y,r*2);
  }
  for(let x=0;x<256;x+=2){
    const d=Math.round(5+3*Math.sin(x*.09)+4*Math.cos(x*.035));
    rect(g,'#659aac',x,72-d,2,5+d);
  }
  for(let y=73;y<124;y++){
    rect(g,y<80?'#56aebe':y<106?'#228fae':'#1a708c',0,y,256);
    for(let j=0;j<5;j++){
      const x=(31*j+67*y+j*y)%255;
      rect(g,'#a1eeea88',x,y,2+(x%11));
    }
    if(y%3!==1)rect(g,'#ffedaf',100+14*Math.sin(y*1.1),y,8+(y%19));
  }
  // The striped lantern above the breakwater.
  for(let x=154;x<256;x+=3){
    const h=Math.round(7+Math.sin(x*.35)*2+8*Math.cos((x-194)*.05));
    if(h>0){rect(g,'#224760',x,89-h,3,h);rect(g,'#53926d',x,86-h,3,4);}
  }
  for(let y=0;y<42;y++){
    const half=7+Math.floor(y/12);
    rect(g,'#244563',188-half,37+y,half*2);
    const stripe=y>13&&y<25;
    rect(g,stripe?'#bb5753':'#bbc7c6',189-half,37+y,half*2-2);
    rect(g,stripe?'#f87856':'#fff6d4',189-half,37+y,half+1);
  }
  rect(g,'#173758',186,66,5,11);rect(g,'#1c4660',187,41,3,5);
  rect(g,'#163953',176,34,24,4);rect(g,'#1f4056',181,24,14,11);
  rect(g,'#ffbe51',183,25,10,8);rect(g,'#fffebf',184,25,4,7);
  for(let i=0;i<7;i++)rect(g,i<5?'#e4624a':'#73373a',187-i,17+i,2+2*i);
  rect(g,'#30344b',187,14,2,4);glint(g,183,27,'#ffec84');
  for(const [x,y] of [[67,31],[83,24],[149,37]]){
    for(let i=0;i<5;i++)rect(g,'#20516b',x+i*2,y+[0,1,3,1,0][i],2,1);
  }
  glint(g,109,88,'#fff4c5');glint(g,130,105,'#fff4c5');
}

function tankScene(g,species,reef,fish,coat){
  const fresh=SPECIES[species]?.water==='淡水';
  gradient(g,fresh?'#54c7ac':'#40cad4',fresh?'#074263':'#0b3164',123);
  for(let y=0;y<120;y++){
    for(const [x,w,tilt] of [[42,9,.24],[59,4,.22],[126,27,.47],[161,5,.44],[202,15,.38],[222,4,.42]]){
      rect(g,'rgba(230,255,220,'+(.18*(1-y/120))+')',x-y*tilt,y,w+Math.floor(y/14));
    }
  }
  for(let i=0;i<96;i++){
    const x=i*53%256, y=(i*i*37+i*3)%11;
    rect(g,i%3?'#a8ffff66':'#edfff8bb',x,y,2+i%16);
  }
  for(let x=0;x<256;x+=2){
    const y=Math.round(100+3*Math.cos(x/22)+8*Math.sin(x*.032));
    rect(g,'#12768a',x,y,2,122-y);
    rect(g,'#50a9a1',x,108+Math.sin(x/14)*2,2,15);
    rect(g,'#e9da97',x,112+Math.cos(x/15),2,13);
  }
  for(let j=0;j<88;j++)rect(g,j%2?'#f6f5b3':'#c7ad7e',(j*13)%254,114+(j*j+3*j)%9,1+j%4);
  const rock=(sprite,x,y,w)=>{
    if(sprite){const h=Math.round(w*sprite.height/sprite.width);g.drawImage(sprite,x,y-h,w,h);}
  };
  rock(reef[0],-21,115,95);rock(reef[1],188,115,92);
  rock(reef[2],42,118,55);rock(reef[0],167,120,39);
  for(let i=0;i<31;i++){
    const x=[19,84,218,236][i%4]+Math.round(5*Math.cos(i*1.3)),y=12+(i*23)%88;
    rect(g,'#bbfff29c',x,y,2,2);
    if(i%3===1){
      rect(g,'#046a8f',x-1,y,4,3);
      rect(g,'#93eced',x-1,y-1,3);rect(g,'#93eced',x-2,y,1,3);
      rect(g,'#93eced',x+2,y,1,3);rect(g,'#93eced',x,y+3,2);
      rect(g,'#edffff',x-1,y);
    }
  }
  if(fish){
    const scale=Math.min(126/fish.sw,81/fish.sh);
    const w=Math.round(fish.sw*scale),h=Math.round(fish.sh*scale);
    g.save();g.translate(146,57);
    if(fish.flip)g.scale(-1,1);
    paintCell(g,coat,fish.image,fish.sx,fish.sy,fish.sw,fish.sh,-Math.floor(w/2),-Math.floor(h/2),w,h);
    g.restore();
  }
  glint(g,91,27,'#c6ffff');glint(g,197,79,'#a1eeff');
}

export function paintGuestPicture(canvas,note){
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  const shore=!note?.target, species=note?.species;
  if(shore)bay(g);
  else{
    const fish=species?swimSprite(species,-Math.PI/2,0,0):null;
    const reef=(SPECIES[species]?.water==='淡水'?[5,4,4]:[0,2,3]).map(reefCluster);
    if((species&&!fish)||!reef[0])return false;
    tankScene(g,species,reef,fish,note.coat);
  }
  // Gold trim, a tiled gallery floor and a lookout rail.
  rect(g,'#102b49',0,121,256,29);
  for(let y=0;y<3;y++){
    for(let i=-1;i<=9;i++){
      const x=i*30+(y%2)*15;
      rect(g,(i+y)%2?'#2d5971':'#244461',x,y*8+126,29,7);
      rect(g,'#609196',x,y*8+126,29);
    }
  }
  rect(g,'#091e39',0,116,256,8);rect(g,'#316079',0,118,256,3);
  rect(g,'#ebbf73',0,117,256);
  for(const x of [0,246]){
    rect(g,'#102b48',x,0,10,126);rect(g,'#2f5771',x+2,0,5,126);
    rect(g,'#66989b',x+2,2,1,118);rect(g,'#ffdb8d',x,106,10,2);
    for(let i=0;i<24;i+=2)rect(g,'#102b48',x===0?8:246-i,0,i+2,Math.ceil((24-i)**2/29));
  }
  for(const x of [12,117,234]){
    rect(g,'#142a45',x,99,6,34);rect(g,'#7896a2',x+1,100,2,31);
    rect(g,'#172944',x-2,130,10,3);rect(g,'#a58a60',x-1,130,8,1);
    rect(g,'#f9cc81',x+1,98,4,2);
  }
  rect(g,'#10223b',0,99,256,5);rect(g,'#b57b46',0,100,256,2);rect(g,'#ffeb9a',0,100,256);
  if(note){
    const mood=['care','hall','empty','crowd'].includes(note.kind)?'confused':'happy';
    rect(g,'#091d37',23,138,51,3);rect(g,'#091d37',31,136,39,7);
    g.save();g.translate(46,140);g.scale(1.5,1.5);
    drawReceptionGuest(g,note,0,0,{mood,face:'right'});
    g.restore();
  }
  return true;
}

// A deliberate local export: no finances, save data, network or share target.
export function postcardPNG(picture,{venue,when,heading,thought,seal}){
  const page=document.createElement('canvas');
  page.width=1440;page.height=720;
  const g=page.getContext('2d');
  const deep='#103954',teal='#14676c',gold='#cb9140',paper='#fff9e6';
  rect(g,deep,0,0,1440,720);
  rect(g,paper,18,18,1404,684);
  for(let x=24;x<1400;x+=48){
    for(const y of [24,687]){
      rect(g,x%96===24?teal:'#d17b52',x,y,24,9);
    }
  }
  const font=(size,weight=700)=>{g.font=weight+' '+size+'px "Hiragino Sans","Yu Gothic","Meiryo",system-ui,sans-serif';};
  function caption(text,x,y,max,size,ink,weight){
    g.fillStyle=ink;font(size,weight);
    while(size>19 && g.measureText(text).width>max)font(--size,weight);
    g.fillText(text,x,y,max);
  }
  caption(venue,60,112,796,46,teal,850);
  caption('潮音水族館　｜　お客さんの声',906,110,482,30,teal);
  rect(g,'#dcc38e',52,146,795,478);
  rect(g,deep,59,153,781,464);
  g.imageSmoothingEnabled=false;g.drawImage(picture,65,160,768,450);
  caption(when,67,663,515,29,deep);
  caption('SHIONE   /   AQUARIUM',561,661,292,22,teal);
  for(let y=146;y<644;y+=15)rect(g,'#d9b681',877,y,2,9);
  rect(g,teal,914,168,232,52);caption(seal,934,205,193,27,paper);
  caption(heading,912,302,456,38,deep,850);
  const rows=[];
  let line='';
  const phrase='「'+thought+'」';
  let size=34;
  // Leave a margin for hanging punctuation, including the closing quote.
  do{
    font(size,600);
    rows.length=0;line='';
    for(const c of phrase){
      if(line && g.measureText(line+c).width>430 && !'、。！」？'.includes(c)){
        rows.push(line);line='';
      }
      line+=c;
    }
    rows.push(line);
    if(rows.length<=5 || size<=20)break;
    size--;
  }while(true);
  for(let i=0;i<5;i++){
    rect(g,'#c9d7c7',913,388+i*55,456,2);
    if(rows[i])caption(rows[i],916,376+i*55,453,size,deep,600);
  }
  g.save();g.translate(1281,203);g.rotate(-.16);
  g.strokeStyle=gold;g.lineWidth=3;
  for(const r of [55,47]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(-39,i*9-11);g.bezierCurveTo(-15,i*9-30,16,i*9+8,39,i*9-11);g.stroke();
  }
  g.restore();
  return page.toDataURL('image/png');
}
