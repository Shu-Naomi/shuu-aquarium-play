// Both cameras sample the same saved movement and animation clock.
export function staffPose(person,state){
  const work=person.work;
  if(work?.away || !Number.isFinite(work?.x)||!Number.isFinite(work?.y))return null;
  const fraction=state.speed===0?1:Math.max(0,Math.min(1,state.clockFraction??1));
  const blend=(prev,next)=>Number.isFinite(prev)?prev+(next-prev)*fraction:next;
  const clock=state.minute+(state.clockFraction||0);
  const frame=work.action==='walk'?Math.floor((work.gait||0)*8):Math.floor(clock*1.75);
  return {x:blend(work.prevX,work.x),y:blend(work.prevY,work.y),frame};
}

export function staffPixel(image,rect,p){
  if(p.x<rect.x || p.y<rect.y || p.x>=rect.x+rect.w || p.y>=rect.y+rect.h)return false;
  const x=Math.floor((p.x-rect.x)*image.width/rect.w),y=Math.floor((p.y-rect.y)*image.height/rect.h);
  return image.getContext('2d').getImageData(x,y,1,1).data[3]>64;
}
