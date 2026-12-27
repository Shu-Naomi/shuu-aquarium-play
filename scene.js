import { gardenDesigns, gardenSprite } from './garden.js';
import { drawAdmissionPops } from './admission-pop.js';
import { visitorIsChild } from './visitor-age.js';
import { staffSprite } from './staff-art.js';
import { staffPose, staffPixel } from './staff-display.js';
import { pointerInElement, onViewportChange, releasePointer } from './input-space.js';
import { CATALOG, landBounds, cells, usePositions, directorFits, rotatedSize, validateBuild } from './model.js';
import { visitorSprite } from './life-art.js';
import { displayCoat } from './animal-records.js';
import { drawOverviewFish } from './fish-sprite.js';
import { jointSwimClock, jointWaterLevel, panelSwimmer } from './fish-swim.js';
import { FISH_FORMS } from './fish-forms.js';
import { specialistActor, bodySprite } from './harbor-people.js';
import { pawStamp, outingSprite, dogPlace } from './shu-art.js';
import { residentShu, shuSprite } from './shu.js';
import { shu3DFrame } from './shu-3d.js';
import { edgeBounds, isEdgeWall, wallLine, isPartitionDoor } from './edge-walls.js';
import { shellKinds, shellStyle, shellBounds, shellProjection, staffFloor } from './shell-art.js';
import { floorFinishes, floorTexture, wallFaceTexture, wallProjection } from './building-art.js';
import { drawAmbientLight } from './ambient.js';
import { fixtureKinds, fixtureSprite, fixtureProjection, openVenues, staffedFixtures, furnitureBounds } from './fixture-art.js';
import { entranceSprite, hasEntranceArt } from './entrance-art.js';
import { isJoint, jointMask, jointLinks } from './joint-tanks.js';
import { jointSprite } from './joint-art.js';
import { jointSwimmers } from './joint-livestock.js';

const HALF_W=36, HALF_H=15;
const tankTypes=new Set(['tiny','small','medium','large','round','jointStraight','jointCurve','jointHub']);
const modular=new Set(fixtureKinds);
const baseArt={large:'large-deep',tiny:'small',plantSmall:'plant',plantLarge:'plant',wallTile:'wall-tile'};
const rearViews=new Set(['bench','sign']);
const thumbnailURLs=new Map();

