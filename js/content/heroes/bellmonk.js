// Brother Orrin, the Bellmonk — glyph sequencing: Cadence, Resonance, the Triad (Bell).
import { R } from '../../engine/registry.js';

export const GLYPHS = { root: 'Root', gale: 'Gale', ember: 'Ember' };

function ringBell(g) {
  const m = g.p.mech;
  let dmg = g.mod('bellDmg', 4);
  g.fx('bell', {});
  for (const f of g.foes.slice()) g.hit(g.p, f, dmg, {});
  if (g.isOver()) return;
  g.draw(g.mod('bellDraw', 1));
  m.rings = (m.rings || 0) + 1;
  g.emit('bellRang', { n: m.rings });
}
export { ringBell };

R.add('char', [{
  id: 'bellmonk', name: 'Brother Orrin', title: 'the Bellmonk', hp: 70, gold: 99,
  color: '#e0a54a', dark: '#4a3420',
  blurb: 'Every card is Root, Gale or Ember. Alternate glyphs to build Cadence, repeat them for Resonance, and play all three in a row to ring the Bell.',
  lore: 'The monks of Tolling Hill rang the great bell every dusk to send the sun to sleep. The night the Sun-King died, Orrin rang it and the sun never came back. He has carried the bell on his back ever since, looking for the note that undoes it.',
  starter: ['ember_palm', 'ember_palm', 'ember_palm', 'ember_palm', 'stone_stance', 'stone_stance', 'stone_stance', 'stone_stance', 'gale_step', 'toll'],
  relic: 'cracked_handbell',
  passive: { name: 'The Triad', text: 'Play Root, Gale and Ember cards in a row (any order) to ring the Bell: 4 damage to ALL enemies, draw 1.' },
  setup(g) { g.p.mech = { last: null, seq: [], rings: 0 }; },
  hooks: {
    beforePlay(g, d) {
      const m = g.p.mech;
      const gl = d.def.glyph;
      let res = !!(gl && m.last === gl);
      if (gl && m.echo) { res = true; m.echo = false; }
      g.ctx.reso = res ? 1 + g.mod('resoExtra', 0) : 0;
    },
    cardPlayed(g, d) {
      const m = g.p.mech;
      const gl = d.def.glyph;
      if (!gl) return;
      if (m.last && gl !== m.last) {
        const n = g.mod('cadenceGain', 1, {});
        g.apply(g.p, g.p, 'cadence', n);
      } else if (m.last === gl) {
        g.emit('resonated', { card: d.card });
      }
      m.last = gl;
      m.seq.push(gl);
      if (m.seq.length > 3) m.seq.shift();
      if (m.seq.length === 3 && new Set(m.seq).size === 3) { m.seq = []; ringBell(g); }
    },
    turnEnd(g, d) {
      if (d.who !== g.p) return;
      const c = g.p.st.cadence || 0;
      if (c > 0 && !g.has(g.p, 'p_unbroken')) { const keep = Math.floor(c / 2); if (keep) g.p.st.cadence = keep; else delete g.p.st.cadence; }
    },
  },
}]);

