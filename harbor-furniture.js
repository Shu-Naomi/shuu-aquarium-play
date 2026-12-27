import { R, frame, planks, noise, ink, gold, pale, gleam } from './venue-pixels.js';

export function paw(g,x,y,size,c){
  const pixel=(dx,dy,w,h)=>R(g,x+dx*size,y+dy*size,w*size,h*size,c);
  pixel(-3,1,6,3);pixel(-2,0,4,1);pixel(-4,2,8,1);
  for(const [a,b] of [[-5,-2],[-2,-4],[1,-4],[4,-2]])pixel(a,b,2,3);
}
function locker(g,w,h,face){
  planks(g,w,h,'#286c71');
  frame(g,2,2,w-4,h-4,ink,'#74d7bf','#246668',2);
  if(face!=='front'){
    frame(g,w*.19,h*.28,w*.62,h*.44,'#19434b',gold,'#174f59',2);
    paw(g,w/2,h/2,1.5,gleam);return;
  }
  frame(g,4,4,w-8,h-8,'#173842',gleam,'#113c4e',2);
  for(let row=0;row<2;row++){
    const y=row*(h-12)/2+8;
    for(let i=0;i<3;i++){
      const x=8+i*(w-14)/3,k=Math.floor((w-14)/3)-2;
      const c=['#ed9963','#eac775','#80cdc9','#faaca6','#8dc579','#d0855d'][i+3*row];
      frame(g,x,y+3,k,13,'#773f35','#fff2cb',c);
      R(g,x+1,y+1,k-2,3,gold);R(g,x+1,y+1,k-2,1,gleam);
      R(g,x+1,y+9,k-2,4,'#fff4cf');R(g,x+3,y+10,k-6,2,'#c5754b');
    }
    R(g,5,y+16,w-10,2,'#ad7351');R(g,5,y+16,w-10,1,gleam);
  }
  R(g,7,6,2,h-12,'#ffffff60');
  R(g,w-7,h*.36,3,13,ink);R(g,w-7,h*.36,2,12,gleam);
}
function wood(g,w,h,face){
  planks(g,w,h,'#a05537');
  if(face==='top'){
    frame(g,1,1,w-2,h-2,'#673f37','#ffcd80','#ce7742',2);
    frame(g,5,5,w-10,h-10,'#724336',gleam,'#205762',2);
    paw(g,w/2,h/2,Math.min(w,h)/17,'#fce1a7');
  }else {R(g,0,0,w,2,'#ffca79');R(g,0,h-2,w,1,'#783628');}
}
function quilt(g,w,h,face){
  frame(g,0,0,w,h,'#802f35','#ffba89','#da6053',2);
  for(let i=4;i<w-2;i+=5)R(g,i,3,2,1,'#ffe1bd');
  if(face==='top'&&h>20&&w>20){
    R(g,4,4,w-8,h-8,'#f9d599');noise(g,w,h,287,.1);
    paw(g,w*.5,h*.48,2,'#c57145');
  }
}
export const petPaints={locker,wood,quilt};
export function petFurniture(type,part){
  if(type==='snackLocker'){
    part(.10,.14,0,.8,.72,.10,'plinth');
    part(.06,.11,.10,.88,.78,.11,'wood');
    part(.09,.13,.21,.82,.74,.91,'locker');
    part(.08,.12,1.12,.84,.76,.04,'brass');
    part(.04,.08,1.16,.92,.84,.10,'wood');
  }else{
    part(.06,.08,0,.88,.84,.10,'wood');
    part(.18,.22,.10,.64,.65,.11,'quilt');
    part(.06,.08,.10,.88,.14,.24,'quilt');
    for(const x of [.06,.82])part(x,.22,.10,.12,.65,.17,'quilt');
    part(.06,.87,.10,.88,.08,.05,'quilt');
  }
}
