import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, advance, omen, actionsFor, hitZ, laneAt, mirrorAt } from '../src/core/battle.js';
import { ENEMIES, ARTS } from '../src/data/enemies.js';
import { bestRoute } from '../src/data/weapons.js';

// トレーニングの相手を、敵の番から始める（並び：スラスト・スイープ・ウェーブ…）
function enemyTurn(rot = 0, extra = {}) {
  return createBattle({ enemy: 'dummy', start: 'enemy', rot, player: { spd: 12 }, log: true, ...extra });
}
function firstHit(st) {
  return st.turn.arts[0].hits[0];
}
function outcomeWith(rot, inputsFor) {
  const st = enemyTurn(rot);
  const h = firstHit(st);
  advance(st, h.T + 200, inputsFor(h.T));
  return { h, st };
}

test('スラスト：届く 100ms 前に動くとジャストステップ', () => {
  const { h, st } = outcomeWith(0, (T) => [{ t: T - 100, k: 'left' }]);
  assert.equal(h.outcome, 'just');
  assert.equal(st.player.combo, 1);
  assert.equal(st.player.tp, 8);
});

test('スラスト：早めに動くと普通のステップ、動かないと当たる', () => {
  assert.equal(outcomeWith(0, (T) => [{ t: T - 500, k: 'left' }]).h.outcome, 'step');
  const { h, st } = outcomeWith(0, () => []);
  assert.equal(h.outcome, 'hit');
  assert.ok(st.player.hp < st.player.maxHp);
});

test('届いた少し後（stepLate の中）に動いても間に合う', () => {
  assert.equal(outcomeWith(0, (T) => [{ t: T + 30, k: 'right' }]).h.outcome, 'just');
  assert.equal(outcomeWith(0, (T) => [{ t: T + 90, k: 'right' }]).h.outcome, 'hit');
});

test('パリィ・ガード・連打', () => {
  assert.equal(outcomeWith(0, (T) => [{ t: T + 20, k: 'guard' }, { t: T + 120, k: 'guardUp' }]).h.outcome, 'parry');
  assert.equal(outcomeWith(0, (T) => [{ t: T - 400, k: 'guard' }]).h.outcome, 'guard');
  // 連打：直前に押していると、窓の中の押しもパリィにならない
  assert.equal(outcomeWith(0, (T) => [{ t: T - 150, k: 'guard' }, { t: T - 140, k: 'guardUp' }, { t: T, k: 'guard' }, { t: T + 50, k: 'guardUp' }]).h.outcome, 'guard', '連打はガード止まり');
});

test('ガードはコンボを 0 にし、ステップはそのまま', () => {
  const st = enemyTurn(0);
  st.player.combo = 5;
  const h = firstHit(st);
  advance(st, h.T + 200, [{ t: h.T - 500, k: 'left' }]);
  assert.equal(st.player.combo, 5);
  const st2 = enemyTurn(0);
  st2.player.combo = 5;
  advance(st2, firstHit(st2).T + 200, [{ t: firstHit(st2).T - 400, k: 'guard' }]);
  assert.equal(st2.player.combo, 0);
});

test('ウェーブは跳ぶとよけられ、動いてもよけられない', () => {
  // rot=2 → 最初のアーツがウェーブ
  assert.equal(outcomeWith(2, (T) => [{ t: T - 80, k: 'jump' }]).h.outcome, 'just');
  assert.equal(outcomeWith(2, (T) => [{ t: T - 100, k: 'left' }]).h.outcome, 'hit');
});

test('スラムは防ぐだけ、グラブは防げない', () => {
  assert.equal(outcomeWith(3, (T) => [{ t: T - 100, k: 'left' }]).h.outcome, 'hit');
  assert.equal(outcomeWith(3, (T) => [{ t: T, k: 'guard' }]).h.outcome, 'parry');
  assert.equal(outcomeWith(4, (T) => [{ t: T, k: 'guard' }]).h.outcome, 'hit');
  assert.equal(outcomeWith(4, (T) => [{ t: T - 100, k: 'right' }]).h.outcome, 'just');
});

