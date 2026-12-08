import { drawServiceVisitor } from './director-art.js';
import { availableRecipes, KITCHEN_RECIPES, kitchenProgress } from './kitchen.js';
import { drawKitchenIcon } from './kitchen-art.js';

// Rectangles and all pixels share the bitmap's logical coordinates. UI hit targets scale with the drawing.
export const KITCHEN_SIZE = Object.freeze({width:520, height:184});
export const KITCHEN_SPOTS = [
  ['pantry',3,4,103,174,'食材棚'], ['stove',110,27,88,69,'コンロ'], ['fryer',199,32,82,64,'フライヤー'],
  ['drink',282,8,70,88,'ドリンク機'], ['grill',110,98,135,82,'グリル'], ['prep',247,99,105,81,'盛り付け台'],
  ['stock',354,102,163,78,'できたての料理'], ['pass',354,5,163,94,'お渡し口']
].map(([id,x,y,w,h,label])=>Object.freeze({id,x,y,w,h,label}));
const spots = Object.fromEntries(KITCHEN_SPOTS.map(s=>[s.id,s]));
const P = {ink:'#202c38', darkest:'#1b2530', navy:'#34465a', blue:'#4b6371', metal:'#70868c', silver:'#9aaead',
  light:'#c5d0bf', white:'#f3efcf', gold:'#e0b269', brass:'#bc8651', copper:'#966444', oak:'#966342',
  wood:'#b78455', honey:'#d4a36b', darkWood:'#66483d', rust:'#69423d', deepTeal:'#30535c', teal:'#44767b',
  jade:'#759a88', cream:'#eee3b8', fire:'#f49748', coral:'#e17353', lime:'#b9d678', ice:'#a5e1db'};
