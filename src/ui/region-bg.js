// 戦いの背景（地域ごと）。絵本の夜（A）：なめらかな形とやわらかい光。
// 動かない所（空・遠景）は地域ごとに1度だけ裏の画面に描いて使い回し、動く物（星・ホタル・灯台の光・雪・泡など）は毎回描く。
const W = 1280;
const H = 720;
const HZ = 300;

// 床の色（奥 f0・手前 f1・帯の外 side）と線の色
export const REGION_LOOK = {
  1: { sky: ['#0b0920', '#1d1442', '#3b2468'], f0: '#20134a', f1: '#3a2470', side: '#120b2c', line: '200,180,255' },
  2: { sky: ['#06101f', '#123050', '#24486e'], f0: '#0f2444', f1: '#1e4070', side: '#081830', line: '160,210,255' },
  3: { sky: ['#140c26', '#33203f', '#5a3a4c'], f0: '#2a1a30', f1: '#4a2e48', side: '#180e1e', line: '255,210,150' },
  4: { sky: ['#08162c', '#1c3860', '#46679a'], f0: '#1e3456', f1: '#4a6a96', side: '#142640', line: '220,240,255' },
  5: { sky: ['#120a20', '#28163e', '#3c2458'], f0: '#24143a', f1: '#46285e', side: '#140a22', line: '255,220,160' },
  6: { sky: ['#05030f', '#170d36', '#38195a'], f0: '#140a2e', f1: '#2e1a5a', side: '#08041a', line: '190,170,255' },
  7: { sky: ['#020818', '#0a1a40', '#16306c'], f0: '#0a1838', f1: '#16306a', side: '#040c20', line: '140,200,255' },
};

function rnd(seed) {
  let a = seed;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  g.fill();
}
function crescent(g, x, y, r, sky) {
  const mg = g.createRadialGradient(x, y, 10, x, y, r * 3);
  mg.addColorStop(0, 'rgba(255,240,200,0.35)');
  mg.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = mg;
  g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  g.fillStyle = '#f3e6c4';
  ell(g, x, y, r, r);
  g.fillStyle = sky;
  ell(g, x + r * 0.4, y - r * 0.25, r * 0.9, r * 0.9);
}
function fullMoon(g, x, y, r, c = '#f6ecd0') {
  const mg = g.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
  mg.addColorStop(0, 'rgba(255,245,215,0.45)');
  mg.addColorStop(1, 'rgba(255,245,215,0)');
  g.fillStyle = mg;
  g.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  g.fillStyle = c;
  ell(g, x, y, r, r);
  g.fillStyle = 'rgba(200,190,170,0.35)';
  ell(g, x - r * 0.3, y - r * 0.2, r * 0.22, r * 0.18);
  ell(g, x + r * 0.25, y + r * 0.3, r * 0.16, r * 0.14);
}
// 丸い木（絵本の木）：幹と、丸を重ねた葉
function roundTree(g, x, y, s, leaf, trunk) {
  g.fillStyle = trunk;
  g.fillRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s);
  g.fillStyle = leaf;
  for (const [dx, dy, r] of [[0, -78, 34], [-26, -58, 26], [26, -58, 26], [-14, -96, 22], [16, -94, 24]]) ell(g, x + dx * s, y + dy * s, r * s, r * s);
}
function pine(g, x, y, s, c, snow) {
  g.fillStyle = '#2a2030';
  g.fillRect(x - 4 * s, y - 16 * s, 8 * s, 16 * s);
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s;
    const yy = y - 12 * s - i * 22 * s;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - w, yy);
    g.lineTo(x, yy - 34 * s);
    g.lineTo(x + w, yy);
    g.closePath();
    g.fill();
    if (snow) {
      g.fillStyle = snow;
      g.beginPath();
      g.moveTo(x - w * 0.45, yy - 18 * s);
      g.lineTo(x, yy - 34 * s);
      g.lineTo(x + w * 0.45, yy - 18 * s);
      g.quadraticCurveTo(x, yy - 12 * s, x - w * 0.45, yy - 18 * s);
      g.fill();
    }
  }
}
function hills(g, list, c) {
  g.fillStyle = c;
  for (const [x, w, h] of list) {
    g.beginPath();
    g.ellipse(x, HZ + 4, w / 2, h, 0, Math.PI, 0);
    g.fill();
  }
}
function gearShape(g, x, y, r, teeth, rot, c) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.16;
    const a2 = a + Math.PI / (teeth * 2);
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    g.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr);
  }
  g.closePath();
  g.fill();
  g.globalCompositeOperation = 'destination-out';
  ell(g, 0, 0, r * 0.35, r * 0.35);
  g.restore();
}

