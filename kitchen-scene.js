import { foodTile, grillIndex, pantryFood, garnishFood } from './kitchen-food.js';
import { availableRecipes, kitchenSpace, kitchenCapacity, sameDish, readyDishes, plateKey, kitchenRequest, KITCHEN_RECIPES, kitchenProgress } from './kitchen.js';
import { drawPlate } from './kitchen-plates.js';
import { drawKitchenIcon } from './kitchen-art.js';

// Rectangles and all pixels share the bitmap's logical coordinates. UI hit targets scale with the drawing.
export const KITCHEN_SIZE = Object.freeze({width:520, height:172});
export const KITCHEN_SPOTS = [
  ['pantry',0,125,432,47,'食材'],['grill',0,0,168,63,'フライパン'],['fryer',286,0,146,63,'フライヤー'],
  ['stove',0,63,168,62,'鍋'],['drink',286,63,146,62,'ドリンク機'],
  ['prep',168,0,118,125,'盛り付け台'],['stock',432,17,88,154,'お届け記録・保管皿']
].map(([id,x,y,w,h,label])=>Object.freeze({id,x,y,w,h,label}));
const spots = Object.fromEntries(KITCHEN_SPOTS.map(s=>[s.id,s]));
const P = {ink:'#202c38', darkest:'#1b2530', navy:'#34465a', blue:'#4b6371', metal:'#70868c', silver:'#9aaead',
  light:'#c5d0bf', white:'#f3efcf', gold:'#e0b269', brass:'#bc8651', copper:'#966444', oak:'#966342',
  wood:'#b78455', honey:'#d4a36b', darkWood:'#66483d', rust:'#69423d', deepTeal:'#30535c', teal:'#44767b',
  jade:'#759a88', cream:'#eee3b8', fire:'#f49748', coral:'#e17353', lime:'#b9d678', ice:'#a5e1db'};
