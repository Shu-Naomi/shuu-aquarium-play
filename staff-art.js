// Native pixel figures for both cameras. All uniforms and tools share the same foot anchor.
const W = 40, H = 52;
const ink = '#243345', deep = '#273b48', white = '#ffedcc', brass = '#dfb458';
const skinTones = [
  ['#a36554','#df9a75','#ffcf9c','#ffe3b8'],
  ['#94614d','#c68960','#edb483','#ffd0a1'],
  ['#754a40','#a26850','#c68765','#e7ac7d'],
  ['#af7267','#e9aa8b','#f4c7a5','#ffe5bf']
];
const hairColors = [
  ['#343743','#4d4951','#7a6867'], ['#563e38','#875743','#b47b57'],
  ['#594235','#a3764e','#d5ae73'], ['#353d48','#536072','#8191a0'],
  ['#693f42','#965953','#c08670'], ['#3f3c43','#69616b','#988e93']
];
const uniforms = {
  '受付係': ['#264861','#3d6788','#6a99b0','#f0c568','#425365','#71818c'],
  '販売員': ['#236c6a','#388c81','#78bb9e','#ffcf79','#334f60','#637f84'],
  '飼育員': ['#2e6979','#458e9a','#80bcb8','#ec9b54','#435c57','#81907a'],
  '料理人': ['#9daaad','#dce0cd','#fff1d6','#bd6651','#38495c','#6c7885']
};
const frames = new Map();

export function staffAppearance(person) {
  if (person.profile?.appearance !== undefined) return person.profile.appearance;
  let seed = 2166136261;
  for (const ch of String(person.id) + '/' + String(person.name)) {
    seed = Math.imul(seed ^ ch.codePointAt(0), 16777619);
  }
  seed ^= seed >>> 16;
  return seed >>> 0;
}

// Integer stair steps keep even one-pixel stitches, outlines and hair strands opaque.
function pens(g) {
  function rect(x,y,w,h,color) {
    g.fillStyle=color;
    g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function shape(points,color) {
    const top=Math.min(...points.map(p=>p[1])), bottom=Math.max(...points.map(p=>p[1]));
    for(let y=top;y<bottom;y++){
      const cuts=[];
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i], [x2,y2]=points[(i+1)%points.length];
        if((y1<=y+.5 && y2>y+.5) || (y2<=y+.5 && y1>y+.5))
          cuts.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i+1<cuts.length;i+=2){
        const x=Math.ceil(cuts[i]-.5),end=Math.ceil(cuts[i+1]-.5);
        if(end>x)rect(x,y,end-x,1,color);
      }
    }
  }
  function line(x1,y1,x2,y2,width,color) {
    const n=Math.max(1,Math.abs(x2-x1),Math.abs(y2-y1)), half=Math.floor(width/2);
    for(let i=0;i<=n;i++)rect(x1+(x2-x1)*i/n-half,y1+(y2-y1)*i/n-half,width,width,color);
  }
  return {r:rect,p:shape,l:line};
}

function legs({r,p}, color, walk, phase, behind) {
  const [,,, ,pant,light]=color;
  const a=walk?[0,-2,0,2][phase]:0, b=-a;
  for (const [x,stride] of [[15,a],[21,b]]) {
    const lift=stride<0?-2:0;
    p([[x,35],[x+6,35],[x+5+stride,48+lift],[x+stride,48+lift]],ink);
    p([[x+1,35],[x+5,35],[x+4+stride,47+lift],[x+1+stride,47+lift]],pant);
    r(x+2+stride,43+lift,2,3,light);
    const foot=x+stride;
    p([[foot,46+lift],[foot+4,46+lift],[foot+6,48+lift],[foot+7,49+lift],[foot+6,51+lift],[foot-1,51+lift]],ink);
    r(foot,47+lift,4,2,behind?'#51575d':'#75665c');
    r(foot+3,48+lift,3,1,'#b0a08a'); r(foot,50+lift,6,1,deep);
  }
}

