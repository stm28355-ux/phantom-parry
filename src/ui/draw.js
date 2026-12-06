// 戦いの絵（canvas）。後ろからの眺め：3列が奥（敵）から手前（自分）へ流れる。
// 絵は試作の仮。④絵 で見本を2方向出してから描き直す。色と形で種類が分かるように（文字を読まなくても）。

import { laneAt, omen } from '../core/battle.js';
import { WEAPONS } from '../data/weapons.js';

export const W = 1280;
export const H = 720;
const HZ = 300; // 奥の線（敵の足元）
const FY = 612; // 手前の線（自分の足元。ここに届いた瞬間が「当たる」）
const LW = 210; // 手前での列の幅
const PK = 2.1; // 奥行き
const S1 = 1 / (1 + PK);
const FONT = '"BIZ UDPGothic","Yu Gothic UI","Hiragino Sans","Meiryo",sans-serif';
export const font = (s, w = 700) => `${w} ${s}px ${FONT}`;

// 攻撃の種類：色・形・受け方（move＝動く、jump＝跳ぶ、guard＝防ぐ、moveOnly＝動くだけ）
export const KUI = {
  thrust: { color: '#6fe3ff', label: 'スラスト', how: 'move' },
  sweep: { color: '#ffa04d', label: 'スイープ', how: 'move' },
  wave: { color: '#ffd84d', label: 'ウェーブ', how: 'jump' },
  slam: { color: '#ff4d5e', label: 'スラム', how: 'guard' },
  grab: { color: '#c77dff', label: 'グラブ', how: 'moveOnly' },
  lowgrab: { color: '#ff6fd8', label: '下段グラブ', how: 'jumpOnly' },
};
export const HOW_TEXT = { move: 'A・D で動く', jump: 'W で跳ぶ', guard: 'S で防ぐ', moveOnly: '動くだけ（防げない）', jumpOnly: '跳ぶだけ（防げない）' };
const OUT_UI = {
  just: { text: 'ジャスト！', color: '#ffe27a' },
  step: { text: 'ステップ', color: '#dfe6ff' },
  parry: { text: 'パリィ！', color: '#7fe8ff' },
  guard: { text: 'ガード', color: '#a9b4c8' },
  hit: { text: '', color: '#ff6b7a' },
};
export { OUT_UI };

export function proj(u, z) {
  const s = 1 / (1 + PK * z);
  const f = (s - S1) / (1 - S1);
  return { x: 640 + u * LW * s, y: HZ + (FY - HZ) * f, s };
}
export function laneX(l) {
  return 640 + (l - 1) * LW;
}

// 星（決まった並び）
const STARS = [];
{
  let a = 12345;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 110; i++) STARS.push({ x: r() * W, y: r() * (HZ - 10), s: 0.5 + r() * 1.6, p: r() * 6.28 });
}

export function newView() {
  return { px: laneX(1), pops: [], shots: [], slashes: [], banner: null, shake: null, enemyFlash: -1e9, playerFlash: -1e9, offsets: [], lastW: null, bursts: [] };
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function glow(g, color, blur) {
  g.shadowColor = color;
  g.shadowBlur = blur;
}
function noGlow(g) {
  g.shadowBlur = 0;
}

// ── 背景・床 ──
export function drawBackground(g, t, travel = 1200) {
  const sky = g.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#0b0920');
  sky.addColorStop(0.6, '#1d1442');
  sky.addColorStop(1, '#3b2468');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, HZ + 2);
  for (const s of STARS) {
    g.globalAlpha = 0.35 + 0.35 * Math.sin(t / 700 + s.p);
    g.fillStyle = '#e9e4ff';
    g.fillRect(s.x, s.y, s.s, s.s);
  }
  g.globalAlpha = 1;
  // 月
  const mg = g.createRadialGradient(1090, 92, 10, 1090, 92, 120);
  mg.addColorStop(0, 'rgba(255,240,200,0.35)');
  mg.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = mg;
  g.fillRect(960, 0, 260, 230);
  g.fillStyle = '#f3e6c4';
  g.beginPath();
  g.arc(1090, 92, 40, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1d1442';
  g.beginPath();
  g.arc(1106, 82, 36, 0, Math.PI * 2);
  g.fill();
  // 遠くの夢の丘
  g.fillStyle = '#2a1b55';
  for (const [x, w, h] of [[120, 260, 60], [360, 220, 40], [900, 300, 55], [1180, 240, 70]]) {
    g.beginPath();
    g.ellipse(x, HZ + 4, w / 2, h, 0, Math.PI, 0);
    g.fill();
  }
  // 床
  const a = proj(-1.5, 1);
  const b = proj(1.5, 1);
  const c = proj(1.5, -0.22);
  const d = proj(-1.5, -0.22);
  const fl = g.createLinearGradient(0, HZ, 0, H);
  fl.addColorStop(0, '#20134a');
  fl.addColorStop(1, '#3a2470');
  g.fillStyle = '#120b2c';
  g.fillRect(0, HZ, W, H - HZ);
  g.fillStyle = fl;
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.lineTo(c.x, c.y);
  g.lineTo(d.x, d.y);
  g.closePath();
  g.fill();
  // 流れる横線（攻撃と同じ速さ）
  g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const z = ((((i / 6 - t / travel) % 1) + 1) % 1);
    const l = proj(-1.5, z);
    const r = proj(1.5, z);
    g.strokeStyle = `rgba(190,170,255,${0.05 + 0.18 * (1 - z)})`;
    g.beginPath();
    g.moveTo(l.x, l.y);
    g.lineTo(r.x, r.y);
    g.stroke();
  }
  // 列の線
  for (const u of [-1.5, -0.5, 0.5, 1.5]) {
    const p = proj(u, 1);
    const q = proj(u, -0.22);
    g.strokeStyle = Math.abs(u) > 1 ? 'rgba(200,180,255,0.55)' : 'rgba(200,180,255,0.28)';
    g.lineWidth = Math.abs(u) > 1 ? 3 : 2;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(q.x, q.y);
    g.stroke();
  }
  // 判定の線は描かない（足元が判定）
}

