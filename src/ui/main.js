// 画面の本体：タイトル・拠点・クエストボード・戦い・設定と手触り。戦いの計算は core/battle.js（同じ入力なら同じ結果）。
// 押した時刻はキーの出来事の時刻（event.timeStamp）を戦いの時計に直して渡す。
// 計算は LAG ms 遅れて進め、少し遅れて届いた入力も正しい順に数える。絵は今の時刻で描く。

import { createBattle, advance, laneAt, airAt, dodgeCheck, actionsFor, liveArts, moveDir } from '../core/battle.js';
import { KIND, ARTS, ENEMIES } from '../data/enemies.js';
import { REGIONS, MATERIALS, DROPS, findQuest } from '../data/regions.js';
import { startSortie, battlePlayer, afterBattle, finishQuest, questOpen, expToNext, levelStats, hpForBattle, isElite, expFor } from '../core/game.js';
import { GLOSS_TABS } from './glossary.js';
import { loadGame, saveGame, hasSave, wipeSave, TEST, TEST_NAME } from './save.js';
import { WEAPON_ORDER, TIER_MAX, tierCost, tierOpen, canForge, forge, setStars, tierMul } from '../core/game.js';
import { SKILL_TREE } from '../data/skills.js';
import { recordBattle, pendingScenes, markScene } from '../core/game.js';
import { SCENES, PEOPLE } from '../data/story.js';
import { drawPerson, drawSceneBg } from './people-art.js';
import { drawBaseBg, drawTitleArt } from './place-art.js';
import { nextSkill, learnSkill, resetSkills, playerFor, equipWeapon, canCraft, craft, equipArmor, equipAcc } from '../core/game.js';
import { ARMOR, ACCS } from '../data/gear.js';
import { createHammer, hammerInput, hammerAdvance, hammerResult } from '../core/hammer.js';
import { drawHammer, newHammerView } from './hammer-draw.js';
import { WEAPONS, FINALE, branchOf, bestRoute, traitOf, TRAIT_TIER } from '../data/weapons.js';
import { makeTune } from '../core/tune.js';
import { loadSettings, saveSettings, battleTune, DEFAULTS, SPEEDS } from './settings.js';
import { initAudio, setVolume, sfx, audioNow, suspendAudio, resumeAudio } from './sound.js';
import { drawBattle, drawBackground, drawVignette, newView, laneX, OUT_UI, W, H, font, KUI, HOW_TEXT } from './draw.js';
import { VERSION } from '../version.js';
import { startPlaylog, exportPlaylog, focusStart, focusEnd } from './playlog.js';
import { pushFx, drawFx } from './fx.js';
import { drawEnemyArt } from './enemy-art.js';

const LAG = 20;
const S = loadSettings();
setVolume(S.volume, S.mute);

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('game');
const g = canvas.getContext('2d');
$('ver').textContent = `版 ${VERSION}`;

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
let G = null; // 冒険の記録
let SORTIE = null; // いまの出撃
let HM = null; // いまの打ち
let settingsFrom = 'title';
const SCREENS = ['title', 'settings', 'pause', 'result', 'base', 'board', 'forge', 'hres', 'skills', 'log', 'equip', 'gloss', 'scene'];
// 操作の記録（playlog.js）：画面の名前を body に入れ、戦いと打ちの間は「集中」で囲む（その間のキーは1つずつ残さない）。
// 戦いは、依頼の戦い（戦い）・ナイトメアログの練習（練習）・トレーニングを分けて残す
let playlogBusy = null;
const BATTLE_KINDS = ['戦い', '練習', 'トレーニング'];
const battleKind = () => (B?.sortie ? '戦い' : B?.enemyId === 'dummy' ? 'トレーニング' : '練習');
function playlogFocus(name) {
  if (name === 'battle') {
    const kind = battleKind();
    if (playlogBusy !== kind) { playlogBusy = kind; focusStart(kind, B?.enemyId ?? ''); }
    return;
  }
  if (name === 'hammer') { playlogBusy = '打ち'; focusStart('打ち', HM?.w ?? ''); return; }
  if (BATTLE_KINDS.includes(playlogBusy) && name === 'pause') return;
  if (BATTLE_KINDS.includes(playlogBusy)) focusEnd(playlogBusy, name === 'result' ? (B?.st?.result === 'win' ? '勝ち' : '負け') : 'やめた', B?.enemyId ?? '');
  if (playlogBusy === '打ち') focusEnd('打ち', name === 'hres' ? '済み' : 'やめた');
  playlogBusy = null;
}
function show(name) {
  if (name === 'settings' && (screen === 'title' || screen === 'base')) settingsFrom = screen;
  screen = name;
  document.body.dataset.screen = name;
  playlogFocus(name);
  hidePop();
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== name);
  if (name === 'title') {
    $('play-label').textContent = TEST ? `テスト：${TEST_NAME}` : hasSave() ? 'つづきから' : 'はじめる';
    focusFirst($('title-menu'));
  }
  if (name === 'settings') syncSettings();
  if (name === 'base') renderBase();
  if (name === 'board') {
    const cur = boardRegions().find((r) => r.id === boardRegion);
    const left = (r) => r?.quests.some((q) => questOpen(G, q.id) && !G.quests[q.id]?.cleared);
    if (!left(cur) && left(boardRegions().find((r) => r.id === defaultBoardRegion()))) boardRegion = defaultBoardRegion();
    renderBoard();
  }
  if ((name === 'base' || name === 'title') && !warmed) setTimeout(warmBattle, 800);
  if (name === 'forge') renderForge();
  if (name === 'skills') renderSkills();
  if (name === 'log') renderLog();
  if (name === 'equip') renderEquip();
  if (name === 'gloss') renderGloss();
}
function focusFirst(menu) {
  const b = menu.querySelector('button');
  if (b) b.focus();
}

// 戦いの絵の下ごしらえ（初めて描く時の止まりを、メニューにいる間に済ませる）。少しずつ、間をあけて
let warmed = false;
function warmBattle() {
  if (warmed) return;
  warmed = true;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const wg = c.getContext('2d');
  const steps = [];
  let st = null;
  let V = null;
  steps.push(() => {
    st = createBattle({ enemy: 'dummy', tune: battleTune(S), seen: Object.keys(ARTS), player: G ? playerFor(G) : undefined });
    V = newView();
    V.enemyId = 'dummy';
  });
  for (let k = 0; k < 6; k++) {
    steps.push(() => {
      for (let t = k * 1500; t < (k + 1) * 1500; t += 150) {
        advance(st, t, []);
        drawBattle(wg, st, t, V, { training: true, guarding: k % 2 === 1 });
      }
    });
  }
  steps.push(() => {
    const t0 = st.t;
    const w = st.player.weapons;
    for (const kind of ['impact', 'counter', 'link', 'just', 'parry', 'guard', 'hurt', 'brk', 'cut', 'finale', 'win']) pushFx(V, kind === 'counter' ? 'impact' : kind, t0, { w: kind === 'counter' ? 'counter' : w[0], big: true, x: 640, y: 500, ang: 0.3, sw: false });
    for (const k of [0.1, 0.4, 0.8]) for (const layer of ['dim', 'enemy', 'back', 'front', 'over']) drawFx(wg, t0 + 400 * k, V, layer);
    V.fx = [];
  });
  const ids = Object.keys(ENEMIES);
  for (let i = 0; i < ids.length; i += 8) {
    steps.push(() => {
      for (const id of ids.slice(i, i + 8)) {
        wg.save();
        wg.translate(640, 400);
        try {
          drawEnemyArt(wg, id, 1000, null, ENEMIES[id].color);
        } catch {
          /* 絵のない敵 */
        }
        wg.restore();
      }
    });
  }
  for (const r of REGIONS) steps.push(() => drawBackground(wg, 0, 1200, r.id));
  const run = () => {
    const f = steps.shift();
    if (!f) return;
    try {
      f();
    } catch {
      steps.length = 0; // 下ごしらえが失敗しても遊べる
      return;
    }
    setTimeout(run, 40);
  };
  run();
}

// ── 戦い ──
const CODE = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'jump', ArrowUp: 'jump', KeyS: 'guard', ArrowDown: 'guard',
  KeyJ: 'k0', KeyK: 'k1', KeyL: 'k2', KeyU: 'k3', KeyI: 'k4', KeyO: 'k5', Space: 'finale',
};

// 見切ったアーツ（ナイトメアログ）は冒険の記録に残す
function loadSeen() {
  if (!G) G = loadGame();
  return G.seen.slice();
}
function saveSeen(set) {
  if (!G) G = loadGame();
  G.seen = [...set];
  saveGame(G);
}

function startBattle(enemyId, from = 'title', extra = {}) {
  initAudio();
  // トレーニングは全部のアーツを知っている（札に種類が出る）
  const practice = !!extra.def;
  // 練習とトレーニングも、記録があれば自分の武器・スキル・防具・アクセサリーで（倒れない・HP は戻る）
  const player = extra.player || (G && (practice || enemyId === 'dummy') ? playerFor(G) : undefined);
  const st = createBattle({ enemy: extra.def || enemyId, tune: battleTune(S), log: true, seen: enemyId === 'dummy' || practice ? Object.keys(ARTS) : loadSeen(), player });
  const V = newView();
  V.enemyId = enemyId;
  V.banner = { text: 'あなたの番', color: '#ffe9a8', t0: 0, dur: 1100 };
  B = {
    st, V, enemyId, from, speed: SPEEDS[S.speed] || 1, player: extra.sortie ? undefined : extra.player,
    sortie: !!extra.sortie, next: null, def: extra.def,
    training: enemyId === 'dummy' || practice,
    t0: performance.now() + 500,
    pausedTotal: 0, paused: false, pauseAt: 0,
    inbox: [], sHeld: false, lastS: -1e9,
    cued: new WeakSet(), gapCued: new WeakSet(), chimeCued: new WeakSet(), pred: new Map(), skip: false, seenN: st.seen.size,
    usedTech: false, endAt: 0, lastFrame: performance.now(),
  };
  if (BATTLE_KINDS.includes(playlogBusy)) { focusEnd(playlogBusy, 'やり直し', enemyId); playlogBusy = null; }
  show('battle');
}

// 出撃の今の戦い（持ち越した HP で始める）
function startSortieBattle() {
  startBattle(SORTIE.battles[SORTIE.i], 'base', { player: battlePlayer(G, SORTIE), sortie: true });
}

