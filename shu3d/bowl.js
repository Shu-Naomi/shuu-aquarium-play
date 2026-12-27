// A small enamel dish. Rings are ordered from the underside to the inside,
// sharing the resident's real depth test rather than a screen-space sticker.
const profile=[
  [0,0,0x153e70],[.107,0,0x104268],[.116,.007,0x17578a],
  [.122,.024,0x167dcc],[.126,.035,0xe3992e],[.131,.046,0xffcf52],
  [.15,.1,0x239add],[.154,.108,0xfff6d8],[.153,.119,0xffffe9],
  [.144,.124,0xfff2b5],[.137,.117,0xa7e1fa],[.111,.036,0x2779a0],
  [.097,.025,0x23668d],[0,.025,0x29779e]
];
const sides=28;
export function bowlMesh(base,indices){
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<sides;j++){
    const a=base+i*sides+j,b=base+i*sides+(j+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const count=profile.length*sides;
  function draw(vertex,project,head,origin,rest,view){
    if(!rest?.bowl){
      // The CPU rasterizer projects the previous frame in place.
      vertex.fill(0,base*6);return;
    }
    const reach=.419,chin=-.168;
    const lower=rest.kind==='down'?rest.amount:0;
    const x=origin[0]+head[0]*reach+head[2]*chin-.048*lower;
    const y=origin[1]+head[3]*reach+head[5]*chin;
    const z=Math.max(0,origin[2]+head[6]*reach+head[8]*chin-.122)*(1-lower);
    let v=base*6;
    for(const [r,h,c] of profile)for(let i=0;i<sides;i++){
      const a=i*2*Math.PI/sides,front=Math.cos(a),left=Math.sin(a);
      const pt=project(x+r*front,y+r*left,z+h);
      const light=.85+.22*Math.cos(a-view.a+.62);
      vertex[v++]=pt[0];vertex[v++]=pt[1];vertex[v++]=pt[2];
      vertex[v++]=(c>>16)*light/255;vertex[v++]=((c>>8)&255)*light/255;vertex[v++]=(c&255)*light/255;
    }
  }
  return {draw,count};
}
