// 演出（光と粒）。A「絵本の夜」の質：星・三日月・やわらかい光。見た目だけで、戦いの計算には触らない。
// V.fx に { k, t0, dur, x, y, ... } を積み、層ごとに描く：
//   dim（背景の後）・enemy（敵の後）・back（自分の前）・front（自分と弾の後）・over（いちばん上、HUD の前）
import { WEAPONS } from '../data/weapons.js';

const PI = Math.PI;
export const EX = 640;
export const EY = 228; // 敵の体の真ん中のあたり
const FY = 612;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const eo = (k) => 1 - (1 - k) ** 3;
function rnd(seed, i) {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1)})`;
}
function star(g, x, y, r, rot = 0, pts = 5, inner = 0.45) {
  g.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = -PI / 2 + rot + (i * PI) / pts;
    const r2 = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
  }
  g.closePath();
  g.fill();
}
// 4本の光の筋（きらり）
function flare(g, x, y, r, color, a, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalCompositeOperation = 'lighter';
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.36);
  rg.addColorStop(0, rgba('#ffffff', a));
  rg.addColorStop(1, rgba(color, 0));
  g.fillStyle = rg;
  g.beginPath();
  g.arc(0, 0, r * 0.36, 0, PI * 2);
  g.fill();
  g.fillStyle = rgba('#ffffff', a);
  for (const [w, h] of [[r * 0.07, r], [r, r * 0.07]]) {
    g.beginPath();
    g.moveTo(-w, 0);
    g.quadraticCurveTo(0, -h * 0.05, 0, -h);
    g.quadraticCurveTo(0, -h * 0.05, w, 0);
    g.quadraticCurveTo(0, h * 0.05, 0, h);
    g.quadraticCurveTo(0, h * 0.05, -w, 0);
    g.fill();
  }
  g.restore();
}
// 細い三日月の斬れ跡
function crescentSlash(g, x, y, r, ang, k, color, width = 10) {
  const a0 = -1.0;
  const a1 = -1.0 + 2.0 * eo(Math.min(1, k * 2.2));
  const fade = 1 - clamp((k - 0.35) / 0.65, 0, 1);
  if (fade <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = rgba(color, 0.75 * fade);
  g.beginPath();
  g.arc(0, 0, r, a0, a1);
  g.arc(r * 0.18, 0, r * 0.86, a1, a0, true);
  g.closePath();
  g.fill();
  g.strokeStyle = rgba('#ffffff', 0.95 * fade);
  g.lineWidth = Math.max(1, width * 0.3 * fade);
  g.beginPath();
  g.arc(0, 0, r * 0.97, a0 + 0.1, a1);
  g.stroke();
  g.restore();
}
// 飛び散る星の粒
function sparks(g, f, p, n, speed, color, size = 5, grav = 0, x = f.x, y = f.y, spread = PI * 2, dir = 0) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = dir + (rnd(f.seed, i) - 0.5) * spread;
    const sp = speed * (0.5 + rnd(f.seed, i + 40));
    const d = sp * eo(p);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d + grav * p * p;
    const al = 1 - p;
    g.fillStyle = rgba(i % 3 ? color : '#ffffff', al);
    star(g, px, py, size * (1 - p * 0.6) * (0.6 + rnd(f.seed, i + 80) * 0.6), p * 3 + i, 4, 0.4);
  }
  g.restore();
}
function ring(g, x, y, r, w, color, a, sy = 1) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = rgba(color, a);
  g.lineWidth = w;
  g.beginPath();
  g.ellipse(x, y, r, r * sy, 0, 0, PI * 2);
  g.stroke();
  g.restore();
}

// ── 種類ごと ──
const KINDS = {
  // 技の当たり（武器ごとの形）。w＝null はフィナーレ、'counter' はパリィのカウンター
  impact: {
    dur: (f) => (f.w == null ? 900 : f.w === 'axe' ? 520 : 420),
    layer: { enemy: 1, over: 1 },
    draw(g, f, p, layer) {
      const big = f.big ? 1.3 : 1;
      const col = f.w && WEAPONS[f.w] ? WEAPONS[f.w].color : f.w === 'counter' ? '#7fe8ff' : '#ffd166';
      if (layer === 'over') {
        // フィナーレの一撃だけ、画面を白く
        if (f.w == null && p < 0.3) {
          g.save();
          g.fillStyle = `rgba(255,250,230,${0.45 * (1 - p / 0.3)})`;
          g.fillRect(0, 0, 1280, 720);
          g.restore();
        }
        return;
      }
      const { x, y } = f;
      if (f.w === 'blade') {
        crescentSlash(g, x, y, 70 * big, f.ang ?? -0.5, p, col, 12);
        crescentSlash(g, x, y, 56 * big, (f.ang ?? -0.5) + 2.2, clamp(p - 0.08, 0, 1), '#ffffff', 8);
        if (p < 0.4) flare(g, x, y, 60 * big * (1 - p), col, 0.9 * (1 - p / 0.4), 0.3);
        sparks(g, f, p, 8, 70 * big, col, 5);
      } else if (f.w === 'bow') {
        if (p < 0.5) flare(g, x, y, 54 * big * (1 - p * 0.5), col, 1 - p / 0.5, PI / 4);
        ring(g, x, y, 12 + 50 * eo(p), 3 * (1 - p), col, 0.9 * (1 - p));
        sparks(g, f, p, 6, 50 * big, col, 4);
      } else if (f.w === 'lance') {
        // 奥へ突き抜ける光の筋
        g.save();
        g.globalCompositeOperation = 'lighter';
        const len = 130 * big * eo(Math.min(1, p * 2.5));
        const fade = 1 - clamp((p - 0.3) / 0.7, 0, 1);
        const lg = g.createLinearGradient(x, y + 50, x, y - len);
        lg.addColorStop(0, rgba('#ffffff', 0));
        lg.addColorStop(0.6, rgba(col, 0.8 * fade));
        lg.addColorStop(1, rgba('#ffffff', fade));
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(x - 9 * fade, y + 50);
        g.lineTo(x, y - len);
        g.lineTo(x + 9 * fade, y + 50);
        g.fill();
        g.restore();
        if (p < 0.45) flare(g, x, y, 62 * big, col, 1 - p / 0.45, 0);
        ring(g, x, y, 20 + 40 * eo(p), 3, col, 0.7 * (1 - p), 0.5);
        sparks(g, f, p, 7, 60 * big, col, 4, 0, x, y, PI, -PI / 2);
      } else if (f.w === 'axe') {
        // 重い一撃：足元に広がる輪と、飛び上がるかけら
        const fy = y + 60;
        ring(g, x, fy, 30 + 120 * eo(p), 8 * (1 - p), col, 0.9 * (1 - p), 0.28);
        ring(g, x, fy, 20 + 70 * eo(p), 4 * (1 - p), '#ffffff', 0.8 * (1 - p), 0.28);
        if (p < 0.35) flare(g, x, y + 10, 90 * big, col, 1 - p / 0.35, 0);
        g.save();
        for (let i = 0; i < 9; i++) {
          const a = -PI / 2 + (rnd(f.seed, i) - 0.5) * 2.2;
          const sp = 90 * (0.5 + rnd(f.seed, i + 9));
          const px = x + Math.cos(a) * sp * p;
          const py = fy + Math.sin(a) * sp * p + 260 * p * p;
          g.fillStyle = rgba(i % 2 ? '#b98a5e' : col, 1 - p);
          g.save();
          g.translate(px, py);
          g.rotate(p * 8 + i);
          g.fillRect(-4, -3, 8, 6);
          g.restore();
        }
        g.restore();
      } else if (f.w === 'wand') {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = rgba(col, 0.85 * (1 - p));
        star(g, x, y, (24 + 50 * eo(p)) * big, p * 1.5);
        g.fillStyle = rgba('#ffffff', 0.9 * (1 - p));
        star(g, x, y, (10 + 20 * eo(p)) * big, p * 1.5);
        g.restore();
        sparks(g, f, p, 10, 90 * big, col, 6);
      } else {
        // カウンター・フィナーレ：大きな星と輪
        const R = f.w == null ? 1.8 : 1.2 * big;
        if (p < 0.5) flare(g, x, y, 110 * R * (1 - p * 0.6), col, 1 - p / 0.5, p);
        ring(g, x, y, 30 + 140 * R * eo(p), 6 * (1 - p), col, 0.9 * (1 - p));
        ring(g, x, y, 20 + 90 * R * eo(p), 3 * (1 - p), '#ffffff', 0.9 * (1 - p));
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = rgba(col, 0.7 * (1 - p));
        star(g, x, y, 40 * R * (0.6 + eo(p)), p * 2);
        g.restore();
        sparks(g, f, p, f.w == null ? 22 : 12, 150 * R, col, 7, 80);
      }
    },
  },
  // リンク：内側の輪が金に弾ける（スイッチは白い光）
  link: {
    dur: () => 420,
    layer: { front: 1 },
    draw(g, f, p) {
      const col = f.sw ? '#cfe8ff' : '#ffe9a8';
      ring(g, f.x, f.y, 46 + 50 * eo(p), 6 * (1 - p), col, 1 - p);
      ring(g, f.x, f.y, 46 + 22 * eo(p), 2.5, '#ffffff', 0.9 * (1 - p));
      sparks(g, f, p, 8, 70, col, 5);
    },
  },
  // ジャスト：足元に金の輪、星が立ちのぼる
  just: {
    dur: () => 620,
    layer: { back: 1, front: 1 },
    draw(g, f, p, layer) {
      if (layer === 'back') {
        ring(g, f.x, FY + 2, 30 + 90 * eo(p), 5 * (1 - p), '#ffe27a', 0.9 * (1 - p), 0.26);
        ring(g, f.x, FY + 2, 20 + 50 * eo(p), 2, '#ffffff', 0.8 * (1 - p), 0.26);
        return;
      }
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const x = f.x + (rnd(f.seed, i) - 0.5) * 110;
        const y = FY - 10 - (40 + rnd(f.seed, i + 9) * 110) * eo(p);
        g.fillStyle = rgba(i % 3 ? '#ffe27a' : '#ffffff', 1 - p);
        star(g, x, y, 4 + rnd(f.seed, i + 20) * 4, p * 4 + i);
      }
      g.restore();
      if (p < 0.3) flare(g, f.x, FY - 60, 80, '#ffe27a', 0.8 * (1 - p / 0.3), 0);
    },
  },
  // パリィ：前でぶつかる水色の光、弧が左右に開き、星が上へ散る
  parry: {
    dur: () => 520,
    layer: { back: 1 }, // 次の当たりの形を隠さないよう、攻撃の形より先に描く
    draw(g, f, p) {
      const x = f.x;
      const y = f.y;
      if (p < 0.35) flare(g, x, y, 120, '#7fe8ff', 1 - p / 0.35, 0);
      crescentSlash(g, x, y + 10, 70, -PI / 2 - 0.2, p, '#7fe8ff', 12);
      crescentSlash(g, x, y + 10, 70, PI / 2 + PI + 0.2, p, '#7fe8ff', 12);
      ring(g, x, y, 20 + 70 * eo(p), 5 * (1 - p), '#bff6ff', 0.9 * (1 - p));
      sparks(g, f, p, 10, 110, '#9ff0ff', 5, 60, x, y, PI * 1.1, -PI / 2);
    },
  },
  // ガード：光の壁に小さな火花
  guard: {
    dur: () => 300,
    layer: { front: 1 },
    draw(g, f, p) {
      sparks(g, f, p, 6, 50, '#a9d8ff', 4, 30, f.x, f.y, PI, -PI / 2);
      ring(g, f.x, f.y, 30 + 20 * p, 2, '#a9d8ff', 0.6 * (1 - p));
    },
  },
  // 被弾：赤いかけらが散る
  hurt: {
    dur: () => 480,
    layer: { front: 1 },
    draw(g, f, p) {
      if (p < 0.25) flare(g, f.x, f.y, 70, '#ff6b7a', 0.8 * (1 - p / 0.25), 0.4);
      g.save();
      for (let i = 0; i < 10; i++) {
        const a = rnd(f.seed, i) * PI * 2;
        const sp = 80 * (0.4 + rnd(f.seed, i + 10));
        g.fillStyle = rgba(i % 2 ? '#ff6b7a' : '#ffd0d6', 1 - p);
        g.save();
        g.translate(f.x + Math.cos(a) * sp * eo(p), f.y + Math.sin(a) * sp * eo(p) + 120 * p * p);
        g.rotate(p * 6 + i);
        g.beginPath();
        g.moveTo(0, -6);
        g.lineTo(4, 3);
        g.lineTo(-4, 3);
        g.fill();
        g.restore();
      }
      g.restore();
    },
  },
  // ブレイク：画面が白く光り、敵のまわりからガラスのかけらが飛び、金の輪
  brk: {
    dur: () => 1000,
    layer: { enemy: 1, over: 1 },
    draw(g, f, p, layer) {
      if (layer === 'over') {
        if (p < 0.18) {
          g.fillStyle = `rgba(255,248,220,${0.45 * (1 - p / 0.18)})`;
          g.fillRect(0, 0, 1280, 720);
        }
        return;
      }
      ring(g, f.x, f.y, 40 + 200 * eo(p), 10 * (1 - p), '#ffd166', 0.9 * (1 - p));
      ring(g, f.x, f.y, 30 + 130 * eo(p), 4 * (1 - p), '#ffffff', 0.9 * (1 - p));
      g.save();
      for (let i = 0; i < 16; i++) {
        const a = rnd(f.seed, i) * PI * 2;
        const sp = 140 + 160 * rnd(f.seed, i + 16);
        const px = f.x + Math.cos(a) * sp * eo(p);
        const py = f.y + Math.sin(a) * sp * eo(p) * 0.8 + 200 * p * p;
        const s = 6 + 10 * rnd(f.seed, i + 32);
        g.save();
        g.translate(px, py);
        g.rotate(p * 7 * (rnd(f.seed, i + 48) - 0.5) + a);
        g.globalAlpha = 1 - p;
        const sg = g.createLinearGradient(-s, -s, s, s);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(1, i % 2 ? '#ffd166' : '#c9e6ff');
        g.fillStyle = sg;
        g.beginPath();
        g.moveTo(0, -s);
        g.lineTo(s * 0.7, s * 0.6);
        g.lineTo(-s * 0.5, s * 0.4);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.restore();
      if (p < 0.4) flare(g, f.x, f.y, 150, '#ffd166', 1 - p / 0.4, 0.2);
    },
  },
  // カットイン：武器の色の大きな斬れ跡が敵を横切り、名前の帯が流れる
  cut: {
    dur: () => 640,
    layer: { enemy: 1, over: 1 },
    draw(g, f, p, layer) {
      const col = WEAPONS[f.w]?.color || '#ffd166';
      if (layer === 'over') {
        // 画面の上の細い帯（敵の名前の下を流れる）
        const k = eo(Math.min(1, p * 3));
        const fade = 1 - clamp((p - 0.6) / 0.4, 0, 1);
        g.save();
        g.globalAlpha = fade;
        const y = 158;
        const x0 = 1280 - 1280 * k;
        const bg = g.createLinearGradient(x0, 0, x0 + 700, 0);
        bg.addColorStop(0, rgba(col, 0));
        bg.addColorStop(0.2, rgba(col, 0.55));
        bg.addColorStop(1, rgba(col, 0));
        g.fillStyle = bg;
        g.beginPath();
        g.moveTo(x0 + 40, y - 20);
        g.lineTo(x0 + 760, y - 20);
        g.lineTo(x0 + 720, y + 20);
        g.lineTo(x0, y + 20);
        g.fill();
        g.restore();
        return;
      }
      g.save();
      g.globalCompositeOperation = 'lighter';
      const k = eo(Math.min(1, p * 2.5));
      const fade = 1 - clamp((p - 0.35) / 0.65, 0, 1);
      g.translate(f.x, f.y);
      g.rotate(-0.55);
      const L = 230;
      const lg = g.createLinearGradient(-L, 0, L, 0);
      lg.addColorStop(0, rgba(col, 0));
      lg.addColorStop(0.5, rgba(col, 0.9 * fade));
      lg.addColorStop(1, rgba('#ffffff', fade));
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(-L, 0);
      g.quadraticCurveTo(0, -16 * fade, -L + 2 * L * k, 0);
      g.quadraticCurveTo(0, 16 * fade, -L, 0);
      g.fill();
      g.restore();
      if (p > 0.15 && p < 0.6) flare(g, f.x, f.y, 110, col, 1 - (p - 0.15) / 0.45, 0.5);
      ring(g, f.x, f.y, 30 + 110 * eo(p), 5 * (1 - p), col, 0.9 * (1 - p));
      sparks(g, f, p, 12, 120, col, 6, 40);
    },
  },
  // フィナーレ：まわりが暗くなり、自分から金の光の筋、光の粒が武器に集まる（一撃は impact の w＝null）
  finale: {
    dur: () => 1300,
    layer: { dim: 1, back: 1 },
    draw(g, f, p, layer) {
      const e = p * 1300;
      const k = e < 900 ? e / 900 : 1 - (e - 900) / 400;
      if (layer === 'dim') {
        g.fillStyle = `rgba(8,4,24,${0.45 * clamp(k, 0, 1)})`;
        g.fillRect(0, 0, 1280, 720);
        return;
      }
      const x = f.x;
      const y = FY - 90;
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2 + e / 900;
        const len = 260 + 80 * Math.sin(i * 1.7 + e / 200);
        const lg = g.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
        lg.addColorStop(0, rgba('#ffd166', 0.35 * k));
        lg.addColorStop(1, rgba('#ffd166', 0));
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a - 0.06) * len, y + Math.sin(a - 0.06) * len);
        g.lineTo(x + Math.cos(a + 0.06) * len, y + Math.sin(a + 0.06) * len);
        g.fill();
      }
      // 集まる光の粒（溜めの間）
      if (e < 900) {
        for (let i = 0; i < 16; i++) {
          const q = ((e / 600 + rnd(f.seed, i)) % 1 + 1) % 1;
          const a = rnd(f.seed, i + 16) * PI * 2;
          const r = 220 * (1 - q);
          g.fillStyle = rgba(i % 3 ? '#ffd166' : '#ffffff', q);
          star(g, x + Math.cos(a) * r, y - 40 + Math.sin(a) * r * 0.7, 3 + 3 * q, q * 4);
        }
      }
      g.restore();
    },
  },
  // 勝ち：敵が星になってほどける（敵の絵は drawEnemy で薄れる）
  win: {
    dur: () => 1400,
    layer: { enemy: 1 },
    draw(g, f, p) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const d = rnd(f.seed, i) * 0.5;
        const q = clamp((p - d) / 0.5, 0, 1);
        if (q <= 0 || q >= 1) continue;
        const x = f.x + (rnd(f.seed, i + 26) - 0.5) * 140 + Math.sin(q * 6 + i) * 10;
        const y = f.y + 50 - rnd(f.seed, i + 52) * 120 - q * 160;
        g.fillStyle = rgba(i % 3 ? '#ffe9a8' : '#ffffff', Math.sin(q * PI));
        star(g, x, y, 3 + rnd(f.seed, i + 78) * 5, q * 5 + i);
      }
      g.restore();
      if (p < 0.4) ring(g, f.x, f.y, 40 + 160 * eo(p / 0.4), 4, '#ffe9a8', 0.8 * (1 - p / 0.4));
    },
  },
  // 負け：夜がおりてくる（暗い紫が濃くなり、黒い羽のような粒が落ちる）
  lose: {
    dur: () => 6000,
    layer: { over: 1 },
    draw(g, f, p) {
      const k = clamp((p * 6000) / 1100, 0, 1);
      const vg = g.createRadialGradient(640, 360, 120, 640, 360, 760);
      vg.addColorStop(0, `rgba(10,4,30,${0.25 * k})`);
      vg.addColorStop(1, `rgba(4,0,14,${0.75 * k})`);
      g.fillStyle = vg;
      g.fillRect(0, 0, 1280, 720);
      g.save();
      for (let i = 0; i < 14; i++) {
        const q = ((p * 6000) / 3000 + rnd(f.seed, i)) % 1;
        const x = rnd(f.seed, i + 14) * 1280 + Math.sin(q * 8 + i) * 20;
        const y = -20 + q * 760;
        g.fillStyle = `rgba(40,24,80,${0.6 * k})`;
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(q * 6 + i) * 0.8);
        g.beginPath();
        g.ellipse(0, 0, 3, 9, 0, 0, PI * 2);
        g.fill();
        g.restore();
      }
      g.restore();
    },
  },
};

let SEED = 1;
export function pushFx(V, kind, t0, o = {}) {
  const K = KINDS[kind];
  if (!K) return;
  const f = { kind, t0, seed: SEED++ % 997, ...o };
  f.dur = K.dur(f);
  (V.fx ||= []).push(f);
}

export function drawFx(g, t, V, layer) {
  if (!V.fx?.length) return;
  if (layer === 'dim') V.fx = V.fx.filter((f) => t < f.t0 + f.dur);
  for (const f of V.fx) {
    const K = KINDS[f.kind];
    if (!K.layer[layer] || t < f.t0) continue;
    const p = (t - f.t0) / f.dur;
    if (p >= 1) continue;
    g.save();
    K.draw(g, f, p, layer);
    g.restore();
  }
}
