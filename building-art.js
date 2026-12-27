import { displayCoat } from './animal-records.js';
import { drawOverviewFish } from './fish-sprite.js';
import { panelSwimmer } from './fish-swim.js';
import { edgeBounds } from './edge-walls.js';

import {drawInlay, floorDesigns} from './inlay.js';
import {drawMural, wallDesigns} from './porthole.js';
export const floorFinishes = ['floorWood', 'floorCheck', 'floorSlate', ...Object.keys(floorDesigns)];
const surfaces = new Map(), swatches = new Map();
const staticFaces = new Map(), liveFaces = new WeakMap(), panels = new Map();
const surface = (w, h) => Object.assign(document.createElement('canvas'), {width:w, height:h});

export function floorTexture(type, rotation = 0) {
  const turn = rotation & 3, key = type + turn;
  if (surfaces.has(key)) return surfaces.get(key);
  const canvas = surface(48,48), g = canvas.getContext('2d');
  const rect = (x,y,w,h,c) => {g.fillStyle=c; g.fillRect(x,y,w,h);};
  if (turn) {
    g.translate(24,24); g.rotate(turn*Math.PI/2);
    g.drawImage(floorTexture(type),-24,-24);
  } else if (Object.hasOwn(floorDesigns,type)) {
    drawInlay(g,type);
  } else if (type === 'floorWood') {
    rect(0,0,48,48,'#675041');
    for (let i=0;i<4;i++) {
      const y=i*12, joint=(i%2)*24;
      rect(0,y+1,48,10,['#ab805a','#b08b63','#ad8460','#ba916a'][i]);
      rect(0,y+1,48,1,'#cbab80'); rect(joint,y,1,12,'#72573f');
      for(let j=0;j<6;j++) rect((j*17+i*9)%44,y+3+j%6,3+(i+j)%5,1,j%2?'#bc956b':'#9a7355');
      for(const x of [(joint+3)%48,(joint+45)%48]) {
        rect(x,y+3,2,2,'#7a6349'); rect(x,y+3,1,1,'#dec68a');
      }
    }
  } else if (type === 'floorCheck') {
    rect(0,0,48,48,'#718b88');
    for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      const pale=(x+y)%2===0, i=x*24,j=y*24;
      rect(i+1,j+1,23,23,pale?'#d5d2b6':'#4a8885');
      rect(i+1,j+1,23,1,pale?'#eae6ca':'#72a49a');
      rect(i+1,j+1,1,23,pale?'#e3dfc0':'#6b9d96');
      rect(i+22,j+2,1,21,pale?'#bdc1a8':'#457a79');
      rect(i+6,j+5,4,1,pale?'#dedac0':'#619590');
    }
  } else {
    rect(0,0,48,48,'#56646c');
    const slabs=[[0,0,30,17],[30,0,18,17],[0,17,15,16],[15,17,33,16],[0,33,25,15],[25,33,23,15]];
    slabs.forEach(([x,y,w,h],i)=>{
      rect(x+1,y+1,w-1,h-1,['#79828a','#858c90','#6d7982','#7d878e','#747e89','#879093'][i]);
      rect(x+1,y+1,w-2,1,'#9aa4a4');rect(x+w-2,y+3,1,h-4,'#697681');
      for(let j=0;j<5;j++)rect(x+2+(j*7+i)%(w-7),y+3+(j*3+i)%(h-5),2+(j&1),1,j%2?'#828c92':'#737d85');
    });
  }
  surfaces.set(key,canvas);
  return canvas;
}
export function floorSwatchURL(type,rotation=0) {
  const key=type+(rotation&3);
  if(!swatches.has(key))swatches.set(key,floorTexture(type,rotation).toDataURL());
  return swatches.get(key);
}

