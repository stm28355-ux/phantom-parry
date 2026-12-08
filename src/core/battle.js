// 戦いの心臓部。同じ入力（時刻つき）なら同じ結果になる。画面・ボット・テストが同じ計算を使う。
//
// 使い方：
//   const st = createBattle({ enemy: 'dozelamb' });
//   advance(st, 今の時刻ms, [{ t: 押した時刻ms, k: 'left' }, ...]);
// 入力 k：left・right・jump・guard（S を押した）・guardUp（S を離した）・k0〜k5（J K L U I O）・finale
// 画面は st.turn（予定と当たり）・st.player・st.enemy・st.events（音と演出の合図）を読む。

import { KIND, ARTS, ENEMIES } from '../data/enemies.js';
import { WEAPONS, FINALE, rangeMul, branchOf, traitOf } from '../data/weapons.js';
import { makeTune } from './tune.js';

const RANK_READ = { minion: 0, elite: 1, boss: 2 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBattle(opts = {}) {
  const def = typeof opts.enemy === 'string' || !opts.enemy ? ENEMIES[opts.enemy || 'dozelamb'] : opts.enemy;
  const pl = opts.player || {};
  const tune = makeTune(opts.tune || {});
  // 装備とスキルの足し算（判定の幅・TP など）
  for (const [k, v] of Object.entries(pl.tuneAdd || {})) if (typeof tune[k] === 'number') tune[k] += v;
  const st = {
    t: 0,
    tune,
    seq: 0,
    queue: [],
    events: [],
    log: opts.log !== false,
    seen: new Set(opts.seen || []),
    training: opts.training ?? !!def.training,
    result: null,
    turn: null,
    stats: { just: 0, step: 0, parry: 0, guard: 0, hit: 0, cut: 0, fin: 0, link: 0, linkMiss: 0, dmgTaken: 0, dmgDealt: 0, turns: 0, maxCombo: 0, breaks: 0 },
    player: {
      maxHp: pl.hp ?? 120,
      hp: Math.min(pl.hpNow ?? pl.hp ?? 120, pl.hp ?? 120),
      atk: pl.atk ?? 10,
      def: pl.def ?? 4,
      spd: pl.spd ?? 10,
      read: pl.read ?? 2,
      weapons: pl.weapons ?? ['bow', 'blade'],
      tierMul: pl.tierMul ?? {},
      tiers: pl.tiers ?? {},
      tp: pl.tp ?? 0,
      combo: 0,
      lane0: 1,
      moves: [],
      jumps: [],
      sPress: [],
      guards: [],
      guardFrom: null,
      lastS: -1e9,
      cutLockUntil: -1e9,
    },
    enemy: {
      def,
      hp: def.hp,
      maxHp: def.hp,
      brk: 0,
      brkMax: def.brkMax,
      broken: false,
      phase: 0,
      rot: 0,
      distance: def.distance,
    },
  };
  if (opts.start === 'enemy') {
    st.enemy.phase = opts.phase ?? 0;
    st.enemy.rot = opts.rot ?? 0;
    startEnemyTurn(st, 0, true);
  } else {
    startPlayerTurn(st, 0);
  }
  return st;
}

// ── 時間を進める ──
export function advance(st, until, inputs = []) {
  const ins = inputs.length > 1 ? inputs.slice().sort((a, b) => a.t - b.t) : inputs;
  let i = 0;
  while (!st.result) {
    const q = st.queue[0];
    const tq = q ? q.t : Infinity;
    const ti = i < ins.length ? ins[i].t : Infinity;
    if (Math.min(tq, ti) > until) break;
    if (ti <= tq) {
      applyInput(st, ins[i]);
      if (ins[i].t > st.t) st.t = ins[i].t;
      i++;
    } else {
      st.queue.shift();
      if (q.t > st.t) st.t = q.t;
      runEvent(st, q);
    }
  }
  if (!st.result && until > st.t) st.t = until;
  return st;
}

function schedule(st, t, kind, d = {}) {
  const ev = { t, kind, d, id: ++st.seq };
  const q = st.queue;
  let k = q.length;
  while (k > 0 && (q[k - 1].t > t)) k--;
  q.splice(k, 0, ev);
  return ev;
}

function emit(st, ev) {
  if (!st.log) return;
  st.events.push({ t: st.t, ...ev });
  if (st.events.length > 400) st.events.splice(0, st.events.length - 400);
}

// ── 自分の位置（履歴から） ──
export function laneAt(p, x) {
  let l = p.lane0;
  for (const m of p.moves) {
    if (m.t <= x) l = m.lane;
    else break;
  }
  return l;
}
export function airAt(p, x) {
  for (const j of p.jumps) if (j.start <= x && x < j.end) return true;
  return false;
}
function holdingAt(p, x) {
  if (p.guardFrom != null && p.guardFrom <= x) return true;
  for (const g of p.guards) if (g.from <= x && x < g.to) return true;
  return false;
}
function releaseGuard(p, t) {
  if (p.guardFrom != null) {
    p.guards.push({ from: p.guardFrom, to: t });
    p.guardFrom = null;
  }
}
function pushSorted(arr, item) {
  arr.push(item);
  for (let k = arr.length - 1; k > 0 && arr[k - 1].t > arr[k].t; k--) [arr[k - 1], arr[k]] = [arr[k], arr[k - 1]];
}

// 古い履歴を捨てる（敵の番の始めに）
function prune(st, t) {
  const p = st.player;
  const cut = t - 4000;
  p.lane0 = laneAt(p, cut);
  p.moves = p.moves.filter((m) => m.t > cut);
  p.jumps = p.jumps.filter((j) => j.end > cut);
  p.sPress = p.sPress.filter((s) => s.t > cut);
  p.guards = p.guards.filter((g) => g.to > cut);
}

// ── 入力 ──
function applyInput(st, inp) {
  const p = st.player;
  const t = inp.t;
  switch (inp.k) {
    case 'left':
    case 'right': {
      if (airAt(p, t)) return;
      const cur = laneAt(p, t);
      const nl = clamp(cur + moveDir(st, inp.k, t), 0, 2);
      if (nl === cur) return;
      pushSorted(p.moves, { t, lane: nl });
      releaseGuard(p, t);
      emit(st, { type: 'move', lane: nl });
      return;
    }
    case 'jump': {
      if (airAt(p, t)) return;
      p.jumps.push({ start: t, end: t + st.tune.jumpMs });
      releaseGuard(p, t);
      emit(st, { type: 'jump' });
      return;
    }
    case 'guard': {
      if (airAt(p, t)) return;
      const valid = t - p.lastS > st.tune.parryLock;
      p.lastS = t;
      p.sPress.push({ t, valid });
      if (p.guardFrom == null) p.guardFrom = t;
      emit(st, { type: 'guard' });
      return;
    }
    case 'guardUp':
      releaseGuard(p, t);
      return;
    case 'finale':
      finale(st, t);
      return;
    case 'guardHold': {
      // 止めた後につづけたとき、S を押したままなら防いだまま戻す（パリィにはならない）
      if (airAt(p, t)) return;
      if (p.guardFrom == null) p.guardFrom = t;
      return;
    }
    case 'pass': {
      // トレーニングだけ：自分の番を飛ばす（よけの練習）
      const tr = st.turn;
      if (!st.training || tr?.kind !== 'player' || tr.cur || tr.ending) return;
      tr.ending = true;
      schedule(st, t + 300, 'playerEnd');
      return;
    }
    default: {
      const m = /^k([0-5])$/.exec(inp.k);
      if (!m) return;
      const idx = Number(m[1]);
      if (st.turn?.kind === 'player') techKey(st, idx, t);
      else if (st.turn?.kind === 'enemy') cutIn(st, idx, t);
    }
  }
}

// ── 予定された出来事 ──
function runEvent(st, ev) {
  const d = ev.d;
  switch (ev.kind) {
    case 'sway': {
      const p = st.player;
      const cur = laneAt(p, ev.t);
      const nl = clamp(cur + d.art.sway, 0, 2);
      const pushed = !airAt(p, ev.t) && nl !== cur;
      if (pushed) {
        pushSorted(p.moves, { t: ev.t, lane: nl, forced: true });
        releaseGuard(p, ev.t);
      }
      emit(st, { type: 'sway', dir: d.art.sway, pushed, lane: pushed ? nl : cur });
      return;
    }
    case 'release':
      emit(st, { type: 'release', art: d.art.id, kind: d.art.kind });
      return;
    case 'launch': {
      const h = d.hit;
      const p = st.player;
      if (h.spec === 'home') schedule(st, h.T - st.tune.homeLock, 'lock', { hit: h });
      else if (!h.lanes) h.lanes = specLanes(h, laneAt(p, ev.t));
      emit(st, { type: 'launch', kind: h.kind, lanes: h.lanes });
      return;
    }
    case 'lock':
      d.hit.lanes = [laneAt(st.player, ev.t)];
      emit(st, { type: 'lock', lanes: d.hit.lanes });
      return;
    case 'resolve':
      resolveHit(st, d.art, d.hit, ev.t);
      return;
    case 'enemyEnd':
      startPlayerTurn(st, ev.t);
      return;
    case 'playerStart':
      startPlayerTurn(st, ev.t);
      return;
    case 'techStart':
      startTech(st, ev.t, d.w, d.node, d.chain, d.sw);
      return;
    case 'techHit':
      techHit(st, ev.t, d);
      return;
    case 'techEnd':
      techEnd(st, ev.t, d);
      return;
    case 'playerEnd':
      playerEnd(st, ev.t);
      return;
  }
}

// ── 敵の番 ──
function normEntry(e) {
  return typeof e === 'string' ? { art: e } : e;
}

export function phaseFor(e) {
  const ratio = e.hp / e.maxHp;
  let ph = e.phase;
  e.def.phases.forEach((P, i) => {
    if (ratio <= P.hpBelow && i > ph) ph = i;
  });
  return ph;
}

export function chainLength(st) {
  const d = st.enemy.def;
  const diff = Math.floor((d.spd - st.player.spd) / 6);
  return clamp(d.chain + diff, 1, d.chainMax);
}

// 敵の番の予定を作る。commit=false なら次の番の見込み（帯の札に使う）
export function planChain(st, t0, commit) {
  const e = st.enemy;
  const ph = phaseFor(e);
  let rot = ph !== e.phase ? 0 : e.rot;
  const P = e.def.phases[ph];
  const n = chainLength(st);
  let cursor = t0 + 600;
  const arts = [];
  // 仕掛けは敵ごと。段（phase）の gim で変えられる（ラスボス）
  const G = P.gim ? { ...e.def, ...P.gim } : e.def;
  const on = (g) => !!g && rot % g.every === g.every - 1;
  for (let i = 0; i < n; i++) {
    const entry = normEntry(P.rotation[rot % P.rotation.length]);
    // 仕掛けは1つのアーツに1つだけ（重なったら前の方）。決まった番目のアーツに付く
    const pick = ['drowse', 'sway', 'chime', 'blizzard', 'mirror', 'tilt'].find((k) => on(G[k]));
    // まどろみ：札が眠って（伏せて）始まるまで見えない
    const sleep = pick === 'drowse';
    // 船の揺れ：溜めの途中で床が傾き1列流される（向きは交互）
    const sway = pick === 'sway' ? (Math.floor(rot / G.sway.every) % 2 ? 1 : -1) : 0;
    // 時の鐘：アーツの後、最後の当たりから チク・タク・ゴーン の3拍目にスラムが落ちる
    const chime = pick === 'chime';
    // 吹雪：列の奥の半分が雪で見えない（近くに来るまで、どの列か分からない）
    const blizzard = pick === 'blizzard';
    // 鏡：アーツの間は、左右（A・D）の向きが逆になる
    const mirror = pick === 'mirror';
    // 傾き：アーツの間、画面が傾く（向きは交互。見え方だけ）
    const tilt = pick === 'tilt' ? (Math.floor(rot / G.tilt.every) % 2 ? 1 : -1) : 0;
    rot++;
    const a = buildArt(st, entry, i, cursor, { sleep, sway, chime, blizzard, mirror, tilt, G });
    arts.push(a);
    cursor = a.next;
  }
  // 割り込み：決まった番目の敵の番の後、次の自分の番の途中に1つ攻撃が来る
  const turnNo = e.turnNo || 0;
  const I = P.interrupt || G.interrupt; // 段ごとに変えられる
  const intr = I && turnNo % I.every === I.every - 1 ? I.art : null;
  if (commit) {
    if (ph !== e.phase) {
      e.phase = ph;
      emit(st, { type: 'phase', phase: ph });
    }
    e.rot = rot;
    e.turnNo = turnNo + 1;
  }
  return { arts, end: cursor + 200, intr };
}

// 届くまでの時間：速さが途中で変わる（shift：道のりの at まで a 倍、そこから b 倍）・途中で止まる（pause）
function flightMs(h, travel) {
  let f = travel;
  if (h.shift) {
    const { at, a = 1, b = 1 } = h.shift;
    f = travel * (at / a + (1 - at) / b);
  }
  return f + (h.pause?.ms || 0);
}

// アーツ1つの予定（当たりの時刻と列）
function buildArt(st, entry, i, cursor, fl = {}) {
  const e = st.enemy;
  const travel = st.tune.travel[e.distance];
  const A = ARTS[entry.art];
  const windup = Math.round((entry.windup ?? A.windup) * (st.enemy.def.windupMul ?? 1)); // 裏（ディープ）は溜めが短い
  const release = cursor + windup;
  const hits = A.hits.map((h, j) => ({
    j,
    kind: h.kind ?? A.kind,
    spec: h.lanes,
    side: h.side,
    pow: h.pow ?? 1,
    launch: release + h.at,
    T: release + h.at + flightMs(h, travel),
    pause: h.pause || null, // フェイント：途中（at＝道のりの割合）で ms だけ止まる
    shift: h.shift || null, // 速さの変化
    fake: !!h.fake, // 鏡の偽物：色が薄く、当たらない
    lanes: Array.isArray(h.lanes) ? h.lanes.slice() : h.lanes === 'all' ? [0, 1, 2] : null,
    outcome: null,
  }));
  if (fl.chime) {
    const T0 = Math.max(...hits.map((h) => h.T));
    const T = T0 + 2 * st.tune.chimeBeat;
    hits.push({ j: hits.length, kind: 'slam', spec: 'all', pow: (fl.G || e.def).chime.pow ?? 1.2, launch: T - travel, T, lanes: [0, 1, 2], outcome: null, chime: true });
  }
  const last = Math.max(...hits.map((h) => h.T));
  const gap = entry.gap ?? A.gap ?? 0;
  return {
    i,
    id: entry.art,
    name: A.name,
    kind: A.kind,
    kinds: [...new Set(hits.filter((h) => !h.chime && !h.fake).map((h) => h.kind))],
    sleep: !!fl.sleep,
    sway: fl.sway || 0,
    chime: !!fl.chime,
    blizzard: !!fl.blizzard,
    mirror: !!fl.mirror,
    tilt: fl.tilt || 0,
    fakes: hits.some((h) => h.fake),
    swayAt: fl.sway ? release - 450 : null,
    start: cursor,
    windup,
    release,
    hits,
    last,
    gapFrom: gap ? last + 60 : null,
    gapTo: gap ? last + gap : null,
    cut: false,
    done: false,
    next: last + (gap || A.after || 300),
  };
}

function scheduleArt(st, a) {
  const late = Math.max(st.tune.stepLate, st.tune.parryLate);
  if (a.sway) schedule(st, a.swayAt, 'sway', { art: a });
  schedule(st, a.release, 'release', { art: a });
  for (const h of a.hits) {
    schedule(st, h.launch, 'launch', { art: a, hit: h });
    schedule(st, h.T + late, 'resolve', { art: a, hit: h });
  }
}

// 列の決め方（飛び出す瞬間の自分の列 l から）。画面の予測も同じ物を使う
export function specLanes(h, l) {
  if (h.spec === 'aim') return [l];
  if (h.spec === 'aim2') return l === 0 ? [0, 1] : l === 2 ? [1, 2] : h.side === 'R' ? [1, 2] : [0, 1];
  // 鏡写し：真ん中を軸に反対の列（真ん中にいれば side の側）
  if (h.spec === 'mir') return [l === 1 ? (h.side === 'R' ? 2 : 0) : 2 - l];
  return null;
}

// 今、動いている攻撃（敵の番のアーツ、自分の番の割り込み）
export function liveArts(st) {
  const tr = st.turn;
  if (tr?.kind === 'enemy') return tr.arts;
  if (tr?.kind === 'player' && tr.intr) return [tr.intr];
  return [];
}

// 鏡：左右の向きが逆になっている間（札が「いま」になってから、最後の当たりの少し後まで）
export const MIRROR_TAIL = 150;
export function mirrorAt(st, t) {
  const tr = st.turn;
  if (tr?.kind !== 'enemy') return false;
  return tr.arts.some((a) => a.mirror && t >= a.start && t <= a.last + MIRROR_TAIL);
}
// left・right の向き（-1・+1）。鏡の間は逆
export function moveDir(st, k, t) {
  const d = k === 'left' ? -1 : 1;
  return mirrorAt(st, t) ? -d : d;
}

function startEnemyTurn(st, t0, first = false) {
  prune(st, t0);
  const plan = planChain(st, t0, true);
  st.turn = { kind: 'enemy', start: t0, arts: plan.arts, end: plan.end };
  st.enemy.intrNext = plan.intr;
  st.stats.turns++;
  for (const a of plan.arts) scheduleArt(st, a);
  schedule(st, plan.end, 'enemyEnd');
  if (!first) emit(st, { type: 'turn', who: 'enemy' });
}

// よけたか：届いた瞬間か、届いた少し後（stepLate）に危ない列の外（ウェーブは空中）なら、よけた。
// 危ない列から出た時刻が届く stepEarly ms 前より後ならジャストステップ。画面の予測も同じ計算を使う。
export function dodgeCheck(p, lanes, K, T, tn) {
  const safe = (x) => !lanes.includes(laneAt(p, x)) || (K.jump && airAt(p, x));
  const x = safe(T) ? T : safe(T + tn.stepLate) ? T + tn.stepLate : null;
  if (x == null) return null;
  const pts = [];
  for (const m of p.moves) if (m.t <= x) pts.push(m.t);
  for (const j of p.jumps) if (j.start <= x) pts.push(j.start);
  pts.sort((a, c) => c - a);
  let since = -Infinity;
  for (const c of pts) {
    if (!safe(c - 0.5)) {
      since = c;
      break;
    }
  }
  return { outcome: since >= T - tn.stepEarly ? 'just' : 'step', offset: Number.isFinite(since) ? Math.round(since - T) : null };
}

function resolveHit(st, art, h, now) {
  const p = st.player;
  const e = st.enemy;
  const tn = st.tune;
  const T = h.T;
  const K = KIND[h.kind];
  if (!h.lanes) h.lanes = [laneAt(p, T - tn.homeLock)];
  if (h.fake) {
    // 鏡の偽物：当たらない（その列にいたら、割れて消えるのを見せる）
    h.outcome = 'fake';
    emit(st, { type: 'fake', lanes: h.lanes, inLane: h.lanes.includes(laneAt(p, T)), T });
    if (art.hits.every((x) => x.outcome)) {
      art.done = true;
      st.seen.add(art.id);
    }
    return;
  }
  let outcome;
  let offset = null; // 押した時刻と届いた時刻のずれ（ms、トレーニングで見せる）
  const dodge = dodgeCheck(p, h.lanes, K, T, tn);
  if (dodge) {
    outcome = dodge.outcome;
    offset = dodge.offset;
  } else if (K.guard && !airAt(p, T)) {
    const presses = p.sPress.filter((s) => s.valid && s.t >= T - tn.parryEarly && s.t <= T + tn.parryLate && !airAt(p, s.t));
    outcome = presses.length ? 'parry' : holdingAt(p, T) ? 'guard' : 'hit';
    if (presses.length) offset = Math.round(presses.reduce((b, s) => (Math.abs(s.t - T) < Math.abs(b - T) ? s.t : b), Infinity) - T);
    else {
      // 外れたときも、近くで押した S のずれを見せる
      const near = p.sPress.filter((s) => Math.abs(s.t - T) < 400);
      if (near.length) offset = Math.round(near.reduce((b, s) => (Math.abs(s.t - T) < Math.abs(b - T) ? s.t : b), Infinity) - T);
    }
  } else outcome = 'hit';

  h.outcome = outcome;
  st.stats[outcome]++;
  let dmg = 0;
  if (outcome === 'just') {
    p.tp = Math.min(100, p.tp + tn.tpJust);
    addCombo(st, 1);
  } else if (outcome === 'parry') {
    // パリィ・カウンター：たまったコンボを一撃に変えて返す（コンボは 0 に戻る＝防御では続かない）
    p.tp = Math.min(100, p.tp + tn.tpParry);
    const c = Math.min(p.combo, 20);
    p.combo = 0;
    e.brk += tn.parryBrk * (K.parryBreak || 1) + tn.counterBrk * c;
    const cd = dealDamage(st, tn.counterPow + tn.counterPer * c, null, false);
    st.stats.counterDmg = (st.stats.counterDmg || 0) + cd;
    emit(st, { type: 'counter', dmg: cd, combo: c });
  } else if (outcome === 'guard' || outcome === 'hit') {
    const mul = outcome === 'guard' ? tn.guardMul : 1;
    dmg = Math.max(1, Math.round((h.pow * e.def.atk * mul * 100) / (100 + p.def * 5)));
    p.combo = 0;
    damagePlayer(st, dmg);
  }
  h.offset = offset;
  emit(st, { type: 'outcome', outcome, kind: h.kind, lanes: h.lanes, dmg, art: art.id, offset, T });
  if (h === art.hits[art.hits.length - 1] || art.hits.every((x) => x.outcome)) {
    if (art.hits.every((x) => x.outcome)) {
      art.done = true;
      st.seen.add(art.id);
    }
  }
  if (!st.result) checkBreak(st, now);
}

// 回復（ワンドの技とカットイン）：最大 HP の割合
function healPlayer(st, frac) {
  const p = st.player;
  const n = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * frac));
  if (n <= 0) return;
  p.hp += n;
  st.stats.healed = (st.stats.healed || 0) + n;
  emit(st, { type: 'heal', n });
}

