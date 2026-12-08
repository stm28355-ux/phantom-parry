// 拠点（夜と朝のさかいの宿ドーンベル）の中の絵。絵本の夜（A）：木の壁・ランタンの明かり・宿の鐘。
// drawInn は人だけの物語の場面にも使う（窓の向こうに、その地域の夢が見える）。
// drawBaseBg は拠点の画面：上の右にカウンターと3人（選んでいるメニューの人に明かり）。
import { drawScenery, REGION_LOOK } from './region-bg.js';
import { drawFace } from './people-art.js';
import { poseOf, drawDrifter } from './player-art.js';

const W = 1280;
const H = 720;
const PI = Math.PI;

function ell(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, PI * 2);
  g.fill();
}
function rnd(seed) {
  let a = seed;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}
const R0 = rnd(5);
export const SCENE_STARS = Array.from({ length: 90 }, () => ({ x: R0() * W, y: R0() * 300, s: 1 + R0() * 1.6, p: R0() * 6.28 }));

// 動かない壁は1度だけ裏の画面に
let WALL = null;
function wall() {
  if (WALL || typeof document === 'undefined') return WALL;
  WALL = document.createElement('canvas');
  WALL.width = W;
  WALL.height = H;
  const g = WALL.getContext('2d');
  const r = rnd(9);
  // 板の壁
  const wg = g.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, '#24152a');
  wg.addColorStop(0.6, '#38222f');
  wg.addColorStop(1, '#2a1822');
  g.fillStyle = wg;
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 52) {
    g.fillStyle = `rgba(255,220,190,${0.02 + r() * 0.03})`;
    g.fillRect(x + 2, 0, 48, H);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(x, 0, 2, H);
    // 木目
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const y0 = r() * H;
      g.beginPath();
      g.moveTo(x + 10 + r() * 30, y0);
      g.quadraticCurveTo(x + 26, y0 + 40, x + 12 + r() * 30, y0 + 90);
      g.stroke();
    }
  }
  // 天井の梁
  g.fillStyle = '#170c16';
  g.fillRect(0, 0, W, 26);
  g.fillStyle = 'rgba(255,200,150,0.12)';
  g.fillRect(0, 24, W, 2);
  for (const x of [120, 400, 880, 1160]) {
    g.fillStyle = '#1c1018';
    g.fillRect(x - 12, 0, 24, 40);
  }
  // 腰板
  g.fillStyle = '#22141c';
  g.fillRect(0, 470, W, H - 470);
  g.fillStyle = '#6a4630';
  g.fillRect(0, 466, W, 8);
  g.fillStyle = 'rgba(255,220,160,0.25)';
  g.fillRect(0, 466, W, 2);
  for (let x = 20; x < W; x += 160) {
    g.strokeStyle = 'rgba(255,200,150,0.08)';
    g.lineWidth = 2;
    g.strokeRect(x, 494, 130, 110);
  }
  // 床
  g.fillStyle = '#2e1c1a';
  g.fillRect(0, 640, W, 80);
  for (let x = -40; x < W + 40; x += 90) {
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.moveTo(x, 640);
    g.lineTo(x + (x - 640) * 0.15, H);
    g.stroke();
  }
  return WALL;
}

// 棚：びんと本（場面の右の壁）
function shelves(g) {
  g.fillStyle = '#4a2e20';
  for (const y of [200, 300]) g.fillRect(900, y, 290, 10);
  const cols = ['#7ab0d0', '#d07a9a', '#9ad07a', '#e0c070', '#b08ae0'];
  for (let i = 0; i < 7; i++) bottle(g, 916 + i * 38, 200, cols[i % 5]);
  const bk = ['#8a3a3a', '#3a5a8a', '#5a8a4a', '#8a6a3a', '#6a4a8a'];
  for (let i = 0; i < 12; i++) {
    g.fillStyle = bk[i % 5];
    const h = 50 + (i % 3) * 8;
    g.fillRect(912 + i * 22, 300 - h, 18, h);
    g.fillStyle = 'rgba(255,220,150,0.5)';
    g.fillRect(912 + i * 22, 300 - h + 10, 18, 2);
  }
}
function bottle(g, x, y, c, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = c;
  g.globalAlpha = 0.85;
  g.beginPath();
  g.roundRect(0, -32, 20, 32, 6);
  g.fill();
  g.fillRect(7, -40, 6, 10);
  g.globalAlpha = 1;
  g.fillStyle = '#6a4630';
  g.fillRect(6, -43, 8, 4);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(4, -26, 3, 18);
  g.restore();
}

