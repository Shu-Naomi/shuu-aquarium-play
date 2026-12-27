import { SHU_MAP_CELL, shuMapPath, SHU_MAP_DETAIL_CELL, shuMapDetailPath } from './shu-sheets.js';
import { restCue } from './shu-rest.js';
import { mapDogPose } from './walk-shu.js';

// Both densities use the same camera, anchor and pose. Keep the small sheet
// available while the detailed one is loading or unavailable offline.
const mapImages=new WeakMap();
let mapSheet, mapDetail;
function loadMap(path) {
  const image=new Image();
  image.src=new URL(path,import.meta.url).href;
  return image;
}
export function shuSprite(dog, screenRight=1, towardCamera=1, pixelsPerUnit=1) {
  mapSheet??=loadMap(shuMapPath);
  const {direction,index}=mapDogPose(dog,screenRight,towardCamera);
  let sheet=mapSheet, size=SHU_MAP_CELL;
  if (pixelsPerUnit>1.25) {
    mapDetail??=loadMap(shuMapDetailPath);
    if (mapDetail.naturalWidth===8*SHU_MAP_DETAIL_CELL && mapDetail.naturalHeight===28*SHU_MAP_DETAIL_CELL) {
      sheet=mapDetail;
      size=SHU_MAP_DETAIL_CELL;
    }
  }
  if (sheet.naturalWidth!==8*size || sheet.naturalHeight!==28*size)
    return loadingSprite(dog,screenRight,towardCamera);
  let frame=mapImages.get(dog);
  if (!frame || frame.image.width!==size) {
    const image=document.createElement('canvas');
    image.width=image.height=size;
    frame={image,cel:-1};
    mapImages.set(dog,frame);
  }
  const cel=index*8+direction;
  if (frame.cel!==cel) {
    const ctx=frame.image.getContext('2d');
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(sheet,direction*size,index*size,size,size,0,0,size,size);
    frame.cel=cel;
  }
  return frame.image;
}

// Hand-inked fallbacks while a sheet is loading or unavailable offline.
// Each frame is painted on an integer pixel grid. The cream cheeks, eyebrows,
// chest, inside legs and underside of the curled tail are the Shiba's urajiro.
const palette = {
  line:'#57382e', dark:'#8d4a31', rust:'#b8663c', red:'#d98446', gold:'#eba45e',
  light:'#f6c384', shade:'#c4a181', cream:'#eed6ac', white:'#fff0d0',
  ear:'#ae6959', earLight:'#d99179', eye:'#352b2c', gleam:'#fff7df',
  blueDark:'#254768', blue:'#327bbb', blueLight:'#75c6ec', tag:'#edbd5c',
  outline:'#4a3433', umber:'#805039', copper:'#ad613c', coat:'#d58043',
  sun:'#e69a52', tip:'#f5b873', ruffShadow:'#ba9681', ruff:'#edd1ac',
  ivory:'#fff0ce', pearl:'#fff8e1', rose:'#c7826e', pink:'#f1ae91',
  ink:'#272a31', iris:'#543c35', shine:'#bbc9c7',
  navy:'#153754', denim:'#2466a2', sky:'#61b6d8', brass:'#cf9241',
  goldTag:'#ffe39a', contact:'#17334755', penumbra:'#17334729'
};
const cache = new Map();

// Horizontal spans preserve a crisp contour even on diagonal colour boundaries.
function polygon(g, colour, points) {
  const ys = points.map(p=>p[1]);
  g.fillStyle = palette[colour];
  for(let y=Math.min(...ys); y<Math.max(...ys); y++){
    const crosses=[];
    for(let i=0, j=points.length-1; i<points.length; j=i++){
      const [x1,y1]=points[j], [x2,y2]=points[i], sample=y+.5;
      if((y1<=sample && sample<y2) || (y2<=sample && sample<y1))
        crosses.push(x1+(sample-y1)*(x2-x1)/(y2-y1));
    }
    crosses.sort((a,b)=>a-b);
    for(let i=0;i+1<crosses.length;i+=2){
      const first=Math.ceil(crosses[i]-.5), last=Math.ceil(crosses[i+1]-.5);
      g.fillRect(first,y,last-first,1);
    }
  }
}
function pixel(g,c,x,y,w=1,h=1){g.fillStyle=palette[c];g.fillRect(x,y,w,h);}
function part(g,x,y,draw){g.save();g.translate(x,y);draw();g.restore();}

function ear(g,x,y,near,back) {
  part(g,x,y,()=>{
    polygon(g,'line',[[0,12],[1,3],[2,0],[5,1],[11,9],[11,13]]);
    polygon(g,near?'red':'rust',[[1,11],[2,4],[3,2],[5,3],[10,10],[8,13]]);
    if(!back){
      polygon(g,'ear',[[3,5],[4,4],[8,10],[3,11]]);
      pixel(g,'earLight',4,7,2,3);
    }
    pixel(g,'gold',3,2,1,2);
  });
}

