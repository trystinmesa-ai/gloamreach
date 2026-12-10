// Mother Bramble, the Hexwife — Hex (stack & consume), Fester, Thorns, Wither.
import { R } from '../../engine/registry.js';

const hexOf = (f) => (f && f.st.hex) || 0;
const totalHex = (g) => g.foes.reduce((a, f) => a + hexOf(f), 0);

R.add('char', [{
  id: 'hexwife', name: 'Mother Bramble', title: 'the Hexwife', hp: 74, gold: 99,
  color: '#8fc75a', dark: '#2c4a2a',
  blurb: 'Stack Hex on enemies, then Reap it for huge damage. When a Hexed enemy dies, its Hex spreads.',
  lore: 'When the dusk-plague came for Brackenmoor, Bramble swallowed the curse whole. It did not kill her. It grew. Now thorns push through her shawl, and every word she mutters leaves a mark that waits to be collected.',
  starter: ['thornlash', 'thornlash', 'thornlash', 'hex_whisper', 'barkskin', 'barkskin', 'barkskin', 'barkskin', 'hex_whisper', 'reap'],
  relic: 'hedge_charm',
  passive: { name: 'Rootbound Spite', text: 'When a Hexed enemy dies, its [Hex] spreads to every other enemy. When you [Consume] Hex, gain 2 Block for every 3 Consumed.' },
  hooks: {
    statusConsumed(g, d) { if (d.id === 'hex' && d.n > 0) g.block(g.p, Math.ceil(d.n * 2 / 3)); },
    foeDied(g, d) {
      const h = (d.st && d.st.hex) || 0;
      if (h <= 0) return;
      const mult = g.hasRelic('mourning_veil') ? 2 : 1;
      for (const f of g.foes) g.apply(g.p, f, 'hex', h * mult);
      g.fx('text', { uid: 'p', msg: 'Spite spreads', col: 'green' });
    },
  },
}]);

R.add('status', [
  { id: 'hex', name: 'Hex', kind: 'debuff', icon: 'hex', desc: (n) => `${n} Hex. Consumed by Reap and similar cards. Spreads on death.` },
  { id: 'p_fester', name: 'Fester', kind: 'buff', icon: 'hex', power: true,
    desc: (n) => `End of turn: ALL enemies lose HP equal to their Hex${n > 1 ? ` (x${n})` : ''}.`,
    hooks: { turnEnd(g, d, l) { if (d.who !== l.owner) return; for (const f of g.foes) { const h = hexOf(f); if (h) g.loseHp(f, h * l.n, { kind: 'hex', src: g.p }); } } } },
  { id: 'p_blackroot', name: 'Blackroot Ward', kind: 'buff', icon: 'ward', power: true,
    desc: (n) => `Whenever you Consume Hex, gain that much Block${n > 1 ? ` (x${n})` : ''}.`,
    hooks: { statusConsumed(g, d, l) { if (d.id === 'hex') g.block(l.owner, d.n * l.n); } } },
  { id: 'p_thornmantle', name: 'Thornmantle', kind: 'buff', icon: 'thorns', power: true,
    desc: (n) => `When an enemy attacks you, apply ${n} Hex to it.`,
    hooks: { attacked(g, d, l) { if (d.tgt === l.owner && d.src && d.src.kind === 'f' && !d.src.dead) g.apply(l.owner, d.src, 'hex', l.n); } } },
  { id: 'p_rotlight', name: 'Rotlight', kind: 'buff', icon: 'hex', power: true,
    desc: (n) => `Start of turn: apply ${n} Hex to ALL enemies.`,
    hooks: { turnStart(g, d, l) { if (d.who !== l.owner) return; for (const f of g.foes) g.apply(l.owner, f, 'hex', l.n); } } },
  { id: 'p_bargain', name: "Hag's Bargain", kind: 'buff', icon: 'hex', power: true,
    desc: (n) => `Whenever an enemy gains Hex, it gains ${n} more.`,
    mods: { statusGain(g, v, d, l) { return d.id === 'hex' && d.tgt.kind === 'f' && v > 0 ? v + l.n : v; } } },
  { id: 'p_hunger', name: 'The Old Hunger', kind: 'buff', icon: 'draw', power: true,
    desc: (n) => `Whenever you Consume Hex, draw ${n} (max 3 per turn).`,
    hooks: {
      turnStart(g, d, l) { if (d.who === l.owner) g.s.flags.hunger = 0; },
      statusConsumed(g, d, l) { if (d.id !== 'hex') return; const f = g.s.flags; if ((f.hunger || 0) >= 3) return; f.hunger = (f.hunger || 0) + 1; g.draw(l.n); },
    } },
  { id: 'p_crown', name: 'Bramble Crown', kind: 'buff', icon: 'thorns', power: true,
    desc: () => `Your Thorns also apply that much Hex.`,
    hooks: { thornsHit(g, d, l) { if (d.src === l.owner && d.tgt && !d.tgt.dead) g.apply(l.owner, d.tgt, 'hex', d.n); } } },
]);