const rect=(g,x,y,w,h,c)=>{if(w<=0||h<=0)return;g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function oval(g,x,y,rx,ry,c) {
  // Pixel scanlines instead of antialiased vectors keep the cookware bright at small scales.
  for(let row=-ry;row<=ry;row++) {
    const half=Math.max(1,Math.round(rx*Math.sqrt(Math.max(0,1-Math.pow(row/(ry+.4),2)))));
    rect(g,x-half,y+row,half*2+1,1,c);
  }
}
function bevel(g,x,y,w,h,fill,lit,shade) {
  rect(g,x,y,w,h,shade);rect(g,x,y,w-1,h-1,lit);rect(g,x+1,y+1,w-2,h-2,fill);
}
function corner(g,x,y,w,h,color) {
  for(const [cx,cy,sign,up] of [[x,y,1,1],[x+w-1,y,-1,1],[x,y+h-1,1,-1],[x+w-1,y+h-1,-1,-1]]) {
    rect(g,cx+(sign===-1?-5:0),cy,6,2,color);rect(g,cx,cy+(up===-1?-5:0),2,6,color);
  }
}
function letters(g,text,x,y,color=P.cream,size=9,align='center') {
  g.font=`bold ${size}px sans-serif`;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y);
}
function plaque(g,text,x,y,w) {
  bevel(g,x,y,w,12,P.deepTeal,P.gold,P.darkest);letters(g,text,x+w/2,y+6.4,P.white,9);
}
function sprite(g,id,x,y,phase='stock') {
  g.save();g.translate(Math.round(x)-16,Math.round(y)-12);drawKitchenIcon(g,id,phase);g.restore();
}
function timber(g,x,y,w,h) {
  rect(g,x,y,w,h,P.oak);rect(g,x,y,w,1,P.honey);
  for(let i=0;i<h;i+=5) {
    for(let j=0;j<w;j+=28) {
      const start=(j+i*3)%w, length=Math.min(5+(i+j)%15,w-start);
      rect(g,x+start,y+i+2,length,1,(i+j)%3?P.wood:P.honey);
    }
  }
}
function steel(g,x,y,w,h) {
  bevel(g,x,y,w,h,P.metal,P.light,P.ink);
  rect(g,x+3,y+2,w-6,2,P.silver);rect(g,x+4,y+h-4,w-8,1,P.blue);
  for(let i=0;i<w-8;i+=13)rect(g,x+5+i,y+4,Math.min(9,w-6-i),1,P.silver);
}
function gearFront(g,x,y,w,h,label) {
  steel(g,x,y,w,h);rect(g,x+1,y+5,w-2,h-6,P.blue);rect(g,x+2,y+6,w-4,1,P.silver);
  if(label)plaque(g,label,x+4,y+8,Math.min(w-22,57));
  const n=w>=80?3:2;
  for(let i=0;i<n;i++){const k=x+w-8-i*7;oval(g,k,y+9,2,2,P.navy);rect(g,k,y+7,1,2,P.light);}
  for(let j=0;j<Math.floor((w-12)/5);j++)rect(g,x+5+j*5,y+h-5,3,1,P.ink);
}
function tileWall(g) {
  rect(g,0,0,520,184,P.darkest);
  for(let y=0;y<107;y+=12)for(let x=-16+(y%24?16:0);x<520;x+=32) {
    const tone=['#507c7d','#588181','#628782','#4b797c'][Math.abs(x*3+y)%7%4];
    rect(g,x+1,y+1,31,11,tone);rect(g,x+2,y+2,28,1,'#759690');rect(g,x+2,y+11,29,1,'#44686b');
  }
  for(let y=112;y<184;y+=9)for(let x=-11+(y%2?10:0);x<520;x+=21){rect(g,x,y,20,8,P.blue);rect(g,x+1,y,18,1,P.metal);}
}
function pantryFrame(g) {
  rect(g,1,2,106,180,P.darkest);timber(g,3,4,101,175);rect(g,7,9,93,161,P.darkWood);
  rect(g,8,9,91,157,'#4f4540');rect(g,9,10,88,156,'#604d40');
  for(let x=10;x<98;x+=13){rect(g,x,12,1,150,'#735b45');rect(g,x+1,13,1,146,'#554337');}
  for(let row=0;row<4;row++) {
    const y=41+row*36;
    rect(g,6,y,95,7,P.darkWood);timber(g,6,y,95,4);rect(g,7,y+1,93,1,P.honey);
    rect(g,8,y+5,91,2,P.ink);
  }
  timber(g,3,4,4,165);timber(g,100,4,5,165);timber(g,1,3,105,5);
  timber(g,2,162,104,18);plaque(g,'食材棚',27,165,51);
  for(const x of [10,96]){rect(g,x,167,2,2,P.gold);rect(g,x,174,2,2,P.darkWood);}
}
function hood(g) {
  steel(g,136,0,30,15);steel(g,238,0,27,15);
  for(let y=2;y<14;y+=4){rect(g,137,y,28,1,P.blue);rect(g,239,y,25,1,P.blue);}
  for(let y=0;y<13;y++){const lip=Math.floor(y*.9);rect(g,119-lip,7+y,152+lip*2,1,y<3?P.silver:y<7?P.metal:P.blue);}
  rect(g,106,20,179,7,P.navy);rect(g,106,20,179,2,P.light);rect(g,108,25,175,2,P.ink);
  for(let x=122;x<277;x+=5)rect(g,x,23,3,2,P.metal);
  for(const x of [117,263]){rect(g,x,27,11,2,P.brass);rect(g,x+1,27,8,1,P.cream);}
  rect(g,182,29,2,9,P.ink);oval(g,183,39,3,3,P.metal);rect(g,189,28,2,7,P.copper);rect(g,187,35,5,4,P.silver);
}
function range(g) {
  steel(g,109,77,90,10);gearFront(g,109,83,90,17);plaque(g,'コンロ',111,86,44);
  steel(g,112,56,84,25);rect(g,117,59,75,17,P.ink);rect(g,121,62,66,11,P.navy);
  for(const x of [130,171]) {
    oval(g,x,68,15,5,P.metal);oval(g,x,68,11,4,P.darkest);oval(g,x,68,7,2,P.blue);
    for(const k of [-11,10]){rect(g,x+k,62,2,12,P.navy);rect(g,x+k,63,1,3,P.silver);}
    rect(g,x-16,68,32,2,P.navy);
  }
  // A blue enamel stockpot and copper lid rest on the back burner when no ticket is cooking.
  oval(g,151,64,20,4,P.darkest);rect(g,131,45,40,17,P.deepTeal);rect(g,133,45,36,17,'#598b8b');
  rect(g,136,47,4,12,'#92b9a7');rect(g,162,47,6,14,P.teal);oval(g,151,61,19,4,P.teal);
  rect(g,125,47,8,5,P.navy);rect(g,170,47,8,5,P.navy);rect(g,126,47,7,1,P.light);rect(g,171,47,6,1,P.light);
  oval(g,151,45,21,5,P.navy);oval(g,151,44,19,4,P.silver);oval(g,151,43,15,3,P.light);
  rect(g,148,39,8,4,P.navy);rect(g,149,39,6,1,P.cream);
}
function fryer(g) {
  steel(g,199,55,81,40);gearFront(g,200,79,80,21);plaque(g,'フライヤー',202,85,61);
  for(const x of [204,241]){
    bevel(g,x,56,33,22,P.darkest,P.light,P.blue);bevel(g,x+2,58,29,17,'#a87b39',P.navy,P.gold);
    for(let j=0;j<21;j+=5)rect(g,x+5+j,59,1,13,P.honey);
    for(let j=0;j<10;j+=4)rect(g,x+4,61+j,24,1,P.brass);
    rect(g,x+12,45,2,15,P.light);rect(g,x+16,45,2,15,P.silver);bevel(g,x+11,34,8,15,P.rust,P.wood,P.ink);
  }
  steel(g,200,48,80,6);rect(g,203,49,11,3,'#495958');rect(g,206,50,3,1,P.lime);rect(g,217,49,2,2,P.coral);
}
function dispenser(g) {
  rect(g,285,85,65,11,P.ink);bevel(g,289,13,58,76,P.deepTeal,P.silver,P.darkest);
  bevel(g,291,15,54,23,P.teal,P.light,P.navy);rect(g,295,19,31,15,'#65aba8');rect(g,297,21,25,2,'#a8d3b7');
  for(let i=0;i<6;i++)rect(g,297+i*4,30-Math.round(Math.sin(i)*2),4,2,'#447d95');
  oval(g,334,25,6,7,P.brass);oval(g,334,24,4,5,P.cream);rect(g,333,22,2,4,P.blue);
  bevel(g,293,40,50,35,P.navy,P.ink,P.metal);rect(g,294,42,2,31,P.blue);
  for(const x of [305,328]) {
    rect(g,x-4,40,8,6,P.silver);rect(g,x-2,46,4,6,P.darkest);rect(g,x+3,45,2,10,P.metal);
    rect(g,x+3,52,5,3,P.light);
  }
  steel(g,287,77,61,7);for(let x=292;x<344;x+=4)rect(g,x,79,2,2,P.navy);
  plaque(g,'ドリンク機',287,86,61);
}
function grill(g) {
  const x=110,y=100;steel(g,x,y,135,42);bevel(g,x+4,y+3,127,36,P.navy,P.ink,P.silver);
  for(let i=0;i<121;i+=5){rect(g,x+7+i,y+5,2,31,'#48535a');rect(g,x+7+i,y+6,1,29,'#657077');}
  rect(g,x+4,y+36,127,2,P.ink);rect(g,x+5,y+38,125,1,P.blue);
  gearFront(g,x,141,135,38,'グリル');
  for(let i=0;i<3;i++) {const k=190+i*16;oval(g,k,158,5,5,P.ink);oval(g,k,157,4,4,P.metal);rect(g,k,154,2,4,P.white);}
  rect(g,118,168,53,2,P.darkest);rect(g,119,168,50,1,P.silver);
}
function prep(g) {
  timber(g,247,100,106,77);bevel(g,248,99,104,39,P.light,P.white,P.darkWood);
  timber(g,251,102,98,32);bevel(g,254,103,88,26,'#cca673','#e4c397',P.oak);
  for(const [x,y,w] of [[262,110,16],[286,106,20],[312,119,13],[264,122,13],[296,124,12]])rect(g,x,y,w,1,'#b78a60');
  rect(g,343,108,4,17,P.navy);rect(g,342,102,5,9,P.silver);rect(g,341,102,2,10,P.white);
  timber(g,248,136,103,41);rect(g,248,138,102,2,P.darkWood);plaque(g,'盛り付け台',252,142,61);
  bevel(g,252,158,96,16,P.oak,P.honey,P.darkWood);rect(g,286,161,27,3,P.darkWood);rect(g,288,161,22,1,P.brass);
  for(let x=320;x<347;x+=8){rect(g,x,141,5,13,P.cream);rect(g,x,143,5,2,P.coral);}
}
function passWindow(g) {
  rect(g,354,4,164,99,P.ink);timber(g,356,6,160,87);bevel(g,361,11,149,69,P.darkest,P.honey,P.brass);
  rect(g,364,13,143,63,'#537d83');rect(g,365,14,141,2,'#7eaaa3');
  // Dining room beyond the hatch: stained glass water, warm booth seats and hanging lanterns.
  for(let i=0;i<4;i++){
    const x=370+i*34;bevel(g,x,18,29,26,'#679d9b','#aac3a7',P.deepTeal);
    rect(g,x+2,21,25,3,'#81b6ab');rect(g,x+4,26+i%2*2,14,1,'#a0c9b7');rect(g,x+18,33-i,7,2,'#609496');
    rect(g,x+4,38,2,4,P.teal);rect(g,x+7,36,2,6,P.teal);rect(g,x+8,39,4,3,P.teal);
  }
  rect(g,364,47,143,4,'#ac845e');rect(g,364,51,143,21,'#58797a');
  for(const x of [379,466]) {rect(g,x,57,29,10,'#a5745c');rect(g,x+1,56,27,2,'#d2a579');rect(g,x-3,65,36,3,'#d3bc91');rect(g,x+11,68,4,7,P.darkWood);}
  for(const x of [382,488]){rect(g,x,13,1,5,P.navy);oval(g,x,19,6,3,P.brass);rect(g,x-6,19,13,2,P.cream);}
  timber(g,354,75,163,12);rect(g,355,75,161,2,P.cream);rect(g,355,85,161,3,P.darkWood);
  timber(g,358,89,155,11);plaque(g,'お渡し口',400,88,70);
  // Glass cloche with brass handle at the hatch.
  oval(g,487,77,13,4,P.darkWood);oval(g,487,75,12,3,P.gold);
  for(let i=0;i<8;i++){const w=Math.min(21,4+i*3);rect(g,487-Math.floor(w/2),66+i,w,1,i<4?P.cream:P.brass);}
  rect(g,485,64,5,3,P.gold);rect(g,479,70,3,2,P.white);
}
function heatedShelf(g) {
  timber(g,354,104,162,75);rect(g,357,106,156,45,P.ink);bevel(g,359,107,152,41,'#6b594c',P.gold,P.darkWood);
  for(let x=361;x<509;x+=8){rect(g,x,113,1,25,'#785f4c');}
  rect(g,360,109,149,2,P.cream);rect(g,360,112,149,2,P.brass);rect(g,360,139,149,7,P.silver);
  for(const x of [370,406,442,478]){oval(g,x+9,138,11,3,P.blue);oval(g,x+9,137,10,2,P.light);}
  rect(g,356,147,158,4,P.honey);timber(g,356,151,158,26);plaque(g,'できたて',359,156,58);
  for(const x of [424,455,485]){bevel(g,x,155,25,16,P.oak,P.honey,P.darkWood);rect(g,x+8,158,9,2,P.ink);rect(g,x+9,158,7,1,P.gold);}
}

