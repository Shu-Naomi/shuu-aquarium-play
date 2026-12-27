// 40 × 32 menu sprites. A shared palette keeps a dark keyline around the
// silhouettes and strong highlights on the top left of each object.
const palette={
  k:'#0b1e37', n:'#21466b', d:'#23699c', b:'#338ed1', u:'#58c5fa',
  t:'#177d8c', a:'#42d7cf', i:'#acefec', w:'#fffce7', e:'#ffd6a0',
  y:'#ffdf68', g:'#f5a535', o:'#f37a32', f:'#ba572f', h:'#7f3940',
  r:'#dc4454', p:'#ff8281', v:'#865782', m:'#b5a2db', s:'#617994',
  c:'#a1bdd2', z:'#3d2944', j:'#2b9270', l:'#91db72'
};
const cache=new Map();
export function guideIcon(id){
  if(!Object.hasOwn(sprites,id))return '';
  if(!cache.has(id))cache.set(id,render(sprites[id]));
  return cache.get(id);
}
function render(draw){
  const rows=Array.from({length:32},()=>Array(40));
  function box(color,x,y,w=1,h=1){
    for(let j=y;j<y+h;j++)rows[j].fill(color,x,x+w);
  }
  function line(color,x,y,X,Y){
    const steps=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let j=0;j<=steps;j++)box(color,Math.round(x+j*(X-x)/steps),Math.round(y+j*(Y-y)/steps));
  }
  function oval(color,x,y,rx,ry=rx){
    for(let j=-ry;j<=ry;j++){
      const span=Math.floor((rx+.4)*Math.sqrt(1-(j/(ry+.4))**2));
      box(color,x-span,y+j,2*span+1);
    }
  }
  function stamp(x,y,pattern,flip=false){
    pattern.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.')box(row[i],x+(flip?row.length-i-1:i),y+j);
    });
  }
  function star(x,y){
    box('i',x-2,y,5);box('i',x,y-2,1,5);box('w',x-1,y,3);box('w',x,y-1,1,3);
  }
  draw({box,line,oval,stamp,star});

  // Outline exposed edges. Transparent pixels stay transparent on the map.
  const sprite=rows.map((row,y)=>Array.from({length:40},(_,x)=>
    row[x] || ((row[x-1]||row[x+1]||rows[y-1]?.[x]||rows[y+1]?.[x])?'k':null)));
  // Join horizontal colour runs into rectangles, then emit one path per ink.
  const runs=[];
  let above=new Map();
  for(const [y,row] of sprite.entries()){
    const current=new Map();
    for(let x=0,end;x<40;x=end){
      const ink=row[x];
      end=x+1;
      while(end<40&&row[end]===ink)end++;
      if(!ink)continue;
      const key=x+'-'+end;
      let run=above.get(key);
      if(run?.ink===ink)run.height++;
      else {run={x,y,ink,width:end-x,height:1};runs.push(run);}
      current.set(key,run);
    }
    above=current;
  }
  const paths={};
  for(const {x,y,ink,width,height} of runs){
    paths[ink]=(paths[ink]||'')+'M'+x+' '+y+'h'+width+'v'+height+'H'+x+'z';
  }
  return '<svg aria-hidden="true" focusable="false" width="40" height="32" viewBox="0 0 40 32" shape-rendering="crispEdges">'
    +Object.entries(paths).map(([ink,d])=>'<path fill="'+palette[ink]+'" d="'+d+'"/>').join('')+'</svg>';
}

