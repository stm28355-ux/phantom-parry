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
// 歯車（rot で回る。hole で真ん中に穴）
function gear(g, x, y, r, teeth, rot, color, hole) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 ? r * 0.8 : r;
    g.arc(0, 0, rad, a0, a1);
  }
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.beginPath();
  g.arc(-r * 0.2, -r * 0.2, r * 0.45, 0, Math.PI * 2);
  g.fill();
  if (hole) {
    g.fillStyle = shade(color, -0.5);
    g.beginPath();
    g.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
// 雪の結晶（絵の模様）
function snowflakeArt(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = g.fillStyle;
  g.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(-r, 0);
    g.lineTo(r, 0);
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

  // ── 地域3 クロックタワー ──
  gearmouse(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const bob = Math.sin(t / 260) * 2;
    // しっぽ
    g.strokeStyle = shade(color, -0.35);
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-30, -18);
    g.bezierCurveTo(-66, -14, -70, -52, -48, -60);
    g.stroke();
    // 背中のねじ（回る）
    g.save();
    g.translate(0, -76 + bob);
    g.fillStyle = '#b8862b';
    g.fillRect(-3, 0, 6, 12);
    g.scale(Math.cos(t / 300), 1);
    g.fillStyle = '#e6b84f';
    ell(g, -11, -4, 10, 7);
    ell(g, 11, -4, 10, 7);
    g.fillStyle = '#7a5a20';
    ell(g, -11, -4, 4, 3);
    ell(g, 11, -4, 4, 3);
    g.restore();
    // 足
    g.fillStyle = shade(color, -0.45);
    ell(g, -18, -4, 11, 6);
    ell(g, 18, -4, 11, 6);
    // 胴
    const bg = g.createRadialGradient(-12, -54 + bob, 6, 0, -36 + bob, 48);
    bg.addColorStop(0, shade(color, 0.45));
    bg.addColorStop(1, shade(color, -0.15));
    g.fillStyle = bg;
    ell(g, 0, -36 + bob, 40, 32);
    g.fillStyle = shade(color, 0.6);
    ell(g, 0, -26 + bob, 22, 16);
    // 耳
    for (const s of [-1, 1]) {
      g.fillStyle = shade(color, -0.05);
      ell(g, s * 26, -70 + bob, 17, 16);
      g.fillStyle = '#f3b8c8';
      ell(g, s * 26, -69 + bob, 10, 9);
    }
    // 顔
    sleepyEyes(g, 11, -48 + bob, 5, '#3a2a14');
    blush(g, 20, -40 + bob, 5);
    g.fillStyle = '#e88aa0';
    ell(g, 0, -42 + bob, 4, 3);
    g.strokeStyle = 'rgba(80,60,30,0.6)';
    g.lineWidth = 1.2;
    for (const s of [-1, 1])
      for (const dy of [-2, 2]) {
        g.beginPath();
        g.moveTo(s * 8, -41 + bob + dy);
        g.lineTo(s * 24, -43 + bob + dy * 2);
        g.stroke();
      }
    // 抱えた歯車（溜めで頭の上へ）
    gear(g, 30 - 30 * up, -30 - 66 * up + bob, 17, 10, t / 400, '#d9a441', true);
    g.fillStyle = shade(color, 0.2);
    ell(g, 22 - 26 * up, -30 - 54 * up + bob, 7, 6);
  },

  tickbat(g, t, ws, color) {
    const flap = Math.sin(t / 120);
    const spread = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const hy = -78 + Math.sin(t / 420) * 6;
    // ふりこ（下でゆれる）
    g.save();
    g.translate(0, hy + 26);
    g.rotate(Math.sin(t / 500) * 0.5);
    g.strokeStyle = '#b8862b';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 44);
    g.stroke();
    g.fillStyle = '#e6b84f';
    ell(g, 0, 50, 9, 9);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    ell(g, -3, 47, 3, 3);
    g.restore();
    // 羽
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 26, hy - 4);
      g.scale(s, 1);
      g.rotate(-0.2 - 0.35 * flap - 0.5 * spread);
      const wg = g.createLinearGradient(0, -30, 70, 20);
      wg.addColorStop(0, shade(color, -0.2));
      wg.addColorStop(1, shade(color, -0.55));
      g.fillStyle = wg;
      g.beginPath();
      g.moveTo(0, -12);
      g.quadraticCurveTo(40, -46, 74, -22);
      g.quadraticCurveTo(62, -12, 64, 2);
      g.quadraticCurveTo(50, -6, 44, 8);
      g.quadraticCurveTo(30, -2, 22, 14);
      g.quadraticCurveTo(10, 4, 0, 10);
      g.closePath();
      g.fill();
      g.strokeStyle = shade(color, 0.25);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(2, -6);
      g.lineTo(64, -16);
      g.moveTo(2, -2);
      g.lineTo(44, 4);
      g.stroke();
      g.restore();
    }
    // 耳
    g.fillStyle = shade(color, -0.25);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 14, hy - 26);
      g.lineTo(s * 26, hy - 48);
      g.lineTo(s * 30, hy - 20);
      g.fill();
    }
    // 懐中時計の体
    g.fillStyle = '#b8862b';
    ell(g, 0, hy, 32, 32);
    g.fillStyle = '#e6b84f';
    ell(g, 0, hy, 29, 29);
    const fg = g.createRadialGradient(-8, hy - 10, 4, 0, hy, 26);
    fg.addColorStop(0, '#fffaf0');
    fg.addColorStop(1, '#e8dcc0');
    g.fillStyle = fg;
    ell(g, 0, hy, 25, 25);
    g.fillStyle = '#7a6a4a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(g, Math.cos(a) * 20, hy + Math.sin(a) * 20, i % 3 ? 1.2 : 2.2, i % 3 ? 1.2 : 2.2);
    }
    // 針
    g.strokeStyle = '#3a2a14';
    g.lineCap = 'round';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, hy);
    g.lineTo(Math.cos(t / 900) * 15, hy + Math.sin(t / 900) * 15);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, hy);
    g.lineTo(Math.cos(t / 160) * 19, hy + Math.sin(t / 160) * 19);
    g.stroke();
    // 顔（文字盤の上の方）
    sleepyEyes(g, 9, hy - 8, 4, '#3a2a14');
    blush(g, 15, hy - 1, 4);
    g.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 4 - 2, hy + 4);
      g.lineTo(s * 4 + 2, hy + 4);
      g.lineTo(s * 4, hy + 9);
      g.fill();
    }
  },

  chimegolem(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // 足
    g.fillStyle = '#6a6070';
    rr(g, -36, -14, 24, 14, 5);
    g.fill();
    rr(g, 12, -14, 24, 14, 5);
    g.fill();
    // 腕（石の振り子。溜めで上がる）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 44, -78);
      g.rotate(s * (0.25 + 1.6 * up) + Math.sin(t / 600) * 0.06 * s);
      g.fillStyle = '#7d7488';
      rr(g, -9, 0, 18, 40, 8);
      g.fill();
      g.fillStyle = '#b8862b';
      g.fillRect(-10, 16, 20, 5);
      g.fillStyle = '#958aa3';
      ell(g, 0, 50, 16, 14);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      ell(g, -5, 45, 6, 5);
      g.restore();
    }
    // 鐘の体
    const bg = g.createLinearGradient(-48, 0, 48, 0);
    bg.addColorStop(0, shade(color, -0.45));
    bg.addColorStop(0.35, shade(color, 0.35));
    bg.addColorStop(0.6, color);
    bg.addColorStop(1, shade(color, -0.55));
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-50, -14);
    g.bezierCurveTo(-46, -50, -38, -104, 0, -110);
    g.bezierCurveTo(38, -104, 46, -50, 50, -14);
    g.closePath();
    g.fill();
    g.fillStyle = shade(color, -0.3);
    rr(g, -54, -20, 108, 10, 5);
    g.fill();
    g.fillStyle = shade(color, 0.5);
    g.fillRect(-40, -22, 80, 2);
    // てっぺんの輪
    g.strokeStyle = shade(color, -0.35);
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, -114, 8, Math.PI, 0);
    g.stroke();
    // 顔
    sleepyEyes(g, 14, -66, 6, '#3a2a14');
    blush(g, 24, -56, 6);
    g.fillStyle = '#3a2a14';
    ell(g, 0, -48, 5 + 3 * up, 4 + 4 * up);
    // ひび（石）
    g.strokeStyle = 'rgba(60,40,20,0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-30, -84);
    g.lineTo(-24, -76);
    g.lineTo(-28, -68);
    g.stroke();
  },

  clockknight(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const sway = Math.sin(t / 700) * 0.03;
    g.rotate(sway);
    // マント
    const cg = g.createLinearGradient(0, -120, 0, 0);
    cg.addColorStop(0, '#5a2a4a');
    cg.addColorStop(1, '#2a1430');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(-30, -108);
    g.quadraticCurveTo(-56, -40, -48, 0);
    g.lineTo(48, 0);
    g.quadraticCurveTo(56, -40, 30, -108);
    g.closePath();
    g.fill();
    // 脚
    g.fillStyle = '#4a5068';
    rr(g, -24, -40, 18, 40, 5);
    g.fill();
    rr(g, 6, -40, 18, 40, 5);
    g.fill();
    // 胴よろい
    const ag = g.createLinearGradient(-34, 0, 34, 0);
    ag.addColorStop(0, '#3a4058');
    ag.addColorStop(0.4, '#8c96b4');
    ag.addColorStop(1, '#2a3044');
    g.fillStyle = ag;
    rr(g, -32, -112, 64, 76, 14);
    g.fill();
    g.fillStyle = color;
    g.fillRect(-32, -60, 64, 7);
    // 長針の剣（右。溜めで振りかぶる）
    g.save();
    g.translate(36, -84);
    g.rotate(0.35 - 2.0 * up);
    g.fillStyle = '#6a4a20';
    g.fillRect(-3, -4, 6, 18);
    g.fillStyle = color;
    g.fillRect(-12, -8, 24, 5);
    const sg = g.createLinearGradient(-6, 0, 6, 0);
    sg.addColorStop(0, '#f4f6ff');
    sg.addColorStop(1, '#8f9cc0');
    g.fillStyle = sg;
    g.beginPath();
    g.moveTo(-5, -8);
    g.lineTo(-7, -70);
    g.lineTo(0, -96);
    g.lineTo(7, -70);
    g.lineTo(5, -8);
    g.closePath();
    g.fill();
    g.fillStyle = color;
    ell(g, 0, -72, 6, 6);
    g.restore();
    // 文字盤の盾（左）
    g.save();
    g.translate(-44, -70);
    g.fillStyle = shade(color, -0.35);
    ell(g, 0, 0, 30, 30);
    g.fillStyle = '#f6eed8';
    ell(g, 0, 0, 25, 25);
    g.fillStyle = '#5a4a2a';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(Math.cos(a) * 20 - 1.5, Math.sin(a) * 20 - 1.5, 3, 3);
    }
    g.strokeStyle = '#3a2a14';
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(t / 1200) * 13, Math.sin(t / 1200) * 13);
    g.moveTo(0, 0);
    g.lineTo(Math.cos(t / 200) * 19, Math.sin(t / 200) * 19);
    g.stroke();
    g.restore();
    // かぶと
    const hg = g.createLinearGradient(-22, -150, 22, -112);
    hg.addColorStop(0, '#a8b2d0');
    hg.addColorStop(1, '#4a5270');
    g.fillStyle = hg;
    g.beginPath();
    g.arc(0, -126, 22, Math.PI, 0);
    g.lineTo(22, -110);
    g.lineTo(-22, -110);
    g.closePath();
    g.fill();
    g.fillStyle = '#14102a';
    g.fillRect(-15, -128, 30, 7);
    g.save();
    glow(g, '#ffd166', 8 + 10 * up);
    g.fillStyle = '#ffd166';
    g.fillRect(-11, -127, 7, 4);
    g.fillRect(4, -127, 7, 4);
    g.restore();
    // 羽飾り（歯車の形）
    gear(g, 0, -152, 9, 8, t / 900, color, true);
  },

  cuckoohawk(g, t, ws, color) {
    const spread = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // 鳩時計の家（後ろ）
    g.fillStyle = '#5a3a24';
    rr(g, -40, -96, 80, 82, 6);
    g.fill();
    g.fillStyle = '#7a5032';
    g.beginPath();
    g.moveTo(-54, -92);
    g.lineTo(0, -132);
    g.lineTo(54, -92);
    g.closePath();
    g.fill();
    g.fillStyle = '#3e2616';
    g.fillRect(-46, -96, 92, 6);
    // おもり（まつぼっくり）
    for (const [x, len] of [[-22, 18 + 6 * Math.sin(t / 900)], [22, 26 - 6 * Math.sin(t / 900)]]) {
      g.strokeStyle = '#b8862b';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, -14);
      g.lineTo(x, -14 + len);
      g.stroke();
      g.fillStyle = '#8a5a2a';
      ell(g, x, -8 + len, 5, 9);
    }
    // 羽
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 22, -78);
      g.scale(s, 1);
      g.rotate(-0.15 - 0.9 * spread + Math.sin(t / 240) * 0.08);
      const wg = g.createLinearGradient(0, 0, 80, 0);
      wg.addColorStop(0, color);
      wg.addColorStop(1, shade(color, -0.45));
      g.fillStyle = wg;
      g.beginPath();
      g.moveTo(0, -8);
      g.quadraticCurveTo(46, -34, 82, -10);
      g.lineTo(70, -2);
      g.lineTo(78, 6);
      g.lineTo(62, 10);
      g.lineTo(66, 18);
      g.lineTo(46, 16);
      g.quadraticCurveTo(20, 18, 0, 10);
      g.closePath();
      g.fill();
      g.restore();
    }
    // 体（扉から乗り出す）
    const bg = g.createRadialGradient(-8, -84, 6, 0, -72, 40);
    bg.addColorStop(0, shade(color, 0.4));
    bg.addColorStop(1, shade(color, -0.2));
    g.fillStyle = bg;
    ell(g, 0, -70, 28, 34);
    g.fillStyle = '#fff1dc';
    ell(g, 0, -60, 16, 20);
    g.strokeStyle = shade(color, -0.1);
    g.lineWidth = 1.5;
    for (let r = 0; r < 3; r++) {
      g.beginPath();
      g.arc(0, -70 + r * 9, 9, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
    }
    // 頭
    g.fillStyle = shade(color, 0.1);
    ell(g, 0, -108, 22, 20);
    g.fillStyle = shade(color, -0.25);
    g.beginPath();
    g.moveTo(-10, -126);
    g.lineTo(-2, -142);
    g.lineTo(4, -126);
    g.lineTo(12, -138);
    g.lineTo(14, -122);
    g.fill();
    // 目（半分閉じ・鋭い）
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff6c8';
      ell(g, s * 9, -110, 6, 5 - 2 * (1 - spread));
      g.fillStyle = '#2a1408';
      ell(g, s * 9, -110, 2.5, 2.5 - (1 - spread));
      g.strokeStyle = '#2a1408';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(s * 3, -116);
      g.lineTo(s * 15, -113);
      g.stroke();
    }
    // くちばし（溜めで開く）
    g.fillStyle = '#ffcf5a';
    g.beginPath();
    g.moveTo(-6, -102);
    g.lineTo(6, -102);
    g.lineTo(0, -92 + 2 * spread);
    g.fill();
    g.fillStyle = '#e8a83a';
    g.beginPath();
    g.moveTo(-5, -100 + 3 * spread);
    g.lineTo(5, -100 + 3 * spread);
    g.lineTo(0, -94 + 5 * spread);
    g.fill();
    // 扉（開いている）
    g.fillStyle = '#7a5032';
    g.save();
    g.translate(-30, -46);
    g.scale(0.4, 1);
    rr(g, -12, -24, 24, 40, 4);
    g.fill();
    g.restore();
    g.fillStyle = '#ffd166';
    ell(g, 0, -20, 6, 6);
  },

  timekeeper(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 900) * 4;
    // 後ろの大きな文字盤（光る）
    g.save();
    g.translate(0, -170 + fy);
    glow(g, '#ffe9a8', 30 + 20 * up);
    g.fillStyle = 'rgba(255,233,168,0.25)';
    ell(g, 0, 0, 92, 92);
    g.shadowBlur = 0;
    g.fillStyle = '#b8862b';
    ell(g, 0, 0, 84, 84);
    const dg = g.createRadialGradient(-20, -24, 10, 0, 0, 80);
    dg.addColorStop(0, '#fffaf0');
    dg.addColorStop(1, '#e8d8b0');
    g.fillStyle = dg;
    ell(g, 0, 0, 77, 77);
    g.fillStyle = '#6a5228';
    g.font = font(15, 800);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      g.fillText(ROMAN[i], Math.cos(a) * 62, Math.sin(a) * 62);
    }
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.strokeStyle = '#3a2a14';
    g.lineCap = 'round';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(t / 3000 - 1) * 38, Math.sin(t / 3000 - 1) * 38);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(t / 500) * 56, Math.sin(t / 500) * 56);
    g.stroke();
    g.fillStyle = '#b8862b';
    ell(g, 0, 0, 6, 6);
    g.restore();
    // ローブ
    const rg = g.createLinearGradient(0, -170, 0, 0);
    rg.addColorStop(0, '#3a2c6a');
    rg.addColorStop(1, '#1c1438');
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(-30, -150 + fy);
    g.quadraticCurveTo(-64, -60, -60, 0);
    g.quadraticCurveTo(0, 10, 60, 0);
    g.quadraticCurveTo(64, -60, 30, -150 + fy);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,233,168,0.8)';
    for (const [x, y, r] of [[-30, -40, 3], [24, -70, 2.5], [-14, -100, 2], [36, -24, 2], [-44, -12, 2.5]]) star(g, x, y + fy * 0.5, r);
    // 砂時計の帯
    g.fillStyle = color;
    g.fillRect(-36, -84 + fy, 72, 7);
    g.save();
    g.translate(0, -80 + fy);
    g.fillStyle = '#b8862b';
    g.fillRect(-9, -12, 18, 3);
    g.fillRect(-9, 9, 18, 3);
    g.fillStyle = 'rgba(220,240,255,0.7)';
    g.beginPath();
    g.moveTo(-7, -9);
    g.lineTo(7, -9);
    g.lineTo(0, 0);
    g.lineTo(7, 9);
    g.lineTo(-7, 9);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd98a';
    g.beginPath();
    g.moveTo(-4, 9);
    g.lineTo(4, 9);
    g.lineTo(0, 4);
    g.fill();
    g.restore();
    // 鍵の杖（右。溜めで掲げる）
    g.save();
    g.translate(48, -96 + fy);
    g.rotate(0.15 - 0.5 * up);
    g.fillStyle = '#d9a441';
    g.fillRect(-3.5, -40 - 30 * up, 7, 130);
    g.strokeStyle = '#ffd98a';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, -56 - 30 * up, 15, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#d9a441';
    g.fillRect(3, 70, 14, 6);
    g.fillRect(3, 80, 10, 6);
    g.restore();
    // フード
    g.fillStyle = '#2a1f52';
    g.beginPath();
    g.moveTo(-34, -132 + fy);
    g.quadraticCurveTo(-34, -186 + fy, 0, -190 + fy);
    g.quadraticCurveTo(34, -186 + fy, 34, -132 + fy);
    g.quadraticCurveTo(0, -122 + fy, -34, -132 + fy);
    g.fill();
    // 顔とひげ
    g.fillStyle = '#f3e2c8';
    ell(g, 0, -150 + fy, 20, 22);
    g.fillStyle = '#f6f2ff';
    g.beginPath();
    g.moveTo(-18, -146 + fy);
    g.quadraticCurveTo(-20, -104 + fy, 0, -96 + fy);
    g.quadraticCurveTo(20, -104 + fy, 18, -146 + fy);
    g.quadraticCurveTo(0, -136 + fy, -18, -146 + fy);
    g.fill();
    g.fillStyle = '#e6e0f4';
    for (const s of [-1, 1]) ell(g, s * 10, -160 + fy, 9, 3);
    sleepyEyes(g, 8, -153 + fy, 4.5, '#5a4a6a');
    // 目の下のくま（眠れない番人）
    g.strokeStyle = 'rgba(140,110,170,0.5)';
    g.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * 8, -147 + fy, 5, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
    }
  },

  // ── 地域4 スノウグローブ ──
  frostbunny(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const hop = Math.abs(Math.sin(t / 240)) * 8 + 10 * up;
    // 影の上で跳ねる
    g.save();
    g.translate(0, -hop);
    // 足
    g.fillStyle = shade(color, -0.12);
    ell(g, -16, -6, 14, 7);
    ell(g, 16, -6, 14, 7);
    // 耳（溜めで立つ）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 12, -66);
      g.rotate(s * (0.35 - 0.3 * up));
      g.fillStyle = color;
      ell(g, 0, -26, 10, 28);
      g.fillStyle = '#ffc6d8';
      ell(g, 0, -24, 5, 20);
      g.restore();
    }
    // 体
    const bg = g.createRadialGradient(-10, -46, 6, 0, -36, 44);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, shade(color, -0.15));
    g.fillStyle = bg;
    ell(g, 0, -36, 36, 32);
    // しっぽ
    g.fillStyle = '#ffffff';
    ell(g, 30, -22, 9, 9);
    // マフラー
    g.fillStyle = '#7fb3ff';
    rr(g, -24, -30, 48, 9, 4);
    g.fill();
    g.fillRect(10, -24, 8, 16);
    // 顔
    sleepyEyes(g, 11, -46, 5, '#3a3a5a');
    blush(g, 20, -38, 5);
    g.fillStyle = '#ff9fb8';
    ell(g, 0, -40, 3.5, 2.5);
    // 雪の粒
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 4; i++) {
      const k = (t / 1500 + i / 4) % 1;
      ell(g, -30 + i * 20, -80 + k * 70, 2, 2);
    }
    g.restore();
  },

  snowman(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const ball = (x, y, r) => {
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(1, shade(color, -0.22));
      g.fillStyle = gr;
      ell(g, x, y, r, r * 0.95);
    };
    ball(0, -32, 36);
    ball(0, -86, 26);
    // 枝の腕（右で雪玉を構える）
    g.strokeStyle = '#6a4a2a';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-22, -62);
    g.lineTo(-52, -78);
    g.moveTo(-42, -73);
    g.lineTo(-48, -88);
    g.stroke();
    g.save();
    g.translate(22, -62);
    g.rotate(-0.4 - 1.4 * up);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(32, -10);
    g.moveTo(22, -7);
    g.lineTo(28, -20);
    g.stroke();
    ball(36, -14, 9);
    g.restore();
    // ボタン
    g.fillStyle = '#3a3a5a';
    for (const y of [-46, -30, -14]) ell(g, 0, y, 3.5, 3.5);
    // 帽子（バケツ）
    g.fillStyle = '#5a6a9a';
    g.beginPath();
    g.moveTo(-16, -106);
    g.lineTo(-12, -128);
    g.lineTo(12, -128);
    g.lineTo(16, -106);
    g.closePath();
    g.fill();
    g.fillStyle = '#7f90c0';
    g.fillRect(-20, -108, 40, 5);
    // 顔
    sleepyEyes(g, 9, -92, 4, '#2a2a3a');
    blush(g, 15, -84, 4);
    g.fillStyle = '#ff9a3d';
    g.beginPath();
    g.moveTo(-2, -86);
    g.lineTo(14, -82);
    g.lineTo(-2, -80);
    g.closePath();
    g.fill();
    // マフラー
    g.fillStyle = '#e05a6a';
    rr(g, -22, -66, 44, 8, 4);
    g.fill();
    g.fillRect(-16, -62, 8, 18);
  },

  penguin(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    g.rotate(Math.sin(t / 330) * 0.08 - 0.25 * up);
    // 足
    g.fillStyle = '#ffb35f';
    ell(g, -12, -3, 10, 4);
    ell(g, 12, -3, 10, 4);
    // 体
    const bg = g.createLinearGradient(-36, 0, 36, 0);
    bg.addColorStop(0, shade(color, -0.35));
    bg.addColorStop(0.5, color);
    bg.addColorStop(1, shade(color, -0.45));
    g.fillStyle = bg;
    ell(g, 0, -44, 32, 44);
    g.fillStyle = '#f6f8ff';
    ell(g, 0, -36, 21, 32);
    // ひれ（溜めで広げる）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 28, -54);
      g.rotate(s * (0.3 + 1.0 * up));
      g.fillStyle = shade(color, -0.3);
      ell(g, s * 6, 18, 9, 22);
      g.restore();
    }
    // 顔
    sleepyEyes(g, 10, -64, 4.5, '#2a2a3a');
    blush(g, 17, -56, 4.5);
    g.fillStyle = '#ffb35f';
    g.beginPath();
    g.moveTo(-6, -58);
    g.lineTo(6, -58);
    g.lineTo(0, -50);
    g.fill();
    // ニット帽
    g.fillStyle = '#9fd39a';
    g.beginPath();
    g.arc(0, -80, 20, Math.PI, 0);
    g.fill();
    g.fillStyle = '#f6f8ff';
    g.fillRect(-21, -82, 42, 6);
    ell(g, 0, -102, 7, 7);
  },

  glacierbear(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const breath = Math.sin(t / 600) * 2;
    // 足
    g.fillStyle = shade(color, -0.25);
    ell(g, -26, -10, 18, 11);
    ell(g, 26, -10, 18, 11);
    // 体
    const bg = g.createRadialGradient(-16, -84, 10, 0, -60, 70);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, shade(color, -0.2));
    g.fillStyle = bg;
    ell(g, 0, -58 + breath, 56, 52);
    // 氷のよろい（肩の結晶）
    g.fillStyle = 'rgba(160,220,255,0.85)';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 30, -96);
      g.lineTo(s * 44, -128);
      g.lineTo(s * 52, -96);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(s * 40, -92);
      g.lineTo(s * 60, -112);
      g.lineTo(s * 60, -86);
      g.closePath();
      g.fill();
    }
    // 腕（溜めで広げる＝ベアハッグ）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 46, -70);
      g.rotate(s * (0.2 + 1.1 * up));
      g.fillStyle = shade(color, -0.08);
      ell(g, s * 8, 22, 16, 30);
      g.fillStyle = '#7a8aa8';
      for (let i = -1; i <= 1; i++) ell(g, s * 8 + i * 6, 48, 3, 4);
      g.restore();
    }
    // 頭
    g.fillStyle = '#ffffff';
    ell(g, 0, -110 + breath, 32, 28);
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffffff';
      ell(g, s * 24, -132 + breath, 10, 10);
      g.fillStyle = '#c8d8f0';
      ell(g, s * 24, -132 + breath, 5, 5);
    }
    g.fillStyle = '#eef4ff';
    ell(g, 0, -100 + breath, 15, 11);
    g.fillStyle = '#2a2a3a';
    ell(g, 0, -105 + breath, 5, 3.5);
    // 目（半分とじ・青く光る）
    g.save();
    glow(g, '#7fd0ff', 6 + 10 * up);
    g.fillStyle = '#7fd0ff';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 13, -116 + breath, 5, 2.5 + 1.5 * up, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    // 吐く息
    g.fillStyle = 'rgba(230,245,255,0.6)';
    const k = (t / 1600) % 1;
    ell(g, 6 + k * 20, -92 - k * 14, 6 + k * 8, 4 + k * 6);
  },

  aurorafox(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // オーロラの尾（3本、色が流れる）
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(-20, -40);
      g.rotate(-0.6 + i * 0.45 + Math.sin(t / 500 + i) * 0.12 - 0.3 * up);
      const tg = g.createLinearGradient(0, 0, -90, 0);
      const hue = (t / 30 + i * 60) % 360;
      tg.addColorStop(0, color);
      tg.addColorStop(0.6, `hsla(${hue},80%,75%,0.85)`);
      tg.addColorStop(1, `hsla(${(hue + 80) % 360},80%,80%,0)`);
      g.fillStyle = tg;
      g.beginPath();
      g.moveTo(0, -8);
      g.quadraticCurveTo(-50, -26, -96, -6);
      g.quadraticCurveTo(-50, 14, 0, 8);
      g.closePath();
      g.fill();
      g.restore();
    }
    // 足
    g.fillStyle = shade(color, -0.3);
    for (const x of [-18, -6, 10, 22]) {
      rr(g, x - 4, -22, 8, 22, 4);
      g.fill();
    }
    // 体
    const bg = g.createLinearGradient(0, -70, 0, -20);
    bg.addColorStop(0, shade(color, 0.3));
    bg.addColorStop(1, shade(color, -0.2));
    g.fillStyle = bg;
    ell(g, 4, -40, 34, 22);
    g.fillStyle = '#ffffff';
    ell(g, 14, -34, 16, 12);
    // 頭
    g.save();
    g.translate(26, -70);
    g.rotate(-0.1 - 0.2 * up);
    g.fillStyle = shade(color, 0.15);
    g.beginPath();
    g.moveTo(-18, 6);
    g.quadraticCurveTo(-20, -18, 0, -20);
    g.quadraticCurveTo(22, -18, 30, 4);
    g.quadraticCurveTo(10, 14, -18, 6);
    g.fill();
    for (const ex of [-10, 8]) {
      g.beginPath();
      g.moveTo(ex - 6, -14);
      g.lineTo(ex, -36);
      g.lineTo(ex + 6, -14);
      g.fill();
    }
    g.fillStyle = '#2a2a3a';
    ell(g, 30, 3, 3.5, 3);
    // 目（細い・きらり）
    g.strokeStyle = '#2a3a4a';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    for (const ex of [-6, 10]) {
      g.beginPath();
      g.arc(ex, -5, 4, 0.1 * Math.PI, 0.9 * Math.PI);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    star(g, 16, -12, 3 + 2 * up);
    g.restore();
    // 首の鈴
    g.fillStyle = '#ffd166';
    ell(g, 18, -50, 5, 5);
  },

  frostdoll(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 800) * 4;
    // スノウグローブ（後ろの大きなガラス玉）
    g.save();
    g.translate(0, -132 + fy * 0.5);
    const gg = g.createRadialGradient(-40, -50, 10, 0, 0, 120);
    gg.addColorStop(0, 'rgba(255,255,255,0.35)');
    gg.addColorStop(0.7, 'rgba(180,220,255,0.18)');
    gg.addColorStop(1, 'rgba(180,220,255,0.05)');
    g.fillStyle = gg;
    ell(g, 0, 0, 118, 118);
    g.strokeStyle = 'rgba(220,240,255,0.7)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 118, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 102, -2.5, -1.9);
    g.stroke();
    // 中で舞う雪（溜めで速く）
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4 + t / (900 - 600 * up);
      const r = 30 + ((i * 37) % 80);
      ell(g, Math.cos(a) * r, Math.sin(a * 1.3) * r * 0.8, 2 + (i % 3), 2 + (i % 3));
    }
    g.restore();
    // 台座
    g.fillStyle = '#6a4a8a';
    rr(g, -60, -16, 120, 16, 6);
    g.fill();
    g.fillStyle = '#d9a441';
    g.fillRect(-60, -18, 120, 4);
    // ドレス
    const dg = g.createLinearGradient(0, -120, 0, -16);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(1, color);
    g.fillStyle = dg;
    g.beginPath();
    g.moveTo(-14, -118 + fy);
    g.quadraticCurveTo(-56, -50, -60, -18);
    g.quadraticCurveTo(0, -6, 60, -18);
    g.quadraticCurveTo(56, -50, 14, -118 + fy);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(160,210,255,0.6)';
    for (let i = 0; i < 5; i++) snowflakeArt(g, -36 + i * 18, -40 - (i % 2) * 18 + fy * 0.3, 6);
    // 腕（溜めで両手を上げてグローブを揺らす）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 14, -112 + fy);
      g.rotate(s * (0.5 + 1.6 * up));
      g.fillStyle = '#f6eef8';
      rr(g, -4, 0, 8, 34, 4);
      g.fill();
      g.restore();
    }
    // 頭
    g.fillStyle = '#f9eef4';
    ell(g, 0, -134 + fy, 18, 19);
    // 髪（白銀）
    g.fillStyle = '#e8eeff';
    g.beginPath();
    g.arc(0, -138 + fy, 21, Math.PI * 1.05, Math.PI * 1.95);
    g.fill();
    for (const s of [-1, 1]) ell(g, s * 18, -122 + fy, 7, 16);
    // 冠
    g.fillStyle = '#bfe0ff';
    g.beginPath();
    g.moveTo(-14, -154 + fy);
    for (let i = 0; i <= 4; i++) {
      g.lineTo(-14 + i * 7, -154 + fy - (i % 2 ? 4 : 12));
    }
    g.lineTo(14, -154 + fy);
    g.closePath();
    g.fill();
    // 顔（ガラスの涙）
    sleepyEyes(g, 7, -134 + fy, 4, '#5a6a9a');
    blush(g, 11, -127 + fy, 3.5);
    g.fillStyle = 'rgba(160,220,255,0.9)';
    ell(g, 9, -124 + fy + ((t / 900) % 1) * 6, 2, 3);
  },
  // ── 地域5 ミラーホール ──
  shardsprite(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = -58 + Math.sin(t / 420) * 6;
    g.save();
    g.translate(0, fy);
    // ガラスの羽（薄く光る）
    for (const s of [-1, 1]) {
      g.save();
      g.rotate(s * (0.5 + 0.12 * Math.sin(t / 130)));
      const wg = g.createLinearGradient(0, 0, s * 54, -20);
      wg.addColorStop(0, 'rgba(230,245,255,0.75)');
      wg.addColorStop(1, 'rgba(190,220,255,0.15)');
      g.fillStyle = wg;
      g.beginPath();
      g.moveTo(0, -4);
      g.quadraticCurveTo(s * 44, -42, s * 56, -10);
      g.quadraticCurveTo(s * 36, 6, 0, 4);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();
    }
    // 結晶の体（ひし形、面ごとに明るさを変える）
    const R = 30;
    const faces = [
      [[0, -R * 1.35], [-R, 0], [0, 0], 0.45],
      [[0, -R * 1.35], [R, 0], [0, 0], 0.15],
      [[-R, 0], [0, R * 1.1], [0, 0], -0.05],
      [[R, 0], [0, R * 1.1], [0, 0], -0.25],
    ];
    if (up > 0) glow(g, '#bfe6ff', 20 * up);
    for (const [a, b, c, k] of faces) {
      g.fillStyle = shade(color, k);
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.lineTo(c[0], c[1]);
      g.closePath();
      g.fill();
    }
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -R * 1.35);
    g.lineTo(-R, 0);
    g.lineTo(0, R * 1.1);
    g.lineTo(R, 0);
    g.closePath();
    g.stroke();
    // 光の筋
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.moveTo(-6, -30);
    g.lineTo(-16, -8);
    g.lineTo(-12, -8);
    g.lineTo(-3, -30);
    g.fill();
    // 顔
    sleepyEyes(g, 9, -4, 4, '#3a4a7a');
    blush(g, 15, 3, 3.5);
    g.fillStyle = '#5a6a9a';
    ell(g, 0, 6, 2.5, 1.6);
    // まわりを回るかけら（溜めで寄る）
    for (let i = 0; i < 4; i++) {
      const a = t / 600 + (i * Math.PI) / 2;
      const r = 52 - 24 * up;
      g.save();
      g.translate(Math.cos(a) * r, Math.sin(a) * r * 0.45 - 4);
      g.rotate(a);
      g.fillStyle = i % 2 ? '#ffffff' : '#bfe0ff';
      g.beginPath();
      g.moveTo(0, -7);
      g.lineTo(4, 0);
      g.lineTo(0, 7);
      g.lineTo(-4, 0);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.restore();
  },

  mirrorcat(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const body = (alpha, dx) => {
      g.save();
      g.globalAlpha = alpha;
      g.translate(dx, 0);
      // しっぽ
      g.strokeStyle = shade(color, -0.1);
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(24, -14);
      g.quadraticCurveTo(52, -20 + 6 * Math.sin(t / 400), 44, -52);
      g.stroke();
      // 体
      const bg = g.createLinearGradient(-30, -70, 30, -10);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.45, color);
      bg.addColorStop(1, shade(color, -0.25));
      g.fillStyle = bg;
      ell(g, 0, -30, 30, 28);
      // 前足（溜めで右前足を上げる）
      g.fillStyle = shade(color, 0.2);
      ell(g, -12, -5, 9, 6);
      g.save();
      g.translate(12, -10 - 26 * up);
      ell(g, 0, 5, 9, 6 + 4 * up);
      g.restore();
      // 頭
      g.fillStyle = shade(color, 0.15);
      ell(g, 0, -66, 25, 21);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 22, -72);
        g.lineTo(s * 18, -98);
        g.lineTo(s * 6, -82);
        g.closePath();
        g.fill();
      }
      g.fillStyle = '#ffc6dc';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 18, -78);
        g.lineTo(s * 16, -92);
        g.lineTo(s * 10, -82);
        g.closePath();
        g.fill();
      }
      // 鏡のつや（斜めの光）
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath();
      g.moveTo(-20, -40);
      g.lineTo(-8, -54);
      g.lineTo(-2, -50);
      g.lineTo(-14, -34);
      g.closePath();
      g.fill();
      // 顔
      sleepyEyes(g, 9, -66, 4.5, '#4a3a6a');
      blush(g, 15, -59, 4);
      g.fillStyle = '#ff9fc0';
      ell(g, 0, -60, 2.5, 2);
      g.strokeStyle = '#6a5a8a';
      g.lineWidth = 1;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 10, -58);
        g.lineTo(s * 26, -60);
        g.stroke();
      }
      g.restore();
    };
    // 鏡写しの影（少しずれて薄く）
    body(0.25, -18 + 4 * Math.sin(t / 500));
    body(1, 0);
  },

  candleghost(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 600) * 5;
    g.save();
    g.translate(0, fy);
    // おばけの体（すそがゆれる）
    const bg = g.createLinearGradient(0, -110, 0, -10);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, 'rgba(230,220,255,0.75)');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-34, -60);
    g.quadraticCurveTo(-36, -104, 0, -106);
    g.quadraticCurveTo(36, -104, 34, -60);
    g.lineTo(34, -26);
    for (let i = 0; i <= 4; i++) {
      const x = 34 - i * 17;
      g.quadraticCurveTo(x - 8, -12 + 6 * Math.sin(t / 200 + i), x - 17, -24);
    }
    g.closePath();
    g.fill();
    // 頭のろうそく
    g.fillStyle = color;
    rr(g, -10, -134, 20, 30, 4);
    g.fill();
    g.fillStyle = '#ffffff';
    ell(g, -4, -112, 3, 6);
    g.fillStyle = shade(color, -0.1);
    ell(g, 6, -106, 4, 7);
    // 炎（溜めで大きく）
    const fh = 18 + 16 * up + 3 * Math.sin(t / 70);
    glow(g, '#ffb347', 18 + 14 * up);
    const fg = g.createRadialGradient(0, -136 - fh * 0.3, 2, 0, -136 - fh * 0.4, fh);
    fg.addColorStop(0, '#fff6d0');
    fg.addColorStop(0.5, '#ffc04a');
    fg.addColorStop(1, 'rgba(255,120,60,0)');
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(0, -136 - fh);
    g.quadraticCurveTo(10, -140, 0, -132);
    g.quadraticCurveTo(-10, -140, 0, -136 - fh);
    g.fill();
    ell(g, 0, -140, 8 + 4 * up, 10 + 6 * up);
    g.shadowBlur = 0;
    // 腕（燭台を持つように）
    g.fillStyle = 'rgba(245,240,255,0.9)';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 30, -60);
      g.rotate(s * (0.9 - 0.7 * up));
      ell(g, 0, 12, 7, 15);
      g.restore();
    }
    // 顔
    sleepyEyes(g, 10, -74, 5, '#4a4a6a');
    blush(g, 17, -66, 4.5);
    g.fillStyle = '#6a6a8a';
    ell(g, 0, -64, 3, 2);
    // したたるろう
    g.fillStyle = color;
    const k = (t / 1600) % 1;
    ell(g, 8, -104 + k * 30, 2.5, 3.5);
    g.restore();
  },

  twinjester(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const bob = Math.abs(Math.sin(t / 300)) * 4;
    const dark = '#6a4aa8';
    // お手玉（いつもは頭の上で回る、溜めで手に集まる）
    for (let i = 0; i < 3; i++) {
      const a = t / 380 + (i * Math.PI * 2) / 3;
      const r = 40 * (1 - up);
      g.fillStyle = ['#ffd166', '#7fd6ff', '#ff8fc8'][i];
      ell(g, Math.cos(a) * r + 44 * up, -170 + Math.sin(a) * r * 0.5 + 90 * up, 7, 7);
    }
    g.save();
    g.translate(0, -bob);
    // 足（左右で色違い）
    g.fillStyle = color;
    rr(g, -20, -40, 14, 40, 6);
    g.fill();
    g.fillStyle = dark;
    rr(g, 6, -40, 14, 40, 6);
    g.fill();
    for (const [x, c] of [[-14, dark], [14, color]]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - 10, 0);
      g.quadraticCurveTo(x + 2, -8, x + 16 * Math.sign(x), -10);
      g.lineTo(x + 6 * Math.sign(x), 0);
      g.closePath();
      g.fill();
    }
    // 胴（右と左で色違い、ひし形の模様）
    g.save();
    g.beginPath();
    g.moveTo(-30, -40);
    g.quadraticCurveTo(-36, -84, -22, -104);
    g.lineTo(22, -104);
    g.quadraticCurveTo(36, -84, 30, -40);
    g.closePath();
    g.clip();
    g.fillStyle = color;
    g.fillRect(-40, -110, 40, 72);
    g.fillStyle = dark;
    g.fillRect(0, -110, 40, 72);
    g.fillStyle = 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const cx = s * 14;
        const cy = -52 - i * 20;
        g.beginPath();
        g.moveTo(cx, cy - 8);
        g.lineTo(cx + 6, cy);
        g.lineTo(cx, cy + 8);
        g.lineTo(cx - 6, cy);
        g.closePath();
        g.fill();
      }
    }
    g.restore();
    // えり（ぎざぎざ）
    g.fillStyle = '#f4efe2';
    g.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = -28 + i * 7;
      g.lineTo(x, i % 2 ? -98 : -110);
    }
    g.lineTo(28, -104);
    g.lineTo(-28, -104);
    g.closePath();
    g.fill();
    // 腕：左手に仮面の棒、右手を溜めで上げる
    g.fillStyle = color;
    g.save();
    g.translate(-28, -96);
    g.rotate(0.5);
    rr(g, -5, 0, 10, 34, 5);
    g.fill();
    g.restore();
    g.save();
    g.translate(-46, -64);
    g.strokeStyle = '#d9a441';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-6, -30);
    g.stroke();
    // 仮面（もう1人の顔、ほほえみ）
    g.fillStyle = '#ffffff';
    ell(g, -7, -42, 14, 16);
    g.fillStyle = dark;
    for (const s of [-1, 1]) ell(g, -7 + s * 5, -45, 3, 4.5);
    g.strokeStyle = dark;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-7, -38, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.restore();
    g.fillStyle = dark;
    g.save();
    g.translate(28, -96);
    g.rotate(-0.5 - 1.8 * up);
    rr(g, -5, 0, 10, 34, 5);
    g.fill();
    g.restore();
    // 頭
    g.fillStyle = '#fbeef2';
    ell(g, 0, -124, 20, 20);
    // 帽子（2つにわかれ、先に鈴）
    for (const s of [-1, 1]) {
      g.fillStyle = s < 0 ? color : dark;
      g.beginPath();
      g.moveTo(0, -140);
      g.quadraticCurveTo(s * 14, -170, s * 40, -156 + 4 * Math.sin(t / 300 + s));
      g.quadraticCurveTo(s * 22, -146, s * 18, -132);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffd166';
      ell(g, s * 40, -156 + 4 * Math.sin(t / 300 + s), 5, 5);
    }
    g.fillStyle = '#f4efe2';
    rr(g, -20, -142, 40, 8, 4);
    g.fill();
    // 顔（眠そう・ほおに星）
    sleepyEyes(g, 7, -124, 4, '#4a3a6a');
    blush(g, 12, -117, 3.5);
    g.fillStyle = '#ff8fc8';
    star(g, 13, -128, 3);
    g.strokeStyle = '#8a4a7a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(0, -117, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.restore();
  },

  glasslynx(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const crouch = 6 * up;
    g.save();
    g.translate(0, crouch);
    // しっぽ（短い）
    g.fillStyle = shade(color, -0.1);
    ell(g, -40, -54, 10, 7, -0.6);
    // 足
    for (const x of [-26, -12, 14, 28]) {
      const lg = g.createLinearGradient(0, -34, 0, 0);
      lg.addColorStop(0, shade(color, 0.1));
      lg.addColorStop(1, shade(color, -0.2));
      g.fillStyle = lg;
      rr(g, x - 5, -34, 10, 34 - crouch, 5);
      g.fill();
    }
    // 体（ガラス：中が少し透ける）
    g.globalAlpha = 0.92;
    const bg = g.createLinearGradient(-40, -76, 40, -26);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.35, color);
    bg.addColorStop(1, shade(color, -0.3));
    g.fillStyle = bg;
    ell(g, 0, -48, 42, 22);
    g.globalAlpha = 1;
    // 面の線
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-30, -56);
    g.lineTo(-8, -40);
    g.lineTo(12, -62);
    g.lineTo(30, -44);
    g.stroke();
    // 頭
    g.save();
    g.translate(38, -70);
    g.rotate(0.1 * up);
    g.fillStyle = shade(color, 0.12);
    ell(g, 0, 0, 22, 18);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 12 - 4, -10);
      g.lineTo(s * 14, -34);
      g.lineTo(s * 16 + 4 * s, -8);
      g.closePath();
      g.fill();
      // 耳の房
      g.strokeStyle = '#2a4a5a';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(s * 14, -34);
      g.lineTo(s * 15, -42);
      g.stroke();
    }
    // ほおの毛
    g.fillStyle = '#ffffff';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 16, 2);
      g.lineTo(s * 28, 10);
      g.lineTo(s * 14, 10);
      g.closePath();
      g.fill();
    }
    // 目：ふだんは眠そう、溜めで開いて光る（にらみ）
    if (up > 0.3) {
      glow(g, '#7ff0ff', 14);
      g.fillStyle = '#dffcff';
      for (const s of [-1, 1]) ell(g, s * 8, -2, 4, 3 * up + 1);
      g.shadowBlur = 0;
    } else sleepyEyes(g, 8, -2, 4, '#2a4a5a');
    blush(g, 12, 5, 3);
    g.fillStyle = '#4a6a7a';
    ell(g, 0, 6, 2.5, 1.8);
    g.restore();
    // 光のつや
    g.fillStyle = 'rgba(255,255,255,0.7)';
    ell(g, -14, -60, 10, 3, -0.3);
    g.restore();
  },

  mirrorqueen(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 900) * 3;
    // 後ろの大きな鏡（金の枠）
    g.save();
    g.translate(0, -150);
    const mg = g.createLinearGradient(-80, -110, 80, 110);
    mg.addColorStop(0, '#f6f2ff');
    mg.addColorStop(0.4, '#b8b0e0');
    mg.addColorStop(0.6, '#d8d2f6');
    mg.addColorStop(1, '#8a80c0');
    g.fillStyle = mg;
    ell(g, 0, 0, 84, 112);
    // 鏡のきらめき（溜めで強く）
    g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * up})`;
    g.beginPath();
    g.moveTo(-50, -70);
    g.lineTo(-20, -96);
    g.lineTo(-8, -88);
    g.lineTo(-40, -58);
    g.closePath();
    g.fill();
    g.strokeStyle = '#d9a441';
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(0, 0, 88, 116, 0, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#ffe08a';
    g.lineWidth = 3;
    g.stroke();
    // 枠の飾り（上に冠のような形）
    g.fillStyle = '#d9a441';
    g.beginPath();
    g.moveTo(-26, -112);
    g.lineTo(-16, -134);
    g.lineTo(0, -120);
    g.lineTo(16, -134);
    g.lineTo(26, -112);
    g.closePath();
    g.fill();
    g.fillStyle = '#ff8fc8';
    ell(g, 0, -122, 5, 5);
    g.restore();
    // ドレス（鏡の前に立つ）
    const dg = g.createLinearGradient(0, -130, 0, 0);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(1, color);
    g.fillStyle = dg;
    g.beginPath();
    g.moveTo(-16, -128 + fy);
    g.quadraticCurveTo(-62, -40, -70, 0);
    g.quadraticCurveTo(0, 10, 70, 0);
    g.quadraticCurveTo(62, -40, 16, -128 + fy);
    g.closePath();
    g.fill();
    // すその銀の線
    g.strokeStyle = 'rgba(160,150,220,0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-66, -12);
    g.quadraticCurveTo(0, -2, 66, -12);
    g.stroke();
    g.fillStyle = 'rgba(190,180,240,0.7)';
    for (let i = 0; i < 5; i++) star(g, -40 + i * 20, -34 - (i % 2) * 22 + fy * 0.3, 4);
    // 腕：右手に手鏡（溜めで掲げる）
    g.fillStyle = '#f6eef8';
    g.save();
    g.translate(-16, -122 + fy);
    g.rotate(0.5);
    rr(g, -4, 0, 8, 36, 4);
    g.fill();
    g.restore();
    g.save();
    g.translate(16, -122 + fy);
    g.rotate(-0.5 - 1.5 * up);
    g.fillStyle = '#f6eef8';
    rr(g, -4, 0, 8, 36, 4);
    g.fill();
    g.translate(0, 40);
    g.fillStyle = '#d9a441';
    rr(g, -2, 0, 4, 12, 2);
    g.fill();
    ell(g, 0, 20, 11, 13);
    g.fillStyle = up > 0.2 ? '#ffffff' : '#cfc8f0';
    if (up > 0.2) glow(g, '#ffffff', 20 * up);
    ell(g, 0, 20, 8, 10);
    g.shadowBlur = 0;
    g.restore();
    // 頭と髪
    g.fillStyle = '#ece4ff';
    ell(g, 0, -138 + fy, 24, 22);
    for (const s of [-1, 1]) ell(g, s * 20, -118 + fy, 8, 20);
    g.fillStyle = '#f9eef4';
    ell(g, 0, -136 + fy, 17, 18);
    g.fillStyle = '#ece4ff';
    g.beginPath();
    g.arc(0, -142 + fy, 19, Math.PI * 1.05, Math.PI * 1.95);
    g.fill();
    // ティアラ
    g.fillStyle = '#ffe08a';
    g.beginPath();
    g.moveTo(-14, -156 + fy);
    g.lineTo(-10, -168 + fy);
    g.lineTo(-4, -160 + fy);
    g.lineTo(0, -172 + fy);
    g.lineTo(4, -160 + fy);
    g.lineTo(10, -168 + fy);
    g.lineTo(14, -156 + fy);
    g.closePath();
    g.fill();
    g.fillStyle = '#9fe0ff';
    ell(g, 0, -162 + fy, 2.5, 2.5);
    // 顔
    sleepyEyes(g, 7, -136 + fy, 4, '#5a4a8a');
    blush(g, 11, -129 + fy, 3.5);
    g.strokeStyle = '#a06a9a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, -127 + fy, 3, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  },

  // ── 地域6 ラストドリーム ──
  dreameater(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const br = Math.sin(t / 900) * 2;
    // 足
    g.fillStyle = shade(color, -0.35);
    for (const x of [-30, -14, 14, 30]) {
      rr(g, x - 7, -26, 14, 26, 6);
      g.fill();
    }
    // 体（白い帯のあるばく）
    const bg = g.createLinearGradient(0, -90, 0, -20);
    bg.addColorStop(0, shade(color, 0.2));
    bg.addColorStop(1, shade(color, -0.25));
    g.fillStyle = bg;
    ell(g, 0, -50 + br, 48, 32);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    ell(g, -6, -50 + br, 20, 31);
    // 頭と鼻（溜めで鼻をのばす）
    g.save();
    g.translate(40, -60 + br);
    g.fillStyle = shade(color, 0.1);
    ell(g, 0, 0, 24, 21);
    g.beginPath();
    g.moveTo(16, -4);
    g.quadraticCurveTo(36 + 10 * up, -2 + 10 * up, 30 + 14 * up, 16 + 10 * up);
    g.quadraticCurveTo(24, 12, 14, 8);
    g.fill();
    g.fillStyle = shade(color, -0.2);
    ell(g, -10, -18, 6, 8);
    sleepyEyes(g, 7, -2, 4, '#3a2a5a');
    blush(g, 12, 6, 3.5);
    g.restore();
    // 食べた夢の泡（溜めで鼻に吸いこむ）
    for (let i = 0; i < 4; i++) {
      const k = (t / 1600 + i / 4) % 1;
      const x = 120 - k * (50 + 30 * up);
      const y = -100 + Math.sin(k * 6 + i) * 14;
      g.fillStyle = `rgba(255,230,180,${0.8 * (1 - k)})`;
      star(g, x, y, 5 + 2 * (i % 2));
    }
  },

  stardust(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = -70 + Math.sin(t / 380) * 7;
    g.save();
    g.translate(0, fy);
    // しっぽの光
    const tg = g.createLinearGradient(0, 0, -90, -70);
    tg.addColorStop(0, 'rgba(255,233,168,0.8)');
    tg.addColorStop(1, 'rgba(255,233,168,0)');
    g.fillStyle = tg;
    g.beginPath();
    g.moveTo(-14, -10);
    g.lineTo(-100, -80);
    g.lineTo(-70, -96);
    g.lineTo(8, -20);
    g.fill();
    // 星の体（溜めで回る）
    g.rotate(Math.sin(t / 600) * 0.15 + up * Math.PI * 0.4);
    glow(g, '#ffe9a8', 16 + 16 * up);
    const sg = g.createRadialGradient(-8, -8, 4, 0, 0, 44);
    sg.addColorStop(0, '#fffbe8');
    sg.addColorStop(1, color);
    g.fillStyle = sg;
    star(g, 0, 0, 40);
    g.shadowBlur = 0;
    g.rotate(-(Math.sin(t / 600) * 0.15 + up * Math.PI * 0.4));
    sleepyEyes(g, 8, -2, 4, '#7a5a2a');
    blush(g, 13, 6, 3.5);
    g.fillStyle = '#c08a3a';
    ell(g, 0, 8, 2.5, 1.8);
    // きらきら
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const a = t / 500 + i * 1.3;
      star(g, Math.cos(a) * 56, Math.sin(a) * 30, 3);
    }
    g.restore();
  },

  nightcap(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const sway = Math.sin(t / 500) * 0.1;
    g.save();
    g.rotate(sway * 0.4);
    // おばけの体（毛布）
    const bg = g.createLinearGradient(0, -90, 0, 0);
    bg.addColorStop(0, '#eef0ff');
    bg.addColorStop(1, '#b8c0f0');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-38, -50);
    g.quadraticCurveTo(-40, -92, 0, -92);
    g.quadraticCurveTo(40, -92, 38, -50);
    g.lineTo(42, -6);
    for (let i = 0; i <= 4; i++) g.quadraticCurveTo(42 - i * 21 + 6, 4 + 4 * Math.sin(t / 220 + i), 42 - (i + 1) * 21, -6);
    g.closePath();
    g.fill();
    // 青い水玉の柄
    g.fillStyle = 'rgba(120,140,230,0.35)';
    for (const [x, y] of [[-20, -30], [14, -20], [-4, -60], [24, -50], [-26, -10]]) ell(g, x, y, 5, 5);
    // ナイトキャップ（溜めで先が跳ね上がる）
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-34, -80);
    g.quadraticCurveTo(-10, -130, 30 + 10 * up, -128 - 30 * up);
    g.quadraticCurveTo(10, -100, 34, -80);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffffff';
    rr(g, -36, -86, 72, 12, 6);
    g.fill();
    ell(g, 30 + 10 * up, -128 - 30 * up, 9, 9);
    // 顔
    sleepyEyes(g, 12, -60, 5, '#3a3a6a');
    blush(g, 20, -52, 4.5);
    g.fillStyle = '#6a6a9a';
    ell(g, 0, -50, 3.5, 2.5);
    zz(g, t, 40, -100);
    g.restore();
  },

  nocturne(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = -80 + Math.sin(t / 700) * 6;
    g.save();
    g.translate(0, fy);
    // 大きな夜の翅（月の模様、溜めで広がる）
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(-0.15 - 0.25 * up + Math.sin(t / 300) * 0.05);
      const wg = g.createLinearGradient(0, -40, 110, 30);
      wg.addColorStop(0, shade(color, 0.2));
      wg.addColorStop(1, shade(color, -0.45));
      g.fillStyle = wg;
      g.beginPath();
      g.moveTo(6, -10);
      g.quadraticCurveTo(70, -90, 118, -40);
      g.quadraticCurveTo(110, 10, 60, 14);
      g.quadraticCurveTo(90, 50, 50, 70);
      g.quadraticCurveTo(20, 50, 6, 10);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,240,200,0.85)';
      ell(g, 74, -30, 13, 13);
      g.fillStyle = shade(color, -0.3);
      ell(g, 80, -34, 11, 11);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 4; i++) star(g, 40 + i * 14, 20 + (i % 2) * 14, 2.5);
      g.restore();
    }
    // 体
    const bg = g.createLinearGradient(0, -40, 0, 40);
    bg.addColorStop(0, '#e8dcff');
    bg.addColorStop(1, shade(color, -0.2));
    g.fillStyle = bg;
    ell(g, 0, 10, 16, 36);
    // 頭と触角（音符の形）
    g.fillStyle = '#efe6ff';
    ell(g, 0, -34, 20, 18);
    g.strokeStyle = '#efe6ff';
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 6, -48);
      g.quadraticCurveTo(s * 18, -70, s * 26, -66);
      g.stroke();
      g.fillStyle = '#ffd166';
      ell(g, s * 26, -66, 4, 3.5);
    }
    sleepyEyes(g, 8, -34, 4.5, '#4a3a7a');
    blush(g, 13, -27, 3.5);
    // まわる音符
    g.fillStyle = 'rgba(255,240,200,0.9)';
    for (let i = 0; i < 3; i++) {
      const a = t / 700 + i * 2.1;
      note(g, Math.cos(a) * 70, -60 + Math.sin(a) * 18, 0.8);
    }
    g.restore();
  },

  eclipse(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    // 後ろの日食の輪（光の冠）
    g.save();
    g.translate(0, -110);
    glow(g, '#ffd98a', 26 + 16 * up);
    g.strokeStyle = `rgba(255,220,150,${0.7 + 0.3 * up})`;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 52, 0, Math.PI * 2);
    g.stroke();
    g.shadowBlur = 0;
    g.fillStyle = '#120a22';
    ell(g, 0, 0, 49, 49);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t / 2000;
      g.strokeStyle = 'rgba(255,220,150,0.5)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      g.lineTo(Math.cos(a) * (70 + 8 * up), Math.sin(a) * (70 + 8 * up));
      g.stroke();
    }
    g.restore();
    // 足と体（黒い鎧、金の縁）
    g.fillStyle = shade(color, -0.2);
    rr(g, -22, -50, 16, 50, 6);
    g.fill();
    rr(g, 6, -50, 16, 50, 6);
    g.fill();
    const bg = g.createLinearGradient(0, -130, 0, -40);
    bg.addColorStop(0, shade(color, 0.25));
    bg.addColorStop(1, color);
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-34, -46);
    g.quadraticCurveTo(-42, -110, -26, -128);
    g.lineTo(26, -128);
    g.quadraticCurveTo(42, -110, 34, -46);
    g.closePath();
    g.fill();
    g.strokeStyle = '#d9a441';
    g.lineWidth = 2.5;
    g.stroke();
    // 胸の欠けた月
    g.fillStyle = '#ffe9a8';
    ell(g, 0, -92, 12, 12);
    g.fillStyle = color;
    ell(g, 6, -96, 11, 11);
    // 腕と剣（溜めで振り上げる）
    g.save();
    g.translate(30, -116);
    g.rotate(-0.3 - 1.6 * up);
    g.fillStyle = shade(color, 0.1);
    rr(g, -6, 0, 12, 40, 6);
    g.fill();
    g.fillStyle = '#e8e0ff';
    glow(g, '#b8a8ff', 10);
    g.beginPath();
    g.moveTo(-4, 38);
    g.lineTo(4, 38);
    g.lineTo(2, 100);
    g.lineTo(0, 106);
    g.lineTo(-2, 100);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.restore();
    // 兜と光る目
    g.fillStyle = shade(color, 0.15);
    ell(g, 0, -142, 22, 22);
    g.fillStyle = '#120a22';
    rr(g, -16, -148, 32, 10, 4);
    g.fill();
    glow(g, '#ffd98a', 12);
    g.fillStyle = '#ffe9a8';
    for (const s of [-1, 1]) ell(g, s * 8, -143, 4, 2.2);
    g.shadowBlur = 0;
  },

  longnight(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 1000) * 5;
    // 星空のマント（左右に大きく広がる。溜めで広がる）
    const spread = 1 + 0.2 * up;
    const cg = g.createLinearGradient(0, -260, 0, 0);
    cg.addColorStop(0, '#3a2a6a');
    cg.addColorStop(1, '#120a2a');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(0, -250 + fy);
    g.quadraticCurveTo(-170 * spread, -200, -190 * spread, -10);
    g.quadraticCurveTo(-120 * spread, 10 + 6 * Math.sin(t / 400), -60, -4);
    g.quadraticCurveTo(0, 12, 60, -4);
    g.quadraticCurveTo(120 * spread, 10 + 6 * Math.sin(t / 400 + 1), 190 * spread, -10);
    g.quadraticCurveTo(170 * spread, -200, 0, -250 + fy);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(180,160,255,0.5)';
    g.lineWidth = 2;
    g.stroke();
    // マントの星座
    g.save();
    g.clip();
    for (let i = 0; i < 40; i++) {
      const x = ((i * 89) % 360) - 180;
      const y = -((i * 53) % 240);
      g.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * Math.sin(t / 500 + i)})`;
      star(g, x, y, 1.5 + (i % 3));
    }
    g.restore();
    // 体（細い影の姿）
    const bg = g.createLinearGradient(0, -240, 0, -20);
    bg.addColorStop(0, '#4a3a7a');
    bg.addColorStop(1, '#1a1036');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-26, -200 + fy);
    g.quadraticCurveTo(-50, -100, -40, -10);
    g.lineTo(40, -10);
    g.quadraticCurveTo(50, -100, 26, -200 + fy);
    g.closePath();
    g.fill();
    // 顔：夜の仮面（白い三日月）と光る目
    g.fillStyle = '#1a1036';
    ell(g, 0, -222 + fy, 30, 30);
    g.fillStyle = '#f4efe2';
    g.beginPath();
    g.arc(0, -222 + fy, 26, 0.5 * Math.PI, 1.5 * Math.PI);
    g.arc(8, -222 + fy, 22, 1.5 * Math.PI, 0.5 * Math.PI, true);
    g.fill();
    glow(g, '#b8a8ff', 14 + 10 * up);
    g.fillStyle = '#e8e0ff';
    ell(g, -10, -226 + fy, 4, 2.5 + 2 * up);
    ell(g, 10, -226 + fy, 4, 2.5 + 2 * up);
    g.shadowBlur = 0;
    // 月の冠
    g.fillStyle = '#ffe08a';
    g.beginPath();
    g.arc(0, -262 + fy, 14, 0.2 * Math.PI, 0.8 * Math.PI, true);
    g.arc(0, -268 + fy, 12, 0.85 * Math.PI, 0.15 * Math.PI);
    g.fill();
    // 手（溜めで光の玉を掲げる）
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 30, -170 + fy);
      g.rotate(s * (0.4 + 1.2 * up));
      g.fillStyle = '#2a1a4a';
      rr(g, -6, 0, 12, 60, 6);
      g.fill();
      g.restore();
    }
    if (up > 0) {
      glow(g, '#e8e0ff', 30 * up);
      g.fillStyle = `rgba(232,224,255,${up})`;
      ell(g, 0, -300 + fy, 14 * up + 4, 14 * up + 4);
      g.shadowBlur = 0;
    }
  },

  // 裏ボス：ベルノワール。宿の鐘の黒い双子。ひびから紫の光、鐘の口に金の舌（振り子）
  bellnoir(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const sw = Math.sin(t / 700) * 0.06 + up * 0.1 * Math.sin(t / 90);
    const fy = Math.sin(t / 900) * 4;
    // 上へのびる鎖
    g.strokeStyle = '#5a4a7a';
    g.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.ellipse(0, -262 - i * 16 + fy, 5, 9, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.save();
    g.translate(0, -250 + fy);
    g.rotate(sw);
    // 鳴る輪（放つとき）
    if (up > 0) {
      for (let i = 0; i < 3; i++) {
        const r = 120 + i * 26 + (t / 6) % 26;
        g.strokeStyle = `rgba(200,170,255,${0.35 * up * (1 - i / 3)})`;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 150, r, 1.1 * Math.PI, 1.9 * Math.PI);
        g.stroke();
      }
    }
    // 金の舌（鐘の口の中で揺れる）
    const cl = Math.sin(t / 500) * 0.25 - sw * 2;
    g.save();
    g.translate(0, 60);
    g.rotate(cl);
    g.strokeStyle = '#8a6a3a';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 150);
    g.stroke();
    glow(g, '#ffd98a', 16);
    g.fillStyle = '#ffd166';
    ell(g, 0, 160, 20, 20);
    g.shadowBlur = 0;
    g.restore();
    // 鐘の体
    const bg = g.createLinearGradient(-110, 0, 110, 0);
    bg.addColorStop(0, '#1a1428');
    bg.addColorStop(0.45, '#4a3a66');
    bg.addColorStop(0.6, '#3a2e52');
    bg.addColorStop(1, '#120e1e');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(-44, 0);
    g.quadraticCurveTo(-60, 10, -66, 80);
    g.quadraticCurveTo(-74, 150, -118, 186);
    g.lineTo(118, 186);
    g.quadraticCurveTo(74, 150, 66, 80);
    g.quadraticCurveTo(60, 10, 44, 0);
    g.closePath();
    g.fill();
    // 頭の輪
    g.fillStyle = '#2a2040';
    rr(g, -26, -22, 52, 26, 10);
    g.fill();
    g.strokeStyle = '#d9a441';
    g.lineWidth = 4;
    g.stroke();
    // 金の帯
    g.fillStyle = '#d9a441';
    g.fillRect(-100, 168, 200, 8);
    g.fillRect(-70, 104, 140, 5);
    g.fillStyle = '#ffe08a';
    for (let i = -3; i <= 3; i++) ell(g, i * 26, 172, 3, 3);
    // ひび（紫に光る）
    const k = 0.55 + 0.45 * Math.sin(t / 380);
    glow(g, '#b48aff', 10 + 10 * up);
    g.strokeStyle = `rgba(200,160,255,${0.6 + 0.4 * k})`;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(30, 20);
    g.lineTo(18, 52);
    g.lineTo(34, 70);
    g.lineTo(22, 98);
    g.moveTo(-60, 120);
    g.lineTo(-40, 140);
    g.lineTo(-52, 162);
    g.stroke();
    // 眠そうな顔（半分閉じた光る目）
    g.fillStyle = `rgba(230,210,255,${0.8 + 0.2 * up})`;
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.ellipse(sx * 24, 66, 13, 4 + 5 * up, 0, 0, Math.PI);
      g.fill();
    }
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(20,12,36,0.9)';
    ell(g, 0, 88, 8, 3 + 4 * up);
    g.restore();
  },

  // 裏ボス：ファントム。ドリフターの影。紺のフード、青白い目とマフラー、後ろを5つの武器の影が回る
  phantom(g, t, ws, color) {
    const up = ws?.phase === 'windup' ? ws.k : ws?.phase === 'release' ? 1 - ws.k : 0;
    const fy = Math.sin(t / 800) * 5;
    // 武器の影（ブレード・ボウ・ランス・アックス・ワンド）
    const W = [['#e8d27a', 'blade'], ['#9fd39a', 'bow'], ['#cfe0ff', 'lance'], ['#ff8f6b', 'axe'], ['#6fe6c8', 'wand']];
    const R = 120 - 40 * up;
    W.forEach(([c, w], i) => {
      const a = t / 1400 + (i / 5) * Math.PI * 2;
      const x = Math.cos(a) * R;
      const y = -140 + Math.sin(a) * R * 0.45 + fy;
      g.save();
      g.translate(x, y);
      g.rotate(a + Math.PI / 2);
      g.globalAlpha = 0.55 + 0.35 * up;
      glow(g, c, 12);
      g.strokeStyle = c;
      g.fillStyle = c;
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      if (w === 'blade') {
        g.moveTo(0, -30);
        g.lineTo(0, 22);
        g.stroke();
        g.fillRect(-10, 14, 20, 4);
      } else if (w === 'bow') {
        g.arc(0, 0, 26, -1.2, 1.2);
        g.stroke();
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(Math.cos(-1.2) * 26, Math.sin(-1.2) * 26);
        g.lineTo(Math.cos(1.2) * 26, Math.sin(1.2) * 26);
        g.stroke();
      } else if (w === 'lance') {
        g.moveTo(0, -34);
        g.lineTo(0, 30);
        g.stroke();
        g.beginPath();
        g.moveTo(0, -44);
        g.lineTo(7, -30);
        g.lineTo(-7, -30);
        g.fill();
      } else if (w === 'axe') {
        g.moveTo(0, -28);
        g.lineTo(0, 28);
        g.stroke();
        g.beginPath();
        g.moveTo(0, -26);
        g.quadraticCurveTo(24, -20, 20, 0);
        g.lineTo(0, -8);
        g.fill();
      } else {
        g.moveTo(0, -24);
        g.lineTo(0, 28);
        g.stroke();
        star(g, 0, -30, 9);
      }
      g.restore();
    });
    g.shadowBlur = 0;
    g.globalAlpha = 1;
    // 影のもや（足もと）
    const mg = g.createRadialGradient(0, -10, 10, 0, -10, 120);
    mg.addColorStop(0, 'rgba(60,80,200,0.45)');
    mg.addColorStop(1, 'rgba(20,20,80,0)');
    g.fillStyle = mg;
    ell(g, 0, -10, 120, 40);
    // マント
    const cg = g.createLinearGradient(0, -230, 0, 0);
    cg.addColorStop(0, '#2a3a7a');
    cg.addColorStop(1, '#0c1030');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(0, -232 + fy);
    g.quadraticCurveTo(-70, -228 + fy, -72, -150 + fy);
    g.quadraticCurveTo(-86, -60, -96, -6);
    g.quadraticCurveTo(-50, 6 + 6 * Math.sin(t / 300), 0, -2);
    g.quadraticCurveTo(50, 6 + 6 * Math.sin(t / 300 + 1), 96, -6);
    g.quadraticCurveTo(86, -60, 72, -150 + fy);
    g.quadraticCurveTo(70, -228 + fy, 0, -232 + fy);
    g.fill();
    g.strokeStyle = 'rgba(140,170,255,0.6)';
    g.lineWidth = 2;
    g.stroke();
    // フードの中（影）と目
    g.fillStyle = '#05081a';
    ell(g, 0, -172 + fy, 40, 44);
    glow(g, '#9fe0ff', 14 + 12 * up);
    g.fillStyle = `rgba(210,240,255,${0.8 + 0.2 * Math.sin(t / 300)})`;
    ell(g, -14, -174 + fy, 6, 3 + 2 * up);
    ell(g, 14, -174 + fy, 6, 3 + 2 * up);
    g.shadowBlur = 0;
    // 青白いマフラー（ドリフターの金のマフラーの影）
    g.fillStyle = '#b8ccff';
    g.beginPath();
    g.moveTo(-50, -128 + fy);
    g.quadraticCurveTo(0, -106 + fy, 50, -128 + fy);
    g.lineTo(48, -114 + fy);
    g.quadraticCurveTo(0, -92 + fy, -48, -114 + fy);
    g.fill();
    const tail = Math.sin(t / 260) * 10;
    g.beginPath();
    g.moveTo(30, -116 + fy);
    g.quadraticCurveTo(70, -100 + tail, 96, -80 + tail);
    g.lineTo(88, -70 + tail);
    g.quadraticCurveTo(64, -90 + tail, 24, -104 + fy);
    g.fill();
  },
};