R.add('status', [
  { id: 'cadence', name: 'Cadence', kind: 'buff', icon: 'cadence', desc: (n) => `${n} Cadence. Toll cards consume it. Halves at end of turn.` },
  { id: 'p_deepbell', name: 'Deep Bell', kind: 'buff', icon: 'ward', power: true, desc: (n) => `Whenever you play a Root card, gain ${n * 2} Block.`,
    hooks: { cardPlayed(g, d, l) { if (d.def.glyph === 'root') g.block(l.owner, 2 * l.n); } } },
  { id: 'p_whirl', name: 'Whirling Sutra', kind: 'buff', icon: 'gale', power: true, desc: (n) => `Whenever you play a Gale card, deal ${3 * n} damage to a random enemy.`,
    hooks: { cardPlayed(g, d, l) { if (d.def.glyph === 'gale') { const f = g.randomFoe(); if (f) g.hit(l.owner, f, 3 * l.n); } } } },
  { id: 'p_immolate', name: 'Immolation Vow', kind: 'buff', icon: 'bleed', power: true, desc: (n) => `Your Ember attacks apply ${2 * n} Bleed.`,
    hooks: { attacked(g, d, l) { if (d.src === l.owner && d.card && R.card(d.card.id).glyph === 'ember' && !d.tgt.dead) g.apply(l.owner, d.tgt, 'bleed', 2 * l.n); } } },
  { id: 'p_bellringer', name: 'Bell-Ringer', kind: 'buff', icon: 'cadence', power: true, desc: (n) => `When the Bell rings, gain ${2 * n} Cadence and ${n} energy.`,
    hooks: { bellRang(g, d, l) { g.apply(l.owner, l.owner, 'cadence', 2 * l.n); g.gainEnergy(l.n); } } },
  { id: 'p_unbroken', name: 'Unbroken Chord', kind: 'buff', icon: 'cadence', power: true, desc: () => 'Cadence no longer halves at end of turn.' },
  { id: 'p_twinsoul', name: 'Resonant Soul', kind: 'buff', icon: 'cadence', power: true, desc: () => 'Resonance effects trigger twice.',
    mods: { resoExtra(g, v) { return v + 1; } } },
  { id: 'p_greatbell', name: 'The Great Bell', kind: 'buff', icon: 'cadence', power: true, desc: (n) => `The Bell deals ${6 * n} more damage.`,
    mods: { bellDmg(g, v, d, l) { return v + 6 * l.n; } } },
]);

/** Orrin card factory: `res` is the Resonance effect, run once per resonance count. */
function C(o) {
  const card = { char: 'bellmonk', ...o };
  if (o.res) {
    const base = o.play;
    card.play = function (g, c, t, V) {
      const pre = o.resFirst && g.ctx.reso;
      if (pre) for (let i = 0; i < g.ctx.reso; i++) o.res(g, c, t, V);
      if (base) base(g, c, t, V);
      if (!pre) for (let i = 0; i < (g.ctx.reso || 0); i++) { if (t && t.dead) t = g.randomFoe(); o.res(g, c, t, V); }
    };
  }
  return card;
}
const cad = (g) => g.p.st.cadence || 0;
const tollAll = (g, c) => g.consume(g.p, 'cadence', Infinity, { card: c });

