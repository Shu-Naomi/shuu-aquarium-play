import { APP_VERSION } from './version.js';
import { playDirectorCue } from './director-audio.js';

export function showOpening({resume=false, intro=true, onStart}) {
  const root=document.getElementById('opening');
  const aquarium=document.getElementById('aquarium');
  const skip=document.getElementById('studio-intro');
  const stage=skip.querySelector('.studio-stage');
  const title=document.getElementById('shione-title');
  const enter=document.getElementById('title-enter');
  const replay=document.getElementById('title-replay');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sheet=document.getElementById('studio-frames');
  let raf;
  aquarium.inert=true;
  root.hidden=false;
  enter.querySelector('.title-start').textContent=resume?'つづきから':'タップしてはじめる';
  document.getElementById('title-version').textContent='v'+APP_VERSION;

  function showTitle(){
    cancelAnimationFrame(raf);
    skip.hidden=true;
    title.hidden=false;
    enter.focus({preventScroll:true});
  }
  function play(){
    title.hidden=true;
    skip.hidden=false;
    skip.focus({preventScroll:true});
    stage.classList.remove('signed','arriving');
    const draw=studioRenderer(stage.querySelector('canvas'),sheet);
    if(!draw){showTitle();return;}
    const requested=performance.now();
    let start;
    let barked=false, last=-1;
    function tick(now){
      // Wait for the first cel without trapping anyone on a stalled request.
      if(!sheet.complete){
        if(now-requested>2000)showTitle();
        else raf=requestAnimationFrame(tick);
        return;
      }
      if(!sheet.naturalWidth){showTitle();return;}
      start??=now;
      const time=Math.max(0,(now-start)/1000);
      if(time>=4){showTitle();return;}
      // Hold on a still signature when the player prefers reduced motion.
      const t=reduce?3.6:time;
      const pose=studioPose(t);
      const barking=pose.cel===3;
      if(barking && !barked){barked=true;playDirectorCue('bark');}
      if(t-last>=1/30){
        draw(pose);
        stage.classList.toggle('arriving',t>=.32);
        stage.classList.toggle('signed',t>=1.72);
        last=t;
      }
      raf=requestAnimationFrame(tick);
    }
    tick(requested);
  }
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  root.addEventListener('click',event=>event.stopPropagation(),options);
  skip.addEventListener('click',showTitle,options);
  replay.addEventListener('click',play,options);
  enter.addEventListener('click',event=>{
    event.stopPropagation();
    listeners.abort();
    root.hidden=true;
    aquarium.inert=false;
    onStart();
  },options);
  document.addEventListener('keydown',event=>{
    if(event.altKey || event.ctrlKey || event.metaKey)return;
    if(event.key==='Escape' && !skip.hidden)showTitle();
    if(event.key==='Enter' || event.key===' '){
      event.preventDefault();
      if(!event.repeat)(!skip.hidden?skip:document.activeElement===replay?replay:enter).click();
    }
  },options);
  if(intro)play();else showTitle();
}

// Six illustrated cels, ordered left to right in two rows. Keep the original
// silhouettes and use the centre of the chest as a consistent running anchor.
export function studioPose(t){
  if(t<1.26){
    const p=t/1.26;
    const cel=Math.floor(t*8)%2;
    return {cel,x:Math.round(-310+694*p*(1.46-.46*p))};
  }
  if(t<1.72)return {cel:2,x:384};
  if(t<2.46)return {cel:3,x:384};
  return {cel:4+Math.floor((t-2.46)*5)%2,x:384};
}

function studioRenderer(canvas,sheet){
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  // Only the illustrated strip is part of the animation. The typography and
  // controls below it in the storyboard are replaced with native controls.
  const anchors=[111,175,266,270,268,268];
  return ({cel,x})=>{
    // Extend the runway beyond the central 16:9 composition on wide phones.
    const centre=x+384;
    const left=centre-anchors[cel]+10;
    ctx.clearRect(0,0,1536,247);
    ctx.drawImage(sheet,(cel%3)*553+10,Math.floor(cel/3)*466+10,533,238,left,9,533,238);
    // Feather the empty side margins into the wide background.
    const edge=ctx.createLinearGradient(left,0,left+533,0);
    edge.addColorStop(0,'transparent');
    edge.addColorStop(cel===0 ? .012 : cel===1 ? .084 : .16,'black');
    edge.addColorStop(cel<2 ? (anchors[cel]+80)/533 : .86,'black');
    if(cel<2)edge.addColorStop((anchors[cel]+138)/533,'transparent');
    edge.addColorStop(1,'transparent');
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=edge;
    ctx.fillRect(0,0,1536,247);
    ctx.globalCompositeOperation='source-over';
  };
}
