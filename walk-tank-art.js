// Small materials and cutout sprites for the walking camera. Only the distant
// water is baked into the backdrop. Every leaf and rock can pass in front of a fish.
const materials = new Map();
const tau = Math.PI * 2;

function cached(key, w, h, paint) {
  if (!materials.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'));
    materials.set(key, canvas);
  }
  return materials.get(key);
}

function rect(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

// Fill individual scanlines so a leaf keeps its sharp stair-step edge when enlarged.
function facet(g, points, color) {
  const ys = points.map(p => p[1]);
  g.fillStyle = color;
  for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
    const at = y + .5, hits = [];
    for (let j = 0; j < points.length; j++) {
      const [x1, y1] = points[j], [x2, y2] = points[(j + 1) % points.length];
      if ((at >= y1) === (at >= y2)) continue;
      hits.push(x1 + (at - y1) * (x2 - x1) / (y2 - y1));
    }
    hits.sort((a,b) => a-b);
    for (let i = 1; i < hits.length; i += 2) {
      const left = Math.ceil(hits[i-1] - .5), right = Math.ceil(hits[i] - .5);
      g.fillRect(left, y, right-left, 1);
    }
  }
}

function seeded(seed) {
  let s = seed;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

function rock(g, x, y, w, h, colors) {
  const part = (pts, shade) => facet(g, pts.map(([u,v]) => [x+u*w,y+v*h]), colors[shade]);
  part([[0,.74],[.12,.43],[.32,.13],[.52,.04],[.82,.18],[.9,.4],[1,.72],[.9,.94],[.43,1],[.08,.9]], 0);
  part([[.04,.71],[.16,.42],[.34,.16],[.53,.07],[.79,.21],[.65,.41],[.42,.52],[.22,.72]], 3);
  part([[.05,.73],[.29,.65],[.42,.52],[.65,.41],[.49,.8],[.36,.93],[.1,.86]], 2);
  part([[.53,.8],[.68,.41],[.8,.23],[.86,.42],[.96,.72],[.87,.87],[.42,.94]], 1);
  part([[.18,.42],[.35,.17],[.5,.1],[.65,.14],[.48,.17],[.33,.3]], 4);
  part([[.15,.61],[.3,.47],[.4,.45],[.27,.52]], 4);
  part([[.61,.62],[.75,.48],[.8,.45],[.72,.59]], 2);
}

function rockCluster(g, marine) {
  const colors = marine ? ['#193a50','#305164','#466977','#70948e','#b3c0a4']
    : ['#243f45','#3c574f','#5a7461','#869780','#b4b795'];
  rock(g, 3, 13, 29, 23, colors);
  rock(g, 19, 2, 41, 35, colors);
  rock(g, 48, 20, 23, 15, colors);
  rock(g, 13, 25, 18, 11, colors);
  rock(g, 45, 31, 10, 5, colors);
  const moss = marine ? '#72998c' : '#91a765';
  for (const [x,y] of [[9,24],[11,23],[30,12],[32,11],[34,10],[40,14],[51,27],[18,30]]) {
    rect(g,x,y,3,1,moss);
  }
}

function fronds(g, marine) {
  const rand = seeded(790);
  const green = marine ? ['#174754','#266466','#39817a','#60a489','#a1c595']
    : ['#214a42','#2d6750','#4f8753','#77aa66','#b3c87c'];
  const n = 19;
  for (let i=0; i<n; i++) {
    const spread = (i * 7 % n) / (n-1) * 2 - 1;
    const x = 28 + spread*8, bottom = 61 - (i%3===0 ? 2 : 0);
    const height = 30 + (1-Math.abs(spread))*15 + rand()*15;
    const lean = spread*16 + (rand()-.5)*7;
    const wave = 1.5 * (i%2 ? 1 : -1);
    const width = 2+rand()*1.6;
    const light = i%4 === 1 ? 1 : 0;
    for (let row = 0; row<height; row++) {
      const t = row/height;
      const mid = x + lean*t*t + wave*Math.sin(t*6+i)*t;
      const blade = .5 + width*Math.sin(t*Math.PI)**.69;
      const left = Math.round(mid-blade*.5), right=Math.round(mid+blade*.5);
      const y = bottom-row;
      rect(g,left,y,right-left+1,1,green[1+light]);
      if (right-left > 1) rect(g,left,y,Math.max(1,Math.floor(blade*.43)),1,green[2+light]);
      if (blade>3 && t>.36 && Math.cos(t*11+i)>.3) rect(g,left,y,1,1,green[4]);
    }
  }
  for (let i=0; i<6; i++) {
    const x = 18+i*4;
    rect(g,x,60,4,2,green[0]); rect(g,x+1,60,2,1,green[2]);
  }
}

function kelp(g) {
  const rand = seeded(937);
  for(const [base,tip,height] of [[18,8,43],[38,47,38],[29,36,59],[24,17,50],[34,30,39]]) {
    const phase=rand()*tau;
    for(let y=0; y<height;y++) {
      const t=y/height, x=base+(tip-base)*t+2.5*Math.sin(t*6+phase);
      rect(g,x,61-y,2,1,'#398268');
      if(y%6!==2 || y<5)continue;
      const side=Math.floor(y/6)%2===0?1:-1;
      const length=(5+rand()*5)*(.65+.45*Math.sin(t*Math.PI)), lift=6+rand()*5;
      const end=x+length*side, mid=x+length*.6*side, top=61-y-lift;
      const points=[[x,61-y],[mid,top+lift*.65],[end,top+2],[end,top-2],[mid,top],[mid-2*side,top+2]];
      facet(g,points,'#236359');
      facet(g,[[x,61-y],[mid,top+lift*.4],[end,top-1],[mid,top+1]],'#76a664');
      rect(g,mid,top+1,2,1,'#a3c279');
    }
  }
}

function coral(g) {
  const rand = seeded(27162);
  const palette = ['#654765','#986073','#c17881','#e49787','#f8c39e','#ffe1b5'];
  // A fan of tapering, forked branches; shade all branches before stippling the tips.
  const limbs=[], tips=[];
  function limb(x, y, angle, len, radius, depth) {
    const endX=x+Math.sin(angle)*len, endY=y-Math.cos(angle)*len;
    const midX=(x+endX)/2 + (rand()-.5)*2.8, midY=(y+endY)/2;
    limbs.push({x,y,ex:midX,ey:midY,r:radius,q:radius*.79});
    limbs.push({x:midX,y:midY,ex:endX,ey:endY,r:radius*.79,q:radius*.58});
    if (!depth) {tips.push([endX,endY]); return;}
    const side=angle<0?-1:1;
    limb(endX,endY,angle*.72 + (rand()-.5)*.45,len*(.67+rand()*.17),radius*.75,depth-1);
    limb(midX,midY,angle + side*(.45+rand()*.27),len*(.48+rand()*.18),radius*.62,depth-1);
  }
  for(const [x,angle,len] of [[34,-.99,17],[35,-.49,20],[40,.18,22],[42,.77,20],[46,1.12,14]]) {
    limb(x,61,angle,len,3.6,3);
  }
  for(const [pass, offset, color] of [[1.18,0,palette[0]],[.86,0,palette[2]],[.42,-.55,palette[3]]]) {
    for (const {x,y,ex,ey,r,q} of limbs) {
      const n=Math.ceil(Math.max(Math.abs(ex-x),Math.abs(ey-y)));
      for (let k=0; k<=n; k++) {
        const t=k/n, radius=(r+(q-r)*t)*pass;
        rect(g,x+(ex-x)*t-radius+offset,y+(ey-y)*t-radius*.45,
          Math.max(1, Math.round(radius*2)),Math.max(1,Math.ceil(radius)),color);
      }
    }
  }
  for (const [x,y] of tips) {
    rect(g,x-1,y,2,2,palette[4]); rect(g,x-1,y,1,1,palette[5]);
  }
  rock(g,28,57,24,7,['#3c4b60','#596170','#838489','#a39891','#c5afa0']);
}

export function tankScenery(kind, marine) {
  const key = 'scenery/'+kind+'/'+!!marine;
  if (kind === 'rock') return cached(key,72,38,g=>rockCluster(g,marine));
  if (kind === 'coral') return cached(key,80,64,coral);
  if (kind === 'kelp') return cached(key,56,64,kelp);
  return cached(key,56,64,g=>fronds(g,marine));
}

const waterPalettes = {
  reef: [[67,175,191],[36,155,182],[23,134,170],[19,111,151],[17,94,132],[22,75,112]],
  deep: [[42,153,183],[26,126,166],[23,103,152],[22,82,133],[20,67,115],[22,54,94]],
  fresh:[[97,161,146],[70,144,134],[53,126,122],[44,111,110],[39,94,99],[35,80,91]]
};
const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

export function tankBackdrop(marine, deep) {
  const theme = marine ? deep ? 'deep' : 'reef' : 'fresh';
  return cached('back/'+theme,192,128,g=>{
    const palette = waterPalettes[theme], w=192, h=128;
    const img=g.createImageData(w,h), pixels=img.data;
    for(let y=0; y<h; y++) {
      for(let x=0; x<w; x++) {
        // A low-contrast underwater haze is tileable at both ends of each pane.
        const u=x*tau/w, v=y/(h-1);
        const veil=(Math.cos(u*3+v*.75)+.5*Math.sin(u*5+v*1.6))*.047;
        const color=Math.max(0,Math.min(4.999,(v*.92+.05+veil)*(palette.length-1)));
        const band=Math.floor(color), step=color-band;
        const t=Math.floor(step*8+(bayer[(y&3)*4+(x&3)]+.5)/16)/8;
        const i=(y*w+x)*4;
        for(let c=0;c<3;c++)pixels[i+c]=Math.round(palette[band][c]*(1-t)+palette[band+1][c]*t);
        pixels[i+3]=255;
      }
    }
    g.putImageData(img,0,0);
    const rand=seeded(4459);
    const mote=marine?'rgba(161,222,209,.21)':'rgba(185,219,167,.18)';
    for(let n=0;n<55;n++)rect(g,rand()*192,5+rand()*116,n%8===0?2:1,1,mote);
  });
}

export function tankPlinth() {
  return cached('plinth',96,32,g=>{
    rect(g,0,0,96,32,'#243b4a');
    for(let x=0;x<96;x+=48) {
      rect(g,x+2,6,44,18,'#162d3b');
      rect(g,x+3,7,42,16,'#526972');
      rect(g,x+3,7,41,15,'#304956');
      rect(g,x+6,9,35,11,'#3c5461');
      rect(g,x+7,10,33,1,'#465e68');
      for(const u of [5,40]) {
        rect(g,x+u,8,2,2,'#172e3a');rect(g,x+u,8,1,1,'#b4aea0');
      }
    }
    for(const [y,n,c] of [[0,2,'#9bb7b2'],[2,1,'#547a80'],[3,1,'#203848'],
      [24,1,'#b1a17a'],[25,1,'#e0c894'],[26,1,'#846f53'],[28,2,'#395361'],[31,1,'#182f40']]) {
      rect(g,0,y,96,n,c);
    }
  });
}

export function tankGravel(marine) {
  return cached('gravel/'+!!marine,96,96,g=>{
    const sand=marine?['#879e99','#a6b3a1','#c2c5a7','#dbd5b3']
      :['#687f77','#899787','#a6ae90','#c2bb99'];
    rect(g,0,0,96,96,sand[1]);
    const rand=seeded(4684);
    for(let n=0; n<780;n++) {
      const x=Math.floor(rand()*96), y=Math.floor(rand()*96), span=n%17===0?4:n%4===0?2:1;
      rect(g,x,y,span,1,sand[n%4]);
      if(span===4){rect(g,x+1,y-1,2,1,sand[3]);rect(g,x+1,y+1,3,1,sand[0]);}
    }
  });
}

// Light collects between each pair of wave crests. A tileable warped Voronoi
// field gives irregular rings, with a few brighter crossings and broken edges.
export function tankSurface(frame, marine) {
  const phase = Math.floor(frame) & 7;
  return cached('surface/'+phase+'/'+!!marine,96,96,g=>{
    const size=96, period=size/4, time=phase*tau/8;
    const rand=seeded(4751), cells=[];
    for(let n=0;n<16;n++) {
      const angle=rand()*tau;
      cells.push([(rand()-.5)*11+Math.sin(time+angle)*1.1,(rand()-.5)*10+Math.cos(time+angle)*1.4]);
    }
    const img=g.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
      const u=x*tau/size, v=y*tau/size;
      const px=x+2.8*Math.sin(2*v+time)+1.5*Math.sin(3*u+2*v-time);
      const py=y+3.6*Math.sin(2*u-time)+1.4*Math.sin(u-3*v+time);
      const cx=Math.floor(px/period), cy=Math.floor(py/period);
      let first=Infinity, second=Infinity, third=Infinity;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++) {
        const col=cx+i,row=cy+j,seed=cells[(row&3)*4+(col&3)];
        const dx=px-(col+.5)*period-seed[0],dy=py-(row+.5)*period-seed[1];
        const distance=dx*dx+dy*dy;
        if(distance<first){third=second;second=first;first=distance;}
        else if(distance<second){third=second;second=distance;}
        else if(distance<third)third=distance;
      }
      const edge=Math.sqrt(second)-Math.sqrt(first);
      const ripple=Math.sin(2*u+3*v+time)+Math.sin(3*u-v-time);
      const width=.57+.32*ripple;
      if(edge>width+.68)continue;
      const bright=edge<width*.58 && (ripple>.37 || third-first<56);
      const i=(y*size+x)*4;
      const rgb=bright ? (marine ? [193,255,242] : [207,245,198])
        : (marine ? [107,228,227] : [155,219,176]);
      img.data[i]=rgb[0];img.data[i+1]=rgb[1];img.data[i+2]=rgb[2];
      img.data[i+3]=bright?184:edge<width?116:42;
    }
    g.putImageData(img,0,0);
  });
}

