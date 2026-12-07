// 自分（ドリフター）の絵と動き。後ろ姿で敵のほうを向く。足元が (0,0)、上がマイナス。
// 左の手に武器1（J K L）、右の手に武器2（U I O）。poseOf で形を決め、drawDrifter で描く。
// 角度：a は腕の向き、b は武器の先の向き（どちらも 0＝下、π/2＝外、π＝上）。右の手で書き、左は鏡に映す。
// 前に出した手（奥へ伸ばした手）は体より先に描いて、体に隠れるように（behind）。

import { WEAPONS, FINALE } from '../data/weapons.js';

const PI = Math.PI;
const SH = 19; // 肩の x（体の真ん中から）
const SY = -72; // 肩の y
const ARM = 30;
export const WLEN = { blade: 70, bow: 54, lance: 110, axe: 64, wand: 64 };
const TWO = { bow: true, lance: true, axe: true }; // 両手で振る（もう1つの武器は背中へ）

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const eo3 = (k) => 1 - (1 - k) ** 3;
const eio = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, PI * 2);
  g.fill();
}
function star(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + rot + (i * PI) / 5;
    const r2 = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
  }
  g.closePath();
  g.fill();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
// 太さの変わる帯（マフラーの端・旗）
function ribbon(g, pts, w0, w1) {
  const L = [];
  const R = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const o = pts[Math.max(0, i - 1)];
    let nx = -(q[1] - o[1]);
    let ny = q[0] - o[0];
    const d = Math.hypot(nx, ny) || 1;
    nx /= d;
    ny /= d;
    const w = lerp(w0, w1, i / (pts.length - 1)) / 2;
    L.push([p[0] + nx * w, p[1] + ny * w]);
    R.push([p[0] - nx * w, p[1] - ny * w]);
  }
  g.beginPath();
  g.moveTo(L[0][0], L[0][1]);
  for (const p of L) g.lineTo(p[0], p[1]);
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  g.closePath();
  g.fill();
}

