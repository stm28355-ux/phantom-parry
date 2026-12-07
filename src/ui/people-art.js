// 物語の場面の絵：話す人の顔（150×150 の枠）と、場面の背景（1280×720）。絵本の夜（A）の描き方。
import { drawEnemyArt, artHeight } from './enemy-art.js';
import { drawScenery, drawSide } from './region-bg.js';
import { drawInn, SCENE_STARS } from './place-art.js';

function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  g.fill();
}
function smileEyes(g, dx, y, r, c) {
  g.strokeStyle = c;
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * dx, y + r * 0.6, r, 1.15 * Math.PI, 1.85 * Math.PI);
    g.stroke();
  }
}
function cheeks(g, dx, y, r) {
  g.fillStyle = 'rgba(255,140,170,0.45)';
  for (const s of [-1, 1]) ell(g, s * dx, y, r, r * 0.7);
}

const FACES = {
  bell(g, t) {
    // 宿のおかみ：頭の上の小さな丸いお団子（髪）に、鈴のかんざし。エプロン
    const sw = Math.sin(t / 420) * 0.12;
    // お団子（頭の後ろ上。巻いた筋）
    g.fillStyle = '#7a4a2e';
    ell(g, 0, -38, 15, 14);
    g.strokeStyle = '#5a341e';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, -38, 9, 0.2 * Math.PI, 1.6 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(1, -38, 4, 1.2 * Math.PI, 2.6 * Math.PI);
    g.stroke();
    g.strokeStyle = 'rgba(255,220,180,0.35)';
    g.beginPath();
    g.arc(-3, -43, 8, 1.1 * Math.PI, 1.45 * Math.PI);
    g.stroke();
    // かんざし（金の棒）と揺れる鈴
    g.strokeStyle = '#d9a441';
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-20, -47);
    g.lineTo(18, -31);
    g.stroke();
    g.save();
    g.translate(18, -31);
    g.rotate(sw);
    g.strokeStyle = '#c9952a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 6);
    g.stroke();
    g.fillStyle = '#ffd166';
    ell(g, 0, 11, 5.5, 5.5);
    g.fillStyle = '#c9952a';
    g.fillRect(-3, 12, 6, 1.4);
    ell(g, 0, 14.5, 1.4, 1.4);
    g.fillStyle = '#d9506a';
    g.fillRect(-1, 16, 2, 6);
    g.restore();
    // 服とエプロン
    g.fillStyle = '#f4e6c8';
    g.beginPath();
    g.moveTo(-44, 75);
    g.quadraticCurveTo(-40, 30, 0, 28);
    g.quadraticCurveTo(40, 30, 44, 75);
    g.fill();
    g.fillStyle = '#7a5a9a';
    g.fillRect(-44, 50, 88, 26);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(-22, 75);
    g.lineTo(-18, 36);
    g.lineTo(18, 36);
    g.lineTo(22, 75);
    g.fill();
    g.fillStyle = '#ffd166';
    ell(g, 0, 48, 4, 4);
    // 顔
    g.fillStyle = '#ffe2cc';
    ell(g, 0, -2, 30, 32);
    // 髪：頭をおおい、前髪は3つの房。横に垂れる髪
    g.fillStyle = '#8a5a3a';
    g.beginPath();
    g.moveTo(-31, 2);
    g.quadraticCurveTo(-34, -36, 0, -35);
    g.quadraticCurveTo(34, -36, 31, 2);
    g.quadraticCurveTo(26, -10, 20, -16);
    g.quadraticCurveTo(14, -8, 6, -18);
    g.quadraticCurveTo(-2, -8, -8, -18);
    g.quadraticCurveTo(-16, -8, -22, -15);
    g.quadraticCurveTo(-28, -8, -31, 2);
    g.closePath();
    g.fill();
    ell(g, -28, 8, 6.5, 15);
    ell(g, 28, 8, 6.5, 15);
    g.strokeStyle = 'rgba(255,220,180,0.4)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-8, -20, 18, 1.15 * Math.PI, 1.5 * Math.PI);
    g.stroke();
    smileEyes(g, 11, -2, 5, '#4a3020');
    cheeks(g, 17, 8, 5);
    g.strokeStyle = '#a0505a';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 10, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  },
  grant(g) {
    // 鍛冶師：ゴーグルと赤いバンダナ、大きなひげ
    g.fillStyle = '#5a4a6a';
    g.beginPath();
    g.moveTo(-50, 75);
    g.quadraticCurveTo(-46, 26, 0, 24);
    g.quadraticCurveTo(46, 26, 50, 75);
    g.fill();
    g.fillStyle = '#ffd2b0';
    ell(g, 0, -4, 30, 32);
    g.fillStyle = '#c0583a';
    g.beginPath();
    g.arc(0, -12, 32, Math.PI, Math.PI * 2);
    g.fill();
    g.fillRect(-32, -14, 64, 8);
    // ゴーグル
    g.fillStyle = '#3a3a4a';
    g.fillRect(-30, -24, 60, 6);
    for (const s of [-1, 1]) {
      g.fillStyle = '#d9a441';
      ell(g, s * 13, -22, 10, 9);
      g.fillStyle = '#9fe0ff';
      ell(g, s * 13, -22, 7, 6);
    }
    // ひげ
    g.fillStyle = '#a0603a';
    g.beginPath();
    g.moveTo(-28, 4);
    g.quadraticCurveTo(-30, 44, 0, 50);
    g.quadraticCurveTo(30, 44, 28, 4);
    g.quadraticCurveTo(0, 18, -28, 4);
    g.fill();
    g.fillStyle = '#ffd2b0';
    ell(g, 0, 12, 7, 4);
    smileEyes(g, 11, -4, 4.5, '#3a2a20');
    g.fillStyle = '#e08a6a';
    ell(g, 0, 4, 5, 4);
  },
  mimi(g, t) {
    // 記録係のふくろう：丸い眼鏡と羽ペン
    const by = Math.sin(t / 700) * 2;
    g.fillStyle = '#8a78c8';
    ell(g, 0, 30 + by, 44, 44);
    g.fillStyle = '#d9ceff';
    ell(g, 0, 40 + by, 28, 30);
    g.fillStyle = '#a896e0';
    ell(g, 0, -8 + by, 40, 34);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 18, -34 + by);
      g.lineTo(s * 30, -50 + by);
      g.lineTo(s * 32, -28 + by);
      g.fill();
    }
    // 眼鏡
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffffff';
      ell(g, s * 15, -6 + by, 13, 13);
      g.strokeStyle = '#d9a441';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(s * 15, -6 + by, 14, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-2, -6 + by);
    g.lineTo(2, -6 + by);
    g.stroke();
    smileEyes(g, 15, -8 + by, 5, '#3a2a5a');
    g.fillStyle = '#ffb347';
    g.beginPath();
    g.moveTo(-5, 6 + by);
    g.lineTo(5, 6 + by);
    g.lineTo(0, 14 + by);
    g.fill();
    // 羽ペン
    g.save();
    g.translate(36, 46 + by);
    g.rotate(-0.6);
    g.fillStyle = '#ffffff';
    ell(g, 0, -18, 6, 20);
    g.strokeStyle = '#7a6aa0';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -36);
    g.lineTo(0, 6);
    g.stroke();
    g.restore();
  },
  drifter(g, t) {
    // あなた：青い頭巾（先に星の鈴）と金のマフラー。顔は影、目だけ光る（戦いの後ろ姿と同じ）
    const sw = Math.sin(t / 380) * 3;
    // 頭巾の先（右へ垂れる）と星の鈴
    g.fillStyle = '#3a6f9c';
    g.beginPath();
    g.moveTo(-14, -50);
    g.quadraticCurveTo(10, -84, 46 + sw, -64);
    g.quadraticCurveTo(26, -60, 18, -44);
    g.closePath();
    g.fill();
    g.save();
    g.shadowColor = '#ffe9a8';
    g.shadowBlur = 8;
    g.fillStyle = '#ffe27a';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + sw * 0.05;
      const r = i % 2 ? 2.6 : 6;
      g.lineTo(48 + sw + Math.cos(a) * r, -54 + Math.sin(a) * r);
    }
    g.fill();
    g.restore();
    // 肩のマント
    const cg = g.createLinearGradient(0, -60, 0, 75);
    cg.addColorStop(0, '#4479a8');
    cg.addColorStop(1, '#1c3656');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(-52, 75);
    g.quadraticCurveTo(-50, -60, 0, -58);
    g.quadraticCurveTo(50, -60, 52, 75);
    g.fill();
    g.strokeStyle = 'rgba(170,215,255,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-40, 60);
    g.quadraticCurveTo(-44, -40, -6, -54);
    g.stroke();
    // 顔の影と縁の金
    g.fillStyle = '#16203e';
    ell(g, 0, 0, 28, 32);
    g.strokeStyle = '#d9b154';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(0, 0, 30, 34, 0, 0, Math.PI * 2);
    g.stroke();
    // マフラー（縞）
    g.fillStyle = '#e8c25a';
    g.beginPath();
    g.moveTo(-38, 34);
    g.quadraticCurveTo(0, 50, 38, 34);
    g.lineTo(36, 48);
    g.quadraticCurveTo(0, 64, -36, 48);
    g.fill();
    g.strokeStyle = '#c4923a';
    g.lineWidth = 2;
    for (const x of [-20, -4, 12, 28]) {
      g.beginPath();
      g.moveTo(x, 40 + Math.abs(x) * 0.05);
      g.lineTo(x + 4, 52);
      g.stroke();
    }
    g.fillStyle = '#e8c25a';
    g.beginPath();
    g.moveTo(16, 50);
    g.quadraticCurveTo(30, 62, 26 + sw * 0.6, 76);
    g.lineTo(16, 76);
    g.quadraticCurveTo(20, 62, 10, 54);
    g.fill();
    // 光る目
    const k = 0.7 + 0.3 * Math.sin(t / 500);
    g.shadowColor = '#9fe0ff';
    g.shadowBlur = 10;
    g.fillStyle = `rgba(200,240,255,${k})`;
    for (const s of [-1, 1]) ell(g, s * 10, -2, 4, 2.5);
    g.shadowBlur = 0;
  },
};

