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
      // 段で開く派生（grow）
      swallow: { name: 'ツバメ返し', hitAt: [120, 250], pow: [0.7, 0.8], link: 440, dur: 600, brk: 4, branch: {} },
      bladedance: { name: 'ブレイドダンス', hitAt: [100, 220, 340], pow: [0.6, 0.6, 0.7], link: null, dur: 760, brk: 12, branch: {} },
      moonfall: { name: 'ムーンフォール', hitAt: [260], pow: [1.8], link: 520, dur: 780, brk: 8, branch: {} },
      dawnedge: { name: 'ドーンエッジ', hitAt: [140, 300, 460], pow: [0.9, 0.9, 1.2], link: null, dur: 820, brk: 18, branch: {} },
    },
    cut: [
      { name: 'クイックカット', pow: 1.2, brk: 15, tp: 20 },
      { name: 'カウンターライズ', pow: 1.6, brk: 27, tp: 30 },
      { name: 'ピアシングカット', pow: 2.2, brk: 33, tp: 40 },
    ],
    grow: [
      { tier: 2, from: 'rise', key: 1, to: 'swallow' },
      { tier: 4, from: 'crossedge', key: 2, to: 'bladedance' },
      { tier: 6, from: 'swallow', key: 2, to: 'moonfall' },
      { tier: 7, from: 'crossedge', key: 0, to: 'dawnedge' },
    ],
    trait: { name: '明けの連ね', text: 'ブレードのリンクの幅が広い（前後 ＋30ms）', linkHalf: 30 },
  },
  bow: {
    name: 'ボウ', range: 'far', maxChain: 3, color: '#9fd39a', tpBonus: 2,
    base: ['arrow', 'twin', 'charge'],
    techs: {
      arrow: { name: 'アロー', hitAt: [180], pow: [0.9], link: 440, dur: 600, brk: 0, branch: { 2: 'pinning' } },
      pinning: { name: 'ピンニング', hitAt: [220], pow: [1.6], link: 560, dur: 760, brk: 8, branch: {} },
      twin: { name: 'ツインショット', hitAt: [160, 300], pow: [0.5, 0.5], link: 480, dur: 640, brk: 0, branch: {} },
      charge: { name: 'チャージ', hitAt: [420], pow: [1.8], link: null, dur: 860, brk: 6, branch: {} },
      rain: { name: 'アローレイン', hitAt: [140, 240, 340], pow: [0.45, 0.45, 0.5], link: 520, dur: 700, brk: 4, tp: 4, branch: {} },
      flare: { name: 'フレアアロー', hitAt: [240], pow: [2.0], link: null, dur: 800, brk: 8, tp: 8, branch: {} },
      starshot: { name: 'スターショット', hitAt: [320], pow: [2.1], link: null, dur: 820, brk: 10, tp: 6, branch: {} },
      dawnarrow: { name: 'ドーンアロー', hitAt: [360, 500], pow: [1.3, 1.3], link: null, dur: 900, brk: 14, tp: 10, branch: {} },
    },
    cut: [
      { name: 'スナップショット', pow: 1.0, brk: 12, tp: 20 },
      { name: 'ダブルスナップ', pow: 1.4, brk: 18, tp: 30 },
      { name: 'ヘビーアロー', pow: 2.0, brk: 27, tp: 40 },
    ],
    grow: [
      { tier: 2, from: 'twin', key: 1, to: 'rain' },
      { tier: 4, from: 'pinning', key: 0, to: 'flare' },
      { tier: 6, from: 'rain', key: 2, to: 'starshot' },
      { tier: 7, from: 'pinning', key: 2, to: 'dawnarrow' },
    ],
    trait: { name: '朝焼けの弦', text: 'ボウのカットインの TP が 10 少ない', cutTp: 10 },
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
      whirlspear: { name: '旋風突き', hitAt: [160, 320], pow: [0.7, 0.8], link: 480, dur: 660, brk: 6, branch: {} },
      halberd: { name: 'ハルバード', hitAt: [300], pow: [2.2], link: null, dur: 840, brk: 12, branch: {} },
      meteorlance: { name: '流星突き', hitAt: [340], pow: [2.4], link: null, dur: 860, brk: 12, branch: {} },
      dawnspear: { name: 'ドーンスピア', hitAt: [200, 360, 520], pow: [1.0, 1.0, 1.2], link: null, dur: 860, brk: 16, branch: {} },
    },
    cut: [
      { name: 'ストップスラスト', pow: 1.1, brk: 15, tp: 20 },
      { name: 'ポールヴォルト', pow: 1.5, brk: 21, tp: 30 },
      { name: 'スパイラル', pow: 2.1, brk: 30, tp: 40 },
    ],
    grow: [
      { tier: 2, from: 'swing', key: 1, to: 'whirlspear' },
      { tier: 4, from: 'reap', key: 2, to: 'halberd' },
      { tier: 6, from: 'vault', key: 2, to: 'meteorlance' },
      { tier: 7, from: 'poke2', key: 1, to: 'dawnspear' },
    ],
    trait: { name: '夜明けの穂先', text: 'ランスの派生の技（つないで出る技）の威力 ＋15%', derMul: 0.15 },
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
      axethrow: { name: 'アックスブーメラン', hitAt: [200, 560], pow: [1.1, 1.1], link: null, dur: 820, brk: 10, branch: {} },
      earthsplit: { name: '大地割り', hitAt: [380], pow: [2.6], link: null, dur: 940, brk: 22, branch: {} },
      twinaxe: { name: '双斧', hitAt: [180, 360], pow: [1.2, 1.2], link: 520, dur: 820, brk: 16, branch: {} },
      dawncrush: { name: 'ドーンクラッシュ', hitAt: [320, 540], pow: [2.0, 1.1], link: null, dur: 940, brk: 26, branch: {} },
    },
    cut: [
      { name: 'ヘヴィカウンター', pow: 1.4, brk: 24, tp: 20 },
      { name: 'グラウンドスマッシュ', pow: 1.9, brk: 36, tp: 30 },
      { name: 'ギガントクラッシュ', pow: 2.6, brk: 48, tp: 40 },
    ],
    grow: [
      { tier: 2, from: 'chop', key: 1, to: 'axethrow' },
      { tier: 4, from: 'cleave', key: 2, to: 'earthsplit' },
      { tier: 6, from: 'cleave', key: 0, to: 'twinaxe' },
      { tier: 7, from: 'chop', key: 2, to: 'dawncrush' },
    ],
    trait: { name: '日の出の重さ', text: 'アックスの技とカットインのブレイク ＋30%', brkMul: 0.3 },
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
    mend: { name: 'ヒール', hitAt: [300], pow: [0.5], heal: 0.05, link: 520, dur: 700, brk: 0, branch: { 1: 'bless' } },
    bless: { name: 'ブレス', hitAt: [300], pow: [0.6], heal: 0.06, link: null, dur: 760, brk: 0, branch: {} },
    comet: { name: 'コメット', hitAt: [460], pow: [2.0], link: null, dur: 900, brk: 8, branch: {} },
    drain: { name: 'ドレイン', hitAt: [240], pow: [1.2], heal: 0.025, link: null, dur: 700, brk: 4, branch: {} },
    sanctum: { name: 'サンクタム', hitAt: [360], pow: [1.5], heal: 0.03, link: null, dur: 820, brk: 8, branch: {} },
    starfall: { name: 'スターフォール', hitAt: [200, 330, 460], pow: [0.6, 0.6, 0.7], link: null, dur: 760, brk: 8, branch: {} },
    dawnnova: { name: 'ドーンノヴァ', hitAt: [380, 560], pow: [1.5, 1.2], link: null, dur: 900, brk: 16, branch: {} },
  },
  cut: [
    { name: 'スターカット', pow: 1.5, brk: 21, tp: 20 },
    { name: 'ムーンヒール', pow: 1.1, brk: 18, tp: 30, heal: 0.03 },
    { name: 'メテオ', pow: 2.8, brk: 45, tp: 40 },
  ],
  grow: [
    { tier: 2, from: 'spark', key: 1, to: 'drain' },
    { tier: 4, from: 'mend', key: 2, to: 'sanctum' },
    { tier: 6, from: 'mend', key: 0, to: 'starfall' },
    { tier: 7, from: 'spark', key: 2, to: 'dawnnova' },
  ],
  trait: { name: '朝の祈り', text: 'ワンドのカットインで HP を最大の 3% 回復', cutHeal: 0.03 },
};

