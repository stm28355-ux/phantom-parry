// 設定（この端末に保存）。手触りのつまみ（tune）もここに入る。
import { makeTune, applyJudgeLevel } from '../core/tune.js';

const KEY = 'phantom-parry.settings.v1';

export const DEFAULTS = Object.freeze({
  volume: 0.6,
  mute: false,
  judge: 'normal', // wide・normal・narrow
  inputOffset: 0, // 押した時刻をずらす（＋なら早めに数える。遅れがちな人向け）
  audioOffset: 0, // 音を鳴らす時刻をずらす（＋なら早めに鳴らす）
  shake: true,
  speed: 'normal', // normal・high（1.5倍）・extreme（2倍）。釣り合いはふつうで合わせる
  tune: {}, // 手触りのつまみ（DEFAULT_TUNE との違いだけ）
});

export const SPEEDS = { normal: 1, high: 1.5, extreme: 2 };

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...raw, tune: { ...(raw.tune || {}) } };
  } catch {
    return { ...DEFAULTS, tune: {} };
  }
}

export function saveSettings(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 保存できなくても遊べる */
  }
}

// 戦いに渡すつまみ：手触りのつまみ → 判定の段
export function battleTune(s) {
  return applyJudgeLevel(makeTune(s.tune), s.judge);
}