function aquariumGlass(g) {
  // Behind the pickup window, blue water recedes into indigo above a planted reef.
  for(let pane=0;pane<4;pane++){
    const x=372+pane*34;
    for(const [dy,h,c] of [[0,4,'#8fc7bb'],[4,6,'#70aeb0'],[10,5,'#659da6'],[15,7,'#51858e']]) rect(g,x,20+dy,25,h,c);
    rect(g,x+1,21,17,1,'#b4d9c7');rect(g,x+14,25,9,1,'#8ebeb7');rect(g,x+2,27,9,1,'#87b7b2');
    for(let j=0;j<3;j++) {const px=x+3+j*7,yy=36+(pane+j)%3;
      rect(g,px,yy,2,41-yy,'#466f79');rect(g,px-1,yy+2,2,2,'#578779');rect(g,px+2,yy+1,2,2,'#5b9682');}
    rect(g,x+21,33,2,1,'#c4d6be');rect(g,x+20,29,1,1,'#d4dfc4');
    const fishX=x+7+(pane*5)%12,fishY=29+pane%3;
    oval(g,fishX,fishY,4,2,'#446d80');rect(g,fishX+3,fishY,4,1,'#477381');rect(g,fishX+6,fishY-2,1,4,'#568893');
    rect(g,fishX-2,fishY-1,4,1,pane%2?'#9ab9a0':'#a3b5a0');rect(g,fishX-2,fishY,1,1,P.navy);
  }
  for(const x of [379,466]) {
    rect(g,x+2,58,25,1,'#bb8d68');rect(g,x+3,62,23,1,'#915e4a');
    for(let k=6;k<29;k+=9)rect(g,x+k,58,1,6,'#a16e54');
    rect(g,x+1,67,29,1,'#a68e71');rect(g,x+4,70,2,4,'#526668');
    rect(g,x+16,62,4,3,'#aeccba');rect(g,x+17,60,1,3,'#9ca595');
  }
}
function workshopDetails(g) {
  aquariumGlass(g);
  // Copper ticket rail on the pass, worn brass corner plates and a dish cloth on its lip.
  rect(g,367,47,32,2,P.darkWood);rect(g,368,47,30,1,P.gold);
  for(let i=0;i<3;i++){const x=370+i*9;rect(g,x,49,6,8+i%2,P.cream);rect(g,x+1,51,4,1,P.metal);rect(g,x+1,53,3,1,P.brass);}
  for(const x of [357,508]) {rect(g,x,7,6,2,P.gold);rect(g,x,7,2,6,P.brass);rect(g,x+1,8,1,1,P.light);}
  for(let i=0;i<6;i++){const x=369+i*3;rect(g,x,76,3,9+(i%2),i%2?'#a4b6a6':'#ccceaf');rect(g,x,81,3,2,i%2?'#528083':'#658f88');}
  // Warm lamps put a pool of light over each plate on the shelf.
  for(const x of [380,418,456,494]) {
    rect(g,x-3,109,7,2,P.navy);rect(g,x-4,111,9,2,P.brass);rect(g,x-4,113,9,1,P.cream);
    for(let j=0;j<4;j++){const yy=117+j*4;rect(g,x-3-j*2,yy,1,1,'#9f8059');rect(g,x+4+j*2,yy+1,1,1,'#9b7954');}
  }
  bevel(g,422,156,21,9,P.navy,P.metal,P.darkWood);rect(g,425,159,9,2,P.coral);rect(g,437,158,3,3,P.lime);
  for(const wallX of [108,350]){rect(g,wallX,29,2,62,'#39555c');rect(g,wallX,35,1,37,'#9aa99a');rect(g,wallX-1,52,4,3,P.metal);}
  for(let i=0;i<9;i++){const x=113+i*18;
    rect(g,x,17,13,1,'#7e9698');rect(g,x+2,18,7,1,'#697f84');
    if(i%2===0)rect(g,x+3,9,4,1,'#a5b6ad');}
  // Pot fittings, lid rings and tiny specular edges delineate curved enamel.
  rect(g,136,47,21,1,'#95b4a5');rect(g,136,50,2,6,'#c1cbbc');rect(g,140,54,2,3,'#85a99b');
  rect(g,159,49,2,9,'#4c8584');rect(g,163,50,3,8,'#427274');rect(g,139,61,20,1,'#5f9083');
  for(const x of [134,167]){rect(g,x,48,2,2,P.silver);rect(g,x,48,1,1,P.white);}
  rect(g,138,44,10,1,P.white);rect(g,153,41,6,1,P.silver);rect(g,143,46,14,1,P.metal);
  // Slotted skimmer and stirrer hang under the hood beside the pot.
  rect(g,115,30,1,16,P.ink);rect(g,114,30,1,14,P.brass);oval(g,115,49,4,4,P.silver);
  for(let i=0;i<3;i++)rect(g,113+i*2,48+i%2,1,2,P.blue);
  for(const x of [216,253]){rect(g,x,35,3,11,'#755045');rect(g,x,36,1,5,'#c28f64');rect(g,x+1,43,2,1,P.darkWood);}
  bevel(g,274,52,5,4,P.navy,P.light,P.blue);rect(g,276,53,1,2,P.fire);
  // Engraved wave and dolphin mark on the drink carafe, with a polished pull lever below.
  for(const [x,y,w] of [[303,23,7],[300,24,12],[298,25,13],[301,26,9],[306,27,3],[312,23,6],[316,21,3]])rect(g,x,y,w,1,'#376b7d');
  rect(g,303,24,1,1,P.white);rect(g,327,42,5,2,P.cream);rect(g,309,51,2,4,'#c2b090');
  for(const x of [292,340]){rect(g,x,42,2,30,'#789a9a');rect(g,x,45,1,9,'#b3c1b1');}
  // Raised griddle bars cast short shadows onto the iron; the trough catches drippings.
  for(let i=0;i<17;i++) {const x=117+i*7,y=109+(i*17)%21;
    rect(g,x,y,2,1,'#8b7866');if(i%3===0)rect(g,x-1,y+1,1,1,'#655e56');}
  rect(g,116,137,120,1,'#887765');for(const x of [120,199,232])rect(g,x,136,5,1,'#9a886e');
  bevel(g,119,168,46,4,'#38474a',P.silver,P.navy);rect(g,125,169,24,1,P.ink);
  for(let i=0;i<4;i++){rect(g,191+i*3,167,1,3,P.silver);rect(g,207+i*3,167,1,3,P.silver);}
  // Joinery and handles ground the wooden workstations in the same fitted counter.
  for(const x of [249,348,355,513]){rect(g,x,151,1,23,P.honey);rect(g,x+1,151,1,23,'#77503d');}
  for(const x of [278,321,367,465]) {rect(g,x,173,12,1,'#a6764e');rect(g,x+4,174,13,1,'#926849');}
}