test('空中では横に動けず、跳んでいる間のスラストは当たる', () => {
  const { h, st } = outcomeWith(0, (T) => [{ t: T - 200, k: 'jump' }, { t: T - 100, k: 'left' }]);
  assert.equal(h.outcome, 'hit');
  assert.equal(st.player.moves.length, 0);
});

test('ホーミングは届く少し前の列に決まる', () => {
  const st = enemyTurn(5);
  const h = firstHit(st);
  // 早く動いても追ってくる
  advance(st, h.T + 200, [{ t: h.T - 600, k: 'left' }]);
  assert.equal(h.outcome, 'hit');
  const st2 = enemyTurn(5);
  const h2 = firstHit(st2);
  advance(st2, h2.T + 200, [{ t: h2.T - 80, k: 'left' }]);
  assert.equal(h2.outcome, 'just');
});

test('自分の番：リンクでつながり、早すぎると切れる', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'] } });
  assert.equal(st.turn.kind, 'player');
  const a0 = st.turn.actions;
  advance(st, 1000, [{ t: 100, k: 'k0' }, { t: 100 + 400, k: 'k0' }]);
  assert.equal(st.stats.link, 1);
  assert.equal(st.turn.actions, a0 - 1, 'リンクはアクションを使わない');
  const st2 = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'] } });
  advance(st2, 1500, [{ t: 100, k: 'k0' }, { t: 250, k: 'k0' }, { t: 500, k: 'k0' }]);
  assert.equal(st2.stats.link, 0);
  assert.equal(st2.stats.linkMiss, 1);
});

test('派生：ブレード J→J→K でクロスエッジ', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'] } });
  advance(st, 3000, [{ t: 100, k: 'k0' }, { t: 500, k: 'k0' }, { t: 900, k: 'k1' }]);
  const names = st.events.filter((e) => e.type === 'tech').map((e) => e.name);
  assert.deepEqual(names, ['スラッシュ', 'リターン', 'クロスエッジ']);
});

test('段の派生：クロスエッジから L は段1 でピアス、段4 でブレイドダンス、段7 の J でドーンエッジ', () => {
  const run = (tier, k) => {
    const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'], tiers: { blade: tier } } });
    advance(st, 3000, [{ t: 100, k: 'k0' }, { t: 500, k: 'k0' }, { t: 900, k: 'k1' }, { t: 1420, k }]);
    return st.events.filter((e) => e.type === 'tech').map((e) => e.name).at(-1);
  };
  assert.equal(run(1, 'k2'), 'ピアス');
  assert.equal(run(4, 'k2'), 'ブレイドダンス');
  assert.equal(run(7, 'k0'), 'ドーンエッジ');
  assert.equal(run(6, 'k0'), 'スラッシュ', '段7 の前は J でスラッシュに戻る');
});

test('段7 の特性：アックスはブレイクが ＋30%、ボウはカットインの TP が少ない', () => {
  const brk = (tier) => {
    const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['axe', 'bow'], tiers: { axe: tier } } });
    advance(st, 1500, [{ t: 100, k: 'k1' }]);
    return st.enemy.brk;
  };
  assert.equal(brk(1), 10);
  assert.equal(brk(7), 13);
  const cut = (tier) => {
    const st = enemyTurn(3, { player: { spd: 12, weapons: ['bow', 'blade'], tiers: { bow: tier } } });
    st.player.tp = 15;
    const a = st.turn.arts[0];
    advance(st, a.gapFrom + 200, [{ t: a.hits[0].T, k: 'guard' }, { t: a.gapFrom + 100, k: 'k0' }]);
    return st.stats.cut;
  };
  assert.equal(cut(1), 0, 'TP 20 に足りない');
  assert.equal(cut(7), 1, '特性で TP 10 で出せる');
});

test('アクションを使い切ると敵の番になる', () => {
  const st = createBattle({ enemy: 'dozelamb' });
  const n = st.turn.actions;
  const ins = [];
  for (let i = 0; i < n; i++) ins.push({ t: 100 + i * 1500, k: 'k3' });
  advance(st, 100 + n * 1500 + 1000, ins);
  assert.equal(st.turn.kind, 'enemy');
  assert.equal(actionsFor(10), 2);
  assert.equal(actionsFor(30), 4);
});