// ── 武器の絵（手の位置が (0,0)、先は上 -y） ──
function wBlade(g, c) {
  // 刃
  const bg = g.createLinearGradient(-6, 0, 6, 0);
  bg.addColorStop(0, '#fffbe8');
  bg.addColorStop(0.5, shade(c, 0.35));
  bg.addColorStop(1, shade(c, -0.25));
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(-5, -7);
  g.lineTo(-4.5, -56);
  g.quadraticCurveTo(-3, -64, 0, -70);
  g.quadraticCurveTo(3, -64, 4.5, -56);
  g.lineTo(5, -7);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(0, -60);
  g.stroke();
  // つば・柄・頭
  g.fillStyle = '#c9a24a';
  rr(g, -14, -8, 28, 6, 3);
  g.fill();
  g.fillStyle = c;
  ell(g, 0, -5, 3, 3);
  g.fillStyle = '#4a3324';
  rr(g, -3, -2, 6, 17, 2);
  g.fill();
  g.strokeStyle = '#6e5038';
  g.lineWidth = 1.2;
  for (let y = 2; y < 14; y += 4) {
    g.beginPath();
    g.moveTo(-3, y);
    g.lineTo(3, y + 2);
    g.stroke();
  }
  g.fillStyle = '#e8c25a';
  ell(g, 0, 17, 4, 4);
}
// pull：弦を引く点（武器の向きの座標）。なければまっすぐ
function wBow(g, c, pull) {
  const tipU = [-4, -54];
  const tipD = [-4, 54];
  // 弦
  g.strokeStyle = 'rgba(245,240,220,0.9)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(tipU[0], tipU[1]);
  if (pull) g.lineTo(pull[0], pull[1]);
  g.lineTo(tipD[0], tipD[1]);
  g.stroke();
  // 弓の木（外にふくらみ、先が反る）
  g.lineCap = 'round';
  g.strokeStyle = shade(c, -0.45);
  g.lineWidth = 6;
  const limb = () => {
    g.beginPath();
    g.moveTo(tipU[0], tipU[1]);
    g.quadraticCurveTo(2, -50, 6, -34);
    g.quadraticCurveTo(10, -14, 3, 0);
    g.quadraticCurveTo(10, 14, 6, 34);
    g.quadraticCurveTo(2, 50, tipD[0], tipD[1]);
    g.stroke();
  };
  limb();
  g.strokeStyle = c;
  g.lineWidth = 2.6;
  limb();
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(5, -32);
  g.quadraticCurveTo(8, -16, 4, -4);
  g.stroke();
  // 握り・先の葉
  g.fillStyle = '#6b4a32';
  rr(g, -1, -8, 8, 16, 3);
  g.fill();
  g.fillStyle = shade(c, 0.3);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(-2, s * 50, 3, 6, s * 0.5, 0, PI * 2);
    g.fill();
  }
}
function wLance(g, c, t) {
  // 柄
  g.lineCap = 'round';
  g.strokeStyle = '#7a5a3e';
  g.lineWidth = 5.5;
  g.beginPath();
  g.moveTo(0, 40);
  g.lineTo(0, -84);
  g.stroke();
  g.strokeStyle = 'rgba(255,230,200,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-1.2, 36);
  g.lineTo(-1.2, -80);
  g.stroke();
  // 旗（ひらひら）
  const f = Math.sin(t / 140);
  g.fillStyle = '#4f6fc4';
  g.beginPath();
  g.moveTo(1, -80);
  g.quadraticCurveTo(14, -78 + f * 3, 26, -74 + f * 5);
  g.lineTo(18, -68 + f * 3);
  g.quadraticCurveTo(12, -66, 1, -66);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffe9a8';
  star(g, 10, -73 + f * 2, 2.6);
  // 金の輪・穂先
  g.fillStyle = '#e8c25a';
  rr(g, -4.5, -88, 9, 5, 2);
  g.fill();
  const hg = g.createLinearGradient(-6, 0, 6, 0);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(1, shade(c, -0.25));
  g.fillStyle = hg;
  g.beginPath();
  g.moveTo(0, -88);
  g.quadraticCurveTo(-8, -98, 0, -112);
  g.quadraticCurveTo(8, -98, 0, -88);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -91);
  g.lineTo(0, -108);
  g.stroke();
  g.fillStyle = '#e8c25a';
  ell(g, 0, 42, 3.5, 3.5);
}
function wAxe(g, c) {
  g.lineCap = 'round';
  g.strokeStyle = '#7a5a3e';
  g.lineWidth = 6.5;
  g.beginPath();
  g.moveTo(0, 26);
  g.lineTo(0, -62);
  g.stroke();
  g.strokeStyle = 'rgba(255,230,200,0.3)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-1.5, 22);
  g.lineTo(-1.5, -58);
  g.stroke();
  g.strokeStyle = '#4a3324';
  g.lineWidth = 2;
  for (let y = 6; y < 24; y += 5) {
    g.beginPath();
    g.moveTo(-3.5, y);
    g.lineTo(3.5, y + 2.5);
    g.stroke();
  }
  // 背のとげ
  g.fillStyle = shade(c, -0.45);
  g.beginPath();
  g.moveTo(-2, -58);
  g.lineTo(-15, -52);
  g.lineTo(-2, -46);
  g.fill();
  // 三日月の刃（外向き）
  const ag = g.createLinearGradient(0, 0, 32, 0);
  ag.addColorStop(0, shade(c, -0.35));
  ag.addColorStop(0.7, c);
  ag.addColorStop(1, shade(c, 0.55));
  g.fillStyle = ag;
  g.beginPath();
  g.moveTo(2, -64);
  g.quadraticCurveTo(14, -62, 22, -74);
  g.quadraticCurveTo(40, -52, 22, -30);
  g.quadraticCurveTo(14, -42, 2, -40);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,240,220,0.85)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(23, -71);
  g.quadraticCurveTo(37, -52, 23, -33);
  g.stroke();
  g.fillStyle = '#3a2a1e';
  rr(g, -4, -60, 8, 18, 2);
  g.fill();
  g.fillStyle = '#e8c25a';
  ell(g, 0, -51, 2.2, 2.2);
}
function wWand(g, c, t, power) {
  g.lineCap = 'round';
  g.strokeStyle = '#8f7cc4';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, 36);
  g.lineTo(0, -46);
  g.stroke();
  g.strokeStyle = 'rgba(230,220,255,0.6)';
  g.lineWidth = 1.5;
  for (let y = 30; y > -44; y -= 12) {
    g.beginPath();
    g.moveTo(-2.5, y);
    g.lineTo(2.5, y - 6);
    g.stroke();
  }
  // 三日月の受け
  g.strokeStyle = '#e8c25a';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, -56, 12, 0.15 * PI, 0.85 * PI);
  g.stroke();
  // リボン
  const f = Math.sin(t / 170);
  g.fillStyle = '#f2a6d0';
  ribbon(g, [[0, -44], [8, -40 + f * 2], [14, -30 + f * 3], [12, -20 + f * 4]], 5, 1.5);
  ribbon(g, [[0, -44], [-6, -38 - f * 2], [-10, -28 - f * 2], [-6, -18 - f * 3]], 4, 1.2);
  // 星（溜めで強く光る）
  const pw = 0.4 + 0.6 * power;
  const sg = g.createRadialGradient(0, -58, 2, 0, -58, 26 + 14 * power);
  sg.addColorStop(0, rgba(c, 0.7 * pw));
  sg.addColorStop(1, rgba(c, 0));
  g.fillStyle = sg;
  ell(g, 0, -58, 26 + 14 * power, 26 + 14 * power);
  g.fillStyle = shade(c, 0.4);
  star(g, 0, -58, 12 + 2 * power, Math.sin(t / 500) * 0.2);
  g.fillStyle = '#ffffff';
  star(g, 0, -58, 5.5, Math.sin(t / 500) * 0.2);
}

function drawWeapon(g, w, t, pull, power) {
  const c = WEAPONS[w]?.color || '#ffd166';
  if (w === 'bow') wBow(g, c, pull);
  else if (w === 'lance') wLance(g, c, t);
  else if (w === 'axe') wAxe(g, c);
  else if (w === 'wand') wWand(g, c, t, power);
  else wBlade(g, c);
}

