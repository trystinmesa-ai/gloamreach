import * as rng from '../../core/rng.js';
// Ysolde, the Twice-Born — two-faced cards (Light / Shade), Flip, Radiance, Penance, Shards.
import { R } from '../../engine/registry.js';

export const maxRefl = (g) => g.mod('maxRefl', 4);

export function flipCard(g, c, free = false) {
  const d = R.card(c.id);
  if (!d.faces) return false;
  c.f = 1 - (c.f || 0);
  g.s.flags.flips = (g.s.flags.flips || 0) + 1;
  g.fx('flip', { u: c.u, f: c.f });
  g.emit('flipped', { card: c, free });
  return true;
}

R.add('char', [{
  id: 'twiceborn', name: 'Ysolde', title: 'the Twice-Born', hp: 66, gold: 99,
  color: '#e8d48a', dark: '#2a2340',
  blurb: 'Most of her cards have a Light face and a Shade face. Spend Reflections to Flip them. Light builds Radiance; Shade trades blood for Penance.',
  lore: 'Ysolde was stillborn at the last true sunset and woke at the first endless dusk. The midwife swore there were two of her for a moment: one bright, one dark, holding hands. The bright one still hums when she looks into mirrors.',
  starter: ['gleam_cut', 'gleam_cut', 'gleam_cut', 'gleam_cut', 'halo_ward', 'halo_ward', 'halo_ward', 'halo_ward', 'glance', 'judgement'],
  relic: 'split_mirror',
  unlock: { text: 'Reach Act III with any character.', key: 'act3' },
  passive: { name: 'Mirrorborn', text: 'Gain 2 [Reflection] each turn (max 4). Whenever you [Flip] a card, gain 2 Block.' },
  setup(g) { g.p.mech = { refl: 0 }; },
  actions: {
    flip(g, u) {
      const c = g.s.hand.find((x) => x.u === u);
      if (!c || !R.card(c.id).faces) return false;
      const free = g.s.flags.freeFlips > 0;
      if (!free && g.p.mech.refl < 1) return false;
      if (free) g.s.flags.freeFlips--; else g.p.mech.refl--;
      return flipCard(g, c);
    },
  },
  hooks: {
    turnStart(g, d) {
      if (d.who !== g.p) return;
      g.s.flags.flips = 0;
      g.p.mech.refl = Math.min(maxRefl(g), g.p.mech.refl + g.mod('reflGain', 2));
    },
    flipped(g) { g.block(g.p, g.mod('flipBlock', 2)); },
    hpLost(g, d) { if (d.tgt === g.p && d.self) g.apply(g.p, g.p, 'penance', d.n); },
  },
}]);

R.add('status', [
  { id: 'radiance', name: 'Radiance', kind: 'buff', icon: 'radiance', desc: (n) => `${n} Radiance. Some cards release it.` },
  { id: 'penance', name: 'Penance', kind: 'buff', icon: 'penance', desc: (n) => `Attacks deal +${Math.floor(n / 2)} damage (1 per 2 Penance).`,
    mods: { atkAdd: (g, v, d, l) => (d.src === l.owner ? v + Math.floor(l.n / 2) : v) } },
  { id: 'p_kaleido', name: 'Kaleidoscope', kind: 'buff', icon: 'radiance', power: true, desc: (n) => `Whenever you Flip a card, deal ${3 * n} damage to a random enemy.`,
    hooks: { flipped(g, d, l) { const f = g.randomFoe(); if (f) g.hit(l.owner, f, 3 * l.n); } } },
  { id: 'p_candle_l', name: 'Vigil Candle', kind: 'buff', icon: 'radiance', power: true, desc: (n) => `Start of turn: gain ${n} Radiance.`,
    hooks: { turnStart(g, d, l) { if (d.who === l.owner) g.apply(l.owner, l.owner, 'radiance', l.n); } } },
  { id: 'p_candle_s', name: 'Black Candle', kind: 'buff', icon: 'penance', power: true, desc: (n) => `Start of turn: lose ${n} HP and gain ${n} energy.`,
    hooks: { turnStart(g, d, l) { if (d.who === l.owner) { g.loseHp(l.owner, l.n, { self: true }); g.gainEnergy(l.n); } } } },
  { id: 'p_halo_l', name: 'Sunken Halo', kind: 'buff', icon: 'radiance', power: true, desc: (n) => `Whenever you gain Radiance, gain ${n * 2} Block.`,
    hooks: { statusApplied(g, d, l) { if (d.id === 'radiance' && d.tgt === l.owner && d.n > 0) g.block(l.owner, 2 * l.n); } } },
  { id: 'p_halo_s', name: 'Inverted Halo', kind: 'buff', icon: 'penance', power: true, desc: (n) => `Whenever you lose HP, deal ${n}x that much damage to a random enemy.`,
    hooks: { hpLost(g, d, l) { if (d.tgt === l.owner) { const f = g.randomFoe(); if (f) g.hit(l.owner, f, d.n * l.n); } } } },
  { id: 'p_mirrorsaint', name: 'Mirror Saint', kind: 'buff', icon: 'radiance', power: true, desc: () => 'Cards you Flip cost 0 this turn.',
    hooks: { flipped(g, d) { d.card.tmp = { ...(d.card.tmp || {}), cost: 0, turnOnly: true }; } } },
  { id: 'p_otherside', name: 'The Other Side', kind: 'buff', icon: 'radiance', power: true, desc: (n) => `Start of turn: Flip ${n} random card(s) in hand for free.`,
    hooks: { turnStartAfterDraw(g, d, l) { if (d.who !== l.owner) return; for (let i = 0; i < l.n; i++) { const cs = g.s.hand.filter((c) => R.card(c.id).faces); if (cs.length) flipCard(g, rng.pick(g.rng, cs), true); } } } },
]);