test('パリィでブレイクがたまり、満ちると敵の番が止まる', () => {
  const st = enemyTurn(3);
  st.enemy.brk = st.enemy.brkMax - 10;
  const h = firstHit(st);
  advance(st, h.T + 900, [{ t: h.T, k: 'guard' }, { t: h.T + 50, k: 'guardUp' }]);
  assert.equal(st.stats.breaks, 1);
  assert.equal(st.turn.kind, 'player');
  assert.equal(st.turn.actions, actionsFor(12) + 1);
});

test('カットイン：ギャップで TP を使う', () => {
  const st = enemyTurn(3); // スラムの後にギャップ
  st.player.tp = 50;
  const a = st.turn.arts[0];
  advance(st, a.gapFrom + 200, [{ t: a.hits[0].T, k: 'guard' }, { t: a.gapFrom + 100, k: 'k0' }]);
  assert.equal(st.stats.cut, 1);
  assert.ok(st.player.tp < 50);
});

test('同じ入力なら同じ結果', () => {
  const ins = [{ t: 100, k: 'k3' }, { t: 540, k: 'k5' }, { t: 3000, k: 'k4' }, { t: 4000, k: 'left' }, { t: 6000, k: 'guard' }, { t: 6100, k: 'guardUp' }, { t: 8000, k: 'jump' }];
  const a = createBattle({ enemy: 'hushowl' });
  const b = createBattle({ enemy: 'hushowl' });
  advance(a, 20000, ins);
  for (let t = 0; t <= 20000; t += 16) advance(b, t, ins.filter((i) => i.t > t - 16 && i.t <= t));
  assert.equal(a.player.hp, b.player.hp);
  assert.equal(a.enemy.hp, b.enemy.hp);
  assert.deepEqual(a.stats, b.stats);
});

test('帯：リードより先はベール、見ていないアーツはアンノウン', () => {
  const st = createBattle({ enemy: 'hushowl', player: { spd: 0 } });
  const cards = omen(st);
  assert.ok(cards.length >= 2);
  assert.equal(cards[0].face, 'unknown');
  assert.equal(cards[1].face, 'veil', '強敵はリード 2−1＝1');
  const st2 = createBattle({ enemy: 'hushowl', player: { spd: 0 }, seen: Object.keys(ARTS) });
  assert.equal(omen(st2)[0].face, 'known');
});

test('データ：ローテーションのアーツがすべてある', () => {
  for (const [id, e] of Object.entries(ENEMIES)) {
    for (const P of e.phases) for (const r of P.rotation) {
      const name = typeof r === 'string' ? r : r.art;
      assert.ok(ARTS[name], `${id} の ${name}`);
    }
  }
});

test('よけた直後に元の列へ戻っても、届いた瞬間に外にいればよけた', () => {
  const { h } = outcomeWith(0, (T) => [{ t: T - 80, k: 'left' }, { t: T + 30, k: 'right' }]);
  assert.equal(h.outcome, 'just');
});

test('リンクの押しが遅いと「おそい」で止まる', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'] } });
  advance(st, 1500, [{ t: 100, k: 'k0' }, { t: 100 + 400 + 130, k: 'k0' }]);
  assert.equal(st.stats.link, 0);
  assert.equal(st.stats.linkMiss, 1);
  assert.ok(st.events.some((e) => e.type === 'linkMiss' && e.off > 0));
});

test('ギャップの外で押すと、しばらくカットインできない', () => {
  const st = enemyTurn(3);
  st.player.tp = 50;
  const a = st.turn.arts[0];
  advance(st, a.gapFrom + 300, [{ t: a.hits[0].T, k: 'guard' }, { t: a.gapFrom - 100, k: 'k0' }, { t: a.gapFrom + 100, k: 'k0' }]);
  assert.equal(st.stats.cut, 0);
  advance(st, a.gapFrom + 600, [{ t: a.gapFrom + 400, k: 'k0' }]);
  assert.equal(st.stats.cut, 1);
});

test('トレーニングだけ自分の番を飛ばせる', () => {
  const st = createBattle({ enemy: 'dummy' });
  advance(st, 1000, [{ t: 100, k: 'pass' }]);
  assert.equal(st.turn.kind, 'enemy');
  const st2 = createBattle({ enemy: 'dozelamb' });
  advance(st2, 1000, [{ t: 100, k: 'pass' }]);
  assert.equal(st2.turn.kind, 'player');
});