const rect=(g,x,y,w,h,c)=>{if(w<=0||h<=0)return;g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function oval(g,x,y,rx,ry,c) {
  // Pixel scanlines instead of antialiased vectors keep the cookware bright at small scales.
  for(let row=-ry;row<=ry;row++) {
    const half=Math.max(1,Math.round(rx*Math.sqrt(Math.max(0,1-Math.pow(row/(ry+.4),2)))));
    rect(g,x-half,y+row,half*2+1,1,c);
  }
}
function bevel(g,x,y,w,h,fill,lit,shade) {
  rect(g,x,y,w,h,shade);rect(g,x,y,w-1,h-1,lit);rect(g,x+1,y+1,w-2,h-2,fill);
}
function corner(g,x,y,w,h,color) {
  for(const [cx,cy,sign,up] of [[x,y,1,1],[x+w-1,y,-1,1],[x,y+h-1,1,-1],[x+w-1,y+h-1,-1,-1]]) {
    rect(g,cx+(sign===-1?-5:0),cy,6,2,color);rect(g,cx,cy+(up===-1?-5:0),2,6,color);
  }
}
function letters(g,text,x,y,color=P.cream,size=9,align='center') {
  g.font=`bold ${size}px sans-serif`;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y);
}
function sprite(g,id,x,y,phase='stock') {
  g.save();g.translate(Math.round(x)-16,Math.round(y)-12);drawKitchenIcon(g,id,phase);g.restore();
}
function timber(g,x,y,w,h) {
  rect(g,x,y,w,h,P.oak);rect(g,x,y,w,1,P.honey);
  for(let i=0;i<h;i+=5) {
    for(let j=0;j<w;j+=28) {
      const start=(j+i*3)%w, length=Math.min(5+(i+j)%15,w-start);
      rect(g,x+start,y+i+2,length,1,(i+j)%3?P.wood:P.honey);
    }
  }
}
function steel(g,x,y,w,h) {
  bevel(g,x,y,w,h,P.metal,P.light,P.ink);
  rect(g,x+3,y+2,w-6,2,P.silver);rect(g,x+4,y+h-4,w-8,1,P.blue);
  for(let i=0;i<w-8;i+=13)rect(g,x+5+i,y+4,Math.min(9,w-6-i),1,P.silver);
}
function rawIngredient(g,id,x,y) {
  if(pantryFood(g,id,x,y-2,38,26))return;
  // Each ingredient keeps its own wrapping or container on the shelf.
  if(id==='deep-blue-soda') {
    rect(g,x-6,y-7,13,16,P.navy);rect(g,x-5,y-6,11,14,'#548cad');
    rect(g,x-3,y-12,7,6,P.silver);rect(g,x-3,y-13,7,3,P.gold);rect(g,x-3,y-4,2,7,P.ice);
    bevel(g,x-4,y,10,5,P.cream,P.white,P.teal);rect(g,x-1,y+1,4,2,'#5ba1bd');
    oval(g,x+10,y+7,5,2,P.blue);rect(g,x+7,y,7,6,P.ice);rect(g,x+8,y+1,2,4,P.white);
  } else if(id==='fries') {
    bevel(g,x-15,y+1,31,10,P.brass,P.honey,P.darkWood);
    for(let i=0;i<7;i++){const xx=x-12+i*4,yy=y-7+(i*7)%5;
      oval(g,xx,yy+5,4,5,'#a97848');oval(g,xx-1,yy+4,3,4,'#d1a262');rect(g,xx-1,yy+2,2,2,'#e5bf79');rect(g,xx+1,yy+5,1,1,P.oak);}
    for(let i=0;i<4;i++){const xx=x+1+i*3,yy=y-9+i%2;rect(g,xx,yy,3,12,P.gold);rect(g,xx,yy,2,10,P.cream);}
    rect(g,x-15,y+6,31,4,P.wood);rect(g,x-13,y+7,26,1,P.honey);rect(g,x-15,y+4,31,1,P.gold);
  } else if(id==='ramen') {
    bevel(g,x-16,y+3,33,7,P.brass,P.gold,P.darkWood);
    for(let i=0;i<9;i++){const xx=x-13+i*3,yy=y-4+(i%3)*2;
      rect(g,xx,yy,7,2,P.brass);rect(g,xx,yy+1,2,6,P.gold);rect(g,xx+1,yy+5,5,1,P.cream);rect(g,xx+5,yy,2,5,P.gold);rect(g,xx+1,yy-1,4,1,P.cream);}
    rect(g,x-16,y+8,33,2,P.oak);rect(g,x-9,y+7,2,2,P.darkWood);rect(g,x+10,y+7,2,2,P.darkWood);
  } else if(id==='hotdog') {
    oval(g,x,y+7,16,3,P.metal);oval(g,x,y+5,15,3,P.light);
    for(let i=0;i<3;i++) {const yy=y-4+i*4;oval(g,x-2+i,yy,11,3,'#965548');rect(g,x-10+i,yy-2,13,1,'#d98665');
      rect(g,x+8+i,yy-2,3,2,P.rust);rect(g,x-13+i,yy+1,2,2,P.brass);}
  } else if(id==='paw-pancake') {
    rect(g,x+5,y-9,2,15,P.ink);rect(g,x+7,y-10,2,13,P.light);rect(g,x+7,y-12,4,4,P.oak);
    oval(g,x,y,15,5,P.silver);oval(g,x,y-1,13,3,P.cream);
    for(let i=0;i<8;i++){const w=28-i*2;rect(g,x-Math.floor(w/2),y+i,w,1,i%4?P.teal:P.metal);}
    rect(g,x-7,y+7,15,2,P.deepTeal);rect(g,x-9,y+2,5,3,'#8bb1a4');
  } else if(id==='hamburger') {
    bevel(g,x-16,y-2,34,12,P.silver,P.light,P.metal);rect(g,x-13,y-1,28,9,P.cream);
    for(let i=0;i<2;i++){const xx=x-6+i*11,yy=y-i*3;oval(g,xx,yy+1,7,5,'#9b5b50');oval(g,xx,yy-1,7,4,'#c87f6b');
      for(let j=0;j<3;j++){rect(g,xx-4+j*3,yy-2+j%2,2,1,j%2?'#aa6859':'#e1a28a');}}
  } else {sprite(g,id,x,y,'waiting');}
}
function wisp(g,x,y,t,smoke=false) {
  // The plume repeats from the food, travelling upwards through four actual animation cels.
  const col=smoke?'#797278':'#d6e1d4';
  for(let i=0;i<3;i++) {
    const k=(t+i*4)%13, dx=Math.round(Math.sin((k+i)*.76)*2);
    rect(g,x+i*5-5+dx,y-k,2,2,col);if(k>4)rect(g,x+i*5-4+dx,y-k-1,2,1,smoke?'#a49a93':'#f3ebcf');
  }
}
function bubbles(g,x,y,w,t,liquid) {
  const colors = liquid==='oil'?['#edbc61','#fff1aa']:['#b7e5cf','#ecf3d5'];
  for(let i=0;i<6;i++){
    const k=(t+i*3)%8, px=x+(i*11)%w,py=y-((i*7)%6)-Math.floor(k/3);
    if(k<3)rect(g,px,py,1,1,colors[1]);
    else if(k<6){rect(g,px,py,3,1,colors[0]);rect(g,px+1,py-1,1,1,colors[1]);}
    else {rect(g,px,py,1,1,colors[0]);rect(g,px+3,py-1,1,1,colors[1]);}
  }
}
// A single worktop. All drawing and picking use the same logical pixels.
function strip(g,x,y,w,h,colors){
  for(let i=0;i<colors.length;i++){
    const start=Math.floor(i*h/colors.length);
    rect(g,x,y+start,w,Math.floor((i+1)*h/colors.length)-start,colors[i]);
  }
}
function nameplate(g,x,w,label,n){
  bevel(g,x,1,w,15,'#122b47','#f4cb81','#0b182b');
  strip(g,x+2,3,w-4,11,['#426582','#305372','#213f61','#1c3650']);
  for(const u of [x+4,x+w-6]){rect(g,u,7,2,2,P.brass);rect(g,u,7,1,1,P.white);}
  letters(g,label,x+w/2,9,'#ffefc4',10);
  if(n)for(let k=-5;k<=5;k++)rect(g,x+w-Math.abs(k)-1,8+k,4,1,k<0?'#ffe693':'#e6892c');
}
function plate(g,x,y,w){
  const r=Math.round(w/2),h=Math.round(w*.16);
  for(const [d,off,c] of [[3,0,'#392535'],[2,1,'#8a8990'],[0,1,'#fff8e3'],[0,4,'#c2d1d1'],[1,6,'#efe8d2']])
    oval(g,x,y+d,r-off,Math.max(1,h-Math.floor(off/2)),c);
}
// The foreground trays are fixed for each kitchen level, including when idle.
function tray(item,index){
  const count=availableRecipes(item).length;
  const x=2+Math.floor(index*428/count);
  return {x,y:127,w:2+Math.floor((index+1)*428/count)-x,h:44};
}
function pantry(g,d,hits){
  timber(g,0,125,432,47);
  rect(g,0,125,432,2,'#ffcd79');
  const names=['カレー鍋','パティ','ポテト','シロップ','ソーセージ','生麺','生地'];
  availableRecipes(d.item).forEach((r,i)=>{
    const {x,y,w,h}=tray(d.item,i),cx=x+w/2;
    const need=d.orders.filter(o=>o.recipeId===r.id&&!o.kitchen).length;
    const open=need&&!kitchenSpace(d.item,d.orders,r.station);
    bevel(g,x,y,w-1,h,'#905837','#efbd74','#492732');
    bevel(g,x+2,y+2,w-5,31,'#b6a483','#54332f','#f4dca9');
    strip(g,x+4,y+4,w-9,27,['#77513e','#9a6747','#b88456','#c89664','#e1ad71']);
    oval(g,cx,y+24,Math.min(28,Math.floor(w*.38)),5,'#774129');
    if(!pantryFood(g,r.id,cx,y+15,Math.min(w-3,68),39))rawIngredient(g,r.id,cx,y+14);
    bevel(g,x+3,y+31,w-7,12,open?'#ffe4a4':'#513437',open?'#fff4d7':'#ba8959','#35212a');
    letters(g,names[i],cx,y+37,open?'#472931':'#efd7b3',9);
    if(need){
      oval(g,x+w-9,y+8,7,7,'#402936');
      oval(g,x+w-9,y+8,6,6,open?'#097762':'#85502f');
      letters(g,String(need),x+w-9,y+8,P.white,9);
    }
    hits.push({action:'ingredient',value:r.id,x,y,w,h,label:r.ingredient+'・'+r.name+'を調理開始'});
  });
}

