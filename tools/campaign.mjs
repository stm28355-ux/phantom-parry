// ボットで冒険を通しで遊ぶ：依頼を順に受け、勝つまで再挑戦し、依頼の間にスキル・鍛冶・装備を整える。
// 依頼ごとに Lv・武器の段・再挑戦の数・時間を出す（4e の釣り合い用）。
// 使い方：node tools/campaign.mjs [--seeds 3] [--profile normal] [--upto r2q5]
import { createBattle, advance } from '../src/core/battle.js';
import { makeBot, PROFILES, HUMAN } from '../src/bots/bot.js';
import { ENEMIES } from '../src/data/enemies.js';
import { REGIONS, findQuest } from '../src/data/regions.js';
import { ARMOR, ACCS } from '../src/data/gear.js';
import { SKILL_TREE } from '../src/data/skills.js';
import {
  newGame, startSortie, battlePlayer, afterBattle, finishQuest, isElite, nextSkill, learnSkill,
  canForge, forge, setStars, canCraft, craft, equipArmor, equipAcc, WEAPON_ORDER,
} from '../src/core/game.js';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : d;
};
const SEEDS = Number(opt('seeds', 3));
const ONLY = opt('profile', null);
const UPTO = opt('upto', null);
const MAX_TRIES = Number(opt('tries', 8));
const STARS = { pro: 3, normal: 2, novice: 1, human: 2 };
const PROF = { ...PROFILES, human: HUMAN }; // 打ちの出来（腕前ごと）

function fight(enemy, player, profile, seed, seen) {
  const st = createBattle({ enemy, player, seen, log: false });
  const bot = makeBot(PROF[profile], seed);
  let now = 0;
  while (!st.result && now < 20 * 60 * 1000) {
    bot.think(st, now);
    advance(st, now + 10, bot.take(now + 10));
    now += 10;
  }
  return { result: st.result ?? 'timeout', hpLeft: st.player.hp, stats: st.stats, ms: Math.round(st.t), seen: st.seen };
}

// 依頼の間：鍛える → 作る → 付ける → スキル
const ACC_PICK = ['moondrop', 'bell', 'anchor', 'collar', 'shell_ear', 'lantern'];
function prepare(g, profile) {
  for (const w of WEAPON_ORDER) {
    if (!g.weapons[w] || !g.equip.weapons.includes(w)) continue;
    for (let t = 6; t > g.weapons[w].tier; t--) {
      if (canForge(g, w, t).ok) {
        forge(g, w, t);
        setStars(g, w, STARS[profile]);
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

function run(profile, seed) {
  const g = newGame();
  const rows = [];
  for (const R of REGIONS) {
    for (const q of R.quests) {
      if (!g.regions.includes(R.id)) break;
      prepare(g, profile);
      const s = startSortie(g, q.id);
      const row = { q: q.id, lv: g.level, tiers: g.equip.weapons.map((w) => g.weapons[w].tier).join('/'), tries: 0, minionMs: [], eliteMs: 0, totalMs: 0, eliteHp: 0, stuck: false };
      let n = 0;
      while (!s.done) {
        const enemy = s.battles[s.i];
        const r = fight(enemy, battlePlayer(g, s), profile, seed * 1000 + n++, g.seen);
        for (const a of r.seen) if (!g.seen.includes(a)) g.seen.push(a);
        row.totalMs += r.ms;
        const elite = isElite(enemy);
        if (elite) row.tries++;
        if (r.result === 'win') {
          if (elite) {
            row.eliteMs = r.ms;
            row.eliteHp = r.hpLeft / s.maxHp;
          } else row.minionMs.push(r.ms);
        }
        afterBattle(s, r);
        if (row.tries > MAX_TRIES) {
          row.stuck = true;
          break;
        }
      }
      if (row.stuck) {
        rows.push(row);
        return rows;
      }
      const out = finishQuest(g, s);
      row.medals = out.newMedals.length;
      row.lvAfter = g.level;
      rows.push(row);
      row.gear = `${g.equip.armor || '-'} ${g.equip.acc.join('+') || '-'} sk${Object.values(g.skills).reduce((x, y) => x + y, 0)}`;
      if (UPTO === q.id) return rows;
    }
  }
  return rows;
}

const profiles = ONLY ? ONLY.split(',') : [...Object.keys(PROFILES), 'human'];
for (const p of profiles) {
  const all = [];
  for (let s = 1; s <= SEEDS; s++) all.push(run(p, s));
  const byQ = {};
  for (const rows of all) for (const r of rows) (byQ[r.q] ??= []).push(r);
  const table = [];
  let total = 0;
  for (const [q, rs] of Object.entries(byQ)) {
    const avg = (f) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
    const mins = rs.flatMap((r) => r.minionMs);
    const f = findQuest(q);
    const elite = f.quest.battles[f.quest.battles.length - 1];
    const tq = avg((r) => r.totalMs) / 60000;
    total += tq;
    table.push({
      依頼: q, 強敵: ENEMIES[elite].name, Lv: avg((r) => r.lv).toFixed(1), 段: rs[0].tiers,
      強敵の挑戦: avg((r) => r.tries).toFixed(1), 詰まり: rs.filter((r) => r.stuck).length,
      雑魚秒: mins.length ? (mins.reduce((a, b) => a + b, 0) / mins.length / 1000).toFixed(0) : '-',
      強敵分: (avg((r) => r.eliteMs) / 60000).toFixed(1), 残HP: Math.round(100 * avg((r) => r.eliteHp)) + '%',
      依頼分: tq.toFixed(1), メダル: avg((r) => r.medals || 0).toFixed(1), 装備: rs[0].gear,
    });
  }
  console.log(`\n■ ${p}（${SEEDS} 回の平均、戦いの時間だけ。合計 ${total.toFixed(0)} 分）`);
  console.table(table);
}