test('締めの技（ピアス）からはつながらない', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['blade', 'bow'] } });
  advance(st, 1500, [{ t: 100, k: 'k2' }, { t: 100 + 540, k: 'k2' }]);
  assert.equal(st.stats.link, 0);
});

test('パリィ・カウンター：たまったコンボを一撃に変え、コンボは 0 に戻る', () => {
  const st = enemyTurn(3);
  st.player.combo = 20;
  const hp0 = st.enemy.hp;
  const h = firstHit(st);
  advance(st, h.T + 200, [{ t: h.T, k: 'guard' }, { t: h.T + 50, k: 'guardUp' }]);
  assert.equal(h.outcome, 'parry');
  assert.equal(st.player.combo, 0);
  const ev = st.events.find((e) => e.type === 'counter');
  assert.ok(ev && ev.combo === 20 && ev.dmg > 0);
  // トレーニングは HP が戻るので、ダメージの記録で見る
  assert.ok(st.stats.counterDmg >= Math.round((0.5 + 0.6 * 20) * 10) || st.enemy.hp !== hp0);
});

test('まどろみ：決まった番目の札は眠り、始まると起きる。混ざるアーツは当たりごとに種類が違う', () => {
  const st = createBattle({ enemy: 'hummingwitch', start: 'enemy', player: { spd: 0, read: 6 }, seen: Object.keys(ARTS) });
  const cards = omen(st);
  const k = cards.findIndex((c) => c.face === 'sleep');
  assert.ok(k > 0, JSON.stringify(cards.map((c) => c.face)));
  const a = st.turn.arts.find((x) => x.sleep);
  advance(st, a.start + 1, []);
  assert.ok(omen(st).every((c) => c.face !== 'sleep' || !c.now));
  const mixed = createBattle({ enemy: 'sleepmoth', start: 'enemy', rot: 3, seen: Object.keys(ARTS) });
  assert.deepEqual(mixed.turn.arts[0].hits.map((h) => h.kind), ['thrust', 'sweep']);
  assert.equal(omen(mixed)[0].kinds.length, 2);
});

test('船の揺れ：決まった番目のアーツの溜めで1列流される。跳んでいれば流されない', () => {
  const st = createBattle({ enemy: 'ghostcaptain', start: 'enemy', player: { spd: 0, read: 6, hp: 999 }, seen: Object.keys(ARTS) });
  const a = st.turn.arts.find((x) => x.sway);
  assert.ok(a, '揺れるアーツがある');
  assert.ok(omen(st).some((c) => c.sway));
  advance(st, a.swayAt + 1, []);
  const ev = st.events.find((e) => e.type === 'sway');
  assert.ok(ev && ev.pushed);
  assert.equal(st.player.moves.at(-1).lane, 1 + a.sway);
  const st2 = createBattle({ enemy: 'ghostcaptain', start: 'enemy', player: { spd: 0, read: 6, hp: 999 }, seen: Object.keys(ARTS) });
  const a2 = st2.turn.arts.find((x) => x.sway);
  advance(st2, a2.swayAt + 1, [{ t: a2.swayAt - 100, k: 'jump' }]);
  assert.equal(st2.events.find((e) => e.type === 'sway').pushed, false);
});

test('ブレイクで敵の番が止まると、船の揺れも止まる（前触れなしに流されない）', () => {
  const st = createBattle({ enemy: 'ghostcaptain', start: 'enemy', player: { spd: 0, read: 6, hp: 999 }, seen: Object.keys(ARTS) });
  const a = st.turn.arts.find((x) => x.sway);
  const h = st.turn.arts[0].hits[0];
  assert.ok(a && a !== st.turn.arts[0] && h.T < a.swayAt);
  st.enemy.brk = st.enemy.brkMax - 1;
  advance(st, a.swayAt + 500, [{ t: h.T, k: 'guard' }, { t: h.T + 60, k: 'guardUp' }]);
  assert.ok(st.stats.breaks >= 1, 'パリィでブレイクした');
  assert.ok(!st.events.some((e) => e.type === 'sway' && e.pushed), '揺れで流されない');
});

