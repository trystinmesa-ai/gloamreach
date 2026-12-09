// Heroes, 56x64, facing right (toward the enemies). Feet on row 62. 8-frame idle cycle.
import { BR, SW, FL, blink, hrand, shadow, eye, eyes, halo, fur, teeth, drape, plate, skull, tendril, spots, cracks, flame, motes, jointLimb } from './kit.js';

export const HERO_SIZE = [56, 64];

export const HEROES2 = {
  // Mother Bramble — a hunched hedge-witch overgrown with thorns, antler crown, a glowing witch-jar
  hexwife(S, f) {
    const b = BR[f], sw = SW[f], r = hrand('hw2');
    shadow(S, 27, 62, 16);
    // gnarled staff with a hanging charm
    S.line(10, 10, 12, 62, 'bark', undefined, 2);
    S.circ(10, 9, 3, 'bark'); S.px(10, 9, 'glowG', FL[f]); halo(S, 10, 9, 5, 'glowG');
    S.line(8, 12, 7, 18 + sw, 'sand'); skull(S, 7, 20 + sw, 0.7, 'bone');
    // skirt and roots trailing on the ground
    drape(S, 27, 40, 22, 28, 61, 'cloth', r, sw * 0.4);
    for (let i = 0; i < 4; i++) S.line(16 + i * 7, 61, 14 + i * 7 + (i % 2 ? 3 : -2), 63, 'bark', 2);
    // mossy shawl with thorns pushing through, flowers
    S.oval(27, 36 + b * 0.5, 16, 12, 'moss');
    S.poly([11, 44, 43, 44, 39, 28 + b, 15, 28 + b], 'moss');
    fur(S, 12, 44, 42, 44, 4, 'moss', r, 0, 1);
    spots(S, 27, 36, 13, 8, 8, 'leaf', r, 4);
    for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, x = 27 + Math.cos(a) * 14, y = 36 + Math.sin(a) * 9 + b * 0.5; S.line(x, y, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 'bark', 3); S.px(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 'bone', 4); }
    S.px(18, 33, 'rose', 4); S.px(36, 30, 'glowY', 3); S.px(22, 41, 'fungus', 4);
    // hood and face: old, sharp nose, glowing green eyes
    S.oval(31, 21 + b, 9, 9, 'cloth');
    S.oval(34, 23 + b, 5.5, 6, 'pale');
    S.poly([38, 23 + b, 42, 26 + b, 38, 27 + b], 'pale'); // nose
    S.px(36, 29 + b, 'ink', 1); S.px(37, 29 + b, 'pale', 1);
    eyes(S, 34, 22 + b, 4, 'glowG', f, 1);
    S.line(33, 20 + b, 35, 20 + b, 'ash', 1); // brow
    fur(S, 27, 26 + b, 30, 31 + b, 4, 'ash', r, -1, 3); // stray grey hair
    // antler crown
    const ant = (x0, dir) => { S.line(x0, 14 + b, x0 + dir * 4, 4 + b, 'bark'); S.line(x0 + dir * 2, 9 + b, x0 + dir * 7, 7 + b, 'bark'); S.line(x0 + dir * 4, 4 + b, x0 + dir * 3, 1 + b, 'bark'); S.px(x0 + dir * 7, 6 + b, 'leaf', 4); };
    ant(27, -1); ant(34, 1);
    // arm holding out the witch jar
    S.limb(37, 34 + b, 46, 34 + b, 2.4, 1.8, 'cloth'); S.circ(46, 34 + b, 1.6, 'pale');
    S.rect(44, 28 + b, 8, 9, 'glowG', 2); S.rect(45, 29 + b, 6, 7, 'glowG', FL[f]); S.rect(45, 26 + b, 6, 2, 'bark');
    S.px(47, 31 + b, 'white', 3); S.px(49, 33 + b + (f % 4 < 2 ? 0 : 1), 'leaf', 4); S.px(46, 34 + b, 'bone', 4);
    halo(S, 48, 32 + b, 7, 'glowG');
  },

  // Orrin the Bell Monk — broad, bearded, a great bell on his back, glyphs orbiting
  bellmonk(S, f) {
    const b = BR[f], r = hrand('bm2h');
    shadow(S, 27, 62, 17);
    // the bell strapped to his back
    S.poly([4, 46, 22, 46, 19, 22, 7, 22], 'brass');
    S.oval(13, 22, 6, 3, 'brass', 3); S.rect(11, 17, 4, 4, 'iron');
    S.rect(3, 45, 20, 3, 'brass', 3); S.rect(3, 47, 20, 1, 'brass', 1);
    for (let y = 28; y < 44; y += 6) S.rect(7, y, 13, 1, 'brass', 1);
    spots(S, 12, 34, 5, 8, 4, 'teal', r, 3);
    S.line(18, 24, 30, 34, 'wood', undefined, 2); // strap
    // heavy robe
    drape(S, 28, 32, 22, 30, 61, 'rust', r, 0);
    S.oval(28, 34 + b * 0.5, 13, 8, 'rust');
    S.rect(16, 46, 24, 3, 'gold', 2); S.rect(16, 46, 24, 1, 'gold', 4);
    S.line(18, 41, 38, 41, 'sand'); S.px(32, 42, 'sand', 3); S.line(32, 42, 33, 48, 'sand'); // rope belt
    for (let i = 0; i < 6; i++) S.px(20 + i * 3, 30 + b * 0.5 + (i % 2), 'wood', 4); // prayer beads
    // head: shaved, broad, a long white beard, ember tilak
    S.oval(31, 21 + b, 7, 7.5, 'skin');
    S.oval(37, 22 + b, 2, 2.5, 'skin'); // nose/cheek
    S.line(28, 15 + b, 34, 15 + b, 'ember', 3);
    if (!blink(f)) { S.px(31, 21 + b, 'ink', 0); S.px(35, 21 + b, 'ink', 0); } else { S.line(30, 21 + b, 31, 21 + b, 'skin', 1); S.line(34, 21 + b, 35, 21 + b, 'skin', 1); }
    S.line(30, 19 + b, 32, 19 + b, 'bone', 3); S.line(34, 19 + b, 36, 19 + b, 'bone', 3); // white brows
    S.poly([27, 25 + b, 37, 25 + b, 35, 34 + b, 31, 36 + b, 28, 32 + b], 'bone', 3);
    fur(S, 28, 26 + b, 36, 26 + b, 6, 'bone', r, 0, 4);
    S.oval(26, 21 + b, 1.5, 2, 'skin', 1); // ear
    // one hand raised in a mudra, the other holding a small striker
    S.limb(37, 36 + b, 44, 30 + b, 2.6, 2.1, 'rust'); S.circ(45, 29 + b, 2, 'skin'); S.line(45, 27 + b, 45, 24 + b, 'skin');
    S.limb(19, 38 + b, 16, 46 + b, 2.6, 2, 'rust'); S.circ(16, 47 + b, 1.8, 'skin'); S.line(16, 47 + b, 14, 54 + b, 'wood', undefined, 2);
    // orbiting glyph lights (8-step orbit)
    const a = (f / 8) * Math.PI * 2;
    [['glowG', 0], ['glowB', 2.1], ['glowR', 4.2]].forEach(([ramp, off]) => { const x = 28 + Math.cos(a + off) * 21, y = 32 + Math.sin(a + off) * 7; S.circ(x, y, 1.6, ramp, 3); S.px(x, y, 'white', 3); });
  },

  // Sable the Gravecaller — long black hair, grave-coat, spade, a lantern of souls
  gravecaller(S, f) {
    const b = BR[f], sw = SW[f], r = hrand('gc2');
    shadow(S, 26, 62, 14);
    // spade planted beside her
    S.line(42, 8, 42, 56, 'wood', undefined, 2); S.rect(39, 7, 8, 2, 'wood', 3);
    S.poly([38, 55, 46, 55, 45, 62, 39, 62], 'iron'); S.px(40, 56, 'iron', 4);
    // long coat, high collar, tattered tails
    drape(S, 25, 28, 16, 24, 61, 'slate', r, sw * 0.6);
    S.poly([17, 30, 23, 30, 22, 60, 15, 60], 'ink', 1); // inner lining
    S.poly([18, 24 + b, 32, 24 + b, 30, 31 + b, 20, 31 + b], 'slate', 3); // collar
    for (let i = 0; i < 4; i++) S.circ(29, 34 + i * 5, 0.8, 'iron', 4); // buttons
    // bone charms on a cord
    S.line(20, 38, 30, 40, 'sand', 2); for (let i = 0; i < 4; i++) S.px(21 + i * 3, 40 + (i % 2), 'bone', 4);
    // face: pale, long hair framing it, blue glow eyes
    S.oval(27, 18 + b, 7, 8, 'ink', 1);
    S.oval(30, 20 + b, 4.5, 5.5, 'pale');
    S.poly([20, 15 + b, 25, 13 + b, 25, 40 + b, 19, 36 + b], 'ink', 1); // hair falling behind
    fur(S, 20, 16 + b, 24, 16 + b, 22, 'ink', r, -0.3, 2);
    S.poly([26, 12 + b, 34, 14 + b, 33, 17 + b, 27, 16 + b], 'ink', 1); // fringe
    eyes(S, 29, 20 + b, 3, 'glowB', f, 1);
    S.px(31, 24 + b, 'rose', 1);
    // arm resting on the spade
    S.limb(31, 32 + b, 41, 30 + b, 2.2, 1.7, 'slate'); S.circ(41, 30 + b, 1.6, 'pale');
    // soul lantern in the other hand, swinging slightly
    S.limb(20, 33 + b, 13, 39 + b, 2, 1.6, 'slate');
    S.line(12, 39 + b, 12 + sw, 43 + b, 'iron');
    S.rect(9 + sw, 43 + b, 7, 9, 'iron'); S.rect(10 + sw, 44 + b, 5, 7, 'glowB', FL[f]);
    S.tri(9 + sw, 43 + b, 12 + sw, 40 + b, 16 + sw, 43 + b, 'iron');
    S.px(12 + sw, 46 + b, 'white', 3);
    halo(S, 12 + sw, 47 + b, 7, 'glowB');
    motes(S, 6, 34, 12, 12, 3, 'glowB', f, 2);
  },

  // Ysolde the Twiceborn — split down the middle, light and shadow, a cracked mirror-halo
  twiceborn(S, f) {
    const b = BR[f], sw = SW[f], r = hrand('tb2');
    shadow(S, 27, 62, 14);
    // gown: pale gold half / violet shadow half, flowing
    drape(S, 27, 30, 16, 28, 61, 'pale', r, sw * 0.5);
    S.poly([27, 30, 35, 30, 41 + sw * 0.5, 61, 27, 61], 'violet');
    for (let y = 34; y < 60; y += 5) S.line(28, y, 39, y + 2, 'violet', 1);
    S.rect(19, 38, 16, 2, 'gold', 3);
    // halo: a cracked mirror ring behind the head, gold on one side, violet on the other
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, x = 27 + Math.cos(a) * 11, y = 17 + b + Math.sin(a) * 11; S.px(x, y, Math.cos(a) < 0 ? 'glowY' : 'glowV', 2); S.px(27 + Math.cos(a) * 10, 17 + b + Math.sin(a) * 10, Math.cos(a) < 0 ? 'glowY' : 'glowV', 1); }
    S.line(30, 6 + b, 26, 11 + b, 'white', 3); S.line(33, 26 + b, 31, 23 + b, 'white', 2);
    // head: half pale, half violet, each with its own eye
    S.oval(27, 19 + b, 5.5, 6.5, 'pale');
    S.poly([27, 12 + b, 33, 15 + b, 33, 24 + b, 27, 26 + b], 'violet');
    eye(S, 25, 19 + b, 'glowY', f, 1); eye(S, 30, 19 + b, 'glowV', (f + 4) % 8, 1);
    S.px(27, 23 + b, 'rose', 2);
    // hair: gold on the light side, black on the shadow side
    S.poly([20, 14 + b, 27, 10 + b, 27, 13 + b, 22, 18 + b, 21, 34 + b, 18, 30 + b], 'gold');
    S.poly([27, 10 + b, 34, 14 + b, 36, 32 + b, 33, 34 + b, 32, 18 + b, 27, 13 + b], 'ink', 1);
    // hands: light in one, a shadow shard in the other
    S.limb(20, 33 + b, 13, 37 + b, 2, 1.6, 'pale'); S.circ(11, 37 + b, 2.6, 'glowY', 3); S.px(11, 37 + b, 'white', 4); halo(S, 11, 37 + b, 6, 'glowY');
    S.limb(34, 33 + b, 41, 36 + b, 2, 1.6, 'violet');
    S.poly([41, 30 + b, 47, 34 + b, 42, 42 + b], 'glowV', 2); S.line(42, 32 + b, 44, 37 + b, 'white', 2); halo(S, 43, 36 + b, 6, 'glowV');
  },

  // The Diviner — a squat augur in a bird-skull hood, hung with fetishes, rattling knucklebones
  diviner(S, f) {
    const b = BR[f], r = hrand('dv2');
    shadow(S, 26, 62, 16);
    // wide robe, patched, with a hem of tassels
    S.oval(26, 50, 16, 12, 'plum');
    S.rect(10, 50, 32, 11, 'plum');
    for (let i = 0; i < 6; i++) S.line(13 + i * 5, 46, 14 + i * 5, 61, 'plum', 1);
    S.rect(14, 52, 6, 5, 'cloth'); S.rect(31, 48, 5, 6, 'rust', 2); // patches
    for (let i = 0; i < 9; i++) { const x = 11 + i * 3.5; S.line(x, 40 + (i % 2), x, 45 + (i % 3), 'sand'); S.px(x, 46 + (i % 3), i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'bone' : 'teal', 4); }
    // feather mantle
    for (let i = 0; i < 10; i++) S.line(14 + i * 2.4, 34 + b * 0.5, 12 + i * 2.6, 44 + (i % 3), 'ink', 1 + (i % 2));
    // bird-skull hood with a long beak, one glowing eye
    S.oval(27, 29 + b, 11, 9, 'cloth');
    S.oval(30, 26 + b, 8, 6, 'bone');
    S.poly([36, 24 + b, 49, 28 + b, 36, 30 + b], 'bone');
    S.line(37, 28 + b, 48, 28 + b, 'bone', 1);
    S.circ(32, 25 + b, 2.2, 'ink', 0); eye(S, 32, 25 + b, 'glowP', f, 1);
    cracks(S, 26, 22 + b, 10, 6, 2, 'bone', r);
    for (let i = 0; i < 6; i++) S.line(18 + i * 2, 24 + b, 15 + i * 2, 14 + b + (i % 2) * 2, i % 2 ? 'ink' : 'rose', 2); // crest feathers
    // hand out, rattling two knucklebones/dice
    S.limb(35, 41 + b, 43, 39 + b, 2.4, 2, 'plum'); S.circ(44, 39 + b, 2, 'skin');
    const j = f % 2;
    S.rect(45, 34 + b - j, 3, 3, 'bone', 4); S.px(46, 35 + b - j, 'ink', 0);
    S.rect(48, 36 + b + j, 3, 3, 'bone', 4); S.px(49, 37 + b + j, 'ink', 0);
    halo(S, 47, 36 + b, 5, 'glowP');
    // a staff of hanging charms behind
    S.line(10, 14, 12, 50, 'wood'); for (let i = 0; i < 3; i++) { S.line(10, 16 + i * 4, 7, 19 + i * 4 + SW[f], 'sand'); S.px(7, 20 + i * 4 + SW[f], ['bone', 'gold', 'teal'][i], 4); }
  },
};
