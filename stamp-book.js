// Each enamel pin is drawn at native 32 × 32. The same image is worn on the
// map and printed in the album, so the two views always show the same design.
const inks = {
  k:'#10223f', n:'#164a71', b:'#3382b2', a:'#53d7de', w:'#fffde6', i:'#b9f4ef',
  y:'#ffde6a', g:'#dd9035', o:'#ff903e', r:'#cd4641', p:'#ff7774', e:'#ffcc90',
  f:'#ae6547', t:'#41b17d', l:'#c6ee8b', v:'#9479ca', h:'#e7c0ff'
};
const motifs = {
  gate:[
    '......kkk......',
    '....kkwwwkk....',
    '...kwiaaaiwk...',
    '..kwabbbbaawk..',
    '.kwaayyyyaaawk.',
    '.kiaygyygyaik..',
    'kwiiwwiiiwiiiwk',
    'kygggggggggggyk',
    '.kiwk.....kwik.',
    '.kibk.....kbik.',
    '.kibk.....kbik.',
    '.kibk.....kbik.',
    '.kgok..w..kogk.',
    'kyggk.iai.kggyk',
    'kkkkkaaaaakkkkk'
  ],
  desk:[
    '..kkkkkkkkkkkk..',
    '..kwwppwwppwwk..',
    '.kwiwoowwoowiwk.',
    'kwiirooiirooiiwk',
    'kiibrrriibrrribk',
    '.kkk..kkkk..kkk.',
    '..ki..kwwyk..bk.',
    '..ki..kiigk..bk.',
    '..ki..kkkkk..bk.',
    '.kyyyyyyyyyyyygk',
    '.kggggggggggggfk',
    '..kffeiwwwieffk.',
    '..kffeiabaieffk.',
    '..kffeiwwwieffk.',
    '..kkkkkkkkkkkkk.'
  ],
  tank:[
    '.kkkkkkkkkkkkkk.',
    'kiwwwwwwwwwwwwik',
    'kgbbbbbbbbbbbbgk',
    'kiwiaaaaaaaawibk',
    'kiiaabbbbiabbabk',
    'kiabbnnkkkkbnbbk',
    'kibnknkooyokbbbk',
    'kiblkokgyyokkbbk',
    'kinlknkkkkknntbk',
    'kiiltnnnbntnltbk',
    'kibttnnntbltltnk',
    'kieyyggeeeyyygnk',
    'kkkkkkkkkkkkkkkk',
    '.kggygggggggygk.',
    '.kkkkkkkkkkkkkk.'
  ],
  fish:[
    '......kkkkk.......',
    '.....kyyyggk......',
    '....kkkkkkkkk..kk.',
    '..kkyyykiioogkkwk.',
    '.kyykoykiwyyoookik',
    'kywkkookiwoooogwok',
    'kookkooiwooggkoogk',
    'kooooooiwoorgkkrgk',
    '.kwwgeeiwggrk..kk.',
    '..kwwwiigrrk......',
    '...kkkkkkkk.......',
    '......krgk........',
    '.......kk.........'
  ],
  open:[
    '.......k........',
    '......krk.......',
    '.....kpopk......',
    '....krrrrrk.....',
    'ww..kkywykk..ww.',
    '..yykkywykkyy...',
    '....kgggggk.....',
    '.....kwiik......',
    '.....krppk......',
    '....krrrpik.....',
    '....kwiiibk.....',
    '....kwrrppk.....',
    '...krrpppwik....',
    '...kwiikkiik....',
    '..kkkkkkkkkkk...',
    '.aaaiaabaaiaaa..'
  ],
  guest:[
    '.....kkkkkk.....',
    '...kkppprrrkk...',
    '..kpyyppprrrrk..',
    '..kypyppprrrrk..',
    '.kkrrrrrrrrrrkk.',
    'krrrrrrrrrrrkrkk',
    '.kkffeeeeeeefkk.',
    '..kweeeeeeewkk..',
    '.kekekeeeekekek.',
    '.kefekeeeekefek.',
    '..kfpppeeeppfk..',
    '...keekkkkeek...',
    '....kfeeeefk....',
    '...kwikkkkiwk...',
    '..kaiwwwiiiaak..',
    '..kkkkkkkkkkkk..'
  ],
  school:[
    '........kkkkk....',
    '......kkwiiaakk.k',
    '.....kiikbbbbbabk',
    '......kkiiibkk..k',
    '........kkkk.....',
    '...kkkkk......k..',
    '.kkwyyygkk..kkok.',
    'kyykyoooookkoogk.',
    '.kggggggkk..kkok.',
    '..kkkkkk......k..',
    '.........kkkk....',
    '.......kkwiitkk.k',
    '......klikltltltk',
    '.......kkilttkk.k',
    '.........kkkk....'
  ],
  crowd:[
    '......kkkkk......',
    '..k..kgyyggk..k..',
    '.kvkkgyyygggkkpk.',
    'kvvvkyeeeeegkpppk',
    'kheekekeeekekeeek',
    'kekekeeeeeeekekek',
    'keeeekefffekeeeek',
    '.kffkkkeeefkkffk.',
    'kltttkikkkiktpppk',
    'kltkkwiaaaiwkkprk',
    '.kkkiabaaabaikkk.',
    '...kiaaaaaaaaik..',
    '...kkkkkkkkkkkk..'
  ],
  service:[
    '............w....',
    '...........wyw...',
    '......kkkk..w....',
    '......kwwk.......',
    '...kkkkggkkkk....',
    '..kyyyyyyyyygk...',
    '.kywwwyyyygogk...',
    '.kywyyyyyggggk...',
    'kywyyyyyyggggfk..',
    'kyyyyyyggggggfk..',
    'kwwyyyyyyyyyyyk..',
    '.kkkkkkkkkkkkk...',
    'kppppppppprrrrk..',
    'krrrrrrrrrrrrrk..',
    '.kkkkkkkkkkkkk...'
  ],
  collection:[
    '.......ww.......',
    '...kk.khhk.kk...',
    '..khvkhwwhkvhk..',
    '.khwhvhwwhvhwhk.',
    'khhhwvhwwhvwvhvk',
    'khhvhvhwwhvhvhvk',
    'kvhhhvkkkkvhhvvk',
    '.kvvhkwwwwkhvvk.',
    '..kvkwwwiiakvk..',
    '..kkkkwiiaakkk..',
    '.kwhvvkiikkvvwk.',
    '.kvhhwwwwwwhhvk.',
    '..kvhhhhhhhhvk..',
    '...kvvvvvvvvk...',
    '.....kkkkkk.....'
  ]
};