// ── ポーズ（右の手で書く。左は鏡） ──
const REST = {
  blade: { a: 0.35, b: PI - 0.55 },
  bow: { a: 0.26, b: PI - 0.1, dy: 4 },
  lance: { a: 0.3, b: PI - 0.24, dy: 10 },
  axe: { a: 0.24, b: PI - 0.5 },
  wand: { a: 0.3, b: PI - 0.3 },
};
const GUARD = { a: PI - 0.3, reach: 0.72, b: PI + 0.62, len: 0.9, behind: true };
const PARRY_OUT = { a: PI - 1.3, reach: 1, b: PI - 1.55, len: 1 };
// 技の振り：溜め（wind）→ 振り切り（end）。刃は当たりごとに左右へ往復、ほかは同じ振りをくり返す
const KF = {
  blade: [
    { wind: { a: 1.8, b: PI - 1.1, dy: -4 }, end: { a: PI + 0.42, b: PI + 1.4, reach: 0.9, behind: true }, thr: 0.35 },
    { wind: { a: PI + 0.42, b: PI + 1.4, reach: 0.9, behind: true }, end: { a: 1.8, b: PI - 1.1, dy: -4 }, thr: 0.6 },
  ],
  bow: [{ wind: { a: PI - 0.62, reach: 0.9, b: PI - 0.08, dy: -4, behind: true }, end: { a: PI - 0.72, reach: 0.9, b: PI - 0.2, dy: -2, behind: true }, thr: 0 }],
  lance: [{ wind: { a: 0.75, reach: 0.95, b: PI - 0.22, dy: 14, sc: 1.06 }, end: { a: PI - 1.0, reach: 1, b: PI - 0.1, dy: -30, sc: 0.84, behind: true }, thr: 0.15 }],
  axe: [{ wind: { a: PI - 0.1, reach: 0.95, b: PI + 0.38, sc: 1.12, dy: -4 }, end: { a: PI - 0.42, reach: 0.55, b: PI - 0.06, len: 0.42, sc: 0.92, dy: -6, behind: true }, thr: 0.3 }],
  wand: [{ wind: { a: PI - 0.55, b: PI - 0.2, dy: -2 }, end: { a: PI - 0.28, b: PI + 0.04, reach: 1, dy: -6 }, thr: 1 }],
};
const FIN_WIND = { a: PI - 0.22, reach: 0.95, b: PI + 0.55, sc: 1.08, dy: -4 };
const FIN_END = { a: PI - 0.5, reach: 0.6, b: PI + 0.1, len: 0.36, sc: 0.95, dy: -6, behind: true };

function mix(p, q, k, thr = 0.5) {
  return {
    a: lerp(p.a, q.a, k),
    b: lerp(p.b, q.b, k),
    reach: lerp(p.reach ?? 1, q.reach ?? 1, k),
    dx: lerp(p.dx ?? 0, q.dx ?? 0, k),
    dy: lerp(p.dy ?? 0, q.dy ?? 0, k),
    len: lerp(p.len ?? 1, q.len ?? 1, k),
    sc: lerp(p.sc ?? 1, q.sc ?? 1, k),
    behind: k >= thr ? !!q.behind : !!p.behind,
  };
}

// 当たりの前後に分ける：溜め（前の当たりの後〜当たりの 70ms 前）→ 振り（〜当たりの 90ms 後）→ 戻り
function phaseOf(el, hitAt, dur) {
  for (let i = 0; i < hitAt.length; i++) {
    const h = hitAt[i];
    if (el < h + 90) {
      const s0 = i === 0 ? 0 : hitAt[i - 1] + 90;
      const w1 = Math.max(s0 + 1, h - 70);
      if (el < w1) return { ph: 'wind', k: clamp((el - s0) / (w1 - s0), 0, 1), i };
      return { ph: 'strike', k: clamp((el - w1) / (h + 90 - w1), 0, 1), i };
    }
  }
  const last = hitAt[hitAt.length - 1] + 90;
  return { ph: 'rec', k: clamp((el - last) / Math.max(1, dur - last), 0, 1), i: hitAt.length - 1 };
}

// 技の腕：主の手の形と、溜めの強さ（弦・星）
function techArm(w, hitAt, dur, el, par, from) {
  const kfs = KF[w] || KF.blade;
  const kf = (i) => kfs[(i + par) % kfs.length];
  const f = phaseOf(el, hitAt, dur);
  const rest = REST[w] || REST.blade;
  if (f.ph === 'wind') {
    const start = f.i === 0 ? from || rest : kf(f.i - 1).end;
    return { arm: mix(start, kf(f.i).wind, eio(f.k), 1), pow: f.k, ph: f, strike: false };
  }
  if (f.ph === 'strike') {
    const K = kf(f.i);
    return { arm: mix(K.wind, K.end, eo3(f.k), K.thr), pow: 1 - f.k, ph: f, strike: true };
  }
  return { arm: mix(kf(f.i).end, rest, eio(f.k), 0.5), pow: 0, ph: f, strike: false };
}