function damagePlayer(st, dmg) {
  const p = st.player;
  p.hp -= dmg;
  st.stats.dmgTaken += dmg;
  if (p.hp <= 0) {
    if (st.training) p.hp = 1;
    else {
      p.hp = 0;
      finish(st, 'lose');
    }
  }
}

function checkBreak(st, t) {
  const e = st.enemy;
  if (e.brk < e.brkMax) return;
  e.brk = 0;
  st.stats.breaks++;
  if (st.turn?.kind === 'enemy') {
    // 敵の番の残りが止まる
    st.queue = st.queue.filter((q) => !['release', 'launch', 'lock', 'resolve', 'enemyEnd', 'sway'].includes(q.kind)); // 揺れも止まる
    st.turn = { kind: 'stagger', start: t, until: t + 800, arts: st.turn.arts.filter((a) => a.done) };
    e.broken = true;
    e.intrNext = null; // 次の割り込みも来ない
    schedule(st, t + 800, 'playerStart');
    emit(st, { type: 'break' });
  } else if (st.turn?.kind === 'player') {
    e.broken = true;
    st.turn.actions++;
    const ia = st.turn.intr;
    if (ia && !ia.done) {
      // 割り込みの途中なら止まる
      st.queue = st.queue.filter((q) => !['release', 'launch', 'lock', 'resolve'].includes(q.kind));
      st.turn.intr = null;
    }
    emit(st, { type: 'break' });
  }
}