function eye(g,x,y,far,blink) {
  if(blink){
    pixel(g,'eye',x,y+1,far?3:4,1);
    pixel(g,'dark',x+(far?2:3),y,1,1);
  }else{
    pixel(g,'dark',x-1,y,far?3:5,1);
    pixel(g,'eye',x,y,far?3:4,4);
    pixel(g,'eye',x+1,y+4,far?1:2);
    pixel(g,'gleam',x+1,y,1,1);
  }
}

function face(g,x,y,direction,blink) {
  const back=direction==='back' || direction==='away', profile=direction==='side';
  const straight=direction==='front'||direction==='back';
  part(g,x,y,()=>{
    // The far ear opens out to the other side of the forehead.
    g.save();g.translate(profile?27:28,1);g.scale(-1,1);
    ear(g,0,0,false,back);
    g.restore();
    ear(g,3,0,true,back);
    polygon(g,'line',[[2,11],[4,8],[10,6],[17,6],[22,7],[26,11],[27,15],[29,19],
      [28,22],[26,23],[24,26],[19,28],[12,28],[7,26],[4,24],[1,23],[2,21],[0,19],[1,17],[1,13]]);
    polygon(g,'rust',[[3,11],[6,8],[12,7],[20,7],[24,10],[26,15],[27,19],[26,22],
      [23,25],[18,27],[12,27],[7,25],[3,22],[4,20],[1,19],[3,17]]);
    polygon(g,'red',[[3,12],[6,9],[13,7],[20,8],[24,10],[25,13],[27,18],[24,22],
      [20,25],[13,25],[7,23],[4,21],[5,18],[2,18]]);
    polygon(g,'gold',[[5,12],[9,9],[16,8],[20,9],[22,11],[18,10],[12,10],[8,12],[5,14]]);
    if(back){
      polygon(g,'gold',[[7,13],[13,10],[20,11],[23,14],[26,17],[23,16],[22,18],[19,16],[14,16],[10,17],[11,15],[6,17]]);
      polygon(g,'rust',[[5,19],[10,20],[14,20],[16,18],[16,20],[21,19],[24,18],[24,21],[21,24],[16,26],[10,24],[7,23]]);
      if(direction==='away') {
        polygon(g,'shade',[[24,18],[27,17],[29,19],[28,22],[24,25],[20,25],[23,22]]);
        polygon(g,'cream',[[25,19],[27,18],[28,20],[26,22],[24,23]]);
      }
      return;
    }
    const shift=straight?0:2;
    // Cream forms a single soft mask; its raised outer corners mark the cheeks.
    polygon(g,'shade',[[3,17],[6,18],[10,20],[15,18],[20,18],[25,16],[27,17],[28,20],
      [26,22],[24,24],[19,27],[13,27],[8,25],[5,23],[3,22],[4,21]]);
    polygon(g,'cream',[[3,18],[7,19],[11,21],[16,18],[21,18],[24,17],[27,17],[28,20],[25,22],
      [24,24],[19,26],[13,26],[8,24],[5,22],[7,22],[4,20]]);
    if(profile) {
      polygon(g,'line',[[21,18],[27,17],[31,18],[32,20],[30,23],[24,24],[19,23]]);
      polygon(g,'white',[[21,18],[26,18],[30,19],[31,20],[29,22],[25,23],[20,22]]);
      polygon(g,'white',[[4,18],[9,20],[13,21],[17,19],[17,22],[12,24],[8,23],[5,21]]);
      polygon(g,'cream',[[16,13],[18,11],[21,12],[21,14],[18,14]]);
      eye(g,18,16,false,blink);
      pixel(g,'eye',28,18,4,2);pixel(g,'eye',29,20,2);
      pixel(g,'line',24,22,4);
    }else{
      polygon(g,'white',[[4,18],[8,20],[12,21],[15+shift,18],[19+shift,17],[21+shift,19],
        [25,19],[27,18],[27,20],[25,22],[21,22],[19,24],[15,25],[11,24],[8,23],[6,21]]);
      polygon(g,'cream',[[6+shift,14],[8+shift,12],[10+shift,12],[12+shift,14],[9+shift,15]]);
      polygon(g,'cream',[[19+shift,13],[20+shift,12],[23+shift,13],[23+shift,15],[20+shift,14]]);
      eye(g,7+shift,17,false,blink);
      eye(g,20+shift,16,!straight,blink);
      const noseX=straight?13:17;
      polygon(g,'eye',[[noseX,20],[noseX+1,19],[noseX+6,19],[noseX+6,21],[noseX+4,23],[noseX+2,22]]);
      pixel(g,'shade',noseX+2,19,2);
      pixel(g,'dark',noseX+2,23);pixel(g,'dark',noseX+4,23);
    }
  });
}

