import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, migrate, addExp, expToNext, playerFor, tierMul, startSortie, afterBattle, hpForBattle, finishQuest, questOpen, medalsEarned, battlePlayer } from '../src/core/game.js';
import { findQuest } from '../src/data/regions.js';
import { runBattle } from '../src/bots/bot.js';
import { createBattle } from '../src/core/battle.js';

test('レベルが上がるとスキルポイントがもらえる', () => {
  const g = newGame();
  const ups = addExp(g, expToNext(1) + expToNext(2));
  assert.equal(ups, 2);
  assert.equal(g.level, 3);
  assert.equal(g.sp, 2);
  assert.equal(g.exp, 0);
});

test('武器の段と出来栄えで威力が上がる', () => {
  assert.equal(tierMul(1, 1), 1);
  assert.ok(Math.abs(tierMul(2, 1) - 1.18) < 1e-9);
  assert.ok(Math.abs(tierMul(1, 3) - 1.06) < 1e-9);
  const g = newGame();
  g.weapons.bow = { tier: 3, stars: 2 };
  assert.ok(playerFor(g).tierMul.bow > 1.36);
});

test('出撃：雑魚の後は3割回復、強敵の前は全快、負けたら同じ戦いから', () => {
  const g = newGame();
  const s = startSortie(g, 'r1q1');
  assert.equal(s.battles.length, 3);
  assert.equal(afterBattle(s, { result: 'win', hpLeft: 50, stats: {}, ms: 1000 }), 'next');
  assert.equal(s.hp, Math.min(s.maxHp, 50 + Math.round(s.maxHp * 0.3)));
  const hp1 = s.hp;
  assert.equal(afterBattle(s, { result: 'lose', hpLeft: 0, stats: {}, ms: 1000 }), 'retry');
  assert.equal(s.hp, hp1, '雑魚に負けたら、その戦いの前の HP から');
  afterBattle(s, { result: 'win', hpLeft: 10, stats: {}, ms: 1000 });
  assert.equal(hpForBattle(s), s.maxHp, '強敵の前は全快');
  assert.equal(afterBattle(s, { result: 'win', hpLeft: 80, stats: { hit: 0, parry: 3 }, ms: 100000 }), 'clear');
});

test('クリア：経験・素材・メダル。2回目のメダルは素材を足さない', () => {
  const g = newGame();
  const s = startSortie(g, 'r1q1');
  afterBattle(s, { result: 'win', hpLeft: 100, stats: { parry: 1 }, ms: 1000 });
  afterBattle(s, { result: 'win', hpLeft: 100, stats: { parry: 1 }, ms: 1000 });
  afterBattle(s, { result: 'win', hpLeft: 100, stats: { hit: 0, parry: 1 }, ms: 100000 });
  assert.deepEqual(medalsEarned(findQuest('r1q1').quest, s), [true, true, true]);
  const out = finishQuest(g, s);
  assert.ok(out.first);
  assert.equal(out.newMedals.length, 3);
  assert.equal(g.mats.lull_wool, 2 + 2 + 6);
  assert.equal(g.mats.owl_feather, 1);
  assert.ok(g.level > 1);
  const s2 = startSortie(g, 'r1q1', { eliteOnly: true });
  assert.equal(s2.battles.length, 1, 'クリアした依頼は強敵だけで受けられる');
  afterBattle(s2, { result: 'win', hpLeft: 100, stats: { hit: 0, parry: 5 }, ms: 1000 });
  const out2 = finishQuest(g, s2);
  assert.equal(out2.newMedals.length, 0);
  assert.equal(g.mats.lull_wool, 10);
});

test('依頼は前の依頼をクリアすると開く', () => {
  const g = newGame();
  assert.ok(questOpen(g, 'r1q1'));
  assert.ok(!questOpen(g, 'nope'));
});

test('セーブの読み直し：壊れていても始められる', () => {
  assert.equal(migrate(null).level, 1);
  const g = migrate({ level: 5, weapons: { bow: { tier: 2, stars: 3 } } });
  assert.equal(g.level, 5);
  assert.equal(g.weapons.blade.tier, 1);
  assert.equal(g.weapons.bow.tier, 2);
});

