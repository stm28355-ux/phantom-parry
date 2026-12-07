// 地域と依頼。依頼は1地域5つ（最後が地域のボス）。出撃1回＝雑魚2〜3戦→強敵。
// battles は戦う順（最後が強敵）。medals は依頼ごとに3つ（当たらずに勝つ・パリィ◯回・◯秒以内）。
// 中身（敵・依頼の文）は工程4d で地域1・2 を埋める。いまは土台の確かめ用。

export const REGIONS = [
  {
    id: 1,
    name: 'ララバイウッド',
    dream: '子守唄の森',
    material: 'lull_wool',
    bossMat: 'lull_score', // 地域のボスの素材（武器の段）
    unlock: 'lance', // 地域のボスを倒すと開く武器
    color: '#9d7bff',
    quests: [
      {
        id: 'r1q1',
        name: 'ねむれない森',
        text: '子守唄の森で、眠りを食べる羊が増えている。',
        battles: ['dozelamb', 'dozelamb', 'hushowl'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 3 }, { kind: 'time', sec: 160 }],
      },
      {
        id: 'r1q2',
        name: '粉の舞う小道',
        text: '眠り粉の小道の奥で、あくびをする狼が旅人を眠らせている。',
        battles: ['sleepmoth', 'dozelamb', 'sleepmoth', 'slumberwolf'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 4 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r1q3',
        name: 'まくらの丘',
        text: '丘じゅうのまくらが跳ねている。その上で、ふくろうが荒ぶっている。',
        battles: ['pillowcap', 'sleepmoth', 'hushowl_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 5 }, { kind: 'time', sec: 160 }],
      },
      {
        id: 'r1q4',
        name: '月の遠吠え',
        text: '夜ごとの遠吠えで、森の子守唄がかき消されている。',
        battles: ['pillowcap', 'dozelamb', 'pillowcap', 'slumberwolf_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 190 }],
      },
      {
        id: 'r1q5',
        name: '子守唄の魔女',
        text: '森の子守唄を歌っていたのは、目覚めない魔女だった。歌を止めて、森を起こそう。',
        battles: ['sleepmoth', 'pillowcap', 'dozelamb', 'hummingwitch'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 260 }],
      },
    ],
  },
  {
    id: 2,
    name: 'ドロウンハーバー',
    dream: '沈む港',
    material: 'tide_salt',
    bossMat: 'captain_compass',
    unlock: 'axe',
    color: '#5fc8e0',
    quests: [
      {
        id: 'r2q1', name: '沈んだ桟橋', text: '港の夢が少しずつ沈んでいる。桟橋のうなぎが波を起こしているらしい。',
        battles: ['drowncrab', 'bubblefish', 'drowncrab', 'tideeel'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 5 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r2q2', name: 'ゆれる灯台', text: '灯台のまわりの船が揺れて、まっすぐ立っていられない。ブイの騎士が番をしている。',
        battles: ['bubblefish', 'anchorghost', 'bubblefish', 'buoyknight'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 180 }],
      },
      {
        id: 'r2q3', name: '渦の入り江', text: '入り江の渦の中心で、うなぎが荒ぶっている。',
        battles: ['anchorghost', 'drowncrab', 'tideeel_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r2q4', name: '霧の防波堤', text: '霧の向こうから、荒ぶる騎士の鐘が聞こえる。',
        battles: ['drowncrab', 'anchorghost', 'bubblefish', 'buoyknight_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 7 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r2q5', name: '幽霊船の船長', text: '港を沈めていたのは、帰る港を忘れた幽霊船の船長だった。',
        battles: ['bubblefish', 'anchorghost', 'drowncrab', 'ghostcaptain'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 7 }, { kind: 'time', sec: 240 }],
      },
    ],
  },
  {
    id: 3,
    name: 'クロックタワー',
    dream: '止まらない時計塔',
    material: 'clock_gear',
    bossMat: 'keeper_key',
    unlock: 'wand',
    color: '#e0c070',
    quests: [
      {
        id: 'r3q1', name: '止まらない秒針', text: '時計塔の夢では、秒針が止まらない。歯車の騎士が見回りをしている。',
        battles: ['gearmouse', 'tickbat', 'gearmouse', 'clockknight'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r3q2', name: '鳩時計の塔', text: '鳩時計の窓から、鐘の音に合わせて鷹が飛び出してくる。',
        battles: ['tickbat', 'chimegolem', 'tickbat', 'cuckoohawk'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 7 }, { kind: 'time', sec: 180 }],
      },
      {
        id: 'r3q3', name: '歯車の回廊', text: '回廊の歯車がかみ合わない。その奥で騎士が荒ぶっている。',
        battles: ['chimegolem', 'gearmouse', 'clockknight_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 7 }, { kind: 'time', sec: 140 }],
      },
      {
        id: 'r3q4', name: '真夜中の鐘楼', text: '真夜中の鐘が鳴りやまない。鐘楼の上で鷹が荒ぶっている。',
        battles: ['gearmouse', 'chimegolem', 'tickbat', 'cuckoohawk_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r3q5', name: '時の番人', text: '時計を止めないのは、朝が来るのをこわがる時の番人だった。',
        battles: ['tickbat', 'chimegolem', 'gearmouse', 'timekeeper'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 280 }],
      },
    ],
  },
  {
    id: 4,
    name: 'スノウグローブ',
    dream: '閉じこめられた雪',
    material: 'snow_crystal',
    bossMat: 'globe_shard',
    color: '#bfe0ff',
    quests: [
      {
        id: 'r4q1', name: 'ガラスの中の雪', text: '雪がやまない小さな町。ガラスの空の下で、白い熊が道をふさいでいる。',
        battles: ['frostbunny', 'snowman', 'frostbunny', 'glacierbear'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 7 }, { kind: 'time', sec: 140 }],
      },
      {
        id: 'r4q2', name: 'オーロラの丘', text: '丘の上のオーロラが、旅人を迷わせる。光の狐のいたずららしい。',
        battles: ['snowman', 'penguin', 'snowman', 'aurorafox'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r4q3', name: '凍った湖', text: '凍った湖の上を、ペンギンたちがすべっている。その奥で熊が荒ぶっている。',
        battles: ['penguin', 'frostbunny', 'glacierbear_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 160 }],
      },
      {
        id: 'r4q4', name: '吹雪の森', text: '吹雪で何も見えない森。オーロラの狐が荒ぶっている。',
        battles: ['frostbunny', 'penguin', 'snowman', 'aurorafox_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r4q5', name: 'ガラスの人形', text: '雪を閉じこめていたのは、だれかが置いていった人形だった。ひとりにしないでと、グローブを揺らしている。',
        battles: ['snowman', 'penguin', 'frostbunny', 'frostdoll'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 280 }],
      },
    ],
  },
  {
    id: 5,
    name: 'ミラーホール',
    dream: '鏡の広間',
    material: 'mirror_silver',
    bossMat: 'queen_tiara',
    color: '#e8e0ff',
    quests: [
      {
        id: 'r5q1', name: '鏡の玄関', text: '鏡ばかりの広間。どれが本当の道か分からない。笑い声が二重に響いている。',
        battles: ['shardsprite', 'mirrorcat', 'shardsprite', 'twinjester'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 140 }],
      },
      {
        id: 'r5q2', name: 'ガラスの回廊', text: '細い回廊を、ガラスの山猫が見張っている。目が合うと、どこまでも追ってくる。',
        battles: ['mirrorcat', 'candleghost', 'mirrorcat', 'glasslynx'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 8 }, { kind: 'time', sec: 140 }],
      },
      {
        id: 'r5q3', name: 'ろうそくの間', text: 'ろうそくの火が鏡に映って、百にも見える。道化が荒ぶって、鏡の左右を入れ替えている。',
        battles: ['candleghost', 'shardsprite', 'twinjester_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r5q4', name: '割れた鏡の部屋', text: '割れた鏡のかけらが宙に浮かぶ部屋。山猫が荒ぶっている。',
        battles: ['shardsprite', 'candleghost', 'mirrorcat', 'glasslynx_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r5q5', name: '鏡の女王', text: '広間の奥の大きな鏡に、女王が住んでいる。鏡に映る顔ばかり見ていて、本当の顔を思い出せないらしい。',
        battles: ['mirrorcat', 'shardsprite', 'candleghost', 'mirrorqueen'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 10 }, { kind: 'time', sec: 230 }],
      },
    ],
  },
  {
    id: 6,
    name: 'ラストドリーム',
    dream: '悪夢の芯',
    material: 'night_sand',
    bossMat: 'night_core',
    color: '#9a7af0',
    quests: [
      {
        id: 'r6q1', name: '夢のほころび', text: '夢と夢のさかいがほつれて、これまでの夢がまざりこんでいる。夜の歌が聞こえる。',
        battles: ['dreameater', 'stardust', 'dreameater', 'nocturne'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r6q2', name: '欠けた月の道', text: '月が欠けたまま戻らない道。影の騎士が、光をのみこんでいる。',
        battles: ['stardust', 'nightcap', 'stardust', 'eclipse'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 9 }, { kind: 'time', sec: 160 }],
      },
      {
        id: 'r6q3', name: '眠りの底の湖', text: '底の見えない湖。夜の歌がゆがんで、荒ぶっている。',
        battles: ['nightcap', 'dreameater', 'nocturne_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 10 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r6q4', name: '朝の来ない丘', text: '朝が来るはずの丘に、影の騎士が荒ぶって立っている。',
        battles: ['dreameater', 'nightcap', 'stardust', 'eclipse_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 10 }, { kind: 'time', sec: 150 }],
      },
      {
        id: 'r6q5', name: 'ロングナイト', text: '悪夢の芯。夜を終わらせたくない気持ちが、ひとつの形になっている。',
        battles: ['stardust', 'nightcap', 'dreameater', 'longnight'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 12 }, { kind: 'time', sec: 260 }],
      },
    ],
  },
  // 裏：ラスボスの後に開く。表の敵の深い型（enemies.js の d{深さ}_）。素材はドーンシャード（武器の段7）
  {
    id: 7,
    name: 'ディープ',
    dream: '眠りの底',
    material: 'dawn_shard',
    bossMat: null,
    unlock: null,
    post: true,
    color: '#6a8aff',
    quests: [
      {
        id: 'r7q1', name: 'ディープ Ⅰ', text: '眠りの底の一段目。子守唄の森の夢が、深く、速くなっている。',
        battles: ['d1_dozelamb', 'd1_anchorghost', 'd1_bubblefish', 'd1_hummingwitch'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 12 }, { kind: 'time', sec: 210 }],
      },
      {
        id: 'r7q2', name: 'ディープ Ⅱ', text: '二段目。止まらない時計の音が、底のほうから響いてくる。',
        battles: ['d2_gearmouse', 'd2_tickbat', 'd2_frostbunny', 'd2_timekeeper'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 12 }, { kind: 'time', sec: 220 }],
      },
      {
        id: 'r7h1', name: '黒い鐘', text: '底のほうで、宿の鐘とそっくりの音がする。鳴るたびに、夜が少し長くなる。',
        battles: ['d2_tickbat', 'd2_gearmouse', 'bellnoir'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 14 }, { kind: 'time', sec: 240 }],
      },
      {
        id: 'r7q3', name: 'ディープ Ⅲ', text: '三段目。やまない雪が、眠りの底まで降りつもっている。',
        battles: ['d3_snowman', 'd3_shardsprite', 'd3_candleghost', 'd3_frostdoll'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 13 }, { kind: 'time', sec: 230 }],
      },
      {
        id: 'r7q4', name: 'ディープ Ⅳ', text: '四段目。割れた鏡のかけらが、底の底で光っている。',
        battles: ['d4_mirrorcat', 'd4_stardust', 'd4_nightcap', 'd4_mirrorqueen'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 14 }, { kind: 'time', sec: 170 }],
      },
      {
        id: 'r7q5', name: '悪夢の連戦', text: '底に住みついた強敵が、5体続けて出てくる。全快は最初だけ。',
        gauntlet: true,
        battles: ['d4_buoyknight', 'd4_cuckoohawk', 'd4_aurorafox', 'd4_glasslynx', 'd4_eclipse'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 20 }, { kind: 'time', sec: 110 }],
      },
      {
        id: 'r7h2', name: '影の夢渡り', text: 'いちばん底に、あなたと同じ技を使う影がいる。',
        battles: ['phantom'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 14 }, { kind: 'time', sec: 320 }],
      },
    ],
  },
];

