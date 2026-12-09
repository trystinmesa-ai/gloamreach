// Neutral cards (any character), curses and status cards.
import { R, cardDef } from '../../engine/registry.js';

const N = (o) => ({ char: 'any', ...o });

R.add('card', [
  // ----- neutral common -----
  N({ id: 'lantern_swing', name: 'Lantern Swing', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'lantern_swing',
    v: { dmg: 8 }, up: { dmg: 11 }, text: 'Deal {dmg} damage. If this is the first card you played this turn, draw 1.',
    play(g, c, t, V) { const first = g.s.cnt.turnCards === 0; g.attack(g.p, t, V.dmg, { card: c }); if (first) g.draw(1); } }),
  N({ id: 'rusted_nail', name: 'Rusted Nail', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'nail',
    v: { dmg: 3, b: 2 }, up: { dmg: 4, b: 3 }, text: 'Deal {dmg} damage. Apply {b} [Bleed].',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); g.apply(g.p, t, 'bleed', V.b); } }),
  N({ id: 'ashen_veil', name: 'Ashen Veil', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'veil_ash',
    v: { blk: 7 }, up: { blk: 10 }, text: 'Gain {blk} Block. Exhaust a Curse or Status card in your hand.',
    *play(g, c, t, V) {
      g.block(g.p, V.blk, { card: c });
      const [u] = yield g.pick({ from: 'hand', prompt: 'Exhaust a Curse or Status', filter: (x, d) => d.type === 'curse' || d.type === 'status', auto: false });
      const x = g.s.hand.find((y) => y.u === u); if (x) g.exhaust(x);
    } }),
  N({ id: 'grave_coin', name: 'Grave Coin', type: 'skill', rarity: 'common', cost: 0, target: 'none', exhaust: true, art: 'coin_grave',
    v: { e: 2 }, up: { e: 3 }, text: 'Gain {e} energy. Shuffle a [Wound] into your draw pile.',
    play(g, c, t, V) { g.gainEnergy(V.e); g.addCard('wound', 'draw'); } }),
  N({ id: 'scavenge', name: 'Scavenge', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'none', art: 'scavenge',
    text: 'Put a card from your discard pile into your hand.', canPlay: (g) => g.s.disc.length > 0,
    *play(g) { const [u] = yield g.pick({ from: 'disc', prompt: 'Take a card' }); const x = g.s.disc.find((y) => y.u === u); if (x && g.s.hand.length < 10) { g.removeFrom('disc', x); g.s.hand.push(x); g.fx('draw', { u: x.u }); } } }),
  N({ id: 'duskblade', name: 'Duskblade', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', retain: true, art: 'dusk_blade',
    v: { dmg: 6 }, up: { dmg: 8 }, text: 'Deal {dmg} damage. While Retained, gains 3 damage each turn this combat.',
    inHandTurnEnd(g, c) { c.m = c.m || {}; c.tmp = { ...(c.tmp || {}) }; c.tmp.bonus = (c.tmp.bonus || 0) + 3; },
    play(g, c, t, V) { g.attack(g.p, t, V.dmg + ((c.tmp && c.tmp.bonus) || 0), { card: c }); if (c.tmp) c.tmp.bonus = 0; } }),
  N({ id: 'pilgrim_step', name: "Pilgrim's Step", type: 'skill', rarity: 'common', cost: 0, target: 'none', art: 'boot',
    v: { blk: 4 }, up: { blk: 6 }, text: 'Draw 1. If you have no Block, gain {blk} Block.',
    play(g, c, t, V) { g.draw(1); if (g.p.block === 0) g.block(g.p, V.blk, { card: c }); } }),
  N({ id: 'cleave_dark', name: 'Cleave the Dark', type: 'attack', rarity: 'common', cost: 1, target: 'none', art: 'cleave',
    v: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage to ALL enemies.',
    play(g, c, t, V) { for (const f of g.foes) g.attack(g.p, f, V.dmg, { card: c }); } }),
  // ----- neutral uncommon -----
  N({ id: 'dark_bargain', name: 'Dark Bargain', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'none', art: 'bargain_dark',
    text: 'At the start of your turn, lose 1 HP and draw 1 card.', play(g) { g.apply(g.p, g.p, 'p_darkbargain', 1); } }),
  N({ id: 'mimic_moth', name: 'Mimic Moth', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', art: 'moth',
    text: 'Add a copy of the last card you played this turn to your hand. It costs 0 and Exhausts.', upText: 'Retain. Add a copy of the last card you played this turn to your hand. It costs 0 and Exhausts.',
    canPlay: (g) => !!g.s.lastCard && g.s.cnt.turnCards > 0,
    play(g) { const l = g.s.lastCard; if (l) g.addCard(l.id, 'hand', { up: l.up, f: l.f, tmp: { cost: 0, exhaust: true } }); } }),
  N({ id: 'thorn_wire', name: 'Thorn Wire', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'wire',
    v: { th: 3 }, up: { th: 5 }, text: 'Gain {th} [Thorns].', play(g, c, t, V) { g.apply(g.p, g.p, 'thorns', V.th); } }),
  N({ id: 'purge', name: 'Purge', type: 'skill', rarity: 'uncommon', cost: 1, upCost: 0, target: 'none', art: 'purge',
    text: 'Exhaust a card in your hand. Draw 2.',
    *play(g) { const [u] = yield g.pick({ from: 'hand', prompt: 'Exhaust a card' }); const x = g.s.hand.find((y) => y.u === u); if (x) g.exhaust(x); g.draw(2); } }),
  N({ id: 'ash_harvest', name: 'Ash Harvest', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'ash_scythe',
    v: { dmg: 4, per: 3 }, up: { dmg: 6, per: 4 }, text: 'Deal {dmg} damage, +{per} per card in your exhaust pile.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg + V.per * g.s.exh.length, { card: c }); } }),
  N({ id: 'hunters_mark', name: "Hunter's Mark", type: 'skill', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'mark_hunt',
    v: { ex: 2 }, up: { ex: 3 }, text: 'Apply {ex} [Exposed]. Your next attack this turn deals +4.',
    play(g, c, t, V) { g.apply(g.p, t, 'exposed', V.ex); g.apply(g.p, g.p, 'edge', 4); } }),
  N({ id: 'second_skin', name: 'Second Skin', type: 'skill', rarity: 'uncommon', cost: 2, target: 'none', exhaust: true, art: 'skin',
    v: { blk: 12 }, up: { blk: 16 }, text: 'Gain {blk} Block and 2 [Shroud].',
    upText: 'Gain {blk} Block and 3 [Shroud].',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); g.apply(g.p, g.p, 'shroud', c.up ? 3 : 2); } }),
  // ----- neutral rare -----
  N({ id: 'moonlit_forge', name: 'Moonlit Forge', type: 'skill', rarity: 'rare', cost: 1, upCost: 0, target: 'none', exhaust: true, art: 'forge_moon',
    text: 'Upgrade ALL cards in your hand for the rest of combat.', play(g) { for (const c of g.s.hand) { const d = R.card(c.id); if (!d.noUp && d.type !== 'curse' && d.type !== 'status') c.up = 1; } } }),
  N({ id: 'soul_lantern', name: 'Lantern of Souls', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'lantern_soul',
    text: 'Whenever a card is Exhausted, deal 4 damage to a random enemy and gain 2 Block.', play(g) { g.apply(g.p, g.p, 'p_soullantern', 1); } }),
  N({ id: 'stolen_hour', name: 'Stolen Hour', type: 'skill', rarity: 'rare', cost: 0, target: 'none', exhaust: true, art: 'hourglass',
    v: { e: 2 }, up: { e: 3 }, text: 'Gain {e} energy and draw 2. Next turn gain 1 less energy.',
    play(g, c, t, V) { g.gainEnergy(V.e); g.draw(2); g.apply(g.p, g.p, 'drain', 1); } }),
  N({ id: 'wyrd_tapestry', name: 'Wyrd Tapestry', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'tapestry',
    text: 'At the end of your turn, Retain up to 1 card.', upText: 'Innate. At the end of your turn, Retain up to 1 card.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_tapestry', 1); } }),

  // ----- curses -----
  N({ id: 'doubt', name: 'Doubt', type: 'curse', rarity: 'curse', cost: 0, unplayable: true, noUp: true, art: 'curse_doubt',
    text: 'At the end of your turn, if this is in your hand, gain 1 [Feeble].', inHandTurnEnd(g) { g.apply(null, g.p, 'feeble', 1); } }),
  N({ id: 'regret', name: 'Regret', type: 'curse', rarity: 'curse', cost: 0, unplayable: true, noUp: true, art: 'curse_regret',
    text: 'At the end of your turn, lose 1 HP for each card in your hand.', inHandTurnEnd(g) { g.loseHp(g.p, g.s.hand.length, { kind: 'curse' }); } }),
  N({ id: 'gnawing_rot', name: 'Gnawing Rot', type: 'curse', rarity: 'curse', cost: 0, unplayable: true, noUp: true, art: 'curse_rot',
    text: 'At the end of your turn, if this is in your hand, lose 2 HP.', inHandTurnEnd(g) { g.loseHp(g.p, 2, { kind: 'curse' }); } }),
  N({ id: 'leaden_dread', name: 'Leaden Dread', type: 'curse', rarity: 'curse', cost: 0, unplayable: true, noUp: true, art: 'curse_lead',
    text: 'When drawn, lose 1 energy.', onDraw(g) { if (g.s.phase === 'player' || g.s.phase === 'start') g.gainEnergy(-1); } }),
  N({ id: 'vow_of_silence', name: 'Vow of Silence', type: 'curse', rarity: 'curse', cost: 1, noUp: true, exhaust: true, art: 'curse_vow',
    text: 'Playable. Costs 1 to break (Exhaust).', target: 'none', play() {} }),
  N({ id: 'heartbeat', name: 'Heartbeat', type: 'curse', rarity: 'special', cost: 0, unplayable: true, ethereal: true, noUp: true, art: 'curse_heart',
    text: 'At the end of your turn, if this is in your hand, lose 3 HP.', inHandTurnEnd(g) { g.loseHp(g.p, 3, { kind: 'curse' }); } }),
  // ----- statuses (added by enemies) -----
  N({ id: 'wound', name: 'Wound', type: 'status', rarity: 'special', cost: 0, unplayable: true, noUp: true, art: 'status_wound', text: '' }),
  N({ id: 'spore', name: 'Spore', type: 'status', rarity: 'special', cost: 0, unplayable: true, ethereal: true, noUp: true, art: 'status_spore',
    text: 'At the end of your turn, if this is in your hand, take 2 damage.', inHandTurnEnd(g) { g.loseHp(g.p, 2, { kind: 'spore' }); } }),
  N({ id: 'brine', name: 'Brine', type: 'status', rarity: 'special', cost: 1, noUp: true, exhaust: true, target: 'none', art: 'status_brine',
    text: 'Costs 1 to wash away (Exhaust). If in hand at end of turn, gain 1 [Brittle].', inHandTurnEnd(g) { g.apply(null, g.p, 'brittle', 1); }, play() {} }),
  N({ id: 'ash', name: 'Ash', type: 'status', rarity: 'special', cost: 1, noUp: true, exhaust: true, target: 'none', art: 'status_ash',
    text: 'Costs 1 to clear (Exhaust). Unplayed Ash burns you for 3 at end of turn.', inHandTurnEnd(g) { g.loseHp(g.p, 3, { kind: 'ash' }); }, play() {} }),
  N({ id: 'tears', name: 'Tears', type: 'status', rarity: 'special', cost: 0, unplayable: true, ethereal: true, noUp: true, art: 'status_tears', text: '' }),
]);

