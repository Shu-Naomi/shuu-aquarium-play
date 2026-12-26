import { openingAccess } from './model.js';
import { commercialServicePoints, counterFront, PRODUCTS } from './commerce.js';
import { stationEntrances, staffStation } from './staff-stations.js';

const names = {counter:'受付', shop:'売店', restaurant:'レストラン', arcade:'ゲームセンター', vending:'自販機'};
const sideName = (front,staff) => front && staff ? '正面と職員口' : front ? '正面' : '職員口';

// Check geometry independently of opening hours, staffing and inventory.
// Show the new fixture and any neighbours whose access actually changes.
// A player can still confirm an unfinished layout and fix the route later.
export function constructionAccess(state, plan) {
  const marks = [], warnings = [], restored = [];
  const result = {marks, warnings, restored};
  if (!plan || !openingAccess(plan).inside) return result;

  const original = new Map(state.items.map(item=>[item.id,item]));
  for (const item of plan.items) {
    const name = Object.hasOwn(names,item.type) && names[item.type];
    if (!name) continue;
    const before = original.get(item.id);
    const changed = before !== item;
    const staffed = item.type==='counter' || !!PRODUCTS[item.type]?.role;
    const guests = commercialServicePoints(plan,item);
    const sites = staffed && staffStation(plan,item)?.sites;
    const showFront = changed || !!guests.length !== !!commercialServicePoints(state,before).length;
    const showStaff = staffed && (changed || !!sites !== !!staffStation(state,before));
    if (!showFront && !showStaff) continue;

    const frontBlocked = showFront && !guests.length;
    const staffBlocked = showStaff && !sites;
    if (frontBlocked || staffBlocked) {
      warnings.push(name+'の'+sideName(frontBlocked,staffBlocked)+'を空けてね');
    } else if (!changed) {
      restored.push(name+'の'+sideName(showFront,showStaff)+'が通れるよ');
    }
    if (showFront) {
      const points = frontBlocked ? counterFront(item) : guests;
      // One pin per front, even where several quarter-cells are reachable.
      const p = points[Math.floor(points.length/2)];
      if (p) marks.push({x:p.x+.5,y:p.y+.5,role:'客',blocked:frontBlocked});
    }
    if (showStaff) {
      for (const {entry,bend} of sites ?? stationEntrances(item)) {
        marks.push({...entry,bend,role:'職',blocked:staffBlocked});
      }
    }
  }
  return result;
}
