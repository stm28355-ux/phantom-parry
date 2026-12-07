// 武器と技。技は「ノード」：base はキーごとの最初の技、branch は「リンクでそのキーを押したら何になるか」。
// hitAt：技を始めてから当たるまでの ms（複数可、pow は当たりごと）。link：つなぎ目の真ん中の ms（なければつなげない）。
// dur：技の長さ。brk：ブレイクの値（締めの技と派生だけ）。cut：カットイン（ギャップで同じキー）。
// link が null の技は締め（そこでコンボが止まる）。同じキーの連打より派生の道が強くなるように。

export const RANGE = ['near', 'mid', 'far'];

export const WEAPONS = {
  blade: {
    name: 'ブレード', range: 'near', maxChain: 4, color: '#e8d27a',
    base: ['slash', 'rise', 'pierce'],
    techs: {
      slash: { name: 'スラッシュ', hitAt: [130], pow: [1.0], link: 400, dur: 560, brk: 0, branch: { 0: 'slash2' } },
      slash2: { name: 'リターン', hitAt: [130], pow: [1.1], link: 400, dur: 560, brk: 0, branch: { 1: 'crossedge' } },
      crossedge: { name: 'クロスエッジ', hitAt: [120, 260], pow: [1.0, 1.2], link: 520, dur: 700, brk: 6, branch: {} },
      rise: { name: 'ライズ', hitAt: [160], pow: [1.2], link: 460, dur: 620, brk: 0, branch: {} },
      pierce: { name: 'ピアス', hitAt: [230], pow: [1.6], link: null, dur: 720, brk: 8, branch: {} },
    },
    cut: [
      { name: 'クイックカット', pow: 1.2, brk: 15, tp: 20 },
      { name: 'カウンターライズ', pow: 1.6, brk: 27, tp: 30 },
      { name: 'ピアシングカット', pow: 2.2, brk: 33, tp: 40 },
    ],
  },
  bow: {
    name: 'ボウ', range: 'far', maxChain: 3, color: '#9fd39a', tpBonus: 2,
    base: ['arrow', 'twin', 'charge'],
    techs: {
      arrow: { name: 'アロー', hitAt: [180], pow: [0.9], link: 440, dur: 600, brk: 0, branch: { 2: 'pinning' } },
      pinning: { name: 'ピンニング', hitAt: [220], pow: [1.6], link: 560, dur: 760, brk: 8, branch: {} },
      twin: { name: 'ツインショット', hitAt: [160, 300], pow: [0.5, 0.5], link: 480, dur: 640, brk: 0, branch: {} },
      charge: { name: 'チャージ', hitAt: [420], pow: [1.8], link: null, dur: 860, brk: 6, branch: {} },
    },
    cut: [
      { name: 'スナップショット', pow: 1.0, brk: 12, tp: 20 },
      { name: 'ダブルスナップ', pow: 1.4, brk: 18, tp: 30 },
      { name: 'ヘビーアロー', pow: 2.0, brk: 27, tp: 40 },
    ],
  },
  lance: {
    name: 'ランス', range: 'mid', maxChain: 3, color: '#cfe0ff',
    base: ['poke', 'swing', 'lunge'],
    techs: {
      poke: { name: 'ポーク', hitAt: [140], pow: [0.9], link: 420, dur: 580, brk: 0, branch: { 0: 'poke2', 1: 'reap' } },
      poke2: { name: 'ダブルポーク', hitAt: [120, 240], pow: [0.6, 0.6], link: 480, dur: 640, brk: 0, branch: { 2: 'skewer' } },
      reap: { name: 'なぎ払い', hitAt: [180], pow: [1.3], link: 500, dur: 680, brk: 6, branch: {} },
      skewer: { name: 'スキュワー', hitAt: [260], pow: [1.9], link: null, dur: 820, brk: 10, branch: {} },
      swing: { name: 'ハイスイング', hitAt: [200], pow: [1.2], link: 460, dur: 640, brk: 0, branch: { 0: 'vault' } },
      vault: { name: 'ボルト', hitAt: [300], pow: [1.5], link: 500, dur: 760, brk: 8, branch: {} },
      lunge: { name: 'ランジ', hitAt: [240], pow: [1.7], link: null, dur: 780, brk: 8, branch: {} },
    },
    cut: [
      { name: 'ストップスラスト', pow: 1.1, brk: 15, tp: 20 },
      { name: 'ポールヴォルト', pow: 1.5, brk: 21, tp: 30 },
      { name: 'スパイラル', pow: 2.1, brk: 30, tp: 40 },
    ],
  },
  axe: {
    name: 'アックス', range: 'near', maxChain: 2, color: '#ff8f6b',
    base: ['chop', 'cleave', 'quake'],
    techs: {
      chop: { name: 'チョップ', hitAt: [220], pow: [1.4], link: 520, dur: 760, brk: 4, branch: { 0: 'chop2', 2: 'crush' } },
      chop2: { name: 'ダブルチョップ', hitAt: [200, 380], pow: [1.0, 1.0], link: null, dur: 760, brk: 8, branch: {} },
      crush: { name: 'クラッシュ', hitAt: [320], pow: [2.3], link: null, dur: 900, brk: 18, branch: {} },
      cleave: { name: 'クリーヴ', hitAt: [260], pow: [1.6], link: 560, dur: 800, brk: 10, branch: { 1: 'whirl' } },
      whirl: { name: 'ワールウィンド', hitAt: [200, 400, 600], pow: [0.8, 0.8, 0.8], link: null, dur: 900, brk: 14, branch: {} },
      quake: { name: 'クエイク', hitAt: [400], pow: [2.0], link: null, dur: 900, brk: 16, branch: {} },
    },
    cut: [
      { name: 'ヘヴィカウンター', pow: 1.4, brk: 24, tp: 20 },
      { name: 'グラウンドスマッシュ', pow: 1.9, brk: 36, tp: 30 },
      { name: 'ギガントクラッシュ', pow: 2.6, brk: 48, tp: 40 },
    ],
  },
};

