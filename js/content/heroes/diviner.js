// Marrow, the Bone Diviner — knucklebone dice: spend high/low/pairs, Omens reroll, Fortune.
import { R } from '../../engine/registry.js';
import * as rng from '../../core/rng.js';

const M = (g) => g.p.mech;
export const dice = (g) => M(g).dice || [];
const roll1 = (g) => g.mod('dieRoll', rng.ri(g.rng, 1, 6));
export const MAXV = 12;

export function addDie(g, v) {
  const m = M(g);
  if (m.dice.length >= 8) return null;
  const d = { v: Math.min(MAXV, v ?? roll1(g)), id: m.n = (m.n || 0) + 1 };
  m.dice.push(d);
  g.fx('die', { id: d.id, v: d.v });
  return d;
}

/** Spend a die: 'high' | 'low' | index. Returns value (0 if none). */
export function spendDie(g, which = 'high') {
  const ds = dice(g);
  if (!ds.length) return 0;
  let d;
  if (which === 'high') d = ds.reduce((a, b) => (b.v > a.v ? b : a));
  else if (which === 'low') d = ds.reduce((a, b) => (b.v < a.v ? b : a));
  else d = ds[which];
  ds.splice(ds.indexOf(d), 1);
  const v = g.mod('dieValue', d.v, {});
  g.fx('spendDie', { id: d.id, v });
  g.emit('dieSpent', { v, raw: d.v });
  return v;
}

export function findPair(g) {
  const ds = dice(g);
  let best = null;
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) if (ds[i].v === ds[j].v && (!best || ds[i].v > best[0].v)) best = [ds[i], ds[j]];
  return best;
}
export function spendPair(g) {
  const p = findPair(g);
  if (!p) return 0;
  const v = p[0].v;
  spendDie(g, dice(g).indexOf(p[0]));
  spendDie(g, dice(g).indexOf(p[1]));
  return v;
}

function fortune(g) {
  const counts = {};
  for (const d of dice(g)) counts[d.v] = (counts[d.v] || 0) + 1;
  const best = Math.max(0, ...Object.values(counts));
  if (best >= 3) { g.fx('text', { uid: 'p', msg: 'Triple!', col: 'gold' }); g.gainEnergy(1); g.draw(2); g.emit('fortune', { kind: 'triple' }); }
  else if (best === 2) { g.fx('text', { uid: 'p', msg: 'Pair!', col: 'gold' }); g.block(g.p, g.mod('pairBlock', 5)); g.emit('fortune', { kind: 'pair' }); }
}

export function rollTray(g) {
  const m = M(g);
  m.dice = [];
  const n = g.mod('diceCount', 3);
  for (let i = 0; i < n; i++) addDie(g);
  g.emit('rolled', {});
  fortune(g);
}

R.add('char', [{
  id: 'diviner', name: 'Marrow', title: 'the Bone Diviner', hp: 70, gold: 99,
  color: '#d9a7c7', dark: '#3a2236',
  blurb: 'Rolls three knucklebones each turn. Cards spend dice and scale with their value. Pairs and triples bring Fortune.',
  lore: 'Marrow reads the bones for anyone who can pay, and she is never wrong, because she decides what the bones say. The Gloam Heart owes her a debt, she claims, and she has come to collect it in person.',
  starter: ['knuckle_strike', 'knuckle_strike', 'knuckle_strike', 'knuckle_strike', 'bone_shield', 'bone_shield', 'bone_shield', 'bone_shield', 'cast_bones', 'read_bones'],
  relic: 'loaded_bones',
  unlock: { text: 'Win a run with any character.', key: 'win' },
  passive: { name: 'Fortune', text: 'Roll 3 [Die] each turn. A pair grants 5 Block; triples grant 1 energy and draw 2. At end of turn, gain Block equal to your highest unspent die.' },
  setup(g) { g.p.mech = { dice: [], omens: 1, n: 0 }; },
  actions: {
    reroll(g, id) {
      const m = M(g);
      const d = m.dice.find((x) => x.id === id);
      if (!d || m.omens < 1) return false;
      m.omens--;
      d.v = roll1(g);
      g.fx('reroll', { id, v: d.v });
      g.emit('rerolled', { die: d });
      return true;
    },
  },
  hooks: {
    turnEnd(g, d) { if (d.who !== g.p) return; const hi = Math.max(0, ...dice(g).map((x) => x.v)); if (hi) g.block(g.p, hi); },
    turnStart(g, d) {
      if (d.who !== g.p) return;
      const m = M(g);
      m.omens = Math.min(g.mod('maxOmens', 3), m.omens + (g.s.turn > 1 ? 1 : 0));
      rollTray(g);
    },
  },
}]);

