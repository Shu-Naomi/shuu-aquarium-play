// Animation only. All timings use the resident's clock, never a calendar
// minute. A paused camera can orbit the same sleeping pose indefinitely.
function soften(t){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t);
}

export function restCue(dog){
  const trip=dog.trip;
  const kind=trip?.phase??dog.idle?.kind;
  if(!kind||kind==='walk'&&!trip?.bowl)return null;
  const remaining=Math.max(0,dog.rest);
  if(kind==='walk'||kind==='sit')return {kind,bowl:true,amount:1};
  if(kind==='down'){
    const amount=soften((2.5-remaining)/.58)*soften(remaining/.42);
    return {kind,bowl:true,amount};
  }
  const elapsed=(trip?7:dog.idle.duration)-remaining;
  const fade=soften(elapsed/.44)*soften(remaining/.46);
  if(kind!=='sleep')return {kind,amount:fade,elapsed};
  // Sit down first. Uncurl, then leave the front paws planted while the
  // hindquarters rise. The bed supports the dog until the last step off.
  const curl=soften((elapsed-.3)/.6)*soften((remaining-1.75)/.65);
  const stretch=soften((1.85-remaining)/.43)*soften((remaining-.44)/.55);
  const onBed=trip?soften(elapsed/.36)*soften(remaining/.42):0;
  return {kind,amount:fade,curl,stretch,onBed,elapsed,tail:!!(trip??dog.idle).tail};
}

// The logical position remains on the accessible side of the furniture.
// During the hop only the render position travels over the cushion.
export function dogPlace(dog){
  if(dog.trip?.phase!=='sleep')return dog.position;
  const {onBed}=restCue(dog),{x,y}=dog.position,bed=dog.trip.item;
  return {x:x+(bed.x+.5-x)*onBed,y:y+(bed.y+.5-y)*onBed,
    height:.21*onBed+.075*Math.sin(Math.PI*onBed)};
}

export function restAfterStroll(dog){
  dog.steps=0;
  dog.moving=false;
  dog.rest=1.8+Math.random()*3;
  // Use regular glances, sniffing, sitting and wagging between longer poses.
  // A newly purchased bed should take priority over a nap on the floor.
  if(dog.activeSeconds<(dog.longRestAfter??0)||Math.random()>.54)return;
  const options=['scratch','lie'];
  if(!dog.furniture.some(e=>e.type==='dogBed'))options.push('sleep');
  const choices=options.filter(name=>name!==dog.previousIdle);
  const kind=choices[Math.floor(Math.random()*choices.length)];
  dog.rest=kind==='sleep'?7:kind==='scratch'?2.9:3.9;
  dog.idle={kind,duration:dog.rest,tail:Math.random()<.5};
  dog.previousIdle=kind;
  dog.longRestAfter=dog.activeSeconds+dog.rest+6;
}
