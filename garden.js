// Hand-shaped branches, fan leaves and turned metalwork. All drawing happens
// once per view, in whole pixels. The ground point is centred on the last row.
export const gardenDesigns = Object.freeze({
  coral:'赤珊瑚の真珠鉢', palm:'南海のヤシ', bloom:'しだれ桜',
  medusa:'海月のガラス灯', beacon:'港の灯台ランプ'
});

const cache=new Map();
const palette=s=>s.split(' ').map(c=>parseInt(c,16));
const ink=0x162435, glint=0xfffce0;
const gilt=palette('392333 67373a 94533a c68445 e5ad56 f8d380 fff1b1 fffde0');
const sea=palette('13253c 223659 255172 347797 47a0ad 7dccbe bdf4da f2ffe1');
const ivory=palette('352841 575079 8081a1 96b0be becfd0 e9e2cd fffaec fffff6');
const aqua=palette('352459 5648a0 586cd0 509de2 4ed5f3 8dfff8 c4fff5 fffff0');
const redCoral=palette('462338 872942 b83247 dd4943 f76d4b fe9465 ffb889 ffe3b5');
const bark=palette('2d2130 462836 623743 864f49 ad7253 d79f6f f4d393 fff1ba');
const green=palette('122a35 13413e 176152 208264 56aa68 90cd6f cbea77 f4fac4');
const sakura=palette('431e3c 712952 98385e c85378 e9789a ff9bb1 ffced1 fff7e1');
const {round,abs,sin,cos,PI,sqrt}=Math;
const shade=(p,n)=>p[Math.max(0,Math.min(p.length-1,round(n)))];
const mix=(a,b,t)=>a+(b-a)*t;
function atelier(turn,walk){
  const w=151,h=206,mid=75;
  const pixels=new Uint32Array(w*h);
  let seed=2137;
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const dot=(x,y,c)=>{pixels[(round(y)+14)*w+round(x)+mid]=c;};
  function ellipse(x,y,a,b,c){
    for(let j=-b;j<=b;j++){
      const l=round(a*sqrt(1-j*j/(b*b)));
      for(let i=-l;i<=l;i++)dot(x+i,y+j,c);
    }
  }
  function line(x,y,u,v,c){
    const steps=Math.max(1,Math.ceil(Math.max(abs(u-x),abs(v-y))));
    for(let i=0;i<=steps;i++)dot(mix(x,u,i/steps),mix(y,v,i/steps),c);
  }
  function bead(x,y,r,p){
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const d=(i*i+j*j)/(r*r);
      if(d<=1.04)dot(x+i,y+j,shade(p,d>.95?0:4-i*1.45/r-j*2/r-d));
    }
    dot(x-round(r*.34),y-round(r*.39),p[7]);
    if(r>3)dot(x-round(r*.34)+1,y-round(r*.39),p[7]);
  }
  // An oblique scan line wraps around the front half of the cylinder.
  const slope=walk ? .12 : .34;
  function lathe(y,radius,thickness,p,light=0,pattern){
    for(let j=0;j<thickness;j++){
      const r=typeof radius==='function'?round(radius(j/thickness)):radius;
      for(let i=-r;i<=r;i++){
        const u=i/r, e=sqrt(1-u*u), arc=round(r*(e-1)*slope);
        const specular=abs(u+.4)<.105?1.4:abs(u-.86)<.048?1:0;
        const n=2.1+2.3*e-u*1.6+specular+light;
        let color=shade(p,n);
        if(pattern)color=pattern(i,j,u,n)??color;
        if(i===-r||i===r)color=ink;
        dot(i,y+j+arc,color);
      }
    }
  }
  function rim(y,r,p=gilt,t=4){
    lathe(y,r,t,p,0,(i,j,u,n)=>shade(p,j===0?n+1:j===t-1?0:j===t-2?n-2:n));
  }
  function pot(kind){
    const shell=kind==='coral',tree=kind==='bloom',p=shell?ivory:sea;
    const r=tree?34:27;
    const soil=tree?99:91;
    const bottom=tree?114:118;
    const lip=soil+round(r*slope);
    const base=bottom+round(15*slope);
    rim(base,18,sea,5);
    rim(base-2,16,gilt,4);
    lathe(lip,y=>r-2-(r-17)*y*y,base-lip+1,p,0,(i,j,u,n)=>{
      const phase=Math.asin(u)*6;
      if(shell)return shade(p,n+Math.sin(phase*2+1)*1.18);
      if(tree)return shade(p,n-1.5+cos(phase)*.45);
      const x=phase*3.2, a=abs((x+60)%12-6)+abs((j+6)%12-6);
      return shade(a<2?gilt:a<5?sea:ivory,a>5?1:n-.45);
    });
    rim(lip-2,r+1,gilt,5);
    ellipse(0,soil,r,round(r*slope),gilt[2]);
    ellipse(0,soil-1,r,round(r*slope),gilt[6]);
    ellipse(0,soil-1,r-3,Math.max(1,round((r-3)*slope)),p[0]);
    for(let i=0;i<37;i++){
      const x=rand()*(2*r-10)-r+5,y=soil-1+(rand()-.5)*(r-abs(x))*slope;
      ellipse(x,y,2,1,(shell?ivory:green)[1+round(rand()*3)]);
    }
    if(shell){
      const y=round((lip+base)/2);
      for(let x=-19;x<=19;x++){
        const v=y-3+round(6*cos(x*.16)-x*x*slope/38);
        dot(x,v,gilt[2]);dot(x,v+1,gilt[5]);
        if(x%4===0)bead(x,v+3,1,sea);
      }
      bead(0,y+2,5,gilt);bead(0,y+2,3,sea);
    }
    if(tree){
      for(let i=-24;i<=24;i++)dot(i,lip+5-round(i*i*slope/59),gilt[4]);
      bead(0,lip+5,4,gilt);bead(0,lip+5,2,sakura);
    }
    return soil;
  }

  // Taper each segment with a rounded junction. Light hits the left ridge.
  const flip=turn&1?-1:1;
  function branch(points,p,light=0){
    // At a bend, keep the cross-section nearest the centre of the limb.
    const depth=new Map();
    for(let k=1;k<points.length;k++){
      const [x,y,r]=points[k-1], [xx,yy,rr]=points[k];
      const dx=xx-x,dy=yy-y,d2=dx*dx+dy*dy;
      const extent=Math.ceil(Math.max(r,rr));
      for(let j=Math.floor(Math.min(y,yy))-extent;j<=Math.max(y,yy)+extent;j++){
        for(let i=Math.floor(Math.min(x,xx))-extent;i<=Math.max(x,xx)+extent;i++){
          const t=Math.min(1,Math.max(0,((i-x)*dx+(j-y)*dy)/d2));
          const radius=mix(r,rr,t),u=(i-x-dx*t)*flip/radius,v=(j-y-dy*t)/radius;
          const d=u*u+v*v,index=j*w+i;
          if(d>1||depth.get(index)<d)continue;
          depth.set(index,d);
          const grain=p===bark?sin(u*11+t*2)*.68-.5:0;
          dot(i*flip,j,shade(p,4.15+light-u*1.9-v*1.5-d*2.8+grain));
        }
      }
    }
  }
  function coral(){
    const soil=pot('coral');
    // Two layers of antler tips behind the near, warm vermilion branches.
    const back=turn>=2?1:-1;
    for(const side of [-1,1]){
      const x=side*(side===back?21:14);
      branch([[0,88,6],[x,62,4],[x+side*3,37,3],[x,21,2]],redCoral,-1.6);
      branch([[x,60,4],[x+side*11,48,3],[x+side*12,32,2]],redCoral,-1);
      branch([[x,42,3],[x-side*10,39,2],[x-side*9,31,1.8]],redCoral,-.8);
    }
    const branches=[
      [[0,90,8],[-4,73,7],[6,55,6],[2,41,5],[5,23,4],[3,12,3],[5,5,2.6]],
      [[3,40,4],[-8,29,4],[-14,25,3],[-14,13,2.5]],
      [[-10,28,3],[-6,19,2],[-7,9,1.6]],
      [[-4,73,6],[-24,59,5],[-27,47,4],[-22,33,3],[-26,23,2.5],[-24,14,2]],
      [[-25,49,4],[-37,43,3.5],[-42,36,3],[-41,25,2]],
      [[-33,45,3],[-32,34,2.5],[-33,28,2]],
      [[-24,59,4],[-39,58,3.5],[-46,51,3],[-48,44,2]],
      [[-17,64,4],[-11,54,3],[-12,46,2]],
      [[-1,74,6],[15,64,5],[25,51,4],[25,37,3.8],[20,29,3],[22,16,2.3]],
      [[25,40,3],[34,33,3],[35,21,2]],
      [[21,57,4],[36,57,3],[44,50,3],[45,37,2]],
      [[34,57,2.8],[35,49,2.5],[33,44,1.6]],
      [[15,64,4],[13,51,3],[16,43,2]],
      [[4,86,6],[17,77,4],[31,74,3],[36,67,2.2]],
      [[17,77,3],[20,70,1.8]],
      [[-5,83,5],[-19,76,4],[-29,76,3],[-34,70,2]]
    ];
    for(const pts of branches){
      branch(pts,redCoral,.15+rand()*.65);
      const [x,y,r]=pts.at(-1);
      bead(x*flip,y,round(r),redCoral);
      dot(x*flip-1,y-1,redCoral[7]);
    }
    // Pale corallites collect in groups along the lit ridge of each arm.
    for(const [x,y] of [[1,61],[-5,75],[3,48],[22,41],[30,56],[-24,53],[-15,63],[-31,45],[13,68]]){
      const i=x*flip;
      for(const [dx,dy] of [[-1,-1],[1,-3],[1,2]]){
        dot(i+dx,y+dy+1,redCoral[3]);dot(i+dx,y+dy,redCoral[6]);
      }
    }
    for(let i=0;i<18;i++)bead(rand()*36-18,soil-2+rand()*4,1+round(rand()*2),sea);
    for(let i=0;i<7;i++){
      const t=1-i/7,x=round(Math.cos(i*1.7)*15*flip);
      bead(x,soil-8-t*7,1+round(rand()),ivory);
    }
    bead(-11,soil-3,6,ivory);
    bead(8,soil,4,ivory);
    bead(15,soil-2,3,ivory);
  }
  function tree(){
    pot('bloom');
    const trunk=[
      [[1,98,7],[-4,88,7],[-5,78,6],[6,64,6],[9,51,5],[-4,38,4],[-1,16,2]],
      [[-5,83,5],[-17,66,4],[-16,53,3],[-34,34,2]],
      [[-16,61,3],[-34,55,3],[-45,45,2]],
      [[-16,53,3],[-12,35,2],[-19,24,2]],
      [[7,62,5],[19,56,4],[28,40,3],[38,35,2]],
      [[18,56,4],[35,57,3],[46,52,1.7]],
      [[8,52,3],[11,35,2],[23,20,2]],
      [[-3,90,5],[-10,96,3],[-19,98,1]],
      [[0,92,5],[7,96,3],[15,98,2]]
    ];
    function flowers(x,y,r,light){
      const spread=.65;
      for(let j=0;j<24;j++){
        const a=rand()*PI*2,len=r*sqrt(rand());
        const u=x+cos(a)*len,v=y+sin(a)*len*spread;
        const s=3+round(rand()*2);
        ellipse(u,v,s,s-1,shade(sakura,1+light));
      }
      for(let j=0;j<38;j++){
        const a=rand()*PI*2,len=r*sqrt(rand());
        const u=x+cos(a)*len,v=y-2+sin(a)*len*spread;
        const s=2+round(rand()*2);
        const n=3.7+light-(v-y)*.19-(u-x)*.05+rand()-.8;
        ellipse(u,v,s,s-1,shade(sakura,n));
        ellipse(u-1,v-1,s-1,s-1,shade(sakura,n+.7));
        dot(u+1,v-2,shade(sakura,n+1.4));
        dot(u+1,v,shade(sakura,n-1));
      }
      for(let j=0;j<9;j++){
        const u=x+(rand()-.5)*1.6*r,v=y+(rand()-.5)*r-1;
        const c=shade(sakura,5+light+rand()*2);
        if(j%5===0){
          ellipse(u,v,2,1,c);ellipse(u,v,1,2,c);
        }
        dot(u-1,v,c);dot(u+1,v,c);dot(u,v-1,c);dot(u,v+1,c);
        dot(u,v,gilt[5]);
      }
    }
    const arch=turn>=2?6:-6;
    for(const [x,y,r] of [[-16,44,16],[5,32,22],[30,45,16],[-31,43,12]])flowers(x*flip,y,r,-1.2);
    for(const pts of trunk)branch(pts,bark,-.55);
    for(let i=0;i<22;i++){
      const x=rand()*40-20,j=rand()*4+96;
      ellipse(x,j,2,1,shade(green,rand()*3+2));
      if(i%4===1)dot(x,j,sakura[6]);
    }
    for(const [x,y,r,depth] of [[-31,30+arch,12,0],[26,30,13,.2],[-14,23,17,.5],[10,16,14,1],
      [-43,47+arch,9,.2],[43,43-arch,10,.5],[25,48,13,0],[-13,39,12,.3],[-26,53,12,.7],[6,34,13,1]]){
      for(let j=-2;j<3;j++){
        const u=(x+j*4)*flip, len=9+round(rand()*14)+(abs(x)>24?6:0);
        line(u,y,u+flip,y+len-2,sakura[2]);
        for(let k=0;k<len;k+=3){
          const s=round(3-2*k/len);
          ellipse(u+rand()*2-1,y+k,s,s+1,shade(sakura,3+rand()*2+depth));
          dot(u-1,y+k-1,sakura[6]);
        }
      }
      flowers(x*flip,y,r,depth);
    }
  }
  function palm(){
    const soil=pot('palm');
    // The fronds are palmate. Each folded segment separates toward its tip.
    function fan(x,y,angle,r,n){
      const a0=angle-.78;
      for(let k=0;k<13;k++){
        const l=r*(.84+.14*sin(k*PI/12)+.08*rand());
        for(let t=0;t<l;t+=.64){
          const f=t/l;
          const notch=f<.63?1:1-(f-.63)*1.75;
          for(let z=-4;z<=4;z++){
            const a=a0+(k+.5+z*.125*notch)*1.56/13;
            const u=x+sin(a)*t*flip,v=y-cos(a)*t+f*f*f*(2+abs(k-6)*.8);
            const tone=n+(z<0?0:1.35)+cos(k)*.48+(f-.65)*2.8;
            dot(u,v,shade(green,z===-4?0:z===4?tone+1.2:tone));
          }
        }
      }
    }
    const shift=turn>=2?6:-4;
    for(const [x,y,a,r,n] of [[-12,38,-.78,34,1.7],[13,54,.99,40,1.5],[4,41,.11,40,3],
      [8,61,1.3,38,2],[-12,62,-1.2,41,1.9],[-12,44+shift,-.87,42,3.3],
      [13,45-shift,.64,36,3.6],[1,51,-.16,34,3.8],[-14,60,-1.16,32,3.1],[14,64,1.22,27,2.85]]){
      branch([[0,soil,4],[x*.7,71,2.5],[x,y,1.7]],green,-1);
      fan(x*flip,y,a,r,n);
    }
    for(let i=0;i<11;i++){
      const angle=(i-5)*.4,l=9+rand()*10,x=sin(angle)*l;
      branch([[0,soil-1,1],[x*.52,soil-6-l*.6*cos(angle),3],[x,soil-6-l*cos(angle),.8]],green,rand());
    }
  }
  function foot(p){
    rim(151,19,p,6);rim(149,17,gilt,4);rim(146,15,p,5);
    lathe(131,t=>6+t*t*8,17,p,-.8);
    rim(129,8,gilt,5);
    bead(0,143,4,gilt);bead(0,143,2,p);
  }
  function medusa(){
    foot(sea);
    lathe(35,4,95,sea,-.65);
    for(const y of [86,90,114,125])rim(y,6,gilt,4);
    for(const i of [-1,1]){
      for(let t=0;t<1;t+=.02){
        const x=i*(5+11*sin(t*PI)),y=94+t*36;
        ellipse(x,y,1,2,gilt[1]);dot(x,y,gilt[5]);
      }
      bead(i*15,111,4,sea);bead(i*15,111,2,aqua);
    }
    for(let i=-3;i<=3;i++){
      const len=round(37+cos(i*3+turn)*8);
      for(let j=0;j<len;j++){
        const x=i*6+sin(j*.155+turn+i)*2.5;
        ellipse(x,j+32,1,1,aqua[2]);dot(x,j+32,aqua[5]);
      }
      const x=i*6+sin(len*.155+turn+i)*2.5;
      bead(x,33+len,3,aqua);dot(x,37+len,aqua[4]);
    }
    // Hand-blown bell with a cold luminous core, ribs and a beaded skirt.
    lathe(7,t=>24*sqrt(1-(1-t)**2),29,aqua,0,(i,j,u,n)=>{
      const rib=cos(Math.asin(u)*12);
      return shade(aqua,4.2-abs(u)*1.4+j*.06+(rib<-.8?-1.65:rib*.55)+(j<8?1:0));
    });
    for(let x=-20;x<=20;x+=8){
      const y=36-round(x*x/63);
      bead(x,y,5,aqua);bead(x,y+4,2,gilt);
    }
    rim(32,24,gilt,3);
    for(let i=0;i<7;i++)ellipse(-11-i,15+i,1,1,glint);
    for(const [x,y] of [[10,15],[-7,21],[13,22],[-16,25],[18,21]])bead(x,y,1,aqua);
    ellipse(-9,13,2,1,glint);
    bead(0,27,5,gilt);bead(0,27,3,aqua);
    rim(8,7,gilt,4);bead(0,4,4,gilt);
  }
  function beacon(){
    foot(sea);
    lathe(58,t=>9+5*t,78,ivory,-.1,(i,j,u,n)=>{
      const red=((j+Math.asin(u)*8+turn*9+36)%36)<17;
      return shade(red?redCoral:ivory,n-(j<5?1.7:0)-(red?1:0));
    });
    rim(135,15,gilt,4);rim(131,14,sea,6);
    for(let i=0;i<3;i++){
      const x=round(4*sin(turn*PI/2+i*2)),y=75+i*21;
      bead(x,y,5,gilt);bead(x,y,3,sea);dot(x-1,y-1,ivory[6]);
    }
    lathe(50,t=>19-9*t,11,sea,-1.3);rim(57,11,gilt);
    rim(48,21,sea,6);rim(46,20,gilt,4);
    lathe(20,14,25,gilt,0,(i,j,u,n)=>shade(gilt,n+2.6-j*.06));
    for(const x of [-13,-6,6,13]){
      const a=round(x*x*slope/20);
      line(x,19-a,x,44-a,ink);line(x-1,19-a,x-1,44-a,gilt[3]);
    }
    for(let x=-11;x<=11;x++){
      dot(x,22-round(x*x*slope/20),gilt[4]);
      dot(x,40-round(x*x*slope/20),gilt[4]);
    }
    ellipse(0,31,4,9,glint);
    for(const y of [24,37])line(-12,y,12,y,gilt[5]);
    rim(41,15,gilt,4);
    for(let i=-4;i<=4;i++){
      const x=round(20*sin(i*.38)),y=round(20*(cos(i*.38)-1)*slope);
      line(x,40+y,x,46+y,ink);dot(x,41+y,gilt[5]);
    }
    rim(38,21,gilt,3);
    rim(18,19,gilt,5);
    lathe(6,t=>5+14*t,13,sea,0,(i,j,u,n)=>shade(sea,n-(abs(sin(Math.asin(u)*4))<.18?2:0)));
    rim(6,7,gilt,3);bead(0,3,4,gilt);
  }
  function finish(){
    let left=mid,top=h,bottom=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      if(!pixels[j*w+i])continue;
      left=Math.min(left,i,w-i-1);top=Math.min(top,j);bottom=Math.max(bottom,j);
    }
    const canvas=document.createElement('canvas');
    canvas.width=w-2*left+2;canvas.height=bottom-top+3;
    const g=canvas.getContext('2d'),data=g.createImageData(canvas.width,canvas.height);
    for(let y=0,j=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++,j+=4){
      const index=(y+top-1)*w+x+left-1;
      let c=pixels[index];
      if(!c && (pixels[index-1]||pixels[index+1]||pixels[index-w]||pixels[index+w]))c=ink;
      if(!c)continue;
      data.data[j]=c>>16;data.data[j+1]=c>>8&255;data.data[j+2]=c&255;data.data[j+3]=255;
    }
    g.putImageData(data,0,0);
    return canvas;
  }
  return {coral,palm,bloom:tree,medusa,beacon,finish};
}

export function gardenSprite(style,rotation=0,walk=false){
  if(typeof style!=='string'||!Object.hasOwn(gardenDesigns,style))return null;
  const turn=rotation&3,key=style+turn+(walk?'w':'m');
  if(!cache.has(key)){
    const art=atelier(turn,walk);
    art[style]();
    cache.set(key,art.finish());
  }
  return cache.get(key);
}
