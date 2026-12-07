// 敵のアーツ（攻撃）と敵。運はない：行動は決まった順（ローテーション）。
//
// アーツ：windup（溜め ms）のあと放つ。hits は放ってから at ms 後に飛び出し、
// 届くまでの時間（距離で決まる）で足元に届く。lanes は
//   'aim'  … 飛び出す瞬間に自分がいる列
//   'aim2' … その列ともう1列（端なら内側、真ん中なら side の側）
//   'all'  … 3列
//   'home' … 自分の列を追い、届く homeLock ms 前に列が決まる
//   'mir'  … 飛び出す瞬間の列の鏡写し（真ん中を軸に反対の列。真ん中にいれば side の側、ふだんは左）
// 当たりのくせ：pause { at, ms }＝道のりの at で ms 止まる（フェイント）、shift { at, a, b }＝道のりの at まで a 倍の速さ・そこから b 倍、
// fake＝鏡の偽物（色が薄く、当たらない）
//   [0,1] … 決まった列（0=左 1=真ん中 2=右）
// gap はアーツの後のギャップ（ms、カットインできる）。after はギャップがないときの間。

export const KIND = {
  thrust: { name: 'スラスト', guard: true, jump: false },
  sweep: { name: 'スイープ', guard: true, jump: false },
  wave: { name: 'ウェーブ', guard: true, jump: true },
  slam: { name: 'スラム', guard: true, jump: false, parryBreak: 2 },
  grab: { name: 'グラブ', guard: false, jump: false },
  lowgrab: { name: 'アンクルグラブ', guard: false, jump: true },
};