function coat({r,p,l}, role, uniform, skin, behind) {
  const [shadow,body,light,accent]=uniform;
  p([[16,19],[23,19],[27,21],[28,25],[26,31],[27,37],[24,39],[14,38],[12,35],[13,30],[12,23]],ink);
  p([[16,20],[23,20],[26,22],[26,28],[25,32],[26,36],[23,37],[15,36],[14,33],[15,27],[13,24]],body);
  r(14,23,2,8,light); r(24,26,2,8,shadow); r(15,35,10,2,shadow);
  r(18,19,5,3,skin[0]); r(19,19,3,2,skin[2]);
  if(behind) {
    r(16,21,8,2,shadow); r(17,22,6,1,light); r(15,24,1,5,light);
    if(role==='販売員'||role==='料理人'){
      l(16,23,24,30,2,shadow); l(23,23,16,30,2,shadow);
      r(15,31,10,2,accent);r(20,32,2,3,accent);
    } else if(role==='飼育員'){
      l(17,22,16,29,2,'#8c977b'); l(23,22,23,29,2,'#8c977b');
      r(15,28,10,8,uniform[4]); r(16,28,8,1,uniform[5]); r(21,30,3,4,uniform[5]);
    } else {r(16,33,9,2,shadow);r(19,33,3,1,accent);}
    return;
  }
  if(role==='受付係'){
    p([[17,20],[20,22],[23,20],[21,28]],white);
    p([[15,21],[18,23],[20,28],[16,26],[17,24]],light);
    r(20,22,2,4,accent);r(21,25,1,2,accent);
    r(23,25,3,3,shadow);r(23,25,2,1,brass);
    for(const y of [28,32]){r(18,y,2,1,brass);r(22,y,1,1,brass);}
    r(16,34,8,1,light);
  } else if(role==='販売員'){
    p([[16,21],[19,23],[22,21],[24,22],[21,26],[18,25]],'#f7d097');
    l(16,23,17,28,2,'#b88354');l(24,23,23,28,2,'#b88354');
    p([[16,26],[24,26],[25,36],[14,36]],'#c29969');
    r(16,27,7,1,'#f1ca90');r(17,30,5,4,'#8c7053');r(17,30,5,1,'#efd09b');
    r(22,28,2,2,'#fff1c7');
  } else if(role==='飼育員'){
    r(16,21,2,7,uniform[4]);r(23,21,2,7,uniform[4]);
    r(16,25,2,2,brass);r(23,25,2,2,brass);
    p([[16,26],[24,26],[25,30],[26,36],[14,36]],uniform[4]);
    r(17,27,6,4,uniform[5]);r(17,27,6,1,'#c0bc95');
    r(15,33,10,2,'#4b4945');r(19,33,3,2,brass);r(15,31,2,2,uniform[3]);
  } else {
    p([[16,20],[20,22],[24,20],[23,24],[20,24],[22,27],[20,27]],accent);
    for(const y of [26,29]){r(17,y,1,1,ink);r(22,y,1,1,ink);}
    r(14,31,12,2,'#74878d');r(15,33,10,4,'#bac5b9');r(16,34,2,3,white);
    r(22,33,2,3,'#a1b1ac');
  }
}

