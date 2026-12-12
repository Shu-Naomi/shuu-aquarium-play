// Transient receipts belong only to the visible overhead map. There is no
// event log to serialize, replay on load or fill while advancing to a date.
const receipts=new WeakMap();
const duration=1050;

export function setAdmissionView(state,visible) {
  if(!visible) receipts.delete(state);
  else if(!receipts.has(state)) receipts.set(state,new Map());
}

export function markAdmission(state,counterId,fare) {
  const desks=receipts.get(state);
  if(!desks || !counterId || state.directorShift || !Number.isFinite(fare) || fare<=0) return;
  const now=performance.now();
  // Group simultaneous arrivals at one till into a single, legible amount.
  const previous=desks.get(counterId);
  const total=previous && now-previous.at<500 ? previous.total+fare : fare;
  desks.set(counterId,{at:now,total,label:'+'+total.toLocaleString('ja-JP')+'円'});
}

// Width in pixels at each distance from the equator of the 13px coin.
const rim=[6,6,6,5,4,3,1];
const face=[5,5,5,4,3,1];
const flip=[1,.83,.55,.33,.55,.83];

function drawCoin(g,x,y,frame) {
  const width=flip[frame] ?? 1;
  for(let row=-6;row<=6;row++){
    const edge=Math.round(rim[Math.abs(row)]*width);
    g.fillStyle='#573723';
    g.fillRect(x-edge,y+row,2*edge+1,1);
    if(Math.abs(row)===6) continue;
    const radius=Math.min(edge-1,Math.round(face[Math.abs(row)]*width));
    g.fillStyle=row<=-3 ? '#ffeb86' : row<3 ? '#ffc440' : '#ed8726';
    g.fillRect(x-radius,y+row,2*radius+1,1);
    if(row<1){
      g.fillStyle='#fffad4';
      g.fillRect(x-radius,y+row,1,1);
    }
  }
  if(width>=.83){
    g.fillStyle='#ad5520';
    g.fillRect(x-3,y-1,4,3);
    g.fillRect(x+1,y,1,1);
    g.fillRect(x+2,y-1,1,3);
    g.fillStyle='#fffad4';
    g.fillRect(x-2,y-2,3,1);
  }
}

export function drawAdmissionPops(g,state,now,camera,counterRect) {
  const desks=receipts.get(state);
  if(!desks?.size || state.directorShift) return;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  g.save();
  g.font='800 13px system-ui, sans-serif';
  g.textBaseline='middle';
  g.textAlign='left';
  g.lineJoin='round';
  g.lineWidth=3;
  g.strokeStyle='#102738';
  for(const [id,receipt] of desks){
    const age=Math.max(0,now-receipt.at);
    const desk=state.items.find(item=>item.id===id && item.type==='counter');
    if(!desk || age>=duration){desks.delete(id);continue;}
    const rect=counterRect(desk);
    const lift=reduced ? 10 : 24*(1-(1-age/duration)**2);
    const center=camera.x+(rect.x+rect.w/2)*camera.scale;
    const x=Math.round(center-(g.measureText(receipt.label).width+17)/2);
    const y=Math.round(camera.y+rect.y*camera.scale-lift);
    g.globalAlpha=reduced ? 1 : Math.min(1,(duration-age)/215);
    drawCoin(g,x+7,y,reduced ? 0 : Math.floor(age/56));
    g.fillStyle='#fff4ad';
    g.strokeText(receipt.label,x+17,y);
    g.fillText(receipt.label,x+17,y);
  }
  g.restore();
}