// 段で開く派生：grow の { tier, from, key, to } は「段 tier 以上なら、from の技からキー key でつなぐと to になる」。
// 前の派生（branch）や、キーの最初の技へのつなぎを上書きする。段7 は最後の派生と特性（trait）
export function branchOf(w, nodeId, tier = 1) {
  const W = WEAPONS[w];
  const b = { ...(W.techs[nodeId]?.branch || {}) };
  for (const g of W.grow || []) if (g.from === nodeId && g.tier <= tier) b[g.key] = g.to;
  return b;
}
export const TRAIT_TIER = 7;
export function traitOf(w, tier) {
  return tier >= TRAIT_TIER ? WEAPONS[w].trait || null : null;
}

// 一番強い道（ボットと、装備の画面のおすすめ）：キーの並び。回復の技は数えない
const routeCache = new Map();
export function bestRoute(w, tier = 1, chainMax) {
  const W = WEAPONS[w];
  const max = chainMax ?? W.maxChain;
  const key = `${w}:${tier}:${max}`;
  if (routeCache.has(key)) return routeCache.get(key);
  let best = { score: -1, keys: [] };
  const score = (N) => (N.heal ? 0 : N.pow.reduce((a, b) => a + b, 0)) + N.brk / 30 + (N.tp || 0) / 40;
  const walk = (id, keys, sc) => {
    const N = W.techs[id];
    const s2 = sc + score(N) * (1 + 0.04 * keys.length);
    if (s2 > best.score) best = { score: s2, keys: keys.slice() };
    if (N.link == null || keys.length >= max) return;
    const br = branchOf(w, id, tier);
    for (let k = 0; k < 3; k++) walk(br[k] || W.base[k], [...keys, k], s2);
  };
  for (let k = 0; k < 3; k++) {
    if (W.techs[W.base[k]].heal) continue;
    walk(W.base[k], [k], 0);
  }
  routeCache.set(key, best.keys);
  return best.keys;
}

// フィナーレ（大技）。TP 100、自分の番に1回。
export const FINALE = { name: 'フィナーレ', hitAt: [900], pow: [5], dur: 1300, brk: 30 };

// 得意の距離からのずれで威力が変わる（0 段・1 段・2 段）
export const RANGE_MUL = [1, 0.8, 0.6];

export function rangeMul(weaponRange, enemyDistance) {
  const d = Math.abs(RANGE.indexOf(weaponRange) - RANGE.indexOf(enemyDistance));
  return RANGE_MUL[d] ?? 0.6;
}
