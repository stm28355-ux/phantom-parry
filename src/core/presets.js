// テストモードの進み具合（メダルは取っていない・装備とスキルはボットの通しと同じ支度）（URL の後ろに ?test=名前）。ふつうの記録とは別の所に入り、読み直すと最初の状態に戻る。
// 依頼は本当にクリアした時と同じ計算（finishQuest）で進めるので、経験・素材・開く物は遊んだ時と同じになる。
import {
  newGame, startSortie, afterBattle, finishQuest, canForge, forge, setStars, nextSkill, learnSkill, canCraft, craft, equipArmor, equipAcc, WEAPON_ORDER,
} from './game.js';
import { ARMOR } from '../data/gear.js';
import { REGIONS } from '../data/regions.js';
import { ENEMIES } from '../data/enemies.js';

const R1 = ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5'];
const R2 = [...R1, 'r2q1', 'r2q2', 'r2q3', 'r2q4', 'r2q5'];
const R3 = [...R2, 'r3q1', 'r3q2', 'r3q3', 'r3q4', 'r3q5'];
const R4 = [...R3, 'r4q1', 'r4q2', 'r4q3', 'r4q4', 'r4q5'];
const R5 = [...R4, 'r5q1', 'r5q2', 'r5q3', 'r5q4', 'r5q5'];
export const PRESETS = {
  start: { name: 'はじめから', clear: [] },
  r1mid: { name: '地域1 の途中（依頼2つクリア）', clear: ['r1q1', 'r1q2'] },
  r1boss: { name: '地域1 のボスの前（依頼4つクリア）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4'] },
  r2: { name: '地域2 の始め（地域1 クリア）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5'], forge: [['blade', 2]] },
  r2boss: { name: '地域2 のボスの前（依頼4つクリア）', clear: ['r1q1', 'r1q2', 'r1q3', 'r1q4', 'r1q5', 'r2q1', 'r2q2', 'r2q3', 'r2q4'], forge: [['blade', 2]] },
  r2clear: { name: '地域2 クリア', clear: R2, forge: [['blade', 2], ['blade', 3], ['lance', 2]] },
  r3: { name: '地域3 の始め（地域2 クリア）', clear: R2, forge: [['blade', 3], ['lance', 2]] },
  r3boss: { name: '地域3 のボスの前（依頼4つクリア）', clear: [...R2, 'r3q1', 'r3q2', 'r3q3', 'r3q4'], forge: [['blade', 3], ['lance', 2]] },
  r3clear: { name: '地域3 クリア', clear: R3, forge: [['blade', 4], ['lance', 3], ['wand', 2]] },
  r4: { name: '地域4 の始め（地域3 クリア）', clear: R3 },
  r4boss: { name: '地域4 のボスの前（依頼4つクリア）', clear: [...R3, 'r4q1', 'r4q2', 'r4q3', 'r4q4'] },
  r4clear: { name: '地域4 クリア', clear: R4 },
  r5: { name: '地域5 の始め（地域4 クリア）', clear: R4 },
  r5boss: { name: '地域5 のボスの前（依頼4つクリア）', clear: [...R4, 'r5q1', 'r5q2', 'r5q3', 'r5q4'] },
  r5clear: { name: '地域5 クリア', clear: R5 },
  r6: { name: '地域6 の始め（地域5 クリア）', clear: R5 },
  r6boss: { name: 'ラスボスの前（依頼4つクリア）', clear: [...R5, 'r6q1', 'r6q2', 'r6q3', 'r6q4'] },
  r6clear: { name: 'ラスボスを倒した後', clear: [...R5, 'r6q1', 'r6q2', 'r6q3', 'r6q4', 'r6q5'] },
  r7bell: { name: '裏ボス ベルノワールの前（ディープ Ⅱ まで）', clear: [...R5, 'r6q1', 'r6q2', 'r6q3', 'r6q4', 'r6q5', 'r7q1', 'r7q2'] },
  r7last: { name: '裏ボス ファントムの前（連戦まで）', clear: [...R5, 'r6q1', 'r6q2', 'r6q3', 'r6q4', 'r6q5', 'r7q1', 'r7q2', 'r7h1', 'r7q3', 'r7q4', 'r7q5'] },
};

function artsOf(eid) {
  const out = [];
  for (const P of ENEMIES[eid].phases) for (const r of P.rotation) out.push(typeof r === 'string' ? r : r.art);
  return out;
}

// 依頼の間の支度（ボットの通しとテストモード）：鍛える（★ stars）→ 作る → 付ける → スキル
const ACC_PICK = ['moondrop', 'bell', 'anchor', 'collar', 'shell_ear', 'lantern', 'chime_pendant', 'pendulum', 'hourglass', 'frost_ring', 'aurora_brooch', 'hearth', 'lynx_lens', 'silver_bell', 'cracked_mirror', 'sleep_cap', 'baku_charm'];
export function autoPrepare(g, stars) {
  for (const w of WEAPON_ORDER) {
    if (!g.weapons[w] || !g.equip.weapons.includes(w)) continue;
    for (let t = 7; t > g.weapons[w].tier; t--) {
      if (canForge(g, w, t).ok) {
        forge(g, w, t);
        setStars(g, w, stars);
        break;
      }
    }
  }
  for (const id of Object.keys(ARMOR)) if (canCraft(g, 'armor', id).ok) craft(g, 'armor', id);
  for (const id of ACC_PICK) if (canCraft(g, 'acc', id).ok) craft(g, 'acc', id);
  const bestArmor = g.owned.armor.slice().sort((a, b) => score(ARMOR[b].mod) - score(ARMOR[a].mod))[0];
  if (bestArmor && g.equip.armor !== bestArmor) equipArmor(g, bestArmor);
  const want = ACC_PICK.filter((a) => g.owned.acc.includes(a)).slice(0, 2);
  for (const a of g.equip.acc.slice()) if (!want.includes(a)) equipAcc(g, a);
  for (const a of want) if (!g.equip.acc.includes(a)) equipAcc(g, a);
  // スキル：いちばん安い次のノードから（同じなら 守り・連撃・見切り・足さばき）
  const order = ['guard', 'chain', 'eye', 'foot'];
  for (;;) {
    const c = order.map((d) => ({ d, n: nextSkill(g, d) })).filter((x) => x.n && x.n.cost <= g.sp).sort((a, b) => a.n.cost - b.n.cost);
    if (!c.length || !learnSkill(g, c[0].d)) break;
  }
}
const score = (m) => (m.hp || 0) + 6 * (m.def || 0);

export function makePreset(name) {
  const p = PRESETS[name] || PRESETS.start;
  const g = newGame();
  for (const qid of p.clear) {
    const s = startSortie(g, qid);
    for (let i = 0; i < s.battles.length; i++) afterBattle(s, { result: 'win', hpLeft: s.maxHp, stats: { hit: 1, parry: 0, just: 6, breaks: 1, maxCombo: 12 }, ms: 600000 });
    finishQuest(g, s);
    // メダルは取らずに残す（試す人が取れる）。素材だけ、ふつうに遊んだ分（メダル2つ＝地域の素材 4）を足す。武器2本を鍛えられる
    const reg = REGIONS.find((r) => r.quests.some((q) => q.id === qid));
    g.mats[reg.material] = (g.mats[reg.material] || 0) + 4;
    autoPrepare(g, 2); // ふつうに遊んだ時の持ち物（ボットの通しと同じ支度、★2）
    for (const e of s.battles) for (const a of artsOf(e)) if (!g.seen.includes(a)) g.seen.push(a);
    for (const e of s.battles) if (!g.met.includes(e)) g.met.push(e);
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
