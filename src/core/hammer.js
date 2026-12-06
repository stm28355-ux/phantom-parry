// 打ち（ハンマー）：鍛えるたびの金床のリズム。純粋な関数（同じ入力なら同じ結果）。
// 焼けた印が3列を奥から流れてくる。A・D で槌を動かし、届いた瞬間に J で打つ。
// 大きい印は J を2回、長い印は S で押さえて、合図（終わり）で離す（クエンチ）。
// 譜面は武器の種類と段で決まる（毎回同じ）。段が上がるほど長く速い。


export const HAMMER = { good: 70, ok: 130, holdEarly: 300, bigGap: 450, bigLate: 250, travel: 1400 };

// 武器の種類ごとの打ちの型：印の混ざり方と、列の跳び方
export const HAMMER_STYLE = {
  blade: { tap: 0.75, big: 0.15, long: 0.1, jump: 1, gap: 1 },
  bow: { tap: 0.6, big: 0.1, long: 0.3, jump: 2, gap: 1 },
  lance: { tap: 0.5, big: 0.35, long: 0.15, jump: 1, gap: 1 },
  axe: { tap: 0.35, big: 0.45, long: 0.2, jump: 1, gap: 1.5 },
  wand: { tap: 0.4, big: 0.1, long: 0.5, jump: 2, gap: 1 },
};

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// 譜面：{ bpm, beat, notes:[{T, lane, kind, dur}], end }
export function hammerChart(weapon, tier) {
  const st = HAMMER_STYLE[weapon] || HAMMER_STYLE.blade;
  const rnd = mulberry32(hashStr(`${weapon}:${tier}`));
  const bpm = 96 + 8 * (tier - 1);
  const beat = 60000 / bpm;
  const len = 20000 + ((tier - 1) * 10000) / 6; // 20〜30秒
  const notes = [];
  let T = 2400; // 始まりは少し待つ
  let lane = 1;
  let k = 0;
  while (T < len) {
    const r = rnd();
    const kind = k < 3 ? 'tap' : r < st.tap ? 'tap' : r < st.tap + st.big ? 'big' : 'long';
    const d = Math.floor(rnd() * (2 * st.jump + 1)) - st.jump;
    lane = Math.max(0, Math.min(2, lane + d));
    const dur = kind === 'long' ? beat * 2 : 0;
    notes.push({ T: Math.round(T), lane, kind, dur: Math.round(dur) });
    T += kind === 'long' ? beat * 3 : kind === 'big' ? beat * 1.5 * st.gap : beat * st.gap;
    k++;
  }
  return { bpm, beat, notes, end: Math.round(T + 1200) };
}

export function createHammer(weapon, tier) {
  const ch = hammerChart(weapon, tier);
  return {
    weapon, tier, ...ch, t: 0, lane: 1, whiff: 0, holding: null, events: [],
    notes: ch.notes.map((n) => ({ ...n, res: null, first: null, held: null })),
  };
}

function judge(off) {
  const a = Math.abs(off);
  return a <= HAMMER.good ? 'good' : a <= HAMMER.ok ? 'ok' : null;
}
function settle(h, n, res, t) {
  n.res = res;
  h.events.push({ type: 'note', res, kind: n.kind, lane: n.lane, t, T: n.T });
}

