// 打ち（ハンマー）の場面を描く。戦いの3列と奥行きを流用する。
// 印の色と形で種類が分かる：小さい焼けた鉄（1回）、大きい鉄に二重の縁（2回）、長い棒の先が青（押さえて離す）
import { proj, laneX, font, drawBackground, W } from './draw.js';
import { HAMMER } from '../core/hammer.js';

const FY = 612;
const KIND_COL = { tap: '#ff8a3d', big: '#ff5a3d', long: '#ffc94d' };
const QUENCH = '#6fd3ff';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function ingot(g, x, y, s, kind, alpha = 1) {
  const big = kind === 'big';
  const w = (big ? 170 : 120) * s;
  const h = (big ? 52 : 36) * s;
  g.save();
  g.globalAlpha = alpha;
  g.shadowColor = '#ff7a2a';
  g.shadowBlur = 24 * s;
  const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  gr.addColorStop(0, '#fff0b0');
  gr.addColorStop(0.35, KIND_COL[kind]);
  gr.addColorStop(1, '#8a1f10');
  g.fillStyle = gr;
  rr(g, x - w / 2, y - h / 2, w, h, 8 * s);
  g.fill();
  g.shadowBlur = 0;
  if (big) {
    g.strokeStyle = '#fff';
    g.lineWidth = 3 * s;
    rr(g, x - w / 2 - 6 * s, y - h / 2 - 6 * s, w + 12 * s, h + 12 * s, 12 * s);
    g.stroke();
    g.fillStyle = '#2a0c06';
    g.font = font(Math.max(10, 26 * s), 900);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('×2', x, y + 1);
  }
  g.restore();
}