// 速さのモード：戦いの時計を speed 倍で進める（判定の幅も実の時間では 1/speed になる）
function battleTime(now) {
  return (now - B.t0 - B.pausedTotal) * B.speed;
}
function toBattle(ts) {
  return (ts - B.t0 - B.pausedTotal - S.inputOffset) * B.speed;
}
function audioAt(x, bt) {
  return audioNow() + (x - bt) / 1000 / B.speed - S.audioOffset / 1000;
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
      const nl = Math.max(0, Math.min(2, cur + moveDir(B.st, i.k, i.t)));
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
  for (const a of liveArts(st))
    for (const h of a.hits) {
      if (h.fake || h.outcome || B.pred.has(h.T) || bt < h.T || bt > h.T + 40) continue;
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
  if (!valid || airAt(st.player, tp)) return;
  const lane = visLane(tp);
  for (const a of liveArts(st))
    for (const h of a.hits) {
      if (h.fake || h.outcome || B.pred.has(h.T) || !KIND[h.kind].guard) continue;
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
  const arts = liveArts(B.st);
  if (!arts.length) return;
  for (const a of arts) {
    if (B.cued.has(a) || bt < a.start - 150) continue;
    B.cued.add(a);
    const s = Math.max(a.start, bt);
    if (a.mirror) sfx.mirror(audioAt(a.start, bt));
    if (a.tilt) sfx.tilt(audioAt(a.start - 300, bt));
    if (a.intr) sfx.alarm(audioAt(a.start, bt));
    const color = { thrust: 1, sweep: 0.9, wave: 0.75, slam: 0.6, grab: 1.15, lowgrab: 0.68 }[a.kind] ?? 1;
    sfx.windup(audioAt(s, bt), (a.release - s) / 1000 / B.speed, color);
    sfx.release(audioAt(a.release, bt));
    if (a.blizzard) sfx.wind(audioAt(s, bt), (a.last - s) / 1000 / B.speed);
  }
  // 時の鐘：最後の当たりから チク・タク・ゴーン（3拍目にスラムが届く）
  for (const a of arts) {
    if (!a.chime || B.chimeCued.has(a)) continue;
    const h = a.hits.find((x) => x.chime);
    const beat = B.st.tune.chimeBeat;
    if (bt < h.T - 2 * beat - 150) continue;
    B.chimeCued.add(a);
    sfx.chimeTick(audioAt(h.T - 2 * beat, bt), false);
    sfx.chimeTick(audioAt(h.T - beat, bt), true);
    sfx.bell(audioAt(h.T, bt));
    pop('チク', 560, ENEMY_Y - 70, '#ffd98a', 22, 450, h.T - 2 * beat);
    pop('タク', 720, ENEMY_Y - 70, '#ffd98a', 22, 450, h.T - beat);
    pop('ゴーン', 640, ENEMY_Y - 90, '#ffb347', 34, 700, h.T);
  }
  for (const a of arts) {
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
    pushFx(V, 'hurt', t, { x: V.px, y: 540 });
    pop(`-${dmg}`, V.px, PLAYER_Y, '#ff6b7a', 30, 800, t);
  } else if (out === 'guard') {
    V.braceT = t;
    pushFx(V, 'guard', t, { x: V.px, y: 520 });
    pop(`ガード -${dmg}`, V.px, PLAYER_Y, ui.color, 22, 800, t);
  } else {
    pop(ui.text, V.px, PLAYER_Y, ui.color, out === 'step' ? 20 : 28, 800, t);
    if (out === 'parry') {
      V.parryT = t;
      pushFx(V, 'parry', t, { x: V.px, y: 500 });
      shake(t, 4, 120);
    }
    if (out === 'just') pushFx(V, 'just', t, { x: V.px });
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
      case 'sway':
        sfx.sway();
        pop(ev.pushed ? '流された！' : '揺れ', laneX(ev.lane), PLAYER_Y - 90, '#7fd6ff', 22, 800, ev.t);
        break;
      case 'jump':
        sfx.jump();
        break;
      case 'turn':
        if (ev.who === 'player') V.banner = ev.intr ? { text: 'あなたの番 ─ 割り込みが来る！', color: '#ff8fc8', t0: ev.t, dur: 1100 } : { text: ev.broken ? 'ブレイク！ あなたの番' : 'あなたの番', color: '#ffe9a8', t0: ev.t, dur: 1000 };
        else V.banner = { text: '敵の番', color: '#ff9fb0', t0: ev.t, dur: 900 };
        sfx.turn(ev.who === 'player');
        if (ev.who === 'player' && B.training && B.skip) B.inbox.push({ t: st.t + 1, k: 'pass' });
        break;
      case 'tech': {
        B.usedTech = true;
        sfx.tech(ev.w);
        V.lastW = ev.w;
        const N = WEAPONS[ev.w].techs[ev.node];
        if (ev.w === 'bow') for (const h of N.hitAt) V.shots.push({ x: V.px + (st.player.weapons[0] === 'bow' ? -34 : 34), y: 516, t0: ev.t + Math.max(0, h - 170), t1: ev.t + h, color: WEAPONS.bow.color });
        if (N.link != null && ev.chain < WEAPONS[ev.w].maxChain) sfx.linkTick(audioAt(ev.t + N.link, bt));
        break;
      }
      case 'techHit':
        V.enemyFlash = ev.t;
        sfx.techHit(ev.dmg >= 25);
        V.popN = (V.popN || 0) + 1;
        pushFx(V, 'impact', ev.t, { w: ev.w, big: ev.dmg >= 25, x: 640 + ((V.popN % 3) - 1) * 18, y: ENEMY_Y + 30 + ((V.popN % 2) - 0.5) * 16, ang: V.popN % 2 ? -0.5 : 0.4 });
        pop(String(ev.dmg), 640 + ((V.popN % 5) - 2) * 36, ENEMY_Y + ((V.popN % 2) * 14), st.enemy.broken ? '#ffb347' : '#ffffff', ev.w ? 26 : 40);
        shake(ev.t, ev.w ? 2 : 10, 140);
        break;
      case 'link':
        sfx.link();
        pushFx(V, 'link', ev.t, { x: 640, y: 230, sw: ev.sw });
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
        pushFx(V, 'cut', ev.t, { w: ev.w, x: 640, y: ENEMY_Y + 30 });
        V.cut = { t: ev.t, w: ev.w, heal: !!WEAPONS[ev.w].cut.find((c) => c.name === ev.name)?.heal };
        pop(`${ev.name} ${ev.dmg}`, 640, ENEMY_Y, '#ffd166', 26);
        pop(`ブレイク ＋${ev.brk}`, 640, ENEMY_Y + 32, '#fff3b0', 18);
        break;
      case 'counter':
        // パリィ・カウンター：たまったコンボを一撃に
        V.enemyFlash = ev.t;
        sfx.counter(ev.combo);
        pop(ev.combo >= 5 ? `カウンター ${ev.dmg}` : String(ev.dmg), 640, ENEMY_Y - 20, ev.combo >= 10 ? '#7fe8ff' : '#dff8ff', 22 + Math.min(20, ev.combo), 1000);
        pushFx(V, 'impact', ev.t, { w: 'counter', big: ev.combo >= 10, x: 640, y: ENEMY_Y + 30 });
        if (ev.combo >= 10) shake(ev.t, 6 + ev.combo / 3, 260);
        break;
      case 'fake':
        // 鏡の偽物：その列にいたら、割れて消えるのを見せる
        sfx.shatter(ev.inLane);
        if (ev.inLane) pop('まぼろし', laneX(ev.lanes[0]), PLAYER_Y - 90, '#e6dcff', 20, 700, ev.T);
        break;
      case 'heal':
        sfx.heal();
        pop(`＋${ev.n}`, V.px, PLAYER_Y - 30, '#6fe6c8', 26, 900);
        break;
      case 'cutMiss':
        pop('ギャップの外', 1100, 490, '#a9b4c8', 15, 500);
        break;
      case 'cutNoTp':
        pop('TP がたりない', 1116, 490, '#a9b4c8', 16, 600);
        break;
      case 'break':
        sfx.brk();
        pushFx(V, 'brk', ev.t, { x: 640, y: ENEMY_Y + 30 });
        V.banner = { text: 'ブレイク！', color: '#ffd166', t0: ev.t, dur: 900 };
        shake(ev.t, 12, 300);
        break;
      case 'finale':
        B.usedTech = true;
        sfx.finale();
        pushFx(V, 'finale', ev.t, { x: V.px });
        V.banner = { text: 'フィナーレ', color: '#ffd166', t0: ev.t, dur: 1100 };
        break;
      case 'phase':
        V.banner = { text: 'ようすが変わった…', color: '#c9a7ff', t0: ev.t, dur: 1300 };
        break;
      case 'win':
        V.resT = ev.t;
        pushFx(V, 'win', ev.t, { x: 640, y: ENEMY_Y + 30 });
        sfx.win();
        break;
      case 'lose':
        V.resT = ev.t;
        pushFx(V, 'lose', ev.t, {});
        sfx.lose();
        break;
    }
  }
  st.events.length = 0;
}

// プレイ時間（タイトル以外で画面が見えている間）。15秒ごとに残す
let playTick = 0;
let playSaved = 0;
function tickPlay(now) {
  const dt = Math.min(200, now - playTick);
  playTick = now;
  if (!G || screen === 'title' || document.hidden || dt <= 0) return;
  G.stats.playMs += dt;
  if (now - playSaved > 15000) {
    playSaved = now;
    saveGame(G);
  }
}
const fmtTime = (ms) => {
  const m = Math.floor(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}時間${m % 60}分` : `${m}分`;
};

const BASE_NAMES = { bell: PEOPLE.bell.name, grant: PEOPLE.grant.name, mimi: PEOPLE.mimi.name };
function frame(now) {
  requestAnimationFrame(frame);
  tickPlay(now);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (HM && (screen === 'hammer' || screen === 'hres')) {
    frameHammer(now);
    return;
  }
  const inn = ['base', 'board', 'forge', 'skills', 'log', 'equip', 'gloss'].includes(screen) || (screen === 'settings' && settingsFrom === 'base');
  if (inn) {
    // 宿の中。上の右のカウンターに3人（選んでいるメニューの人に明かり）
    const focus = screen === 'base' ? document.activeElement?.dataset?.act : screen === 'settings' ? null : screen;
    drawBaseBg(g, now, focus, BASE_NAMES, !['base', 'settings'].includes(screen));
    drawVignette(g);
    return;
  }
  if (!B || ['title', 'settings'].includes(screen)) {
    drawBackground(g, now, 1200);
    if (screen === 'title') drawTitleArt(g, now);
    drawVignette(g);
    return;
  }
  const st = B.st;
  const V = B.V;
  const dt = Math.min(50, now - B.lastFrame);
  B.lastFrame = now;
  let bt = battleTime(B.paused ? B.pauseAt : now);
  if (!B.paused && !st.result) {
    const until = bt - (LAG + Math.max(0, S.inputOffset)) * B.speed; // 遅れがちな人の押しも間に合うように
    const ready = [];
    B.inbox = B.inbox.filter((i) => (i.t <= until ? (ready.push(i), false) : true));
    advance(st, until, ready);
    cues(bt);
    predictDodge(bt);
    handleEvents(bt);
    if (st.result) {
      B.endAt = now;
      if (!B.training && G) {
        recordBattle(G, st);
        if (!G.met.includes(B.enemyId)) G.met.push(B.enemyId);
        saveGame(G);
      }
      setTimeout(showResult, 1100);
    }
  }
  if (st.result) bt = st.t + (now - B.endAt) * B.speed;
  // 自分の列（絵はなめらかに）
  const target = laneX(visLane(bt));
  V.px += (target - V.px) * (1 - Math.exp(-dt / 26));
  V.ptx = target;
  const sp = shadowPlayer(bt);
  const guarding = sp.guard && !airAt(sp, bt) && !st.result;
  V.skip = B.skip;
  // 船の揺れ：溜めの始めから傾き、流れたあと戻る
  let tilt = 0;
  if (st.turn?.kind === 'enemy')
    for (const a of st.turn.arts) {
      if (!a.sway) continue;
      if (bt >= a.start && bt < a.swayAt) tilt = a.sway * 0.035 * Math.min(1, (bt - a.start) / Math.max(1, a.swayAt - a.start));
      else if (bt >= a.swayAt && bt < a.swayAt + 500) tilt = a.sway * 0.035 * (1 - (bt - a.swayAt) / 500);
    }
  // 傾き（地域6）：アーツの間、画面がゆっくり傾いて戻る（見え方だけ）
  if (st.turn?.kind === 'enemy')
    for (const a of st.turn.arts) {
      if (!a.tilt || bt < a.start - 300 || bt > a.last + 400) continue;
      const k = Math.min(1, (bt - a.start + 300) / 500, (a.last + 400 - bt) / 400);
      tilt += a.tilt * 0.075 * k * (1 + 0.15 * Math.sin(bt / 260));
    }
  if (tilt) {
    g.translate(640, 620);
    g.rotate(tilt);
    g.translate(-640, -620);
  }
  drawBattle(g, st, bt, V, { training: B.training, guarding });
  if (B.speed !== 1) {
    g.font = font(15, 800);
    g.textAlign = 'left';
    g.fillStyle = B.speed >= 2 ? '#ff8fd0' : '#ffd166';
    g.fillText(B.speed >= 2 ? 'エクストリーム ×2' : 'ハイスピード ×1.5', 20, 28);
  }
  if (B.sortie && isElite(B.enemyId)) {
    const sec = Math.floor(st.t / 1000);
    g.font = font(15, 800);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(239,232,255,0.8)';
    g.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 20, B.speed !== 1 ? 50 : 28);
  }
  if (tilt) g.setTransform(ratio, 0, 0, ratio, 0, 0);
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
window.__pp = { get B() { return B; }, get S() { return S; }, get G() { return G; }, get SORTIE() { return SORTIE; }, get HM() { return HM; } };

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
  const from = B?.sortie ? 'base' : B?.from || 'title';
  if (B?.sortie) SORTIE = null;
  B = null;
  resumeAudio();
  show(from);
}

function showResult() {
  if (!B) return;
  const st = B.st;
  const s = st.stats;
  let title = st.result === 'win' ? '勝ち！' : '負け…';
  let note = '';
  let menu = [['retry', 'もう一度', 'J'], ['quit', 'もどる', 'K']];
  if (B.sortie && SORTIE && !B.next) {
    B.next = afterBattle(SORTIE, { result: st.result, hpLeft: st.player.hp, stats: { ...s }, ms: st.t });
    if (B.next === 'next') {
      const id = SORTIE.battles[SORTIE.i];
      const hp = isElite(id) ? `全快 ${SORTIE.maxHp}` : `${SORTIE.hp} / ${SORTIE.maxHp}（3割回復）`;
      note = `<p class="next">次は <b>${ENEMIES[id].name}</b>${isElite(id) ? '（強敵）' : ''}　${SORTIE.i + 1} / ${SORTIE.battles.length} 戦目　HP ${hp}</p>`;
      menu = [['next', '次へ', 'J'], ['leave', '拠点へもどる', '2回押す']];
    } else if (B.next === 'retry') {
      note = `<p class="next">同じ相手にもう一度　HP ${hpForBattle(SORTIE)} / ${SORTIE.maxHp}</p>`;
      menu = [['again', 'もう一度', 'J'], ['leave', '拠点へもどる', '2回押す']];
    } else {
      const quest = findQuest(SORTIE.questId);
      B.after = pendingScenes(G, SORTIE.questId, 'after');
      const out = finishQuest(G, SORTIE);
      if (out.regionClear != null && G.stats.laps[out.regionClear] == null) G.stats.laps[out.regionClear] = Math.round(G.stats.playMs);
      saveGame(G);
      title = '依頼クリア！';
      note = rewardHtml(out, quest);
      menu = [['home', '拠点へ', 'J']];
      SORTIE = null;
    }
  }
  $('result-title').textContent = title;
  $('result-title').style.color = st.result === 'win' ? '#ffe9a8' : '#ff9fb0';
  $('result-note').innerHTML = note;
  $('result-menu').innerHTML = menu.map(([a, l, k]) => `<button data-act="${a}"><b data-label="${l}">${l}</b><small>${k}</small></button>`).join('');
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

// ── 物語の場面 ──
let SC = null; // { ids, i, line, done, t0 }
function playScenes(ids, done) {
  SC = { ids, i: 0, line: 0, done, t0: performance.now() };
  show('scene');
  sceneLine();
  requestAnimationFrame(sceneFrame);
}
function sceneNow() {
  return SCENES[SC.ids[SC.i]];
}
function sceneLine() {
  const sc = sceneNow();
  const L = sc.lines[SC.line];
  const P = L.who.startsWith('enemy:') ? { name: ENEMIES[L.who.slice(6)].name, role: '夢のあるじ' } : PEOPLE[L.who];
  $('scene-who').textContent = P.name;
  $('scene-role').textContent = P.role;
  $('scene-line').textContent = L.text;
  const total = SC.ids.reduce((n, id) => n + SCENES[id].lines.length, 0);
  const at = SC.ids.slice(0, SC.i).reduce((n, id) => n + SCENES[id].lines.length, 0) + SC.line + 1;
  $('scene-count').textContent = `${at} / ${total}`;
  SC.lineAt = performance.now();
}
function sceneFrame(now) {
  if (screen !== 'scene' || !SC) return;
  const sc = sceneNow();
  const R = REGIONS.find((r) => r.id === sc.region);
  const t = now - SC.t0;
  drawSceneBg($('scene-art').getContext('2d'), sc, t, R?.color, sc.enemy ? ENEMIES[sc.enemy].color : null);
  const L = sc.lines[SC.line];
  drawPerson($('scene-face').getContext('2d'), L.who, t, L.who.startsWith('enemy:') ? ENEMIES[L.who.slice(6)].color : null);
  requestAnimationFrame(sceneFrame);
}
function sceneKey(e) {
  if (e.repeat || !SC) return;
  if (['KeyJ', 'Enter', 'Space'].includes(e.code)) {
    e.preventDefault();
    if (performance.now() - SC.lineAt < 250) return; // 押しっぱなしで飛ばない
    sfx.menu();
    markScene(G, SC.ids[SC.i]);
    SC.line++;
    if (SC.line >= sceneNow().lines.length) {
      SC.line = 0;
      SC.i++;
    }
    if (SC.i >= SC.ids.length) return endScenes();
    sceneLine();
  } else if (['KeyK', 'Escape'].includes(e.code)) {
    e.preventDefault();
    sfx.menu();
    endScenes();
  }
}
function endScenes() {
  for (const id of SC.ids) markScene(G, id);
  saveGame(G);
  const done = SC.done;
  SC = null;
  done();
}

// ── キー ──
const down = new Set(); // いま押しているキー（止めた後につづけるときに見る）
let resultAt = 0;
addEventListener('keydown', (e) => {
  down.add(e.code);
  initAudio();
  if (screen === 'hammer' && HM) {
    hammerKey(e, true);
    return;
  }
  if (screen === 'scene') {
    sceneKey(e);
    return;
  }
  if (screen === 'battle' && B) {
    if (e.code === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    if (e.code === 'KeyE' && B.training && !e.repeat) {
      // パリィのずれの平均を、押すずれに入れる
      const pr = B.V.offsets.filter((o) => o.kind === 'parry').slice(-6);
      if (pr.length >= 3) {
        const mean = pr.reduce((a, o) => a + o.off, 0) / pr.length;
        S.inputOffset = Math.max(-150, Math.min(150, S.inputOffset + Math.round(mean / 5) * 5));
        saveSettings(S);
        B.V.offsets = [];
        pop(`押すずれ ${S.inputOffset > 0 ? '+' : ''}${S.inputOffset} ms`, 640, 470, '#ffe9a8', 20, 1100, battleTime(performance.now()));
      } else pop('パリィを3回以上してから', 640, 470, '#a9b4c8', 18, 900, battleTime(performance.now()));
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
    if (e.code === 'Escape') show(settingsFrom);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && e.target.tagName !== 'INPUT') e.preventDefault();
    return;
  }
  menuKey(e);
});
addEventListener('keyup', (e) => {
  down.delete(e.code);
  if (screen === 'settings') capsKey(e, false);
  if (screen === 'hammer' && HM) hammerKey(e, false);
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
  if (document.hidden && G) saveGame(G);
  if (document.hidden && screen === 'battle') pause();
  if (document.hidden && screen === 'hammer' && HM) {
    HM = null;
    show('forge');
  }
});

// メニュー：W・S（↑↓）で選ぶ、J（Enter）で決める、K（Esc）で戻る
function menuKey(e) {
  const root = $(screen);
  if (!root) return;
  // 結果の画面：出てすぐの押しと押しっぱなしは受けない（連打で飛ばない）
  // 結果が出た直後のキーは受け付けない（戦いのキーが残って結果を飛ばさないため）。0.7 秒だと人の J（中ほど 0.48 秒）が消えて
  // 二度押しになっていた（1.1.0 の操作の記録、15回中11回）ので 0.35 秒にした
  if ((screen === 'result' || screen === 'hres') && (e.repeat || performance.now() - resultAt < 350)) return;
  // 出どころ・ラップの小窓：K（Esc）で閉じる。ほかのキーでも閉じてから進む
  if (popOpen()) {
    hidePop();
    if (['KeyK', 'Escape'].includes(e.code)) {
      e.preventDefault();
      return;
    }
  }
  // タブ（A・D）は、一覧が空でも切り替える
  if (['board', 'log', 'equip', 'forge', 'gloss'].includes(screen) && ['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
    const d = ['KeyA', 'ArrowLeft'].includes(e.code) ? -1 : 1;
    if (screen === 'board') switchBoardRegion(d);
    else if (screen === 'log') switchLogRegion(d);
    else if (screen === 'forge') switchForgeTab(d);
    else if (screen === 'gloss') switchGlossTab(d);
    else switchEquipTab(d);
    return;
  }
  const btns = [...root.querySelectorAll('.menu button')];
  if (!btns.length) {
    if (['KeyK', 'Escape'].includes(e.code) && ['forge', 'log', 'equip', 'gloss', 'board'].includes(screen)) {
      e.preventDefault();
      sfx.menu();
      show('base');
    }
    return;
  }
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
    else if (screen === 'result' && B?.after?.length) act('home');
    else if (screen === 'result' && (!B?.sortie || B.next === 'clear' || !SORTIE)) quitBattle();
    else if (screen === 'board' || screen === 'forge' || screen === 'skills' || screen === 'log' || screen === 'equip' || screen === 'gloss') {
      sfx.menu();
      show('base');
    } else if (screen === 'hres') {
      sfx.menu();
      HM = null;
      show('forge');
    }
  }
}

function act(a, btn) {
  initAudio();
  // 止める画面の「やり直す」「やめる」は2回押す（戦いのキーの押し間違いで終わらない）
  if (((screen === 'pause' && (a === 'retry' || a === 'quit')) || a === 'leave') && btn && !btn.dataset.armed) {
    btn.dataset.armed = '1';
    btn.querySelector('b').textContent = `もう一度押すと${a === 'retry' ? 'やり直す' : a === 'quit' ? 'やめる' : '拠点へもどる'}`;
    sfx.menu();
    return;
  }
  sfx.ok();
  if (a === 'settings') show('settings');
  else if (a === 'resume') resume();
  else if (a === 'retry') {
    if (B?.sortie && SORTIE) startSortieBattle();
    else if (B) startBattle(B.enemyId, B.from, { def: B.def, player: B.player });
    else show('title');
  } else if (a === 'home' && B?.after?.length) {
    const ids = B.after;
    quitBattle();
    playScenes(ids, () => show('base'));
  } else if (a === 'quit' || a === 'leave' || a === 'home') quitBattle();
  else if (a === 'play') {
    G = loadGame();
    saveGame(G);
    show('base');
  } else if (a === 'board' || a === 'base' || a === 'title') {
    if (a === 'title' && G) saveGame(G);
    show(a);
  }
  else if (a === 'next' || a === 'again') startSortieBattle();
  else if (a === 'forge') {
    HM = null;
    show('forge');
  } else if (a === 'hagain') startHammer(HM.w, HM.tier);
  else if (a === 'skills') show('skills');
  else if (a === 'log') show('log');
  else if (a === 'equip') show('equip');
  else if (a === 'gloss') show('gloss');
  else if (a.startsWith('c:')) {
    const [, kind, id] = a.split(':');
    // 作った後は、一覧の同じ所（次の物）に
    const list = [...$('forge-menu').querySelectorAll('button')];
    const k = list.indexOf(btn);
    const nextKey = (list[k + 1] || list[k - 1])?.dataset.k;
    if (craft(G, kind, id)) {
      saveGame(G);
      sfx.anvil(true);
      renderForge(nextKey);
    }
  } else if (a.startsWith('ea:') || a.startsWith('ec:')) {
    const id = a.slice(3);
    if (a[1] === 'a' ? equipArmor(G, id) : equipAcc(G, id)) {
      saveGame(G);
      sfx.ok();
    }
    renderEquip(a);
  }
  else if (a.startsWith('eq:')) {
    const [, slot, w] = a.split(':');
    if (equipWeapon(G, Number(slot), w)) {
      saveGame(G);
      sfx.ok();
    }
    renderEquip(`${slot}:${w}`);
  }
  else if (a.startsWith('p:')) {
    const [, eid, art] = a.split(':');
    startPractice(eid, art);
  }
  else if (a.startsWith('k:')) {
    if (learnSkill(G, a.slice(2))) {
      saveGame(G);
      renderSkills(a.slice(2));
    }
  } else if (a === 'kreset') {
    resetSkills(G);
    saveGame(G);
    renderSkills();
  }
  else if (a.startsWith('w:')) startHammer(a.slice(2), G.weapons[a.slice(2)].tier);
  else if (a.startsWith('f:')) {
    const [, w, t] = a.split(':');
    if (forge(G, w, Number(t))) {
      saveGame(G);
      startHammer(w, Number(t));
    }
  }
  else if (a.startsWith('q:') || a.startsWith('e:')) {
    const qid = a.slice(2);
    lastQuest = a;
    const go = () => {
      SORTIE = startSortie(G, qid, { eliteOnly: a[0] === 'e' });
      startSortieBattle();
    };
    const sc = pendingScenes(G, qid, 'before');
    if (sc.length) playScenes(sc, go);
    else go();
  } else startBattle(a, screen === 'base' ? 'base' : 'title');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) act(b.dataset.act, b);
});

// ── 設定と手触り ──
const SLIDERS = [
  { sec: 'fine-d1', key: 'stepEarly', label: 'ジャストステップ：届く前', min: 80, max: 400, step: 10 },
  { sec: 'fine-d1', key: 'stepLate', label: 'よけ：届いた後の猶予', min: 0, max: 120, step: 5 },
  { sec: 'fine-d1', key: 'parryEarly', label: 'パリィ：届く前', min: 20, max: 150, step: 5 },
  { sec: 'fine-d1', key: 'parryLate', label: 'パリィ：届いた後', min: 20, max: 150, step: 5 },
  { sec: 'fine-d1', key: 'linkHalf', label: 'リンク：つなぎ目の前後', min: 40, max: 200, step: 5 },
  { sec: 'fine-d2', key: 'travel.far', label: '届くまで：ファー（遠い）', min: 600, max: 2000, step: 50 },
  { sec: 'fine-d2', key: 'travel.mid', label: '届くまで：ミドル', min: 400, max: 1600, step: 50 },
  { sec: 'fine-d2', key: 'travel.near', label: '届くまで：ニア（近い）', min: 300, max: 1200, step: 50 },
  { sec: 'fine-d2', key: 'jumpMs', label: '跳んでいる長さ', min: 300, max: 900, step: 20 },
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
  if (d.before && sec.querySelector('.calib, .check, .note')) sec.insertBefore(row, sec.querySelector('.calib, .check, .note'));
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
  document.querySelectorAll('#speed button').forEach((b) => b.classList.toggle('on', b.dataset.speed === S.speed));
  $('copied').textContent = '';
}
document.querySelectorAll('#speed button').forEach((b) =>
  b.addEventListener('click', () => {
    S.speed = b.dataset.speed;
    saveSettings(S);
    syncSettings();
  }),
);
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
$('back').addEventListener('click', () => show(settingsFrom));
$('playlog-out').addEventListener('click', () => {
  exportPlaylog();
  $('copied').textContent = '操作の記録を書き出しました';
});
$('reset').addEventListener('click', () => {
  Object.assign(S, { ...DEFAULTS, volume: S.volume, mute: S.mute, tune: {} });
  saveSettings(S);
  syncSettings();
});
// 記録を消す：2回押しで確かめる（3秒たつと元に戻る）。設定（手触り・音）は残す
let wipeArmed = -1e9;
$('wipe').addEventListener('click', () => {
  const now = performance.now();
  if (now - wipeArmed > 3000) {
    wipeArmed = now;
    $('wipe').textContent = 'もう一度押すと消す（戻せない）';
    $('wipe').classList.add('armed');
    setTimeout(() => {
      if (performance.now() - wipeArmed >= 2900) {
        $('wipe').textContent = '記録を消す';
        $('wipe').classList.remove('armed');
      }
    }, 3000);
    return;
  }
  wipeArmed = -1e9;
  wipeSave();
  G = null;
  SORTIE = null;
  $('wipe').textContent = '記録を消す';
  $('wipe').classList.remove('armed');
  settingsFrom = 'title';
  show('title');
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

// ── 拠点ドーンベルとクエストボード ──
const MEDAL_TEXT = (m) => (m.kind === 'nohit' ? '強敵に当たらず勝つ' : m.kind === 'parry' ? `パリィ ${m.n}回（出撃の合計）` : `強敵を ${m.sec}秒以内`);
const matName = (id) => MATERIALS[id]?.name || id;
function rewardHtml(out, { quest }) {
  const chips = [`<span class="chip">経験 ＋${out.exp}</span>`];
  if (out.levelUps) chips.push(`<span class="chip gold">レベル ${G.level}！</span>`);
  for (const [id, n] of Object.entries(out.mats)) chips.push(`<span class="chip">${matName(id)} ×${n}</span>`);
  for (const k of out.newMedals) chips.push(`<span class="chip gold">◆ ${MEDAL_TEXT(quest.medals[k])}</span>`);
  if (out.newWeapon) chips.push(`<span class="chip gold">新しい武器 ${WEAPONS[out.newWeapon].name}（装備で付ける）</span>`);
  if (out.newRegion) chips.push(`<span class="chip gold">${REGIONS.find((r) => r.id === out.newRegion).name} が開いた</span>`);
  return `<div class="reward">${chips.join('')}</div>`;
}
function renderBase() {
  if (!G) G = loadGame();
  const s = playerFor(G);
  const need = expToNext(G.level);
  const weapons = G.equip.weapons
    .map((id) => `<li><b style="color:${WEAPONS[id].color}">${WEAPONS[id].name}</b><span>段 ${G.weapons[id].tier}</span><span class="stars">${'★'.repeat(G.weapons[id].stars)}${'☆'.repeat(3 - G.weapons[id].stars)}</span></li>`)
    .join('');
  const mats = Object.entries(G.mats).filter(([, n]) => n > 0);
  $('base-status').innerHTML = `
    <div class="lv"><b>Lv ${G.level}</b><div class="bar"><i style="width:${Math.round((100 * G.exp) / need)}%"></i></div><small>次まで ${need - G.exp}</small></div>
    <div class="st"><span>HP<b>${s.hp}</b></span><span>アタック<b>${s.atk}</b></span><span>ディフェンス<b>${s.def}</b></span><span>スピード<b>${s.spd}</b></span><span>アクション<b>${actionsFor(s.spd)}</b></span><span>リード<b>${s.read}</b></span></div>
    ${G.sp ? `<p class="sp">スキルポイント ${G.sp}</p>` : ''}
    <h3>武器</h3><ul class="weapons">${weapons}</ul>
    ${G.equip.armor || G.equip.acc.length ? `<h3>防具・アクセサリー</h3><div class="reward">${[G.equip.armor && ARMOR[G.equip.armor].name, ...G.equip.acc.map((a) => ACCS[a].name)].filter(Boolean).map((n) => `<span class="chip">${n}</span>`).join('')}</div>` : ''}
    <h3>記録<small>プレイを押すと、地域ごとの時間</small></h3><div class="st rec"><span class="pop-btn" data-pop="laps">プレイ<b>${fmtTimeH(G.stats.playMs)}</b></span><span>勝った戦い<b>${G.stats.wins}</b></span><span>Jステップ<b>${G.stats.just}</b></span><span>パリィ<b>${G.stats.parry}</b></span><span>ブレイク<b>${G.stats.breaks}</b></span><span>カットイン<b>${G.stats.cut}</b></span><span>フィナーレ<b>${G.stats.fin}</b></span><span>最大コンボ<b>${G.stats.maxCombo}</b></span></div>
    <h3>素材</h3>${mats.length ? `<div class="mat-chips">${mats.map(([id, n]) => `<span class="chip" data-m="${id}">${matName(id)}<b>×${n}</b></span>`).join('')}</div>` : '<p class="dim">まだない（依頼で集める）</p>'}`;
  focusFirst($('base-menu'));
}
const fmtTimeH = (ms) => {
  const m = Math.floor(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}<small>時間</small>${m % 60}<small>分</small>` : `${m}<small>分</small>`;
};
// 小窓：押した札の下（はみ出すなら上）に出す。外を押す・キーで閉じる
const POP = document.createElement('div');
POP.id = 'pop';
POP.className = 'pop hidden';
stage.appendChild(POP);
let popKey = null;
const popOpen = () => !POP.classList.contains('hidden');
function hidePop() {
  POP.classList.add('hidden');
  popKey = null;
}
function showPop(anchor, html, key) {
  if (popOpen() && popKey === key) return hidePop();
  POP.innerHTML = html;
  POP.classList.remove('hidden');
  popKey = key;
  const sr = stage.getBoundingClientRect();
  const sc = sr.width / W;
  const ar = anchor.getBoundingClientRect();
  const w = POP.offsetWidth;
  const h = POP.offsetHeight;
  let x = (ar.left - sr.left) / sc;
  let y = (ar.bottom - sr.top) / sc + 6;
  if (y + h > H - 8) y = (ar.top - sr.top) / sc - h - 6;
  POP.style.left = `${Math.max(8, Math.min(W - w - 8, x))}px`;
  POP.style.top = `${Math.max(8, y)}px`;
  sfx.menu();
}
// 素材の出どころ：その素材が手に入る依頼（開いている物だけ名前を出す）と、メダル
function matSourceHtml(m) {
  let rows = '';
  let hidden = 0;
  for (const r of REGIONS)
    for (const q of r.quests) {
      const es = q.battles.filter((e) => DROPS[e]?.[m]);
      if (!es.length) continue;
      if (!G.regions.includes(r.id) || !questOpen(G, q.id)) {
        hidden++;
        continue;
      }
      const n = es.reduce((a, e) => a + DROPS[e][m], 0);
      const names = [...new Set(es.map((e) => (G.met.includes(e) ? ENEMIES[e].name : '？？？')))];
      rows += `<li><i class="edot" style="--c:${r.color}"></i><b>${q.name}</b><span>×${n}</span><small>${names.join('・')}</small></li>`;
    }
  for (const r of REGIONS.filter((x) => x.material === m && G.regions.includes(x.id)))
    rows += `<li><i class="medal">◆</i><b>${r.name}のメダル</b><span>×2</span><small>依頼のメダルを初めて取る</small></li>`;
  return `<h5>${matName(m)}<small>手に入る依頼</small></h5><ul class="src">${rows || '<li class="dim">まだ開いていない依頼で手に入る</li>'}</ul>${rows && hidden ? `<p class="dim">まだ開いていない依頼にもある</p>` : ''}`;
}
// ラップ：地域をクリアした時のプレイ時間と、前の地域からの時間
function lapsHtml() {
  const laps = G.stats.laps || {};
  let prev = null; // 1つ前の地域のラップ（ないと差は出さない）
  let old = false;
  const rows = REGIONS.filter((r) => G.regions.includes(r.id))
    .map((r) => {
      const ms = laps[r.id];
      const done = !!G.quests[r.quests.at(-1).id]?.cleared;
      let v;
      if (ms != null) {
        v = `<span>${fmtTime(ms)}</span><small>${prev != null ? `＋${fmtTime(ms - prev)}` : ''}</small>`;
        prev = ms;
      } else {
        if (done) old = true;
        v = `<span class="dim">${done ? '記録なし' : 'まだ'}</span><small></small>`;
        prev = null;
      }
      return `<li><i class="edot" style="--c:${r.color}"></i><b>${r.post ? '裏 ' : ''}${r.name}</b>${v}</li>`;
    })
    .join('');
  return `<h5>ラップ<small>地域をクリアした時のプレイ時間</small></h5><ul class="laps">${rows}</ul>${old ? '<p class="dim">0.29.0 より前にクリアした地域は記録がない</p>' : ''}`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#pop')) return;
  const m = e.target.closest('[data-m]');
  const p = e.target.closest('[data-pop]');
  if (m && G) showPop(m, matSourceHtml(m.dataset.m), `m:${m.dataset.m}`);
  else if (p && G) showPop(p, lapsHtml(), 'laps');
  else hidePop();
});

