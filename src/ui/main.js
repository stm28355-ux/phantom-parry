// 画面の本体：タイトル・戦い・設定と手触り。戦いの計算は core/battle.js（同じ入力なら同じ結果）。
// 押した時刻はキーの出来事の時刻（event.timeStamp）を戦いの時計に直して渡す。
// 計算は LAG ms 遅れて進め、少し遅れて届いた入力も正しい順に数える。絵は今の時刻で描く。

import { createBattle, advance, laneAt, airAt, dodgeCheck } from '../core/battle.js';
import { KIND, ARTS } from '../data/enemies.js';
import { WEAPONS } from '../data/weapons.js';
import { makeTune } from '../core/tune.js';
import { loadSettings, saveSettings, battleTune, DEFAULTS } from './settings.js';
import { initAudio, setVolume, sfx, audioNow, suspendAudio, resumeAudio } from './sound.js';
import { drawBattle, drawBackground, drawVignette, newView, laneX, OUT_UI, W, H, font } from './draw.js';
import { VERSION } from '../version.js';

const LAG = 20;
const S = loadSettings();
setVolume(S.volume, S.mute);

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('game');
const g = canvas.getContext('2d');
$('ver').textContent = `試作 ${VERSION}`;

let ratio = 1;
function layout() {
  const sc = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(-50%, -50%) scale(${sc})`;
  ratio = Math.min(3, sc * (devicePixelRatio || 1));
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
}
addEventListener('resize', layout);
layout();

// ── 画面の切り替え ──
let screen = 'title';
let B = null; // 戦いの1回分
const SCREENS = ['title', 'settings', 'pause', 'result'];
function show(name) {
  screen = name;
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== name);
  if (name === 'title') focusFirst($('title-menu'));
  if (name === 'settings') syncSettings();
}
function focusFirst(menu) {
  const b = menu.querySelector('button');
  if (b) b.focus();
}

// ── 戦い ──
const CODE = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', KeyS: 'guard', ArrowDown: 'guard',
  KeyJ: 'k0', KeyK: 'k1', KeyL: 'k2', KeyU: 'k3', KeyI: 'k4', KeyO: 'k5', Space: 'finale',
};

// 見切ったアーツ（ナイトメアログ）は端末に残す
const SEEN_KEY = 'phantom-parry.seen.v1';
function loadSeen() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
  } catch {
    return [];
  }
}
function saveSeen(set) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...set]));
  } catch {
    /* 残せなくても遊べる */
  }
}

function startBattle(enemyId, from = 'title') {
  initAudio();
  // トレーニングは全部のアーツを知っている（札に種類が出る）
  const st = createBattle({ enemy: enemyId, tune: battleTune(S), log: true, seen: enemyId === 'dummy' ? Object.keys(ARTS) : loadSeen() });
  const V = newView();
  V.enemyId = enemyId;
  V.banner = { text: 'あなたの番', color: '#ffe9a8', t0: 0, dur: 1100 };
  B = {
    st, V, enemyId, from,
    training: enemyId === 'dummy',
    t0: performance.now() + 500,
    pausedTotal: 0, paused: false, pauseAt: 0,
    inbox: [], sHeld: false, lastS: -1e9,
    cued: new WeakSet(), gapCued: new WeakSet(), pred: new Map(), skip: false, seenN: st.seen.size,
    usedTech: false, endAt: 0, lastFrame: performance.now(),
  };
  show('battle');
}

function battleTime(now) {
  return now - B.t0 - B.pausedTotal;
}
function toBattle(ts) {
  return ts - B.t0 - B.pausedTotal - S.inputOffset;
}
function audioAt(x, bt) {
  return audioNow() + (x - bt) / 1000 - S.audioOffset / 1000;
}

// 影の自分：計算の自分に、まだ計算に入っていない入力（inbox）を足した物。絵と予測に使う
function shadowPlayer(upTo) {
  const p = B.st.player;
  const sp = { lane0: p.lane0, moves: p.moves.slice(), jumps: p.jumps.slice(), guard: p.guardFrom != null && p.guardFrom <= upTo };
  const ins = B.inbox.filter((i) => i.t <= upTo).sort((a, b) => a.t - b.t);
  for (const i of ins) {
    if (i.k === 'left' || i.k === 'right') {
      if (airAt(sp, i.t)) continue;
      const cur = laneAt(sp, i.t);
      const nl = Math.max(0, Math.min(2, cur + (i.k === 'left' ? -1 : 1)));
      if (nl === cur) continue;
      sp.moves.push({ t: i.t, lane: nl });
      sp.moves.sort((a, b) => a.t - b.t);
      sp.guard = false;
    } else if (i.k === 'jump') {
      if (airAt(sp, i.t)) continue;
      sp.jumps.push({ start: i.t, end: i.t + B.st.tune.jumpMs });
      sp.guard = false;
    } else if (i.k === 'guard' || i.k === 'guardHold') {
      if (!airAt(sp, i.t)) sp.guard = true;
    } else if (i.k === 'guardUp') sp.guard = false;
  }
  return sp;
}
function visLane(x) {
  return laneAt(shadowPlayer(x), x);
}

// 当たる瞬間に音を先に鳴らす（計算の結果は 60ms 後に決まるので）
function predictDodge(bt) {
  const st = B.st;
  if (st.turn?.kind !== 'enemy') return;
  for (const a of st.turn.arts)
    for (const h of a.hits) {
      if (h.outcome || B.pred.has(h.T) || bt < h.T || bt > h.T + 40) continue;
      const sp = shadowPlayer(bt);
      const lanes = h.lanes ?? [laneAt(sp, h.T - st.tune.homeLock)];
      const d = dodgeCheck(sp, lanes, KIND[h.kind], h.T, { ...st.tune, stepLate: 0 });
      if (!d) continue;
      B.pred.set(h.T, d.outcome);
      if (d.outcome === 'just') sfx.just();
      else sfx.step();
      showOutcome(d.outcome, h.T, 0);
    }
}
function predictParry(tp) {
  const st = B.st;
  const valid = tp - B.lastS > st.tune.parryLock;
  B.lastS = tp;
  if (!valid || st.turn?.kind !== 'enemy' || airAt(st.player, tp)) return;
  const lane = visLane(tp);
  for (const a of st.turn.arts)
    for (const h of a.hits) {
      if (h.outcome || B.pred.has(h.T) || !KIND[h.kind].guard) continue;
      if (tp < h.T - st.tune.parryEarly || tp > h.T + st.tune.parryLate) continue;
      const lanes = h.lanes ?? [lane];
      if (!lanes.includes(lane)) continue;
      B.pred.set(h.T, 'parry');
      sfx.parry();
      showOutcome('parry', tp, 0);
      return;
    }
}

// 溜めの音（終わりが放つ瞬間）とリンクの合図は、音の時計で先に予約する
function cues(bt) {
  const tr = B.st.turn;
  if (tr?.kind !== 'enemy') return;
  for (const a of tr.arts) {
    if (B.cued.has(a) || bt < a.start - 150) continue;
    B.cued.add(a);
    const s = Math.max(a.start, bt);
    const color = { thrust: 1, sweep: 0.9, wave: 0.75, slam: 0.6, grab: 1.15 }[a.kind] ?? 1;
    sfx.windup(audioAt(s, bt), (a.release - s) / 1000, color);
    sfx.release(audioAt(a.release, bt));
  }
  for (const a of tr.arts) {
    if (a.gapFrom == null || B.gapCued.has(a) || bt < a.gapFrom - 150) continue;
    B.gapCued.add(a);
    sfx.gap(audioAt(a.gapFrom, bt));
  }
}

const PLAYER_Y = 470;
const ENEMY_Y = 200;
function pop(text, x, y, color, size = 26, dur = 800, t0 = B.st.t) {
  B.V.pops.push({ text, x, y, color, size, dur, t0 });
}
function shake(t, mag, dur = 220) {
  if (!S.shake) return;
  B.V.shake = { until: t + dur, dur, mag };
}

// 受けた結果の文字と光（予測で先に出したときは、計算の結果で二重に出さない）
function showOutcome(out, t, dmg) {
  const V = B.V;
  const ui = OUT_UI[out];
  if (out === 'hit') {
    V.playerFlash = t;
    shake(t, 8);
    V.bursts.push({ x: V.px, y: 540, t0: t, color: '#ff6b7a' });
    pop(`-${dmg}`, V.px, PLAYER_Y, '#ff6b7a', 30, 800, t);
  } else if (out === 'guard') {
    pop(`ガード -${dmg}`, V.px, PLAYER_Y, ui.color, 22, 800, t);
  } else {
    pop(ui.text, V.px, PLAYER_Y, ui.color, out === 'step' ? 20 : 28, 800, t);
    if (out === 'parry') {
      V.bursts.push({ x: V.px, y: 520, t0: t, color: '#7fe8ff' });
      shake(t, 4, 120);
    }
    if (out === 'just') V.bursts.push({ x: V.px, y: 540, t0: t, color: '#ffe27a' });
  }
}

function handleEvents(bt) {
  const st = B.st;
  const V = B.V;
  for (const ev of st.events) {
    switch (ev.type) {
      case 'outcome': {
        const pr = B.pred.get(ev.T);
        if (pr !== ev.outcome) {
          if (ev.outcome === 'just') sfx.just();
          else if (ev.outcome === 'step') sfx.step();
          else if (ev.outcome === 'parry') sfx.parry();
          else if (ev.outcome === 'guard') sfx.guard();
          else if (ev.outcome === 'hit') sfx.hit();
          showOutcome(ev.outcome, ev.t, ev.dmg);
        }
        if (ev.offset != null) V.offsets.push({ off: ev.offset, out: ev.outcome, kind: ev.outcome === 'just' || ev.outcome === 'step' ? 'step' : 'parry' });
        if (V.offsets.length > 40) V.offsets.shift();
        B.pred.delete(ev.T);
        if (!B.training && st.seen.size !== B.seenN) {
          B.seenN = st.seen.size;
          saveSeen(st.seen);
        }
        break;
      }
      case 'move':
        sfx.move();
        break;
      case 'jump':
        sfx.jump();
        break;
      case 'turn':
        if (ev.who === 'player') V.banner = { text: ev.broken ? 'ブレイク！ あなたの番' : 'あなたの番', color: '#ffe9a8', t0: ev.t, dur: 1000 };
        else V.banner = { text: '敵の番', color: '#ff9fb0', t0: ev.t, dur: 900 };
        sfx.turn(ev.who === 'player');
        if (ev.who === 'player' && B.training && B.skip) B.inbox.push({ t: st.t + 1, k: 'pass' });
        break;
      case 'tech': {
        B.usedTech = true;
        sfx.tech(ev.w);
        V.lastW = ev.w;
        const N = WEAPONS[ev.w].techs[ev.node];
        if (ev.w === 'bow') for (const h of N.hitAt) V.shots.push({ x: V.px - 24, y: 520, t0: ev.t + Math.max(0, h - 170), t1: ev.t + h, color: WEAPONS.bow.color });
        if (N.link != null && ev.chain < WEAPONS[ev.w].maxChain) sfx.linkTick(audioAt(ev.t + N.link, bt));
        break;
      }
      case 'techHit':
        V.enemyFlash = ev.t;
        sfx.techHit(ev.dmg >= 25);
        if (ev.w === 'blade' || !ev.w) V.slashes.push({ t0: ev.t, ang: ((ev.t * 7) % 3) - 1.5, color: ev.w ? WEAPONS.blade.color : '#ffd166' });
        V.popN = (V.popN || 0) + 1;
        pop(String(ev.dmg), 640 + ((V.popN % 5) - 2) * 36, ENEMY_Y + ((V.popN % 2) * 14), st.enemy.broken ? '#ffb347' : '#ffffff', ev.w ? 26 : 40);
        shake(ev.t, ev.w ? 2 : 10, 140);
        break;
      case 'link':
        sfx.link();
        pop(ev.sw ? 'スイッチ' : 'リンク', V.px + 84, 470, '#ffe9a8', 18, 500);
        break;
      case 'linkMiss':
        sfx.linkMiss();
        pop(ev.off < 0 ? 'はやい' : 'おそい', V.px + 84, 470, '#a9b4c8', 18, 600);
        break;
      case 'cut':
        sfx.cut();
        V.enemyFlash = ev.t;
        V.lastW = ev.w;
        pop(`${ev.name} ${ev.dmg}`, 640, ENEMY_Y, '#ffd166', 26);
        break;
      case 'cutMiss':
        pop('ギャップの外', 1100, 490, '#a9b4c8', 15, 500);
        break;
      case 'cutNoTp':
        pop('TP がたりない', 1116, 490, '#a9b4c8', 16, 600);
        break;
      case 'break':
        sfx.brk();
        V.banner = { text: 'ブレイク！', color: '#ffd166', t0: ev.t, dur: 900 };
        shake(ev.t, 12, 300);
        break;
      case 'finale':
        sfx.finale();
        V.banner = { text: 'フィナーレ', color: '#ffd166', t0: ev.t, dur: 1100 };
        break;
      case 'phase':
        V.banner = { text: 'ようすが変わった…', color: '#c9a7ff', t0: ev.t, dur: 1300 };
        break;
      case 'win':
        sfx.win();
        break;
      case 'lose':
        sfx.lose();
        break;
    }
  }
  st.events.length = 0;
}

function frame(now) {
  requestAnimationFrame(frame);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!B || screen === 'title' || screen === 'settings') {
    drawBackground(g, now, 1200);
    drawVignette(g);
    return;
  }
  const st = B.st;
  const V = B.V;
  const dt = Math.min(50, now - B.lastFrame);
  B.lastFrame = now;
  let bt = battleTime(B.paused ? B.pauseAt : now);
  if (!B.paused && !st.result) {
    const until = bt - LAG;
    const ready = [];
    B.inbox = B.inbox.filter((i) => (i.t <= until ? (ready.push(i), false) : true));
    advance(st, until, ready);
    cues(bt);
    predictDodge(bt);
    handleEvents(bt);
    if (st.result) {
      B.endAt = now;
      setTimeout(showResult, 1100);
    }
  }
  if (st.result) bt = st.t + (now - B.endAt);
  // 自分の列（絵はなめらかに）
  const target = laneX(visLane(bt));
  V.px += (target - V.px) * (1 - Math.exp(-dt / 26));
  const sp = shadowPlayer(bt);
  const guarding = sp.guard && !airAt(sp, bt);
  V.skip = B.skip;
  drawBattle(g, st, bt, V, { training: B.training, guarding });
  if (!B.usedTech && st.turn?.kind === 'player') {
    g.font = font(17);
    g.textAlign = 'center';
    g.fillStyle = 'rgba(10,6,26,0.7)';
    g.fillRect(340, 424, 600, 34);
    g.fillStyle = '#ffe9a8';
    g.fillText('J・K・L／U・I・O で技。光る輪が重なる瞬間に次のキーでつなぐ', 640, 447);
    g.textAlign = 'left';
  }
}
requestAnimationFrame(frame);
// 確かめ用（画面の外から今の戦いを見る）
window.__pp = { get B() { return B; }, get S() { return S; } };

function pause() {
  if (!B || B.paused || B.st.result) return;
  B.paused = true;
  B.pauseAt = performance.now();
  suspendAudio();
  show('pause');
  document.querySelectorAll('#pause [data-label]').forEach((b) => {
    b.textContent = b.dataset.label;
    b.closest('button').dataset.armed = '';
  });
  focusFirst($('pause'));
}
function resume() {
  if (!B?.paused) return;
  B.pausedTotal += performance.now() - B.pauseAt;
  B.paused = false;
  B.inbox = [];
  resumeAudio();
  const t = battleTime(performance.now());
  const holdS = down.has('KeyS') || down.has('ArrowDown');
  if (B.sHeld && !holdS) B.inbox.push({ t, k: 'guardUp' });
  if (holdS) B.inbox.push({ t, k: 'guardHold' });
  B.sHeld = holdS;
  show('battle');
}
function quitBattle() {
  const from = B?.from || 'title';
  B = null;
  resumeAudio();
  show(from);
}

function showResult() {
  if (!B) return;
  const st = B.st;
  const s = st.stats;
  $('result-title').textContent = st.result === 'win' ? '勝ち！' : '負け…';
  $('result-title').style.color = st.result === 'win' ? '#ffe9a8' : '#ff9fb0';
  const items = [
    [`${Math.round(st.t / 1000)}秒`, '時間'], [s.just, 'ジャスト'], [s.parry, 'パリィ'],
    [s.step + s.guard, 'ステップ・ガード'], [s.hit, '被弾'], [s.maxCombo, '最大コンボ'],
    [s.link, 'リンク'], [s.cut, 'カットイン'], [s.breaks, 'ブレイク'],
  ];
  $('result-stats').innerHTML = items.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  show('result');
  resultAt = performance.now();
  focusFirst($('result'));
}

// ── キー ──
const down = new Set(); // いま押しているキー（止めた後につづけるときに見る）
let resultAt = 0;
addEventListener('keydown', (e) => {
  down.add(e.code);
  initAudio();
  if (screen === 'battle' && B) {
    if (e.code === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.code === 'KeyQ' && B.training && !e.repeat) {
      B.skip = !B.skip;
      pop(B.skip ? '自分の番を飛ばす' : '自分の番を遊ぶ', 640, 470, '#ffe9a8', 20, 900, battleTime(performance.now()));
      if (B.skip && B.st.turn?.kind === 'player') B.inbox.push({ t: toBattle(e.timeStamp), k: 'pass' });
      return;
    }
    const k = CODE[e.code];
    if (!k) return;
    e.preventDefault();
    if (e.repeat || B.paused || B.st.result) return;
    const t = toBattle(e.timeStamp);
    if (k === 'guard') {
      B.sHeld = true;
      predictParry(t);
    }
    B.inbox.push({ t, k });
    return;
  }
  if (screen === 'settings') {
    capsKey(e, true);
    if (e.code === 'Escape') show('title');
    if (calib.on && (e.code === 'KeyJ' || e.code === 'Space')) calibPress(e.timeStamp);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && e.target.tagName !== 'INPUT') e.preventDefault();
    return;
  }
  menuKey(e);
});
addEventListener('keyup', (e) => {
  down.delete(e.code);
  if (screen === 'settings') capsKey(e, false);
  if (screen === 'battle' && B && (e.code === 'KeyS' || e.code === 'ArrowDown')) {
    B.sHeld = false;
    if (!B.paused && !B.st.result) B.inbox.push({ t: toBattle(e.timeStamp), k: 'guardUp' });
  }
});
addEventListener('blur', () => {
  if (screen === 'battle') pause();
  held.clear();
  down.clear();
  renderCaps();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'battle') pause();
});

// メニュー：W・S（↑↓）で選ぶ、J（Enter）で決める、K（Esc）で戻る
function menuKey(e) {
  const root = $(screen);
  if (!root) return;
  // 結果の画面：出てすぐの押しと押しっぱなしは受けない（連打で飛ばない）
  if (screen === 'result' && (e.repeat || performance.now() - resultAt < 700)) return;
  const btns = [...root.querySelectorAll('.menu button')];
  if (!btns.length) return;
  const i = btns.indexOf(document.activeElement);
  const go = (d) => {
    e.preventDefault();
    sfx.menu();
    btns[(i + d + btns.length) % btns.length].focus();
  };
  if (['KeyW', 'ArrowUp', 'KeyA', 'ArrowLeft'].includes(e.code)) go(-1);
  else if (['KeyS', 'ArrowDown', 'KeyD', 'ArrowRight'].includes(e.code)) go(1);
  else if (['KeyJ', 'Enter', 'Space'].includes(e.code)) {
    e.preventDefault();
    (btns[i] || btns[0]).click();
  } else if (['KeyK', 'Escape'].includes(e.code)) {
    e.preventDefault();
    if (screen === 'pause') resume();
    else if (screen === 'result') quitBattle();
  }
}

function act(a, btn) {
  initAudio();
  // 止める画面の「やり直す」「やめる」は2回押す（戦いのキーの押し間違いで終わらない）
  if (screen === 'pause' && (a === 'retry' || a === 'quit') && btn && !btn.dataset.armed) {
    btn.dataset.armed = '1';
    btn.querySelector('b').textContent = `もう一度押すと${a === 'retry' ? 'やり直す' : 'やめる'}`;
    sfx.menu();
    return;
  }
  sfx.ok();
  if (a === 'settings') show('settings');
  else if (a === 'resume') resume();
  else if (a === 'retry') startBattle(B.enemyId, B.from);
  else if (a === 'quit') quitBattle();
  else startBattle(a);
}
document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act, b)));

// ── 設定と手触り ──
const SLIDERS = [
  { sec: 'sec-d1', key: 'stepEarly', label: 'ジャストステップ：届く前', min: 80, max: 400, step: 10 },
  { sec: 'sec-d1', key: 'stepLate', label: 'よけ：届いた後の猶予', min: 0, max: 120, step: 5 },
  { sec: 'sec-d1', key: 'parryEarly', label: 'パリィ：届く前', min: 20, max: 150, step: 5 },
  { sec: 'sec-d1', key: 'parryLate', label: 'パリィ：届いた後', min: 20, max: 150, step: 5 },
  { sec: 'sec-d1', key: 'linkHalf', label: 'リンク：つなぎ目の前後', min: 40, max: 200, step: 5 },
  { sec: 'sec-d2', key: 'travel.far', label: '届くまで：ファー（遠い）', min: 600, max: 2000, step: 50 },
  { sec: 'sec-d2', key: 'travel.mid', label: '届くまで：ミドル', min: 400, max: 1600, step: 50 },
  { sec: 'sec-d2', key: 'travel.near', label: '届くまで：ニア（近い）', min: 300, max: 1200, step: 50 },
  { sec: 'sec-d2', key: 'jumpMs', label: '跳んでいる長さ', min: 300, max: 900, step: 20 },
  { sec: 'sec-d3', key: 'inputOffset', label: '押すずれ（＋で早めに数える）', min: -120, max: 120, step: 5, setting: true, before: true },
  { sec: 'sec-d3', key: 'audioOffset', label: '音のずれ（＋で早めに鳴らす）', min: -120, max: 120, step: 5, setting: true, before: true },
  { sec: 'sec-snd', key: 'volume', label: '音量', min: 0, max: 1, step: 0.05, setting: true, pct: true, before: true },
];
const DEF_TUNE = makeTune({});
function getVal(d) {
  if (d.setting) return S[d.key];
  const t = makeTune(S.tune);
  return d.key.startsWith('travel.') ? t.travel[d.key.slice(7)] : t[d.key];
}
function defVal(d) {
  if (d.setting) return DEFAULTS[d.key];
  return d.key.startsWith('travel.') ? DEF_TUNE.travel[d.key.slice(7)] : DEF_TUNE[d.key];
}
function setVal(d, v) {
  if (d.setting) S[d.key] = v;
  else if (d.key.startsWith('travel.')) S.tune.travel = { ...(S.tune.travel || {}), [d.key.slice(7)]: v };
  else S.tune[d.key] = v;
  if (d.key === 'volume') setVolume(S.volume, S.mute);
  saveSettings(S);
}
const fmt = (d, v) => (d.pct ? `${Math.round(v * 100)}%` : `${v > 0 && d.setting ? '+' : ''}${v} ms`);
for (const d of SLIDERS) {
  const row = document.createElement('label');
  row.className = 'row-slider';
  row.innerHTML = `<span>${d.label}<br><span class="def">はじめ ${fmt(d, defVal(d))}</span></span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}"><output></output>`;
  const inp = row.querySelector('input');
  const out = row.querySelector('output');
  inp.addEventListener('input', () => {
    const v = Number(inp.value);
    setVal(d, v);
    out.textContent = fmt(d, v);
  });
  d.inp = inp;
  d.out = out;
  const sec = $(d.sec);
  if (d.before && sec.querySelector('.calib, .check')) sec.insertBefore(row, sec.querySelector('.calib, .check'));
  else sec.appendChild(row);
}
function syncSettings() {
  for (const d of SLIDERS) {
    const v = getVal(d);
    d.inp.value = v;
    d.out.textContent = fmt(d, v);
  }
  $('mute').checked = S.mute;
  $('shake').checked = S.shake;
  document.querySelectorAll('#judge button').forEach((b) => b.classList.toggle('on', b.dataset.judge === S.judge));
  $('copied').textContent = '';
}
document.querySelectorAll('#judge button').forEach((b) =>
  b.addEventListener('click', () => {
    S.judge = b.dataset.judge;
    saveSettings(S);
    syncSettings();
  }),
);
$('mute').addEventListener('change', () => {
  S.mute = $('mute').checked;
  setVolume(S.volume, S.mute);
  saveSettings(S);
});
$('shake').addEventListener('change', () => {
  S.shake = $('shake').checked;
  saveSettings(S);
});
$('try').addEventListener('click', () => startBattle('dummy', 'settings'));
$('back').addEventListener('click', () => show('title'));
$('reset').addEventListener('click', () => {
  Object.assign(S, { ...DEFAULTS, volume: S.volume, mute: S.mute, tune: {} });
  saveSettings(S);
  syncSettings();
});
$('copy').addEventListener('click', async () => {
  const t = battleTune(S);
  const text = JSON.stringify({ 判定の段: S.judge, ...t, 押すずれ: S.inputOffset, 音のずれ: S.audioOffset });
  try {
    await navigator.clipboard.writeText(text);
    $('copied').textContent = '写しました（貼り付けて送れます）';
  } catch {
    $('copied').textContent = text;
  }
});