// 入力 I：{ t, weapons, on, lift, guard, parry, brace, hit, dx, tech:{w,hitAt,dur,el,par,from,heal,cut}, finale, result, resEl }
// （parry・brace・hit は起きてからの ms）
export function poseOf(I) {
  const [w1, w2] = I.weapons;
  const t = I.t;
  const beat = (t % 520) / 520;
  const P = {
    t,
    w: [w1, w2],
    on: I.on,
    bob: -Math.abs(Math.sin(beat * PI)) * 2.5,
    lean: 0,
    sq: 0,
    sx: 0,
    legs: [
      [-11, -Math.max(0, Math.sin(beat * PI * 2)) * 2.5],
      [11, -Math.max(0, -Math.sin(beat * PI * 2)) * 2.5],
    ],
    hem: Math.sin((t / 520) * PI * 2) * 0.25,
    flare: 0,
    scarf: 0.5,
    scarfUp: 0,
    head: 0,
    arms: [{ ...(REST[w1] || REST.blade) }, { ...(REST[w2] || REST.blade) }],
    stow: [false, false],
    pull: null,
    trails: [],
    power: [0, 0],
    tint: null,
    glow: null,
    fx: [],
  };
  // 横へ動く：動く向きに傾き、足を開き、マントとマフラーは後ろへ流れる
  const m = clamp((I.dx || 0) / 110, -1, 1);
  if (Math.abs(m) > 0.02) {
    P.lean = m * 0.2;
    P.legs[m > 0 ? 1 : 0][0] += m * 10;
    P.legs[m > 0 ? 0 : 1][0] -= m * 4;
    P.legs[0][1] = 0;
    P.legs[1][1] = 0;
    P.hem = -m * 1.2;
    P.scarf = -m * 1.6;
    P.bob = 0;
    for (const s of [0, 1]) P.arms[s].a += (s === 0 ? 1 : -1) * m * 0.25;
  }
  // 防ぐ：両手を前に出し、武器を頭の上で交差（少しかがむ）
  if (I.guard) {
    P.arms = [{ ...GUARD }, { ...GUARD }];
    P.sq = 0.05;
    P.bob = 0;
    P.legs = [[-14, 0], [14, 0]];
  }
  // 受け止めた（ガード）：少し押される
  if (I.brace != null && I.brace < 200) {
    const k = 1 - I.brace / 200;
    P.sq += 0.05 * k;
    P.dy = 4 * k;
  }
  // パリィ：交差した武器を左右へ払う（光の弧）
  if (I.parry != null && I.parry < 300) {
    const k = clamp(I.parry / 160, 0, 1);
    const back = clamp((I.parry - 180) / 120, 0, 1);
    const base = I.guard ? GUARD : null;
    for (const s of [0, 1]) {
      const rest = base || REST[P.w[s]] || REST.blade;
      const out = mix(GUARD, PARRY_OUT, eo3(k), 0.4);
      P.arms[s] = back > 0 ? mix(out, rest, eio(back), 0.6) : out;
    }
    P.trailFn = (dt) => {
      const e = I.parry - dt;
      if (e < 0 || e > 170) return null;
      const kk = clamp(e / 160, 0, 1);
      return [mix(GUARD, PARRY_OUT, eo3(kk), 0.4), mix(GUARD, PARRY_OUT, eo3(kk), 0.4)];
    };
    P.trailColor = '#9ff0ff';
    P.trailSides = [0, 1];
    if (I.parry < 200) P.tint = { color: '#bff6ff', k: 0.35 * (1 - I.parry / 200) };
    P.sq = 0;
  }
  // 技
  if (I.tech) {
    const T = I.tech;
    const s = P.w[0] === T.w ? 0 : 1;
    const o = 1 - s;
    const r = techArm(T.w, T.hitAt, T.dur, T.el, T.par || 0, T.from);
    P.arms[s] = r.arm;
    P.power[s] = T.w === 'wand' ? Math.max(r.ph.ph === 'wind' ? r.ph.k : 0, r.strike ? 1 - r.ph.k : 0) : 0;
    if (T.cut) {
      P.arms[s].sc *= 1.1;
      P.glow = { color: WEAPONS[T.w].color, k: 1 - clamp(T.el / 520, 0, 1) };
    }
    if (TWO[T.w] && !(T.w === 'bow' && r.ph.ph === 'rec')) {
      P.stow[o] = true;
      P.assist = { s, o, w: T.w };
    }
    if (T.w === 'bow') {
      const f = r.ph;
      const pk = f.ph === 'wind' ? eio(f.k) : f.ph === 'strike' ? Math.max(0, 1 - f.k / 0.25) : 0;
      P.pull = { s, k: f.ph === 'rec' ? 0 : pk };
    }
    if (T.heal && r.ph.ph !== 'rec') P.fx.push({ kind: 'heal', k: r.ph.ph === 'wind' ? r.ph.k : 1 });
    if (r.strike && T.w === 'wand') P.fx.push({ kind: 'burst', s, k: r.ph.k, color: WEAPONS.wand.color });
    P.trailFn = (dt) => {
      const e = T.el - dt;
      if (e < 0) return null;
      const q = techArm(T.w, T.hitAt, T.dur, e, T.par || 0, T.from);
      if (!q.strike) return null;
      const arr = [null, null];
      arr[s] = q.arm;
      return arr;
    };
    P.trailColor = WEAPONS[T.w].color;
    P.trailSides = [s];
    P.lean += (s === 0 ? -1 : 1) * (r.strike ? 0.06 * (1 - r.ph.k) : r.ph.ph === 'wind' ? 0.03 * r.ph.k : 0);
    P.sq = 0;
    P.legs = [[-14, 0], [14, 0]];
    if (T.w === 'axe' && r.strike) P.sq = 0.06 * (1 - r.ph.k);
  }
  // フィナーレ：両方の武器を頭の上で交差して溜め、跳んで振り下ろす
  if (I.finale != null) {
    const e = I.finale;
    const h = FINALE.hitAt[0];
    const f = phaseOf(e, [h], FINALE.dur);
    const arm = (s) => {
      const rest = REST[P.w[s]] || REST.blade;
      if (f.ph === 'wind') return mix(rest, FIN_WIND, eio(f.k), 1);
      if (f.ph === 'strike') return mix(FIN_WIND, FIN_END, eo3(f.k), 0.3);
      return mix(FIN_END, rest, eio(f.k), 0.5);
    };
    P.arms = [arm(0), arm(1)];
    P.hop = f.ph === 'wind' ? Math.sin(PI * clamp((f.k - 0.6) / 0.4, 0, 1) * 0.5) * 34 : f.ph === 'strike' ? 34 * (1 - eo3(f.k)) : 0;
    P.glow = { color: '#ffd166', k: f.ph === 'wind' ? f.k : f.ph === 'strike' ? 1 - f.k * 0.5 : 0.5 * (1 - f.k) };
    P.trailFn = (dt) => {
      const g2 = phaseOf(e - dt, [h], FINALE.dur);
      if (g2.ph !== 'strike' || e - dt < 0) return null;
      const a2 = mix(FIN_WIND, FIN_END, eo3(g2.k), 0.3);
      return [a2, a2];
    };
    P.trailColor = '#ffd166';
    P.trailSides = [0, 1];
    P.scarfUp = f.ph === 'wind' ? f.k * 0.6 : 0;
    P.stow = [false, false];
    P.pull = null;
  }
  // 被弾：手前へ押され、腕が開き、赤く光る
  if (I.hit != null && I.hit < 280) {
    const k = 1 - I.hit / 280;
    P.dy = (P.dy || 0) + 7 * k;
    P.lean += Math.sin(I.hit / 30) * 0.05 * k;
    P.head = 5 * k;
    for (const s of [0, 1]) if (!I.tech) P.arms[s] = mix(P.arms[s], { a: 1.05, b: PI - 1.25, reach: 1 }, 0.8 * k, 2);
    P.scarf += Math.sin(I.hit / 25) * 1.2 * k;
    P.tint = { color: '#ff3c50', k: 0.55 * k };
  }
  // 跳ぶ：足を縮め、マントの裾が広がり、マフラーが上へ
  if (I.lift > 0.5) {
    const k = clamp(I.lift / 86, 0, 1);
    P.legs = [[-9, -9 * k], [9, -12 * k]];
    P.flare = k;
    P.scarfUp = Math.max(P.scarfUp, 0.9 * k);
    P.bob = 0;
    if (!I.tech && !I.guard && I.finale == null) for (const s of [0, 1]) P.arms[s] = mix(P.arms[s], { a: 0.85, b: PI - 0.75, reach: 1 }, 0.6 * k, 2);
  }
  // 勝ち：武器を高く掲げて弾む／負け：ひざをつき、武器の先が下がる
  if (I.result === 'win') {
    const s = I.on && P.w[0] === I.on ? 0 : 1;
    const k = clamp(I.resEl / 300, 0, 1);
    P.arms[s] = mix(REST[P.w[s]] || REST.blade, { a: PI - 0.12, b: PI - 0.04, reach: 1, dy: -2 }, eo3(k), 2);
    P.bob = -Math.abs(Math.sin(I.resEl / 260)) * 6 * k;
    P.glow = { color: WEAPONS[P.w[s]]?.color || '#ffd166', k: 0.5 * k };
    P.scarfUp = 0.3;
    P.tint = null;
  } else if (I.result === 'lose') {
    const k = clamp(I.resEl / 500, 0, 1);
    P.sq = 0.17 * eo3(k);
    P.head = 8 * k;
    P.lean = 0.05 * k;
    P.bob = 0;
    P.legs = [[-15, 0], [13, 0]];
    for (const s of [0, 1]) P.arms[s] = mix(P.arms[s], { a: 0.12, b: 0.3, reach: 0.92, dy: 10 }, eo3(k), 2);
    P.tint = { color: '#120a28', k: 0.35 * k, mode: 'dim' };
    P.scarf = 0.1;
  }
  return P;
}