function longBar(g, n, t, held) {
  const z0 = Math.max(0, (n.T - t) / HAMMER.travel);
  const z1 = Math.min(1.05, (n.T + n.dur - t) / HAMMER.travel);
  if (z1 < 0) return;
  const u = n.lane - 1;
  const a = proj(u - 0.28, z1);
  const b = proj(u + 0.28, z1);
  const c = proj(u + 0.28, z0);
  const d = proj(u - 0.28, z0);
  g.save();
  g.globalAlpha = held ? 1 : 0.9;
  const gr = g.createLinearGradient(0, a.y, 0, d.y);
  gr.addColorStop(0, QUENCH);
  gr.addColorStop(0.12, '#ffe08a');
  gr.addColorStop(1, held ? '#fff6c8' : KIND_COL.long);
  g.fillStyle = gr;
  g.shadowColor = held ? '#fff2a0' : '#ff9a3d';
  g.shadowBlur = held ? 30 : 14;
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.lineTo(c.x, c.y);
  g.lineTo(d.x, d.y);
  g.closePath();
  g.fill();
  // 終わりの合図（ここで離す）
  g.shadowColor = QUENCH;
  g.shadowBlur = 20;
  g.fillStyle = QUENCH;
  const e = proj(u, z1);
  g.beginPath();
  g.ellipse(e.x, e.y, 70 * e.s, 16 * e.s, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// 次に来る印の札（金床の上の札）
function cards(g, h, t) {
  const next = h.notes.filter((n) => !n.res && n.T + HAMMER.ok > t).slice(0, 6);
  const cw = 74;
  let x = 640 - (6 * (cw + 10)) / 2;
  g.save();
  g.font = font(13);
  g.textAlign = 'center';
  g.fillStyle = '#cfc4ff';
  g.fillText('次の印', 640, 26);
  next.forEach((n, i) => {
    const y = 36;
    g.globalAlpha = i === 0 ? 1 : 0.75 - i * 0.07;
    g.fillStyle = i === 0 ? 'rgba(80,40,20,0.95)' : 'rgba(30,18,40,0.9)';
    g.strokeStyle = i === 0 ? '#ffd166' : 'rgba(255,200,150,0.35)';
    g.lineWidth = 2;
    rr(g, x, y, cw, 84, 10);
    g.fill();
    g.stroke();
    // 列（3つの四角、来る列が光る）
    for (let l = 0; l < 3; l++) {
      g.fillStyle = l === n.lane ? KIND_COL[n.kind] : 'rgba(255,255,255,0.15)';
      g.fillRect(x + 12 + l * 18, y + 62, 14, 12);
    }
    // 種類
    if (n.kind === 'long') {
      g.fillStyle = KIND_COL.long;
      g.fillRect(x + cw / 2 - 7, y + 12, 14, 34);
      g.fillStyle = QUENCH;
      g.beginPath();
      g.arc(x + cw / 2, y + 12, 9, 0, Math.PI * 2);
      g.fill();
    } else ingot(g, x + cw / 2, y + 30, n.kind === 'big' ? 0.36 : 0.42, n.kind, g.globalAlpha);
    // 押し方
    g.fillStyle = '#fff';
    g.font = font(12, 800);
    g.textAlign = 'center';
    g.fillText(n.kind === 'tap' ? 'J' : n.kind === 'big' ? 'J 2回' : 'S 押さえる', x + cw / 2, y + 57);
    x += cw + 10;
  });
  g.restore();
}

function anvil(g, V, t) {
  // 3列の金床（手前の線）。いまの列は金に光る
  const cur = Math.round((V.hx - laneX(0)) / (laneX(1) - laneX(0)));
  for (let l = 0; l < 3; l++) {
    const x = proj(l - 1, 0).x;
    const y0 = FY - 8;
    const on = cur === l;
    g.save();
    // 影
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(x, y0 + 74, 70, 10, 0, 0, Math.PI * 2);
    g.fill();
    // 胴と足
    const bg = g.createLinearGradient(0, y0, 0, y0 + 74);
    bg.addColorStop(0, '#4c5062');
    bg.addColorStop(1, '#1e1f2a');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(x - 42, y0 + 14);
    g.quadraticCurveTo(x - 20, y0 + 30, x - 24, y0 + 46);
    g.quadraticCurveTo(x - 30, y0 + 62, x - 58, y0 + 70);
    g.lineTo(x + 58, y0 + 70);
    g.quadraticCurveTo(x + 30, y0 + 62, x + 24, y0 + 46);
    g.quadraticCurveTo(x + 20, y0 + 30, x + 42, y0 + 14);
    g.closePath();
    g.fill();
    // 上の面と角（つの）
    const fg = g.createLinearGradient(0, y0 - 6, 0, y0 + 16);
    fg.addColorStop(0, on ? '#ffe9a8' : '#a4aabd');
    fg.addColorStop(0.35, on ? '#d9a441' : '#6a7084');
    fg.addColorStop(1, '#3a3d4c');
    g.fillStyle = fg;
    if (on) {
      g.shadowColor = '#ffd166';
      g.shadowBlur = 18;
    }
    g.beginPath();
    g.moveTo(x - 64, y0 - 4);
    g.lineTo(x + 66, y0 - 4);
    g.lineTo(x + 66, y0 + 14);
    g.lineTo(x - 50, y0 + 14);
    g.quadraticCurveTo(x - 76, y0 + 12, x - 98, y0 + 2);
    g.quadraticCurveTo(x - 82, y0 - 4, x - 64, y0 - 4);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = on ? 'rgba(255,250,220,0.9)' : 'rgba(220,226,240,0.55)';
    g.fillRect(x - 60, y0 - 4, 124, 2.5);
    g.restore();
  }
  // 槌：木の柄に革の巻き、鉄の頭（打つ面が広い）と金の輪
  const sw = Math.max(0, 1 - (t - V.swing) / 140);
  const x = V.hx;
  const y = FY - 96 + 60 * sw;
  g.save();
  g.lineCap = 'round';
  const hx0 = x + 40;
  const hy0 = y - 80 + 20 * sw;
  g.strokeStyle = '#6a4228';
  g.lineWidth = 13;
  g.beginPath();
  g.moveTo(hx0, hy0);
  g.lineTo(x, y);
  g.stroke();
  g.strokeStyle = '#9a6a42';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(hx0 - 3, hy0 + 1);
  g.lineTo(x - 3, y + 1);
  g.stroke();
  g.strokeStyle = '#3a2418';
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const k = 0.05 + i * 0.07;
    const px = hx0 + (x - hx0) * k;
    const py = hy0 + (y - hy0) * k;
    g.beginPath();
    g.moveTo(px - 6, py - 3);
    g.lineTo(px + 6, py + 3);
    g.stroke();
  }
  const gr = g.createLinearGradient(0, y - 28, 0, y + 28);
  gr.addColorStop(0, '#eef1f8');
  gr.addColorStop(0.45, '#9298ab');
  gr.addColorStop(1, '#3e4254');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x - 64, y - 28);
  g.lineTo(x - 52, y - 22);
  g.lineTo(x + 52, y - 22);
  g.lineTo(x + 64, y - 28);
  g.lineTo(x + 64, y + 28);
  g.lineTo(x + 52, y + 22);
  g.lineTo(x - 52, y + 22);
  g.lineTo(x - 64, y + 28);
  g.closePath();
  g.fill();
  g.strokeStyle = '#1a1830';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#d9a441';
  g.fillRect(x - 9, y - 22, 18, 44);
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillRect(x - 60, y - 24, 6, 48);
  g.fillRect(x + 54, y - 24, 6, 48);
  g.restore();
}

export function newHammerView() {
  return { hx: laneX(1), swing: -1e9, pops: [], sparks: [] };
}

