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
  tide_coat: {
    name: '潮風のコート', region: 2, weight: 'light', text: 'HP＋16・スピード＋7・ディフェンス＋1（軽い）',
    mod: { hp: 16, spd: 7, def: 1 }, cost: { tide_salt: 6, eel_scale: 1 },
  },
  eel_mail: {
    name: 'うろこの鎧', region: 2, weight: 'heavy', text: 'HP＋34・ディフェンス＋5・スピード−4・ガードで受ける量 −6%（重い）',
    mod: { hp: 34, def: 5, spd: -4, tune: { guardMul: -0.06 } }, cost: { tide_salt: 6, eel_scale: 2 },
  },
  spring_cloak: {
    name: 'ぜんまいの外套', region: 3, weight: 'light', text: 'HP＋24・スピード＋9・ディフェンス＋2（軽い）',
    mod: { hp: 24, spd: 9, def: 2 }, cost: { clock_gear: 6, knight_spring: 1 },
  },
  tower_plate: {
    name: '時計塔の鎧', region: 3, weight: 'heavy', text: 'HP＋50・ディフェンス＋7・スピード−5・ガードで受ける量 −8%（重い）',
    mod: { hp: 50, def: 7, spd: -5, tune: { guardMul: -0.08 } }, cost: { clock_gear: 6, knight_spring: 2 },
  },
  snow_cape: {
    name: 'ゆきうさぎのケープ', region: 4, weight: 'light', text: 'HP＋32・スピード＋11・ディフェンス＋3（軽い）',
    mod: { hp: 32, spd: 11, def: 3 }, cost: { snow_crystal: 6, bear_fur: 1 },
  },
  glacier_plate: {
    name: 'グレイシャーの鎧', region: 4, weight: 'heavy', text: 'HP＋66・ディフェンス＋9・スピード−6・ガードで受ける量 −10%（重い）',
    mod: { hp: 66, def: 9, spd: -6, tune: { guardMul: -0.1 } }, cost: { snow_crystal: 6, bear_fur: 2 },
  },
  jester_cape: {
    name: '道化のケープ', region: 5, weight: 'light', text: 'HP＋40・スピード＋13・ディフェンス＋4（軽い）',
    mod: { hp: 40, spd: 13, def: 4 }, cost: { mirror_silver: 6, jester_bell: 1 },
  },
  mirror_plate: {
    name: '鏡の鎧', region: 5, weight: 'heavy', text: 'HP＋82・ディフェンス＋11・スピード−7・ガードで受ける量 −12%（重い）',
    mod: { hp: 82, def: 11, spd: -7, tune: { guardMul: -0.12 } }, cost: { mirror_silver: 6, jester_bell: 2 },
  },
  night_cloak: {
    name: '夜のマント', region: 6, weight: 'light', text: 'HP＋48・スピード＋15・ディフェンス＋5（軽い）',
    mod: { hp: 48, spd: 15, def: 5 }, cost: { night_sand: 6, nocturne_wing: 1 },
  },
  star_plate: {
    name: '星の鎧', region: 6, weight: 'heavy', text: 'HP＋100・ディフェンス＋13・スピード−8・ガードで受ける量 −14%（重い）',
    mod: { hp: 100, def: 13, spd: -8, tune: { guardMul: -0.14 } }, cost: { night_sand: 6, nocturne_wing: 2 },
  },
};

