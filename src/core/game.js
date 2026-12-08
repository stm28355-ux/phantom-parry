// 冒険の土台（純粋な関数）：持ち物と育ち、出撃の流れ、報酬。画面・ボット・テストが同じ計算を使う。
// 運はない：素材は決まった物が決まった数、経験も決まった数。

import { ENEMIES } from '../data/enemies.js';
import { REGIONS, DROPS, findQuest } from '../data/regions.js';
import { SCENES } from '../data/story.js';
import { SKILL_TREE } from '../data/skills.js';
import { ARMOR, ACCS } from '../data/gear.js';
const ENEMIES_FINAL = new Set(Object.keys(ENEMIES).filter((k) => ENEMIES[k].final));

export const SAVE_VERSION = 1;
export const LEVEL_CAP = 40; // 表。ラスボスの後（dawn）は LEVEL_CAP_POST
export const LEVEL_CAP_POST = 50;
export function levelCap(g) {
  return g.dawn ? LEVEL_CAP_POST : LEVEL_CAP;
}

export function newGame() {
  return {
    v: SAVE_VERSION,
    level: 1,
    exp: 0,
    sp: 0,
    mats: {},
    weapons: { bow: { tier: 1, stars: 1 }, blade: { tier: 1, stars: 1 } },
    equip: { weapons: ['bow', 'blade'], armor: null, acc: [] },
    owned: { armor: [], acc: [] },
    skills: {},
    quests: {},
    seen: [],
    regions: [1],
    met: [], // 戦った敵（ナイトメアログに出す）
    scenes: [], // 見た場面（物語）
    dawn: false, // ラスボスを倒した（ドーンシャード・段7・裏が開く）
    stats: { playMs: 0, just: 0, parry: 0, breaks: 0, cut: 0, fin: 0, maxCombo: 0, wins: 0, laps: {} }, // laps：地域をクリアした時のプレイ時間
  };
}

// 記録：プレイ時間と、増えると嬉しい数だけ（比率やミスの数は持たない）
export function recordBattle(g, st) {
  const s = st.stats;
  const r = g.stats;
  r.just += s.just || 0;
  r.parry += s.parry || 0;
  r.breaks += s.breaks || 0;
  r.cut += s.cut || 0;
  r.fin += s.fin || 0;
  r.maxCombo = Math.max(r.maxCombo, s.maxCombo || 0);
  if (st.result === 'win') r.wins++;
}

// 古いセーブや壊れたセーブを、今の形にそろえる
export function migrate(raw) {
  const g = newGame();
  if (!raw || typeof raw !== 'object') return g;
  return openRegions({
    ...g,
    ...raw,
    v: SAVE_VERSION,
    weapons: { ...g.weapons, ...(raw.weapons || {}) },
    equip: { ...g.equip, ...(raw.equip || {}) },
    owned: { ...g.owned, ...(raw.owned || {}) },
    mats: { ...(raw.mats || {}) },
    quests: { ...(raw.quests || {}) },
    seen: Array.isArray(raw.seen) ? raw.seen : [],
    regions: Array.isArray(raw.regions) && raw.regions.length ? raw.regions : [1],
    stats: { ...g.stats, ...(raw.stats || {}), laps: { ...(raw.stats?.laps || {}) } },
    met: Array.isArray(raw.met) ? raw.met : metFromQuests(raw.quests || {}),
    scenes: Array.isArray(raw.scenes) ? raw.scenes : scenesFromQuests(raw.quests || {}),
    test: raw.test || null,
  });
}

// ボスの依頼をクリアした地域の次の地域を開く（あとから地域を足したとき、古い記録でも進めるように）
function openRegions(g) {
  for (const R of REGIONS) {
    const last = R.quests[R.quests.length - 1];
    const next = REGIONS.find((r) => r.id === R.id + 1);
    if (next && g.quests[last.id]?.cleared && !g.regions.includes(next.id)) g.regions.push(next.id);
  }
  return g;
}

// 古い記録の「見た場面」：クリアした依頼の分は見たことにする（遊び直しで急に出ない）
function scenesFromQuests(quests) {
  const out = [];
  for (const R of REGIONS) {
    if (quests[R.quests[0].id]?.cleared) out.push(...scenesBefore(R.quests[0].id));
    if (quests[R.quests[R.quests.length - 1].id]?.cleared) out.push(...scenesAfter(R.quests[R.quests.length - 1].id));
  }
  return out.filter((id) => SCENES[id]);
}