// クエストボード：地域ごとのタブ（A・D）。始めは、まだクリアしていない依頼がある一番先の地域
let boardRegion = null;
let lastQuest = null; // 最後に受けた依頼（q: か e:）
function boardRegions() {
  return REGIONS.filter((x) => G.regions.includes(x.id));
}
function defaultBoardRegion() {
  const open = boardRegions();
  const todo = open.filter((r) => r.quests.some((q) => questOpen(G, q.id) && !G.quests[q.id]?.cleared));
  return (todo.at(-1) || open.at(-1)).id;
}
function switchBoardRegion(d) {
  const open = boardRegions();
  const i = open.findIndex((r) => r.id === boardRegion);
  boardRegion = open[(i + d + open.length) % open.length].id;
  sfx.menu();
  renderBoard();
}
function renderBoard() {
  if (!boardRegions().some((r) => r.id === boardRegion)) boardRegion = defaultBoardRegion();
  $('board-tabs').innerHTML = boardRegions()
    .map((r) => {
      const done = r.quests.every((q) => G.quests[q.id]?.cleared);
      return `<i data-r="${r.id}" class="${r.id === boardRegion ? 'on' : ''}" style="--c:${r.color}">${r.post ? '裏' : r.id}${done ? '<b>✔</b>' : ''}</i>`;
    })
    .join('');
  let html = '';
  for (const r of boardRegions().filter((x) => x.id === boardRegion)) {
    html += `<h3 style="color:${r.color}">${r.name}<small>${r.dream}</small></h3>`;
    for (const q of r.quests) {
      if (!questOpen(G, q.id)) {
        html += `<div class="locked"><b>？？？</b><small>前の依頼をクリアすると開く</small></div>`;
        continue;
      }
      const rec = G.quests[q.id];
      const medals = q.medals.map((m, k) => (rec?.medals[k] ? '<i class="on">◆</i>' : '<i>◇</i>')).join('');
      html += `<button data-act="q:${q.id}" data-q="${q.id}"><b>${rec?.cleared ? '✔ ' : ''}${q.name}</b><small class="medals">${medals}</small></button>`;
      if (rec?.cleared) html += `<button class="sub" data-act="e:${q.id}" data-q="${q.id}"><b>└ 強敵だけ</b><small>${ENEMIES[q.battles.at(-1)].name}</small></button>`;
    }
  }
  $('board-menu').innerHTML = html;
  const r0 = boardRegions().find((x) => x.id === boardRegion);
  const next = r0?.quests.find((q) => questOpen(G, q.id) && !G.quests[q.id]?.cleared);
  const pick = (next && $('board-menu').querySelector(`[data-act="q:${next.id}"]`)) || (lastQuest && $('board-menu').querySelector(`[data-act="${lastQuest}"]`));
  if (pick) pick.focus();
  else focusFirst($('board-menu'));
  renderDetail(document.activeElement?.dataset?.q || $('board-menu').querySelector('button')?.dataset.q);
}
function renderDetail(id) {
  const f = id && findQuest(id);
  if (!f) return;
  const q = f.quest;
  const rec = G.quests[q.id];
  const foes = q.battles.map((e) => `<li class="${isElite(e) ? 'elite' : ''}">${ENEMIES[e].name}${isElite(e) ? '<small>強敵</small>' : ''}</li>`).join('');
  const medals = q.medals.map((m, k) => `<li class="${rec?.medals[k] ? 'on' : ''}"><i>${rec?.medals[k] ? '◆' : '◇'}</i>${MEDAL_TEXT(m)}</li>`).join('');
  const drops = {};
  for (const e of q.battles) for (const [m, n] of Object.entries(DROPS[e] || {})) drops[m] = (drops[m] || 0) + n;
  $('board-detail').innerHTML = `<h3>${q.name}</h3><p class="story">${q.text}</p>
    <h4>戦う順<small>${q.gauntlet ? '連戦：全快は最初だけ・勝つたびに3割回復' : 'HP は持ち越し・雑魚の後に3割回復・強敵の前に全快'}</small></h4><ol class="foes">${foes}</ol>
    <h4>メダル<small>初めて取ると ${matName(f.region.material)} ×2</small></h4><ul class="medal-list">${medals}</ul>
    <h4>手に入る物<small>${rec?.cleared ? `強敵だけなら 経験 ＋${expFor(q.battles.at(-1))}` : '素材を押すと、ほかに手に入る依頼が出る'}</small></h4><div class="reward"><span class="chip gold">経験 ＋${q.battles.reduce((a, e) => a + expFor(e), 0)}</span>${Object.entries(drops).map(([m, n]) => `<span class="chip" data-m="${m}">${matName(m)} ×${n}</span>`).join('')}</div>`;
}
$('board-tabs').addEventListener('click', (e) => {
  const r = e.target.closest('[data-r]');
  if (!r) return;
  boardRegion = Number(r.dataset.r);
  sfx.menu();
  renderBoard();
});
$('board-menu').addEventListener('focusin', (e) => renderDetail(e.target.closest('button')?.dataset.q));
$('board-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());
$('base-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());

// ── フォージと打ち ──
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const HAMMER_TYPE = { blade: '速い打ちが続く', bow: '列を大きく跳ぶ・長い印が多い', lance: '2回打つ二重の縁が多い', axe: '重い印、間が長い', wand: '押さえて離す長い印が多い' };
function costHtml(cost) {
  return Object.entries(cost)
    .map(([m, n]) => {
      const have = G.mats[m] || 0;
      return `<span class="chip ${have >= n ? '' : 'short'}" data-m="${m}">${matName(m)} ${have}/${n}</span>`;
    })
    .join('');
}
// タブ：武器・防具・アクセサリー（A・D）。作れない物も選べて、効き目と要る素材が見える
let forgeTab = 0;
function switchForgeTab(d) {
  forgeTab = (forgeTab + d + 3) % 3;
  sfx.menu();
  renderForge();
}
const GEAR_OF = (kind) => (kind === 'armor' ? ARMOR : ACCS);
function forgeGear(kind) {
  return Object.entries(GEAR_OF(kind)).filter(([id, it]) => G.regions.includes(it.region) && !G.owned[kind].includes(id));
}
function renderForge(focus) {
  if (!G) G = loadGame();
  const owned = WEAPON_ORDER.filter((w) => G.weapons[w]);
  const ready = [
    owned.reduce((a, w) => a + [...Array(TIER_MAX - G.weapons[w].tier)].filter((_, k) => canForge(G, w, G.weapons[w].tier + 1 + k).ok).length, 0),
    forgeGear('armor').filter(([id]) => canCraft(G, 'armor', id).ok).length,
    forgeGear('acc').filter(([id]) => canCraft(G, 'acc', id).ok).length,
  ];
  $('forge-tabs').innerHTML = [0, 1, 2]
    .map((k) => `<i data-t="${k}" class="${k === forgeTab ? 'on' : ''}" style="--c:${EQUIP_TABS[k][1]}">${EQUIP_TABS[k][0]}${ready[k] ? `<b>●${ready[k]}</b>` : ''}</i>`)
    .join('');
  let html = '';
  if (forgeTab === 0)
    for (const w of owned) {
      const x = G.weapons[w];
      html += `<button data-act="w:${w}" data-w="${w}" data-k="w:${w}"><b><span style="color:${WEAPONS[w].color}">${WEAPONS[w].name}</span>　段${x.tier} <span class="stars">${starStr(x.stars)}</span></b><small>打ち直す・無料</small></button>`;
      for (let t = x.tier + 1; t <= TIER_MAX; t++)
        if (canForge(G, w, t).ok) html += `<button class="sub" data-act="f:${w}:${t}" data-w="${w}" data-k="f:${w}:${t}"><b>└ 段${t} に鍛える</b><small>素材を払って打つ</small></button>`;
    }
  else {
    const kind = forgeTab === 1 ? 'armor' : 'acc';
    const gear = forgeGear(kind);
    for (const r of REGIONS.filter((x) => gear.some(([, it]) => it.region === x.id))) {
      html += `<h3 style="color:${r.color}">${r.name}</h3>`;
      for (const [id, it] of gear.filter(([, it2]) => it2.region === r.id)) {
        const lack = Object.entries(it.cost).filter(([m, n]) => (G.mats[m] || 0) < n);
        if (!lack.length) html += `<button data-act="c:${kind}:${id}" data-g="${kind}:${id}" data-k="g:${kind}:${id}"><b>${it.name}</b><small>作る</small></button>`;
        else html += `<button class="cant" data-g="${kind}:${id}" data-k="g:${kind}:${id}"><b>${it.name}</b><small>${lack.map(([m, n]) => `${matName(m)} ${G.mats[m] || 0}/${n}`).join('・')}</small></button>`;
      }
    }
    if (!gear.length) html = `<p class="dim">開いている地域の${kind === 'armor' ? '防具' : 'アクセサリー'}は、全部作った</p>`;
  }
  $('forge-menu').innerHTML = html;
  const btn = focus && $('forge-menu').querySelector(`[data-k="${focus}"]`);
  if (btn) btn.focus();
  else focusFirst($('forge-menu'));
  const cur = $('forge-menu').contains(document.activeElement) ? document.activeElement : null;
  if (cur?.dataset.g) renderGearDetail('forge-detail', cur.dataset.g);
  else if (cur?.dataset.w) renderForgeDetail(cur.dataset.w);
  else $('forge-detail').innerHTML = '<p class="story">作った物は装備の画面で付ける。地域を進むと、作れる物が増える。</p>';
}
$('forge-tabs').addEventListener('click', (e) => {
  const t = e.target.closest('[data-t]');
  if (!t) return;
  forgeTab = Number(t.dataset.t);
  sfx.menu();
  renderForge();
});
function renderGearDetail(target, key) {
  const [kind, id] = key.split(':');
  const it = (kind === 'armor' ? ARMOR : ACCS)[id];
  if (!it) return;
  $(target).innerHTML = `<h3>${it.name}<small>${kind === 'armor' ? '防具' : 'アクセサリー'}</small></h3><p class="story">${it.text}</p>
    ${target === 'forge-detail' ? `<h4>作るのに要る素材<small>素材を押すと、手に入る依頼が出る</small></h4><div class="reward">${costHtml(it.cost)}</div>` : ''}`;
}
function renderForgeDetail(w) {
  const x = w && G.weapons[w];
  if (!x) return;
  let rows = '';
  for (let t = 1; t <= TIER_MAX; t++) {
    let state;
    if (t < x.tier) state = '<span class="dim">済</span>';
    else if (t === x.tier) state = `<span class="stars">${starStr(x.stars)}</span>`;
    else if (!tierOpen(G, t)) state = `<span class="dim">${t === 7 ? 'ラスボスの後' : `${REGIONS.find((r) => r.id === t - 1)?.name || `地域${t - 1}`} のボスで開く`}</span>`;
    else state = costHtml(tierCost(t));
    const gain = tierGain(w, t);
    rows += `<li class="${t === x.tier ? 'now' : ''}"><b>段${t}</b><span>威力 ×${tierMul(t, 1).toFixed(2)}${gain ? `<small class="gain">＋${gain}</small>` : ''}</span><div>${state}</div></li>`;
  }
  $('forge-detail').innerHTML = `<h3 style="color:${WEAPONS[w].color}">${WEAPONS[w].name}<small>いまの威力 ×${tierMul(x.tier, x.stars).toFixed(2)}</small></h3>
    <p class="story">打ちの型：${HAMMER_TYPE[w]}。出来栄え ★2 で威力＋3%、★3 で＋6%。打ち直しは無料で、一番良い ★ を残す</p>
    <h4>段<small>素材を押すと、手に入る依頼が出る</small></h4><ul class="tiers">${rows}</ul>`;
}
$('forge-menu').addEventListener('focusin', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.g) renderGearDetail('forge-detail', b.dataset.g);
  else renderForgeDetail(b?.dataset.w);
});
$('forge-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());

const HKEY = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyJ: 'strike', KeyS: 'hold', ArrowDown: 'hold' };
function startHammer(w, tier) {
  initAudio();
  HM = { h: createHammer(w, tier), w, tier, t0: performance.now() + 800, V: newHammerView(), evi: 0, nb: 0, endAt: 0, frozen: 0 };
  show('hammer');
}
function hammerKey(e, isDown) {
  if (isDown && e.code === 'Escape') {
    e.preventDefault();
    HM = null;
    show('forge');
    return;
  }
  const k = HKEY[e.code];
  if (!k) return;
  e.preventDefault();
  if (isDown && e.repeat) return;
  const t = e.timeStamp - HM.t0 - S.inputOffset;
  if (!isDown) {
    if (k === 'hold') hammerInput(HM.h, { t, k: 'release' });
    return;
  }
  if (k === 'strike') HM.V.swing = e.timeStamp - HM.t0;
  hammerInput(HM.h, { t, k });
}
function frameHammer(now) {
  const h = HM.h;
  const V = HM.V;
  let t = now - HM.t0;
  if (screen === 'hammer') {
    hammerAdvance(h, t - LAG);
    // 拍（数え始めの4拍から）
    const first = h.notes[0].T - 4 * h.beat;
    while (first + HM.nb * h.beat < Math.min(t + 150, h.end - 1000)) {
      const bt = first + HM.nb * h.beat;
      if (bt > t - 30) sfx.beat(audioNow() + (bt - t) / 1000 - S.audioOffset / 1000, HM.nb % 4 === 0);
      HM.nb++;
    }
    for (; HM.evi < h.events.length; HM.evi++) {
      const ev = h.events[HM.evi];
      const x = laneX(ev.lane ?? 1);
      if (ev.type === 'move') sfx.move();
      else if (ev.type === 'strike' && !ev.ok) {
        sfx.step();
        V.pops.push({ text: ev.late ? '2回目が遅い' : '空振り', color: '#a9b4c8', x, y: 450, t0: t, size: 20 });
      } else if (ev.type === 'note') {
        if (ev.res === 'miss') {
          V.pops.push({ text: '×', color: '#ff6b7a', x, y: 440, t0: t });
          continue;
        }
        const good = ev.res === 'good';
        sfx.anvil(good);
        V.pops.push({ text: good ? 'いい！' : 'よし', color: good ? '#ffe27a' : '#dfe6ff', x, y: 430, t0: t, size: good ? 34 : 26 });
        for (let i = 0; i < (good ? 14 : 7); i++) {
          const a = -Math.PI * (0.1 + 0.8 * ((i * 0.618) % 1));
          V.sparks.push({ x, y: 600, vx: Math.cos(a) * (0.6 + (i % 3) * 0.3), vy: Math.sin(a) * (0.8 + (i % 4) * 0.25), t0: t, c: good ? '#ffe27a' : '#ff9a3d' });
        }
      } else if (ev.type === 'quench') {
        sfx.quench();
        if (!ev.ok) V.pops.push({ text: ev.off < 0 ? '離すのが早い' : '離すのが遅い', color: '#a9d8ff', x: laneX(ev.lane), y: 450, t0: t, size: 20 });
      } else if (ev.type === 'hold' && ev.ok) {
        sfx.anvil(false); // 押さえている間は「S を押さえたまま…」が出る
      } else if (ev.type === 'strike' && ev.first) sfx.anvil(false);
    }
    if (h.done && !HM.endAt) {
      HM.endAt = now;
      setTimeout(showHammerResult, 600);
    }
  } else t = HM.frozen;
  V.hx += (laneX(h.lane) - V.hx) * 0.45;
  drawHammer(g, h, t, V, { name: WEAPONS[HM.w].name, color: WEAPONS[HM.w].color });
}
function showHammerResult() {
  if (!HM || screen !== 'hammer') return;
  HM.frozen = performance.now() - HM.t0;
  const r = hammerResult(HM.h);
  const before = G.weapons[HM.w].stars;
  const up = setStars(G, HM.w, r.stars);
  saveGame(G);
  const x = G.weapons[HM.w];
  $('hres-title').innerHTML = `<span class="stars big">${starStr(r.stars)}</span>`;
  $('hres-note').innerHTML = up
    ? `<p class="next">出来栄えが ${starStr(before)} → <b>${starStr(x.stars)}</b>　威力 ×${tierMul(x.tier, x.stars).toFixed(2)}</p>`
    : `<p class="next">いまの ${starStr(x.stars)} を残す（威力 ×${tierMul(x.tier, x.stars).toFixed(2)}）</p>`;
  const gain = tierGain(HM.w, x.tier);
  if (gain) $('hres-note').innerHTML += `<p class="next">段${x.tier} で開いた物：<b>${gain}</b>（装備の画面で見られる）</p>`;
  const items = [[r.good, 'いい'], [r.ok, 'よし']];
  $('hres-stats').innerHTML = items.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  sfx.win();
  show('hres');
  resultAt = performance.now();
  focusFirst($('hres'));
}

