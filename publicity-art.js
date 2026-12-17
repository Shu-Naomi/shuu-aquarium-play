// 80×52 illustrations for the aquarium's publicity desk. Build once at
// cartridge resolution, then keep the steps of the original silhouettes
// even when a large display doubles or triples the interface.
const width=80, height=52;
const ink='#102542', glint='#fffae3', ice='#c8ffff', sky='#75e9f0', gold='#ffcf62';

function paint(draw){
  const rows=Array.from({length:height},()=>Array(width));
  const rect=(c,x,y,w=1,h=1)=>{
    for(let j=Math.max(y,0);j<Math.min(y+h,height);j++)
      if(x+w>0)rows[j].fill(c,Math.max(0,x),x+w);
  };
  const line=(c,x,y,u,v)=>{
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
    for(let i=0;i<=n;i++)rect(c,Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n));
  };
  const oval=(c,cx,cy,w,h)=>{
    for(let y=-h;y<=h;y++){
      const r=Math.floor((w+.5)*Math.sqrt(1-(y/(h+.5))**2));
      rect(c,cx-r,cy+y,2*r+1);
    }
  };
  const shape=(c,...points)=>{
    for(let y=0;y<height;y++){
      const cuts=[];
      for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
        const a=points[i+1],b=points[j+1];
        if((y<a)===(y<b))continue;
        cuts.push(Math.round(points[i]+(y+.5-a)*(points[j]-points[i])/(b-a)));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=1;i<cuts.length;i+=2)rect(c,cuts[i-1],y,cuts[i]-cuts[i-1]);
    }
  };
  const light=(c,x,y,r=2)=>{
    rect(c,x-r,y,2*r+1);rect(c,x,y-r,1,2*r+1);
  };
  draw({rect,line,oval,shape,light});
  // Merge runs of solid ink, one SVG path per palette colour.
  const paths=new Map();
  rows.forEach((row,y)=>{
    for(let x=0,end;x<width;x=end){
      const color=row[x];
      end=x+1;
      while(end<width && row[end]===color)end++;
      paths.set(color,(paths.get(color)||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'z');
    }
  });
  return '<svg aria-hidden="true" focusable="false" width="80" height="52" viewBox="0 0 80 52" shape-rendering="crispEdges">'
    +Array.from(paths,([color,d])=>'<path fill="'+color+'" d="'+d+'"/>').join('')+'</svg>';
}

function flyer({rect,oval,shape,line,light}){
  // Fan of printed leaflets on a blue-green counter.
  rect('#185873',0,0,80,52);
  for(let i=0;i<6;i++){
    line('#257890',0,6*i+3,79,6*i-13);
    line('#11445f',0,6*i+5,79,6*i-11);
  }
  oval(ink,41,43,37,8);
  shape(ink,0,15,40,4,51,39,10,51);
  shape('#efd9b5',1,15,40,5,49,38,11,49);
  shape('#e67247',4,17,39,7,45,28,10,37);
  shape('#fdbf67',8,26,35,18,43,29,10,37);
  line('#a87368',12,40,30,35);
  line('#a87368',13,43,30,38);
  shape(ink,42,3,80,13,70,50,33,43);
  shape('#f9e8b7',43,4,79,13,69,48,34,42);
  shape('#229395',45,6,76,14,70,35,40,28);
  shape('#65d4b8',57,23,74,19,70,35,59,32);
  line('#517d8a',55,35,69,39);
  line('#517d8a',55,38,68,42);
  rect(ink,13,3,55,47);
  rect('#b59487',14,3,52,46);
  rect('#f5daa1',14,2,52,45);
  rect(glint,14,2,52,43);
  rect('#017ab3',16,4,48,33);
  rect('#1ab5ce',16,8,48,18);
  rect('#54e3de',16,13,48,10);
  rect('#b7ffe8',16,20,48,8);
  oval('#ffac4d',48,16,10,10);
  oval('#ffda61',48,15,10,9);
  rect('#fff3af',42,8,11);rect('#ffe985',40,10,16);
  rect(glint,18,13,9);rect(glint,20,12,4);rect(ice,54,17,10);
  // Ocean swell and two tones of foam.
  shape('#007ab1',16,23,25,25,51,25,60,22,64,23,64,37,16,37);
  shape('#054a91',16,28,25,24,31,28,45,31,54,29,64,25,64,37,16,37);
  shape('#5aeddb',16,30,24,25,31,26,26,28,31,33,43,35,57,33,64,29,64,37,16,37);
  shape(glint,16,29,23,24,30,24,35,27,28,26,34,30,30,30,26,28,21,28,16,32);
  shape('#0699c1',16,34,23,29,25,33,32,37,16,37);
  line(ice,46,35,58,32);line(glint,58,32,63,28);
  // Dark back, cream belly and recurved flukes.
  shape(ink,18,20,24,18,25,15,30,12,36,11,33,7,39,8,43,11,50,13,55,17,57,22,
    58,25,62,23,61,27,57,29,53,33,51,30,53,26,50,21,45,19,40,19,36,21,30,22,25,21,18,23);
  shape('#286498',19,21,25,18,26,15,34,12,39,12,36,9,39,9,43,12,50,14,54,18,56,24,
    57,27,60,25,59,27,56,28,53,31,53,28,54,26,51,20,45,17,39,18,30,21);
  shape('#77bde2',25,18,27,15,35,13,44,13,50,15,53,19,46,16,37,15);
  shape(ice,21,21,26,19,31,19,42,16,49,18,53,23,49,20,44,19,40,19,34,21,26,20);
  shape(ink,38,18,41,18,44,24,40,23,36,20);
  line('#3274a8',38,19,42,22);
  rect(ink,28,16,2,2);rect(glint,28,16);
  light(glint,21,9);light(glint,60,11,1);light(ice,43,28);
  for(const [x,y] of [[24,22],[17,24],[36,27],[33,25],[38,32],[49,27],[57,30]])rect(glint,x,y);
  // A punched corner and a small barcode distinguish the flyer from a screen.
  rect('#086388',17,39,15,2);rect('#1396a9',17,42,24);
  rect('#e9804b',34,39,10,2);
  for(let i=0;i<8;i++)rect('#21536d',47+i*2,39,1,3+(i%3===0?1:0));
  shape('#e4b988',59,45,66,38,66,45);
  shape('#fae5b9',59,45,66,38,59,38);
}

