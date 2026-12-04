// 敵のアーツ（攻撃）と敵。運はない：行動は決まった順（ローテーション）。
//
// アーツ：windup（溜め ms）のあと放つ。hits は放ってから at ms 後に飛び出し、
// 届くまでの時間（距離で決まる）で足元に届く。lanes は
//   'aim'  … 飛び出す瞬間に自分がいる列
//   'aim2' … その列ともう1列（端なら内側、真ん中なら side の側）
//   'all'  … 3列
//   'home' … 自分の列を追い、届く homeLock ms 前に列が決まる
//   [0,1] … 決まった列（0=左 1=真ん中 2=右）
// gap はアーツの後のギャップ（ms、カットインできる）。after はギャップがないときの間。

export const KIND = {
  thrust: { name: 'スラスト', guard: true, jump: false },
  sweep: { name: 'スイープ', guard: true, jump: false },
  wave: { name: 'ウェーブ', guard: true, jump: true },
  slam: { name: 'スラム', guard: true, jump: false, parryBreak: 2 },
  grab: { name: 'グラブ', guard: false, jump: false },
};

export const ARTS = {
  // ── 地域1 ララバイウッド ──
  lamb_poke: { name: 'ねむり角', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 300 },
  lamb_sweep: { name: 'ゆりかご払い', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], gap: 900 },
  lamb_quick: { name: 'うたた寝突き', kind: 'thrust', windup: 500, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }], after: 300 },

  owl_dive: { name: 'サイレントダイブ', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 380, lanes: 'aim', pow: 1 }], after: 350 },
  owl_wing: { name: 'ハッシュウィング', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 450, lanes: [1, 2], pow: 1 }], gap: 900 },
  owl_hush: { name: 'しーっ', kind: 'thrust', windup: 1100, hits: [{ at: 0, lanes: 'aim', pow: 1.4 }], gap: 800 },
  owl_storm: { name: '羽根の嵐', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 260, lanes: 'aim', pow: 0.8 }, { at: 520, lanes: 'aim', pow: 0.8 }], after: 400 },

  // ── トレーニングの相手（全部の種類） ──
  d_thrust: { name: 'スラスト', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 400 },
  d_sweep: { name: 'スイープ', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 400 },
  d_wave: { name: 'ウェーブ', kind: 'wave', windup: 800, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 400 },
  d_slam: { name: 'スラム', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  d_grab: { name: 'グラブ', kind: 'grab', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 400 },
  d_home: { name: 'ホーミング', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'home', pow: 1 }], gap: 800 },
};

// 敵。rank：minion（雑魚）・elite（強敵）・boss（地域のボス）。distance：far・mid・near。
// phases は HP の割合が hpBelow 以下になると切り替わる（自分の番が終わったとき）。
// rotation の要素は アーツの名前か { art, windup }（溜めの長さを変える＝フェイント）。
export const ENEMIES = {
  dozelamb: {
    name: 'ドーズラム', rank: 'minion', region: 1, distance: 'far',
    hp: 960, atk: 12, def: 0, spd: 8, brkMax: 100, chain: 1, chainMax: 2,
    color: '#b9a7e8',
    phases: [{ hpBelow: 1, rotation: ['lamb_poke', 'lamb_sweep', 'lamb_poke', { art: 'lamb_quick' }] }],
  },
  hushowl: {
    name: 'ハッシュアウル', rank: 'elite', region: 1, distance: 'mid',
    hp: 2800, atk: 14, def: 2, spd: 12, brkMax: 160, chain: 2, chainMax: 3,
    color: '#7fb3d9',
    phases: [
      { hpBelow: 1, rotation: ['owl_dive', 'owl_wing', { art: 'owl_hush', windup: 1100 }, 'owl_dive', { art: 'owl_hush', windup: 1500 }] },
      { hpBelow: 0.5, rotation: ['owl_storm', 'owl_wing', { art: 'owl_hush', windup: 700 }, 'owl_dive', 'owl_storm', { art: 'owl_hush', windup: 1500 }] },
    ],
  },
  dummy: {
    name: 'トレーニングの人形', rank: 'minion', region: 0, distance: 'mid', training: true,
    hp: 9999, atk: 6, def: 0, spd: 12, brkMax: 120, chain: 3, chainMax: 3,
    color: '#c9b48a',
    phases: [{ hpBelow: 1, rotation: ['d_thrust', 'd_sweep', 'd_wave', 'd_slam', 'd_grab', 'd_home'] }],
  },
};