// ── スキル ──
function renderSkills(focus) {
  if (!G) G = loadGame();
  let html = '';
  for (const d of SKILL_TREE) {
    const k = G.skills[d.id] || 0;
    const n = nextSkill(G, d.id);
    const dots = d.nodes.map((_, i) => `<i class="${i < k ? 'on' : ''}" style="--c:${d.color}"></i>`).join('');
    html += `<button data-act="k:${d.id}" data-d="${d.id}" class="${n && G.sp >= n.cost ? '' : 'cant'}"><b style="color:${d.color}">${d.name}</b><small class="dots">${dots}</small><small>${n ? `次 ${n.cost}P` : '全部'}</small></button>`;
  }
  html += `<button data-act="kreset" data-d=""><b>振り直す</b><small>無料・全部外してポイントを戻す</small></button>`;
  $('skills-menu').innerHTML = html;
  $('skills-sp').textContent = `スキルポイント ${G.sp}`;
  const btn = focus && $('skills-menu').querySelector(`[data-d="${focus}"]`);
  if (btn) btn.focus();
  else focusFirst($('skills-menu'));
  renderSkillDetail(focus || SKILL_TREE[0].id);
}
function renderSkillDetail(id) {
  const d = SKILL_TREE.find((x) => x.id === id);
  if (!d) {
    $('skills-detail').innerHTML = '<h3>振り直す</h3><p class="story">取ったスキルを全部外して、ポイントを戻します。強敵ごとに試してかまいません。</p>';
    return;
  }
  const k = G.skills[d.id] || 0;
  const rows = d.nodes.map((n, i) => `<li class="${i < k ? 'on' : i === k ? 'next' : ''}" style="--c:${d.color}"><i></i><b>${n.cost}P</b><span>${n.text}</span></li>`).join('');
  $('skills-detail').innerHTML = `<h3 style="color:${d.color}">${d.name}<small>${d.about}</small></h3>
    <p class="story">上から順に取る。J で次の1つを取る。ポイントが足りないと取れない</p><ul class="nodes">${rows}</ul>`;
}
$('skills-menu').addEventListener('focusin', (e) => renderSkillDetail(e.target.closest('button')?.dataset.d));
$('skills-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());

// ── ナイトメアログ（敵とアーツの図鑑）と練習 ──
const RANK_TEXT = { minion: '雑魚', elite: '強敵', boss: 'ボス' };
const DIST_TEXT = { far: 'ファー', mid: 'ミドル', near: 'ニア' };
function artsOf(eid) {
  const names = [];
  for (const P of ENEMIES[eid].phases) for (const r of P.rotation) {
    const a = typeof r === 'string' ? r : r.art;
    if (!names.includes(a)) names.push(a);
  }
  return names;
}
// 裏の深い型（deep）は元の敵と同じ物なので、ログには出さない
const logEnemies = () => Object.keys(ENEMIES).filter((id) => !ENEMIES[id].training && !ENEMIES[id].deep).sort((a, b) => ENEMIES[a].region - ENEMIES[b].region);
const met = (eid) => G.met.includes(eid);
let logRegion = null;
let logFocus = null; // 最後に練習した物（p:…）
function logRegions() {
  const ids = [...new Set(logEnemies().map((id) => ENEMIES[id].region))];
  const seenR = ids.filter((r) => logEnemies().some((id) => ENEMIES[id].region === r && met(id)));
  return REGIONS.filter((r) => (seenR.length ? seenR : ids.slice(0, 1)).includes(r.id));
}
function switchLogRegion(d) {
  const rs = logRegions();
  const i = rs.findIndex((r) => r.id === logRegion);
  logRegion = rs[(i + d + rs.length) % rs.length].id;
  logFocus = null;
  sfx.menu();
  renderLog();
}
function renderLog() {
  if (!G) G = loadGame();
  const rs = logRegions();
  if (!rs.some((r) => r.id === logRegion)) logRegion = rs.at(-1).id;
  $('log-tabs').innerHTML = rs
    .map((r) => {
      const es = logEnemies().filter((id) => ENEMIES[id].region === r.id);
      const done = es.every((id) => met(id) && artsOf(id).every((a) => G.seen.includes(a)));
      return `<i data-r="${r.id}" class="${r.id === logRegion ? 'on' : ''}" style="--c:${r.color}">${r.post ? '裏' : r.id}${done ? '<b>✔</b>' : ''}</i>`;
    })
    .join('');
  let html = '';
  let n = 0;
  for (const eid of logEnemies().filter((id) => ENEMIES[id].region === logRegion)) {
    const e = ENEMIES[eid];
    if (!met(eid)) {
      html += `<div class="locked"><b>？？？</b><small>${REGIONS.find((r) => r.id === e.region)?.name || ''}</small></div>`;
      continue;
    }
    n++;
    const arts = artsOf(eid);
    const seen = arts.filter((a) => G.seen.includes(a));
    html += `<button data-act="p:${eid}" data-e="${eid}"><b><i class="edot" style="--c:${e.color}"></i>${e.name}</b><small>見切った ${seen.length}/${arts.length}・全部を練習</small></button>`;
    for (const a of seen) html += `<button class="sub" data-act="p:${eid}:${a}" data-e="${eid}"><b>└ <i class="kdot" style="background:${KUI[ARTS[a].kind].color}"></i>${ARTS[a].name}</b><small>だけ練習</small></button>`;
  }
  // 埋まり具合（出会った悪夢と見切ったアーツ）。全部そろうと金の印
  const all = logEnemies();
  const arts = [...new Set(all.flatMap(artsOf))];
  const nMet = all.filter(met).length;
  const nSeen = arts.filter((x) => G.seen.includes(x)).length;
  const full = nMet === all.length && nSeen === arts.length;
  html = `<p class="log-sum ${full ? 'full' : ''}"><span>悪夢 <b>${nMet}</b>/${all.length}</span><span>アーツ <b>${nSeen}</b>/${arts.length}</span>${full ? '<em>★ ナイトメアログが全部埋まった</em>' : ''}</p>` + html;
  $('log-menu').innerHTML = html;
  const back = logFocus && $('log-menu').querySelector(`[data-act="${logFocus}"]`);
  if (back) back.focus();
  else focusFirst($('log-menu'));
  renderLogDetail(document.activeElement?.dataset?.e || $('log-menu').querySelector('button')?.dataset.e);
}
function renderLogDetail(eid) {
  if (!eid) {
    $('log-detail').innerHTML = '<p class="story">まだ出会った悪夢はいない。依頼で戦うと、会った悪夢とアーツがここに残る。</p>';
    return;
  }
  const e = ENEMIES[eid];
  const arts = artsOf(eid);
  const rows = arts
    .map((a) => {
      if (!G.seen.includes(a)) return '<li class="dim"><i class="kdot"></i><b>？</b><span>まだ見ていない</span></li>';
      const A = ARTS[a];
      const k = KUI[A.kind];
      const hits = A.hits.length > 1 ? `${A.hits.length}回` : '';
      return `<li><i class="kdot" style="background:${k.color}"></i><b>${A.name}</b><span style="color:${k.color}">${k.label}${hits ? '・' + hits : ''}</span><span>${HOW_TEXT[k.how]}</span></li>`;
    })
    .join('');
  $('log-detail').innerHTML = `<h3><i class="edot" style="--c:${e.color}"></i>${e.name}<small>${REGIONS.find((r) => r.id === e.region)?.name || ''}の${RANK_TEXT[e.rank]}</small></h3>
    <div class="st"><span>HP<b>${e.hp}</b></span><span>距離<b class="small">${DIST_TEXT[e.distance]}</b></span><span>ブレイク<b>${e.brkMax}</b></span><span>経験<b>${expFor(eid)}</b></span></div>
    ${DROPS[eid] ? `<div class="reward drops">${Object.entries(DROPS[eid]).map(([m, n]) => `<span class="chip" data-m="${m}">${matName(m)} ×${n}</span>`).join('')}</div>` : ''}
    <h4>アーツ<small>J で練習（倒れない・HP は戻る）</small></h4><ul class="arts">${rows}</ul>`;
}
$('log-tabs').addEventListener('click', (e) => {
  const r = e.target.closest('[data-r]');
  if (!r) return;
  logRegion = Number(r.dataset.r);
  logFocus = null;
  sfx.menu();
  renderLog();
});
$('log-menu').addEventListener('focusin', (e) => renderLogDetail(e.target.closest('button')?.dataset.e));
$('log-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());
function startPractice(eid, art) {
  const e = ENEMIES[eid];
  logFocus = art ? `p:${eid}:${art}` : `p:${eid}`;
  logRegion = e.region;
  const list = art ? [art] : artsOf(eid).filter((a) => G.seen.includes(a));
  if (!list.length) return;
  const def = { ...e, hp: 9999, training: true, phases: [{ hpBelow: 1, rotation: list }] };
  startBattle(eid, 'log', { def });
}

// ── 装備（武器2つ） ──
const RANGE_TEXT = { near: 'ニア', mid: 'ミドル', far: 'ファー' };
const WEAPON_TEXT = { blade: '速い。リンクが多い', bow: 'TP がたまりやすい', lance: '派生が多い', axe: '重い。ブレイクが大きい', wand: 'カットインが強い。回復の技' };
let equipTab = 0; // 0 武器・1 防具・2 アクセサリー
const EQUIP_TABS = [['武器', '#ffd166'], ['防具', '#7fb3ff'], ['アクセサリー', '#ff9fc8']];
function switchEquipTab(d) {
  const n = equipTabs().length;
  equipTab = (equipTab + d + n) % n;
  sfx.menu();
  renderEquip();
}
function equipTabs() {
  return [0, G.owned.armor.length ? 1 : -1, G.owned.acc.length ? 2 : -1].filter((x) => x >= 0);
}
function renderEquip(focus) {
  if (!G) G = loadGame();
  if (focus) equipTab = focus.startsWith('ea:') ? 1 : focus.startsWith('ec:') ? 2 : 0;
  if (!equipTabs().includes(equipTab)) equipTab = 0;
  $('equip-tabs').innerHTML = equipTabs()
    .map((k) => {
      const cnt = k === 0 ? '' : k === 1 ? (G.equip.armor ? '<b>●</b>' : '') : G.equip.acc.length ? `<b>●${G.equip.acc.length}</b>` : '';
      return `<i data-t="${k}" class="${k === equipTab ? 'on' : ''}" style="--c:${EQUIP_TABS[k][1]}">${EQUIP_TABS[k][0]}${cnt}</i>`;
    })
    .join('');
  const owned = WEAPON_ORDER.filter((w) => G.weapons[w]);
  let html = '';
  if (equipTab === 0) ['武器1（J・K・L）', '武器2（U・I・O）'].forEach((label, slot) => {
    html += `<h3>${label}</h3>`;
    for (const w of owned) {
      const on = G.equip.weapons[slot] === w;
      html += `<button data-act="eq:${slot}:${w}" data-w="${w}" data-k="${slot}:${w}" class="${on ? 'on' : ''}"><b>${on ? '● ' : ''}<span style="color:${WEAPONS[w].color}">${WEAPONS[w].name}</span></b><small>段${G.weapons[w].tier} ${starStr(G.weapons[w].stars)}</small></button>`;
    }
  });
  if (equipTab === 1 && G.owned.armor.length) {
    html += '<h3>防具<small>1つ</small></h3>';
    for (const id of G.owned.armor) {
      const on = G.equip.armor === id;
      html += `<button data-act="ea:${id}" data-k="ea:${id}" data-g="armor:${id}" class="${on ? 'on' : ''}"><b>${on ? '● ' : ''}${ARMOR[id].name}</b><small>${on ? 'もう一度で外す' : '付ける'}</small></button>`;
    }
  }
  if (equipTab === 2 && G.owned.acc.length) {
    html += `<h3>アクセサリー<small>2つまで・いま ${G.equip.acc.length}</small></h3>`;
    for (const id of G.owned.acc) {
      const on = G.equip.acc.includes(id);
      html += `<button data-act="ec:${id}" data-k="ec:${id}" data-g="acc:${id}" class="${on ? 'on' : ''}"><b>${on ? '● ' : ''}${ACCS[id].name}</b><small>${on ? 'もう一度で外す' : G.equip.acc.length >= 2 ? `${ACCS[G.equip.acc[0]].name} と替える` : '付ける'}</small></button>`;
    }
  }
  $('equip-menu').innerHTML = html;
  const btn = focus && $('equip-menu').querySelector(`[data-k="${focus}"]`);
  if (btn) btn.focus();
  else focusFirst($('equip-menu'));
  const cur = $('equip-menu').contains(document.activeElement) ? document.activeElement : btn;
  if (cur?.dataset.g) renderGearDetail('equip-detail', cur.dataset.g);
  else renderEquipDetail(cur?.dataset.w || G.equip.weapons[0]);
}
// 数字の書き方：倍率は小数1けた。TP は増える物を＋、払う物を−
function numText({ pow, brk, heal, tpUp, tpCost }) {
  return [`×${pow.toFixed(1)}`, brk ? `ブレイク${brk}` : '', heal ? `回復${Math.round(heal * 100)}%` : '', tpUp ? `TP＋${tpUp}` : '', tpCost != null ? `TP−${tpCost}` : ''].filter(Boolean).join(' ');
}
function techNum(X) {
  return numText({ pow: X.pow.reduce((a, b) => a + b, 0), brk: X.brk, heal: X.heal, tpUp: X.tp });
}
// 一番強い道を「J→J→K→L（名前→名前…）」で
function routeText(w, tier) {
  const W = WEAPONS[w];
  const keys = bestRoute(w, tier);
  let id = W.base[keys[0]];
  const names = [W.techs[id].name];
  for (const k of keys.slice(1)) {
    id = branchOf(w, id, tier)[k] || W.base[k];
    names.push(W.techs[id].name);
  }
  return `<b>${keys.map((k) => 'JKL'[k]).join('→')}</b>　${names.join('→')}`;
}
// 段で開く物（鍛冶の段の表と、打ちの結果）
function tierGain(w, t) {
  const W = WEAPONS[w];
  const g = (W.grow || []).find((x) => x.tier === t);
  const out = [];
  if (g) out.push(`派生 ${W.techs[g.to].name}`);
  if (t === TRAIT_TIER && W.trait) out.push(`特性 ${W.trait.name}`);
  return out.join('・');
}
function renderEquipDetail(w) {
  const W = WEAPONS[w];
  if (!W) return;
  const x = G.weapons[w];
  const p = playerFor(G);
  const end = (T) => (T.link == null ? '<small class="end">締め</small>' : '<small>つなげる</small>');
  const row = (key, T, right = end(T), cls = '') => `<li class="${cls}"><b>${key}</b><span>${T.name} <i class="num">${techNum(T)}</i></span>${right}</li>`;
  const techs = W.base.map((id, k) => row('JKL'[k], W.techs[id])).join('');
  // 派生：つなぐ時のキーで別の技になる（段で増える）。技ごとに1段
  const der = Object.keys(W.techs)
    .flatMap((id) => Object.entries(branchOf(w, id, x.tier)).map(([kk, n]) => [id, Number(kk), n]))
    .map(([from, k, n]) => `<li><span class="from">${W.techs[from].name} から <b class="key">${'JKL'[k]}</b></span><span>${W.techs[n].name} <i class="num">${techNum(W.techs[n])}</i></span>${end(W.techs[n])}</li>`)
    .join('');
  const later = (W.grow || [])
    .filter((g) => g.tier > x.tier)
    .map((g) => `<li class="dim"><span class="from">${W.techs[g.from].name} から <b class="key">${'JKL'[g.key]}</b></span><span>${W.techs[g.to].name} <i class="num">${techNum(W.techs[g.to])}</i></span><small>段${g.tier} で開く</small></li>`)
    .join('');
  const tr7 = W.trait;
  const on7 = x.tier >= TRAIT_TIER;
  // カットイン：払う TP は、アクセサリー・スキル・段7 の特性を入れた数
  const cuts = W.cut
    .map((c, k) => {
      const tp = Math.max(0, Math.round(c.tp * (1 + (p.tuneAdd.cutTpMul || 0))) - (on7 ? tr7?.cutTp || 0 : 0));
      return `<li><b>${'JKL'[k]}</b><span>${c.name} <i class="num">${numText({ pow: c.pow, brk: c.brk, heal: c.heal, tpCost: tp })}</i></span><small></small></li>`;
    })
    .join('');
  const fin = `<li><b class="wide">Space</b><span>${FINALE.name} <i class="num">${numText({ pow: FINALE.pow[0], brk: FINALE.brk, tpCost: 100 })}</i></span><small>どの武器も</small></li>`;
  $('equip-detail').innerHTML = `<h3 style="color:${W.color}">${W.name}<small>段${x.tier} ${starStr(x.stars)}　威力 ×${tierMul(x.tier, x.stars).toFixed(2)}</small></h3>
    <p class="story">${WEAPON_TEXT[w]}。得意の距離 ${RANGE_TEXT[W.range]}・つなげる技 ${W.maxChain + (p.tuneAdd.chainAdd || 0)}つ</p>
    <h4>技<small>武器2 なら U・I・O</small></h4><ul class="techs">${techs}</ul>
    <h4>派生<small>つなぐ時に押すキーで変わる</small></h4><ul class="techs der">${der}${later}</ul>
    <p class="story">おすすめの道：${routeText(w, x.tier)}</p>
    ${tr7 ? `<p class="story ${on7 ? '' : 'dim'}">特性「${tr7.name}」：${tr7.text}${on7 ? '' : '　<small>段7 で付く</small>'}</p>` : ''}
    <h4>カットイン・フィナーレ<small>カットインは敵の番のギャップで</small></h4><ul class="techs">${cuts}${fin}</ul>`;
}
$('equip-tabs').addEventListener('click', (e) => {
  const t = e.target.closest('[data-t]');
  if (!t) return;
  equipTab = Number(t.dataset.t);
  sfx.menu();
  renderEquip();
});
$('equip-menu').addEventListener('focusin', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.g) renderGearDetail('equip-detail', b.dataset.g);
  else renderEquipDetail(b?.dataset.w);
});
$('equip-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());

// ── 用語集（A・D で種類、W・S で言葉） ──
let glossTab = 0;
let glossFocus = null;
const glossTerms = (k) => GLOSS_TABS[k].terms.filter((t) => t.need == null || (t.need === 'dawn' ? G.dawn : G.regions.includes(t.need)));
function switchGlossTab(d) {
  glossTab = (glossTab + d + GLOSS_TABS.length) % GLOSS_TABS.length;
  glossFocus = null;
  sfx.menu();
  renderGloss();
}
function renderGloss() {
  if (!G) G = loadGame();
  $('gloss-tabs').innerHTML = GLOSS_TABS.map((t, k) => `<i data-t="${k}" class="${k === glossTab ? 'on' : ''}" style="--c:${t.color}">${t.name}</i>`).join('');
  // 2列。W・S の順に合わせて、左の列を上から下、次に右の列
  const terms = glossTerms(glossTab);
  $('gloss-menu').style.gridTemplateRows = `repeat(${Math.ceil(terms.length / 2)}, auto)`;
  $('gloss-menu').innerHTML = terms.map((t) => `<button data-gl="${t.id}"><b>${t.name}</b></button>`).join('');
  const b = glossFocus && $('gloss-menu').querySelector(`[data-gl="${glossFocus}"]`);
  (b || $('gloss-menu').querySelector('button'))?.focus();
  renderGlossDetail(document.activeElement?.dataset?.gl);
}
function renderGlossDetail(id) {
  const tab = GLOSS_TABS[glossTab];
  const t = tab.terms.find((x) => x.id === id);
  if (!t) return;
  glossFocus = id;
  const kinds = t.kinds ? `<ul class="arts">${Object.values(KUI).map((k) => `<li><i class="kdot" style="background:${k.color}"></i><b>${k.label}</b><span>${HOW_TEXT[k.how]}</span></li>`).join('')}</ul>` : '';
  const rows = t.rows ? `<ul class="gl-rows">${t.rows.map(([a, b2]) => `<li><b>${a}</b><span>${b2}</span></li>`).join('')}</ul>` : '';
  $('gloss-detail').innerHTML = `<h3 style="color:${tab.color}">${t.name}<small>${tab.name}</small></h3>${(t.body || []).map((x) => `<p class="story">${x}</p>`).join('')}${kinds}${rows}`;
}
$('gloss-tabs').addEventListener('click', (e) => {
  const t = e.target.closest('[data-t]');
  if (!t) return;
  glossTab = Number(t.dataset.t);
  glossFocus = null;
  sfx.menu();
  renderGloss();
});
$('gloss-menu').addEventListener('focusin', (e) => renderGlossDetail(e.target.closest('button')?.dataset.gl));
$('gloss-menu').addEventListener('pointerover', (e) => e.target.closest('button')?.focus());

if (!TEST) startPlaylog();
show('title');
