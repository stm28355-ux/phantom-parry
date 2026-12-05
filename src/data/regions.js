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
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 3 }, { kind: 'time', sec: 240 }],
      },
      {
        id: 'r1q2',
        name: '粉の舞う小道',
        text: '眠り粉の小道の奥で、あくびをする狼が旅人を眠らせている。',
        battles: ['sleepmoth', 'dozelamb', 'sleepmoth', 'slumberwolf'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 4 }, { kind: 'time', sec: 240 }],
      },
      {
        id: 'r1q3',
        name: 'まくらの丘',
        text: '丘じゅうのまくらが跳ねている。その上で、ふくろうが荒ぶっている。',
        battles: ['pillowcap', 'sleepmoth', 'hushowl_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 5 }, { kind: 'time', sec: 270 }],
      },
      {
        id: 'r1q4',
        name: '月の遠吠え',
        text: '夜ごとの遠吠えで、森の子守唄がかき消されている。',
        battles: ['pillowcap', 'dozelamb', 'pillowcap', 'slumberwolf_x'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 270 }],
      },
      {
        id: 'r1q5',
        name: '子守唄の魔女',
        text: '森の子守唄を歌っていたのは、目覚めない魔女だった。歌を止めて、森を起こそう。',
        battles: ['sleepmoth', 'pillowcap', 'dozelamb', 'hummingwitch'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 6 }, { kind: 'time', sec: 330 }],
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
};

export function findQuest(id) {
  for (const r of REGIONS) {
    const q = r.quests.find((x) => x.id === id);
    if (q) return { region: r, quest: q };
  }
  return null;
}
