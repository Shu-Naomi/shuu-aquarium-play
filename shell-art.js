// The two cameras share the elevation, depth and transparent passage of every bay.
// Orthographic faces are pixel-painted once, never sampled from the live map.
import { R, polygon, frame, fish, label, noise, ink, aqua, gleam, pale } from './venue-pixels.js';
import { drawMural } from './porthole.js';
import { floorTexture } from './building-art.js';
import { edgeBounds, isEdgeWall, isPartitionDoor } from './edge-walls.js';

export const shellKinds = ['exit','staffDoor','partitionDoor','careStation','nursery'];
const navy='#193653', lapis='#295575', brass='#cf9754', bronze='#87572f', cream='#fff0bc';
const sea='#168591', light='#99e4d6';
const cache=new Map(), projections=new Map();
const surface=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const cabinet=kind=>kind==='careStation'||kind==='nursery';
const gate=kind=>kind==='entry'||kind==='exit'||isPartitionDoor(kind);
const foreground=rot=>rot===1||rot===2;

// Only the viewer's near return walls are shown in section. Bay decoration
// is indexed in world space so rotating the camera never repaints a window.
export function shellStyle(item, world=item, cut=false, staffRoom=false){
  if(shellKinds.includes(item.type))return item.type;
  if(item.finish)return null;
  if(!item.facade){
    if(cut && staffRoom && foreground(item.rot) && item.type==='wallTile' && item.edge)return 'serviceSill';
    return null;
  }
  if(item.type==='door')return !item.doorStyle||item.doorStyle==='tide'?'entry':null;
  if(item.type!=='wallTile'||!(item.edge||isEdgeWall(item)))return null;
  if(cut&&foreground(item.rot))return 'sill';
  const along=(world.rot%2?world.y:world.x)??0;
  return ['lamp','glass','whale','glass','port','glass'][((along+(world.rot||0)*2)%6+6)%6];
}
export function shellBounds(e) {
  // A shell gate serves its whole tile, but its visible frame stands on the outer edge.
  if(e.facade || isEdgeWall(e))return edgeBounds(e);
  if(e.type==='exit')return e.rot%2?{x:e.x+.45,y:e.y,w:.1,h:1}:{x:e.x,y:e.y+.45,w:1,h:.1};
  return {x:e.x,y:e.y,w:1,h:1};
}
function texture(id,w,h,paint){
  if(!cache.has(id)){
    const c=surface(w,h),g=c.getContext('2d');
    g.imageSmoothingEnabled=false;paint(g,w,h);cache.set(id,c);
  }
  return cache.get(id);
}
function rail(g,y,width=96){
  for(const [i,c] of [navy,cream,brass,brass,bronze,navy].entries())R(g,0,y+i,width,1,c);
  for(let x=5;x<width;x+=17)R(g,x,y+1,3,2,cream);
}
function wave(g,x,y,w,color){
  for(let i=0;i<w;i++){
    const dy=Math.round(3*Math.sin(i*Math.PI/16));
    R(g,x+i,y+dy,1,2,color);
  }
}
function capital(g,x,y,w){
  frame(g,x,y,w,8,navy,cream,brass);
  R(g,x+2,y+3,w-4,2,bronze);R(g,x+2,y+5,w-5,1,gleam);
}
function arch(g,x,y,w,h,r,c){
  // Square shoulder, elliptical crown, clean inner pixel staircase.
  for(let i=0;i<w;i++){
    const u=(i+.5)/w*2-1, v=Math.round(r*(1-Math.sqrt(1-u*u)));
    R(g,x+i,y+v,1,h-v,c);
  }
}
function lamp(g,x,y){
  const grad=g.createRadialGradient(x,y,3,x,y,32);
  grad.addColorStop(0,'#ffe589cc');grad.addColorStop(.55,'#f7ad5169');grad.addColorStop(1,'#ffc57500');
  R(g,x-32,y-32,64,64,grad);
  frame(g,x-3,y-28,7,16,ink,gleam,brass);
  const plate=(pts,c)=>polygon(g,pts.map(([u,v])=>[u+x,v+y]),c);
  plate([[-17,-10],[0,-23],[17,-10],[12,13],[0,21],[-12,13]],ink);
  plate([[-13,-12],[0,-20],[13,-12]],brass);
  plate([[-12,-8],[12,-8],[9,11],[0,16],[-9,11]],'#ea8c38');
  plate([[-9,-7],[8,-7],[6,9],[-6,9]],'#ffdd6d');R(g,x-5,y-6,8,12,'#fffcd2');
  for(const d of [-6,5])R(g,x+d,y-9,2,22,'#956236');
  R(g,x-15,y-12,31,2,gleam);R(g,x-10,y+11,21,2,brass);
  R(g,x-2,y+19,5,4,brass);R(g,x-1,y+20,2,2,cream);
}
function bay(g,kind){
  // Limestone columns, lapis crown, brass waterline and a raised wave dado.
  R(g,0,0,96,192,navy);R(g,0,7,96,12,lapis);wave(g,0,11,96,light);
  rail(g,1);rail(g,18);
  for(let row=0;row<8;row++){
    const y=24+row*15;
    for(let i=-1;i<3;i++){
      const x=37*i+(row%2)*18;
      R(g,x,y,37,15,'#8aa19a');R(g,x+1,y,36,14,(row+i)%2?'#d5cfad':'#c5c6ae');
      R(g,x+2,y+1,34,1,'#e7ddba');R(g,x+7,y+9,6,1,'#aebaa8');
    }
  }
  noise(g,96,144,257,.07);
  arch(g,11,27,74,110,35,navy);arch(g,13,29,70,106,33,brass);
  arch(g,15,30,66,102,31,cream);arch(g,17,32,62,100,29,lapis);
  if(kind==='whale'||kind==='port'){
    // Reuse the hall's stained-glass and porthole tiles inside the new arcade.
    const plate=texture('mural-'+kind,72,112,k=>drawMural(k,kind==='whale'?'reef':'port'));
    arch(g,19,34,58,97,29,navy);
    if(kind==='port'){
      g.drawImage(plate,4,9,64,64,20,55,56,56);
      wave(g,21,118,54,sea);wave(g,21,123,54,light);
    }else{
      g.drawImage(plate,3,7,66,69,19,47,58,77);
      wave(g,21,126,54,light);
    }
  }else if(kind==='lamp'){
    arch(g,20,35,56,95,26,navy);
    for(let x=24;x<=72;x+=8)R(g,x,52,2,77,lapis);
    wave(g,21,112,54,sea);wave(g,21,118,54,light);lamp(g,48,80);
  }else{
    for(const [i,color] of ['#67c6c5','#3aa8b3','#228399','#20678c','#25507a'].entries()){
      arch(g,20,35+12*i,56,94-12*i,26,color);
    }
    // Glints, tiny fish and narrow leaded mullions on the fanlight.
    for(const x of [24,42,59]){
      R(g,x,58,3,66,'#61bbb99c');R(g,x+4,61,1,29,'#cdf1dcca');
    }
    for(const [x,y] of [[29,53],[44,43],[51,79],[66,67],[33,88]]){
      R(g,x-2,y,5,1,cream);R(g,x,y-3,1,6,cream);
    }
    fish(g,25,94,.83,'#a3ddd1');fish(g,50,107,.6,gleam);
    for(const x of [36,57]){R(g,x,38,3,91,navy);R(g,x,42,1,85,brass);}
    R(g,19,63,58,3,navy);R(g,19,63,58,1,brass);
    wave(g,21,121,54,light);
  }
  for(const x of [0,85]){
    R(g,x,24,11,124,lapis);R(g,x+1,31,8,106,'#a6b9aa');
    R(g,x+2,32,3,103,cream);R(g,x+6,34,2,98,'#6f8d91');
    capital(g,x,24,11);capital(g,x,133,11);
  }
  R(g,0,139,96,6,navy);rail(g,143);
  R(g,0,149,96,32,lapis);
  for(let x=0;x<96;x+=24)frame(g,x,149,24,29,navy,sea,'#1f4668',2);
  wave(g,0,160,96,'#58c0bf');wave(g,0,166,96,'#9cdbcc');
  rail(g,179);R(g,0,185,96,5,'#274258');
  for(let x=8;x<96;x+=24)R(g,x,186,12,1,'#47687c');
}
const letters={
  '入':['0110000','0010000','0001000','0001000','0010100','0100010','1000001'],
  '出':['0001000','0101010','0101010','0111110','0001000','1001001','1111111'],
  '口':['1111111','1000001','1000001','1000001','1000001','1000001','1111111']
};
function sign(g,kind){
  const staff=kind==='staffDoor', exit=kind==='exit';
  const paint=staff?'#91452b':exit?'#166249':'#174967';
  frame(g,11,8,74,27,ink,gleam,paint,2);
  if(staff){
    label(g,'STA',36,14,3,cream);
    for(const x of [57,69]){
      R(g,x,14,3,15,cream);R(g,x,14,9,3,cream);R(g,x,20,9,3,cream);
    }
  }else if(kind==='partitionDoor'){
    wave(g,16,17,64,aqua);wave(g,16,23,64,cream);
  }else {
    [exit?'出':'入','口'].forEach((ch,n)=>letters[ch].forEach((row,j)=>{
      for(let i=0;i<7;i++)if(row[i]==='1')R(g,24+n*18+2*i,14+2*j,2,2,cream);
    }));
    const sy=exit?-1:1;
    polygon(g,[[0,8],[8,0],[3,0],[3,-7],[-3,-7],[-3,0],[-8,0]].map(([x,y])=>[68+x,21+sy*y]),cream);
  }
}
function gateFace(g,kind){
  const staff=kind==='staffDoor';
  R(g,0,0,96,192,navy);
  for(const x of [0,85]){
    R(g,x,18,11,174,staff?'#915138':lapis);
    R(g,x+1,42,7,133,staff?'#bf6840':sea);
    R(g,x+2,47,2,125,staff?'#ffc568':light);
    for(const y of [37,71,159,181])capital(g,x,y,11);
    R(g,x+2,55,7,11,brass);R(g,x+3,56,5,8,cream);
  }
  R(g,11,1,74,65,brass);
  arch(g,11,34,74,38,33,navy);arch(g,11,37,74,36,28,staff?'#e9a765':aqua);
  arch(g,11,41,74,33,25,lapis);arch(g,11,43,74,32,22,gleam);
  // Cut the portal all the way to the floor. Its transparent center shares
  // exactly the same hit mask as the painted gate, even from the back.
  for(let x=11;x<85;x++){
    const y=Math.round(64-18*Math.sqrt(1-((x-47.5)/37)**2));
    g.clearRect(x,y,1,192-y);
  }
  rail(g,0);sign(g,kind);
  if(kind==='entry')wave(g,16,38,64,light);
}
function workbench(g,kind,face){
  const nursery=kind==='nursery';
  frame(g,0,0,80,92,ink,steelLight,lapis,2);
  R(g,3,3,74,85,nursery?'#597d91':'#9cb8b1');noise(g,80,92,26,.08);
  if(face==='top'){
    if(nursery){
      frame(g,4,4,72,83,ink,gleam,sea,2);
      frame(g,8,8,64,62,navy,light,'#3e8a9e',2);
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const x=11+i*15,y=11+j*19;
        frame(g,x,y,13,17,navy,aqua,'#356683');
        R(g,x+4,y+6,6,6,brass);R(g,x+5,y+6,4,4,cream);
      }
      R(g,7,74,64,9,navy);for(let i=0;i<5;i++)R(g,12+i*10,76,6,4,i%2?gleam:light);
    }else{
      frame(g,5,6,46,50,steelLight,ink,sea,3);frame(g,9,10,37,40,lapis,light,'#447c88');
      R(g,23,6,8,21,ink);R(g,24,7,5,19,steelLight);R(g,26,8,2,17,cream);
      for(let i=0;i<3;i++){R(g,56,7+16*i,17,15,navy);R(g,58,8+16*i,13,12,[cream,light,'#e09c6b'][i]);}
      frame(g,5,60,70,25,ink,cream,pale,2);fish(g,14,66,1.15,sea);
      for(let i=0;i<12;i++)R(g,10+5*i,77,2,i%3?3:6,lapis);
    }
  }else if(face==='side'||face==='back'){
    frame(g,5,7,70,74,navy,steelLight,'#658493',2);
    for(let i=0;i<6;i++)R(g,12,53+i*4,55,2,navy);
    frame(g,19,13,42,31,navy,brass,lapis,2);
    if(nursery)fish(g,25,20,1.5,aqua);
    else {R(g,35,17,10,23,cream);R(g,27,24,26,9,cream);}
  }else if(nursery){
    frame(g,5,7,70,53,ink,gleam,sea,2);R(g,9,11,62,44,navy);
    for(let i=0;i<3;i++){
      const x=10+21*i;
      R(g,x,12,18,42,'#398da0');R(g,x,14,18,4,light);R(g,x+3,20,2,26,aqua);
      for(let k=0;k<5;k++)R(g,x+4+k%2*5,49-k*6,3+k%2,3,k%2?gleam:cream);
    }
    frame(g,6,64,68,19,navy,steelLight,ink);
    for(let j=0;j<4;j++)R(g,11+j*9,69,5,7,j===1?'#db795b':aqua);
    label(g,'EGG',57,68,2,cream);
  }else{
    frame(g,6,8,68,48,navy,steelLight,pale,2);
    R(g,32,14,16,35,sea);R(g,22,24,36,15,sea);
    for(let i=0;i<2;i++){
      frame(g,6+35*i,59,33,24,ink,cream,'#62898b');
      R(g,14+35*i,64,16,4,bronze);R(g,14+35*i,64,16,2,gleam);
    }
  }
  if(face!=='top'){R(g,1,85,78,5,navy);R(g,1,2,78,3,gleam);}
}
const steelLight='#d5e6d5';