// 大きい絵を帯にかからない高さに収める
const SCALE = { sleepmoth: 0.92, slumberwolf: 0.9, hummingwitch: 0.8, buoyknight: 0.88, ghostcaptain: 0.72, clockknight: 0.88, cuckoohawk: 0.95, timekeeper: 0.62, glacierbear: 0.95, frostdoll: 0.6, twinjester: 0.82, mirrorqueen: 0.52, nocturne: 0.85, eclipse: 0.72, longnight: 0.48, bellnoir: 0.6, phantom: 0.66 };
const HEIGHT = { dozelamb: 100, hushowl: 134, sleepmoth: 150, pillowcap: 112, slumberwolf: 150, hummingwitch: 175, drowncrab: 90, bubblefish: 140, anchorghost: 130, tideeel: 150, buoyknight: 155, ghostcaptain: 200, gearmouse: 96, tickbat: 140, chimegolem: 118, clockknight: 162, cuckoohawk: 142, timekeeper: 262, frostbunny: 120, snowman: 128, penguin: 104, glacierbear: 142, aurorafox: 106, frostdoll: 250, shardsprite: 130, mirrorcat: 100, candleghost: 160, twinjester: 180, glasslynx: 112, mirrorqueen: 290, dreameater: 110, stardust: 140, nightcap: 150, nocturne: 175, eclipse: 200, longnight: 300, bellnoir: 300, phantom: 240 };

