// Orthographic pixel elevations provide the paint and silhouette for both cameras.
// The middle of the image stays transparent, all the way through the gate.
const width=156,height=166;
const ink='#233546',brass='#caa262',light='#ffe0a3',navy='#27465b';
const plates=new Map(),sprites=new Map();
function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
export function hasEntranceArt(style){return style==='tide'||style==='harbor';}

function brush(g){
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  function line(points,color,thickness=1){
    for(let i=1;i<points.length;i++){
      let [x,y]=points[i-1];const [xx,yy]=points[i],dx=Math.abs(xx-x),dy=-Math.abs(yy-y);
      const sx=x<xx?1:-1,sy=y<yy?1:-1;let err=dx+dy;
      for(;;){rect(x,y,thickness,thickness,color);if(x===xx&&y===yy)break;
        const e=err*2;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
    }
  }
  function poly(points,color){
    const ys=points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const crosses=[],row=y+.5;
      for(let j=0;j<points.length;j++){
        const [a,b]=points[j],[c,d]=points[(j+1)%points.length];
        if((b>row)!==(d>row))crosses.push(a+(row-b)*(c-a)/(d-b));
      }
      crosses.sort((a,b)=>a-b);
      for(let j=0;j<crosses.length;j+=2){
        const x=Math.ceil(crosses[j]-.5);rect(x,y,Math.ceil(crosses[j+1]-.5)-x,1,color);
      }
    }
  }
  return {rect,line,poly};
}

