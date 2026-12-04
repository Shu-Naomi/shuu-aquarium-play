// Native pixel art for the ticket desk and freestanding amenities. Each visible surface
// has a local orientation. The management view and the walkthrough share its artwork.
const specs = {
  counter:    { w: 2, d: 1, h: 1.24, base: '#315664' },
  trash:      { w: 1, d: 1, h: .88, base: '#506b70' },
  vending:    { w: 1, d: 1, h: 1.64, base: '#9b5151' },
  toilet:     { w: 2, d: 2, h: 2.20, base: '#507a83' },
  shop:       { w: 2, d: 2, h: 2.02, base: '#477e7d' },
  restaurant: { w: 3, d: 2, h: 2.35, base: '#ab7354' },
  arcade:     { w: 3, d: 2, h: 2.40, base: '#465770' }
};
export const fixtureKinds = Object.keys(specs);
export const fixtureArtKeys = fixtureKinds.flatMap(type => [0,1,2,3].map(r => type + '-' + r));

const ink='#253747', deep='#234655', blue='#345b75', aqua='#86dddc';
const gold='#c3a362', gleam='#f4dc98', pale='#e4e3c5', steel='#8299a0';
const cachedGeometry=new Map(), cachedSprites=new Map(), cachedFaces=new Map(), textures=new Map();
const surface=(w,h)=>{const c=document.createElement('canvas'); c.width=w;c.height=h;return c;};
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const polygon=(g,points,c)=>{g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
function frame(g,x,y,w,h,shadow,lit,fill,n=1) {
  R(g,x,y,w,h,shadow);R(g,x,y,w-n,h-n,lit);R(g,x+n,y+n,w-2*n,h-2*n,fill);
}
function bolts(g,x,y,w,h){
  for(const [a,b] of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){R(g,a,b,2,2,'#4c5558');R(g,a,b,1,1,'#dfcf9d');}
}
function noise(g,w,h,seed,alpha=.16){
  let s=seed;g.globalAlpha=alpha;
  for(let i=0;i<w*h/12;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;const x=(s>>>12)%w;
    s=(Math.imul(s,1664525)+1013904223)>>>0;R(g,x,(s>>>12)%h,s%5===0?3:1,1,s%3?'#243747':'#fcf3cb');}
  g.globalAlpha=1;
}
const letters={
  A:'010101111101101', B:'110101110101110', C:'011100100100011',
  D:'110101101101110', E:'111100110100111', F:'111100110100100',
  G:'011100101101011', H:'101101111101101', I:'111010010010111',
  K:'101101110101101', L:'100100100100111', M:'101111111101101',
  N:'101111111111101', O:'010101101101010', P:'110101110100100',
  R:'110101110101101', S:'011100010001110', T:'111010010010010',
  U:'101101101101111', W:'101101111111101', Y:'101101010010010'
};
function label(g,word,cx,y,size,color) {
  const x=Math.round(cx-(word.length*4-1)*size/2);
  [...word].forEach((letter,k)=>{const glyph=letters[letter];if(!glyph)return;
    for(let i=0;i<15;i++)if(glyph[i]==='1')R(g,x+(k*4+i%3)*size,y+Math.floor(i/3)*size,size,size,color);
  });
}
function fish(g,x,y,k,color,eye=ink){
  const pts=[[0,3],[3,3],[6,1],[11,1],[15,4],[19,1],[19,10],[15,7],[11,10],[5,10],[2,8],[0,7]];
  polygon(g,pts.map(([u,v])=>[x+u*k,y+v*k]),color);R(g,x+3*k,y+4*k,k,k,eye);
}
function planks(g,w,h,color){
  R(g,0,0,w,h,color);noise(g,w,h,3257);
  for(let y=9;y<h;y+=11){R(g,0,y,w,1,'#675647');R(g,0,y+1,w,1,'#b99a6c');
    for(let x=(y%3)*5;x<w;x+=23)R(g,x,y-5,10,1,'#927450');}
}
function tiles(g,w,h,color){
  R(g,0,0,w,h,color);noise(g,w,h,841);
  for(let y=0;y<h;y+=10){R(g,0,y,w,1,'#7c9693');for(let x=y%20?7:0;x<w;x+=15)R(g,x,y,1,10,'#8fa49a');}
}
function slats(g,x,y,w,h){frame(g,x,y,w,h,ink,steel,'#455f6b');for(let b=2;b<h-1;b+=3)R(g,x+2,y+b,w-4,1,'#253e4c');}
function material(key,face,w,h,paint) {
  const id=key+'/'+face+'/'+w+'/'+h;if(textures.has(id))return textures.get(id);
  const c=surface(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;paint(g,w,h,face);
  textures.set(id,c);return c;
}
function plain(key,base,edge=base,highlight=base){
  return (g,w,h,face)=>{R(g,0,0,w,h,face==='top'?highlight:base);noise(g,w,h,31+key.length*99,.09);
    R(g,0,0,w,1,highlight);R(g,0,h-1,w,1,edge);};
}
function paneled(g,w,h,base){
  frame(g,0,0,w,h,ink,gold,base,2);frame(g,4,4,w-8,h-8,ink,'#799294',base);bolts(g,3,3,w-8,h-8);
}
function fishPlaque(g,w,h,word){
  frame(g,0,0,w,h,ink,gold,deep,2);frame(g,3,3,w-6,h-6,'#4d6672','#789297',deep);
  const k=Math.max(1,Math.floor((h-9)/10));fish(g,7,Math.round((h-10*k)/2),k,aqua);
  const size=Math.min(3,Math.max(1,Math.floor((w-16-20*k)/(word.length*4))));
  label(g,word,(w+18*k)/2,Math.round((h-5*size)/2),size,gleam);
}
function counterBody(g,w,h,face){
  if(face==='top'){planks(g,w,h,'#a18464');return;}planks(g,w,h,'#927652');
  if(face==='front'){
    R(g,2,4,w-4,h-9,'#ada791');
    for(let i=0;i<3;i++){const step=(w-6)/3;frame(g,3+i*step,5,step-1,h-12,'#4f6065','#b7af8a','#47626c',2);}
    const sw=Math.round(w*.66),sh=Math.max(15,Math.round(h*.50)), x=Math.round((w-sw)/2),y=Math.round((h-sh)/2);
    frame(g,x,y,sw,sh,ink,gleam,deep,2);fish(g,x+5,y+(sh-10)/2,1,aqua);label(g,'TICKETS',x+sw*.65,y+(sh-5)/2,1,gleam);
  }else if(face==='back'){
    for(let i=0;i<3;i++){const step=(w-8)/3;frame(g,3+i*step,5,step-2,h-11,'#51493e','#c3a980','#8d7156',2);
      R(g,10+i*step,10,8,2,gold);}
  }else{frame(g,3,4,w-6,h-9,'#5b5044','#c1a681','#97795a',2);slats(g,6,h*.55,w-12,8);}
  R(g,0,h-4,w,2,'#3b494c');R(g,0,h-2,w,2,gold);
}
function marble(g,w,h,face){
  R(g,0,0,w,h,face==='top'?'#aabbb0':'#647e83');noise(g,w,h,214,.23);
  for(let x=3;x<w;x+=7){const y=(x*29)%h;R(g,x,y,4,1,'#d3ceaa');}
  R(g,0,0,w,2,'#eddbac');R(g,0,h-2,w,1,gold);
}
function register(g,w,h,face){
  frame(g,0,0,w,h,ink,'#a6b5a5','#52646d');
  if(face==='front'||face==='back'){frame(g,3,3,w-6,h*.63,ink,'#6f9298','#80c6bc',2);
    R(g,6,6,w*.33,2,'#d0edd5');R(g,w*.62,h*.3,w*.17,3,'#477968');}
  if(face==='top'||face==='back')for(let i=0;i<8;i++)R(g,3+i%4*4,h-6+Math.floor(i/4)*2,3,1,steel);
}
function keys(g,w,h,face){
  frame(g,0,0,w,h,ink,steel,'#405765');
  if(face==='top'){
    for(let r=0;r<3;r++)for(let n=0;n<5;n++){const dx=3+n*(w-6)/5,dy=2+r*(h-4)/3;
      R(g,dx,dy,(w-8)/5,(h-5)/3,n===4?'#99c9bd':'#9aa8a3');R(g,dx,dy,2,1,pale);}
  }
}
function bowl(g,w,h,face){
  R(g,0,0,w,h,'#4a8996');
  if(face==='top'){frame(g,0,0,w,h,'#366678',pale,'#c89358',2);
    for(let i=0;i<6;i++)R(g,3+(i*7)%(w-5),3+(i*3)%Math.max(1,h-4),3,2,i%2?'#6a9b68':'#e1b974');}
  else{R(g,0,0,w,2,pale);R(g,0,h-2,w,1,gold);}
}
function paper(g,w,h){R(g,0,0,w,h,pale);if(h<5)return;R(g,0,0,w,h*.24,'#557e8b');for(let y=h*.36;y<h-1;y+=4)R(g,2,y,w*.61,1,'#9daba3');}
function toiletWall(g,w,h,face){
  tiles(g,w,h,'#b7c5b6');R(g,0,0,w,h*.14,'#5c8b91');R(g,0,h*.78,w,h*.22,'#678287');
  if(face==='front'){
    for(let i=0;i<2;i++){
      const x=Math.round(w*(.065+.48*i)),dw=Math.round(w*.38),y=Math.round(h*.17),dh=Math.round(h*.78);
      frame(g,x,y,dw,dh,ink,'#ded5b0','#50717a',2);frame(g,x+3,y+4,dw-6,dh-8,deep,'#849d95','#66838c');
      const cx=x+dw/2,cy=y+dh*.33,c=i?'#e1b99e':'#b1dae0';
      R(g,cx-2,cy-7,5,5,c);R(g,cx-3,cy-1,7,8,c);
      if(i)polygon(g,[[cx-3,cy+2],[cx-7,cy+10],[cx+8,cy+10],[cx+4,cy+2]],c);
      R(g,cx-3,cy+8,2,6,c);R(g,cx+2,cy+8,2,6,c);R(g,x+dw-6,y+dh*.59,3,2,gleam);
    }
    frame(g,w*.39,1,w*.22,h*.14,'#486572',gold,blue);label(g,'WC',w*.5,3,Math.max(1,Math.floor(h*.019)),pale);
  }else{for(let x=5;x<w-10;x+=24){frame(g,x,h*.18,19,h*.29,'#53696a',pale,'#517a80',2);R(g,x+3,h*.2,11,2,'#9bc6bf');}slats(g,5,h*.62,Math.min(w*.4,25),9);}
}
function roof(g,w,h,face){
  R(g,0,0,w,h,face==='top'?'#587482':'#405767');noise(g,w,h,929);
  if(face==='top')for(let x=3;x<w;x+=11){R(g,x,0,2,h,'#394f5c');R(g,x+2,0,1,h,'#91a3a1');}
  else {R(g,0,0,w,2,steel);R(g,0,h-3,w,2,gold);}
}
function vendingBody(g,w,h,face){
  R(g,0,0,w,h,'#af6056');noise(g,w,h,638);
  if(face==='front'){
    frame(g,2,2,w-4,h-4,'#703e41','#e69c7c','#954e4b',2);
    frame(g,4,5,w-8,h*.11,ink,gleam,deep);fish(g,7,6,.72,aqua);label(g,'SODA',w*.67,7,1,pale);
    const x0=6,y0=Math.round(h*.22),ww=Math.round(w*.73),hh=Math.round(h*.42);
    frame(g,x0-2,y0-2,ww+4,hh+4,'#593e41','#e0a173','#234458',2);
    for(let row=0;row<2;row++){
      const y=y0+row*hh/2;
      for(let n=0;n<4;n++){
        const x=x0+n*ww/4+1, bw=Math.max(3,Math.round(ww/4-3)),bh=Math.round(hh*.34);
        const c=['#8bd5c5','#e8a660','#d57d75','#a9bddb'][(n+row)%4];
        R(g,x+1,y+1,bw-2,2,pale);R(g,x,y+3,bw,bh,c);R(g,x,y+bh*.6,bw,2,'#e1d9b7');
        R(g,x+1,y+4,1,bh-3,'#e5e1bc');}
      R(g,x0,y+hh/2-2,ww,2,'#9db9ae');
    }
    for(let i=0;i<3;i++)R(g,w*.89,h*.29+4*i,2,2,i?'#dfb56b':aqua);
    frame(g,w*.66,h*.71,w*.23,7,ink,gold,'#374957');frame(g,w*.16,h*.80,w*.52,h*.12,'#714f48','#bcad8c',ink);
  }else if(face==='side'){
    R(g,w*.17,0,w*.14,h,'#d39a75');R(g,w*.34,0,2,h,gleam);fish(g,w*.16,h*.48,Math.min(1.1,w/24),pale);
  }else{frame(g,3,3,w-6,h-6,ink,'#cf8e75','#9a5850');slats(g,5,h*.68,w-10,h*.19);}
}
function bin(g,w,h,face){
  frame(g,0,0,w,h,'#344a54','#a5b3a2','#55767a',2);
  if(face==='front'){
    frame(g,w*.13,h*.15,w*.74,h*.58,'#36545b','#c5ad73',deep);
    // Pictogram: hand dropping litter into a slatted bin.
    const x=w*.31,y=h*.32;R(g,x+2,y-1,6,3,aqua);R(g,x+6,y+2,4,2,aqua);
    R(g,x+10,y+5,2,2,gleam);R(g,x+1,y+9,14,2,pale);
    polygon(g,[[x+2,y+12],[x+14,y+12],[x+12,y+19],[x+4,y+19]],'#8cbaad');
    R(g,x+6,y+13,1,5,'#466572');R(g,x+10,y+13,1,5,'#466572');
  }else if(face==='side'){for(let x=4;x<w;x+=5)R(g,x,4,1,h-8,'#819594');}
  R(g,0,h-5,w,2,'#9ca49a');
}
function binLid(g,w,h,face){
  frame(g,0,0,w,h,ink,'#c8ccb0','#7f9791',2);
  if(face==='top'){frame(g,w*.12,h*.26,w*.76,h*.47,'#a7b0a0','#536c70',ink,2);R(g,w*.16,h*.34,w*.67,2,'#314751');}
}
function restaurant(g,w,h,face){
  if(face==='top'){roof(g,w,h,face);return;}planks(g,w,h,'#b99b75');
  if(face==='front'){
    frame(g,5,h*.11,w-10,h*.54,'#624d43','#e1c990','#475c5e',2);
    for(let side=0;side<2;side++){const x=9+side*w*.49;
      R(g,x,h*.19,w*.41,h*.38,'#746a54');R(g,x+2,h*.20,w*.39,2,'#b2a177');}
    for(let i=0;i<4;i++){const x=w*.1+i*w*.14;R(g,x,h*.22,1,5,gold);R(g,x-2,h*.22+5,5,5,'#c0a568');}
    for(let i=0;i<3;i++){const x=w*.36+i*10;R(g,x,h*.47,9,6,'#a7aaa0');R(g,x-1,h*.47-1,11,2,'#d7cdb0');}
    frame(g,w*.73,h*.18,w*.19,h*.39,ink,gold,deep,2);
    label(g,'MENU',w*.825,h*.23,1,gleam);for(let i=0;i<3;i++){R(g,w*.76,h*.35+i*4,w*.07,1,pale);R(g,w*.86,h*.35+i*4,3,1,aqua);}
    for(let i=0;i<3;i++){const x=8+i*(w-16)/3;frame(g,x,h*.72,(w-18)/3-2,h*.21,'#725642','#d4b58b','#9b7553');}
  }else{for(let x=7;x<w-10;x+=26){frame(g,x,h*.22,19,h*.41,ink,'#d0aa7a','#54767a',2);
    R(g,x+8,h*.24,2,h*.36,'#baa880');R(g,x+2,h*.41,15,2,'#baa880');} }
}
function awning(g,w,h,face){
  const cl=['#bc6c58','#d28268','#dbcbb0','#ece0b9'];
  for(let x=0;x<w;x++){const n=Math.floor(x/(w/11));R(g,x,0,1,h,cl[(n%2)*2+Number(face==='top')]);}
  R(g,0,h-2,w,1,'#a38b6e');R(g,0,h-1,w,1,'#5a5b53');
}
// Timber souvenir kiosk. Both side windows display merchandise when the till faces away.
function souvenirShop(g,w,h,face){
  planks(g,w,h,'#ac8662');
  if(face==='top')return;
  if(face==='back'){
    frame(g,w*.32,h*.13,w*.36,h*.84,ink,'#eed3a1','#497877',2);
    frame(g,w*.37,h*.21,w*.26,h*.28,deep,gold,'#77a6a2',2);
    R(g,w*.60,h*.60,3,2,gleam);
    return;
  }
  const left=Math.round(w*.07),top=Math.round(h*.09),shelfW=w-2*left;
  const shelfH=Math.round(h*.57);
  frame(g,left,top,shelfW,shelfH,ink,'#e8c18b','#355158',2);
  const colors=['#89cabf','#eeac85','#b6aed1'];
  for(let i=0;i<3;i++){
    const x=left+shelfW*(.09+i*.29),y=top+shelfH*.12;
    const k=Math.min(shelfW/80,shelfH/30);
    fish(g,x,y,k,colors[i]);R(g,x+4*k,y+2*k,4*k,k,'#eedcbb');
    if(i===1){R(g,x+7*k,y+2*k,2*k,7*k,pale);R(g,x+13*k,y+4*k,2*k,3*k,pale);}
    else {R(g,x+7*k,y+6*k,4*k,2*k,i?'#917da4':'#568d88');R(g,x+9*k,y+8*k,2*k,k,colors[i]);}
    const bookY=top+shelfH*.62;
    for(let j=0;j<3;j++){
      const bh=shelfH*(.23+.055*((i+j)%3));
      R(g,x+j*5,bookY+shelfH*.30-bh,4,bh,colors[(i+j)%3]);
      R(g,x+j*5,bookY+shelfH*.30-3,4,1,gleam);
    }
  }
  R(g,left,top+shelfH*.51,shelfW,3,'#c59a6d');
  R(g,left,top+shelfH*.51,shelfW,1,'#eed1a5');
  for(let i=0;i<3;i++)R(g,left+shelfW*(.15+i*.29),top+shelfH*.51+1,5,2,'#f2e5c9');
  R(g,left,top+shelfH-2,shelfW,3,'#e9bd89');
  if(face==='front'){
    const tillX=left+shelfW*.77,tillY=top+shelfH-7;
    frame(g,tillX,tillY,13,6,ink,pale,'#57867d');
    R(g,2,top+shelfH+1,w-4,4,'#a4b6a5');R(g,2,top+shelfH+1,w-4,1,'#eee1bc');
  }
  for(let i=0;i<3;i++)frame(g,left+i*shelfW/3,h*.73,shelfW/3-1,h*.22,'#6b6052','#d4ac7f','#a17b59');
}
function giftAwning(g,w,h,face){
  const colors=face==='top'?['#71b8aa','#f3dfb4']:['#549b91','#e7cca1'];
  for(let i=0;i<9;i++)R(g,i*w/9,0,Math.ceil(w/9),h,colors[i%2]);
  R(g,0,h-2,w,2,'#577875');
}
function arcade(g,w,h,face){
  frame(g,0,0,w,h,ink,steel,'#374857',2);
  if(face==='front'){
    const step=(w-8)/3;
    for(let i=0;i<3;i++){
      const x=Math.round(4+step*i),ww=Math.round(step-2);
      const accent=['#d39a71','#6fbfb6','#bb9cc3'][i];
      frame(g,x,3,ww,h-7,ink,accent,'#2b424f',2);
      frame(g,x+3,6,ww-6,h*.14,'#566780',accent,'#4c5d72');
      R(g,x+7,8,ww-14,2,gleam);
      frame(g,x+4,h*.26,ww-8,h*.34,'#697e88',ink,'#285a70',2);
      const sceneY=Math.round(h*.32);
      fish(g,x+6,sceneY,ww/48,accent);
      for(let j=0;j<4;j++)R(g,x+6+j*5,sceneY+12-j%2*2,2,1,aqua);
      R(g,x+2,h*.65,ww-4,5,'#809295');R(g,x+6,h*.63,2,4,'#d27a76');
      R(g,x+ww-9,h*.66,2,2,gleam);R(g,x+ww-6,h*.66,2,2,'#df9279');
      frame(g,x+ww/2-2,h*.80,5,6,ink,steel,'#314654');
    }
  }else{const c=face==='side'?'#53748b':'#495e6f';R(g,3,3,w-6,h-6,c);
    for(let k=0;k<3;k++){const y=h*(.25+.14*k);polygon(g,[[0,y],[w,y-h*.11],[w,y-h*.11+3],[0,y+3]],k===1?gold:aqua);}
    slats(g,5,h*.7,w*.45,h*.17);}
}
const paints={souvenirShop,giftAwning,counterBody,marble,register,keys,bowl,paper,toiletWall,roof,vendingBody,bin,binLid,restaurant,awning,arcade,
  plinth:plain('plinth','#45565e','#31424a','#748788'),brass:plain('brass',gold,'#7b704f',gleam),
  tillBase:plain('tillBase','#526975',ink,'#98a7a1'),tallSign:(g,w,h,f)=>f==='front'?fishPlaque(g,w,h,'CAFE'):roof(g,w,h,f),
  shopRoof:(g,w,h,f)=>f==='front'?giftAwning(g,w,h,f):roof(g,w,h,f),
  giftSign:(g,w,h,f)=>f==='front'||f==='back'?fishPlaque(g,w,h,'GIFTS'):roof(g,w,h,f),
  neonSign:(g,w,h,f)=>f==='front'?fishPlaque(g,w,h,'PLAY'):roof(g,w,h,f),
  skyline:(g,w,h,f)=>{if(f==='top'){frame(g,0,0,w,h,deep,gold,'#84aeb2',2);
    for(let x=2;x<w;x+=12){R(g,x,2,2,h-4,'#c6d0b9');R(g,x+3,3,3,h-6,'#a2c4bb');}}else roof(g,w,h,f);}
};
function components(type){
  // Horizontal quantities are fractions of the footprint, vertical quantities are absolute metres.
  const all=[],size=specs[type];
  function part(x,y,z,w,d,h,painter){
    const faces={}; const ww=size.w*w,dd=size.d*d;
    for(const face of ['front','back','side','top']){
      const tw=Math.max(9,Math.round((face==='side'?dd:ww)*58));
      const th=Math.max(5,Math.round((face==='top'?dd:h)*55));
      faces[face]=material(painter,face,tw,th,paints[painter]);
    }
    all.push({x:x*size.w,y:y*size.d,z,w:ww,d:dd,h,faces});
  }
  if(type==='counter'){
    part(.035,.11,0,.93,.78,.10,'plinth');part(.03,.07,.10,.94,.85,.69,'counterBody');
    part(0,.02,.79,1,.96,.10,'marble');
    part(.14,.36,.89,.20,.37,.08,'tillBase');part(.14,.30,.97,.20,.11,.27,'register');
    part(.14,.45,.97,.20,.21,.045,'keys');part(.61,.38,.89,.13,.29,.036,'paper');
    part(.79,.25,.89,.09,.17,.028,'tillBase');part(.805,.27,.918,.06,.13,.045,'brass');part(.82,.30,.963,.03,.06,.026,'brass');
  }else if(type==='trash'){
    part(.15,.16,0,.70,.69,.09,'plinth');part(.12,.12,.09,.76,.76,.64,'bin');
    part(.10,.10,.73,.80,.80,.15,'binLid');
  }else if(type==='vending'){
    part(.08,.10,0,.84,.80,.10,'plinth');part(.05,.06,.10,.90,.88,1.48,'vendingBody');
    part(.04,.05,1.58,.92,.89,.06,'roof');
  }else if(type==='toilet'){
    part(.01,.03,0,.98,.94,.09,'plinth');part(.045,.07,.09,.91,.86,1.86,'toiletWall');
    part(.01,.02,1.95,.98,.96,.14,'roof');part(.15,.13,2.09,.60,.46,.11,'skyline');
  }else if(type==='shop'){
    part(.015,.025,0,.97,.95,.10,'plinth');
    part(.06,.08,.10,.88,.78,1.49,'souvenirShop');
    part(.02,.63,1.49,.96,.34,.14,'giftAwning');
    part(.015,.05,1.59,.97,.64,.13,'shopRoof');
    part(.17,.52,1.72,.66,.11,.30,'giftSign');
  }else if(type==='restaurant'){
    part(.015,.025,0,.97,.95,.12,'plinth');part(.04,.08,.12,.92,.72,1.62,'restaurant');
    part(.025,.78,.94,.95,.17,.09,'marble');part(.015,.67,1.58,.97,.31,.17,'awning');
    for(let n=0;n<3;n++)part(.14+n*.15,.79,1.03,.095,.12,.08,'bowl');
    part(.01,.04,1.74,.98,.79,.20,'roof');part(.26,.63,1.94,.48,.12,.41,'tallSign');
    part(.10,.15,1.94,.17,.26,.15,'skyline');
  }else if(type==='arcade'){
    part(.01,.02,0,.98,.96,.13,'plinth');part(.035,.065,.13,.93,.85,1.70,'arcade');
    part(.015,.025,1.83,.97,.94,.20,'roof');part(.12,.60,2.03,.76,.16,.37,'neonSign');
    part(.14,.13,2.03,.39,.22,.11,'skyline');
  }return all;
}
export function fixtureGeometry(type){
  if(!Object.hasOwn(specs,type))return null;
  if(!cachedGeometry.has(type))cachedGeometry.set(type,components(type));
  return cachedGeometry.get(type);
}

// Project each nearest-neighbour surface in its local horizontal and vertical axes.
function paintFace(ctx,texture,p0,p1,p2,shade,outline){
  const ax=p1[0]-p0[0],ay=p1[1]-p0[1],bx=p2[0]-p0[0],by=p2[1]-p0[1];
  if(Math.abs(ax*by-ay*bx)<.2)return;
  const fourth=[p1[0]+bx,p1[1]+by];
  ctx.save();ctx.transform(ax/texture.width,ay/texture.width,bx/texture.height,by/texture.height,p0[0],p0[1]);
  ctx.drawImage(texture,0,0);
  if(shade){ctx.fillStyle='rgba(19,38,61,'+shade+')';ctx.fillRect(0,0,texture.width,texture.height);}
  ctx.restore();
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(...p0);ctx.lineTo(...p1);ctx.lineTo(...fourth);ctx.lineTo(...p2);ctx.closePath();ctx.stroke();}
}
function corners(p){
  return [[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.d],[p.x,p.y+p.d]];
}
function turn(x,y,r,s){
  return r===1?[s.d-y,x]:r===2?[s.w-x,s.d-y]:r===3?[y,s.w-x]:[x,y];
}
const faceName=['back','side','front','side'];
export function fixtureSprite(type,rotation=0){
  const s=specs[type];if(!s)return null;
  const r=((rotation%4)+4)%4,key=type+'-'+r;if(cachedSprites.has(key))return cachedSprites.get(key);
  const step=type==='trash'||type==='vending'?77:54, rise=step*.98,slope=step*15/36;
  const coords=(x,y,z)=>{const [a,b]=turn(x,y,r,s);return [(a-b)*step,(a+b)*slope-z*rise];};
  const geometry=fixtureGeometry(type),all=[];
  for(const p of geometry)for(const [x,y]of corners(p)){all.push(coords(x,y,p.z),coords(x,y,p.z+p.h));}
  const minX=Math.floor(Math.min(...all.map(p=>p[0])))-1,minY=Math.floor(Math.min(...all.map(p=>p[1])))-1;
  const maxX=Math.ceil(Math.max(...all.map(p=>p[0])))+1,maxY=Math.ceil(Math.max(...all.map(p=>p[1])))+1;
  const c=surface(maxX-minX,maxY-minY),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const proj=(p,z)=>{const v=coords(p[0],p[1],z);return [v[0]-minX,v[1]-minY];};
  const nearDepth=p=>{const [vx,vy]=turn(p.x+p.w*.5,p.y+p.d*.5,r,s);return vx+vy;};
  const parts=geometry.slice().sort((a,b)=>a.z-b.z||nearDepth(a)-nearDepth(b));
  for(const p of parts){
    const cs=corners(p),z=p.z,top=z+p.h;
    for(let i=0;i<4;i++){
      const a=cs[i],b=cs[(i+1)%4],va=turn(...a,r,s),vb=turn(...b,r,s);
      const nx=vb[1]-va[1],ny=va[0]-vb[0];if(nx+ny<=0)continue;
      paintFace(g,p.faces[faceName[i]],proj(b,top),proj(a,top),proj(b,z),nx>0?.16:0,'#344751');
    }
    paintFace(g,p.faces.top,proj(cs[0],top),proj(cs[1],top),proj(cs[3],top),0,'#596563');
  }
  cachedSprites.set(key,c);return c;
}
export function fixtureFaces(type){
  const s=specs[type];if(!s)return null;if(cachedFaces.has(type))return cachedFaces.get(type);
  const out={};
  for(const side of ['front','back','side','top']){
    const w=Math.ceil((side==='side'?s.d:s.w)*72),h=Math.ceil((side==='top'?s.d:s.h)*70);
    const c=surface(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;
    g.fillStyle=s.base;g.fillRect(0,0,w,h);
    const parts=fixtureGeometry(type).slice().sort((a,b)=>side==='side'?a.x-b.x:side==='top'?a.z-b.z:side==='front'?a.y-b.y:b.y-a.y);
    for(const p of parts){
      const x=side==='side'?s.d-p.y-p.d:side==='back'?s.w-p.x-p.w:p.x;
      const y=side==='top'?p.y:s.h-p.z-p.h,z=side==='side'?p.d:p.w;
      const xScale=w/(side==='side'?s.d:s.w),yScale=h/(side==='top'?s.d:s.h);
      g.drawImage(p.faces[side],Math.round(x*xScale),Math.round(y*yScale),Math.ceil(z*xScale),Math.ceil((side==='top'?p.d:p.h)*yScale));
    }
    out[side]=c;
  }cachedFaces.set(type,out);return out;
}
