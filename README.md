# Phantom Parry（ファントム・パリィ）

眠りの国に入り込む悪夢を、夢渡りの剣士が狩るリズムの RPG。敵の攻撃に合わせて、左右に動く・跳ぶ・防ぐ。攻撃の合間に技を差し込み、自分の番はつなぎ目で押してコンボをつなぐ。

- 遊ぶ：https://stm28355-ux.github.io/phantom-parry/ （PC のブラウザ、キーボード）
- いまは試作（0.1.0）：地域1 の雑魚と強敵、全部の種類を出すトレーニング、手触りの調整
- 企画：`docs/plan.md`、決めたこと：`docs/decisions.md`、状況：`docs/status.md`

## 操作

| キー | すること |
|---|---|
| A・D | 左・右へ1つ動く |
| W | 跳ぶ |
| S | 防ぐ（当たる瞬間に押すとパリィ、押し続けるとガード） |
| J・K・L／U・I・O | 武器1／武器2 の技。敵の番のギャップではカットイン |
| Space | フィナーレ（TP 100） |
| Esc | 止める |

## 確かめ方

```
npm test
node tools/measure.mjs --n 20   # ボットで勝率・長さ
npm run serve                   # http://localhost:5211/
```
