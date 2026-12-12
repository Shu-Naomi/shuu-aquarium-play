// Floor finishes share one 48-pixel repeat in the catalogue, the overhead
// diamonds and the first-person floor. Draw at integer coordinates throughout.
export const floorDesigns = Object.freeze({
  floorWave: '青海波の藍染タイル',
  floorShell: '桜貝のレリーフ',
  floorShoal: '小魚の螺鈿細工',
  floorLagoon: '渚のシーグラス',
  floorCompass: '星読みの羅針盤',
  floorParquet: '真鍮の寄木床'
});

const side = 48;
const grain = (x,y) => ((x*37+y*17+x*y*13) ^ ((x*7+y*23)>>2)) & 15;

// Stagger six rows by half a crest. Include arcs whose centres are
// outside the repeat, so the motif continues across the room.
function wave(x,y) {
  for(let row=7;row>=0;row--){
    const dy=row*8-y-.5;
    if(dy<0 || dy>=14)continue;
    const dx=(x+12*(row&1))%24-11.5;
    const d=Math.hypot(dx,dy);
    if(d>=14)continue;
    if(d>=13)return '#193e66';
    if(d>=11.6)return dx<3?'#b9e4e2':'#9bcfd3';
    if(d>=10)return '#447e9e';
    if(d>=8.5)return '#24507c';
    if(d>=7.3)return '#8cc5d1';
    if(d>=5.4)return '#275c8c';
    if(d>=4.3)return '#76aaca';
    return '#244b73';
  }
  return '#193e66';
}

function shell(x,y) {
  const u=x-23.5, v=37.5-y, a=Math.abs(u);
  const radius=Math.hypot(u,v);
  const theta=Math.atan2(a,v);
  const angle=theta*16;
  // A scalloped perimeter, ivory shoulders, rose grooves and fine growth
  // lines all follow the fan angle from the hinge at the bottom.
  const ridge=Math.cos(angle);
  const edge=31-9*theta*theta+1.15*ridge-radius;
  if(theta<1.20 && edge>-2){
    if(edge<0)return v<16?'#723d42':'#a75950';
    if(edge<1.5)return '#fff2cb';
    if(ridge<-.78)return '#b4554a';
    if(ridge<-.48)return '#e88868';
    const shade=ridge-.40*Math.sin(u>0?angle:-angle)-edge*.045;
    if(edge>7 && edge<8 || edge>13 && edge<14)return '#f3a880';
    if(shade>.55)return '#ffebbc';
    if(shade>-.12)return '#ffd296';
    if(shade>-.9)return '#f7aa80';
    return '#dc725d';
  }
  if(a<10 && v>-1 && v<7 && a+v<14){
    if(v<0 || a>9)return '#803b38';
    return v<2 || v+a>12?'#ffd39c':'#e99568';
  }
  const i=Math.min(x,47-x),j=Math.min(y,47-y);
  const frame=Math.min(i,j,i+j-5);
  if(i+j<6)return i+j<2?'#874b44':'#dd9d6c';
  if(frame<=1)return '#a2574c';
  if(frame===2)return '#ffd397';
  if(Math.abs(i-7)+Math.abs(j-7)<=1)return '#fbdca9';
  if(frame===3)return '#ba6653';
  return grain(x,y)>11?'#cb7760':'#c4715b';
}

// Short cut pieces of nacre, with pink, gold and blue reflections.
const shellFish = [
  '                 gg         ',
  '              ggwwg         ',
  '  g         mmpwwwwm        ',
  '  wgg    mmpwwwwwwwwpmm     ',
  '  gwwgg mpwwwwwwwwwwwwwm    ',
  '   pwwwpwwppwppwppwwwkkwp   ',
  '    mwwwwwwwwwwwgwwwwkkwwm  ',
  '   mwbbppwpwppwgggwwwbwwb   ',
  '  mbbmm bwbbbwbbpggbbbbb    ',
  '  mbm    mmbbbbbbmmmmmm     ',
  '  m         mbbmm           ',
  '              mm            '
];
const fry = [
  '        mm    ',
  'g     mwwwmm  ',
  ' wg mwwwwmkpm ',
  '  pwppwpwwwwb ',
  ' gm mwwggbbm  ',
  'm     mmbm    '
];
const nacre={k:'#132f3b',m:'#588686',b:'#9fd0cc',w:'#fff3ce',p:'#efc2ad',g:'#dfa658'};
const fishPieces=[[shellFish,1,17],[fry,23,6],[fry,29,34]];
const pearls=[[8,8,2],[13,12,1],[35,20,1],[39,15,2],[20,37,2],[15,40,1],[44,31,1]];