export const ARTS = {
  // ── 地域1 ララバイウッド ──
  lamb_poke: { name: 'ねむり角', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 300 },
  lamb_sweep: { name: 'ゆりかご払い', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], gap: 900 },
  lamb_quick: { name: 'うたた寝突き', kind: 'thrust', windup: 500, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }], after: 300 },

  owl_dive: { name: 'サイレントダイブ', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 380, lanes: 'aim', pow: 1 }], after: 350 },
  owl_wing: { name: 'ハッシュウィング', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 450, lanes: [1, 2], pow: 1 }], gap: 900 },
  owl_hush: { name: 'しーっ', kind: 'thrust', windup: 1100, hits: [{ at: 0, lanes: 'aim', pow: 1.4 }], gap: 800 },
  owl_storm: { name: '羽根の嵐', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 260, lanes: 'aim', pow: 0.8 }, { at: 520, lanes: 'aim', pow: 0.8 }], after: 400 },

  // ── トレーニングの相手（全部の種類） ──
  // 地域1 ララバイウッド：スラスト・スイープ。突きと薙ぎが1つのアーツに混ざる、間が揺れる（タ・タタン）
  moth_flutter: { name: 'ひらひら粉', kind: 'sweep', windup: 750, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 300 },
  moth_dust: { name: 'ねむり粉', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 350, lanes: 'aim', pow: 0.8 }], after: 300 },
  moth_mix: { name: 'まどろみの舞', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 420, lanes: 'aim2', kind: 'sweep', pow: 0.8 }], gap: 900 },
  cap_bounce: { name: 'ぽよん', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 300 },
  cap_rhythm: { name: 'タ・タタン', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.7 }, { at: 440, lanes: 'aim', pow: 0.7 }, { at: 600, lanes: 'aim', pow: 0.7 }], after: 350 },
  cap_pillow: { name: 'まくら投げ', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: 'aim2', pow: 1.1 }], gap: 900 },
  wolf_bite: { name: 'ねむり牙', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1.2 }], after: 300 },
  wolf_claw: { name: 'あくび爪', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 320, lanes: 'aim2', kind: 'sweep', pow: 1 }], after: 350 },
  wolf_howl: { name: '遠吠え', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 400, lanes: [1, 2], pow: 1 }, { at: 560, lanes: 'aim', kind: 'thrust', pow: 1 }], gap: 900 },
  witch_note: { name: '子守唄の音符', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim', pow: 0.9 }], after: 300 },
  witch_lull: { name: 'ララバイ', kind: 'sweep', windup: 950, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 380, lanes: [1, 2], pow: 1 }, { at: 760, lanes: [0, 1], pow: 1 }], gap: 900 },
  witch_cradle: { name: 'ゆりかごの針', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim2', kind: 'sweep', pow: 0.9 }, { at: 450, lanes: 'aim', pow: 0.9 }], after: 350 },
  witch_eye: { name: 'ねむりの瞳', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.3 }], gap: 900 },
  // 地域2 ドロウンハーバー：ウェーブ（跳ぶ）。波の後に追いの突き（早めに跳んで降りてから動く）
  crab_pinch: { name: 'はさみ', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 300 },
  crab_splash: { name: 'しぶき', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  crab_combo: { name: 'しぶきばさみ', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 0.9 }, { at: 560, lanes: 'aim', kind: 'thrust', pow: 0.9 }], gap: 900 },
  bub_shot: { name: 'あわ玉', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 300, lanes: 'aim', pow: 0.8 }], after: 300 },
  bub_wave: { name: 'あわの波', kind: 'wave', windup: 800, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  bub_rise: { name: 'うきあがり', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }, { at: 420, lanes: 'all', kind: 'wave', pow: 0.9 }], gap: 900 },
  ghost_swing: { name: 'いかり振り', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: 'aim2', pow: 1.1 }], after: 300 },
  ghost_chain: { name: 'くさりの手', kind: 'thrust', windup: 850, hits: [{ at: 0, lanes: 'home', pow: 1.1 }], after: 350 },
  ghost_tide: { name: '満ち潮', kind: 'wave', windup: 950, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 600, lanes: 'all', pow: 1 }], gap: 900 },
  eel_bite: { name: 'うなぎ牙', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1.2 }], after: 300 },
  eel_wave: { name: 'うねり', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1.1 }], after: 350 },
  eel_coil: { name: 'とぐろ', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 540, lanes: 'aim', kind: 'thrust', pow: 1.1 }, { at: 900, lanes: 'all', kind: 'wave', pow: 1 }], gap: 900 },
  buoy_bash: { name: 'ブイ打ち', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: [0, 1], pow: 1.1 }, { at: 420, lanes: [1, 2], pow: 1.1 }], after: 350 },
  buoy_flood: { name: '高波', kind: 'wave', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  buoy_lance: { name: 'もり突き', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 260, lanes: 'aim2', kind: 'sweep', pow: 1 }], after: 350 },
  cap_cannon: { name: '大砲', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'aim', pow: 1.3 }, { at: 350, lanes: 'aim', pow: 1.3 }], after: 350 },
  cap_broadside: { name: 'いっせい砲火', kind: 'sweep', windup: 1000, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 300, lanes: [1, 2], pow: 1 }, { at: 600, lanes: 'all', kind: 'wave', pow: 1 }], gap: 900 },
  cap_maelstrom: { name: '渦潮', kind: 'wave', windup: 950, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 520, lanes: 'aim', kind: 'thrust', pow: 1.1 }, { at: 860, lanes: 'all', kind: 'wave', pow: 1 }], gap: 900 },
  cap_hook: { name: 'かぎ爪', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'home', pow: 1.3 }], after: 350 },
  // 地域3 クロックタワー：スラム（防ぐだけ・パリィでブレイク）。時計の拍（500ms）で刻む
  gear_nibble: { name: '歯車かじり', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 250, lanes: 'aim', pow: 0.8 }], after: 300 },
  gear_roll: { name: '歯車ころがし', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 350 },
  gear_drop: { name: 'ねじ落とし', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.1 }], gap: 900 },
  bat_tick: { name: 'チク・タク', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 500, lanes: 'aim', pow: 0.9 }], after: 300 },
  bat_swing: { name: 'ふりこ', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 0.9 }, { at: 500, lanes: [1, 2], pow: 0.9 }, { at: 1000, lanes: [0, 1], pow: 0.9 }], gap: 900 },
  bat_echo: { name: 'こだま', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'home', pow: 1 }], after: 350 },
  golem_bong: { name: '鐘打ち', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.2 }], gap: 900 },
  golem_stomp: { name: '足ぶみ', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  golem_arm: { name: 'ふりこ腕', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: 'aim2', pow: 1 }, { at: 600, lanes: 'all', kind: 'slam', pow: 1.1 }], gap: 900 },
  knight_cut: { name: '長針斬り', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 400, lanes: 'aim', pow: 1 }], after: 350 },
  knight_sweep: { name: '短針払い', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 400, lanes: [1, 2], pow: 1 }], after: 350 },
  knight_noon: { name: '正午の一撃', kind: 'slam', windup: 1200, hits: [{ at: 0, lanes: 'all', pow: 1.4 }], gap: 900 },
  knight_wind: { name: 'ぜんまい巻き', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 500, lanes: 'aim', kind: 'thrust', pow: 1 }], gap: 900 },
  hawk_peck: { name: 'ついばみ', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 250, lanes: 'aim', pow: 0.8 }, { at: 500, lanes: 'aim', pow: 0.8 }], after: 350 },
  hawk_call: { name: 'カッコウ', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.3 }], gap: 900 },
  hawk_dive: { name: '急降下', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.2 }, { at: 500, lanes: 'aim2', kind: 'sweep', pow: 1 }], gap: 900 },
  hawk_tail: { name: '尾羽の足払い', kind: 'lowgrab', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 560, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  keeper_tick: { name: '秒針', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 500, lanes: 'aim', pow: 0.9 }, { at: 1000, lanes: 'aim', pow: 0.9 }], after: 350 },
  keeper_hands: { name: '両の針', kind: 'sweep', windup: 900, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 500, lanes: [1, 2], pow: 1 }, { at: 1000, lanes: 'all', kind: 'slam', pow: 1.2 }], gap: 900 },
  keeper_hour: { name: '時報', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.1 }, { at: 1000, lanes: 'all', pow: 1.1 }], gap: 900 },
  keeper_rewind: { name: '巻き戻し', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 500, lanes: 'home', kind: 'thrust', pow: 1.1 }], after: 350 },
  keeper_stop: { name: '時よ止まれ', kind: 'thrust', windup: 1500, hits: [{ at: 0, lanes: 'aim', pow: 1.5 }], gap: 900 },
  // 地域4 スノウグローブ：グラブ（動くだけ）とフェイント（途中で止まる：pause）
  bun_hop: { name: 'ぴょん突き', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim', pow: 0.9 }], after: 300 },
  bun_grab: { name: 'ゆきうさ掴み', kind: 'grab', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 350 },
  bun_flurry: { name: 'こな雪', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 0.9 }, { at: 500, lanes: 'aim', kind: 'grab', pow: 1 }], gap: 900 },
  snow_ball: { name: '雪玉', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1.1, pause: { at: 0.5, ms: 450 } }], after: 350 },
  snow_roll: { name: '雪ころがし', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  snow_arms: { name: '枝の腕', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 450, lanes: [1, 2], pow: 1 }], gap: 900 },
  peng_slide: { name: 'すべりこみ', kind: 'wave', windup: 800, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 500, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  peng_grab: { name: 'ひれ掴み', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 350 },
  peng_dive: { name: '腹ダイブ', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.2 }], gap: 900 },
  bear_hug: { name: 'ベアハッグ', kind: 'grab', windup: 950, hits: [{ at: 0, lanes: 'aim2', pow: 1.3 }], after: 350 },
  bear_swipe: { name: '氷の爪', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 450, lanes: [1, 2], pow: 1 }], after: 350 },
  bear_slam: { name: '雪崩おとし', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.4 }], gap: 900 },
  bear_feint: { name: 'ためらい突き', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'aim', pow: 1.3, pause: { at: 0.45, ms: 550 } }], gap: 900 },
  fox_flick: { name: 'きらめき', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.8 }, { at: 260, lanes: 'aim', pow: 0.8 }, { at: 520, lanes: 'aim', pow: 0.8 }], after: 350 },
  fox_home: { name: 'オーロラの目', kind: 'thrust', windup: 850, hits: [{ at: 0, lanes: 'home', pow: 1.2, pause: { at: 0.5, ms: 400 } }], gap: 900 },
  fox_tail: { name: '尾のひと払い', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }, { at: 450, lanes: 'aim', kind: 'grab', pow: 1 }], after: 350 },
  fox_veil: { name: 'まぼろし', kind: 'lowgrab', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 550, lanes: 'aim', kind: 'thrust', pow: 1, pause: { at: 0.5, ms: 300 } }], gap: 900 },
  doll_snow: { name: '雪のワルツ', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 350, lanes: 'aim', pow: 0.9, pause: { at: 0.5, ms: 350 } }, { at: 700, lanes: 'aim', pow: 0.9 }], after: 350 },
  doll_grab: { name: 'ガラスの手', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }, { at: 550, lanes: 'aim', pow: 1.1 }], after: 350 },
  doll_shake: { name: 'グローブ揺らし', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 700, lanes: 'all', kind: 'slam', pow: 1.2 }], gap: 900 },
  doll_freeze: { name: '凍える時', kind: 'thrust', windup: 1000, hits: [{ at: 0, lanes: 'home', pow: 1.5, pause: { at: 0.5, ms: 700 } }], gap: 900 },
  // ── 地域5 ミラーホール ──
  shard_poke: { name: 'かけら突き', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }], after: 300 },
  shard_twin: { name: 'ふたごの光', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1 }], after: 350 },
  shard_dart: { name: 'はやがけ', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1, shift: { at: 0.5, a: 0.6, b: 2 } }], after: 300 },
  cat_paw: { name: 'ねこパンチ', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 280, lanes: 'aim', pow: 0.9 }], after: 300 },
  cat_mirror: { name: 'うつしみ', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: 'aim2', fake: true }, { at: 0, lanes: 'mir', side: 'R', pow: 1 }], gap: 900 },
  cat_pounce: { name: 'とびかかり', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'home', pow: 1.1 }], after: 350 },
  candle_flick: { name: 'ゆらぎ火', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1, shift: { at: 0.6, a: 0.7, b: 2.2 } }], after: 300 },
  candle_wave: { name: 'ろうの波', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  candle_drip: { name: 'したたり', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.2 }], gap: 900 },
  jest_twin: { name: 'ふたり芸', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1.1 }, { at: 450, lanes: 'aim', pow: 1 }], after: 350 },
  jest_swap: { name: 'いれかわり', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], fake: true }, { at: 0, lanes: [1, 2], pow: 1.1 }], gap: 900 },
  jest_pin: { name: 'ピン投げ', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.2, shift: { at: 0.4, a: 0.5, b: 1.8 } }], after: 350 },
  jest_bow: { name: 'おじぎ', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  jest_pop: { name: 'びっくり箱', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 300 },
  lynx_dash: { name: 'ガラスの駆け', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1.1, shift: { at: 0.5, a: 1.6, b: 0.6 } }], after: 350 },
  lynx_claw: { name: 'ひっかき', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 420, lanes: [1, 2], pow: 1 }], after: 350 },
  lynx_eye: { name: 'にらみ', kind: 'thrust', windup: 1000, hits: [{ at: 0, lanes: 'home', pow: 1.3 }], gap: 900 },
  lynx_grab: { name: 'かみつき', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'aim2', pow: 1.2 }], after: 350 },
  lynx_snap: { name: 'すきまの爪', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 1.1, shift: { at: 0.5, a: 0.7, b: 1.8 } }], after: 300 },
  queen_shards: { name: 'かけらの雨', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 320, lanes: 'aim', fake: true }, { at: 320, lanes: 'mir', pow: 0.9 }, { at: 640, lanes: 'aim', pow: 0.9 }], after: 350 },
  queen_reflect: { name: 'はね返し', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: 'aim2', fake: true }, { at: 0, lanes: 'mir', side: 'R', pow: 1.1 }, { at: 500, lanes: 'aim', kind: 'thrust', pow: 1 }], gap: 900 },
  queen_gaze: { name: 'まなざし', kind: 'thrust', windup: 1100, hits: [{ at: 0, lanes: 'home', pow: 1.4, shift: { at: 0.5, a: 0.6, b: 1.8 } }], gap: 900 },
  queen_curtain: { name: '鏡のカーテン', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 700, lanes: 'aim', kind: 'thrust', pow: 1, shift: { at: 0.5, a: 1, b: 1.6 } }], after: 350 },
  queen_crown: { name: 'ティアラ落とし', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  queen_hand: { name: 'つかむ手', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }, { at: 550, lanes: 'home', pow: 1.1 }], after: 350 },
  queen_glint: { name: 'きらめく指', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 300 },
  // ── 地域6 ラストドリーム ──
  baku_sniff: { name: 'くんくん', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 300, lanes: 'aim', pow: 0.9 }], after: 300 },
  baku_wave: { name: 'あくびの波', kind: 'wave', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 550, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  baku_eat: { name: 'ひと飲み', kind: 'grab', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.2 }], gap: 900 },
  star_fall: { name: '流れ星', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.2 }], gap: 900 },
  star_dash: { name: 'ほうき星', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1, shift: { at: 0.4, a: 0.7, b: 2 } }], after: 300 },
  star_twin: { name: 'ふたご星', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1 }], after: 350 },
  cap_flop: { name: 'ずり落ち', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 350 },
  cap_feint: { name: 'ねぼけ突き', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1.1, pause: { at: 0.5, ms: 400 } }], after: 350 },
  cap_roll: { name: 'ねがえり', kind: 'lowgrab', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 650, lanes: 'aim', kind: 'grab', pow: 1 }], gap: 900 },
  noc_song: { name: '夜想曲', kind: 'thrust', windup: 700, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 250, lanes: 'aim', pow: 0.9 }, { at: 450, lanes: 'aim', pow: 0.9 }], after: 350 },
  noc_wing: { name: '月の翅', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 450, lanes: [1, 2], pow: 1 }], gap: 900 },
  noc_wave: { name: '夜の波', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 500, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  noc_hush: { name: 'しずまり', kind: 'thrust', windup: 1100, hits: [{ at: 0, lanes: 'home', pow: 1.4 }], gap: 900 },
  noc_thread: { name: 'からみ糸', kind: 'lowgrab', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 350 },
  ecl_slash: { name: '欠ける月', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }, { at: 500, lanes: 'aim', kind: 'thrust', pow: 1, pause: { at: 0.5, ms: 350 } }], after: 350 },
  ecl_ring: { name: '光の輪', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  ecl_twin: { name: '影写し', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1.1 }, { at: 450, lanes: 'aim', pow: 1 }], after: 350 },
  ecl_grab: { name: '影の手', kind: 'grab', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.2 }], after: 350 },
  ecl_flash: { name: '日食の光', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 1.1, shift: { at: 0.5, a: 0.7, b: 1.8 } }], after: 300 },
  ln_lull: { name: '子守唄の針', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 260, lanes: 'aim', pow: 0.9 }, { at: 400, lanes: 'aim', pow: 0.9 }], after: 350 },
  ln_tide: { name: '夜の潮', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 600, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  ln_sweep: { name: '宵の払い', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: 'aim2', pow: 1.1 }], gap: 900 },
  ln_hush: { name: 'しじまの夜', kind: 'thrust', windup: 1100, hits: [{ at: 0, lanes: 'home', pow: 1.4 }], gap: 900 },
  // ── 裏ボス：ベルノワール（宿の鐘の黒い双子） ──
  bn_toll: { name: '弔いの鐘', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  bn_swing: { name: '黒い振り子', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 400, lanes: [1, 2], pow: 1 }, { at: 800, lanes: [0, 1], pow: 1 }], after: 350 },
  bn_echo: { name: 'こだま打ち', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 0.85 }, { at: 220, lanes: 'aim', pow: 0.85 }, { at: 440, lanes: 'aim', pow: 0.85 }, { at: 660, lanes: 'aim', pow: 0.85 }], after: 350 },
  bn_ring: { name: '音の輪', kind: 'wave', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 550, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  bn_rope: { name: '鐘の綱', kind: 'grab', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.2 }], after: 350 },
  bn_crack: { name: 'ひびの音', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1.1 }, { at: 420, lanes: 'aim', pow: 1, pause: { at: 0.5, ms: 350 } }], after: 350 },
  bn_peal: { name: '早鐘', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 300 },
  // ── 裏ボス：ファントム（ドリフターの影。5つの武器の技をまねる） ──
  ph_slash: { name: '影のスラッシュ', kind: 'sweep', windup: 700, hits: [{ at: 0, lanes: 'aim2', pow: 1 }, { at: 320, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 300 },
  ph_cross: { name: '影のクロスエッジ', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 0.9 }, { at: 200, lanes: 'mir', pow: 0.9 }, { at: 400, lanes: 'aim', pow: 1 }], after: 350 },
  ph_arrow: { name: '影の矢', kind: 'thrust', windup: 900, hits: [{ at: 0, lanes: 'home', pow: 1.2, shift: { at: 0.4, a: 0.6, b: 2 } }], after: 300 },
  ph_rain: { name: '影のアローレイン', kind: 'thrust', windup: 850, hits: [{ at: 0, lanes: [0], pow: 0.8 }, { at: 160, lanes: [1], pow: 0.8 }, { at: 320, lanes: [2], pow: 0.8 }, { at: 520, lanes: 'aim', pow: 0.9 }], after: 350 },
  ph_lance: { name: '影の突き', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1.2, pause: { at: 0.5, ms: 400 } }], after: 350 },
  ph_quake: { name: '影の大地割り', kind: 'slam', windup: 1100, hits: [{ at: 0, lanes: 'all', pow: 1.4 }], gap: 900 },
  ph_whirl: { name: '影のワールウィンド', kind: 'lowgrab', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 520, lanes: 'aim', kind: 'grab', pow: 1.1 }], after: 350 },
  ph_comet: { name: '影のコメット', kind: 'wave', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1 }, { at: 620, lanes: 'home', kind: 'thrust', pow: 1.2 }], gap: 900 },
  ph_parry: { name: '影のパリィ', kind: 'thrust', windup: 600, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 300 },
  ph_finale: { name: '影のフィナーレ', kind: 'thrust', windup: 1500, hits: [{ at: 0, lanes: 'aim', pow: 1 }, { at: 220, lanes: 'mir', pow: 1 }, { at: 440, lanes: 'aim', pow: 1 }, { at: 700, lanes: 'all', kind: 'slam', pow: 1.3 }], gap: 900 },
  ln_bell: { name: '鐘のこだま', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  ln_snow: { name: '雪の針', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1.1, pause: { at: 0.5, ms: 450 } }, { at: 400, lanes: 'aim', pow: 1 }], after: 350 },
  ln_hug: { name: '夜の抱擁', kind: 'grab', windup: 900, hits: [{ at: 0, lanes: 'aim2', pow: 1.2 }], after: 350 },
  ln_mirror: { name: '鏡の夜', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', fake: true }, { at: 0, lanes: 'mir', pow: 1.1 }, { at: 450, lanes: 'aim', fake: true }, { at: 450, lanes: 'mir', pow: 1.1 }], after: 350 },
  ln_dash: { name: '流れる星', kind: 'thrust', windup: 750, hits: [{ at: 0, lanes: 'aim', pow: 1.1, shift: { at: 0.5, a: 0.6, b: 2 } }], after: 300 },
  ln_hand: { name: 'つかむ影', kind: 'grab', windup: 850, hits: [{ at: 0, lanes: 'home', pow: 1.2 }, { at: 600, lanes: 'all', kind: 'lowgrab', pow: 1 }], after: 350 },
  ln_dawn: { name: '明けない空', kind: 'thrust', windup: 650, hits: [{ at: 0, lanes: 'aim', pow: 1.1 }], after: 300 },
  doll_storm: { name: 'ふぶきの舞', kind: 'sweep', windup: 850, hits: [{ at: 0, lanes: [0, 1], pow: 1 }, { at: 400, lanes: [1, 2], pow: 1 }, { at: 800, lanes: 'aim', kind: 'grab', pow: 1.1 }], after: 350 },
  d_lowgrab: { name: 'アンクルグラブ', kind: 'lowgrab', windup: 850, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 400 },
  ghost_trip: { name: 'くさりの足払い', kind: 'lowgrab', windup: 900, hits: [{ at: 0, lanes: 'all', pow: 1.1 }], after: 350 },
  eel_crawl: { name: 'そこ這い', kind: 'lowgrab', windup: 800, hits: [{ at: 0, lanes: 'all', pow: 1.1 }, { at: 560, lanes: 'aim', kind: 'thrust', pow: 1 }], after: 350 },
  cap_drag: { name: 'いかり引き', kind: 'lowgrab', windup: 950, hits: [{ at: 0, lanes: 'all', pow: 1.2 }], gap: 900 },
  d_thrust: { name: 'スラスト', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 400 },
  d_sweep: { name: 'スイープ', kind: 'sweep', windup: 800, hits: [{ at: 0, lanes: 'aim2', pow: 1 }], after: 400 },
  d_wave: { name: 'ウェーブ', kind: 'wave', windup: 800, hits: [{ at: 0, lanes: 'all', pow: 1 }], after: 400 },
  d_slam: { name: 'スラム', kind: 'slam', windup: 1000, hits: [{ at: 0, lanes: 'all', pow: 1.3 }], gap: 900 },
  d_grab: { name: 'グラブ', kind: 'grab', windup: 800, hits: [{ at: 0, lanes: 'aim', pow: 1 }], after: 400 },
  d_home: { name: 'ホーミング', kind: 'thrust', windup: 800, hits: [{ at: 0, lanes: 'home', pow: 1 }], gap: 800 },
};