function head({r,p,l}, role, style, hair, skin, behind, front, phase, blink, glasses) {
  const [hs,hb,hl]=hair, [shade,mid,face,shine]=skin;
  if(style===1||style===3){ // High bun or low ponytail, visible in profile.
    const y=style===1?5:10;
    p([[12,y],[16,y-2],[18,y],[17,y+5],[15,y+8],[11,y+7],[10,y+4]],ink);
    r(12,y,4,5,hb); r(12,y+1,2,3,hl);r(14,y+3,3,1,'#ccab75');
  }
  p([[15,6],[18,4],[23,4],[26,6],[27,10],[27,16],[24,19],[20,20],[16,18],[13,15],[12,10]],ink);
  p([[15,8],[24,6],[26,10],[26,15],[23,18],[19,18],[15,15]],mid);
  p([[17,9],[25,8],[26,11],[26,15],[23,17],[20,17],[17,14]],face);
  if(behind){
    p([[15,6],[21,5],[25,7],[26,10],[25,15],[22,18],[16,17],[13,14],[13,10]],hs);
    p([[15,7],[22,6],[25,8],[25,13],[22,16],[17,16],[14,13]],hb);
    r(15,8,6,2,hl);r(14,10,3,2,hl);r(20,15,3,1,hs);
    if(style===2){r(14,14,4,4,hb);r(18,16,5,2,hs);}
    if(style===3){r(13,12,4,6,hb);r(14,12,2,1,hl);}
  } else {
    const fringe=style%3;
    p([[13,9],[15,6],[18,5],[23,5],[26,7],[26,9],[23,9],[22,11+fringe],[21,9],[18,11],[17,14],[15,14],[15,16],[13,14]],hs);
    p([[14,9],[16,7],[19,6],[23,6],[25,8],[22,8],[20,10],[19,9],[16,12],[14,12]],hb);
    r(16,7,5,1,hl);r(14,9,3,1,hl);
    if(style===2){r(13,12,3,5,hb);r(14,16,3,1,hl);}
    if(style===4){r(17,5,3,1,hb);r(20,4,2,2,hb);}
    const ey=blink&&phase===3?13:12;
    if(glasses){
      r(17,12,2,1,hb);r(19,11,4,3,'#62666c');r(20,12,2,1,'#cce0ce');
      r(23,12,1,1,'#62666c');r(24,11,3,3,'#62666c');r(25,12,1,1,'#cce0ce');
    }else{
      r(20,ey,2,blink&&phase===3?1:2,ink);r(front?24:25,ey,1,blink&&phase===3?1:2,ink);
    }
    r(24,14,2,1,shine); r(22,16,2,1,shade);r(15,13,2,3,mid);
    r(16,14,1,1,shine);
  }
  if(role==='料理人'){
    p([[13,7],[12,5],[13,3],[17,3],[18,2],[21,2],[23,3],[26,2],[28,4],[27,7],[25,8],[25,10],[15,9]],ink);
    p([[14,6],[13,5],[14,4],[18,4],[19,3],[21,3],[23,4],[26,3],[27,5],[26,7],[24,7],[15,7]],'#f7edce');
    r(16,6,9,2,'#c0cec3');r(16,8,9,1,'#fff0cf');
    r(16,3,1,3,'#dfdfc7');r(22,4,1,3,'#cdd8c8');
  } else if(role==='受付係'){
    p([[13,7],[14,5],[18,3],[23,4],[25,6],[25,8],[21,10],[15,10]],ink);
    p([[14,7],[16,5],[19,4],[23,5],[24,7],[20,8]],'#416680');
    l(15,8,24,7,1,'#e7bc74');r(20,6,2,2,brass);
  } else if(role==='飼育員'){
    p([[13,8],[14,6],[18,4],[22,4],[25,6],[25,8],[28,9],[28,10],[24,10],[21,8],[15,10]],ink);
    p([[14,8],[16,6],[20,5],[23,6],[25,8],[20,7]],'#cb9460');r(16,6,5,1,'#f0bd75');r(23,8,4,1,'#e6ad68');
  } else {
    l(14,8,19,6,1,'#a6cfb1');r(14,9,2,2,'#dfb86b');
  }
}

