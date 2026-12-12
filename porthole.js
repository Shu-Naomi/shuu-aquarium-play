// 72 x 112 ceramic reliefs. All contours and lead lines are on the texel grid.
export const wallDesigns = Object.freeze({
  reef:'鯨のステンドグラス', cove:'夕凪の障子', port:'真鍮の丸窓'
});
export function drawMural(g, style) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const bar=(y,c)=>box(0,y,72,1,c);
  const dot=(x,y,c)=>box(x,y,1,1,c);
  const oval=(x,y,rx,ry,c)=>{
    for(let i=-ry;i<=ry;i++){
      const k=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));
      box(x-k,y+i,2*k+1,1,c);
    }
  };
  const line=(x,y,u,v,c,w=1)=>{
    const n=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,w,c);
  };
  const gold='#c68d49', glint='#ffe4a1', ink='#132a43', copper='#79472f';
  const beams=(y)=>{
    box(0,y,72,7,ink);bar(y+1,glint);bar(y+2,gold);bar(y+4,copper);
    for(let x=2;x<72;x+=12)box(x,y+2,2,2,glint);
  };
  const wave=(x,y,w,c)=>{
    for(let i=0;i<=w;i++)dot(x+i,y-Math.round(Math.sin(Math.PI*i/w)*3),c);
  };
  box(0,0,72,112,ink);
  for(let i=0;i<6;i++){
    const x=12*i;
    box(x+1,81,10,26,style==='cove'?'#7d4440':'#30516a');
    box(x+1,82,1,23,style==='cove'?'#bd7351':'#548085');
    box(x+4,85,4,17,style==='cove'?'#542c31':'#1d3b52');
    box(x+4,85,4,1,gold);box(x+4,101,4,1,copper);
  }
  if(style==='reef'){
    const blues=['#157787','#2d96a6','#14618b','#26919c','#325489','#42afb2','#4664a0'];
    for(let y=7;y<76;y++)for(let x=4;x<68;x++){
      const a=x+Math.floor(y*.56),b=x-Math.floor(y*.56)+80;
      const lead=a%19===0||b%17===0;
      const tone=blues[(Math.floor(a/19)*5+Math.floor(b/17)*3)%7];
      dot(x,y,lead?'#173358':a%19===1?'#66c9c5':tone);
    }
    // Tracery around the fanlight, sun, spume, then the arched whale.
    for(let x=4;x<68;x++){
      const h=30-Math.floor(Math.sqrt(1-((x-36)/32)**2)*28);
      box(x,5,1,Math.max(0,h-5),ink);box(x,h+1,1,2,gold);dot(x,h+3,glint);
    }
    for(const [x,y] of [[18,29],[24,18],[43,13],[55,32],[49,24],[12,46]]){
      box(x-2,y,5,1,'#ffecae');box(x,y-2,1,5,'#fff6ca');
    }
    for(let x=5;x<67;x++){
      const y=62+Math.round(Math.sin((x-10)*.19)*4);
      box(x,y,1,76-y,ink);box(x,y+1,1,3,'#79ddd1');box(x,y+5,1,12,'#27587e');
    }
    for(const [x,y] of [[5,69],[25,69],[45,69],[15,74],[35,74]])wave(x,y,19,'#77bec6');
    const whale=[
      '.............................kk..kk','.............................kbkkbk',
      '..............kkk............kbbbk.','..............kbbk............kbk..',
      '.......kkkkkkkkbbkkkkk........kbk..','....kkkwwwwwwwbbbbbbbbkkk....kbbk..',
      '..kkwwwwwwwwwwwwbbbbbbbbbkkkkbbk...','.kwwwwwwwwwwwwwwwbbbbbbbbbbbbbk....',
      'kwwwwwwwwwwwwwwwwwbbbbbbbbbbbk.....','kwwwwkwwwwwwwwwwwwwwbbbbbbbkk......',
      'kbbbbbbbbbbbbbbbbbbbbbbbbkk........','kggggggggbbbbbbbbbbbbbbkk..........',
      '.kggggggggggggbbbbbbkkk............','..kkggggggggggkbkkkk...............',
      '....kkkkkkkkkkkbbk.................','...............kbk.................',
      '................kk.................'
    ];
    const palette={k:ink,w:'#bdebe0',b:'#508db5',g:'#fbe3a7'};
    whale.forEach((row,j)=>[...row].forEach((k,i)=>{
      if(palette[k])box(8+Math.floor(i*1.6),30+Math.floor(j*1.6),2,2,palette[k]);
    }));
    for(let i=0;i<4;i++){line(26,33,23-i,27-i,ink);dot(22-i,26-i,glint);}
  }else if(style==='cove'){
    const sky=['#724575','#98537b','#c16a78','#de807a','#fa9f77','#ffc379','#ffdb94','#ffe4a4'];
    for(let y=7;y<54;y++)bar(y,sky[Math.floor((y-7)/6)]);
    oval(45,36,12,12,'#fff0af');
    box(4,48,64,28,'#5a667f');
    for(let y=49;y<76;y+=2){
      const dx=(y*19)%6;
      box(39+dx,y,14-dx,1,y<61?'#efad79':'#d18572');
      box(7+(y*7)%40,y+1,11,1,'#789497');
    }
    for(let i=0;i<58;i++){
      const t=Math.abs(i-25);
      const h=35+Math.floor(t*.54+Math.sin(i*.39)*1.35);
      if(h<50)box(i+2,h,1,50-h,'#57436a');
      if(t<=8)box(i+2,h,1,1+(7-t%4)/2|0,'#f9c7a3');
    }
    for(let x=40;x<64;x+=9){line(x,21,x+2,23,ink);line(x+2,23,x+5,20,ink);}
    for(const i of [5,65])box(i,7,2,70,'#572c36');
    for(const y of [15,64])box(4,y,64,2,'#4a303d');
    for(const x of [17,53]){
      box(x,7,2,70,'#492d37');box(x+2,7,1,70,'#955446');
    }
    for(let i=0;i<18;i++){
      const x=7+(i*13)%26,y=8+Math.floor((29-x)/3)+(i*11)%12;
      oval(x,y,2,2,i%2?'#d9788c':'#ffb4a0');dot(x+1,y-1,'#ffe2b2');
    }
    line(3,27,23,10,'#502639',2);line(24,12,33,14,'#502639');
    box(5,71,62,5,'#8c5244');bar(71,'#d79056');
  }else{
    for(let j=0;j<7;j++){
      const y=7+j*10;
      box(3,y,66,9,['#945439','#ab6840','#99573b'][j%3]);
      box(3,y,66,1,'#cc8550');
      for(let k=0;k<7;k++)box(5+(k*7+j*11)%49,y+2+(k%6),6+k,1,k%2?'#915239':'#bd7946');
    }
    for(const [r,c] of [[30,ink],[28,glint],[27,gold],[25,copper],[22,glint],[21,ink],[19,'#29859e'],[17,'#34a3bc']])oval(36,41,r,r,c);
    for(let i=0;i<12;i++){
      const x=36+Math.round(25*Math.sin(i*Math.PI/6)),y=41+Math.round(25*Math.cos(i*Math.PI/6));
      oval(x,y,1,1,ink);dot(x,y-1,glint);
    }
    for(let i=0;i<3;i++){
      const x=39-i*6,y=34+i*7;
      oval(x,y,6,3,ink);oval(x,y,5,2,i===1?'#ffc15e':'#fff0bc');
      line(x-8,y-2,x-6,y,glint);line(x-8,y+2,x-6,y,glint);
      dot(x+3,y-1,ink);
    }
    line(20,38,32,26,'#b4ece2',2);line(23,41,34,30,'#93dce0');
    for(const [x,y] of [[50,38],[47,44],[42,49]])oval(x,y,1,1,'#bdf6f2');
  }
  for(const x of [0,68]){
    box(x,5,4,74,ink);box(x+1,6,2,70,gold);box(x+1,7,1,68,glint);
  }
  beams(0);beams(76);beams(105);
}
