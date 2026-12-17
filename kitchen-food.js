// Original fallback pages use a 4 × 4 grid of 128 px tiles.
// Load them on entering the kitchen, keeping the small procedural icons as fallbacks.
import { kitchenRequest, KITCHEN_RECIPES } from './kitchen.js';

const sheets=new Map();
export function foodPage(key){
  if(typeof Image==='undefined')return null;
  if(!sheets.has(key)){
    const img=new Image();
    img.src=new URL('./assets/kitchen-'+key+'.webp',import.meta.url).href;
    sheets.set(key,img);
  }
  const img=sheets.get(key);
  const size=key==='specials'||key==='market'?1254:512;
  return img.complete && img.naturalWidth===size && img.naturalHeight===size?img:null;
}
// Bounds of the individual dishes, excluding the transparent gutters and
// neighbouring glints. The larger art loads only while working in the kitchen.
const specials=[
  [3,13,307,296],[337,14,275,295],[627,43,311,253],[943,43,310,253],
  [1,349,310,255],[316,345,309,255],[628,341,306,273],[938,303,312,312],
  [3,651,310,273],[316,652,310,272],[683,622,195,315],[990,622,233,315],
  [0,958,312,291],[315,958,310,291],[627,978,309,241],[944,969,309,256]
];
const market=[
  [4,11,306,282],[315,57,302,237],[631,49,296,243],[993,13,249,287],
  [3,362,307,237],[317,350,301,250],[634,318,295,299],[947,355,296,243],
  [12,680,282,212],[325,693,292,184],[626,670,306,235],[938,668,316,228],
  [14,959,283,284],[308,983,307,236],[620,975,318,253],[944,954,304,285]
];
const freshTiles={
  pantry:{0:0,1:1,2:2,3:3,4:4,5:5,6:6},
  griddle:{1:8,2:7,6:9,10:10,12:11},
  prep:{8:12,9:13,10:14,11:15}
};
function freshTile(g,key,index,x,y,w,h){
  const page=key==='plated'?'specials':'market';
  const slot=page==='specials'?index:freshTiles[key]?.[index];
  if(slot==null||(slot>13&&page==='specials'))return false;
  const area=(page==='specials'?specials:market)[slot];
  const img=area&&foodPage(page);
  if(!img)return false;
  const [sx,sy,sw,sh]=area;
  // A pan is seen from above, while the finished food stands upright.
  const width=Math.min(w,h*sw/sh*1.16);
  const height=Math.min(h,w*sh/sw);
  const dw=key==='griddle'?w:width;
  g.save();
  g.imageSmoothingEnabled=true;
  g.drawImage(img,sx,sy,sw,sh,x-dw/2,y-height/2,dw,height);
  g.restore();
  return true;
}
export function foodTile(g,key,index,x,y,w,h=w){
  if(!Number.isInteger(index)||index<0||index>15)return false;
  if(freshTile(g,key,index,x,y,w,h))return true;
  const img=foodPage(key);
  if(!img)return false;
  g.save();
  // Integrate several texture samples into each display pixel at shelf size.
  g.imageSmoothingEnabled=true;
  g.drawImage(img,(index%4)*128,Math.floor(index/4)*128,128,128,x-w/2,y-h/2,w,h);
  g.restore();
  return true;
}
const raw={'aquarium-curry':0,hamburger:1,fries:2,'deep-blue-soda':3,hotdog:4,ramen:5,'paw-pancake':6};
const plated={hamburger:0,fries:2,'aquarium-curry':4,ramen:6,hotdog:8,'deep-blue-soda':10,'paw-pancake':12};
const grill={hamburger:0,hotdog:4,'paw-pancake':8};
const toppings={
  トマト:['pantry',7],レタス:['pantry',8],バンズにはさむ:['pantry',9],青ネギ:['pantry',10],
  ごはんにかける:['pantry',11],福神漬け:['pantry',12],らっきょう:['pantry',13],焼きのり:['pantry',14],
  氷:['pantry',15],メープル:['griddle',13],ロールパン:['griddle',14],塩を振る:['griddle',15],
  はちみつ:['plated',15],
  ケチャップ:['prep',0],マスタード:['prep',1],炭酸水:['prep',2],ソーダを注ぐ:['prep',2],レモン炭酸水:['prep',3],
  カレーソース:['prep',4],しょうゆスープ:['prep',5],肉球の型で粉糖:['prep',6],粉糖:['prep',6],
  のり塩を振る:['prep',7],器に盛る:['prep',12],麺の器:['prep',12]
};

export function plateIndex(o){
  const recipe=KITCHEN_RECIPES[o.recipeId];
  if(!recipe)return -1;
  return plated[o.recipeId]+Number(kitchenRequest(o)!==recipe.steps.at(-1)[0]);
}
export function grillIndex(id,p,turned){
  const first=grill[id];
  if(first==null)return -1;
  if(p.phase==='burnt')return first+3;
  if(turned || p.phase==='ready' || (id==='hotdog' && p.progress>=.72))return first+2;
  return first+(p.progress>=.25?1:0);
}
export function pantryFood(g,id,x,y,w,h){
  return foodTile(g,'pantry',raw[id],x,y,w,h);
}
export function garnishFood(g,label,x,y,w,h){
  const entry=toppings[label];
  return entry?foodTile(g,entry[0],entry[1],x,y,w,h):false;
}