// ── 描く ──
function handOf(arm, s) {
  const r = ARM * (arm.reach ?? 1);
  const sx = s === 0 ? -1 : 1;
  return [sx * (SH + Math.sin(arm.a) * r + (arm.dx || 0)), SY + Math.cos(arm.a) * r + (arm.dy || 0)];
}
function tipOf(arm, s, w, frac = 1) {
  const [hx, hy] = handOf(arm, s);
  const sx = s === 0 ? -1 : 1;
  const L = WLEN[w] * (arm.sc ?? 1) * (arm.len ?? 1) * frac;
  return [hx + sx * Math.sin(arm.b) * L, hy + Math.cos(arm.b) * L];
}
// 武器の向きの座標へ（弦を引く点）
function toLocal(arm, s, x, y) {
  const [hx, hy] = handOf(arm, s);
  const sx = s === 0 ? -1 : 1;
  const dx = (x - hx) * sx;
  const dy = y - hy;
  const r = -(PI - arm.b);
  const lx = dx * Math.cos(r) - dy * Math.sin(r);
  const ly = dx * Math.sin(r) + dy * Math.cos(r);
  return [lx / (arm.sc ?? 1), ly / ((arm.sc ?? 1) * (arm.len ?? 1))];
}

function sleeve(g, x0, y0, x1, y1, elbow) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = '#1f3e63';
  g.lineWidth = 11;
  g.beginPath();
  g.moveTo(x0, y0);
  if (elbow) g.lineTo(elbow[0], elbow[1]);
  g.lineTo(x1, y1);
  g.stroke();
  g.strokeStyle = '#2f5d88';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(x0, y0 - 1.5);
  if (elbow) g.lineTo(elbow[0], elbow[1] - 1.5);
  g.lineTo(x1, y1 - 1.5);
  g.stroke();
}
function glove(g, x, y) {
  g.fillStyle = '#e8c25a';
  ell(g, x, y - 1, 6.5, 6.5);
  g.fillStyle = '#6e4c34';
  ell(g, x, y, 6, 6);
  g.fillStyle = '#93694a';
  ell(g, x - 1.5, y - 2, 2.5, 2.2);
}

