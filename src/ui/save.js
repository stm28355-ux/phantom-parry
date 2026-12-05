// 冒険の記録を端末に残す。壊れていても始められる（migrate がそろえる）
import { migrate } from '../core/game.js';

const KEY = 'phantom-parry.save.v1';
const OLD_SEEN = 'phantom-parry.seen.v1'; // 0.2 までの「見切ったアーツ」

export function hasSave() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}
export function loadGame() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    raw = null;
  }
  const g = migrate(raw);
  try {
    for (const a of JSON.parse(localStorage.getItem(OLD_SEEN) || '[]')) if (!g.seen.includes(a)) g.seen.push(a);
  } catch {
    /* 古い記録がなくてもよい */
  }
  return g;
}
export function saveGame(g) {
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* 残せなくても遊べる */
  }
}
