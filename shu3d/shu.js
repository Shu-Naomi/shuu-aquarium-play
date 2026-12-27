import {markings} from './markings.js';
import {fur,grooming} from './coat.js';
import {motion} from './motion.js';
import {rig} from './rig.js';
import {restKeys} from './rest.js';
import {bowlMesh} from './bowl.js';
const {sin,cos,max,min,PI}=Math;
const palette=[0,0x934431,0xf47a26,0xff9131,0xffebce,0xfff2db,0xd96122,0xf09370,0xffcf9c,0x632f22,0xd58438,0x382935,0x795244,0x4b1825,0xfffef7,0x167bea,0x103a92,0x58bfff,0xffaf22,0x1d1220,0xff7884,0x3b1b22,0xffd658];
function rot(x,y,z){
 const a=cos(x),b=cos(y),c=cos(z),d=sin(x),e=sin(y),f=sin(z);
 return [c*b,c*e*d-f*a,c*e*a+f*d, f*b,f*e*d+c*a,f*e*a-c*d, -e,b*d,b*a];
}
function around(x,y,z,M){
 return [x-M[0]*x-M[1]*y-M[2]*z,y-M[3]*x-M[4]*y-M[5]*z,z-M[6]*x-M[7]*y-M[8]*z];
}
const I=rot(0,0,0),zero=[0,0,0];
export function model(buffer){
 let offset=0,base=0,indices=[];
 const take=(T,n)=>{let v=(offset%T.BYTES_PER_ELEMENT)?new T(buffer.slice(offset,offset+n*T.BYTES_PER_ELEMENT)):new T(buffer,offset,n);offset+=v.byteLength;return v};
 const parts=rig.map(({count,indices:num,spans,frames})=>{
  for(const i of take(Uint16Array,num))indices.push(i+base);
  const color=take(Uint8Array,count),ao=take(Uint8Array,count);
  const keys=frames.map(j=>({j,p:take(Int16Array,3*count),n:take(Int8Array,3*count)}));
  const data={base,color,ao,keys,spans,count};
  base+=count;return data;
 });
 if(offset!==buffer.byteLength)throw Error('invalid mesh');
 const mask=markings(parts[1]), relaxed=markings(parts[1],true);
 const dish=bowlMesh(base,indices);
 base+=dish.count;
 const vertex=new Float32Array(base*6), joints=new Float32Array(24);
 function animate(t,view,weights,pet,tickle=0){
  const {a,pitch}=view;
  const C=cos(a),S=sin(a),U=cos(pitch),V=sin(pitch);
  const [stand,sit,look,sniff,walk,wag]=weights;
  const stride=t*1.45%1*12,k=stride|0,u=stride-k;
  const blend=[stand+wag,sit,look,sniff,walk*(1-u),walk*u],pose=[0,1,2,3,4+k,4+(k+1)%12];
  const state=motion(t,view,weights,pet,tickle);
  if(view.rest)restKeys(parts[0],pose,blend,state,view.rest,t);
  const {pant,sw}=state;
  const blink=state.blink;
  const squeeze=blink*(1-blink);
  const glintWeight=Math.sqrt(1-blink);
  const reach=state.tongue*pet*(.5+.5*sin(4.47*t-.24));
  joints.fill(0);
  for(let i=0;i<blend.length;i++)if(blend[i]){
   const j=parts[0].keys[pose[i]].j;
   for(let d=0;d<24;d++)joints[d]+=blend[i]*j[d];
  }
  const J=joints;
  const head=rot(J[3]+state.roll,J[4]+state.pitch,J[5]+state.yaw);
  const ho=[J[0]+state.dx,J[1]+state.dy,J[2]+state.dz];
  const tail=rot(.22*sw,0,-.57*sw);
  const tag=rot(state.tag,0,0);
  const xcenter=-.012+.048*sit+.02*sniff,zcenter=.576;
  let panX=0,panY=0;
  function project(x,y,z){
    x-=xcenter;z-=zcenter;
    const front=C*x+S*y,depth=U*front+V*z,q=4.65/(4.65-depth);
    return [(C*y-S*x)*q+panX,(V*front-U*z)*q+panY,depth];
  }
  const anchor=project(...ho);
  panX=-anchor[0]*(view.focusX||0);
  panY=-anchor[1]*(view.focusY||0);
  const tailScreen=[0,0,0];let points=0;
  for(let group=0;group<2;group++){
   const {count,keys,spans,color,ao,base}=parts[group];
   const poses=group?[0,1]:pose,weights=group?[1-pant,pant]:blend;
   const active=[];
   for(let i=0;i<poses.length;i++)if(weights[i]>.00001)active.push({...keys[poses[i]],w:weights[i]});
   for(let g=0;g<spans.length;g++){
    const [name,start]=spans[g],end=spans[g+1]?.[1]??count;
    const eye=name==='eye';
    const hidden=(name==='tongue'||name==='teeth')&&state.tongue<.005;
    let R=group?head:I,O=group?ho:zero;
    if(name==='tail'){R=tail;O=around(J[6],J[7],J[8],R)}
    if(name==='tag'){R=tag;O=around(J[9],J[10],J[11],R)}
    const ear=name==='ear1'?1:name==='ear-1'?-1:0;
    const twitch=ear*(ear>0?state.leftEar:state.rightEar);
    const ec=cos(twitch),es=sin(twitch);
    const limb=name.endsWith('leg');
    for(let i=start;i<end;i++){
     let v=(base+i)*6;
     if(hidden){vertex[v]=vertex[v+1]=-9;vertex[v+2]=0;continue}
     const b=i*3;
     let x=0,y=0,z=0,n=0,m=0,l=0;
     if(eye){
      const A=keys[0],B=keys[2],w=1-blink;
      x=A.p[b]*w+B.p[b]*blink;y=A.p[b+1]*w+B.p[b+1]*blink;z=A.p[b+2]*w+B.p[b+2]*blink;
      n=A.n[b]*w+B.n[b]*blink;m=A.n[b+1]*w+B.n[b+1]*blink;l=A.n[b+2]*w+B.n[b+2]*blink;
      if(color[i]===14||color[i]===19){
        x-=Math.sign(y)*state.gazeX*9100*w;y+=state.gazeX*18000*w;z+=state.gazeY*14000*w;
      }
     }else for(let h=0;h<active.length;h++){
      const {p,n:N,w}=active[h];
      x+=p[b]*w;y+=p[b+1]*w;z+=p[b+2]*w;
      n+=N[b]*w;m+=N[b+1]*w;l+=N[b+2]*w;
     }
     const scale=group?1.055/30000:1/30000;
     x*=scale;y*=scale;z*=scale;
     if(eye){
       // The lower eyelid curves up into the eye before the lid shuts.
       const u=(Math.abs(y)-.101)/.032;
       const lift=Math.max(0,1-u*u);
       z+=.006*lift*squeeze;
       // Taper the corners as the eyelids come together.
       y-=Math.sign(y)*u*.014*squeeze;
       if(color[i]===14){
        x+=.004*squeeze;
        // The highlight fades more slowly than the closing lid.
        // Each end pose already carries the correct glint centre.
        const extra=(glintWeight-(1-blink))*scale;
        y+=(keys[0].p[b+1]-keys[2].p[b+1])*extra;
       }
     }
     if(name==='tongue'){
       // Retreat behind the lip as excitement subsides.
       const tip=reach*max(0,min(1,(-z-.181)/.054));
       x+=.075*(1-pant)-.051*(1-state.tongue)+tip*.016;
       z-=tip*.021;
     }
     if(name==='teeth')x-=.028*(1-state.tongue);
     if(ear){
      const dy=y-.167*ear,dz=z-.144;
      y=.167*ear+dy*ec+dz*es;z=.144+dz*ec-dy*es;
      z-=.26*pet*(z-.095);
      const my=m*ec+l*es;l=l*ec-m*es;m=my;
     }
     const X=R[0]*x+R[1]*y+R[2]*z+O[0],Y=R[3]*x+R[4]*y+R[5]*z+O[1],Z=R[6]*x+R[7]*y+R[8]*z+O[2];
     const fx=X-xcenter,fz=Z-zcenter,f=C*fx+S*Y,depth=U*f+V*fz,q=4.65/(4.65-depth);
     vertex[v++]=(C*Y-S*fx)*q+panX;vertex[v++]=(V*f-U*fz)*q+panY;vertex[v++]=depth;
     if(name==='tail' && i>start+340&&i<start+520){
      tailScreen[0]+=vertex[v-3];tailScreen[1]+=vertex[v-2];tailScreen[2]+=depth;points++
     }
     const norm=1/(Math.sqrt(n*n+m*m+l*l)||1);
     const nx=(R[0]*n+R[1]*m+R[2]*l)*norm,ny=(R[3]*n+R[4]*m+R[5]*l)*norm,nz=(R[6]*n+R[7]*m+R[8]*l)*norm;
     const horizontal=C*ny-S*nx,forward=C*nx+S*ny;
     const facing=max(0,min(1,U*forward+V*nz));
     const keyLight=-.48*horizontal+.44*forward+.765*nz;
     const id=color[i],rgb=palette[id];
     const ink=rgb>>16,leaf=(rgb>>8)&255,blue=rgb&255;
     let r=ink,g=leaf,bv=blue;
     let shade=ao[i]/255;
     if(group===0){
       const dx=X-ho[0],dz=Z-ho[2];
       const near=max(0,1-5.8*(Math.sqrt(dx*dx+Y*Y+dz*dz)-.235));
       shade*=1-(name==='band'?.17:.32)*near;
       if(limb)shade*=1-.22*max(0,1-4*Math.abs(Y))-.31*max(0,1-Z*9);
       if(name==='flank')shade*=1-.27*max(0,1-Z*5)-.15*max(0,1-4.2*Math.abs(J[6]-X))*max(0,1-5*Math.abs(J[8]+.09-Z));
     }
     if(limb&&id===12){
        r=177;g=129;bv=105;
     }else if(id===14){
        r=255;g=255;bv=246;
     }else if(eye){
       const q=max(0,min(1,(.007-z)*38))*(1-blink);
       const sky=max(0,min(1,(z-.001)*53));
       r=13+sky*16;g=11+sky*21;bv=15+sky*25;
       if(id===9){r=19+q*q*25+sky*6;g=14+q*q*15+sky*12;bv=13+q*9+sky*17}
       if(id===19||id===9){
         const haze=Math.exp(-(((z-.011)/.007)**2+((Math.abs(y)-.102)/.019)**2));
         r+=18*haze;g+=22*haze;bv+=30*haze;
       }
       if(id===1){r=76;g=44;bv=26}
       if(id===21){r=24+q*19+blink*41;g=16+q*11+blink*19;bv=16+q*6+blink*6}
       if(id===3||id===8){
         const under=id===8,light=.81+.19*keyLight;
         r=(under?238:211)*light;g=(under?191:146)*light;bv=(under?137:84)*light;
       }
     }else if(name==='head'&&id===2){
       const key=min(1,max(0,.52+.47*keyLight));
       const edge=(1-facing)**3,glow=max(0,.47*horizontal+.85*nz-.39*forward)*edge;
       const diffuse=(.62+.51*key)*(.43+.57*shade);
       const ambient=max(0,-nz);
       r=(mask[b]+blink*(relaxed[b]-mask[b]))*diffuse+glow*85+edge*12;
       g=(mask[b+1]+blink*(relaxed[b+1]-mask[b+1]))*diffuse+glow*81+edge*10+ambient*4;
       bv=(mask[b+2]+blink*(relaxed[b+2]-mask[b+2]))*diffuse+glow*74+edge*12+ambient*12;
     }else if(id===12&&name==='muzzle'){
       r=151;g=112;bv=88;
     }else if(id===21&&name==='lowerlip'){
       r=62+16*facing;g=35+8*facing;bv=34+8*facing;
     }else if(id===21&&name==='muzzle'){
       r=59;g=42;bv=37;
     }else if(id===13){
       const wall=Math.min(1,Math.abs(y)*9.5);
       const h=max(0,min(1,(-z-.15)*17));
       const glow=h*wall+max(0,1-Math.abs(Math.abs(y)-.069)*62)*.47;
       r=37+pant*wall*30+glow*56;g=17+10*wall+glow*27;bv=22+7*wall+glow*24;
     }else if(name==='teeth'){
       const enamel=.54+.15*keyLight+.08*facing;
       r=248*enamel;g=210*enamel;bv=174*enamel;
     }else if(id===20){
       const tip=min(1,max(0,(-z-.17)/.047));
       const crease=Math.exp(-(y*y)/.000019)*(1-tip*.82);
       const spec=21*max(0,keyLight)**5+11*facing;
       r=138+104*tip-20*crease+spec;g=44+78*tip-13*crease+spec;bv=56+80*tip-12*crease+spec;
     }else if(id>=2&&id<=8){
       // Tint reflected sky, honey-coloured key light and grazing backlight
       // separately. The shadow stays warm on red fur and cool on cream.
       const cream=id===4||id===5;
       const coat=id===2||id===3||id===6;
       const half=min(1,max(0,.53+.52*keyLight));
       const light=shade*(.1+.6*half+.30*(half*half*(3-2*half)));
       const edge=1-facing;
       const back=max(0,.52*horizontal+.83*nz-.43*forward);
       const rim=edge*edge*(.22+.92*back)*shade;
       const bloom=max(0,(-.41*horizontal+.3*forward+.86*nz)-.75)*4;
       if(coat){
         const f=light;
         r=117+136*f;g=50+89*f+18*f*f;bv=22+35*f+21*f*f;
         if(id===3){g+=14;bv+=14}
         if(id===6){r-=18;g-=14}
         r+=rim*140;g+=rim*133+bloom*13;bv+=rim*125+bloom*14;
       }else if(cream){
         r=149+125*light;g=98+155*light;bv=81+146*light;
         if(id===5){r+=6;g+=7;bv+=10}
         r+=rim*61;g+=rim*79;bv+=rim*108;
       }else{
         r=42+129*light;g=18+80*light;bv=17+71*light;
         if(id===8){r=127+111*light;g=74+122*light;bv=61+100*light}
       }
       const bounce=max(0,-nz)*(.6+edge*.4);
       r+=3*bounce;g+=15*bounce;bv+=39*bounce;
       const contrast=(.63+.37*shade)*(.9+.10*half);
       r*=contrast;g*=contrast;bv*=contrast;
       if(limb&&Z<.13){r*=.93+.53*Z;g*=.92+.61*Z;bv*=.93+.53*Z}
     }else{
       let shine=0;
       const spec=max(0,-.26*horizontal+.76*forward+.59*nz);
       const metal=id===18||id===22;
       if(metal||id===15||id===17||id===11){
         shine=(metal?123:35)*spec**19;
       }
       const lit=shade*(.81+.29*keyLight+.07*nz);
       r=r*lit+shine;g=g*lit+shine;bv=bv*lit+shine;
       if(id===11||id===19){
         const sky=max(0,min(1,(z+.125)*20));
         r=16+18*sky+shine;g=15+19*sky+shine;bv=18+21*sky+shine;
         if(id===19){r*=.37;g*=.37;bv*=.37}
         if(id===11){
          const gleam=Math.exp(-(((z+.0745)/.005)**2+((y+.006)/.026)**2+((x-.360)/.013)**2));
          const wet=gleam*84+27*spec**8;
          r+=wet*.94;g+=wet;bv+=wet*1.09;
         }
       }
     }
     vertex[v++]=r/255;
     vertex[v++]=g/255;
     vertex[v]=bv/255;
    }
   }
  }
  dish.draw(vertex,project,head,ho,view.rest,view);
  return {project,center:[panX,panY],tail:tailScreen.map(x=>x/points),feet:[12,15,18,21].map(i=>[...project(J[i],J[i+1],0),J[i+2]]),face:project(...ho),seat:project(-.15,0,0)};
 }
 return {vertex,index:Uint16Array.from(indices),animate,uv:grooming(parts,base)};
}

