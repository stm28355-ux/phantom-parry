// ボット：指のずれを持たせた3人で戦いを最後まで回し、数字を測る。
// 乱数は種から決まる（同じ種なら同じ結果）。ゲームの中には運はない。ずれはボットの指のぶれだけ。

import { createBattle, advance, laneAt, airAt, liveArts, mirrorAt } from '../core/battle.js';
import { KIND } from '../data/enemies.js';
import { WEAPONS, rangeMul, bestRoute } from '../data/weapons.js';

export const PROFILES = {
  // うまい人：ずれ ±20ms、アーツを知っている、パリィを狙う、カットインを使う
  pro: { sigma: 20, knows: true, react: 0, parrySlam: true, parryOther: 0, cashOut: 20, cut: true, lead: 90, finale: true },
  // ふつうの人：ずれ ±45ms、知っている、スラムだけパリィを狙う
  normal: { sigma: 45, knows: true, react: 0, parrySlam: true, parryOther: 0, cut: true, lead: 100, finale: true },
  // 初めての人：ずれ ±60ms、知らない（放たれてから反応 280ms）、ガードで受ける
  novice: { sigma: 60, knows: false, react: 280, parrySlam: false, parryOther: 0, cut: false, lead: 110, finale: true },
};
// 人に近い人（4e の釣り合い用。measure の表には出さない）：ふつうの人が、当たりの 1 割を読み違える（何もしない）
export const HUMAN = { ...PROFILES.normal, lapse: 0.1 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rng) {
  const u = Math.max(1e-9, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// 1人のボット。think(st, now) で、これから押す入力を pending に足す。
export function makeBot(profile, seed = 1) {
  const P = typeof profile === 'string' ? PROFILES[profile] : profile;
  const rng = mulberry32(seed);
  const pending = [];
  const planned = new WeakSet();
  let turnRef = null;
  const noise = () => gauss(rng) * P.sigma;
  const push = (t, k, x) => pending.push({ t, k, ...x });
  // 動く：向き（-1 左・+1 右）を、その時の鏡に合わせたキーにする
  const pushMove = (st, t, dir) => push(t, (dir < 0) !== mirrorAt(st, t) ? 'left' : 'right', { dir });

  // 予定している自分の列（まだ押していない入力も含めて）
  function futureLane(st) {
    let l = laneAt(st.player, Infinity);
    for (const i of pending) if (i.dir) l = Math.max(0, Math.min(2, l + i.dir));
    return l;
  }

  function planHit(st, art, h, now) {
    if (P.lapse && rng() < P.lapse) return; // 読み違え
    const K = KIND[h.kind];
    const known = P.knows || st.seen.has(art.id);
    let earliest = known ? now : Math.max(now, h.launch + P.react);
    if (art.blizzard && !['slam', 'wave', 'lowgrab'].includes(h.kind)) earliest = Math.max(earliest, h.T - (h.T - h.launch - (h.pause?.ms || 0)) * 0.45 + 150);
    const lanes = h.lanes;
    const others = liveArts(st).flatMap((a) => a.hits).filter((x) => x !== h && !x.fake && !x.outcome && x.lanes && Math.abs(x.T - h.T) < 450);
    const cur = futureLane(st);
    const inDanger = lanes.includes(cur);
    // スラム・ウェーブ・ほかで、受け方を決める
    if (h.kind === 'slam' || (!inDanger && false)) {
      if (P.parrySlam) {
        const t = Math.max(earliest, h.T + noise());
        push(t, 'guard');
        push(t + 120, 'guardUp');
      } else {
        const t = Math.max(earliest, h.T - 260 + noise());
        push(t, 'guard');
        push(h.T + 140, 'guardUp');
      }
      return;
    }
    if (h.kind === 'wave' || h.kind === 'lowgrab') {
      const t = Math.max(earliest, h.T - P.lead - 40 + noise());
      push(t, 'jump');
      return;
    }
    if (!inDanger) return;
    if (K.guard && (P.cashOut != null ? st.player.combo >= P.cashOut : rng() < P.parryOther)) {
      const t = Math.max(earliest, h.T + noise());
      push(t, 'guard');
      push(t + 100, 'guardUp');
      return;
    }
    // 動いてよける：危なくない列のうち近い方（ほかの近い当たりも避ける）
    const bad = new Set(lanes);
    for (const o of others) if (o.T > h.T) o.lanes.forEach((l) => bad.add(l));
    const cands = [0, 1, 2].filter((l) => !lanes.includes(l)).sort((a, b) => (bad.has(a) - bad.has(b)) || Math.abs(a - cur) - Math.abs(b - cur));
    const goal = cands[0];
    if (goal == null) {
      // 逃げ場がない：ガード
      const t = Math.max(earliest, h.T - 200 + noise());
      push(t, 'guard');
      push(h.T + 120, 'guardUp');
      return;
    }
    let t = Math.max(earliest, h.T - P.lead + noise());
    const dir = goal < cur ? -1 : 1;
    for (let s = 0; s < Math.abs(goal - cur); s++) {
      pushMove(st, t, dir);
      t += 45;
    }
  }

  // 自分の番：その場その場で押す（技が終わったら次、つなぎ目が来たらリンク）。道は段で開いた派生まで見て一番強いもの
  const routeOf = (st, w) => bestRoute(w, st.player.tiers?.[w] ?? 1, WEAPONS[w].maxChain + st.tune.chainAdd);
  let linkTok = null;
  function playerThink(st, now) {
    const tr = st.turn;
    const p = st.player;
    if (pending.some((i) => i.tech)) return;
    const c = tr.cur;
    if (c) {
      if (c.finale || c.linked || c.failed || c.tok === linkTok) return;
      const W = WEAPONS[c.weapon];
      const seq = routeOf(st, c.weapon);
      if (c.node.link == null || c.chain >= W.maxChain + st.tune.chainAdd || c.chain >= seq.length) return;
      linkTok = c.tok;
      const base = p.weapons.indexOf(c.weapon) * 3;
      const k = c.nodeId === 'mend' ? 1 : seq[c.chain]; // ヒールはブレスへ
      push(Math.max(now + 1, c.s + c.node.link + noise()), 'k' + (base + k), { tech: true });
      return;
    }
    if (now < tr.busyUntil || tr.ending) return;
    if (P.finale && p.tp >= 100 && !tr.finale) {
      push(now + 200 + Math.abs(noise()), 'finale', { tech: true });
      return;
    }
    if (tr.actions <= 0) return;
    // 距離に合う武器を選ぶ
    const ws = p.weapons.map((w, i) => ({ w, i, m: rangeMul(WEAPONS[w].range, st.enemy.distance) }));
    ws.sort((a, b) => b.m - a.m || a.i - b.i);
    const best = ws[0];
    const seq = routeOf(st, best.w);
    // ワンドを持っていて HP が半分より下なら、ヒールから
    const wi = p.weapons.indexOf('wand');
    if (wi >= 0 && p.hp < p.maxHp * 0.5) {
      push(now + 150 + Math.abs(noise()), 'k' + (wi * 3 + 1), { tech: true });
      return;
    }
    push(now + 150 + Math.abs(noise()), 'k' + (best.i * 3 + seq[0]), { tech: true });
  }

  function think(st, now) {
    const tr = st.turn;
    if (!tr) return;
    if (tr !== turnRef) {
      turnRef = tr;
      pending.length = 0;
    }
    if (tr.kind === 'player') planHits(st, now);
    if (tr.kind === 'player') {
      playerThink(st, now);
      return;
    }
    if (tr.kind === 'enemy') {
      planHits(st, now);
      for (const a of tr.arts) {
        if (P.cut && a.gapFrom != null && !a.cut && !planned.has(a) && now >= a.last - 200) {
          planned.add(a);
          const W = WEAPONS[st.player.weapons[0]];
          if (st.player.tp >= W.cut[1].tp) push(a.gapFrom + 120 + Math.abs(noise()), 'k1');
          else if (st.player.tp >= W.cut[0].tp) push(a.gapFrom + 120 + Math.abs(noise()), 'k0');
        }
      }
    }
  }

  // 当たりごとに受け方を決める（敵の番と、自分の番の割り込み）
  function planHits(st, now) {
    for (const a of liveArts(st)) {
        for (const h of a.hits) {
          if (planned.has(h) || h.outcome || h.fake) continue;
          const known = P.knows || st.seen.has(a.id);
          // 列が分かってから決める（スラム・ウェーブは列に関係ないので、知っていれば先に決められる）
          if (!h.lanes) continue;
          if (now < h.launch && !(known && (h.kind === 'slam' || h.kind === 'wave' || h.kind === 'lowgrab'))) continue;
          planned.add(h);
          planHit(st, a, h, now);
        }
    }
  }

  function take(until) {
    const out = [];
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i].t < until) out.push(...pending.splice(i, 1));
    }
    return out.sort((a, b) => a.t - b.t);
  }

  return { think, take, pending };
}

