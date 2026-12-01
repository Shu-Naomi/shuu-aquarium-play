// Native-resolution animal and visitor sprites. Every frame has the same mouth/foot anchor.
const visitorSprites = new Map();
const fishSprites = new Map();
const outfits = [
  ['#15293f','#28364d','#346682','#679eb8','#e8b990','#775242','#20394e','#876345'],
  ['#302a39','#5a3940','#a54759','#ef8790','#f4c8a2','#8a5546','#333952','#e5c47a'],
  ['#332733','#694a3c','#b76d43','#ebac69','#e9a67b','#744740','#253652','#e3c68a'],
  ['#23363c','#33494e','#45958d','#82c8b2','#9d6a50','#674135','#3e4155','#956343'],
  ['#514054','#97808a','#735988','#b393ba','#edb68f','#875747','#3e4c6b','#7c564c'],
  ['#363144','#53423f','#e1bd75','#ffe1a1','#d6a075','#82503e','#445170','#4d627b'],
  ['#23304c','#3e4867','#5576a2','#92b8d3','#d6a181','#7b5148','#3b4055','#d89f70'],
  ['#443532','#674332','#768458','#b7bc77','#a97557','#624133','#394857','#998060'],
];
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function polygon(g,p,color){g.fillStyle=color;g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();g.fill();}
export function visitorSprite(v,step,face) {
  const k=((v.skin||0)%outfits.length+outfits.length)%outfits.length;
  const back=face==='back',left=face==='left'||face==='backLeft',behind=back||face==='backLeft';
  const key=[k,step,face].join('/');
  if(visitorSprites.has(key))return visitorSprites.get(key);
  const c=canvas(26,42),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const [hair,hairLit,shirt,shirtLit,skin,skinShade,trousers,accessory]=outfits[k], ink='#192638';
  const child=k===2||k===6, bob=step===1||step===3?1:0;
  if(left){g.translate(26,0);g.scale(-1,1);}
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const shoe=(x,y)=>{rect(x,y,5,3,ink);rect(x+1,y,3,1,'#927c72');rect(x+1,y+2,5,1,'#283349');};
  const lx=8+(step===1?1:0),rx=14-(step===3?1:0);
  const ly=step===1?-2:0,ry=step===3?-2:0;
  // Shoes move independently from head and torso, including a short contact frame.
  rect(lx,30+ly,4,7,trousers);rect(lx,32+ly,1,5,ink);rect(lx+1,31+ly,1,4,'#708091');shoe(lx-1,37+ly);
  rect(rx,30+ry,4,7,trousers);rect(rx+3,33+ry,1,4,ink);rect(rx+1,31+ry,1,4,'#718196');shoe(rx,37+ry);
  g.save();g.translate(0,bob);
  polygon(g,[[8,16],[15,16],[18,19],[18,27],[19,30],[17,32],[7,32],[6,28],[7,20]],ink);
  polygon(g,[[9,17],[15,17],[17,20],[16,25],[17,30],[8,30],[9,24],[7,21]],shirt);
  rect(9,19,2,8,shirtLit);rect(11,18,4,1,shirtLit);rect(14,23,2,6,shirt);
  rect(11,16,4,3,skinShade);rect(12,16,3,2,skin);
  if(k===1||k===4){
    polygon(g,[[8,23],[15,24],[19,32],[17,33],[6,33]],ink);
    polygon(g,[[9,23],[15,24],[17,31],[7,31]],k===4?'#6f669d':'#be596f');
    rect(9,27,1,3,shirtLit);rect(12,29,1,2,shirtLit);
  } else {rect(8,28,8,2,k===0?'#475372':shirt);rect(9,30,7,1,'#4d5260');}
  const swing=step===1?1:step===3?-1:0;
  rect(5,19,4,9,ink);rect(5,20,3,4,shirt);rect(5,23+swing,3,4,skinShade);rect(5,24+swing,2,2,skin);
  rect(16,18,4,8,ink);rect(16,19,3,4,shirtLit);rect(17,22-swing,3,4,skinShade);rect(17,23-swing,2,2,skin);
  if(behind||k===0||k===3||k===6){
    rect(7,19,2,9,'#574b43'); rect(6,22,7,8,ink);rect(7,22,5,6,accessory);rect(8,23,3,1,'#d6b68c');rect(7,27,4,2,'#775b49');
  } else {rect(15,18,1,9,accessory);rect(14,25,5,5,ink);rect(15,25,3,3,accessory);}
  polygon(g,[[9,3],[15,3],[18,5],[19,8],[19,13],[16,16],[12,17],[7,14],[6,8],[7,5]],ink);
  polygon(g,[[8,6],[14,4],[17,6],[18,10],[18,13],[16,15],[12,16],[8,13]],skinShade);
  polygon(g,[[10,7],[16,7],[18,9],[18,12],[16,14],[13,15],[10,12]],skin);
  rect(8,10,2,3,skin); rect(17,12,2,1,'#c78f76');
  if(behind){polygon(g,[[7,6],[10,4],[15,4],[18,7],[18,12],[16,15],[11,16],[7,12]],hair);rect(9,5,6,2,hairLit);rect(8,8,2,3,hairLit);rect(12,14,4,1,hairLit);}
  else {
    polygon(g,[[7,6],[10,4],[15,4],[18,6],[18,8],[15,8],[14,10],[13,8],[11,9],[10,13],[8,14],[6,11]],hair);
    rect(10,5,5,2,hairLit);rect(8,6,2,2,hairLit);rect(15,10,1,2,ink);rect(18,10,1,1,ink);rect(15,13,2,1,skinShade);
  }
  if(k===1||k===4){rect(5,8,3,7,hair);rect(4,11,3,4,hairLit);rect(5,8,2,1,shirtLit);}
  if(k===2||k===5){rect(7,5,11,3,accessory);rect(9,3,7,3,'#d8aa65');rect(6,7,15,2,'#664d47');rect(6,7,15,1,'#ecc786');rect(8,6,9,1,k===2?'#a4554d':'#53637b');}
  if(k===6){rect(7,4,10,3,'#416590');rect(8,3,7,2,'#5b87ad');rect(15,6,6,2,'#233d61');}
  if(k===7&&!behind){rect(13,9,5,2,'#485360');rect(14,10,2,1,'#a0beba');}
  g.restore();
  visitorSprites.set(key,{image:c,child});return visitorSprites.get(key);
}
const fishes={
 shark:{body:'#387c97',back:'#244d69',shine:'#79b5bd',belly:'#c0d6cf',length:1.0},
 ray:{body:'#7b95a2',back:'#456a82',shine:'#bbd1c7',belly:'#d8dace',length:.8},
 tang:{body:'#3386dc',back:'#244b91',shine:'#74c7ed',belly:'#c3c8ef',length:.49},
 clown:{body:'#fc9b45',back:'#a9533e',shine:'#ffcc7c',belly:'#ffdfaa',length:.42},
 jelly:{body:'#acbaf9',back:'#6978b7',shine:'#f2efff',belly:'#c0bafa',length:.57},
 carp:{body:'#c59a5b',back:'#876a44',shine:'#fae2a2',belly:'#edc68e',length:.62},
 tetra:{body:'#4fb9d6',back:'#2a6786',shine:'#b9f2ea',belly:'#e37069',length:.38}
};
export function fishFrame(species,frame=0) {
  const name=(typeof species==='string'?species:species?.species)||'tetra',s=fishes[name]||fishes.tetra, key=name+frame;
  if(fishSprites.has(key))return fishSprites.get(key);
  const c=canvas(52,26),g=c.getContext('2d'),d=Math.round(Math.sin(frame*Math.PI/4)*2),ink='#204255';
  const p=(a,col)=>polygon(g,a,col);const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  if(name==='jelly'){
    const t=d/2;p([[13,13],[14,9+t],[18,6+t],[24,4+t],[29,4+t],[35,7+t],[38,11],[38,15],[35,16],[30,15],[28,16],[23,15],[20,16],[17,15]],s.back);
    p([[15,12],[17,8+t],[23,5+t],[29,5+t],[34,8+t],[36,12],[34,14],[30,13],[26,14],[21,13],[18,14]],s.body);
    r(20,7+t,6,1,s.shine);r(17,10,2,2,s.shine);
    for(let i=0;i<5;i++){const x=17+i*4;r(x,15,1,4,s.shine);r(x+(i%2?1:-1),18,1,3,s.body);r(x+d,21,1,2,s.shine);}
  }else if(name==='ray'){
    p([[3,19],[16,14],[20,11],[21,5+d],[26,8],[32,10],[40,9],[47,12],[42,15],[37,16],[27,21+d],[25,17],[17,16],[2,21]],ink);
    p([[13,16],[23,12],[22,7+d],[31,11],[42,10],[45,12],[38,15],[28,19+d],[27,16],[20,15]],s.body);
    p([[23,8+d],[31,12],[42,11],[39,13],[30,14]],s.shine);r(40,11,1,1,ink);
  }else{
    const fat=name==='tang'||name==='clown',top=fat?5:9,btm=fat?21:17;
    const dorsal=name==='shark'?[[22,10],[29,2],[28,10]]:[[19,9],[22,4],[30,7],[34,9]];
    p(dorsal,s.back);p([[29,14],[26,22],[22,18]],s.back);
    p([[3,6+d],[12,11],[17,10],[22,top],[33,top-1],[41,9],[48,12],[47,14],[40,16],[32,btm],[24,btm],[15,15],[11,15],[3,20+d],[5,14+d]],ink);
    p([[4,8+d],[13,12],[18,11],[25,top+1],[33,top],[40,10],[46,12],[45,14],[36,16],[31,btm-1],[24,btm-1],[15,14],[11,14],[5,18+d],[7,13+d]],s.body);
    p([[18,11],[25,top+1],[32,top],[39,9],[31,top+2],[26,top+2]],s.shine);
    p([[20,15],[29,16],[38,15],[43,14],[37,17],[30,btm-1],[25,btm-1]],s.belly);
    if(name==='clown'){for(const x of [17,26,35]){p([[x,8],[x+2,8],[x,14],[x+2,18],[x,18],[x-2,13]],'#6b5550');p([[x+1,8],[x+3,8],[x+1,14],[x+3,17],[x+1,18],[x-1,13]],'#fff2cc');}}
    if(name==='shark'){for(let i=0;i<9;i++){const x=17+i*2;r(x,10+(i%3===0),1,1,'#b9d7c9');if(i>1)r(x,12+(i%2),1,1,'#a7c8c1');}r(36,12,1,2,s.back);}
    if(name==='tang'){p([[4,8+d],[11,12],[11,14],[5,18+d],[7,13+d]],'#ffe27b');p([[20,11],[26,8],[34,8],[37,10],[31,10],[29,13],[24,13]],s.back);}
    if(name==='tetra'){r(18,12,21,1,'#b8ffff');r(17,14,15,2,'#e16f71');}
    if(name==='carp'){for(let i=0;i<11;i++){r(19+(i%6)*3,11+Math.floor(i/6)*2+(i%2),1,1,s.back);}}
    r(40,10,2,2,ink);r(40,10,1,1,'#eef6cf');r(45,14,2,1,s.back);
  }
  const result={image:c,length:s.length};fishSprites.set(key,result);return result;
}
