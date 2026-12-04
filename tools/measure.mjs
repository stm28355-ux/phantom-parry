// ボットで測る：敵ごと・腕前ごとの勝率・時間・受けたダメージ・結果の内訳
// 使い方：node tools/measure.mjs [敵…] [--n 20]
import { runBattle, PROFILES } from '../src/bots/bot.js';
import { ENEMIES } from '../src/data/enemies.js';

const args = process.argv.slice(2);
const nIdx = args.indexOf('--n');
const N = nIdx >= 0 ? Number(args[nIdx + 1]) : 20;
const names = args.filter((a, i) => !a.startsWith('--') && (nIdx < 0 || i !== nIdx + 1));
const enemies = names.length ? names : Object.keys(ENEMIES).filter((id) => !ENEMIES[id].training);

const rows = [];
for (const enemy of enemies) {
  for (const profile of Object.keys(PROFILES)) {
    let win = 0, ms = 0, taken = 0, hp = 0;
    const sum = { just: 0, step: 0, parry: 0, guard: 0, hit: 0, cut: 0, link: 0, linkMiss: 0, breaks: 0, turns: 0 };
    for (let s = 1; s <= N; s++) {
      const r = runBattle({ enemy, profile, seed: s });
      if (r.result === 'win') win++;
      ms += r.ms;
      taken += r.stats.dmgTaken;
      hp += r.hpLeft;
      for (const k of Object.keys(sum)) sum[k] += r.stats[k];
    }
    const recv = sum.just + sum.step + sum.parry + sum.guard + sum.hit;
    const pct = (x) => Math.round((100 * x) / Math.max(1, recv)) + '%';
    rows.push({
      敵: ENEMIES[enemy].name, 腕前: profile, 勝率: Math.round((100 * win) / N) + '%',
      秒: (ms / N / 1000).toFixed(1), 被ダメ: Math.round(taken / N), 残HP: Math.round(hp / N),
      ジャスト: pct(sum.just), ステップ: pct(sum.step), パリィ: pct(sum.parry), ガード: pct(sum.guard), 被弾: pct(sum.hit),
      カット: (sum.cut / N).toFixed(1), リンク: (sum.link / N).toFixed(1), 外れ: (sum.linkMiss / N).toFixed(1), ブレイク: (sum.breaks / N).toFixed(1), 番: (sum.turns / N).toFixed(1),
    });
  }
}
console.table(rows);