function cutIn(st, idx, t) {
  const p = st.player;
  if (t < p.cutLockUntil) return;
  const a = st.turn.arts.find((x) => x.gapFrom != null && t >= x.gapFrom && t <= x.gapTo);
  if (!a || a.cut) {
    // ギャップの外で押すと、しばらく出せない（連打よけ）
    p.cutLockUntil = t + st.tune.cutLock;
    emit(st, { type: 'cutMiss' });
    return;
  }
  const w = p.weapons[idx < 3 ? 0 : 1];
  const C = WEAPONS[w].cut[idx % 3];
  const tr7 = trait(st, w);
  const need = Math.max(0, Math.round(C.tp * st.tune.cutTpMul) - (tr7?.cutTp || 0));
  if (p.tp < need) {
    emit(st, { type: 'cutNoTp', need });
    return;
  }
  a.cut = true;
  p.tp -= need;
  st.stats.cut++;
  addCombo(st, 1);
  const dmg = dealDamage(st, C.pow, w, false);
  const brk = Math.round(C.brk * (1 + (tr7?.brkMul || 0)));
  st.enemy.brk += brk;
  emit(st, { type: 'cut', name: C.name, dmg, w, brk });
  const heal = (C.heal || 0) + (tr7?.cutHeal || 0);
  if (heal && !st.result) healPlayer(st, heal);
  if (!st.result) checkBreak(st, t);
}