// Keep a pan in its own physical spot when another ticket is freed or
// delivered out of order. Older saves can reconstruct slots from active jobs.
function positionJobs(jobs,count,slotByJob){
  const placed=Array(count),pending=[];
  for(const o of jobs){
    const i=slotByJob.get(o.kitchen);
    if(i<count && !placed[i])placed[i]=o;
    else pending.push(o);
  }
  for(const o of pending){
    const i=placed.findIndex(v=>!v);
    slotByJob.set(o.kitchen,i);placed[i]=o;
  }
  return placed;
}
function ring(g,x,y,r,on,t){
  oval(g,x,y+3,r+2,Math.ceil(r*.5)+1,'#0d1420');
  oval(g,x,y,r,Math.ceil(r*.5),'#6c7275');
  oval(g,x,y,r-2,Math.ceil(r*.5)-1,'#171826');
  for(let j=0;j<16;j++){
    const u=x+Math.cos(j*Math.PI/8)*(r-3),v=y+Math.sin(j*Math.PI/8)*r*.44;
    rect(g,u-1,v-1,3,2,on?'#58bfff':'#807775');
    if(on){rect(g,u,v-2-(j+t)%4,2,4,'#168df4');rect(g,u,v-2,1,3,'#8dfbff');}
  }
}
function vessel(g,x,y,w,pot){
  const r=Math.round(w*.4),h=Math.round(w*.145);
  if(pot)for(const sign of [-1,1])bevel(g,x+sign*r-4,y-4,9,6,P.ink,P.silver,P.navy);
  else {
    g.save();g.translate(x+r-4,y);g.rotate(-.48);
    bevel(g,0,-2,Math.ceil(w*.21),5,P.ink,P.silver,'#0b101d');rect(g,2,-1,5,2,P.metal);g.restore();
  }
  const body=pot?['#374a57','#789aa4','#d9e3de','#93aeba','#4a6172','#243a4b']:['#4c3937','#9a6652','#412933','#191724'];
  for(let j=body.length-1;j>=0;j--)oval(g,x,y+j*(pot?2:1),r,h,body[body.length-1-j]);
  oval(g,x,y,r,h,'#dcd6c1');oval(g,x,y,r-1,h-1,'#080e1c');oval(g,x,y+1,r-3,h-2,pot?'#508293':'#282533');
  rect(g,x-r/2,y-h+3,r*.6,1,pot?'#99ced0':'#554954');
  // Vertical specular bands follow the curve of the copper or steel wall.
  for(let j=1;j<2*r-1;j++){
    const sy=Math.round(h*Math.sqrt(1-((j-r)/r)**2));
    const k=j/(2*r);
    if(k<.11||k>.85)rect(g,x-r+j,y+sy+1,1,pot?7:2,'#302938');
    if(k>.18&&k<.32 || k>.68&&k<.73)rect(g,x-r+j,y+sy+1,1,pot?7:2,pot?'#bee2e8':'#dfa06c');
    if(k>.22&&k<.26)rect(g,x-r+j,y+sy+1,1,pot?7:2,P.white);
  }
  for(const sign of [-1,1]){
    rect(g,x+sign*(r-3),y-2,2,2,'#a3afbc');
    rect(g,x+sign*(r-3),y-2,1,1,P.white);
  }
  if(pot){
    rect(g,x-r*.6,y-2,r*.36,1,'#92d4e0');
    rect(g,x+r*.2,y+1,r*.46,1,'#69aabd');
  }else{
    for(let j=0;j<6;j++)rect(g,x-r*.52+j*r*.19,y-h*.35+Math.abs(3-j),2,1,'#675350');
  }
}
function basket(g,x,y,w){
  bevel(g,x-w/2,y-15,w,34,'#433336',P.light,P.ink);
  strip(g,x-w/2+3,y-12,w-6,28,['#8e471e','#bc671b','#dc8d21','#ad5814']);
  for(let j=0;j<w-8;j+=4)rect(g,x-w/2+4+j,y-11,1,27,'#efbb65');
  for(let j=0;j<7;j++)rect(g,x-w/2+3,y-10+j*4,w-6,1,'#865333');
  bevel(g,x-3,y-24,7,13,'#352631',P.light,P.darkest);
  for(let i=0;i<9;i++)rect(g,x-w/2+4+i*7%(w-9),y-8+(i*7)%21,3,1,'#ffce55');
  steel(g,x-w/2,y+15,w,6);
  rect(g,x-w/2+1,y+15,w-2,1,P.white);
  for(const side of [-1,1])rect(g,x+side*(w/2-3),y-12,2,26,'#adb4af');
}
function nozzle(g,x,y,w){
  bevel(g,x-w/2,y-24,w,49,P.blue,P.silver,P.ink);
  rect(g,x-w/2+3,y-17,w-6,39,'#193348');
  strip(g,x-w/2+3,y-23,w-6,10,['#8ee8e2','#2f9fc5','#195c88']);
  for(let j=0;j<w-9;j+=4)rect(g,x-w/2+5+j,y+16,2,5,'#788c96');
  bevel(g,x-6,y-13,12,5,P.silver,P.light,P.metal);rect(g,x-2,y-9,5,4,P.ink);
  for(let j=0;j<3;j++)bevel(g,x-w/2+3,y-22+j*3,4,2,['#f59551','#7effe6','#fff8b8'][j],P.white,P.navy);
  rect(g,x-1,y-9,1,4,P.white);
  glass(g,x,y+7,0,false,0);
}
function vesselFood(g,o,p,x,y,width,t){
  const station=KITCHEN_RECIPES[o.recipeId].station,burn=p.phase==='burnt';
  if(station==='grill'){
    const flipped=o.kitchen.turnedAt!==undefined;
    foodTile(g,'griddle',grillIndex(o.recipeId,p,flipped),x,y,width*.83,width*.53);
    if(!burn && p.progress>.12){
      for(let j=0;j<4;j++){
        const dx=(j-1.5)*width*.108,dy=width*.095+Math.sin(t*.6+j)*1.6;
        oval(g,dx,dy,2,1,'#c8682d');
        rect(g,dx-1,dy-1,2,1,'#ffdf7e');
        if((t+j)%5===0)rect(g,dx,dy-2,1,1,P.white);
      }
    }
    if(!burn)for(let i=0;i<10;i++){
      const a=(t+i*3)%10,dx=(i%2?1:-1)*(width*.27+a*.48);
      if(a<6)rect(g,x+dx,y+6-a*1.4-i%4,1+(a<2),2,a<3?'#ffcc50':'#fff1b2');
    }
  }else{
    const scale=Math.min(width/79,station==='drink'?.55:.95);
    g.save();g.translate(x,y);g.scale(scale,scale);g.translate(-404,-139);
    liveDetail(g,o,p,t);
    g.restore();
  }
  if(station!=='drink'){g.save();g.globalAlpha=.74;wisp(g,x-5,y-10,t,burn);wisp(g,x+9,y-8,t+7,burn);g.restore();}
}
function stationWork(g,id,d,t,hits){
  const zone=spots[id],{x,y,w,h}=zone, jobs=d.orders.filter(o=>o.kitchen?.phase==='heat'&&KITCHEN_RECIPES[o.recipeId].station===id);
  const count=Math.max(d.capacity.stations[id],jobs.length),pot=id==='stove',hot=pot||id==='grill';
  steel(g,x,y,w,h);
  strip(g,x+3,y+3,w-6,h-6,['#152232','#283748','#2e4356','#26374a','#172333']);
  for(const side of [x+4,x+w-9])for(let j=0;j<5;j++){
    rect(g,side,y+7+j*8,5,2,'#101926');rect(g,side+1,y+9+j*8,4,1,'#415066');
  }
  for(let j=0;j<9;j++)rect(g,x+w-43+4*j,y+4,3,2,j<jobs.length*2?'#ffaa40':'#141f30');
  hits.push({action:'station',value:id,label:zone.label,x,y,w,h});
  const placed=positionJobs(jobs,count,d.slotByJob);
  const cw=(w-6)/count,ch=h-4;
  for(let i=0;i<count;i++){
    const o=placed[i],p=o&&d.phaseFor(o),left=x+3+i*cw,top=y+2;
    const cx=left+cw/2,cy=top+22,size=Math.min(cw-3,hot?76:71);
    g.save();g.beginPath();g.rect(left,top,cw,ch);g.clip();
    if(hot){
      for(const sign of [-1,1]){
        const tx=cx+sign*size*.37;
        bevel(g,tx-2,cy-9,4,25,'#1a1b27','#8c8685','#0a0d18');
      }
      ring(g,cx,cy+8,Math.floor(size*.39),!!o,t);vessel(g,cx,cy,size,pot);}
    else{
      g.save();g.translate(cx,cy);g.scale(1,.87);
      if(id==='fryer')basket(g,0,0,size-3);else nozzle(g,0,0,Math.min(size,57));
      g.restore();
    }
    if(p){
      d.anchors.set(o.id,[cx,cy]);
      const flip=d.effect?.orderId===o.id && d.effect.type==='collect' && o.kitchen.phase==='heat';
      const f=flip?(d.now-d.effect.startedAt)/360:1;
      g.save();g.translate(cx,cy);
      if(f<1 && id==='grill'){g.translate(0,-11*Math.sin(Math.PI*f));g.scale(1,Math.max(.12,Math.abs(Math.cos(Math.PI*f))));}
      if(!d.launches?.has(o.id))vesselFood(g,o,p,0,0,size,t);
      g.restore();
      if(f<1 && pot){g.save();g.translate(cx+9*Math.cos(f*7),cy);g.rotate(.55);rect(g,-2,-24,4,25,'#cc8d47');oval(g,0,0,4,2,P.brass);g.restore();}
      hits.push({action:'work',value:id,order:o.id,label:o.name+'・'+p.label,x:left,y:top,w:cw,h:ch});
    }
    const action=p&&['turn','ready'].includes(p.phase), danger=action&&p.remaining<=4, burnt=p?.phase==='burnt';
    const color=burnt?'#8e7c78':danger?'#ff5434':action?'#ffb53d':'#71e3b1';
    if(action || burnt)corner(g,left,top,cw-1,ch-1,danger&&t%4<2?P.white:color);
    const text=!p?(cw<50?'パン':zone.label):burnt?'廃棄':(p.phase==='turn'?(pot?'混ぜ':'返す'):action?(id==='drink'?'止め':'取る'):p.label)+' '+Math.ceil(p.remaining);
    const by=top+ch-13;
    bevel(g,left+1,by,cw-2,14,danger?'#9a251a':action?'#87431c':'#11263b',action?color:'#5b7883',P.ink);
    const label=cw<50?text.replace('焼き中','焼').replace('取る','取').replace('返す','返'):text;
    letters(g,label,cx,by+5.5,action||danger?P.white:p?'#f8eaca':'#bfd2da',cw<58?8:9);
    if(p){
      oval(g,left+9,top+9,7,7,action?color:'#fce9b3');
      letters(g,String(d.orders.indexOf(o)+1),left+9,top+9,P.ink,9);
    }
    if(p)rect(g,left+3,by+10,(cw-6)*(action?p.remaining/(p.phase==='turn'?KITCHEN_RECIPES[o.recipeId].window+Math.floor(KITCHEN_RECIPES[o.recipeId].minutes/2):KITCHEN_RECIPES[o.recipeId].window):p.progress),3,color);
    g.restore();
  }
}
function prepCounter(g,d,t,hits){
  const prep=d.orders.filter(o=>o.kitchen?.phase==='finish');
  const focus=prep.find(o=>o===d.selectedOrder)??prep[0],n=Math.max(d.capacity.prep,prep.length);
  const cx=227,h=82/n;
  timber(g,168,0,118,125);
  bevel(g,171,1,112,83,'#12534f','#f2bf72','#422330');
  for(let i=0;i<n;i++){
    const o=prep[i],y=2+i*h,cy=y+h/2;
    bevel(g,173,y,108,h-1,'#13776c','#51bbb0','#0d3a40');
    for(let j=0;j<h-6;j+=5)rect(g,175,y+3+j,104,1,'#198074');
    if(o){
      plate(g,cx,cy+5,n===1?88:66);
      const transitioning=d.effect?.orderId===o.id && d.now-d.effect.startedAt<330;
      if(!transitioning || (d.effect.type!=='collect' && !(d.effect.type==='plate'&&o.recipeId==='hamburger'))){
        const scale=n===1?2.65:1.57;
        g.save();g.translate(cx,cy-2);g.scale(scale,scale);
        const assembling=transitioning && d.effect.type==='plate';
        preparedFood(g,assembling?{...o,kitchen:{finishStep:0}}:o,0,0);g.restore();
      }
      if(o===focus)corner(g,173,y,108,h-1,P.gold);
      hits.push({action:'select',value:'prep',order:o.id,label:o.name+'を盛り付ける',x:173,y,w:108,h:h-1});
      const index=d.orders.indexOf(o)+1;
      oval(g,185,cy,8,8,o===focus?'#ffc059':'#cce7ce');
      letters(g,String(index),185,cy,P.ink,10);
      garnishFood(g,kitchenRequest(o),266,cy,22,19);
      d.anchors.set(o.id,[cx,cy]);
    }else if(prep.length){
      letters(g,'空き',cx,cy,P.ice,9);
    }
  }
  // The ticket owns the reference image. Only real work goes on the counter.
  if(!prep.length){
    const a=d.selectedOrder,phase=a&&d.phaseFor(a).phase;
    const action=phase==='stock'?'保管皿は右 →':phase==='waiting'?'手前の食材を選ぶ':
      phase==='heating'?'調理中':phase==='turn'?'器具をタップ':
      phase==='ready'?'器具から取り出す':phase==='burnt'?'器具を片付ける':'注文待ち';
    bevel(g,173,2,108,81,'#125852','#63bfab','#133b41');
    corner(g,176,5,101,74,'#84ccaf');
    letters(g,'盛り付け台',cx,16,'#bcead8',10);
    rect(g,186,25,82,1,'#65ab99');
    if(a){
      const title=a.name??KITCHEN_RECIPES[a.recipeId].name;
      letters(g,title,cx,39,P.white,title.length>8?9:10);
    }
    letters(g,action,cx,55,'#ffe49c',10);
  }
  if(focus){
    d.phaseFor(focus).choices.forEach((choice,i)=>{
      const x=171+i*56,y=85;
      bevel(g,x,y,55,39,P.darkWood,P.honey,P.ink);
      plate(g,x+27,y+16,41);garnishFood(g,choice,x+27,y+12,39,29);
      const label=({'バンズにはさむ':'バンズ','ごはんにかける':'ごはん','肉球の型で粉糖':'肉球粉糖','レモン炭酸水':'レモン炭酸','しょうゆスープ':'しょうゆ','カレーソース':'カレー'})[choice]??choice.replace('を振る','');
      letters(g,label,x+27,y+32,P.white,label.length>5?8:9);
      hits.push({action:'plate',value:choice,order:focus.id,x,y,w:55,h:39,label:choice+'・'+focus.name});
    });
  }else{
    bevel(g,171,85,112,39,'#164451',P.honey,P.ink);
    const a=d.selectedOrder;
    if(a){
      const p=d.phaseFor(a);
      if(!a.kitchen){
        pantryFood(g,a.recipeId,198,104,51,37);
        letters(g,'仕上げ',253,94,P.cream,8);
        garnishFood(g,kitchenRequest(a),253,109,37,26);
        hits.push({action:'detail',value:a.recipeId,order:a.id,x:171,y:85,w:55,h:39,label:KITCHEN_RECIPES[a.recipeId].ingredient+'で調理開始'});
      }else{
        letters(g,p.label,cx,97,P.cream,9);
        letters(g,p.remaining?'あと '+p.remaining+'分':p.phase==='stock'?'右の皿をタップ':'器具をタップ',cx,112,P.white,9);
      }
    }else letters(g,'盛り付け台',cx,104,P.cream,10);
  }
}
function passAndStock(g,d,t,hits){
  const stock=readyDishes(d.state.directorShift??{orders:d.orders});
  timber(g,432,17,88,154);
  if(!stock.length){
    // No serving target in normal play. The slip records only completed sales.
    const shift=d.state.directorShift,latest=shift?.lastResult;
    nameplate(g,432,88,'お届け記録',false);
    bevel(g,434,18,84,150,'#143b4a','#c69453','#322533');
    strip(g,437,21,78,36,['#75d5d6','#39b6c7','#2783a0','#1f657e']);
    for(let i=0;i<5;i++){
      const x=443+(i*31+Math.floor(t/(2+i%2)))%66,y=27+i*6+Math.round(Math.sin(t*.27+i));
      rect(g,x-5,y-2,2,5,'#155674');oval(g,x,y,4,2,'#155674');
      rect(g,x-2,y-1,4,1,'#9ad8d3');rect(g,x+2,y,1,1,P.white);
    }
    bevel(g,439,59,74,40,'#0a483e','#5ca186','#102733');
    letters(g,'提供済み',476,70,'#c4edd6',9);
    letters(g,(shift?.served??0)+' 件',476,87,'#fff3ae',14);
    rect(g,439,102,74,62,'#ffe9bd');
    for(let x=440;x<512;x+=6)rect(g,x,162,3,3,'#143b4a');
    letters(g,'直前の伝票',476,113,'#6c4431',9);
    for(let x=444;x<509;x+=5)rect(g,x,120,3,1,'#b8895e');
    if(latest?.mode==='manual'||latest?.mode==='skip'){
      letters(g,latest.name,476,132,P.ink,latest.name.length>=9?7:8);
      letters(g,'¥'+latest.revenue.toLocaleString('ja-JP'),476,149,'#13564b',11);
    }else{
      letters(g,latest?'未提供':'仕上げで',476,133,P.ink,9);
      letters(g,latest?'—':'自動お届け',476,149,'#13564b',10);
    }
    return;
  }
  nameplate(g,432,88,'保管皿',false);
  const n=Math.max(d.capacity.stock,stock.length),h=152/n;
  for(let i=0;i<n;i++){
    const o=stock[i],y=18+i*h,cy=y+h/2;
    bevel(g,434,y,84,h-2,o?'#16634c':'#52352c',o?'#8bffb7':'#d39358','#2b2030');
    strip(g,437,y+3,78,h-9,o?['#52c984','#26936b','#135549']:['#492e30','#6d4334','#955837']);
    rect(g,438,y+3,76,2,o?'#fff7b4':'#c48652');
    if(o){
      const match=d.orders.find(a=>sameDish(a,o));
      const key=plateKey(o);
      const age=d.effect?.type==='plate' && d.effect.orderId===o.id?d.now-d.effect.startedAt:1000;
      const width=Math.min(79,(h-14)/.75);
      if(age<330){
        const u=age/330;
        const start=d.effect.origin?.[1]??74,base=start+(cy-start)*u;
        g.save();g.translate(227+249*u,base-17*Math.sin(Math.PI*u));
        g.scale(1.7,1.7);preparedFood(g,{...o,kitchen:{finishStep:1}},0,0);g.restore();
        garnishFood(g,kitchenRequest(o),227+249*u,base-27*(1-u)-16*Math.sin(Math.PI*u),32,22);
      }else{
        drawPlate(g,o,476,cy-5,width);
        if(o.recipeId!=='deep-blue-soda'){g.save();g.globalAlpha=.58;wisp(g,477,cy-h*.28,t);g.restore();}
        const q=t%18;
        if(q<5){rect(g,489,cy-14,1,6,P.white);rect(g,487,cy-12,5,1,P.white);}
      }
      const held=!match;
      bevel(g,437,y+h-15,78,13,held?'#463349':'#07402d',held?'#d1af9a':'#abffba',P.ink);
      letters(g,held?'注文待ち':'タップで提供',476,y+h-9,P.white,10);
      hits.push({action:'stock',value:key,order:o.id,x:434,y,w:84,h:h-2,label:o.name+'・'+kitchenRequest(o)+(held?' 注文待ち':' 自動提供')});
    }else{
      // A blue aquarium window is visible behind each empty shelf.
      strip(g,437,y+5,78,h-11,['#55bbc8','#3f9cba','#297f9b','#206787','#19486c']);
      for(let j=0;j<4;j++){
        const fx=441+(i*21+j*13+Math.floor(t/3))%65,fy=y+10+j*4;
        oval(g,fx,fy,3,1,'#1a5774');rect(g,fx-4,fy-1,1,3,'#195270');
        rect(g,fx+1,fy-1,1,1,'#b4ebd9');
        rect(g,441+j*20,y+6,13,1,'#86d9d9');
      }
      for(const pos of [439,506]){
        for(let j=0;j<4;j++){
          const height=4+(j*7+i*5)%11;
          rect(g,pos+j*2,y+h-7-height,2,height,j%2?'#397c76':'#39947c');
          rect(g,pos+j*2-1,y+h-7-height,1,3,'#72b294');
        }
      }
      bevel(g,457,cy-7,38,14,'#16485c','#5596a8','#10384b');
      letters(g,'空き',476,cy,'#b7e2e5',9);
    }
  }
}
function cookingAction(g,d){
  const e=d.effect,age=d.now-(e?.startedAt??0),o=d.orders.find(a=>a.id===e?.orderId);
  if(!o||age<0||age>330)return;
  const u=age/330,[x,y]=d.anchors.get(o.id)??[227,42];
  if(e.type==='plate' && o.kitchen?.phase==='finish'){
    if(o.recipeId==='hamburger'){
      // Slide the bun under the hot patty, then settle the patty on top.
      garnishFood(g,e.value,x+31*(1-u),y+6,52,33);
      foodTile(g,'griddle',2,x,y-6-14*Math.sin(u*Math.PI),46,27);
    }else garnishFood(g,e.value,x,y-34*(1-u),54,36);
  }else if(e.type==='collect' && o.kitchen?.phase==='finish'){
    const z=spots[KITCHEN_RECIPES[o.recipeId].station];
    const [sx,sy]=e.origin??[z.x+z.w/2,z.y+32];
    g.save();g.translate(sx+(x-sx)*u,sy+(y-sy)*u-20*Math.sin(Math.PI*u));
    g.scale(1.6,1.6);preparedFood(g,o,0,0);g.restore();
  }
}
export function paintKitchenScene(g,layout){
  const d={...layout,slotByJob:layout.slotByJob??new WeakMap(),anchors:layout.anchors??new Map(),orders:layout.orders??[],capacity:kitchenCapacity(layout.item),
    phaseFor:layout.phaseFor??(o=>kitchenProgress(layout.state,o))};
  g.save();g.imageSmoothingEnabled=false;
  const hits=[],t=Math.floor((d.now??0)/95);
  rect(g,0,0,520,172,'#152338');
  pantry(g,d,hits);
  for(const id of ['grill','fryer','stove','drink'])stationWork(g,id,d,t,hits);
  prepCounter(g,d,t,hits);passAndStock(g,d,t,hits);
  const used=d.orders.filter(o=>o.kitchen?.phase==='heat'&&['stove','grill'].includes(KITCHEN_RECIPES[o.recipeId].station)).length;
  if(!d.orders.some(o=>o.kitchen?.phase==='finish')){
    bevel(g,218,72,60,10,'#194c52','#e8bd75','#142532');
    letters(g,'コンロ '+used+'/'+d.capacity.burners,248,77,P.white,8);
  }
  for(const [id,start] of d.launches??[]){
    const o=d.orders.find(t=>t.id===id),to=d.anchors.get(id);
    if(!to||o?.kitchen?.phase!=='heat')continue;
    const i=availableRecipes(d.item).findIndex(r=>r.id===o.recipeId);
    if(i<0)continue;
    const box=tray(d.item,i),sx=box.x+box.w/2,sy=box.y+16;
    const f=Math.min(1,(d.now-start)/260),u=1-(1-f)**2;
    const x=sx+(to[0]-sx)*u,y=sy+(to[1]-sy)*u-22*Math.sin(Math.PI*f);
    const tile=grillIndex(o.recipeId,{progress:0});
    if(!foodTile(g,'griddle',tile,x,y,52,34))pantryFood(g,o.recipeId,x,y,55,39);
  }
  cookingAction(g,d);
  g.restore();return hits;
}
export const drawKitchenScene=paintKitchenScene;