R.add('status', [
  { id: 'p_charm', name: 'Knucklebone Charm', kind: 'buff', icon: 'die', power: true, desc: (n) => `Roll ${n} extra die each turn.`,
    mods: { diceCount: (g, v, d, l) => v + l.n } },
  { id: 'p_sixes', name: 'Hex of Sixes', kind: 'buff', icon: 'die', power: true, desc: (n) => `Whenever you spend a 6 or higher, deal ${8 * n} damage to ALL enemies.`,
    hooks: { dieSpent(g, d, l) { if (d.v >= 6) for (const f of g.foes.slice()) g.hit(l.owner, f, 8 * l.n); } } },
  { id: 'p_crooked', name: 'Crooked Fate', kind: 'buff', icon: 'die', power: true, desc: () => 'Dice never roll below 4.',
    mods: { dieRoll: (g, v) => Math.max(4, v) } },
  { id: 'p_ivory', name: 'Ivory Ward', kind: 'buff', icon: 'ward', power: true, desc: (n) => `Whenever you spend a die, gain Block equal to ${n > 1 ? n + 'x ' : ''}half its value.`,
    hooks: { dieSpent(g, d, l) { g.block(l.owner, Math.ceil(d.v / 2) * l.n); } } },
]);

const C = (o) => ({ char: 'diviner', ...o });
const hasDie = (g) => dice(g).length > 0;

