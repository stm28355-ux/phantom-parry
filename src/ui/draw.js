// 戦いの絵（canvas）。後ろからの眺め：3列が奥（敵）から手前（自分）へ流れる。
// 絵は試作の仮。④絵 で見本を2方向出してから描き直す。色と形で種類が分かるように（文字を読まなくても）。

import { laneAt, omen, hitZ, BLIZZARD_Z, liveArts, specLanes, mirrorAt, MIRROR_TAIL } from '../core/battle.js';
import { WEAPONS, rangeMul, branchOf } from '../data/weapons.js';
import { drawScenery, drawSide } from './region-bg.js';
import { drawEnemyArt, artHeight } from './enemy-art.js';
import { poseOf, drawDrifter, tintLayer } from './player-art.js';
import { drawFx } from './fx.js';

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
  lowgrab: { color: '#ff6fd8', label: 'アンクルグラブ', how: 'jumpOnly' },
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
  return { px: laneX(1), pops: [], shots: [], fx: [], banner: null, shake: null, enemyFlash: -1e9, playerFlash: -1e9, offsets: [], lastW: null };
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
export function drawBackground(g, t, travel = 1200, region = 1) {
  // 空と遠景は地域ごと（region-bg.js）
  const L = drawScenery(g, t, region, STARS);
  // 床
  const a = proj(-1.5, 1);
  const b = proj(1.5, 1);
  const c = proj(1.5, -0.22);
  const d = proj(-1.5, -0.22);
  const fl = g.createLinearGradient(0, HZ, 0, H);
  fl.addColorStop(0, L.f0);
  fl.addColorStop(1, L.f1);
  g.fillStyle = L.side;
  g.fillRect(0, HZ, W, H - HZ);
  drawSide(g, t, region);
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
    g.strokeStyle = `rgba(${L.line},${0.05 + 0.18 * (1 - z)})`;
    g.beginPath();
    g.moveTo(l.x, l.y);
    g.lineTo(r.x, r.y);
    g.stroke();
  }
  // 列の線
  for (const u of [-1.5, -0.5, 0.5, 1.5]) {
    const p = proj(u, 1);
    const q = proj(u, -0.22);
    g.strokeStyle = `rgba(${L.line},${Math.abs(u) > 1 ? 0.55 : 0.28})`;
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
  for (const a of liveArts(st)) {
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
  const room = (HZ - 8 - 146) / artHeight(V.enemyId || e.id || '');
  if (ws?.phase === 'windup') {
    sc = 1 + 0.07 * ws.k;
    dy = -10 * ws.k;
    if (room < 1.12) {
      sc = Math.max(1, Math.min(sc, room));
      dy = 0;
    }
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
  // 勝ったあと：星にほどけて薄れる
  const gone = st.result === 'win' && V.resT != null ? Math.min(1, Math.max(0, (t - V.resT - 150) / 700)) : 0;
  if (gone >= 1) {
    g.restore();
    return;
  }
  g.scale(sc * (1 + 0.08 * gone), sc * (1 + 0.08 * gone));
  g.globalAlpha = 1 - gone;
  // 影
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.ellipse(0, 4, 62, 12, 0, 0, Math.PI * 2);
  g.fill();
  drawEnemyArt(g, V.enemyId, t, ws, e.def.color);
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
  // 時の鐘：チク・タク・ゴーンの間、敵の横で鐘が揺れる（ゴーンで光る）
  if (st.turn?.kind === 'enemy') {
    const beat = st.tune.chimeBeat;
    for (const a of st.turn.arts) {
      const h = a.chime && a.hits.find((x) => x.chime);
      if (!h || t < h.T - 2 * beat - 200 || t > h.T + 400) continue;
      const k = (t - (h.T - 2 * beat)) / beat; // 0＝チク 1＝タク 2＝ゴーン
      const swing = Math.sin(Math.min(2.2, Math.max(0, k)) * Math.PI) * 0.45;
      g.save();
      g.translate(cx + 150, cy - 96);
      g.strokeStyle = '#8a6a3a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, -26);
      g.lineTo(0, -14);
      g.stroke();
      g.rotate(swing);
      const hot = t >= h.T - 60;
      if (hot) glow(g, '#ffb347', 26);
      bellIcon(g, 0, 6, 22, hot ? '#ffd98a' : '#d9b26a');
      noGlow(g);
      g.restore();
      // 拍の点（3つ。届いた拍が光る）
      for (let i = 0; i < 3; i++) {
        g.fillStyle = k >= i ? (i === 2 ? '#ffb347' : '#ffd98a') : 'rgba(255,217,138,0.25)';
        g.beginPath();
        g.arc(cx + 130 + i * 20, cy - 52, i === 2 ? 7 : 5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // 割り込み：自分の番の始めから溜め終わりまで、敵の横に「！」
  const ia = st.turn?.kind === 'player' ? st.turn.intr : null;
  if (ia && t >= st.turn.start && t < ia.release + 120) {
    const k = 0.5 + 0.5 * Math.sin(t / 70);
    g.save();
    g.translate(cx + 132, cy - 84);
    glow(g, '#ff6fae', 18 + 10 * k);
    g.fillStyle = '#ff6fae';
    g.beginPath();
    g.arc(0, 0, 24 + 3 * k, 0, Math.PI * 2);
    g.fill();
    noGlow(g);
    g.fillStyle = '#ffffff';
    g.font = font(32, 900);
    g.textAlign = 'center';
    g.fillText('！', 0, 12);
    g.restore();
  }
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
  g.fillText(st.turn?.kind === 'enemy' || cards[0].now ? 'いま' : 'つぎ', x0 - 12, y0 + 50);
  cards.forEach((c, i) => {
    const x = x0 + i * (cw + gap);
    const y = y0 + (c.now ? -4 : 0);
    if (c.intr && i > 0 && !cards[i - 1].intr) {
      // 割り込みの札の前に区切り（この札は自分の番に来る）
      g.strokeStyle = 'rgba(255,111,174,0.7)';
      g.lineWidth = 2;
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(x - gap / 2, y0 + 6);
      g.lineTo(x - gap / 2, y0 + ch - 6);
      g.stroke();
      g.setLineDash([]);
    }
    g.save();
    if (c.now) glow(g, c.intr ? '#ff6fae' : '#ffe9a8', 16);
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
      g.font = font(c.name.length >= 7 ? 9.5 : 11);
      g.textAlign = 'center';
      g.fillText(fit(g, c.name, cw - 4), x + cw / 2, y + ch - 7);
    }
    g.restore();
    if (c.sway && c.face !== 'veil') {
      // 船の揺れ：流される向きの矢印（波の色）
      g.save();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(10,30,60,0.9)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      g.scale(0.78, 0.78);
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
    if (c.blizzard && c.face !== 'veil') {
      // 吹雪：奥が見えない
      g.save();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(20,40,70,0.92)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      snowflake(g, 0, 0, 9, '#e8f6ff');
      g.restore();
    }
    if (c.chime && c.face !== 'veil') {
      // 時の鐘：このアーツの後に チク・タク・ゴーン（3拍目にスラム）
      g.save();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(50,30,10,0.92)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      bellIcon(g, 0, 1, 9, '#ffd98a');
      g.restore();
    }
    if (c.mirror && c.face !== 'veil') {
      // 鏡：このアーツの間は左右が逆
      g.save();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(40,36,70,0.94)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      swapIcon(g, 0, 0, 9, '#e6e0ff');
      g.restore();
    }
    if (c.tilt && c.face !== 'veil') {
      // 傾き：画面が傾く（傾いた四角）
      g.save();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(40,20,70,0.94)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      g.rotate(0.35 * c.tilt);
      g.strokeStyle = '#d9b8ff';
      g.lineWidth = 2.2;
      g.strokeRect(-7, -5, 14, 10);
      g.beginPath();
      g.moveTo(-9, 8);
      g.lineTo(9, 8);
      g.stroke();
      g.restore();
    }
    if (c.intr) {
      // 割り込み：自分の番に来る（桃色の縁と稲妻）
      g.save();
      rr(g, x - 2, y - 2, cw + 4, ch + 4, 11);
      g.strokeStyle = '#ff6fae';
      g.lineWidth = 3;
      g.stroke();
      g.translate(x + 17, y + 15);
      g.fillStyle = 'rgba(70,16,44,0.94)';
      g.beginPath();
      g.arc(0, 0, 14, 0, Math.PI * 2);
      g.fill();
      boltIcon(g, 0, 0, 9, '#ff8fc8');
      g.restore();
    }
    if (c.gap && i < cards.length) {
      // ギャップ（カットインできる間）
      sparkle(g, x + cw + gap / 2, y0 + ch / 2, 8, '#ffd166');
    }
  });
  g.textAlign = 'left';
}

// 左右の入れ替えの印（⇄）
export function swapIcon(g, x, y, r, c) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = c;
  g.fillStyle = c;
  g.lineWidth = Math.max(1.6, r * 0.22);
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const yy = s * r * 0.42;
    g.beginPath();
    g.moveTo(-r * s, yy);
    g.lineTo(r * 0.55 * s, yy);
    g.stroke();
    g.beginPath();
    g.moveTo(r * s, yy);
    g.lineTo(r * 0.45 * s, yy - r * 0.36);
    g.lineTo(r * 0.45 * s, yy + r * 0.36);
    g.closePath();
    g.fill();
  }
  g.restore();
}

// 稲妻の印（割り込み）
export function boltIcon(g, x, y, r, c) {
  g.save();
  g.translate(x, y);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(r * 0.25, -r);
  g.lineTo(-r * 0.55, r * 0.12);
  g.lineTo(-r * 0.02, r * 0.12);
  g.lineTo(-r * 0.3, r);
  g.lineTo(r * 0.6, -r * 0.18);
  g.lineTo(r * 0.06, -r * 0.18);
  g.closePath();
  g.fill();
  g.restore();
}

// 雪の結晶の印
export function snowflake(g, x, y, r, c) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = c;
  g.lineWidth = Math.max(1.5, r * 0.2);
  g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.6);
    g.lineTo(-r * 0.28, -r * 0.85);
    g.moveTo(0, -r * 0.6);
    g.lineTo(r * 0.28, -r * 0.85);
    g.stroke();
  }
  g.restore();
}

// 鐘の印
export function bellIcon(g, x, y, r, c) {
  g.save();
  g.translate(x, y);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-r, r * 0.55);
  g.quadraticCurveTo(-r * 0.8, -r * 0.9, 0, -r * 0.95);
  g.quadraticCurveTo(r * 0.8, -r * 0.9, r, r * 0.55);
  g.closePath();
  g.fill();
  g.fillRect(-r * 1.1, r * 0.5, r * 2.2, r * 0.22);
  g.beginPath();
  g.arc(0, r * 0.85, r * 0.24, 0, Math.PI * 2);
  g.fill();
  g.restore();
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
const TECH_GLYPH = { spark: 'star', twinspark: 'twin', nova: 'orb', mend: 'plus', bless: 'plus', comet: 'orb', slash: 'arc', slash2: 'arc2', crossedge: 'x', rise: 'up', pierce: 'line', arrow: 'arrow', pinning: 'pin', twin: 'twin', charge: 'orb', poke: 'line', poke2: 'twin', reap: 'arc2', skewer: 'pin', swing: 'up', vault: 'arc', lunge: 'line', chop: 'arc', chop2: 'arc2', crush: 'orb', cleave: 'x', whirl: 'twin', quake: 'up' };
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
  } else if (k === 'plus') {
    g.lineWidth = r * 0.42;
    g.beginPath();
    g.moveTo(-r * 0.8, 0);
    g.lineTo(r * 0.8, 0);
    g.moveTo(0, -r * 0.8);
    g.lineTo(0, r * 0.8);
    g.stroke();
  } else if (k === 'star') {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.42 : r;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    g.closePath();
    g.fill();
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
  const DIST = { far: ['ファー（遠い）', '#9fd39a'], mid: ['ミドル', '#d6dde8'], near: ['ニア（近い）', '#ffb08a'] }[e.distance] || ['', '#fff'];
  g.font = font(12, 800);
  g.fillStyle = DIST[1];
  g.fillText(`距離 ${DIST[0]}`, x - 12, y + 34);
  g.textAlign = 'left';
}

