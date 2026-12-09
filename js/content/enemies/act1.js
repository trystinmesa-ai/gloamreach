// Act I — The Mirewood.
import { R } from '../../engine/registry.js';
import { cycle, rand, opener } from './ai.js';

const all = (g, fn) => { for (const f of g.foes) fn(f); };

R.add('foe', [
  // ---------- normals ----------
  { id: 'mossling', name: 'Mossling', hp: [11, 14], art: 'mossling', size: 's',
    lore: 'Moss that learned to walk. It wants your warmth.',
    moves: {
      nibble: { name: 'Nibble', atk: 5 },
      puff: { name: 'Spore Puff', atk: 2, tags: ['debuff'], fx(g) { g.addCard('spore', 'disc'); } },
    },
    next: rand([['nibble', 2], ['puff', 1]]) },
  { id: 'gloom_moth', name: 'Gloom Moth', hp: [14, 17], art: 'moth', size: 's',
    lore: 'Drawn to lanterns. Drawn to eyes, too.',
    moves: {
      flutter: { name: 'Flutter', atk: 3, hits: 2 },
      dust: { name: 'Gloom Dust', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 1); } },
    },
    next: rand([['flutter', 3], ['dust', 1]]) },
  { id: 'thornhound', name: 'Thornhound', hp: [28, 32], art: 'thornhound', size: 'm',
    lore: 'Its fur is briar. Its bark is worse.',
    init(g, f) { g.apply(null, f, 'spikes', 2); },
    moves: {
      bite: { name: 'Bite', atk: 5, hits: 2 },
      howl: { name: 'Howl', tags: ['buff'], fx(g) { all(g, (x) => { if (x.id === 'thornhound') g.apply(null, x, 'might', 2); }); } },
      lunge: { name: 'Lunge', atk: 9 },
    },
    next: opener(['howl'], rand([['bite', 2], ['lunge', 2], ['howl', 1]])) },
  { id: 'bog_wretch', name: 'Bog Wretch', hp: [32, 36], art: 'wretch', size: 'm',
    lore: 'Pilgrims who stopped to rest in the mire. They are still resting.',
    moves: {
      claw: { name: 'Claw', atk: 9 },
      drown: { name: 'Drag Under', atk: 5, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'brittle', 2); } },
    },
    next: rand([['claw', 3], ['drown', 2]]) },
  { id: 'lanternjaw', name: 'Lanternjaw', hp: [42, 46], art: 'lanternjaw', size: 'l',
    lore: 'A toad the size of a cart with a lure that looks exactly like home.',
    moves: {
      lure: { name: 'Lure', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 2); } },
      tongue: { name: 'Tongue Lash', atk: 12 },
      gulp: { name: 'Gulp', atk: 6, blk: 8 },
    },
    next: opener(['lure'], cycle('tongue', 'gulp', 'tongue', 'lure')) },
  { id: 'rotcap', name: 'Rotcap Shambler', hp: [46, 50], art: 'rotcap', size: 'l',
    lore: 'The mushroom grows the body now.',
    moves: {
      grow: { name: 'Fruiting', tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); g.block(f, 6); }, blk: 0 },
      cloud: { name: 'Spore Cloud', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 1); g.addCard('spore', 'disc'); g.addCard('spore', 'disc'); } },
      slam: { name: 'Slam', atk: 13 },
    },
    next: cycle('grow', 'cloud', 'slam') },
  { id: 'hollow_pilgrim', name: 'Hollow Pilgrim', hp: [46, 52], art: 'pilgrim', size: 'm',
    lore: 'Still walking to a shrine that sank a century ago.',
    moves: {
      pray: { name: 'Hollow Prayer', tags: ['buff'], fx(g, f) { g.apply(null, f, 'ritual', 2); } },
      swing: { name: 'Censer Swing', atk: 6 },
    },
    next: opener(['pray'], cycle('swing')) },

  // ---------- elites ----------
  { id: 'antlered_thing', name: 'The Antlered Thing', tier: 'elite', hp: [84, 88], art: 'antlered', size: 'l',
    lore: 'It wears a stag skull. Nobody has seen what is under it.',
    moves: {
      bellow: { name: 'Bellow', tags: ['buff'], fx(g, f) { g.apply(null, f, 'enrage', 2); } },
      gore: { name: 'Gore', atk: 15 },
      rake: { name: 'Rake', atk: 6, hits: 2, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 1); } },
    },
    next: opener(['bellow'], rand([['gore', 3], ['rake', 2]])) },
  { id: 'mire_knight', name: 'Mire Knight', tier: 'elite', hp: [74, 78], art: 'mireknight', size: 'l',
    lore: 'Sworn to guard the Sun-King\'s road. The road is underwater now. He is still guarding it.',
    init(g, f) { g.apply(null, f, 'stoneskin', 1); },
    moves: {
      wall: { name: 'Shield Wall', blk: 14 },
      sunder: { name: 'Sunder', atk: 11, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'brittle', 2); } },
      brace: { name: 'Brace for Charge', blk: 8, tags: ['buff'] },
      charge: { name: 'Drowned Charge', atk: 24 },
    },
    next: cycle('wall', 'sunder', 'brace', 'charge') },
  { id: 'willow_wight', name: 'Willow Wight', tier: 'elite', hp: [62, 66], art: 'willow', size: 'l',
    lore: 'It weeps so you will come closer.',
    init(g, f) { if (!f.mem.spawned) { f.mem.spawned = true; g.spawn('whipling', { minion: true }); g.spawn('whipling', { minion: true, at: 0 }); } },
    moves: {
      weep: { name: 'Weep', tags: ['debuff'], fx(g) { g.addCard('tears', 'draw'); g.addCard('tears', 'draw'); g.apply(null, g.p, 'dread', 1); } },
      lash: { name: 'Willow Lash', atk: 7, hits: 2 },
      mend: { name: 'Sap Mend', tags: ['buff'], fx(g) { for (const x of g.foes) { g.heal(x, 10); g.block(x, 5); } } },
      sprout: { name: 'Sprout', tags: ['summon'], fx(g) { const n = g.foes.filter((x) => x.id === 'whipling').length; if (n < 2) g.spawn('whipling', { minion: true, at: 0 }); } },
    },
    next: (g, f, r) => (g.foes.filter((x) => x.id === 'whipling').length < 1 && f.move !== 'sprout' ? 'sprout' : rand([['weep', 1], ['lash', 3], ['mend', 1]])(g, f, r)) },
  { id: 'whipling', name: 'Whipling', hp: [14, 16], art: 'whipling', size: 's',
    moves: { whip: { name: 'Whip', atk: 5 }, coil: { name: 'Coil', blk: 6 } },
    next: rand([['whip', 3], ['coil', 1]]) },

  // ---------- bosses ----------
  { id: 'sporemother', name: 'The Sporemother', tier: 'boss', hp: 196, art: 'sporemother', size: 'xl',
    lore: 'Every mushroom in the Mirewood is one of her children. She would like you to be one too.',
    moves: {
      brood: { name: 'Brood', tags: ['summon'], fx(g) { const n = g.foes.filter((x) => x.id === 'sporeling').length; for (let i = n; i < 2; i++) g.spawn('sporeling', { minion: true, at: 0 }); } },
      choke: { name: 'Choking Veil', atk: 10, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'feeble', 2); } },
      rain: { name: 'Spore Rain', atk: 4, hits: 4, tags: ['debuff'], fx(g) { g.addCard('spore', 'draw'); g.addCard('spore', 'draw'); } },
      bloom: { name: 'Bloom', blk: 14, tags: ['buff'], fx(g) { for (const x of g.foes) g.apply(null, x, 'might', 2); } },
    },
    next: cycle('brood', 'choke', 'rain', 'bloom') },
  { id: 'sporeling', name: 'Sporeling', hp: [12, 14], art: 'sporeling', size: 's',
    moves: { bump: { name: 'Bump', atk: 4 }, swell: { name: 'Swell', tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); } } },
    hooks: { selfDied(g) { g.addCard('spore', 'disc'); } },
    next: rand([['bump', 3], ['swell', 1]]) },
  { id: 'hollow_stag', name: 'The Hollow Stag', tier: 'boss', hp: 214, art: 'stag', size: 'xl',
    lore: 'The Sun-King\'s hunting hart, hollowed out by three hundred years of dusk. Its antlers hold the last light it ever saw.',
    init(g, f) { f.mem.phase = 1; },
    hooks: {
      hpLost(g, d, l) {
        const f = l.owner;
        if (d.tgt !== f || f.mem.phase !== 1 || f.hp > f.maxHp / 2 || f.dead) return;
        f.mem.phase = 2; f.mem.i = 0;
        g.fx('text', { uid: f.uid, msg: 'Antlers shatter!', col: 'gold' });
        f.block = 0; f.move = 'frenzy_rake';
        g.apply(null, f, 'might', 2);
      },
    },
    moves: {
      crown: { name: 'Crown of Light', blk: 18, tags: ['buff'], fx(g, f) { g.apply(null, f, 'might', 2); } },
      trample: { name: 'Trample', atk: 20 },
      gore: { name: 'Twin Gore', atk: 9, hits: 2 },
      bellow: { name: 'Hollow Bellow', tags: ['debuff'], fx(g) { g.apply(null, g.p, 'exposed', 2); g.apply(null, g.p, 'feeble', 2); } },
      frenzy_rake: { name: 'Frenzied Rake', atk: 5, hits: 4 },
      frenzy_leap: { name: 'Leap', atk: 16, tags: ['debuff'], fx(g) { g.apply(null, g.p, 'dread', 1); } },
    },
    next: (g, f, r) => (f.mem.phase === 2 ? cycle('frenzy_rake', 'frenzy_leap', 'frenzy_rake', 'bellow')(g, f, r) : cycle('crown', 'trample', 'gore', 'bellow', 'trample')(g, f, r)) },
]);
