// スキルツリー4方向。方向ごとに5つを順に取る（費用 1〜5、全部で 60）。スキルポイントはレベルで1つ（最大 39）なので全部は取れない。
// 振り直しは拠点で無料。mod は戦いの自分（hp・atk・def・spd・read）と判定・TP（tune に足す）を変える
export const SKILL_TREE = [
  {
    id: 'eye', name: '見切り', color: '#b79cff', about: 'リード・ジャストの幅',
    nodes: [
      { cost: 1, text: 'ジャストステップの幅 届く前 ＋10ms', mod: { tune: { stepEarly: 10 } } },
      { cost: 2, text: 'パリィの幅 前後 ＋8ms', mod: { tune: { parryEarly: 8, parryLate: 8 } } },
      { cost: 3, text: 'リード ＋1（オーメンの札が1枚多く見える）', mod: { read: 1 } },
      { cost: 4, text: 'ジャストステップの幅 届いた後 ＋15ms', mod: { tune: { stepLate: 15 } } },
      { cost: 5, text: 'リード ＋1', mod: { read: 1 } },
    ],
  },
  {
    id: 'guard', name: '守り', color: '#6fe3ff', about: 'ディフェンス・パリィ・ブレイク',
    nodes: [
      { cost: 1, text: 'ディフェンス ＋2', mod: { def: 2 } },
      { cost: 2, text: 'パリィのブレイク ＋6', mod: { tune: { parryBrk: 6 } } },
      { cost: 3, text: 'ガードで受ける量 20% → 12%', mod: { tune: { guardMul: -0.08 } } },
      { cost: 4, text: 'HP ＋24', mod: { hp: 24 } },
      { cost: 5, text: 'カウンターの威力 コンボ1つごと ＋0.1', mod: { tune: { counterPer: 0.1 } } },
    ],
  },
  {
    id: 'foot', name: '足さばき', color: '#9fd39a', about: 'スピード・ジャストステップ・TP',
    nodes: [
      { cost: 1, text: 'ジャストステップの TP ＋2', mod: { tune: { tpJust: 2 } } },
      { cost: 2, text: 'スピード ＋5', mod: { spd: 5 } },
      { cost: 3, text: 'スピード ＋5（スピード 20 でアクション 3）', mod: { spd: 5 } },
      { cost: 4, text: 'ジャストステップの TP ＋3', mod: { tune: { tpJust: 3 } } },
      { cost: 5, text: 'スピード ＋10（スピード 30 でアクション 4）', mod: { spd: 10 } },
    ],
  },
  {
    id: 'chain', name: '連撃', color: '#ffd166', about: 'リンク・アタック・カットイン',
    nodes: [
      { cost: 1, text: 'リンクの幅 前後 ＋15ms', mod: { tune: { linkHalf: 15 } } },
      { cost: 2, text: 'アタック ＋2', mod: { atk: 2 } },
      { cost: 3, text: 'カットインの TP −20%', mod: { tune: { cutTpMul: -0.2 } } },
      { cost: 4, text: 'リンクの TP ＋2', mod: { tune: { tpLink: 2 } } },
      { cost: 5, text: 'アタック ＋4', mod: { atk: 4 } },
    ],
  },
];