// The same 3D vertices and triangle indices feed both renderers.
export function gpu(canvas,mesh){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,src] of [
  [gl.VERTEX_SHADER,'attribute vec3 pos,col,coat;varying mediump vec3 coord;uniform vec2 scale;varying mediump vec3 rgb;void main(){gl_Position=vec4(pos.xy*scale,-pos.z*.7,1.);rgb=col;coord=coat;}'],
  [gl.FRAGMENT_SHADER,'precision mediump float;varying mediump vec3 rgb;varying mediump vec3 coord;uniform sampler2D fiber; void main(){float mark=(texture2D(fiber,coord.xy/256.).r-.502)*coord.z; gl_FragColor=vec4(rgb+mark*vec3(1.,.86,.66),1.);}']
 ]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  gl.attachShader(program,shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('shader');
 gl.useProgram(program);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.index,gl.STATIC_DRAW);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,fur);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.uv,gl.STATIC_DRAW);
 const uv=gl.getAttribLocation(program,'coat');gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,3,gl.FLOAT,false,12,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh.vertex.byteLength,gl.DYNAMIC_DRAW);
 for(const [attr,offset] of [['pos',0],['col',12]]){
  const loc=gl.getAttribLocation(program,attr);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);
 }
 const scale=gl.getUniformLocation(program,'scale');gl.enable(gl.DEPTH_TEST);
 return s=>{
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(scale,2*s/canvas.width,-2*s/canvas.height);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.vertex);
  gl.drawElements(gl.TRIANGLES,mesh.index.length,gl.UNSIGNED_SHORT,0);
 };
}
export function cpu(canvas,{vertex:p,index:f,uv}){
 const ctx=canvas.getContext('2d');let depth,img;
 return scale=>{
  const w=canvas.width,h=canvas.height;
  if(img?.width!==w||img.height!==h){img=ctx.createImageData(w,h);depth=new Float32Array(w*h)}
  depth.fill(-10);const data=img.data;data.fill(0);
  for(let i=0;i<p.length;i+=6){p[i]=w/2+p[i]*scale;p[i+1]=h/2+p[i+1]*scale}
  for(let t=0;t<f.length;t+=3){
   const a=f[t]*6,b=f[t+1]*6,c=f[t+2]*6;
   const ax=p[a],ay=p[a+1],bx=p[b]-ax,by=p[b+1]-ay,cx=p[c]-ax,cy=p[c+1]-ay;
   const den=bx*cy-by*cx;if(Math.abs(den)<.00001)continue;
   const x0=max(0,Math.ceil(min(ax,p[b],p[c])-.5)),x1=min(w-1,Math.floor(max(ax,p[b],p[c])-.5));
   const y0=max(0,Math.ceil(min(ay,p[b+1],p[c+1])-.5)),y1=min(h-1,Math.floor(max(ay,p[b+1],p[c+1])-.5));
   const dx=cy/den,ex=-by/den;
   const A=a/2,B=b/2,D=c/2;
   const strength=uv[A+2]*Math.min(1,scale/600);
   for(let y=y0;y<=y1;y++){
    let v=(x0+.5-ax)*dx-cx*(y+.5-ay)/den,u=(x0+.5-ax)*ex+bx*(y+.5-ay)/den;
    for(let x=x0;x<=x1;x++,v+=dx,u+=ex){
     const s=1-v-u;if(v<-.0001||u<-.0001||s<-.0001)continue;
     const z=s*p[a+2]+v*p[b+2]+u*p[c+2],i=y*w+x;
     if(depth[i]>=z)continue;
     depth[i]=z;
     let delta=0;
     if(strength>0){
      const tx=(s*uv[A]+v*uv[B]+u*uv[D]+1024)&255,ty=(s*uv[A+1]+v*uv[B+1]+u*uv[D+1]+1024)&255;
      delta=strength*(fur[ty*256+tx]-128);
     }
     data[4*i]=255*(s*p[a+3]+v*p[b+3]+u*p[c+3])+delta;
     data[4*i+1]=255*(s*p[a+4]+v*p[b+4]+u*p[c+4])+delta*.86;
     data[4*i+2]=255*(s*p[a+5]+v*p[b+5]+u*p[c+5])+delta*.66;
     data[4*i+3]=255;
    }
   }
  }
  ctx.putImageData(img,0,0);
 }
}
