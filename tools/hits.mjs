// 1体の敵と4回戦い、どのアーツで当たった（ガード・被弾）かを数える。避けようのない並びを探す用。
// 使い方：node tools/hits.mjs 敵の id [pro|normal|novice]（自分は地域5 くらいの強さ）
import { createBattle, advance } from '../src/core/battle.js';
import { makeBot, PROFILES } from '../src/bots/bot.js';
const enemy = process.argv[2] || 'mirrorqueen';
const prof = PROFILES[process.argv[3] || 'normal'];
const tally = {};
for (let seed = 1; seed <= 4; seed++) {
  const st = createBattle({ enemy, player: { hp: 380, atk: 34, def: 26, spd: 16, read: 3, weapons: ['axe', 'blade'], tierMul: { axe: 1.8, blade: 1.8 } }, log: true });
  const bot = makeBot(prof, seed);
  let now = 0;
  while (!st.result && now < 15 * 60000) {
    bot.think(st, now);
    advance(st, now + 10, bot.take(now + 10));
    now += 10;
    for (const ev of st.events) if (ev.type === 'outcome') { const k = ev.art + (ev.outcome === 'hit' || ev.outcome === 'guard' ? ':' + ev.outcome : ''); tally[k] = (tally[k] || 0) + 1; }
    st.events.length = 0;
  }
  console.log(seed, st.result, Math.round(st.t / 1000) + 's', 'hp', st.player.hp);
}
console.log(Object.entries(tally).filter(([k]) => k.includes(':')).sort());