// ── 自分の番 ──
export function actionsFor(spd) {
  return clamp(2 + Math.floor((spd - 10) / 10), 2, 4);
}

function startPlayerTurn(st, t) {
  const e = st.enemy;
  st.turn = { kind: 'player', start: t, actions: actionsFor(st.player.spd) + (st.tune.actionsAdd || 0) + (e.broken ? 1 : 0), cur: null, finale: false, busyUntil: t, ending: false, intr: null };
  if (e.intrNext && !e.broken) {
    // 割り込み：自分の番の始めから intrDelay 後に溜め始める（札は番の始めから「いま」の隣に出る）
    const a = buildArt(st, { art: e.intrNext }, 0, t + st.tune.intrDelay);
    a.intr = true;
    a.gapFrom = a.gapTo = null;
    st.turn.intr = a;
    scheduleArt(st, a);
  }
  e.intrNext = null;
  emit(st, { type: 'turn', who: 'player', broken: e.broken, intr: !!st.turn.intr });
}

function techKey(st, idx, t) {
  const p = st.player;
  const tr = st.turn;
  const tn = st.tune;
  const w = p.weapons[idx < 3 ? 0 : 1];
  const W = WEAPONS[w];
  const k = idx % 3;
  if (tr.cur) {
    const c = tr.cur;
    const N = c.node;
    if (!c.finale && N.link != null && !c.linked && !c.failed && c.chain < WEAPONS[c.weapon].maxChain + tn.chainAdd) {
      const center = c.s + N.link;
      const half = tn.linkHalf + (trait(st, c.weapon)?.linkHalf || 0);
      if (t >= center - half && t <= center + half) {
        c.linked = true;
        const sw = w !== c.weapon;
        const br = sw ? {} : branchOf(c.weapon, c.nodeId, p.tiers[c.weapon]);
        const nodeId = br[k] || W.base[k];
        addCombo(st, 1);
        p.tp = Math.min(100, p.tp + st.tune.tpLink + (W.tpBonus || 0));
        st.stats.link++;
        schedule(st, Math.max(t, center), 'techStart', { w, node: nodeId, chain: c.chain + 1, sw });
        emit(st, { type: 'link', off: Math.round(t - center), sw });
        return;
      }
      // 外れた（早すぎ・遅すぎ）：そこで止まる
      c.failed = true;
      st.stats.linkMiss++;
      emit(st, { type: 'linkMiss', off: Math.round(t - center) });
    }
    return;
  }
  if (t < tr.busyUntil || tr.actions <= 0 || tr.ending) return;
  tr.actions--;
  startTech(st, t, w, W.base[k], 1, false);
}

