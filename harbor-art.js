import { R, frame, polygon, fish, ink, gleam, gold } from './venue-pixels.js';
import { paw } from './harbor-furniture.js';
import { paintSpecialist } from './harbor-people.js';
import { souvenir } from './counter-scene.js';
import { walkShuSprite } from './shu-art.js';
import { companionPortrait } from './shu-3d.js';
import { dateParts } from './simulation.js';
import { fairActive } from './harbor-study.js';

const paper='#fff0c9', red='#cb5939', tide='#236375', sea='#51c6b8', lemon='#ffd881';
const heart=(g,x,y,s,c)=>{
  R(g,x-3*s,y,2*s,s,c);R(g,x+s,y,2*s,s,c);
  for(let i=0;i<4;i++)R(g,x-(4-i)*s,y+s*(i+1),(8-2*i)*s,s,c);
};
const spot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
const star=(g,x,y,c)=>{R(g,x-2,y,5,1,c);R(g,x,y-2,1,5,c);};
const backgrounds=new Map();
function quay(dusk){
  if(backgrounds.has(dusk))return backgrounds.get(dusk);
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=112;
  const g=canvas.getContext('2d');
  const palette=dusk?['#505281','#b8788a','#f8a176','#ffd491','#f9e0ad']:['#388ab1','#5bb9c7','#88d6d0','#bdebd5','#ffedb0'];
  palette.forEach((col,i)=>R(g,0,13*i,192,14,col));
  const x=dusk?149:41;
  spot(g,x,33,17,dusk?'#ffad6c':'#fff6c5');spot(g,x,33,14,'#fff3b4');
  for(const [x,y,size] of [[9,12,24],[142,13,33],[78,19,24],[33,34,34],[122,33,26],[18,39,20]]){
    R(g,x-3,y+4,size+9,2,'#fff3c1');R(g,x,y+3,size,2,'#fffae3');
    R(g,x+5,y-1,size-14,5,'#fffae3');R(g,x+9,y-3,6,4,'#fffae3');
  }
  for(const [x,y] of [[63,14],[160,24],[20,29],[128,20]]){
    R(g,x,y,2,1,ink);R(g,x+4,y,2,1,ink);R(g,x+2,y+1,2,1,ink);
  }
  const bay=dusk?['#695677','#845c76','#a96567']:['#5e9fa6','#4c898c','#357b83'];
  for(let j=0;j<3;j++)for(let i=0;i<192;i+=2){
    const dy=41+j*6+Math.sin(i*.126+j)*3+Math.sin(i*.22+j)*2;
    R(g,i,dy,2,65-dy,bay[j]);
  }
  R(g,0,57,192,55,dusk?'#5f7895':'#1b7894');
  R(g,0,58,192,1,'#ffdea2');
  for(let j=0;j<155;j++){
    const a=j*j*19%192,b=60+(j*17)%41;
    R(g,a,b,(j%7)+1,1,Math.abs(a-x)<16?lemon:j%3?'#6bc0bf':'#b6e2cf');
  }
  for(const [sx,sy,w,h] of [[5,53,44,5],[8,50,36,4],[16,47,22,3],[21,32,10,17],[20,28,12,5],[22,23,8,5]]){
    R(g,sx,sy,w,h,sy>46?'#29566b':sy===28?'#a74138':'#ffebc0');
  }
  R(g,21,38,10,5,red);R(g,24,45,4,4,ink);R(g,23,24,6,4,lemon);
  polygon(g,[[18,24],[26,17],[34,24]],'#9c4339');R(g,19,24,14,1,ink);R(g,26,14,1,4,ink);
  for(const [x,y] of [[142,59],[167,70],[54,69]]){
    polygon(g,[[x,y],[x+18,y],[x+14,y+4],[x+4,y+4]],ink);
    R(g,x+2,y+1,14,2,red);R(g,x+9,y-16,1,16,ink);
    polygon(g,[[x+8,y-16],[x+8,y-2],[x+1,y-2]],paper);
    polygon(g,[[x+11,y-13],[x+17,y-2],[x+11,y-2]],lemon);
  }
  for(const y of [75,93]){R(g,0,y,192,5,ink);R(g,0,y,192,1,'#fff0b5');R(g,0,y+1,192,2,'#c28359');}
  for(const x of [6,44,141,178]){
    frame(g,x,69,8,36,ink,'#d19a61','#805348');
    frame(g,x-1,68,10,5,ink,lemon,red);R(g,x,80,8,2,paper);
  }
  for(let j=0;j<4;j++){
    R(g,0,99+4*j,192,5,'#794d43');R(g,0,99+4*j,192,3,'#c57e52');
    for(let i=0;i<12;i++)R(g,(i*47+j*21)%192,99+4*j,i+2,1,'#ecb76c');
  }
  backgrounds.set(dusk,canvas);
  return canvas;
}
export function drawPortIcon(canvas,id){
  const g=canvas.getContext('2d'),c=canvas.width;
  g.save();g.clearRect(0,0,c,c);g.scale(c/40,c/40);g.imageSmoothingEnabled=false;
  if(id==='join'||id==='pattern'){
    if(id==='pattern'){frame(g,6,2,28,36,ink,sea,'#236786',2);R(g,8,4,24,1,paper);}
    souvenir(g,0,4,'shu-plush',1.6);
  }else if(id==='locker'){
    frame(g,6,2,28,35,ink,'#64ae97','#226368',2);frame(g,9,6,22,23,'#144459',lemon,'#153d50');
    for(let i=0;i<6;i++){
      const x=11+6*(i%3),y=i<3?10:20;
      R(g,x,y,5,6,[red,lemon,sea][i%3]);R(g,x+1,y-2,3,2,gold);R(g,x,y+3,5,2,paper);
    }
    R(g,9,16,22,1,gleam);R(g,4,2,32,3,red);R(g,4,2,32,1,gleam);R(g,15,31,10,2,lemon);
  }else if(id==='bed'){
    frame(g,3,11,34,22,ink,'#ffab6d',red,2);frame(g,7,15,26,14,'#904437','#fad38e',paper);
    paw(g,20,22,1,'#dc8754');R(g,4,29,32,2,'#ffae87');
  }else if(id==='comb'){
    g.translate(20,20);g.rotate(-.6);
    frame(g,-17,-6,34,6,ink,lemon,red);
    for(let i=-15;i<4;i+=3)R(g,i,0,2,10,tide);
    R(g,6,-1,8,2,red);
  }else if(id==='drive'||id==='filter'){
    frame(g,6,5,28,31,ink,sea,tide,2);frame(g,10,10,20,15,ink,lemon,'#aee0ca');
    if(id==='drive')polygon(g,[[22,10],[14,19],[20,19],[17,25],[26,15],[20,15]],red);
    else for(let i=0;i<3;i++)R(g,13+5*i,13,3,8,['#76a78b','#638bc1','#eba64f'][i]);
    R(g,11,28,12,3,ink);R(g,27,28,3,3,gleam);
  }else if(id==='river'||id==='coast'||id==='study'){
    frame(g,5,3,30,34,'#84472d','#edbc7d',paper,2);
    R(g,9,7,22,17,id==='coast'?'#609cb8':sea);
    if(id==='study'){
      for(const x of [12,21]){R(g,x,9,5,12,ink);R(g,x+1,9,3,10,paper);R(g,x+1,14,3,6,x===12?'#47aaad':red);}
    }else{
      polygon(g,[[9,8],[16,8],[14,15],[19,22],[9,22]],'#99be62');
      R(g,16,16,12,2,paper);R(g,17,18,9,2,red);R(g,21,9,1,8,ink);
      polygon(g,[[22,10],[27,15],[22,15]],lemon);
    }
    R(g,10,26,19,2,'#b27e53');R(g,10,30,9,2,'#b27e53');spot(g,29,30,5,red);
    star(g,29,30,lemon);
  }else if(['gold','pearl','dawn','snow','lilac'].includes(id)){
    const c={gold:'#f6ae25',pearl:'#fbf6ef',snow:'#ffffff',dawn:'#ed8b8c',lilac:'#b790ef'}[id];
    fish(g,4,10,1.7,tide);fish(g,5,11,1.55,c);R(g,13,17,14,2,id==='gold'?'#fff57c':'#aac8e8');
    star(g,8,7,red);star(g,28,32,tide);
  }else if(id==='tuna'){
    polygon(g,[[2,27],[11,15],[27,8],[37,15],[24,26],[10,31]],'#814046');
    polygon(g,[[4,26],[13,15],[27,9],[35,14],[22,24],[10,29]],'#ee6655');
    polygon(g,[[23,12],[27,10],[35,15],[32,17]],'#feaaaa');
    for(let i=0;i<3;i++)polygon(g,[[8+i*5,22-i*3],[10+i*5,20-i*3],[18+i*5,25-i*3],[15+i*5,27-i*3]],paper);
    star(g,9,10,gold);
  }else if(id==='bone'){
    g.translate(20,20);g.rotate(-.53);
    for(const [radius,c] of [[6,'#a85b25'],[5,'#efa125'],[3,lemon]]){
      R(g,-11,-radius,22,radius*2,c);
      for(const x of [-12,12])for(const y of [-4,4])spot(g,x,y,radius,c);
    }
    star(g,9,-7,paper);star(g,-10,1,paper);
  }else if(id==='mystery'){
    frame(g,5,9,30,26,ink,'#87679c','#51437c',2);
    R(g,3,6,34,8,ink);R(g,4,7,32,5,'#9567af');R(g,6,11,28,1,lemon);
    R(g,17,8,6,26,lemon);spot(g,20,20,9,'#bb8546');spot(g,20,20,7,gold);paw(g,20,20,1,paper);
    star(g,7,21,lemon);star(g,32,4,lemon);star(g,36,30,red);
  }else if(id==='feast'){
    frame(g,5,14,30,22,'#7e3035','#fe9d60','#c33138',2);
    R(g,3,11,34,6,'#88273a');R(g,3,11,34,4,'#ec5942');R(g,17,11,6,24,lemon);
    for(const x of [11,27]){spot(g,x,8,6,'#eaa330');spot(g,x,8,3,'#ffefad');}
    R(g,16,7,8,6,'#ffd469');star(g,32,21,lemon);paw(g,20,26,1,'#a8372b');
  }else if(id==='cookie'){
    spot(g,20,20,16,'#994433');spot(g,20,18,15,'#dd8848');spot(g,20,17,12,'#f8bc6f');
    paw(g,20,18,1.6,'#a64d38');star(g,29,27,paper);
  }else if(id==='chicken'){
    polygon(g,[[4,28],[12,23],[19,10],[30,4],[35,7],[34,16],[28,25],[12,35],[6,34]],'#934332');
    polygon(g,[[6,28],[14,23],[21,10],[30,5],[34,7],[32,14],[24,25],[11,33],[7,33]],'#f2a65f');
    polygon(g,[[8,28],[16,23],[22,10],[31,6],[31,8],[24,13],[17,25]],paper);
    R(g,17,19,7,2,red);R(g,21,13,6,2,red);
  }else if(id==='fish'){
    fish(g,3,10,1.75,'#844433');fish(g,4,10,1.62,'#e47b43');
    for(let i=0;i<3;i++)R(g,15+4*i,14,2,11,lemon);
  }else{
    for(let i=0;i<12;i++){const x=10+(i*11)%20,y=13+(i*7)%10;spot(g,x,y,4,'#a24b2f');spot(g,x,y-1,3,'#efaa5d');}
    polygon(g,[[3,19],[37,19],[32,33],[8,33]],tide);R(g,3,19,34,3,sea);paw(g,20,27,1,paper);
  }
  g.restore();
}

