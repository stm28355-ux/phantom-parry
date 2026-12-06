// テストモードの進み具合（URL の後ろに ?test=名前）。ふつうの記録とは別の所に入り、読み直すと最初の状態に戻る。
// 依頼は本当にクリアした時と同じ計算（finishQuest）で進めるので、経験・素材・開く物は遊んだ時と同じになる。
import { newGame, startSortie, afterBattle, finishQuest, canForge, forge, setStars } from './game.js';
import { REGIONS } from '../data/regions.js';
import { ENEMIES } from '../data/enemies.js';

export const PRESETS = {
  start: { name: 'はじめから', clear: [] },
  r1mid: { name: '地域1 の途中（依頼2つクリア）', clear: ['r1q1', 'r1q2'] },
  r1boss: { name: '地域1 のボスの前（依頼4つクリア）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4'] },
  r2: { name: '地域2 の始め（地域1 クリア・ランス・段2）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5'], forge: [['blade', 2]] },
  r2boss: { name: '地域2 のボスの前（依頼4つクリア）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5', 'r2q1', 'r2q2', 'r2q3', 'r2q4'], forge: [['blade', 2]] },
  r2clear: { name: '地域2 クリア（アックス・段3）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5', 'r2q1', 'r2q2', 'r2q3', 'r2q4', 'r2q5'], forge: [['blade', 2], ['blade', 3], ['lance', 2]] },
};

function artsOf(eid) {
  const out = [];
  for (const P of ENEMIES[eid].phases) for (const r of P.rotation) out.push(typeof r === 'string' ? r : r.art);
  return out;
}

export function makePreset(name) {
  const p = PRESETS[name] || PRESETS.start;
  const g = newGame();
  for (const qid of p.clear) {
    const s = startSortie(g, qid);
    for (let i = 0; i < s.battles.length; i++) afterBattle(s, { result: 'win', hpLeft: s.maxHp, stats: { hit: 0, parry: 4, just: 6, breaks: 1, maxCombo: 12 }, ms: 90000 });
    finishQuest(g, s);
    for (const e of s.battles) for (const a of artsOf(e)) if (!g.seen.includes(a)) g.seen.push(a);
  }
  for (const [w, t] of p.forge || []) {
    if (canForge(g, w, t).ok) {
      forge(g, w, t);
      setStars(g, w, 2);
    }
  }
  g.test = name in PRESETS ? name : 'start';
  return g;
}

export function presetList() {
  return Object.entries(PRESETS).map(([id, p]) => ({ id, name: p.name, regions: REGIONS.length }));
}
