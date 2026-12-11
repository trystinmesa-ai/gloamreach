// Sable, the Gravecaller — Thralls (summon, soak, sacrifice), blood costs.
import { R } from '../../engine/registry.js';

export const THRALLS = {
  skel: { name: 'Skeleton', atk: 3, hp: 6, text: 'A rattling servant.' },
  ghoul: { name: 'Ghoul', atk: 3, hp: 7, text: 'Gains +1 attack each time it attacks.' },
  wisp: { name: 'Wisp', atk: 1, hp: 3, text: 'When it dies, deals 6 damage to ALL enemies.' },
  rat: { name: 'Grave Rat', atk: 1, hp: 2, text: 'Small, many, hungry.' },
  colossus: { name: 'Bone Colossus', atk: 0, hp: 0, text: 'Made from the fallen.' },
};

const M = (g) => g.p.mech;
export const thralls = (g) => (g.p.mech.thralls || []);
export const maxThralls = (g) => g.mod('maxThralls', 4);

export function summon(g, k, opt = {}) {
  const m = M(g);
  const base = THRALLS[k];
  if (thralls(g).length >= maxThralls(g)) {
    for (const t of m.thralls) t.atk += 1;
    g.fx('text', { uid: 'p', msg: 'Thralls bolstered', col: 'blue' });
    g.emit('bolstered', {});
    return null;
  }
  const atk = g.mod('thrallAtk', opt.atk ?? base.atk, { k });
  const hp = g.mod('thrallHp', opt.hp ?? base.hp, { k });
  const t = { k, atk, hp, max: hp, id: m.n = (m.n || 0) + 1 };
  m.thralls.push(t);
  g.fx('summon', { k, id: t.id, t: { ...t } });
  g.emit('summoned', { thrall: t });
  return t;
}

function kill(g, t, sac) {
  const m = M(g);
  const i = m.thralls.indexOf(t);
  if (i < 0) return;
  m.thralls.splice(i, 1);
  m.graves.push(t.k === 'colossus' ? 'skel' : t.k);
  g.fx('thrallDie', { id: t.id, k: t.k });
  if (t.k === 'wisp') { const n = g.mod('wispDmg', 6); for (const f of g.foes.slice()) g.hit(g.p, f, n, {}); }
  g.emit('thrallDied', { thrall: t, sac });
  if (sac) g.emit('sacrificed', { thrall: t });
}

/** Sacrifice the front thrall. Returns it or null. */
export function sacrifice(g) {
  const t = thralls(g)[0];
  if (!t) return null;
  kill(g, t, true);
  return t;
}

export function thrallsAttack(g, list = thralls(g).slice()) {
  for (const t of list) {
    if (g.isOver() || !thralls(g).includes(t)) continue;
    const f = g.focusFoe();
    if (!f) return;
    g.fx('thrallAtk', { id: t.id, tgt: f.uid });
    g.attack({ kind: 'thrall', name: t.k }, f, t.atk + g.mod('thrallBonus', 0, { thrall: t }), {});
    if (t.k === 'ghoul') t.atk += 1;
    g.emit('thrallAttacked', { thrall: t, tgt: f });
  }
}

