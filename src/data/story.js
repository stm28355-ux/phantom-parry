// 物語：地域の始まりと終わりの短い場面、ラスボスの前後、終わり。全部とばせる（K）。
// 場面は1度だけ出る（見た場面は記録に残る）。話す人は拠点の3人とドリフター、夢のあるじ（敵の絵）。

export const PEOPLE = {
  bell: { name: 'ベル', role: '宿のおかみ', color: '#ffd98a' },
  grant: { name: 'グラント', role: '鍛冶師', color: '#ff9f6a' },
  mimi: { name: 'ミミ', role: 'ナイトメアログの記録係', color: '#c9b8ff' },
  drifter: { name: 'ドリフター', role: 'あなた', color: '#7fb3ff' },
};

// 場面：{ who: 人（PEOPLE のキー）か 'enemy:敵の id', text }
export const SCENES = {
  r1start: {
    region: 1,
    lines: [
      { who: 'bell', text: 'いらっしゃい、夢渡りさん。ここは夜と朝のさかいの宿、ドーンベル。' },
      { who: 'bell', text: '近ごろ、眠りの国に悪夢が入りこんでね。子守唄の森では、子どもが眠れないって。' },
      { who: 'mimi', text: '悪夢の攻撃は、頭の上の札で順番が分かるよ。いつ来るかは、動きをよく見てね。' },
    ],
  },
  r1end: {
    region: 1,
    enemy: 'hummingwitch',
    lines: [
      { who: 'enemy:hummingwitch', text: 'ラ……ララ……。歌うのを、やめられなかったの。' },
      { who: 'bell', text: '森が静かになった。あの魔女、子守唄を止められなくなっていたんだね。' },
      { who: 'grant', text: 'いい素材だ。ランスを使えるようにしておいた。フォージにも寄っていきな。' },
    ],
  },
  r2start: {
    region: 2,
    lines: [
      { who: 'bell', text: '次は沈む港。帰り道を忘れた船が、港の夢を沈めているの。' },
      { who: 'mimi', text: '床ごと揺れるよ。波の印の札が来たら、跳んでいれば流されない。' },
    ],
  },
  r2end: {
    region: 2,
    enemy: 'ghostcaptain',
    lines: [
      { who: 'enemy:ghostcaptain', text: '……灯台が見える。そうか、ここが港だったか。' },
      { who: 'mimi', text: '船長は、やっと港に帰れたみたい。ログに書いておくね。' },
      { who: 'grant', text: '波を割るアックスだ。重いが、近くの相手にはよく効く。' },
    ],
  },
  r3start: {
    region: 3,
    lines: [
      { who: 'bell', text: '時計塔の夢。止まらない時計が、眠りの時間を食べているらしい。' },
      { who: 'mimi', text: '鐘の印のあとは、チク・タク・ゴーン。ゴーンで S を押してね。' },
    ],
  },
  r3end: {
    region: 3,
    enemy: 'timekeeper',
    lines: [
      { who: 'enemy:timekeeper', text: '時を止めたら、朝が来てしまう。……でも、少し休んでもいいのかもしれない。' },
      { who: 'bell', text: '時計がやっと止まった。眠る人は、時間を数えなくていいんだよ。' },
      { who: 'grant', text: 'このワンドは傷を治せる。遠くの相手に向いている。' },
    ],
  },
  r4start: {
    region: 4,
    lines: [
      { who: 'bell', text: 'スノウグローブ。ガラスの中で、雪がやまないんだって。' },
      { who: 'mimi', text: '途中で止まる攻撃があるよ。止まったのを見てから動いてね。' },
    ],
  },
  r4end: {
    region: 4,
    enemy: 'frostdoll',
    lines: [
      { who: 'enemy:frostdoll', text: 'ずっと、ひとりだと思っていた。雪の外にも、だれかいたのね。' },
      { who: 'mimi', text: '雪がやんだ。人形は、ひとりじゃないって分かったみたい。' },
    ],
  },
  r5start: {
    region: 5,
    lines: [
      { who: 'bell', text: '鏡の広間。本物と偽物が、同じ顔で並んでいるの。' },
      { who: 'mimi', text: '色の薄い攻撃は、鏡のまぼろし。当たらないよ。こわがって動かないで。' },
      { who: 'mimi', text: '強い悪夢は、あなたの番にも割りこんでくる。桃色の札に気をつけて。' },
    ],
  },
  r5end: {
    region: 5,
    enemy: 'mirrorqueen',
    lines: [
      { who: 'enemy:mirrorqueen', text: 'この顔……わたしの顔。鏡の中ばかり見ていて、忘れていたわ。' },
      { who: 'bell', text: '女王は、自分の顔を思い出せたみたいね。' },
      { who: 'bell', text: '……夢を全部たどると、ひとつの所に行きつくの。悪夢の芯、ラストドリーム。' },
    ],
  },
  r6start: {
    region: 6,
    lines: [
      { who: 'mimi', text: 'ここは、これまでの夢が全部まざった所。どの攻撃も、どの仕掛けも来るよ。' },
      { who: 'grant', text: '武器は鍛えてあるか？ 段は高いほどいい。素材が足りなきゃ、前の夢へ戻りな。' },
    ],
  },
  final_before: {
    region: 6,
    enemy: 'longnight',
    lines: [
      { who: 'bell', text: '芯にいるのは、ロングナイト。夜を終わらせたくない悪夢。' },
      { who: 'bell', text: '朝が来るのがこわい人たちの気持ちが、集まってできたんだって。' },
      { who: 'drifter', text: '……。' },
      { who: 'bell', text: '行ってらっしゃい。宿の鐘を鳴らせるように、待ってる。' },
      { who: 'enemy:longnight', text: '朝は来なくていい。ずっと眠っていれば、だれも、こわい思いをしない。' },
    ],
  },
  final_after: {
    region: 6,
    enemy: 'longnight',
    lines: [
      { who: 'enemy:longnight', text: '……空が、白い。朝が来る。' },
      { who: 'enemy:longnight', text: 'こわくても、目をさますんだね。……それなら、少しだけ見ていよう。' },
    ],
  },
  r7start: {
    region: 7,
    lines: [
      { who: 'mimi', text: 'ここがディープ。眠りの底へ、一段ずつ降りていくの。' },
      { who: 'mimi', text: '底の悪夢は、前に会った悪夢の深い型。速くて、並びが長くて、伏せた札も多いよ。' },
      { who: 'grant', text: 'ドーンシャードを集めてきな。武器を段7 まで鍛えれば、特性も付く。' },
      { who: 'bell', text: '連戦の奥には、まだ名前のない悪夢がいるって。……気をつけてね。' },
    ],
  },
  r7h1_before: {
    region: 7,
    enemy: 'bellnoir',
    lines: [
      { who: 'bell', text: 'この音……宿の鐘と同じ形。でも、鳴るたびに朝が遠のく鐘。' },
      { who: 'grant', text: '鐘は打つ物だ。打ち返してやれ。' },
      { who: 'enemy:bellnoir', text: 'ゴーン……。ねむれ、ねむれ。朝の鐘など、鳴らなくていい。' },
    ],
  },
  r7h1_after: {
    region: 7,
    enemy: 'bellnoir',
    lines: [
      { who: 'enemy:bellnoir', text: '……ひびが入った。わたしの音は、もう夜を延ばせない。' },
      { who: 'bell', text: '黒い鐘は、朝が来るのがこわい人が鳴らしていたのね。……ありがとう。' },
    ],
  },
  r7h2_before: {
    region: 7,
    enemy: 'phantom',
    lines: [
      { who: 'mimi', text: 'いちばん底に、あなたと同じ形の影がいる。ログにも名前がないの。' },
      { who: 'enemy:phantom', text: '……。' },
      { who: 'drifter', text: '……。' },
      { who: 'mimi', text: 'あなたの技を全部まねてくる。見切って、パリィして。' },
    ],
  },
  r7end: {
    region: 7,
    enemy: 'phantom',
    lines: [
      { who: 'enemy:phantom', text: '……悪夢を見切るたびに、ここに影が残っていた。それが、わたし。' },
      { who: 'mimi', text: 'ファントム。ログの最後の名前、書けたよ。' },
      { who: 'grant', text: 'いい腕だ。もう鍛える物は残ってないかもな。' },
      { who: 'bell', text: 'おかえり、ドリフター。今夜は、ゆっくり眠ってね。' },
    ],
  },
  ending: {
    region: 0,
    dawn: true,
    lines: [
      { who: 'bell', text: '聞こえた？ 宿の鐘が鳴った。こんな音、何年ぶりだろう。' },
      { who: 'grant', text: '夜明けのかけらが、あちこちに落ちている。ドーンシャードだ。武器をもう一段鍛えられる。' },
      { who: 'mimi', text: 'でも、眠りの底には、まだ深い所があるの。ディープって呼んでる。' },
      { who: 'bell', text: 'おつかれさま、ドリフター。いつでも帰っておいで。' },
    ],
  },
};
