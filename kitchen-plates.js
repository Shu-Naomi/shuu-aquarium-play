import { foodTile, foodPage, plateIndex } from './kitchen-food.js';
// 80 × 60 menu portraits. Keep the fourteen possible plates in a tiny atlas.
// All shapes are snapped to whole pixels, including toasted edges and glaze.
import { kitchenRequest } from './kitchen.js';
const atlas=new Map();
function paint(g,id,finish){
  const ink='#45202a',dark='#7d3124',toast='#bd5020',gold='#ffae32',butter='#ffdf6c',cream='#fff4cb',white='#ffffef';
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
  function egg(x,y,w,h,c){
    for(let n=-h;n<=h;n++){
      const a=Math.round(w*Math.sqrt(1-n*n/(h+.35)**2));
      box(x-a,y+n,a*2+1,1,c);
    }
  }
  function stack(x,y,w,h,...layers){
    for(const [dy,dx,dh,c] of layers)egg(x,y+dy,w+dx,h+dh,c);
  }
  function sprinkles(x,y,w,h,n,colors){
    for(let i=0;i<n;i++){
      const theta=i*2.4,r=Math.sqrt((i+1)/n);
      box(x+w*r*Math.cos(theta),y+h*r*Math.sin(theta),1+i%2,1,colors[i%colors.length]);
    }
  }
  function bun(y,w,h){
    stack(40,y,w,h,[2,1,1,ink],[1,0,1,dark],[0,0,0,toast],[-2,-1,-1,'#ed7921'],[-4,-3,-2,gold],[-6,-7,-4,'#ffca4e']);
    egg(30,y-8,6,2,butter);box(27,y-9,6,1,cream);
  }
  function greens(x,y,n){
    for(let i=0;i<n;i++){
      const xx=x+i*5,yy=y+Math.round(1.7*Math.cos(i*2.3));
      egg(xx,yy,5,3,'#22493a');egg(xx,yy-1,5,3,'#569424');egg(xx-1,yy-2,3,2,'#b6dd38');box(xx-2,yy-3,3,1,'#ecf88b');
    }
  }
  // Blue-rimmed porcelain with a reflected pool of warm light.
  stack(40,44,37,11,[3,1,1,'#192537'],[2,0,1,'#447696'],[0,0,0,'#b8e1da'],[-1,-1,0,white],[-1,-4,-2,'#308da1'],[-1,-6,-3,cream]);
  egg(41,44,27,6,'#ce9b75');
  switch(id){
    case 'hamburger':
      bun(40,24,8);
      if(finish==='トマト'){
        for(const x of [27,51])stack(x,35,15,4,[1,0,0,dark],[0,0,0,'#e72921'],[-1,-2,-1,'#ff6942'],[-2,-4,-2,'#ffad68']);
      }else greens(16,36,11);
      stack(40,30,26,6,[2,1,1,ink],[0,0,0,'#6e2920'],[-2,-1,-1,'#ae4626']);
      sprinkles(40,31,24,4,58,[ink,'#e57734',dark,'#ffb955']);
      for(let x=15;x<66;x++){
        const h=Math.round(5+Math.max(0,7-Math.abs(x-28)*.82,4-Math.abs(x-55)));
        box(x,22,1,h+1,'#ef7920');box(x,22,1,h,butter);
      }
      bun(17,25,10);
      sprinkles(40,14,21,7,22,[white,cream,butter]);
      break;
    case 'hotdog':
      bun(34,31,11);greens(13,31,12);bun(23,30,10);
      for(let i=0;i<55;i++){
        const x=i+12,y=29-Math.round(4*Math.sin(i/54*Math.PI));
        egg(x,y,6,7,dark);egg(x,y-1,5,5,'#da3620');egg(x,y-3,4,2,'#ff7c38');
      }
      for(let i=0;i<48;i++){
        const y=27-4*Math.sin(i/47*Math.PI)+4*Math.cos(i*.66);
        egg(16+i,y,2,2,finish==='ケチャップ'?'#9e1721':'#c46216');
        egg(16+i,y-1,2,2,finish==='ケチャップ'?'#fa281b':'#ffcf1f');
        box(16+i,y-2,1,1,finish==='ケチャップ'?'#ffa777':cream);
      }
      break;
    case 'paw-pancake':
      for(const y of [37,30,23]){
        stack(40,y,26,9,[2,1,1,dark],[1,0,1,'#e98831'],[0,0,0,butter],[-2,0,-1,toast],[-3,-2,-1,'#ed912c']);
      }
      for(const [x,h] of [[19,10],[52,13],[60,5]]){
        box(x,24,4,h,dark);box(x,24,3,h,finish==='はちみつ'?gold:'#c34e10');box(x,27,1,h-4,cream);
      }
      egg(40,20,20,6,finish==='はちみつ'?gold:'#bf4816');
      sprinkles(40,20,20,6,38,[butter,cream]);
      egg(40,23,7,3,white);
      for(let i=0;i<4;i++)egg(31+i*6,18-(i===1||i===2?2:0),2,2,white);
      break;
    case 'fries':
      for(let i=0;i<14;i++){
        const x=22+(i*17)%37,h=22+(i*7)%15;
        for(let j=0;j<h;j++){
          const left=x+(x-40)*j/75,y=40-j;
          box(left,y,6,1,toast);box(left+1,y,4,1,j===h-1?cream:j>h-4?gold:'#ffbd29');
          box(left+1,y,1,1,butter);
        }
      }
      sprinkles(40,23,20,10,42,finish.startsWith('のり')?['#264935','#49722e',cream]:[cream,white]);
      for(let j=0;j<20;j++){
        const a=23-Math.floor(j/4);box(40-a,29+j,a*2,1,ink);
        box(41-a,29+j,a*2-2,1,j<3?butter:'#b61f27');box(44-a,29+j,a*2-10,1,j<3?cream:'#fa4830');
      }
      egg(40,39,10,5,butter);egg(40,39,8,4,'#195070');egg(40,39,4,2,white);box(43,37,2,4,cream);
      break;
    case 'deep-blue-soda':
      egg(40,45,18,4,'#82c7cd');
      for(let y=0;y<34;y++){
        const a=17-Math.floor(y/8);
        box(40-a,12+y,2*a+1,1,'#156187');box(41-a,12+y,2*a-1,1,white);
        box(42-a,12+y,2*a-3,1,['#92ffff','#20def2','#0cb2f1','#0a81e2','#295ac9'][Math.floor(y/7)]);
        box(43-a,12+y,2,1,'#b5faff');
      }
      for(let i=0;i<25;i++)box(31+i%3,3+i,3,1,i%7<4?'#e84953':cream);
      egg(40,13,17,5,white);egg(40,13,15,4,'#58e4fa');
      for(const [x,y] of [[30,12],[42,10],[38,18],[47,16]]){
        box(x,y,7,6,'#7fccec');box(x,y,6,5,'#d1ffff');box(x+1,y,4,2,white);
      }
      if(finish==='レモン炭酸水'){
        egg(55,11,8,8,gold);egg(55,11,7,7,cream);egg(55,11,6,6,'#ffda28');
        for(let j=-6;j<7;j++){box(55,11+j,1,1,cream);box(55+j,11,1,1,cream);box(55+j*.65,11+j*.65,1,1,cream);}
      }
      box(32,22,2,17,white);sprinkles(41,30,9,10,19,[white,'#80faff']);
      break;
    case 'aquarium-curry':
      stack(40,36,35,14,[2,1,0,'#5791a3'],[0,0,0,white],[0,-3,-2,'#763124'],[-1,-4,-2,'#b74716']);
      egg(28,28,17,12,cream);sprinkles(28,28,16,11,65,[white,'#eace92',white]);
      sprinkles(27,20,6,3,15,['#62952e','#387742']);
      for(const [x,y,c] of [[46,28,toast],[39,36,'#743122'],[56,36,'#ff6c10'],[58,27,gold],[29,42,gold],[49,42,toast]]){
        egg(x,y,6,3,dark);box(x-4,y-4,9,6,c);box(x-4,y-4,8,2,'#ffad43');box(x-3,y-4,3,1,butter);
      }
      for(let i=0;i<6;i++)egg(13+i*2,34+i%3*2,3,2,finish==='らっきょう'?cream:i%2?'#db1028':'#ff5147');
      sprinkles(48,36,17,8,24,['#ffce69','#f18221']);
      break;
    case 'ramen':
      stack(40,32,31,17,[1,0,0,ink],[0,0,0,'#b22a22'],[-2,-2,-1,'#ed452b']);
      for(let x=18;x<=62;x+=5)box(x,39-Math.floor((x-40)**2/100),3,3,butter);
      stack(40,24,34,12,[1,0,1,ink],[0,0,0,white],[0,-3,-2,dark],[0,-5,-3,'#d86314']);
      for(let i=0;i<4;i++)for(let x=17;x<62;x++)box(x,20+i*3+Math.sin(x*.47+i)*2,1,2,i%2?butter:gold);
      if(finish==='焼きのり'){
        for(let i=0;i<2;i++){box(19+i*9,8-i*3,10,15,'#133738');box(20+i*9,9-i*3,2,12,'#346056');}
      }else sprinkles(27,18,12,5,60,['#14543d','#68b139','#b0e641']);
      egg(30,27,10,5,'#89372a');egg(30,26,9,4,'#e88a59');egg(30,26,6,3,toast);egg(30,26,3,1,'#ffba79');
      stack(52,21,9,7,[1,1,1,dark],[0,0,0,white],[1,-4,-3,'#ff7511'],[0,-5,-5,'#ffc52c']);box(51,19,3,1,cream);
  }
}
export function drawPlate(g,o,x,y,width=80){
  if(foodTile(g,'plated',plateIndex(o),x,y-1,width*.91,width*.75))return;
  const finish=kitchenRequest(o),key=o.recipeId+'|'+finish;
  if(!atlas.has(key)){
    const canvas=g.canvas?.ownerDocument?.createElement('canvas');
    if(!canvas)return;
    canvas.width=80;canvas.height=60;paint(canvas.getContext('2d'),o.recipeId,finish);
    atlas.set(key,canvas);
  }
  g.drawImage(atlas.get(key),Math.round(x-width/2),Math.round(y-width*.375),width,Math.round(width*.75));
}

const menuIcons=new Map();
export function menuIcon(id){
  if(!menuIcons.has(id)){
    const canvas=document.createElement('canvas');
    canvas.width=80;canvas.height=60;
    drawPlate(canvas.getContext('2d'),{recipeId:id,visitorId:1},40,30);
    const src=canvas.toDataURL('image/png');
    if(foodPage('specials'))menuIcons.set(id,src);
    return src;
  }
  return menuIcons.get(id);
}