// 絵の見える高さ（縮めた後）。顔の枠や場面に収めるのに使う
export function artHeight(id) {
  const base = id.replace(/^d[1-9]_/, '').replace(/_x$/, '');
  return (HEIGHT[base] || 130) * (SCALE[base] || 1);
}

// id の絵を描く（足元が原点）。見つからなければ楕円
export function drawEnemyArt(g, id, t, ws, color) {
  // 裏（ディープ）の深い型：d{深さ}_{元の id}。元の絵に、深い青のもやと沈む泡
  const dm = /^d([1-9])_(.+)$/.exec(id);
  if (dm) id = dm[2];
  const wild = /_x$/.test(id);
  const base = wild ? id.slice(0, -2) : id;
  const fn = ENEMY_ART[base] || ENEMY_ART.generic;
  const sc = SCALE[base] || 1;
  g.save();
  g.scale(sc, sc);
  if (wild) wildAura(g, t, HEIGHT[base] || 130);
  if (dm) deepAura(g, t, HEIGHT[base] || 130, Number(dm[1]));
  fn(g, t, ws, color);
  if (dm) deepVeil(g, t, HEIGHT[base] || 130);
  g.restore();
}

// 深い型のもや（後ろ）：深い青の光と、ゆっくり昇る泡。深さで濃くなる
function deepAura(g, t, h, n) {
  g.save();
  const cy = -h * 0.5;
  const ag = g.createRadialGradient(0, cy, 10, 0, cy, h * 0.9);
  ag.addColorStop(0, `rgba(70,90,255,${0.22 + 0.06 * n})`);
  ag.addColorStop(0.6, `rgba(40,30,140,${0.14 + 0.04 * n})`);
  ag.addColorStop(1, 'rgba(20,10,80,0)');
  g.fillStyle = ag;
  ell(g, 0, cy, h * 0.8, h * 0.7);
  for (let i = 0; i < 10; i++) {
    const p = ((t / 2600 + i * 0.137) % 1 + 1) % 1;
    const x = Math.sin(i * 2.3) * h * 0.55;
    const y = -p * h * 1.1;
    g.fillStyle = `rgba(160,190,255,${0.5 * (1 - p)})`;
    ell(g, x + Math.sin(t / 500 + i) * 6, y, 3 + (i % 3), 3 + (i % 3));
  }
  g.restore();
}
// 深い型の上がけ：前を回る深い青の輪と、落ちてくる光のかけら
function deepVeil(g, t, h) {
  g.save();
  for (let i = 0; i < 6; i++) {
    const p = ((t / 1800 + i / 6) % 1 + 1) % 1;
    const a = p * Math.PI * 2;
    const x = Math.cos(a) * h * 0.62;
    const y = -h * 0.5 + Math.sin(a) * h * 0.16;
    if (Math.sin(a) < 0) continue; // 前を回る分だけ
    g.fillStyle = 'rgba(190,210,255,0.8)';
    g.beginPath();
    g.moveTo(x, y - 5);
    g.lineTo(x + 3, y);
    g.lineTo(x, y + 5);
    g.lineTo(x - 3, y);
    g.fill();
  }
  const k = 0.6 + 0.4 * Math.sin(t / 400);
  g.strokeStyle = `rgba(140,170,255,${0.35 * k})`;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(0, -h * 0.5, h * 0.62, h * 0.56, 0, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}