function startTech(st, t, w, nodeId, chain, sw) {
  const tr = st.turn;
  if (tr?.kind !== 'player') return;
  const N = WEAPONS[w].techs[nodeId];
  const tok = ++st.seq;
  tr.cur = { weapon: w, nodeId, node: N, s: t, chain, sw, linked: false, failed: false, tok };
  if (N.tp) st.player.tp = Math.min(100, st.player.tp + N.tp);
  // 特性：ランスは派生の技（キーの最初の技でない技）の威力が上がる。アックスはブレイクが上がる
  const tr7 = trait(st, w);
  const powMul = 1 + (tr7?.derMul && !WEAPONS[w].base.includes(nodeId) ? tr7.derMul : 0);
  const brkMul = 1 + (tr7?.brkMul || 0);
  N.hitAt.forEach((h, i) => schedule(st, t + h, 'techHit', { tok, w, pow: N.pow[i] * powMul, brk: i === 0 ? Math.round(N.brk * brkMul) : 0, sw, heal: i === 0 ? N.heal || 0 : 0 }));
  schedule(st, t + N.dur, 'techEnd', { tok });
  emit(st, { type: 'tech', w, node: nodeId, name: N.name, chain, sw });
}

function techHit(st, t, d) {
  if (st.turn?.kind !== 'player') return;
  const dmg = dealDamage(st, d.pow, d.w, d.sw);
  st.enemy.brk += d.brk;
  emit(st, { type: 'techHit', dmg, w: d.w });
  if (d.heal && !st.result) healPlayer(st, d.heal);
  if (!st.result) checkBreak(st, t);
}