// ── 動かない所 ──
const STATIC = {
  1(g, L) {
    crescent(g, 1090, 92, 40, L.sky[1]);
    hills(g, [[120, 260, 60], [360, 220, 40], [900, 300, 55], [1180, 240, 70]], '#2a1b55');
    const r = rnd(7);
    for (let i = 0; i < 14; i++) {
      const x = i * 96 + r() * 40 - 20;
      if (x > 430 && x < 850) continue; // 敵の後ろは空ける
      roundTree(g, x, HZ + 2, 0.75 + r() * 0.2, '#2c1f5e', '#1c1236');
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 150 + 40 + r() * 30;
      if (x > 400 && x < 880) continue;
      roundTree(g, x, HZ + 6, 1 + r() * 0.15, '#3d2b7a', '#24183e');
    }
  },
  2(g, L) {
    fullMoon(g, 980, 96, 42);
    // 海
    const sea = g.createLinearGradient(0, 210, 0, HZ);
    sea.addColorStop(0, '#16385c');
    sea.addColorStop(1, '#0c2242');
    g.fillStyle = sea;
    g.fillRect(0, 214, W, HZ - 214);
    g.strokeStyle = 'rgba(170,210,255,0.18)';
    g.lineWidth = 2;
    for (let y = 222; y < HZ; y += 12) {
      g.beginPath();
      for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x / 60 + y) * 2);
      g.stroke();
    }
    // 灯台と岩
    g.fillStyle = '#0a1830';
    ell(g, 1150, HZ - 4, 120, 26);
    g.fillStyle = '#e8e0d0';
    g.beginPath();
    g.moveTo(1130, HZ - 20);
    g.lineTo(1140, 120);
    g.lineTo(1170, 120);
    g.lineTo(1180, HZ - 20);
    g.fill();
    g.fillStyle = '#c04a4a';
    for (const y of [150, 200, 250]) g.fillRect(1136, y, 40, 14);
    g.fillStyle = '#3a3048';
    g.fillRect(1132, 96, 46, 24);
    g.beginPath();
    g.moveTo(1128, 96);
    g.lineTo(1155, 72);
    g.lineTo(1182, 96);
    g.fill();
    // 沈んだ船のマスト
    g.strokeStyle = '#1a1028';
    g.lineWidth = 7;
    for (const [x, a, h] of [[150, -0.25, 190], [250, 0.15, 150]]) {
      g.save();
      g.translate(x, HZ);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -h);
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-40, -h * 0.75);
      g.lineTo(40, -h * 0.75);
      g.stroke();
      g.fillStyle = 'rgba(200,190,170,0.25)';
      g.beginPath();
      g.moveTo(-36, -h * 0.74);
      g.quadraticCurveTo(-10, -h * 0.4, -30, -h * 0.25);
      g.lineTo(30, -h * 0.3);
      g.quadraticCurveTo(20, -h * 0.5, 36, -h * 0.74);
      g.fill();
      g.restore();
      g.lineWidth = 7;
    }
  },
  3(g, L) {
    // 大きな時計（文字盤）と塔
    const cx = 190;
    const cy = 140;
    const cg = g.createRadialGradient(cx, cy, 20, cx, cy, 150);
    cg.addColorStop(0, 'rgba(255,220,160,0.28)');
    cg.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = cg;
    g.fillRect(cx - 150, cy - 150, 300, 300);
    g.fillStyle = '#f0dcb0';
    ell(g, cx, cy, 108, 108);
    g.fillStyle = '#3a2438';
    ell(g, cx, cy, 98, 98);
    g.fillStyle = '#f6e6c4';
    ell(g, cx, cy, 92, 92);
    g.fillStyle = '#4a3040';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(g, cx + Math.cos(a) * 78, cy + Math.sin(a) * 78, i % 3 ? 3 : 6, i % 3 ? 3 : 6);
    }
    // 塔（右）
    g.fillStyle = '#20142a';
    for (const [x, w, h] of [[960, 70, 230], [1060, 90, 280], [1180, 70, 200]]) {
      g.fillRect(x - w / 2, HZ - h, w, h);
      g.beginPath();
      g.moveTo(x - w / 2 - 8, HZ - h);
      g.lineTo(x, HZ - h - 70);
      g.lineTo(x + w / 2 + 8, HZ - h);
      g.fill();
      g.fillStyle = 'rgba(255,200,120,0.55)';
      ell(g, x, HZ - h + 40, 10, 14);
      g.fillStyle = '#20142a';
    }
    hills(g, [[150, 320, 30], [700, 260, 24]], '#24162e');
  },
  4(g, L) {
    // スノウグローブ：ガラスの丸い輪と、雪の丘と木
    g.strokeStyle = 'rgba(230,245,255,0.18)';
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(640, HZ + 60, 760, 420, 0, Math.PI * 1.02, Math.PI * 1.98);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(640, HZ + 60, 700, 380, 0, Math.PI * 1.15, Math.PI * 1.32);
    g.stroke();
    hills(g, [[160, 380, 70], [520, 300, 40], [980, 420, 66], [1240, 260, 50]], '#cfe0f4');
    hills(g, [[60, 220, 40], [1120, 280, 36]], '#a8c0e0');
    const r = rnd(11);
    for (let i = 0; i < 12; i++) {
      const x = i * 110 + r() * 40;
      if (x > 420 && x < 860) continue;
      pine(g, x, HZ + 2 - r() * 10, 0.8 + r() * 0.4, '#24405e', '#f4faff');
    }
    // 小屋の灯
    g.fillStyle = '#3a2a3a';
    g.fillRect(1020, HZ - 52, 70, 46);
    g.fillStyle = '#f4faff';
    g.beginPath();
    g.moveTo(1012, HZ - 50);
    g.lineTo(1055, HZ - 84);
    g.lineTo(1098, HZ - 50);
    g.fill();
    g.fillStyle = '#ffd98a';
    g.fillRect(1040, HZ - 40, 16, 16);
  },
  5(g, L) {
    // 鏡の広間：左右の高い鏡（金の枠）、柱、赤い幕
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 640 + side * (360 + i * 112);
        const w = 70 - i * 6;
        const top = 70 + i * 14;
        const bot = HZ - 6;
        g.fillStyle = '#d9a441';
        g.beginPath();
        g.moveTo(x - w / 2 - 8, bot);
        g.lineTo(x - w / 2 - 8, top + w / 2);
        g.arc(x, top + w / 2, w / 2 + 8, Math.PI, 0);
        g.lineTo(x + w / 2 + 8, bot);
        g.fill();
        const mg = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
        mg.addColorStop(0, '#3a3a6a');
        mg.addColorStop(0.5, '#7a7ab0');
        mg.addColorStop(1, '#2a2a5a');
        g.fillStyle = mg;
        g.beginPath();
        g.moveTo(x - w / 2, bot);
        g.lineTo(x - w / 2, top + w / 2);
        g.arc(x, top + w / 2, w / 2, Math.PI, 0);
        g.lineTo(x + w / 2, bot);
        g.fill();
      }
    }
    // 幕
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : W;
      g.fillStyle = '#6a1a3a';
      g.beginPath();
      g.moveTo(x0, 0);
      g.lineTo(x0 + side * -150, 0);
      g.quadraticCurveTo(x0 + side * -70, 160, x0 + side * -110, HZ + 40);
      g.lineTo(x0, HZ + 40);
      g.fill();
      g.fillStyle = '#d9a441';
      ell(g, x0 + side * -92, 170, 10, 10);
    }
    // シャンデリアの鎖
    g.strokeStyle = 'rgba(217,164,65,0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(640, 0);
    g.lineTo(640, 36);
    g.stroke();
  },
  6(g, L) {
    // 日食の月と、これまでの夢の浮き島
    const x = 1040;
    const y = 110;
    const rg = g.createRadialGradient(x, y, 40, x, y, 140);
    rg.addColorStop(0, 'rgba(255,220,160,0.7)');
    rg.addColorStop(0.35, 'rgba(255,180,120,0.25)');
    rg.addColorStop(1, 'rgba(255,180,120,0)');
    g.fillStyle = rg;
    ell(g, x, y, 140, 140);
    g.fillStyle = '#05030f';
    ell(g, x, y, 46, 46);
    // 浮き島（森・灯台・時計・鏡）
    const isl = (ix, iy, s, top) => {
      g.fillStyle = '#2a1a4a';
      g.beginPath();
      g.ellipse(ix, iy, 60 * s, 14 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(ix - 56 * s, iy);
      g.quadraticCurveTo(ix, iy + 70 * s, ix + 56 * s, iy);
      g.fill();
      top(ix, iy, s);
    };
    isl(120, 170, 0.9, (ix, iy, s) => roundTree(g, ix, iy, 0.5 * s, '#3d2b7a', '#24183e'));
    isl(300, 90, 0.6, (ix, iy, s) => {
      g.fillStyle = '#d8d0e0';
      g.fillRect(ix - 6, iy - 60 * s, 12, 60 * s);
    });
    isl(850, 200, 0.7, (ix, iy, s) => {
      g.fillStyle = '#f0dcb0';
      ell(g, ix, iy - 30 * s, 22 * s, 22 * s);
    });
    isl(1210, 240, 0.6, (ix, iy, s) => {
      g.fillStyle = '#7a7ab0';
      g.fillRect(ix - 10, iy - 50 * s, 20, 46 * s);
    });
    hills(g, [[200, 360, 40], [1100, 380, 44]], '#1a0f36');
  },
  7(g, L) {
    // 眠りの底：上からの光の筋、暗い岩
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 210;
      const lg = g.createLinearGradient(x, 0, x + 80, HZ);
      lg.addColorStop(0, 'rgba(140,190,255,0.16)');
      lg.addColorStop(1, 'rgba(140,190,255,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(x - 20, 0);
      g.lineTo(x + 30, 0);
      g.lineTo(x + 130, HZ);
      g.lineTo(x + 40, HZ);
      g.fill();
    }
    g.fillStyle = '#06102a';
    for (const [x, w, h] of [[80, 220, 150], [260, 160, 90], [1020, 200, 120], [1200, 240, 170]]) {
      g.beginPath();
      g.moveTo(x - w / 2, HZ + 4);
      g.quadraticCurveTo(x - w / 3, HZ - h, x, HZ - h * 0.9);
      g.quadraticCurveTo(x + w / 3, HZ - h * 1.1, x + w / 2, HZ + 4);
      g.fill();
    }
  },
};