function curl(g,x,y,wag,back) {
  part(g,x+wag,y,()=>{
    polygon(g,'line',[[2,14],[1,12],[0,8],[1,5],[3,2],[6,0],[10,0],[13,2],[15,5],[15,8],
      [13,10],[10,11],[8,10],[9,12],[10,14],[8,17],[5,17],[5,15],[3,16]]);
    polygon(g,'rust',[[3,13],[1,9],[2,5],[5,2],[9,1],[12,3],[14,5],[14,8],[12,10],
      [9,10],[7,9],[7,12],[9,14],[7,16],[5,14]]);
    polygon(g,'gold',[[2,9],[3,5],[5,3],[9,2],[12,4],[13,7],[11,9],[8,9],[6,7],[6,10],[7,12],[5,13],[3,11]]);
    polygon(g,back?'light':'cream',[[3,7],[4,4],[7,2],[10,2],[12,4],[13,6],[12,8],[10,9],
      [7,8],[7,6],[9,5],[10,6],[10,7],[11,6],[10,4],[7,4],[5,5]]);
    pixel(g,'white',7,3,3);pixel(g,'rust',8,6,2,2);
  });
}

function paw(g,x,y,far,stride,lift) {
  part(g,x,y,()=>{
    const end=stride;
    polygon(g,'line',[[0,0],[6,0],[6,3],[end+5,7-lift],[end+6,8-lift],[end+5,10-lift],
      [end,10-lift],[end-1,8-lift],[end+1,5-lift],[0,3]]);
    polygon(g,far?'dark':'rust',[[1,0],[5,0],[5,3],[end+4,6-lift],[end+1,7-lift],[end+2,4-lift],[1,3]]);
    polygon(g,far?'shade':'cream',[[end+1,6-lift],[end+4,5-lift],[end+4,7-lift],[end+5,8-lift],[end+5,9-lift],[end,9-lift]]);
    if(!far)pixel(g,'white',end+1,8-lift,3);
  });
}

function body(g,x,y,sit,back) {
  part(g,x,y,()=>{
    const low=sit?17:13;
    polygon(g,'line',[[0,7],[2,3],[6,1],[12,0],[18,1],[21,3],[23,7],[22,low-1],[20,low+1],
      [16,low+1],[13,low],[9,low+1],[4,low],[1,low-2]]);
    polygon(g,'rust',[[1,7],[3,4],[8,2],[15,1],[19,2],[21,5],[22,8],[21,low-1],[17,low],
      [12,low-1],[9,low],[5,low-1],[2,low-2]]);
    polygon(g,'red',[[2,8],[3,5],[8,2],[15,2],[20,3],[21,7],[19,10],[14,10],[11,12],[7,12],[4,11]]);
    polygon(g,'gold',[[4,5],[7,3],[12,2],[16,3],[17,4],[11,4],[8,5],[5,7]]);
    if(!back){
      polygon(g,'cream',[[16,7],[21,6],[22,7],[21,low-1],[17,low],[15,low-1],[14,low],[12,low-2],[13,9]]);
      polygon(g,'white',[[17,8],[21,7],[20,11],[18,12],[16,11],[15,12],[15,10]]);
    }
  });
}

const reach=[0,1,2,2,0,-1,-2,-2];
const lift=[0,0,0,0,0,1,2,1];

export function shuFrame(dog, screenRight, towardCamera) {
  // Eight directions, with mirrored left-facing views and separate side and rear artwork.
  const sideways=Math.abs(screenRight), depth=Math.abs(towardCamera);
  const direction=sideways < depth*.414 ? (towardCamera<0?'back':'front') :
    depth < sideways*.414 ? 'side' : towardCamera<0?'away':'near';
  const walking=dog.canRoam && dog.rest<=0 && !!dog.moving;
  const phase=walking ? Math.floor(dog.gait*13)%8 : 0;
  const clock=dog.activeSeconds ?? dog.last*.001;
  const blink=!walking && clock%3.8>3.60;
  const wag=walking ? (phase<4?0:1) : clock%4.5<1.8 ? Math.round(Math.sin(clock*9)) : 0;
  return {direction, flip:screenRight<0 && direction!=='front' && direction!=='back', walking, phase, blink, wag};
}