function preparedFood(g,o,x,y){
  const id=o.recipeId,assembled=o.kitchen?.finishStep>0;
  if(assembled){
    const stage={hamburger:8,hotdog:9,'aquarium-curry':10,ramen:11,'deep-blue-soda':14,'paw-pancake':15};
    if(foodTile(g,'prep',stage[id],x,y,32,24))return;
  }
  if(id==='ramen' && foodTile(g,'prep',13,x,y,32,24))return;
  if(id==='fries'){
    if(!foodTile(g,'griddle',12,x,y,30,24))sprite(g,id,x,y,'ready');
  }else if(KITCHEN_RECIPES[id].station==='grill'){
    if(!foodTile(g,'griddle',grillIndex(id,{phase:'ready'}),x,y,32,24))sprite(g,id,x,y,'ready');
  }else if(id==='deep-blue-soda'){
    glass(g,x,y,1,false,0);
  }else if(!pantryFood(g,id,x,y,32,25))sprite(g,id,x,y,'ready');
}
function glass(g,x,y,ratio,overflow,t){
  // Curved meniscus, light refracted by the base and a moving stream of bubbles.
  g.save();g.translate(x,y);g.scale(.5,.5);
  oval(g,0,17,20,6,'#081b35');oval(g,0,16,17,6,'#6aabc3');
  oval(g,0,16,16,5,'#dcffff');oval(g,0,16,14,4,'#3470be');
  const top=15-Math.round(30*ratio);
  const blue=['#192a8d','#1237ba','#134dde','#046df5','#008dfa','#00aafa','#06caef','#3ae9ff'];
  for(let yy=-16;yy<=15;yy++){
    const w=15+Math.floor((16-yy)/7);
    rect(g,-w,yy,2*w+1,1,'#c2eaf6');
    rect(g,-w+1,yy,2*w-1,1,yy>=top?blue[(15-yy)>>2]:'#49718a');
    rect(g,-w+2,yy,2,1,yy>=top?'#288fee':'#213c57');
    rect(g,-w+5,yy,2,1,yy<4?'#e9ffff':'#60caff');
    rect(g,w-4,yy,2,1,yy<top?'#9ddae5':'#368de6');
  }
  oval(g,0,-16,19,5,'#f6ffff');oval(g,0,-16,17,4,'#76bdcc');
  oval(g,0,-16,15,3,'#213c57');
  if(ratio>0){
    oval(g,0,top,14,3,'#b2ffff');oval(g,0,top,13,2,'#10d5f9');
    rect(g,-10,top,6,1,P.white);
  }
  for(let i=0;i<15;i++){
    const j=(t*2+i*7)%29;
    if(j>=ratio*30-2)continue;
    const bx=-10+(i*13)%21;
    if(i%3===0){oval(g,bx,15-j,2,2,'#95f8ff');oval(g,bx,15-j,1,1,'#078be3');}
    rect(g,bx-1,14-j,1,1,P.white);
  }
  if(overflow){rect(g,12,-16,5,34,'#179cff');oval(g,14,18,15,4,'#20aeff');}
  g.restore();
}
function liveDetail(g,o,p,t){
  const id=o.recipeId,r=KITCHEN_RECIPES[id],x=404,y=139;
  const burnt=p.phase==='burnt',ratio=p.progress;
  if(r.station==='stove'){
    if(id==='aquarium-curry'){
      pantryFood(g,id,x,y,82,70);
      for(let i=0;i<6;i++){
        const k=(t+i*5)%9;
        if(k>3)oval(g,x-20+i*8,y-5+i%3*2,2,1,k>5?'#ffd379':'#d67429');
      }
    }else{
      foodTile(g,'prep',13,x,y,84,67);
      bubbles(g,x-15,y-5,30,t,'soup');bubbles(g,x-12,y,24,t+3,'oil');
    }
    if(burnt)oval(g,x,y-4,25,8,'#51312b');
  }else if(r.station==='fryer'){
    bevel(g,x-37,y-20,75,42,P.metal,P.light,P.darkest);
    rect(g,x-34,y-17,69,35,burnt?'#4a2726':'#d77722');
    for(let i=0;i<15;i++)rect(g,x-33+i*5,y-17,1,35,P.brass);
    if(!burnt && ratio>=.45)foodTile(g,'griddle',12,x,y-1,69,53);
    else for(let j=0;j<10;j++){
      const xx=x+j*6-29,yy=y-13+(j*7)%9;
      g.save();g.translate(xx,yy);g.rotate(Math.sin(j*4)*.25);
      rect(g,0,0,6,23,burnt?'#341e1d':'#db7b1d');
      rect(g,0,0,4,21,burnt?'#543123':'#ffe79a');
      rect(g,0,0,3,3,burnt?'#704026':'#fff6cd');
      rect(g,0,6,1,12,burnt?'#47282b':'#ffca43');g.restore();
    }
    if(!burnt){
      for(let j=0;j<5;j++)bubbles(g,x-30,y+13-j*6,61,t+j*7,'oil');
      for(let j=0;j<40;j++){
        const k=(t*2+j*5)%11,xx=x-31+(j*17)%63,yy=y+17-(j*11)%29-k*.35;
        if(k<5 && j%3===1){
          oval(g,xx,yy,2,2,'#ffbd3a');oval(g,xx,yy,1,1,'#cb6219');
        }
        if(k<8)rect(g,xx-1,yy-1,2,1,'#fffce4');
      }
    }
  }else{
    g.save();g.translate(x,y);g.scale(2,2);
    glass(g,0,0,ratio,burnt,t);
    if(ratio<1){
      rect(g,-1,-16,3,24-Math.round(16*ratio),'#179bff');
      rect(g,0,-16,1,24-Math.round(16*ratio),'#90ffff');
    }
    g.restore();
  }
  if(r.station!=='drink'){
    g.save();g.globalAlpha=.74;
    for(let i=0;i<3;i++)wisp(g,x-14+i*14,y-14,t+i*3,burnt);
    g.restore();
  }
}