R.add('card', [
  // ----- starters -----
  C({ id: 'ember_palm', name: 'Ember Palm', type: 'attack', glyph: 'ember', rarity: 'starter', cost: 1, target: 'enemy', art: 'palm_fire',
    v: { dmg: 6, r: 3 }, up: { dmg: 8, r: 4 }, text: 'Deal {dmg} damage.\n[Resonance]: deal {r} more.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); }, res(g, c, t, V) { g.attack(g.p, t, V.r, { card: c }); } }),
  C({ id: 'stone_stance', name: 'Stone Stance', type: 'skill', glyph: 'root', rarity: 'starter', cost: 1, target: 'none', art: 'stance_stone',
    v: { blk: 5, r: 3 }, up: { blk: 7, r: 4 }, text: 'Gain {blk} Block.\n[Resonance]: gain {r} more.',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); }, res(g, c, t, V) { g.block(g.p, V.r, { card: c }); } }),
  C({ id: 'gale_step', name: 'Gale Step', type: 'skill', glyph: 'gale', rarity: 'starter', cost: 0, target: 'none', art: 'feather',
    v: { d: 1 }, up: { d: 2 }, text: 'Draw {d} card(s).\n[Resonance]: draw 1 more.',
    play(g, c, t, V) { g.draw(V.d); }, res(g) { g.draw(1); } }),
  C({ id: 'toll', name: 'Toll', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'bell_strike',
    v: { dmg: 5, per: 3 }, up: { dmg: 7, per: 4 }, text: 'No glyph. [Toll]: Consume all [Cadence]. Deal {dmg} damage, +{per} per Cadence.',
    play(g, c, t, V) { const n = tollAll(g, c); g.attack(g.p, t, V.dmg + V.per * n, { card: c }); } }),
  // ----- common -----
  C({ id: 'iron_hymn', name: 'Iron Hymn', type: 'skill', glyph: 'root', rarity: 'common', cost: 1, target: 'none', art: 'hymn',
    v: { blk: 7 }, up: { blk: 10 }, text: 'Gain {blk} Block.\n[Resonance]: gain 1 [Ward].',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); }, res(g) { g.apply(g.p, g.p, 'ward', 1); } }),
  C({ id: 'stone_fist', name: 'Stone Fist', type: 'attack', glyph: 'root', rarity: 'common', cost: 1, target: 'enemy', art: 'fist_stone',
    v: { r: 4 }, up: { r: 7 }, text: 'Deal damage equal to your Block.\n[Resonance]: first gain {r} Block.', resFirst: true,
    play(g, c, t) { g.attack(g.p, t, g.p.block, { card: c }); }, res(g, c, t, V) { g.block(g.p, V.r, { card: c }); } }),
  C({ id: 'rooted', name: 'Rooted', type: 'skill', glyph: 'root', rarity: 'common', cost: 0, target: 'none', art: 'roots',
    v: { blk: 3 }, up: { blk: 5 }, text: 'Gain {blk} Block.\n[Resonance]: gain 1 [Cadence].',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); }, res(g) { g.apply(g.p, g.p, 'cadence', 1); } }),
  C({ id: 'wind_step', name: 'Wind Step', type: 'skill', glyph: 'gale', rarity: 'common', cost: 1, target: 'none', art: 'wind',
    v: { d: 2 }, up: { d: 3 }, text: 'Draw {d} cards.\n[Resonance]: gain 1 energy.',
    play(g, c, t, V) { g.draw(V.d); }, res(g) { g.gainEnergy(1); } }),
  C({ id: 'feather_fall', name: 'Feather Fall', type: 'skill', glyph: 'gale', rarity: 'common', cost: 1, target: 'none', art: 'feather_shield',
    v: { blk: 5 }, up: { blk: 8 }, text: 'Gain {blk} Block. Draw 1.\n[Resonance]: draw 1 more.',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.draw(1); }, res(g) { g.draw(1); } }),
  C({ id: 'gust_flurry', name: 'Gust Flurry', type: 'attack', glyph: 'gale', rarity: 'common', cost: 1, target: 'enemy', art: 'flurry',
    v: { dmg: 3 }, up: { dmg: 4 }, text: 'Deal {dmg} damage 3 times.\n[Resonance]: once more.',
    play(g, c, t, V) { for (let i = 0; i < 3; i++) g.attack(g.p, t, V.dmg, { card: c }); }, res(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); } }),
  C({ id: 'cinder_rush', name: 'Cinder Rush', type: 'attack', glyph: 'ember', rarity: 'common', cost: 1, target: 'enemy', art: 'cinders',
    v: { dmg: 5 }, up: { dmg: 7 }, text: 'Deal {dmg} damage twice.\n[Resonance]: apply 2 [Bleed].',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.attack(g.p, t, V.dmg, { card: c }); }, res(g, c, t) { g.apply(g.p, t, 'bleed', 2); } }),
  C({ id: 'searing_mantra', name: 'Searing Mantra', type: 'attack', glyph: 'ember', rarity: 'common', cost: 1, target: 'none', art: 'flame_ring',
    v: { dmg: 5 }, up: { dmg: 7 }, text: 'Deal {dmg} damage to ALL enemies.\n[Resonance]: again.',
    play(g, c, t, V) { for (const f of g.foes) g.attack(g.p, f, V.dmg, { card: c }); }, res(g, c, t, V) { for (const f of g.foes) g.attack(g.p, f, V.dmg, { card: c }); } }),
  C({ id: 'quiet_toll', name: 'Quiet Toll', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'bell_quiet',
    v: { blk: 3, per: 3 }, up: { blk: 5, per: 4 }, text: 'No glyph. [Toll]: Consume all [Cadence]. Gain {blk} Block, +{per} per Cadence.',
    play(g, c, t, V) { const n = tollAll(g, c); g.block(g.p, V.blk + V.per * n, { card: c }); } }),
  // ----- uncommon -----
  C({ id: 'fire_kata', name: 'Fire Kata', type: 'attack', glyph: 'ember', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'kata',
    v: { dmg: 14 }, up: { dmg: 18 }, text: 'Deal {dmg} damage.\n[Resonance]: apply 2 [Exposed] first.', resFirst: true,
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); }, res(g, c, t) { g.apply(g.p, t, 'exposed', 2); } }),
  C({ id: 'kindle', name: 'Kindle', type: 'skill', glyph: 'ember', rarity: 'uncommon', cost: 1, target: 'none', art: 'kindle',
    v: { m: 1 }, up: { m: 2 }, text: 'Gain {m} [Might].\n[Resonance]: gain 1 more.',
    play(g, c, t, V) { g.apply(g.p, g.p, 'might', V.m); }, res(g) { g.apply(g.p, g.p, 'might', 1); } }),
  C({ id: 'mountain_breath', name: 'Mountain Breath', type: 'skill', glyph: 'root', rarity: 'uncommon', cost: 2, target: 'none', art: 'mountain',
    v: { blk: 12 }, up: { blk: 16 }, text: 'Gain {blk} Block.\n[Resonance]: also gain 2 [Cadence].',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); }, res(g) { g.apply(g.p, g.p, 'cadence', 2); } }),
  C({ id: 'echo_step', name: 'Echo Step', type: 'skill', glyph: 'gale', rarity: 'uncommon', cost: 0, target: 'none', art: 'echo',
    text: 'The next glyph card you play triggers its [Resonance].', upText: 'Draw 1. The next glyph card you play triggers its [Resonance].',
    play(g, c) { if (c.up) g.draw(1); g.p.mech.echo = true; } }),
  C({ id: 'turning_wheel', name: 'Turning Wheel', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'none', art: 'wheel',
    text: 'No glyph. Draw one Root, one Gale and one Ember card from your draw pile.',
    play(g) { for (const gl of ['root', 'gale', 'ember']) { const c = [...g.s.draw].reverse().find((x) => R.card(x.id).glyph === gl); if (c && g.s.hand.length < 10) { g.removeFrom('draw', c); g.s.hand.push(c); g.fx('draw', { u: c.u }); } } } }),
  C({ id: 'harmonic_rest', name: 'Harmonic Rest', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', art: 'rest_bell',
    v: { c: 2 }, up: { c: 3 }, text: 'No glyph. Gain {c} [Cadence]. Next turn, draw 1 more card.',
    play(g, c, t, V) { g.apply(g.p, g.p, 'cadence', V.c); g.apply(g.p, g.p, 'insight', 1); } }),
  C({ id: 'deep_bell', name: 'Deep Bell', type: 'power', glyph: 'root', rarity: 'uncommon', cost: 1, target: 'none', art: 'bell_deep',
    text: 'Whenever you play a Root card, gain 2 Block.', upText: 'Innate.\nWhenever you play a Root card, gain 2 Block.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_deepbell', 1); } }),
  C({ id: 'whirling_sutra', name: 'Whirling Sutra', type: 'power', glyph: 'gale', rarity: 'uncommon', cost: 1, target: 'none', art: 'whirl',
    text: 'Whenever you play a Gale card, deal 3 damage to a random enemy.', upText: 'Innate.\nWhenever you play a Gale card, deal 3 damage to a random enemy.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_whirl', 1); } }),
  C({ id: 'immolation_vow', name: 'Immolation Vow', type: 'power', glyph: 'ember', rarity: 'uncommon', cost: 2, upCost: 1, target: 'none', art: 'vow_fire',
    text: 'Your Ember attacks apply 2 [Bleed].', play(g) { g.apply(g.p, g.p, 'p_immolate', 1); } }),
  C({ id: 'thunder_toll', name: 'Thunder Toll', type: 'attack', rarity: 'uncommon', cost: 2, target: 'none', art: 'bell_wave',
    v: { per: 3 }, up: { per: 4 }, text: 'No glyph. [Toll]: Consume all [Cadence]. Deal {per} damage per Cadence to ALL enemies.',
    play(g, c, t, V) { const n = tollAll(g, c); for (const f of g.foes) g.attack(g.p, f, V.per * n, { card: c }); } }),
  // ----- rare -----
  C({ id: 'bell_ringer', name: 'Bell-Ringer', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'bell_gold',
    text: 'No glyph. Whenever the Bell rings, gain 2 [Cadence] and 1 energy.', upText: 'Innate. No glyph. Whenever the Bell rings, gain 2 [Cadence] and 1 energy.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_bellringer', 1); } }),
  C({ id: 'unbroken_chord', name: 'Unbroken Chord', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'chord',
    text: 'No glyph. [Cadence] no longer halves at end of turn.', play(g) { g.apply(g.p, g.p, 'p_unbroken', 1); } }),
  C({ id: 'resonant_soul', name: 'Resonant Soul', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'soul_ring',
    text: 'No glyph. [Resonance] effects trigger twice.', play(g) { if (!g.has(g.p, 'p_twinsoul')) g.apply(g.p, g.p, 'p_twinsoul', 1); } }),
  C({ id: 'dawn_bell', name: 'Bell of False Dawn', type: 'attack', rarity: 'rare', cost: 4, target: 'enemy', art: 'bell_dawn',
    v: { dmg: 22 }, up: { dmg: 30 }, text: 'No glyph. Costs 1 less per [Cadence]. Deal {dmg} damage. Ring the Bell.',
    costFn(g, c, v) { return Math.max(0, v - cad(g)); },
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); if (!g.isOver()) ringBell(g); } }),
  C({ id: 'great_bell', name: 'The Great Bell', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'bell_great',
    text: 'No glyph. The Bell deals 6 more damage.', upText: 'No glyph. The Bell deals 6 more damage. Ring it now.',
    play(g, c) { g.apply(g.p, g.p, 'p_greatbell', 1); if (c.up) ringBell(g); } }),
]);

