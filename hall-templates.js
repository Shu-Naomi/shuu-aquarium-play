import { CATALOG, buildCost, cells, commitBuild, defaultItem, entrance, exitAccess, isUnlocked,
  landBounds, nextExpansion, staffRoute, visitorReachability, visitorRoute } from './model.js';
import { edgeKey, isEdgeWall } from './edge-walls.js';

// World coordinates before the map camera is rotated. Walls face out from their
// supporting tile. Gates occupy the tile and replace its street-facing edge.
const directions = [[0,-1], [1,0], [0,1], [-1,0]];
const key = (x, y) => x + ',' + y;
const floor = item => CATALOG[item.type].layer === 'floor';
const foot = tile => ({x:tile.x + .5, y:tile.y + .5});

function perimeter(tiles) {
  const occupied = new Set(tiles.map(t => key(t.x,t.y)));
  const result = [];
  for (const {x,y} of tiles) {
    directions.forEach(([dx,dy],rot) => {
      if (!occupied.has(key(x+dx,y+dy))) result.push({x,y,rot});
    });
  }
  return result;
}

const starterHalls = {
  tide: {
    // The stepped wings leave a ten-tile wide, column-free central gallery.
    rows: [[3,7], [3,7], [2,9], [1,10], [1,10], [1,10], [1,10], [2,9], [3,8]],
    gates: [{type:'door',x:4,y:8,rot:2}, {type:'exit',x:7,y:8,rot:2}],
    staff: {x:3,y:0,w:5,h:2,doorX:5},
    finish(x,y,rim) {
      if ((x===4 || x===7) && y===7) return 'floorCompass';
      if ((x===1 || x===10) && (y===4 || y===5)) return 'floorShoal';
      if (rim || y===2) return 'floorWave';
      if (y===6 && x>=4 && x<=7) return 'floorLagoon';
      return '';
    }
  }
};

// Award ordinary, individually editable items exactly once, after naming the
// new aquarium. They carry zero resale value, even after moving into stock.
export function installStarterHall(state, templateId='tide') {
  if (typeof templateId!=='string' || !Object.hasOwn(starterHalls,templateId)) return '建物の種類を選んでね。';
  if (state.mode!=='management' || state.mapKind!=='player' || state.landPlan!=='centered' ||
      state.landLevel!==0 || state.setupStage!=='entrance' || !state.aquariumName ||
      state.hasOpened || state.items.length || state.stock.length || state.nextId!==1) {
    return '初期建物は新しい経営マップで選べるよ。';
  }
  const {rows,gates,staff,finish} = starterHalls[templateId];
  const items = [];
  let nextId = state.nextId;
  const add = (type,x,y,rot=0,details={}) => {
    items.push({...defaultItem('eq-'+nextId++,type,x,y,rot), ...details, purchasePrice:0});
  };
  const tiles = rows.flatMap(([left,right],y) =>
    Array.from({length:right-left+1},(_,i) => ({x:left+i,y})));
  const boundary = perimeter(tiles);
  const rim = new Set(boundary.map(e=>key(e.x,e.y)));
  for (const {x,y} of tiles) {
    if (x>=staff.x && x<staff.x+staff.w && y>=staff.y && y<staff.y+staff.h) {
      add('floorSlate',x,y,0,{backyard:true});
    } else {
      const design = finish(x,y,rim.has(key(x,y)));
      add('floor',x,y,0,design ? {finish:design} : {});
    }
  }
  for (const side of boundary) {
    const gate = gates.find(g=>edgeKey(g)===edgeKey(side));
    add(gate?.type || 'wallTile',side.x,side.y,side.rot,
      gate ? {facade:true, doorStyle:'tide'} : {facade:true});
  }
  for (let x=staff.x; x<staff.x+staff.w; x++) {
    add(x===staff.doorX ? 'staffDoor' : 'wallTile',x,staff.y+staff.h-1,2);
  }
  const door = gates.find(g=>g.type==='door');
  const [dx,dy] = directions[door.rot];
  const player = {...foot(door),angle:Math.atan2(-dy,-dx)};
  const plan = {items,nextId,player,setupStage:'ready',layoutVersion:state.layoutVersion+1};
  const hall = {...state,...plan};
  const exit = exitAccess(hall)[0];
  if (!entrance(hall) || !exit || !visitorRoute(hall,player,exit.door) ||
      !staffRoute(hall,player,staff) || visitorRoute(hall,player,staff)) {
    return '初期建物の出入口と通路を確認できなかったよ。';
  }
  Object.assign(state,plan);
  return '';
}

