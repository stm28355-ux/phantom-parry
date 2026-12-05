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
  // 地域1 ララバイウッド：スラスト・スイープ。突きと薙ぎが1つのアーツに混ざる、間が揺れる（タ・タタン）
  moth_flutter: { name: 'ひらひら粉', kind: 'sweep', windup: 750, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 300 },
  moth_dust: { name: 'ねむり粉', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 350, lanes: 'aim', pow: 0.8 }], after: 300 },
  moth_mix: { name: 'まどろみの舞', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 420, lanes: 'aim2', kind: 'sweep', pow: 0.8 }], gap: 900 },
  cap_bounce: { name: 'ぽよん', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 300 },
  cap_rhythm: { name: 'タ・タタン', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.7 }, { at: 440, lanes: 'aim', pow: 0.7 }, { at: 600, lanes: 'aim', pow: 0.7 }], after: 350 },
  cap_pillow: { name: 'まくら投げ', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: 'aim2', pow: 1.1 }], gap: 900 },
  wolf_bite: { name: 'ねむり牙', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1.2 }], after: 300 },
  wolf_claw: { name: 'あくび爪', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 320, lanes: 'aim2', kind: 'sweep', pow: 1 }], after: 350 },
  wolf_howl: { name: '遠吠え', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 400, lanes: [1, 2], pow: 1 }, { at: 560, lanes: 'aim', kind: 'thrust', pow: 1 }], gap: 900 },
  witch_note: { name: '子守唄の音符', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim', pow: 0.9 }], after: 300 },
  witch_lull: { name: 'ララバイ', kind: 'sweep', windup: 950, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 380, lanes: [1, 2], pow: 1 }, { at: 760, lanes: [0, 1], pow: 1 }], gap: 900 },
  witch_cradle: { name: 'ゆりかごの針', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim2', kind: 'sweep', pow: 0.9 }, { at: 450, lanes: 'aim', pow: 0.9 }], after: 350 },
  witch_eye: { name: 'ねむりの瞳', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.3 }], gap: 900 },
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
  sleepmoth: {
    name: 'スリープモス', rank: 'minion', region: 1, distance: 'far',
    hp: 900, atk: 11, def: 0, spd: 10, brkMax: 100, chain: 1, chainMax: 2,
    color: '#d9b8f0',
    phases: [{ hpBelow: 1, rotation: ['moth_flutter', 'moth_dust', 'moth_flutter', 'moth_mix'] }],
  },
  pillowcap: {
    name: 'ピロウキャップ', rank: 'minion', region: 1, distance: 'far',
    hp: 1040, atk: 12, def: 1, spd: 8, brkMax: 110, chain: 1, chainMax: 2,
    color: '#f0c8a8',
    phases: [{ hpBelow: 1, rotation: ['cap_bounce', 'cap_rhythm', 'cap_pillow', { art: 'cap_bounce', windup: 1200 }] }],
  },
  slumberwolf: {
    name: 'スランバーウルフ', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 4 },
    hp: 3000, atk: 15, def: 2, spd: 12, brkMax: 170, chain: 2, chainMax: 3,
    color: '#8f9bd0',
    phases: [
      { hpBelow: 1, rotation: ['wolf_bite', 'wolf_claw', { art: 'wolf_bite', windup: 1200 }, 'wolf_howl'] },
      { hpBelow: 0.5, rotation: ['wolf_claw', 'wolf_bite', 'wolf_howl', { art: 'wolf_claw', windup: 1100 }, 'wolf_bite'] },
    ],
  },
  hushowl_x: {
    name: '荒ぶるハッシュアウル', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 3 },
    hp: 3300, atk: 16, def: 2, spd: 15, brkMax: 180, chain: 2, chainMax: 3,
    color: '#5f9fd0',
    phases: [
      { hpBelow: 1, rotation: ['owl_dive', 'owl_storm', { art: 'owl_hush', windup: 900 }, 'owl_wing', 'owl_dive'] },
      { hpBelow: 0.5, rotation: ['owl_storm', { art: 'owl_hush', windup: 600 }, 'owl_wing', 'owl_storm', { art: 'owl_hush', windup: 1500 }] },
    ],
  },
  slumberwolf_x: {
    name: '荒ぶるスランバーウルフ', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 3 },
    hp: 3500, atk: 17, def: 3, spd: 15, brkMax: 190, chain: 2, chainMax: 4,
    color: '#6f7fc0',
    phases: [
      { hpBelow: 1, rotation: ['wolf_claw', 'wolf_howl', { art: 'wolf_bite', windup: 1300 }, 'wolf_claw'] },
      { hpBelow: 0.5, rotation: ['wolf_howl', 'wolf_claw', { art: 'wolf_bite', windup: 500 }, 'wolf_howl', 'wolf_bite'] },
    ],
  },
  hummingwitch: {
    name: 'ハミングウィッチ', rank: 'boss', region: 1, distance: 'far', drowse: { every: 3 },
    hp: 4400, atk: 16, def: 3, spd: 13, brkMax: 220, chain: 2, chainMax: 4,
    color: '#c69cff',
    phases: [
      { hpBelow: 1, rotation: ['witch_note', 'witch_lull', 'witch_note', 'witch_cradle'] },
      { hpBelow: 0.66, rotation: ['witch_cradle', 'witch_eye', 'witch_note', 'witch_lull', { art: 'witch_cradle', windup: 1200 }] },
      { hpBelow: 0.33, rotation: ['witch_lull', 'witch_cradle', 'witch_eye', { art: 'witch_note', windup: 450 }, 'witch_cradle', 'witch_eye'] },
    ],
  },
  dummy: {
    name: 'トレーニングの人形', rank: 'minion', region: 0, distance: 'mid', training: true,
    hp: 9999, atk: 6, def: 0, spd: 12, brkMax: 120, chain: 3, chainMax: 3,
    color: '#c9b48a',
    phases: [{ hpBelow: 1, rotation: ['d_thrust', 'd_sweep', 'd_wave', 'd_slam', 'd_grab', 'd_home'] }],
  },
};