// ── 種類の印（札・凡例にも使う） ──
export function kindIcon(g, kind, x, y, r, color) {
  const c = color || KUI[kind].color;
  g.save();
  g.translate(x, y);
  g.fillStyle = c;
  g.strokeStyle = c;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  switch (kind) {
    case 'thrust':
      g.beginPath();
      g.moveTo(0, -r);
      g.lineTo(r * 0.45, 0);
      g.lineTo(0, r);
      g.lineTo(-r * 0.45, 0);
      g.closePath();
      g.fill();
      break;
    case 'sweep':
      g.lineWidth = r * 0.35;
      g.beginPath();
      g.arc(0, r * 0.9, r * 1.2, Math.PI * 1.2, Math.PI * 1.8);
      g.stroke();
      break;
    case 'wave':
      g.lineWidth = r * 0.3;
      g.beginPath();
      for (let i = 0; i <= 20; i++) {
        const xx = -r + (2 * r * i) / 20;
        const yy = Math.sin((i / 20) * Math.PI * 3) * r * 0.35 + r * 0.2;
        if (i === 0) g.moveTo(xx, yy);
        else g.lineTo(xx, yy);
      }
      g.stroke();
      break;
    case 'slam':
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rad = i % 2 ? r * 0.45 : r;
        g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      g.closePath();
      g.fill();
      break;
    case 'lowgrab':
      g.fillRect(-r, r * 0.7, r * 2, r * 0.22);
      g.beginPath();
      g.ellipse(0, r * 0.45, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = r * 0.2;
      for (let i = 0; i < 4; i++) {
        const yy = r * 0.2 + i * r * 0.17;
        g.beginPath();
        g.moveTo(r * 0.3, yy);
        g.lineTo(r * 0.95, yy - r * 0.35);
        g.stroke();
      }
      break;
    case 'grab':
      g.beginPath();
      g.arc(0, r * 0.25, r * 0.5, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = r * 0.22;
      for (let i = 0; i < 4; i++) {
        const xx = -r * 0.45 + i * r * 0.3;
        g.beginPath();
        g.moveTo(xx, 0);
        g.lineTo(xx * 1.15, -r * 0.85);
        g.stroke();
      }
      break;
  }
  g.restore();
}

// 受け方の印：↔（動く）・↑（跳ぶ）・盾（防ぐ）・↔ と ×盾（動くだけ）
export function howIcon(g, how, x, y, r, color = '#fff') {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(2, r * 0.22);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const arrow = (dx) => {
    g.beginPath();
    g.moveTo(-r * dx, 0);
    g.lineTo(r * dx, 0);
    g.moveTo(-r * dx + r * 0.35, -r * 0.35);
    g.lineTo(-r * dx, 0);
    g.lineTo(-r * dx + r * 0.35, r * 0.35);
    g.moveTo(r * dx - r * 0.35, -r * 0.35);
    g.lineTo(r * dx, 0);
    g.lineTo(r * dx - r * 0.35, r * 0.35);
    g.stroke();
  };
  const shield = (s) => {
    g.beginPath();
    g.moveTo(0, -r * s);
    g.lineTo(r * 0.8 * s, -r * 0.6 * s);
    g.lineTo(r * 0.65 * s, r * 0.35 * s);
    g.lineTo(0, r * s);
    g.lineTo(-r * 0.65 * s, r * 0.35 * s);
    g.lineTo(-r * 0.8 * s, -r * 0.6 * s);
    g.closePath();
  };
  if (how === 'move') arrow(1);
  else if (how === 'jump') {
    g.beginPath();
    g.moveTo(0, r);
    g.lineTo(0, -r);
    g.moveTo(-r * 0.5, -r * 0.45);
    g.lineTo(0, -r);
    g.lineTo(r * 0.5, -r * 0.45);
    g.stroke();
  } else if (how === 'guard') {
    shield(1);
    g.fill();
  } else if (how === 'jumpOnly') {
    g.translate(-r * 0.45, 0);
    g.beginPath();
    g.moveTo(0, r * 0.8);
    g.lineTo(0, -r * 0.8);
    g.moveTo(-r * 0.4, -r * 0.4);
    g.lineTo(0, -r * 0.8);
    g.lineTo(r * 0.4, -r * 0.4);
    g.stroke();
    g.translate(r * 1.25, 0);
    shield(0.55);
    g.lineWidth = Math.max(1.5, r * 0.14);
    g.stroke();
    g.strokeStyle = '#ff6b7a';
    g.beginPath();
    g.moveTo(-r * 0.6, -r * 0.6);
    g.lineTo(r * 0.6, r * 0.6);
    g.stroke();
  } else if (how === 'moveOnly') {
    g.translate(-r * 0.5, 0);
    arrow(0.8);
    g.translate(r * 1.5, 0);
    shield(0.55);
    g.lineWidth = Math.max(1.5, r * 0.14);
    g.stroke();
    g.strokeStyle = '#ff6b7a';
    g.beginPath();
    g.moveTo(-r * 0.6, -r * 0.6);
    g.lineTo(r * 0.6, r * 0.6);
    g.stroke();
  }
  g.restore();
}

// ── 敵 ──
function windupState(st, t) {
  const tr = st.turn;
  if (tr?.kind !== 'enemy') return null;
  for (const a of tr.arts) {
    if (t >= a.start && t < a.release) return { a, k: (t - a.start) / (a.release - a.start), phase: 'windup' };
    if (t >= a.release && t < a.release + 160) return { a, k: (t - a.release) / 160, phase: 'release' };
  }
  return null;
}

export function drawEnemy(g, st, t, V) {
  const e = st.enemy;
  const ws = windupState(st, t);
  let sc = 1;
  let dy = 0;
  if (ws?.phase === 'windup') {
    sc = 1 + 0.07 * ws.k;
    dy = -10 * ws.k;
  } else if (ws?.phase === 'release') {
    sc = 1.12 - 0.12 * ws.k;
    dy = 6 * (1 - ws.k);
  }
  const cx = 640;
  const cy = HZ - 8;
  // 溜めの輪：閉じた瞬間に放つ
  if (ws?.phase === 'windup') {
    const col = KUI[ws.a.kind].color;
    const r = 150 - 100 * ws.k;
    g.save();
    glow(g, col, 18);
    g.strokeStyle = col;
    g.globalAlpha = 0.25 + 0.6 * ws.k;
    g.lineWidth = 3 + 4 * ws.k;
    g.beginPath();
    g.ellipse(cx, cy - 64, r * 1.15, r * 0.9, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  g.save();
  g.translate(cx, cy + dy);
  if (e.broken || st.turn?.kind === 'stagger') g.rotate(Math.sin(t / 90) * 0.07);
  g.scale(sc, sc);
  // 影
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.ellipse(0, 4, 62, 12, 0, 0, Math.PI * 2);
  g.fill();
  (ENEMY_DRAW[V.enemyId] || ENEMY_DRAW.generic)(g, t, ws, e.def.color);
  // 当たった光
  const fk = 1 - (t - V.enemyFlash) / 140;
  if (fk > 0) {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,255,255,${0.5 * fk})`;
    g.beginPath();
    g.ellipse(0, -60, 70, 70, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
  // 崩れ：頭の上を回る星
  if (e.broken || st.turn?.kind === 'stagger') {
    for (let i = 0; i < 3; i++) {
      const ang = t / 260 + (i * Math.PI * 2) / 3;
      g.fillStyle = '#ffe27a';
      g.save();
      g.translate(cx + Math.cos(ang) * 50, cy - 140 + Math.sin(ang) * 10);
      g.rotate(ang);
      kindIcon(g, 'slam', 0, 0, 9, '#ffe27a');
      g.restore();
    }
  }
}

const ENEMY_DRAW = {
  dozelamb(g, t) {
    g.fillStyle = '#3e2f63';
    for (const x of [-30, -10, 12, 30]) g.fillRect(x - 5, -18, 10, 20);
    const wool = [[-40, -52, 26], [-14, -66, 30], [16, -64, 29], [42, -48, 24], [0, -40, 36], [-32, -32, 22], [32, -30, 22]];
    g.fillStyle = '#cbbcf0';
    for (const [x, y, r] of wool) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#e6ddff';
    for (const [x, y, r] of wool) {
      g.beginPath();
      g.arc(x - r * 0.25, y - r * 0.3, r * 0.45, 0, Math.PI * 2);
      g.fill();
    }
    // 顔
    g.fillStyle = '#5a4685';
    g.beginPath();
    g.ellipse(0, -46, 22, 19, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#f3ecff';
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    for (const x of [-9, 9]) {
      g.beginPath();
      g.arc(x, -50, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,150,190,0.6)';
    for (const x of [-14, 14]) {
      g.beginPath();
      g.arc(x, -41, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    // 角
    g.strokeStyle = '#e9cf85';
    g.lineWidth = 6;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * 30, -70, 11, s > 0 ? Math.PI * 1.1 : -0.1 * Math.PI, s > 0 ? Math.PI * 2.6 : Math.PI * 1.4, s < 0);
      g.stroke();
    }
    // Zz
    const zt = (t / 1400) % 1;
    g.fillStyle = `rgba(230,220,255,${1 - zt})`;
    g.font = font(16 + zt * 8);
    g.fillText('z', 44 + zt * 16, -96 - zt * 30);
  },
  hushowl(g, t, ws) {
    const spread = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    g.fillStyle = '#26405f';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 40, -70);
      g.rotate(s * (0.35 + spread * 0.7));
      g.beginPath();
      g.ellipse(s * 16, 10, 22, 50, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#3d6189';
    g.beginPath();
    g.ellipse(0, -64, 48, 60, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#a9cbe9';
    g.beginPath();
    g.ellipse(0, -46, 31, 38, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#7da6cc';
    g.lineWidth = 2;
    for (let r = 0; r < 3; r++)
      for (let c = -1; c <= 1; c++) {
        g.beginPath();
        g.moveTo(c * 12 - 5, -56 + r * 13);
        g.lineTo(c * 12, -51 + r * 13);
        g.lineTo(c * 12 + 5, -56 + r * 13);
        g.stroke();
      }
    // 耳
    g.fillStyle = '#3d6189';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 18, -112);
      g.lineTo(s * 40, -134);
      g.lineTo(s * 40, -104);
      g.fill();
    }
    // 目（溜めで細くなる）
    const open = 1 - 0.75 * spread;
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffe27a';
      g.beginPath();
      g.ellipse(s * 19, -88, 15, 15 * open, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#160f2c';
      g.beginPath();
      g.ellipse(s * 19, -88, 6.5, 6.5 * open, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#f2b04a';
    g.beginPath();
    g.moveTo(-6, -76);
    g.lineTo(6, -76);
    g.lineTo(0, -64);
    g.fill();
    g.fillStyle = '#f2b04a';
    for (const s of [-1, 1]) g.fillRect(s * 16 - 7, -6, 14, 6);
  },
  dummy(g) {
    g.fillStyle = '#5b4630';
    g.beginPath();
    g.ellipse(0, -2, 34, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#8c6a44';
    g.fillRect(-8, -112, 16, 112);
    g.fillRect(-54, -86, 108, 12);
    const rings = ['#e8e0cc', '#d0544f', '#e8e0cc', '#d0544f'];
    rings.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, -58, 28 - i * 7, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = '#d9c07a';
    g.beginPath();
    g.arc(0, -124, 18, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#b89c55';
    g.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(i * 6, -140);
      g.lineTo(i * 7, -108);
      g.stroke();
    }
  },
  generic(g, t, ws, color = '#aaa') {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, -60, 50, 60, 0, 0, Math.PI * 2);
    g.fill();
  },
};

// ── 帯（オーメン）：敵の頭の上に、これから来るアーツの札（左が次） ──
export function drawOmen(g, st, t) {
  if (st.result) return;
  const cards = omen(st);
  if (!cards.length) return;
  const cw = 74;
  const ch = 90;
  const gap = 16;
  const total = cards.length * cw + (cards.length - 1) * gap;
  const x0 = 640 - total / 2;
  const y0 = 14;
  g.textAlign = 'right';
  g.fillStyle = 'rgba(220,210,255,0.7)';
  g.font = font(14);
  g.fillText(st.turn?.kind === 'enemy' ? 'いま' : 'つぎ', x0 - 12, y0 + 50);
  cards.forEach((c, i) => {
    const x = x0 + i * (cw + gap);
    const y = y0 + (c.now ? -4 : 0);
    g.save();
    if (c.now) glow(g, '#ffe9a8', 16);
    rr(g, x, y, cw, ch, 9);
    if (c.face === 'sleep') {
      const vg = g.createLinearGradient(x, y, x, y + ch);
      vg.addColorStop(0, '#4a2a5e');
      vg.addColorStop(1, '#22143a');
      g.fillStyle = vg;
      g.fill();
      noGlow(g);
      g.strokeStyle = '#e7a8ff';
      g.lineWidth = 2;
      g.setLineDash([6, 4]);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#f2c8ff';
      g.textAlign = 'center';
      g.font = font(26, 900);
      g.fillText('Z', x + cw / 2 - 8, y + ch / 2 + 10 + 3 * Math.sin(t / 300));
      g.font = font(18, 900);
      g.fillText('z', x + cw / 2 + 12, y + ch / 2 - 6 + 3 * Math.sin(t / 300 + 1));
    } else if (c.face === 'veil') {
      const vg = g.createLinearGradient(x, y, x, y + ch);
      vg.addColorStop(0, '#2b1f52');
      vg.addColorStop(1, '#180f33');
      g.fillStyle = vg;
      g.fill();
      noGlow(g);
      g.strokeStyle = 'rgba(180,160,240,0.5)';
      g.lineWidth = 2;
      g.stroke();
      // 月の模様
      g.fillStyle = 'rgba(200,185,255,0.35)';
      g.beginPath();
      g.arc(x + cw / 2, y + ch / 2, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#22174a';
      g.beginPath();
      g.arc(x + cw / 2 + 7, y + ch / 2 - 5, 14, 0, Math.PI * 2);
      g.fill();
    } else if (c.face === 'unknown') {
      g.fillStyle = '#2d2350';
      g.fill();
      noGlow(g);
      g.strokeStyle = c.now ? '#ffe9a8' : 'rgba(220,210,255,0.8)';
      g.lineWidth = c.now ? 3 : 2;
      g.stroke();
      g.fillStyle = '#efe8ff';
      g.font = font(40, 800);
      g.textAlign = 'center';
      g.fillText('？', x + cw / 2, y + 58);
    } else {
      const ui = KUI[c.kind];
      g.fillStyle = '#f4efe2';
      g.fill();
      noGlow(g);
      g.strokeStyle = c.now ? '#ffe9a8' : ui.color;
      g.lineWidth = c.now ? 4 : 3;
      g.stroke();
      g.save();
      rr(g, x, y, cw, 46, 9);
      g.clip();
      g.fillStyle = '#1c1538';
      g.fillRect(x, y, cw, 46);
      g.restore();
      kindIcon(g, c.kind, x + cw / 2, y + 24, 15);
      howIcon(g, ui.how, x + cw / 2, y + 62, 11, '#2b2140');
      // 1つのアーツに別の種類が混ざる：右上に小さく
      if (c.kinds && c.kinds.length > 1) {
        const k2 = c.kinds.find((k) => k !== c.kind);
        g.fillStyle = '#1c1538';
        g.beginPath();
        g.arc(x + cw - 4, y + 4, 13, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = KUI[k2].color;
        g.lineWidth = 2;
        g.stroke();
        kindIcon(g, k2, x + cw - 4, y + 4, 8);
      }
      g.fillStyle = '#2b2140';
      g.font = font(11);
      g.textAlign = 'center';
      g.fillText(fit(g, c.name, cw - 6), x + cw / 2, y + ch - 7);
    }
    g.restore();
    if (c.sway && c.face !== 'veil') {
      // 船の揺れ：流される向きの矢印（波の色）
      g.save();
      g.translate(x + cw / 2, y - 12);
      g.strokeStyle = '#7fd6ff';
      g.fillStyle = '#7fd6ff';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-14 * c.sway, 0);
      g.quadraticCurveTo(0, -8, 12 * c.sway, 0);
      g.stroke();
      g.beginPath();
      g.moveTo(16 * c.sway, 0);
      g.lineTo(8 * c.sway, -6);
      g.lineTo(8 * c.sway, 6);
      g.closePath();
      g.fill();
      g.restore();
    }
    if (c.gap && i < cards.length) {
      // ギャップ（カットインできる間）
      sparkle(g, x + cw + gap / 2, y0 + ch / 2, 8, '#ffd166');
    }
  });
  g.textAlign = 'left';
}

// 4つの光（ギャップの印）
function sparkle(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 ? r * 0.28 : r;
    g.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
  }
  g.closePath();
  g.fill();
}

// 技の印（技の箱に、キーの文字と一緒に）
const TECH_GLYPH = { slash: 'arc', slash2: 'arc2', crossedge: 'x', rise: 'up', pierce: 'line', arrow: 'arrow', pinning: 'pin', twin: 'twin', charge: 'orb', poke: 'line', poke2: 'twin', reap: 'arc2', skewer: 'pin', swing: 'up', vault: 'arc', lunge: 'line', chop: 'arc', chop2: 'arc2', crush: 'orb', cleave: 'x', whirl: 'twin', quake: 'up' };
export function techGlyph(g, id, x, y, r, c) {
  const k = TECH_GLYPH[id] || 'arc';
  g.save();
  g.translate(x, y);
  g.strokeStyle = c;
  g.fillStyle = c;
  g.lineWidth = Math.max(2, r * 0.22);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const arrow = (dx, dy) => {
    g.beginPath();
    g.moveTo(-r + dx, r * 0.6 + dy);
    g.lineTo(r * 0.7 + dx, -r * 0.6 + dy);
    g.moveTo(r * 0.7 + dx, -r * 0.6 + dy);
    g.lineTo(r * 0.1 + dx, -r * 0.55 + dy);
    g.moveTo(r * 0.7 + dx, -r * 0.6 + dy);
    g.lineTo(r * 0.55 + dx, -r * 0.05 + dy);
    g.stroke();
  };
  if (k === 'arc' || k === 'arc2') {
    g.beginPath();
    g.arc(k === 'arc' ? -r * 0.3 : r * 0.3, 0, r, k === 'arc' ? -1.1 : Math.PI - 0.3, k === 'arc' ? 0.3 : Math.PI + 1.1);
    g.stroke();
  } else if (k === 'x') {
    g.beginPath();
    g.moveTo(-r, -r);
    g.lineTo(r, r);
    g.moveTo(r, -r);
    g.lineTo(-r, r);
    g.stroke();
  } else if (k === 'up') {
    g.beginPath();
    g.arc(0, r, r * 1.4, -Math.PI * 0.8, -Math.PI * 0.2);
    g.stroke();
    g.beginPath();
    g.moveTo(0, r * 0.4);
    g.lineTo(0, -r);
    g.stroke();
  } else if (k === 'line') {
    g.lineWidth = r * 0.35;
    g.beginPath();
    g.moveTo(-r, r);
    g.lineTo(r, -r);
    g.stroke();
  } else if (k === 'arrow') arrow(0, 0);
  else if (k === 'twin') {
    arrow(-r * 0.35, r * 0.3);
    arrow(r * 0.35, -r * 0.3);
  } else if (k === 'pin') {
    arrow(0, 0);
    g.beginPath();
    g.moveTo(-r, -r * 0.2);
    g.lineTo(-r * 0.2, r);
    g.stroke();
  } else if (k === 'orb') {
    g.beginPath();
    g.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

function fit(g, s, w) {
  if (g.measureText(s).width <= w) return s;
  let t = s;
  while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t + '…';
}

export function drawEnemyBars(g, st) {
  const e = st.enemy;
  const x = 500;
  const y = 116;
  const w = 280;
  g.fillStyle = 'rgba(10,6,24,0.7)';
  rr(g, x - 4, y - 4, w + 8, 30, 6);
  g.fill();
  g.fillStyle = '#3a1d33';
  g.fillRect(x, y, w, 10);
  const hk = Math.max(0, e.hp / e.maxHp);
  g.fillStyle = '#ff6f91';
  g.fillRect(x, y, w * hk, 10);
  // 型が変わる所
  g.fillStyle = '#ffffff';
  for (const P of e.def.phases.slice(1)) g.fillRect(x + w * P.hpBelow - 1, y - 2, 2, 14);
  g.fillStyle = '#3b3214';
  g.fillRect(x, y + 14, w, 7);
  g.fillStyle = e.broken ? '#fff3b0' : '#ffd166';
  g.fillRect(x, y + 14, w * Math.min(1, e.brk / e.brkMax), 7);
  g.fillStyle = '#efe8ff';
  g.font = font(15);
  g.textAlign = 'right';
  g.fillText(e.def.name, x - 12, y + 16);
  g.textAlign = 'left';
}

// ── 攻撃 ──
function hitLanes(st, h, t) {
  if (h.lanes) return { lanes: h.lanes, tracking: false };
  // 列がまだ決まっていない（飛び出す前・ホーミングで追っている）
  if (h.spec === 'aim' || h.spec === 'aim2') {
    const l = laneAt(st.player, Math.min(t, h.launch));
    if (h.spec === 'aim') return { lanes: [l], tracking: false };
    return { lanes: l === 0 ? [0, 1] : l === 2 ? [1, 2] : h.side === 'R' ? [1, 2] : [0, 1], tracking: false };
  }
  return { lanes: [laneAt(st.player, t)], tracking: true };
}

export function drawAttacks(g, st, t, part = 'all') {
  const tr = st.turn;
  if (!tr?.arts || tr.kind !== 'enemy') return;
  const list = [];
  for (const a of tr.arts)
    for (const h of a.hits) {
      if (t < h.launch || t > h.T + 320) continue;
      list.push(h);
    }
  // 床の印（どの列に来るか）
  if (part !== 'shapes') for (const h of list) {
    if (h.outcome || t > h.T) continue;
    const { lanes, tracking } = hitLanes(st, h, t);
    const prog = (t - h.launch) / (h.T - h.launch);
    const z = 1 - prog;
    const col = KUI[h.kind].color;
    g.save();
    g.globalAlpha = (tracking ? 0.08 : 0.1) + 0.2 * prog;
    g.fillStyle = col;
    for (const l of h.kind === 'wave' || h.kind === 'slam' ? [0, 1, 2] : lanes) {
      const a = proj(l - 1.5, z);
      const b = proj(l - 0.5, z);
      const c = proj(l - 0.5, 0);
      const d = proj(l - 1.5, 0);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.lineTo(c.x, c.y);
      g.lineTo(d.x, d.y);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  if (part === 'floor') return;
  // 遠い物から描く
  list.sort((x, y) => x.T - y.T);
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    const { lanes, tracking } = hitLanes(st, h, t);
    let z = 1 - (t - h.launch) / (h.T - h.launch);
    let alpha = 1;
    if (t > h.T) {
      if (h.outcome === 'parry') {
        z = (t - h.T) / 260;
        alpha = 1 - (t - h.T) / 320;
      } else if (h.outcome === 'hit' || h.outcome === 'guard') continue;
      else alpha = 1 - (t - h.T) / 220;
      if (alpha <= 0) continue;
    }
    z = Math.max(-0.2, z);
    g.save();
    g.globalAlpha = Math.max(0, alpha);
    drawHitShape(g, h.kind, lanes, z, t, tracking);
    g.restore();
  }
}

function drawHitShape(g, kind, lanes, z, t, tracking) {
  const col = KUI[kind].color;
  glow(g, col, 18);
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineCap = 'round';
  switch (kind) {
    case 'thrust':
      for (const l of lanes) {
        const p = proj(l - 1, z);
        const back = proj(l - 1, Math.min(1, z + 0.09));
        const y = p.y - 40 * p.s;
        g.globalAlpha *= 0.5;
        g.lineWidth = 8 * p.s;
        g.beginPath();
        g.moveTo(back.x, back.y - 40 * back.s);
        g.lineTo(p.x, y);
        g.stroke();
        g.globalAlpha *= 2;
        g.beginPath();
        g.moveTo(p.x, y - 26 * p.s);
        g.lineTo(p.x + 13 * p.s, y);
        g.lineTo(p.x, y + 26 * p.s);
        g.lineTo(p.x - 13 * p.s, y);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(p.x, y, 5 * p.s, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = col;
      }
      break;
    case 'sweep': {
      const lo = Math.min(...lanes) - 1;
      const hi = Math.max(...lanes) - 1;
      const a = proj(lo - 0.42, z);
      const b = proj(hi + 0.42, z);
      const m = proj((lo + hi) / 2, z);
      g.lineWidth = 14 * m.s;
      g.beginPath();
      g.moveTo(a.x, a.y - 22 * a.s);
      g.quadraticCurveTo(m.x, m.y + 4 * m.s, b.x, b.y - 22 * b.s);
      g.stroke();
      g.strokeStyle = '#fff4e0';
      g.lineWidth = 4 * m.s;
      g.stroke();
      break;
    }
    case 'wave': {
      const a = proj(-1.45, z);
      const b = proj(1.45, z);
      g.lineWidth = 9 * a.s;
      g.beginPath();
      for (let i = 0; i <= 30; i++) {
        const k = i / 30;
        const x = a.x + (b.x - a.x) * k;
        const y = a.y - (12 + 8 * Math.sin(k * Math.PI * 5 + t / 60)) * a.s;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      g.globalAlpha *= 0.35;
      g.lineTo(b.x, b.y);
      g.lineTo(a.x, a.y);
      g.closePath();
      g.fill();
      break;
    }
    case 'slam': {
      const a = proj(-1.5, z);
      const b = proj(1.5, z);
      const hgt = 84 * a.s;
      const grd = g.createLinearGradient(0, a.y - hgt, 0, a.y);
      grd.addColorStop(0, 'rgba(255,77,94,0)');
      grd.addColorStop(1, 'rgba(255,77,94,0.75)');
      g.fillStyle = grd;
      g.fillRect(a.x, a.y - hgt, b.x - a.x, hgt);
      g.lineWidth = 5 * a.s;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
      noGlow(g);
      howIcon(g, 'guard', 640, a.y - hgt * 0.55, 14 * a.s, '#fff');
      break;
    }
    case 'lowgrab':
      for (const l of [0, 1, 2]) {
        const p = proj(l - 1, z);
        const s = p.s;
        g.save();
        g.translate(p.x, p.y - 4 * s);
        g.globalAlpha *= 0.95;
        g.beginPath();
        g.ellipse(0, 0, 34 * s, 10 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 5 * s;
        for (let i = 0; i < 4; i++) {
          const x = (-24 + i * 16) * s;
          g.beginPath();
          g.moveTo(x, -4 * s);
          g.lineTo(x + 6 * s, -20 * s + Math.sin(t / 45 + i) * 3 * s);
          g.stroke();
        }
        g.restore();
      }
      break;
    case 'grab':
      for (const l of lanes) {
        const p = proj(l - 1, z);
        const s = p.s;
        g.save();
        g.translate(p.x, p.y - 22 * s);
        if (tracking) g.setLineDash([4, 4]);
        g.beginPath();
        g.arc(0, 6 * s, 15 * s, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 6 * s;
        for (let i = 0; i < 4; i++) {
          const x = (-13 + i * 9) * s;
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x * 1.2, -22 * s + Math.sin(t / 50 + i) * 2);
          g.stroke();
        }
        g.restore();
      }
      break;
  }
  if (tracking && kind !== 'grab') {
    // ホーミング：追ってくる印
    for (const l of lanes) {
      const p = proj(l - 1, z);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.setLineDash([5, 5]);
      g.beginPath();
      g.arc(p.x, p.y - 40 * p.s, 30 * p.s, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
  }
  noGlow(g);
}

// ── 自分 ──
export function jumpLift(st, t) {
  for (const j of st.player.jumps) if (j.start <= t && t < j.end) return Math.sin((Math.PI * (t - j.start)) / (j.end - j.start)) * 86;
  return 0;
}

export function drawPlayer(g, st, t, V, guarding) {
  const p = st.player;
  const lift = jumpLift(st, t);
  const x = V.px;
  const y = FY + 2;
  g.fillStyle = `rgba(0,0,0,${0.4 - lift / 400})`;
  g.beginPath();
  g.ellipse(x, y + 4, 36 * (1 - lift / 250), 10, 0, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(x, y - lift);
  const hitK = 1 - (t - V.playerFlash) / 220;
  if (hitK > 0) g.translate(Math.sin(t / 12) * 6 * hitK, 0);
  // 弓（背中の左）と剣（右手）
  const w1 = p.weapons[0];
  const w2 = p.weapons[1];
  const active = V.lastW;
  const drawW = (w, side) => {
    const on = active === w;
    g.save();
    g.translate(side * 30, -64);
    g.globalAlpha = on || !active ? 1 : 0.6;
    if (w === 'bow') {
      g.strokeStyle = WEAPONS.bow.color;
      g.lineWidth = 4;
      // 外側にふくらむ弓
      const c0 = side < 0 ? 0.58 : -0.42;
      const cx = side * -24;
      g.beginPath();
      g.arc(cx, 0, 40, c0 * Math.PI, (c0 + 0.84) * Math.PI);
      g.stroke();
      g.strokeStyle = 'rgba(240,240,220,0.8)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(cx + 40 * Math.cos(c0 * Math.PI), 40 * Math.sin(c0 * Math.PI));
      g.lineTo(cx + 40 * Math.cos((c0 + 0.84) * Math.PI), 40 * Math.sin((c0 + 0.84) * Math.PI));
      g.stroke();
    } else if (w === 'axe') {
      g.strokeStyle = '#8a6a4a';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, 36);
      g.lineTo(side * 10, -40);
      g.stroke();
      g.fillStyle = WEAPONS.axe.color;
      g.beginPath();
      g.moveTo(side * 10, -40);
      g.quadraticCurveTo(side * 40, -44, side * 34, -14);
      g.lineTo(side * 8, -22);
      g.closePath();
      g.fill();
    } else if (w === 'lance') {
      g.strokeStyle = WEAPONS.lance.color;
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-side * 6, 50);
      g.lineTo(side * 18, -62);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(side * 18 + side * 4, -82);
      g.lineTo(side * 18 - 7, -58);
      g.lineTo(side * 18 + 9, -58);
      g.closePath();
      g.fill();
    } else {
      g.strokeStyle = WEAPONS.blade.color;
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, 34);
      g.lineTo(side * 14, -40);
      g.stroke();
      g.strokeStyle = '#6b5a3a';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-8, 30);
      g.lineTo(8, 32);
      g.stroke();
    }
    g.restore();
  };
  drawW(w1, -1);
  drawW(w2, 1);
  // マント
  const cg = g.createLinearGradient(0, -80, 0, 0);
  cg.addColorStop(0, '#2f5d84');
  cg.addColorStop(1, '#1b3550');
  g.fillStyle = cg;
  g.beginPath();
  g.moveTo(-32, 0);
  g.quadraticCurveTo(-28, -50, -17, -76);
  g.lineTo(17, -76);
  g.quadraticCurveTo(28, -50, 32, 0);
  g.quadraticCurveTo(0, 8, -32, 0);
  g.fill();
  g.strokeStyle = 'rgba(160,210,255,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -70);
  g.lineTo(0, -4);
  g.stroke();
  // 頭巾
  g.fillStyle = '#3a6f9c';
  g.beginPath();
  g.arc(0, -90, 21, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2a5378';
  g.beginPath();
  g.moveTo(-8, -108);
  g.quadraticCurveTo(0, -128, 10, -116);
  g.quadraticCurveTo(4, -110, 6, -104);
  g.fill();
  // マフラー
  g.fillStyle = '#e8c25a';
  rr(g, -19, -74, 38, 9, 4);
  g.fill();
  g.beginPath();
  g.moveTo(10, -68);
  g.quadraticCurveTo(26 + Math.sin(t / 160) * 5, -56, 22 + Math.sin(t / 130) * 6, -40);
  g.lineTo(16, -44);
  g.quadraticCurveTo(18, -56, 6, -66);
  g.fill();
  if (hitK > 0) {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,60,80,${0.45 * hitK})`;
    g.beginPath();
    g.ellipse(0, -55, 40, 60, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';
  }
  // 防ぐ：前に張る光の壁
  if (guarding) {
    glow(g, '#7fe8ff', 16);
    g.strokeStyle = '#9ff0ff';
    g.fillStyle = 'rgba(127,232,255,0.16)';
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      g.lineTo(Math.cos(ang) * 50, -62 + Math.sin(ang) * 62);
    }
    g.closePath();
    g.fill();
    g.stroke();
    noGlow(g);
  }
  g.restore();
}

// リンクの輪：技が当たる敵の上で縮み、内側の輪に重なる瞬間がつなぎ目（目を敵の1か所に置けるように）
// 内側の輪には、派生になるキーの文字を出す
export function drawLinkRing(g, st, t, V) {
  const tr = st.turn;
  if (tr?.kind !== 'player' || !tr.cur || tr.cur.finale) return;
  const c = tr.cur;
  const N = c.node;
  if (N.link == null || c.linked || c.failed || c.chain >= WEAPONS[c.weapon].maxChain) return;
  const center = c.s + N.link;
  const half = st.tune.linkHalf;
  if (t > center + half) return;
  const x = 640;
  const y = HZ - 70;
  const R0 = 46;
  const k = Math.max(0, (center - t) / N.link);
  const r = R0 + 120 * k;
  const inWin = Math.abs(t - center) <= half;
  g.save();
  g.strokeStyle = 'rgba(255,233,168,0.6)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x, y, R0, 0, Math.PI * 2);
  g.stroke();
  if (inWin) {
    glow(g, '#ffe9a8', 22);
    g.fillStyle = 'rgba(255,233,168,0.22)';
    g.beginPath();
    g.arc(x, y, R0, 0, Math.PI * 2);
    g.fill();
  }
  // 派生のキー（金）
  const keys = Object.keys(N.branch || {}).map((b) => ['J', 'K', 'L', 'U', 'I', 'O'][st.player.weapons.indexOf(c.weapon) * 3 + Number(b)]);
  if (keys.length) {
    noGlow(g);
    g.font = font(18, 800);
    g.textAlign = 'center';
    g.fillStyle = '#ffe9a8';
    g.strokeStyle = 'rgba(10,6,26,0.9)';
    g.lineWidth = 4;
    g.strokeText(keys.join('・'), x, y + R0 + 22);
    g.fillText(keys.join('・'), x, y + R0 + 22);
    g.textAlign = 'left';
  }
  g.strokeStyle = inWin ? '#ffe9a8' : 'rgba(255,255,255,0.8)';
  g.lineWidth = inWin ? 5 : 3;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

// ── 自分の技の絵（矢・斬撃） ──
export function drawShots(g, t, V) {
  const ex = 640;
  const ey = HZ - 70;
  V.shots = V.shots.filter((s) => t < s.t1 + 60);
  for (const s of V.shots) {
    if (t < s.t0) continue;
    const k = Math.min(1, (t - s.t0) / (s.t1 - s.t0));
    const x = s.x + (ex - s.x) * k;
    const y = s.y + (ey - s.y) * k - Math.sin(Math.PI * k) * 60;
    g.save();
    glow(g, s.color, 12);
    g.strokeStyle = s.color;
    g.lineWidth = 4 * (1 - k * 0.6);
    g.beginPath();
    g.moveTo(x, y);
    const k2 = Math.max(0, k - 0.08);
    g.lineTo(s.x + (ex - s.x) * k2, s.y + (ey - s.y) * k2 - Math.sin(Math.PI * k2) * 60);
    g.stroke();
    g.restore();
  }
  V.slashes = V.slashes.filter((s) => t < s.t0 + 260);
  for (const s of V.slashes) {
    const k = (t - s.t0) / 260;
    g.save();
    g.translate(ex, ey);
    g.rotate(s.ang);
    glow(g, s.color, 16);
    g.strokeStyle = s.color;
    g.globalAlpha = 1 - k;
    g.lineWidth = 8 * (1 - k);
    g.beginPath();
    g.arc(0, 0, 60 + 30 * k, -0.9, 0.9);
    g.stroke();
    g.restore();
  }
  V.bursts = V.bursts.filter((b) => t < b.t0 + 380);
  for (const b of V.bursts) {
    const k = (t - b.t0) / 380;
    g.save();
    g.strokeStyle = b.color;
    g.globalAlpha = 1 - k;
    g.lineWidth = 4;
    glow(g, b.color, 14);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      g.beginPath();
      g.moveTo(b.x + Math.cos(ang) * 20 * (0.5 + k), b.y + Math.sin(ang) * 20 * (0.5 + k));
      g.lineTo(b.x + Math.cos(ang) * 70 * (0.3 + k), b.y + Math.sin(ang) * 70 * (0.3 + k));
      g.stroke();
    }
    g.restore();
  }
}

// ── 左下：HP・TP・コンボ ──
function heart(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
  g.fill();
}
function star(g, x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
  }
  g.closePath();
  g.fill();
}

export function drawLeftHud(g, st, t) {
  const p = st.player;
  g.fillStyle = 'rgba(10,6,26,0.72)';
  rr(g, 16, 560, 292, 146, 12);
  g.fill();
  g.strokeStyle = 'rgba(190,170,255,0.3)';
  g.lineWidth = 2;
  g.stroke();
  heart(g, 38, 588, 10, '#ff6f91');
  g.fillStyle = '#2a1830';
  g.fillRect(58, 580, 236, 16);
  const hk = p.hp / p.maxHp;
  g.fillStyle = hk > 0.5 ? '#6fdc8c' : hk > 0.25 ? '#ffd166' : '#ff6b7a';
  g.fillRect(58, 580, 236 * hk, 16);
  g.fillStyle = '#fff';
  g.font = font(13);
  g.fillText(`${p.hp} / ${p.maxHp}`, 64, 593);
  // TP
  const ready = p.tp >= 100;
  star(g, 38, 620, 11, ready ? '#fff3b0' : '#ffd166');
  g.fillStyle = '#2c2612';
  g.fillRect(58, 613, 236, 13);
  if (ready) glow(g, '#ffd166', 14 + 6 * Math.sin(t / 120));
  g.fillStyle = '#ffd166';
  g.fillRect(58, 613, 236 * Math.min(1, p.tp / 100), 13);
  noGlow(g);
  for (const m of [20, 30, 40]) {
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(58 + 2.36 * m - 1, 613, 2, 13);
  }
  g.fillStyle = '#1a1406';
  g.font = font(11);
  g.fillText(`TP ${Math.floor(p.tp)}`, 62, 624);
  // コンボ
  const mul = 1 + 0.05 * Math.min(p.combo, 20);
  g.font = font(44, 800);
  g.fillStyle = p.combo ? '#ffffff' : 'rgba(255,255,255,0.35)';
  g.fillText(String(p.combo), 34, 690);
  const w = g.measureText(String(p.combo)).width;
  g.font = font(16);
  g.fillStyle = 'rgba(230,220,255,0.85)';
  g.fillText('コンボ', 42 + w, 670);
  g.fillStyle = p.combo >= 20 ? '#ffe27a' : '#ffd166';
  g.font = font(20, 800);
  g.fillText(`×${mul.toFixed(2)}`, 42 + w, 692);
}

// ── 右下：技6つ・残りアクション・フィナーレ ──
const KEYS = ['J', 'K', 'L', 'U', 'I', 'O'];
export function drawRightHud(g, st, t) {
  const p = st.player;
  const tr = st.turn;
  const x0 = 936;
  const y0 = 500;
  g.fillStyle = 'rgba(10,6,26,0.72)';
  rr(g, x0, y0, 330, 206, 12);
  g.fill();
  g.strokeStyle = 'rgba(190,170,255,0.3)';
  g.lineWidth = 2;
  g.stroke();
  const mine = tr?.kind === 'player';
  const gapArt = tr?.kind === 'enemy' ? tr.arts.find((a) => a.gapFrom != null && t >= a.gapFrom && t <= a.gapTo && !a.cut) : null;
  g.font = font(17, 800);
  if (mine) {
    g.fillStyle = '#ffe9a8';
    g.fillText('あなたの番', x0 + 16, y0 + 28);
    for (let i = 0; i < tr.actions; i++) {
      glow(g, '#ffe9a8', 8);
      g.fillStyle = '#ffe9a8';
      g.beginPath();
      g.arc(x0 + 132 + i * 22, y0 + 22, 7, 0, Math.PI * 2);
      g.fill();
      noGlow(g);
    }
  } else if (gapArt) {
    glow(g, '#ffd166', 14);
    g.fillStyle = '#ffd166';
    g.fillText('カットイン！', x0 + 16, y0 + 28);
    noGlow(g);
    const k = 1 - (t - gapArt.gapFrom) / (gapArt.gapTo - gapArt.gapFrom);
    g.fillStyle = 'rgba(255,209,102,0.3)';
    g.fillRect(x0 + 150, y0 + 18, 160, 6);
    g.fillStyle = '#ffd166';
    g.fillRect(x0 + 150, y0 + 18, 160 * Math.max(0, k), 6);
  } else {
    g.fillStyle = '#ff9fb0';
    g.fillText(tr?.kind === 'stagger' ? 'ブレイク！' : '敵の番', x0 + 16, y0 + 28);
  }
  const cur = mine ? tr.cur : null;
  const canLink = cur && !cur.finale && cur.node.link != null && !cur.linked && !cur.failed && cur.chain < WEAPONS[cur.weapon].maxChain;
  for (let wi = 0; wi < 2; wi++) {
    const w = p.weapons[wi];
    const Wd = WEAPONS[w];
    // キーボードと同じ並び：上の段 U・I・O（武器2）、下の段 J・K・L（武器1）
    const y = y0 + 42 + (1 - wi) * 66;
    // 武器の印
    g.save();
    g.translate(x0 + 22, y + 28);
    g.strokeStyle = Wd.color;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    if (w === 'bow') g.arc(6, 0, 16, 0.6 * Math.PI, 1.4 * Math.PI);
    else if (w === 'axe') {
      g.moveTo(-8, 16);
      g.lineTo(6, -14);
      g.moveTo(6, -14);
      g.quadraticCurveTo(20, -14, 16, 0);
    } else if (w === 'lance') {
      g.moveTo(-12, 16);
      g.lineTo(12, -16);
      g.moveTo(12, -16);
      g.lineTo(3, -14);
      g.moveTo(12, -16);
      g.lineTo(10, -7);
    } else {
      g.moveTo(-10, 14);
      g.lineTo(10, -16);
    }
    g.stroke();
    g.restore();
    for (let k = 0; k < 3; k++) {
      const idx = wi * 3 + k;
      const x = x0 + 42 + k * 94;
      let name;
      let gid = Wd.base[k];
      let sub = '';
      let usable;
      let hot = false;
      if (mine) {
        if (canLink) {
          const sw = w !== cur.weapon;
          const nid = !sw && cur.node.branch?.[k] ? cur.node.branch[k] : Wd.base[k];
          name = Wd.techs[nid].name;
          gid = nid;
          hot = !sw && !!cur.node.branch?.[k];
          sub = sw ? 'スイッチ' : hot ? '派生' : '';
          usable = true;
        } else {
          name = Wd.techs[Wd.base[k]].name;
          usable = !cur && tr.actions > 0 && t >= tr.busyUntil && !tr.ending;
        }
      } else {
        const C = Wd.cut[k];
        name = C.name;
        sub = `TP ${C.tp}`;
        usable = !!gapArt && p.tp >= C.tp;
        hot = usable;
      }
      g.globalAlpha = usable ? 1 : 0.42;
      g.fillStyle = hot ? 'rgba(255,233,168,0.18)' : 'rgba(255,255,255,0.06)';
      rr(g, x, y, 90, 56, 8);
      g.fill();
      g.strokeStyle = hot ? '#ffe9a8' : 'rgba(220,210,255,0.35)';
      g.lineWidth = hot ? 2.5 : 1.5;
      g.stroke();
      // キーの文字
      g.fillStyle = '#efe8ff';
      rr(g, x + 5, y + 5, 20, 20, 4);
      g.fill();
      g.fillStyle = '#1a1238';
      g.font = font(14, 800);
      g.textAlign = 'center';
      g.fillText(KEYS[idx], x + 15, y + 20);
      g.textAlign = 'left';
      techGlyph(g, gid, x + 72, y + 16, 9, mine ? Wd.color : '#ffd166');
      g.fillStyle = '#ffffff';
      g.font = font(name.length > 7 ? 10 : 12);
      g.fillText(fit(g, name, 84), x + 4, y + 46);
      if (sub) {
        g.fillStyle = hot ? '#ffe9a8' : '#c9bfff';
        g.font = font(10);
        g.fillText(sub, x + 29, y + 19);
      }
      g.globalAlpha = 1;
    }
  }
  // フィナーレ
  const ready = p.tp >= 100 && mine && !tr.finale && !tr.cur;
  g.globalAlpha = ready ? 1 : 0.4;
  if (ready) glow(g, '#ffd166', 12 + 6 * Math.sin(t / 120));
  g.fillStyle = ready ? 'rgba(255,209,102,0.25)' : 'rgba(255,255,255,0.05)';
  rr(g, x0 + 42, y0 + 176, 276, 24, 8);
  g.fill();
  noGlow(g);
  g.fillStyle = '#ffe9a8';
  g.font = font(13, 800);
  g.fillText('Space', x0 + 52, y0 + 193);
  g.fillStyle = '#fff';
  g.fillText('フィナーレ（TP 100）', x0 + 106, y0 + 193);
  g.globalAlpha = 1;
}

// ── 文字の飛び出し・帯の知らせ ──
export function drawPops(g, t, V) {
  V.pops = V.pops.filter((p) => t < p.t0 + p.dur);
  for (const p of V.pops) {
    const k = (t - p.t0) / p.dur;
    g.globalAlpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    g.font = font(p.size || 26, 800);
    g.textAlign = 'center';
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(10,6,26,0.85)';
    const y = p.y - (p.rise ?? 40) * Math.min(1, k * 2);
    g.strokeText(p.text, p.x, y);
    g.fillStyle = p.color;
    g.fillText(p.text, p.x, y);
    g.textAlign = 'left';
  }
  g.globalAlpha = 1;
  const b = V.banner;
  if (b && t < b.t0 + b.dur) {
    const k = (t - b.t0) / b.dur;
    const a = k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    g.globalAlpha = a;
    g.fillStyle = 'rgba(10,6,26,0.55)';
    g.fillRect(0, 352, W, 64);
    g.font = font(38, 800);
    g.textAlign = 'center';
    glow(g, b.color, 20);
    g.fillStyle = b.color;
    g.fillText(b.text, 640, 398);
    noGlow(g);
    g.textAlign = 'left';
    g.globalAlpha = 1;
  }
}

// ── トレーニング：種類と受け方の表・ずれの帯 ──
export function drawTraining(g, st, t, V) {
  g.fillStyle = 'rgba(10,6,26,0.72)';
  rr(g, 16, 150, 236, 244, 12);
  g.fill();
  g.fillStyle = '#efe8ff';
  g.font = font(15, 800);
  g.fillText('トレーニング', 30, 176);
  let y = 206;
  for (const [kind, ui] of Object.entries(KUI)) {
    kindIcon(g, kind, 40, y - 5, 11);
    howIcon(g, ui.how, 74, y - 5, 10, '#efe8ff');
    g.fillStyle = '#d9d0ff';
    g.font = font(12);
    g.fillText(ui.label, 96, y - 8);
    g.fillStyle = '#ffffff';
    g.font = font(11, 400);
    g.fillText(HOW_TEXT[ui.how], 96, y + 7);
    y += 32;
  }
  g.fillStyle = V.skip ? '#ffe9a8' : '#a99fd0';
  g.font = font(12);
  g.fillText(`Q 自分の番を飛ばす：${V.skip ? '入' : '切'}`, 30, y + 2);
  // ずれの帯：0 が届いた瞬間。黄の幅＝ジャストステップ、水色＝パリィ
  const tn = st.tune;
  const cx = 640;
  const cy = 690;
  const sc = 0.9; // px / ms
  g.fillStyle = 'rgba(10,6,26,0.72)';
  rr(g, cx - 250, cy - 26, 500, 44, 10);
  g.fill();
  g.fillStyle = 'rgba(255,226,122,0.28)';
  g.fillRect(cx - tn.stepEarly * sc, cy - 10, (tn.stepEarly + tn.stepLate) * sc, 8);
  g.fillStyle = 'rgba(127,232,255,0.4)';
  g.fillRect(cx - tn.parryEarly * sc, cy, (tn.parryEarly + tn.parryLate) * sc, 8);
  g.fillStyle = '#fff';
  g.fillRect(cx - 1, cy - 14, 2, 26);
  g.font = font(11);
  g.fillStyle = '#d9d0ff';
  g.fillText('はやい', cx - 244, cy - 12);
  g.textAlign = 'right';
  g.fillText('おそい', cx + 244, cy - 12);
  g.textAlign = 'left';
  V.offsets.slice(-8).forEach((o, i, arr) => {
    const x = cx + Math.max(-240, Math.min(240, o.off * sc));
    const yy = o.kind === 'parry' ? cy + 4 : cy - 6;
    g.globalAlpha = 0.35 + (0.65 * (i + 1)) / arr.length;
    g.fillStyle = OUT_UI[o.out]?.color || '#ff6b7a';
    g.beginPath();
    g.arc(x, yy, i === arr.length - 1 ? 6 : 4, 0, Math.PI * 2);
    g.fill();
  });
  g.globalAlpha = 1;
  // パリィのずれの平均（E で押すずれに入れる）
  const pr = V.offsets.filter((o) => o.kind === 'parry').slice(-6);
  if (pr.length >= 3) {
    const m = pr.reduce((a, o) => a + o.off, 0) / pr.length;
    const mx = cx + Math.max(-240, Math.min(240, m * sc));
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(mx, cy + 10);
    g.lineTo(mx - 6, cy + 18);
    g.lineTo(mx + 6, cy + 18);
    g.closePath();
    g.fill();
    g.font = font(12);
    g.fillStyle = '#ffe9a8';
    g.textAlign = 'right';
    g.fillText(`パリィの平均 ${m > 0 ? '+' : ''}${Math.round(m)} ms　E で押すずれに入れる`, cx + 244, cy + 15);
    g.textAlign = 'left';
  }
  const last = V.offsets[V.offsets.length - 1];
  if (last) {
    g.fillStyle = '#fff';
    g.font = font(13);
    g.textAlign = 'left';
    g.fillText(`${last.off > 0 ? '+' : ''}${last.off} ms`, cx - 244, cy + 15);
    g.textAlign = 'left';
  }
}

export function drawVignette(g) {
  const v = g.createRadialGradient(640, 380, 300, 640, 380, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

// ギャップ：カットインできる間を、自分の上でも知らせる
export function drawGapCue(g, st, t, V) {
  const tr = st.turn;
  if (tr?.kind !== 'enemy') return;
  const a = tr.arts.find((x) => x.gapFrom != null && t >= x.gapFrom && t <= x.gapTo && !x.cut);
  if (!a) return;
  const k = (t - a.gapFrom) / (a.gapTo - a.gapFrom);
  const can = st.player.tp >= Math.min(...WEAPONS[st.player.weapons[0]].cut.map((c) => c.tp));
  g.save();
  g.globalAlpha = 1 - k * 0.6;
  g.font = font(20, 800);
  g.textAlign = 'center';
  glow(g, '#ffd166', 16);
  g.fillStyle = can ? '#ffd166' : '#a9b4c8';
  g.fillText(can ? 'カットイン！' : 'カットイン（TP がたりない）', V.px, 412);
  noGlow(g);
  g.fillStyle = 'rgba(255,209,102,0.35)';
  g.fillRect(V.px - 60, 420, 120, 4);
  g.fillStyle = '#ffd166';
  g.fillRect(V.px - 60, 420, 120 * (1 - k), 4);
  g.restore();
}

// まとめて描く
export function drawBattle(g, st, t, V, opts = {}) {
  g.save();
  if (V.shake && t < V.shake.until) {
    const m = V.shake.mag * ((V.shake.until - t) / V.shake.dur);
    g.translate(Math.sin(t * 0.9) * m, Math.cos(t * 1.3) * m);
  }
  drawBackground(g, t, st.tune.travel[st.enemy.distance]);
  drawAttacks(g, st, t, 'floor');
  drawEnemy(g, st, t, V);
  drawShots(g, t, V);
  drawPlayer(g, st, t, V, opts.guarding);
  drawAttacks(g, st, t, 'shapes');
  drawLinkRing(g, st, t, V);
  drawGapCue(g, st, t, V);
  g.restore();
  drawVignette(g);
  drawOmen(g, st, t);
  drawEnemyBars(g, st);
  drawLeftHud(g, st, t);
  drawRightHud(g, st, t);
  if (opts.training) drawTraining(g, st, t, V);
  drawPops(g, t, V);
}