// Slope (dy/dx in original image pixels) of a rim, shelf, seat or plinth.
// The cylinder has no privileged front edge; its horizontal ellipse stays level.
const edgeSlope={
  small:.237,medium:.217,'large-deep':HALF_H/HALF_W,
  bench:.295,'bench-back':.212,sign:.125,'sign-back':.137,
  wall:.297,'wall-tile':.297,door:.202,plant:.347,lamp:.307
};
const edgeArt=(type,edge)=>edge!==false && (type==='wallTile'||type==='wallTank');
export function equipmentArtKey(type,rot=0,doorStyle,edge,finish){
  const turn=positiveRotation(rot);
  if(finish)return type+'-'+finish+'-'+turn;
  if(edgeArt(type,edge))return type+'-edge-'+turn;
  if(type==='door'&&hasEntranceArt(doorStyle))return 'door-'+doorStyle+'-'+turn;
  if(modular.has(type)||isJoint(type)||shellKinds.includes(type))return type+'-'+turn;
  if(baseArt[type])return baseArt[type];
  // Local +Y faces us on turns 0 and 3. The other two expose the rear.
  return (turn===1||turn===2)&&rearViews.has(type)?type+'-back':type;
}
const viewsByType=new Map();
for(const type of Object.keys(CATALOG)){
  viewsByType.set(type,Array.from({length:4},(_,turn)=>{
    const key=equipmentArtKey(type,turn,undefined,false);
    const slope=edgeSlope[key];
    const flip=slope!==undefined&&turn%2===1;
    const shear=slope===undefined?0:(HALF_H/HALF_W-slope)*(flip?-1:1);
    return {key,flip,shear};
  }));
}
export function equipmentView(type,rot=0,doorStyle,edge,finish){
  if(finish || edgeArt(type,edge))return {key:equipmentArtKey(type,rot,doorStyle,edge,finish),flip:false,shear:0};
  if(type==='door'&&hasEntranceArt(doorStyle))return {key:equipmentArtKey(type,rot,doorStyle),flip:false,shear:0};
  return viewsByType.get(type)[positiveRotation(rot)];
}
function generatedSprite(type,rot,doorStyle,mask=0,edge,finish){
  if(shellKinds.includes(type))return shellProjection(type,rot,CATALOG[type].height).image;
  if(edgeArt(type,edge))return wallProjection(type,rot,CATALOG[type].height,finish).image;
  if(Object.hasOwn(gardenDesigns,finish))return gardenSprite(finish,rot);
  const turn=positiveRotation(rot);
  if(type==='door'&&hasEntranceArt(doorStyle))return entranceSprite(doorStyle,turn);
  if(isJoint(type))return jointSprite(type,turn,mask);
  return modular.has(type)?fixtureSprite(type,turn):null;
}
export function equipmentAsset(type,rot=0,doorStyle,edge,finish){
  const key=equipmentArtKey(type,rot,doorStyle,edge,finish);
  if(!finish&&!shellKinds.includes(type)&&!edgeArt(type,edge)&&!modular.has(type)&&!isJoint(type)&&!(type==='door'&&hasEntranceArt(doorStyle)))return new URL('./assets/'+key+'.webp',import.meta.url).href;
  if(!thumbnailURLs.has(key))thumbnailURLs.set(key,generatedSprite(type,rot,doorStyle,0,edge,finish).toDataURL());
  return thumbnailURLs.get(key);
}
// Coordinates are local to the sprite before its translation onto the floor.
export function equipmentPoint(view,x,y,width){
  const screenX=view.flip?width-x:x;
  return {x:screenX,y:y+(screenX-width/2)*view.shear};
}
export function equipmentLocalPoint(view,x,y,width){
  return {x:view.flip?width-x:x,y:y-(x-width/2)*view.shear};
}
const project=(x,y)=>({x:(x-y)*HALF_W,y:(x+y)*HALF_H});
const unproject=(x,y)=>({x:(x/HALF_W+y/HALF_H)/2,y:(y/HALF_H-x/HALF_W)/2});
// Only the view uses these turns. Picking applies the inverse before editing game state.
export function viewPoint(x,y,lot,turn){
  switch(turn & 3){
    case 1:return {x:lot.h-y,y:x};
    case 2:return {x:lot.w-x,y:lot.h-y};
    case 3:return {x:y,y:lot.w-x};
    default:return {x,y};
  }
}
function viewLot(lot,turn){return turn&1 ? {w:lot.h,h:lot.w} : lot;}
export function mapPoint(x,y,lot,turn){return viewPoint(x,y,viewLot(lot,turn),-turn);}
// Each diagonal on the screen follows one edge of the isometric grid.
// Only a vector is transformed, so no translation by the lot size is needed.
export function placementStep(draft,direction,turn){
  const step=draft.subcell ? .5 : 1;
  const [dx,dy]={nw:[-step,0],ne:[0,-step],sw:[0,step],se:[step,0]}[direction];
  const delta=mapPoint(dx,dy,{w:0,h:0},turn);
  return {x:draft.x+delta.x,y:draft.y+delta.y};
}
export function viewEquipment(item,lot,turn){
  if(!turn)return item;
  const {w,h}=rotatedSize(item);
  const a=viewPoint(item.x,item.y,lot,turn),b=viewPoint(item.x+w,item.y+h,lot,turn);
  return {...item,x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),rot:((item.rot||0)+turn)&3};
}
const directions=['north','east','south','west'];
const unit={w:1,h:1},zero={w:0,h:0};
function groundTransform(lot,turn){
  const screen=(x,y)=>{const p=unproject(x,y),v=viewPoint(p.x,p.y,lot,turn);return project(v.x,v.y);};
  const o=screen(0,0),a=screen(1,0),b=screen(0,1);
  return [a.x-o.x,a.y-o.y,b.x-o.x,b.y-o.y,o.x,o.y];
}
function meadowBounds(rect,lot,turn){
  if(!turn)return rect;
  const points=[[0,0],[rect.w,0],[0,rect.h],[rect.w,rect.h]].map(([dx,dy])=>{
    const p=unproject(rect.x+dx,rect.y+dy),m=mapPoint(p.x,p.y,lot,turn);
    return project(m.x,m.y);
  });
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=(a,b=0)=>{let h=Math.imul(a+4703,0x45d9f3b)^Math.imul(b+7209,0x119de1f3);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;};
const numericId=id=>Number.isFinite(+id)?+id:[...String(id??'')].reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,0);
function poly(ctx,points,fill,stroke,width=1) {
  if(!points.length)return;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
  ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(ctx,a,b,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
}
function floorPoly(x,y,w=1,h=1,z=0){
  return [project(x,y),project(x+w,y),project(x+w,y+h),project(x,y+h)].map(p=>({x:p.x,y:p.y-z}));
}
function gridLine(g,x,y,u,v,col,width=1){line(g,project(x,y),project(u,v),col,width);}
function tile(g,x,y,w,h,col,border){poly(g,floorPoly(x,y,w,h),col,border);}
function flatDisc(g,x,y,rx,ry,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}
// Position the tip on the map, but keep the sign legible in screen pixels
// as the player rotates and zooms. The pins never participate in hit testing.
function drawAccessMarks(ctx, marks, lot, turn, scale) {
  const onMap = ({x,y}) => {
    const p=viewPoint(x,y,lot,turn);
    return project(p.x,p.y);
  };
  for (const mark of marks) {
    const tip=onMap(mark);
    const ink='#08233b', color=mark.blocked?'#ffc461':mark.role==='職'?'#86ffcc':'#92e3ff';
    if (mark.bend) {
      const bend=onMap(mark.bend);
      line(ctx,tip,bend,ink,5/scale);
      line(ctx,tip,bend,color,2/scale);
    }
    ctx.save();
    ctx.translate(tip.x,tip.y);
    ctx.scale(1/scale,1/scale);
    ctx.lineJoin='round';
    poly(ctx,[{x:0,y:1},{x:-4,y:-4},{x:-10,y:-4},{x:-10,y:-22},
      {x:10,y:-22},{x:10,y:-4},{x:4,y:-4}],color,ink,2);
    ctx.fillStyle=ink;
    ctx.font='bold 13px sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(mark.blocked?'！':mark.role,0,-12.5);
    ctx.restore();
  }
}
function sideFace(g,a,b,top,bottom,color) {
  poly(g,[{x:a.x,y:a.y+top},{x:b.x,y:b.y+top},{x:b.x,y:b.y+bottom},{x:a.x,y:a.y+bottom}],color);
}
// The field extends past the survey boundary. Its grass and shore never occupy a build cell.
function meadowPattern(g){
  const c=document.createElement('canvas');c.width=384;c.height=224;
  const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
  const tau=Math.PI*2;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const u=x/c.width*tau,v=y/c.height*tau;
    const variation=Math.sin(u+v)*2+Math.sin(3*u-2*v)*1.8+Math.cos(2*u+3*v)*1.4;
    const tone=Math.round((variation+(hash(x,y)-.5)*4)/2)*2;
    const i=4*(y*c.width+x);
    pixels.data[i]=129+tone;pixels.data[i+1]=150+tone;pixels.data[i+2]=111+tone;
    pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<750;i++){
    const x=Math.floor(hash(i,61)*c.width),y=Math.floor(hash(i,72)*c.height);
    ctx.fillStyle=i%3?'#758b65':'#99a67b';
    ctx.fillRect(x,y,i%4===0?3:2,1);
    if(i%6===0){
      ctx.fillStyle='#879966';ctx.fillRect(x-1,y-1,1,1);
      ctx.fillStyle=i%12?'#a9ae7e':'#bdb38b';ctx.fillRect(x+2,y-2,1,2);
    }
  }
  return g.createPattern(c,'repeat');
}
function drawMeadow(g,bounds,grass){
  // Use world coordinates so pan, zoom and land expansion keep the shoreline and turf in place.
  const step=8,left=Math.floor(bounds.x/step)*step,right=bounds.x+bounds.w+step;
  const bottom=bounds.y+bounds.h;
  const shore=x=>Math.round(-35+11*Math.sin(x*.007)+6*Math.cos(x*.018)+3*Math.sin(x*.041));
  if(bounds.y<-15){
    const water=g.createLinearGradient(0,-160,0,-15);
    water.addColorStop(0,'#3c7081');water.addColorStop(.8,'#548b95');water.addColorStop(1,'#73a0a0');
    g.fillStyle=water;g.fillRect(left,bounds.y,right-left+step,-14-bounds.y);
    for(let y=Math.floor(bounds.y/7)*7;y<-14;y+=7){
      for(let x=Math.floor(left/40)*40;x<right;x+=40){
        const n=hash(x,y),px=Math.round(x+n*27),py=Math.round(y+hash(y,x)*4);
        g.fillStyle=n<.5?'#97b9b4':'#709fa1';g.fillRect(px,py,Math.round(2+n*7),1);
      }
    }
  }
  for(const [offset,material] of [[-8,'#9fbcb0'],[-6,'#ccbf99'],[-2,'#a5ac83'],[0,grass]]){
    g.beginPath();g.moveTo(left,bottom);
    for(let x=left;x<=right+step;x+=step)g.lineTo(x,shore(x)+offset);
    g.lineTo(right+step,bottom);g.closePath();g.fillStyle=material;g.fill();
  }
}
function drawParcelGrid(g,w,h,scale){
  // Only survey lines carry paint. The same projected cell corners drive touch picking.
  g.save();
  g.beginPath();
  function segment(x,y,u,v){
    const a=project(x,y),b=project(u,v);g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);
  }
  for(let x=1;x<w;x++)segment(x,0,x,h);
  for(let y=1;y<h;y++)segment(0,y,w,y);
  g.strokeStyle='rgba(232,247,213,.42)';g.lineWidth=.8/scale;g.stroke();
  g.setLineDash([5/scale,3/scale]);
  poly(g,floorPoly(0,0,w,h),null,'rgba(252,248,210,.92)',1.35/scale);
  g.restore();
}
function drawSmallGrid(g,w,h,scale){
  g.save();g.beginPath();
  for(let x=.5;x<w;x++){
    const a=project(x,0),b=project(x,h);g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);
  }
  for(let y=.5;y<h;y++){
    const a=project(0,y),b=project(w,y);g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);
  }
  g.setLineDash([2/scale,2/scale]);g.lineWidth=1.3/scale;g.strokeStyle='#315c675c';g.stroke();
  g.lineDashOffset=2/scale;g.lineWidth=.85/scale;g.strokeStyle='#dbffffa8';g.stroke();g.restore();
}
function drawEntranceCenters(g,w,h,scale){
  // Mark the centre of the boundary cell without covering its placement target.
  const tick=(x,y,dx,dy)=>gridLine(g,x-.32*dx,y-.32*dy,x+.32*dx,y+.32*dy,'#ffe1a4',2.7/scale);
  if(w%2){tick(w/2,0,1,0);tick(w/2,h,1,0);}
  if(h%2){tick(0,h/2,0,1);tick(w,h/2,0,1);}
}
function stageFloor(lot,turn) {
  const {w:width,h:height}=viewLot(lot,turn);
  const offsetX=height*HALF_W+40,offsetY=18;
  const c=document.createElement('canvas');c.width=(width+height)*HALF_W+80;c.height=(width+height)*HALF_H+100;
  const g=c.getContext('2d');g.translate(offsetX,offsetY);
  const outer=floorPoly(-.19,-.19,width+.38,height+.38);
  sideFace(g,outer[1],outer[2],3,27,'#223549');sideFace(g,outer[2],outer[3],3,27,'#293e57');
  sideFace(g,outer[1],outer[2],18,20,'#75859a');sideFace(g,outer[2],outer[3],18,20,'#8391a1');
  sideFace(g,outer[1],outer[2],24,27,'#132b40');sideFace(g,outer[2],outer[3],24,27,'#20384b');
  for(let j=0;j<height;j++) {
    const a=project(width+.17,j+.22),b=project(width+.17,j+.62);
    sideFace(g,a,b,7,14,'#122e43');sideFace(g,a,b,8,9,'#96b8bb');sideFace(g,a,b,12,13,'#567888');
  }
  for(let i=0;i<width;i++) {
    const a=project(i+.16,height+.17),b=project(i+.74,height+.17);
    sideFace(g,a,b,7,14,'#243c53');sideFace(g,a,b,8,9,'#94aeb6');sideFace(g,a,b,12,13,'#536a83');
  }
  poly(g,outer,'#cfbd94','#6c7f8a',1);
  // Cut stone slabs, raised grout and chipped flecks remain associated with each floor tile.
  const palettes=[
    ['#b3bebc','#b9c4bf','#b8c6c5','#c3c7bd','#aebdc1'],
    ['#a0b7c0','#a9bec5','#a8bac1','#acc0c5','#acbac0'],
    ['#97aeb8','#a2b7bd','#9bb2bf','#aabcc3','#b0bdbd']
  ];
  for(let x=0;x<width;x++)for(let y=0;y<height;y++){
    const tileCenter=mapPoint(x+.5,y+.5,lot,turn),mx=Math.floor(tileCenter.x),my=Math.floor(tileCenter.y);
    const h=hash(mx,my),edge=x===0||y===0||x===width-1||y===height-1;
    const zone=edge?2:((mx===8||mx===9||my===6)?0:1);
    const tint=palettes[zone][Math.floor(h*5)];tile(g,x,y,1,1,tint,'#8399a6');
    gridLine(g,x+.02,y+.025,x+.98,y+.025,'#e1e2ce',.95);
    gridLine(g,x+.025,y+.02,x+.025,y+.98,'#d3ddd4',.8);
    gridLine(g,x+.1,y+.98,x+.95,y+.98,'#94a9b0',.65);
    if((x+y)%2===0)gridLine(g,x+.5,y+.045,x+.5,y+.96,'#aec0c3',.65);
    else gridLine(g,x+.05,y+.5,x+.95,y+.5,'#adbdc1',.65);
    for(let f=0;f<19;f++){
      const p=project(x+.06+.88*hash(x*43+f,y*5),y+.07+.86*hash(x*17,y*37+f));
      g.fillStyle=f%3?'rgba(69,99,118,.17)':'rgba(251,244,207,.41)';
      g.fillRect(Math.round(p.x),Math.round(p.y),f%4===0?2:1,1);
    }
    if(edge&&((x+y)%2===0)){
      const cx=x+.5,cy=y+.5;
      tile(g,cx-.12,cy-.12,.24,.24,'#638795');
      tile(g,cx-.058,cy-.058,.116,.116,'#cfc796');
    }
  }
  // A double brass and blue perimeter inlay helps distinguish the editable land from the pier lip.
  for(const [inset,color,lineWidth] of [[.12,'#688a96',1.7],[.19,'#e3d5aa',1],[.26,'#859da5',1]]){
    poly(g,floorPoly(inset,inset,width-2*inset,height-2*inset),null,color,lineWidth);
  }
  const marker=viewPoint(8.2,6.1,lot,turn),center=project(marker.x,marker.y);
  g.save();g.translate(center.x,center.y);g.scale(1,HALF_H/HALF_W);
  g.strokeStyle='rgba(90,127,137,.53)';g.lineWidth=1.6;for(const r of [30,35,38]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  for(let i=0;i<8;i++){let a=i*Math.PI/4,r=i%2?21:29;let X=Math.cos(a),Y=Math.sin(a);
    poly(g,[{x:X*r,y:Y*r},{x:-Y*4,y:X*4},{x:0,y:0}],i%2?'#99aeb0':'#7d9aa2');
    poly(g,[{x:X*r,y:Y*r},{x:Y*4,y:-X*4},{x:0,y:0}],'#d7d2af');}
  g.restore();
  return {image:c,x:-offsetX,y:-offsetY};
}
function backdrop(w,h){
  const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w/2));c.height=Math.max(1,Math.ceil(h/2));const g=c.getContext('2d');
  const cw=c.width,ch=c.height, horizon=ch*.20;
  let grad=g.createLinearGradient(0,0,0,ch);grad.addColorStop(0,'#28465c');grad.addColorStop(.19,'#86a4a8');grad.addColorStop(.22,'#698b94');grad.addColorStop(.53,'#466d7a');grad.addColorStop(1,'#203e56');g.fillStyle=grad;g.fillRect(0,0,cw,ch);
  // Far shore and soft harbor lights frame the building, at a lower contrast than its tanks.
  for(let band=0;band<2;band++){
    g.beginPath();g.moveTo(-2,horizon+3);for(let x=-2;x<=cw+2;x+=2){const hill=5+4*Math.sin(x*.018+band*2.2)+2*Math.cos(x*.052)+Math.sin(x*.1)*1.6;g.lineTo(x,(horizon-hill*(1-band*.38)+band*2)|0);}g.lineTo(cw+2,horizon+4);g.closePath();g.fillStyle=band?'#627e85':'#849699';g.fill();
  }
  for(let i=0;i<cw/6;i++){const x=hash(i,81)*cw,y=horizon-1-hash(i,94)*3;if(i%6===0){g.fillStyle='#d2c797';g.fillRect(x|0,y|0,2,1);}}
  const waterLines=Math.round(cw*ch/49);
  for(let i=0;i<waterLines;i++){
    let y=horizon+hash(i,8)*(ch-horizon);let x=hash(i,4)*cw;let depth=(y-horizon)/(ch-horizon);
    let len=(1+hash(i,46)*8)*(depth+.4);
    g.fillStyle=['rgba(167,199,192,.26)','rgba(185,204,183,.17)','rgba(35,72,91,.29)','rgba(109,163,171,.33)'][i%4];
    g.fillRect(x|0,y|0,Math.max(1,len|0),1+(i%28===0?1:0));
  }
  return c;
}
const artSpec={
  tiny:{width:.88,fy:.36,slope:.27,amp:.075,range:[.08,.60]},
  small:{width:.99,fy:.36,slope:.27,amp:.075,range:[.08,.60]},
  medium:{width:1.08,fy:.37,slope:.24,amp:.085,range:[.08,.82]},
  round:{width:.72,fy:.52,slope:0,amp:.12,range:[.12,.88]},
  plant:{width:.92},bench:{width:.96},sign:{width:.56},
  lamp:{width:.32},wall:{width:1.02},wallTile:{width:1.02},door:{width:1.11},
  plantSmall:{width:.56},plantLarge:{width:1.18},trash:{width:.56}
};
function physicalBounds(e){
  if(shellStyle(e))return shellBounds(e);
  return isEdgeWall(e)?edgeBounds(e):{x:e.x,y:e.y,...rotatedSize(e)};
}
function itemRect(e,record){
  const {w,h}=rotatedSize(e);
  const center=project(e.x+w/2,e.y+h/2);
  const view=equipmentView(e.type,e.rot,e.doorStyle,isEdgeWall(e),e.finish);
  if(record?.shell){
    const b=shellBounds(e), origin=project(b.x,b.y), shape=record.shell;
    const y=origin.y+shape.top;
    return {x:origin.x+shape.left,y,w:shape.width,h:shape.height,originY:y,spriteHeight:shape.height,
      view:{key:view.key,flip:false,shear:0}};
  }
  if(openVenues.has(e.type)){
    // Open furniture seldom fills its rectangular parcel. Its projected world
    // origin keeps each register, seat and doorway on its own floor position.
    const origin=project(e.x,e.y),shape=fixtureProjection(e.type,e.rot);
    const y=origin.y+shape.top;
    return {x:origin.x+shape.left,y,w:shape.width,h:shape.height,originY:y,spriteHeight:shape.height,view};
  }
  if(isEdgeWall(e)){
    const b=edgeBounds(e), origin=project(b.x,b.y), shape=wallProjection(e.type,e.rot,CATALOG[e.type].height,e.finish);
    const originY=origin.y+shape.top;
    return {x:origin.x+shape.left,y:originY,w:shape.width,h:shape.height,originY,spriteHeight:shape.height,view};
  }
  if(e.type==='large'){
    // The front and short return of the painted reef share the four-by-two footprint.
    const origin=project(e.x,e.y);
    const originY=origin.y-68;
    return {x:center.x-108,y:originY,w:216,h:158,originY,spriteHeight:158,view};
  }
  if(isJoint(e.type)){
    // Shared world-space registration keeps the water and rims continuous for every bend.
    const origin=project(e.x,e.y),originY=origin.y-38.5;
    return {x:origin.x-36,y:originY,w:72,h:70,originY,spriteHeight:70,view};
  }
  if(Object.hasOwn(gardenDesigns,e.finish) && record?.image?.height){
    // The small plinths fit a quarter tile. Give their silhouettes
    // enough pixels to keep the glasswork and leaves legible at 1×.
    const sh=e.subcell ? (e.type==='lamp'?45:23) : CATALOG[e.type].height*39;
    const sw=sh*record.image.width/record.image.height;
    const originY=center.y-sh+Math.min(w,h)*6;
    return {x:center.x-sw/2,y:originY,w:sw,h:sh,originY,spriteHeight:sh,view};
  }
  const sw=(w+h)*HALF_W*(artSpec[e.type]?.width??1);
  const image=record?.image;
  const sh=image?.width?sw*image.height/image.width:sw*.78;
  const top=record?.bounds?sw*record.bounds.top:-Math.abs(view.shear)*sw/2;
  const bottom=record?.bounds?sw*record.bounds.bottom:sh+Math.abs(view.shear)*sw/2;
  // Both a mirrored and an unmirrored image rest on the same footprint.
  const base=center.y+(w+h)*HALF_H*.5+2;
  const originY=base-bottom;
  return {x:center.x-sw/2,y:originY+top,w:sw,h:bottom-top,originY,spriteHeight:sh,view};
}
function glow(g,x,y,rx,ry,inner,outer='rgba(0,0,0,0)'){
  if(rx<=0||ry<=0)return;
  g.save();g.translate(x,y);g.scale(1,ry/rx);
  const glow=g.createRadialGradient(0,0,0,0,0,rx);glow.addColorStop(0,inner);glow.addColorStop(1,outer);g.fillStyle=glow;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();
}
function placeholder(g,e){
  // Immediately visible while the modular sprite is downloading.
  const {w,h}=rotatedSize(e);const base=floorPoly(e.x,e.y,w,h);
  const z=e.type==='wall'?45:tankTypes.has(e.type)?42:22;
  const up=base.map(p=>({x:p.x,y:p.y-z}));poly(g,up,tankTypes.has(e.type)?'#8cd7dc':'#b4a58b','#405767');
  for(const i of [1,2]){const j=(i+1)%4;poly(g,[up[i],up[j],base[j],base[i]],tankTypes.has(e.type)?(i===1?'#368fa7':'#3b84aa'):(i===1?'#947a66':'#8b7c71'),'#53656c');}
}
function drawDeepReefLife(g,e,t,state) {
  const fish=e.fish||[], seed=numericId(e.id), sec=t/1000;
  const face=(short,u,z)=>short ? {x:144+72*u,y:90-30*u-z} : {x:144*u,y:30+60*u-z};
  g.save();g.beginPath();
  for(const short of [false,true]){
    const points=[[.055,56],[.945,56],[.945,12],[.055,12]];
    points.forEach(([u,z],i)=>{const p=face(short,u,z);if(i)g.lineTo(p.x,p.y+68);else g.moveTo(p.x,p.y+68);});
    g.closePath();
  }
  g.clip();
  for(let i=0;i<9;i++){
    const phase=(sec*(.1+hash(i,seed)*.08)+hash(i,45))%1;
    const pt=face(i%3===2,.08+.84*hash(i,seed+22)+.008*Math.sin(sec+i),11+47*phase);
    g.strokeStyle='#b9fdff88';g.lineWidth=.7;g.beginPath();g.arc(pt.x,pt.y+68,1.1+phase,0,Math.PI*2);g.stroke();
  }
  for (let i=0;i<Math.min(fish.length,24);i++) {
    const species=typeof fish[i]==='string'?fish[i]:fish[i].species;
    const pose=panelSwimmer(species,seed+i*31,sec);
    if(!pose)continue;
    const short=i%3===2;
    const pt=face(short,.5+.40*pose.along,17+34*pose.level);
    const length=(short?29:38)*pose.length*(1-.2*hash(i,8));
    drawOverviewFish(g,species,pose.bearing,pose.phase,pt.x,pt.y+68,length,displayCoat(state,e.id,species,i,fish));
  }
  g.restore();
}
function drawTankLife(g,e,rect,now,state){
  const overallAlpha=g.globalAlpha;
  const st=artSpec[e.type];if(!st?.range)return;
  g.save();
  const w=rect.w,h=rect.spriteHeight,seed=numericId(e.id),fish=e.fish||[];
  const [lo,hi]=st.range;
  const top=x=>(st.fy+st.slope*x-st.amp-.045)*h;
  const bottom=x=>(st.fy+st.slope*x+st.amp+.055)*h;
  const xp=x=>x*w;
  if(e.type!=='round'){
    // The rectangular water plane has its own narrow quadrilateral under the tank's rim.
    const wide=(e.type==='small'||e.type==='tiny')?.22:e.type==='medium'?.12:.065;
    const startX=e.type==='small'?.4:.17;
    const rightY=e.type==='large'?.22:e.type==='medium'?.25:.27;
    g.save();
    poly(g,[{x:w*startX,y:h*.038},{x:w*.92,y:h*rightY},{x:w*(1-startX),y:h*(rightY+wide)},{x:w*.07,y:h*(.038+wide)}],null);g.clip();
    for(let i=0;i<13;i++){
      const u=(now*.00005*(i%3+1)+hash(seed,i+10))%1, band=hash(i,seed+2);
      const xx=w*(.04+.94*u), yy=h*(.032+rightY*u+wide*band);
      const alpha=.25+.23*Math.sin(u*Math.PI);
      line(g,{x:xx,y:yy},{x:xx+3+i%7,y:yy+.65+i%2},'rgba(208,255,249,'+alpha+')',.85);
    }
    g.restore();
  }
  poly(g,[{x:xp(lo),y:top(lo)},{x:xp(hi),y:top(hi)},{x:xp(hi),y:bottom(hi)},{x:xp(lo),y:bottom(lo)}],null);
  g.clip();
  // Caustic specks on glass and two staggered bubble columns per display.
  for(let j=0;j<14;j++){
    const sx=lo+.025+hash(seed+j,57)*(hi-lo-.05),phase=(now*(.000072+hash(j,9)*.00007)+hash(seed,j))%1;
    const x=sx*w+Math.sin(phase*10+j)*1.6,y=bottom(sx)-(bottom(sx)-top(sx))*phase;
    const r=j%4===0?1.35:.65;g.globalAlpha=overallAlpha*(.35+.27*Math.sin(phase*Math.PI));
    g.strokeStyle='#c6fff7';g.lineWidth=.7;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
    if(j%4===0){g.fillStyle='#e2fefa';g.fillRect(Math.round(x-.5),Math.round(y-1),1,1);}
  }
  g.globalAlpha=overallAlpha;
  const t=now/1000;
  for (let i=0;i<Math.min(fish.length,18);i++) {
    const species=typeof fish[i]==='string'?fish[i]:fish[i].species;
    const pose=panelSwimmer(species,seed+i*31,t);
    if(!pose)continue;
    const length=w*pose.length*(e.type==='round'?.34:.29)*(1-hash(i,15)*.20);
    const amp=Math.max(0,((hi-lo)*w-length-3)/2);
    const sx=(lo+hi)/2+pose.along*amp/w;
    const surface=top(sx),bed=bottom(sx);
    const margin=Math.min((bed-surface)*.45,length*(FISH_FORMS[species].height*.50+.05));
    const sy=bed-margin-(bed-surface-2*margin)*pose.level;
    g.save();
    g.translate(sx*w,sy);
    // Cancel the panel shear so the free-swimming body retains its true shape.
    g.transform(1,rect.view.flip?rect.view.shear:-rect.view.shear,0,1,0,0);
    drawOverviewFish(g,species,pose.bearing,pose.phase,0,0,length,displayCoat(state,e.id,species,i,fish));
    g.restore();
  }
  g.restore();
}
function drawAccentedTile(g,e){
  tile(g,e.x+.02,e.y+.02,.96,.96,'#7897a4','#a9bfc0');tile(g,e.x+.09,e.y+.09,.82,.82,'#7695a9','#d3c899');tile(g,e.x+.19,e.y+.19,.62,.62,'#8ca8b0','#617e91');
  tile(g,e.x+.35,e.y+.35,.30,.30,'#ddc594');tile(g,e.x+.43,e.y+.43,.14,.14,'#578299');
}
const isSurface=item=>CATALOG[item.type]?.layer==='floor';
function drawSurface(g,e){
  if(floorFinishes.includes(e.finish||e.type)){
    const p=project(e.x,e.y);
    g.save();g.transform(HALF_W/48,HALF_H/48,-HALF_W/48,HALF_H/48,p.x,p.y);
    const staff=e.backyard && !e.finish && e.type==='floorSlate';
    g.drawImage(staff?staffFloor(e.rot):floorTexture(e.finish||e.type,e.rot),0,0);g.restore();return;
  }
  if(e.type!=='path'){drawAccentedTile(g,e);return;}
  const turn=positiveRotation(e.rot);
  const corner=(u,v)=>{
    const x=[u,1-v,1-u,v][turn],y=[v,u,1-v,1-u][turn];
    return project(e.x+x,e.y+y);
  };
  poly(g,floorPoly(e.x,e.y), '#918a77');
  // Stagger three courses of half-length sandstone pavers. Quarter turns follow the facility.
  for(let row=0;row<3;row++){
    const joints=row===1?[0,.25,.75,1]:[0,.5,1];
    for(let i=1;i<joints.length;i++){
      const a=joints[i-1]+.012,b=joints[i]-.012,c=row/3+.016,d=(row+1)/3-.016;
      const tint=['#b9ab86','#c4b493','#b3a782'][(row+i)%3];
      poly(g,[corner(a,c),corner(b,c),corner(b,d),corner(a,d)],tint);
      line(g,corner(a,c),corner(b,c),'#d1c4a5',.72);
    }
  }
}
function drawJointFish(g,item,items,seconds,viewTurn,state){
  for(const fish of jointSwimmers(items,item,seconds,jointSwimClock)){
    const pos=viewPoint(fish.x,fish.y,unit,viewTurn),delta=viewPoint(fish.dx,fish.dy,zero,viewTurn);
    const p=project(pos.x,pos.y),size=24*FISH_FORMS[fish.species].length;
    const z=8+20*jointWaterLevel(fish.species,fish.seed,seconds);
    const bearing=Math.atan2(delta.x-delta.y,-delta.x-delta.y);
    drawOverviewFish(g,fish.species,bearing,fish.phase,36+p.x,38.5+p.y-z,size,displayCoat(state,fish.ownerId,fish.species,fish.speciesIndex));
  }
}
function spriteShape(g,e,rect,record,t,life=true,items=null,seconds=0,worldItem=e,turn=0,state){
  if(!record?.image?.width){placeholder(g,e);return;}
  const {view,w,spriteHeight}=rect;
  const origin=equipmentPoint(view,0,0,w),sign=view.flip?-1:1;
  g.save();g.transform(sign,sign*view.shear,0,1,rect.x+origin.x,rect.originY+origin.y);
  g.drawImage(record.image,0,0,w,spriteHeight);
  if(isEdgeWall(e) && life && e.type==='wallTank' && e.fish?.length){
    const shape=wallProjection(e.type,e.rot,CATALOG[e.type].height,e.finish);
    g.save();g.transform(...shape.matrix);g.drawImage(wallFaceTexture(worldItem,t/1000,state),0,0);g.restore();
  }else if(!isEdgeWall(e) && (e.type==='wall'||e.type==='wallTile'))drawWallFitting(g,e,rect);
  if(life&&isJoint(e.type))drawJointFish(g,worldItem,items,seconds,turn,state);
  else if(life&&e.type==='large')drawDeepReefLife(g,e,t,state);
  else if(life&&tankTypes.has(e.type))drawTankLife(g,e,rect,t,state);
  if(life&&e.type==='lamp'){
    const radius=e.finish?15+2*Math.sin(t*.002+e.x-e.y):18;
    glow(g,w/2,spriteHeight*.23,radius,radius+1,e.finish==='medusa'?'rgba(114,251,255,.42)':'rgba(255,222,149,.38)');
  }
  g.restore();
}
// Wall-mounted brass sconces, wave panels and whale pennants follow the wall's transform.
function drawWallFitting(g,e,rect){
  const id=numericId(e.id),slot=id%5;if(slot===0)return;
  g.save();
  g.scale(rect.w/100,rect.spriteHeight/100);g.transform(1,.29,0,1,41,16);
  const p=(coords,c)=>poly(g,coords.map(([x,y])=>({x,y})),c);
  const r=(x,y,cw,ch,col)=>{g.fillStyle=col;g.fillRect(x,y,cw,ch);};
  if(slot===1||slot===4){
    p([[-10,0],[10,0],[10,42],[1,37],[-10,42]],'#25344d');
    p([[-8,1],[8,1],[8,38],[1,34],[-8,39]],slot===1?'#304e7b':'#2c6376');
    r(-8,2,2,36,'#a99b73');r(7,2,1,34,'#627b87');r(-12,-1,24,2,'#6f5946');r(-13,-2,26,1,'#e5c88e');
    // Tiny original whale with a split tail and a light belly.
    p([[-7,17],[-3,14],[2,14],[5,12],[7,12],[6,15],[8,16],[5,17],[3,20],[0,21],[-5,20]],'#c2e3df');
    r(-5,19,6,1,'#8abfc6');r(-5,16,1,1,'#334c64');r(-4,10,1,3,'#96dce0');r(-6,10,2,1,'#96dce0');
    for(const [x,y] of [[-4,26],[0,25],[4,27]])r(x,y,2,1,'#91bec8');
  }else if(slot===2){
    glow(g,0,17,17,19,'rgba(255,208,101,.59)');
    r(-3,2,6,5,'#716254');r(-1,5,2,7,'#8b7149');p([[-6,12],[0,8],[6,12],[5,23],[2,26],[-4,23]],'#354357');
    p([[-4,13],[3,13],[3,22],[-2,22]],'#ffde86');r(-2,14,3,6,'#fff3bc');r(0,12,1,12,'#9e7953');r(-6,11,12,2,'#b59562');
  }else{
    r(-12,10,25,13,'#7d786c');r(-11,11,23,11,'#c2aa77');r(-10,12,21,9,'#38687f');
    p([[-9,19],[-5,16],[-2,17],[2,15],[6,16],[10,14],[10,20],[-9,20]],'#73acb1');r(-6,14,5,1,'#f2d7a4');
  }
  g.restore();
}
function hitAlpha(record,rect,p){
  if(p.x<rect.x||p.x>rect.x+rect.w||p.y<rect.y||p.y>rect.y+rect.h)return false;
  const local=equipmentLocalPoint(rect.view,p.x-rect.x,p.y-rect.originY,rect.w);
  if(local.x<0||local.x>rect.w||local.y<0||local.y>rect.spriteHeight)return false;
  if(!record?.mask)return true;
  const x=clamp(Math.floor(local.x/rect.w*record.mw),0,record.mw-1);
  const y=clamp(Math.floor(local.y/rect.spriteHeight*record.mh),0,record.mh-1);
  return record.mask[y*record.mw+x]>65;
}
function fetchArt() {
  const records=new Map();
  let revision=0;
  function measure(record,key) {
    const img=record.image,c=document.createElement('canvas');
    c.width=96;c.height=clamp(Math.round(96*img.height/img.width),24,240);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0,c.width,c.height);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    const mask=new Uint8Array(c.width*c.height),aspect=img.height/img.width;
    const shear=edgeSlope[key]===undefined?0:HALF_H/HALF_W-edgeSlope[key];
    let top=Infinity,bottom=-Infinity;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const index=y*c.width+x;
      mask[index]=rgba[index*4+3];
      if(mask[index]<=16)continue;
      const left=(x/c.width-.5)*shear,right=((x+1)/c.width-.5)*shear;
      top=Math.min(top,y/c.height*aspect+Math.min(left,right));
      bottom=Math.max(bottom,(y+1)/c.height*aspect+Math.max(left,right));
    }
    if(Number.isFinite(top))record.bounds={top,bottom};
    Object.assign(record,{mask,mw:c.width,mh:c.height});
    revision++;
  }
  return {
    get revision(){return revision;},
    shell(kind,rot,height){
      const key='shell-'+kind+'-'+rot;
      if(!records.has(key)){
        const shell=shellProjection(kind,rot,height), record={shell,image:shell.image};
        measure(record,key);records.set(key,record);
      }
      return records.get(key);
    },
    furniture(type,rot,group){
      const key=type+'-'+rot+'-furniture-'+group;
      if(!records.has(key)){
        const record={image:fixtureProjection(type,rot,group).image};
        measure(record,key);records.set(key,record);
      }
      return records.get(key);
    },
    get(type,rot,doorStyle,mask=0,edge,finish){
      const key=equipmentArtKey(type,rot,doorStyle,edge,finish)+(mask?'-ports-'+mask:'');
      if(!records.has(key)){
        const record={};records.set(key,record);
        record.image=generatedSprite(type,rot,doorStyle,mask,edge,finish);
        if(record.image){
          measure(record,key);
        }else{
          record.image=new Image();
          record.image.onload=()=>measure(record,key);
          record.image.src=equipmentAsset(type,rot,doorStyle,edge,finish);
        }
      }
      return records.get(key);
    }
  };
}
function overlap(a,b){return a.x+a.w>b.x&&b.x+b.w>a.x&&a.y+a.h>b.y&&b.y+b.h>a.y;}
// Only plain wall sections may reveal a figure in observation mode. Samples on
// both sides of the silhouette distinguish a covered head and body from a touch at the edge.
function coversFigure(obstacle, figure) {
  if (!obstacle.rec?.mask || !overlap(obstacle.rect, figure.rect)) return false;
  const {x,y,w,h}=figure.rect;
  const covered=(dx,dy)=>hitAlpha(obstacle.rec,obstacle.rect,{x:x+w*dx,y:y+h*dy});
  return covered(.5,.29) && covered(.5,.62) && covered(.37,.48) && covered(.63,.48);
}
const isPlainWall=item=>item.type==='wallTile' || item.type==='wall';
export function wallRevealOpacity(obstacle, figuresBehind) {
  if (!isPlainWall(obstacle.item)) return 1;
  return figuresBehind.some(figure=>coversFigure(obstacle,figure)) ? .6 : 1;
}
function drawOrder(entries){
  // A person's foot can be in front of a tank's long face while still behind its centre in screen Y.
  // Use floor footprint separation only for projected images which can visibly occlude one another.
  const edges=entries.map(()=>[]),indegree=new Uint16Array(entries.length);
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
    const a=entries[i],b=entries[j];if(!overlap(a.rect,b.rect))continue;
    const before=a.x+a.w<=b.x+.015||a.y+a.h<=b.y+.015;
    const after=b.x+b.w<=a.x+.015||b.y+b.h<=a.y+.015;
    if(before===after)continue;
    const source=before?i:j,target=before?j:i;edges[source].push(target);indegree[target]++;
  }
  const indices=entries.map((_,i)=>i).sort((a,b)=>entries[a].depth-entries[b].depth||a-b),result=[],used=new Uint8Array(entries.length);
  for(let count=0;count<entries.length;count++){
    let n=indices.find(i=>!used[i]&&!indegree[i]);if(n===undefined)n=indices.find(i=>!used[i]);
    used[n]=1;result.push(entries[n]);for(const to of edges[n])if(indegree[to])indegree[to]--;
  }
  return result;
}
function visitorEntry(v,fraction,lot,turn){
  const blend=(p,q)=>Number.isFinite(p)?p+(q-p)*fraction:q;
  const {x,y}=viewPoint(blend(v.prevX,v.x),blend(v.prevY,v.y),lot,turn);
  const pt=project(x,y),child=visitorIsChild(v);
  const direction=directions[(directions.indexOf(v.direction)+turn)&3];
  const screenLeft=direction==='west'||direction==='south',back=direction==='west'||direction==='north';
  const face=back?(screenLeft?'backLeft':'back'):(screenLeft?'left':'right');
  const step=(v.phase==='watch'||v.phase==='using')?0:(Math.floor((v.gait??(x+y))*6)%4+4)%4;
  const individual=visitorSprite(v,step,face);
  const scale=child ? .93 : 1.22,sw=26*scale,sh=42*scale;
  const rect={x:pt.x-sw*.5,y:pt.y-sh+2,w:sw,h:sh};
  return {v,x:x-.08,y:y-.08,w:.16,h:.16,pt,rect,image:individual.image,depth:x+y};
}
function staffEntry(person,state,lot,turn){
  const pose=staffPose(person,state);if(!pose)return null;
  const {x,y}=viewPoint(pose.x,pose.y,lot,turn),pt=project(x,y);
  const direction=directions[(directions.indexOf(person.work.direction)+turn)&3];
  const face={east:'right',south:'left',west:'backLeft',north:'back'}[direction];
  const image=staffSprite(person,person.work.action,pose.frame,face);
  const h=55,w=h*image.width/image.height;
  return {person,pt,image,x:x-.09,y:y-.09,w:.18,h:.18,depth:x+y,
    rect:{x:pt.x-w/2,y:pt.y-h+2,w,h}};
}
function bubble(g,x,y,emotion,scale){
  const text=emotion||'♪';
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
  const colors=text==='!'||text==='…'?['#543e51','#fff0cc','#a2614f']:['#285469','#fff9de','#278887'];
  g.fillStyle='rgba(28,47,58,.35)';g.fillRect(-8,-7,19,14);
  g.fillStyle=colors[0];g.fillRect(-10,-6,21,10);g.fillRect(-8,-8,17,14);g.fillRect(-5,5,5,3);
  g.fillStyle=colors[1];g.fillRect(-9,-5,19,8);g.fillRect(-7,-7,15,12);g.fillRect(-4,4,3,2);
  g.fillStyle=text==='♥'?'#d97883':colors[2];g.textAlign='center';g.textBaseline='middle';g.font='bold 12px sans-serif';g.fillText(text,0,-.3);g.restore();
}
// Match the device pixel grid on phones. Bound the backing store on tablets
// and large monitors without changing the camera or pointer coordinate space.
export function mapPixelRatio(w,h,dpr) {
  return Math.min(dpr||1,3,Math.max(1,Math.sqrt(2200000/Math.max(1,w*h))));
}
// The draft bar takes space away from the floor on short screens. Magnify small
// tiles about the current view centre, then pan only enough to expose the ghost.
export function placementFrame(base,width,height,box,subcell=false){
  const target=subcell ? 1.15 : .95;
  const wanted=clamp(target/base.scale,1,subcell ? 1.7 : 1.5);
  return revealDraft(base,width,height,box,base.scale*wanted);
}

