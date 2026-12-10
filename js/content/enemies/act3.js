// Act III — The Hollow Crown, and the finale: The Gloam Heart.
import { R } from '../../engine/registry.js';
import { cycle, rand, opener } from './ai.js';

R.add('status', [
  { id: 'cinder_hide', name: 'Cinder Hide', kind: 'buff', icon: 'ward', desc: () => 'Takes 50% less attack damage unless Exposed.',
    mods: { defMul(g, v, d, l) { return d.tgt === l.owner && !(l.owner.st.exposed > 0) ? v * 0.5 : v; } } },
  { id: 'herald', name: 'Proclamation', kind: 'debuff', icon: 'exposed', desc: () => 'The first card you play each turn costs 1 more.',
    mods: { cost(g, v, d, l) { return g.s.cnt.turnCards === 0 && g.s.phase === 'player' ? v + 1 : v; } } },
  { id: 'reassemble', name: 'Reassemble', kind: 'buff', icon: 'skull', desc: () => 'Rises once at half HP when killed.' },
  { id: 'heartbeat', name: 'Heartbeat', kind: 'buff', icon: 'heart', desc: () => 'Gains 1 Might at the end of each of its turns.',
    hooks: { turnEnd(g, d, l) { if (d.who === l.owner) g.apply(null, l.owner, 'might', 1); } } },
]);