function paintTide({rect,line,poly}){
  const surf='#62d4d4',foam='#d7fff1',aqua='#218f9c',deep='#175670';
  for(const x of [5,129]){
    // Sapphire glass ribs stand on a limestone and brass shoe.
    rect(x,151,22,13,ink);rect(x+2,153,18,7,'#6e8790');rect(x+2,153,14,2,'#dfc79a');
    rect(x+1,160,20,2,'#a8b7a8');rect(x+3,145,16,8,navy);rect(x+4,147,14,3,brass);
    poly([[x+3,145],[x+5,58],[x+2,51],[x+19,49],[x+16,67],[x+18,145]],deep);
    poly([[x+5,144],[x+7,60],[x+13,55],[x+12,103],[x+9,143]],'#65cfc6de');
    poly([[x+10,144],[x+12,100],[x+13,58],[x+17,52],[x+14,146]],'#378ea6');
    line([[x+6,135],[x+8,93],[x+8,74]],'#bbf0db');line([[x+10,102],[x+13,90]],'#94decc');
    rect(x+2,53,18,4,ink);rect(x+3,53,15,2,brass);
    for(const y of [80,126]){rect(x+4,y,13,3,'#427782');rect(x+5,y,10,1,'#d9c483');}
    for(const [a,b] of [[9,71],[11,76],[8,111],[10,117]])rect(x+a,b,1,2,foam);
    rect(x+4,142,13,2,'#e1d39c');
  }
  // Glass corbels climb up to the two different ends of the wave.
  poly([[130,54],[131,41],[143,35],[148,33],[145,48],[142,54]],deep);
  poly([[132,51],[135,42],[144,38],[141,49]],'#70c9be');
  line([[135,50],[141,41]],'#cce2c8');rect(131,51,15,2,brass);
  // A curling breaker rises out of the lintel, with scalloped glass between its brass ribs.
  const wave=[[0,46],[15,37],[28,30],[39,19],[45,10],[55,4],[66,2],[75,5],[81,13],
    [73,11],[68,15],[67,22],[71,26],[81,25],[91,19],[102,11],[112,10],[121,14],[126,21],
    [119,19],[114,23],[116,29],[124,33],[136,32],[151,27],[155,31],[147,41],
    [138,47],[124,49],[114,46],[102,41],[88,41],[73,45],[61,50],[46,52],[31,49],[21,53],[6,58],[1,55]];
  poly(wave,ink);
  poly([[3,46],[26,33],[41,19],[48,10],[56,6],[67,4],[73,7],[76,9],[69,9],[64,14],[62,22],
    [66,29],[73,32],[83,30],[93,23],[104,15],[112,13],[119,16],[114,17],[110,21],[110,28],
    [116,34],[124,37],[138,36],[150,31],[143,39],[136,43],[125,46],[112,42],[102,38],
    [87,38],[73,42],[60,47],[47,49],[31,46],[19,50],[5,55]],'#309ba7');
  poly([[7,46],[27,35],[43,20],[50,12],[61,7],[70,6],[63,10],[57,18],[56,26],[60,32],
    [66,35],[57,34],[52,30],[38,35],[23,43]],surf);
  poly([[55,30],[57,18],[62,12],[66,11],[62,17],[61,23],[64,29],[72,33],[79,33],[70,36],[61,34]],foam);
  poly([[77,35],[88,31],[97,22],[108,16],[112,16],[107,20],[105,27],[107,31],[98,30],[89,34]],'#83ded3');
  line([[8,52],[26,43],[41,42],[49,45],[61,44],[78,38],[96,35],[109,37],[124,43],[136,41],[147,35]],'#e3e6b3',2);
  line([[20,45],[32,39],[42,38],[51,39]],'#377d8a');line([[93,33],[101,32],[108,34]],foam);
  for(const [x,y] of [[46,16],[49,11],[52,9],[62,5],[35,26],[85,27],[98,21],[131,38]]){
    rect(x,y,3,1,foam);rect(x+1,y-1,1,1,'#ebfede');
  }
  // Fish-scale glass panes and rose-brass retainers follow the broken wave edge.
  for(const [x,y] of [[9,48],[25,40],[41,34],[80,35],[111,35],[141,36]]){
    rect(x,y,2,4,'#747756');rect(x,y,1,3,light);
  }
}
function paintHarbor({rect,line,poly}){
  const roof='#a54a40',red='#bc5847',ivory='#e4ddbc',side='#869397',steel='#46576a';
  // The beam is a timber gangway, with a brass compass rose suspended above the opening.
  rect(18,54,120,12,ink);rect(19,55,118,2,brass);rect(22,58,112,5,'#7d5a43');
  for(let x=25;x<131;x+=11){rect(x,59,6,1,'#ac8860');rect(x+1,60,1,2,'#55493e');}
  line([[21,64],[37,73],[44,65]],ink,2);line([[112,65],[119,73],[135,64]],ink,2);
  for(const [left,right] of [[27,72],[84,129]]){
    const mid=(left+right)>>1;
    line([[left,39],[left+6,43],[mid,46],[right-6,44],[right,41]],'#4b5354',2);
    for(let x=left+4;x<right;x+=9){
      const y=41+Math.round(4*Math.sin((x-left)/(right-left)*Math.PI));
      poly([[x,y],[x+6,y+1],[x+3,y+8]],x%2?'#bd694e':'#e4bc79');
    }
  }
  poly([[65,51],[73,46],[84,46],[91,51],[94,59],[89,68],[78,73],[67,68],[62,59]],ink);
  poly([[67,52],[74,48],[83,48],[90,53],[91,59],[87,66],[78,70],[69,66],[65,59]],brass);
  poly([[68,54],[75,50],[82,50],[88,54],[88,61],[84,65],[78,67],[71,64],[68,60]],navy);
  poly([[78,51],[80,57],[87,59],[80,61],[78,67],[76,61],[69,59],[76,57]],'#d6c28b');
  poly([[78,51],[78,59],[75,61],[76,57]],'#fff0c3');rect(77,58,3,3,'#78b9b8');
  for(const x of [3,127]){
    // Stepped masonry, arched blue windows, a lantern gallery and a weathered copper roof.
    const silhouette=[[x+4,151],[x+7,111],[x+9,49],[x+18,49],[x+21,108],[x+24,151]];
    poly(silhouette,ink);poly([[x+6,151],[x+9,108],[x+10,51],[x+17,51],[x+20,107],[x+22,151]],ivory);
    poly([[x+15,51],[x+17,51],[x+20,107],[x+22,151],[x+15,151]],'#b3b6a7');
    for(const [y,h,w] of [[70,13,9],[108,17,13],[138,7,16]]){
      const left=x+14-Math.floor(w/2);rect(left,y,w,h,red);rect(left+w-3,y,3,h,'#8a493f');
      rect(left+1,y,w-3,1,'#dc8f71');
    }
    for(const [xx,yy] of [[10,90],[13,98],[11,133],[15,61]])rect(x+xx,yy,3,1,'#a8aaa1');
    for(const y of [91,132]){
      rect(x+10,y,7,8,steel);rect(x+11,y-2,5,4,steel);rect(x+12,y,3,6,'#66a6b0');
      rect(x+12,y,1,4,'#adcfbd');rect(x+9,y+7,9,2,brass);
    }
    rect(x+3,150,22,12,ink);rect(x+4,152,20,7,'#737e82');rect(x+5,152,16,2,'#ccd0b3');
    rect(x+2,160,24,3,steel);rect(x+4,160,20,1,'#b1b9a8');
    rect(x+2,42,23,7,ink);rect(x+4,44,19,3,steel);rect(x+2,43,22,1,brass);
    for(let a=3;a<=23;a+=4)rect(x+a,37,1,6,ink);
    rect(x+2,37,22,1,'#b49262');
    rect(x+6,23,16,18,ink);rect(x+8,24,12,15,'#d79b4a');rect(x+9,26,9,10,'#f3ce72');
    rect(x+11,29,6,5,'#fff6bc');rect(x+8,34,12,2,'#ab793f');
    for(const off of [9,17])rect(x+off,24,1,16,steel);
    rect(x+5,40,17,2,brass);rect(x+2,21,23,3,ink);
    poly([[x+3,21],[x+6,17],[x+11,15],[x+13,9],[x+15,9],[x+17,15],[x+21,17],[x+24,21]],roof);
    line([[x+5,20],[x+8,17],[x+11,16],[x+13,13]],'#e49a65');
    rect(x+13,5,2,8,ink);rect(x+13,4,2,2,brass);
  }
}
// Sample inside the painted silhouette. Its dark one-pixel outline is the
// chamfer edge, while the masonry bands, glass and lantern colors wrap around it.
function edgeColor(data,x,y,dx,dy){
  let sample=0,brightest=-1;
  for(let n=0;n<=4;n++){
    const xx=x-dx*n,yy=y-dy*n;
    if(xx<0||yy<0||xx>=width||yy>=height)break;
    const i=(yy*width+xx)*4;
    if(data[i+3]<120)break;
    const luma=data[i]*.3+data[i+1]*.55+data[i+2]*.15;
    if(luma>brightest){sample=i;brightest=luma;}
  }
  const shade=dy<0?1.05:dy>0?.65:.78;
  const rgb=[0,1,2].map(k=>Math.max(0,Math.min(255,Math.round(data[sample+k]*shade))));
  return 'rgb('+rgb.join(',')+')';
}
// Trace exposed edges once to give the gate visible sides and an underside.
function profile(data){
  const step=2,cols=Math.ceil(width/step),rows=Math.ceil(height/step);
  const solid=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows&&data[(Math.min(y*step+1,height-1)*width+Math.min(x*step+1,width-1))*4+3]>128;
  const sides=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!solid(x,y))continue;
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
      if(solid(x+dx,y+dy))continue;
      const xx=x*step,yy=y*step;
      sides.push({u:(xx+(dx>0?step:0))/width,v:(yy+(dy>0?step:0))/height,
        u2:Math.min(1,(xx+(dx===0||dx>0?step:0))/width),v2:Math.min(1,(yy+(dy===0||dy>0?step:0))/height),
        dx,dy,color:edgeColor(data,Math.min(xx+1,width-1),Math.min(yy+1,height-1),dx,dy)});
    }
  }
  return sides;
}
export function entrancePlate(style){
  if(!hasEntranceArt(style))return null;
  if(!plates.has(style)){
    const art=canvas(width,height),g=art.getContext('2d');
    (style==='tide'?paintTide:paintHarbor)(brush(g));
    plates.set(style,{art,sides:profile(g.getImageData(0,0,width,height).data),depth:style==='tide'?.095:.115});
  }
  return plates.get(style);
}
export function entranceSprite(style,rotation){
  const key=style+'/'+rotation;
  if(sprites.has(key))return sprites.get(key);
  const p=entrancePlate(style),front=rotation===0||rotation===3;
  // u follows the gate lintel, d follows its thickness. Both rotate on the floor grid.
  const ux=[1,-1,-1,1][rotation],uy=[1,1,-1,-1][rotation];
  const dx=[-1,-1,1,1][rotation],dy=[1,-1,-1,1][rotation];
  const span=150,rise=139,slope=15/36,thick=span*p.depth;
  const cw=Math.ceil(span+thick)+4,ch=Math.ceil(rise+(span+thick)*slope)+4;
  const out=canvas(cw,ch),g=out.getContext('2d');g.imageSmoothingEnabled=false;
  function plane(depth,texture){
    const x=cw/2-ux*span/2+dx*depth,y=2+(span+thick)*slope/2-uy*span*slope/2+dy*depth*slope;
    g.setTransform(ux*span/width,uy*span*slope/width,0,rise/height,x,y);
    g.drawImage(texture,0,0);
  }
  const sign=front?1:-1;
  const near=sign*thick/2;
  const project=(u,v,d)=>[cw/2+ux*span*(u-.5)+dx*d,2+(span+thick)*slope/2+uy*span*slope*(u-.5)+v*rise+dy*d*slope];
  plane(-near,p.art);
  g.setTransform(1,0,0,1,0,0);
  for(const edge of p.sides){
    if(edge.dy>0||edge.dx*uy<0)continue;
    const corners=[project(edge.u,edge.v,-near),project(edge.u2,edge.v2,-near),
      project(edge.u2,edge.v2,near),project(edge.u,edge.v,near)];
    g.fillStyle=edge.color;g.strokeStyle=edge.color;g.lineWidth=.65;
    g.beginPath();corners.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.stroke();
  }
  plane(near,p.art);
  sprites.set(key,out);return out;
}