function paintRoom(g) {
  tileWall(g);pantryFrame(g);hood(g);range(g);fryer(g);dispenser(g);grill(g);prep(g);passWindow(g);heatedShelf(g);workshopDetails(g);
  rect(g,0,181,520,3,P.darkest);
}

function tin(g,x,y,style) {
  const tint=[P.teal,P.copper,P.blue][style%3];
  oval(g,x,y+3,7,2,P.ink);rect(g,x-7,y-8,14,12,tint);rect(g,x-5,y-7,2,10,P.silver);
  rect(g,x-5,y-3,10,4,P.cream);rect(g,x-2,y-2,5,2,tint);oval(g,x,y-8,7,2,P.light);rect(g,x-5,y-9,9,1,P.metal);
}
function rawIngredient(g,id,x,y) {
  // Each ingredient keeps its own wrapping or container on the shelf.
  if(id==='deep-blue-soda') {
    rect(g,x-6,y-7,13,16,P.navy);rect(g,x-5,y-6,11,14,'#548cad');
    rect(g,x-3,y-12,7,6,P.silver);rect(g,x-3,y-13,7,3,P.gold);rect(g,x-3,y-4,2,7,P.ice);
    bevel(g,x-4,y,10,5,P.cream,P.white,P.teal);rect(g,x-1,y+1,4,2,'#5ba1bd');
    oval(g,x+10,y+7,5,2,P.blue);rect(g,x+7,y,7,6,P.ice);rect(g,x+8,y+1,2,4,P.white);
  } else if(id==='fries') {
    bevel(g,x-15,y+1,31,10,P.brass,P.honey,P.darkWood);
    for(let i=0;i<7;i++){const xx=x-12+i*4,yy=y-7+(i*7)%5;
      oval(g,xx,yy+5,4,5,'#a97848');oval(g,xx-1,yy+4,3,4,'#d1a262');rect(g,xx-1,yy+2,2,2,'#e5bf79');rect(g,xx+1,yy+5,1,1,P.oak);}
    for(let i=0;i<4;i++){const xx=x+1+i*3,yy=y-9+i%2;rect(g,xx,yy,3,12,P.gold);rect(g,xx,yy,2,10,P.cream);}
    rect(g,x-15,y+6,31,4,P.wood);rect(g,x-13,y+7,26,1,P.honey);rect(g,x-15,y+4,31,1,P.gold);
  } else if(id==='ramen') {
    bevel(g,x-16,y+3,33,7,P.brass,P.gold,P.darkWood);
    for(let i=0;i<9;i++){const xx=x-13+i*3,yy=y-4+(i%3)*2;
      rect(g,xx,yy,7,2,P.brass);rect(g,xx,yy+1,2,6,P.gold);rect(g,xx+1,yy+5,5,1,P.cream);rect(g,xx+5,yy,2,5,P.gold);rect(g,xx+1,yy-1,4,1,P.cream);}
    rect(g,x-16,y+8,33,2,P.oak);rect(g,x-9,y+7,2,2,P.darkWood);rect(g,x+10,y+7,2,2,P.darkWood);
  } else if(id==='hotdog') {
    oval(g,x,y+7,16,3,P.metal);oval(g,x,y+5,15,3,P.light);
    for(let i=0;i<3;i++) {const yy=y-4+i*4;oval(g,x-2+i,yy,11,3,'#965548');rect(g,x-10+i,yy-2,13,1,'#d98665');
      rect(g,x+8+i,yy-2,3,2,P.rust);rect(g,x-13+i,yy+1,2,2,P.brass);}
  } else if(id==='paw-pancake') {
    rect(g,x+5,y-9,2,15,P.ink);rect(g,x+7,y-10,2,13,P.light);rect(g,x+7,y-12,4,4,P.oak);
    oval(g,x,y,15,5,P.silver);oval(g,x,y-1,13,3,P.cream);
    for(let i=0;i<8;i++){const w=28-i*2;rect(g,x-Math.floor(w/2),y+i,w,1,i%4?P.teal:P.metal);}
    rect(g,x-7,y+7,15,2,P.deepTeal);rect(g,x-9,y+2,5,3,'#8bb1a4');
  } else if(id==='hamburger') {
    bevel(g,x-16,y-2,34,12,P.silver,P.light,P.metal);rect(g,x-13,y-1,28,9,P.cream);
    for(let i=0;i<2;i++){const xx=x-6+i*11,yy=y-i*3;oval(g,xx,yy+1,7,5,'#9b5b50');oval(g,xx,yy-1,7,4,'#c87f6b');
      for(let j=0;j<3;j++){rect(g,xx-4+j*3,yy-2+j%2,2,1,j%2?'#aa6859':'#e1a28a');}}
  } else {sprite(g,id,x,y,'waiting');}
}
function ingredientRack(g,item,selected,order,hits) {
  const pantry=availableRecipes(item);
  const labels={'aquarium-curry':'カレー鍋',hamburger:'パティ',fries:'ポテト','deep-blue-soda':'シロップ',hotdog:'ソーセージ',ramen:'生麺','paw-pancake':'生地'};
  for(let i=0;i<8;i++) {
    const x=8+(i%2)*45, y=9+Math.floor(i/2)*36, recipe=pantry[i];
    if(!recipe){
      // Supplies that are not yet on the menu are ordinary shelf dressing, with no input target.
      if(i%3===0){for(let j=0;j<3;j++){oval(g,x+20,y+24-j*3,14,3,P.navy);oval(g,x+20,y+23-j*3,13,2,P.light);}}
      else {tin(g,x+13,y+21,i);tin(g,x+29,y+23,i+1);}
      continue;
    }
    const chosen=recipe.id===selected;
    oval(g,x+22,y+25,17,3,P.darkest);
    rawIngredient(g,recipe.id,x+23,y+13);
    bevel(g,x+1,y+23,43,8,'#b18658',P.honey,P.darkWood);
    rect(g,x+5,y+24,35,6,chosen?P.gold:'#cbb288');letters(g,labels[recipe.id],x+22,y+27.5,P.darkest,8);
    if(chosen)corner(g,x+1,y,44,32,P.gold);
    hits.push({action:'ingredient',value:recipe.id,order:order?.id??'',x,y,w:45,h:34,label:recipe.ingredient+'を取る'});
  }
}
function wisp(g,x,y,t,smoke=false) {
  // The plume repeats from the food, travelling upwards through four actual animation cels.
  const col=smoke?'#797278':'#d6e1d4';
  for(let i=0;i<3;i++) {
    const k=(t+i*4)%13, dx=Math.round(Math.sin((k+i)*.76)*2);
    rect(g,x+i*5-5+dx,y-k,2,2,col);if(k>4)rect(g,x+i*5-4+dx,y-k-1,2,1,smoke?'#a49a93':'#f3ebcf');
  }
}
function bubbles(g,x,y,w,t,liquid) {
  const colors = liquid==='oil'?['#edbc61','#fff1aa']:['#b7e5cf','#ecf3d5'];
  for(let i=0;i<6;i++){
    const k=(t+i*3)%8, px=x+(i*11)%w,py=y-((i*7)%6)-Math.floor(k/3);
    if(k<3)rect(g,px,py,1,1,colors[1]);
    else if(k<6){rect(g,px,py,3,1,colors[0]);rect(g,px+1,py-1,1,1,colors[1]);}
    else {rect(g,px,py,1,1,colors[0]);rect(g,px+3,py-1,1,1,colors[1]);}
  }
}
function protein(g,x,y,id,ratio,burnt,turned) {
  const colors=id==='paw-pancake'?['#e9d5a1','#eab979','#d49858','#a9653c']:
    ['#d48b78','#c16c56','#ad603d','#8d4b35'];
  const cooked=colors[Math.min(3,Math.floor(ratio*4))];
  const rx=id==='hotdog'?13:10,ry=id==='hotdog'?3:6;
  oval(g,x+1,y+2,rx+1,ry,P.darkest);oval(g,x,y,rx,ry,burnt?'#332c30':P.rust);
  oval(g,x,y-1,rx-1,ry-1,burnt?'#4a3935':cooked);
  for(let i=-1;i<=1;i++){
    const px=x+i*4;rect(g,px-1,y-2,2,2,burnt?P.darkest:ratio<.4?'#e99c83':'#8b533d');
    rect(g,px,y,2,1,burnt?P.darkest:ratio<.6?'#e7a07b':'#734330');
  }
  if(turned && !burnt)rect(g,x-rx+3,y+1,7,1,P.gold);
}
function simmer(g,x,y,recipe,ratio,burnt,t) {
  oval(g,x,y+4,15,3,P.ink);rect(g,x-13,y-6,27,10,P.teal);oval(g,x,y+3,13,3,P.teal);
  rect(g,x-10,y-4,3,6,'#90ac9a');rect(g,x+8,y-4,3,6,P.deepTeal);
  rect(g,x-17,y-6,5,3,P.navy);rect(g,x+13,y-6,5,3,P.navy);
  oval(g,x,y-7,15,4,P.navy);oval(g,x,y-8,14,4,P.light);
  const noodles=recipe.id==='ramen';oval(g,x,y-8,12,3,burnt?P.darkWood:noodles?'#c1a05e':ratio<.5?'#b16e3f':'#914b30');
  for(let i=0;i<3;i++){rect(g,x-8+i*6,y-8+i%2,noodles?7:3,1,noodles?P.cream:'#eda64e');}
  bubbles(g,x-10,y-7,20,t,'soup');wisp(g,x,y-10,t,burnt);
}
function cookPortion(g,station,x,y,order,p,t) {
  const ratio=Math.max(0,Math.min(1,p.progress)), burnt=p.phase==='burnt';
  if(station==='grill') {
    protein(g,x,y,order.recipeId,ratio,burnt,order.kitchen?.turnedAt!==undefined);
    if(ratio>.2 || burnt)wisp(g,x,y-5,t,burnt);
    if(!burnt && t%5<2){rect(g,x-12,y+2,2,1,P.gold);rect(g,x+11,y,1,2,P.fire);}
  } else if(station==='fryer') {
    const c=burnt?P.darkWood:ratio<.45?'#dfc781':ratio<.8?P.gold:'#efa94d';
    for(let i=0;i<5;i++){rect(g,x-10+i*4,y-4+i%2,3,8-i%3,P.brass);rect(g,x-10+i*4,y-4+i%2,2,7-i%3,c);}
    bubbles(g,x-12,y+2,21,t,'oil');wisp(g,x,y-3,t,burnt);
  } else if(station==='stove') {
    simmer(g,x,y,KITCHEN_RECIPES[order.recipeId],ratio,burnt,t);
  } else {
    rect(g,x-5,y-2,10,12,P.silver);rect(g,x-4,y-1,8,10,'#9cb9c1');
    const fill=Math.max(1,Math.round(9*ratio));rect(g,x-4,y+9-fill,8,fill,'#51aabd');
    rect(g,x-5,y-3,10,2,P.cream);rect(g,x-4,y-1,1,8,P.white);
    if(!burnt && ratio<1)rect(g,x,y-15,2,12,t%3?'#53bac9':P.ice);
    if(burnt){rect(g,x+4,y,2,11,P.ice);oval(g,x+4,y+10,8,2,'#58a4ad');}
    else if(fill>3)bubbles(g,x-3,y+8-fill,6,t,'drink');
  }
}
function stationWork(g,station,layout,t,hits) {
  const region=spots[station], active=layout.orders.filter(o=>o.kitchen?.phase==='heat' && KITCHEN_RECIPES[o.recipeId]?.station===station);
  const selected=layout.selectedOrder, ingredient=KITCHEN_RECIPES[layout.selectedIngredient];
  hits.push({action:'station',value:station,order:selected?.id??'',label:region.label+'を使う',x:region.x,y:region.y,w:region.w,h:region.h});
  if(ingredient?.station===station && selected && !selected.kitchen) corner(g,region.x+1,region.y+1,region.w-2,region.h-2,P.gold);
  const points={grill:[[129,123],[161,123],[193,123],[225,123]],stove:[[144,62],[177,69]],fryer:[[220,68],[258,68]],drink:[[305,67],[328,67]]}[station];
  // A lone steak uses the middle of the griddle, with separate physical space for every additional dish.
  active.forEach((o,i)=>{
    const p=layout.phaseFor(o), anchor=(station==='grill'&&active.length===1)?[174,124]:points[i];
    if(!anchor)return;
    const [x,y]=anchor;
    cookPortion(g,station,x,y,o,p,t+o.visitorId);
    const badge=p.phase==='burnt'?'×':p.phase==='turn'?'↺':p.phase==='ready'?'✓':'';
    const tagColor=p.phase==='burnt'?P.coral:badge?P.lime:P.gold;
    if(badge){bevel(g,x+5,y-17,13,11,P.navy,tagColor,P.ink);letters(g,badge,x+11,y-11.2,tagColor,10);}
    rect(g,x-11,y+8,23,3,P.darkest);rect(g,x-10,y+9,Math.max(1,Math.round(21*p.progress)),1,tagColor);
    if(o.id===selected?.id)corner(g,x-13,y-11,27,23,P.cream);
    // While carrying an ingredient, even tapping a pan that already holds food targets the
    // appliance. The cooking engine decides whether there is another free burner.
    if(ingredient && selected && !selected.kitchen)return;
    const half=active.length===1?19:station==='drink'?11:15;
    hits.push({action:'work',order:o.id,value:station,label:o.name+'・'+p.label,x:x-half,y:y-17,w:half*2,h:32});
  });
}
function garnishIcon(g,text,x,y) {
  if(/バンズ|ロールパン/.test(text)){
    oval(g,x,y+1,10,5,P.oak);oval(g,x,y-1,10,4,P.gold);rect(g,x-6,y-3,5,1,P.cream);rect(g,x+2,y-2,3,1,P.cream);
  } else if(/レタス|福神漬け|青ネギ|らっきょう|トマト|のり/.test(text)){
    oval(g,x,y+3,12,4,P.silver);oval(g,x,y+2,11,3,P.white);
    const green=/レタス|青ネギ/.test(text),pickle=/福神漬け|トマト/.test(text),nori=/のり/.test(text);
    for(let i=0;i<5;i++){const xx=x-7+i*3,yy=y-(i*3)%5;
      oval(g,xx,yy,3,2,green?'#5c8c54':pickle?'#bb5943':nori?P.deepTeal:'#d6c592');rect(g,xx-1,yy-1,2,1,green?'#b2c976':pickle?'#ec966b':P.light);}
  } else if(/氷|塩|粉糖/.test(text)){
    if(text==='氷'){for(let i=0;i<3;i++){const xx=x-9+i*6,yy=y-(i%2)*3;bevel(g,xx,yy,7,7,P.ice,P.white,P.blue);}}
    else {rect(g,x-5,y-4,11,11,P.silver);rect(g,x-3,y-3,7,9,P.white);bevel(g,x-6,y-8,13,5,P.metal,P.light,P.navy);for(let i=0;i<3;i++)rect(g,x-3+i*3,y-6,1,1,P.ink);}
  } else if(/ごはん|皿|器/.test(text)){
    oval(g,x,y+3,12,4,P.blue);oval(g,x,y+1,12,4,P.light);oval(g,x,y,9,2,P.white);
    if(/ごはん/.test(text)) {oval(g,x-1,y-2,7,3,P.cream);rect(g,x-4,y-3,3,1,P.white);}
  } else {
    const color=/マスタード|メープル|はちみつ/.test(text)?P.gold:/スープ|ソース|ケチャップ/.test(text)?'#b95839':'#64bcca';
    rect(g,x-5,y-4,11,12,P.darkWood);rect(g,x-4,y-5,9,12,color);rect(g,x-2,y-9,5,5,color);rect(g,x-3,y-10,7,3,P.cream);
    rect(g,x-2,y,6,4,P.cream);rect(g,x-3,y-3,1,3,P.white);
  }
}
function prepCounter(g,layout,hits) {
  const finishing=layout.orders.filter(o=>o.kitchen?.phase==='finish');
  const o=finishing.find(o=>layout.selectedOrder?.id===o.id)??finishing[0];
  if(!o){
    oval(g,293,119,17,5,P.oak);oval(g,293,118,16,5,P.light);oval(g,293,117,12,3,P.white);
    for(const [x,c] of [[257,'#a74e30'],[265,P.gold]]){rect(g,x,106,4,5,c);rect(g,x+1,103,2,4,P.cream);}
    return;
  }
  const p=layout.phaseFor(o);
  const left=251;
  sprite(g,o.recipeId,298,113,o.kitchen.finishStep?'stock':'ready');
  // The garnish bowls are actual choices from this ticket; no inventory is implied by shelf decoration.
  p.choices.forEach((choice,i)=>{
    const x=left+i*49,y=124;
    timber(g,x,y,47,37);oval(g,x+24,y+17,18,6,P.darkWood);oval(g,x+23,y+14,17,6,P.blue);
    oval(g,x+23,y+12,17,6,P.light);oval(g,x+23,y+12,13,4,'#92a6a0');
    garnishIcon(g,choice,x+23,y+11);
    bevel(g,x+1,y+23,45,12,P.deepTeal,P.brass,P.darkWood);letters(g,choice.replace('する','').replace('を振る',''),x+23,y+29,P.white,choice.length>7?7:8);
    hits.push({action:'plate',value:choice,order:o.id,x,y,w:47,h:38,label:choice+'・'+o.name});
  });
  if(o.id===layout.selectedOrder?.id)corner(g,248,101,103,63,P.gold);
}
function passAndStock(g,layout,t,hits) {
  const waiting=layout.selectedOrder;
  const effect=layout.effect;
  const delivering=effect?.type==='serve' && effect.success!==false && layout.now-effect.startedAt<750;
  const visitor=(delivering && effect.visitor) || layout.state?.visitors?.find(v=>v.id===waiting?.visitorId) || waiting?.visitor;
  if(visitor){
    g.save();g.beginPath();g.rect(364,14,143,61);g.clip();
    drawServiceVisitor(g,442,101,visitor,{mood:delivering?'happy':'normal',pose:delivering?'receive':'wait',phase:t%20/20,scale:2,face:'left'});g.restore();
  }
  const stock=layout.orders.filter(o=>o.kitchen?.phase==='stock');
  const chosen=stock.find(o=>o.id===layout.selectedDishId);
  if(chosen) {corner(g,358,9,155,79,P.gold);rect(g,405,70,17,4,P.cream);letters(g,'→',414,71,P.navy,8);}
  const pass=spots.pass;
  hits.push({action:'serve',value:chosen?.id??'',order:waiting?.id??'',x:pass.x,y:pass.y,w:pass.w,h:pass.h,label:'お渡し口で料理を提供'});
  stock.forEach((o,i)=>{
    const x=360+i*37;
    sprite(g,o.recipeId,x+18,129);rect(g,x+5,143,27,9,P.cream);letters(g,'#'+o.visitorId,x+18,147.5,P.navy,8);
    if(o.id===chosen?.id)corner(g,x,107,36,46,P.gold);
    hits.push({action:'stock',value:o.id,order:o.id,x,y:106,w:37,h:48,label:o.name+'・伝票'+o.visitorId+'を提供台から取る'});
  });
}
function cookingAction(g,layout) {
  const effect=layout.effect, id=effect?.recipeId;
  if(!effect || !KITCHEN_RECIPES[id] || effect.success===false) return;
  const span=effect.type==='serve'?650:430, age=layout.now-effect.startedAt;
  if(age<0 || age>=span) return;
  const progress=age/span, ease=1-(1-progress)**2;
  const station=KITCHEN_RECIPES[id].station;
  const hot={grill:[174,123],fryer:[219,66],stove:[144,55],drink:[305,64]}[station];
  let from,to;
  if(effect.type==='start'){
    const index=availableRecipes(layout.item).findIndex(r=>r.id===id);
    from=[31+45*(index%2),22+Math.floor(index/2)*36];to=hot;
  } else if(effect.type==='serve') {from=[411,133];to=[432,65];}
  else if(effect.type==='collect') {
    const order=layout.orders.find(o=>o.id===effect.orderId);
    from=hot;to=order?.kitchen?.phase==='heat'?[hot[0]+2,hot[1]]:[299,109];
  } else if(effect.type==='plate') {
    // A pinch of garnish falls from the chef's fingertips onto the plate.
    for(let i=0;i<8;i++){const xx=290+(i*7)%22,yy=94+ease*16+(i%3)*2;rect(g,xx,yy,2,1,i%2?P.lime:P.gold);}
    rect(g,300,91,10,3,P.cream);rect(g,298,93,6,3,'#daaa86');return;
  } else return;
  const x=Math.round(from[0]+(to[0]-from[0])*ease),y=Math.round(from[1]+(to[1]-from[1])*ease-8*Math.sin(progress*Math.PI));
  if(effect.type==='start') rawIngredient(g,id,x,y);
  else {
    sprite(g,id,x,y,effect.type==='serve'?'stock':'ready');
    if(effect.type==='serve'){rect(g,x+6,y+5,7,3,'#cb9275');rect(g,x+11,y+6,5,4,'#e0ad89');rect(g,x+15,y+7,7,5,P.light);rect(g,x+17,y+8,6,3,P.white);}
  }
}
let room;
export function paintKitchenScene(ctx,layout) {
  if(!room){
    const canvas=ctx.canvas?.ownerDocument?.createElement('canvas')??(typeof OffscreenCanvas==='function'?new OffscreenCanvas(520,184):null);
    if(canvas){canvas.width=520;canvas.height=184;const brush=canvas.getContext('2d');if(brush){paintRoom(brush);room=canvas;}}
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(room)ctx.drawImage(room,0,0);else paintRoom(ctx);
  const hits=[];
  const data={...layout,orders:layout.orders??[],phaseFor:layout.phaseFor??(o=>kitchenProgress(layout.state,o))};
  // Pause the motion with the aquarium, including bubbles and the order at the pass.
  const t=Math.floor(data.state?.speed===0?(data.state.minute??0)*3:(data.now??0)/130);
  ingredientRack(ctx,data.item,data.selectedIngredient,data.selectedOrder,hits);
  for(const id of ['stove','fryer','drink','grill'])stationWork(ctx,id,data,t,hits);
  prepCounter(ctx,data,hits);passAndStock(ctx,data,t,hits);cookingAction(ctx,data);
  ctx.restore();return hits;
}
export const drawKitchenScene=paintKitchenScene;
