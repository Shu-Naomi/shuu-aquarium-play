// Exhibition and supplier balance. Adult size is a game reference, not a maximum in nature.
export const GAME_CARE_NOTE = '体長・適温・飼料・水槽の広さ・価格はゲーム内の設定を含むよ。実際の飼育には使えないよ。';

const standard = '一般生体の仕入れ業者';
const specialist = '専門業者・アスアル（予定）';
const tankLabels = {
  4: '超小型以上', 6: 'ジョイント水槽・小型以上', 8: '小型以上',
  16: '中型以上', 28: '大型水槽'
};
function species(id, data) {
  const row = { id, classification: '硬骨魚類', source: standard, requirements: '追加資格なし',
    minTank: 4, slots: 1, ...data };
  return Object.freeze({ ...row, minTankLabel: tankLabels[row.minTank] });
}

// Stable inventory IDs. Legacy animals retain their records even in exhibits built under older rules.
export const SPECIES = Object.freeze({
  tang: species('tang', {
    name: 'ナンヨウハギ', water: '海水', description: '青い体に黒い帯が流れ、黄色い尾が目を引くサンゴ礁の魚。',
    adultLengthCm: 30, layer: '中層', behavior: '岩の近くで向きを変える', difficulty: 2, rarity: 2, exhibitValue: 2, price: 18_000
  }),
  clown: species('clown', {
    name: 'カクレクマノミ', water: '海水', description: 'オレンジ色の体に白い帯が走る。イソギンチャクのそばで小刻みに泳ぐ。',
    adultLengthCm: 9, layer: '底層～中層', behavior: '限られた範囲で定位', difficulty: 2, rarity: 1, exhibitValue: 2, price: 6_000
  }),
  ray: species('ray', {
    name: 'マダラトビエイ', water: '海水', classification: '軟骨魚類', description: '白斑のある大きな胸びれをゆっくり上下させる。細い尾があとに続く。',
    adultLengthCm: 220, layer: '底層～中層', behavior: '胸びれで滑空', difficulty: 4, rarity: 4, exhibitValue: 4, price: null,
    source: specialist, requirements: '大型生体の資格と専用設備の実装後に解禁予定', minTank: 16, slots: 9
  }),
  shark: species('shark', {
    name: 'ジンベエザメ', water: '海水', classification: '軟骨魚類', description: '幅の広い頭と格子状の白い斑点を持つ。長い尾を大きく振って巡回する。',
    adultLengthCm: 900, layer: '中層～表層', behavior: '大きな弧を描いて巡回', difficulty: 5, rarity: 5, exhibitValue: 5, price: null,
    source: specialist, requirements: '大型回遊魚の資格と専用設備の実装後に解禁予定', minTank: 28, slots: 24
  }),
  jelly: species('jelly', {
    name: 'ミズクラゲ', water: '海水', classification: '刺胞動物', description: '透き通った傘の中央に四つの輪が見える。傘を開閉しながら水中を漂う。',
    adultLengthCm: 25, layer: '中層', behavior: '傘を拍動させて浮遊', difficulty: 3, rarity: 2, exhibitValue: 3, price: null,
    source: specialist, requirements: 'クラゲに適した水流設備と専門仕入れ先の実装後に解禁予定'
  }),
  carp: species('carp', {
    name: 'ニシキゴイ', water: '淡水', description: '口元にひげがあり、ゆったりした胴に色鮮やかな斑紋が広がる。',
    adultLengthCm: 70, layer: '底層～中層', behavior: '底近くをゆったり回遊', difficulty: 2, rarity: 2, exhibitValue: 2, price: 12_000,
    minTank: 6, slots: 2
  }),
  tetra: species('tetra', {
    name: 'ネオンテトラ', water: '淡水', description: '細身の小さな体に青い光沢の線が通り、体側の後半は赤い。群れで中層を泳ぐ。',
    adultLengthCm: 4, layer: '中層', behavior: '群れで方向を合わせる', difficulty: 1, rarity: 1, exhibitValue: 1, price: 1_200
  }),
  arowana: species('arowana', {
    name: 'アジアアロワナ', water: '淡水', description: '大きな鱗が重なる細長い体。上向きの口には一対のひげがあり、背びれと尻びれは尾の近くに寄る。',
    adultLengthCm: 75, layer: '表層', behavior: '水面のすぐ下をゆっくり巡回', difficulty: 4, rarity: 3, exhibitValue: 4,
    price: 180_000, minTank: 16, slots: 6,
    referenceUrl: 'https://www.tokyo-zoo.net/ueno/encyclopedia/asian-arowana/index.html'
  }),
  discus: species('discus', {
    name: 'ディスカス', water: '淡水', description: '横から見ると円に近く、正面から見ると薄い。体側の縦帯に細かい色筋が重なる。',
    adultLengthCm: 18, layer: '中層', behavior: '胸びれを小さく動かして漂う', difficulty: 3, rarity: 2, exhibitValue: 3,
    price: 15_000, minTank: 8, slots: 2, referenceUrl: 'https://ask.ifas.ufl.edu/publication/fa166'
  }),
  guppy: species('guppy', {
    name: 'グッピー', water: '淡水', description: '小さな体で素早く向きを変える。展示モデルは鮮やかな尾を持つ雄の観賞品種を参考にしている。',
    adultLengthCm: 4.5, layer: '表層～中層', behavior: '細かくダッシュしてひと休み', difficulty: 1, rarity: 1, exhibitValue: 1,
    price: 800, referenceUrl: 'https://www.manko-mizudori.net/poecilia_reticulata/'
  }),
  bichir: species('bichir', {
    name: 'ポリプテルス・セネガルス', water: '淡水', description: '細長い胴の上には小さな背びれが一列に並ぶ。左右に張った胸びれを使って底近くを進む。',
    adultLengthCm: 38, layer: '底層', behavior: '胸びれで体を支えて底をたどる', difficulty: 3, rarity: 2, exhibitValue: 3,
    price: 24_000, minTank: 8, slots: 3, referenceUrl: 'https://academic.oup.com/icb/article/62/4/908/6598862'
  }),
  bannerfish: species('bannerfish', {
    name: 'ハタタテダイ', water: '海水', description: '白い体を二本の黒い帯が横切り、背びれの一部が旗のように長く伸びる。尾びれは黄色い。',
    adultLengthCm: 23, layer: '中層', behavior: '長い背びれをなびかせて巡る', difficulty: 3, rarity: 2, exhibitValue: 3,
    price: 22_000, minTank: 8, slots: 2, referenceUrl: 'https://www.marinepia.or.jp/picturebook/fish/entry-11680.html'
  }),
  cardinalfish: species('cardinalfish', {
    name: 'マンジュウイシモチ', water: '海水', description: '大きな目、黄色みのある頭、太い黒帯が特徴。体の後ろ半分には小さな丸い斑点が散る。',
    adultLengthCm: 8.5, layer: '中層', behavior: 'サンゴのそばで胸びれを使って定位', difficulty: 2, rarity: 2, exhibitValue: 2,
    price: 4_800, referenceUrl: 'https://aquarium.org/animals/pajama-cardinalfish/'
  })
});