export const ACCS = {
  bell: {
    name: 'まどろみの鈴', region: 1, text: 'リード＋1（オーメンの札が1枚多く見える）',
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
  anchor: {
    name: 'いかりのお守り', region: 2, text: 'パリィのブレイク ＋10',
    mod: { tune: { parryBrk: 10 } }, cost: { tide_salt: 4, buoy_bell: 1 },
  },
  shell_ear: {
    name: '貝の耳飾り', region: 2, text: 'リンクの幅 前後 ＋20ms',
    mod: { tune: { linkHalf: 20 } }, cost: { tide_salt: 4, buoy_bell: 1 },
  },
  lantern: {
    name: '船灯', region: 2, text: 'カットインの TP −25%',
    mod: { tune: { cutTpMul: -0.25 } }, cost: { buoy_bell: 2 },
  },
  undertow: {
    name: '引き潮の鎖', region: 2, text: 'カウンターの威力 コンボ1つごと ＋0.15、そのかわりパリィの幅 前後 −10ms',
    mod: { tune: { counterPer: 0.15, parryEarly: -10, parryLate: -10 } }, cost: { buoy_bell: 2, captain_compass: 1 },
  },
  pendulum: {
    name: 'ふりこの耳飾り', region: 3, text: 'パリィの幅 前後 ＋10ms',
    mod: { tune: { parryEarly: 10, parryLate: 10 } }, cost: { clock_gear: 4, cuckoo_plume: 1 },
  },
  chime_pendant: {
    name: '鐘のペンダント', region: 3, text: 'パリィの TP ＋4・パリィのブレイク ＋6',
    mod: { tune: { tpParry: 4, parryBrk: 6 } }, cost: { clock_gear: 4, cuckoo_plume: 1 },
  },
  hourglass: {
    name: '砂時計', region: 3, text: 'コンボの長さの上限 ＋1（どの武器も1段長くつなげる）',
    mod: { tune: { chainAdd: 1 } }, cost: { cuckoo_plume: 2 },
  },
  stopped_hand: {
    name: '止まった針', region: 3, text: 'フィナーレの威力 ×1.4、そのかわりディフェンス −4',
    mod: { def: -4, tune: { finaleMul: 0.4 } }, cost: { cuckoo_plume: 2, keeper_key: 1 },
  },
  aurora_brooch: {
    name: 'オーロラのブローチ', region: 4, text: 'リード＋1（オーメンの札が1枚多く見える）',
    mod: { read: 1 }, cost: { snow_crystal: 4, aurora_tail: 1 },
  },
  frost_ring: {
    name: '雪の結晶の指輪', region: 4, text: 'ジャストステップの幅 届く前 ＋15ms・届いた後 ＋10ms',
    mod: { tune: { stepEarly: 15, stepLate: 10 } }, cost: { snow_crystal: 4, aurora_tail: 1 },
  },
  hearth: {
    name: '暖炉のお守り', region: 4, text: '雑魚に勝つたび HP がさらに 10% 戻る（ふだんの 30% に足す）',
    mod: { tune: { winHeal: 0.1 } }, cost: { aurora_tail: 2 },
  },
  ice_fang: {
    name: '氷の牙', region: 4, text: 'アタック＋8、そのかわりガードで受ける量 ＋15%',
    mod: { atk: 8, tune: { guardMul: 0.15 } }, cost: { aurora_tail: 2, globe_shard: 1 },
  },
  silver_bell: {
    name: '銀の鈴', region: 5, text: 'ジャストステップで たまる TP ＋3',
    mod: { tune: { tpJust: 3 } }, cost: { mirror_silver: 4, lynx_glass: 1 },
  },
  lynx_lens: {
    name: '山猫のレンズ', region: 5, text: 'ホーミングの列が決まるのが 120ms 早い（よける間が長い）',
    mod: { tune: { homeLock: 120 } }, cost: { mirror_silver: 4, lynx_glass: 1 },
  },
  cracked_mirror: {
    name: '割れた鏡', region: 5, text: 'パリィ・カウンターの威力 ＋30%ほど（0.5＋0.6×コンボ → 0.8＋0.75×コンボ）',
    mod: { tune: { counterPow: 0.3, counterPer: 0.15 } }, cost: { lynx_glass: 2 },
  },
  queen_mirror: {
    name: '女王の手鏡', region: 5, text: '自分の番の技 ＋1、そのかわりディフェンス −6',
    mod: { def: -6, tune: { actionsAdd: 1 } }, cost: { lynx_glass: 2, queen_tiara: 1 },
  },
  sleep_cap: {
    name: 'ナイトキャップ', region: 6, text: 'パリィの幅 前後 ＋10ms・ジャストステップの幅 届く前 ＋10ms',
    mod: { tune: { parryEarly: 10, parryLate: 10, stepEarly: 10 } }, cost: { night_sand: 4, eclipse_ring: 1 },
  },
  shooting_pin: {
    name: '流れ星のピン', region: 6, text: 'カットインの TP −15%',
    mod: { tune: { cutTpMul: -0.15 } }, cost: { night_sand: 4, eclipse_ring: 1 },
  },
  baku_charm: {
    name: '夢喰いのお守り', region: 6, text: 'リンクとジャストステップで たまる TP ＋2',
    mod: { tune: { tpLink: 2, tpJust: 2 } }, cost: { eclipse_ring: 2 },
  },
  long_glass: {
    name: '長い夜の砂時計', region: 6, text: 'コンボの長さの上限 ＋1・フィナーレ ×1.3、そのかわりディフェンス −8',
    mod: { def: -8, tune: { chainAdd: 1, finaleMul: 0.3 } }, cost: { eclipse_ring: 2, night_core: 1 },
  },
};