// 入力 1つ（k：left・right・strike・hold・release）。時刻の順に渡す
export function hammerInput(h, { t, k }) {
  hammerAdvance(h, t);
  if (k === 'left' || k === 'right') {
    h.lane = Math.max(0, Math.min(2, h.lane + (k === 'left' ? -1 : 1)));
    h.events.push({ type: 'move', lane: h.lane, t });
    return;
  }
  if (k === 'strike') {
    // 大きい印の2回目
    const big = h.notes.find((n) => !n.res && n.kind === 'big' && n.first && n.lane === h.lane && t - n.first.t <= HAMMER.bigGap);
    if (big) {
      settle(h, big, big.first.res, t);
      h.events.push({ type: 'strike', t, lane: h.lane, ok: true, second: true });
      return;
    }
    const n = h.notes.find((x) => !x.res && !x.first && x.kind !== 'long' && x.lane === h.lane && judge(t - x.T));
    if (!n && h.bigLate && t - h.bigLate.t <= HAMMER.bigLate && h.bigLate.lane === h.lane) {
      // 大きい印の2回目が遅れた：空振りにはしない（印は「よし」に下がっている）
      h.events.push({ type: 'strike', t, lane: h.lane, ok: false, late: true });
      h.bigLate = null;
      return;
    }
    if (!n) {
      h.whiff++;
      h.events.push({ type: 'strike', t, lane: h.lane, ok: false });
      return;
    }
    const res = judge(t - n.T);
    h.events.push({ type: 'strike', t, lane: h.lane, ok: true, off: t - n.T, first: n.kind === 'big' });
    if (n.kind === 'big') n.first = { t, res };
    else settle(h, n, res, t);
    return;
  }
  if (k === 'hold') {
    // 長い印：届く少し前（holdEarly）から押さえてよい
    const n = h.notes.find((x) => !x.res && !x.held && x.kind === 'long' && x.lane === h.lane && t - x.T >= -HAMMER.holdEarly && t - x.T <= HAMMER.ok);
    h.events.push({ type: 'hold', t, lane: h.lane, ok: !!n });
    if (n) {
      n.held = { t, res: judge(t - n.T) || 'ok' };
      h.holding = n;
    } else h.whiff++;
    return;
  }
  if (k === 'release' && h.holding) {
    const n = h.holding;
    h.holding = null;
    const off = t - (n.T + n.dur);
    const r2 = judge(off);
    const res = !r2 ? 'ok' : r2 === 'good' && n.held.res === 'good' ? 'good' : 'ok';
    h.events.push({ type: 'quench', t, ok: !!r2, off, lane: n.lane });
    settle(h, n, res, t);
  }
}

// 時が過ぎた印を決める（逃した印は miss、大きい印の1回だけは ok、長い印を離さなかったら ok）
export function hammerAdvance(h, t) {
  h.t = Math.max(h.t, t);
  for (const n of h.notes) {
    if (n.res) continue;
    if (n.kind === 'big' && n.first) {
      if (t - n.first.t > HAMMER.bigGap) {
        settle(h, n, 'ok', t);
        h.bigLate = { t: n.first.t + HAMMER.bigGap, lane: n.lane };
      }
    } else if (n.kind === 'long' && n.held) {
      if (t > n.T + n.dur + HAMMER.ok) {
        if (h.holding === n) h.holding = null;
        settle(h, n, 'ok', t);
      }
    } else if (t > n.T + HAMMER.ok) settle(h, n, 'miss', t);
  }
  if (!h.done && t >= h.end && h.notes.every((n) => n.res)) h.done = true;
}

// 点：good 2・ok 1・空振りは −1。★3 は 85% 以上、★2 は 60% 以上
export function hammerResult(h) {
  const c = { good: 0, ok: 0, miss: 0 };
  for (const n of h.notes) if (n.res) c[n.res]++;
  const pts = Math.max(0, 2 * c.good + c.ok - h.whiff);
  const ratio = h.notes.length ? pts / (2 * h.notes.length) : 0;
  return { ...c, whiff: h.whiff, ratio, stars: ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : 1 };
}

// うまい打ち手（テストとボット用）：印ごとに正しい列へ動いて、ずれ off で打つ
export function perfectInputs(h, off = 0) {
  const ins = [];
  let lane = 1;
  for (const n of h.notes) {
    const at = n.T - 250;
    while (lane !== n.lane) {
      const k = n.lane < lane ? 'left' : 'right';
      lane += k === 'left' ? -1 : 1;
      ins.push({ t: at - 20 * Math.abs(n.lane - lane), k });
    }
    if (n.kind === 'tap') ins.push({ t: n.T + off, k: 'strike' });
    if (n.kind === 'big') ins.push({ t: n.T + off, k: 'strike' }, { t: n.T + off + 150, k: 'strike' });
    if (n.kind === 'long') ins.push({ t: n.T + off, k: 'hold' }, { t: n.T + n.dur + off, k: 'release' });
  }
  return ins.sort((a, b) => a.t - b.t);
}