function drawArmAndWeapon(g, P, s, withWeapon = true) {
  const arm = P.arms[s];
  const w = P.w[s];
  const sx = s === 0 ? -1 : 1;
  const [hx, hy] = handOf(arm, s);
  const shx = sx * SH;
  sleeve(g, shx, SY, hx, hy);
  if (withWeapon && w && !P.stow[s]) {
    g.save();
    g.translate(hx, hy);
    g.scale(sx, 1);
    g.rotate(PI - arm.b);
    g.scale(arm.sc ?? 1, (arm.sc ?? 1) * (arm.len ?? 1));
    const on = !P.on || P.on === w;
    g.globalAlpha = on ? 1 : 0.82;
    if (on && P.on) {
      g.shadowColor = WEAPONS[w].color;
      g.shadowBlur = 12;
    }
    let pull = null;
    if (P.pull && P.pull.s === s && P.pull.k > 0) {
      const tgt = [-sx * 22, -86];
      const rest = [-4, 0];
      const loc = toLocal(arm, s, tgt[0], tgt[1]);
      pull = [lerp(rest[0], loc[0], P.pull.k), lerp(rest[1], loc[1], P.pull.k)];
    }
    drawWeapon(g, w, P.t, pull, P.power[s]);
    g.restore();
  }
  glove(g, hx, hy);
}

// 背中に負う（両手の技の間）
function drawStowed(g, P, s) {
  const w = P.w[s];
  const sx = s === 0 ? -1 : 1;
  g.save();
  g.translate(sx * 12, -30);
  g.scale(sx, 1);
  g.rotate(0.45);
  g.scale(0.82, 0.82);
  g.globalAlpha = 0.95;
  drawWeapon(g, w, P.t, null, 0);
  g.restore();
}

function drawBoot(g, x, y) {
  g.fillStyle = '#1c1a33';
  g.fillRect(x - 4.5, y - 20, 9, 12);
  g.fillStyle = '#5b3d2a';
  rr(g, x - 7, y - 12, 14, 12, 5);
  g.fill();
  g.fillStyle = '#7d5a3e';
  rr(g, x - 7, y - 13, 14, 4, 2);
  g.fill();
  g.fillStyle = '#2c1d14';
  g.fillRect(x - 7, y - 2, 14, 2.5);
}

function hemPoints(P) {
  const hw = 33 + P.flare * 9;
  const hy = -10 - P.flare * 4;
  const hs = P.hem * 6;
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6;
    const wv = Math.sin(k * PI * 3 + P.t / 300) * 1.5;
    pts.push([lerp(-hw, hw, k) + hs * (0.6 + 0.4 * Math.sin(k * PI)), hy + (i % 2 ? 5 : 0) + wv]);
  }
  return pts;
}