export function staffFloor(rot){
  return texture('staff-floor'+(rot&3),48,48,g=>{
    g.drawImage(floorTexture('floorSlate',rot),0,0);
    R(g,0,0,48,48,'#17375269');
    for(const x of [1,42])for(const y of [1,42]){
      R(g,x,y,5,5,navy);R(g,x+1,y+1,3,3,brass);R(g,x+1,y+1,2,1,cream);
    }
    for(const y of [2,45])R(g,6,y,36,1,'#87aeaf');
  });
}

const boxes=new Map();
export function shellBox(kind,rotation,height){
  const turn=rotation&3,id=kind+turn+'/'+height;
  if(boxes.has(id))return boxes.get(id);
  const work=cabinet(kind), vertical=turn%2===1;
  const cut=kind==='sill'||kind==='serviceSill';
  const d=work?.74:.1, span=work?.9:1, z=cut?.60:height;
  const w=vertical?d:span,h=vertical?span:d;
  const main=texture(kind,work?80:96,work?92:cut?48:192,g=>{
    if(work)workbench(g,kind,'front');
    else if(gate(kind))gateFace(g,kind);
    else if(kind==='serviceSill'){
      R(g,0,0,96,48,navy);rail(g,0);rail(g,38);
      for(let x=1;x<96;x+=24)frame(g,x,9,22,26,ink,'#b9b6a1','#59747c',2);
      R(g,0,8,96,3,bronze);R(g,0,11,96,2,'#f0aa62');
    }else if(kind==='sill')g.drawImage(texture('glass',96,192,c=>bay(c,'glass')),0,144,96,48,0,0,96,48);
    else bay(g,kind);
  });
  const back=work?texture(kind+'-back',80,92,g=>workbench(g,kind,'back')):main;
  const side=work?texture(kind+'-side',80,92,g=>workbench(g,kind,'side')):
    texture('end-'+z,10,Math.round(z*80),(g,w,h)=>{
      R(g,0,0,w,h,navy);R(g,1,1,w-2,h-2,'#366176');R(g,6,6,2,h-9,'#538790');
      for(const y of [0,h-13])rail(g,y,w);
    });
  const top=work?texture(kind+'-top',80,92,g=>workbench(g,kind,'top')):
    texture('cornice',96,10,g=>{
      R(g,0,0,96,10,navy);R(g,0,1,96,8,brass);R(g,0,2,96,6,cream);
      R(g,0,4,96,2,'#85cbb9');R(g,47,1,1,8,'#a8885d');
    });
  const faces=[0,1,2,3].map(i=>[back,side,main,side][(i+4-turn)&3]);
  const x=work?(1-w)/2:0,y=work?(1-h)/2:0;
  const corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const box={corners,faces,top,z,turn,aperture:gate(kind)};
  boxes.set(id,box);return box;
}