R.add('char', [{
  id: 'gravecaller', name: 'Sable', title: 'the Gravecaller', hp: 64, gold: 99,
  color: '#7fb3d9', dark: '#22324a',
  blurb: 'Raise Thralls that attack the marked enemy each turn and soak hits for you. Pay with blood, and Sacrifice them for power.',
  lore: 'Sable dug graves in Lowmarrow until the day the dead asked her for a favour. She found that they would answer anyone who paid in blood, and that she had plenty. Her spade is older than the town. So, she suspects, is she.',
  starter: ['grave_strike', 'grave_strike', 'grave_strike', 'grave_strike', 'bone_ward', 'bone_ward', 'bone_ward', 'bone_ward', 'raise_dead', 'offering'],
  relic: 'grave_lantern',
  unlock: { text: 'Defeat an Act I boss.', key: 'act1boss' },
  passive: { name: 'Thralls', text: 'Up to 4 [Thrall]s. At end of turn they attack the marked enemy. Enemy attacks always hit your Thralls first, one after another. Only damage left over reaches your Block, then your HP.' },
  setup(g) { g.p.mech = { thralls: [], graves: [], n: 0 }; },
  // a blow runs down the line: the front Thrall takes what it can, the next takes what is left, and only then Sable's Block and HP (see Battle.hit)
  absorb(g, dmg) {
    let spill = false;
    for (let guard = 0; dmg > 0 && guard < 20; guard++) {
      const t = thralls(g)[0];
      if (!t || g.isOver()) break;
      const take = Math.min(t.hp, dmg);
      t.hp -= take; dmg -= take;
      g.fx('thrallHit', { id: t.id, n: take, hp: t.hp, spill });
      spill = true;
      if (t.hp <= 0) kill(g, t, false);
    }
    return g.isOver() ? 0 : dmg;
  },
  hooks: {
    turnEnd(g, d) { if (d.who === g.p) thrallsAttack(g); },
  },
}]);

R.add('status', [
  { id: 'p_bond', name: 'Necrotic Bond', kind: 'buff', icon: 'skull', power: true, desc: (n) => `When a Thrall dies, gain ${3 * n} Block and deal ${3 * n} damage to a random enemy.`,
    hooks: { thrallDied(g, d, l) { g.block(l.owner, 3 * l.n); const f = g.randomFoe(); if (f) g.hit(l.owner, f, 3 * l.n); } } },
  { id: 'p_legion', name: 'Hollow Legion', kind: 'buff', icon: 'skull', power: true, desc: (n) => `Start of turn: summon ${n} Skeleton(s).`,
    hooks: { turnStart(g, d, l) { if (d.who === l.owner) for (let i = 0; i < l.n; i++) summon(g, 'skel'); } } },
  { id: 'p_ossuary', name: 'Ossuary Pact', kind: 'buff', icon: 'draw', power: true, desc: (n) => `Whenever you Sacrifice a Thrall, draw ${n}.`,
    hooks: { sacrificed(g, d, l) { g.draw(l.n); } } },
  { id: 'p_redtithe', name: 'The Red Tithe', kind: 'buff', icon: 'bleed', power: true, desc: (n) => `Whenever you lose HP on your turn, Thralls gain +${n} attack.`,
    hooks: { hpLost(g, d, l) { if (d.tgt === l.owner && g.s.phase === 'player') for (const t of thralls(g)) t.atk += l.n; } } },
  { id: 'p_hymn', name: 'Deathless Hymn', kind: 'buff', icon: 'skull', power: true, desc: () => 'The first Thrall to die each turn rises again at full HP.',
    hooks: {
      turnStart(g, d, l) { if (d.who === l.owner) g.s.flags.hymn = false; },
      thrallDied(g, d) { if (g.s.flags.hymn || d.sac) return; g.s.flags.hymn = true; const t = d.thrall; M(g).graves.pop(); const nt = { ...t, hp: t.max, id: M(g).n = (M(g).n || 0) + 1 }; M(g).thralls.push(nt); g.fx('summon', { k: nt.k, id: nt.id, t: { ...nt } }); } } },
]);

const C = (o) => ({ char: 'gravecaller', ...o });
const hasThrall = (g) => thralls(g).length > 0;