// 宿の鐘の看板（金の鐘がゆっくり揺れる）。x, y は吊り金具、k は大きさ
function bellSign(g, t, x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = '#4a2e20';
  g.fillRect(-72, -8, 150, 8);
  g.fillRect(68, -8, 8, 40);
  g.fillStyle = 'rgba(255,220,160,0.25)';
  g.fillRect(-72, -8, 150, 2);
  g.rotate(Math.sin(t / 1400) * 0.05);
  g.strokeStyle = '#2a1a12';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 22);
  g.stroke();
  const glow = g.createRadialGradient(0, 60, 10, 0, 60, 90);
  glow.addColorStop(0, 'rgba(255,214,120,0.22)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  g.fillStyle = glow;
  g.fillRect(-90, -30, 180, 180);
  const bg = g.createLinearGradient(-40, 0, 40, 0);
  bg.addColorStop(0, '#a87a2a');
  bg.addColorStop(0.45, '#ffe08a');
  bg.addColorStop(1, '#b8862e');
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(-36, 92);
  g.quadraticCurveTo(-32, 22, 0, 22);
  g.quadraticCurveTo(32, 22, 36, 92);
  g.quadraticCurveTo(0, 100, -36, 92);
  g.fill();
  g.strokeStyle = '#8a5a1a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-33, 80);
  g.quadraticCurveTo(0, 86, 33, 80);
  g.stroke();
  g.fillStyle = '#8a5a1a';
  ell(g, 0, 98, 9, 7);
  g.fillStyle = 'rgba(255,255,255,0.4)';
  g.fillRect(-18, 40, 5, 40);
  g.restore();
}

// 窓から見る所（地域の背景の見どころ：月・灯台・時計・小屋・鏡のアーチ・日食・くらげ）
const VIEW_X = { 1: 1010, 2: 1060, 3: 200, 4: 1040, 5: 230, 6: 1000, 7: 1080, 8: 640 };