export const ROOM_PRESETS = Object.freeze({
  gallery: {name:'展示室', w:3,h:3},
  annex: {name:'別館＋連絡通路', w:3,h:2},
  backyard: {name:'バックヤード', w:3,h:2}
});
const validPreset = id => typeof id==='string' && Object.hasOwn(ROOM_PRESETS,id);

function siteMap(state) {
  const floors = new Map(), edges = new Map(), fixtures = new Set();
  for (const item of state.items) {
    if (floor(item)) floors.set(key(item.x,item.y),item);
    else if (isEdgeWall(item)) edges.set(edgeKey(item),item);
    else for (const p of cells(item)) fixtures.add(key(Math.floor(p.x),Math.floor(p.y)));
  }
  const gate = entrance(state);
  const reachable = gate && visitorReachability(state,foot(gate));
  return {floors,edges,fixtures,gate,reachable};
}

function rectangle(id,x,y,rot) {
  const preset = ROOM_PRESETS[id];
  const w = rot%2 ? preset.h : preset.w, h = rot%2 ? preset.w : preset.h;
  const type = id==='backyard' ? 'floorSlate' : 'floor';
  return Array.from({length:w*h},(_,i)=>({
    kind:'new', type, x:x+i%w, y:y+Math.floor(i/w), rot,
    ...(id==='backyard' ? {backyard:true} : {})
  }));
}

// Prefer a central opening on the chosen side. For an annex trace a straight
// passage back to the public hall, stopping at the first obstruction.
function connection(state,site,id,room,rot) {
  const {floors,fixtures,edges,reachable} = site;
  const first = room[0], last = room.at(-1), choices = [];
  for (const side of perimeter(room)) {
    const [dx,dy] = directions[side.rot];
    if (id==='annex' && floors.has(key(side.x+dx,side.y+dy))) return null;
    const passage = [];
    let end = side;
    for (;;) {
      const x = end.x+dx, y = end.y+dy, pos = key(x,y);
      if (!isUnlocked(state,x,y) || fixtures.has(pos)) break;
      const existing = edges.get(edgeKey(end));
      if (existing && existing.type!=='wallTile') break;
      const neighbor = floors.get(pos);
      if (neighbor) {
        if (id!=='backyard' && (neighbor.backyard || !reachable(neighbor))) break;
        const offset = dx ? Math.abs(2*side.y-first.y-last.y) : Math.abs(2*side.x-first.x-last.x);
        const rank = [id==='backyard' && !neighbor.backyard ? 1 : 0, passage.length,
          (side.rot+1-rot+4)%4, offset];
        choices.push({side,end,existing,passage,rank});
        break;
      }
      if (id!=='annex' || existing) break;
      passage.push({kind:'new',type:'path',x,y,rot:side.rot});
      end = {x,y,rot:side.rot};
    }
  }
  choices.sort((a,b)=>a.rank[0]-b.rank[0] || a.rank[1]-b.rank[1] ||
    a.rank[2]-b.rank[2] || a.rank[3]-b.rank[3]);
  return choices[0];
}

function freeTile(state,site,{x,y}) {
  return isUnlocked(state,x,y) && !site.floors.has(key(x,y)) && !site.fixtures.has(key(x,y));
}