const C = (o) => ({ char: 'hexwife', ...o });
const power = (status, n = 1) => (g) => { g.apply(g.p, g.p, status, n); };

R.add('card', [
  // ----- starters -----
  C({ id: 'thornlash', name: 'Thornlash', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'thorn_slash',
    v: { dmg: 6 }, up: { dmg: 9 }, text: 'Deal {dmg} damage.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); } }),
  C({ id: 'barkskin', name: 'Barkskin', type: 'skill', rarity: 'starter', cost: 1, target: 'none', art: 'bark',
    v: { blk: 5 }, up: { blk: 8 }, text: 'Gain {blk} Block.',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } }),
  C({ id: 'hex_whisper', name: 'Hex Whisper', type: 'skill', rarity: 'starter', cost: 1, target: 'enemy', art: 'whisper',
    v: { hex: 5 }, up: { hex: 7 }, text: 'Apply {hex} [Hex].',
    play(g, c, t, V) { g.apply(g.p, t, 'hex', V.hex); } }),
  C({ id: 'reap', name: 'Reap', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'scythe',
    v: { dmg: 3, per: 4 }, up: { dmg: 4, per: 6 }, text: '[Consume] all [Hex] on the target. Deal {dmg} damage, +{per} per Hex.',
    play(g, c, t, V) { const n = g.consume(t, 'hex', Infinity, { card: c }); g.attack(g.p, t, V.dmg + n * V.per, { card: c }); } }),
  // ----- common -----
  C({ id: 'nettle', name: 'Nettle Sting', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'nettle',
    v: { dmg: 3, hex: 1 }, up: { dmg: 5, hex: 2 }, text: 'Deal {dmg} damage. Apply {hex} [Hex].',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.apply(g.p, t, 'hex', V.hex); } }),
  C({ id: 'mutter', name: 'Mutter', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'whisper_all',
    v: { hex: 3 }, up: { hex: 4 }, text: 'Apply {hex} [Hex] to ALL enemies.',
    play(g, c, t, V) { for (const f of g.foes) g.apply(g.p, f, 'hex', V.hex); } }),
  C({ id: 'hedgewall', name: 'Hedgewall', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'hedge',
    v: { blk: 5, per: 3 }, up: { blk: 7, per: 4 }, text: 'Gain {blk} Block. Gain {per} more for each Hexed enemy.',
    play(g, c, t, V) { g.block(g.p, V.blk + V.per * g.foes.filter((f) => hexOf(f) > 0).length, { card: c }); } }),
  C({ id: 'sap', name: 'Sap', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'drain',
    v: { dmg: 6, w: 1 }, up: { dmg: 9, w: 2 }, text: 'Deal {dmg} damage, +1 for each [Hex] on the target (not Consumed). If it is Hexed, apply {w} [Wither].',
    play(g, c, t, V) { const n = hexOf(t), hexed = n > 0; g.attack(g.p, t, V.dmg + n, { card: c }); if (hexed) g.apply(g.p, t, 'wither', V.w); } }),
  C({ id: 'gnarled_grasp', name: 'Gnarled Grasp', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', art: 'root_hand',
    v: { dmg: 12, hex: 3 }, up: { dmg: 16, hex: 4 }, text: 'Deal {dmg} damage. Apply {hex} [Hex].',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.apply(g.p, t, 'hex', V.hex); } }),
  C({ id: 'witherbreath', name: 'Witherbreath', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', art: 'breath',
    v: { w: 3 }, up: { w: 5 }, text: 'Apply {w} [Wither] and 1 [Feeble].',
    play(g, c, t, V) { g.apply(g.p, t, 'wither', V.w); g.apply(g.p, t, 'feeble', 1); } }),
  C({ id: 'rootsnare', name: 'Rootsnare', type: 'skill', rarity: 'common', cost: 1, target: 'enemy', art: 'snare',
    v: { ex: 1 }, up: { ex: 2 }, text: 'Apply {ex} [Exposed], +1 for every 4 [Hex] on the target.',
    play(g, c, t, V) { g.apply(g.p, t, 'exposed', V.ex + Math.floor(hexOf(t) / 4)); } }),
  C({ id: 'brambleguard', name: 'Brambleguard', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'bramble_shield',
    v: { blk: 6, th: 3 }, up: { blk: 8, th: 5 }, text: 'Gain {blk} Block and {th} [Briar].',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.apply(g.p, g.p, 'briar', V.th); } }),
  C({ id: 'pinprick', name: 'Pinprick', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'needles',
    v: { dmg: 2 }, up: { dmg: 3 }, text: 'Deal {dmg} damage twice. If the target is Hexed, each hit applies 1 [Hex].',
    play(g, c, t, V) { for (let i = 0; i < 2; i++) { const h = hexOf(t) > 0; g.attack(g.p, t, V.dmg, { card: c }); if (h) g.apply(g.p, t, 'hex', 1); } } }),
  C({ id: 'whispering_rot', name: 'Whispering Rot', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'enemy', art: 'spread',
    text: 'Apply 4 [Hex]. Every other enemy gains [Hex] equal to the target\'s Hex.',
    play(g, c, t) { g.apply(g.p, t, 'hex', 4); const h = hexOf(t); for (const f of g.foes) if (f !== t) g.apply(g.p, f, 'hex', h); } }),
  // ----- uncommon -----
  C({ id: 'fester', name: 'Fester', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'fester',
    text: 'At the end of your turn, ALL enemies lose HP equal to their [Hex].', upText: 'Innate.\nAt the end of your turn, ALL enemies lose HP equal to their [Hex].',
    play: power('p_fester') }),
  C({ id: 'curse_bloom', name: 'Curse Bloom', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'enemy', exhaust: true, art: 'bloom',
    text: 'Double the target\'s [Hex].',
    play(g, c, t) { g.apply(g.p, t, 'hex', hexOf(t)); } }),
  C({ id: 'harvest', name: 'Harvest', type: 'attack', rarity: 'uncommon', cost: 2, target: 'none', art: 'scythe_all',
    v: { per: 4 }, up: { per: 5 }, text: '[Consume] all [Hex] on ALL enemies. Each takes {per} damage per Hex Consumed from it.',
    play(g, c, t, V) { for (const f of g.foes) { const n = g.consume(f, 'hex', Infinity, { card: c }); if (n) g.attack(g.p, f, n * V.per, { card: c }); } } }),
  C({ id: 'spite_tithe', name: 'Spite Tithe', type: 'skill', rarity: 'uncommon', cost: 0, target: 'enemy', art: 'blood_drop',
    v: { hex: 6 }, up: { hex: 8 }, text: 'Lose 2 HP. Apply {hex} [Hex].',
    play(g, c, t, V) { g.loseHp(g.p, 2, { self: true }); g.apply(g.p, t, 'hex', V.hex); } }),
  C({ id: 'blackroot', name: 'Blackroot Ward', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'none', art: 'root_shield',
    text: 'Whenever you [Consume] [Hex], gain that much Block.', play: power('p_blackroot') }),
  C({ id: 'malediction', name: 'Malediction', type: 'attack', rarity: 'uncommon', cost: 1, target: 'none', art: 'curse_wave',
    v: { dmg: 6 }, up: { dmg: 8 }, text: 'Deal {dmg} damage to ALL enemies. Hexed enemies are hit twice.',
    play(g, c, t, V) { for (const f of g.foes) { const times = hexOf(f) > 0 ? 2 : 1; for (let i = 0; i < times; i++) g.attack(g.p, f, V.dmg, { card: c }); } } }),
  C({ id: 'thornmantle', name: 'Thornmantle', type: 'power', rarity: 'uncommon', cost: 2, target: 'none', art: 'thorn_cloak',
    v: { th: 3 }, up: { th: 4 }, text: 'Gain {th} [Thorns]. Whenever an enemy attacks you, apply 1 [Hex] to it.',
    play(g, c, t, V) { g.apply(g.p, g.p, 'thorns', V.th); g.apply(g.p, g.p, 'p_thornmantle', 1); } }),
  C({ id: 'grudge', name: 'Grudge', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'grudge',
    v: { dmg: 8 }, up: { dmg: 10 }, text: 'Deal {dmg} damage. Repeat once for every 4 [Hex] on the target.',
    play(g, c, t, V) { const n = 1 + Math.floor(hexOf(t) / 4); for (let i = 0; i < n; i++) g.attack(g.p, t, V.dmg, { card: c }); } }),
  C({ id: 'wilt', name: 'Wilt', type: 'skill', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'wilt',
    text: '[Consume] half the target\'s [Hex] (rounded up). Apply that much [Wither].', upText: '[Consume] half the target\'s [Hex] (rounded up). Apply that much [Wither] and 1 [Feeble].',
    play(g, c, t) { const n = g.consume(t, 'hex', Math.ceil(hexOf(t) / 2), { card: c }); g.apply(g.p, t, 'wither', n); if (c.up) g.apply(g.p, t, 'feeble', 1); } }),
  C({ id: 'rotlight', name: 'Rotlight', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'lantern_green',
    v: { hex: 1 }, up: { hex: 2 }, text: 'At the start of your turn, apply {hex} [Hex] to ALL enemies.',
    play(g, c, t, V) { g.apply(g.p, g.p, 'p_rotlight', V.hex); } }),
  C({ id: 'hexbound_hide', name: 'Hexbound Hide', type: 'skill', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'hide',
    v: { blk: 8 }, up: { blk: 12 }, text: 'Gain {blk} Block. Apply [Hex] equal to your Block.',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.apply(g.p, t, 'hex', g.p.block); } }),
  // ----- rare -----
  C({ id: 'hags_bargain', name: "Hag's Bargain", type: 'power', rarity: 'rare', cost: 1, upCost: 0, target: 'none', art: 'bargain',
    text: 'Whenever an enemy gains [Hex], it gains 1 more.', play: power('p_bargain') }),
  C({ id: 'final_rite', name: 'Final Rite', type: 'attack', rarity: 'rare', cost: 3, target: 'enemy', exhaust: true, art: 'rite',
    v: { per: 6 }, up: { per: 8 }, text: '[Consume] ALL [Hex] on ALL enemies. Deal {per}x the total to the target.',
    play(g, c, t, V) { let n = 0; for (const f of g.foes) n += g.consume(f, 'hex', Infinity, { card: c }); g.attack(g.p, t, n * V.per, { card: c }); } }),
  C({ id: 'wicker_effigy', name: 'Wicker Effigy', type: 'skill', rarity: 'rare', cost: 1, upCost: 0, target: 'none', exhaust: true, art: 'effigy',
    text: 'Gain Block equal to the total [Hex] on ALL enemies.',
    play(g, c) { g.block(g.p, totalHex(g), { card: c }); } }),
  C({ id: 'old_hunger', name: 'The Old Hunger', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'maw',
    text: 'Whenever you [Consume] [Hex], draw 1 card (max 3 per turn).', upText: 'Innate.\nWhenever you [Consume] [Hex], draw 1 card (max 3 per turn).', play: power('p_hunger') }),
  C({ id: 'bramble_crown', name: 'Bramble Crown', type: 'power', rarity: 'rare', cost: 2, target: 'none', art: 'crown_thorn',
    v: { th: 2 }, up: { th: 4 }, text: 'Gain {th} [Thorns]. Your Thorns also apply that much [Hex].',
    play(g, c, t, V) { g.apply(g.p, g.p, 'thorns', V.th); g.apply(g.p, g.p, 'p_crown', 1); } }),
  C({ id: 'mire_kiss', name: "Mire-Mother's Kiss", type: 'attack', rarity: 'rare', cost: 2, target: 'enemy', art: 'kiss',
    v: { dmg: 14 }, up: { dmg: 19 }, text: 'Deal {dmg} damage. If this kills, gain 2 energy and its [Hex] spreads twice.',
    play(g, c, t, V) { const h = hexOf(t); g.attack(g.p, t, V.dmg, { card: c }); if (t.dead) { g.gainEnergy(2); for (const f of g.foes) g.apply(g.p, f, 'hex', h); } } }),
]);