// Reproject only the submerged face of the existing exhibit painting. Its
// distant reef supplies the horizon behind the free-standing middle and near banks.
const distantReefs=new Map();
const faceCuts={
  large:[24,339,44,97,184,232],
  medium:[12,211,37,78,99,137],
  small:[11,95,46,62,112,131],
  round:[13,137,66,66,191,191]
};
export function distantReef(type,marine) {
  const kind=marine?(type==='round'?'round':type==='large'?'large':'medium'):'small';
  const base=tankBackdrop(marine,type==='large');
  if(!distantReefs.has(kind) && typeof Image!=='undefined'){
    distantReefs.set(kind,null);
    const image=new Image();
    image.onload=()=>{
      const [x0,x1,top0,top1,bottom0,bottom1]=faceCuts[kind];
      const c=document.createElement('canvas');c.width=x1-x0;c.height=148;
      const g=c.getContext('2d');g.imageSmoothingEnabled=false;
      for(let x=0;x<c.width;x++){
        const t=(x+.5)/c.width,top=top0+(top1-top0)*t,bottom=bottom0+(bottom1-bottom0)*t;
        g.drawImage(image,x0+x,Math.floor(top),1,Math.floor(bottom-top),x,0,1,c.height);
      }
      // Atmospheric depth leaves the nearest rocks and swimmers stronger than the horizon.
      g.fillStyle=marine?'rgba(9,52,99,.22)':'rgba(19,73,71,.23)';g.fillRect(0,0,c.width,c.height);
      distantReefs.set(kind,c);
    };
    image.src=new URL('./assets/'+kind+'.webp',import.meta.url).href;
  }
  return distantReefs.get(kind)||base;
}
