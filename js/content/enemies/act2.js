// Act II — The Sunken Cloister.
import { R } from '../../engine/registry.js';
import { cycle, rand, opener } from './ai.js';

R.add('status', [
  { id: 'tide', name: 'Tide', kind: 'buff', icon: 'tide', desc: (n) => `The Toll deals 7 damage per Tide (${7 * n}). Deal 20 damage to it in one turn to remove 1 Tide.` },
  { id: 'relic_eater', name: 'Relic-Eater', kind: 'buff', icon: 'might', desc: (n) => `Gains ${n} Might whenever you play a Power.`,
    hooks: { cardPlayed(g, d, l) { if (d.def.type === 'power') g.apply(null, l.owner, 'might', l.n); } } },
  { id: 'resonance_swarm', name: 'Swarm Song', kind: 'buff', icon: 'cadence', desc: (n) => `When it dies, other Bellmites gain ${n} Might.` },
  { id: 'leech', name: 'Leeching', kind: 'buff', icon: 'bleed', desc: () => 'Heals for unblocked damage it deals.',
    hooks: { attacked(g, d, l) { if (d.src === l.owner && d.unblocked > 0) g.heal(l.owner, d.unblocked); } } },
]);

R.add('foe', [
  // ---------- normals ----------
  { id: 'chorister', name: 'Drowned Chorister', hp: [35, 40], art: 'chorister', size: 'm',
    lore: 'The choir never stopped singing. The water just made it quieter.',
    moves: {
      hymn: { name: 'Drowned Hymn', tags: ['buff'], fx(g) { for (const f of g.foes) g.block(f, 6); } },
      shriek: { name: 'Shriek', atk: 11 },
      dirge: { name: 'Dirge', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 1); g.apply(null, g.p, 'exposed', 1); } },
    },
    next: rand([['hymn', 1], ['shriek', 3], ['dirge', 1]]) },
  { id: 'candle_wraith', name: 'Candle Wraith', hp: [42, 46], art: 'candlewraith', size: 'm',
    lore: 'A prayer candle that burned for so long it forgot what it was praying for.',
    moves: {
      flicker: { name: 'Flicker', tags: ['buff'], fx(g, f) { g.apply(null, f, 'veil', 1); } },
      scorch: { name: 'Scorch', atk: 13 },
      wax: { name: 'Hot Wax', atk: 4, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'bleed', 3); } },
    },
    next: cycle('scorch', 'wax', 'flicker') },
  { id: 'barnacle_monk', name: 'Barnacle Monk', hp: [66, 73], art: 'barnaclemonk', size: 'l',
    lore: 'He took a vow of stillness. The sea took him at his word.',
    init(g, f) { g.apply(null, f, 'stoneskin', 1); },
    moves: {
      encrust: { name: 'Encrust', blk: 12 },
      pummel: { name: 'Pummel', atk: 12 },
      brine: { name: 'Salt Tide', atk: 5, tags: ['debuff'], fx(g) { g.addCard('brine', 'draw'); g.addCard('brine', 'draw'); } },
    },
    next: cycle('encrust', 'pummel', 'brine', 'pummel') },
  { id: 'ink_eel', name: 'Ink Eel', hp: [33, 37], art: 'eel', size: 'm',
    lore: 'It swims through the flooded scriptorium eating the words off the pages.',
    moves: {
      coil: { name: 'Coil', blk: 6, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); } },
      lunge: { name: 'Lunge', atk: 15 },
      ink: { name: 'Ink Cloud', atk: 4, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'dread', 1); } },
    },
    next: rand([['coil', 1], ['lunge', 2], ['ink', 1]]) },
  { id: 'bellmite', name: 'Bellmite', hp: [20, 24], art: 'bellmite', size: 's',
    lore: 'Little bronze beetles that nest in old bells and hum in unison.',
    init(g, f) { g.apply(null, f, 'resonance_swarm', 2); },
    hooks: { selfDied(g, d, l) { for (const x of g.foes) if (x.id === 'bellmite' && x !== l.owner) g.apply(null, x, 'might', 2); } },
    moves: { ring: { name: 'Ring', atk: 5 }, hum: { name: 'Hum', blk: 5, tags: ['buff'] } },
    next: rand([['ring', 3], ['hum', 1]]) },
  { id: 'salt_saint', name: 'Salt Saint', hp: [59, 64], art: 'saltsaint', size: 'm',
    lore: 'A statue of a saint, weeping salt. It weeps more when you hurt it.',
    moves: {
      penance: { name: 'Penance', atk: 10, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'bleed', 2); } },
      bless: { name: 'Salt Blessing', tags: ['buff'], fx(g) { for (const f of g.foes) g.apply(null, f, 'might', 2); } },
      weep: { name: 'Weep Salt', blk: 10, tags: ['debuff'], fx(g) { g.addCard('brine', 'disc'); } },
    },
    next: opener(['bless'], rand([['penance', 3], ['weep', 1], ['bless', 1]])) },

  // ---------- elites ----------
  { id: 'abbot_of_salt', name: 'The Abbot of Salt', tier: 'elite', hp: [123, 129], art: 'abbot', size: 'l',
    lore: 'He drowned his whole order so they would never stop praying. He is very proud of them.',
    init(g, f) { g.apply(null, f, 'spikes', 3); },
    moves: {
      sermon: { name: 'Sermon', tags: ['curse'], fx(g) { g.addCard('doubt', 'hand'); } },
      rain: { name: 'Salt Rain', atk: 7, hits: 3 },
      consecrate: { name: 'Consecrate', blk: 20, tags: ['buff'], fx(g, f) { g.apply(null, f, 'sigil', 1); g.apply(null, f, 'might', 2); } },
    },
    next: opener(['sermon'], cycle('rain', 'consecrate', 'rain', 'sermon')) },
  { id: 'gargoyle_l', name: 'Gargoyle of Dawn', tier: 'elite', hp: [58, 62], art: 'gargoyle', size: 'l',
    init(g, f) { g.apply(null, f, 'stoneskin', 1); },
    hooks: { foeDied(g, d, l) { if (d.foe !== l.owner && (d.foe.id === 'gargoyle_r' || d.foe.id === 'gargoyle_l')) { g.apply(null, l.owner, 'might', 5); g.fx('text', { uid: l.owner.uid, msg: 'Grief!', col: 'red' }); } } },
    moves: { stone: { name: 'Turn to Stone', blk: 14 }, dive: { name: 'Dive', atk: 15 }, screech: { name: 'Screech', atk: 5, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 1); } } },
    next: cycle('dive', 'stone', 'screech') },
  { id: 'gargoyle_r', name: 'Gargoyle of Dusk', tier: 'elite', hp: [58, 62], art: 'gargoyle2', size: 'l',
    init(g, f) { g.apply(null, f, 'stoneskin', 1); },
    hooks: { foeDied(g, d, l) { if (d.foe !== l.owner && (d.foe.id === 'gargoyle_r' || d.foe.id === 'gargoyle_l')) { g.apply(null, l.owner, 'might', 5); g.fx('text', { uid: l.owner.uid, msg: 'Grief!', col: 'red' }); } } },
    moves: { stone: { name: 'Turn to Stone', blk: 14 }, dive: { name: 'Dive', atk: 15 }, screech: { name: 'Screech', atk: 5, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 1); } } },
    next: cycle('stone', 'screech', 'dive') },
  { id: 'reliquary_golem', name: 'Reliquary Golem', tier: 'elite', hp: [141, 148], art: 'golem', size: 'xl',
    lore: 'Built from every reliquary in the cloister. It hungers for more holy things.',
    init(g, f) { g.apply(null, f, 'relic_eater', 2); },
    moves: {
      shrapnel: { name: 'Bone Shrapnel', atk: 5, hits: 3 },
      windup: { name: 'Gathering', blk: 15, tags: ['buff'] },
      slam: { name: 'Reliquary Slam', atk: 26 },
    },
    next: cycle('shrapnel', 'windup', 'slam') },

  // ---------- bosses ----------
  { id: 'drowned_bell', name: 'The Drowned Bell', tier: 'boss', hp: 320, art: 'drownedbell', size: 'xl',
    lore: 'It fell from Tolling Hill the night the sun died and sank into the cloister. It still rings for the dead, and it is always counting.',
    init(g, f) { g.apply(null, f, 'tide', 1); f.mem.dmgTurn = 0; },
    hooks: {
      turnStart(g, d, l) { if (d.who === g.p) l.owner.mem.dmgTurn = 0; },
      hpLost(g, d, l) {
        const f = l.owner;
        if (d.tgt !== f || g.s.phase !== 'player') return;
        f.mem.dmgTurn += d.n;
        while (f.mem.dmgTurn >= 20 && (f.st.tide || 0) > 0) { f.mem.dmgTurn -= 20; g.consume(f, 'tide', 1, { force: true }); g.fx('text', { uid: f.uid, msg: 'Muffled!', col: 'blue' }); }
      },
    },
    moves: {
      swell: { name: 'Swell', blk: 12, tags: ['buff'], fx(g, f) { g.apply(null, f, 'tide', 2); } },
      peal: { name: 'Peal', atk: 9, hits: 2, tags: ['debuff'], fx(g) { g.addCard('brine', 'draw'); } },
      undertow: { name: 'Undertow', atk: 13, tags: ['buff'], fx(g, f) { g.apply(null, f, 'tide', 1); } },
      toll: { name: 'THE TOLL', atk: (g, f) => 7 * (f.st.tide || 0), fx(g, f) { delete f.st.tide; g.apply(null, f, 'tide', 1); } },
    },
    next: cycle('swell', 'peal', 'undertow', 'toll') },
  { id: 'mother_leech', name: 'Mother Leech', tier: 'boss', hp: 300, art: 'leech', size: 'xl',
    lore: 'She has been feeding on the drowned for three hundred years and she is still hungry.',
    init(g, f) { g.apply(null, f, 'leech', 1); },
    moves: {
      latch: { name: 'Latch', atk: 10, hits: 2 },
      spawn: { name: 'Spawn', tags: ['summon'], fx(g) { const n = g.foes.filter((x) => x.id === 'leechling').length; for (let i = n; i < 2; i++) g.spawn('leechling', { minion: true, at: 0 }); } },
      bloat: { name: 'Bloat', blk: 16, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 3); } },
      drain: { name: 'Exsanguinate', atk: 17, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'drain', 1); } },
    },
    next: cycle('spawn', 'latch', 'bloat', 'drain', 'latch') },
  { id: 'leechling', name: 'Leechling', hp: [17, 19], art: 'leechling', size: 's',
    init(g, f) { g.apply(null, f, 'leech', 1); },
    moves: { suck: { name: 'Suck', atk: 4, fx(g) { const m = g.foes.find((x) => x.id === 'mother_leech'); if (m) g.heal(m, 6); } } },
    next: cycle('suck') },
]);