// Fester+ is innate: a dynamic flag via getter would complicate; we model "upText Innate" with an explicit flag.
R.card('fester').innateUp = true;
R.card('old_hunger').innateUp = true;

R.add('relic', [
  { id: 'hedge_charm', name: 'Hedge Charm', rarity: 'starter', char: 'hexwife', art: 'charm_twig',
    text: 'At the start of combat, apply 4 [Hex] to ALL enemies.',
    hooks: { combatStart(g) { for (const f of g.foes) g.apply(g.p, f, 'hex', 4); } } },
  { id: 'witch_jar', name: 'Witch-Jar', rarity: 'rare', char: 'hexwife', art: 'jar_green',
    text: 'The first time each turn you [Consume] [Hex], it is not removed.',
    hooks: { turnStart(g, d, l) { if (d.who === g.p) l.data.used = false; } },
    mods: { keepConsumed(g, v, d, l) { if (v || d.id !== 'hex' || l.data.used) return v; l.data.used = true; g.fx('relic', { id: 'witch_jar' }); return true; } } },
  { id: 'blackthorn_rosary', name: 'Blackthorn Rosary', rarity: 'uncommon', char: 'hexwife', art: 'rosary',
    text: 'Whenever a Hexed enemy dies, gain 1 energy and draw 1 card.',
    hooks: { foeDied(g, d) { if ((d.st.hex || 0) > 0 && !g.isOver()) { g.gainEnergy(1); g.draw(1); g.fx('relic', { id: 'blackthorn_rosary' }); } } } },
  { id: 'mourning_veil', name: 'Mourning Veil', rarity: 'rare', char: 'hexwife', art: 'veil',
    text: 'Hex spread by Rootbound Spite is doubled.' },
  { id: 'crow_skull', name: 'Crow Skull', rarity: 'common', char: 'hexwife', art: 'skull_bird',
    text: 'Whenever you apply [Hex] to an enemy with none, apply 1 more.',
    mods: { statusGain(g, v, d) { return d.id === 'hex' && d.tgt.kind === 'f' && !(d.tgt.st.hex > 0) && v > 0 ? v + 1 : v; } } },
]);