const pins=new Map();

function drawPin(rows){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const g=canvas.getContext('2d');
  // Stepped concentric rims, lit from the upper left.
  for(let y=0;y<32;y++){
    for(let x=0;x<32;x++){
      const distance=Math.hypot(x-15.5,y-15.5);
      if(distance>15.8)continue;
      const sun=x+y<28;
      let color=y<16?'#257ba2':'#1b567f';
      if(distance>14.7)color='#563a36';
      else if(distance>12.6)color=sun?'#ffec98':'#c07932';
      else if(distance>11.7)color=sun?'#be7234':'#ffe493';
      else if(distance>10.8)color='#11385b';
      g.fillStyle=color;
      g.fillRect(x,y,1,1);
    }
  }
  const left=Math.floor((32-Math.max(...rows.map(row=>row.length)))/2);
  const top=Math.floor((32-rows.length)/2);
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      if(row[x]==='.')continue;
      g.fillStyle=inks[row[x]];
      g.fillRect(left+x,top+y,1,1);
    }
  });
  g.fillStyle='#ffffdf';
  g.fillRect(6,3,2,6);g.fillRect(4,5,6,2);
  g.fillRect(26,23,1,3);g.fillRect(25,24,3,1);
  return canvas.toDataURL();
}

export function stampIcon(id){
  const key=Object.hasOwn(motifs,id)?id:'collection';
  if(!pins.has(key))pins.set(key,drawPin(motifs[key]));
  return '<img class="stamp-icon" width="32" height="32" alt="" draggable="false" src="'+pins.get(key)+'">';
}

function seal(stamp,badge){
  const {id,label,description,earned,now,target}=stamp;
  const worn=earned && badge===id;
  const tag=earned?'button':'div';
  const attributes=earned?'type="button" data-action="wear-badge" data-value="'+id+'" aria-pressed="'+worn
    +'" aria-label="'+label+'、'+description+'。'+(worn?'マップに表示中':'マップに飾る')+'"':'';
  const progress=!earned && target>1 ? '<em>'+now+' / '+target+'</em>' : '';
  return '<'+tag+' class="sea-seal" '+attributes+'>'
    +'<span class="stamp-print">'+stampIcon(id)+progress+'</span>'
    +'<strong>'+label+'</strong><small>'+description+'</small></'+tag+'>';
}

export function stampBookMarkup({stamps,daily,total,compact,next,badge}, canHelp=false){
  const worn=stamps.find(stamp=>stamp.earned && stamp.id===badge);
  const advice=worn?'タップで変更　今の飾り「'+worn.label+'」':total?'スタンプを押してマップに飾ろう':'目標を達成してスタンプを集めよう';
  const nextAction=next?.action && next.action!=='stamp-book'
    ? '<button type="button" class="btn primary" data-action="guide-next">'+next.label+' ›</button>'
    : '<button type="button" class="btn primary" data-action="close">館内に戻る</button>';
  return '<header class="album-head"><h2>海のスタンプ帳</h2><strong>'+total+' / '+stamps.length+'</strong>'
    +'<div class="album-day">今日の入館 <b>'+daily.count+' / '+daily.target+'人</b></div>'
    +'<button class="close" type="button" aria-label="スタンプ帳を閉じる" data-action="close">×</button></header>'
    +'<div class="album-spread">'+stamps.map(stamp=>seal(stamp,badge)).join('')+'</div>'
    +'<footer class="album-foot"><span role="status">'+advice+'</span>'
    +(canHelp?'<button type="button" class="btn" data-action="guide-counter">受付へ</button>':'')
    +'<button type="button" class="btn" data-action="toggle-guide">'+(compact?'案内を広げる':'案内をたたむ')+'</button>'
    +nextAction+'</footer>';
}