// The near hand follows each tool through approach, contact and recovery.
const handPath={
  idle:[[27,30],[27,30],[27,31],[27,30]],
  walk:[[27,29],[28,25],[27,29],[24,32]],
  ticket:[[26,25],[29,26],[32,25],[29,24]],
  register:[[28,24],[30,27],[28,25],[31,28]],
  restock:[[27,30],[28,28],[29,25],[29,23]],
  cook:[[28,26],[31,27],[29,29],[26,28]],
  serve:[[27,27],[29,26],[32,23],[30,24]],
  feed:[[26,26],[28,22],[31,21],[30,25]],
  test:[[27,27],[26,22],[24,17],[25,21]],
  change:[[25,27],[26,23],[30,22],[29,26]],
  observe:[[26,28],[27,26],[26,24],[26,25]]
};
// Keep both boots planted. Shoulder, waist and head shift with the weight of
// a parcel, the reach across a service counter, or a keeper's underarm toss.
const bodyMotion={
  ticket:[[0,0],[1,0],[1,1],[0,0]],
  register:[[0,0],[1,1],[0,0],[1,1]],
  restock:[[0,1],[0,1],[1,0],[1,-1]],
  cook:[[0,0],[1,0],[1,1],[0,1]],
  serve:[[0,0],[0,0],[1,-1],[1,0]],
  feed:[[0,1],[0,0],[1,-1],[1,0]],
  test:[[0,1],[0,0],[0,-1],[0,0]],
  change:[[0,1],[0,0],[1,-1],[1,0]],
  observe:[[0,0],[0,1],[0,1],[0,0]]
};
function arm({l,r}, start, elbow, end, uniform, skin, near) {
  const [sx,sy]=start,[ex,ey]=elbow,[x,y]=end;
  l(sx,sy,ex,ey,5,ink); l(ex,ey,x,y,4,ink);
  l(sx,sy,ex,ey,3,near?uniform[1]:uniform[0]);r(sx-1,sy-1,2,2,near?uniform[2]:uniform[1]);
  l(ex,ey,x,y,2,skin[1]);r(ex-1,ey-1,2,2,uniform[2]);r(x-1,y-1,3,2,skin[2]);
}

function workProp({r,p,l}, action, x,y,phase, role) {
  switch(action){
    case 'ticket':
      r(x,y-2,6,4,'#785b47');r(x+1,y-2,5,3,'#ffe7a2');
      r(x+2,y-1,2,1,'#b77251');r(x+4,y-2,1,2,'#68aaa4');break;
    case 'register':
      // The finger and cuff descend to the counter's real keypad.
      r(x+1,y,3,1,'#ffd1a2');r(x+3,y+1,1,1,'#c18c71');break;
    case 'restock':
      p([[x-8,y-4],[x-2,y-7],[x+4,y-5],[x+4,y+1],[x-1,y+4],[x-8,y+1]],'#654a41');
      p([[x-7,y-4],[x-2,y-6],[x+3,y-4],[x-1,y-2]],'#edbf81');
      p([[x-7,y-3],[x-1,y-1],[x-1,y+3],[x-7,y]],'#b98059');
      p([[x,y-2],[x+3,y-4],[x+3,y],[x,y+2]],'#d29966');
      r(x-5,y-3,2,3,'#ebcca1');r(x+1,y-1,2,1,'#ffe5b8');break;
    case 'cook':
      l(x,y,x+4,y+4,2,'#485961');l(x,y,x+4,y+4,1,'#d0d9bd');
      r(x+3,y+3,4,3,'#708987');r(x+3,y+3,3,1,'#e0e3c4');break;
    case 'serve':
      l(x-6,y-1,x+5,y-1,2,'#546a77');r(x-6,y-2,12,2,'#f7e8c3');
      r(x-2,y-4,6,2,'#da9963');r(x-1,y-5,2,2,'#f0b776');r(x+2,y-4,2,1,'#8ea274');break;
    case 'feed':
      if(phase===1||phase===2||phase===3){
        const d=phase===3?6:phase===2?3:0;
        for(const [dx,dy] of [[1,1],[3,3],[1,5]])r(x+dx+d/2,y+dy+d,2,1,'#f6c77e');
      }
      break;
    case 'test':
      r(x+1,y-5,4,8,'#496e83');r(x+2,y-4,2,5,'#abd6d5');
      r(x+2,y-1,2,3,'#56babc');r(x+1,y-6,4,2,'#e7cf86');break;
    case 'change':
      // A short siphon with a brass primer and a visible length of hose.
      l(x+1,y,x+4,y-3,2,'#e5cc91');l(x+4,y-3,x+7,y,2,'#a3c4bd');
      l(x+7,y,x+7,y+7,2,'#537f8c');r(x+6,y+6,3,2,'#afdcd5');
      l(x,y+1,x-3,y+6,2,'#527e88');l(x-3,y+6,x-6,y+8,2,'#79acb1');break;
    case 'observe':
      p([[x-4,y-6],[x+3,y-5],[x+2,y+3],[x-5,y+2]],'#815e4b');
      p([[x-3,y-5],[x+2,y-4],[x+1,y+2],[x-4,y+1]],'#eddfbd');
      r(x-1,y-6,3,2,'#91a59a');r(x-2,y-2,3,1,'#80918a');break;
    default:
      if(role==='飼育員'){
        l(x-1,y+3,x,y,1,brass);l(x,y,x+3,y+3,1,brass);
        p([[x-4,y+2],[x+5,y+2],[x+4,y+9],[x-2,y+9]],ink);
        p([[x-3,y+3],[x+4,y+3],[x+3,y+8],[x-1,y+8]],'#599691');
        r(x-2,y+3,5,1,'#b4d0b3');
      }
  }
}

