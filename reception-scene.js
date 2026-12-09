// Native-pixel reception hall. All customers and hit regions belong to real orders.
import { R, polygon, frame, fish, label } from './venue-pixels.js';
import { hallWindow, pendantLamp, pottedFern, cashRegister, paperTicket } from './counter-scene.js';
import { drawReceptionGuest, receptionGuestHeight } from './reception-guests.js';

export const RECEPTION_SIZE = Object.freeze({width:480,height:176});

const ink='#253b49', deep='#284c58', teal='#4b7778', brass='#b69a68', gold='#ecd494', cream='#f7ebcd';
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
  R(g,0,0,480,176,'#b8c1b1');
  for(let y=5;y<72;y+=9){
    R(g,0,y+7,480,1,'#b7ad96');R(g,0,y+8,480,1,'#e3d7bc');
    for(let x=(y%2?9:0);x<480;x+=24)R(g,x,y,1,7,'#c8bd9e');
  }
  R(g,0,0,480,4,deep);R(g,0,4,480,2,brass);R(g,0,6,480,1,'#f2dfb8');
  R(g,0,61,480,21,'#77988e');R(g,0,62,480,2,'#a5b8a2');
  for(let x=0;x<480;x+=7){R(g,x,65,1,15,'#61847d');R(g,x+1,65,1,14,'#89a79a');}
  R(g,0,80,480,3,'#55746e');R(g,0,83,480,2,'#d0b897');
}

function terrazzo(g){
  const rows=[85,93,103,116,132,151,176];
  const stones=['#bcc2b4','#b4bcb1','#c0c6b7','#b5c1b5'];
  for(let row=0;row<rows.length-1;row++){
    const y=rows[row],h=rows[row+1]-y,w=24+row*4;
    R(g,0,y,480,h,'#94a69e');
    for(let x=row%2?-w/2:0,i=0;x<480;x+=w,i++){
      R(g,x+1,y+1,w-1,h-1,stones[(row*3+i)%stones.length]);
      R(g,x+2,y+1,w-3,1,'#cbd2c2');
      if((row+i)%3===0){R(g,x+5,y+h-3,4,1,'#afb9ae');R(g,x+w-5,y+4,2,1,'#d0d4c1');}
    }
  }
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
  arch(32,15,88,'#756b57');arch(30,15,87,'#dfca9b');arch(27,18,86,ink);
  arch(24,21,83,'#32616a');R(g,x-19,43,37,23,'#347685');
  R(g,x-18,45,36,2,'#729e9c');R(g,x-13,50,16,1,'#5c9296');
  fish(g,x-11,53,.7,'#75ada9','#4e9192');fish(g,x+7,48,.4,'#99bdb0');
  for(let y=67;y<83;y+=4)R(g,x-21,y,42,1,y%3?'#4b746e':'#83978a');
  for(const side of [-1,1]){
    const sx=x+side*29;
    R(g,sx-3,35,7,49,brass);R(g,sx-2,37,2,45,'#e6cda0');R(g,sx+2,36,1,47,'#a58a62');
    R(g,sx-4,81,8,5,'#c2ad86');R(g,sx-5,85,11,3,'#756e5d');
  }
  R(g,x-17,16,34,9,deep);R(g,x-15,16,30,1,brass);label(g,'GATE',x,18,1,cream);
  R(g,x-25,86,50,2,'#9cae9d');R(g,x-24,88,48,1,'#748d83');
}