function rail({rect,oval,shape,line,light}){
  rect('#705293',0,0,80,52);
  rect('#c26882',0,4,80,28);rect('#ff9165',0,10,80,20);
  rect('#ffc571',0,17,80,14);rect('#ffe994',0,23,80,8);
  rect('#ffe291',0,13,13);rect('#ffb06c',6,7,17);rect('#ffce80',20,9,11);
  rect('#de7082',0,6,13,2);rect('#935187',0,4,9,2);
  rect('#fea474',27,6,16);rect('#ffd88b',23,16,15);
  oval('#fff09a',17,20,9,9);oval('#fffbd4',17,20,7,7);
  rect('#ffce77',0,22,20);rect('#ffe483',18,17,10);
  shape('#aa6284',0,19,6,22,14,25,22,26,34,18,42,21,39,29,0,29);
  shape('#463d77',0,22,10,26,19,27,29,24,34,26,32,31,0,31);
  rect('#825e9d',0,29,80,23);rect('#504383',0,36,80,16);rect('#323f76',0,41,80,11);
  for(let i=0;i<14;i++){
    const x=14+(i*7)%5-Math.floor(i/3);
    rect(i%3?'#ffaa66':'#fff098',x,29+i,4+i%6);
    rect('#c26b8e',(i*7)%34,30+i,2+i%5);
  }
  for(const [x,y] of [[4,10],[9,13],[26,4]]){line('#513f6d',x,y,x+2,y+1);line('#513f6d',x+2,y+1,x+4,y-1);}
  // Overhead wires, platform and the curved seaside track.
  line('#503862',0,0,79,10);line('#352c56',36,0,79,12);
  rect('#302948',68,0,2,17);rect('#302948',56,5,17);line('#302948',63,5,69,10);
  line(ink,51,14,46,9);line(ink,46,9,56,5);line(ink,56,5,61,13);
  shape('#1c254d',0,48,80,26,80,52,0,52);
  shape('#62405b',5,52,66,33,80,33,80,36,26,52);
  line('#f29257',9,51,74,32);line('#cc6a5e',23,51,79,35);
  line('#4a4a6a',32,51,79,38);
  // Profile of the following carriages, lit by the setting sun.
  shape('#1c233e',31,17,34,13,42,11,80,15,80,35,51,46,31,46);
  shape('#f9cb94',49,13,80,16,80,32,50,41);
  shape('#ac6a65',50,13,80,16,80,18,52,17);
  shape('#705069',52,31,80,27,80,33,52,41);
  for(let i=0;i<4;i++){
    const x=[53,61,68,75][i], w=[6,5,5,4][i];
    rect('#402e53',x,19,w,11-i);
    rect('#814e77',x+1,20,w-2,8-i);
    line('#ef9565',x+1,24,x+w-2,21);
    line('#ffd37b',x+1,26,x+w-2,23);
    rect('#383554',x-1,17,1,23-2*i);
  }
  shape('#08536c',50,31,80,27,80,31,50,37);
  line('#3ce3d1',51,31,79,27);line('#e0a373',53,38,79,31);
  // Head car with twin windows, amber lamps and striped sea-green livery.
  rect('#241e3b',29,17,24,27);rect('#292140',31,15,20,31);
  rect('#fac79d',31,15,19,26);rect('#fff0bd',30,17,22,22);
  rect('#c08171',31,14,19);rect('#fff7d3',33,13,15);
  rect('#17708a',30,17,22,5);rect('#4cd5cb',31,17,20);
  rect('#24314c',32,19,18,12);rect('#48608a',33,21,7,8);rect('#48608a',42,21,7,8);
  for(const x of [33,42]){
    rect('#d67676',x,25,7,4);rect('#ffb564',x,27,7,2);
    line('#ffcba7',x,25,x+4,21);line('#eca28f',x+2,25,x+6,21);
    line('#2d3854',x+2,29,x+5,26);
  }
  rect('#161f41',37,16,8,4);rect(gold,38,17,6,2);rect('#e28255',40,17,1,2);
  rect('#1c536d',30,33,22,5);rect('#24a4ad',30,32,22,4);rect('#64e2d2',31,32,20);
  rect('#ffda9d',31,38,20,2);rect('#a16562',31,40,20);
  for(const x of [32,49]){
    oval('#914955',x,35,2,2);oval('#ffbe56',x,35,1,1);light(glint,x,35,1);
    rect('#313454',x-1,42,4,3);
  }
  oval('#ffb348',41,35,3,3);oval('#217aa1',41,35,2,2);rect(ice,40,34,3);
  rect('#735065',38,42,7,2);rect(ink,39,43,5,2);
  for(let x=0;x<80;x+=10){
    const y=47-Math.floor(x*.19);
    if(x<26||x>52)rect('#162140',x,y,2,8);
  }
  shape('#162140',44,52,80,40,80,52);
}

