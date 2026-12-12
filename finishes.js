// Finishes travel with the purchased equipment. They do not create new
// inventory, change salvage value, or replace a wall's registered footprint.
import {floorDesigns} from './inlay.js';
import {wallDesigns} from './porthole.js';
import {gardenDesigns} from './garden.js';

export const designGroups = Object.freeze({
  floor: {label:'床', types:['floor','floorWood','floorSlate','floorCheck','path'], ids:Object.keys(floorDesigns)},
  wall: {label:'壁', types:['wallTile'], ids:Object.keys(wallDesigns)},
  plant: {label:'植栽', types:['plant','plantSmall','plantLarge'], ids:['bloom','coral','palm']},
  lamp: {label:'照明', types:['lamp'], ids:['medusa','beacon']}
});
export const designNames=Object.freeze({...floorDesigns,...wallDesigns,...gardenDesigns});
export function designGroup(item){
  if(!item || (item.type==='wallTile' && item.id && !item.edge))return null;
  return Object.keys(designGroups).find(key=>designGroups[key].types.includes(item.type))??null;
}
export function acceptsFinish(item,id){
  const group=designGroup(item);
  return !!group && (id==='' || designGroups[group].ids.includes(id));
}
export function applyFinish(state,id,finish){
  const target=state.items.find(e=>e.id===id);
  if(state.bankrupt || !acceptsFinish(target,finish) || (target.finish??'')===finish)return false;
  if(finish)target.finish=finish;
  else delete target.finish;
  state.layoutVersion++;
  return true;
}