function drawCloak(g, P) {
  const hp = hemPoints(P);
  const cg = g.createLinearGradient(0, -84, 0, hp[0][1]);
  cg.addColorStop(0, '#4479a8');
  cg.addColorStop(0.45, '#25476f');
  cg.addColorStop(1, '#172c4a');
  g.fillStyle = cg;
  g.beginPath();
  g.moveTo(-20, -78);
  g.quadraticCurveTo(-28, -46, hp[0][0], hp[0][1]);
  for (let i = 1; i < hp.length; i++) {
    const p0 = hp[i - 1];
    const p1 = hp[i];
    g.quadraticCurveTo((p0[0] + p1[0]) / 2, Math.max(p0[1], p1[1]) + 3, p1[0], p1[1]);
  }
  g.quadraticCurveTo(28, -46, 20, -78);
  g.quadraticCurveTo(0, -84, -20, -78);
  g.closePath();
  g.fill();
  // ひだ（暗い線と、月の当たる左の明るい線）
  g.strokeStyle = 'rgba(8,16,36,0.38)';
  g.lineWidth = 2;
  for (const [x0, x1] of [[-8, hp[2][0]], [9, hp[4][0]]]) {
    g.beginPath();
    g.moveTo(x0, -66);
    g.quadraticCurveTo(x0 * 1.3, -36, x1, hp[2][1] - 2);
    g.stroke();
  }
  g.strokeStyle = 'rgba(170,215,255,0.28)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(-17, -74);
  g.quadraticCurveTo(-24, -46, hp[0][0] + 6, hp[0][1] - 4);
  g.stroke();
  // 裾の金の縁と星の縫い目
  g.strokeStyle = '#d9b154';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(hp[0][0], hp[0][1] - 3);
  for (let i = 1; i < hp.length; i++) {
    const p0 = hp[i - 1];
    const p1 = hp[i];
    g.quadraticCurveTo((p0[0] + p1[0]) / 2, Math.max(p0[1], p1[1]), p1[0], p1[1] - 3);
  }
  g.stroke();
  g.fillStyle = '#ffe9a8';
  for (let i = 1; i < hp.length; i += 2) star(g, hp[i][0], hp[i][1] - 9, 2.4);
  // 背の紋（三日月と星）
  g.save();
  g.strokeStyle = 'rgba(232,194,90,0.55)';
  g.lineWidth = 1.2;
  g.setLineDash([2, 3]);
  g.beginPath();
  g.arc(0, -46, 14, 0, PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.beginPath();
  g.arc(0, -46, 9, 0, PI * 2);
  g.clip();
  g.fillStyle = '#e8c25a';
  g.beginPath();
  g.arc(0, -46, 9, 0, PI * 2);
  g.arc(4.5, -49, 8, 0, PI * 2);
  g.fill('evenodd');
  g.restore();
  g.fillStyle = '#fff3c4';
  star(g, 5, -47, 3.2);
}

// 旅の鞄：右の肩から左の腰へ革の帯、腰に小さな鞄
function drawSatchel(g) {
  g.strokeStyle = '#5e4130';
  g.lineWidth = 5;
  g.lineCap = 'butt';
  g.beginPath();
  g.moveTo(15, -76);
  g.quadraticCurveTo(2, -50, -22, -30);
  g.stroke();
  g.strokeStyle = 'rgba(232,194,90,0.6)';
  g.lineWidth = 1;
  g.setLineDash([2, 3]);
  g.beginPath();
  g.moveTo(15, -76);
  g.quadraticCurveTo(2, -50, -22, -30);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#6e4c34';
  rr(g, -34, -32, 20, 17, 4);
  g.fill();
  g.fillStyle = '#86603f';
  rr(g, -34, -32, 20, 8, 4);
  g.fill();
  g.fillStyle = '#e8c25a';
  rr(g, -26.5, -27, 5, 5, 1.5);
  g.fill();
}

function drawHood(g, P) {
  const hy = -95 + (P.head || 0);
  // 肩の頭巾のたまり
  g.fillStyle = '#2b5781';
  ell(g, 0, -80 + (P.head || 0) * 0.4, 25, 10);
  // 頭巾
  const hg = g.createRadialGradient(-7, hy - 9, 3, 0, hy, 24);
  hg.addColorStop(0, '#5a92c2');
  hg.addColorStop(1, '#2a5279');
  g.fillStyle = hg;
  ell(g, 0, hy, 20, 22);
  g.strokeStyle = 'rgba(8,16,36,0.3)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, hy - 21);
  g.quadraticCurveTo(1.5, hy, 0, hy + 18);
  g.stroke();
  // とがった先（後ろへ垂れる）と、先の星の鈴
  const sw = Math.sin(P.t / 380) * 3 - (P.scarf - 0.5) * 2;
  const up = P.scarfUp * 10;
  g.fillStyle = '#3a6f9c';
  g.beginPath();
  g.moveTo(-9, hy - 17);
  g.quadraticCurveTo(4, hy - 40 - up, 25 + sw, hy - 30 - up);
  g.quadraticCurveTo(14, hy - 26, 10, hy - 12);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(170,215,255,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-6, hy - 19);
  g.quadraticCurveTo(4, hy - 36 - up, 22 + sw, hy - 30 - up);
  g.stroke();
  const bx = 27 + sw * 1.2;
  const by = hy - 25 - up + Math.abs(Math.sin(P.t / 260)) * 2;
  g.strokeStyle = 'rgba(232,194,90,0.8)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(25 + sw, hy - 30 - up);
  g.lineTo(bx, by);
  g.stroke();
  g.save();
  g.shadowColor = '#ffe9a8';
  g.shadowBlur = 10;
  g.fillStyle = '#ffe27a';
  star(g, bx, by + 4, 5, Math.sin(P.t / 300) * 0.3);
  g.restore();
}

function drawScarf(g, P) {
  const y0 = -79 + (P.head || 0) * 0.4;
  // 端（2本）：風で流れる。scarf＞0 で右へ、＜0 で左へ。scarfUp で上へ
  const dir = P.scarf;
  for (let j = 0; j < 2; j++) {
    const pts = [];
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const wave = Math.sin(P.t / 140 - k * 4 + j) * 3 * k;
      const x = 12 * Math.sign(dir || 1) + dir * 26 * k + (j ? 4 : -2) * k;
      const y = y0 + 4 + k * (30 - P.scarfUp * 46) + wave + j * 4 * k;
      pts.push([x, y]);
    }
    g.fillStyle = j ? '#c99a3a' : '#e8c25a';
    ribbon(g, pts, 9, 5);
  }
  // 首の巻き
  g.fillStyle = '#e8c25a';
  rr(g, -21, y0 - 6, 42, 11, 5);
  g.fill();
  g.strokeStyle = '#c4923a';
  g.lineWidth = 2;
  for (const x of [-12, -2, 8]) {
    g.beginPath();
    g.moveTo(x, y0 - 5);
    g.lineTo(x + 3, y0 + 4);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,250,220,0.5)';
  rr(g, -18, y0 - 5, 36, 3, 1.5);
  g.fill();
}

