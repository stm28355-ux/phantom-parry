// 敵の絵（canvas・仮）。足元が (0,0)、上がマイナス。④絵 で見本を2方向出してから描き直す。
// 帯の札と HP の帯（y 112〜142）にかからないよう、高さは足元から 140px くらいまで（大きい物は SCALE で縮める）。
// 荒ぶる型（id の末尾 _x）は元の絵に、怒りのオーラと色違いを重ねる。

const FONT = '"BIZ UDPGothic","Yu Gothic UI","Hiragino Sans","Meiryo",sans-serif';
const font = (s, w = 700) => `${w} ${s}px ${FONT}`;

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
function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  g.fill();
}
// 色を明るく（amt>0）・暗く（amt<0）
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function sleepyEyes(g, dx, y, r, color) {
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(s * dx, y, r, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  }
  g.restore();
}
function blush(g, dx, y, r) {
  g.fillStyle = 'rgba(255,150,190,0.6)';
  for (const s of [-1, 1]) ell(g, s * dx, y, r, r * 0.8);
}
function zz(g, t, x, y) {
  const k = (t / 1400) % 1;
  g.fillStyle = `rgba(230,220,255,${1 - k})`;
  g.font = font(16 + k * 8);
  g.fillText('z', x + k * 16, y - k * 30);
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr2 = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  g.closePath();
  g.fill();
}
function note(g, x, y, s = 1) {
  ell(g, x, y, 6 * s, 4.5 * s, -0.4);
  g.fillRect(x + 4.5 * s, y - 18 * s, 2.2 * s, 18 * s);
  g.beginPath();
  g.moveTo(x + 6.7 * s, y - 18 * s);
  g.quadraticCurveTo(x + 14 * s, y - 12 * s, x + 11 * s, y - 6 * s);
  g.lineTo(x + 6.7 * s, y - 12 * s);
  g.fill();
}
function bubbles(g, t, x, y, n) {
  g.save();
  g.strokeStyle = 'rgba(210,245,255,0.8)';
  g.lineWidth = 1.5;
  for (let i = 0; i < n; i++) {
    const k = (t / 1800 + i / n) % 1;
    g.globalAlpha = 1 - k;
    g.beginPath();
    g.arc(x + Math.sin(t / 300 + i * 2) * 8 + i * 9, y - k * 60, 3 + i, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}
// 荒ぶる型のオーラ（絵の後ろ）
function wildAura(g, t, h) {
  g.save();
  const ag = g.createRadialGradient(0, -h * 0.5, 10, 0, -h * 0.5, h * 0.8);
  ag.addColorStop(0, 'rgba(255,60,110,0.35)');
  ag.addColorStop(1, 'rgba(255,60,110,0)');
  g.fillStyle = ag;
  ell(g, 0, -h * 0.5, h * 0.7, h * 0.6);
  g.fillStyle = 'rgba(255,90,120,0.55)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t / 900;
    const r0 = h * 0.42;
    const r1 = h * (0.52 + 0.06 * Math.sin(t / 110 + i * 1.7));
    const cx = 0;
    const cy = -h * 0.5;
    g.beginPath();
    g.moveTo(cx + Math.cos(a - 0.15) * r0 * 1.2, cy + Math.sin(a - 0.15) * r0);
    g.lineTo(cx + Math.cos(a) * r1 * 1.2, cy + Math.sin(a) * r1);
    g.lineTo(cx + Math.cos(a + 0.15) * r0 * 1.2, cy + Math.sin(a + 0.15) * r0);
    g.fill();
  }
  g.restore();
}

export const ENEMY_ART = {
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
  // ── 地域1 ララバイウッド ──
  sleepmoth(g, t, ws, color) {
    const fy = -74 + Math.sin(t / 420) * 7;
    const open = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0.35 + 0.25 * Math.sin(t / 260);
    // 鱗粉
    for (let i = 0; i < 7; i++) {
      const k = ((t / 2200 + i / 7) % 1);
      g.fillStyle = `rgba(255,240,200,${0.7 * (1 - k)})`;
      g.beginPath();
      g.arc(Math.sin(i * 2.3 + t / 900) * 50, fy + 10 + k * 70, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    for (const s of [-1, 1]) {
      // 下の羽
      g.save();
      g.translate(s * 10, fy + 10);
      g.rotate(s * (0.55 + 0.25 * open));
      g.fillStyle = shade(color, -0.25);
      ell(g, s * 26, 6, 30, 20);
      g.fillStyle = shade(color, 0.3);
      ell(g, s * 32, 8, 10, 7);
      g.restore();
      // 上の羽（溜めで開く）
      g.save();
      g.translate(s * 10, fy - 6);
      g.rotate(-s * (0.25 + 0.55 * open));
      const gr = g.createLinearGradient(0, -30, s * 70, 10);
      gr.addColorStop(0, shade(color, 0.15));
      gr.addColorStop(1, shade(color, -0.3));
      g.fillStyle = gr;
      ell(g, s * 40, -6, 44, 28);
      g.strokeStyle = shade(color, -0.45);
      g.lineWidth = 2;
      g.stroke();
      // 月の模様
      g.fillStyle = '#fff6d8';
      ell(g, s * 46, -8, 13, 13);
      g.fillStyle = shade(color, -0.05);
      ell(g, s * 46 + s * 6, -12, 11, 11);
      g.restore();
    }
    // ふわふわの胴
    g.fillStyle = '#efe4ff';
    ell(g, 0, fy + 10, 15, 30);
    g.strokeStyle = shade(color, -0.2);
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-12, fy + 14 + i * 9);
      g.quadraticCurveTo(0, fy + 19 + i * 9, 12, fy + 14 + i * 9);
      g.stroke();
    }
    // 頭と触角
    g.fillStyle = '#f7f1ff';
    ell(g, 0, fy - 26, 19, 17);
    g.strokeStyle = '#e9cf85';
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 7, fy - 40);
      g.quadraticCurveTo(s * 18, fy - 66, s * 34, fy - 70);
      g.stroke();
      for (let i = 1; i < 5; i++) {
        const x = s * (8 + i * 6);
        const y = fy - 44 - i * 6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + s * 5, y - 5);
        g.stroke();
      }
    }
    sleepyEyes(g, 7, fy - 28, 4.5, '#5a4685');
    blush(g, 11, fy - 21, 3);
  },

  pillowcap(g, t, ws, color) {
    const sq = ws?.phase === 'windup' ? ws.k : 0;
    g.rotate(Math.sin(t / 520) * 0.05);
    // 足
    g.fillStyle = '#c9a98c';
    for (const s of [-1, 1]) ell(g, s * 16, -4, 13, 7);
    // 柄（顔）
    const gr = g.createLinearGradient(-24, 0, 24, 0);
    gr.addColorStop(0, '#e9d4bd');
    gr.addColorStop(0.5, '#fbeedd');
    gr.addColorStop(1, '#e2c8ad');
    g.fillStyle = gr;
    rr(g, -24, -58 - 6 * sq, 48, 56 + 6 * sq, 18);
    g.fill();
    sleepyEyes(g, 9, -34, 5, '#6b4d3a');
    blush(g, 15, -26, 3.5);
    // 鼻ちょうちん（溜めでふくらむ）
    const b = 5 + 4 * (0.5 + 0.5 * Math.sin(t / 380)) + 8 * sq;
    g.fillStyle = 'rgba(200,235,255,0.55)';
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(10 + b * 0.6, -24, b, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // まくらのかさ
    const cy = -82 - 8 * sq;
    g.fillStyle = 'rgba(0,0,0,0.18)';
    rr(g, -60, cy - 18, 120, 50, 22);
    g.fill();
    const cg = g.createLinearGradient(0, cy - 26, 0, cy + 26);
    cg.addColorStop(0, shade(color, 0.3));
    cg.addColorStop(1, shade(color, -0.12));
    g.fillStyle = cg;
    rr(g, -62, cy - 26, 124, 50, 24);
    g.fill();
    g.strokeStyle = shade(color, -0.3);
    g.lineWidth = 2;
    g.setLineDash([5, 5]);
    rr(g, -54, cy - 19, 108, 36, 17);
    g.stroke();
    g.setLineDash([]);
    // きのこの水玉
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [x, y, r] of [[-30, -8, 8], [8, -12, 10], [36, -2, 6], [-10, 6, 5]]) ell(g, x, cy + y, r, r * 0.8);
    // 房
    g.fillStyle = '#ffe08a';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 58, cy - 20);
      g.lineTo(s * 72, cy - 30);
      g.lineTo(s * 70, cy - 14);
      g.fill();
      g.beginPath();
      g.moveTo(s * 58, cy + 18);
      g.lineTo(s * 72, cy + 26);
      g.lineTo(s * 70, cy + 12);
      g.fill();
    }
    zz(g, t, 50, cy - 30);
  },

  slumberwolf(g, t, ws, color) {
    const wake = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 : 0;
    // しっぽ
    g.strokeStyle = shade(color, -0.15);
    g.lineWidth = 20;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(34, -18);
    g.quadraticCurveTo(84, -24 + Math.sin(t / 500) * 6, 70, -70);
    g.stroke();
    g.strokeStyle = '#eef1ff';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(74, -60);
    g.lineTo(70, -72);
    g.stroke();
    // 胴
    const bg = g.createLinearGradient(0, -100, 0, 0);
    bg.addColorStop(0, shade(color, 0.1));
    bg.addColorStop(1, shade(color, -0.25));
    g.fillStyle = bg;
    ell(g, 0, -46, 48, 46);
    // 胸の毛
    g.fillStyle = '#e8ecff';
    g.beginPath();
    g.moveTo(-22, -78);
    for (let i = 0; i <= 6; i++) g.lineTo(-22 + i * 7.3, i % 2 ? -36 : -50 + Math.abs(i - 3) * 6);
    g.lineTo(22, -78);
    g.closePath();
    g.fill();
    // 前足
    g.fillStyle = shade(color, -0.1);
    for (const s of [-1, 1]) {
      rr(g, s * 22 - 9, -40, 18, 40, 8);
      g.fill();
    }
    g.fillStyle = '#e8ecff';
    for (const s of [-1, 1]) ell(g, s * 22, -4, 12, 6);
    // 頭
    const hy = -102 - 6 * wake;
    g.fillStyle = shade(color, 0.05);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 14, hy - 20);
      g.lineTo(s * 34, hy - 48);
      g.lineTo(s * 38, hy - 10);
      g.fill();
      g.fillStyle = '#c9a3c9';
      g.beginPath();
      g.moveTo(s * 20, hy - 20);
      g.lineTo(s * 33, hy - 40);
      g.lineTo(s * 34, hy - 16);
      g.fill();
      g.fillStyle = shade(color, 0.05);
    }
    ell(g, 0, hy, 36, 28);
    g.fillStyle = '#e8ecff';
    ell(g, 0, hy + 12, 19, 13);
    g.fillStyle = '#1c1730';
    ell(g, 0, hy + 5, 6, 4);
    if (wake > 0.95) {
      g.fillStyle = '#7a2140';
      ell(g, 0, hy + 20, 9, 6);
    }
    // 額の三日月
    g.fillStyle = '#ffe27a';
    ell(g, 0, hy - 17, 7, 7);
    g.fillStyle = shade(color, 0.05);
    ell(g, 3, hy - 19, 6, 6);
    // 目：眠る→溜めで開いて光る
    if (wake < 0.35) sleepyEyes(g, 15, hy - 3, 6, '#2a2346');
    else {
      for (const s of [-1, 1]) {
        g.save();
        glow(g, '#ffe27a', 10 * wake);
        g.fillStyle = '#ffe27a';
        g.beginPath();
        g.moveTo(s * 7, hy - 2);
        g.lineTo(s * 22, hy - 8);
        g.lineTo(s * 20, hy + 1);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
  },

  hummingwitch(g, t, ws, color) {
    const fy = -14 + Math.sin(t / 520) * 6;
    const beat = ws?.phase === 'windup' ? ws.k : 0;
    // 音符
    for (let i = 0; i < 5; i++) {
      const a = t / 1300 + (i * Math.PI * 2) / 5;
      const x = Math.cos(a) * 92;
      const y = fy - 78 + Math.sin(a) * 26 + Math.sin(t / 300 + i) * 4;
      g.save();
      glow(g, '#ffe27a', 8);
      g.fillStyle = i % 2 ? '#ffe27a' : '#ffb8e8';
      note(g, x, y, 1 + 0.25 * beat);
      g.restore();
    }
    // ローブ
    const rg = g.createLinearGradient(0, fy - 96, 0, fy);
    rg.addColorStop(0, shade(color, -0.15));
    rg.addColorStop(1, shade(color, -0.5));
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(-20, fy - 96);
    g.quadraticCurveTo(-46, fy - 50, -58, fy - 8);
    for (let i = 0; i <= 6; i++) g.quadraticCurveTo(-58 + i * 19.3 - 9, fy + (i % 2 ? 8 : -4) + Math.sin(t / 260 + i) * 3, -58 + i * 19.3, fy - 6);
    g.quadraticCurveTo(46, fy - 50, 20, fy - 96);
    g.closePath();
    g.fill();
    // 裾の星
    g.fillStyle = '#ffe9a8';
    for (const [x, y] of [[-36, -22], [-8, -14], [24, -26], [40, -12], [6, -44]]) star(g, x, fy + y, 4);
    // 袖と指揮棒
    const wave = Math.sin(t / 240) * 0.35 + 0.8 * beat;
    g.save();
    g.translate(26, fy - 76);
    g.rotate(-0.9 - wave);
    g.fillStyle = shade(color, -0.25);
    ell(g, 16, 0, 20, 11);
    g.strokeStyle = '#f2e4ff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(32, 0);
    g.lineTo(76, 0);
    g.stroke();
    g.fillStyle = '#ffe27a';
    g.save();
    glow(g, '#ffe27a', 12);
    star(g, 80, 0, 8);
    g.restore();
    g.restore();
    g.fillStyle = shade(color, -0.25);
    ell(g, -32, fy - 66, 14, 22, 0.5);
    // 顔と髪
    g.fillStyle = '#3a2466';
    ell(g, 0, fy - 106, 27, 26);
    g.fillStyle = '#f6eaff';
    ell(g, 0, fy - 104, 20, 21);
    sleepyEyes(g, 8, fy - 106, 4.5, '#4b3270');
    blush(g, 12, fy - 98, 3);
    g.fillStyle = '#7a3d6a';
    ell(g, 0, fy - 94, 3.2, 3.8 + 1.5 * Math.abs(Math.sin(t / 200)));
    // 帽子
    g.fillStyle = '#2b1b52';
    ell(g, 0, fy - 122, 50, 11);
    g.beginPath();
    g.moveTo(-26, fy - 124);
    g.quadraticCurveTo(-8, fy - 150, 0, fy - 166);
    g.quadraticCurveTo(18, fy - 168, 30, fy - 158 + Math.sin(t / 600) * 3);
    g.quadraticCurveTo(12, fy - 150, 26, fy - 124);
    g.closePath();
    g.fill();
    g.fillStyle = color;
    g.fillRect(-25, fy - 132, 50, 7);
    g.fillStyle = '#ffe27a';
    ell(g, 30, fy - 157 + Math.sin(t / 600) * 3, 4, 4);
  },

  // ── 地域2 ドロウンハーバー ──
  drowncrab(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // 足
    g.strokeStyle = shade(color, -0.3);
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const k = Math.sin(t / 160 + i + (s > 0 ? 1 : 0)) * 3;
        g.beginPath();
        g.moveTo(s * (26 + i * 8), -26);
        g.lineTo(s * (52 + i * 8), -30 + k);
        g.lineTo(s * (58 + i * 7), -2);
        g.stroke();
      }
    // 目の柄
    g.strokeStyle = shade(color, -0.2);
    g.lineWidth = 5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 12, -52);
      g.lineTo(s * 18, -78);
      g.stroke();
      g.fillStyle = '#fff';
      ell(g, s * 18, -82, 8, 8);
      g.fillStyle = '#1c1730';
      ell(g, s * 18, -80, 3.5, 3.5);
      // 半分閉じたまぶた
      g.fillStyle = shade(color, -0.1);
      g.beginPath();
      g.arc(s * 18, -82, 8.5, Math.PI, 0);
      g.fill();
    }
    // 甲羅
    const sg = g.createLinearGradient(0, -64, 0, -10);
    sg.addColorStop(0, shade(color, 0.15));
    sg.addColorStop(1, shade(color, -0.35));
    g.fillStyle = sg;
    ell(g, 0, -36, 50, 28);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    ell(g, -10, -48, 26, 9);
    // フジツボと海藻
    g.fillStyle = '#e9e2d4';
    for (const [x, y, r] of [[-28, -42, 5], [-20, -30, 3.5], [30, -40, 4]]) {
      ell(g, x, y, r, r);
      g.fillStyle = '#9a8f80';
      ell(g, x, y, r * 0.4, r * 0.4);
      g.fillStyle = '#e9e2d4';
    }
    g.strokeStyle = '#4fae7a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(4, -62);
    for (let i = 1; i <= 5; i++) g.lineTo(4 + i * 6 + Math.sin(t / 300 + i) * 3, -62 + i * 9);
    g.stroke();
    // はさみ（溜めで上がる）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 46, -44);
      g.rotate(s * (-0.2 - 0.9 * up));
      g.fillStyle = shade(color, -0.05);
      ell(g, s * 10, -8, 10, 14);
      g.translate(s * 14, -30);
      g.fillStyle = shade(color, 0.1);
      ell(g, 0, 0, 17, 20);
      g.fillStyle = 'rgba(20,10,40,0.85)';
      g.beginPath();
      g.moveTo(s * -2, -20);
      g.lineTo(s * 4, 2);
      g.lineTo(s * 12, -18);
      g.fill();
      g.restore();
    }
    bubbles(g, t, -10, -70, 3);
  },

  bubblefish(g, t, ws, color) {
    const swell = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = -76 + Math.sin(t / 460) * 8;
    const R = 54 + 12 * swell;
    bubbles(g, t, 0, fy - R, 4);
    // 泡の中の魚
    g.save();
    g.translate(0, fy);
    g.rotate(Math.sin(t / 700) * 0.08);
    // 尾びれ
    g.fillStyle = shade(color, -0.2);
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(-44, -16 + Math.sin(t / 150) * 4);
    g.lineTo(-44, 16 + Math.sin(t / 150) * 4);
    g.closePath();
    g.fill();
    // 胴（溜めでふくらむ）
    const br = 28 + 8 * swell;
    const fg = g.createRadialGradient(-6, -10, 4, 0, 0, br);
    fg.addColorStop(0, shade(color, 0.35));
    fg.addColorStop(1, shade(color, -0.2));
    g.fillStyle = fg;
    ell(g, 0, 0, br, br * 0.92);
    // とげ（ふくらむと出る）
    if (swell > 0.2) {
      g.fillStyle = shade(color, -0.35);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.beginPath();
        g.moveTo(Math.cos(a - 0.12) * br, Math.sin(a - 0.12) * br);
        g.lineTo(Math.cos(a) * (br + 8 * swell), Math.sin(a) * (br + 8 * swell));
        g.lineTo(Math.cos(a + 0.12) * br, Math.sin(a + 0.12) * br);
        g.fill();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    ell(g, 0, 10, br * 0.6, br * 0.4);
    // ひれ
    g.fillStyle = shade(color, 0.15);
    ell(g, -2, br * 0.55, 8, 5, 0.6);
    // 目と口
    g.fillStyle = '#fff';
    ell(g, 12, -6, 9, 9);
    g.fillStyle = '#1c1730';
    ell(g, 14, -5, 4.5, 4.5);
    g.fillStyle = '#fff';
    ell(g, 15, -7, 1.6, 1.6);
    g.fillStyle = '#d95b7a';
    ell(g, br - 2, 6, 4, 4);
    g.restore();
    // 泡の膜
    g.save();
    g.strokeStyle = 'rgba(220,250,255,0.85)';
    g.lineWidth = 3;
    g.fillStyle = 'rgba(160,230,255,0.12)';
    g.beginPath();
    g.arc(0, fy, R, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, fy, R - 9, -2.5, -1.7);
    g.stroke();
    g.restore();
  },

  anchorghost(g, t, ws, color) {
    const fy = -66 + Math.sin(t / 500) * 7;
    const pull = ws?.phase === 'windup' ? ws.k : 0;
    // いかり（地面）
    g.save();
    g.translate(44, -6);
    g.strokeStyle = '#59647a';
    g.fillStyle = '#59647a';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -56);
    g.lineTo(0, -4);
    g.moveTo(-14, -44);
    g.lineTo(14, -44);
    g.stroke();
    g.beginPath();
    g.arc(0, -22, 20, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 20, -26);
      g.lineTo(s * 24, -16);
      g.lineTo(s * 14, -18);
      g.fill();
    }
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, -62, 6, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    // くさり
    g.strokeStyle = '#8b96ab';
    g.lineWidth = 3;
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      const x = 10 + k * 34;
      const y = fy + 24 + (-68 - fy - 24 + 6) * k + Math.sin(k * Math.PI) * (16 - 14 * pull);
      g.beginPath();
      g.ellipse(x, y, 4, 6, i % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      g.stroke();
    }
    // 幽霊
    g.save();
    g.globalAlpha = 0.9;
    const gg = g.createLinearGradient(0, fy - 50, 0, fy + 40);
    gg.addColorStop(0, shade(color, 0.3));
    gg.addColorStop(1, shade(color, -0.25));
    g.fillStyle = gg;
    g.beginPath();
    g.moveTo(-36, fy + 26);
    g.lineTo(-36, fy - 10);
    g.arc(0, fy - 10, 36, Math.PI, 0);
    g.lineTo(36, fy + 26);
    for (let i = 1; i <= 4; i++) g.quadraticCurveTo(36 - i * 18 + 9, fy + 40 + Math.sin(t / 220 + i) * 5, 36 - i * 18, fy + 26);
    g.closePath();
    g.fill();
    g.restore();
    // 腕（くさりを持つ）
    g.fillStyle = shade(color, 0.1);
    ell(g, 22, fy + 14, 9, 6, -0.4);
    ell(g, -30, fy + 8, 8, 6, 0.5);
    // 顔
    g.fillStyle = '#26304a';
    for (const s of [-1, 1]) ell(g, s * 13, fy - 14, 7, 10 - 3 * pull);
    g.fillStyle = '#bfefff';
    for (const s of [-1, 1]) ell(g, s * 13 + 2, fy - 17, 2, 2);
    g.strokeStyle = '#26304a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-9, fy + 6);
    g.quadraticCurveTo(-4, fy + 2, 0, fy + 6);
    g.quadraticCurveTo(4, fy + 10, 9, fy + 6);
    g.stroke();
  },

  tideeel(g, t, ws, color) {
    const draw = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // 水の輪
    g.strokeStyle = 'rgba(160,230,255,0.7)';
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const k = (t / 1600 + i / 3) % 1;
      g.globalAlpha = 1 - k;
      g.beginPath();
      g.ellipse(0, -4, 30 + 40 * k, 8 + 8 * k, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#1c4a6a';
    ell(g, 0, -4, 34, 9);
    // 体（S字。溜めで頭を引く）
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24;
      pts.push({
        x: Math.sin(s * Math.PI * 1.6 + t / 420) * 30 * s - 18 * draw * s * s,
        y: -s * (128 + 10 * draw),
        r: 21 - 7 * s,
      });
    }
    g.save();
    g.beginPath();
    g.rect(-200, -400, 400, 396);
    g.clip();
    // 背びれ
    g.fillStyle = 'rgba(160,255,230,0.45)';
    g.beginPath();
    g.moveTo(pts[4].x - pts[4].r, pts[4].y);
    for (let i = 4; i <= 22; i++) g.lineTo(pts[i].x - pts[i].r - 9 - 3 * Math.sin(t / 120 + i), pts[i].y);
    for (let i = 22; i >= 4; i--) g.lineTo(pts[i].x - pts[i].r + 2, pts[i].y);
    g.fill();
    for (const p of pts) {
      g.fillStyle = shade(color, -0.25);
      ell(g, p.x, p.y, p.r, p.r);
    }
    for (const p of pts) {
      g.fillStyle = shade(color, 0.05);
      ell(g, p.x + p.r * 0.25, p.y, p.r * 0.7, p.r * 0.8);
    }
    // 光る点
    for (let i = 3; i < 22; i += 3) {
      const p = pts[i];
      g.save();
      glow(g, '#bfffee', 8);
      g.fillStyle = `rgba(210,255,240,${0.6 + 0.4 * Math.sin(t / 200 + i)})`;
      ell(g, p.x - p.r * 0.3, p.y, 3, 3);
      g.restore();
    }
    g.restore();
    // 穴の手前の縁
    g.strokeStyle = 'rgba(160,230,255,0.85)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, -4, 34, 9, 0, 0.05 * Math.PI, 0.95 * Math.PI);
    g.stroke();
    // 頭
    const h = pts[24];
    g.save();
    g.translate(h.x, h.y - 6);
    g.rotate(-0.25 - 0.3 * draw);
    g.fillStyle = shade(color, -0.1);
    ell(g, 6, 0, 26, 16);
    g.fillStyle = shade(color, 0.25);
    ell(g, 10, 6, 18, 8);
    g.fillStyle = '#ffe27a';
    g.beginPath();
    g.moveTo(4, -6);
    g.lineTo(18, -9);
    g.lineTo(14, -2);
    g.closePath();
    g.fill();
    g.fillStyle = '#1c1730';
    ell(g, 13, -6, 2, 2);
    g.strokeStyle = '#123';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(14, 6);
    g.lineTo(30, 4 + 5 * draw);
    g.stroke();
    g.restore();
  },

  buoyknight(g, t, ws, color) {
    const lift = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    g.rotate(Math.sin(t / 760) * 0.07);
    // おもり
    g.fillStyle = '#3c4458';
    rr(g, -16, -16, 32, 16, 5);
    g.fill();
    // 槍（右）
    g.save();
    g.translate(46, -52);
    g.rotate(-0.1 + 0.5 * lift);
    g.fillStyle = '#8a6a44';
    g.fillRect(-3, -70, 6, 110);
    g.fillStyle = '#dfe6f2';
    g.beginPath();
    g.moveTo(-8, -70);
    g.lineTo(0, -96);
    g.lineTo(8, -70);
    g.fill();
    g.restore();
    // 浮き輪の盾（左）
    g.save();
    g.translate(-50, -56);
    g.lineWidth = 12;
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = i % 2 ? '#ffffff' : '#ff5a5a';
      g.beginPath();
      g.arc(0, 0, 22, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2);
      g.stroke();
    }
    g.restore();
    // 胴（しま模様の浮き）
    g.save();
    g.beginPath();
    g.ellipse(0, -62, 42, 50, 0, 0, Math.PI * 2);
    g.clip();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#fff4e6' : color;
      g.fillRect(-50, -112 + i * 17, 100, 17);
    }
    const sh = g.createLinearGradient(-42, 0, 42, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.25)');
    sh.addColorStop(0.45, 'rgba(255,255,255,0.15)');
    sh.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = sh;
    g.fillRect(-50, -112, 100, 100);
    g.restore();
    // かぶと
    g.fillStyle = '#9aa6bd';
    g.beginPath();
    g.arc(0, -104, 26, Math.PI, 0);
    g.lineTo(26, -96);
    g.lineTo(-26, -96);
    g.fill();
    g.fillStyle = '#1a1830';
    g.fillRect(-18, -108, 36, 6);
    g.save();
    glow(g, '#ffd166', 8 + 8 * lift);
    g.fillStyle = '#ffd166';
    for (const s of [-1, 1]) g.fillRect(s * 9 - 4, -107, 8, 4);
    g.restore();
    // 鐘（頭の上でゆれる）
    g.strokeStyle = '#6b7488';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-10, -128);
    g.lineTo(0, -144);
    g.lineTo(10, -128);
    g.stroke();
    g.save();
    g.translate(0, -142);
    g.rotate(Math.sin(t / 300) * 0.4);
    g.fillStyle = '#f2c14e';
    g.beginPath();
    g.moveTo(-8, 12);
    g.quadraticCurveTo(-8, 0, 0, 0);
    g.quadraticCurveTo(8, 0, 8, 12);
    g.closePath();
    g.fill();
    g.fillStyle = '#b8862b';
    ell(g, 0, 13, 2.5, 2.5);
    g.restore();
  },

  ghostcaptain(g, t, ws, color) {
    const fy = -18 + Math.sin(t / 560) * 6;
    const raise = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // すその霧
    g.save();
    g.globalAlpha = 0.75;
    const mg = g.createLinearGradient(0, fy - 70, 0, fy + 10);
    mg.addColorStop(0, shade(color, 0));
    mg.addColorStop(1, 'rgba(176,224,255,0)');
    g.fillStyle = mg;
    g.beginPath();
    g.moveTo(-40, fy - 70);
    g.quadraticCurveTo(-56, fy - 20, -30 + Math.sin(t / 300) * 6, fy + 10);
    g.quadraticCurveTo(0, fy - 10, 30 + Math.sin(t / 340) * 6, fy + 10);
    g.quadraticCurveTo(56, fy - 20, 40, fy - 70);
    g.fill();
    g.restore();
    // コート
    const cg = g.createLinearGradient(0, fy - 120, 0, fy - 40);
    cg.addColorStop(0, '#34477a');
    cg.addColorStop(1, '#1f2b52');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(-26, fy - 118);
    g.lineTo(-46, fy - 50);
    g.quadraticCurveTo(0, fy - 36, 46, fy - 50);
    g.lineTo(26, fy - 118);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ell(g, s * 9, fy - 100 + i * 16, 3, 3);
    // 肩章
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffd166';
      ell(g, s * 30, fy - 116, 12, 5);
    }
    // 羅針盤（左手）
    g.save();
    glow(g, '#8fffe0', 14);
    g.fillStyle = '#c9a54a';
    ell(g, -50, fy - 70, 14, 14);
    g.fillStyle = '#e8fff8';
    ell(g, -50, fy - 70, 10, 10);
    g.restore();
    g.save();
    g.translate(-50, fy - 70);
    g.rotate(t / 400);
    g.fillStyle = '#e8475a';
    g.beginPath();
    g.moveTo(0, -9);
    g.lineTo(3, 0);
    g.lineTo(-3, 0);
    g.fill();
    g.restore();
    // かぎ爪（右手。溜めで上がる）
    g.save();
    g.translate(36, fy - 100);
    g.rotate(0.5 - 1.3 * raise);
    g.fillStyle = '#273766';
    ell(g, 16, 0, 20, 10);
    g.strokeStyle = '#d6dde8';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(34, 0);
    g.lineTo(44, 0);
    g.arc(44, 10, 10, -Math.PI / 2, Math.PI * 0.7);
    g.stroke();
    g.restore();
    // 顔とひげの霧
    g.fillStyle = '#dff3ff';
    ell(g, 0, fy - 136, 22, 22);
    g.fillStyle = 'rgba(223,243,255,0.85)';
    for (let i = 0; i < 5; i++) ell(g, -16 + i * 8, fy - 118 + Math.sin(t / 250 + i) * 2 + (i % 2) * 4, 8, 10);
    g.save();
    glow(g, '#7fe8ff', 10);
    g.fillStyle = '#7fe8ff';
    for (const s of [-1, 1]) ell(g, s * 8, fy - 138, 4.5, 3 + 2 * raise);
    g.restore();
    // 三角帽
    g.fillStyle = '#18203f';
    g.beginPath();
    g.moveTo(-40, fy - 148);
    g.quadraticCurveTo(0, fy - 186, 40, fy - 148);
    g.quadraticCurveTo(0, fy - 160, -40, fy - 148);
    g.fill();
    g.strokeStyle = '#ffd166';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-40, fy - 148);
    g.quadraticCurveTo(0, fy - 160, 40, fy - 148);
    g.stroke();
    // いかりの紋
    g.strokeStyle = '#ffd166';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, fy - 174);
    g.lineTo(0, fy - 160);
    g.moveTo(-5, fy - 170);
    g.lineTo(5, fy - 170);
    g.arc(0, fy - 164, 5, 0.1 * Math.PI, 0.9 * Math.PI);
    g.stroke();
  },
};

// 大きい絵を帯にかからない高さに収める
const SCALE = { sleepmoth: 0.92, slumberwolf: 0.9, hummingwitch: 0.8, buoyknight: 0.88, ghostcaptain: 0.72 };
const HEIGHT = { dozelamb: 100, hushowl: 134, sleepmoth: 150, pillowcap: 112, slumberwolf: 150, hummingwitch: 175, drowncrab: 90, bubblefish: 140, anchorghost: 130, tideeel: 150, buoyknight: 155, ghostcaptain: 200 };

// id の絵を描く（足元が原点）。見つからなければ楕円
export function drawEnemyArt(g, id, t, ws, color) {
  const wild = /_x$/.test(id);
  const base = wild ? id.slice(0, -2) : id;
  const fn = ENEMY_ART[base] || ENEMY_ART.generic;
  const sc = SCALE[base] || 1;
  g.save();
  g.scale(sc, sc);
  if (wild) wildAura(g, t, HEIGHT[base] || 130);
  fn(g, t, ws, color);
  g.restore();
}