// 敵。rank：minion（雑魚）・elite（強敵）・boss（地域のボス）。distance：far・mid・near。
// phases は HP の割合が hpBelow 以下になると切り替わる（自分の番が終わったとき）。
// rotation の要素は アーツの名前か { art, windup }（溜めの長さを変える＝フェイント）。
export const ENEMIES = {
  dozelamb: {
    name: 'ドーズラム', rank: 'minion', region: 1, distance: 'far',
    hp: 960, atk: 12, def: 0, spd: 8, brkMax: 100, chain: 1, chainMax: 2,
    color: '#b9a7e8',
    phases: [{ hpBelow: 1, rotation: ['lamb_poke', 'lamb_sweep', 'lamb_poke', { art: 'lamb_quick' }] }],
  },
  hushowl: {
    name: 'ハッシュアウル', rank: 'elite', region: 1, distance: 'mid',
    hp: 1750, atk: 18, def: 2, spd: 12, brkMax: 160, chain: 2, chainMax: 3,
    color: '#7fb3d9',
    phases: [
      { hpBelow: 1, rotation: ['owl_dive', 'owl_wing', { art: 'owl_hush', windup: 1100 }, 'owl_dive', { art: 'owl_hush', windup: 1500 }] },
      { hpBelow: 0.5, rotation: ['owl_storm', 'owl_wing', { art: 'owl_hush', windup: 700 }, 'owl_dive', 'owl_storm', { art: 'owl_hush', windup: 1500 }] },
    ],
  },
  sleepmoth: {
    name: 'スリープモス', rank: 'minion', region: 1, distance: 'far',
    hp: 900, atk: 11, def: 0, spd: 10, brkMax: 100, chain: 1, chainMax: 2,
    color: '#d9b8f0',
    phases: [{ hpBelow: 1, rotation: ['moth_flutter', 'moth_dust', 'moth_flutter', 'moth_mix'] }],
  },
  pillowcap: {
    name: 'ピロウキャップ', rank: 'minion', region: 1, distance: 'far',
    hp: 1040, atk: 12, def: 1, spd: 8, brkMax: 110, chain: 1, chainMax: 2,
    color: '#f0c8a8',
    phases: [{ hpBelow: 1, rotation: ['cap_bounce', 'cap_rhythm', 'cap_pillow', { art: 'cap_bounce', windup: 1200 }] }],
  },
  slumberwolf: {
    name: 'スランバーウルフ', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 4 },
    hp: 2050, atk: 20, def: 2, spd: 12, brkMax: 170, chain: 2, chainMax: 3,
    color: '#8f9bd0',
    phases: [
      { hpBelow: 1, rotation: ['wolf_bite', 'wolf_claw', { art: 'wolf_bite', windup: 1200 }, 'wolf_howl'] },
      { hpBelow: 0.5, rotation: ['wolf_claw', 'wolf_bite', 'wolf_howl', { art: 'wolf_claw', windup: 1100 }, 'wolf_bite'] },
    ],
  },
  hushowl_x: {
    name: '荒ぶるハッシュアウル', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 3 },
    hp: 2150, atk: 22, def: 2, spd: 15, brkMax: 180, chain: 2, chainMax: 3,
    color: '#5f9fd0',
    phases: [
      { hpBelow: 1, rotation: ['owl_dive', 'owl_storm', { art: 'owl_hush', windup: 900 }, 'owl_wing', 'owl_dive'] },
      { hpBelow: 0.5, rotation: ['owl_storm', { art: 'owl_hush', windup: 600 }, 'owl_wing', 'owl_storm', { art: 'owl_hush', windup: 1500 }] },
    ],
  },
  slumberwolf_x: {
    name: '荒ぶるスランバーウルフ', rank: 'elite', region: 1, distance: 'mid', drowse: { every: 3 },
    hp: 2150, atk: 22, def: 3, spd: 15, brkMax: 190, chain: 2, chainMax: 4,
    color: '#6f7fc0',
    phases: [
      { hpBelow: 1, rotation: ['wolf_claw', 'wolf_howl', { art: 'wolf_bite', windup: 1300 }, 'wolf_claw'] },
      { hpBelow: 0.5, rotation: ['wolf_howl', 'wolf_claw', { art: 'wolf_bite', windup: 500 }, 'wolf_howl', 'wolf_bite'] },
    ],
  },
  hummingwitch: {
    name: 'ハミングウィッチ', rank: 'boss', region: 1, distance: 'far', drowse: { every: 3 },
    hp: 3450, atk: 23, def: 3, spd: 13, brkMax: 220, chain: 2, chainMax: 4,
    color: '#c69cff',
    phases: [
      { hpBelow: 1, rotation: ['witch_note', 'witch_lull', 'witch_note', 'witch_cradle'] },
      { hpBelow: 0.66, rotation: ['witch_cradle', 'witch_eye', 'witch_note', 'witch_lull', { art: 'witch_cradle', windup: 1200 }] },
      { hpBelow: 0.33, rotation: ['witch_lull', 'witch_cradle', 'witch_eye', { art: 'witch_note', windup: 450 }, 'witch_cradle', 'witch_eye'] },
    ],
  },
  drowncrab: {
    name: 'ドロウンクラブ', rank: 'minion', region: 2, distance: 'far',
    hp: 1400, atk: 16, def: 2, spd: 11, brkMax: 120, chain: 1, chainMax: 2,
    color: '#ff9a7a',
    phases: [{ hpBelow: 1, rotation: ['crab_pinch', 'crab_splash', 'crab_pinch', 'crab_combo'] }],
  },
  bubblefish: {
    name: 'バブルフィッシュ', rank: 'minion', region: 2, distance: 'far',
    hp: 1280, atk: 15, def: 1, spd: 13, brkMax: 110, chain: 1, chainMax: 2,
    color: '#8fe0ff',
    phases: [{ hpBelow: 1, rotation: ['bub_shot', 'bub_wave', 'bub_rise', { art: 'bub_shot', windup: 1100 }] }],
  },
  anchorghost: {
    name: 'アンカーゴースト', rank: 'minion', region: 2, distance: 'mid',
    hp: 1280, atk: 17, def: 2, spd: 10, brkMax: 130, chain: 1, chainMax: 2,
    color: '#a8c0d8',
    phases: [{ hpBelow: 1, rotation: ['ghost_swing', 'ghost_tide', 'ghost_trip', 'ghost_chain', 'ghost_swing'] }],
  },
  tideeel: {
    name: 'タイドイール', rank: 'elite', region: 2, distance: 'mid',
    hp: 2400, atk: 25, def: 3, spd: 14, brkMax: 200, chain: 2, chainMax: 3,
    color: '#5fd0c0',
    phases: [
      { hpBelow: 1, rotation: ['eel_bite', 'eel_wave', 'eel_coil', { art: 'eel_bite', windup: 1200 }] },
      { hpBelow: 0.5, rotation: ['eel_coil', 'eel_crawl', 'eel_wave', 'eel_coil', { art: 'eel_wave', windup: 600 }] },
    ],
  },
  buoyknight: {
    name: 'ブイナイト', rank: 'elite', region: 2, distance: 'mid', sway: { every: 4 },
    hp: 2600, atk: 26, def: 4, spd: 13, brkMax: 220, chain: 2, chainMax: 3,
    color: '#ffb35f',
    phases: [
      { hpBelow: 1, rotation: ['buoy_bash', 'buoy_lance', 'buoy_flood', { art: 'buoy_lance', windup: 1200 }] },
      { hpBelow: 0.5, rotation: ['buoy_flood', 'buoy_bash', 'buoy_lance', 'buoy_flood', 'buoy_bash'] },
    ],
  },
  tideeel_x: {
    name: '荒ぶるタイドイール', rank: 'elite', region: 2, distance: 'mid', sway: { every: 3 },
    hp: 2550, atk: 25, def: 3, spd: 17, brkMax: 220, chain: 2, chainMax: 4,
    color: '#3fb0a0',
    phases: [
      { hpBelow: 1, rotation: ['eel_coil', 'eel_crawl', { art: 'eel_wave', windup: 600 }, 'eel_coil'] },
      { hpBelow: 0.5, rotation: ['eel_coil', { art: 'eel_bite', windup: 1300 }, 'eel_coil', 'eel_wave', 'eel_bite'] },
    ],
  },
  buoyknight_x: {
    name: '荒ぶるブイナイト', rank: 'elite', region: 2, distance: 'mid', sway: { every: 3 },
    hp: 2900, atk: 32, def: 5, spd: 16, brkMax: 240, chain: 2, chainMax: 4,
    color: '#e08f3f',
    phases: [
      { hpBelow: 1, rotation: ['buoy_lance', 'buoy_flood', 'buoy_bash', { art: 'buoy_flood', windup: 700 }] },
      { hpBelow: 0.5, rotation: ['buoy_bash', 'buoy_lance', 'buoy_flood', 'buoy_lance', { art: 'buoy_bash', windup: 1300 }] },
    ],
  },
  ghostcaptain: {
    name: 'ゴーストキャプテン', rank: 'boss', region: 2, distance: 'far', sway: { every: 3 },
    hp: 5450, atk: 27, def: 5, spd: 15, brkMax: 260, chain: 2, chainMax: 4,
    color: '#b0e0ff',
    phases: [
      { hpBelow: 1, rotation: ['cap_cannon', 'cap_broadside', 'cap_hook', 'cap_cannon'] },
      { hpBelow: 0.66, rotation: ['cap_maelstrom', 'cap_drag', 'cap_broadside', { art: 'cap_hook', windup: 1300 }] },
      { hpBelow: 0.33, rotation: ['cap_broadside', 'cap_drag', { art: 'cap_cannon', windup: 600 }, 'cap_hook', 'cap_maelstrom'] },
    ],
  },
  // ── 地域3 クロックタワー ──
  gearmouse: {
    name: 'ギアマウス', rank: 'minion', region: 3, distance: 'near',
    hp: 2000, atk: 21, def: 3, spd: 14, brkMax: 140, chain: 2, chainMax: 3,
    color: '#d9b26a',
    phases: [{ hpBelow: 1, rotation: ['gear_nibble', 'gear_roll', 'gear_nibble', 'gear_drop'] }],
  },
  tickbat: {
    name: 'ティックバット', rank: 'minion', region: 3, distance: 'mid',
    hp: 1850, atk: 20, def: 2, spd: 15, brkMax: 130, chain: 2, chainMax: 3,
    color: '#9f8fd8',
    phases: [{ hpBelow: 1, rotation: ['bat_tick', 'bat_swing', 'bat_echo', { art: 'bat_tick', windup: 1100 }] }],
  },
  chimegolem: {
    name: 'チャイムゴーレム', rank: 'minion', region: 3, distance: 'near',
    hp: 2300, atk: 23, def: 5, spd: 10, brkMax: 170, chain: 1, chainMax: 2,
    color: '#c9a86a',
    phases: [{ hpBelow: 1, rotation: ['golem_bong', 'golem_stomp', 'golem_arm', 'golem_stomp'] }],
  },
  clockknight: {
    name: 'クロックナイト', rank: 'elite', region: 3, distance: 'near',
    hp: 5400, atk: 32, def: 5, spd: 15, brkMax: 260, chain: 3, chainMax: 4,
    color: '#e0c070',
    phases: [
      { hpBelow: 1, rotation: ['knight_cut', 'knight_sweep', 'knight_noon', 'knight_cut', 'knight_wind'] },
      { hpBelow: 0.5, rotation: ['knight_wind', 'knight_noon', 'knight_cut', { art: 'knight_noon', windup: 1600 }, 'knight_sweep'] },
    ],
  },
  cuckoohawk: {
    name: 'クックーホーク', rank: 'elite', region: 3, distance: 'mid', chime: { every: 4 },
    hp: 4200, atk: 31, def: 4, spd: 17, brkMax: 250, chain: 3, chainMax: 4,
    color: '#e88f5f',
    phases: [
      { hpBelow: 1, rotation: ['hawk_peck', 'hawk_dive', 'hawk_call', 'hawk_peck'] },
      { hpBelow: 0.5, rotation: ['hawk_tail', 'hawk_dive', { art: 'hawk_call', windup: 1300 }, 'hawk_peck', 'hawk_dive'] },
    ],
  },
  clockknight_x: {
    name: '荒ぶるクロックナイト', rank: 'elite', region: 3, distance: 'near', chime: { every: 3 },
    hp: 5600, atk: 34, def: 6, spd: 17, brkMax: 280, chain: 3, chainMax: 4,
    color: '#ffb84a',
    phases: [
      { hpBelow: 1, rotation: ['knight_noon', 'knight_cut', 'knight_wind', { art: 'knight_cut', windup: 1200 }] },
      { hpBelow: 0.5, rotation: ['knight_wind', { art: 'knight_noon', windup: 800 }, 'knight_sweep', 'knight_cut', 'knight_noon'] },
    ],
  },
  cuckoohawk_x: {
    name: '荒ぶるクックーホーク', rank: 'elite', region: 3, distance: 'mid', chime: { every: 3 },
    hp: 4500, atk: 34, def: 5, spd: 19, brkMax: 270, chain: 3, chainMax: 4,
    color: '#ff6f4a',
    phases: [
      { hpBelow: 1, rotation: ['hawk_dive', 'hawk_peck', 'hawk_tail', { art: 'hawk_call', windup: 700 }] },
      { hpBelow: 0.5, rotation: ['hawk_peck', 'hawk_tail', 'hawk_dive', 'hawk_call', { art: 'hawk_dive', windup: 1400 }] },
    ],
  },
  timekeeper: {
    name: 'タイムキーパー', rank: 'boss', region: 3, distance: 'mid', chime: { every: 3 },
    hp: 7600, atk: 27, def: 6, spd: 16, brkMax: 330, chain: 3, chainMax: 4,
    color: '#f0d890',
    phases: [
      { hpBelow: 1, rotation: ['keeper_tick', 'keeper_hands', 'keeper_tick', 'keeper_hour'] },
      { hpBelow: 0.66, rotation: ['keeper_rewind', 'keeper_hands', { art: 'keeper_stop', windup: 1500 }, 'keeper_tick', 'keeper_hour'] },
      { hpBelow: 0.33, rotation: ['keeper_hour', 'keeper_rewind', { art: 'keeper_stop', windup: 900 }, 'keeper_hands', { art: 'keeper_stop', windup: 1900 }, 'keeper_tick'] },
    ],
  },
  // ── 地域4 スノウグローブ ──
  frostbunny: {
    name: 'フロストバニー', rank: 'minion', region: 4, distance: 'near',
    hp: 2400, atk: 25, def: 4, spd: 17, brkMax: 160, chain: 2, chainMax: 3,
    color: '#e8f0ff',
    phases: [{ hpBelow: 1, rotation: ['bun_hop', 'bun_grab', 'bun_hop', 'bun_flurry'] }],
  },
  snowman: {
    name: 'スノウマン', rank: 'minion', region: 4, distance: 'mid',
    hp: 2500, atk: 26, def: 5, spd: 12, brkMax: 170, chain: 2, chainMax: 3,
    color: '#f4f8ff',
    phases: [{ hpBelow: 1, rotation: ['snow_ball', 'snow_arms', 'snow_roll', { art: 'snow_ball', windup: 1200 }] }],
  },
  penguin: {
    name: 'ペンギンスライダー', rank: 'minion', region: 4, distance: 'near',
    hp: 2600, atk: 27, def: 5, spd: 14, brkMax: 170, chain: 2, chainMax: 3,
    color: '#5a6a9a',
    phases: [{ hpBelow: 1, rotation: ['peng_slide', 'peng_grab', 'peng_dive', 'peng_slide'] }],
  },
  glacierbear: {
    name: 'グレイシャーベア', rank: 'elite', region: 4, distance: 'near',
    hp: 7200, atk: 56, def: 7, spd: 15, brkMax: 320, chain: 3, chainMax: 4,
    color: '#cfe6ff',
    phases: [
      { hpBelow: 1, rotation: ['bear_swipe', 'bear_hug', 'bear_feint', 'bear_slam'] },
      { hpBelow: 0.5, rotation: ['bear_hug', 'bear_feint', 'bear_swipe', { art: 'bear_slam', windup: 1500 }, 'bear_hug'] },
    ],
  },
  aurorafox: {
    name: 'オーロラフォックス', rank: 'elite', region: 4, distance: 'mid', blizzard: { every: 4 },
    hp: 5000, atk: 54, def: 6, spd: 20, brkMax: 300, chain: 3, chainMax: 4,
    color: '#9ff0d8',
    phases: [
      { hpBelow: 1, rotation: ['fox_flick', 'fox_home', 'fox_tail', 'fox_flick'] },
      { hpBelow: 0.5, rotation: ['fox_veil', 'fox_home', 'fox_flick', { art: 'fox_tail', windup: 1200 }, 'fox_home'] },
    ],
  },
  glacierbear_x: {
    name: '荒ぶるグレイシャーベア', rank: 'elite', region: 4, distance: 'near', blizzard: { every: 3 },
    hp: 7600, atk: 54, def: 8, spd: 17, brkMax: 340, chain: 3, chainMax: 4,
    color: '#8fc0ff',
    phases: [
      { hpBelow: 1, rotation: ['bear_hug', 'bear_slam', 'bear_feint', { art: 'bear_swipe', windup: 600 }] },
      { hpBelow: 0.5, rotation: ['bear_feint', 'bear_hug', { art: 'bear_slam', windup: 800 }, 'bear_swipe', 'bear_feint'] },
    ],
  },
  aurorafox_x: {
    name: '荒ぶるオーロラフォックス', rank: 'elite', region: 4, distance: 'mid', blizzard: { every: 3 },
    hp: 5400, atk: 58, def: 6, spd: 22, brkMax: 320, chain: 3, chainMax: 4,
    color: '#5fe0b0',
    phases: [
      { hpBelow: 1, rotation: ['fox_home', 'fox_veil', 'fox_flick', { art: 'fox_home', windup: 600 }] },
      { hpBelow: 0.5, rotation: ['fox_veil', 'fox_tail', 'fox_home', 'fox_flick', { art: 'fox_veil', windup: 1300 }] },
    ],
  },
  frostdoll: {
    name: 'フロストドール', rank: 'boss', region: 4, distance: 'mid', blizzard: { every: 3 },
    hp: 8200, atk: 46, def: 7, spd: 18, brkMax: 400, chain: 3, chainMax: 4,
    color: '#bfe0ff',
    phases: [
      { hpBelow: 1, rotation: ['doll_snow', 'doll_grab', 'doll_freeze', 'doll_snow'] },
      { hpBelow: 0.66, rotation: ['doll_storm', 'doll_shake', 'doll_freeze', 'doll_grab', { art: 'doll_snow', windup: 1200 }] },
      { hpBelow: 0.33, rotation: ['doll_shake', 'doll_storm', { art: 'doll_freeze', windup: 700 }, 'doll_grab', 'doll_snow', { art: 'doll_freeze', windup: 1500 }] },
    ],
  },
  // ── 地域5 ミラーホール（割り込み＝interrupt：決まった番目の敵の番の後、自分の番の途中に1つ。鏡＝mirror：左右が逆） ──
  shardsprite: {
    name: 'シャードスプライト', rank: 'minion', region: 5, distance: 'near',
    hp: 2800, atk: 30, def: 5, spd: 18, brkMax: 170, chain: 2, chainMax: 3,
    color: '#cfe8ff',
    phases: [{ hpBelow: 1, rotation: ['shard_poke', 'shard_twin', 'shard_dart', 'shard_poke'] }],
  },
  mirrorcat: {
    name: 'ミラーキャット', rank: 'minion', region: 5, distance: 'near',
    hp: 2900, atk: 30, def: 5, spd: 18, brkMax: 180, chain: 2, chainMax: 3,
    color: '#d8d0f0',
    phases: [{ hpBelow: 1, rotation: ['cat_paw', 'cat_mirror', 'cat_pounce', 'cat_paw'] }],
  },
  candleghost: {
    name: 'キャンドルゴースト', rank: 'minion', region: 5, distance: 'mid',
    hp: 2800, atk: 31, def: 5, spd: 14, brkMax: 170, chain: 2, chainMax: 3,
    color: '#fff0c8',
    phases: [{ hpBelow: 1, rotation: ['candle_flick', 'candle_wave', 'candle_flick', 'candle_drip'] }],
  },
  twinjester: {
    name: 'ツインジェスター', rank: 'elite', region: 5, distance: 'near', interrupt: { every: 2, art: 'jest_pop' },
    hp: 9000, atk: 72, def: 7, spd: 20, brkMax: 320, chain: 3, chainMax: 4,
    color: '#ff9ac8',
    phases: [
      { hpBelow: 1, rotation: ['jest_twin', 'jest_pin', 'jest_swap', 'jest_bow'] },
      { hpBelow: 0.5, rotation: ['jest_pin', 'jest_twin', { art: 'jest_swap', windup: 600 }, 'jest_bow', 'jest_twin'] },
    ],
  },
  glasslynx: {
    name: 'グラスリンクス', rank: 'elite', region: 5, distance: 'near', interrupt: { every: 3, art: 'lynx_snap' }, mirror: { every: 4 },
    hp: 9200, atk: 75, def: 7, spd: 22, brkMax: 310, chain: 3, chainMax: 4,
    color: '#a8e8f0',
    phases: [
      { hpBelow: 1, rotation: ['lynx_dash', 'lynx_claw', 'lynx_eye', 'lynx_grab'] },
      { hpBelow: 0.5, rotation: ['lynx_grab', 'lynx_dash', { art: 'lynx_eye', windup: 700 }, 'lynx_claw', 'lynx_dash'] },
    ],
  },
  twinjester_x: {
    name: '荒ぶるツインジェスター', rank: 'elite', region: 5, distance: 'near', interrupt: { every: 2, art: 'jest_pop' }, mirror: { every: 3 },
    hp: 9500, atk: 70, def: 8, spd: 22, brkMax: 340, chain: 3, chainMax: 4,
    color: '#ff6aa8',
    phases: [
      { hpBelow: 1, rotation: ['jest_pin', 'jest_swap', 'jest_twin', { art: 'jest_bow', windup: 800 }] },
      { hpBelow: 0.5, rotation: ['jest_twin', { art: 'jest_pin', windup: 650 }, 'jest_swap', 'jest_twin', 'jest_bow'] },
    ],
  },
  glasslynx_x: {
    name: '荒ぶるグラスリンクス', rank: 'elite', region: 5, distance: 'near', interrupt: { every: 2, art: 'lynx_snap' }, mirror: { every: 3 },
    hp: 9800, atk: 88, def: 7, spd: 24, brkMax: 330, chain: 3, chainMax: 4,
    color: '#6ad8e8',
    phases: [
      { hpBelow: 1, rotation: ['lynx_eye', 'lynx_dash', 'lynx_grab', { art: 'lynx_claw', windup: 600 }] },
      { hpBelow: 0.5, rotation: ['lynx_dash', 'lynx_grab', { art: 'lynx_eye', windup: 650 }, 'lynx_dash', 'lynx_claw'] },
    ],
  },
  mirrorqueen: {
    name: 'ミラークイーン', rank: 'boss', region: 5, distance: 'near', interrupt: { every: 2, art: 'queen_glint' }, mirror: { every: 3 },
    hp: 14400, atk: 54, def: 8, spd: 20, brkMax: 420, chain: 3, chainMax: 4,
    color: '#e8e0ff',
    phases: [
      { hpBelow: 1, rotation: ['queen_shards', 'queen_reflect', 'queen_gaze', 'queen_crown'] },
      { hpBelow: 0.66, rotation: ['queen_curtain', 'queen_hand', 'queen_reflect', 'queen_shards', { art: 'queen_gaze', windup: 800 }] },
      { hpBelow: 0.33, interrupt: { every: 1, art: 'queen_glint' }, rotation: ['queen_reflect', 'queen_shards', { art: 'queen_crown', windup: 800 }, 'queen_hand', 'queen_curtain', { art: 'queen_gaze', windup: 1500 }] },
    ],
  },
  // ── 地域6 ラストドリーム（これまでの仕掛けを混ぜる。傾き＝tilt：画面が傾く） ──
  dreameater: {
    name: 'ドリームイーター', rank: 'minion', region: 6, distance: 'far',
    hp: 3300, atk: 33, def: 6, spd: 16, brkMax: 180, chain: 2, chainMax: 3,
    color: '#b8a8e8',
    phases: [{ hpBelow: 1, rotation: ['baku_sniff', 'baku_wave', 'baku_eat', 'baku_sniff'] }],
  },
  stardust: {
    name: 'スターダスト', rank: 'minion', region: 6, distance: 'mid',
    hp: 3200, atk: 33, def: 6, spd: 18, brkMax: 180, chain: 2, chainMax: 3,
    color: '#ffe9a8',
    phases: [{ hpBelow: 1, rotation: ['star_dash', 'star_twin', 'star_fall', 'star_dash'] }],
  },
  nightcap: {
    name: 'ナイトキャップ', rank: 'minion', region: 6, distance: 'near',
    hp: 3300, atk: 34, def: 6, spd: 18, brkMax: 180, chain: 2, chainMax: 3,
    color: '#7a8ae0',
    phases: [{ hpBelow: 1, rotation: ['cap_flop', 'cap_feint', 'cap_roll', 'cap_flop'] }],
  },
  nocturne: {
    name: 'ノクターン', rank: 'elite', region: 6, distance: 'far', drowse: { every: 4 },
    hp: 7200, atk: 80, def: 8, spd: 22, brkMax: 340, chain: 3, chainMax: 4,
    color: '#9a7af0',
    phases: [
      { hpBelow: 1, rotation: ['noc_song', 'noc_wing', 'noc_wave', 'noc_hush'] },
      { hpBelow: 0.5, rotation: ['noc_thread', 'noc_song', { art: 'noc_hush', windup: 750 }, 'noc_wing', 'noc_wave'] },
    ],
  },
  eclipse: {
    name: 'エクリプス', rank: 'elite', region: 6, distance: 'mid', chime: { every: 4 }, interrupt: { every: 3, art: 'ecl_flash' },
    hp: 7400, atk: 82, def: 8, spd: 22, brkMax: 350, chain: 3, chainMax: 4,
    color: '#3a2a5a',
    phases: [
      { hpBelow: 1, rotation: ['ecl_slash', 'ecl_twin', 'ecl_grab', 'ecl_ring'] },
      { hpBelow: 0.5, rotation: ['ecl_twin', 'ecl_grab', { art: 'ecl_slash', windup: 600 }, 'ecl_ring', 'ecl_twin'] },
    ],
  },
  nocturne_x: {
    name: '荒ぶるノクターン', rank: 'elite', region: 6, distance: 'far', drowse: { every: 3 }, sway: { every: 4 }, tilt: { every: 5 },
    hp: 7700, atk: 104, def: 9, spd: 24, brkMax: 360, chain: 3, chainMax: 4,
    color: '#c06af0',
    phases: [
      { hpBelow: 1, rotation: ['noc_wave', 'noc_song', 'noc_thread', { art: 'noc_hush', windup: 800 }] },
      { hpBelow: 0.5, rotation: ['noc_song', 'noc_wing', 'noc_thread', 'noc_wave', { art: 'noc_song', windup: 500 }] },
    ],
  },
  eclipse_x: {
    name: '荒ぶるエクリプス', rank: 'elite', region: 6, distance: 'mid', chime: { every: 3 }, mirror: { every: 4 }, tilt: { every: 5 }, interrupt: { every: 2, art: 'ecl_flash' },
    hp: 7800, atk: 100, def: 9, spd: 24, brkMax: 370, chain: 3, chainMax: 4,
    color: '#5a1a6a',
    phases: [
      { hpBelow: 1, rotation: ['ecl_grab', 'ecl_slash', 'ecl_twin', { art: 'ecl_ring', windup: 750 }] },
      { hpBelow: 0.5, rotation: ['ecl_twin', { art: 'ecl_grab', windup: 650 }, 'ecl_slash', 'ecl_ring', 'ecl_twin'] },
    ],
  },
  longnight: {
    name: 'ロングナイト', rank: 'boss', region: 6, distance: 'mid', final: true,
    hp: 14000, atk: 80, def: 9, spd: 22, brkMax: 460, chain: 3, chainMax: 4,
    color: '#2a1a4a',
    phases: [
      { hpBelow: 1, gim: { drowse: { every: 3 }, sway: { every: 4 } }, rotation: ['ln_lull', 'ln_tide', 'ln_sweep', 'ln_hush'] },
      { hpBelow: 0.75, gim: { chime: { every: 3 }, blizzard: { every: 4 } }, rotation: ['ln_bell', 'ln_snow', 'ln_hug', 'ln_lull', { art: 'ln_tide', windup: 750 }] },
      { hpBelow: 0.5, gim: { mirror: { every: 3 } }, interrupt: { every: 2, art: 'ln_dawn' }, rotation: ['ln_mirror', 'ln_dash', 'ln_hand', 'ln_snow', 'ln_bell'] },
      { hpBelow: 0.25, gim: { tilt: { every: 2 }, sway: { every: 5 }, chime: { every: 4 } }, interrupt: { every: 1, art: 'ln_dawn' }, rotation: ['ln_dash', 'ln_mirror', { art: 'ln_hush', windup: 750 }, 'ln_tide', 'ln_hand', { art: 'ln_bell', windup: 800 }, 'ln_lull'] },
    ],
  },
  dummy: {
    name: 'トレーニングの人形', rank: 'minion', region: 0, distance: 'mid', training: true,
    hp: 9999, atk: 6, def: 0, spd: 12, brkMax: 120, chain: 3, chainMax: 3,
    color: '#c9b48a',
    phases: [{ hpBelow: 1, rotation: ['d_thrust', 'd_sweep', 'd_wave', 'd_slam', 'd_grab', 'd_home', 'd_lowgrab'] }],
  },
};

