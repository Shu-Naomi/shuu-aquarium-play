// One volume per exhibit. Glass, substrate, plants and livestock are projected
// from the same floor coordinates whenever the visitor moves around the tank.
import { paintCell } from './fish-coats.js';
import { fishDepthMask, swimSprite } from './fish-sprite.js';
import { exhibitSwimmers, jointSwimClock, jointSwimPose } from './fish-swim.js';
import { animalsAt } from './animal-records.js';
import { jointEndSide, jointLinks, jointMask, jointOutline, isJoint } from './joint-tanks.js';
import { jointSwimmers } from './joint-livestock.js';
import { distantReef, tankBackdrop, tankGravel, tankPlinth, tankScenery, tankSurface } from './walk-tank-art.js';
import { reefAspect, reefCluster } from './walk-reef.js';
import { wallFaceTexture } from './building-art.js';

const TAU = Math.PI * 2;
const glassWall = {type:'wallTank',fish:[]};
const exhibitShapes = new WeakMap();
const fishBySpecies = new WeakMap();
const jointPoses = new WeakMap();

function randomFor(item) {
  let seed = 2166136261;
  for (const c of String(item.id || item.type)) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
}

function rectangle(x,y,w,h) {
  return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
}

function insideOutline(points,x,y) {
  let inside=false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [a,b]=points[i], [c,d]=points[j];
    if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside;
  }
  return inside;
}

function makeExhibit(e,b,mask,height) {
  const wall=e.type==='wallTank', joint=isJoint(e.type), round=e.type==='round';
  const gap=wall||joint?0:.035;
  let x=b.x+gap, y=b.y+gap, w=b.w-2*gap, h=b.h-2*gap;
  if (wall) {
    // Preserve the window inset in the existing wall module on both sides.
    if (w>h) {x+=w*.125;w*=.75;} else {y+=h*.125;h*=.75;}
  }
  const marine=(e.water ?? (['tiny','small'].includes(e.type)?'淡水':'海水'))==='海水';
  const glassBottom=wall?height*(1-74/112):joint?.19:Math.min(.34,height*.22);
  const glassTop=wall?height*(1-18/112):height-.06;
  let local=rectangle(0,0,1,1);
  if (round) local=Array.from({length:24},(_,i)=>[.5+.5*Math.cos(i*TAU/24),.5+.5*Math.sin(i*TAU/24)]);
  if (joint) local=jointOutline(e.type,e.rot||0,mask);
  const points=local.map(([u,v])=>[x+w*u,y+h*v]);
  const faces=points.map((a,i)=>{
    const j=(i+1)%points.length, b=points[j];
    const port=joint?jointEndSide(local[i],local[j]):-1;
    return {a,b,i,open:port!==-1 && !!(mask & (1<<port)),length:Math.hypot(b[0]-a[0],b[1]-a[1])};
  });
  const rand=randomFor(e), scenery=[], aerators=[], shafts=[];
  const column=glassTop-glassBottom, area=w*h, swapped=h>w;
  // Position rocks and plants in small, separated stands. Leave an open
  // sand channel down the middle, with differently sized fronds on its banks.
  const banks=wall?2:Math.max(3,Math.ceil(area*2.7));
  for(let i=0,attempt=0;i<banks && attempt<banks*15;attempt++){
    // Anchor tall, terraced banks along the exhibit's sides, then step down
    // to low outcrops toward the winding sand channel. In a cylindrical
    // tank the same banks read as islands from its different viewing angles.
    const side=i%2, v=.08+.84*rand();
    const u=(side?.80:.18)+.065*Math.sin(v*5.3)+(rand()-.5)*.23;
    const [px,py]=swapped?[v,u]:[u,v];
    if (!insideOutline(local,px,py)) {
      if(attempt>banks*5 && joint) {
        const q=.27+rand()*.46;
        if(insideOutline(local,q,v)){scenery.push({x:x+w*q,y:y+h*v,z:glassBottom+.014,width:.28,height:.22,index:marine?i%4:4+i%2,sprite:tankScenery('rock',marine)});i++;}
      }
      continue;
    }
    const tx=x+w*px, ty=y+h*py;
    const island=1-Math.min(1,Math.abs(v-(side?.38:.74))*2.2);
    const base=column*((wall?.16:joint?.16:.13)+island*.23+rand()*.1);
    const breadth=wall?.32:joint?.31:Math.min(Math.max(w,h)*.32,1.47);
    const tall=Math.min(base,breadth*.82), width=Math.min(breadth,tall*(1.3+rand()*.22));
    const index=marine?([0,1,2,3,1,0,6][i%7]):4+i%2;
    const kind=marine?(i%4===0?'rock':i%4===1?'kelp':'coral'):(i%2?'rock':'grass');
    scenery.push({x:tx,y:ty,z:glassBottom+.014,height:tall,width,sprite:tankScenery(kind,marine),index});
    if(i%3===0 && !wall){
      // One crowned shelf can stand above its neighbouring fan without
      // flattening the two into a single billboard.
      scenery.push({x:tx+.025*w*(side?-1:1),y:ty+.015*h,z:glassBottom+.014,
        width:width*.58,height:tall*1.32,sprite:tankScenery(marine?'kelp':'grass',marine)});
    }
    if(i%4===0){
      aerators.push({x:tx,y:ty,offset:rand(),count:5+Math.floor(rand()*4)});
      shafts.push({x:tx,y:ty,drift:rand(),width:.055+.12*rand()});
    }
    i++;
  }
  for(const prop of scenery){
    const aspect=prop.index===undefined?1:reefAspect(prop.index);
    prop.solidWidth=Math.min(prop.width,prop.height*aspect);
    prop.pointed=prop.index===4 || prop.index===undefined;
  }
  return {x,y,w,h,points,faces,scenery,aerators,shafts,glassBottom,glassTop,wall,joint,round,marine};
}

