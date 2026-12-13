// Production texture pages are 4 x 4, with transparent gutters inside every 128 px tile.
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
  return img.complete && img.naturalWidth===512 && img.naturalHeight===512?img:null;
}
export function foodTile(g,key,index,x,y,w,h=w){
  if(!Number.isInteger(index)||index<0||index>15)return false;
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
