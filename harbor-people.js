// Original characters from the studio's 星降る湖. Each sheet is shared by
// the portrait, the hall and the walkthrough. No save is needed for a route.
import { openingAccess, visitorRoute, usePositions, CATALOG } from './model.js';
import { visiting } from './harbor.js';

const frames={
  sam:{portrait:[204,77,298,298],full:[147,79,399,884]},
  liao:{portrait:[236,533,134,134],full:[178,501,240,506]},
  dan:{portrait:[1186,519,142,142],full:[1132,499,278,510]},
  asual:{portrait:[721,525,142,142],full:[668,504,220,505]}
};
const sheets=new Map(), bodies=new Map(), guests=new WeakMap();
function sheet(id){
  const path=id==='sam'?'./assets/sam-sprites-v199.webp':'./assets/rival-anglers-v179.png';
  if(!sheets.has(path)){
    const image=new Image();
    const ready=new Promise(resolve=>{
      image.onload=()=>resolve(true);image.onerror=()=>resolve(false);
    });
    image.src=new URL(path,import.meta.url).href;
    sheets.set(path,{image,ready});
  }
  return sheets.get(path);
}
export async function paintSpecialist(g,id,x,y,w,h,pose='portrait'){
  const {image,ready}=sheet(id);
  if(!image.naturalWidth&&!await ready)return;
  const crop=frames[id][pose], scale=Math.min(w/crop[2],h/crop[3]);
  const width=crop[2]*scale,height=crop[3]*scale;
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(image,...crop,x+(w-width)/2,y+h-height,width,height);
  g.restore();
}

// Each fishing pose has a slightly different stance. Separate the boots
// below the rod, plant one heel and lift the other as distance advances.
const stride=[0,1,2,1,0,-1,-2,-1];
const centre={sam:.51,liao:.55,dan:.47,asual:.54};
export function bodySprite(id,actor){
  const step=actor?.walking?stride[Math.floor(actor.gait*9)%stride.length]:0;
  const key=id+'/'+step;
  if(bodies.has(key))return bodies.get(key);
  if(!sheet(id).image.naturalWidth)return null;
  const [,,w,h]=frames[id].full;
  const c=document.createElement('canvas');
  c.height=320;c.width=Math.round(320*w/h);
  const g=c.getContext('2d');
  if(!step)paintSpecialist(g,id,0,0,c.width,c.height,'full');
  else{
    const pose=bodySprite(id),cut=266,split=Math.round(c.width*centre[id]);
    const lift=5*Math.abs(step);
    g.drawImage(pose,0,0,c.width,cut,0,-Math.abs(step),c.width,cut);
    for(const side of [-1,1]){
      const x=side<0?0:split,width=side<0?split:c.width-split;
      const dy=side*step>0?lift:0;
      g.drawImage(pose,x,cut-2,width,c.height-cut+2,x,cut-2-dy,width,c.height-cut+2);
    }
  }
  bodies.set(key,c);
  return c;
}

function itinerary(s,v){
  const {door,inside,deskPoint}=openingAccess(s);
  const preference={sam:'snackLocker',dan:'shop',liao:'vending',asual:'nursery'}[v.id];
  const goal=s.items.find(e=>e.type===preference) || s.items.find(e=>CATALOG[e.type].capacity);
  // Stop on the reachable tile inside the arch. In a paused hall the gate
  // itself is occupied by its posts, the director and arriving customers.
  const lobby={x:inside.x+.5,y:inside.y+.5};
  const sides=[1,-1].map(sign=>({x:inside.x+sign*(door.y-inside.y),y:inside.y+sign*(inside.x-door.x)}));
  const welcome=sides.find(tile=>{
    if(tile.x===deskPoint.x&&tile.y===deskPoint.y)return false;
    const path=visitorRoute(s,lobby,tile);
    return path?.length>0&&path.length<=4;
  })??inside;
  const entry={x:welcome.x+.5,y:welcome.y+.5};
  let current=entry;
  const route=[];
  const go=(target,wait)=>{
    if(!target)return false;
    const path=visitorRoute(s,current,target);
    if(!path?.length)return false;
    for(const at of path)route.push({x:at.x+.5,y:at.y+.5});
    current=route.at(-1);current.wait=wait;
    return true;
  };
  go(deskPoint,2);
  if(goal)usePositions(s,goal).some(at=>go(at,4));
  go(welcome,2);
  return {...v,...entry,path:route,step:0,wait:.35,gait:0,layout:s.layoutVersion,items:s.items};
}
export function specialistActor(s,now,paused=false){
  const visit=visiting(s);
  if(!visit){guests.delete(s);return null;}
  let actor=guests.get(s);
  if(!actor||actor.day!==visit.day||actor.layout!==s.layoutVersion||actor.items!==s.items){
    actor=itinerary(s,visit);
    guests.set(s,actor);
  }
  const dt=Math.max(0,Math.min(.1,(now-(actor.last??now))*.001));
  actor.last=now;
  if(!s.speed||paused||!actor.path.length){actor.walking=false;return actor;}
  if(!dt)return actor;
  actor.walking=false;
  if(actor.wait>0){actor.wait-=dt;return actor;}
  const dest=actor.path[actor.step],dx=dest.x-actor.x,dy=dest.y-actor.y;
  const length=Math.hypot(dx,dy),travel=dt*.82;
  actor.gait+=Math.min(travel,length);
  actor.walking=true;
  if(travel>=length){
    actor.x=dest.x;actor.y=dest.y;
    actor.step=(actor.step+1)%actor.path.length;
    actor.wait=dest.wait??0;
  }else{
    actor.x+=dx*travel/length;actor.y+=dy*travel/length;
  }
  return actor;
}