R.add('foe', [
  // ---------- normals ----------
  { id: 'crown_sentinel', name: 'Crown Sentinel', hp: [78, 85], art: 'sentinel', size: 'l',
    lore: 'Stone guards of the buried throne room. Their orders were never rescinded.',
    init(g, f) { g.apply(null, f, 'stoneskin', 1); },
    moves: {
      halberd: { name: 'Halberd', atk: 17 },
      brace: { name: 'Brace', blk: 14, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 1); } },
      sweep: { name: 'Sweep', atk: 11, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'brittle', 2); } },
    },
    next: cycle('brace', 'halberd', 'sweep', 'halberd') },
  { id: 'ember_imp', name: 'Ember Imp', hp: [28, 33], art: 'imp', size: 's',
    lore: 'Sparks from the Heart\'s forge that grew legs and opinions.',
    moves: {
      bolt: { name: 'Firebolt', atk: 9 },
      kindle: { name: 'Kindle', tags: ['buff'], fx(g) { for (const f of g.foes) if (f.id === 'ember_imp') g.apply(null, f, 'might', 1); } },
      ash: { name: 'Ash Spit', atk: 4, tags: ['debuff'], fx(g) { g.addCard('ash', 'disc'); } },
    },
    next: rand([['bolt', 3], ['kindle', 1], ['ash', 1]]) },
  { id: 'gilded_husk', name: 'Gilded Husk', hp: [85, 93], art: 'husk', size: 'l',
    lore: 'A courtier who filled himself with gold to stay valuable. It worked.',
    moves: {
      greed: { name: 'Greed', atk: 16 },
      steal: { name: 'Pickpocket', atk: 10, tags: ['debuff'], fx(g, f) { const n = Math.min(g.run.gold, 15); g.run.gold -= n; f.mem.stolen = (f.mem.stolen || 0) + n; if (n) g.fx('text', { uid: 'p', msg: `-${n} gold`, col: 'gold' }); } },
      hoard: { name: 'Hoard', blk: 18 },
    },
    hooks: { selfDied(g, d, l) { const n = l.owner.mem.stolen || 0; if (n) { g.run.gold += n; g.fx('text', { uid: 'p', msg: `+${n} gold`, col: 'gold' }); } } },
    next: cycle('steal', 'greed', 'hoard', 'steal') },
  { id: 'root_wyrm', name: 'Root Wyrm', hp: [98, 105], art: 'wyrm', size: 'l',
    lore: 'The roots of the old world-tree, still searching for the sun.',
    moves: {
      burrow: { name: 'Burrow', blk: 12, tags: ['buff'], fx(g, f) { g.apply(null, f, 'veil', 1); } },
      erupt: { name: 'Erupt', atk: 24 },
      constrict: { name: 'Constrict', atk: 9, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 2); } },
    },
    next: cycle('constrict', 'burrow', 'erupt') },
  { id: 'mole_priest', name: 'Mole Priest', hp: [58, 63], art: 'molepriest', size: 'm',
    lore: 'They worship the Heart. They have never seen the sun and they do not miss it.',
    moves: {
      earth: { name: 'Hymn of Earth', tags: ['buff'], fx(g) { for (const f of g.foes) g.block(f, 10); } },
      rock: { name: 'Hurl Rock', atk: 15 },
      blind: { name: 'Blinding Dust', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'dread', 2); } },
    },
    next: rand([['earth', 1], ['rock', 3], ['blind', 1]]) },
  { id: 'shadow_courtier', name: 'Shadow Courtier', hp: [55, 60], art: 'courtier', size: 'm',
    lore: 'The shadow of a courtier. The courtier left long ago.',
    moves: {
      curtsy: { name: 'Curtsy', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 2); g.apply(null, g.p, 'feeble', 1); } },
      stab: { name: 'Stab', atk: 9, hits: 2 },
      vanish: { name: 'Vanish', tags: ['buff'], fx(g, f) { g.apply(null, f, 'veil', 1); } },
    },
    next: opener(['curtsy'], rand([['stab', 3], ['vanish', 1], ['curtsy', 1]])) },

  // ---------- elites ----------
  { id: 'faceless_herald', name: 'The Faceless Herald', tier: 'elite', hp: [178, 185], art: 'herald', size: 'l',
    lore: 'It announces the King. It has been announcing him for three hundred years.',
    init(g, f) { g.apply(null, g.p, 'herald', 1); },
    hooks: { selfDied(g) { delete g.p.st.herald; } },
    moves: {
      decree: { name: 'Decree', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'dread', 1); g.apply(null, g.p, 'drain', 1); } },
      trumpet: { name: 'Trumpet', atk: 12, hits: 2 },
      edict: { name: 'Edict', atk: 32 },
    },
    next: cycle('decree', 'trumpet', 'edict', 'trumpet') },
  { id: 'ossuary_knight', name: 'Ossuary Knight', tier: 'elite', hp: [180, 187], art: 'ossuary', size: 'l',
    lore: 'Assembled from the bones of the King\'s guard. All of them.',
    init(g, f) { g.apply(null, f, 'reassemble', 1); },
    onDying(g, f) { if (f.st.reassemble) { delete f.st.reassemble; f.hp = Math.ceil(f.maxHp / 2); f.block = 0; f.st = {}; g.fx('text', { uid: f.uid, msg: 'Reassembles!', col: 'grey' }); g.apply(null, f, 'might', 3); } },
    moves: {
      cleave: { name: 'Cleave', atk: 22 },
      bonewall: { name: 'Bone Wall', blk: 20, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 1); } },
      rattle: { name: 'Death Rattle', atk: 7, hits: 3 },
    },
    next: cycle('cleave', 'bonewall', 'rattle') },
  { id: 'gloamhound_alpha', name: 'Gloamhound Alpha', tier: 'elite', hp: [110, 115], art: 'alpha', size: 'l',
    lore: 'The dusk has dogs. This is the one the others obey.',
    init(g, f) { if (!f.mem.spawned) { f.mem.spawned = true; g.spawn('gloamhound', {}); g.spawn('gloamhound', { at: 0 }); } },
    moves: {
      pack: { name: 'Pack Howl', tags: ['buff'], fx(g) { for (const f of g.foes) g.apply(null, f, 'might', 2); } },
      savage: { name: 'Savage', atk: 7, hits: 3 },
      maul: { name: 'Maul', atk: 18, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 1); } },
    },
    next: opener(['pack'], cycle('savage', 'maul', 'pack')) },
  { id: 'gloamhound', name: 'Gloamhound', hp: [38, 43], art: 'gloamhound', size: 'm',
    moves: { bite: { name: 'Bite', atk: 9 }, snap: { name: 'Snap', atk: 4, hits: 2 } },
    next: rand([['bite', 1], ['snap', 1]]) },

  // ---------- bosses ----------
  { id: 'pale_shadow', name: "The Pale King's Shadow", tier: 'boss', hp: 325, art: 'paleshadow', size: 'xl',
    lore: 'When the King died, his shadow kept the throne warm. It has grown used to sitting there.',
    moves: {
      usurp: { name: 'Usurp', tags: ['debuff', 'buff'], fx(g, f) { const m = g.p.st.might || 0; if (m > 0) { delete g.p.st.might; g.apply(null, f, 'might', m); } g.apply(null, g.p, 'feeble', 2); g.fx('text', { uid: f.uid, msg: 'Usurp!', col: 'red' }); } },
      regal: { name: 'Regal Strike', atk: 20 },
      court: { name: 'Summon Court', tags: ['summon'], fx(g) { const n = g.foes.filter((x) => x.id === 'shadow_courtier').length; for (let i = n; i < 2; i++) g.spawn('shadow_courtier', { minion: true, at: 0 }); } },
      eclipse: { name: 'Eclipse', blk: 24, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); } },
      decimate: { name: 'Decimate', atk: 7, hits: 4 },
    },
    next: cycle('court', 'regal', 'usurp', 'decimate', 'eclipse', 'regal') },
  { id: 'ashen_colossus', name: 'The Ashen Colossus', tier: 'boss', hp: 340, art: 'colossus', size: 'xl',
    lore: 'The Heart\'s forge-keeper. It is still burning from the inside after three centuries.',
    init(g, f) { g.apply(null, f, 'cinder_hide', 1); },
    moves: {
      stoke: { name: 'Stoke', tags: ['buff'], blk: 15, fx(g, f) { g.apply(null, f, 'ritual', 2); } },
      fist: { name: 'Molten Fist', atk: 23 },
      storm: { name: 'Ash Storm', atk: 4, hits: 5, tags: ['debuff'], fx(g) { g.addCard('ash', 'draw'); g.addCard('ash', 'draw'); } },
      vent: { name: 'Vent', tags: ['debuff'], fx(g, f) { g.apply(null, g.p, 'brittle', 2); g.apply(null, g.p, 'feeble', 2); delete f.st.cinder_hide; f.mem.vented = 1; } },
      reheat: { name: 'Reheat', blk: 10, tags: ['buff'], fx(g, f) { g.apply(null, f, 'cinder_hide', 1); } },
    },
    next: cycle('stoke', 'fist', 'storm', 'vent', 'fist', 'reheat') },

  // ---------- finale ----------
  { id: 'gloam_heart', name: 'The Gloam Heart', tier: 'boss', hp: 440, art: 'heart', size: 'xl', final: true,
    lore: 'The Sun-King\'s heart, cut out and buried. It never stopped beating. Every beat is another hour of dusk.',
    init(g, f) { f.mem.phase = 1; g.apply(null, f, 'heartbeat', 1); },
    onDying(g, f) {
      if (f.mem.phase !== 1) return;
      f.mem.phase = 2; f.mem.i = -1;
      f.hp = f.maxHp = Math.round(f.maxHp * 0.77); f.block = 0;
      f.st = {}; g.apply(null, f, 'heartbeat', 2);
      f.name = 'The Sun-King\'s Grief';
      g.fx('phase', { uid: f.uid, msg: 'The Heart breaks open...' });
      f.move = 'mourn';
    },
    moves: {
      thrum: { name: 'Thrum', atk: 7, hits: 3 },
      eclipse: { name: 'Total Eclipse', blk: 25, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); } },
      gloom: { name: 'Endless Dusk', tags: ['debuff', 'curse'], fx(g) { g.apply(null, g.p, 'feeble', 2); g.apply(null, g.p, 'exposed', 2); g.addCard('heartbeat', 'draw'); } },
      gather: { name: 'Gathering Dark', blk: 10, tags: ['buff'] },
      quake: { name: 'Heartquake', atk: 34 },
      mourn: { name: 'Mourn', tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); g.block(f, 20); } },
      sunfire: { name: 'Last Sunfire', atk: 13, hits: 2 },
      grief: { name: 'Grief', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'drain', 1); g.apply(null, g.p, 'dread', 1); g.addCard('regret', 'disc'); } },
      judgement: { name: 'Judgement of Dusk', atk: (g, f) => 20 + 2 * g.s.turn },
    },
    next: (g, f, r) => (f.mem.phase === 2 ? cycle('sunfire', 'grief', 'judgement', 'mourn')(g, f, r) : cycle('thrum', 'gloom', 'eclipse', 'gather', 'quake')(g, f, r)) },
]);
