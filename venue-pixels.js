// Pixel-aligned marks and materials shared by furniture in the aquarium.
const ink='#253747', deep='#234655', blue='#345b75', aqua='#86dddc';
const gold='#c3a362', gleam='#f4dc98', pale='#e4e3c5', steel='#8299a0';
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const polygon=(g,points,c)=>{g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
function frame(g,x,y,w,h,shadow,lit,fill,n=1) {
  R(g,x,y,w,h,shadow);R(g,x,y,w-n,h-n,lit);R(g,x+n,y+n,w-2*n,h-2*n,fill);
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
  U:'101101101101111', W:'101101111111101', Y:'101101010010010',
  Z:'111001010100111'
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

export { R, polygon, frame, fish, label, planks, tiles, noise, ink, deep, blue, aqua, gold, gleam, pale, steel };