function loadingSprite(dog, screenRight, towardCamera) {
  const {direction,flip,walking,phase,blink,wag}=shuFrame(dog,screenRight,towardCamera);
  const id=[direction,flip,walking,phase,blink,wag].join('/');
  if(cache.has(id))return cache.get(id);
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=44;
  const g=canvas.getContext('2d');
  if(flip){g.translate(48,0);g.scale(-1,1);}
  const back=direction==='back'||direction==='away', side=direction==='side';
  const straight=direction==='front'||direction==='back';
  const bob=walking && (phase===2||phase===6) ? -1 : 0;
  const bx=straight?12:walking?6:8, by=(walking?22:24)+bob;
  const farX=straight?bx+4:bx+6;
  function foot(x,y,far,offset) {
    const p=(phase+offset)%8;
    paw(g,x,y,far,walking?reach[p]:0,walking?lift[p]:0);
  }
  if(walking){
    foot(farX,29,true,0);foot(bx+17,29,true,4);
  }
  if(!back)curl(g,bx-(straight?6:4),walking?15:20,wag,false);
  body(g,bx,by,!walking,back);
  if(!back){
    const bibX=straight?bx+4:bx+11;
    polygon(g,'cream',[[bibX,27],[bibX+12,27],[bibX+15,29],[bibX+13,33],
      [bibX+10,35],[bibX+8,34],[bibX+6,36],[bibX+3,34],[bibX+2,32]]);
    polygon(g,'white',[[bibX+1,28],[bibX+13,28],[bibX+12,31],[bibX+8,33],
      [bibX+6,33],[bibX+5,34],[bibX+2,32]]);
  }
  if(walking){
    foot(bx+2,32,false,4);foot(straight?bx+15:bx+16,32,false,0);
  }else{
    // Tucked hind leg and two slim front legs give the sitting pose its silhouette.
    const thighX=straight?bx:bx-1;
    polygon(g,'dark',[[thighX,32],[thighX+4,29],[thighX+9,31],[thighX+11,37],[thighX+9,40],[thighX+2,40],[thighX,38]]);
    polygon(g,'red',[[thighX+1,33],[thighX+4,31],[thighX+8,32],[thighX+9,36],[thighX+6,38],[thighX+2,38]]);
    if(straight||back)paw(g,bx+5,32,true,0,1);
    paw(g,bx+15,32,false,0,0);
    if(!straight&&!back)paw(g,bx+19,31,true,0,0);
  }
  const hx=straight?9:side?16:14,hy=(walking?2:1)+bob;
  // A broad cobalt collar and its brass tag stay readable in the small map view.
  const cx=hx+7,cy=hy+25;
  polygon(g,'blueDark',[[cx-2,cy-1],[cx+13,cy-2],[cx+16,cy-1],[cx+15,cy+3],[cx+8,cy+6],[cx,cy+5],[cx-3,cy+2]]);
  polygon(g,'blue',[[cx-2,cy],[cx+14,cy-1],[cx+14,cy+2],[cx+8,cy+5],[cx+1,cy+4],[cx-2,cy+2]]);
  pixel(g,'blueLight',cx+2,cy+3,7);pixel(g,'blueLight',cx+10,cy+2,3);
  if(!back){pixel(g,'dark',cx+9,cy+4,3,3);pixel(g,'tag',cx+9,cy+4,2,2);}
  face(g,hx,hy,direction,blink);
  if(back)curl(g,straight?9:5,walking?17:20,wag,true);
  cache.set(id,canvas);
  return canvas;
}

// The walkthrough uses a larger drawing grid so the face stays legible right up
// to the camera. The map keeps its compact sprite at its native resolution.

function closeEar(g, x, y, wide, reverse, behind) {
  g.save();
  g.translate(x,y);
  if(reverse) g.scale(-1,1);
  const w=wide?14:10;
  polygon(g,'outline',[[0,19],[0,9],[2,2],[4,0],[6,1],[w,12],[w+1,18]]);
  polygon(g,'copper',[[2,17],[1,11],[3,4],[5,2],[w-1,12],[w,16]]);
  polygon(g,'sun',[[2,11],[3,4],[5,2],[7,5],[5,5],[4,9],[4,14],[2,16]]);
  if(!behind) {
    polygon(g,'rose',[[4,15],[3,10],[5,5],[7,7],[w-2,13],[w-1,16]]);
    polygon(g,'pink',[[4,12],[5,7],[7,9],[w-3,14],[8,13],[7,15],[6,12]]);
    pixel(g,'ivory',4,7,1,4); pixel(g,'tip',6,6,2);
  } else {
    polygon(g,'coat',[[4,7],[5,4],[w-2,11],[w,15],[6,13],[8,14],[4,13]]);
  }
  g.restore();
}

function closeEye(g, x, y, far, blinking) {
  const w=far?7:8;
  if(blinking) {
    polygon(g,'ink',[[x-1,y+4],[x+1,y+3],[x+w-2,y+2],[x+w,y+3],[x+w-2,y+4],[x+1,y+5]]);
    return;
  }
  polygon(g,'umber',[[x-1,y+4],[x,y+1],[x+3,y-1],[x+w-2,y-1],[x+w,y+2],[x+w,y+5],[x+w-2,y+8],[x+2,y+8],[x,y+6]]);
  polygon(g,'ink',[[x,y+3],[x+2,y+1],[x+w-2,y],[x+w-1,y+2],[x+w,y+4],[x+w-2,y+7],[x+2,y+7],[x,y+5]]);
  pixel(g,'iris',x+2,y+6,w-4); pixel(g,'pearl',x+2,y+1,2,2);
  pixel(g,'shine',x+4,y+2);
}