// 顔だけ（原点が顔の真ん中あたり。拠点のカウンターにも使う）
export function drawFace(g, who, t) {
  (FACES[who] || FACES.drifter)(g, t);
}

// 話す人の顔を、150×150 の枠の真ん中に描く
export function drawPerson(g, who, t, enemyColor) {
  g.clearRect(0, 0, 150, 150);
  const bg = g.createRadialGradient(75, 70, 10, 75, 75, 90);
  bg.addColorStop(0, 'rgba(90,70,160,0.9)');
  bg.addColorStop(1, 'rgba(20,12,44,0.95)');
  g.fillStyle = bg;
  g.fillRect(0, 0, 150, 150);
  g.save();
  if (who.startsWith('enemy:')) {
    // 夢のあるじ：敵の絵を枠に収める
    // 大きい敵も枠に収まるように（見える高さが 118 を超えたら縮める）
    const id = who.slice(6);
    const s = Math.min(0.72, 118 / artHeight(id));
    g.translate(75, 140);
    g.scale(s, s);
    drawEnemyArt(g, id, t, null, enemyColor);
  } else {
    g.translate(75, 80);
    (FACES[who] || FACES.drifter)(g, t);
  }
  g.restore();
}

// 場面の背景：夜の空と地域の色の光。夢のあるじがいれば真ん中に大きく。夜明けは空が明るい
export function drawSceneBg(g, sc, t, regionColor, enemyColor) {
  const W = 1280;
  const H = 720;
  if (!sc.dawn && !sc.enemy) {
    // 人だけの場面：宿の中。窓の向こうに、いまの地域の夢
    drawInn(g, t, { window: true, region: sc.region });
    return;
  }
  if (!sc.dawn) {
    // 夢のあるじの場面：その地域の夢の中。足元に光の輪
    const L = drawScenery(g, t, sc.region, SCENE_STARS);
    const HZ = 300;
    const fl = g.createLinearGradient(0, HZ, 0, H);
    fl.addColorStop(0, L.side);
    fl.addColorStop(1, L.f1);
    g.fillStyle = fl;
    g.fillRect(0, HZ, W, H - HZ);
    drawSide(g, t, sc.region);
    const glow = g.createRadialGradient(640, 380, 30, 640, 380, 420);
    glow.addColorStop(0, hexA(regionColor || '#9a7af0', 0.28));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
    const k = 0.8 + 0.2 * Math.sin(t / 600);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = hexA(enemyColor || '#c9b8ff', 0.5 * k);
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(640, 452, 150, 26, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    g.fillStyle = 'rgba(0,0,0,0.35)';
    ell(g, 640, 452, 120, 18);
    const s = Math.min(1.6, 280 / artHeight(sc.enemy));
    g.save();
    g.translate(640, 452);
    g.scale(s, s);
    drawEnemyArt(g, sc.enemy, t, null, enemyColor);
    g.restore();
    // 下（言葉の箱の後ろ）は暗く
    const sh = g.createLinearGradient(0, 430, 0, H);
    sh.addColorStop(0, 'rgba(8,4,16,0)');
    sh.addColorStop(1, 'rgba(8,4,16,0.75)');
    g.fillStyle = sh;
    g.fillRect(0, 430, W, H - 430);
    return;
  }
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (sc.dawn) {
    sky.addColorStop(0, '#2a2a6a');
    sky.addColorStop(0.45, '#9a6ab0');
    sky.addColorStop(0.7, '#ffb08a');
    sky.addColorStop(1, '#ffe2a8');
  } else {
    sky.addColorStop(0, '#0b0820');
    sky.addColorStop(0.6, '#24164a');
    sky.addColorStop(1, '#3a2460');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // 星
  for (let i = 0; i < 90; i++) {
    const x = (i * 197) % W;
    const y = (i * 83) % (H * 0.6);
    g.fillStyle = `rgba(255,255,255,${(sc.dawn ? 0.25 : 0.55) * (0.5 + 0.5 * Math.sin(t / 700 + i))})`;
    ell(g, x, y, 1.4, 1.4);
  }
  // 地域の色の光
  const glow = g.createRadialGradient(640, 330, 30, 640, 330, 460);
  glow.addColorStop(0, hexA(regionColor || '#9a7af0', sc.dawn ? 0.15 : 0.32));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  if (sc.dawn) {
    // 昇る日と宿の鐘
    const sun = g.createRadialGradient(640, 470, 10, 640, 470, 260);
    sun.addColorStop(0, 'rgba(255,250,220,1)');
    sun.addColorStop(0.25, 'rgba(255,220,150,0.8)');
    sun.addColorStop(1, 'rgba(255,180,120,0)');
    g.fillStyle = sun;
    g.fillRect(0, 200, W, 520);
    g.fillStyle = '#3a2a4a';
    g.fillRect(560, 250, 160, 18);
    g.fillRect(578, 268, 10, 220);
    g.fillRect(692, 268, 10, 220);
    const sw = Math.sin(t / 380) * 0.25;
    g.save();
    g.translate(640, 270);
    g.rotate(sw);
    g.fillStyle = '#d9a441';
    g.beginPath();
    g.moveTo(-34, 70);
    g.quadraticCurveTo(-30, 0, 0, 0);
    g.quadraticCurveTo(30, 0, 34, 70);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffe08a';
    ell(g, 0, 74, 8, 8);
    g.restore();
  } else {
    // 月
    g.fillStyle = 'rgba(255,240,200,0.9)';
    ell(g, 1080, 110, 46, 46);
    g.fillStyle = '#120c2a';
    ell(g, 1100, 96, 42, 42);
  }
  // 丘
  g.fillStyle = sc.dawn ? '#4a3a6a' : '#140e30';
  g.beginPath();
  g.moveTo(0, 560);
  g.quadraticCurveTo(320, 500, 640, 540);
  g.quadraticCurveTo(960, 580, 1280, 520);
  g.lineTo(1280, 720);
  g.lineTo(0, 720);
  g.fill();
  if (sc.enemy) {
    g.save();
    g.translate(640, 520);
    g.scale(1.5, 1.5);
    g.globalAlpha = 0.95;
    drawEnemyArt(g, sc.enemy, t, null, enemyColor);
    g.restore();
  }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