// 窓（アーチ）。region があれば、その地域の夢が見える。なければ夜空と夜明けの光
function windowView(g, t, region) {
  const x0 = 470;
  const y0 = 64;
  const w = 340;
  const h = 340;
  const path = () => {
    g.beginPath();
    g.moveTo(x0, y0 + h);
    g.lineTo(x0, y0 + w / 2);
    g.arc(x0 + w / 2, y0 + w / 2, w / 2, PI, 0);
    g.lineTo(x0 + w, y0 + h);
    g.closePath();
  };
  g.save();
  path();
  g.clip();
  if (region && REGION_LOOK[region]) {
    g.translate(x0 + w / 2, y0);
    const sc = h / 300;
    g.scale(sc, sc);
    g.translate(-(VIEW_X[region] || 640), 0);
    drawScenery(g, t, region, SCENE_STARS);
  } else {
    const sky = g.createLinearGradient(0, y0, 0, y0 + h);
    sky.addColorStop(0, '#0b0820');
    sky.addColorStop(0.65, '#2a1a52');
    sky.addColorStop(1, '#c87a8a');
    g.fillStyle = sky;
    g.fillRect(x0, y0, w, h);
    for (const s of SCENE_STARS) {
      if (s.x < x0 || s.x > x0 + w) continue;
      g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(t / 700 + s.p)})`;
      g.fillRect(s.x, y0 + s.y * 0.8, s.s, s.s);
    }
    g.fillStyle = '#f3e6c4';
    ell(g, x0 + 240, y0 + 110, 30, 30);
    g.fillStyle = '#1a1238';
    ell(g, x0 + 252, y0 + 102, 27, 27);
    g.fillStyle = '#1a1030';
    g.beginPath();
    g.moveTo(x0, y0 + h);
    g.quadraticCurveTo(x0 + 90, y0 + h - 60, x0 + 180, y0 + h - 30);
    g.quadraticCurveTo(x0 + 270, y0 + h - 70, x0 + w, y0 + h - 40);
    g.lineTo(x0 + w, y0 + h);
    g.fill();
  }
  g.restore();
  // 枠と十字の桟
  g.save();
  g.strokeStyle = '#4a2e22';
  g.lineWidth = 14;
  path();
  g.stroke();
  g.strokeStyle = '#d9b154';
  g.lineWidth = 2;
  path();
  g.stroke();
  g.strokeStyle = '#4a2e22';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(x0 + w / 2, y0);
  g.lineTo(x0 + w / 2, y0 + h);
  g.moveTo(x0, y0 + 210);
  g.lineTo(x0 + w, y0 + 210);
  g.stroke();
  // 窓の台と、花と、ろうそく
  g.fillStyle = '#5a3a26';
  g.fillRect(x0 - 24, y0 + h, w + 48, 14);
  g.fillStyle = '#8a5a3a';
  g.beginPath();
  g.roundRect(x0 + 30, y0 + h - 22, 30, 22, 4);
  g.fill();
  g.fillStyle = '#4a8a4a';
  ell(g, x0 + 45, y0 + h - 30, 12, 9);
  for (const [dx, dy, c] of [[-6, -38, '#ff9fc8'], [6, -40, '#ffd166'], [0, -46, '#c9b8ff']]) {
    g.fillStyle = c;
    ell(g, x0 + 45 + dx, y0 + h + dy, 5, 5);
  }
  g.fillStyle = '#f4ecd8';
  g.fillRect(x0 + w - 60, y0 + h - 30, 10, 30);
  const k = 0.8 + 0.2 * Math.sin(t / 90);
  const cg = g.createRadialGradient(x0 + w - 55, y0 + h - 38, 0, x0 + w - 55, y0 + h - 38, 30);
  cg.addColorStop(0, `rgba(255,220,150,${0.9 * k})`);
  cg.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = cg;
  g.fillRect(x0 + w - 90, y0 + h - 70, 70, 70);
  g.restore();
}

// ランタン（天井から下がり、揺れて明かりがゆらぐ）
function lantern(g, x, y, t, len = 60) {
  const sw = Math.sin(t / 900 + x) * 0.06;
  g.save();
  g.translate(x, 0);
  g.rotate(sw);
  g.strokeStyle = '#1a1010';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 26);
  g.lineTo(0, y - 16);
  g.stroke();
  const k = 0.85 + 0.15 * Math.sin(t / 110 + x);
  const lg = g.createRadialGradient(0, y + 10, 4, 0, y + 10, 150);
  lg.addColorStop(0, `rgba(255,200,120,${0.35 * k})`);
  lg.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = lg;
  g.fillRect(-150, y - 140, 300, 300);
  g.fillStyle = '#2a1a12';
  g.fillRect(-14, y - 16, 28, 6);
  g.fillRect(-12, y + 30, 24, 6);
  g.fillStyle = `rgba(255,214,140,${0.9 * k})`;
  g.beginPath();
  g.roundRect(-11, y - 10, 22, 40, 6);
  g.fill();
  g.strokeStyle = '#2a1a12';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, y - 10);
  g.lineTo(0, y + 30);
  g.stroke();
  g.restore();
  void len;
}

// 宿の中。opts.region：窓の向こうの地域（なければ窓なし＝拠点の画面）
export function drawInn(g, t, opts = {}) {
  const c = wall();
  if (c) g.drawImage(c, 0, 0);
  if (opts.window) windowView(g, t, opts.region);
  if (opts.window) {
    shelves(g);
    bellSign(g, t, 232, 118, 1);
  }
  lantern(g, 120, 170, t);
  lantern(g, 1160, 150, t);
  if (opts.window) {
    lantern(g, 400, 120, t);
    lantern(g, 880, 120, t);
  }
  // ほこりのきらめき
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const s = SCENE_STARS[i];
    const x = (s.x + Math.sin(t / 3000 + s.p) * 30 + W) % W;
    const y = 120 + ((s.y * 1.4 + t / 60) % 380);
    g.fillStyle = `rgba(255,220,170,${0.25 + 0.2 * Math.sin(t / 600 + s.p)})`;
    g.fillRect(x, y, 2, 2);
  }
  g.restore();
}

// 拠点：上の右のカウンターに3人。focus の人に明かり（クエストボード＝ベル、フォージ・装備＝グラント、スキル・ナイトメアログ・トレーニング＝ミミ）
const SPOTS = [
  ['bell', 710],
  ['grant', 892],
  ['mimi', 1074],
];
export const FOCUS_WHO = { board: 'bell', forge: 'grant', equip: 'grant', skills: 'mimi', log: 'mimi', gloss: 'mimi', dummy: 'mimi' };
export function drawBaseBg(g, t, focus, names, solo = false) {
  drawInn(g, t, { window: false });
  // 題の後ろは暗く（文字が読めるように）
  const dg = g.createRadialGradient(160, 50, 20, 160, 50, 360);
  dg.addColorStop(0, 'rgba(12,6,20,0.7)');
  dg.addColorStop(1, 'rgba(12,6,20,0)');
  g.fillStyle = dg;
  g.fillRect(0, 0, 560, 200);
  const x0 = solo ? 1000 : 590;
  if (!solo) bellSign(g, t, 500, 26, 0.72);
  // カウンターの後ろの棚（人の間にびん）
  g.fillStyle = '#3e261c';
  g.fillRect(x0, 66, 1280 - x0, 7);
  const cols = ['#7ab0d0', '#d07a9a', '#9ad07a', '#e0c070', '#b08ae0'];
  (solo ? [1018, 1046, 1214, 1242] : [612, 640, 778, 806, 958, 986, 1150, 1178, 1214, 1242]).forEach((x, i) => bottle(g, x, 66, cols[i % 5], 0.8));
  const who = FOCUS_WHO[focus];
  const spots = solo ? (who ? [[who, 1130]] : []) : SPOTS;
  for (const [id, x] of spots) {
    const on = who === id;
    if (on) {
      const sg = g.createRadialGradient(x, 70, 10, x, 70, 110);
      sg.addColorStop(0, 'rgba(255,220,150,0.45)');
      sg.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = sg;
      g.fillRect(x - 110, 0, 220, 140);
    }
    g.save();
    g.translate(x, 74 - (on ? 2 + Math.abs(Math.sin(t / 300)) * 3 : 0));
    g.scale(0.78, 0.78);
    if (!on && who) g.globalAlpha = 0.85;
    drawFace(g, id, t);
    g.restore();
  }
  // カウンター
  g.fillStyle = '#5a3826';
  g.fillRect(x0 - 10, 118, 1290 - x0, 30);
  const tg = g.createLinearGradient(0, 112, 0, 124);
  tg.addColorStop(0, '#9a6a44');
  tg.addColorStop(1, '#6a4228');
  g.fillStyle = tg;
  g.fillRect(x0 - 20, 112, 1300 - x0, 12);
  g.fillStyle = '#d9b154';
  g.fillRect(x0 - 20, 123, 1300 - x0, 2);
  // 選んでいる人の名前（カウンターの上）
  if (who && names?.[who]) {
    const x = spots.find((p) => p[0] === who)[1];
    g.font = '700 14px "BIZ UDPGothic","Yu Gothic UI","Hiragino Sans","Meiryo",sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(16,8,24,0.75)';
    const w = g.measureText(names[who]).width + 18;
    g.beginPath();
    g.roundRect(x - w / 2, 2, w, 22, 11);
    g.fill();
    g.fillStyle = '#ffe9a8';
    g.fillText(names[who], x, 18);
    g.textAlign = 'left';
  }
}

// タイトル：夢の森の道に立つあなた（後ろ姿で、月の方を見る）と、舞う光の粒
export function drawTitleArt(g, t) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const st = SCENE_STARS[i + 20];
    const p = ((t / 9000 + st.p / 6.28) % 1 + 1) % 1;
    const x = st.x + Math.sin(t / 1600 + i) * 20;
    const y = 720 - p * 520;
    const a = Math.sin(p * PI) * (0.35 + 0.3 * Math.sin(t / 300 + i));
    g.fillStyle = `rgba(255,226,150,${Math.max(0, a)})`;
    ell(g, x, y, 1.6 + st.s * 0.6, 1.6 + st.s * 0.6);
  }
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.35)';
  ell(g, 640, 624, 36, 9);
  g.save();
  g.translate(640, 620);
  g.scale(0.95, 0.95);
  drawDrifter(g, poseOf({ t, weapons: ['blade', 'wand'], on: 0, lift: 0, dx: 0, guard: false }));
  g.restore();
}