test('始めの自分で地域1 の強敵にふつうの人が勝てる', () => {
  const g = newGame();
  const r = runBattle({ enemy: 'hushowl', profile: 'normal', seed: 1, player: playerFor(g) });
  assert.equal(r.result, 'win');
});

test('持ち越した HP で次の戦いが始まる', () => {
  const g = newGame();
  const s = startSortie(g, 'r1q1');
  afterBattle(s, { result: 'win', hpLeft: 20, stats: {}, ms: 1000 });
  const st = createBattle({ enemy: s.battles[s.i], player: battlePlayer(g, s) });
  assert.equal(st.player.hp, s.hp);
  assert.equal(st.player.maxHp, s.maxHp);
});

test('スキル：順に取り、ポイントが足りないと取れない。振り直すと戻る。戦いの自分に入る', async () => {
  const { learnSkill, resetSkills, mods } = await import('../src/core/game.js');
  const g = newGame();
  g.sp = 4;
  assert.ok(learnSkill(g, 'foot'));
  assert.ok(learnSkill(g, 'foot'));
  assert.equal(g.sp, 1);
  assert.ok(!learnSkill(g, 'foot'), '3つめは 3 ポイント');
  assert.equal(playerFor(g).spd, 15);
  assert.equal(playerFor(g).tuneAdd.tpJust, 2);
  const st = createBattle({ enemy: 'dozelamb', player: playerFor(g) });
  assert.equal(st.tune.tpJust, 10);
  resetSkills(g);
  assert.equal(g.sp, 4);
  assert.equal(mods(g).spd, 0);
});

test('スキルは全部は取れない（レベル上限のポイントより合計が多い）', async () => {
  const { SKILL_TREE } = await import('../src/data/skills.js');
  const { LEVEL_CAP } = await import('../src/core/game.js');
  const total = SKILL_TREE.reduce((a, d) => a + d.nodes.reduce((b, n) => b + n.cost, 0), 0);
  assert.ok(total > LEVEL_CAP - 1);
});

test('地域のボスでランスが開き、装備で付け替えられる', async () => {
  const { equipWeapon } = await import('../src/core/game.js');
  const g = newGame();
  const s = startSortie(g, 'r1q5');
  for (let i = 0; i < s.battles.length; i++) afterBattle(s, { result: 'win', hpLeft: 100, stats: {}, ms: 1000 });
  const out = finishQuest(g, s);
  assert.equal(out.newWeapon, 'lance');
  assert.ok(equipWeapon(g, 0, 'lance'));
  assert.deepEqual(g.equip.weapons, ['lance', 'blade']);
  assert.ok(equipWeapon(g, 1, 'lance'), '同じ武器は入れ替わる');
  assert.deepEqual(g.equip.weapons, ['blade', 'lance']);
  const r = runBattle({ enemy: 'slumberwolf', profile: 'normal', seed: 2, player: playerFor(g) });
  assert.equal(r.result, 'win');
});

test('防具とアクセサリー：素材で作り、付けると戦いの自分に入る。アクセサリーは2つまで', async () => {
  const { craft, canCraft, equipArmor, equipAcc } = await import('../src/core/game.js');
  const g = newGame();
  assert.equal(canCraft(g, 'acc', 'bell').why, '素材が足りない');
  g.mats = { lull_wool: 30, owl_feather: 3, wolf_fang: 6, lull_score: 1 };
  for (const id of ['bell', 'collar', 'moondrop']) assert.ok(craft(g, 'acc', id));
  assert.ok(craft(g, 'armor', 'owl_plate'));
  assert.ok(!craft(g, 'armor', 'owl_plate'), '同じ物は1つ');
  equipArmor(g, 'owl_plate');
  equipAcc(g, 'bell');
  equipAcc(g, 'collar');
  equipAcc(g, 'moondrop');
  assert.deepEqual(g.equip.acc, ['collar', 'moondrop'], '3つめは古い方と替える');
  const p = playerFor(g);
  assert.equal(p.def, 4 + 3);
  assert.equal(p.spd, 10 - 3);
  assert.equal(p.tuneAdd.stepEarly, 15);
  equipAcc(g, 'collar');
  assert.deepEqual(g.equip.acc, ['moondrop'], 'もう一度で外す');
});