function television({rect,oval,shape,line,light}){
  rect('#723e54',0,0,80,52);
  for(let x=0;x<80;x+=8){
    rect('#9d4f49',x,0,6,46);rect('#d17447',x+1,0,2,46);
  }
  rect('#ffaf51',0,39,80,13);rect('#eb7b3c',0,45,80,7);
  for(let y=41;y<=50;y+=3)rect('#ffda76',0,y,80);
  oval('#9b4040',41,47,35,3);
  for(const x of [20,52]){
    line(ink,36,10,x,0);line('#ffd681',36,9,x+1,0);rect(ink,x-1,0,3,2);
  }
  oval(ink,36,10,8,4);
  rect(ink,13,44,8,4);rect(ink,57,44,8,4);
  // Enamel casing, lower bevel and bakelite controls.
  rect(ink,5,11,70,32);rect(ink,7,9,66,36);rect(ink,9,8,62,38);
  rect('#11536a',6,12,68,30);rect('#168897',7,11,65,32);
  rect('#44c5bb',8,10,63,31);rect('#a9ffe5',9,9,61);rect(ice,8,11,1,28);
  rect('#1f6575',60,11,10,29);rect('#0d384e',61,12,8,27);
  for(const y of [17,26]){
    oval('#10243b',65,y,4,4);oval('#ffc975',65,y-1,3,3);
    oval('#c46e3c',65,y-1,2,2);line(glint,64,y,66,y-3);
  }
  for(let y=31;y<36;y+=2)rect('#618796',62,y,6);
  rect('#ff6153',62,37,3);rect('#ffdf95',63,37);
  rect('#297889',9,12,50,28);rect('#111d34',10,13,48,26);rect('#091831',12,12,44,28);
  rect('#122d74',11,16,46,20);rect('#1463a6',13,14,42,22);
  rect('#209ec3',15,14,38,7);rect('#1a5286',13,30,42,6);rect('#153678',14,36,40,2);
  shape('#69e2dc',17,14,26,14,12,27,12,22);
  shape('#41c6d1',29,14,33,14,17,31);
  shape('#3296c6',40,14,44,14,25,35);
  rect(ice,31,15,5);rect(ice,45,14,5);
  // Whale shark with a broad head, a sweep of pale spots and a crescent tail.
  shape('#081f43',15,26,19,23,30,21,36,16,38,22,45,24,49,24,55,18,53,26,55,32,
    49,28,43,29,37,30,32,35,30,31,21,31,15,29);
  shape('#416ba1',16,26,20,24,30,22,36,18,37,23,46,25,50,25,54,20,52,26,54,30,
    49,27,43,28,37,29,25,30,16,28);
  shape('#7fafd3',17,26,20,24,31,22,40,24,46,26,36,25,26,25);
  shape('#f6f8da',16,28,21,29,30,29,44,27,33,30,22,31,17,30);
  shape('#204078',31,27,38,27,32,34);
  rect(ink,16,27,6);rect(ink,22,26,2,2);rect(ice,23,26);
  for(const [x,y] of [[20,25],[23,24],[26,24],[29,23],[32,23],[35,23],[38,24],[41,25],
    [44,26],[47,26],[26,26],[29,25],[32,25],[35,25],[38,26],[28,28],[31,27],[34,27]])rect(ice,x,y);
  for(const [x,y] of [[14,20],[21,17],[42,20],[49,33],[18,33]]){
    oval('#89f2ed',x,y,1,1);rect('#1f73ac',x,y);rect(glint,x,y-1);
  }
  light(glint,47,18);light(sky,24,34,1);rect('#e2eec6',31,41,7);
}

