// Urajiro, brows and shading are evaluated once on the bind pose. Soft
// boundaries stay on the fur while the mouth and eyelids move underneath.
const {exp,abs,sin,cos,max,min,atan2}=Math;
function smooth(a,b,v){
 const s=max(0,min(1,(v-a)/(b-a)));
 return s*s*(3-2*s);
}
function bell(x,y){return exp(-x*x-y*y)}
export function markings({count,spans,keys},closed=false){
 const paint=new Float32Array(3*count);
 const {p}=keys[0];
 for(let k=0;k<spans.length;k++){
  const [name,start]=spans[k];
  if(name!=='head')continue;
  for(let i=start;i<(spans[k+1]?.[1]??count);i++){
   const x=p[3*i]/30000,y=abs(p[3*i+1])/30000,z=p[3*i+2]/30000;
   const az=atan2(y,x);
   let r=216,g=125,b=62;
   function mix(w,red,green,blue){
    r+=w*(red-r);g+=w*(green-g);b+=w*(blue-b);
   }
   const front=smooth(.01,.15,x);
   // Lighter guard hair along the outer cheek. The central red bridge
   // narrows at the tip and joins the two pale pads just below the nose.
   const edge=-.005-.035*bell((y-.10)/.041,0)-.025*(1-front)
     -.17*smooth(1.16,2.30,az);
   const halo=.004*sin(y*135+x*118)+.003*cos(z*140+x*81);
   const bib=smooth(.034,-.032,z-edge+halo);
   const nasal=smooth(.124,.042,y)*front;
   const pads=smooth(-.052,-.108,z+.101*y)*front;
   const mask=max(pads,bib*(1-nasal));
   const temple=bell((y-.18)/.095,(z-.04)/.088)*front;
   const blaze=bell(y/.040,(z-.085)/.15)*front;
   const brow=bell((y-.087+.38*(z-.057))/.033,(z-.057+.14*(y-.087))/.029)*front;
   mix(.25*temple,246,178,97);
   mix(.41*blaze,124,66,36);
   mix(.23*bell(y/.052,(z+.052)/.046)*front,243,167,92);
   mix(.65*brow,255,229,188);
   mix(mask,252,231,202);
   mix(front*.28*bell((y-.150)/.060,(z+.074)/.040),255,252,240);
   mix(front*.24*bell((y-.046)/.028,(z+.129)/.026),255,250,241);
   const eyelid=bell((y-.099)/.045,(z-.004-.14*(y-.099))/.030);
   const wing=bell((y-.143)/.044,(z-.012-.22*(y-.143))/.013);
   if(closed){
     mix(front*bell((y-.098)/.068,(z+.012)/.046)*.63,255,209,153);
     mix(front*bell((y-.098)/.050,(z-.002)/.013)*.64,93,46,21);
     mix(front*bell((y-.113)/.055,(z+.026)/.030)*.58,255,230,188);
     mix(front*bell((y-.113)/.059,(z-.028)/.024)*.32,255,201,135);
   }else mix(front*max(.89*eyelid,.49*wing),53,28,17);
   const rim=bell((y-.098)/.032,(z+.020-.14*(y-.099))/.009);
   mix((closed?.04:.38)*front*rim,96,58,39);
   mix(front*(closed?.09:.38)*bell((y-.062)/.015,(z+.022)/.041),121,66,39);
   mix(front*(closed?.02:.22)*bell((y-.095)/.033,(z+.035)/.024),131,69,22);
   mix(.31*bell(y/.051,(z+.104)/.031)*front,125,80,55);
   const cheek=bell((y-.103-.23*(z+.123))/.018,(z+.117)/.043);
   mix(.22*cheek*front,141,77,37);
   const lip=-.157-.010*sin(Math.PI*min(1,y/.1))+.008*min(1,y/.1)**3;
   const crease=bell(max(0,y-.089)/.018,(z-lip+.002)/.010);
   mix(crease*.58*front,87,64,51);
   mix(.39*bell(y/.007,(z+.145)/.017)*front,96,65,49);
   mix(.47*bell((y-.095)/.016,(z+.153)/.015)*front,80,58,41);
   paint[3*i]=r;paint[3*i+1]=g;paint[3*i+2]=b;
  }
 }
 return paint;
}