// Previews have no supplier price, inventory ID registration, or collectible total until implemented.
const sea = '海水';
const survey = '研究開発・サムの深海調査（予定）';
const deep = '深海研究・調査依頼と専用展示の実装待ち';
const venom = '毒のスペシャリスト資格・安全設備・専任職員の実装待ち';
const pelagic = '大型生体の専門資格・専用水槽の実装待ち';
function planned(id, name, water, classification, source, requirements) {
  return [id, Object.freeze({id, name, water, classification, source, requirements})];
}
export const PLANNED_SPECIES = Object.freeze(Object.fromEntries([
  planned('gardenEel', 'チンアナゴ', sea, '硬骨魚類', standard, '砂底から出入りする行動と砂地展示の実装待ち'),
  planned('seahorse', 'タツノオトシゴ', sea, '硬骨魚類', standard, '直立遊泳と尾を巻き付ける展示の実装待ち'),
  planned('axolotl', 'ウーパールーパー', '淡水', '両生類', standard, '底での歩行・遊泳と低水温展示の実装待ち'),
  planned('greenTurtle', 'アオウミガメ', sea, '爬虫類', specialist, '水面での呼吸・大型展示と専門調達の実装待ち'),
  planned('giantOctopus', 'ミズダコ', sea, '軟体動物', specialist, '腕での歩行・遊泳と専用展示の実装待ち'),
  planned('manta', 'オニイトマキエイ', sea, '軟骨魚類', specialist, pelagic),
  planned('tigerShark', 'イタチザメ', sea, '軟骨魚類', specialist, pelagic),
  planned('lionfish', 'ミノカサゴ', sea, '硬骨魚類', specialist, venom),
  planned('stonefish', 'オニダルマオコゼ', sea, '硬骨魚類', specialist, venom),
  planned('oarfish', 'リュウグウノツカイ', sea, '硬骨魚類', survey, deep),
  planned('giantIsopod', 'ダイオウグソクムシ', sea, '甲殻類', survey, deep)
]));
