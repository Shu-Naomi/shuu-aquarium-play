// A short, brushed double coat. The undercoat and fine directional marks
// share UVs in bind space, so they stay on the dog as the camera turns.
const side=256;
function strokes(){
 let seed=137,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dye=new Float32Array(side*side);
 for(let pass=0;pass<3;pass++){
  const n=[380,3500,13000][pass];
  for(let k=0;k<n;k++){
   const x=random()*256,y=random()*256;
   const len=[18,10,5.5][pass]*(.5+random());
   const width=[4.8,1.6,.76][pass]*(.5+random()*.8);
   const slant=(random()-.5)*.43+.14*Math.sin(.098*x+.05*y);
   const shade=[8,17,24][pass]*(random()*2-1);
   for(let j=Math.ceil(-len);j<=len;j++){
    const f=1-(j/len)**2,u=width*(.15+.85*f);
    const a=x+j*slant+.085*j*j/len;
    for(let i=Math.ceil(a-u);i<=a+u;i++){
      const d=(a-i)/u;
      dye[((y+j+256)&255)*256+(i&255)]+=shade*f*(1-d*d);
    }
   }
  }
 }
 const gray=new Uint8Array(dye.length);
 for(let i=0;i<gray.length;i++)gray[i]=Math.min(255,Math.max(0,128+2.4*dye[i]));
 return gray;
}
export const fur=strokes();
export function grooming(parts,count){
 const texture=new Float32Array(count*3);
 for(const {base,keys,spans,count,color} of parts){
  const {p,n}=keys[0];
  for(let k=0;k<spans.length;k++){
   const [name,start]=spans[k],end=spans[k+1]?.[1]??count;
   for(let i=start;i<end;i++){
    const id=color[i];if(id<2||id>8||name==='eye')continue;
    const x=p[3*i]/30000,y=p[3*i+1]/30000,z=p[3*i+2]/30000;
    let u,v;
    const lat=Math.abs(y),cream=id===4||id===5;
    let alpha=cream ? .109 : .171;
    if(name==='head'||name==='muzzle'){
     // Shift the poles of a spherical map to the bridge of the nose
     // and the nape, hidden under the collar. Short hairs fan out from
     // between the brows and flow over the crown, down towards the neck.

     const h=z-.021;
     const r=Math.hypot(y,h), d=Math.hypot(x,r);
     const slope=.58;
     const theta=Math.atan2(lat,h+slope*(d-x));
     const phi=2*Math.atan2(Math.sqrt(Math.max(0,d-x)),Math.sqrt(Math.max(0,d+x+2*slope*h+slope*slope*(d-x))));
     const blend=Math.min(1,r/.115,Math.hypot(y,h+slope*(d-x))/.10);
     u=theta*.19+.052*y;
     v=.239*phi+.025*y+.062*r;
     alpha=(cream ? .168 : .255)*(.44+.56*blend);
    }else if(name.startsWith('ear')){
     // Follow the slant of each ear. Reduce contrast on thin folded
     // edges where the projection would stretch a stroke into a stripe.
     const outer=lat-.175;
     const facing=Math.abs(.91*n[3*i]+.41*Math.sign(y)*n[3*i+1])/127;
     u=.94*outer-.43*x-.20*z;
     v=1.03*z+.22*outer-.09*x;
     alpha=(cream ? .142 : .203)*(.20+.80*facing);
    }else if(name==='flank'){
     u=z+.43*lat-.27*x;
     v=x-.46*lat+.41*z;
    }else if(name==='tail'){
     u=Math.hypot(x+.448,z-.724)+y*.56;
     v=Math.atan2(z-.724,x+.448)*.154+y*.3;
    }else{
     u=x+.55*y-.23*z;
     v=z+.23*x-.18*y;
    }
    const b=(base+i)*3;
    texture[b]=u*790;texture[b+1]=v*790;
    texture[b+2]=alpha;
   }
  }
 }
 return texture;
}
