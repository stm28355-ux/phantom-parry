// 冒険の記録を端末に残す。壊れていても始められる（migrate がそろえる）
import { migrate } from '../core/game.js';
import { makePreset, PRESETS } from '../core/presets.js';

// テストモード：URL の後ろに ?test=名前（start・r1mid・r1boss・r2・r2boss・r2clear・r3・r3boss・r3clear・r4・r4boss・r4clear・r5・r5boss・r5clear・r6・r6boss・r6clear・r7bell・r7last）。ふつうの記録には触らない
export const TEST = (() => {
  try {
    const t = new URLSearchParams(location.search).get('test');
    return t == null ? null : t in PRESETS ? t : 'start';
  } catch {
    return null;
  }
})();
export const TEST_NAME = TEST ? PRESETS[TEST].name : '';
const KEY = TEST ? 'phantom-parry.save.test.v1' : 'phantom-parry.save.v1';
let testFresh = !!TEST;
const OLD_SEEN = 'phantom-parry.seen.v1'; // 0.2 までの「見切ったアーツ」

export function hasSave() {
  if (TEST) return true;
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
export function loadGame() {
  if (testFresh) {
    // 読み直した直後は決まった進み具合から
    testFresh = false;
    const g = migrate(makePreset(TEST));
    saveGame(g);
    return g;
  }
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    raw = null;
  }
  const g = migrate(raw);
  if (TEST) return g;
  try {
    for (const a of JSON.parse(localStorage.getItem(OLD_SEEN) || '[]')) if (!g.seen.includes(a)) g.seen.push(a);
  } catch {
    /* 古い記録がなくてもよい */
  }
  return g;
}
// 記録を消す（設定は消さない）。テストモードではテストの記録だけ
export function wipeSave() {
  try {
    localStorage.removeItem(KEY);
    if (!TEST) localStorage.removeItem(OLD_SEEN);
  } catch {
    /* 消せなくても遊べる */
  }
  if (TEST) testFresh = true;
}
export function saveGame(g) {
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* 残せなくても遊べる */
  }
}