R.add('card', [
  // ----- starters -----
  C({ id: 'knuckle_strike', name: 'Knuckle Strike', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'knuckle',
    v: { dmg: 6 }, up: { dmg: 9 }, text: 'Deal {dmg} damage.', play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); } }),
  C({ id: 'bone_shield', name: 'Rib Shield', type: 'skill', rarity: 'starter', cost: 1, target: 'none', art: 'ribs',
    v: { blk: 5 }, up: { blk: 8 }, text: 'Gain {blk} Block.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } }),
  C({ id: 'cast_bones', name: 'Cast the Bones', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'dice_throw',
    v: { mul: 2, dmg: 0 }, up: { mul: 3, dmg: 0 }, text: '[Spend] your highest [Die]. Deal {mul}x its value as damage.', canPlay: hasDie,
    play(g, c, t, V) { const v = spendDie(g, 'high'); g.attack(g.p, t, V.dmg + V.mul * v, { card: c }); } }),
  C({ id: 'read_bones', name: 'Read the Bones', type: 'skill', rarity: 'starter', cost: 1, target: 'none', art: 'dice_read',
    v: { mul: 2, blk: 2 }, up: { mul: 2, blk: 5 }, text: '[Spend] your lowest [Die]. Gain {blk} Block plus twice its value. Draw 1.', canPlay: hasDie,
    play(g, c, t, V) { const v = spendDie(g, 'low'); g.block(g.p, V.blk + V.mul * v, { card: c }); g.draw(1); } }),
  // ----- common -----
  C({ id: 'loaded_toss', name: 'Loaded Toss', type: 'skill', rarity: 'common', cost: 0, target: 'none', art: 'die_six',
    text: 'Add a [Die] showing 4-6. Draw 1.', upText: 'Add a [Die] showing 6. Draw 1.',
    play(g, c) { addDie(g, c.up ? 6 : rng.ri(g.rng, 4, 6)); g.draw(1); } }),
  C({ id: 'snake_eyes', name: 'Snake Eyes', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'snake',
    v: { dmg: 5 }, up: { dmg: 7 }, text: 'Deal {dmg} damage. If you have a [Die] showing 1, [Spend] it and hit 3 more times.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); const i = dice(g).findIndex((d) => d.v === 1); if (i >= 0) { spendDie(g, i); for (let k = 0; k < 3; k++) g.attack(g.p, t, V.dmg, { card: c }); } } }),
  C({ id: 'weighted_bones', name: 'Weighted Bones', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'weights',
    v: { n: 2 }, up: { n: 3 }, text: 'Raise ALL your dice by {n}. Draw 1.', canPlay: hasDie,
    play(g, c, t, V) { for (const d of dice(g)) { d.v = Math.min(MAXV, d.v + V.n); g.fx('reroll', { id: d.id, v: d.v }); } g.draw(1); } }),
  C({ id: 'pair_up', name: 'Pair Up', type: 'skill', rarity: 'common', cost: 0, target: 'none', art: 'pair',
    text: 'Set your lowest [Die] equal to your highest.', upText: 'Set your lowest [Die] equal to your highest. Draw 1.', canPlay: (g) => dice(g).length >= 2,
    play(g, c) { const ds = dice(g); const hi = Math.max(...ds.map((d) => d.v)); const lo = ds.reduce((a, b) => (b.v < a.v ? b : a)); lo.v = hi; g.fx('reroll', { id: lo.id, v: hi }); if (c.up) g.draw(1); } }),
  C({ id: 'scatter_shot', name: 'Scatter Shot', type: 'attack', rarity: 'common', cost: 1, target: 'none', art: 'scatter',
    v: { dmg: 1 }, up: { dmg: 3 }, text: '[Spend] your highest [Die]. Deal {dmg} plus its value to ALL enemies twice.', canPlay: hasDie,
    play(g, c, t, V) { const v = spendDie(g, 'high'); for (let i = 0; i < 2; i++) for (const f of g.foes) g.attack(g.p, f, V.dmg + v, { card: c }); } }),
  C({ id: 'pocket_bone', name: 'Pocket Bone', type: 'skill', rarity: 'common', cost: 0, target: 'none', retain: true, art: 'pocket',
    v: { v: 3 }, up: { v: 5 }, text: 'Add a [Die] showing {v}.', play(g, c, t, V) { addDie(g, V.v); } }),
  C({ id: 'omen_reader', name: 'Omen Reader', type: 'skill', rarity: 'common', cost: 0, target: 'none', art: 'omen',
    v: { o: 1 }, up: { o: 2 }, text: 'Gain {o} [Omen]. Draw 1.', play(g, c, t, V) { M(g).omens += V.o; g.draw(1); } }),
  C({ id: 'marked_fate', name: 'Marked Fate', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'mark',
    v: { dmg: 5 }, up: { dmg: 8 }, text: 'Deal {dmg} damage. [Spend] your lowest [Die]: apply that much [Bleed].',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); const v = spendDie(g, 'low'); if (v) g.apply(g.p, t, 'bleed', v); } }),
  C({ id: 'even_odds', name: 'Even Odds', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'coin',
    v: { blk: 9, dmg: 6 }, up: { blk: 12, dmg: 9 }, text: '[Spend] your highest [Die]. Even: gain {blk} Block. Odd: deal {dmg} damage to ALL enemies.', canPlay: hasDie,
    play(g, c, t, V) { const v = spendDie(g, 'high'); if (v % 2 === 0) g.block(g.p, V.blk, { card: c }); else for (const f of g.foes) g.attack(g.p, f, V.dmg, { card: c }); } }),
  // ----- uncommon -----
  C({ id: 'jackpot', name: 'Jackpot', type: 'attack', rarity: 'uncommon', cost: 1, target: 'none', art: 'jackpot',
    v: { mul: 3 }, up: { mul: 4 }, text: '[Spend] a pair. Deal {mul}x its value to ALL enemies.', canPlay: (g) => !!findPair(g),
    play(g, c, t, V) { const v = spendPair(g); for (const f of g.foes) g.attack(g.p, f, V.mul * v, { card: c }); } }),
  C({ id: 'rattlebag', name: 'Rattlebag', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', art: 'bag',
    v: { n: 3 }, up: { n: 4 }, text: 'Roll {n} extra [Die].', play(g, c, t, V) { for (let i = 0; i < V.n; i++) addDie(g); } }),
  C({ id: 'knuckle_charm', name: 'Knucklebone Charm', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'charm_bone',
    text: 'Roll 1 extra [Die] each turn.', upText: 'Innate.\nRoll 1 extra [Die] each turn.', innateUp: true, play(g) { g.apply(g.p, g.p, 'p_charm', 1); } }),
  C({ id: 'tithe_of_bones', name: 'Tithe of Bones', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'pile',
    v: { dmg: 4 }, up: { dmg: 9 }, text: '[Spend] ALL dice. Deal {dmg} plus their total value.', canPlay: hasDie,
    play(g, c, t, V) { let s = 0; while (dice(g).length) s += spendDie(g, 0); g.attack(g.p, t, V.dmg + s, { card: c }); } }),
  C({ id: 'fate_twister', name: 'Fate Twister', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', art: 'twist',
    text: 'Flip ALL dice (1↔6, 2↔5, 3↔4).', upText: 'Flip ALL dice (1↔6, 2↔5, 3↔4). Gain 1 [Omen].', canPlay: hasDie,
    play(g, c) { for (const d of dice(g)) { if (d.v <= 6) d.v = 7 - d.v; g.fx('reroll', { id: d.id, v: d.v }); } if (c.up) M(g).omens++; } }),
  C({ id: 'double_down', name: 'Double Down', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', art: 'double',
    text: 'Double your lowest [Die] (max 12).', upText: 'Double your lowest [Die] (max 12). Draw 1.', canPlay: hasDie,
    play(g, c) { const lo = dice(g).reduce((a, b) => (b.v < a.v ? b : a)); lo.v = Math.min(MAXV, lo.v * 2); g.fx('reroll', { id: lo.id, v: lo.v }); if (c.up) g.draw(1); } }),
  C({ id: 'ivory_ward', name: 'Ivory Ward', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'ivory',
    text: 'Whenever you [Spend] a die, gain Block equal to half its value.', upText: 'Innate.\nWhenever you [Spend] a die, gain Block equal to half its value.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_ivory', 1); } }),
  C({ id: 'lucky_strike', name: 'Lucky Strike', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'clover',
    v: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage. If your dice contain a pair, gain 1 energy. Triple: also draw 2.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); const cnt = {}; for (const d of dice(g)) cnt[d.v] = (cnt[d.v] || 0) + 1; const b = Math.max(0, ...Object.values(cnt)); if (b >= 2) g.gainEnergy(1); if (b >= 3) g.draw(2); } }),
  // ----- rare -----
  C({ id: 'hex_of_sixes', name: 'Hex of Sixes', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'sixes',
    text: 'Whenever you [Spend] a 6 or higher, deal 8 damage to ALL enemies.', play(g) { g.apply(g.p, g.p, 'p_sixes', 1); } }),
  C({ id: 'crooked_fate', name: 'Crooked Fate', type: 'power', rarity: 'rare', cost: 1, upCost: 0, target: 'none', art: 'crooked',
    text: 'Dice never roll below 4.', play(g) { if (!g.has(g.p, 'p_crooked')) g.apply(g.p, g.p, 'p_crooked', 1); } }),
  C({ id: 'bone_avalanche', name: 'Bone Avalanche', type: 'attack', rarity: 'rare', cost: 'X', target: 'enemy', art: 'avalanche',
    v: { e: 2 }, up: { e: 4 }, text: 'Roll X (+{e}) dice and [Spend] them all, hitting for each value.',
    play(g, c, t, V) { for (let i = 0; i < V.x + V.e; i++) { const d = addDie(g); if (!d) break; const v = spendDie(g, dice(g).indexOf(d)); if (!t || t.dead) t = g.randomFoe(); if (t) g.attack(g.p, t, v, { card: c }); } } }),
  C({ id: 'gamblers_ruin', name: "Gambler's Ruin", type: 'skill', rarity: 'rare', cost: 0, target: 'none', art: 'ruin',
    text: 'Reroll ALL dice. If you roll a pair or better, gain 2 energy. Otherwise lose 4 HP.', upText: 'Reroll ALL dice. If you roll a pair or better, gain 2 energy and draw 1. Otherwise lose 4 HP.',
    play(g, c) { for (const d of dice(g)) { d.v = roll1(g); g.fx('reroll', { id: d.id, v: d.v }); } const cnt = {}; for (const d of dice(g)) cnt[d.v] = (cnt[d.v] || 0) + 1; if (Math.max(0, ...Object.values(cnt)) >= 2) { g.gainEnergy(2); if (c.up) g.draw(1); } else g.loseHp(g.p, 4, { self: true }); } }),
  C({ id: 'straight_flush', name: 'Straight', type: 'skill', rarity: 'rare', cost: 1, target: 'none', art: 'straight',
    text: 'If you have 3 dice in sequence (like 2-3-4), [Spend] them: gain 3 energy and draw 3.', upText: 'Retain. If you have 3 dice in sequence (like 2-3-4), [Spend] them: gain 3 energy and draw 3.',
    canPlay: (g) => !!findRun(g),
    play(g) { const r = findRun(g); if (!r) return; for (const d of r) spendDie(g, dice(g).indexOf(d)); g.gainEnergy(3); g.draw(3); } }),
]);
R.card('straight_flush').retainUp = true;