export function drawHammer(g, h, t, V, info) {
  drawBackground(g, t, HAMMER.travel, 8);
  // 炉の明かり
  const glow = g.createRadialGradient(640, 720, 40, 640, 720, 700);
  glow.addColorStop(0, 'rgba(255,120,40,0.18)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, 720);
  // 列の床（来る列をうっすら）
  for (const n of h.notes) {
    if (n.res || n.T - t > HAMMER.travel || n.T + (n.dur || 0) < t - 100) continue;
    const z = Math.max(0, (n.T - t) / HAMMER.travel);
    const a = proj(n.lane - 1.5, z);
    const b = proj(n.lane - 0.5, z);
    g.fillStyle = 'rgba(255,140,60,0.07)';
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.lineTo(proj(n.lane - 0.5, 0).x, FY);
    g.lineTo(proj(n.lane - 1.5, 0).x, FY);
    g.closePath();
    g.fill();
  }
  // 印（遠い物から）
  const vis = h.notes.filter((n) => n.T - t <= HAMMER.travel && (n.kind === 'long' ? n.T + n.dur > t - 120 && n.res !== 'good' && n.res !== 'ok' : !n.res || t - n.T < 0));
  vis.sort((a, b) => b.T - a.T);
  let again = null;
  for (const n of vis) {
    if (n.res === 'miss') continue;
    if (n.kind === 'long') {
      longBar(g, n, t, h.holding === n);
      continue;
    }
    if (n.first) {
      // もう1回：金床の上で待つ。すぐにもう1回 J
      const p = proj(n.lane - 1, 0);
      ingot(g, p.x, p.y - 18, 1, 'big', 1);
      again = p.x;
      continue;
    }
    const z = Math.max(-0.05, (n.T - t) / HAMMER.travel);
    const p = proj(n.lane - 1, z);
    ingot(g, p.x, p.y - 18 * p.s, p.s, n.kind, 1);
  }
  anvil(g, V, t);
  // 文字は槌より上に、槌のあとで描く（隠れないように）
  const say = (text, x, color) => {
    g.save();
    g.textAlign = 'center';
    g.font = font(30, 900);
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(20,10,40,0.85)';
    g.strokeText(text, x, FY - 215);
    g.fillStyle = color;
    g.fillText(text, x, FY - 215);
    g.restore();
  };
  if (again != null) say('もう1回 J！', again, '#ffe27a');
  if (h.holding) {
    const n = h.holding;
    const left = n.T + n.dur - t;
    say(left > 160 ? 'S を押さえたまま…' : 'いま離す！', laneX(n.lane), left > 160 ? '#ffe08a' : '#6fd3ff');
  }
  // 火花
  for (const s of V.sparks) {
    const k = (t - s.t0) / 420;
    if (k > 1) continue;
    g.globalAlpha = 1 - k;
    g.fillStyle = s.c;
    g.fillRect(s.x + s.vx * k * 120, s.y + s.vy * k * 120 + 160 * k * k, 4, 4);
  }
  g.globalAlpha = 1;
  V.sparks = V.sparks.filter((s) => t - s.t0 < 420);
  // 言葉
  g.textAlign = 'center';
  for (const p of V.pops) {
    const k = (t - p.t0) / 700;
    if (k > 1) continue;
    g.globalAlpha = 1 - k;
    g.font = font(p.size || 30, 900);
    g.fillStyle = p.color;
    g.fillText(p.text, p.x, p.y - 30 * k);
  }
  g.globalAlpha = 1;
  V.pops = V.pops.filter((p) => t - p.t0 < 700);
  cards(g, h, t);
  // 上の左：何を鍛えているか／上の右：進み具合と数
  g.textAlign = 'left';
  g.font = font(26, 900);
  g.fillStyle = info.color;
  g.fillText(info.name, 36, 52);
  g.font = font(15);
  g.fillStyle = '#e3dbff';
  g.fillText(`段 ${h.tier} を打つ`, 36, 76);
  const prog = Math.min(1, Math.max(0, t / h.end));
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(944, 40, 300, 10);
  g.fillStyle = '#ffd166';
  g.fillRect(944, 40, 300 * prog, 10);
  const c = { good: 0, ok: 0, miss: 0 };
  for (const n of h.notes) if (n.res) c[n.res]++;
  g.font = font(16);
  g.textAlign = 'right';
  g.fillStyle = '#ffe27a';
  g.fillText(`いい ${c.good}`, 1150, 76);
  g.fillStyle = '#dfe6ff';
  g.fillText(`よし ${c.ok}`, 1244, 76);
  // 下：操作（始めの数秒だけ）
  const helpA = Math.max(0, Math.min(1, (h.notes[0].T + 2500 - t) / 600));
  if (helpA > 0) {
    g.globalAlpha = helpA;
    g.textAlign = 'center';
    g.font = font(16);
    g.fillStyle = 'rgba(10,6,26,0.7)';
    g.fillRect(250, 668, 780, 34);
    g.fillStyle = '#efe8ff';
    g.fillText('A・D 槌を動かす　J 打つ（二重の縁は2回）　S 長い印を押さえて、青い所で離す　Esc やめる', 640, 691);
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }
}