// D3 ずれを測る：目で測る（光だけ）→ 押すずれ、耳で測る（音だけ）→ 音のずれ（目とのちがい）
const calib = { on: false, mode: 'eye', beats: [], presses: [] };
function calibStart(mode) {
  initAudio();
  const n0 = performance.now() + 700;
  const a0 = audioNow() + 0.7 - S.audioOffset / 1000;
  Object.assign(calib, { on: true, mode, beats: [], presses: [] });
  $('calib-use').classList.add('hidden');
  $('calib-out').textContent = `4回の${mode === 'eye' ? '光' : '音'}のあと、8回に合わせて J を押す…`;
  for (let i = 0; i < 12; i++) {
    calib.beats.push({ t: n0 + i * 600, test: i >= 4 });
    if (mode === 'ear') sfx.beat(a0 + i * 0.6, i % 4 === 0);
    else
      setTimeout(() => {
        const el = $('beat');
        el.classList.toggle('pre', i < 4);
        el.classList.add('on');
        setTimeout(() => el.classList.remove('on'), 110);
      }, n0 + i * 600 - performance.now());
  }
  setTimeout(calibDone, n0 + 12 * 600 - performance.now());
  document.activeElement?.blur();
}
$('calib-eye').addEventListener('click', () => calibStart('eye'));
$('calib-ear').addEventListener('click', () => calibStart('ear'));
function calibPress(ts) {
  calib.presses.push(ts);
}
function calibDone() {
  calib.on = false;
  const offs = [];
  for (const p of calib.presses) {
    const b = calib.beats.filter((x) => x.test).reduce((best, x) => (Math.abs(x.t - p) < Math.abs(best.t - p) ? x : best), { t: Infinity });
    if (Math.abs(b.t - p) <= 250) offs.push(p - b.t);
  }
  if (offs.length < 4) {
    $('calib-out').textContent = `合う押しが少なすぎました（${offs.length}回）。もう一度どうぞ。`;
    return;
  }
  const mean = offs.reduce((a, b) => a + b, 0) / offs.length;
  const sd = Math.sqrt(offs.reduce((a, b) => a + (b - mean) ** 2, 0) / offs.length);
  const r5 = (v) => Math.max(-120, Math.min(120, Math.round(v / 5) * 5));
  // 目：押すずれ＝平均。耳：音のずれ＝耳の平均 − 押すずれ（音が遅れて聞こえる分だけ早めに鳴らす）
  calib.value = calib.mode === 'eye' ? r5(mean) : r5(mean - S.inputOffset);
  const name = calib.mode === 'eye' ? '押すずれ' : '音のずれ';
  $('calib-out').textContent = `平均 ${mean > 0 ? '+' : ''}${Math.round(mean)} ms、ばらつき ${Math.round(sd)} ms、${offs.length}回 → ${name} ${calib.value > 0 ? '+' : ''}${calib.value} ms`;
  $('calib-use').textContent = `${name}に入れる`;
  $('calib-use').classList.remove('hidden');
}
$('calib-use').addEventListener('click', () => {
  if (calib.mode === 'eye') S.inputOffset = calib.value;
  else S.audioOffset = calib.value;
  saveSettings(S);
  syncSettings();
  $('calib-use').classList.add('hidden');
});

// D4 同時押し
const CAPS = [['KeyA', 'A'], ['KeyW', 'W'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['Space', 'Space']];
const held = new Set();
$('caps').innerHTML = CAPS.map(([c, l]) => `<span data-code="${c}" class="${c === 'Space' ? 'wide' : ''}">${l}</span>`).join('');
function capsKey(e, down) {
  if (!CAPS.some(([c]) => c === e.code)) return;
  if (e.code === 'Space') e.preventDefault();
  if (down) held.add(e.code);
  else held.delete(e.code);
  renderCaps();
}
function renderCaps() {
  document.querySelectorAll('#caps span').forEach((s) => s.classList.toggle('on', held.has(s.dataset.code)));
  $('caps-out').textContent = held.size ? `いま ${held.size} 個を押している` : 'いくつか同時に押して、全部が光るか見てください。光らないキーは、その組み合わせを鍵盤が拾えません。';
}

show('title');