function techEnd(st, t, d) {
  const tr = st.turn;
  if (tr?.kind !== 'player' || !tr.cur || tr.cur.tok !== d.tok) return;
  if (tr.cur.linked) return;
  tr.cur = null;
  tr.busyUntil = t;
  if (tr.actions <= 0 && !tr.ending) {
    tr.ending = true;
    const ready = st.player.tp >= 100 && !tr.finale;
    schedule(st, t + (ready ? 1500 : 450), 'playerEnd');
  }
}

function finale(st, t) {
  const tr = st.turn;
  const p = st.player;
  if (tr?.kind !== 'player' || tr.cur || tr.finale || p.tp < 100 || t < tr.busyUntil) return;
  tr.finale = true;
  p.tp = 0;
  st.stats.fin++;
  const tok = ++st.seq;
  tr.cur = { finale: true, node: FINALE, s: t, tok, linked: false };
  FINALE.hitAt.forEach((h, i) => schedule(st, t + h, 'techHit', { tok, w: null, pow: FINALE.pow[i] * st.tune.finaleMul, brk: FINALE.brk, sw: false }));
  schedule(st, t + FINALE.dur, 'techEnd', { tok });
  emit(st, { type: 'finale' });
}

function playerEnd(st, t) {
  const tr = st.turn;
  if (tr?.kind !== 'player') return;
  if (tr.intr && !tr.intr.done) {
    schedule(st, Math.max(t + 50, tr.intr.last + Math.max(st.tune.stepLate, st.tune.parryLate) + 150), 'playerEnd');
    return;
  }
  if (tr.cur) {
    // フィナーレの途中なら、終わってから
    schedule(st, tr.cur.s + tr.cur.node.dur + 450, 'playerEnd');
    return;
  }
  st.enemy.broken = false;
  startEnemyTurn(st, t);
}