// ── 攻撃 ──
function hitLanes(st, h, t) {
  if (h.lanes) return { lanes: h.lanes, tracking: false };
  // 列がまだ決まっていない（飛び出す前・ホーミングで追っている）
  if (h.spec === 'aim' || h.spec === 'aim2' || h.spec === 'mir') return { lanes: specLanes(h, laneAt(st.player, Math.min(t, h.launch))), tracking: false };
  return { lanes: [laneAt(st.player, t)], tracking: true };
}

export function drawAttacks(g, st, t, part = 'all') {
  const arts = liveArts(st);
  if (!arts.length) return;
  const list = [];
  let snow = 0; // 吹雪の濃さ
  for (const a of arts) {
    if (a.blizzard && t >= a.start - 200 && t <= a.last + 200) snow = Math.max(snow, Math.min(1, (t - a.start + 200) / 400, (a.last + 200 - t) / 300));
    for (const h of a.hits) {
      if (t < h.launch || t > h.T + 320) continue;
      if (a.blizzard && t < h.T && hitZ(h, t) > BLIZZARD_Z) continue; // 雪の向こう
      list.push(h);
    }
  }
  if (snow > 0 && part !== 'shapes') drawBlizzard(g, t, snow);
  // 床の印（どの列に来るか）
  if (part !== 'shapes') for (const h of list) {
    if (h.fake || h.outcome || t > h.T) continue; // 偽物は床に印を出さない
    const { lanes, tracking } = hitLanes(st, h, t);
    const z = hitZ(h, t);
    const prog = 1 - z;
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
    let z = hitZ(h, t);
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
    if (h.fake) {
      // 鏡の偽物：薄く、光らない。届いたら割れて消える
      g.save();
      g.globalAlpha = Math.max(0, alpha) * 0.3;
      drawHitShape(g, h.kind, lanes, z, t, tracking);
      noGlow(g);
      g.restore();
      continue;
    }
    if (h.shift && (h.shift.b || 1) > 1 && t < h.T) {
      // 速くなった後は残像
      const { at, a = 1, b = 1 } = h.shift;
      const base = (h.T - h.launch) / (at / a + (1 - at) / b);
      if (t > h.launch + (base * at) / a) for (const [dz, al] of [[0.07, 0.3], [0.14, 0.14]]) {
        g.save();
        g.globalAlpha = al;
        drawHitShape(g, h.kind, lanes, Math.min(1, z + dz), t, tracking);
        noGlow(g);
        g.restore();
      }
    }
    g.save();
    g.globalAlpha = Math.max(0, alpha);
    drawHitShape(g, h.kind, lanes, z, t, tracking);
    g.restore();
  }
}