export function planRoom(state,id,x,y,rot=0) {
  const result = {drafts:[],cost:0,upkeep:0,error:''};
  const fail = error => ({...result,error});
  if (state.mode!=='management' || state.setupStage!=='ready' || state.bankrupt) {
    return fail('入場ドアを確定してから増築してね。');
  }
  if (!validPreset(id) || ![x,y,rot].every(Number.isSafeInteger) || rot<0 || rot>3) {
    return fail('増築する部屋と左上のマスを選んでね。');
  }
  const site = siteMap(state);
  if (!site.gate) return fail('先に使える入場ドアを設置してね。');
  const room = rectangle(id,x,y,rot);
  result.drafts = room;
  if (room.some(p=>!isUnlocked(state,p.x,p.y))) return fail('部屋全体が収まるように土地を広げてね。');
  if (!room.every(p=>freeTile(state,site,p))) return fail('床や設備のない空き地を選んでね。');
  const link = connection(state,site,id,room,rot);
  if (!link) return fail(id==='annex'
    ? '展示室との間に、連絡通路をまっすぐ通せる空き地を1マス以上あけてね。'
    : '既存の床に隣接し、扉を付けられる場所を選んでね。');

  const tiles = [...room,...link.passage];
  const drafts = result.drafts = [...tiles];
  const portal = id==='backyard' ? 'staffDoor' : 'partitionDoor';
  drafts.push({kind:'new',type:portal,...link.end});
  if (link.passage.length) drafts.push({kind:'new',type:portal,...link.side});
  const interior = new Set();
  for (const side of perimeter(tiles)) {
    if (edgeKey(side)===edgeKey(link.end)) continue;
    const [dx,dy] = directions[side.rot];
    const shared = site.floors.has(key(side.x+dx,side.y+dy));
    const wall = site.edges.get(edgeKey(side));
    if (wall) {
      if (shared && (wall.facade || wall.wallBase?.facade)) interior.add(wall.id);
    } else {
      drafts.push({kind:'new',type:'wallTile',...side,...(shared ? {} : {facade:true})});
    }
  }

  // Only the plain wall at the opening goes to stock. Its demolition charge
  // and acquisition price are handled by the same rules as a manual refit.
  const actions = link.existing ? [{kind:'remove',id:link.existing.id},...drafts] : drafts;
  for (const draft of actions) {
    const {cost,upkeep} = buildCost(state,draft);
    result.cost += cost;
    result.upkeep += upkeep;
  }
  if (result.cost>state.cash) return fail('増築に必要な資金が足りないよ。');
  const plan = {...state,stock:[...state.stock],staff:state.staff.map(person=>({...person}))};
  for (const draft of actions) {
    const error = commitBuild(plan,draft);
    if (error) return fail(error);
    if (draft.kind==='new') {
      const item = plan.items.at(-1);
      if (draft.backyard) item.backyard = true;
      if (draft.facade) item.facade = true;
    }
  }
  // A retained shared wall has become an interior divider. Keep the original
  // objects untouched until the whole construction transaction succeeds.
  plan.items = plan.items.map(item=>{
    if (!interior.has(item.id)) return item;
    const {facade,...wall} = item;
    if (wall.wallBase?.facade) {
      wall.wallBase = {...wall.wallBase};
      delete wall.wallBase.facade;
    }
    return wall;
  });
  const from = foot(site.gate);
  const publicAccess = visitorReachability(plan,from);
  if (id==='backyard') {
    if (!staffRoute(plan,from,room[0]) || room.some(publicAccess)) {
      return fail('職員だけが出入りできる通路を残してね。');
    }
  } else if (!tiles.every(publicAccess)) {
    return fail('入口から部屋まで歩ける通路を残してね。');
  }
  plan.layoutVersion = state.layoutVersion+1;
  return {...result,plan};
}

export function commitRoom(state,id,x,y,rot=0) {
  const {error,plan} = planRoom(state,id,x,y,rot);
  if (error) return error;
  for (const key of ['items','stock','nextId','cash','expenses','profit','layoutVersion']) state[key] = plan[key];
  return '';
}

// Search empty rectangles with one shared floor/edge index. Only a promising
// position needs the full build simulation, even when the entire lot is busy.
export function suggestRoom(state,id) {
  if (!validPreset(id) || state.mode!=='management' || state.setupStage!=='ready' || state.bankrupt) return null;
  const lot = {...state,cash:Number.MAX_SAFE_INTEGER};
  for (let stage=0; stage<2; stage++) {
    if (stage) {
      if (!nextExpansion(lot)) break;
      lot.landLevel++;
      lot.layoutVersion++;
    }
    const site = siteMap(lot);
    if (!site.gate) break;
    const {w,h} = landBounds(lot), candidates = [];
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      if (!freeTile(lot,site,{x,y})) continue;
      for (const rot of (id==='gallery' ? [0] : [0,1])) {
        const room = rectangle(id,x,y,rot);
        if (!room.every(p=>freeTile(lot,site,p))) continue;
        const link = connection(lot,site,id,room,rot);
        if (!link) continue;
        const rank = link.rank[0]*100 + link.passage.length*10 + link.rank[3] + link.rank[2]*.1;
        candidates.push({x,y,rot,rank});
      }
    }
    candidates.sort((a,b)=>a.rank-b.rank);
    for (const {x,y,rot} of candidates) {
      if (!planRoom(lot,id,x,y,rot).error) return {x,y,rot};
    }
  }
  return null;
}