function closeBrow(g,x,y,far) {
  const w=far?5:7;
  polygon(g,'tip',[[x,y+3],[x+1,y+1],[x+3,y],[x+w-2,y],[x+w,y+2],[x+w,y+4],[x+2,y+5]]);
  polygon(g,'ivory',[[x+1,y+2],[x+3,y+1],[x+w-2,y+1],[x+w-1,y+3],[x+2,y+4]]);
}

function closeHead(g, direction, blink) {
  const profile=direction==='side', straight=direction==='front'||direction==='back';
  const behind=direction==='back'||direction==='away';
  closeEar(g,straight?40:profile?35:39,0,!profile,true,behind);
  closeEar(g,straight?3:profile?9:4,2,true,false,behind);
  const outline=[[1,25],[3,19],[6,15],[11,12],[18,10],[25,10],[32,12],[38,15],[41,20],
    [42,25],[44,29],[44,33],[42,37],[38,40],[32,43],[25,45],[16,45],[9,42],[5,39],
    [2,35],[0,34],[1,32],[0,30]];
  polygon(g,'outline',outline);
  polygon(g,'copper',[[2,25],[4,20],[8,15],[15,12],[21,11],[28,12],[34,14],[39,18],
    [41,24],[43,30],[43,33],[40,37],[36,40],[29,43],[19,44],[11,42],[6,38],[3,34],[2,30]]);
  polygon(g,'coat',[[3,25],[6,18],[12,14],[20,12],[27,12],[34,15],[39,19],[41,24],
    [40,29],[42,32],[37,37],[29,40],[18,42],[10,39],[6,34],[4,32],[5,30],[2,31]]);
  polygon(g,'sun',[[5,23],[8,18],[13,15],[21,12],[27,13],[31,15],[28,15],[24,14],
    [18,15],[15,17],[11,18],[10,20],[7,21]]);
  pixel(g,'tip',19,14,3); pixel(g,'sun',27,16,2); pixel(g,'sun',8,23,2);
  if(behind) {
    if(direction==='away') {
      polygon(g,'ruffShadow',[[39,27],[42,26],[44,30],[42,35],[40,37],[35,40],[31,41],[34,37]]);
      polygon(g,'ruff',[[41,28],[43,29],[42,33],[39,36],[37,36],[38,34],[36,35]]);
    }
    polygon(g,'copper',[[5,31],[10,33],[14,34],[18,33],[17,35],[22,35],[27,33],[26,35],
      [34,32],[32,36],[27,39],[22,41],[15,41],[10,39],[8,36],[6,36]]);
    pixel(g,'sun',12,29,3); pixel(g,'coat',21,37,3); pixel(g,'tip',10,22,2);
    return;
  }
  const cheek=[[2,30],[5,28],[8,28],[13,31],[17,32],[22,31],[26,27],[31,26],[35,28],
    [39,27],[42,25],[43,28],[43,33],[40,36],[34,40],[27,43],[19,44],[12,41],[8,39],[4,34]];
  polygon(g,'ruffShadow',cheek);
  polygon(g,'ruff',[[3,30],[7,29],[14,33],[19,33],[23,31],[27,28],[33,27],[36,29],[38,29],
    [42,26],[43,30],[41,35],[37,38],[30,41],[23,43],[16,42],[10,39],[6,36],[7,36],[4,33]]);
  polygon(g,'ivory',[[4,30],[8,29],[13,32],[17,34],[22,32],[26,29],[31,27],[35,28],[38,30],
    [42,27],[43,31],[40,35],[37,37],[34,38],[35,36],[31,38],[26,40],[20,41],[14,39],[10,36],[8,35]]);
  if(profile) {
    polygon(g,'outline',[[28,29],[37,26],[42,25],[47,26],[48,28],[47,32],[44,35],[37,37],[31,36]]);
    polygon(g,'ivory',[[29,30],[36,28],[42,26],[46,27],[47,29],[45,32],[41,35],[36,36],[32,35]]);
    closeBrow(g,29,17,true); closeEye(g,29,24,true,blink);
    polygon(g,'ink',[[41,26],[46,26],[48,27],[48,29],[45,32],[43,31],[41,28]]);
    pixel(g,'shine',43,26,3); pixel(g,'umber',37,34,5); pixel(g,'umber',35,33,2);
  } else {
    const near=direction==='near', nose=near?33:22, ny=near?31:32;
    closeBrow(g,near?17:8,near?17:18,false);
    closeBrow(g,near?35:29,near?16:18,near);
    closeEye(g,near?16:7,near?25:26,false,blink);
    closeEye(g,near?35:29,near?23:26,near,blink);
    polygon(g,'pearl',[[nose-6,ny+1],[nose-3,ny-2],[nose+2,ny-2],[nose+5,ny],[nose+6,ny+2],
      [nose+5,ny+5],[nose+2,ny+6],[nose,ny+5],[nose-3,ny+7],[nose-6,ny+6],[nose-7,ny+4]]);
    polygon(g,'ink',[[nose-4,ny],[nose-2,ny-1],[nose+3,ny-1],[nose+4,ny],[nose+3,ny+2],[nose,ny+5],[nose-3,ny+3]]);
    pixel(g,'shine',nose-2,ny-1,3); pixel(g,'umber',nose,ny+4,1,2);
    pixel(g,'umber',nose-3,ny+6,3); pixel(g,'umber',nose-5,ny+5,2);
    pixel(g,'umber',nose+1,ny+5,3); pixel(g,'umber',nose+4,ny+4);
  }
  pixel(g,'ruff',9,34,2); pixel(g,'ruff',11,36,2); pixel(g,'tip',12,21,2);
  pixel(g,'sun',10,23,2); pixel(g,'sun',8,25); pixel(g,'tip',21,15,2);
  pixel(g,'ruff',15,37,2); pixel(g,'ruff',16,38);
}