function shoal(x,y) {
  for(const [shape,left,top] of fishPieces){
    const c=shape[y-top]?.[x-left];
    if(nacre[c])return nacre[c];
  }
  for(const [cx,cy,r] of pearls){
    const d=Math.hypot(x-cx,y-cy);
    if(d<r+.5 && d>r-1)return x+y<=cx+cy?'#ebd5a8':'#71ada8';
  }
  const wave=Math.round(2.6*Math.sin(x*Math.PI/24));
  const strand=(y+wave+48)%12;
  if(strand===0 || strand===3 && (x+3)%16<8)return '#316f74';
  if(strand===1)return '#133e4e';
  return grain(x,y)>12?'#225c65':'#1c535c';
}

const glass=[
  ['#408893','#66b6b7','#79c5c3','#a1d9ce'],
  ['#378c84','#5cafa1','#78bdab','#b8ddbf'],
  ['#618f9f','#8bbcc3','#a1cfd0','#c7e6d9'],
  ['#3a7387','#4a96a9','#61a9b9','#a3d9d5'],
  ['#729e89','#a9c39a','#bace9d','#e2e9bc'],
  ['#4b9990','#74c0ad','#89cfb8','#bde2c3']
];
const shards=[
  [1,2,1],[11,6,5],[24,2,2],[33,4,3],[44,9,4],
  [4,16,3],[16,13,1],[26,17,0],[35,14,5],
  [10,25,2],[22,28,5],[33,24,1],[45,26,0],
  [3,36,5],[15,37,0],[25,39,4],[39,34,3],[43,43,2]
];

function lagoon(x,y) {
  // Nearest tumbled glass pieces on a torus. The next closest piece
  // determines the grout line and which side of a seam catches the light.
  let first=100, second=100, face, light, bevel;
  for(const [i,j,k] of shards){
    const dx=(x-i+72)%48-24,dy=(y-j+72)%48-24;
    const r=Math.hypot(dx,dy);
    if(r<first){
      second=first;first=r;face=glass[k];
      light=dx+dy<0;bevel=dx*.3+dy;
    }else if(r<second)second=r;
  }
  const gap=second-first;
  if(gap<1.05)return '#d3e2ce';
  if(gap<2.9)return light?face[3]:face[0];
  if(bevel<-2.6 && grain(x,y)>10)return face[3];
  return face[bevel<.6?2:1];
}

function compass(x,y) {
  const u=x-23.5,v=y-23.5, r=Math.hypot(u,v);
  const a=Math.abs(u),b=Math.abs(v);
  if(r<1.5)return '#c2fbf0';
  if(r<3)return '#308197';
  if(r<4)return u+v<0?'#fff0b4':'#ce9144';
  if(r<5)return '#422e34';
  if(Math.max(a,b)+4*Math.min(a,b)<22){
    return (u*v<0)===(a>b)?'#ffe59b':'#b17c45';
  }
  if(Math.max(a,b)+4*Math.min(a,b)<25)return '#15374a';
  if(a+b+3*Math.abs(a-b)<20){
    return a>b?'#9fc3be':'#467f8a';
  }
  if(r>=16.6 && r<18)return '#d8b673';
  if(r>=14 && r<16 && Math.abs(Math.sin(Math.atan2(u,v)*8))<.37)return '#d0b07b';
  if(r<19.2)return r<14?'#21485d':'#112c49';
  const corner=47-a-b;
  if(corner<=4)return corner<3?'#956139':'#e9c075';
  if(corner===8 || corner===10)return '#986f4b';
  if(Math.min(a,b)<1)return '#ffd184';
  if(Math.max(a,b)>23)return '#437182';
  return '#19374f';
}

const wood=[
  ['#703d2d','#995538','#af6943','#c88050'],
  ['#85503e','#a96548','#bf7d52','#d79a65'],
  ['#613b31','#834431','#955539','#b36c41'],
  ['#804329','#a95b32','#c17542','#d18d55']
];
function parquet(x,y) {
  // Interlock three-cell boards, with one brass nail at each blunt end.
  const col=x>>3,row=y>>3, phase=(col-row+6)%6;
  const across=phase<3, board=across?row:col;
  const along=(across?phase:5-phase)*8+(across?x:y)%8;
  const cross=(across?y:x)%8;
  const palette=wood[(board*5+(across?1:3))%4];
  if(cross===7 || along===23)return '#552f28';
  if(cross===0 || along===0)return palette[3];
  if(along===3 && cross===3)return '#fff0a6';
  if(Math.abs(along-3)+Math.abs(cross-3)<=1)return '#cb9248';
  if((along+cross*7+board*5)%19<4)return palette[1];
  return palette[cross===6?0:2];
}

const designs={floorWave:wave,floorShell:shell,floorShoal:shoal,
  floorLagoon:lagoon,floorCompass:compass,floorParquet:parquet};

export function drawInlay(g,type) {
  const colour=designs[type];
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    g.fillStyle=colour(x,y);
    g.fillRect(x,y,1,1);
  }
}