R.add('relic', [
  { id: 'cracked_handbell', name: 'Cracked Handbell', rarity: 'starter', char: 'bellmonk', art: 'handbell',
    text: 'The Bell deals 3 more damage. The first time it rings each combat, gain 1 energy.',
    mods: { bellDmg: (g, v) => v + 3 },
    hooks: { combatStart(g, d, l) { l.data.rung = false; }, bellRang(g, d, l) { if (!l.data.rung) { l.data.rung = true; g.gainEnergy(1); g.fx('relic', { id: 'cracked_handbell' }); } } } },
  { id: 'prayer_beads', name: 'Prayer Beads', rarity: 'common', char: 'bellmonk', art: 'beads',
    text: 'Whenever you gain [Cadence], gain 2 Block.',
    hooks: { statusApplied(g, d) { if (d.id === 'cadence' && d.n > 0 && d.tgt === g.p) g.block(g.p, 2); } } },
  { id: 'tuning_fork', name: 'Tuning Fork', rarity: 'rare', char: 'bellmonk', art: 'fork',
    text: '[Resonance] also grants 1 [Cadence].',
    hooks: { resonated(g) { g.apply(g.p, g.p, 'cadence', 1); } } },
  { id: 'three_tongues', name: 'Three Tongues', rarity: 'uncommon', char: 'bellmonk', art: 'tongues',
    text: 'The Bell draws 1 more card.', mods: { bellDraw: (g, v) => v + 1 } },
]);