// ── ダメージ・コンボ・終わり ──
function addCombo(st, n) {
  const p = st.player;
  p.combo += n;
  if (p.combo > st.stats.maxCombo) st.stats.maxCombo = p.combo;
}

export function comboMul(combo) {
  return 1 + 0.05 * Math.min(combo, 20);
}

// 段7 の特性（その武器が段7 のとき）
function trait(st, w) {
  return traitOf(w, st.player.tiers?.[w] ?? 1);
}

function dealDamage(st, pow, w, sw) {
  const p = st.player;
  const e = st.enemy;
  const range = w ? rangeMul(WEAPONS[w].range, e.distance) : 1;
  // カウンター・フィナーレ（武器なし）は武器1 の段と ★
  const tier = (w ? p.tierMul?.[w] : p.tierMul?.[p.weapons?.[0]]) ?? 1;
  const raw = pow * p.atk * tier * comboMul(p.combo) * range * (e.broken ? 1.5 : 1) * (sw ? 1.1 : 1);
  const dmg = Math.max(1, Math.round((raw * 100) / (100 + e.def.def * 5)));
  e.hp -= dmg;
  st.stats.dmgDealt += dmg;
  if (e.hp <= 0) {
    if (st.training) e.hp = e.maxHp;
    else {
      e.hp = 0;
      finish(st, 'win');
    }
  }
  return dmg;
}