function festival({rect,oval,shape,line,light}){
  rect('#181945',0,0,80,52);
  rect('#30235f',0,6,80,33);rect('#512e7b',0,14,80,26);
  rect('#905084',0,23,80,18);rect('#ea808c',0,30,80,8);
  for(let x=2;x<80;x+=7)rect('#fbc0ee',x,(x*9)%21);
  shape('#735aa7',28,32,2,3,15,10);
  shape('#608ac4',27,30,9,7,12,8);
  shape('#674999',54,31,70,6,76,1);
  shape('#5184be',54,31,72,5,74,4);
  // Broken trails of fireworks fade behind the glass dome.
  for(const [x,y,r,fire,spark] of [[14,12,11,'#fe6386','#ffcf77'],[61,14,13,'#ff9c50','#fff8a3'],
      [39,7,7,'#52dceb',ice],[76,21,5,'#e763ff','#ffaad7']]){
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8, u=Math.cos(a),v=Math.sin(a);
      for(const t of [.34,.49,.63,.76,1]){
        const k=t*(r-(i%2)*2);
        rect(t===1||t<.5?spark:fire,x+Math.round(k*u),y+Math.round(k*v+k*k/r*.17));
      }
    }
    light(glint,x,y);rect(spark,x-1,y-1);
  }
  rect('#172449',0,34,80,18);
  for(let i=0;i<2;i++){
    const x=i?49:5;
    rect('#133762',x,29,26,13);rect('#36a4ba',x,28,26,2);rect(ice,x,28,26);
    rect('#0c2548',x+2,31,22,9);
    for(let j=x+3;j<x+24;j+=4){
      rect('#216c98',j,31,3,8);rect('#6cf6ec',j,32,3,3);rect('#ffdb84',j,38,3);
    }
    rect('#f9af4a',x,40,26);
  }
  oval(ink,40,31,17,13);oval('#e8a15b',40,31,16,12);oval('#166794',40,31,15,11);
  oval('#68d6db',40,30,14,10);oval('#278baf',40,31,13,9);
  for(const x of [29,34,40,46,51])line(ink,x,29,40+Math.round((x-40)*.55),21);
  rect('#086389',22,28,37,13);rect('#fdda8b',21,27,39,2);rect(ice,21,27,39);
  for(let x=24;x<58;x+=4){rect('#e78d49',x,30,2,11);rect('#fff1a3',x,30,1,11);}
  oval(ink,40,34,9,9);oval('#fcbd4b',40,34,8,8);oval('#fffaac',40,35,7,8);
  rect('#ffce66',33,34,15,7);rect('#9a435b',35,32,11,9);
  rect('#fff9cf',36,33,4,7);rect('#fff9cf',41,33,4,7);
  rect('#68fce2',37,21,7,3);rect('#68fce2',38,20,4);shape('#68fce2',42,22,47,19,47,25);rect(ink,38,22);
  rect('#1d2752',0,41,80,11);rect('#5270ac',3,42,74);rect('#efb05d',30,41,21);
  for(let i=0;i<6;i++){
    const x=32+(i*3)%8;
    rect(i%2?gold:'#fff7aa',x,43+i,6+(i%4));rect('#e57562',x+8,44+i,4);
    rect('#4182b9',4+(i*7)%19,44+i,6);rect('#3eabca',51+(i*9)%18,43+i,7);
  }
  light(ice,7,28);light(glint,51,27);light(gold,32,39,1);
}

const subjects=new Map([['flyer',flyer],['rail',rail],['tv',television],['festival',festival]]);
const prints=new Map();
export function publicityArt(id){
  if(!subjects.has(id))return '';
  if(!prints.has(id))prints.set(id,paint(subjects.get(id)));
  return prints.get(id);
}
