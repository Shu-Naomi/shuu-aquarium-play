// The first recorded impression stays with the hall. After that keep the
// latest twelve impressions, independently of the review score on exit.
import { RARE_FISH } from './harbor-rules.js';
import { animalsAt } from './animal-records.js';
import { EQUIPMENT } from './economy.js';
import { SPECIES } from './species-catalog.js';
import { visitorIsChild } from './visitor-age.js';

export const RECENT_VOICES=12;
const impressions={
  tang:'青い体に、黄色いしっぽがぱっと光った！',
  clown:'オレンジの服に白いしましま。かくれんぼが上手そう！',
  ray:'大きなひれを広げると、水の中を飛んでるみたい。',
  shark:'星空がそのまま泳いでるみたい。背中の点々、いくつあるんだろう。',
  jelly:'透き通った傘の中に、輪っかが四つ見えたよ。',
  carp:'背中の模様、上からもじっくり見てみたいな。',
  tetra:'くるっと向きを変えたら、青い線がぴかっと光ったよ！',
  arowana:'水面のすぐ下で、大きなうろこがきらきらしてる。',
  discus:'横からはまんまるなのに、こっちを向くとこんなに細いんだ！',
  guppy:'しっぽが小さな扇みたい。あの色、絵に描いてみたいな。',
  bichir:'背中の小さなひれ、ひとつずつ数えてみよう。',
  bannerfish:'ひらひら長い背びれ、本当に小さな旗みたいだね。',
  cardinalfish:'大きな目と水玉のズボン、もう覚えたよ！'
};
// A small first tank may be the only stop in a new aquarium. Vary its
// comments without touching the random sequence used for guest behaviour.
const otherImpressions={
  guppy:['あんなに小さな体で、しっぽだけふわっと大きいんだね。','あの尾びれ、泳ぐたびにリボンみたいに揺れるね。'],
  tetra:['青い線の下に、赤い色も見つけたよ。','水の中を小さな光がすうっと走ったよ。'],
  clown:['白い帯を数えていたら、こっちを向いたよ。','オレンジ色のおかげで、離れた所からでも見つけられた！'],
  tang:['黒い模様を指でなぞると、絵の具のパレットみたいだね。','海の青よりもっと青い魚がいるんだね。'],
  carp:['白いところと赤いところ、泳ぐたびに模様が変わって見えるよ。','口のそばに短いひげがあるの、見えた？']
};

const expected=['展示が始まったら、ここでゆっくり過ごしたいな。',
  '受付を通ったけど、見られる展示がまだないよ。','最初の展示はどこにできるのかな？ 水槽が待ち遠しいな。'];
export function emptyHallReaction(visitor,creator){
  const thought=creator?'見られる展示がまだないよ。':visitorIsChild(visitor)?
    '最初の展示はどんなおさかなかな？ また見にきたいな。':expected[visitor.id%expected.length];
  return {kind:'hall',emotion:'…',species:null,thought};
}

// The reaction above the guest and the saved card have the same source.
// Select only from fish actually present, including connected segments.
export function viewingReaction(visitor,tank,group,neighbors,care,draw,calm,state){
  const fish=group.length===1?tank.fish:group.flatMap(p=>p.fish);
  if(!fish.length)return {kind:'empty',emotion:'…',thought:'空の水槽だったよ。次は泳いでいる魚を見たいな。',species:null};
  const star=draw.feature && group.some(part=>part.id===draw.featureId) &&
    fish.find(id=>SPECIES[id]?.name===draw.feature);
  const species=star || fish[((visitor.id??0)+(visitor.views??0))%fish.length];
  const voice=(kind,emotion,thought)=>({kind,emotion,thought,species});
  if(neighbors>=3)return voice('crowd','!','ここは人が集まってるね。少し横から見てみよう。');
  if(!calm && care < -3)return voice('care','…','お魚たちの様子が少し気になるな。');
  if(state?.harbor&&state.animals){
    const rare=group.flatMap(p=>animalsAt(state,p.id)).filter(a=>a.coat&&a.species===species);
    if(rare.length){
      const {coat}=rare[(visitor.id??0)%rare.length];
      return {...voice('fish','♪',RARE_FISH[coat].thought),coat};
    }
  }
  if(star)return voice('star','★',draw.feature+'に会いたくて来たんだ！ もう少しここで見ていたいな。');
  if(tank.type==='round')return voice('round','♥','丸いガラスの向こうを、ゆっくり漂ってる！');
  if(tank.type==='large')return voice('large','♥','大水槽を端から端まで泳ぐ姿、ずっと見ていたいな。');
  const variations=otherImpressions[species];
  if(variations){
    const index=(visitor.id+visitor.views+1)%(variations.length+1);
    return voice('fish','♪',index?variations[index-1]:impressions[species]);
  }
  if(impressions[species] && (visitorIsChild(visitor) || visitor.id%3 || species==='jelly')){
    return voice('fish','♪',impressions[species]);
  }
  return voice('fish','♪',fish.length===1?'あの一匹、さっきから同じ岩のまわりを泳いでるよ。'
    :'魚が向きを変えると、うろこの色まで変わって見える！');
}

export function hearGuest(state,visitor,tank,reaction,firstView=true){
  visitor.emotion=reaction.emotion;
  visitor.thought=reaction.thought;
  if(!firstView || state.mode!=='management' || !state.venueGrowth)return;
  const voices=state.venueGrowth.guestVoices??=[];
  const skin=Number.isInteger(visitor.skin)&&visitor.skin>=0&&visitor.skin<8?visitor.skin:0;
  voices.push({minute:state.minute,skin,ageGroup:visitorIsChild(visitor)?'child':'adult',
    target:tank?.id??null,type:tank?.type??null, ...reaction});
  if(voices.length>RECENT_VOICES+1)voices.splice(1,1);
}

const symbols={hall:'…',empty:'…',crowd:'!',care:'…',star:'★',round:'♥',large:'♥',fish:'♪'};
export function validGuestVoices(voices,minute){
  if(voices===undefined)return true;
  if(!Array.isArray(voices)||voices.length>RECENT_VOICES+1)return false;
  return voices.every((n,i)=>{
    if(!n || !Number.isSafeInteger(n.minute) || n.minute<0 || n.minute>minute || (i && n.minute<voices[i-1].minute)
      || !Number.isInteger(n.skin) || n.skin<0 || n.skin>=8 || !['child','adult'].includes(n.ageGroup)
      || typeof n.kind!=='string' || !Object.hasOwn(symbols,n.kind) || symbols[n.kind]!==n.emotion
      || typeof n.thought!=='string' || !n.thought.trim() || n.thought.length>80)return false;
    if(n.coat!==undefined&&(typeof n.coat!=='string'||n.kind!=='fish'||!Object.hasOwn(RARE_FISH,n.coat)||
        RARE_FISH[n.coat].species!==n.species))return false;
    // A sold or dismantled tank is still part of the history.
    if(n.kind==='hall')return n.target===null && n.type===null && n.species===null;
    return typeof n.target==='string' && n.target.length>0 && typeof n.type==='string'
      && Object.hasOwn(EQUIPMENT,n.type) && EQUIPMENT[n.type].capacity>0
      && (n.kind==='empty'?n.species===null:typeof n.species==='string' && Object.hasOwn(SPECIES,n.species));
  });
}