// 依頼の前と後の場面（まだ見ていない物だけ、出す順に）
function scenesBefore(questId) {
  const { region, quest } = findQuest(questId);
  const out = [];
  if (quest.id === region.quests[0].id) out.push(`r${region.id}start`);
  if (quest.battles.some((b) => ENEMIES_FINAL.has(b))) out.push('final_before');
  out.push(`${quest.id}_before`); // 依頼ごとの場面（裏ボス）。SCENES に無ければ出ない
  return out;
}
function scenesAfter(questId) {
  const { region, quest } = findQuest(questId);
  if (quest.id !== region.quests[region.quests.length - 1].id) return [`${quest.id}_after`];
  return quest.battles.some((b) => ENEMIES_FINAL.has(b)) ? ['final_after', 'ending'] : [`r${region.id}end`];
}
export function pendingScenes(g, questId, when) {
  const ids = when === 'before' ? scenesBefore(questId) : scenesAfter(questId);
  return ids.filter((id) => SCENES[id] && !(g.scenes || []).includes(id));
}
export function markScene(g, id) {
  g.scenes ||= [];
  if (!g.scenes.includes(id)) g.scenes.push(id);
}

// 古い記録の「会った敵」：クリアした依頼の敵
function metFromQuests(quests) {
  const out = [];
  for (const R of REGIONS) for (const q of R.quests) if (quests[q.id]?.cleared) for (const e of q.battles) if (!out.includes(e)) out.push(e);
  return out;
}

// ── レベル ──
export function expToNext(level) {
  return 30 + 20 * (level - 1);
}
export function levelStats(level) {
  return { hp: 120 + 8 * (level - 1), atk: 10 + (level - 1), def: 4 + Math.floor((level - 1) / 2), spd: 10 };
}
export function addExp(g, n) {
  g.exp += n;
  let ups = 0;
  while (g.level < levelCap(g) && g.exp >= expToNext(g.level)) {
    g.exp -= expToNext(g.level);
    g.level++;
    g.sp++;
    ups++;
  }
  if (g.level >= levelCap(g)) g.exp = 0;
  return ups;
}

// ── 武器の段と出来栄え ──
// 段で威力が上がる（段1＝1.0、段ごとに＋18%）。出来栄え ★1〜3 で ＋0・＋3・＋6%
export function tierMul(tier, stars = 1) {
  return (1 + 0.18 * (tier - 1)) * (1 + 0.03 * (stars - 1));
}

// 戦いの自分（createBattle の player）
export function playerFor(g) {
  const s = levelStats(g.level);
  const m = mods(g);
  const tm = {};
  const tiers = {};
  for (const [w, x] of Object.entries(g.weapons)) {
    tm[w] = tierMul(x.tier, x.stars);
    tiers[w] = x.tier;
  }
  return {
    hp: s.hp + m.hp, atk: s.atk + m.atk, def: s.def + m.def, spd: s.spd + m.spd, read: 2 + m.read,
    weapons: g.equip.weapons.slice(), tierMul: tm, tiers, tp: 0, tuneAdd: m.tune,
  };
}

// スキル（と、のちに防具・アクセサリー）の足し算
export function mods(g) {
  const m = { hp: 0, atk: 0, def: 0, spd: 0, read: 0, tune: {} };
  const add = (mod) => {
    for (const [k, v] of Object.entries(mod)) {
      if (k === 'tune') for (const [a, b] of Object.entries(v)) m.tune[a] = (m.tune[a] || 0) + b;
      else m[k] += v;
    }
  };
  for (const d of SKILL_TREE) for (const n of d.nodes.slice(0, g.skills[d.id] || 0)) add(n.mod);
  if (g.equip.armor && ARMOR[g.equip.armor]) add(ARMOR[g.equip.armor].mod);
  for (const a of g.equip.acc) if (ACCS[a]) add(ACCS[a].mod);
  return m;
}

// ── スキル ──
export function nextSkill(g, dir) {
  const d = SKILL_TREE.find((x) => x.id === dir);
  const k = g.skills[dir] || 0;
  return d && k < d.nodes.length ? d.nodes[k] : null;
}
export function learnSkill(g, dir) {
  const n = nextSkill(g, dir);
  if (!n || g.sp < n.cost) return false;
  g.sp -= n.cost;
  g.skills[dir] = (g.skills[dir] || 0) + 1;
  return true;
}
// 振り直し（無料）：取ったスキルをすべて外し、ポイントを戻す
export function resetSkills(g) {
  for (const d of SKILL_TREE) for (const n of d.nodes.slice(0, g.skills[d.id] || 0)) g.sp += n.cost;
  g.skills = {};
}