// 1戦を最後まで回す
export function runBattle({ enemy = 'dozelamb', profile = 'normal', seed = 1, player, tune, seen, maxMs = 20 * 60 * 1000 } = {}) {
  const st = createBattle({ enemy, player, tune, seen, log: false });
  const bot = makeBot(profile, seed);
  let now = 0;
  const step = 10;
  while (!st.result && now < maxMs) {
    bot.think(st, now);
    const next = now + step;
    advance(st, next, bot.take(next));
    now = next;
  }
  return {
    result: st.result ?? 'timeout',
    ms: Math.round(st.t),
    hpLeft: st.player.hp,
    stats: st.stats,
  };
}

// ── よけ方の探索：ずれ 0 で、1回の敵の番を無傷で受けきれる押し方があるか ──
// 当たりを届く順に並べ、それぞれ「動く（各列）・跳ぶ・パリィ・何もしない」を試す（深さ優先）。
export function findClean(enemy, { phase = 0, rot = 0, tune, player } = {}) {
  const base = { enemy, start: 'enemy', phase, rot, tune, player: { spd: 0, ...player }, log: false, training: true };
  const probe = createBattle(base);
  const hits = probe.turn.arts.flatMap((a) => a.hits.filter((h) => !h.fake).map((h) => ({ a: a.i, j: h.j, T: h.T, kind: h.kind }))).sort((x, y) => x.T - y.T);
  const options = ['stay', 'lane0', 'lane1', 'lane2', 'jump', 'parry'];

  function run(choices) {
    const st = createBattle(base);
    const inputs = [];
    let lane = 1;
    choices.forEach((c, i) => {
      const T = hits[i].T;
      if (c.startsWith('lane')) {
        const goal = Number(c[4]);
        let t = T - 100;
        const left = goal < lane;
        for (let s = 0; s < Math.abs(goal - lane); s++) {
          inputs.push({ t, k: left !== mirrorAt(probe, t) ? 'left' : 'right' });
          t += 20;
        }
        lane = goal;
      } else if (c === 'jump') inputs.push({ t: T - 150, k: 'jump' });
      else if (c === 'parry') {
        inputs.push({ t: T, k: 'guard' });
        inputs.push({ t: T + 80, k: 'guardUp' });
      }
    });
    const lastT = hits[choices.length - 1]?.T ?? 0;
    advance(st, lastT + 100, inputs);
    const arts = st.turn?.arts ?? [];
    return hits.slice(0, choices.length).map((x) => arts.find((a) => a.i === x.a)?.hits[x.j]?.outcome);
  }

  const path = [];
  function dfs(i) {
    if (i === hits.length) return true;
    for (const o of options) {
      path.push(o);
      const res = run(path);
      const r = res[i];
      if (r === 'just' || r === 'step' || r === 'parry') {
        if (dfs(i + 1)) return true;
      }
      path.pop();
    }
    return false;
  }
  const ok = dfs(0);
  return { ok, path: ok ? path.slice() : null, hits: hits.length };
}