function exhibitFor(e,b,mask,z) {
  const key=[e.type,e.rot,e.water,b.x,b.y,b.w,b.h,mask,z].join('/');
  const cached=exhibitShapes.get(e);
  if(cached?.key===key)return cached.shape;
  const shape=makeExhibit(e,b,mask,z);
  exhibitShapes.set(e,{key,shape});return shape;
}

// View the model in the fish's own axes. Body pitch changes both which side of
// the fins is visible and the screen angle of its spine. The camera uses an
// off-axis perspective projection when looking down or towards a pane corner.
export function fishViewAxes(fish,cam,eye,rightX,rightY,p) {
  const dx=cam.x-fish.x, dy=cam.y-fish.y, dz=eye-fish.z;
  const dist=Math.hypot(dx,dy,dz)||1, vx=dx/dist, vy=dy/dist, vz=dz/dist;
  const horizontal=Math.hypot(fish.dx,fish.dy);
  const hx=horizontal>1e-6?fish.dx/horizontal:1, hy=horizontal>1e-6?fish.dy/horizontal:0;
  // A jelly's bell stays above its oral arms even while it pulses upwards.
  const pitch=fish.species==='jelly'?0:Math.atan2(fish.dz,horizontal);
  const tilt=Math.sin(pitch), level=Math.cos(pitch);
  // Roll around the spine. Both the camera-relative sprite view and its
  // projected plane must use the banked dorsal axis, even when nose-on.
  const bank=fish.species==='jelly'?0:(fish.bank??0);
  const cb=Math.cos(bank), sb=Math.sin(bank);
  const forward=hx*vx+hy*vy, across=hx*vy-hy*vx;
  const nose=level*forward+tilt*vz, up=level*vz-tilt*forward;
  const side=cb*across-sb*up, dorsal=sb*across+cb*up;
  const bearing=Math.atan2(side,nose), elevation=Math.atan2(dorsal,Math.hypot(side,nose));

  // Tangents to the atlas plane in world space. R = sight × dorsal, D = sight × R.
  const ux=-tilt*hx*cb-hy*sb, uy=-tilt*hy*cb+hx*sb, uz=level*cb;
  let rx=vy*uz-vz*uy, ry=vz*ux-vx*uz, rz=vx*uy-vy*ux;
  const norm=Math.hypot(rx,ry,rz);
  if (norm>1e-6) {rx/=norm;ry/=norm;rz/=norm;}
  else {rx=rightX;ry=rightY;rz=0;}
  const downX=vy*rz-vz*ry, downY=vz*rx-vx*rz, downZ=vx*ry-vy*rx;
  const rDepth=rx*rightY-ry*rightX, dDepth=downX*rightY-downY*rightX;
  const lateral=p.x/p.z, vertical=dz/p.z;
  return {bearing,elevation,
    a:rx*rightX+ry*rightY-lateral*rDepth, b:-rz-vertical*rDepth,
    c:downX*rightX+downY*rightY-lateral*dDepth, d:-downZ-vertical*dDepth};
}

