// A complete rotated module is cached once per set of joined ports. Rasterize
// the same swept profile used in the walk view, at two pixels per world unit.
import { jointOutline, jointEndSide } from './joint-tanks.js';

const width = 144, height = 140, datum = 77, top = 62;
const sprites = new Map();
const colors = {
  ink: [31, 55, 70], steel: [73, 97, 106], stone: [136, 148, 141],
  toe: [50, 72, 81], rim: [173, 144, 86], rimLight: [246, 222, 166],
  rail: [93, 124, 125], glass: [167, 239, 233], aqua: [47, 177, 189],
  cyan: [96, 208, 210], surf: [179, 240, 225], deep: [26, 143, 163]
};
function write(data, i, rgb, shade) {
  data[i] = rgb[0] * shade;
  data[i + 1] = rgb[1] * shade;
  data[i + 2] = rgb[2] * shade;
  data[i + 3] = 255;
}

let reef;
function reefTexture() {
  if (reef) return reef;
  const tex = document.createElement('canvas');
  tex.width = 128; tex.height = 50;
  const g = tex.getContext('2d');
  const rect = (x, y, w, h, color) => { g.fillStyle=color; g.fillRect(x, y, w, h); };
  const strips=['#64ced1','#4bbcc4','#35adb9','#299cae','#258da0','#258594','#24798b','#256c7c','#246776'];
  const ramp=g.createLinearGradient(0,0,0,50);
  strips.forEach((color,i)=>ramp.addColorStop(i/(strips.length-1),color));
  rect(0,0,128,50,ramp);
  for(let x=0;x<128;x++){
    for(let y=2;y<38;y++){
      const fall=x+y*.31+2*Math.sin(y*.31);
      if((fall%27)<(2.8-y*.065))rect(x,y,1,1,'#b6f6df38');
    }
    const back=36+Math.round(2*Math.sin(x*.13)+1.5*Math.sin(x*.36));
    rect(x,back,1,50-back,'#327b80');
    const sand=44+Math.round(Math.sin(x*.075)+.7*Math.sin(x*.25));
    rect(x,sand,1,50-sand,'#b8b798');rect(x,sand,1,1,'#e3d4a2');
    if(x%3===0)rect(x,sand+2+(x%4),2,1,x%2?'#879787':'#e0cda2');
  }
  function branch(x,y,path,color){
    for(const [dx,dy] of path){rect(x,y,2,2,color);x+=dx;y+=dy;}
  }
  // Kelp blades, branching rose coral and a little sponge reef behind the glass.
  for(const [cx,n] of [[10,15],[16,9],[44,7],[80,17],[86,11],[112,7]]){
    const y=45;
    for(let k=0;k<n;k++){
      const x=cx+Math.round(1.6*Math.sin(k*.52));rect(x,y-k,2,1,'#2f796c');
      if(k%4===1){rect(x-2,y-k-1,3,1,'#60a084');rect(x-3,y-k-2,2,1,'#93bb8d');}
      if(k%4===3){rect(x+1,y-k-1,3,1,'#69ad8d');rect(x+3,y-k-2,2,1,'#a1bf91');}
    }
  }
  for(const [cx,base] of [[28,46],[59,44],[101,46]]){
    for(let k=0;k<6;k++)rect(cx,base-k,2,1,k<2?'#8f7676':'#d49c90');
    branch(cx,base-4,[[-1,-1],[-1,0],[-1,-1],[0,-1],[-1,-1]],'#c98e8a');
    branch(cx+1,base-3,[[1,-1],[1,0],[1,-1],[0,-1],[1,-1]],'#efb59c');
    rect(cx-4,base-8,2,1,'#edc2a1');rect(cx+5,base-7,1,2,'#ffcfaa');
  }
  for(const [x,y] of [[7,23],[7,19],[9,14],[52,26],[54,21],[53,17],[96,19],[97,14]]){
    rect(x,y,2,2,'#85d4cc');rect(x,y,1,1,'#e2f6d5');
  }
  reef=g.getImageData(0,0,128,50).data;
  return reef;
}
function local(u, v, turn) {
  switch(turn & 3){
    case 1: return [v, 1-u];
    case 2: return [1-u,1-v];
    case 3: return [1-v,u];
    default:return [u,v];
  }
}
// Distance to the actual rim of a four-way piece or the side opening of a straight piece.
function branchTop(u,v,poly,mask) {
  let inside = false, edge = 1;
  for (let i=0; i<poly.length; i++) {
    const a=poly[i], b=poly[(i+1)%poly.length];
    if ((a[1]>v)!==(b[1]>v) && u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
    const side=jointEndSide(a,b);
    if (side>=0 && (mask&(1<<side))) continue;
    const x=Math.max(Math.min(a[0],b[0]),Math.min(u,Math.max(a[0],b[0])));
    const y=Math.max(Math.min(a[1],b[1]),Math.min(v,Math.max(a[1],b[1])));
    edge=Math.min(edge,(x-u)**2+(y-v)**2);
  }
  return inside ? Math.sqrt(edge) : -1;
}

function topColor(u,v,bend,rot,mask,branch) {
  const [x,y]=local(u,v,rot);
  if(x<0||x>1||y<0||y>1)return null;
  const radius=bend?Math.hypot(1-x,y):y;
  if(!branch && (radius<.18||radius>.82))return null;
  const first=(rot+(bend?0:3))&3,second=(rot+1)&3;
  let edge;
  if(branch) {
    edge=branchTop(u,v,branch,mask);
    if(edge<0)return null;
  } else {
    edge=Math.min(radius-.18,.82-radius);
    if(!(mask & (1<<first)))edge=Math.min(edge,bend?y:x);
    if(!(mask & (1<<second)))edge=Math.min(edge,1-x);
  }
  if(edge<.013)return colors.ink;
  if(edge<.033)return colors.glass;
  if(edge<.053)return colors.rail;
  const caustic=Math.sin(x*25+y*24+Math.sin(y*22))+Math.cos(x*5-y*29);
  if(Math.abs(caustic-.70)<.11)return colors.surf;
  if(Math.abs(caustic-.54)<.22)return colors.cyan;
  return caustic<-.3?colors.deep:colors.aqua;
}
function makeGlass(g,pixels,i,z,u,v,rot,bend,cap,sideShade){
  const [x,y]=local(u,v,rot);
  const along=bend?Math.atan2(y,1-x)*2/Math.PI:x;
  const across=bend?Math.hypot(1-x,y):y;
  const t=cap?(across-.18)/.64:along;
  const stripe=Math.floor(t*128);
  const offset=(Math.max(0,Math.min(49,Math.floor((58-z))))*128+((stripe%128)+128)%128)*4;
  const nearJoin=cap && Math.min(t,1-t)<.035;
  if(nearJoin)write(pixels,i,colors.steel,sideShade);
  else {
    pixels[i]=g[offset]*sideShade;pixels[i+1]=g[offset+1]*sideShade;
    pixels[i+2]=g[offset+2]*sideShade;pixels[i+3]=255;
  }
}

export function jointSprite(type, rot=0, mask=0) {
  const turn=rot&3,key=type+'/'+turn+'/'+mask;
  if(sprites.has(key))return sprites.get(key);
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const ctx=c.getContext('2d'),img=ctx.createImageData(width,height),data=img.data;
  const poly=jointOutline(type,turn,mask),bend=type==='jointCurve',g=reefTexture();
  const branch=!bend && poly.length>4 ? poly : null;
  for(let px=0;px<width;px++){
    const delta=(px+.5-width/2)/72;
    const faces=[];
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      const ua=a[0]-a[1],ub=b[0]-b[1];
      if(delta<Math.min(ua,ub)||delta>=Math.max(ua,ub))continue;
      const t=(delta-ua)/(ub-ua),u=a[0]+t*(b[0]-a[0]),v=a[1]+t*(b[1]-a[1]);
      const side=jointEndSide(a,b);
      if(side>=0 && (mask & (1<<side)))continue;
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      const shade=.86+.12*(-dx/len)+.025*dy/len;
      faces.push({u,v,y:datum+30*(u+v),cap:side>=0,shade});
    }
    faces.sort((a,b)=>b.y-a.y);
    for(let py=0;py<height;py++){
      const i=4*(py*width+px),sum=(py+.5+top-datum)/30;
      const lid=topColor((sum+delta)*.5,(sum-delta)*.5,bend,turn,mask,branch);
      if(lid){write(data,i,lid,1);continue;}
      for(const f of faces){
        const z=f.y-(py+.5);
        if(z<0||z>top)continue;
        if(z>=9&&z<58)makeGlass(g,data,i,z,f.u,f.v,turn,bend,f.cap,f.shade);
        else {
          let material;
          if(z<1.6)material=colors.ink;
          else if(z<3)material=colors.toe;
          else if(z<5.3)material=colors.stone;
          else if(z<6.5)material=colors.rimLight;
          else if(z<8.5)material=colors.steel;
          else if(z<9)material=colors.rim;
          else if(z<59.5)material=colors.rail;
          else if(z<60.5)material=colors.rimLight;
          else material=colors.glass;
          write(data,i,material,f.shade);
        }
        break;
      }
    }
  }
  ctx.putImageData(img,0,0);
  sprites.set(key,c);return c;
}