function sleeve(g,x,y,flip=false){
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);
  polygon(g,[[-57,18],[-48,-6],[-23,-8],[3,-13],[7,3],[-15,14]],ink);
  polygon(g,[[-55,17],[-46,-4],[-22,-6],[2,-11],[6,2],[-16,12]],'#357798');
  for(let i=0;i<3;i++)R(g,-6+2*i,-7,1,11,'#7ed6d9');
  polygon(g,[[1,-9],[7,-12],[12,-18],[16,-17],[14,-11],[25,-13],[27,-10],[24,-8],[28,-6],[26,-3],[24,-3],[23,0],[19,0],[16,3],[7,4]],'#b56044');
  polygon(g,[[2,-8],[8,-11],[13,-17],[15,-16],[12,-10],[25,-12],[26,-10],[21,-7],[26,-6],[25,-4],[21,-4],[22,-2],[18,-1],[15,2],[7,3]],'#ffcea0');
  R(g,15,-10,8,1,'#ffebc5');R(g,18,-7,7,1,'#e09472');R(g,17,-4,6,1,'#e09472');
  g.restore();
}

export function paintHarbor(canvas,id,s,dog,now,action=null){
  const g=canvas.getContext('2d'),scale=canvas.width/192;
  g.save();g.imageSmoothingEnabled=false;g.scale(scale,scale);
  const hour=dateParts(s.minute).hour;
  g.drawImage(quay(hour>=16||hour<8),0,0);
  if(id!=='shu'){
    g.restore();
    // Use a dedicated canvas per page so a late decode cannot overwrite
    // a different visitor or the dog's current expression.
    const w=id==='dan'?135:119;
    return paintSpecialist(g,id,(96-w/2)*scale,7*scale,w*scale,220*scale,'full');
  }
  const elapsed=action?Math.max(0,(now-action.at)/1000):0;
  const motion=action?Math.min(1,elapsed*4,Math.max(0,(3.5-elapsed)*2)):0;
  const hug=action?.id==='hug'?motion:0;
  const coat=action?.id==='brush';
  const fed=action?.id==='give';
  const frame=companionPortrait(dog,now,action?.snapshot);
  const y=hug*(action?.snapshot?-4:-6+Math.sin(elapsed*5)*2);
  g.fillStyle='#603f4275';g.beginPath();g.ellipse(96,102,37,6,0,0,Math.PI*2);g.fill();
  if(frame){
    g.imageSmoothingEnabled=true;g.drawImage(frame,23,-22+y,146,146);g.imageSmoothingEnabled=false;
  }else{
    const t=now/1000;
    const sprite=walkShuSprite({canRoam:false,activeSeconds:motion>.16?3.72:t,gait:0,last:now},0,1);
    g.drawImage(sprite,37,4+y,117,102);
  }
  if(fairActive(s)){
    for(let i=0;i<12;i++){
      const xx=i<6?i*11:136+(i-6)*11,yy=4+Math.floor(Math.sin(i*.8)*2);
      R(g,xx,yy,11,1,ink);
      polygon(g,[[xx+1,yy+1],[xx+10,yy+1],[xx+5,yy+10]],[red,lemon,'#fff2e2'][i%3]);
    }
    spot(g,96,63+y,6,'#91582b');spot(g,96,62+y,5,lemon);paw(g,96,62+y,.75,red);
    for(const [x,y] of [[56,36],[133,21],[156,90],[43,68]])star(g,x,y,lemon);
  }
  if(motion>0){
    if(hug){
      sleeve(g,29+35*hug,112-17*hug+y);
      sleeve(g,163-35*hug,112-17*hug+y,true);
    }else if(fed){
      const x=172-50*motion,yy=102-28*motion;
      sleeve(g,x+18,yy+17,true);
      if(!action.gift){
        const icon=document.createElement('canvas');icon.width=icon.height=40;
        drawPortIcon(icon,action.snack);
        action.gift=icon;
      }
      const gift=action.gift;
      const size=32-14*Math.max(0,Math.min(1,elapsed-1));
      if(elapsed<2.25)g.drawImage(gift,x-size/2,yy-size/2,size,size);
    }else{
      const x=153-48*motion+7*Math.sin(elapsed*6),yy=-8+35*motion+3*Math.cos(elapsed*5);
      g.save();g.translate(x,yy);
      if(coat){
        R(g,-17,-3,33,5,ink);R(g,-16,-2,31,3,'#ef9960');
        for(let a=-16;a<=1;a+=3)R(g,a,1,1,6,lemon);
        for(let i=0;i<6;i++)star(g,10+i*3,14+((elapsed*24+i*7)%32),paper);
      }
      g.rotate(.32);sleeve(g,coat?24:10,coat?3:8,true);g.restore();
    }
    if(action.snapshot){
      for(const [x,y,size,c] of [[50,21,1.85,'#fc667a'],[61,39,1.15,paper],[136,28,2,'#f96069'],[145,48,1.35,paper]]){
        heart(g,x,y+1,size,'#ca574b');
        heart(g,x,y,size,c);
        R(g,x-2*size,y+1,2,1,'#fff8d3');
      }
    }else for(const [i,x] of [36,156,50,142].entries()){
      const age=(elapsed*.72+i*.4)%1;
      g.globalAlpha=motion*Math.sin(age*3.14);
      heart(g,x+3*Math.sin(age*4+i),69-50*age,i%2?1.6:1.18,i%2?'#ff5563':'#ffeddc');
    }
  }
  g.restore();
}