// 鏡：左右が逆の間、画面の両端が銀に光り、自分の上に「◀D A▶」
export function drawMirrorCue(g, st, t, V) {
  const tr = st.turn;
  if (tr?.kind !== 'enemy' || st.result) return;
  const bn = V.banner;
  const bannerOn = bn && t >= bn.t0 && t < bn.t0 + bn.dur;
  let k = 0;
  for (const a of tr.arts) {
    if (!a.mirror) continue;
    const end = a.last + MIRROR_TAIL;
    if (t >= a.start - 250 && t <= end + 200) k = Math.max(k, Math.min(1, (t - a.start + 250) / 250, (end + 200 - t) / 200));
  }
  if (k <= 0) return;
  const on = mirrorAt(st, t);
  g.save();
  // 両端の銀の幕
  for (const s of [0, 1]) {
    const x0 = s ? 1280 - 60 : 0;
    const gr = g.createLinearGradient(s ? 1280 : 0, 0, x0 + (s ? 0 : 60), 0);
    gr.addColorStop(0, `rgba(230,225,255,${0.55 * k})`);
    gr.addColorStop(1, 'rgba(230,225,255,0)');
    g.fillStyle = gr;
    g.fillRect(x0, 0, 60, 720);
    // きらめき
    g.fillStyle = `rgba(255,255,255,${0.8 * k})`;
    for (let i = 0; i < 4; i++) {
      const yy = (i * 190 + t * 0.12) % 720;
      ell2(g, s ? 1262 : 18, yy, 3, 10);
    }
  }
  // 自分の上：D で左・A で右（逆）
  const y = bannerOn ? 326 : 372; // 番の帯（y 352〜416）が出ている間は、帯の上へ
  const cx = V.px;
  g.globalAlpha = k;
  glow(g, '#e6e0ff', on ? 16 : 6);
  for (const [dx, key, dir] of [[-46, 'D', -1], [46, 'A', 1]]) {
    const x = cx + dx;
    rr(g, x - 22, y - 20, 44, 40, 8);
    g.fillStyle = 'rgba(30,24,60,0.92)';
    g.fill();
    g.strokeStyle = '#e6e0ff';
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = font(20, 900);
    g.textAlign = 'center';
    g.fillText(key, x, y + 7);
    // 矢印（外向き）
    g.beginPath();
    g.moveTo(x + dir * 40, y);
    g.lineTo(x + dir * 27, y - 11);
    g.lineTo(x + dir * 27, y + 11);
    g.closePath();
    g.fill();
  }
  noGlow(g);
  g.restore();
  g.textAlign = 'left';
}
function ell2(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

// 吹雪：列の奥の半分を雪の幕でおおう（k＝濃さ）
function drawBlizzard(g, t, k) {
  const zb = BLIZZARD_Z;
  const yb = proj(0, zb).y;
  g.save();
  const gr = g.createLinearGradient(0, HZ - 40, 0, yb + 30);
  gr.addColorStop(0, `rgba(235,245,255,${0.0 * k})`);
  gr.addColorStop(0.15, `rgba(235,245,255,${0.9 * k})`);
  gr.addColorStop(0.8, `rgba(220,236,255,${0.85 * k})`);
  gr.addColorStop(1, 'rgba(220,236,255,0)');
  g.fillStyle = gr;
  const a = proj(-1.7, 1.02);
  const b = proj(1.7, 1.02);
  const c = proj(1.7, zb - 0.06);
  const d = proj(-1.7, zb - 0.06);
  g.beginPath();
  g.moveTo(a.x, a.y - 40);
  g.lineTo(b.x, b.y - 40);
  g.lineTo(c.x, c.y + 30);
  g.lineTo(d.x, d.y + 30);
  g.closePath();
  g.fill();
  // 舞う雪
  g.fillStyle = `rgba(255,255,255,${0.9 * k})`;
  for (let i = 0; i < 70; i++) {
    const x = (i * 157 + t * (0.12 + (i % 5) * 0.03)) % 1280;
    const y = HZ - 60 + ((i * 89 + t * (0.05 + (i % 3) * 0.02)) % (yb - HZ + 120));
    g.beginPath();
    g.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function drawHitShape(g, kind, lanes, z, t, tracking) {
  const col = KUI[kind].color;
  glow(g, col, 18);
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  switch (kind) {
    case 'thrust':
      // 夢の水晶の針：光の粒を引いて飛ぶ
      for (const l of lanes) {
        const p = proj(l - 1, z);
        const s = p.s;
        const y = p.y - 40 * s;
        g.save();
        g.globalAlpha *= 0.55;
        for (let i = 1; i <= 4; i++) {
          const q = proj(l - 1, Math.min(1, z + i * 0.025));
          g.beginPath();
          g.arc(q.x, q.y - 40 * q.s, (6 - i) * q.s, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
        const halo = g.createRadialGradient(p.x, y, 0, p.x, y, 36 * s);
        halo.addColorStop(0, 'rgba(111,227,255,0.45)');
        halo.addColorStop(1, 'rgba(111,227,255,0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(p.x, y, 36 * s, 0, Math.PI * 2);
        g.fill();
        const cg = g.createLinearGradient(p.x - 13 * s, 0, p.x + 13 * s, 0);
        cg.addColorStop(0, col);
        cg.addColorStop(0.5, '#e8fbff');
        cg.addColorStop(1, '#3fb6e0');
        g.fillStyle = cg;
        g.beginPath();
        g.moveTo(p.x, y - 28 * s);
        g.lineTo(p.x + 13 * s, y);
        g.lineTo(p.x, y + 28 * s);
        g.lineTo(p.x - 13 * s, y);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = 1.5 * s;
        g.beginPath();
        g.moveTo(p.x, y - 24 * s);
        g.lineTo(p.x, y + 24 * s);
        g.moveTo(p.x - 10 * s, y);
        g.lineTo(p.x + 10 * s, y);
        g.stroke();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(p.x, y, 4.5 * s, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = col;
      }
      break;
    case 'sweep': {
      // 三日月の刃：まん中が太い弧に白い芯
      const lo = Math.min(...lanes) - 1;
      const hi = Math.max(...lanes) - 1;
      const a = proj(lo - 0.42, z);
      const b = proj(hi + 0.42, z);
      const m = proj((lo + hi) / 2, z);
      const s = m.s;
      const ay = a.y - 22 * a.s;
      const by = b.y - 22 * b.s;
      const fg = g.createLinearGradient(0, m.y - 20 * s, 0, m.y + 20 * s);
      fg.addColorStop(0, '#ffd2a0');
      fg.addColorStop(1, col);
      g.fillStyle = fg;
      g.beginPath();
      g.moveTo(a.x, ay);
      g.quadraticCurveTo(m.x, m.y + 18 * s, b.x, by);
      g.quadraticCurveTo(m.x, m.y - 8 * s, a.x, ay);
      g.closePath();
      g.fill();
      g.strokeStyle = '#fff4e0';
      g.lineWidth = 3 * s;
      g.beginPath();
      g.moveTo(a.x + 6 * s, ay + 1 * s);
      g.quadraticCurveTo(m.x, m.y + 7 * s, b.x - 6 * s, by + 1 * s);
      g.stroke();
      // 端の星
      g.fillStyle = '#fff4e0';
      for (const [x, y] of [[a.x, ay], [b.x, by]]) {
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4 + t / 120;
          const r = (i % 2 ? 2.5 : 7) * s;
          g.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
        }
        g.closePath();
        g.fill();
      }
      break;
    }
    case 'wave': {
      // 光の波：うねる線の下に光の帯、波の頭に泡の星
      const a = proj(-1.45, z);
      const b = proj(1.45, z);
      const s = a.s;
      const yAt = (k) => a.y - (14 + 9 * Math.sin(k * Math.PI * 5 + t / 60)) * s;
      const fg = g.createLinearGradient(0, a.y - 30 * s, 0, a.y);
      fg.addColorStop(0, 'rgba(255,216,77,0.55)');
      fg.addColorStop(1, 'rgba(255,216,77,0.05)');
      g.fillStyle = fg;
      g.beginPath();
      for (let i = 0; i <= 30; i++) g.lineTo(a.x + (b.x - a.x) * (i / 30), yAt(i / 30));
      g.lineTo(b.x, b.y);
      g.lineTo(a.x, a.y);
      g.closePath();
      g.fill();
      g.lineWidth = 8 * s;
      g.beginPath();
      for (let i = 0; i <= 30; i++) g.lineTo(a.x + (b.x - a.x) * (i / 30), yAt(i / 30));
      g.stroke();
      noGlow(g);
      g.strokeStyle = '#fff8d8';
      g.lineWidth = 2.5 * s;
      g.stroke();
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        const kk = ((i * 0.2 + 0.1 - (t / 60) / (Math.PI * 10)) % 1 + 1) % 1;
        const x = a.x + (b.x - a.x) * kk;
        g.beginPath();
        g.arc(x, yAt(kk) - 6 * s, 2.5 * s, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'slam': {
      // 落ちてくる赤い光の壁：上はやわらかく、下の線にひび、中を光の粒が落ちる
      const a = proj(-1.5, z);
      const b = proj(1.5, z);
      const s = a.s;
      const hgt = 84 * s;
      const grd = g.createLinearGradient(0, a.y - hgt, 0, a.y);
      grd.addColorStop(0, 'rgba(255,77,94,0)');
      grd.addColorStop(0.6, 'rgba(255,77,94,0.4)');
      grd.addColorStop(1, 'rgba(255,77,94,0.8)');
      g.fillStyle = grd;
      g.fillRect(a.x, a.y - hgt, b.x - a.x, hgt);
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const q = ((t / 500 + i * 0.37) % 1 + 1) % 1;
        const x = a.x + ((i * 0.618) % 1) * (b.x - a.x);
        g.fillStyle = `rgba(255,190,190,${0.6 * (1 - q)})`;
        g.fillRect(x, a.y - hgt + q * hgt, 2 * s, 8 * s);
      }
      g.restore();
      g.lineWidth = 5 * s;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
      noGlow(g);
      g.strokeStyle = '#ffd6da';
      g.lineWidth = 1.6 * s;
      for (let i = 1; i < 6; i++) {
        const x = a.x + ((b.x - a.x) * i) / 6;
        g.beginPath();
        g.moveTo(x, a.y);
        g.lineTo(x - 5 * s, a.y - 9 * s);
        g.lineTo(x + 2 * s, a.y - 15 * s);
        g.stroke();
      }
      howIcon(g, 'guard', 640, a.y - hgt * 0.55, 14 * s, '#fff');
      break;
    }
    case 'lowgrab':
      // 足もとの影の水たまりから、指がのびる
      for (const l of [0, 1, 2]) {
        const p = proj(l - 1, z);
        const s = p.s;
        g.save();
        g.translate(p.x, p.y - 4 * s);
        const pg = g.createRadialGradient(0, 0, 4 * s, 0, 0, 36 * s);
        pg.addColorStop(0, '#2a0f2a');
        pg.addColorStop(0.7, '#6a2a62');
        pg.addColorStop(1, col);
        g.fillStyle = pg;
        g.beginPath();
        g.ellipse(0, 0, 34 * s, 10 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 5.5 * s;
        g.strokeStyle = '#3a1438';
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < 4; i++) {
            const x = (-21 + i * 14) * s;
            const w = Math.sin(t / 45 + i) * 3 * s;
            g.beginPath();
            g.moveTo(x, -2 * s);
            g.quadraticCurveTo(x - 4 * s, -14 * s, x + 4 * s + w, -22 * s);
            g.stroke();
          }
          g.strokeStyle = col;
          g.lineWidth = 2 * s;
        }
        g.restore();
      }
      break;
    case 'grab':
      // 影の手：濃い手のひらに光る縁、指が曲がって追ってくる
      for (const l of lanes) {
        const p = proj(l - 1, z);
        const s = p.s;
        g.save();
        g.translate(p.x, p.y - 22 * s);
        if (tracking) g.setLineDash([4, 4]);
        const cl = Math.sin(t / 50) * 0.15;
        g.fillStyle = '#3a1a5a';
        g.strokeStyle = col;
        g.lineWidth = 2.5 * s;
        g.beginPath();
        g.ellipse(0, 6 * s, 16 * s, 14 * s, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.setLineDash([]);
        for (let pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? col : '#3a1a5a';
          g.lineWidth = (pass ? 2 : 7) * s;
          for (let i = 0; i < 4; i++) {
            const x = (-12 + i * 8) * s;
            const len = (i === 1 || i === 2 ? 26 : 21) * s;
            g.beginPath();
            g.moveTo(x, -2 * s);
            g.quadraticCurveTo(x * 1.25, -len * 0.7, x * 1.1 + (cl + 0.1) * 14 * s, -len);
            g.stroke();
          }
          g.beginPath();
          g.moveTo(14 * s, 8 * s);
          g.quadraticCurveTo(26 * s, 2 * s, 24 * s, -8 * s);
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

// 自分の絵は裏の画面に描いてから写す（被弾の赤などを体の形だけにかぶせ、動いたときの残像にも使う）
let PC = null;
const PCW = 460;
const PCH = 400;
const POX = 230;
const POY = 350;
export function drawPlayer(g, st, t, V, guarding) {
  const p = st.player;
  const lift = jumpLift(st, t);
  const x = V.px;
  const y = FY + 2;
  // 技：新しい技は、前の形から溜める。刃は続けて振ると左右へ往復
  const cur = st.turn?.kind === 'player' ? st.turn.cur : null;
  let tech = null;
  if (cur && !cur.finale) {
    const side = p.weapons[0] === cur.weapon ? 0 : 1;
    if (V.techTok !== cur.tok) {
      V.par = cur.chain > 0 && V.techW === cur.weapon ? ((V.par || 0) + (V.techHits || 1)) % 2 : 0;
      V.techFrom = V.armPrev ? { ...V.armPrev[side] } : null;
      V.techTok = cur.tok;
      V.techW = cur.weapon;
      V.techHits = cur.node.hitAt.length;
    }
    tech = { w: cur.weapon, hitAt: cur.node.hitAt, dur: cur.node.dur, el: t - cur.s, par: V.par || 0, from: V.techFrom, heal: !!cur.node.heal };
  } else if (V.cut && t - V.cut.t >= 0 && t - V.cut.t < 520) {
    tech = { w: V.cut.w, hitAt: [130], dur: 520, el: t - V.cut.t, par: 0, from: null, heal: !!V.cut.heal, cut: true };
  }
  const since = (k) => (V[k] != null && t >= V[k] ? t - V[k] : null);
  const P = poseOf({
    t,
    weapons: p.weapons,
    on: V.lastW,
    lift,
    guard: guarding && !tech,
    parry: since('parryT'),
    brace: since('braceT'),
    hit: since('playerFlash'),
    dx: (V.ptx ?? x) - x,
    tech,
    finale: cur?.finale ? t - cur.s : null,
    result: st.result,
    resEl: st.result ? t - (V.resT ?? t) : 0,
  });
  V.armPrev = P.arms;
  const hop = P.hop || 0;
  // 影
  g.fillStyle = `rgba(0,0,0,${0.4 - (lift + hop) / 400})`;
  g.beginPath();
  g.ellipse(x, y + 4, 36 * (1 - (lift + hop) / 250), 10, 0, 0, Math.PI * 2);
  g.fill();
  if (!PC) {
    PC = document.createElement('canvas');
    PC.width = PCW;
    PC.height = PCH;
  }
  const c = PC.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, PCW, PCH);
  c.translate(POX, POY);
  drawDrifter(c, P);
  c.setTransform(1, 0, 0, 1, 0, 0);
  tintLayer(c, P, PCW, PCH);
  const hitK = 1 - (t - V.playerFlash) / 220;
  const jx = hitK > 0 ? Math.sin(t / 12) * 6 * hitK : 0;
  const top = y - lift - hop - POY;
  // 横へ動いたときの残像
  const dx = (V.ptx ?? x) - x;
  if (Math.abs(dx) > 8) {
    g.save();
    for (const [f, al] of [[0.7, 0.12], [0.35, 0.26]]) {
      g.globalAlpha = al;
      g.drawImage(PC, x - dx * f - POX, top);
    }
    g.restore();
  }
  g.drawImage(PC, x + jx - POX, top);
  // 防ぐ：前に張る光の壁
  if (guarding) {
    g.save();
    g.translate(x, y - lift);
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
    g.restore();
  }
}

// リンクの輪：技が当たる敵の上で縮み、内側の輪に重なる瞬間がつなぎ目（目を敵の1か所に置けるように）
// 内側の輪には、派生になるキーの文字を出す
export function drawLinkRing(g, st, t, V) {
  const tr = st.turn;
  if (tr?.kind !== 'player' || !tr.cur || tr.cur.finale) return;
  const c = tr.cur;
  const N = c.node;
  if (N.link == null || c.linked || c.failed || c.chain >= WEAPONS[c.weapon].maxChain + (st.tune.chainAdd || 0)) return;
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
  const keys = Object.keys(branchOf(c.weapon, c.nodeId, st.player.tiers?.[c.weapon])).map((b) => ['J', 'K', 'L', 'U', 'I', 'O'][st.player.weapons.indexOf(c.weapon) * 3 + Number(b)]);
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
  const at = (s, k) => [s.x + (ex - s.x) * k, s.y + (ey - s.y) * k - Math.sin(Math.PI * k) * 60];
  for (const s of V.shots) {
    if (t < s.t0 || t > s.t1) continue;
    const k = Math.min(1, (t - s.t0) / (s.t1 - s.t0));
    const [x, y] = at(s, k);
    const [px, py] = at(s, Math.max(0, k - 0.04));
    const ang = Math.atan2(y - py, x - px);
    const sc = 1 - k * 0.55; // 奥へ小さく
    g.save();
    // 光の粒の通り道
    g.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 5; i++) {
      const [qx, qy] = at(s, Math.max(0, k - i * 0.035));
      g.fillStyle = `rgba(210,255,200,${0.5 * (1 - i / 6)})`;
      g.beginPath();
      g.arc(qx, qy, (3.5 - i * 0.5) * sc + 0.5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.translate(x, y);
    g.rotate(ang);
    g.scale(sc, sc);
    glow(g, s.color, 12);
    g.strokeStyle = '#e8dcc0';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-34, 0);
    g.lineTo(4, 0);
    g.stroke();
    g.fillStyle = s.color;
    g.beginPath();
    g.moveTo(14, 0);
    g.lineTo(2, -6);
    g.lineTo(4, 0);
    g.lineTo(2, 6);
    g.closePath();
    g.fill();
    g.fillStyle = '#f2a6d0';
    for (const sy of [-1, 1]) {
      g.beginPath();
      g.moveTo(-26, 0);
      g.lineTo(-36, sy * 7);
      g.lineTo(-30, 0);
      g.closePath();
      g.fill();
    }
    noGlow(g);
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
  g.fillStyle = 'rgba(10,6,26,0.88)';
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
  for (const m0 of [20, 30, 40]) {
    const m = Math.round(m0 * (st.tune?.cutTpMul ?? 1)); // カットインの TP（割引の後）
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
  g.fillStyle = 'rgba(10,6,26,0.88)';
  rr(g, x0, y0, 330, 206, 12);
  g.fill();
  g.strokeStyle = 'rgba(190,170,255,0.3)';
  g.lineWidth = 2;
  g.stroke();
  const mine = tr?.kind === 'player' && !st.result;
  const gapArt = tr?.kind === 'enemy' && !st.result ? tr.arts.find((a) => a.gapFrom != null && t >= a.gapFrom && t <= a.gapTo && !a.cut) : null;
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
  } else if (!st.result) {
    g.fillStyle = '#ff9fb0';
    g.fillText(tr?.kind === 'stagger' ? 'ブレイク！' : '敵の番', x0 + 16, y0 + 28);
  }
  const cur = mine ? tr.cur : null;
  const canLink = cur && !cur.finale && cur.node.link != null && !cur.linked && !cur.failed && cur.chain < WEAPONS[cur.weapon].maxChain + (st.tune.chainAdd || 0);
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
    } else if (w === 'wand') {
      g.moveTo(-10, 16);
      g.lineTo(6, -8);
      g.stroke();
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 ? 4 : 9;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        g.lineTo(8 + Math.cos(ang) * rad, -12 + Math.sin(ang) * rad);
      }
      g.closePath();
      g.fillStyle = Wd.color;
      g.fill();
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
    const rm = rangeMul(Wd.range, st.enemy.distance);
    g.font = font(11, 800);
    g.textAlign = 'center';
    g.fillStyle = rm >= 1 ? '#ffd166' : rm >= 0.8 ? '#dfe6ff' : '#8f84c0';
    g.fillText(rm >= 1 ? '得意' : `×${rm}`, x0 + 22, y + 57);
    g.textAlign = 'left';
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
          const bk = sw ? null : branchOf(cur.weapon, cur.nodeId, st.player.tiers?.[cur.weapon])[k];
          const nid = bk || Wd.base[k];
          name = Wd.techs[nid].name;
          gid = nid;
          hot = !!bk;
          sub = sw ? 'スイッチ' : hot ? '派生' : '';
          usable = true;
        } else {
          name = Wd.techs[Wd.base[k]].name;
          usable = !cur && tr.actions > 0 && t >= tr.busyUntil && !tr.ending;
        }
      } else {
        const C = Wd.cut[k];
        name = C.name;
        const need = Math.round(C.tp * (st.tune?.cutTpMul ?? 1));
        sub = `TP ${need}`;
        usable = !!gapArt && p.tp >= need;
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
    if (t < p.t0) continue;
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
  rr(g, 16, 150, 236, 276, 12);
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
  if (tr?.kind !== 'enemy' || st.result) return;
  const a = tr.arts.find((x) => x.gapFrom != null && t >= x.gapFrom && t <= x.gapTo && !x.cut);
  if (!a) return;
  const k = (t - a.gapFrom) / (a.gapTo - a.gapFrom);
  const can = st.player.tp >= Math.min(...WEAPONS[st.player.weapons[0]].cut.map((c) => Math.round(c.tp * (st.tune?.cutTpMul ?? 1))));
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
  drawBackground(g, t, st.tune.travel[st.enemy.distance], st.enemy.def.region || 1);
  drawFx(g, t, V, 'dim');
  if (!st.result) drawAttacks(g, st, t, 'floor');
  drawEnemy(g, st, t, V);
  drawFx(g, t, V, 'enemy');
  drawShots(g, t, V);
  drawFx(g, t, V, 'back');
  drawPlayer(g, st, t, V, opts.guarding);
  if (!st.result) drawAttacks(g, st, t, 'shapes');
  drawFx(g, t, V, 'front');
  drawLinkRing(g, st, t, V);
  drawGapCue(g, st, t, V);
  drawMirrorCue(g, st, t, V);
  g.restore();
  drawVignette(g);
  drawFx(g, t, V, 'over');
  drawOmen(g, st, t);
  drawEnemyBars(g, st);
  drawLeftHud(g, st, t);
  drawRightHud(g, st, t);
  if (opts.training) drawTraining(g, st, t, V);
  drawPops(g, t, V);
}