test('カウンター（武器なし）にも武器1 の段が乗る', () => {
  const hit = (tm) => {
    const st = createBattle({ enemy: 'ghostcaptain', start: 'enemy', player: { spd: 0, weapons: ['blade', 'bow'], tierMul: tm }, seen: Object.keys(ARTS) });
    st.player.combo = 10;
    const h = st.turn.arts[0].hits[0];
    advance(st, h.T + 100, [{ t: h.T, k: 'guard' }, { t: h.T + 60, k: 'guardUp' }]);
    return st.stats.counterDmg;
  };
  assert.ok(hit({ blade: 1.36, bow: 1 }) > hit({ blade: 1, bow: 1 }));
});

test('時の鐘：鐘の札のアーツの後、最後の当たりから2拍でスラムが落ち、パリィでブレイクが大きくたまる', () => {
  const st = createBattle({ enemy: 'timekeeper', start: 'enemy', player: { spd: 0, read: 6, hp: 9999 }, seen: Object.keys(ARTS) });
  const a = st.turn.arts.find((x) => x.chime);
  assert.ok(a, '鐘のアーツがある');
  assert.ok(omen(st).some((c) => c.chime), '札に鐘の印');
  const h = a.hits.find((x) => x.chime);
  const lastOther = Math.max(...a.hits.filter((x) => !x.chime).map((x) => x.T));
  assert.equal(h.T - lastOther, 2 * st.tune.chimeBeat);
  assert.equal(h.kind, 'slam');
  assert.ok(!a.kinds.includes('slam') || a.hits.some((x) => !x.chime && x.kind === 'slam'), '札の種類に鐘のスラムを混ぜない');
  st.enemy.brk = 0;
  advance(st, h.T - 1, []);
  const brk0 = st.enemy.brk;
  advance(st, h.T + 100, [{ t: h.T, k: 'guard' }, { t: h.T + 60, k: 'guardUp' }]);
  assert.equal(h.outcome, 'parry');
  assert.ok(st.enemy.brk - brk0 >= 2 * st.tune.parryBrk || st.stats.breaks > 0);
});

test('ワンド：ヒールとムーンヒールで HP が戻る（最大まで）', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { hp: 200, weapons: ['wand', 'blade'] } });
  st.player.hp = 100;
  advance(st, 1200, [{ t: 100, k: 'k1' }]);
  assert.equal(st.player.hp, 100 + Math.round(200 * 0.08));
  assert.ok(st.events.some((e) => e.type === 'heal') || st.stats.healed > 0);
  const st2 = createBattle({ enemy: 'dozelamb', player: { hp: 200, weapons: ['wand', 'blade'] } });
  st2.player.hp = 199;
  advance(st2, 1200, [{ t: 100, k: 'k1' }]);
  assert.equal(st2.player.hp, 200, '最大を越えない');
  const st3 = enemyTurn(3, { player: { spd: 12, hp: 200, weapons: ['wand', 'blade'] } });
  st3.player.tp = 60;
  st3.player.hp = 100;
  const a = st3.turn.arts[0];
  advance(st3, a.gapFrom + 200, [{ t: a.hits[0].T, k: 'guard' }, { t: a.gapFrom + 100, k: 'k1' }]);
  assert.equal(st3.stats.cut, 1);
  assert.ok(st3.player.hp >= 100 + Math.round(200 * 0.15) - 1);
});

