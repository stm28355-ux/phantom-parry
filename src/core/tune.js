// 手触りの数字（判定の幅・速さ）。工程3 の調整の画面で人が触って決める（D1〜D4）。
// 時間はすべてミリ秒。

export const DEFAULT_TUNE = Object.freeze({
  stepEarly: 200, // ジャストステップ：届く何 ms 前から
  stepLate: 50, //   届いた何 ms 後まで（遅れて動いても間に合う分）
  parryEarly: 60, // パリィ：届く何 ms 前から
  parryLate: 60, //  届いた何 ms 後まで
  parryLock: 250, // S を押してから何 ms は、次の押しをパリィにしない（連打よけ）
  linkHalf: 100, // リンク：つなぎ目の前後何 ms
  jumpMs: 500, // 跳んでいる長さ
  homeLock: 300, // ホーミングの列が決まるのは届く何 ms 前
  parryBrk: 30, // パリィ1回でたまるブレイク（スラムは2倍）
  cutLock: 400, // ギャップの外で技のキーを押したら、何 ms カットインを出せない
  travel: Object.freeze({ far: 1200, mid: 900, near: 600 }), // 届くまでの時間
});

export function makeTune(over = {}) {
  return {
    ...DEFAULT_TUNE,
    ...over,
    travel: { ...DEFAULT_TUNE.travel, ...(over.travel || {}) },
  };
}

// 判定の段（設定）。ふつう＝1。ひろい・せまいは幅を掛ける。
export const JUDGE_LEVELS = { wide: 1.4, normal: 1, narrow: 0.7 };

export function applyJudgeLevel(tune, level = 'normal') {
  const m = JUDGE_LEVELS[level] ?? 1;
  return {
    ...tune,
    stepEarly: Math.round(tune.stepEarly * m),
    stepLate: Math.round(tune.stepLate * m),
    parryEarly: Math.round(tune.parryEarly * m),
    parryLate: Math.round(tune.parryLate * m),
    linkHalf: Math.round(tune.linkHalf * m),
  };
}