// Behind the diners, the display tank and brass lamps span the entire counter.
export function paintDiningWindow(g,now){
  const t=Math.floor(now/135),h=g.canvas.height,floor=h-7;
  strip(g,0,0,520,h,['#154478','#227fa2','#40bacc','#269fba','#148baa','#166e94','#1b5074','#123650']);
  for(let i=0;i<22;i++){
    const x=(i*71+t%6)%520;
    rect(g,x,8+(i*3)%5,8+i%8,1,'#88e1db');
    for(let j=0;j<9;j++)rect(g,x+13-j*2,10+j*2,9,2,'#99ecfa25');
  }
  for(let i=0;i<25;i++){
    const dir=i%3===0?-1:1;
    const x=(i*197+t*(1+i%2))%554-17,y=14+(i*37+i*i*3)%(floor-18)+Math.round(Math.sin(i+t*.28)*1.5);
    g.save();g.translate(dir===1?x:520-x,y);g.scale(dir,1);
    const r=4+i%3,tail=(i+t)%4===0?2:3;
    const shade=i%4?'#114e77':'#176589';
    rect(g,-r-1,-1,3,3,shade);
    for(let k=0;k<tail;k++)rect(g,-r-1-k,-1-k,1,3+2*k,shade);
    rect(g,-2,-3,3,2,shade);oval(g,0,0,r,2,shade);
    rect(g,-2,-2,4,1,'#78cad0');rect(g,r-2,-1,1,1,'#ecf4d0');
    rect(g,-2,1,3,1,'#378baa');g.restore();
  }
  for(let j=0;j<=4;j++){
    const x=j*130;
    for(let i=-7;i<=7;i++){
      const h=4+(i*i+2*j)%11;
      rect(g,x+i*2,floor-h,2,h,i%2?'#1f886f':'#176760');rect(g,x+i*2,floor-h,1,3,'#94c476');
    }
    bevel(g,x-3,0,7,floor+2,'#633e37','#efb555','#291f32');rect(g,x-1,1,1,floor-1,'#a86938');
    for(const dx of [-9,9]){
      const u=x+dx;
      rect(g,u,0,1,8,'#483546');
      oval(g,u,11,7,6,'#ffb46240');oval(g,u,11,4,3,'#ffe784');oval(g,u,11,2,2,'#ffffd1');
      rect(g,u-4,7,9,2,'#813834');rect(g,u-2,6,5,2,'#e39041');
    }
  }
  strip(g,0,0,520,4,['#392736','#aa6634','#f9c674','#864132']);
  strip(g,0,floor,520,7,['#522c32','#fdcf85','#cc7b40','#814231','#291f2b']);
}