test('砂時計：コンボの長さの上限が1段のびる', () => {
  const run = (chainAdd) => {
    const st = createBattle({ enemy: 'dozelamb', tune: { chainAdd }, player: { weapons: ['axe', 'blade'] } });
    // アックス：チョップ（リンク 520）→ J ダブルチョップ（締め）なので、K のクリーヴ（リンク 560）→ K ワールウィンド
    advance(st, 3000, [{ t: 100, k: 'k1' }, { t: 100 + 560, k: 'k1' }]);
    return st.stats.link;
  };
  assert.equal(run(0), 1);
  const st = createBattle({ enemy: 'dozelamb', player: { weapons: ['wand', 'blade'] } });
  // ワンドは2段：スパーク → J ツインスパーク（締め）
  advance(st, 3000, [{ t: 100, k: 'k0' }, { t: 100 + 460, k: 'k0' }]);
  assert.equal(st.stats.link, 1);
  const lim = (add) => {
    const s2 = createBattle({ enemy: 'dozelamb', tune: { chainAdd: add }, player: { weapons: ['blade', 'bow'] } });
    // ブレード J J J J J：4段まで（5つ目はつながらない）
    const ins = [{ t: 100, k: 'k0' }];
    let t = 100;
    for (const L of [400, 400, 400, 400]) {
      t += L;
      ins.push({ t, k: 'k0' });
    }
    advance(s2, 6000, ins);
    return s2.stats.link;
  };
  assert.equal(lim(0), 3, "ブレードは4段（リンク3回）まで");
  assert.equal(lim(1), 4, "砂時計で5段（リンク4回）");
});

test('フェイント：途中で止まった分だけ遅れて届き、早く動くとジャストにならない', () => {
  const st = createBattle({ enemy: 'snowman', start: 'enemy', player: { spd: 0, read: 6, hp: 9999 }, seen: Object.keys(ARTS) });
  const a = st.turn.arts.find((x) => x.id === 'snow_ball');
  const h = a.hits[0];
  assert.equal(h.T - h.launch, st.tune.travel.mid + 450);
  // 止まっている間は同じ所
  const travel = h.T - h.launch - 450;
  const stop = h.launch + travel * 0.5;
  assert.ok(Math.abs(hitZ(h, stop + 10) - 0.5) < 1e-9 && Math.abs(hitZ(h, stop + 400) - 0.5) < 1e-9);
  assert.ok(hitZ(h, h.T) === 0);
  // 止まらないつもりで動く（止まる分だけ早い）→ ステップ
  advance(st, h.T + 100, [{ t: h.T - 450 - 80, k: 'right' }]);
  assert.equal(h.outcome, 'step');
});

test('吹雪：決まった番目のアーツに雪の印、札にも出る。ボットは見えてから決める', () => {
  const st = createBattle({ enemy: 'frostdoll', start: 'enemy', player: { spd: 0, read: 6, hp: 9999 }, seen: Object.keys(ARTS) });
  const a = st.turn.arts.find((x) => x.blizzard);
  assert.ok(a);
  assert.ok(omen(st).some((c) => c.blizzard));
  assert.equal(st.turn.arts.filter((x) => x.blizzard).length, 1);
});

test('速さの変化：途中から速くなる分だけ届く時が変わり、位置はとぎれない', () => {
  const st = createBattle({ enemy: 'shardsprite', start: 'enemy', rot: 2, player: { spd: 0, read: 6, hp: 9999 } });
  const h = st.turn.arts.find((x) => x.id === 'shard_dart').hits[0];
  const travel = st.tune.travel.near;
  assert.ok(Math.abs(h.T - h.launch - travel * (0.5 / 0.6 + 0.5 / 2)) < 1e-6);
  assert.ok(Math.abs(hitZ(h, h.launch) - 1) < 1e-9 && Math.abs(hitZ(h, h.T)) < 1e-9);
  // 変わる所（道のりの半分）の前後で続いている
  const t1 = h.launch + (travel * 0.5) / 0.6;
  assert.ok(Math.abs(hitZ(h, t1 - 0.01) - 0.5) < 1e-3 && Math.abs(hitZ(h, t1 + 0.01) - 0.5) < 1e-3);
});

test('鏡の偽物：色の薄い方は当たらない。本物は鏡写しの列に来る', () => {
  const st = createBattle({ enemy: 'shardsprite', start: 'enemy', rot: 1, player: { spd: 0, read: 6, hp: 9999 } });
  const a = st.turn.arts.find((x) => x.id === 'shard_twin');
  assert.ok(a.fakes && omen(st)[0].fakes);
  advance(st, a.last + 200);
  const [fake, real] = a.hits;
  assert.deepEqual(fake.lanes, [1]); // 真ん中にいた
  assert.deepEqual(real.lanes, [0]); // 鏡写し（真ん中なら左）
  assert.equal(fake.outcome, 'fake');
  assert.equal(st.stats.dmgTaken, 0);
  // 怖がって左へ動くと、本物に当たる
  const st2 = createBattle({ enemy: 'shardsprite', start: 'enemy', rot: 1, player: { spd: 0, read: 6, hp: 9999 } });
  const b = st2.turn.arts.find((x) => x.id === 'shard_twin');
  advance(st2, b.last + 200, [{ t: b.hits[0].T - 150, k: 'left' }]);
  assert.equal(b.hits[1].outcome, 'hit');
});

