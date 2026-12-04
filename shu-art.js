// Each frame is painted on an integer pixel grid. The cream cheeks, eyebrows,
// chest, inside legs and underside of the curled tail are the Shiba's urajiro.
const palette = {
  line:'#57382e', dark:'#8d4a31', rust:'#b8663c', red:'#d98446', gold:'#eba45e',
  light:'#f6c384', shade:'#c4a181', cream:'#eed6ac', white:'#fff0d0',
  ear:'#ae6959', earLight:'#d99179', eye:'#352b2c', gleam:'#fff7df',
  blueDark:'#254768', blue:'#327bbb', blueLight:'#75c6ec', tag:'#edbd5c'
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
  const clock=dog.last*.001;
  const blink=!walking && clock%3.8>3.60;
  const wag=walking ? (phase<4?0:1) : clock%4.5<1.8 ? Math.round(Math.sin(clock*9)) : 0;
  return {direction, flip:screenRight<0 && direction!=='front' && direction!=='back', walking, phase, blink, wag};
}

export function shuSprite(dog, screenRight=1, towardCamera=1) {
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
