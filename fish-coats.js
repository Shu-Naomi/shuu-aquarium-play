// Light ramps for the five rare fish, from shadow to reflected light.
// Only the colour changes. Eyes, markings, silhouettes and motion all come
// from the actual species and its current swimming cell.
function ramp(colours){
  const rgb=colours.map(c=>[c>>16,(c>>8)&255,c&255]);
  const table=new Uint8ClampedArray(256*3);
  for(let i=0;i<256;i++){
    const at=(rgb.length-1)*i/255,lo=Math.floor(at),hi=Math.ceil(at),mix=at-lo;
    for(let k=0;k<3;k++)table[i*3+k]=rgb[lo][k]*(1-mix)+rgb[hi][k]*mix;
  }
  return table;
}
const colour={
  lilac:ramp([0x161530,0x473a76,0x9f7fd7,0xdcc3fa,0xffedfc]),
  gold:ramp([0x1c253c,0x75482b,0xc88024,0xf5c453,0xfff7b2]),
  copper:ramp([0x282536,0x965332,0xe89436,0xffc95a,0xffeaa7]),
  dawn:ramp([0x25233e,0x804b78,0xdb7294,0xffaca6,0xffedbf]),
  blush:ramp([0x21263d,0x62517e,0xb38fae,0xffd1c7,0xfff8d0]),
  pearl:ramp([0x1b2941,0x7a83a6,0xb7cce4,0xdcf4ef,0xfffddc]),
  opal:ramp([0x1c2341,0x8469a2,0xdfc5e7,0xfde5ed,0xfff3ce]),
  snow:ramp([0x13243a,0x6c88a4,0xcedce8,0xfff4e2,0xfffdf3]),
  ice:ramp([0x111e38,0x374962,0x6c95b4,0xc2e1f1,0xefffff])
};

export function shadeCell(data,coat){
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const r=data[i],g=data[i+1],b=data[i+2];
    const level=Math.round((3*r+5*g+2*b)*.1);
    // Keep the pupils, ink outlines and tiny white glints distinct.
    if(level<53||level>240)continue;
    const warm=r>b+19;
    let shades=colour[coat];
    if(coat==='snow'&&!warm)shades=colour.ice;
    if(coat==='dawn'&&!warm)shades=colour.blush;
    if(coat==='pearl'&&warm)shades=colour.opal;
    if(coat==='gold'&&warm)shades=colour.copper;
    if(coat==='lilac'&&warm)continue; // Keep the yellow tail of the blue tang.
    const k=level*3;
    data[i]=shades[k];data[i+1]=shades[k+1];data[i+2]=shades[k+2];
  }
}

// Demand-load a few frames instead of holding another full sheet for every
// colour. The cache dies with its source atlas and uses no Canvas filter.
const caches=new WeakMap();
function rareCell(image,coat,sx,sy,sw,sh){
  if(typeof document==='undefined'||!Object.hasOwn(colour,coat))return null;
  let frames=caches.get(image);
  if(!frames){frames=new Map();caches.set(image,frames);}
  const id=coat+'/'+sx+'/'+sy;
  if(frames.has(id))return frames.get(id);
  if(frames.size>=72)frames.delete(frames.keys().next().value);
  let tile=null;
  try{
    tile=document.createElement('canvas');tile.width=sw;tile.height=sh;
    const g=tile.getContext('2d',{willReadFrequently:true});
    g.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
    const frame=g.getImageData(0,0,sw,sh);
    shadeCell(frame.data,coat);
    g.putImageData(frame,0,0);
  }catch{
    // A device can block pixel reads. Preserve the original pose and label.
    tile=null;
  }
  frames.set(id,tile);
  return tile;
}

export function paintCell(g,coat,image,sx,sy,sw,sh,x,y,w,h){
  const cell=coat&&rareCell(image,coat,sx,sy,sw,sh);
  if(cell)g.drawImage(cell,0,0,sw,sh,x,y,w,h);
  else g.drawImage(image,sx,sy,sw,sh,x,y,w,h);
}