function jointAnimal(state,entry) {
  if(!state?.animals)return;
  // Transfers rebuild the location index. Its record arrays key the species
  // index, even when a fish is swimming two segments away from its home.
  const records=animalsAt(state,entry.ownerId);
  let bySpecies=fishBySpecies.get(records);
  if(!bySpecies){
    bySpecies=new Map();
    for(const animal of records){
      const list=bySpecies.get(animal.species);
      if(list)list.push(animal);else bySpecies.set(animal.species,[animal]);
    }
    fishBySpecies.set(records,bySpecies);
  }
  return bySpecies.get(entry.species)?.[entry.speciesIndex];
}

function exhibitFish(e,items,s,sec,state) {
  // animalsAt uses the existing location index. The old inventory is sufficient
  // for preview scenes without individual records; drawing never creates them.
  if(!s.joint){
    const records=state?.animals?animalsAt(state,e.id):[];
    return exhibitSwimmers(e,s,sec,records);
  }
  const fish=[];
  // A tail may still be in the previous pane after the fish's centre has
  // crossed the open port. Draw the same pose through both pane clips.
  const segments=[e];
  for(const {other} of jointLinks(items,e))if(other)segments.push(other);
  for(const part of segments){
    for(const entry of jointSwimmers(items,part,sec,jointSwimClock)){
      const x=part.x+entry.x, y=part.y+entry.y;
      const gap=Math.hypot(Math.max(s.x-x,0,x-s.x-s.w),Math.max(s.y-y,0,y-s.y-s.h));
      let pose=jointPoses.get(entry);
      if(!pose){
        pose=jointSwimPose({...entry,x,y},s,sec,jointAnimal(state,entry));
        jointPoses.set(entry,pose);
      }
      if(part===e || gap<pose.length*.57)fish.push(pose);
    }
  }
  return fish;
}

function fishLayer(fish,s,view) {
  const {cam,camera,sx,sy,eye,rightX,rightY,focal,w,h,near}=view;
  const p=camera(fish.x,fish.y);
  if(p.z<=near)return null;
  const x=sx(p),y=sy(p,fish.z),pixels=fish.length*focal/p.z;
  if(pixels<1)return null;
  const margin=pixels*(1+(Math.abs(p.x)+Math.abs(eye-fish.z))/p.z);
  if(x+margin<0||x-margin>w||y+margin<0||y-margin>h)return null;
  const axes=fishViewAxes(fish,cam,eye,rightX,rightY,p);
  const frame=swimSprite(fish.species,axes.bearing,axes.elevation,fish.phase*TAU);
  if(!frame)return null;
  const waterLevel=(fish.z-s.glassBottom)/(s.glassTop-s.glassBottom);
  return {fish:fish.species,coat:fish.coat,frame,axes,p,x,y,pixels,waterLevel};
}

function paintFish(g,obj) {
  const {frame,axes,x,y,pixels,waterLevel}=obj;
  const width=frame.unitsWide*pixels, height=frame.unitsHigh*pixels;
  g.save();
  g.transform(axes.a,axes.b,axes.c,axes.d,Math.round(x),Math.round(y));
  if(frame.flip)g.scale(-1,1);
  const left=-width*.5,top=-height*.5;
  paintCell(g,obj.coat,frame.image,frame.sx,frame.sy,frame.sw,frame.sh,left,top,width,height);
  const immersion=Math.max(0,Math.min(1,(.81-waterLevel)/.68));
  const coverage=Math.max(0,Math.min(1,(width*height-128)/144));
  const shade=.15*immersion*coverage;
  const mask=shade>.012?fishDepthMask(obj.fish):null;
  if(mask){
    // Each pre-baked texel covers a 4x4 block entirely inside the fish.
    g.globalAlpha*=shade;
    g.drawImage(mask,frame.sx/4,frame.sy/4,frame.sw/4,frame.sh/4,left,top,width,height);
  }
  g.restore();
}