test('鏡：印のアーツの間は A・D の向きが逆になる', () => {
  const st = createBattle({ enemy: 'glasslynx', start: 'enemy', rot: 3, player: { spd: 0, read: 6, hp: 9999 }, training: true });
  const a = st.turn.arts[0];
  assert.ok(a.mirror && omen(st)[0].mirror);
  assert.ok(!mirrorAt(st, a.start - 1) && mirrorAt(st, a.start + 1));
  advance(st, a.start + 20, [{ t: a.start + 10, k: 'left' }]);
  assert.equal(laneAt(st.player, Infinity), 2); // 左を押して右へ
  const b = st.turn.arts[1];
  assert.ok(!b.mirror);
  advance(st, b.start + 20, [{ t: b.start + 10, k: 'left' }]);
  assert.equal(laneAt(st.player, Infinity), 1); // 鏡の後はふつう
});

test('割り込み：決まった番目の敵の番の後、自分の番の途中に攻撃が来る。札は先に出て、番は割り込みが済んでから終わる', () => {
  const st = createBattle({ enemy: 'twinjester', start: 'enemy', player: { spd: 0, read: 6, hp: 9999 }, training: true });
  assert.ok(!omen(st).some((c) => c.intr)); // 1回目の後はない
  advance(st, st.turn.end + 1);
  assert.equal(st.turn.kind, 'player');
  assert.equal(st.turn.intr, null);
  advance(st, st.t + 10, [{ t: st.t + 5, k: 'pass' }]);
  advance(st, st.t + 400);
  assert.equal(st.turn.kind, 'enemy');
  const cards = omen(st);
  assert.ok(cards[cards.length - 1].intr); // 2回目の後に来る（札の最後）
  advance(st, st.turn.end + 1);
  const tr = st.turn;
  assert.equal(tr.kind, 'player');
  assert.equal(tr.intr.id, 'jest_pop');
  assert.ok(omen(st)[0].intr);
  const before = st.stats.dmgTaken;
  // すぐ番を飛ばしても、割り込みが済むまで自分の番のまま
  advance(st, tr.start + 10, [{ t: tr.start + 5, k: 'pass' }]);
  advance(st, tr.intr.hits[0].T - 10);
  assert.equal(st.turn, tr);
  advance(st, tr.intr.last + 400);
  assert.ok(st.stats.dmgTaken > before); // 動かなかったので当たった
  assert.notEqual(st.turn, tr);
});

test('女王の手鏡：自分の番の技が1つ多い', () => {
  const st = createBattle({ enemy: 'dozelamb', player: { spd: 10, tuneAdd: { actionsAdd: 1 } } });
  assert.equal(st.turn.actions, actionsFor(10) + 1);
});

test('一番強い道：段で開いた派生を使う', () => {
  assert.deepEqual(bestRoute('blade', 1), [0, 0, 1, 2]);
  assert.deepEqual(bestRoute('blade', 7), [0, 0, 1, 0]);
  assert.deepEqual(bestRoute('axe', 7), [0, 2]);
  for (const w of ['blade', 'bow', 'lance', 'axe', 'wand']) assert.ok(bestRoute(w, 7, 9).length >= 2);
});

test('裏の深い型：伏せ札が1枚多く、溜めが短い', () => {
  const base = createBattle({ enemy: 'timekeeper', start: 'enemy', player: { read: 4 } });
  const deep = createBattle({ enemy: 'd2_timekeeper', start: 'enemy', player: { read: 4 } });
  const veils = (st) => omen(st).filter((c) => c.face === 'veil').length;
  assert.ok(veils(deep) > veils(base));
  assert.ok(deep.turn.arts[0].windup < base.turn.arts[0].windup);
});