const C = (o) => ({ char: 'twiceborn', ...o });
const rad = (g) => g.p.st.radiance || 0;
const pen = (g) => g.p.st.penance || 0;
const flippedThisTurn = (g) => (g.s.flags.flips || 0) > 0;

R.add('card', [
  // ----- starters -----
  C({ id: 'gleam_cut', rarity: 'starter', art: 'blade_split', faces: [
    { name: 'Gleaming Cut', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 5 }, up: { dmg: 7 }, text: 'Deal {dmg} damage. Gain 1 [Radiance].',
      play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.apply(g.p, g.p, 'radiance', 1); } },
    { name: 'Hollow Cut', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 8 }, up: { dmg: 11 }, text: 'Lose 1 HP. Deal {dmg} damage.',
      play(g, c, t, V) { g.loseHp(g.p, 1, { self: true }); g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'halo_ward', rarity: 'starter', art: 'halo', faces: [
    { name: 'Halo', type: 'skill', cost: 1, target: 'none', v: { blk: 6 }, up: { blk: 9 }, text: 'Gain {blk} Block.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } },
    { name: 'Umbra', type: 'skill', cost: 1, target: 'none', v: { blk: 4 }, up: { blk: 6 }, text: 'Gain {blk} Block. Draw 1.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.draw(1); } },
  ] }),
  C({ id: 'glance', rarity: 'starter', art: 'eye_mirror', faces: [
    { name: 'Glance', type: 'skill', cost: 1, target: 'none', v: { d: 2 }, up: { d: 3 }, text: 'Draw {d} cards.', play(g, c, t, V) { g.draw(V.d); } },
    { name: 'Stare', type: 'skill', cost: 1, target: 'enemy', v: { ex: 2 }, up: { ex: 3 }, text: 'Apply {ex} [Exposed].', play(g, c, t, V) { g.apply(g.p, t, 'exposed', V.ex); } },
  ] }),
  C({ id: 'judgement', rarity: 'starter', art: 'scales', faces: [
    { name: 'Absolution', type: 'skill', cost: 1, target: 'none', v: { per: 3 }, up: { per: 4 }, text: 'Consume all [Radiance]. Gain {per} Block per Radiance.',
      play(g, c, t, V) { const n = g.consume(g.p, 'radiance', Infinity, { card: c }); g.block(g.p, V.per * n, { card: c }); } },
    { name: 'Condemnation', type: 'attack', cost: 1, target: 'enemy', v: { per: 3 }, up: { per: 4 }, text: 'Consume all [Radiance]. Deal {per} damage per Radiance.',
      play(g, c, t, V) { const n = g.consume(g.p, 'radiance', Infinity, { card: c }); g.attack(g.p, t, V.per * n, { card: c }); } },
  ] }),
  // ----- common -----
  C({ id: 'dawnlight', rarity: 'common', art: 'sunray', faces: [
    { name: 'Dawnlight', type: 'skill', cost: 1, target: 'none', v: { r: 3 }, up: { r: 4 }, text: 'Gain {r} [Radiance].', play(g, c, t, V) { g.apply(g.p, g.p, 'radiance', V.r); } },
    { name: 'Duskfall', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage. Apply 1 [Feeble].', play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.apply(g.p, t, 'feeble', 1); } },
  ] }),
  C({ id: 'penitent_lash', rarity: 'common', art: 'lash', faces: [
    { name: 'Mercy', type: 'skill', cost: 0, target: 'none', exhaust: true, v: { h: 3 }, up: { h: 5 }, text: 'Heal {h} HP.', play(g, c, t, V) { g.heal(g.p, V.h); } },
    { name: 'Penitent Lash', type: 'attack', cost: 0, target: 'enemy', v: { dmg: 7 }, up: { dmg: 10 }, text: 'Lose 2 HP. Deal {dmg} damage.', play(g, c, t, V) { g.loseHp(g.p, 2, { self: true }); g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'glass_wall', rarity: 'common', art: 'glass_wall', faces: [
    { name: 'Glass Wall', type: 'skill', cost: 2, target: 'none', v: { blk: 13 }, up: { blk: 17 }, text: 'Gain {blk} Block.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } },
    { name: 'Cracked Glass', type: 'skill', cost: 1, target: 'none', v: { blk: 6 }, up: { blk: 9 }, text: 'Lose 2 HP. Gain {blk} Block.', play(g, c, t, V) { g.loseHp(g.p, 2, { self: true }); g.block(g.p, V.blk, { card: c }); } },
  ] }),
  C({ id: 'penumbra', rarity: 'common', art: 'eclipse_small', faces: [
    { name: 'Corona Cut', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 6, r: 1 }, up: { dmg: 9, r: 2 }, text: 'Deal {dmg} damage. If you Flipped a card this turn, gain {r} [Radiance].',
      play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); if (flippedThisTurn(g)) g.apply(g.p, g.p, 'radiance', V.r); } },
    { name: 'Penumbra', type: 'attack', cost: 1, target: 'none', v: { dmg: 6 }, up: { dmg: 8 }, text: 'Lose 2 HP. Deal {dmg} damage to ALL enemies.',
      play(g, c, t, V) { g.loseHp(g.p, 2, { self: true }); for (const f of g.foes) g.attack(g.p, f, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'twin_reflection', name: 'Twin Reflection', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'none', art: 'twin_mirror',
    text: 'Gain 2 [Reflection]. Draw 1.', play(g) { g.p.mech.refl = Math.min(maxRefl(g) + 2, g.p.mech.refl + 2); g.draw(1); } }),
  C({ id: 'mirrorstep', rarity: 'common', art: 'mirror_step', faces: [
    { name: 'Mirrorstep', type: 'skill', cost: 1, target: 'none', v: { blk: 7 }, up: { blk: 10 }, text: 'Gain {blk} Block. [Flip] a random other card in hand for free.',
      play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); const cs = g.s.hand.filter((x) => R.card(x.id).faces); if (cs.length) flipCard(g, rng.pick(g.rng, cs), true); } },
    { name: 'Shattered Step', type: 'skill', cost: 1, target: 'none', v: {}, text: '[Flip] ALL other cards in your hand for free.', upText: 'Draw 1. [Flip] ALL other cards in your hand for free.',
      play(g, c) { if (c.up) g.draw(1); for (const x of g.s.hand.slice()) if (R.card(x.id).faces) flipCard(g, x, true); } },
  ] }),
  // ----- uncommon -----
  C({ id: 'shatter', rarity: 'uncommon', art: 'shatter', faces: [
    { name: 'Shatter', type: 'skill', cost: 1, target: 'none', v: { n: 2 }, up: { n: 3 }, text: 'Exhaust a card in your hand. Add {n} [Shard]s to your hand.',
      *play(g, c, t, V) { const [u] = yield g.pick({ from: 'hand', prompt: 'Exhaust a card' }); const x = g.s.hand.find((y) => y.u === u); if (x) g.exhaust(x); for (let i = 0; i < V.n; i++) g.addCard('shard', 'hand', { up: c.up }); } },
    { name: 'Splinter', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 10 }, up: { dmg: 14 }, text: 'Exhaust a card in your hand. Deal {dmg} damage.',
      *play(g, c, t, V) { const [u] = yield g.pick({ from: 'hand', prompt: 'Exhaust a card' }); const x = g.s.hand.find((y) => y.u === u); if (x) g.exhaust(x); g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'kaleidoscope', name: 'Kaleidoscope', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'kaleido',
    text: 'Whenever you [Flip] a card, deal 3 damage to a random enemy.', upText: 'Innate.\nWhenever you [Flip] a card, deal 3 damage to a random enemy.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_kaleido', 1); } }),
  C({ id: 'vigil_candle', rarity: 'uncommon', art: 'candle', faces: [
    { name: 'Vigil Candle', type: 'power', cost: 1, target: 'none', v: { r: 1 }, up: { r: 2 }, text: 'At the start of your turn, gain {r} [Radiance].', play(g, c, t, V) { g.apply(g.p, g.p, 'p_candle_l', V.r); } },
    { name: 'Black Candle', type: 'power', cost: 1, upCost: 0, target: 'none', text: 'At the start of your turn, lose 1 HP and gain 1 energy.', play(g) { g.apply(g.p, g.p, 'p_candle_s', 1); } },
  ] }),
  C({ id: 'martyrdom', rarity: 'uncommon', art: 'martyr', faces: [
    { name: 'Absolve', type: 'skill', cost: 1, target: 'none', exhaust: true, text: 'Consume all [Penance]. Heal 1 HP per 2 Penance and gain that much [Radiance].',
      upText: 'Consume all [Penance]. Heal 1 HP per 2 Penance and gain that much [Radiance]. Draw 1.',
      play(g, c) { const n = g.consume(g.p, 'penance', Infinity, { card: c }); const h = Math.floor(n / 2); g.heal(g.p, h); g.apply(g.p, g.p, 'radiance', h); if (c.up) g.draw(1); } },
    { name: "Martyr's Due", type: 'attack', cost: 1, target: 'enemy', v: { dmg: 5, per: 2 }, up: { dmg: 7, per: 3 }, text: 'Deal {dmg} damage, +{per} per [Penance].',
      play(g, c, t, V) { g.attack(g.p, t, V.dmg + V.per * pen(g), { card: c }); } },
  ] }),
  C({ id: 'sunken_halo', rarity: 'uncommon', art: 'halo_dark', faces: [
    { name: 'Sunken Halo', type: 'power', cost: 1, target: 'none', text: 'Whenever you gain [Radiance], gain 2 Block.', upText: 'Gain 2 [Radiance]. Whenever you gain [Radiance], gain 2 Block.',
      play(g, c) { g.apply(g.p, g.p, 'p_halo_l', 1); if (c.up) g.apply(g.p, g.p, 'radiance', 2); } },
    { name: 'Inverted Halo', type: 'power', cost: 2, upCost: 1, target: 'none', text: 'Whenever you lose HP, deal that much damage to a random enemy.', play(g) { g.apply(g.p, g.p, 'p_halo_s', 1); } },
  ] }),
  C({ id: 'reliquary_glass', name: 'Reliquary Glass', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', retain: true, art: 'reliquary',
    v: { n: 1 }, up: { n: 2 }, text: 'Gain {n} [Reflection]. Your next Flip this turn is free.',
    play(g, c, t, V) { g.p.mech.refl += V.n; g.s.flags.freeFlips = (g.s.flags.freeFlips || 0) + 1; } }),
  C({ id: 'broken_vow', rarity: 'uncommon', art: 'vow_broken', faces: [
    { name: 'Kept Vow', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 8 }, up: { dmg: 11 }, text: 'Deal {dmg} damage. If you Flipped a card this turn, gain 2 [Radiance] and 4 Block.',
      play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); if (flippedThisTurn(g)) { g.apply(g.p, g.p, 'radiance', 2); g.block(g.p, 4); } } },
    { name: 'Broken Vow', type: 'attack', cost: 1, target: 'enemy', v: { dmg: 6 }, up: { dmg: 8 }, text: 'Deal {dmg} damage. If you Flipped a card this turn, deal it twice more.',
      play(g, c, t, V) { const n = flippedThisTurn(g) ? 3 : 1; for (let i = 0; i < n; i++) g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'requited', rarity: 'uncommon', art: 'heart_split', faces: [
    { name: 'Requited', type: 'skill', cost: 1, target: 'none', v: { blk: 6 }, up: { blk: 9 }, text: 'Gain {blk} Block and 1 [Radiance].', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.apply(g.p, g.p, 'radiance', 1); } },
    { name: 'Unrequited', type: 'skill', cost: 0, target: 'none', v: { l: 4 }, up: { l: 3 }, text: 'Lose {l} HP. Gain 2 energy.', play(g, c, t, V) { g.loseHp(g.p, V.l, { self: true }); g.gainEnergy(2); } },
  ] }),
  // ----- rare -----
  C({ id: 'eclipse', rarity: 'rare', art: 'eclipse', faces: [
    { name: 'Corona', type: 'attack', cost: 2, target: 'none', v: { per: 4 }, up: { per: 5 }, text: 'Consume all [Radiance]. Deal {per} damage per Radiance to ALL enemies.',
      play(g, c, t, V) { const n = g.consume(g.p, 'radiance', Infinity, { card: c }); for (const f of g.foes) g.attack(g.p, f, V.per * n, { card: c }); } },
    { name: 'Totality', type: 'attack', cost: 2, target: 'enemy', v: { dmg: 22 }, up: { dmg: 30 }, text: 'Lose 5 HP. Deal {dmg} damage.',
      play(g, c, t, V) { g.loseHp(g.p, 5, { self: true }); g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
  C({ id: 'split_soul', name: 'Split Soul', type: 'skill', rarity: 'rare', cost: 1, upCost: 0, target: 'none', exhaust: true, art: 'soul_split',
    text: 'Choose a two-faced card in your hand. Add a copy of its other face to your hand.',
    *play(g) { const [u] = yield g.pick({ from: 'hand', prompt: 'Copy which card?', filter: (c) => !!R.card(c.id).faces }); const x = g.s.hand.find((y) => y.u === u); if (x) g.addCard(x.id, 'hand', { up: x.up, f: 1 - (x.f || 0) }); } }),
  C({ id: 'mirror_saint', name: 'Mirror Saint', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'saint',
    text: 'Cards you [Flip] cost 0 this turn.', play(g) { if (!g.has(g.p, 'p_mirrorsaint')) g.apply(g.p, g.p, 'p_mirrorsaint', 1); } }),
  C({ id: 'other_side', name: 'The Other Side', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'door_mirror',
    text: 'At the start of your turn, [Flip] a card in your hand for free.', upText: 'Innate.\nAt the start of your turn, [Flip] a card in your hand for free.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_otherside', 1); } }),
  C({ id: 'twofold_prayer', rarity: 'rare', art: 'prayer_hands', faces: [
    { name: 'Twofold Prayer', type: 'skill', cost: 1, target: 'none', exhaust: true, v: { r: 5 }, up: { r: 7 }, text: 'Gain {r} [Radiance] and 1 [Sigil].',
      play(g, c, t, V) { g.apply(g.p, g.p, 'radiance', V.r); g.apply(g.p, g.p, 'sigil', 1); } },
    { name: 'Twofold Curse', type: 'skill', cost: 1, target: 'none', exhaust: true, v: { p: 6 }, up: { p: 9 }, text: 'Lose 3 HP. Gain {p} [Penance].',
      play(g, c, t, V) { g.loseHp(g.p, 3, { self: true }); g.apply(g.p, g.p, 'penance', V.p - 3); } },
  ] }),
  // ----- token -----
  C({ id: 'shard', rarity: 'special', art: 'shard', faces: [
    { name: 'Bright Shard', type: 'skill', cost: 0, target: 'none', exhaust: true, v: { blk: 3 }, up: { blk: 5 }, text: 'Gain {blk} Block.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } },
    { name: 'Dark Shard', type: 'attack', cost: 0, target: 'enemy', exhaust: true, v: { dmg: 4 }, up: { dmg: 6 }, text: 'Deal {dmg} damage.', play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); } },
  ] }),
]);

R.add('relic', [
  { id: 'split_mirror', name: 'Split Mirror', rarity: 'starter', char: 'twiceborn', art: 'mirror_split',
    text: 'Start each combat with 1 extra [Reflection]. Your first Flip each turn also draws a card.',
    hooks: {
      combatStart(g) { g.p.mech.refl += 1; },
      flipped(g) { if (g.s.flags.flips === 1) g.draw(1); },
    } },
  { id: 'silvered_eye', name: 'Silvered Eye', rarity: 'uncommon', char: 'twiceborn', art: 'eye_silver',
    text: 'Gain 3 [Reflection]s per turn instead of 2.', mods: { reflGain: (g, v) => v + 1 } },
  { id: 'penitents_chain', name: "Penitent's Chain", rarity: 'common', char: 'twiceborn', art: 'chain',
    text: 'Start each combat with 4 [Penance].', hooks: { combatStart(g) { g.apply(g.p, g.p, 'penance', 4); } } },
  { id: 'sunstone', name: 'Sunstone', rarity: 'rare', char: 'twiceborn', art: 'sunstone',
    text: 'Whenever you Consume [Radiance], gain 1 energy.', hooks: { statusConsumed(g, d) { if (d.id === 'radiance' && d.tgt === g.p) g.gainEnergy(1); } } },
  { id: 'twin_lockets', name: 'Twin Lockets', rarity: 'uncommon', char: 'twiceborn', art: 'lockets',
    text: 'Flipping a card gives 4 Block instead of 2.', mods: { flipBlock: (g, v) => v + 2 } },
]);