const giltFish=[
  '.......yyg.....',
  '....yyyyggg...y',
  '..ywwwyyyygg.yg',
  '.ywykyyeyyygggg',
  'yyygggyyyggg.og',
  '.eyyyyygggo...g',
  '...eeeego......'
];
const sprites={
  postcard({box,line,stamp}){
    box('n',3,5,34,23);box('e',4,4,32,22);box('w',5,5,30,19);
    box('b',6,7,17,15);box('u',6,7,17,3);box('t',6,19,17,3);
    stamp(7,10,giltFish);
    box('r',28,7,5,6);box('p',29,8,3,3);
    for(const y of [16,19])box('s',25,y,8);
    line('y',6,26,33,26);
  },
  gate({box,oval,line,stamp}){
    // A curved roof over glass doors, with twin brass-capped pillars.
    box('n',4,12,32,16);box('d',5,13,30,11);
    oval('g',19,12,13,10);oval('y',19,12,12,10);
    oval('t',19,12,11,9);oval('n',19,13,11,9);
    stamp(12,5,giltFish);
    for(const x of [4,28]){
      box('k',x,15,8,13);box('s',x+1,16,6,11);
      box('i',x+1,17,4,9);box('w',x+1,18,1,7);
      box('b',x+3,18,2,7);box('d',x+4,18,1,7);
      for(const y of [16,25]){box('g',x,y,8,2);box('y',x+1,y,5);}
    }
    box('k',13,15,14,13);
    for(const x of [14,21]){
      box('a',x,16,5,11);box('t',x,21,5,6);box('d',x,24,5,3);
      line('i',x,20,x+4,16);line('u',x,24,x+4,20);
    }
    box('y',17,21,1,3);box('y',22,21,1,3);
    box('k',2,12,36,4);box('y',2,12,36);box('g',3,13,34,2);
    for(let x=3;x<37;x+=4){box('w',x,13,2);box('f',x+2,14,2);}
    box('n',2,27,36,3);box('c',2,27,36);box('i',11,27,18);box('s',11,29,18);
  },
  counter({box,stamp}){
    // A fan of two admission tickets with notches and perforated stubs.
    for(let j=0;j<16;j++){
      const x=5+Math.floor(j/4), notch=j===7||j===8?2:0;
      for(let i=notch;i<29-notch;i++){
        const y=8+j-Math.floor(i/4);
        const ink=j===0||i===0?'i':j===15||i===28?'n':i===21&&j%3===0?'d':j===2||j===3?'w':'a';
        box(ink,x+i,y);
      }
    }
    box('k',4,11,32,1);
    for(let j=0;j<17;j++){
      const notch=j===8?3:j===7||j===9?2:0;
      const y=12+j;
      box('k',4+notch,y,32-2*notch);
      box(j===16?'f':j===0?'w':'y',5+notch,y,30-2*notch);
    }
    box('o',9,14,16,2);box('o',9,24,16,2);
    box('h',9,16,16,8);stamp(9,16,giltFish);
    for(let y=13;y<27;y+=3)box('f',26,y,1,2);
    for(const x of [28,30,31,33])box('h',x,15,1,4);
    box('r',28,22,5,3);box('p',28,22,4);
  },
  shop({box,oval,stamp}){
    // A museum bag and the souvenir whale shark from the gift counter.
    oval('h',25,10,7,8);oval('y',25,10,6,8);oval(null,25,10,4,6);
    box('h',14,9,22,19);box('r',14,9,19,18);box('p',15,10,17,16);
    box('e',16,10,2,16);box('w',14,9,19,2);box('r',33,10,2,14);
    box('g',21,9,4,18);box('y',22,9,2,18);
    box('y',14,16,19,3);box('e',25,16,7);
    for(const y of [12,21]){box('e',27,y,2,2);box('r',31,y+2);}
    stamp(17,5,[
      '.yyg.....gyy.',
      'ywwwg...gwweg',
      'ygffgyyygfffg',
      '.gggywwygggf.',
      '...yyyyygf...',
      '..yyg..yyg...'
    ]);
    stamp(2,11,[
      '.............kk.........',
      '............kwuk........',
      '...........kiubk........',
      '.......kkkkbuudkkk....kk',
      '.....kiwwuuubbbbdkk..kik',
      '...kiwuuubibbuddbbkkkibk',
      '..kiuuiubbbbbibdddddubdk',
      '.kuubbbbubibbbbbdddbbbdk',
      '.kubkwwkbbbbkdnddddbbddk',
      'kubbkwkkbbbbdnniiikkkbdk',
      'kubbkkkkbbiiiiwwiek..kik',
      'kiubbdbbiiwwwkdbbek...kk',
      '.kiiiiiwwwwwwwkddbk.....',
      '..kwwwwwwwwwecckkkk.....',
      '...kccciiiicccck........',
      '....kkkkkkkkkkk.........'
    ]);
    box('n',6,23,4);box('p',11,21,2);
  },
  restaurant({box,oval,line,stamp}){
    for(const x of [11,17,23]){
      line('c',x,3,x-2,6);line('i',x-2,6,x,9);box('w',x,10);
    }
    for(let i=-1;i<=1;i++)line(i<0?'w':i?'d':'i',23+i,24,33+i,9);
    oval('n',33,8,4,6);oval('c',33,7,4,5);oval('w',33,6,3,4);
    oval('s',33,7,2,3);box('i',32,5,2);
    oval('s',18,23,15,6);oval('c',18,21,16,7);oval('w',18,19,16,7);
    oval('b',18,19,15,6);oval('w',18,19,14,5);
    oval('h',18,19,13,4);oval('f',18,18,13,4);
    oval('e',13,16,7,5);oval('w',13,15,6,4);oval('w',9,16,4,3);
    box('c',10,14,2);box('e',14,12,2);box('e',13,17,2);
    stamp(16,14,[
      '.....gggg....',
      '...ogyyeoog..',
      '..fooyggfooo.',
      '.fygfffoogyo.',
      'oggoofgoffofg',
      'foojlooyyofgf',
      'ffjllffgofgf.',
      '..fffoffgf...'
    ]);
    box('r',6,18,4,2);box('p',7,18,2);
  },
  build({box,line,stamp}){
    for(const [x,y] of [[24,15],[19,22],[29,22]]){
      box('h',x,y,11,8);box('k',x,y,11);box('r',x+1,y+1,9,6);
      box('p',x+1,y+1,9,4);box('e',x+1,y+1,9);box('f',x+3,y+5,6);
      box('w',x+1,y+2,2);
    }
    for(const [i,ink] of [...'kfyyggofk'].entries())line(ink,2+i,25,18+i,9);
    for(let i=0;i<4;i++)box(i===0?'g':i<3?'f':'h',3+i,26+i,7-2*i);
    line('h',4,23,8,27);line('f',5,22,9,26);
    box('y',5,26,2);
    stamp(8,1,[
      '....kkkkk.............',
      '...kwwiiikkk..........',
      '..kwiiiiiccckk........',
      '..kccsssnsiwwwkk......',
      '...kknnkkcwwwwwik.....',
      '....kk..ksciiiwick....',
      '.........ncsiiiwick...',
      '.........nknsciiwik...',
      '..........kknscicnk...',
      '...........kknscnk....',
      '.............knknkk...',
      '..............knciikk.',
      '.............knciiwik.',
      '............knciiwik..',
      '...........knciiwik...',
      '............knccik....',
      '.............knnk.....',
      '..............kk......'
    ]);
  },
  tank({box,oval,line,stamp}){
    box('s',4,3,32,25);box('t',5,5,30,20);box('d',5,10,30,15);
    box('b',6,9,28,6);box('a',6,7,28,3);box('i',6,7,28);
    for(let x=7;x<33;x+=6)box('w',x,7,3);
    for(const x of [7,10,27,30,32]){
      const y=13+(x*3)%8;
      line('j',x,23,x-1,y);line('l',x,22,x-1,y+2);
      line('j',x,22,x+2,y+1);
    }
    box('g',5,23,30,2);
    for(let x=5;x<34;x+=3){
      box(x%2?'y':'e',x,22+x%2,2);box('f',x+1,24);
    }
    stamp(12,12,[
      '......rrg.......',
      '.....royyo...ggg',
      '...goeyyyoo.oygg',
      '..gewyyoooooogr.',
      '.gyykkyoroooooo.',
      'gyyykkyoorrrrgog',
      '.eeewwyygrr..ggo',
      '...eeeyygr......',
      '.....fgr........'
    ]);
    oval('w',10,11,1);box('t',10,11);box('i',12,14);
    for(const y of [3,25]){
      box('n',3,y,34,4);box('c',3,y,34);box('i',3,y,16);
      box('w',4,y,5);box('s',5,y+1,29);
      for(const x of [4,31]){box('g',x,y,4,3);box('y',x,y,4);box('w',x,y,2);}
    }
    box('i',5,7,1,15);box('c',34,7,1,16);box('i',7,9,1,7);
    line('i',24,13,28,9);line('u',25,14,29,10);
  },
  fish({stamp,oval,box}){
    const clown=[
      '...........ffff.........',
      '..........fgyyyff.......',
      '.........fgggoooof......',
      '......kkkkoookkkook.....',
      'kk..kgoookwwwkgokwwkk...',
      'gykkgoyyykwikyyggkwwgk..',
      'oygoygyyykwwkygggkwgyyk.',
      '.ogyyoooogkwikggokwggkkg',
      '.foooooorfkwikoookwookko',
      'ogfkooofffkwikoookwwoggo',
      'gok.kkffkwiikkffokiwook.',
      'ff....kkkiikeeeffkiikk..',
      '........kkkffoeeeeek....',
      '..........krrkkkkkk.....',
      '...........kk...........'
    ];
    stamp(4,2,clown);
    stamp(14,16,[
      '...........nnnn........',
      '..........nbuun........',
      '........knbuaaan.......',
      'gi....kduuwwwaauukk....',
      'yyg.kduuuuuuaauubbbk...',
      'gygkdbbbbbbbbbbbaaukk..',
      '.gggddddddnnnbbuubkbuk.',
      '.ggyynnnnnnnbuuubukbbu.',
      'ggynddddbbuuaaaiiiuuud.',
      'yyg..kddduaaaaiiiiiiik.',
      'gg....kniiiyyaiiikkk...',
      '.........kgggkkk.......',
      '.........kygk..........',
      '..........kk...........'
    ],true);
    oval('i',33,5,2);oval('t',33,5,1);box('w',32,4);
    oval('a',30,10,1);box('w',30,9);oval('i',7,21,1);box('t',7,21);
  },
  crew({box,oval,line,stamp}){
    oval('n',20,28,12,2);box('n',8,26,24,4);box('b',9,26,21,4);
    box('t',13,25,14,5);box('p',18,26,4,4);box('r',19,27,2,3);
    for(let i=0;i<4;i++){
      box('w',13+i,25+i,4);box('i',24-i,25+i,4);
    }
    oval('z',20,14,11,10);box('z',9,13,23,8);
    oval('o',10,19,2,3);oval('o',30,19,2,3);oval('f',20,18,9,8);
    oval('e',20,17,9,8);box('e',13,21,14,3);
    for(const x of [14,24]){
      box('h',x,14,3);box('z',x,16,3,4);box('w',x,16);
      box('p',x,20,3);
    }
    box('f',18,22,4);box('h',19,23,2);
    line('z',12,17,17,11);line('z',27,11,30,17);box('z',11,12,2,5);
    // Brim and the keeper's enamel anchor badge.
    oval('d',20,9,12,7);oval('u',19,8,11,6);oval('b',20,9,11,6);
    box('u',13,5,3);box('t',10,9,21);box('k',9,11,22,2);
    box('d',10,10,21,2);box('u',11,10,17);box('i',12,10,6);
    stamp(16,2,[
      '..nnnnn..',
      '.nwywyn..',
      'nngynygkn',
      'nnnyyynnn',
      'nyyyygygn',
      'nynnyngyn',
      '.nygyygn.',
      '..nnynn..'
    ]);
  },
  sales({box,line,oval}){
    for(const [x,h,face,lit,shade] of [[4,9,'b','u','d'],[12,15,'a','i','t'],[20,20,'l','y','j']]){
      box(shade,x,28-h,7,h);box(face,x,28-h,5,h-1);
      box(lit,x,28-h,7,2);box('w',x+1,28-h,2);
      box(lit,x,28-h,1,h-1);
    }
    for(let y=0;y<3;y++){
      line(y?'r':'e',3,13+y,12,5+y);line(y?'r':'e',12,5+y,16,8+y);
      line(y?'r':'e',16,8+y,26,1+y);
    }
    for(let j=0;j<7;j++)box(j===0?'p':'r',20+j,1+j,7-j);
    for(const h of [25,21,17]){
      oval('h',29,h+2,8,3);oval('g',29,h+1,8,3);
      for(let i=22;i<37;i+=3)box('f',i,h,1,3);
      oval('y',29,h,8,3);oval('g',29,h,6,2);oval('y',29,h,4,1);
      box('w',24,h-2,5);
    }
  },
  settings({oval,box,line}){
    oval('f',15,14,13);oval('g',15,13,13,12);oval('y',14,13,12);
    oval('n',15,14,11);oval('i',15,14,10);oval('w',15,14,9);
    for(let j=0;j<12;j++){
      const angle=Math.PI*j/6;
      box('n',15+Math.round(9*Math.sin(angle)),14+Math.round(9*Math.cos(angle)),1,1);
    }
    box('d',14,7,2,8);line('n',15,14,9,11);line('n',15,15,9,12);
    oval('r',15,14,1);
    for(let j=0;j<8;j++){
      const angle=Math.PI*j/4;
      const x=27+Math.round(8*Math.sin(angle)),y=20+Math.round(8*Math.cos(angle));
      box('n',x-2,y-2,5,5);box('s',x-1,y-1,4,4);box('i',x-2,y-2,4,3);
      box('w',x-2,y-2,3);
    }
    oval('n',27,20,8);oval('s',27,20,7);oval('c',26,19,7);
    oval('i',26,19,6);oval('c',27,20,6);
    oval('n',27,20,4);oval('t',27,20,3);oval('a',27,19,2);
    box('w',26,18,2);
  },
  save({box,line,star}){
    box('n',6,6,28,24);box('d',6,2,24,27);
    for(let y=2;y<6;y++)box('d',30,y,y-1);
    box('b',6,3,24,23);box('b',8,5,24,22);
    box('u',6,2,24,1);box('u',6,3,1,24);line('u',29,2,32,5);
    box('n',11,2,18,12);box('s',12,2,16,11);box('c',13,2,14,10);
    box('i',13,2,8,10);box('w',13,2,2,10);box('n',22,4,4,7);
    box('k',23,5,3,6);box('n',9,15,21,15);box('w',10,16,19,13);
    box('y',10,16,19,4);box('g',10,19,19);
    box('b',12,22,15);box('c',12,25,11);box('k',31,26,2,2);
    star(33,14);
  },
  walk({oval,box,line,star}){
    // Shu's paw in warm amber enamel.
    for(const [x,y,rx,ry] of [[7,14,4,5],[15,8,4,6],[25,8,4,6],[33,14,4,5]]){
      oval('f',x,y,rx,ry);oval('g',x,y-1,rx,ry-1);
      oval('y',x-1,y-1,rx-2,ry-2);box('w',x-2,y-3,2,2);
    }
    for(const [x,y,r] of [[20,21,7],[14,25,5],[26,25,5]])oval('h',x,y,r);
    for(const [x,y,r] of [[20,21,6],[14,25,4],[26,25,4]])oval('g',x,y,r);
    oval('y',20,21,5);oval('y',15,24,4);oval('y',25,24,4);
    line('w',15,21,19,16);box('w',13,22,2,2);box('e',22,17,2);
    star(34,4);
  },
  map({box,oval,line,stamp}){
    for(let x=3;x<37;x++){
      const fold=x<14?14-x:x<25?x-14:36-x;
      const y=6+Math.floor(fold/3);
      const shadow=x>=14&&x<25;
      box(shadow?'f':'g',x,y+1,1,20);
      box(shadow?'e':'w',x,y,1,19);
      box(shadow?'t':'a',x,y+2,1,15);
      if(x===14||x===25)box('y',x,y,1,20);
    }
    stamp(5,10,[
      '....lylll......',
      '..llljjjlll....',
      '.lljjjjjjll....',
      'lljjjjjljjlll..',
      'ljjjlljjjjjjll.',
      'l..lll..ljjjjl.',
      '.........ljlll.',
      '..........ll...'
    ]);
    stamp(17,18,['.....lllll...','...lljjjjll..','.lljjjjjjjjl.','ljjjjl..ljjll','llll.....lll.']);
    for(const [x,y] of [[11,21],[14,19],[18,18],[22,19],[26,18]])box('h',x,y,2);
    line('r',7,20,10,23);line('r',10,20,7,23);
    for(let j=0;j<9;j++)box('h',22+Math.floor(j*.75),10+j,13-2*Math.floor(j*.75));
    oval('h',28,8,7);oval('r',28,8,6);oval('p',27,7,5);
    for(let j=0;j<7;j++)box('r',23+Math.floor(j*.75),10+j,11-2*Math.floor(j*.75));
    oval('h',28,8,3);oval('w',28,8,2);box('w',25,4,2);
  },
  megaphone({box,line,oval,stamp}){
    stamp(9,18,[
      'kknnnkn...',
      'kncuunnk..',
      '.kbuttnk..',
      '.kbuubnk..',
      '..kbuttnk.',
      '..kbuubnk.',
      '..kbuubnk.',
      '...kbtttnk',
      '...kbuubnk',
      '...kcuubnk',
      '....knnnk.'
    ]);
    oval('v',6,17,4,4);oval('p',6,16,4,3);
    box('r',5,12,8,10);box('p',5,12,7,4);box('e',6,13,6);
    box('h',6,20,7,2);box('i',11,12,2,10);
    for(let x=13;x<29;x++){
      const y=12-Math.round((x-13)*.65);
      const h=21+Math.floor((x-13)*.2)-y;
      box('f',x,y,1,h);box('g',x,y,1,h-3);
      box('y',x,y,1,Math.floor(h*.61));box('w',x,y+1,1,2);
    }
    oval('h',28,13,5,12);oval('y',28,13,5,11);
    oval('f',28,13,4,10);oval('h',28,13,3,9);
    oval('r',27,13,2,7);oval('g',26,14,1,4);line('w',25,5,27,3);
    line('y',34,6,37,3);box('w',35,12,4);line('y',34,19,37,22);
  }
};