function finish(st, result) {
  st.result = result;
  st.queue = [];
  emit(st, { type: result });
}

// ── 帯（オーメン）：これから来るアーツの札 ──
export function readCount(st) {
  return Math.max(1, st.player.read - (RANK_READ[st.enemy.def.rank] ?? 0) - (st.enemy.def.deepRead || 0));
}

// 攻撃が今どこにいるか：1＝奥（放った所）・0＝足元。フェイントは途中で止まる
export function hitZ(h, t) {
  if (h.shift) {
    const { at, a = 1, b = 1 } = h.shift;
    const base = (h.T - h.launch) / (at / a + (1 - at) / b);
    const t1 = h.launch + (base * at) / a;
    return t < t1 ? 1 - ((t - h.launch) * a) / base : 1 - at - ((t - t1) * b) / base;
  }
  if (!h.pause) return 1 - (t - h.launch) / (h.T - h.launch);
  const travel = h.T - h.launch - h.pause.ms;
  const stopAt = h.launch + travel * h.pause.at;
  if (t < stopAt) return 1 - (t - h.launch) / travel;
  if (t < stopAt + h.pause.ms) return 1 - h.pause.at;
  return (h.T - t) / travel;
}
// 吹雪で見えない奥の割合（z がこれより大きい攻撃は見えない）
export const BLIZZARD_Z = 0.45;

export function omen(st) {
  let arts;
  let intrNext = null;
  if (st.turn?.kind === 'enemy') {
    arts = st.turn.arts.filter((a) => !a.done);
    intrNext = st.enemy.intrNext;
  } else {
    const pl = planChain(st, 0, false);
    arts = pl.arts;
    intrNext = pl.intr;
  }
  const read = readCount(st);
  // 割り込みの札は伏せない（いつも見える）
  const intrCard = (id, now) => ({
    id, name: ARTS[id].name, kind: ARTS[id].kind, kinds: [ARTS[id].kind], sway: 0, chime: false, blizzard: false, mirror: false, tilt: 0, intr: true,
    face: st.seen.has(id) ? 'known' : 'unknown', gap: false, now,
  });
  const cards = arts.map((a, i) => ({
    id: a.id,
    name: a.name,
    kind: a.kind,
    kinds: a.kinds || [a.kind],
    sway: a.sway || 0,
    chime: !!a.chime,
    blizzard: !!a.blizzard,
    mirror: !!a.mirror,
    tilt: a.tilt || 0,
    fakes: !!a.fakes,
    intr: false,
    face: i >= read ? 'veil' : a.sleep && !(st.turn?.kind === 'enemy' && st.t >= a.start) ? 'sleep' : st.seen.has(a.id) ? 'known' : 'unknown',
    gap: a.gapFrom != null,
    now: st.turn?.kind === 'enemy' && st.t >= a.start,
  }));
  const ia = st.turn?.kind === 'player' ? st.turn.intr : null;
  if (ia && !ia.done) cards.unshift(intrCard(ia.id, st.t >= ia.start));
  if (intrNext) cards.push(intrCard(intrNext, false));
  return cards;
}
