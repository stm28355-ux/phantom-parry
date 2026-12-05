// 防具とアクセサリー。フォージで素材を払って作る（1つずつ、運なし）。
// 防具は1つ：重い（ディフェンス↑・スピード↓・ガードで受ける量↓）〜軽い（スピード↑）。地域ごとに2つ。
// アクセサリーは2つまで：読み・幅・TP・ブレイク。損のある強い物もある。
// mod は戦いの自分（hp・atk・def・spd・read）と判定・TP（tune に足す）。

export const ARMOR = {
  lamb_robe: {
    name: 'ひつじ雲のローブ', region: 1, weight: 'light', text: 'HP＋10・スピード＋5（軽い）',
    mod: { hp: 10, spd: 5 }, cost: { lull_wool: 6, owl_feather: 1 },
  },
  owl_plate: {
    name: 'しじまの胸当て', region: 1, weight: 'heavy', text: 'HP＋20・ディフェンス＋3・スピード−3・ガードで受ける量 −4%（重い）',
    mod: { hp: 20, def: 3, spd: -3, tune: { guardMul: -0.04 } }, cost: { lull_wool: 6, owl_feather: 2 },
  },
};

export const ACCS = {
  bell: {
    name: 'まどろみの鈴', region: 1, text: 'リード＋1（帯の先が1枚多く見える）',
    mod: { read: 1 }, cost: { lull_wool: 4, wolf_fang: 1 },
  },
  collar: {
    name: 'あくびの首輪', region: 1, text: 'ジャストステップの幅 届く前 ＋15ms',
    mod: { tune: { stepEarly: 15 } }, cost: { lull_wool: 4, wolf_fang: 1 },
  },
  moondrop: {
    name: '月のしずく', region: 1, text: 'ジャストステップの TP ＋2・リンクの TP ＋1',
    mod: { tune: { tpJust: 2, tpLink: 1 } }, cost: { wolf_fang: 2 },
  },
  thorn_ring: {
    name: 'いばらの指輪', region: 1, text: 'アタック＋4、そのかわりリード−1',
    mod: { atk: 4, read: -1 }, cost: { wolf_fang: 2, lull_score: 1 },
  },
};