// ── 裏：ディープ（眠りの底）──
// 表の敵の「深い型」。id は d{深さ}_{元の id}。速い（溜めが短い）・並びが1つ長い・伏せ札が1枚多い・後の地域のアーツが混ざる。
// 絵は元の敵（look）に深い色のもやをかける。数は地域6 より少し上（裏は Lv40〜50・段6〜7）
const DEEP_MIX = {
  dozelamb: ['noc_thread'], anchorghost: ['ecl_twin'], bubblefish: ['jest_pin'],
  gearmouse: ['lynx_dash'], tickbat: ['noc_wing'], frostbunny: ['queen_glint'],
  snowman: ['ecl_slash'], shardsprite: ['noc_thread'], candleghost: ['bear_feint'],
  mirrorcat: ['ecl_twin'], stardust: ['lynx_dash'], nightcap: ['queen_glint'],
  hummingwitch: ['noc_thread', 'ecl_twin', 'lynx_dash'],
  timekeeper: ['bear_feint', 'noc_wing', 'ecl_slash'],
  frostdoll: ['jest_pin', 'ecl_twin', 'noc_thread'],
  mirrorqueen: ['noc_wave', 'ecl_slash', 'ecl_twin'],
  buoyknight: ['bear_feint', 'noc_thread'], cuckoohawk: ['ecl_twin', 'queen_glint'],
  aurorafox: ['lynx_dash', 'noc_wing'], glasslynx: ['noc_thread', 'ecl_slash'], eclipse: ['bear_feint', 'jest_pin'],
};
function deepOf(base, n) {
  const b = ENEMIES[base];
  const mix = DEEP_MIX[base] || [];
  // 段7 の武器はディープ Ⅱ の後にそろうので、Ⅲ・Ⅳ は一段強く
  const S = {
    minion: { hp: [3400, 3500, 3900, 4100][n - 1], atk: [35, 36, 40, 42][n - 1], brkMax: 190 + 10 * n },
    elite: { hp: 8400, atk: 118, brkMax: 380 },
    boss: { hp: [12600, 12000, 15000, 16800][n - 1], atk: [86, 68, 98, 94][n - 1], brkMax: 440 + 20 * n },
  }[b.rank];
  return {
    ...b,
    ...S,
    name: `深き${b.name}`,
    region: 7,
    deep: n,
    look: base,
    def: 9 + n,
    spd: Math.max(b.spd, 22) + n,
    chain: b.chain + 1,
    chainMax: b.chainMax + 1,
    windupMul: 0.9 - 0.025 * n,
    deepRead: 1,
    phases: b.phases.map((P, i) => (mix.length ? { ...P, rotation: [...P.rotation, mix[i % mix.length]] } : P)),
  };
}
const DEEP_SET = [
  [1, ['dozelamb', 'anchorghost', 'bubblefish', 'hummingwitch']],
  [2, ['gearmouse', 'tickbat', 'frostbunny', 'timekeeper']],
  [3, ['snowman', 'shardsprite', 'candleghost', 'frostdoll']],
  [4, ['mirrorcat', 'stardust', 'nightcap', 'mirrorqueen', 'buoyknight', 'cuckoohawk', 'aurorafox', 'glasslynx', 'eclipse']],
];
for (const [n, ids] of DEEP_SET) for (const id of ids) ENEMIES[`d${n}_${id}`] = deepOf(id, n);