R.add('status', [
  { id: 'p_darkbargain', name: 'Dark Bargain', kind: 'buff', icon: 'draw', power: true, desc: (n) => `Start of turn: lose ${n} HP and draw ${n}.`,
    hooks: { turnStartAfterDraw(g, d, l) { if (d.who === l.owner) { g.loseHp(l.owner, l.n, { self: true }); g.draw(l.n); } } } },
  { id: 'p_soullantern', name: 'Lantern of Souls', kind: 'buff', icon: 'radiance', power: true, desc: (n) => `When a card is Exhausted, deal ${4 * n} damage to a random enemy and gain ${2 * n} Block.`,
    hooks: { exhausted(g, d, l) { const f = g.randomFoe(); if (f) g.hit(l.owner, f, 4 * l.n); g.block(l.owner, 2 * l.n); } } },
  { id: 'p_tapestry', name: 'Wyrd Tapestry', kind: 'buff', icon: 'draw', power: true, desc: (n) => `At end of turn, Retain your ${n} costliest card(s).`,
    hooks: { turnEnd(g, d, l) { if (d.who !== l.owner) return; const hs = g.s.hand.filter((c) => !cardDef(c).unplayable).sort((a, b) => (g.cost(b) === 'X' ? 9 : g.cost(b)) - (g.cost(a) === 'X' ? 9 : g.cost(a))); for (const c of hs.slice(0, l.n)) c.tmp = { ...(c.tmp || {}), retain: true }; } } },
]);