function findRun(g) {
  const ds = dice(g);
  for (const a of ds) {
    const b = ds.find((x) => x.v === a.v + 1);
    const c = b && ds.find((x) => x.v === a.v + 2);
    if (b && c) return [a, b, c];
  }
  return null;
}

R.add('relic', [
  { id: 'loaded_bones', name: 'Loaded Bones', rarity: 'starter', char: 'diviner', art: 'dice_pair',
    text: 'At the start of your turn, your lowest [Die] is rerolled once (keeps the better result).',
    hooks: { rolled(g) { const ds = dice(g); if (!ds.length) return; const lo = ds.reduce((a, b) => (b.v < a.v ? b : a)); const nv = roll1(g); if (nv > lo.v) { lo.v = nv; g.fx('reroll', { id: lo.id, v: nv }); } } } },
  { id: 'weighted_pouch', name: 'Weighted Pouch', rarity: 'rare', char: 'diviner', art: 'pouch',
    text: 'Roll 4 dice each turn instead of 3.', mods: { diceCount: (g, v) => v + 1 } },
  { id: 'lucky_knuckle', name: 'Lucky Knuckle', rarity: 'uncommon', char: 'diviner', art: 'knuckle_gold',
    text: 'Pairs also grant 1 energy.', hooks: { fortune(g, d) { if (d.kind === 'pair') g.gainEnergy(1); } } },
  { id: 'tin_cup', name: 'Tin Cup', rarity: 'uncommon', char: 'diviner', art: 'cup',
    text: 'At end of turn, gain Block equal to the value of your unspent dice.', hooks: { turnEnd(g, d) { if (d.who === g.p) { const s = dice(g).reduce((a, x) => a + x.v, 0); if (s) g.block(g.p, s); } } } },
  { id: 'crow_feather_die', name: "Crow's Die", rarity: 'uncommon', char: 'diviner', art: 'die_black',
    text: 'You can hold 4 [Omen]s, and start each combat with 2.', mods: { maxOmens: (g, v) => v + 1 }, hooks: { combatStart(g) { M(g).omens = 2; } } },
]);