// 裏ボス2体（ナイトメアログに出る）
ENEMIES.bellnoir = {
  name: 'ベルノワール', rank: 'boss', region: 7, distance: 'mid', chime: { every: 2 }, sway: { every: 4 }, interrupt: { every: 3, art: 'bn_peal' },
  hp: 14000, atk: 64, def: 13, spd: 28, brkMax: 520, chain: 4, chainMax: 5, windupMul: 0.9,
  color: '#4a3a66',
  phases: [
    { hpBelow: 1, rotation: ['bn_echo', 'bn_swing', 'bn_ring', 'bn_toll'] },
    { hpBelow: 0.66, rotation: ['bn_swing', 'bn_rope', 'bn_echo', 'bn_crack', { art: 'bn_toll', windup: 800 }] },
    { hpBelow: 0.33, gim: { chime: { every: 1 } }, interrupt: { every: 2, art: 'bn_peal' }, rotation: ['bn_crack', 'bn_echo', 'bn_swing', 'bn_ring', 'bn_rope', { art: 'bn_toll', windup: 1400 }] },
  ],
};
ENEMIES.phantom = {
  name: 'ファントム', rank: 'boss', region: 7, distance: 'mid', interrupt: { every: 2, art: 'ph_parry' },
  hp: 23000, atk: 118, def: 14, spd: 30, brkMax: 600, chain: 4, chainMax: 5, windupMul: 0.9, deepRead: 1,
  color: '#2a3a7a',
  phases: [
    { hpBelow: 1, rotation: ['ph_slash', 'ph_cross', 'ph_arrow', 'ph_slash'] },
    { hpBelow: 0.75, rotation: ['ph_arrow', 'ph_rain', 'ph_cross', 'ph_lance', 'ph_arrow'] },
    { hpBelow: 0.5, gim: { mirror: { every: 3 } }, rotation: ['ph_lance', 'ph_quake', 'ph_whirl', 'ph_cross', 'ph_rain'] },
    { hpBelow: 0.25, gim: { mirror: { every: 4 }, tilt: { every: 3 } }, interrupt: { every: 1, art: 'ph_parry' }, rotation: ['ph_comet', 'ph_slash', 'ph_whirl', 'ph_rain', 'ph_quake', { art: 'ph_finale', windup: 1500 }] },
  ],
};