// ── 出撃 ──
// 雑魚2〜3戦→強敵。HP は持ち越す。雑魚の後に最大の3割回復、強敵の前で全快。
// 負けたら、その戦いの前から（強敵なら全快で）すぐ再挑戦。
export function startSortie(g, questId, { eliteOnly = false } = {}) {
  const f = findQuest(questId);
  if (!f) throw new Error('no quest ' + questId);
  const all = f.quest.battles;
  const battles = eliteOnly && g.quests[questId]?.cleared ? all.slice(-1) : all.slice();
  const maxHp = playerFor(g).hp;
  return {
    winHeal: mods(g).tune.winHeal || 0, // 雑魚の後の回復に足す割合（アクセサリー）
    questId,
    regionId: f.region.id,
    gauntlet: !!f.quest.gauntlet && !eliteOnly,
    battles,
    i: 0,
    maxHp,
    hp: maxHp,
    hpBefore: maxHp,
    log: [],
    done: false,
    result: null,
  };
}
export function isElite(enemyId) {
  return ENEMIES[enemyId]?.rank !== 'minion';
}
// いまの戦いで使う HP（強敵の前は全快）
// 強敵の前に全快。連戦（gauntlet）は全快が最初だけ
function fullHeal(s) {
  return isElite(s.battles[s.i]) && !(s.gauntlet && s.i > 0);
}
export function hpForBattle(s) {
  return fullHeal(s) ? s.maxHp : s.hp;
}

// いまの戦いの自分（持ち越した HP で始める）
export function battlePlayer(g, s) {
  return { ...playerFor(g), hpNow: hpForBattle(s) };
}

// 1戦の結果を入れる。戻り値は次にすること：'next'（次の戦い）・'retry'（同じ戦いをもう一度）・'clear'（依頼をクリア）
export function afterBattle(s, { result, hpLeft, stats, ms }) {
  const enemy = s.battles[s.i];
  s.log.push({ enemy, result, hpLeft, stats, ms });
  if (result !== 'win') {
    s.hp = fullHeal(s) ? s.maxHp : s.hpBefore;
    return 'retry';
  }
  s.i++;
  if (s.i >= s.battles.length) {
    s.done = true;
    s.result = 'clear';
    return 'clear';
  }
  // 雑魚の後に最大の3割回復
  s.hp = Math.min(s.maxHp, hpLeft + Math.round(s.maxHp * (0.3 + (s.winHeal || 0))));
  s.hpBefore = s.hp;
  return 'next';
}

// ── 報酬 ──
export function expFor(enemyId) {
  const e = ENEMIES[enemyId];
  const base = e.rank === 'minion' ? 12 : e.rank === 'elite' ? 50 : 90;
  const r = Math.max(1, e.region);
  return Math.round(base * r * (1 + 0.25 * Math.max(0, r - 4))); // 地域5 から多め（企画の Lv：地域5 25〜32・地域6 32〜40・裏 40〜50）
}

// メダル：当たらずに勝つ（強敵の戦いで被弾 0）・パリィ◯回以上（出撃の合計）・◯秒以内（強敵の戦い）
export function medalsEarned(quest, s) {
  const wins = s.log.filter((l) => l.result === 'win');
  const elite = wins[wins.length - 1];
  const parry = wins.reduce((a, l) => a + (l.stats?.parry || 0), 0);
  return quest.medals.map((m) => {
    if (!elite) return false;
    if (m.kind === 'nohit') return (elite.stats?.hit || 0) === 0;
    if (m.kind === 'parry') return parry >= m.n;
    if (m.kind === 'time') return elite.ms <= m.sec * 1000;
    return false;
  });
}

// 依頼のクリアを入れる：経験・素材・メダル。初めてのクリアとメダルは素材を足す。戻り値は画面に出す一覧
export function finishQuest(g, s) {
  const { region, quest } = findQuest(s.questId);
  const rec = g.quests[quest.id] || { cleared: 0, medals: [false, false, false] };
  const out = { exp: 0, mats: {}, levelUps: 0, newMedals: [], first: !rec.cleared };
  const add = (id, n) => {
    out.mats[id] = (out.mats[id] || 0) + n;
    g.mats[id] = (g.mats[id] || 0) + n;
  };
  for (const l of s.log) {
    if (l.result !== 'win') continue;
    out.exp += expFor(l.enemy);
    for (const [m, n] of Object.entries(DROPS[l.enemy] || {})) add(m, n);
  }
  const got = medalsEarned(quest, s);
  got.forEach((x, k) => {
    if (x && !rec.medals[k]) {
      rec.medals[k] = true;
      out.newMedals.push(k);
      add(region.material, 2);
    }
  });
  if (!rec.cleared && quest.id === region.quests[region.quests.length - 1].id) out.regionClear = region.id; // 地域を初めてクリア（ラップを残す）
  rec.cleared++;
  g.quests[quest.id] = rec;
  out.levelUps = addExp(g, out.exp);
  // 地域の最後の依頼（ボス）で次の地域と武器が開く
  const last = region.quests[region.quests.length - 1];
  if (quest.id === last.id && region.unlock && !g.weapons[region.unlock]) {
    g.weapons[region.unlock] = { tier: 1, stars: 1 };
    out.newWeapon = region.unlock;
  }
  if (quest.id === last.id && quest.battles.some((b) => ENEMIES_FINAL.has(b)) && !g.dawn) {
    g.dawn = true; // ラスボスを倒した
    out.dawn = true;
  }
  if (quest.id === last.id) {
    const next = REGIONS.find((r) => r.id === region.id + 1);
    if (next && !g.regions.includes(next.id)) {
      g.regions.push(next.id);
      out.newRegion = next.id;
    }
  }
  return out;
}

