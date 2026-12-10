// Permanent progression: unlocks only (no stat upgrades).
import { store, load } from './save.js';
import { VIGILS } from '../content/acts.js';

const KEY = 'gloam.meta';
export const BOND_XP = [0, 150, 450];
export const BOND = {
  hexwife: [['old_hunger', 'bramble_crown', 'witch_jar'], ['mire_kiss', 'hags_bargain', 'mourning_veil']],
  bellmonk: [['resonant_soul', 'great_bell', 'tuning_fork'], ['dawn_bell', 'unbroken_chord', 'three_tongues']],
  gravecaller: [['deathless_hymn', 'requiem', 'cracked_urn'], ['red_tithe', 'bone_colossus', 'wisp_jar']],
  twiceborn: [['mirror_saint', 'other_side', 'sunstone'], ['twofold_prayer', 'split_soul', 'twin_lockets']],
  diviner: [['crooked_fate', 'straight_flush', 'weighted_pouch'], ['bone_avalanche', 'gamblers_ruin', 'crow_feather_die']],
};
export const CHAR_ORDER = ['hexwife', 'bellmonk', 'gravecaller', 'twiceborn', 'diviner'];
const CHAR_FLAG = { gravecaller: 'act1boss', twiceborn: 'act3', diviner: 'win' };

export function defaultMeta() {
  return { v: 1, flags: {}, vigil: {}, bond: {}, stats: { runs: 0, wins: 0, best: {}, perChar: {} }, seen: { cards: {}, relics: {}, foes: {} }, settings: { speed: 1, shake: true }, log: [] };
}
let meta = null;
export function getMeta() {
  if (!meta) { meta = Object.assign(defaultMeta(), load(KEY) || {}); }
  return meta;
}
const changeSubs = new Set();
export const onMetaChange = (fn) => { changeSubs.add(fn); return () => changeSubs.delete(fn); };
export function saveMeta(opts = {}) { store(KEY, getMeta()); if (!opts.silent) for (const f of changeSubs) f(); }

/**
 * Merge another copy of progress (e.g. from the cloud) into this one. Progress only grows, so this is
 * a union: flags and discoveries are OR-ed, Vigils/Bond/counters take the higher value, history is joined.
 * Settings stay per-device.
 */
export function mergeMeta(o) {
  if (!o || typeof o !== 'object') return getMeta();
  const m = getMeta();
  const max = (a, b) => Math.max(+a || 0, +b || 0);
  const maxMap = (dst, src) => { for (const k in src || {}) dst[k] = max(dst[k], src[k]); };
  for (const k in o.flags || {}) if (o.flags[k]) m.flags[k] = o.flags[k];
  maxMap(m.vigil, o.vigil);
  maxMap(m.bond, o.bond);
  const os = o.stats || {};
  m.stats.runs = max(m.stats.runs, os.runs);
  m.stats.wins = max(m.stats.wins, os.wins);
  for (const [c, pc] of Object.entries(os.perChar || {})) {
    const mine = m.stats.perChar[c] || (m.stats.perChar[c] = { runs: 0, wins: 0, bestFloor: 0 });
    for (const k of ['runs', 'wins', 'bestFloor']) mine[k] = max(mine[k], pc[k]);
  }
  for (const kind of ['cards', 'relics', 'foes']) Object.assign(m.seen[kind], (o.seen || {})[kind] || {});
  const seenLog = new Set(m.log.map((e) => `${e.t}|${e.char}`));
  for (const e of o.log || []) if (!seenLog.has(`${e.t}|${e.char}`)) m.log.push(e);
  m.log.sort((a, b) => b.t - a.t);
  m.log = m.log.slice(0, 30);
  return m;
}