// 素材の名前（画面に出す）
export const MATERIALS = {
  lull_wool: { name: 'まどろみの綿', region: 1 },
  owl_feather: { name: 'しじまの羽', region: 1 },
  wolf_fang: { name: 'あくびの牙', region: 1 },
  lull_score: { name: '子守唄の譜', region: 1 },
  tide_salt: { name: '潮の結晶', region: 2 },
  eel_scale: { name: 'うねりの鱗', region: 2 },
  buoy_bell: { name: 'ブイの鐘', region: 2 },
  captain_compass: { name: '船長の羅針盤', region: 2 },
  clock_gear: { name: '時計塔の歯車', region: 3 },
  knight_spring: { name: '騎士のぜんまい', region: 3 },
  cuckoo_plume: { name: 'カッコウの尾羽', region: 3 },
  keeper_key: { name: '時の鍵', region: 3 },
  snow_crystal: { name: '雪の結晶', region: 4 },
  bear_fur: { name: '白熊の毛皮', region: 4 },
  aurora_tail: { name: 'オーロラの尾', region: 4 },
  globe_shard: { name: 'グローブのかけら', region: 4 },
  mirror_silver: { name: '鏡の銀', region: 5 },
  jester_bell: { name: '道化の鈴', region: 5 },
  lynx_glass: { name: 'ガラスの瞳', region: 5 },
  queen_tiara: { name: '女王のティアラ', region: 5 },
  night_sand: { name: '夜の砂', region: 6 },
  nocturne_wing: { name: 'ノクターンの翅', region: 6 },
  eclipse_ring: { name: '日食の輪', region: 6 },
  night_core: { name: '夜の芯', region: 6 },
  dawn_shard: { name: 'ドーンシャード', region: 0 },
};

