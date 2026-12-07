// 音（WebAudio で作る。音の素材は使わない）。
// at(秒) は AudioContext の時計。リズムの合図（溜めの終わり・リンク）は先に予約して、時刻ぴったりに鳴らす。

let ctx = null;
let master = null;
let noiseBuf = null;
let vol = 0.6;
let muted = false;

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < d.length; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
    applyVolume();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setVolume(v, mute) {
  vol = v;
  muted = mute;
  applyVolume();
}
function applyVolume() {
  if (master) master.gain.value = muted ? 0 : vol * 0.8;
}

export function suspendAudio() {
  if (ctx && ctx.state === 'running') ctx.suspend();
}
export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function audioNow() {
  return ctx ? ctx.currentTime : 0;
}

// 音を1つ。f→f2 に滑る。
function tone({ f = 440, f2 = null, type = 'sine', dur = 0.12, vol: v = 0.3, at = null, attack = 0.004 }) {
  if (!ctx || muted) return;
  const t = Math.max(ctx.currentTime, at ?? ctx.currentTime);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise({ dur = 0.15, vol: v = 0.25, at = null, f = 1200, q = 0.8, type = 'bandpass', f2 = null }) {
  if (!ctx || muted) return;
  const t = Math.max(ctx.currentTime, at ?? ctx.currentTime);
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true; // 長い音（吹雪）でも途切れない
  const fl = ctx.createBiquadFilter();
  fl.type = type;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  fl.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}

export const sfx = {
  // 溜め：上がる音。終わりが「放つ」瞬間
  windup(at, durSec, color = 1) {
    if (!ctx || muted || durSec <= 0.05) return;
    const t = Math.max(ctx.currentTime, at);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(180 * color, t);
    o.frequency.exponentialRampToValueAtTime(620 * color, t + durSec);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + durSec * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durSec + 0.03);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + durSec + 0.05);
  },
  release(at) {
    noise({ at, dur: 0.18, vol: 0.18, f: 900, f2: 3000, q: 1.2 });
    tone({ at, f: 660, f2: 330, type: 'square', dur: 0.07, vol: 0.05 });
  },
  just() {
    [1320, 1760, 2640].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.16, vol: 0.12, at: audioNow() + i * 0.035 }));
  },
  step() {
    noise({ dur: 0.1, vol: 0.1, f: 2400, q: 0.6 });
  },
  parry(at) {
    tone({ at, f: 2200, type: 'square', dur: 0.09, vol: 0.09 });
    tone({ at, f: 3300, f2: 2900, type: 'sine', dur: 0.35, vol: 0.12 });
    noise({ at, dur: 0.06, vol: 0.25, f: 5000, q: 2 });
  },
  guard() {
    tone({ f: 220, f2: 150, type: 'square', dur: 0.1, vol: 0.08 });
    noise({ dur: 0.08, vol: 0.15, f: 600, q: 1 });
  },
  hit() {
    noise({ dur: 0.25, vol: 0.35, f: 400, f2: 120, q: 0.7, type: 'lowpass' });
    tone({ f: 140, f2: 60, type: 'sawtooth', dur: 0.2, vol: 0.12 });
  },
  move() {
    tone({ f: 900, f2: 1100, type: 'sine', dur: 0.04, vol: 0.04 });
  },
  jump() {
    tone({ f: 400, f2: 900, type: 'triangle', dur: 0.12, vol: 0.06 });
  },
  linkTick(at) {
    tone({ at, f: 1568, type: 'sine', dur: 0.06, vol: 0.09 });
  },
  link() {
    tone({ f: 1046, f2: 1568, type: 'triangle', dur: 0.08, vol: 0.1 });
  },
  linkMiss() {
    tone({ f: 300, f2: 200, type: 'square', dur: 0.1, vol: 0.05 });
  },
  tech(w) {
    if (w === 'bow') noise({ dur: 0.14, vol: 0.12, f: 2500, f2: 800, q: 3 });
    else noise({ dur: 0.12, vol: 0.14, f: 3500, f2: 1500, q: 1.5 });
  },
  techHit(big) {
    noise({ dur: 0.12, vol: big ? 0.3 : 0.2, f: 1500, f2: 400, q: 1 });
    tone({ f: big ? 220 : 330, f2: 110, type: 'square', dur: 0.08, vol: 0.06 });
  },
  cut() {
    tone({ f: 880, f2: 1760, type: 'square', dur: 0.08, vol: 0.07 });
    noise({ dur: 0.1, vol: 0.2, f: 3000, q: 2 });
  },
  brk() {
    noise({ dur: 0.6, vol: 0.4, f: 300, f2: 60, q: 0.5, type: 'lowpass' });
    [523, 659, 784, 1046].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.4, vol: 0.08, at: audioNow() + 0.05 + i * 0.05 }));
  },
  finale() {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone({ f, type: 'sawtooth', dur: 0.5, vol: 0.05, at: audioNow() + i * 0.08 }));
  },
  turn(player) {
    const fs = player ? [659, 880] : [440, 330];
    fs.forEach((f, i) => tone({ f, type: 'sine', dur: 0.18, vol: 0.07, at: audioNow() + i * 0.09 }));
  },
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.3, vol: 0.1, at: audioNow() + i * 0.1 }));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone({ f, type: 'sine', dur: 0.4, vol: 0.1, at: audioNow() + i * 0.16 }));
  },
  // パリィ・カウンター：コンボが多いほど重く
  counter(combo = 0) {
    const big = Math.min(1, combo / 20);
    noise({ dur: 0.2 + 0.3 * big, vol: 0.25 + 0.2 * big, f: 2500, f2: 300, q: 1 });
    [784, 1046, 1568].slice(0, 1 + Math.round(big * 2)).forEach((f, i) => tone({ f, type: 'square', dur: 0.18, vol: 0.06, at: audioNow() + 0.04 + i * 0.05 }));
  },
  // ギャップが開いた（カットインできる）
  gap(at) {
    tone({ at, f: 1318, type: 'triangle', dur: 0.09, vol: 0.08 });
    tone({ at: (at ?? audioNow()) + 0.07, f: 1760, type: 'triangle', dur: 0.12, vol: 0.08 });
  },
  menu() {
    tone({ f: 1200, type: 'sine', dur: 0.04, vol: 0.05 });
  },
  ok() {
    tone({ f: 880, f2: 1320, type: 'triangle', dur: 0.08, vol: 0.07 });
  },
  // 金床を打つ音（いい：高く澄む／よし：にぶい）
  anvil(good) {
    tone({ f: good ? 1568 : 1046, f2: good ? 1480 : 990, type: 'triangle', dur: good ? 0.4 : 0.22, vol: 0.13 });
    tone({ f: good ? 2637 : 1760, type: 'sine', dur: 0.25, vol: 0.06 });
    noise({ dur: 0.05, vol: 0.25, f: 3500, q: 1.5 });
  },
  // 船の揺れ：ざぶん
  sway() {
    noise({ dur: 0.6, vol: 0.22, f: 500, f2: 200, q: 0.5, type: 'lowpass' });
    tone({ f: 180, f2: 120, type: 'sine', dur: 0.4, vol: 0.08 });
  },
  // 焼き入れ：じゅっ
  quench() {
    noise({ dur: 0.5, vol: 0.2, f: 4000, f2: 1500, q: 0.6, type: 'highpass' });
  },
  // 時の鐘：チク・タク（at は音の時計）とゴーン
  chimeTick(at, hi) {
    tone({ at, f: hi ? 2093 : 1568, type: 'square', dur: 0.04, vol: 0.07 });
    tone({ at, f: hi ? 4186 : 3136, type: 'sine', dur: 0.03, vol: 0.04 });
  },
  bell(at) {
    for (const [f, v, d] of [[220, 0.16, 1.6], [440, 0.08, 1.2], [587, 0.05, 1.0], [880, 0.03, 0.7]]) tone({ at, f, type: 'sine', dur: d, vol: v, attack: 0.006 });
  },
  // 吹雪：ひゅう（at から dur 秒）
  wind(at, dur) {
    noise({ at, dur: Math.max(0.4, dur), vol: 0.16, f: 900, f2: 1600, q: 0.8, type: 'bandpass' });
  },
  heal() {
    tone({ f: 784, f2: 1175, type: 'sine', dur: 0.25, vol: 0.12 });
    tone({ f: 1568, type: 'triangle', dur: 0.3, vol: 0.05, attack: 0.05 });
  },
  // 鏡：左右が逆になる（きらりと上がる3音）
  mirror(at) {
    [1319, 1760, 2349].forEach((f, i) => tone({ at: at + i * 0.06, f, type: 'sine', dur: 0.35, vol: 0.07 }));
    tone({ at, f: 660, f2: 990, type: 'triangle', dur: 0.3, vol: 0.05 });
  },
  // 傾き：低くうなる
  tilt(at) {
    tone({ at, f: 110, f2: 82, type: 'sine', dur: 0.9, vol: 0.09, attack: 0.2 });
    noise({ at, dur: 0.8, vol: 0.08, f: 300, f2: 160, q: 0.6, type: 'lowpass' });
  },
  // 割り込み：短い警告（2回）
  alarm(at) {
    tone({ at, f: 1245, type: 'square', dur: 0.07, vol: 0.06 });
    tone({ at: at + 0.11, f: 1245, type: 'square', dur: 0.07, vol: 0.06 });
  },
  // 鏡の偽物が割れる
  shatter(near) {
    noise({ dur: 0.18, vol: near ? 0.16 : 0.07, f: 5200, q: 1.2, type: 'highpass' });
    tone({ f: 2637, f2: 3136, type: 'sine', dur: 0.12, vol: near ? 0.06 : 0.03 });
  },
  beat(at, accent) {
    tone({ at, f: accent ? 1760 : 1175, type: 'sine', dur: 0.05, vol: 0.12 });
  },
};