function closeTail(g, x, y, wag) {
  part(g,x+wag,y,()=>{
    polygon(g,'outline',[[2,26],[0,22],[0,15],[2,9],[6,4],[12,1],[19,1],[24,4],[27,9],
      [28,14],[26,19],[22,22],[17,22],[14,20],[15,24],[17,27],[14,30],[9,31],[5,29]]);
    polygon(g,'copper',[[3,25],[1,20],[2,13],[5,7],[10,3],[17,2],[22,4],[25,8],[27,13],
      [26,17],[23,20],[18,21],[14,19],[12,16],[12,21],[15,26],[13,29],[8,29]]);
    polygon(g,'ruffShadow',[[2,22],[2,15],[5,9],[9,5],[15,3],[21,4],[25,8],[26,13],
      [24,17],[21,19],[17,18],[16,15],[18,13],[16,12],[13,14],[11,17],[10,23],[8,27],[5,27]]);
    polygon(g,'ruff',[[2,20],[3,14],[6,8],[11,5],[16,3],[21,5],[24,8],[25,12],[24,16],[21,18],
      [18,17],[17,15],[19,15],[20,12],[17,10],[14,10],[11,12],[8,16],[7,22],[6,25],[3,23]]);
    polygon(g,'ivory',[[3,17],[5,11],[9,7],[13,5],[18,4],[21,6],[23,8],[24,12],[22,15],
      [20,16],[21,13],[20,10],[17,8],[13,8],[10,10],[7,12],[7,14],[5,15],[4,19]]);
    pixel(g,'pearl',11,6,4);pixel(g,'tip',12,11,3);pixel(g,'coat',16,18,2);
  });
}

function closeLeg(g,x,base,far,fore,stride,lift) {
  const knee=fore?0:-3, end=base-56-lift;
  part(g,x,56,()=>{
    polygon(g,'outline',[[0,-2],[9,-2],[10,2],[7+knee,7],[stride+6,end-6],[stride+9,end-4],
      [stride+10,end-2],[stride+8,end],[stride+1,end],[stride-1,end-2],[stride-1,end-5],[knee,7],[-1,3]]);
    polygon(g,far?'umber':'copper',[[0,0],[8,-1],[9,2],[6+knee,7],[stride+5,end-5],
      [stride+2,end-3],[stride+1,end-6],[1+knee,7]]);
    if(!far)polygon(g,'coat',[[1,-2],[8,-2],[8,1],[5+knee,6],[stride+4,end-7],[stride+2,end-6],[2+knee,6]]);
    polygon(g,far?'ruffShadow':'ruff',[[stride,end-6],[stride+2,end-7],[stride+4,end-8],[stride+5,end-6],
      [stride+7,end-5],[stride+8,end-3],[stride+8,end-2],[stride+6,end-1],[stride+1,end-1],[stride,end-3]]);
    if(!far){pixel(g,'ivory',stride+1,end-5,4,2);pixel(g,'ivory',stride+4,end-4,3);
      pixel(g,'ruffShadow',stride+5,end-2);pixel(g,'ruffShadow',stride+7,end-3);}
  });
}

const closeGait=[0,2,4,3,0,-3,-4,-2], closeLift=[0,0,0,0,1,3,4,2];
const closeCache=new Map();