// 敵を倒したときの素材（運なし：決まった物が決まった数）
export const DROPS = {
  dozelamb: { lull_wool: 2 },
  hushowl: { owl_feather: 1 },
  sleepmoth: { lull_wool: 2 },
  pillowcap: { lull_wool: 2 },
  slumberwolf: { wolf_fang: 1 },
  hushowl_x: { owl_feather: 2 },
  slumberwolf_x: { wolf_fang: 2 },
  hummingwitch: { lull_score: 2 },
  drowncrab: { tide_salt: 2 },
  bubblefish: { tide_salt: 2 },
  anchorghost: { tide_salt: 2 },
  tideeel: { eel_scale: 1 },
  buoyknight: { buoy_bell: 1 },
  tideeel_x: { eel_scale: 2 },
  buoyknight_x: { buoy_bell: 2 },
  ghostcaptain: { captain_compass: 2 },
  gearmouse: { clock_gear: 2 },
  tickbat: { clock_gear: 2 },
  chimegolem: { clock_gear: 2 },
  clockknight: { knight_spring: 1 },
  cuckoohawk: { cuckoo_plume: 1 },
  clockknight_x: { knight_spring: 2 },
  cuckoohawk_x: { cuckoo_plume: 2 },
  timekeeper: { keeper_key: 2 },
  frostbunny: { snow_crystal: 2 },
  snowman: { snow_crystal: 2 },
  penguin: { snow_crystal: 2 },
  glacierbear: { bear_fur: 1 },
  aurorafox: { aurora_tail: 1 },
  glacierbear_x: { bear_fur: 2 },
  aurorafox_x: { aurora_tail: 2 },
  frostdoll: { globe_shard: 2 },
  shardsprite: { mirror_silver: 2 },
  mirrorcat: { mirror_silver: 2 },
  candleghost: { mirror_silver: 2 },
  twinjester: { jester_bell: 1 },
  glasslynx: { lynx_glass: 1 },
  twinjester_x: { jester_bell: 2 },
  glasslynx_x: { lynx_glass: 2 },
  mirrorqueen: { queen_tiara: 2 },
  dreameater: { night_sand: 2 },
  stardust: { night_sand: 2 },
  nightcap: { night_sand: 2 },
  nocturne: { nocturne_wing: 1 },
  eclipse: { eclipse_ring: 1 },
  nocturne_x: { nocturne_wing: 2 },
  eclipse_x: { eclipse_ring: 2 },
  longnight: { night_core: 2 },
  // 裏（ディープ）：強敵・ボスからドーンシャード（雑魚は夜の砂）
  ...Object.fromEntries(
    ['dozelamb', 'anchorghost', 'bubblefish', 'gearmouse', 'tickbat', 'frostbunny', 'snowman', 'shardsprite', 'candleghost', 'mirrorcat', 'stardust', 'nightcap']
      .map((id) => [1, 2, 3, 4].map((n) => [`d${n}_${id}`, { night_sand: 1 }]))
      .flat(),
  ),
  d1_hummingwitch: { dawn_shard: 3 },
  d2_timekeeper: { dawn_shard: 3 },
  d3_frostdoll: { dawn_shard: 3 },
  d4_mirrorqueen: { dawn_shard: 3 },
  d4_buoyknight: { dawn_shard: 1 },
  d4_cuckoohawk: { dawn_shard: 1 },
  d4_aurorafox: { dawn_shard: 1 },
  d4_glasslynx: { dawn_shard: 1 },
  d4_eclipse: { dawn_shard: 2 },
  bellnoir: { dawn_shard: 4 },
  phantom: { dawn_shard: 5 },
};

export function findQuest(id) {
  for (const r of REGIONS) {
    const q = r.quests.find((x) => x.id === id);
    if (q) return { region: r, quest: q };
  }
  return null;
}