// ワンド（地域3 のボスで開く）：ファー。コンボは2段と短いが、カットインが強い。K の道は回復（heal＝最大 HP の割合）
WEAPONS.wand = {
  name: 'ワンド', range: 'far', maxChain: 2, color: '#6fe6c8',
  base: ['spark', 'mend', 'comet'],
  techs: {
    spark: { name: 'スパーク', hitAt: [200], pow: [1.0], link: 460, dur: 620, brk: 0, branch: { 0: 'twinspark', 2: 'nova' } },
    twinspark: { name: 'ツインスパーク', hitAt: [160, 320], pow: [0.75, 0.75], link: null, dur: 640, brk: 4, branch: {} },
    nova: { name: 'ノヴァ', hitAt: [380], pow: [1.8], link: null, dur: 820, brk: 10, branch: {} },
    mend: { name: 'ヒール', hitAt: [300], pow: [0.5], heal: 0.08, link: 520, dur: 700, brk: 0, branch: { 1: 'bless' } },
    bless: { name: 'ブレス', hitAt: [300], pow: [0.6], heal: 0.1, link: null, dur: 760, brk: 0, branch: {} },
    comet: { name: 'コメット', hitAt: [460], pow: [2.0], link: null, dur: 900, brk: 8, branch: {} },
  },
  cut: [
    { name: 'スターカット', pow: 1.5, brk: 21, tp: 20 },
    { name: 'ムーンヒール', pow: 1.1, brk: 18, tp: 30, heal: 0.15 },
    { name: 'メテオ', pow: 2.8, brk: 45, tp: 40 },
  ],
};

// フィナーレ（大技）。TP 100、自分の番に1回。
export const FINALE = { name: 'フィナーレ', hitAt: [900], pow: [5], dur: 1300, brk: 30 };

// 得意の距離からのずれで威力が変わる（0 段・1 段・2 段）
export const RANGE_MUL = [1, 0.8, 0.6];

export function rangeMul(weaponRange, enemyDistance) {
  const d = Math.abs(RANGE.indexOf(weaponRange) - RANGE.indexOf(enemyDistance));
  return RANGE_MUL[d] ?? 0.6;
}
