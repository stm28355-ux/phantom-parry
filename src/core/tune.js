// 手触りの数字（判定の幅・速さ）。工程3 の調整の画面で人が触って決める（D1〜D4）。
// 時間はすべてミリ秒。

export const DEFAULT_TUNE = Object.freeze({
  stepEarly: 100, // ジャストステップ：届く何 ms 前から（②で人が決めた）
  stepLate: 40, //   届いた何 ms 後まで（遅れて動いても間に合う分）
  parryEarly: 40, // パリィ：届く何 ms 前から
  parryLate: 40, //  届いた何 ms 後まで
  parryLock: 250, // S を押してから何 ms は、次の押しをパリィにしない（連打よけ）
  linkHalf: 100, // リンク：つなぎ目の前後何 ms
  jumpMs: 500, // 跳んでいる長さ
  homeLock: 300, // ホーミングの列が決まるのは届く何 ms 前
  parryBrk: 30, // パリィ1回でたまるブレイク（スラムは2倍）
  counterPow: 0.5, // パリィ・カウンターの威力：0.5＋0.6×コンボ（コンボ 20 で 12.5、技の1番ぶん）
  counterPer: 0.6,
  counterBrk: 2, // カウンターのブレイク：コンボ1つにつき
  cutLock: 400, // ギャップの外で技のキーを押したら、何 ms カットインを出せない
  tpJust: 8, // ジャストステップで たまる TP
  tpParry: 4,
  tpLink: 3,
  guardMul: 0.2, // ガードで受ける量
  cutTpMul: 1, // カットインの TP の掛け
  chainAdd: 0, // コンボの長さの上限に足す（砂時計）
  finaleMul: 1, // フィナーレの威力の掛け
  chimeBeat: 500, // 時の鐘：チク・タク・ゴーンの間（ms）
  intrDelay: 500, // 割り込み：自分の番の始めから何 ms で溜め始める
  actionsAdd: 0, // 自分の番の技の数に足す（女王の手鏡）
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