function revealDraft(base,width,height,box,preferredScale=base.scale){
  const margin=Math.min(18,height*.1,width*.1);
  const fit=box?Math.min((width-2*margin)/box.w,(height-2*margin)/box.h):Infinity;
  const scale=Math.min(preferredScale,fit);
  const ratio=scale/base.scale;
  let x=width/2+(base.x-width/2)*ratio,y=height/2+(base.y-height/2)*ratio;
  if(box){
    x=clamp(x,margin-box.x*scale,width-margin-(box.x+box.w)*scale);
    y=clamp(y,margin-box.y*scale,height-margin-(box.y+box.h)*scale);
  }
  return {x,y,scale};
}

export function createScene(canvas,{getState,getView,onPick,onCell,canPaint,onStroke,onVisitor,onAdvisor,onPort,onStaff,onZoom,onOverlap,onWallMountPick}){
  const g=canvas.getContext('2d',{alpha:false}),assets=fetchArt();
  let cameraTurn=0;
  let floor=null,floorKey='';
  let framedState=null,framedVersion=-1,framedAssets=0,plotTop=0;
  let bg=null,grass=null,width=0,height=0,pixelRatio=1,cam={x:0,y:0,scale:1};
  let panX=0,panY=0,localZoom=1,active=[],prevTime=0,anim=0;
  let focus=null,manualDraft=null;
  let wallOpacity=null;
  const pointers=new Map();let pinch=null;
  let draftCache={key:'',checkedAt:0,valid:false};
  canvas.style.touchAction='none';
  function cancelGestures(){
    if([...pointers.values()].some(q=>q.painting))onStroke?.('cancel');
    for(const id of pointers.keys()) releasePointer(canvas,id);
    pointers.clear();
    pinch=null;
  }
  onViewportChange(cancelGestures);
  window.addEventListener('blur',cancelGestures);
  function measure(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=mapPixelRatio(w,h,window.devicePixelRatio);if(w===width&&h===height&&dpr===pixelRatio)return;
    cancelGestures();
    focus=null;
    width=w;height=h;pixelRatio=dpr;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    bg=width&&height?backdrop(width,height):null;
    return true;
  }
  function camera(){
    const b=getView()||{},state=getState();
    const lot=landBounds(state),{w,h}=viewLot(lot,cameraTurn),worldW=(w+h)*HALF_W,worldH=(w+h)*HALF_H;
    const finished=state.mapKind!=='player';
    // Frame the high rear tank and the shop at the front of the promenade at 1×.
    // Leave room for the tallest rear sprite when fitting a developing parcel.
    if(!finished){
      const loaded=assets.revision;
      if(framedState!==state||framedVersion!==state.layoutVersion||framedAssets!==loaded){
        plotTop=-3.5*HALF_H;
        for(const e of state.items){
          if(!isSurface(e)){const item=viewEquipment(e,lot,cameraTurn);plotTop=Math.min(plotTop,itemRect(item,objectRecord(item,state.items,e)).y-6);}
        }
        framedState=state;framedVersion=state.layoutVersion;framedAssets=loaded;
      }
    }
    const galleryTop = finished ? -3.7 * HALF_H : plotTop;
    const galleryBottom = finished ? worldH * .91 : worldH + 32;
    const galleryHeight = galleryBottom - galleryTop;
    const fit = Math.min(width / (worldW * (finished ? .86 : 1.06)), height / galleryHeight);
    const z=(b.zoom||1)*(onZoom?1:localZoom),s=fit*z;
    const anchor=finished ? project(w*.51,h*.48) : project(w/2,h/2);
    const limitedX=clamp(panX,-worldW*s*.64,worldW*s*.64),limitedY=clamp(panY,-worldH*s*.74,worldH*s*.74);
    const normalY = (height - galleryHeight * fit) * .5 - galleryTop * fit;
    const originY = height * .52 + (normalY - height * .52) * z;
    cam={x:width*.50-anchor.x*s+limitedX,y:originY+limitedY,scale:s};
    const d=b.draft;
    // Keep the whole parcel in view when choosing a gate or a new room.
    // Manual zoom and the normal map pan are never overwritten by a preview.
    if(!d || !fit || d.kind==='room' || state.setupStage==='entrance' || d===manualDraft || Math.abs(z-1)>.001){
      panX=limitedX;panY=limitedY;
      focus=null;
      if(!d)manualDraft=null;
      return cam;
    }
    const placed=Number.isFinite(d.x)&&Number.isFinite(d.y)&&d.x>=0&&d.y>=0&&d.x<=lot.w&&d.y<=lot.h;
    if(focus?.tool!==d){
      const box=placed?draftBox(d,lot,state):null;
      focus={tool:d,frame:placementFrame(cam,width,height,box,d.subcell),fit,x:d.x,y:d.y,rot:d.rot};
    }else if(!pointers.size && (focus.x!==d.x || focus.y!==d.y || focus.rot!==d.rot)){
      // Never shift the floor beneath a brush stroke or fight a manual pan.
      if(placed && !canPaint?.())focus.frame=revealDraft(focus.frame,width,height,draftBox(d,lot,state));
      focus.x=d.x;focus.y=d.y;focus.rot=d.rot;
    }
    cam={...focus.frame};
    return cam;
  }
  function draftBox(d,lot,state){
    const e=viewEquipment(d,lot,cameraTurn),b=physicalBounds(e);
    const r=itemRect(e,objectRecord(e,state.items,d));
    const [top,right,bottom,left]=floorPoly(b.x,b.y,b.w,b.h);
    const x=Math.min(r.x,left.x),y=Math.min(r.y,top.y);
    return {x,y,w:Math.max(r.x+r.w,right.x)-x,h:Math.max(r.y+r.h,bottom.y)-y};
  }
  function objectRecord(item,items,worldItem,cut=false,staffRoom=false){
    if(isSurface(item))return null;
    const style=shellStyle(item,worldItem,cut,staffRoom);
    if(style)return assets.shell(style,item.rot,CATALOG[item.type].height);
    const ports=jointMask(items,worldItem);
    const mask=((ports<<cameraTurn)|(ports>>(4-cameraTurn)))&15;
    return assets.get(item.type,item.rot,item.doorStyle,mask,isEdgeWall(item),item.finish);
  }
  function previewLayout(state,view){
    const d=view.draft,staged=view.batchDrafts||[];
    if(!d||(!isJoint(d.type)&&!staged.some(e=>isJoint(e.type))))return state.items;
    const result=state.items.filter(e=>!d.id||e.id!==d.id);
    result.push(...staged);
    if(d.kind!=='remove'&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&
       !staged.some(e=>e.x===d.x&&e.y===d.y&&e.type===d.type&&e.rot===d.rot))result.push(d);
    return result;
  }
  function draw(t){
    measure();if(width<3||height<3)return;
    const state=getState(),view=getView()||{};if(!state)return;
    const dt=prevTime?Math.min(70,Math.max(0,t-prevTime)):0;prevTime=t;
    if(state.speed!==0)anim+=dt;
    const c=camera();g.setTransform(pixelRatio,0,0,pixelRatio,0,0);g.imageSmoothingEnabled=false;
    g.drawImage(bg,0,0,width,height);g.save();g.translate(c.x,c.y);g.scale(c.scale,c.scale);g.imageSmoothingEnabled=false;
    const lot=landBounds(state),land=viewLot(lot,cameraTurn),finished=state.mapKind!=='player';
    const visible={x:-c.x/c.scale-40,y:-c.y/c.scale-50,w:width/c.scale+80,h:height/c.scale+100};
    if(finished){
      const key=lot.w+'/'+lot.h+'/'+cameraTurn;
      if(key!==floorKey){floor=stageFloor(lot,cameraTurn);floorKey=key;}
      g.drawImage(floor.image,floor.x,floor.y);
    }else{
      grass??=meadowPattern(g);
      g.save();g.transform(...groundTransform(lot,cameraTurn));
      drawMeadow(g,meadowBounds(visible,lot,cameraTurn),grass);g.restore();
      drawParcelGrid(g,land.w,land.h,c.scale);
    }
    const staffTiles=new Set();
    for(const worldItem of state.items)if(isSurface(worldItem)){
      const item=viewEquipment(worldItem,lot,cameraTurn);
      if(item.backyard)staffTiles.add(worldItem.x+worldItem.y*lot.w);
      drawSurface(g,item);
    }
    const shu=residentShu(state,t);
    if(shu?.marks.length){
      g.save();g.transform(...groundTransform(lot,cameraTurn));
      for(const m of shu.marks){
        const pt=project(m.x,m.y),a=m.dx*2,b=m.dy*2;
        g.save();g.translate(pt.x,pt.y);
        g.transform(36*(a-b),15*(a+b),-36*(b+a),15*(a-b),0,0);
        g.globalAlpha=.56*Math.min(1,(4-shu.activeSeconds+m.time)/2);
        g.drawImage(pawStamp(),-.13,-.13,.26,.26);g.restore();
      }
      g.restore();
    }
    if(view.draft?.subcell)drawSmallGrid(g,land.w,land.h,c.scale);
    if(state.setupStage==='entrance'&&view.draft?.type==='door')drawEntranceCenters(g,land.w,land.h,c.scale);
    const previewItems=previewLayout(state,view);
    let entries=[];
    for(const worldItem of state.items){
      if(isSurface(worldItem)||!CATALOG[worldItem.type])continue;
      const item=viewEquipment(worldItem,lot,cameraTurn);
      const cut=worldItem.id!==view.selectedId && (!view.idleView || !!view.draft);
      const staffRoom=staffTiles.has(worldItem.x+worldItem.y*lot.w);
      const size=physicalBounds(item),rec=objectRecord(item,previewItems,worldItem,cut,staffRoom),rr=itemRect(item,rec);
      if(!overlap(visible,rr))continue;
      const pt=project(size.x+size.w/2,size.y+size.h/2);
      if(tankTypes.has(item.type))glow(g,pt.x,pt.y+11,(size.w+size.h)*16,(size.w+size.h)*6,'rgba(113,223,238,.41)');
      if(item.type==='lamp')glow(g,pt.x,pt.y,38,17,item.finish==='medusa'?'rgba(94,242,255,.56)':'rgba(255,218,133,.74)');
      if(!openVenues.has(item.type)){
        g.save();g.translate(5,3);poly(g,floorPoly(size.x+.035,size.y+.035,Math.max(.03,size.w-.07),Math.max(.03,size.h-.07)),'rgba(43,58,69,.23)');g.restore();
      }
      if(staffedFixtures.has(item.type) && state.staff?.length){
        const origin=project(item.x,item.y);
        for(const [group,local] of furnitureBounds(item.type,item.rot).entries()){
          const shape=fixtureProjection(item.type,item.rot,group),x=item.x+local.x,y=item.y+local.y;
          const rect={x:origin.x+shape.left,y:origin.y+shape.top,w:shape.width,h:shape.height,
            originY:origin.y+shape.top,spriteHeight:shape.height,view:rr.view};
          entries.push({item,worldItem,rec:assets.furniture(item.type,item.rot,group),x,y,w:local.w,h:local.h,
            rect,depth:x+y+(local.w+local.h)/2});
        }
      }else entries.push({item,worldItem,rec,...size,rect:rr,depth:size.x+size.y+(size.w+size.h)/2});
    }
    const fraction=state.speed===0?1:clamp(state.clockFraction??1,0,1);
    for(const v of state.visitors||[]){
      if(!Number.isFinite(v.x)||!Number.isFinite(v.y))continue;
      const ent=visitorEntry(v,fraction,lot,cameraTurn);if(!overlap(ent.rect,visible))continue;
      flatDisc(g,ent.pt.x,ent.pt.y+1,7.1,2.8,'rgba(37,54,68,.40)');entries.push(ent);
    }
    for(const person of state.staff||[]){
      const entry=staffEntry(person,state,lot,cameraTurn);
      if(!entry||!overlap(entry.rect,visible))continue;
      flatDisc(g,entry.pt.x,entry.pt.y+1,7.8,2.9,'rgba(37,54,68,.40)');
      entries.push(entry);
    }
    const guest=specialistActor(state,t);
    if(guest){
      const image=bodySprite(guest.id,guest);
      if(image){
        const {x,y}=viewPoint(guest.x,guest.y,lot,cameraTurn),pt=project(x,y);
        const h=54,w=h*image.width/image.height;
        const rect={x:pt.x-w/2,y:pt.y-h+2,w,h};
        if(overlap(rect,visible)){
          flatDisc(g,pt.x,pt.y+1,8.2,3,'rgba(37,54,68,.40)');
          entries.push({guest,smooth:true,pt,image,x:x-.08,y:y-.08,w:.16,h:.16,depth:x+y,rect});
        }
      }
    }
    if(shu){
      const pos=dogPlace(shu),nap=shu.trip?.phase==='sleep';
      const {x,y}=viewPoint(pos.x,pos.y,lot,cameraTurn),pt=project(x,y);
      if(nap)pt.y-=pos.height*33;
      const delta=viewPoint(shu.dx,shu.dy,zero,cameraTurn);
      const rect={x:pt.x-23,y:pt.y-36,w:46,h:46};
      if(overlap(rect,visible)){
        const frame=shu3DFrame(shu,delta.x-delta.y,delta.x+delta.y);
        const fallback=!frame&&(shu.trip?.bowl||nap||shu.idle);
        const image=fallback?outingSprite(shu,delta.x-delta.y,delta.x+delta.y):
          frame?.image || shuSprite(shu,delta.x-delta.y,delta.x+delta.y,c.scale*pixelRatio);
        if(fallback)Object.assign(rect,{x:pt.x-23,y:pt.y-35,w:46,h:37});
        if(frame){
          const scale=29/frame.pixelsPerUnit;
          rect.x=pt.x-frame.anchorX*scale;rect.y=pt.y-frame.anchorY*scale;
          rect.w=rect.h=frame.width*scale;
        }
        flatDisc(g,pt.x,pt.y+1,9,3,'rgba(37,54,68,.36)');
        entries.push({shu:true,smooth:!!frame,x:x-.12,y:y-.12,w:.24,h:.24,pt,rect,image,depth:x+y+(nap?.01:0)});
      }
    }
    if(view.debug){g.save();g.transform(...groundTransform(lot,cameraTurn));drawDebugFloors(g,state);g.restore();}
    const selected=state.items.find(e=>e.id===view.selectedId);
    if(selected&&!view.draft){const size=physicalBounds(viewEquipment(selected,lot,cameraTurn));
      poly(g,floorPoly(size.x-.018,size.y-.018,size.w+.036,size.h+.036),'rgba(252,226,143,.13)','#c58e47',3.7);
      poly(g,floorPoly(size.x-.018,size.y-.018,size.w+.036,size.h+.036),null,'#ffeaaa',1.8);}
    active=drawOrder(entries);
    const revealWalls=view.idleView && !view.draft && !selected;
    const figuresBehind=[];
    if(revealWalls)wallOpacity??=new WeakMap();
    else wallOpacity=null;
    for(const a of active){
      if(a.item){
        // During placement keep the tile grid legible through partitions, gates
        // and the near cutaway. The preview above them stays at normal opacity.
        const gate=isPartitionDoor(a.item.type)||a.item.type==='door'||a.item.type==='exit';
        if(view.draft && (isPlainWall(a.item)||gate)){
          const rear=a.item.facade&&(a.item.rot===0||a.item.rot===3);
          g.globalAlpha=rear?.82:gate?.42:.31;
        }else if(revealWalls && isPlainWall(a.item)){
          const target=wallRevealOpacity(a,figuresBehind);
          const before=wallOpacity.get(a.worldItem) ?? 1;
          const step=dt/240;
          const opacity=before+clamp(target-before,-step,step);
          if(opacity===1)wallOpacity.delete(a.worldItem);
          else wallOpacity.set(a.worldItem,opacity);
          g.globalAlpha=opacity;
        }
        spriteShape(g,a.item,a.rect,a.rec,anim,true,state.items,t/1000,a.worldItem,cameraTurn,state);
        g.globalAlpha=1;
      }else{
        if(a.smooth)g.imageSmoothingEnabled=true;
        g.drawImage(a.image,a.rect.x,a.rect.y,a.rect.w,a.rect.h);
        if(a.smooth)g.imageSmoothingEnabled=false;
        if(revealWalls)figuresBehind.push(a);
      }
    }
    drawAmbientLight(g,state,visible.x,visible.y,visible.w,visible.h);
    const pickScale=Math.max(.83,Math.min(1.3,1/c.scale));
    for(const e of active){
      if(e.guest&&!view.draft){
        const bx=e.pt.x,by=e.rect.y-9*pickScale;
        g.save();g.translate(bx,by);g.scale(pickScale,pickScale);
        const w=10+e.guest.name.length*10;
        g.fillStyle='#562f24';g.fillRect(-w/2,-9,w,17);
        g.fillStyle='#ffe29a';g.fillRect(1-w/2,-8,w-2,15);
        g.fillStyle='#37281c';g.font='bold 10px sans-serif';g.textAlign='center';
        g.fillText(e.guest.name,0,3);
        g.restore();
        e.tag={x:bx,y:by,w:Math.max(36/c.scale,w*pickScale),h:Math.max(27/c.scale,17*pickScale)};
      }
      if(e.v?.phase==='watch'||e.v?.phase==='using'){
      const bx=e.pt.x+4,by=e.rect.y-(8*pickScale)-Math.sin(anim*.002+numericId(e.v.id))*.85;
      bubble(g,bx,by,e.v.emotion,pickScale);
      e.bubble={x:bx,y:by,r:Math.max(13*pickScale,12/c.scale)};
    }}
    if(view.debug){g.save();g.transform(...groundTransform(lot,cameraTurn));drawDebugRoutes(g,state);g.restore();}
    if(view.draft){
      const staged=view.batchDrafts;
      if(staged?.length){
        staged.forEach((piece,index)=>{
          const queued=index<staged.length-1 || view.draft.x===null;
          drawDraft(g,state,piece,anim,previewItems,view.batchProblems?.[index] || '',queued);
        });
      }else drawDraft(g,state,view.draft,anim,previewItems,null);
      if(view.accessMarks?.length)drawAccessMarks(g,view.accessMarks,lot,cameraTurn,c.scale);
    }
    g.restore();
    if(!view.draft && !view.debug){
      drawAdmissionPops(g,state,t,c,desk=>itemRect(viewEquipment(desk,lot,cameraTurn)));
    }
  }
  function drawDraft(ctx,s,d,now,previewItems,placementProblem,queued=false){
    const original=d.id ? s.items.find(e=>e.id===d.id)||s.stock?.find(e=>e.id===d.id) : null;
    const worldItem=original?{...original,...d,type:d.type||original.type}:d;
    if(!CATALOG[worldItem.type]||!Number.isFinite(worldItem.x)||!Number.isFinite(worldItem.y))return;
    const obj=viewEquipment(worldItem,landBounds(s),cameraTurn);
    // Path validity is shared with commitBuild. Recheck immediately on edits and periodically
    // while a live visitor might have stepped into the proposed footprint.
    let ok=!placementProblem;
    if(placementProblem==null){
      const key=[d.kind,d.id,d.type,d.x,d.y,d.rot,s.layoutVersion,s.cash].join('/');
      const stamp=performance.now();
      if(draftCache.key!==key||stamp-draftCache.checkedAt>150){
        draftCache={key,checkedAt:stamp,valid:!validateBuild(s,d)};
      }
      ok=draftCache.valid;
    }
    const color=ok?(queued?'#9fd4cd':'#87ffe4'):'#ff9b91';
    const size=physicalBounds(obj),rec=objectRecord(obj,previewItems,worldItem),r=itemRect(obj,rec);
    const points=floorPoly(size.x,size.y,size.w,size.h);
    poly(ctx,points,ok?'rgba(59,210,179,.35)':'rgba(211,87,88,.35)',color,2.7);
    if(isSurface(obj)){ctx.save();ctx.globalAlpha=.68;drawSurface(ctx,obj);ctx.restore();}
    else {
      ctx.save();ctx.globalAlpha=.52;spriteShape(ctx,obj,r,rec,now,false);ctx.restore();
    }
    if(queued)return;
    // Outline above the transparent sprite at a constant width in screen pixels.
    const px=1/cam.scale;
    ctx.save();ctx.lineJoin='round';
    poly(ctx,points,null,'#102d40',4*px);
    poly(ctx,points,null,color,2*px);
    for(const p of points){
      ctx.fillStyle='#102d40';ctx.fillRect(p.x-3*px,p.y-3*px,6*px,6*px);
      ctx.fillStyle=color;ctx.fillRect(p.x-2*px,p.y-2*px,4*px,4*px);
    }
    // Make the active half-tile stand out against a tall tank or busy floor.
    if(getView().stepping && d.subcell){
      const tip=project(size.x+size.w/2,size.y+size.h/2);
      ctx.translate(tip.x,tip.y);
      ctx.scale(px,px);
      poly(ctx,[{x:-4,y:-30},{x:4,y:-30},{x:4,y:-21},{x:10,y:-21},
        {x:0,y:-10},{x:-10,y:-21},{x:-4,y:-21}],ok?'#ffdf75':'#ffa29b','#102d40',2);
    }
    ctx.restore();
    if(isEdgeWall(obj))return;
    if(isJoint(obj.type)){
      for(const {side,other} of jointLinks(previewItems,worldItem)){
        const edge=(side+cameraTurn)&3,a=points[edge],b=points[(edge+1)&3];
        const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2-31};
        flatDisc(ctx,mid.x,mid.y,5,3,other?'#1f746f':'#5c5452');
        flatDisc(ctx,mid.x,mid.y,3,1.7,other?'#93ffcf':'#ffe19e');
      }
      return;
    }
    if((obj.type==='door'||obj.type==='exit')&&d.kind!=='remove'){
      // Inward travel is local +Y. Keep the arrow beyond the door so its jambs never hide it.
      const directions=[[0,1],[-1,0],[0,-1],[1,0]];
      const [dx,dy]=directions[positiveRotation(obj.rot+(obj.type==='exit'?2:0))];
      const cx=obj.x+.5,cy=obj.y+.5;
      const pt=(forward,side)=>project(cx+dx*forward+dy*side,cy+dy*forward-dx*side);
      poly(ctx,[pt(.62,-.09),pt(1.04,-.09),pt(1.04,-.24),pt(1.39,0),pt(1.04,.24),pt(1.04,.09),pt(.62,.09)],'#ffe3a2','#594d3b',1.4);
      return;
    }
    // Mark the front edge of orientable fixtures in the rotated camera.
    if(isSurface(obj)||d.kind==='remove'||obj.subcell||obj.type==='round')return;
    const edge=(positiveRotation(obj.rot)+2)%4;
    const pp=points[edge],nn=points[(edge+1)%4];
    const p={x:(pp.x+nn.x)/2,y:(pp.y+nn.y)/2};
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(nn.y-pp.y,nn.x-pp.x));
    ctx.scale(px,px);ctx.lineJoin='round';
    poly(ctx,[{x:-7,y:-2},{x:0,y:-10},{x:7,y:-2}],ok?'#ffe59c':color,'#102d40',1.8);
    ctx.restore();
  }
  function drawDebugFloors(ctx,s){
    const {w,h}=landBounds(s);
    const step=s.items.some(e=>e.subcell)?.5:1;
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
      const open=directorFits(s,x+step/2,y+step/2);poly(ctx,floorPoly(x+.025,y+.025,step-.05,step-.05),open?'rgba(76,226,179,.26)':'rgba(250,95,102,.48)',open?'#4fbaab88':'#b4455dbb',.8);
    }
  }
  function drawDebugRoutes(ctx,s){
    for(const e of s.items){
      if(isSurface(e))continue;
      if(isEdgeWall(e)){
        const b=edgeBounds(e);poly(ctx,floorPoly(b.x,b.y,b.w,b.h),'#f8bd6c99','#ffbe68',1);continue;
      }
      const side=e.subcell?.5:1;
      for(const p of cells(e,'occupy'))poly(ctx,floorPoly(p.x+.035,p.y+.035,side-.07,side-.07),null,'#ffbe68bb',.9);
      const size=rotatedSize(e),contact=project(e.x+size.w/2,e.y+size.h/2);flatDisc(ctx,contact.x,contact.y,2.4,1.5,'#efd5ff');
      for(const p of usePositions(s,e)){const a=project(p.x+.5,p.y+.5);flatDisc(ctx,a.x,a.y,2.7,1.7,'#d9ffff');}
    }
    const routes=s.visitors||[];
    for(const v of routes){let prev=project(v.x,v.y);flatDisc(ctx,prev.x,prev.y,3,2,'#ffec76');for(const node of v.path||[]){const p=project(node.x+.5,node.y+.5);line(ctx,prev,p,'#203d65',2.8);line(ctx,prev,p,'#91f8ff',1.3);prev=p;}}
  }
  function worldPoint(p){return {x:(p.x-cam.x)/cam.scale,y:(p.y-cam.y)/cam.scale};}
  function mountWallAt(p){
    const w=worldPoint(p);
    return active.findLast(a=>a.worldItem?.type==='wallTile' && isEdgeWall(a.worldItem) && hitAlpha(a.rec,a.rect,w))?.worldItem;
  }
  function selectAt(p){
    const w=worldPoint(p);const v=getView()||{};
    const cell=gridPoint(p);
    const frontFirst=[...active].reverse();
    if(v.draft){
      if(v.draft.mountOnly && onWallMountPick){
        const mount=mountWallAt(p);
        if(mount){onWallMountPick(mount.id);return;}
      }
      onCell?.(Math.floor(cell.x),Math.floor(cell.y),cell);return;
    }
    for(const a of frontFirst)if(a.bubble&&Math.hypot(w.x-a.bubble.x,w.y-a.bubble.y)<a.bubble.r){onVisitor?.(a.v.id);return;}
    const hits=[];
    for(const a of frontFirst){
      if(a.tag && Math.abs(w.x-a.tag.x)<=a.tag.w*.5 && Math.abs(w.y-a.tag.y)<=a.tag.h*.5){onPort?.(a.guest.id);return;}
      if(a.guest && staffPixel(a.image,a.rect,w))hits.push({type:'port',id:a.guest.id});
      if(a.item && hitAlpha(a.rec,a.rect,w) && !hits.some(h=>h.type==='item' && h.id===a.item.id))hits.push({type:'item',id:a.item.id,wall:isEdgeWall(a.item)||a.item.type==='wall'||a.item.type==='wallTile'});
      if(a.person && staffPixel(a.image,a.rect,w))hits.push({type:'staff',id:a.person.id});
      if((a.shu||a.v) && w.x>=a.rect.x+2 && w.x<=a.rect.x+a.rect.w-2 && w.y>=a.rect.y+2 && w.y<=a.rect.y+a.rect.h)
        hits.push({type:a.shu?'advisor':'visitor',id:a.v?.id});
    }
    const x=Math.floor(cell.x),y=Math.floor(cell.y);
    const onFloor=getState().items.find(e=>isSurface(e)&&e.x===x&&e.y===y);
    if(hits[0]?.wall && onOverlap){
      if(onFloor)hits.push({type:'item',id:onFloor.id});
      if(hits.length>1){onOverlap(hits);return;}
    }
    const first=hits[0];
    if(first?.type==='item'){onPick?.(first.id);return;}
    if(first?.type==='visitor'){onVisitor?.(first.id);return;}
    if(first?.type==='staff'){onStaff?.(first.id);return;}
    if(first?.type==='port'){onPort?.(first.id);return;}
    if(first?.type==='advisor'){onAdvisor?.();return;}
    onPick?.(onFloor?.id??null);
  }
  function currentZoom(){return focus?focus.frame.scale/focus.fit:(getView()?.zoom||1)*(onZoom?1:localZoom);}
  function zoomTo(n,p,anchor=worldPoint(p)){
    n=clamp(n,.7,1.8);
    manualDraft=getView()?.draft;
    if(onZoom)onZoom(n);else localZoom=n/(getView()?.zoom||1);
    const updated=camera();
    panX+=p.x-(updated.x+anchor.x*updated.scale);
    panY+=p.y-(updated.y+anchor.y*updated.scale);
    camera();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    if(measure())draw(performance.now());
    const p=pointerInElement(canvas,e);pointers.set(e.pointerId,{start:p,prev:p,latest:p,moved:false});
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    if(pointers.size>=2){
      if([...pointers.values()].some(q=>q.painting))onStroke?.('cancel');
      for(const q of pointers.values()){q.painting=false;q.multi=true;q.moved=true;}
      const [a,b]=pointers.values();
      const mid={x:(a.latest.x+b.latest.x)/2,y:(a.latest.y+b.latest.y)/2};
      pinch={dist:Math.hypot(a.latest.x-b.latest.x,a.latest.y-b.latest.y),
        zoom:currentZoom(),anchor:worldPoint(mid)};
    }
  });
  function gridPoint(p){const w=worldPoint(p),v=unproject(w.x,w.y);return mapPoint(v.x,v.y,landBounds(getState()),cameraTurn);}
  function drag(q,p){
    if(!q.moved && Math.hypot(p.x-q.start.x,p.y-q.start.y)>5){
      q.moved=true;
      q.painting=!q.multi && canPaint?.();
      if(q.painting){
        const start=gridPoint(q.start);
        const wall=getView()?.draft?.mountOnly && mountWallAt(q.start);
        if(wall){
          // A finger on the glass projects behind its floor edge. Carry the
          // initial offset through this stroke, including when the view turns.
          const line=wallLine(wall);
          const x=line.x+(line.vertical?0:.5),y=line.y+(line.vertical?.5:0);
          q.strokeOffset={x:x-start.x,y:y-start.y};
          onStroke('start',{x,y});
        }else onStroke('start',start);
      }
    }
    if(q.moved){
      if(q.painting){
        const at=gridPoint(p);
        if(q.strokeOffset){at.x+=q.strokeOffset.x;at.y+=q.strokeOffset.y;}
        onStroke('move',at);
      }
      else if(focus){
        const frame=focus.frame;
        const {w,h}=viewLot(landBounds(getState()),cameraTurn);
        frame.x=clamp(frame.x+p.x-q.prev.x,width*.1-w*HALF_W*frame.scale,width*.9+h*HALF_W*frame.scale);
        frame.y=clamp(frame.y+p.y-q.prev.y,height*.1-(w+h)*HALF_H*frame.scale,height*.9);
      }else {panX+=p.x-q.prev.x;panY+=p.y-q.prev.y;}
    }
    q.prev=p;
  }
  canvas.addEventListener('pointermove',e=>{
    const q=pointers.get(e.pointerId);if(!q)return;const p=pointerInElement(canvas,e);q.latest=p;
    if(pointers.size>1){
      if(pointers.size===2 && pinch){
        const [a,b]=pointers.values();
        const mid={x:(a.latest.x+b.latest.x)/2,y:(a.latest.y+b.latest.y)/2};
        const dist=Math.hypot(a.latest.x-b.latest.x,a.latest.y-b.latest.y);
        zoomTo(pinch.zoom*dist/Math.max(1,pinch.dist),mid,pinch.anchor);
      }
      for(const item of pointers.values())item.prev=item.latest;
      return;
    }
    drag(q,p);
  });
  function end(e,select){
    const q=pointers.get(e.pointerId);if(!q)return;
    if(select && !q.multi){
      const p=pointerInElement(canvas,e);
      drag(q,p);
      if(q.painting)onStroke('end');
      else if(!q.moved)selectAt(p);
    }else if(q.painting)onStroke?.('cancel');
    pointers.delete(e.pointerId);
    if(pointers.size<2)pinch=null;
  }
  canvas.addEventListener('pointerup',e=>end(e,true));canvas.addEventListener('pointercancel',e=>end(e,false));
  // Picking on pointerup can reveal a button beneath the lifted finger. The
  // map already handled this touch, so suppress its compatibility mouse click.
  canvas.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
  canvas.addEventListener('lostpointercapture',e=>end(e,false));
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(measure())draw(performance.now());zoomTo(currentZoom()*Math.exp(-e.deltaY*.0017),pointerInElement(canvas,e));},{passive:false});
  function changeZoom(delta){
    if(measure())draw(performance.now());
    if(!width||!height)return;
    zoomTo(currentZoom()+delta,{x:width/2,y:height/2});
  }
  function centerOn(id){const e=getState().items.find(v=>v.id===id);if(!e)return;const sz=rotatedSize(e);measure();camera();
    const pt=viewPoint(e.x+sz.w/2,e.y+sz.h/2,landBounds(getState()),cameraTurn),target=project(pt.x,pt.y);panX+=width*.5-(cam.x+target.x*cam.scale);panY+=height*.55-(cam.y+target.y*cam.scale);}
  function rotateCamera(step){
    wallOpacity=null;
    measure();if(!width||!height)return;
    cancelGestures();camera();
    const center={x:width/2,y:height/2},anchor=gridPoint(center);
    cameraTurn=(cameraTurn+step+4)&3;
    framedState=null;focus=null;
    camera();
    if(!focus){
      const pt=viewPoint(anchor.x,anchor.y,landBounds(getState()),cameraTurn),target=project(pt.x,pt.y);
      panX+=center.x-(cam.x+target.x*cam.scale);panY+=center.y-(cam.y+target.y*cam.scale);
    }
    draw(performance.now());
  }
  function resetCamera(){wallOpacity=null;cameraTurn=0;framedState=null;focus=null;manualDraft=null;panX=0;panY=0;localZoom=1;active=[];draftCache.key='';cancelGestures();camera();}
  return {draw,centerOn,resetCamera,rotateCamera,changeZoom,
    stepDraft:(draft,direction)=>placementStep(draft,direction,cameraTurn)};
}
function positiveRotation(rot){return ((rot||0)%4+4)%4;}
