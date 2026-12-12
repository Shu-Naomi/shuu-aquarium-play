// The selector and both cameras use the same pieces, including every tile in
// the four-tile floor sample. Selecting an illustration is always a preview.
import {designGroups,designNames,designGroup} from './finishes.js';
import {floorTexture,wallFaceTexture} from './building-art.js';
import {gardenSprite} from './garden.js';
import {EQUIPMENT} from './economy.js';

const miniature = new Map();
function picture(group,id,full=false){
  const key=id+(full?'-swatch':'');
  if(!miniature.has(key)){
    let art;
    if(group==='floor'){
      art=floorTexture(id);
      if(full){
        const sheet=document.createElement('canvas');sheet.width=sheet.height=96;
        const ctx=sheet.getContext('2d');
        for(const x of [0,48])for(const y of [0,48])ctx.drawImage(art,x,y);
        art=sheet;
      }
    }else if(group==='wall')art=wallFaceTexture({type:'wallTile',finish:id});
    else art=gardenSprite(id);
    miniature.set(key,art.toDataURL());
  }
  return '<img src="'+miniature.get(key)+'" alt="" draggable="false">';
}

export function designChoice(group='floor',item){
  if(item)group=designGroup(item);
  const {types,ids}=designGroups[group];
  return {group, type:item?.type||types[0], finish:item?.finish||ids[0]};
}
export function studioPanel(choice,existing,price,thumb){
  const {group,type,finish}=choice;
  const {types,ids}=designGroups[group];
  const heading=existing?'模様替え':'海の工房';
  const button=(action,value,label,active)=>'<button type="button" data-action="'+action+'" data-value="'+value+'" aria-pressed="'+active+'">'+label+'</button>';
  const categories=existing?'<strong>'+EQUIPMENT[existing.type].name+'　無料</strong>':
    Object.keys(designGroups).map(key=>button('studio-group',key,designGroups[key].label,key===group)).join('');
  const tiles=ids.map(id=>button('studio-swatch',id,picture(group,id)+'<span>'+designNames[id]+'</span>',id===finish)).join('');
  const size=group==='plant'&&!existing?'<div class="studio-size" aria-label="鉢のサイズ">'+
    [types[1],types[0],types[2]].map((key,i)=>button('studio-size',key,['小','中','大'][i],type===key)).join('')+'</div>':'';
  const reset=existing?button('studio-swatch','','元の素材',!finish):'';
  const preview=finish?picture(group,finish,true):thumb(type,{type,edge:true,rot:0});
  const same=existing && finish===(existing.finish||'');
  const placement=group==='wall'?'床の辺':EQUIPMENT[type].subcell?'¼ マス':'1 マス';
  const action=existing?(same?'使用中':'この柄に変更'):'仮置きへ';
  return '<div class="studio-bar"><h2>'+heading+'</h2><div class="studio-groups">'+categories+'</div>'
    +'<button type="button" data-action="close" class="close" aria-label="閉じる">×</button></div>'
    +'<div class="studio-content" data-group="'+group+'"><div class="studio-swatches" style="--columns:'+Math.min(3,ids.length)+'">'+tiles+'</div>'
    +'<aside class="studio-preview"><div class="studio-piece">'+preview+'</div>'+size+reset
    +'<button type="button" data-action="studio-apply" '+(same?'disabled':'')+'>'+action+
    (existing?'':' <small>'+price+' · '+placement+'</small>')+'</button></aside></div>';
}