export function walkShuSprite(dog, screenRight, towardCamera) {
  const {direction,flip,walking,phase,blink,wag}=shuFrame(dog,screenRight,towardCamera);
  const id=[direction,flip,walking,phase,blink,wag].join('/');
  if(closeCache.has(id))return closeCache.get(id);
  const image=document.createElement('canvas');image.width=94; image.height=82;
  const g=image.getContext('2d');
  if(flip){g.translate(image.width,0);g.scale(-1,1);}
  const straight=direction==='front'||direction==='back', behind=direction==='back'||direction==='away';
  const profile=direction==='side', bob=walking && (phase===2||phase===6)?-1:0;
  const hip=straight?44:(walking?26:31), shoulder=straight?46:profile?61:54;
  const headX=straight?24:profile?44:39, headY=(walking?4:3)+bob;
  polygon(g,'penumbra',[[hip-15,76],[hip-8,73],[shoulder+9,73],[shoulder+17,76],[shoulder+14,79],
    [shoulder+3,81],[hip-8,81],[hip-17,79]]);
  polygon(g,'contact',[[hip-9,77],[hip+2,75],[shoulder+6,75],[shoulder+12,77],[shoulder+8,79],[hip-6,80]]);
  function leg(x,foot,far,fore,offset){
    const p=(phase+offset)%8;
    const step=walking?Math.round(closeGait[p]*(straight?.23:1)):0;
    const projected=walking&&straight?Math.round(closeGait[p]*.62)*(behind?-1:1):0;
    closeLeg(g,x,Math.min(80,foot+projected),far,fore,step,walking?closeLift[p]:0);
  }
  const rearFar=straight?hip+6:hip+2, frontFar=straight?shoulder+4:shoulder+1;
  if(walking||!straight)leg(rearFar,74,true,false,0);
  leg(frontFar,75,true,true,4);
  const tailX=straight?(behind?31:17):hip-20, tailY=(walking?25:29)+bob;
  if(!behind)closeTail(g,tailX,tailY,wag);
  const rearX=straight?hip-12:hip-8, frontX=straight?shoulder-6:shoulder-5;
  leg(rearX,walking?77:78,straight&&!behind,false,4);
  if(straight)leg(shoulder+7,78,false,true,4);
  leg(frontX,79,false,true,0);
  const left=hip-12, right=shoulder+11, belly=(walking?62:69)+bob;
  polygon(g,'outline',[[left,54+bob],[left+2,48+bob],[left+7,43+bob],[hip+2,40+bob],
    [shoulder-2,38+bob],[right-4,38+bob],[right+1,43+bob],[right+3,50+bob],
    [right,57+bob],[right-4,62+bob],[shoulder-5,64+bob],[hip+5,belly],
    [left+7,belly+1],[left+3,belly-2],[left,belly-5]]);
  polygon(g,'copper',[[left+1,53+bob],[left+4,47+bob],[hip,42+bob],[shoulder-1,40+bob],
    [right-4,39+bob],[right,44+bob],[right+1,51+bob],[right-1,57+bob],[right-6,62+bob],
    [shoulder-6,63+bob],[hip+4,belly-1],[left+6,belly-1],[left+2,belly-4]]);
  polygon(g,'coat',[[left+2,55+bob],[left+5,48+bob],[hip,43+bob],[shoulder,41+bob],
    [right-3,41+bob],[right,47+bob],[right-3,54+bob],[shoulder,57+bob],[hip+7,58+bob],
    [hip+2,61+bob],[left+5,61+bob],[left+2,58+bob]]);
  polygon(g,'sun',[[left+4,50+bob],[left+7,46+bob],[hip+1,43+bob],[shoulder-2,42+bob],
    [shoulder-5,44+bob],[hip+4,45+bob],[hip+1,47+bob],[hip-3,46+bob]]);
  if(!straight) {
    pixel(g,'sun',hip+4,47+bob,3); pixel(g,'sun',hip+7,46+bob,2);
    pixel(g,'copper',hip-3,57+bob,2); pixel(g,'copper',hip-4,58+bob);
  }
  if(!behind){
    polygon(g,'ruffShadow',[[shoulder-9,51+bob],[right+1,47+bob],[right,55+bob],
      [right-4,60+bob],[shoulder+1,64+bob],[shoulder-6,61+bob],[shoulder-11,62+bob],[hip+4,belly-1],[hip+3,belly-4]]);
    polygon(g,'ivory',[[shoulder-6,50+bob],[right,47+bob],[right-1,53+bob],[right-4,58+bob],
      [right-6,58+bob],[shoulder+2,61+bob],[shoulder,59+bob],[shoulder-3,60+bob],[shoulder-5,56+bob]]);
  }
  if(!walking){
    polygon(g,'copper',[[rearX-4,58],[rearX,54],[rearX+6,54],[rearX+11,58],[rearX+12,65],
      [rearX+9,70],[rearX+3,73],[rearX-1,72],[rearX-4,69]]);
    polygon(g,'coat',[[rearX-3,59],[rearX+1,55],[rearX+6,56],[rearX+9,59],[rearX+9,64],
      [rearX+5,68],[rearX+1,70],[rearX-2,68]]);
  }
  const neck=headX+(straight?22:19), cy=headY+43;
  polygon(g,'navy',[[neck-15,cy-3],[neck+14,cy-4],[neck+15,cy],[neck+12,cy+4],
    [neck+5,cy+7],[neck-3,cy+8],[neck-11,cy+5],[neck-15,cy+2]]);
  polygon(g,'denim',[[neck-14,cy-2],[neck+13,cy-3],[neck+13,cy+1],[neck+11,cy+3],
    [neck+4,cy+6],[neck-3,cy+6],[neck-10,cy+3],[neck-13,cy+1]]);
  pixel(g,'sky',neck-5,cy+4,7);pixel(g,'sky',neck+3,cy+4,4);
  if(!behind) {
    const tag=neck+(straight?0:6);
    pixel(g,'brass',tag,cy+5,2,3);
    polygon(g,'outline',[[tag-2,cy+8],[tag,cy+6],[tag+3,cy+7],[tag+4,cy+9],[tag+3,cy+12],[tag,cy+13],[tag-2,cy+11]]);
    pixel(g,'brass',tag-1,cy+8,4,3); pixel(g,'goldTag',tag,cy+8,2,2);
  }
  part(g,headX,headY,()=>closeHead(g,direction,blink));
  if(behind)closeTail(g,tailX,tailY+12,wag);
  closeCache.set(id,image);
  return image;
}