export function charUnlocked(id) { const f = CHAR_FLAG[id]; return !f || !!getMeta().flags[f]; }
export function bondTier(id) { const xp = getMeta().bond[id] || 0; return BOND_XP.filter((t) => xp >= t).length - 1; }
/** ids locked behind bond tiers not yet reached */
export function lockedIds(charId) {
  const out = new Set();
  for (const [cid, tiers] of Object.entries(BOND)) {
    const tier = bondTier(cid);
    tiers.forEach((ids, i) => { if (i + 1 > tier) ids.forEach((x) => out.add(x)); });
  }
  return out;
}
export function maxVigil(id) { return getMeta().vigil[id] || 0; }
export function omensUnlocked() { return !!getMeta().flags.win; }

let dirty = false;
export function markSeen(kind, id) { const s = getMeta().seen[kind]; if (!s[id]) { s[id] = 1; dirty = true; } }
/** Persist meta if discoveries changed (called by the run's autosave). */
export function flushMeta() { if (dirty) { dirty = false; saveMeta(); } }

/** Everything worth looking back on, small enough to keep for every run in the history. */
function runDetails(run, won, abandoned) {
  const s = run.stats, foes = !won && !abandoned && run.battle ? run.battle.foes.filter((f) => !f.dead).map((f) => f.id) : [];
  const hist = (run.hist || []).map((x) => ({ ...x }));
  if (!won && !abandoned && hist.length) hist[hist.length - 1].h = 0;
  return {
    abandoned: abandoned || undefined, foes, omens: run.omens, hp: won || abandoned ? run.hp : 0, maxHp: run.maxHp, gold: run.gold,
    deck: run.deck.map((c) => (c.up ? [c.id, 1] : [c.id])), relics: run.relics.map((x) => x.id),
    equip: Object.values(run.equip).filter(Boolean).map((x) => x.id), draughts: run.draughts.slice(),
    kills: s.kills, elites: s.elitesKilled, cards: s.cardsPlayed, earned: s.goldEarned, mins: Math.max(1, Math.round((Date.now() - s.startedAt) / 60000)),
    hist,
  };
}

/** Record the end of a run. Returns a list of unlock messages. */
export function recordRun(run, won, abandoned = false) {
  const m = getMeta();
  const msgs = [];
  const before = { chars: CHAR_ORDER.filter(charUnlocked), tier: bondTier(run.char), omens: omensUnlocked() };
  m.stats.runs++;
  const pc = m.stats.perChar[run.char] || (m.stats.perChar[run.char] = { runs: 0, wins: 0, bestFloor: 0 });
  pc.runs++;
  pc.bestFloor = Math.max(pc.bestFloor, run.stats.floors);
  if (run.stats.bossesKilled >= 1) m.flags.act1boss = 1;
  if (run.act >= 3) m.flags.act3 = 1;
  if (won) {
    m.stats.wins++; pc.wins++; m.flags.win = 1;
    const cur = m.vigil[run.char] || 0;
    if (run.vigil >= cur && run.vigil < 10) { m.vigil[run.char] = run.vigil + 1; msgs.push(`Vigil ${run.vigil + 1} unlocked · ${VIGILS[run.vigil].name}: ${VIGILS[run.vigil].text}`); }
  }
  const xp = run.stats.floors * 5 + run.stats.bossesKilled * 25 + (won ? 100 : 0);
  m.bond[run.char] = (m.bond[run.char] || 0) + xp;
  msgs.unshift(`+${xp} Bond`);
  const tier = bondTier(run.char);
  if (tier > before.tier) msgs.push(`Bond ${tier}: new cards and relics unlocked!`);
  const NAMES = { gravecaller: 'Sable, the Gravecaller', twiceborn: 'Ysolde, the Twice-Born', diviner: 'Marrow, the Bone Diviner' };
  for (const c of CHAR_ORDER) if (charUnlocked(c) && !before.chars.includes(c)) msgs.push(`New character: ${NAMES[c] || c}!`);
  if (won && !before.omens) msgs.push('Omens unlocked: optional challenge modifiers.');
  m.log.unshift({ char: run.char, won, floor: run.stats.floors, act: run.act, vigil: run.vigil, t: Date.now(), ...runDetails(run, won, abandoned) });
  m.log = m.log.slice(0, 30);
  saveMeta();
  return msgs.filter(Boolean);
}
