// 地域と依頼。依頼は1地域5つ（最後が地域のボス）。出撃1回＝雑魚2〜3戦→強敵。
// battles は戦う順（最後が強敵）。medals は依頼ごとに3つ（当たらずに勝つ・パリィ◯回・◯秒以内）。
// 中身（敵・依頼の文）は工程4d で地域1・2 を埋める。いまは土台の確かめ用。

export const REGIONS = [
  {
    id: 1,
    name: 'ララバイウッド',
    dream: '子守唄の森',
    material: 'lull_wool',
    bossMat: 'owl_feather', // 地域のボスの素材（武器の段）。4d で地域1 のボスの物に置きかえる
    color: '#9d7bff',
    quests: [
      {
        id: 'r1q1',
        name: 'ねむれない森',
        text: '子守唄の森で、眠りを食べる羊が増えている。',
        battles: ['dozelamb', 'dozelamb', 'hushowl'],
        medals: [{ kind: 'nohit' }, { kind: 'parry', n: 3 }, { kind: 'time', sec: 240 }],
      },
    ],
  },
];

// 素材の名前（画面に出す）
export const MATERIALS = {
  lull_wool: { name: 'まどろみの綿', region: 1 },
  owl_feather: { name: 'しじまの羽', region: 1 },
};

// 敵を倒したときの素材（運なし：決まった物が決まった数）
export const DROPS = {
  dozelamb: { lull_wool: 2 },
  hushowl: { owl_feather: 1 },
};

export function findQuest(id) {
  for (const r of REGIONS) {
    const q = r.quests.find((x) => x.id === id);
    if (q) return { region: r, quest: q };
  }
  return null;
}
