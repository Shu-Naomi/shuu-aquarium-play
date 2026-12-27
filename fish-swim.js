// Pure display kinematics. Distances use floor tiles and seconds use the walking camera clock.
// The route and its obstacle clearances are baked once per animal, apart from the sprite atlas.
import { FISH_FORMS } from './fish-forms.js';

const TAU = 2 * Math.PI;
const KNOTS = 64;
const unit = n => n - Math.floor(n);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const smooth = n => n*n*(3-2*n);
const exhibits = new WeakMap();

function hash(key) {
  let h = 2166136261;
  for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// The integral and derivative are paired so a dart never changes position when
// a slow frame drops. Station keepers and discus continue sculling at rest.
function strokeClock(style, seconds, offset) {
  const frequency = style.style === 'dart' ? 2.8 : style.style === 'station' ? .68 : style.style === 'hover' ? 1.05 : .47;
  const angle = seconds * frequency + offset;
  let wave = Math.sin(angle), speed = Math.cos(angle), peak = 1;
  if (style.style === 'dart') {
    // Normalized (1 + cos(angle))³: a brief kick with a long coast.
    wave = 1.5 * wave + .30 * Math.sin(2 * angle) + Math.sin(3 * angle) / 30;
    speed = 1.5 * speed + .60 * Math.cos(2 * angle) + .10 * Math.cos(3 * angle);
    peak = 2.2;
  }
  const tick = seconds + style.surge * wave / frequency;
  const paceFactor = 1 + style.surge * speed;
  const steadyFins = style.style === 'scull' || style.style === 'station';
  // A folded caudal fin trails a dart, then swings through quickly for
  // thrust. Paired sculling fins beat steadily even while holding position.
  let strokes = style.beat * (steadyFins ? seconds : seconds * .34 + tick * .66);
  if (!steadyFins) {
    const coast = style.style === 'dart' ? .47 : style.style === 'pulse' ? .24 : .16;
    strokes += coast*Math.sin(strokes*TAU + offset)/TAU;
  }
  return {tick, paceFactor, activity: paceFactor / (1 + style.surge * peak), strokes};
}

function sizes(species, animal, s) {
  const style = FISH_FORMS[species];
  const nominal = style.lengthCm;
  const individual = clamp((animal?.lengthCm || nominal)/nominal,.18,1.6);
  const major = Math.max(s.w,s.h), minor = Math.min(s.w,s.h), water = s.glassTop-s.glassBottom;
  const length = Math.min(style.length*individual*clamp(.84+major*.10,.85,1.22),
    major*.60, minor*(s.wall?.78/style.breadth:s.joint?.41:.64), water*.84/(style.height+.48));
  return {length, vertical: length*(style.height*.5+.075), padding: length*.55+.009};
}

// The rooted plants have a narrow crown and the rocks slope into the sand.
// Test a capsule along the fish's spine against those profiles. A fish broadside
// to a stand and one passing parallel to it need different clearances.
function bedClearance(s,x,y,dx,dy,halfSpine,radius,vertical) {
  let highest=s.glassBottom+vertical+.018;
  for(const prop of s.scenery){
    const px=prop.x-x,py=prop.y-y,along=clamp(px*dx+py*dy,-halfSpine,halfSpine);
    const width=prop.solidWidth??prop.width;
    const reach=width*.5+radius;
    const ox=px-dx*along,oy=py-dy*along;
    if(Math.abs(ox)>reach||Math.abs(oy)>reach)continue;
    const radial=Math.max(0,Math.hypot(ox,oy)-radius)/(width*.5);
    if(radial>=1)continue;
    const rise=prop.pointed?1-smooth(radial):1-smooth(clamp((radial-.15)/.85,0,1));
    highest=Math.max(highest,prop.z+prop.height*rise+vertical+.016);
  }
  return highest;
}

function boundToGlass(s,x,y,padding) {
  const mx=s.x+s.w*.5,my=s.y+s.h*.5;
  const hw=Math.max(.002,s.w*.5-padding),hh=Math.max(.002,s.h*.5-padding);
  if(s.round){
    const r=Math.max(1,Math.hypot((x-mx)/hw,(y-my)/hh));
    return [mx+(x-mx)/r,my+(y-my)/r];
  }
  return [clamp(x,mx-hw,mx+hw),clamp(y,my-hh,my+hh)];
}

function makeCourse(species, id, tank, s, animal, schoolIndex) {
  const style=FISH_FORMS[species], {length,padding,vertical}=sizes(species,animal,s);
  const seed=hash(id), signature=seed/4294967296, second=((seed>>>8)&65535)/65536;
  const tankSeed=hash(tank.id || tank.type)/4294967296;
  const school=style.style==='shoal', pulse=style.style==='pulse';
  const signatureAngle=TAU*signature, water=s.glassTop-s.glassBottom;
  const bearing=school?tankSeed*TAU:signatureAngle;
  const breathing=pulse?Math.min(water*.02,length*.065):0;
  const slot=schoolIndex%5, row=Math.ceil(slot/2);
  const side=slot%2?1:-1, cohort=Math.floor(schoolIndex/5);
  const shortSide=Math.min(s.w,s.h);
  const spacing=Math.min(length*1.22,shortSide*.22,water*.36,Math.max(.02,shortSide*.5-padding)*.66);
  const room=padding+(school&&!s.wall?Math.min(spacing*1.25,(shortSide*.5-padding)*.54):0);
  const w=Math.max(.003,s.w*.5-room),h=Math.max(.003,s.h*.5-room);
  const major=Math.max(w,h),minor=Math.min(w,h), across=s.w>=s.h;
  const shelf=style.style==='hover'?.31:style.style==='pulse'?.32:school?.014:.09;
  const centerU=(signature-.5)*shelf, centerV=(second-.5)*shelf;
  // The planted banks run across both ends of a long tank. Some fish trace
  // the open sand between them, banking along its length instead of climbing
  // to cross the tops of the islands on every lap.
  const channel=!s.wall && !s.round && Math.max(s.w,s.h)>1.5 && !school &&
    (style.style==='glide'||style.style==='hover'&&seed%2===0||style.style==='cruise'&&seed%3!==1);
  const shelter=style.style==='station' && !s.wall && s.scenery.length
    ? s.scenery[seed % s.scenery.length] : null;
  const knots=new Float32Array(KNOTS*3);
  const floor=s.glassBottom+vertical+breathing+.018, ceiling=s.glassTop-vertical-breathing-.018;
  for(let i=0;i<KNOTS;i++){
    const a=TAU*i/KNOTS;
    const wave=Math.sin(a),c=Math.cos(a);
    // School members share the path shape and heading; permanent formation offsets
    // and a small response delay distinguish individual fish when the shoal turns.
    const drift=.10*Math.sin(2*a+bearing);
    const u=centerU+style.span*(.90*c+.085*Math.cos(2*a+bearing));
    let v=centerV+style.span*(.75+.13*Math.sin(a+bearing))*wave+drift;
    if(style.style==='glide')v+=.16*Math.sin(2*a+bearing); // bank across the sandy channel
    if(style.style==='hover')v+=.10*Math.sin(3*a+bearing); // curl back toward the same shelter
    if(pulse)v*=.62; // drift in a slim water column
    let longitudinal=major*u;
    let cross=s.wall?Math.min(s.w,s.h)*.035*(.6*wave+.3*Math.cos(2*a+bearing)):minor*v;
    if(channel){
      longitudinal=major*v*(style.style==='glide'?.21:.38);cross=minor*u;
    }
    if(school && row && !s.wall){
      // Five fish share a course, with long and short ranks behind the leader.
      // Measure their spacing in world units so a long, narrow tank cannot
      // squeeze a whole shoal into one point when it turns away from the pane.
      const du=major*style.span*(-.90*wave-.17*Math.sin(2*a+bearing));
      const dv=minor*(style.span*((.75+.13*Math.sin(a+bearing))*c+.13*Math.cos(a+bearing)*wave)+.20*Math.cos(2*a+bearing));
      const mag=Math.hypot(du,dv)||1, l=du/mag, n=dv/mag;
      const trail=(tankSeed<.5?1:-1)*row*spacing*.77, wing=side*spacing*(row===1?.72:.89);
      longitudinal+=trail*l-wing*n;cross+=trail*n+wing*l;
    }
    if(style.style==='bottom' && !s.wall){
      // Follow the clear strip of sand between the two planted banks.
      longitudinal*=.31;
    }
    let x=s.x+s.w*.5+(across?longitudinal:cross),y=s.y+s.h*.5+(across?cross:longitudinal);
    if(shelter){
      // A cardinalfish stays in a small patch of water next to one coral head.
      x+=.72*(shelter.x-s.x-s.w*.5);
      y+=.72*(shelter.y-s.y-s.h*.5);
      [x,y]=boundToGlass(s,x,y,padding);
    }
    const strata=school?(s.wall?(slot-2)*.14: ((slot*2%5)-2)*.14*spacing/water):0;
    const layers=style.level+(school?.025:.10)*(second-.5)+strata;
    const band=ceiling-floor;
    const shallowCycle=style.style==='surface' || style.style==='bottom' || style.style==='station';
    const lift=s.wall?Math.min(band*(shallowCycle?style.climb:.21),major*.54)*wave:
      Math.min(band,pulse?band:major*1.24)*style.climb*(.58*Math.sin(a+bearing)+.42*Math.sin(2*a+bearing*.4));
    knots[i*3]=x;knots[i*3+1]=y;knots[i*3+2]=clamp(floor+band*layers+lift,floor,ceiling);
  }
  if(s.scenery.length){
    const original=knots.slice();
    const bend=Math.min(s.w*.15,s.h*.18, length*.66);
    // Fish choose the shallower of the nearby passages around each island.
    // Shoals hold formation and wall displays retain their narrow planar course.
    const steer=!channel&&!school&&!s.wall&&!pulse;
    const lateral=new Float32Array(KNOTS);
    function clearance(i,d,apply){
      const a=i*3,prev=3*((i-1)&(KNOTS-1)),next=3*((i+1)&(KNOTS-1));
      const vx=original[next]-original[prev],vy=original[next+1]-original[prev+1],n=Math.hypot(vx,vy)||1;
      const dx=vx/n,dy=vy/n;
      let x=original[a],y=original[a+1];
      if(d) [x,y]=boundToGlass(s,x-dy*d,y+dx*d,padding);
      const radius=length*style.breadth*.47;
      const z=bedClearance(s,x,y,dx,dy,Math.max(0,length*.50-radius),radius+.025,vertical+breathing);
      if(apply){knots[a]=x;knots[a+1]=y;knots[a+2]=Math.min(ceiling,Math.max(z,original[a+2]));}
      return Math.max(0,z-original[a+2])+Math.abs(d)*.27;
    }
    for(let i=0;i<KNOTS;i++){
      const base=clearance(i,0,!steer);
      if(steer&&base>.015){
        // Keep the original course when both passages need a similar climb.
        const left=clearance(i,-bend,false),right=clearance(i,bend,false);
        const best=Math.min(left,right);
        lateral[i]=(left<right?-1:1)*bend*clamp((base-best)/Math.max(.04,bend*.6),0,1);
      }
    }
    if(steer)for(let i=0;i<KNOTS;i++){
      let shift=0;
      for(let j=-5;j<=5;j++)shift+=lateral[(i+j)&(KNOTS-1)]*(6-Math.abs(j))/36;
      clearance(i,shift,true);
    }
  }
  // Start a climb early instead of rearing vertically at the edge of a rock.
  // Propagate both ways around the cyclic course, raising low points only.
  if(!s.wall&&!pulse){
    const gradient=style.style==='cruise'?.41:style.style==='glide'?.53:.73;
    for(const direction of [-1,1]){
      let prev=0;
      for(let j=1;j<=2*KNOTS;++j){
        const at=3*((j*direction)&(KNOTS-1));
        const rise=gradient*Math.hypot(knots[at]-knots[prev],knots[at+1]-knots[prev+1]);
        knots[at+2]=Math.max(knots[at+2],knots[prev+2]-rise);
        prev=at;
      }
    }
  }
  // A long body straddles several points of its course. Align the spine with
  // that chord instead of pitching the whole fish at each change in bed slope.
  const axes=new Float32Array(knots.length);
  const span=style.style==='hover'?4:3;
  for(let i=0;i<KNOTS;i++){
    const before=3*((i-span)&(KNOTS-1)),after=3*((i+span)&(KNOTS-1));
    for(let j=0;j<3;j++)axes[3*i+j]=knots[after+j]-knots[before+j];
  }
  const rate=style.pace*(school?1:.86+.26*second);
  // Bank into each bend around the long body axis. Use a short stretch of
  // real path on either side, so a station keeper or a fish reversing in a
  // thin wall window never rolls in place. A broad ray leans more than a
  // bottom swimmer with paired fins planted just above the sand.
  const banks=new Float32Array(KNOTS);
  const bankLimit=pulse||s.wall?0:style.style==='bottom'?.064:style.style==='glide'?.32:
    style.style==='cruise'?.17:style.style==='station'?.085:.24;
  if(bankLimit)for(let i=0;i<KNOTS;i++){
    const before=3*((i-3)&(KNOTS-1)),after=3*((i+3)&(KNOTS-1));
    const ax=axes[before],ay=axes[before+1],bx=axes[after],by=axes[after+1];
    const span=Math.hypot(ax,ay)*Math.hypot(bx,by);
    const turn=(ax*by-ay*bx)/(span+.065*length*length);
    banks[i]=bankLimit*Math.tanh(turn*2.25);
  }
  return {id,seed,species,length,style,knots,axes,banks,rate,
    start:school?tankSeed+cohort*.381966+(signature-.5)*.012:signature,
    pitchLimit:s.wall||pulse?Infinity:style.style==='glide'?.49:style.style==='cruise'?.57:.88,
    beatPhase:second,tempo:(school?tankSeed:second)*TAU,
    direction:(school?tankSeed:signature)<.5?-1:1,
    pulse:breathing};
}

// A periodic cubic B-spline gives a continuous position and tangent, including
// across the seam. The control polygon and all clearance checks stay off the frame loop.
function sample(course, seconds) {
  const {style,rate,tempo,start,direction,knots,axes}=course;
  const {tick, activity, strokes}=strokeClock(style,seconds,tempo);
  const step=unit(start+direction*rate*tick)*KNOTS;
  const k=Math.floor(step),t=step-k,u=1-t;
  const a=3*((k-1)&(KNOTS-1)),b=3*k,c=3*((k+1)&(KNOTS-1)),d=3*((k+2)&(KNOTS-1));
  const wa=u*u*u/6,wb=(4-6*t*t+3*t*t*t)/6,wc=(1+3*t+3*t*t-3*t*t*t)/6,wd=t*t*t/6;
  const x=wa*knots[a]+wb*knots[b]+wc*knots[c]+wd*knots[d];
  const y=wa*knots[a+1]+wb*knots[b+1]+wc*knots[c+1]+wd*knots[d+1];
  const phase=unit(course.beatPhase+strokes);
  const z=wa*knots[a+2]+wb*knots[b+2]+wc*knots[c+2]+wd*knots[d+2]+course.pulse*Math.sin(phase*TAU);
  let dx=(wa*axes[a]+wb*axes[b]+wc*axes[c]+wd*axes[d])*direction;
  let dy=(wa*axes[a+1]+wb*axes[b+1]+wc*axes[c+1]+wd*axes[d+1])*direction;
  let dz=(wa*axes[a+2]+wb*axes[b+2]+wc*axes[c+2]+wd*axes[d+2])*direction;
  const rise=course.pitchLimit*Math.hypot(dx,dy);
  if(Number.isFinite(rise))dz=clamp(dz,-rise,rise);
  const norm=Math.hypot(dx,dy,dz)||1;
  dx/=norm;dy/=norm;dz/=norm;
  const lean=course.banks;
  const bank=(wa*lean[a/3]+wb*lean[b/3]+wc*lean[c/3]+wd*lean[d/3])*direction*(.35+.65*activity);
  return {species:course.species,id:course.id,seed:course.seed,length:course.length,x,y,z,dx,dy,dz,phase,activity,bank};
}

export function exhibitSwimmers(tank, shape, seconds, animals=[]) {
  // A real tank has permanent animal records. Construction previews and snapshots
  // without records use stable inventory slots and never write to the game state.
  const records=animals.length===tank.fish.length?animals:tank.fish;
  let cache=exhibits.get(shape);
  if(!cache){cache={courses:[]};exhibits.set(shape,cache);}
  const courses=cache.courses, result=[];
  let shoalSlot=0;
  for(let i=0;i<records.length;i++){
    const record=records[i], species=typeof record==='string'?record:record.species;
    if(!FISH_FORMS[species])continue;
    const id=record.id??(tank.id||tank.type)+'/'+species+'/'+i;
    const schoolIndex=FISH_FORMS[species].style==='shoal'?shoalSlot++:0;
    let course=courses[i];
    if(!course || course.id!==id || course.species!==species || course.schoolIndex!==schoolIndex || course.lengthCm!==record.lengthCm){
      course=makeCourse(species,id,tank,shape,record,schoolIndex);
      course.schoolIndex=schoolIndex;
      course.lengthCm=record.lengthCm;
      courses[i]=course;
    }
    const pose=sample(course,seconds);
    if(record.coat)pose.coat=record.coat;
    result.push(pose);
  }
  courses.length=records.length;
  return result;
}

// Distance along a connected channel, in tiles. Integrating the surge term
// keeps speed, position and stroke phase continuous at any frame rate.
export function jointSwimClock(species,seed,seconds) {
  const style=FISH_FORMS[species], tempo=seed*.71;
  const {tick, paceFactor, activity, strokes}=strokeClock(style,seconds,tempo);
  const initial=strokeClock(style,0,tempo);
  const pace=(style.pace*3.8+.029)*(.88+(seed%23)*.01);
  return {distance:(tick-initial.tick)*pace,speed:pace*paceFactor,activity,
    phase:unit(seed*.013+strokes-initial.strokes)};
}

function jointExcursion(style) {
  return Math.min(style.climb,style.level,1-style.level);
}

export function jointWaterLevel(species,seed,seconds) {
  const style=FISH_FORMS[species];
  return style.level+jointExcursion(style)*Math.sin(seed+seconds*style.pace*10);
}

export function jointSwimPose(entry,s,seconds,animal) {
  const {species,seed}=entry, style=FISH_FORMS[species];
  const {length,vertical}=sizes(species,animal,s);
  const phase=entry.phase??unit(seed*.013+seconds*style.beat);
  // The highest stand in a joint is .31 wide and 1.32 times its .82 height
  // (see the exhibit builder). A common water layer keeps the whole body
  // clear when its head enters the next module before its center does.
  const floor=s.glassBottom+.38+vertical,top=s.glassTop-vertical-.025;
  const wave=seed+seconds*style.pace*10;
  const z=floor+(top-floor)*jointWaterLevel(species,seed,seconds);
  const slope=(top-floor)*jointExcursion(style)*Math.cos(wave)*style.pace*10/(entry.speed||.2);
  const norm=Math.hypot(entry.dx,entry.dy,slope)||1;
  return {species,id:animal?.id,...(animal?.coat?{coat:animal.coat}:{}),seed,x:entry.x,y:entry.y,z,length,phase,
    dx:entry.dx/norm,dy:entry.dy/norm,dz:slope/norm,activity:entry.activity??.74};
}


// A painted tank face only needs the horizontal course and the water layer.
// Both cameras sample the same species' pace, surge, stroke rate and habitat.
export function panelSwimmer(species, seed, seconds) {
  const style=FISH_FORMS[species];
  if(!style)return null;
  const offset=seed*2.399963229728653;
  const {tick, strokes}=strokeClock(style,seconds,offset);
  const theta=tick*TAU*style.pace+offset;
  const turn=Math.cos(theta);
  const center=style.style==='station'?.54*Math.sin(offset*.7):.07*Math.sin(offset*.7);
  const along=center+style.span*Math.sin(theta);
  const phase=unit(seed*.013+strokes);
  const lift=style.style==='pulse'?.083*Math.sin(phase*TAU):0;
  const level=clamp(style.level+style.climb*.48*Math.sin(theta*1.7+offset)
    + .07*Math.sin(offset)+lift,.04,.96);
  return {along, level, bearing:Math.atan2(turn,.42*Math.sin(theta)),phase,length:style.length};
}
