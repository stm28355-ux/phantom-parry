import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hammerChart, createHammer, hammerInput, hammerAdvance, hammerResult, perfectInputs } from '../src/core/hammer.js';
import { newGame, canForge, forge, setStars, startSortie, afterBattle, finishQuest, tierMul, playerFor } from '../src/core/game.js';

function play(w, tier, ins) {
  const h = createHammer(w, tier);
  for (const i of ins(h)) hammerInput(h, i);
  hammerAdvance(h, h.end + 2000);
  return { h, r: hammerResult(h) };
}

test('打ち：譜面は毎回同じ、段が上がると長く速い（20〜30秒）', () => {
  assert.deepEqual(hammerChart('blade', 1), hammerChart('blade', 1));
  const a = hammerChart('blade', 1);
  const b = hammerChart('blade', 7);
  assert.ok(a.end >= 20000 && a.end <= 24000, String(a.end));
  assert.ok(b.end >= 30000 && b.end <= 34000, String(b.end));
  assert.ok(b.bpm > a.bpm && b.notes.length > a.notes.length);
  assert.notDeepEqual(hammerChart('bow', 1).notes, a.notes, '武器で型が違う');
  for (const w of ['blade', 'bow', 'lance', 'axe', 'wand']) {
    const c = hammerChart(w, 3);
    assert.ok(['tap', 'big', 'long'].every((k) => c.notes.some((n) => n.kind === k)), w + ' に3種類の印');
  }
});

test('打ち：ぴったり打てば ★3、何もしなければ ★1', () => {
  for (const w of ['blade', 'bow', 'axe', 'wand']) {
    const { r, h } = play(w, 2, (h) => perfectInputs(h, 0));
    assert.equal(r.miss, 0, w);
    assert.equal(r.good, h.notes.length, w);
    assert.equal(r.stars, 3);
    assert.ok(h.done);
  }
  const { r } = play('blade', 1, () => []);
  assert.equal(r.good + r.ok, 0);
  assert.equal(r.stars, 1);
});

test('打ち：少しずれると ok、列が違うと当たらない、空振りは引かれる', () => {
  const { r } = play('blade', 1, (h) => perfectInputs(h, 100));
  assert.equal(r.miss, 0);
  assert.ok(r.ok > 0 && r.stars < 3);
  const wrong = play('lance', 1, (h) => h.notes.filter((n) => n.kind === 'tap' && n.lane !== 1).map((n) => ({ t: n.T, k: 'strike' })));
  assert.equal(wrong.r.good + wrong.r.ok, 0, '槌が真ん中のまま');
  const spam = play('blade', 1, (h) => {
    const ins = perfectInputs(h, 0);
    for (let t = 0; t < h.end; t += 97) ins.push({ t, k: 'strike' });
    return ins.sort((a, b) => a.t - b.t);
  });
  assert.ok(spam.r.whiff > 50 && spam.r.stars < 3, '連打は空振りで点が減る');
});

test('打ち：大きい印は J を2回、1回だけは ok', () => {
  const { h, r } = play('axe', 1, (h) =>
    perfectInputs(h, 0).filter((i, k, all) => {
      const n = h.notes.find((x) => x.kind === 'big' && Math.abs(x.T + 150 - i.t) < 1);
      return !n;
    }),
  );
  const bigs = h.notes.filter((n) => n.kind === 'big');
  assert.ok(bigs.length > 0 && bigs.every((n) => n.res === 'ok'));
  assert.ok(r.ok >= bigs.length);
});

test('鍛える：段は地域のボスで開き、素材を払う。打ち直しは一番良い ★ を残す', () => {
  const g = newGame();
  assert.equal(canForge(g, 'blade', 2).why, 'まだ開いていない段');
  const s = startSortie(g, 'r1q5');
  for (let i = 0; i < s.battles.length; i++) afterBattle(s, { result: 'win', hpLeft: 100, stats: { hit: 0, parry: 3 }, ms: 1000 });
  finishQuest(g, s);
  assert.ok(canForge(g, 'blade', 2).ok, JSON.stringify(canForge(g, 'blade', 2)));
  assert.equal(canForge(g, 'axe', 2).why, 'まだない武器');
  const wool = g.mats.lull_wool;
  assert.ok(forge(g, 'blade', 2));
  assert.equal(g.mats.lull_wool, wool - 8);
  assert.equal(g.weapons.blade.tier, 2);
  assert.equal(g.weapons.blade.stars, 1);
  assert.equal(canForge(g, 'bow', 2).why, '素材が足りない', '地域の素材は 1回では 1本分');
  assert.ok(setStars(g, 'blade', 2));
  assert.ok(!setStars(g, 'blade', 1));
  assert.equal(g.weapons.blade.stars, 2);
  assert.ok(Math.abs(playerFor(g).tierMul.blade - tierMul(2, 2)) < 1e-9);
});

test('打ち：長い印は届く少し前から押さえてよい', () => {
  const { h } = play('wand', 2, (h) =>
    perfectInputs(h, 0).map((i) => (i.k === 'hold' ? { ...i, t: i.t - 250 } : i)).sort((a, b) => a.t - b.t),
  );
  const longs = h.notes.filter((n) => n.kind === 'long');
  assert.ok(longs.length > 0 && longs.every((n) => n.res === 'ok'), longs.map((n) => n.res).join());
});

test('大きい印の2回目が少し遅れても空振りで引かない（印は「よし」）', () => {
  const h = createHammer('axe', 1);
  const n = h.notes.find((x) => x.kind === 'big');
  const lane = n.lane;
  const ins = [];
  for (let l = 1; l !== lane; ) {
    const k = lane < l ? 'left' : 'right';
    l += k === 'left' ? -1 : 1;
    ins.push({ t: n.T - 300, k });
  }
  for (const i of ins) hammerInput(h, i);
  hammerInput(h, { t: n.T, k: 'strike' });
  hammerInput(h, { t: n.T + 520, k: 'strike' });
  assert.equal(n.res, 'ok');
  assert.equal(h.whiff, 0);
});