// 武器の付け替え（武器1＝J・K・L、武器2＝U・I・O）。同じ武器を選ぶと入れ替える
export function equipWeapon(g, slot, w) {
  if (!g.weapons[w]) return false;
  const e = g.equip.weapons;
  const other = e.indexOf(w);
  if (other === slot) return false;
  if (other >= 0) e[other] = e[slot];
  e[slot] = w;
  return true;
}

// ── 防具とアクセサリー ──
const GEAR = { armor: ARMOR, acc: ACCS };
export function canCraft(g, kind, id) {
  const it = GEAR[kind]?.[id];
  if (!it) return { ok: false, why: 'ない物' };
  if (g.owned[kind].includes(id)) return { ok: false, why: '持っている' };
  const short = Object.entries(it.cost).filter(([m, n]) => (g.mats[m] || 0) < n);
  return short.length ? { ok: false, why: '素材が足りない', short } : { ok: true };
}
export function craft(g, kind, id) {
  if (!canCraft(g, kind, id).ok) return false;
  for (const [m, n] of Object.entries(GEAR[kind][id].cost)) g.mats[m] -= n;
  g.owned[kind].push(id);
  return true;
}
// 防具を付ける（同じ物を選ぶと外す）
export function equipArmor(g, id) {
  if (!g.owned.armor.includes(id)) return false;
  g.equip.armor = g.equip.armor === id ? null : id;
  return true;
}
// アクセサリーを付ける（2つまで。付けている物を選ぶと外す。3つめは古い方と替える）
export function equipAcc(g, id) {
  if (!g.owned.acc.includes(id)) return false;
  const a = g.equip.acc;
  if (a.includes(id)) a.splice(a.indexOf(id), 1);
  else {
    if (a.length >= 2) a.shift();
    a.push(id);
  }
  return true;
}

// 依頼を受けられるか：地域が開いていて、前の依頼をクリアしている
export function questOpen(g, questId) {
  const f = findQuest(questId);
  if (!f || !g.regions.includes(f.region.id)) return false;
  const k = f.region.quests.findIndex((q) => q.id === questId);
  return k === 0 || !!g.quests[f.region.quests[k - 1].id]?.cleared;
}

// ── 鍛冶（フォージ） ──
// 段 t（2〜6）は地域 t−1 のボスを倒すと開き、その地域の素材とボスの素材を払う。段7 はドーンシャード（ラスボスの後）。
// 段は飛ばしてよい（払うのは上げた先の段の分だけ）。払うと段が上がり ★1、そのあと打ちの出来で ★ が決まる（一番良いのを残す）
export const WEAPON_ORDER = ['blade', 'bow', 'lance', 'axe', 'wand'];
export const TIER_MAX = 7;
export function tierCost(tier) {
  if (tier === 7) return { dawn_shard: 6 };
  const r = REGIONS.find((x) => x.id === tier - 1);
  return r ? { [r.material]: 8, [r.bossMat]: 1 } : null;
}
export function tierOpen(g, tier) {
  if (tier <= 1) return true;
  if (tier === 7) return !!g.dawn;
  const r = REGIONS.find((x) => x.id === tier - 1);
  return !!r && !!g.quests[r.quests[r.quests.length - 1].id]?.cleared;
}
export function canForge(g, w, tier) {
  const cur = g.weapons[w];
  if (!cur) return { ok: false, why: 'まだない武器' };
  if (tier <= cur.tier) return { ok: false, why: 'もう鍛えた段' };
  if (!tierOpen(g, tier)) return { ok: false, why: 'まだ開いていない段' };
  const cost = tierCost(tier);
  const short = Object.entries(cost).filter(([m, n]) => (g.mats[m] || 0) < n);
  return short.length ? { ok: false, why: '素材が足りない', short } : { ok: true, cost };
}
export function forge(g, w, tier) {
  const c = canForge(g, w, tier);
  if (!c.ok) return false;
  for (const [m, n] of Object.entries(c.cost)) g.mats[m] -= n;
  g.weapons[w] = { tier, stars: 1 };
  return true;
}
// 打ちの出来を入れる（一番良い ★ を残す）。戻り値は良くなったか
export function setStars(g, w, stars) {
  const cur = g.weapons[w];
  if (!cur || stars <= cur.stars) return false;
  cur.stars = Math.min(3, stars);
  return true;
}