function clipNear(vertices,near) {
  const result=[];
  for(let i=0;i<vertices.length;i++){
    const a=vertices[i],b=vertices[(i+1)%vertices.length];
    if(a.z>=near)result.push(a);
    if((a.z>=near)===(b.z>=near))continue;
    const t=(near-a.z)/(b.z-a.z);
    result.push({x:a.x+(b.x-a.x)*t,z:near,alt:a.alt+(b.alt-a.alt)*t,
      u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t});
  }
  return result;
}

function addPath(path,points) {
  if(points.length<3)return;
  path.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)path.lineTo(points[i][0],points[i][1]);
  path.closePath();
}

export function drawWalkExhibit(e,items,bounds,height,view,state) {
  const {g,cam,camera,sx,sy,near,panel,focal,sec,eye,w:screenW,h:screenH}=view;
  const mask=isJoint(e.type)?jointMask(items,e):0, s=exhibitFor(e,bounds,mask,height);
  const low=s.glassBottom,high=s.glassTop,depth=high-low;
  const project=(vertices)=>clipNear(vertices,near).map(p=>[sx(p),sy(p,p.alt)]);
  const point=(xy,z,u=0,v=0)=>({...camera(...xy),alt:z,u,v});
  const horizontal=(outline,z)=>project(outline.map(p=>point(p,z)));
  const facePath=(a,b,bottom,top)=>project([point(a,top),point(b,top),point(b,bottom),point(a,bottom)]);
  const sideOf=({a,b})=>(b[1]-a[1])*(cam.x-a[0])-(b[0]-a[0])*(cam.y-a[1]);
  const front=s.faces.filter(f=>!f.open && sideOf(f)>0);
  const back=s.faces.filter(f=>!f.open && sideOf(f)<0);
  if(s.wall) {
    const wall=rectangle(bounds.x,bounds.y,bounds.w,bounds.h);
    for(let i=0;i<4;i++){
      const a=wall[i], b=wall[(i+1)%4];if(sideOf({a,b})<=0)continue;
      if(Math.hypot(b[0]-a[0],b[1]-a[1])>.5)panel(a,b,0,height,wallFaceTexture(glassWall));
      else panel(a,b,0,height,null,1,'#778384');
    }
    if(eye>height){const p=new Path2D();addPath(p,horizontal(wall,height));g.fillStyle='#c2c9b5';g.fill(p);}
    if(!front.some(f=>f.length>.5))return;
  }
  const clip=new Path2D();
  for(const {a,b,length} of front){
    if(s.wall && length<.5)continue;
    // The floor outline is clockwise in map coordinates. These faces project
    // with the same winding, including when the observer straddles a corner.
    addPath(clip,facePath(b,a,low,high));
  }
  if(eye>high && !s.wall){
    // Viewed from above, the top projects counterclockwise; reverse it to
    // match the pane union's winding.
    addPath(clip,horizontal(s.points,high).reverse());
  }
  g.save();g.clip(clip);
  // A tank can fill the viewport while its rear corners leave the near plane.
  // Underpaint first so no seams reveal the room through opaque deep water.
  g.fillStyle=s.marine?'#0d4866':'#1b5759';g.fillRect(0,0,screenW,screenH);
  // Open joint pieces share the same water. A painted horizon on each
  // narrow facet would introduce false walls and stretched coral at the joins.
  const backdrop=s.joint?tankBackdrop(s.marine,false):distantReef(e.type,s.marine);
  for(const {a,b,i} of back){
    if(s.round)panel(a,b,low,high,backdrop,2/s.faces.length,null,2*i/s.faces.length);
    else if(s.joint && s.faces.length>6)panel(a,b,low,high,backdrop,Math.hypot(b[0]-a[0],b[1]-a[1]),null,a[0]+a[1]);
    else panel(a,b,low,high,backdrop);
  }
  function plane(z,texture,opacity){
    const path=new Path2D();addPath(path,horizontal(s.points,z));g.save();g.clip(path);g.globalAlpha*=opacity;
    // Split the horizontal plane into perspective patches, clipping each patch
    // with its UV coordinates before it reaches the camera's projection plane.
    const cols=Math.max(1,Math.ceil(s.w)),rows=Math.max(1,Math.ceil(s.h));
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const patch=rectangle(s.x+s.w*col/cols,s.y+s.h*row/rows,s.w/cols,s.h/rows);
      const vertices=patch.map((p,i)=>point(p,z,(i===1||i===2)?texture.width:0,i>1?texture.height:0));
      const corners=clipNear(vertices,near);
      for(let i=1;i+1<corners.length;i++){
        const a=corners[0],b=corners[i],c=corners[i+1];
        const pos=[a,b,c].map(p=>[sx(p),sy(p,p.alt)]);
        if(pos.every(p=>p[0]<0)||pos.every(p=>p[0]>screenW)||pos.every(p=>p[1]<0)||pos.every(p=>p[1]>screenH))continue;
        const du=b.u-a.u,dv=b.v-a.v,eu=c.u-a.u,ev=c.v-a.v,det=du*ev-dv*eu;
        if(Math.abs(det)<.001)continue;
        const dx=pos[1][0]-pos[0][0],dy=pos[1][1]-pos[0][1],ex=pos[2][0]-pos[0][0],ey=pos[2][1]-pos[0][1];
        const xx=(dx*ev-ex*dv)/det,yx=(dy*ev-ey*dv)/det,xy=(ex*du-dx*eu)/det,yy=(ey*du-dy*eu)/det;
        const triangle=new Path2D();addPath(triangle,pos);g.save();g.clip(triangle);
        g.transform(xx,yx,xy,yy,pos[0][0]-xx*a.u-xy*a.v,pos[0][1]-yx*a.u-yy*a.v);g.drawImage(texture,0,0);g.restore();
      }
    }
    g.restore();
  }
  const bed=new Path2D();addPath(bed,horizontal(s.points,low+.012));g.fillStyle=s.marine?'#a4a991':'#85866e';g.fill(bed);
  plane(low+.012,tankGravel(s.marine),1);
  const shimmer=tankSurface(Math.floor(sec*4)%8,s.marine);
  plane(low+.015,shimmer,.32);
  if(eye<=high){
    const surface=new Path2D();addPath(surface,horizontal(s.points,high-.014));
    g.fillStyle=s.marine?'#167eac':'#368778';g.fill(surface);
    plane(high-.014,shimmer,.95);
  }
  // Sediment darkens under planted banks. Shadows are on the bed itself
  // and keep their orientation when a sprite turns to face the visitor.
  for(const rock of s.scenery){
    if(rock.index===undefined)continue;
    const rx=Math.min(s.w*.18,rock.width*.46),ry=Math.min(s.h*.16,rock.width*.3),shadow=new Path2D();
    addPath(shadow,horizontal(Array.from({length:10},(_,n)=>[rock.x+rx*Math.cos(n*TAU/10),rock.y+ry*Math.sin(n*TAU/10)]),low+.018));
    g.fillStyle=s.marine?'rgba(12,71,96,.32)':'rgba(38,70,53,.37)';g.fill(shadow);
  }
  const layers=[];
  // Give each light shaft a place in the water alongside the plants and fish.
  for(const light of s.shafts){
    const spread=depth*(.045+.009*Math.sin(sec*.8+light.drift*8)), dx=Math.min(s.w*.1,depth*.12), dy=Math.min(s.h*.12,depth*.075);
    for(let i=0;i<2;i++){
      const x=light.x+light.width*i*.55,y=light.y;
      const beam=new Path2D();addPath(beam,project([point([x,y],high),point([x+light.width*(i?.22:1),y],high),
        point([x+dx+spread*(i?.35:1),y+dy],low+.024),point([x+dx-spread,y+dy],low+.024)]));
      layers.push({p:camera(x+dx*.5,y+dy*.5),beam,colour:i?'rgba(180,250,230,.08)':'rgba(113,226,218,.085)'});
    }
  }
  for(const prop of s.scenery){
    const detail=prop.index===undefined?null:reefCluster(prop.index);
    const width=detail?Math.min(prop.width,prop.height*detail.width/detail.height):prop.width;
    const height=detail?width*detail.height/detail.width:prop.height;
    layers.push({...prop,width,height,p:camera(prop.x,prop.y),sprite:detail||prop.sprite});
  }
  for(const fish of exhibitFish(e,items,s,sec,state)){
    const layer=fishLayer(fish,s,view);
    if(layer)layers.push(layer);
  }
  for(const stream of s.aerators){
    for(let i=0;i<stream.count;i++){
      const rise=(sec*(.13+.009*i)+i/stream.count+stream.offset)%1;
      const x=stream.x+Math.min(s.w*.03,.031)*Math.sin(rise*10+i), y=stream.y+Math.min(s.h*.03,.023)*Math.cos(rise*8+i);
      layers.push({p:camera(x,y),bubble:true,r:.005+(i%3)*.0023,z:low+depth*(.07+.89*rise)});
    }
  }
  layers.sort((a,b)=>b.p.z-a.p.z);
  for(const obj of layers){
    if(obj.beam){g.fillStyle=obj.colour;g.fill(obj.beam);continue;}
    if(obj.fish){paintFish(g,obj);continue;}
    if(obj.p.z<near)continue;
    const x=sx(obj.p),y=sy(obj.p,obj.z),scale=focal/obj.p.z;
    if(obj.bubble){
      const r=Math.max(.7,Math.min(5,obj.r*scale));g.strokeStyle='#9fdadb';g.lineWidth=1;g.beginPath();g.arc(Math.round(x),Math.round(y),r,0,TAU);g.stroke();
      if(r>1.2){g.fillStyle='#e2fcf4';g.fillRect(Math.round(x-r*.55),Math.round(y-r*.65),1,1);}continue;
    }
    const width=Math.max(1,Math.round(obj.width*scale)),h=Math.max(1,Math.round(obj.height*scale));
    if(x+width*.5<0||x-width*.5>screenW||y<0||y-h>screenH)continue;
    g.save();g.translate(Math.round(x),Math.round(y));g.drawImage(obj.sprite,-Math.round(width/2),-h,width,h);g.restore();
  }
  if(eye>high&&!s.wall)plane(high-.014,shimmer,.48);
  g.restore();
  // Glazing is applied after all contents. A reflection crosses the pane
  // smoothly as the viewer moves without dragging the scenery behind it.
  for(const face of front){
    const {a,b,length,i}=face;
    if(s.wall && length<.5)continue;
    const interp=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const mid=interp(.5), distance=Math.hypot(cam.x-mid[0],cam.y-mid[1])||1;
    const grazing=1-Math.min(1,sideOf(face)/(distance*length));
    panel(a,b,low,high,null,1,'rgba(112,206,222,'+(.025+.105*grazing*grazing)+')');
    if(length>.38){
      const t=.23+.12*((cam.x-mid[0])*(b[0]-a[0])+(cam.y-mid[1])*(b[1]-a[1]))/(distance*length);
      const glint=new Path2D();addPath(glint,project([point(interp(t),high-.02),point(interp(t+.019),high-.02),
        point(interp(t+.10),low+depth*.57),point(interp(t+.091),low+depth*.54)]));
      g.fillStyle='rgba(207,250,242,.14)';g.fill(glint);
    }
    if(s.wall)continue;
    panel(a,b,0,low,tankPlinth(),Math.max(.07,length));
    panel(a,b,low-.025,low,null,1,'#c6b78d');
    panel(a,b,high,height-.022,null,1,'#294754');
    panel(a,b,height-.022,height,null,1,'#b7ba9b');
    if(!s.joint && (!s.round||i%6===0)){
      const end=interp(Math.min(.022/length,.20));
      panel(a,end,low,high,null,1,'rgba(184,230,223,.62)');
    }
  }
}