// ── 動く物 ──
const R = rnd(3);
const PTS = Array.from({ length: 80 }, () => ({ x: R() * W, y: R() * HZ, p: R() * 6.28, s: R() }));
const ANIM = {
  1(g, t) {
    // ホタル
    for (let i = 0; i < 26; i++) {
      const q = PTS[i];
      const x = (q.x + Math.sin(t / 2400 + q.p) * 40 + W) % W;
      const y = 150 + q.y * 0.9 + Math.cos(t / 1800 + q.p) * 20;
      const a = 0.4 + 0.5 * Math.sin(t / 500 + q.p * 3);
      const fg = g.createRadialGradient(x, y, 0, x, y, 10);
      fg.addColorStop(0, `rgba(255,240,150,${a})`);
      fg.addColorStop(1, 'rgba(255,240,150,0)');
      g.fillStyle = fg;
      g.fillRect(x - 10, y - 10, 20, 20);
    }
  },
  2(g, t) {
    // 灯台の光が回る
    const a = (t / 2600) % (Math.PI * 2);
    const sx = Math.cos(a);
    g.save();
    g.globalAlpha = 0.18 + 0.12 * Math.abs(sx);
    const lg = g.createLinearGradient(1155, 108, 1155 + sx * 500, 108);
    lg.addColorStop(0, 'rgba(255,240,180,0.9)');
    lg.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(1155, 108);
    g.lineTo(1155 + sx * 520, 70);
    g.lineTo(1155 + sx * 520, 150);
    g.fill();
    g.restore();
    g.fillStyle = '#fff6c8';
    ell(g, 1155, 108, 8, 8);
    // 月の照り返し
    for (let i = 0; i < 8; i++) {
      const y = 224 + i * 9;
      const w = 30 + i * 6 + Math.sin(t / 300 + i) * 8;
      g.fillStyle = `rgba(255,245,215,${0.25 - i * 0.02})`;
      g.fillRect(980 - w / 2 + Math.sin(t / 500 + i * 2) * 6, y, w, 2);
    }
  },
  3(g, t) {
    // 時計の針と、回る歯車
    const cx = 190;
    const cy = 140;
    g.strokeStyle = '#3a2438';
    g.lineCap = 'round';
    for (const [len, w, sp] of [[52, 7, 60000], [74, 4, 5000]]) {
      const a = ((t / sp) % 1) * Math.PI * 2 - Math.PI / 2;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g.stroke();
    }
    g.fillStyle = '#d9a441';
    ell(g, cx, cy, 7, 7);
    gearShape(g, 330, 262, 40, 10, t / 3000, 'rgba(60,40,60,0.85)');
    gearShape(g, 388, 232, 24, 8, -t / 1800, 'rgba(80,56,70,0.85)');
    gearShape(g, 820, 240, 40, 9, t / 2600, 'rgba(60,40,60,0.7)');
  },
  4(g, t) {
    // 雪
    for (let i = 0; i < 70; i++) {
      const q = PTS[i];
      const y = ((q.y + t * (0.02 + q.s * 0.03)) % (H + 20)) - 10;
      const x = (q.x + Math.sin(t / 1500 + q.p) * 20 + W) % W;
      g.fillStyle = `rgba(255,255,255,${0.5 + q.s * 0.4})`;
      ell(g, x, y, 1.5 + q.s * 2, 1.5 + q.s * 2);
    }
  },
  5(g, t) {
    // 鏡のきらめき（斜めの光が流れる）とシャンデリアの灯
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 640 + side * (360 + i * 112);
        const k = ((t / 3000 + i * 0.3 + (side > 0 ? 0.5 : 0)) % 1) * 2 - 0.5;
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.beginPath();
        g.moveTo(x - 30, 120 + k * 200);
        g.lineTo(x + 30, 80 + k * 200);
        g.lineTo(x + 30, 100 + k * 200);
        g.lineTo(x - 30, 140 + k * 200);
        g.fill();
      }
    }
    for (let i = -2; i <= 2; i++) {
      const fl = 0.7 + 0.3 * Math.sin(t / 120 + i * 2);
      const cg = g.createRadialGradient(640 + i * 22, 44, 0, 640 + i * 22, 44, 14);
      cg.addColorStop(0, `rgba(255,220,150,${fl})`);
      cg.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = cg;
      g.fillRect(640 + i * 22 - 14, 30, 28, 28);
    }
  },
  6(g, t) {
    // オーロラの帯と流れ星
    for (let b = 0; b < 3; b++) {
      g.strokeStyle = ['rgba(140,255,200,0.12)', 'rgba(180,140,255,0.12)', 'rgba(255,160,220,0.1)'][b];
      g.lineWidth = 26 - b * 6;
      g.beginPath();
      for (let x = 0; x <= W; x += 40) g.lineTo(x, 60 + b * 30 + Math.sin(x / 180 + t / 1600 + b) * 24);
      g.stroke();
    }
    const k = (t / 2200) % 3;
    if (k < 1) {
      const x = 200 + k * 500;
      const y = 40 + k * 120;
      const sg = g.createLinearGradient(x - 80, y - 20, x, y);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(1, 'rgba(255,255,255,0.9)');
      g.strokeStyle = sg;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 80, y - 20);
      g.lineTo(x, y);
      g.stroke();
    }
  },
  7(g, t) {
    // 泡と光る粒、ゆらぐ夢のくらげ
    for (let i = 0; i < 36; i++) {
      const q = PTS[i];
      const y = H - ((q.y * 3 + t * (0.015 + q.s * 0.02)) % (H + 40));
      const x = q.x + Math.sin(t / 900 + q.p) * 8;
      g.strokeStyle = `rgba(160,210,255,${0.25 + q.s * 0.3})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(x, y, 2 + q.s * 4, 0, Math.PI * 2);
      g.stroke();
    }
    for (const [bx, by, s, p] of [[180, 140, 1, 0], [1100, 110, 0.8, 2], [930, 220, 0.6, 4]]) {
      const y = by + Math.sin(t / 1400 + p) * 12;
      g.fillStyle = 'rgba(150,170,255,0.22)';
      g.beginPath();
      g.arc(bx, y, 26 * s, Math.PI, 0);
      g.fill();
      g.strokeStyle = 'rgba(150,170,255,0.25)';
      g.lineWidth = 2;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(bx + k * 8 * s, y);
        g.quadraticCurveTo(bx + k * 8 * s + Math.sin(t / 400 + k) * 6, y + 30 * s, bx + k * 8 * s, y + 52 * s);
        g.stroke();
      }
    }
  },
};

const layers = new Map();
function layer(region) {
  if (layers.has(region)) return layers.get(region);
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = HZ + 60;
  const g = c.getContext('2d');
  const L = REGION_LOOK[region];
  const sky = g.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, L.sky[0]);
  sky.addColorStop(0.6, L.sky[1]);
  sky.addColorStop(1, L.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, HZ + 60);
  STATIC[region](g, L);
  layers.set(region, c);
  return c;
}

// 空と遠景（床より上）。星は地域の空の色に合わせて瞬く
export function drawScenery(g, t, region, stars) {
  const r = REGION_LOOK[region] ? region : 1;
  const c = layer(r);
  if (c) {
    // 星は遠景の下に（裏の画面の空の上に毎回描くと重いので、星だけ先に）
    g.drawImage(c, 0, 0, W, HZ + 2, 0, 0, W, HZ + 2);
  }
  if (r !== 5 && r !== 7) {
    for (const s of stars) {
      if (s.y > 160) continue;
      g.globalAlpha = (r === 4 ? 0.2 : 0.35) + 0.3 * Math.sin(t / 700 + s.p);
      g.fillStyle = '#e9e4ff';
      g.fillRect(s.x, s.y, s.s, s.s);
    }
    g.globalAlpha = 1;
  }
  ANIM[r](g, t);
  return REGION_LOOK[r];
}

// ── 床の帯の外（左右）の飾り：床を塗った後に描く ──
const SIDE = [
  [70, 420, 1], [190, 520, 1.3], [90, 640, 1.6], [1210, 430, 1], [1090, 530, 1.3], [1190, 650, 1.6],
];
export function drawSide(g, t, region) {
  const r = REGION_LOOK[region] ? region : 1;
  for (const [x, y, s] of SIDE) {
    const k = Math.sin(t / 900 + x);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (r === 1) {
      // 光るきのこと草
      g.fillStyle = '#2a1d50';
      for (const dx of [-26, -14, 18, 30]) ell(g, dx, 4, 4, 14);
      g.fillStyle = '#e8d8ff';
      g.fillRect(-4, -18, 8, 20);
      const mg = g.createRadialGradient(0, -20, 2, 0, -20, 30);
      mg.addColorStop(0, `rgba(255,140,210,${0.35 + 0.15 * k})`);
      mg.addColorStop(1, 'rgba(255,140,210,0)');
      g.fillStyle = mg;
      ell(g, 0, -20, 30, 30);
      g.fillStyle = '#ff8cc8';
      g.beginPath();
      g.ellipse(0, -18, 16, 11, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = '#fff';
      ell(g, -6, -22, 2.5, 2.5);
      ell(g, 5, -25, 2, 2);
    } else if (r === 2) {
      // 水の輪と、浮かぶ灯の浮き
      g.strokeStyle = `rgba(160,210,255,${0.25 + 0.1 * k})`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 6, 34 + 4 * k, 8, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#c04a4a';
      g.beginPath();
      g.ellipse(0, -4 + 3 * k, 12, 10, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffe08a';
      ell(g, 0, -16 + 3 * k, 5, 5);
    } else if (r === 3) {
      // 落ちた歯車とぜんまい
      gearShape(g, 0, -6, 16, 8, t / 4000 + x, 'rgba(120,90,80,0.8)');
      g.strokeStyle = 'rgba(217,164,65,0.6)';
      g.lineWidth = 2;
      g.beginPath();
      for (let a = 0; a < 12; a += 0.3) g.lineTo(26 + Math.cos(a) * a * 1.2, -4 + Math.sin(a) * a * 1.2);
      g.stroke();
    } else if (r === 4) {
      // 雪の吹きだまりと小さな木
      g.fillStyle = '#cfe0f4';
      g.beginPath();
      g.ellipse(0, 6, 44, 14, 0, Math.PI, 0);
      g.fill();
      pine(g, 16, 2, 0.45, '#24405e', '#f4faff');
    } else if (r === 5) {
      // 燭台
      g.fillStyle = '#d9a441';
      g.fillRect(-2, -30, 4, 34);
      g.fillRect(-14, -30, 28, 3);
      ell(g, 0, 4, 10, 3);
      for (const dx of [-12, 0, 12]) {
        g.fillStyle = '#f4ecd8';
        g.fillRect(dx - 2, -40, 4, 10);
        const fg = g.createRadialGradient(dx, -44, 0, dx, -44, 12);
        fg.addColorStop(0, `rgba(255,220,150,${0.8 + 0.2 * Math.sin(t / 90 + dx)})`);
        fg.addColorStop(1, 'rgba(255,220,150,0)');
        g.fillStyle = fg;
        g.fillRect(dx - 12, -56, 24, 24);
      }
    } else if (r === 6) {
      // 夢の砂の星
      for (let i = 0; i < 5; i++) {
        const a = 0.5 + 0.5 * Math.sin(t / 400 + i * 1.7 + x);
        g.fillStyle = `rgba(255,240,200,${a})`;
        ell(g, -30 + i * 15, -4 + ((i * 7) % 11), 2, 2);
      }
      g.fillStyle = 'rgba(180,150,255,0.3)';
      g.beginPath();
      g.ellipse(0, 0, 30, 6, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      // 揺れる海草
      g.strokeStyle = 'rgba(40,90,140,0.8)';
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (const dx of [-14, 0, 14]) {
        g.beginPath();
        g.moveTo(dx, 6);
        g.quadraticCurveTo(dx + 12 * Math.sin(t / 700 + dx), -24, dx + 6 * Math.sin(t / 500 + dx), -50);
        g.stroke();
      }
    }
    g.restore();
  }
}
