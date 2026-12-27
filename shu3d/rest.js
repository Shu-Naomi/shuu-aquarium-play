// Additional keys derived from Shu's own stand and sit meshes. Work in
// model metres with x forward, y left and z up. Build a key once on first
// use. The existing skin, fur coordinates, lights and depth buffer all apply.
const {sin,cos,min,max}=Math;
const unit=30000;
const cache=new WeakMap();
const rotateY=(a,x,y,z)=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)];
const rotateZ=(a,x,y,z)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
const rotateX=(a,x,y,z)=>[x,y*cos(a)-z*sin(a),z*cos(a)+y*sin(a)];

function curled(x,y,z){
  const radius=.395,a=x/radius;
  return [(radius-y)*sin(a),.217-(radius-y)*cos(a),z];
}

function build(body,kind){
  const scratch=kind==='touch'||kind==='lift';
  const curl=kind==='curl'||kind==='tuck',tuck=kind==='tuck',bow=kind==='bow';
  const {count,keys,spans}=body;
  const base=keys[scratch?1:0];
  const j=base.j.slice(),p=new Float32Array(count*3),n=new Float32Array(count*3);
  const arm=bow?.9:.81;
  function part(name,lower,x,y,z,normal){
    const turn=(rotate,angle)=>{
      [x,y,z]=rotate(angle,x,y,z);
      if(normal)[normal[0],normal[1],normal[2]]=rotate(angle,...normal);
    };
    const relative=(a,b,c)=>{x-=a;y-=b;z-=c;};
    const move=(a,b,c)=>{x+=a;y+=b;z+=c;};
    if(scratch){
      if(name==='hindleg'&&y<0){
        const swing=kind==='touch'? -1.87:-1.38;
        relative(-.12,-.17,.215);
        turn(rotateY,swing);
        // The hock folds out to the right. Only the raised foot moves
        // through the fast part of each stroke, behind the blue collar.
        const reach=min(1,max(0,(z+.03)*4));
        move(-.085,-.18-.097*reach,.25+.104*reach);
      }
      return [x,y,z];
    }
    if(name==='hindleg'){
      if(!bow)x-=.189;
    }else if(name==='foreleg'){
      if(lower){
        x+=bow?.275:.219;z*=.7;
      }else{
        relative(.198,0,.45);
        turn(rotateY,-arm);
        move(bow?.23:.2,0,.275);
      }
    }else if(name==='tail'){
      if(curl){
        relative(-.34,0,.494);
        turn(rotateX,tuck?-1.88:-1.2);
        turn(rotateZ,tuck?-1.68:-1.06);
        move(-.32,-.026,tuck?.259:.243);
        return [x,y,max(.006,z)];
      }
      z-=bow?0:.184;
    }else if(name==='tag'||name==='band'){
      relative(.25,0,.58);
      turn(rotateY,bow?.49:.27);
      move(.24,0,bow?.285:.244);
    }else{
      // Lower the sternum. A play bow pivots about the pelvis, while
      // resting on the forepaws lowers both hips as well.
      relative(-.32,0,.48);
      turn(rotateY,bow?.33:.084);
      move(-.32,0,bow?.48:.321);
    }
    if(normal&&curl)[normal[0],normal[1],normal[2]]=rotateZ(x/.395,...normal);
    z=max(0,z);
    return curl?curled(x,y,z):[x,y,z];
  }
  for(const [g,[name,start]] of spans.entries()){
    const end=spans[g+1]?.[1]??count;
    const source=!scratch&&!bow&&name==='hindleg'?keys[1]:base;
    for(let i=start;i<end;i++){
      // The leg and the paw are separate closed surfaces in the bind mesh.
      const b=i*3,lower=i-start>=544;
      const x=source.p[b]/unit,y=source.p[b+1]/unit,z=source.p[b+2]/unit;
      const direction=[source.n[b],source.n[b+1],source.n[b+2]];
      const [X,Y,Z]=part(name,lower,x,y,z,direction);
      p[b]=X*unit;p[b+1]=Y*unit;p[b+2]=Z*unit;
      n.set(direction,b);
    }
  }
  if(scratch)j.splice(0,6,.157,-.028,.741,.32,-.055,-.215);
  else if(curl)j.splice(0,6,tuck?.243:.285,.052,.352,-.08,.16,tuck?2.01:1.43);
  else if(bow)j.splice(0,6,.327,0,.419,0,.11,0);
  else j.splice(0,6,.327,0,.351,.026,.103,0);
  for(const [id,name] of [[6,'tail'],[9,'tag'],[12,'hindleg'],[15,'foreleg'],[18,'hindleg'],[21,'foreleg']]){
    const src=!scratch&&!bow&&name==='hindleg'?keys[1].j:base.j;
    j.splice(id,3,...part(name,true,...src.slice(id,id+3)));
  }
  return {j,p,n};
}

function ensureKey(body,kind){
  if(!cache.has(body))cache.set(body,new Map());
  const ids=cache.get(body);
  if(!ids.has(kind))ids.set(kind,body.keys.push(build(body,kind))-1);
  return ids.get(kind);
}

export function restKeys(body,pose,blend,state,rest,t){
  const {kind,amount:w}=rest;
  const scratch=kind==='scratch',sleep=kind==='sleep';
  if(rest.bowl){
    state.pant=.1;state.tongue=0;
    state.yaw*=.26;state.pitch*=.46;
    if(kind!=='down')return;
  }
  if(w<=0)return;
  for(let i=0;i<blend.length;i++)blend[i]*=1-w;
  const add=(key,weight)=>{
    if(weight>.00001){pose.push(ensureKey(body,key));blend.push(weight);}
  };
  if(scratch){
    const beat=.5+.5*cos(rest.elapsed*23);
    add('touch',w*beat);add('lift',w*(1-beat));
    state.roll+=.065*w*(beat-.5);
    state.rightEar+=.43*w*beat;
    state.blink=max(state.blink,.85*w);
    state.sw*=1-.67*w;
  }else{
    const curl=rest.curl||0,bow=rest.stretch||0;
    add('lie',w*(1-curl)*(1-bow));
    add('bow',w*bow);
    add(rest.tail?'tuck':'curl',w*curl*(1-bow));
    state.sw*=1-.96*w;
    state.leftEar+=.37*curl;state.rightEar+=.4*curl;
    state.blink=max(state.blink,sleep?max(curl,.89*bow):.12*w);
    state.dy*=1-w;
    state.dz+=.003*sin(t*2.46)*w;
    state.roll*=1-w*.9;
  }
  state.pitch*=1-.93*w;
  state.yaw*=1-w*.97;
  state.tongue*=1-w;
  state.pant*=1-w;
}