export function printMoment(canvas,s,label){
  const paper=document.createElement('canvas');
  paper.width=1200;paper.height=900;
  const g=paper.getContext('2d'),d=dateParts(s.minute);
  frame(g,0,0,1200,900,'#183649','#183649','#fff4d6',18);
  frame(g,37,35,1126,662,'#183649','#daaf60','#24627a',5);
  g.imageSmoothingEnabled=false;g.drawImage(canvas,43,41,1114,650);
  g.font='bold 54px sans-serif';g.fillStyle='#15394a';g.fillText((fairActive(s)?'店長フェア限定　':'')+label,65,780,915);
  g.font='bold 31px sans-serif';g.fillStyle='#386a75';
  g.fillText(s.aquariumName||'潮音水族館',68,843,574);
  g.fillText(d.year+'年目　'+d.month+'月'+d.day+'日',673,843,299);
  g.save();g.translate(1069,778);g.rotate(-.26);g.strokeStyle=red;g.lineWidth=6;
  for(const r of [66,77]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  paw(g,-4,0,9,red);g.restore();
  const link=document.createElement('a');
  link.href=paper.toDataURL('image/png');
  link.download='潮音水族館_シュウと一緒_'+d.year+'-'+d.month+'-'+d.day+'.png';
  document.body.append(link);link.click();link.remove();
}

// A small custom chart. A held game clock freezes the trip, while the
// water, the beacon, and the boat's roll are purely decorative.
export function paintJourney(canvas,s,now){
  const g=canvas.getContext('2d'),trip=s.harbor.voyage;
  const coast=(trip??s.harbor.log.last).id==='coast';
  const t=now*.001,progress=trip?Math.min(1,Math.max(0,(s.minute/1440-trip.start)/(trip.end-trip.start))):1;
  const course=u=>23+Math.sin(u*7-.3)*7;
  g.save();g.scale(3,3);g.imageSmoothingEnabled=false;
  R(g,0,0,240,44,coast?'#1d7592':'#2f968e');
  for(let i=0;i<115;i++){
    const x=(i*i*51+Math.floor(t*3+i*7))%240,y=i*23%44;
    R(g,x,y,2+i%6,1,i%3?'#5abfba':'#9ed9c4');
  }
  const tree=(x,y)=>{
    R(g,x-1,y,2,4,'#81523e');
    for(let i=0;i<3;i++)polygon(g,[[x-3,y-i*2],[x,y-i*2-5],[x+3,y-i*2]],i===2?'#89b764':'#2c7359');
  };
  for(let x=0;x<240;x+=2){
    const y=course(x/240);
    const bank=(x<40||x>204?Math.max(4,14-Math.abs(120-x)*.06):coast?40:14+Math.sin(x*.18)*3);
    for(const [a,b] of [[0,y-bank-1],[y+bank,46]]){
      if(a>=b)continue;
      R(g,x,a,2,b-a,'#bbeadd');R(g,x,a+1,2,b-a-2,'#fff1bf');
      if(b-a>5)R(g,x,a+3,2,b-a-6,'#70af71');
    }
  }
  for(const [x,y] of [[11,34],[32,39],[17,10],[208,8],[223,12],[232,39]])tree(x,y);
  if(!coast)for(const [x,y] of [[72,38],[101,41],[90,8],[55,12],[134,39],[177,39]])tree(x,y);
  // Red harbour light and wooden jetty.
  R(g,4,23,27,3,'#634834');R(g,5,23,26,1,'#d5915b');
  for(let x=7;x<31;x+=6)R(g,x,24,2,4,'#614039');
  R(g,8,8,9,15,'#155569');R(g,9,8,7,15,paper);R(g,9,12,7,4,red);
  R(g,10,5,5,4,ink);R(g,11,6,3,3,Math.sin(t*4)>.4?'#fff4a1':gold);
  polygon(g,[[8,5],[12,1],[17,5]],red);R(g,8,9,9,1,ink);
  const steps=41;
  for(let i=0;i<=steps;i++){
    const u=i/steps;
    R(g,31+u*181,course(u),2,2,u<=progress?lemon:paper);
  }
  const x=32+progress*178,y=course(progress)+Math.round(Math.sin(t*3));
  R(g,214,14,2,16,ink);polygon(g,[[216,14],[229,17],[216,21]],'#de563d');
  R(g,219,16,2,2,paper);
  // One moving vessel, two distinct destinations.
  polygon(g,[[x-11,y-1],[x+12,y-1],[x+6,y+5],[x-7,y+5]],ink);
  R(g,x-9,y,17,2,red);R(g,x-7,y+2,14,1,paper);R(g,x-6,y-7,10,6,paper);
  R(g,x-4,y-6,3,3,tide);R(g,x,y-6,3,3,tide);
  R(g,x-7,y-8,12,2,'#de6a31');R(g,x-3,y-13,1,5,ink);R(g,x-2,y-13,5,3,lemon);
  R(g,x-13,y+4,11,1,paper);R(g,x+4,y+5,5,1,paper);
  if(progress===1)star(g,x+8,y-9,lemon);
  g.restore();
}