// Four real faces rather than mirroring a single sprite. Labels stay readable on
// both sides of the arch; the thin edges remain visible when crossing a threshold.
export function shellProjection(kind,rotation,height){
  const box=shellBox(kind,rotation,height);
  if(projections.has(box))return projections.get(box);
  const {corners,faces,top,z,turn,aperture}=box;
  const left=-Math.ceil(corners[2][1]*36)-1,upper=-Math.ceil(z*31)-1;
  const width=Math.ceil(corners[2][0]*36)-left+1;
  const displayHeight=Math.ceil((corners[2][0]+corners[2][1])*15)-upper+1;
  const image=surface(width*3,displayHeight*3),g=image.getContext('2d');
  g.scale(3,3);g.translate(-left,-upper);g.imageSmoothingEnabled=false;
  const point=([x,y],level)=>[(x-y)*36,(x+y)*15-level*31];
  function plane(src,a,b,c,shade=false){
    g.save();
    g.transform((b[0]-a[0])/src.width,(b[1]-a[1])/src.width,(c[0]-a[0])/src.height,(c[1]-a[1])/src.height,...a);
    g.drawImage(src,0,0);
    if(shade){
      g.globalCompositeOperation='source-atop';
      R(g,0,0,src.width,src.height,'#10234329');
    }
    g.restore();
  }
  if(aperture){
    const t=11/96,a=turn%2?[0,t]:[t,.1], b=turn%2?[.1,t]:[t,0];
    plane(faces[turn%2?0:1],point(a,z*.69),point(b,z*.69),point(a,0));
  }
  for(const i of [1,2]){
    const a=corners[(i+1)&3],b=corners[i];
    plane(faces[i],point(a,z),point(b,z),point(a,0),i===1);
  }
  const corner=i=>point(corners[(i+turn)&3],z);
  plane(top,corner(0),corner(1),corner(3));
  const result={image,left,top:upper,width,height:displayHeight};
  projections.set(box,result);return result;
}
