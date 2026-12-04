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
      { name: 'クイックカット', pow: 1.2, brk: 10, tp: 20 },
      { name: 'カウンターライズ', pow: 1.6, brk: 18, tp: 30 },
      { name: 'ピアシングカット', pow: 2.2, brk: 22, tp: 40 },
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
      { name: 'スナップショット', pow: 1.0, brk: 8, tp: 20 },
      { name: 'ダブルスナップ', pow: 1.4, brk: 12, tp: 30 },
      { name: 'ヘビーアロー', pow: 2.0, brk: 18, tp: 40 },
    ],
  },
};

// フィナーレ（大技）。TP 100、自分の番に1回。
export const FINALE = { name: 'フィナーレ', hitAt: [900], pow: [5], dur: 1300, brk: 30 };

// 得意の距離からのずれで威力が変わる（0 段・1 段・2 段）
export const RANGE_MUL = [1, 0.8, 0.6];

export function rangeMul(weaponRange, enemyDistance) {
  const d = Math.abs(RANGE.indexOf(weaponRange) - RANGE.indexOf(enemyDistance));
  return RANGE_MUL[d] ?? 0.6;
}
