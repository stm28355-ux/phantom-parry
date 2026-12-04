import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findClean, runBattle, makeBot, mulberry32 } from '../src/bots/bot.js';
import { ENEMIES } from '../src/data/enemies.js';

test('どの敵のどの並びも、無傷で受けきれる押し方がある', () => {
  for (const [id, e] of Object.entries(ENEMIES)) {
    e.phases.forEach((P, phase) => {
      for (let rot = 0; rot < P.rotation.length; rot++) {
        const r = findClean(id, { phase, rot });
        assert.ok(r.ok, `${id} 段${phase} 並び${rot} に逃げ道がない`);
      }
    });
  }
});

test('乱数は種で決まる', () => {
  const a = mulberry32(7);
  const b = mulberry32(7);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
  const r1 = runBattle({ enemy: 'dozelamb', profile: 'normal', seed: 3 });
  const r2 = runBattle({ enemy: 'dozelamb', profile: 'normal', seed: 3 });
  assert.deepEqual(r1, r2);
});

test('ボット：うまい人とふつうの人は地域1の敵に勝てる', () => {
  for (const enemy of ['dozelamb', 'hushowl']) {
    for (const profile of ['pro', 'normal']) {
      let win = 0;
      const N = 8;
      for (let s = 1; s <= N; s++) if (runBattle({ enemy, profile, seed: s }).result === 'win') win++;
      assert.ok(win >= N * 0.75, `${profile} 対 ${enemy}：${win}/${N}`);
    }
  }
});

test('ボットは入力を時刻順に出す', () => {
  const bot = makeBot('pro', 1);
  bot.pending.push({ t: 30, k: 'left' }, { t: 10, k: 'right' }, { t: 50, k: 'jump' });
  assert.deepEqual(bot.take(40).map((i) => i.t), [10, 30]);
  assert.equal(bot.pending.length, 1);
});