// 振りの残像：武器の先の通った道を、新しい端ほど太く濃い弧で（細かく区切ってなめらかに）
function drawTrails(g, P) {
  if (!P.trailFn) return;
  for (const s of P.trailSides) {
    const w = P.w[s];
    if (!w) continue;
    const tip = [];
    for (let j = 0; j <= 16; j++) {
      const arms = P.trailFn(j * 4);
      if (!arms || !arms[s]) break;
      tip.push(tipOf(arms[s], s, w, 1.0));
    }
    if (tip.length < 3) continue;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    const n = tip.length - 1;
    for (const [wid, col, al] of [[14, P.trailColor, 0.4], [5, '#ffffff', 0.85]]) {
      for (let i = 0; i < n; i++) {
        const k = 1 - i / n;
        g.strokeStyle = col.startsWith('#') ? rgba(col, al * k) : col;
        g.lineWidth = wid * k + 0.5;
        g.beginPath();
        g.moveTo(tip[i][0], tip[i][1]);
        g.lineTo(tip[i + 1][0], tip[i + 1][1]);
        g.stroke();
      }
    }
    g.restore();
  }
}

function drawFx(g, P) {
  for (const f of P.fx) {
    if (f.kind === 'heal') {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const q = ((P.t / 900 + i / 8) % 1 + 1) % 1;
        const x = Math.sin(i * 2.4) * 34;
        const y = -10 - q * 120;
        g.fillStyle = `rgba(150,255,210,${0.7 * f.k * (1 - q)})`;
        star(g, x, y, 3 + (i % 3));
      }
      g.restore();
    } else if (f.kind === 'burst') {
      const arm = P.arms[f.s];
      const [x, y] = tipOf(arm, f.s, P.w[f.s], 0.92);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba(f.color, 0.9 * (1 - f.k));
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 10 + 40 * f.k, 0, PI * 2);
      g.stroke();
      g.fillStyle = rgba('#ffffff', 0.8 * (1 - f.k));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + f.k;
        star(g, x + Math.cos(a) * (14 + 30 * f.k), y + Math.sin(a) * (14 + 30 * f.k), 3);
      }
      g.restore();
    }
  }
}

// 体の後ろの光（カットイン・フィナーレ・勝ち）
function drawGlow(g, P) {
  if (!P.glow || P.glow.k <= 0) return;
  const k = P.glow.k;
  const rg = g.createRadialGradient(0, -70, 10, 0, -70, 110);
  rg.addColorStop(0, rgba(P.glow.color, 0.45 * k));
  rg.addColorStop(1, rgba(P.glow.color, 0));
  g.fillStyle = rg;
  ell(g, 0, -70, 110, 110);
}

// 体（腕と武器のうち前に出したものは先に、横のものは後に）
export function drawDrifter(g, P) {
  g.save();
  drawGlow(g, P);
  g.translate(0, P.bob + (P.dy || 0));
  g.rotate(P.lean);
  g.scale(1 + P.sq * 0.4, 1 - P.sq);
  const behind = [0, 1].filter((s) => P.arms[s].behind);
  const front = [0, 1].filter((s) => !P.arms[s].behind);
  // 両手の技の手伝いの手（柄を握る）：いつも体の奥
  const assist = () => {
    if (!P.assist) return;
    const { s, o, w } = P.assist;
    const arm = P.arms[s];
    const sx = s === 0 ? -1 : 1;
    let hx;
    let hy;
    let elbow = null;
    if (w === 'bow') {
      hx = -sx * 22;
      hy = -86;
      const pk = P.pull?.k ?? 0;
      const rest = tipOf(arm, s, w, -0.05);
      hx = lerp(rest[0], hx, pk);
      hy = lerp(rest[1], hy, pk);
      elbow = [-sx * (SH + 18 * pk + 6), SY - 10 * pk + 8];
      sleeve(g, -sx * SH, SY, hx, hy, elbow);
      glove(g, hx, hy);
      return 'front';
    }
    const gap = w === 'lance' ? 34 : 22;
    const [mx, my] = handOf(arm, s);
    hx = mx - sx * Math.sin(arm.b) * gap * (arm.sc ?? 1) * (arm.len ?? 1);
    hy = my - Math.cos(arm.b) * gap * (arm.sc ?? 1) * (arm.len ?? 1);
    sleeve(g, -sx * SH, SY, hx, hy);
    glove(g, hx, hy);
    return o;
  };
  for (const s of behind) if (!(P.assist && P.assist.o === s)) drawArmAndWeapon(g, P, s);
  if (P.assist && P.assist.w !== 'bow' && P.arms[P.assist.s].behind) assist();
  drawBoot(g, P.legs[0][0], P.legs[0][1]);
  drawBoot(g, P.legs[1][0], P.legs[1][1]);
  drawCloak(g, P);
  drawSatchel(g);
  for (const s of [0, 1]) if (P.stow[s]) drawStowed(g, P, s);
  drawScarf(g, P);
  drawHood(g, P);
  for (const s of front) {
    if (P.assist && P.assist.o === s) continue; // 手伝いの腕は下で
    drawArmAndWeapon(g, P, s);
  }
  if (P.assist && (P.assist.w === 'bow' || !P.arms[P.assist.s].behind)) assist();
  drawTrails(g, P);
  drawFx(g, P);
  g.restore();
}

// 色をかぶせる（被弾の赤・パリィの光・負けの暗さ）：体の形だけに
export function tintLayer(g, P, w, h) {
  if (!P.tint || P.tint.k <= 0) return;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = rgba(P.tint.color, P.tint.k);
  g.fillRect(0, 0, w, h);
  g.restore();
}