export function staffSprite(person, action='idle', frame=0, facing='right') {
  const role=Object.hasOwn(uniforms,person.role)?person.role:'飼育員';
  if(action==='checkout')action='register';
  if(action==='inspect')action='test';
  if(!Object.hasOwn(handPath,action))action='idle';
  const n=(Math.floor(frame)%4+4)%4;
  const left=facing==='left'||facing==='backLeft', behind=facing==='back'||facing==='backLeft'||facing==='backRight';
  const seed=staffAppearance(person), style=(seed>>>23)%5, hairIndex=(seed>>>9)%hairColors.length, tone=(seed>>>4)%skinTones.length;
  const glasses=(seed>>>14)%5===0;
  const key=[role,style,hairIndex,tone,glasses,action,n,facing].join('/');
  if(frames.has(key))return frames.get(key);
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  if(left){g.translate(W,0);g.scale(-1,1);}
  const brush=pens(g),uniform=uniforms[role],skin=skinTones[tone];
  const walking=action==='walk';
  const motion=bodyMotion[action]?.[n]??[0, walking&&(n===1||n===3)?1:0];
  legs(brush,uniform,walking,n,behind);
  g.translate(...motion);
  const [hx,hy]=handPath[action][n], swing=walking?[0,3,0,-2][n]:0;
  let farX=14, farY=30+swing;
  if(action==='restock'){farX=hx-6;farY=hy+1;}
  if(action==='cook'||action==='serve'){farX=22;farY=29;}
  if(action==='observe'){farX=22;farY=26;}
  if(action==='feed'){farX=18;farY=29;}
  arm(brush,[15,23],[13,27],[farX,farY],uniform,skin,false);
  coat(brush,role,uniform,skin,behind);
  g.save();
  if((action==='register'||action==='observe'||action==='cook') && (n===1||n===2))g.translate(1,1);
  head(brush,role,style,hairColors[hairIndex],skin,behind,facing==='front',n,action==='idle',glasses);
  g.restore();
  const working=action!=='idle'&&!walking;
  const elbow=[working?26:27,working?Math.min(30,hy+3):26];
  arm(brush,[25,23],elbow,[hx,hy],uniform,skin,true);
  workProp(brush,action,hx,hy,n,role);
  // Bound atlas memory even when a player hires and releases many generations.
  if(frames.size>=480)frames.delete(frames.keys().next().value);
  frames.set(key,c);
  return c;
}