// The low-power path uses the same head, curled tail and collar in both cameras.
function dish(g,x,y){
  part(g,x,y,()=>{
    polygon(g,'navy',[[0,1],[2,0],[17,0],[19,1],[17,7],[15,9],[4,9],[2,7]]);
    polygon(g,'blue',[[1,2],[18,2],[16,6],[14,8],[5,8],[3,6]]);
    pixel(g,'sky',2,1,15,2);pixel(g,'ivory',3,1,13);pixel(g,'goldTag',8,4,3,3);
    pixel(g,'ivory',4,4,1,2);
  });
}
export function outingSprite(dog,right,toward){
  const cue=restCue(dog),phase=cue.kind;
  const pose=shuFrame(dog,right,toward), nap=phase==='sleep';
  const wake=cue.stretch>.32,stroke=phase==='scratch'?Math.round(2*Math.cos(cue.elapsed*23)):0;
  const z=nap?Math.floor(dog.activeSeconds*1.5)%3:0;
  const breath=Number(Math.sin(dog.activeSeconds*3)>.1);
  const id=['trip',phase,pose.direction,pose.flip,pose.phase,pose.blink,pose.wag,breath,wake,stroke,z,cue.tail].join('/');
  if(cache.has(id))return cache.get(id);
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=52;
  const g=canvas.getContext('2d');
  if(pose.flip){g.translate(64,0);g.scale(-1,1);}
  if(phase==='down'||phase==='lie'||nap){
    const rise=wake?7:0;
    if(wake){paw(g,16,38,true,0,0);paw(g,10,38,false,0,0);}
    body(g,14,31-breath-rise,true,false);
    if(!nap||wake)curl(g,8,25-breath-rise,pose.wag,false);
    polygon(g,'blue',[[23,34],[37,31],[42,40],[30,47],[23,45]]);
    for(const x of wake?[31,47]:[26,41]){
      pixel(g,'line',x,44,8,5);pixel(g,'cream',x+1,44,6,4);pixel(g,'white',x+1,46,5);
    }
    face(g,wake?25:nap?18:21,18-breath,'near',nap||pose.blink);
    if(nap&&!wake){
      curl(g,cue.tail?18:8,cue.tail?33:28,0,false);
      for(let i=0;i<=z;i++){
        const x=42+4*i,y=18-i*6;
        for(const [dx,dy] of [[0,0],[1,0],[2,0],[1,1],[0,2],[1,2],[2,2]])pixel(g,'white',x+dx,y+dy);
      }
    }else if(cue.bowl)dish(g,40,42);
  }else{
    const straight=pose.direction==='front'||pose.direction==='back';
    const back=pose.direction==='back'||pose.direction==='away';
    const x=straight?23:pose.direction==='side'?43:37;
    const y=29-(pose.walking&&[2,6].includes(pose.phase)?1:0);
    if(back&&cue.bowl)dish(g,x,y);
    g.drawImage(loadingSprite(dog,Math.abs(right),toward),8,6);
    if(!back&&cue.bowl)dish(g,x,y);
    if(phase==='scratch'){
      g.save();g.translate(straight?20:24,39);g.rotate(-2.92);
      paw(g,0,0,false,stroke,-6-stroke);g.restore();
    }
  }
  cache.set(id,canvas);return canvas;
}
export { dogPlace } from './shu-rest.js';
let print;
export function pawStamp(){
  if(print)return print;
  print=document.createElement('canvas');print.width=print.height=40;
  const g=print.getContext('2d');g.fillStyle='#3d352c';
  for(const [x,y,w,h,a] of [[15,20,9,10,0],[24,6,4,4,-.4],[31,15,5,4,-.2],[31,25,5,4,.2],[24,34,4,4,.4]]){
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill();
  }
  return print;
}