function reader(g,lit,t){
  const x=197,y=83;
  R(g,x-4,y+12,15,4,'#82968a');frame(g,x-2,y-9,12,23,ink,'#bdc8af','#809b93',1);
  R(g,x,y-5,7,6,'#34565b');R(g,x+1,y-4,5,2,lit?'#d6ffac':'#8eb8a2');
  R(g,x+1,y+3,6,1,brass);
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
  frame(g,31,139,103,25,'#705944','#dfbd87',teal,2);
  for(let i=0;i<4;i++){fish(g,39+i*22,144+((i*2)%3),.65,i%2?'#b1ceae':'#d7d8ac','#5f8480');R(g,40+i*21,157,8,1,'#85aba0');}
  for(const x of [34,130])for(const y of [142,160])R(g,x,y,1,1,'#f3e1b2');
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
  ど:['0100010','0100001','0010010','0001100','0110000','0100000','0011111'],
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
  frame(g,x,y,key.w,key.h,ink,child?'#f2d2a8':'#b6d8c2',child?'#ab6f52':'#477f79',2);
  R(g,x+3,y+3,key.w-7,2,child?'#d89972':'#71aa98');
  R(g,x+key.w-4,y+5,1,key.h-9,child?'#946247':'#3a696b');
  // Height and shoulder width also distinguish the two keys without colour.
  if(child){
    R(g,cx-3,y+9,6,5,cream);R(g,cx-4,y+8,7,2,gold);R(g,cx+3,y+9,2,1,gold);
    R(g,cx-4,y+15,8,6,cream);R(g,cx-3,y+21,2,3,cream);R(g,cx+1,y+21,2,3,cream);
  }else{
    R(g,cx-2,y+6,5,5,cream);R(g,cx-5,y+12,11,4,cream);R(g,cx-3,y+16,7,4,cream);
    R(g,cx-5,y+16,2,3,cream);R(g,cx+4,y+16,2,3,cream);
    R(g,cx-3,y+20,3,6,cream);R(g,cx+1,y+20,3,6,cream);
  }
  stamp(g,key.kind,cx,y+29,2);
}
function dispenser(g){
  R(g,7,25,144,88,'#8d836a');
  frame(g,6,23,145,89,deep,'#dfcc9a','#91a9a0',2);
  frame(g,11,27,135,16,ink,'#bed0b9','#315e68',1);
  label(g,'TICKETS',77,32,1,cream);
  for(let n=0;n<3;n++){R(g,16+n*4,32,2,2,n===0?'#d9ca8c':'#79aa98');R(g,126+n*4,37,2,1,'#6b9b90');}
  fish(g,121,30,.6,'#9fc5b0','#456f76');
  for(const key of keys)ticketKey(g,key);
  frame(g,16,97,124,11,ink,'#bfc7aa','#829690',1);
  R(g,50,100,54,4,'#203944');R(g,51,104,52,1,'#b5bb9f');
  for(let i=0;i<4;i++)R(g,19+i*3,101,2,3,'#687a76');
  for(const sx of [10,144]){R(g,sx,26,2,1,'#f5e8b7');R(g,sx,108,2,1,'#667974');}
}

function hall(){
  if(background)return background;
  const c=document.createElement('canvas');c.width=RECEPTION_SIZE.width;c.height=RECEPTION_SIZE.height;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  wall(g);terrazzo(g);
  hallWindow(g,13,10,131,51);hallWindow(g,150,13,40,45);
  hallWindow(g,267,12,105,53);hallWindow(g,377,12,99,53);
  archway(g);
  // Inlaid brass posts and a velvet rope behind the queue preserve its contours.
  for(const x of [286,347,408,467]){
    R(g,x-3,100,9,2,'#92a093');R(g,x,82,3,18,'#9f8965');R(g,x,82,1,17,'#d9c390');
    R(g,x-2,79,6,3,'#a08b66');R(g,x-1,78,4,2,'#e7d29d');
    if(x<467){polygon(g,[[x+2,83],[x+32,87],[x+60,83],[x+60,85],[x+32,90],[x+2,85]],'#657b75');}
  }
  pottedFern(g,179,79,.82);pendantLamp(g,154,10);pendantLamp(g,349,9);pendantLamp(g,445,10);
  counter(g);dispenser(g);
  background=c;return c;
}

function livingReef(g,now){
  for(let i=0;i<6;i++){
    const left=i<3?274:383;
    const t=now/(1600+i*170)+1.6*i,wave=Math.sin(t),x=Math.round(left+38+wave*29);
    const y=24+(i%3)*9+Math.round(Math.sin(t*.8)*2);
    g.save();g.translate(x,y);
    if(Math.cos(t)<0){g.translate(12,0);g.scale(-1,1);}
    fish(g,0,0,.6,i%3===0?'#b7bd8d':i%3===1?'#d1ad7e':'#82b1b0','#527d83');g.restore();
    const bubbles=Math.floor(now/(125+i*12)+i*7)%29;
    R(g,left+72+i%2,49-bubbles,1,2,'#a9d0c4');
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
  R(g,x-w/2,y-1,w,3,'#86968b');R(g,x-w/2-3,y,w+6,1,'#899d90');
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
  visitorPose(g,a.visitor,px,py,{mood:'happy',pose:t<.2?'bow':'walk',phase:t<.2?t*5:(t*5)%1,face:'left'});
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
      const glow=stage==='hand'?'#f3db9a':'#bfcab1';
      R(g,x-15,y+2,8,2,glow);R(g,x+8,y+2,8,2,glow);R(g,x-17,y,2,2,glow);R(g,x+16,y,2,2,glow);
    }
    const trouble=layout.animation?.action==='wrong' && layout.animation.visitorId===person.id && now-layout.animation.startedAt<480;
    const moving=move&&now-move.start<235;
    visitorPose(g,person,x,y,{mood:trouble?'confused':o.expiresAt-layout.state.minute<12?'impatient':'normal',
      pose:moving?'walk':'wait',phase:moving?(now-move.start)/235:0,face:'left'});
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
