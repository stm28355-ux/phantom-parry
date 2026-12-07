// ボットで冒険を通しで遊ぶ：依頼を順に受け、勝つまで再挑戦し、依頼の間にスキル・鍛冶・装備を整える。
// 依頼ごとに Lv・武器の段・再挑戦の数・時間を出す（4e の釣り合い用）。
// 使い方：node tools/campaign.mjs [--seeds 3] [--profile normal] [--upto r2q5]
import fs from 'node:fs';
import { createBattle, advance } from '../src/core/battle.js';
import { makeBot, PROFILES, HUMAN } from '../src/bots/bot.js';
import { ENEMIES } from '../src/data/enemies.js';
import { REGIONS, findQuest } from '../src/data/regions.js';
import { autoPrepare } from '../src/core/presets.js';
import {
  newGame, startSortie, battlePlayer, afterBattle, finishQuest, isElite,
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
const PAIR = opt('pair', null)?.split(','); // 武器の組（例：lance,axe）。開いた物から付け替える（持ち替えの釣り合い）
const JSON_OUT = opt('json', null); // 依頼ごとの強敵の秒を書き出す（メダルの時間を決める）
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


function run(profile, seed) {
  const g = newGame();
  const rows = [];
  for (const R of REGIONS) {
    for (const q of R.quests) {
      if (!g.regions.includes(R.id)) break;
      if (PAIR) {
        const owned = PAIR.filter((w) => g.weapons[w]);
        const fill = ['blade', 'bow'].filter((w) => !owned.includes(w));
        g.equip.weapons = [...owned, ...fill].slice(0, 2);
      }
      autoPrepare(g, STARS[profile]);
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
  if (PAIR) console.log('武器の組：' + PAIR.join('+'));
  console.table(table);
  if (JSON_OUT) {
    const out = {};
    for (const [q, rs] of Object.entries(byQ)) out[q] = Math.round(rs.reduce((a, r) => a + r.eliteMs, 0) / rs.length / 1000);
    fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 1));
  }
}