R.add('card', [
  // ----- starters -----
  C({ id: 'grave_strike', name: 'Spade Strike', type: 'attack', rarity: 'starter', cost: 1, target: 'enemy', art: 'spade',
    v: { dmg: 6 }, up: { dmg: 9 }, text: 'Deal {dmg} damage.', play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); } }),
  C({ id: 'bone_ward', name: 'Bone Ward', type: 'skill', rarity: 'starter', cost: 1, target: 'none', art: 'bone_shield',
    v: { blk: 5 }, up: { blk: 8 }, text: 'Gain {blk} Block.', play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); } }),
  C({ id: 'raise_dead', name: 'Raise Dead', type: 'skill', rarity: 'starter', cost: 1, target: 'none', art: 'raise',
    text: '[Summon] a Skeleton (3/6).', upText: '[Summon] a Skeleton with +2 attack and +2 HP.',
    play(g, c) { summon(g, 'skel', c.up ? { atk: 5, hp: 8 } : {}); } }),
  C({ id: 'offering', name: 'Offering', type: 'skill', rarity: 'starter', cost: 0, target: 'none', art: 'offering',
    v: { d: 1 }, up: { d: 2 }, text: '[Sacrifice] a Thrall. Gain 1 energy and draw {d}.', canPlay: hasThrall,
    play(g, c, t, V) { if (sacrifice(g)) { g.gainEnergy(1); g.draw(V.d); } } }),
  // ----- common -----
  C({ id: 'blood_rite', name: 'Blood Rite', type: 'skill', rarity: 'common', cost: 0, hpCost: 3, target: 'none', art: 'blood_rite',
    text: 'Lose 3 HP. [Summon] a Skeleton.', upText: 'Lose 3 HP. [Summon] a Skeleton. Draw 1.',
    play(g, c) { summon(g, 'skel'); if (c.up) g.draw(1); } }),
  C({ id: 'call_ghoul', name: 'Call the Ghoul', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'ghoul',
    text: '[Summon] a Ghoul (3/7). It gains +1 attack each time it attacks.', upText: '[Summon] a Ghoul with +2 attack (5/7).',
    play(g, c) { summon(g, 'ghoul', c.up ? { atk: 5 } : {}); } }),
  C({ id: 'wisplight', name: 'Wisplight', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'none', art: 'wisp',
    text: '[Summon] a Wisp (1/3). When it dies it deals 6 damage to ALL enemies.', play(g) { summon(g, 'wisp'); } }),
  C({ id: 'bone_choir', name: 'Bone Choir', type: 'attack', rarity: 'common', cost: 1, target: 'enemy', art: 'choir',
    v: { dmg: 4, per: 3 }, up: { dmg: 6, per: 4 }, text: 'Deal {dmg} damage, +{per} per Thrall.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg + V.per * thralls(g).length, { card: c }); } }),
  C({ id: 'command', name: 'Command', type: 'skill', rarity: 'common', cost: 1, upCost: 0, target: 'enemy', art: 'command',
    text: 'Mark the target. All Thralls attack it now.', canPlay: hasThrall,
    play(g, c, t) { g.s.focus = t.uid; thrallsAttack(g); } }),
  C({ id: 'corpse_wall', name: 'Corpse Wall', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'corpse_wall',
    v: { blk: 7, hp: 2 }, up: { blk: 9, hp: 4 }, text: 'Gain {blk} Block. Thralls gain {hp} HP.',
    play(g, c, t, V) { g.block(g.p, V.blk, { card: c }); for (const th of thralls(g)) { th.hp += V.hp; th.max += V.hp; } } }),
  C({ id: 'grave_tithe', name: 'Grave Tithe', type: 'skill', rarity: 'common', cost: 1, target: 'none', art: 'tithe',
    v: { a: 1 }, up: { a: 2 }, text: 'Thralls gain +{a} attack. Draw 1.',
    play(g, c, t, V) { for (const th of thralls(g)) th.atk += V.a; g.draw(1); } }),
  C({ id: 'rattle', name: 'Rattle', type: 'attack', rarity: 'common', cost: 0, target: 'enemy', art: 'rattle',
    v: { dmg: 3 }, up: { dmg: 5 }, text: 'Deal {dmg} damage. If you have no Thralls, [Summon] a Grave Rat.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); if (!hasThrall(g)) summon(g, 'rat'); } }),
  C({ id: 'shovel_swing', name: 'Shovel Swing', type: 'attack', rarity: 'common', cost: 2, target: 'enemy', art: 'spade_big',
    v: { dmg: 13 }, up: { dmg: 17 }, text: 'Deal {dmg} damage. [Summon] a Grave Rat.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); summon(g, 'rat'); } }),
  // ----- uncommon -----
  C({ id: 'marrow_feast', name: 'Marrow Feast', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', exhaust: true, art: 'feast',
    v: { h: 3 }, up: { h: 6 }, text: '[Sacrifice] a Thrall. Heal its attack + {h} HP.', canPlay: hasThrall,
    play(g, c, t, V) { const th = sacrifice(g); if (th) g.heal(g.p, th.atk + V.h); } }),
  C({ id: 'exhume', name: 'Exhume', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', art: 'exhume',
    v: { n: 2 }, up: { n: 3 }, text: '[Summon] the last {n} Thralls that died this combat.',
    canPlay: (g) => M(g).graves.length > 0,
    play(g, c, t, V) { for (let i = 0; i < V.n; i++) { const k = M(g).graves.pop(); if (!k) break; summon(g, k); } } }),
  C({ id: 'necrotic_bond', name: 'Necrotic Bond', type: 'power', rarity: 'uncommon', cost: 1, target: 'none', art: 'bond',
    text: 'Whenever a Thrall dies, gain 3 Block and deal 3 damage to a random enemy.', upText: 'Innate.\nWhenever a Thrall dies, gain 3 Block and deal 3 damage to a random enemy.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_bond', 1); } }),
  C({ id: 'feed_hungry', name: 'Feed the Hungry', type: 'skill', rarity: 'uncommon', cost: 1, hpCost: 4, target: 'none', art: 'feed',
    v: { a: 4 }, up: { a: 6 }, text: 'Lose 4 HP. Your front Thrall gains +{a} attack and +{a} HP.', canPlay: hasThrall,
    play(g, c, t, V) { const th = thralls(g)[0]; if (th) { th.atk += V.a; th.hp += V.a; th.max += V.a; } } }),
  C({ id: 'plague_rats', name: 'Plague Rats', type: 'skill', rarity: 'uncommon', cost: 1, target: 'none', art: 'rats',
    v: { n: 2 }, up: { n: 3 }, text: '[Summon] {n} Grave Rats. Apply 1 [Bleed] to ALL enemies.',
    play(g, c, t, V) { for (let i = 0; i < V.n; i++) summon(g, 'rat'); for (const f of g.foes) g.apply(g.p, f, 'bleed', 1); } }),
  C({ id: 'pact_of_ash', name: 'Pact of Ash', type: 'skill', rarity: 'uncommon', cost: 0, target: 'none', art: 'ash',
    v: { l: 6 }, up: { l: 4 }, text: 'Lose {l} HP. Gain 2 energy.',
    play(g, c, t, V) { g.loseHp(g.p, V.l, { self: true, kind: 'blood' }); g.gainEnergy(2); } }),
  C({ id: 'soul_harvest', name: 'Soul Harvest', type: 'attack', rarity: 'uncommon', cost: 2, target: 'enemy', art: 'soul',
    v: { dmg: 13 }, up: { dmg: 17 }, text: 'Deal {dmg} damage. If this kills, [Summon] a Wisp and heal 4.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg, { card: c }); if (t.dead && !g.isOver()) { summon(g, 'wisp'); g.heal(g.p, 4); } } }),
  C({ id: 'ossuary_pact', name: 'Ossuary Pact', type: 'power', rarity: 'uncommon', cost: 1, upCost: 0, target: 'none', art: 'ossuary',
    text: 'Whenever you [Sacrifice] a Thrall, draw 1 card.', play(g) { g.apply(g.p, g.p, 'p_ossuary', 1); } }),
  C({ id: 'conscription', name: 'Grim Conscription', type: 'skill', rarity: 'uncommon', cost: 2, upCost: 1, target: 'none', art: 'conscript',
    text: '[Summon] a Skeleton for each enemy.', play(g) { for (let i = 0; i < g.foes.length; i++) summon(g, 'skel'); } }),
  C({ id: 'blood_tithe', name: 'Blood Debt', type: 'attack', rarity: 'uncommon', cost: 1, target: 'enemy', art: 'blood_blade',
    v: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage, plus the HP you have lost this turn.',
    play(g, c, t, V) { g.attack(g.p, t, V.dmg + g.s.cnt.hpLostTurn, { card: c }); } }),
  // ----- rare -----
  C({ id: 'hollow_legion', name: 'Hollow Legion', type: 'power', rarity: 'rare', cost: 3, upCost: 2, target: 'none', art: 'legion',
    text: 'At the start of your turn, [Summon] a Skeleton.', play(g) { g.apply(g.p, g.p, 'p_legion', 1); } }),
  C({ id: 'bone_colossus', name: 'Bone Colossus', type: 'skill', rarity: 'rare', cost: 2, upCost: 1, target: 'none', exhaust: true, art: 'colossus',
    text: '[Sacrifice] ALL Thralls. [Summon] a Colossus with their combined attack and HP.', canPlay: (g) => thralls(g).length >= 2,
    play(g) { let a = 0, h = 0; while (thralls(g).length) { const th = sacrifice(g); a += th.atk; h += th.max; } summon(g, 'colossus', { atk: a, hp: h }); } }),
  C({ id: 'deathless_hymn', name: 'Deathless Hymn', type: 'power', rarity: 'rare', cost: 2, upCost: 1, target: 'none', art: 'hymn_dark',
    text: 'The first Thrall to die each turn (not by Sacrifice) rises again at full HP.', play(g) { if (!g.has(g.p, 'p_hymn')) g.apply(g.p, g.p, 'p_hymn', 1); } }),
  C({ id: 'requiem', name: 'Requiem', type: 'attack', rarity: 'rare', cost: 1, target: 'none', art: 'requiem',
    v: { per: 9 }, up: { per: 12 }, text: '[Sacrifice] ALL Thralls. For each, deal {per} damage to a random enemy.', canPlay: hasThrall,
    play(g, c, t, V) { while (thralls(g).length && !g.isOver()) { sacrifice(g); const f = g.randomFoe(); if (f) g.attack(g.p, f, V.per, { card: c }); } } }),
  C({ id: 'red_tithe', name: 'The Red Tithe', type: 'power', rarity: 'rare', cost: 1, target: 'none', art: 'red_tithe',
    text: 'Whenever you lose HP on your turn, Thralls gain +1 attack.', upText: 'Innate.\nWhenever you lose HP on your turn, Thralls gain +1 attack.', innateUp: true,
    play(g) { g.apply(g.p, g.p, 'p_redtithe', 1); } }),
]);

R.add('relic', [
  { id: 'grave_lantern', name: 'Grave Lantern', rarity: 'starter', char: 'gravecaller', art: 'lantern_blue',
    text: 'Start each combat with a Skeleton.', hooks: { combatStart(g) { summon(g, 'skel'); } } },
  { id: 'bone_flute', name: 'Bone Flute', rarity: 'uncommon', char: 'gravecaller', art: 'flute',
    text: 'Thralls are summoned with +1 attack.', mods: { thrallAtk: (g, v) => v + 1 } },
  { id: 'grave_dirt', name: 'Grave Dirt', rarity: 'common', char: 'gravecaller', art: 'dirt',
    text: 'Whenever a Thrall dies, gain 3 Block.', hooks: { thrallDied(g) { g.block(g.p, 3); } } },
  { id: 'cracked_urn', name: 'Cracked Urn', rarity: 'rare', char: 'gravecaller', art: 'urn',
    text: 'You can have up to 6 Thralls.', mods: { maxThralls: (g, v) => v + 2 } },
  { id: 'wisp_jar', name: 'Wisp Jar', rarity: 'uncommon', char: 'gravecaller', art: 'jar_blue',
    text: 'Wisps deal 10 damage when they die instead of 6.', mods: { wispDmg: (g, v) => v + 4 } },
]);