function wallFace(type) {
  if(staticFaces.has(type))return staticFaces.get(type);
  const c=surface(72,112),g=c.getContext('2d');
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  if(Object.hasOwn(wallDesigns,type)){drawMural(g,type);staticFaces.set(type,c);return c;}
  rect(0,0,72,112,'#767f7a');
  rect(0,1,72,4,'#e4d6ae');rect(0,5,72,3,'#a8aaa0');
  for(let j=0;j<6;j++)for(let i=-1;i<3;i++){
    const x=i*35+(j%2)*17, y=8+j*14;
    rect(x,y,34,13,['#c1c3b0','#bfc1af','#b3bbae','#c6c5ae'][(i+j+1)%4]);
    rect(x+1,y+1,32,1,'#d0d0b8');
    rect(x+4,y+4+(j%3),5,1,'#b4baa8');rect(x+23,y+8,3,1,'#c9cbb5');
  }
  rect(0,82,72,30,'#425d67');rect(0,82,72,2,'#d4b87a');rect(0,85,72,2,'#6b8685');
  for(let i=0;i<3;i++){rect(2+i*24,90,20,14,'#6b8382');rect(3+i*24,91,18,12,'#4c6870');}
  rect(0,107,72,2,'#c1a672');rect(0,110,72,2,'#354850');
  if(type==='wallTank'){
    rect(4,14,64,67,'#596d70');rect(5,14,62,65,'#d9c89a');
    rect(7,16,58,61,'#344957');rect(9,18,54,57,'#437e94');
    const water=g.createLinearGradient(0,18,0,74);
    water.addColorStop(0,'#8dd7ce');water.addColorStop(.22,'#55a9b4');water.addColorStop(1,'#225372');
    rect(9,18,54,57,water);
    for(let y=22;y<56;y+=9)for(let j=0;j<3;j++)rect(10+(j*19+y)%43,y,3+j,1,'#72bcc0');
    for(let i=0;i<18;i++){
      const x=10+(i*19)%50, y=57+(i*7)%14;
      rect(x,y,2,73-y,i%2?'#2d7c75':'#358c80');rect(x-1,y+3,2,2,'#83b497');
    }
    for(const [x,y] of [[16,67],[47,65],[50,68]]) {
      rect(x,y-7,2,10,'#ce8d79');rect(x-2,y-5,2,2,'#e6b08e');
      rect(x+2,y-4,2,2,'#d9a88b');rect(x+3,y-7,1,4,'#f0c29c');
    }
    rect(9,71,54,3,'#c2ba8c');
    for(let i=0;i<13;i++)rect(9+(i*17)%52,71+i%2,2,1,'#8d9c81');
    rect(9,19,54,1,'#b5eee0');rect(12,22,2,14,'#87cbcd');
    rect(48,84,16,4,'#253e4b');rect(50,85,12,1,'#d8c292');
  } else {
    rect(22,25,28,30,'#6e7978');rect(23,25,26,28,'#c0ad7e');rect(25,27,22,24,'#456e77');
    const crests=[[0,4,4],[3,2,4],[6,0,5],[10,2,4],[13,4,3],[16,3,2]];
    for(let j=0;j<2;j++)for(const [x,y,w]of crests)rect(27+x,34+y+j*7,w,2,j?'#94c2b7':'#d8d1ab');
    rect(32,28,8,1,'#dec99a');
  }
  staticFaces.set(type,c);return c;
}

// The same framed viewing window is painted onto the long face in both cameras.
export function wallFaceTexture(e, seconds=0, state) {
  const base=wallFace(e.finish||e.type);
  if(e.type!=='wallTank'||!e.fish?.length)return base;
  const stamp=Math.floor(seconds*9);
  let rec=liveFaces.get(e);
  if(rec?.stamp===stamp && rec.fish===e.fish.join('/'))return rec.canvas;
  if(!rec){rec={canvas:surface(base.width,base.height)};liveFaces.set(e,rec);}
  rec.stamp=stamp;rec.fish=e.fish.join('/');
  const g=rec.canvas.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(base,0,0);
  g.save();g.beginPath();g.rect(9,20,54,50);g.clip();
  e.fish.forEach((fish,i)=>{
    const species=typeof fish==='string'?fish:fish.species;
    const pose=panelSwimmer(species,i*31,seconds);
    if(!pose)return;
    const size=Math.max(9,Math.min(34,38*pose.length));
    drawOverviewFish(g,species,pose.bearing,pose.phase,
      36+pose.along*(24-size*.46),61-pose.level*31,size,displayCoat(state,e.id,species,i,e.fish));
  });
  g.restore();return rec.canvas;
}

const project=(x,y,z)=>[(x-y)*36,(x+y)*15-z*31];
export function wallProjection(type,rotation,height,finish) {
  const key=(finish||type)+'-'+(rotation&1)+'-'+height;
  if(panels.has(key))return panels.get(key);
  const b=edgeBounds({x:0,y:0,type,edge:true,rot:rotation}),w=b.w,h=b.h;
  const topLeft=-Math.ceil(h*36)-1,top=-Math.ceil(height*31)-1;
  const width=Math.ceil(w*36)-topLeft+1,displayHeight=Math.ceil((w+h)*15)-top+1;
  const img=surface(width*2,displayHeight*2),g=img.getContext('2d');
  g.scale(2,2);g.translate(-topLeft,-top);g.imageSmoothingEnabled=false;
  const corners=[[0,0],[w,0],[w,h],[0,h]];
  const long=w>h?[corners[3],corners[2]]:[corners[2],corners[1]];
  const short=w>h?[corners[2],corners[1]]:[corners[3],corners[2]];
  const pt=(corner,z)=>project(...corner,z);
  const poly=(points,color)=>{g.fillStyle=color;g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();};
  poly([...short.map(p=>pt(p,height)),...short.slice().reverse().map(p=>pt(p,0))],'#6f8583');
  const [a,c]=long.map(p=>pt(p,height)),d=pt(long[0],0);
  const matrix=[(c[0]-a[0])/72,(c[1]-a[1])/72,0,(d[1]-a[1])/112,a[0]-topLeft,a[1]-top];
  g.save();g.translate(topLeft,top);g.transform(...matrix);g.drawImage(wallFace(finish||type),0,0);g.restore();
  poly(corners.map(p=>pt(p,height)),'#d9d4b5');
  g.strokeStyle='#787f74';g.lineWidth=.65;g.stroke();
  const result={image:img,left:topLeft,top,width,height:displayHeight,matrix};
  panels.set(key,result);return result;
}
