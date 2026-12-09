// Act III — the Sunken Crown, and the Heart. Creatures face left. Canvas sizes: s 36, m 50, l 64, xl 96.
import { BR, SW, FL, blink, hrand, shadow, eye, eyes, halo, fur, teeth, drape, plate, skull, tendril, spots, cracks, flame, motes, jointLimb } from './kit.js';

export const FOES3 = {
  crown_sentinel(S, f) {
    const b = BR[f], r = hrand('cs3');
    shadow(S, 32, 62, 18);
    // stone guard, ash-grey with gold trim, a halberd held across
    plate(S, 24, 46, 7, 16, 'ash'); plate(S, 34, 46, 7, 16, 'ash');
    S.rect(22, 59, 10, 3, 'ash', 1); S.rect(33, 59, 10, 3, 'ash', 1);
    drape(S, 32, 30, 16, 20, 50, 'rust', r, 0);
    plate(S, 22, 22 + b, 20, 12, 'ash'); S.rect(22, 22 + b, 20, 2, 'gold', 3);
    S.oval(20, 24 + b, 5, 4, 'ash'); S.oval(44, 24 + b, 5, 4, 'ash');
    S.circ(32, 28 + b, 2.5, 'gold', 2);
    // helm: a stone face with a crown carved on top, eyes burning
    S.oval(32, 14 + b, 7, 8, 'ash');
    S.poly([24, 9 + b, 40, 9 + b, 41, 2 + b, 37, 6 + b, 32, 0 + b, 27, 6 + b, 23, 2 + b], 'gold');
    S.rect(26, 14 + b, 12, 2, 'ink', 0);
    eye(S, 28, 14 + b, 'glowR', f, 2); eye(S, 34, 14 + b, 'glowR', f, 2);
    cracks(S, 22, 10, 22, 30, 5, 'ash', r);
    // halberd
    S.line(10, 4, 50, 58, 'wood', undefined, 2);
    S.poly([6, 2, 14, 0, 16, 8, 10, 10], 'iron'); S.line(6, 2, 4, -2, 'iron'); S.px(8, 4, 'iron', 4);
    S.limb(24, 28 + b, 20, 18, 2.5, 2, 'ash'); S.limb(40, 30 + b, 38, 40, 2.5, 2, 'ash');
    fur(S, 22, 46, 42, 46, 2, 'moss', r, 0);
  },

  ember_imp(S, f) {
    const b = [0, -1, -2, -2, -1, 0, 1, 1][f], fl = FL[f];
    shadow(S, 18, 35, 7);
    halo(S, 18, 18 + b, 10, 'glowR');
    // tiny body of glowing coal cracked with fire
    S.oval(18, 20 + b, 7, 7, 'ash');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + f * 0.2; S.line(18, 20 + b, 18 + Math.cos(a) * 6, 20 + b + Math.sin(a) * 6, 'glowR', 2); }
    S.oval(18, 21 + b, 3, 3, 'glowY', fl);
    // horns and a flame crest
    S.tri(12, 15 + b, 11, 7 + b, 15, 13 + b, 'ash'); S.tri(21, 13 + b, 25, 7 + b, 24, 15 + b, 'ash');
    flame(S, 18, 13 + b, f, 6, 'glowR', 'glowY');
    // grin and eyes
    eyes(S, 14, 18 + b, 5, 'glowY', f, 2);
    S.line(14, 23 + b, 21, 23 + b, 'glowY', 3); teeth(S, 15, 23 + b, 3, 1, 'ink', 2);
    // little wings and a pitchfork tail
    S.tri(11, 18 + b, 4, 12 + b, 6, 22 + b, 'ember', 1); S.tri(25, 18 + b, 32, 12 + b, 30, 22 + b, 'ember', 1);
    S.line(22, 26 + b, 28, 31 + b, 'ash'); S.tri(27, 31 + b, 30, 30 + b, 29, 33 + b, 'ash');
    S.limb(14, 26 + b, 13, 30 + b, 1.3, 1, 'ash'); S.limb(20, 26 + b, 21, 30 + b, 1.3, 1, 'ash');
    motes(S, 8, 2, 20, 16, 4, 'glowR', f, 1); motes(S, 10, 4, 16, 14, 2, 'glowY', f, 9);
  },

  gilded_husk(S, f) {
    const b = BR[f], r = hrand('gh3');
    shadow(S, 32, 62, 16);
    // a courtier encased in gold leaf, cracks leaking light, coins spilling out
    S.limb(27, 46, 26, 61, 3, 2.5, 'gold'); S.limb(37, 46, 38, 61, 3, 2.5, 'gold');
    drape(S, 32, 22 + b, 16, 26, 52, 'gold', r, SW[f] * 0.4);
    S.poly([24, 22 + b, 40, 22 + b, 38, 30 + b, 26, 30 + b], 'gold', 3);
    for (let i = 0; i < 5; i++) S.circ(32, 25 + b + i * 5, 0.8, 'gold', 4); // buttons
    S.poly([26, 21 + b, 38, 21 + b, 35, 18 + b, 29, 18 + b], 'bone', 4); // ruff
    for (let x = 25; x < 40; x += 2) S.px(x, 20 + b, 'bone', 2);
    cracks(S, 23, 22 + b, 18, 30, 6, 'gold', r);
    for (let i = 0; i < 6; i++) { const x = 25 + r() * 14, y = 26 + r() * 22 + b; if (S.get(x, y)) S.px(x, y, 'glowY', 3); }
    // arms holding out an over-full purse
    S.limb(25, 26 + b, 16, 34 + b, 2.2, 1.8, 'gold');
    S.oval(13, 36 + b, 5, 5, 'rust'); S.line(10, 32 + b, 16, 32 + b, 'gold');
    for (let i = 0; i < 3; i++) S.oval(12 + i * 2, 44 + ((f + i * 3) % 12), 1.5, 1, 'gold', 4); // coins dropping
    S.limb(39, 26 + b, 44, 36 + b, 2.2, 1.8, 'gold');
    // a smooth gold mask with a painted smile and empty eyes
    S.oval(32, 12 + b, 6, 7, 'gold');
    S.oval(32, 6 + b, 7, 3, 'rust'); S.rect(26, 5 + b, 12, 2, 'rust', 1); // hat
    S.oval(30, 11 + b, 1.2, 1.5, 'ink', 0); S.oval(34, 11 + b, 1.2, 1.5, 'ink', 0);
    eye(S, 30, 11 + b, 'glowY', f); eye(S, 34, 11 + b, 'glowY', f);
    S.line(29, 15 + b, 32, 16 + b, 'blood', 2); S.line(32, 16 + b, 35, 15 + b, 'blood', 2);
    S.oval(32, 61, 10, 1.5, 'gold', 3); // coins on the floor
  },

  root_wyrm(S, f) {
    const r = hrand('rw3'), ph = f / 8 * Math.PI * 2;
    shadow(S, 34, 62, 22);
    // emerges from a hole in the floor
    S.oval(46, 60, 14, 3, 'ink', 0); S.oval(46, 59, 12, 2, 'bark', 1);
    let hx = 0, hy = 0;
    for (let i = 0; i < 28; i++) {
      const t = i / 27, x = 50 - i * 1.4 - Math.sin(t * Math.PI) * 8, y = 58 - t * 34 + Math.sin(ph + i * 0.35) * 2;
      const rr = 6.5 - t * 2.5;
      S.oval(x, y, rr, rr, 'bark');
      if (i % 3 === 0) S.line(x - rr, y, x + rr, y + 1, 'bark', 1);
      if (i % 4 === 1) S.px(x + rr - 1, y - 1, 'moss', 3);
      hx = x; hy = y;
    }
    // side rootlets
    for (let i = 4; i < 24; i += 4) { const t = i / 27, x = 50 - i * 1.4 - Math.sin(t * Math.PI) * 8, y = 58 - t * 34; tendril(S, x + 5, y, 7, -0.4 + (i % 8 ? 0.6 : -0.3), 0.15, 1, 'bark', 2); }
    // head: wooden skull-like snout, split jaw full of thorn teeth, lantern-fungus eyes
    S.oval(hx - 2, hy - 2, 8, 6.5, 'bark');
    S.poly([hx - 16, hy, hx - 6, hy - 5, hx - 4, hy + 4], 'bark');
    S.poly([hx - 15, hy + 3, hx - 5, hy + 3, hx - 4, hy + 8, hx - 12, hy + 6], 'bark', 1);
    S.rect(hx - 14, hy + 1, 10, 2, 'ink', 0);
    teeth(S, hx - 14, hy + 1, 5, 1, 'bone', 2); teeth(S, hx - 13, hy + 3, 4, -1, 'bone', 2);
    eye(S, hx - 4, hy - 4, 'glowG', f, 2); eye(S, hx + 1, hy - 5, 'glowG', (f + 3) % 8, 1);
    for (let k = 0; k < 4; k++) S.line(hx + 2 + k * 2, hy - 7, hx + 4 + k * 3, hy - 13 + (k % 2) * 2, 'bark');
    S.px(hx + 10, hy - 12, 'leaf', 4); S.px(hx + 4, hy - 13, 'leaf', 4);
  },

  mole_priest(S, f) {
    const b = BR[f], r = hrand('mp3');
    shadow(S, 25, 48, 12);
    drape(S, 25, 18 + b, 14, 22, 46, 'plum', r, SW[f] * 0.5);
    S.rect(22, 20 + b, 6, 24, 'gold', 2); // stole
    S.circ(25, 30 + b, 2, 'blood', 3); // heart sigil
    // huge digging claws held up in worship
    S.limb(19, 24 + b, 12, 18 + b, 2.2, 1.8, 'plum');
    for (let k = 0; k < 4; k++) S.line(12, 18 + b, 8 + k * 2, 12 + b, 'bone');
    S.oval(12, 18 + b, 3, 2.5, 'pale', 3);
    S.limb(31, 24 + b, 38, 30 + b, 2.2, 1.8, 'plum');
    // blind mole head, pink nose star, tiny useless eyes, whiskers
    S.oval(23, 12 + b, 8, 7, 'ash');
    fur(S, 16, 7 + b, 30, 7 + b, 3, 'ash', r, 0, 1);
    S.oval(15, 14 + b, 3.5, 3, 'rose');
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; S.px(15 + Math.cos(a) * 4, 14 + b + Math.sin(a) * 3.5, 'rose', 4); }
    S.px(20, 11 + b, 'ink', 0); S.px(25, 10 + b, 'ink', 0);
    for (let k = 0; k < 3; k++) { S.line(13, 15 + b, 8, 13 + b + k * 2, 'pale', 3); }
    // candle balanced on the head
    S.rect(24, 1 + b, 2, 5, 'bone'); flame(S, 25, 1 + b, f, 3);
  },

  shadow_courtier(S, f) {
    const b = BR[f], r = hrand('sc3'), sw = SW[f];
    shadow(S, 25, 48, 10);
    halo(S, 25, 26 + b, 14, 'glowV');
    // a long thin silhouette with a ruff and a fan, fraying into smoke at the bottom
    S.poly([18, 44, 32, 44, 29, 14 + b, 21, 14 + b], 'ink', 1);
    for (let i = 0; i < 8; i++) { const x = 18 + i * 2; S.line(x, 44, x + sw, 47 + (i % 3), 'ink', 1); }
    S.poly([17, 16 + b, 33, 16 + b, 30, 13 + b, 20, 13 + b], 'violet', 2); // ruff
    for (let x = 17; x < 33; x += 2) S.px(x, 16 + b, 'violet', 3);
    // head with a feathered hat
    S.oval(25, 9 + b, 4.5, 5, 'ink', 1);
    S.oval(25, 4 + b, 8, 2, 'ink', 1);
    S.line(29, 4 + b, 36, -1 + b + sw, 'violet', 3); S.line(30, 4 + b, 37, 1 + b + sw, 'violet', 2);
    eyes(S, 22, 9 + b, 4, 'glowV', f, 1);
    S.line(22, 12 + b, 27, 12 + b, 'glowV', 1 + (f % 4 === 0 ? 2 : 0)); // smile
    // gloved hand with an open fan, the other with a stiletto
    S.limb(19, 20 + b, 12, 24 + b, 1.6, 1.2, 'ink', 1);
    S.poly([12, 24 + b, 4, 16 + b, 7, 14 + b, 10, 13 + b, 13, 14 + b], 'violet', 2);
    for (let k = 0; k < 4; k++) S.line(12, 24 + b, 5 + k * 2.5, 15 + b, 'violet', 1);
    S.limb(31, 20 + b, 36, 28 + b, 1.6, 1.2, 'ink', 1); S.line(36, 28 + b, 38, 35 + b, 'iron', 4);
    motes(S, 14, 30, 22, 18, 4, 'glowV', f, 2);
  },

  faceless_herald(S, f) {
    const b = BR[f], r = hrand('fh3'), sw = SW[f];
    shadow(S, 32, 62, 18);
    // tall herald in a tabard, a banner of the King, and a horn
    S.limb(27, 46, 26, 61, 3, 2.5, 'ink', 1); S.limb(37, 46, 38, 61, 3, 2.5, 'ink', 1);
    drape(S, 32, 20 + b, 18, 24, 52, 'rust', r, sw * 0.5);
    S.poly([26, 22 + b, 38, 22 + b, 37, 50, 27, 50], 'gold', 2);
    S.circ(32, 32 + b, 3.5, 'rust'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; S.px(32 + Math.cos(a) * 5, 32 + b + Math.sin(a) * 5, 'rust', 3); } // sun emblem
    S.oval(22, 22 + b, 5, 4, 'gold'); S.oval(42, 22 + b, 5, 4, 'gold');
    // the face: smooth, blank porcelain with a single vertical seam
    S.oval(32, 11 + b, 7, 8, 'pale', 3);
    S.line(32, 4 + b, 32, 18 + b, 'pale', 1);
    halo(S, 32, 11 + b, 10, 'glowY');
    if (f % 4 === 2) { S.px(32, 10 + b, 'glowY', 4); S.px(32, 12 + b, 'glowY', 3); }
    S.oval(32, 4 + b, 8, 2, 'rust'); S.poly([24, 4 + b, 40, 4 + b, 36, -2 + b, 28, -2 + b], 'rust'); S.line(38, 0 + b, 44, -4 + b + sw, 'gold', 3);
    // banner pole in the left hand, banner rippling
    S.line(10, 0, 12, 61, 'wood', undefined, 2); S.circ(10, 0, 1.5, 'gold', 4);
    S.limb(23, 26 + b, 12, 30 + b, 2.2, 1.8, 'rust');
    const rip = (y) => Math.round(Math.sin(f / 8 * Math.PI * 2 + y * 0.3) * 1.5);
    for (let y = 3; y < 26; y++) S.rect(13, y, 12 + rip(y), 1, 'blood', y % 6 === 0 ? 1 : undefined);
    S.rect(16, 10, 6, 6, 'gold', 2); S.circ(19, 13, 1.5, 'blood', 2);
    for (let x = 13; x < 25; x += 2) S.px(x + rip(26), 26, 'gold', 2);
    // a long herald's horn on the hip
    S.limb(40, 28 + b, 46, 36 + b, 2.2, 1.8, 'rust');
    S.line(44, 38 + b, 52, 34 + b, 'brass', undefined, 2); S.oval(53, 33 + b, 2, 3, 'brass', 3);
  },

  ossuary_knight(S, f) {
    const b = BR[f], r = hrand('ok3');
    shadow(S, 32, 62, 19);
    // a knight assembled from many bones — femur legs, ribcage torso, a cloak of skulls
    for (const x of [25, 37]) { S.line(x, 44, x - 1, 54, 'bone', undefined, 2); S.circ(x - 1, 54, 1.5, 'bone', 3); S.line(x - 1, 54, x, 61, 'bone', undefined, 2); S.rect(x - 3, 60, 6, 2, 'bone', 2); }
    S.oval(31, 44, 8, 3, 'bone', 2); // pelvis
    for (let i = 0; i < 5; i++) S.oval(32, 24 + b + i * 3.5, 9 - i * 0.6, 1.4, 'bone', 3);
    S.line(32, 22 + b, 32, 42, 'bone', 2);
    S.oval(32, 32 + b, 5, 7, 'ink', 0); S.circ(32, 32 + b, 2, 'glowB', FL[f]); halo(S, 32, 32 + b, 6, 'glowB');
    // skull pauldrons and a cloak strung with skulls
    skull(S, 21, 21 + b, 1.4, 'bone', null, f); skull(S, 43, 21 + b, 1.4, 'bone', null, f);
    for (let i = 0; i < 6; i++) skull(S, 40 + (i % 2) * 4, 28 + i * 5 + b * (i < 3 ? 1 : 0), 1, 'bone');
    // helmet: a big skull with a rusted crown band, jaw bound with wire
    skull(S, 31, 12 + b, 2.2, 'bone', 'glowB', f);
    S.rect(25, 7 + b, 12, 2, 'rust', 2); for (let k = 0; k < 4; k++) S.px(26 + k * 3, 6 + b, 'rust', 3);
    // great bone sword (a giant's thighbone sharpened)
    S.limb(22, 26 + b, 14, 30 + b, 2.2, 1.8, 'bone');
    S.line(14, 30 + b, 6, 2, 'bone', undefined, 3); S.circ(6, 2, 2.5, 'bone', 3); S.line(10, 30 + b, 18, 30 + b, 'iron', undefined, 2);
    cracks(S, 4, 2, 12, 28, 3, 'bone', r);
  },

  gloamhound(S, f) { hound(S, f, 1, 'gh'); },
  gloamhound_alpha(S, f) { hound(S, f, 1.28, 'gha'); },

  pale_shadow(S, f) {
    const b = BR[f], r = hrand('ps3'), sw = SW[f];
    shadow(S, 48, 94, 34);
    halo(S, 48, 50, 30, 'glowV');
    // the throne behind him, cracked and gilded
    S.rect(22, 20, 52, 74, 'ash', 1); S.tri(22, 20, 48, 2, 74, 20, 'ash', 1);
    S.rect(22, 20, 52, 2, 'gold', 2); S.circ(48, 12, 4, 'gold', 2); S.circ(48, 12, 2.5, 'ash', 1);
    S.rect(16, 52, 10, 42, 'ash', 2); S.rect(70, 52, 10, 42, 'ash', 2); S.rect(16, 52, 10, 2, 'gold', 3); S.rect(70, 52, 10, 2, 'gold', 3);
    // the shadow-king seated, smoke-bodied, robes spilling down the steps
    drape(S, 48, 40 + b, 30, 52, 92, 'ink', r, sw);
    S.poly([34, 40 + b, 62, 40 + b, 58, 60, 38, 60], 'violet', 1);
    for (let i = 0; i < 10; i++) { const x = 24 + i * 5; S.line(x, 92, x + sw, 95, 'ink', 1); }
    // long pale hands on the armrests, rings glinting
    jointLimb(S, [[36, 46 + b], [26, 56], [22, 54]], 3, 2, 'ink');
    for (let k = 0; k < 4; k++) S.line(22, 54, 16 + k, 50 + k * 2, 'pale', 3); S.px(18, 51, 'gold', 4);
    jointLimb(S, [[60, 46 + b], [70, 56], [74, 54]], 3, 2, 'ink');
    for (let k = 0; k < 4; k++) S.line(74, 54, 79 - k, 50 + k * 2, 'pale', 3);
    // head: void with a burning crown and two white eyes
    S.oval(48, 32 + b, 9, 10, 'ink', 0);
    S.poly([37, 26 + b, 59, 26 + b, 61, 14 + b, 56, 20 + b, 52, 10 + b, 48, 18 + b, 44, 10 + b, 40, 20 + b, 35, 14 + b], 'gold');
    for (const x of [35, 44, 52, 61]) S.px(x, (x === 44 || x === 52 ? 10 : 14) + b - 1, 'glowV', FL[f]);
    eyes(S, 44, 32 + b, 7, 'white', f, 2);
    S.line(45, 38 + b, 51, 38 + b, 'violet', 2);
    // a sceptre of black glass across his lap
    S.line(30, 70, 66, 58, 'ink', 2, 2); S.circ(66, 58, 3, 'glowV', 2); S.px(66, 58, 'white', 3);
    motes(S, 20, 10, 56, 60, 8, 'glowV', f, 4);
  },

  ashen_colossus(S, f) {
    const b = BR[f], r = hrand('ac3'), fl = FL[f];
    shadow(S, 48, 94, 38);
    // a hulking forge-giant of cooled ash with molten seams, hammer resting on the ground
    jointLimb(S, [[36, 66], [32, 80], [34, 93]], 7, 6, 'ash'); jointLimb(S, [[60, 66], [64, 80], [62, 93]], 7, 6, 'ash');
    S.rect(26, 90, 16, 4, 'ash', 1); S.rect(56, 90, 16, 4, 'ash', 1);
    S.oval(48, 50 + b, 26, 22, 'ash');
    S.oval(48, 66 + b, 20, 8, 'ash', 1);
    // the furnace in its chest, open grate
    S.oval(48, 50 + b, 11, 10, 'ink', 0);
    S.oval(48, 52 + b, 8, 7, 'glowR', 2); S.oval(48, 53 + b, 5, 4, 'glowY', fl); S.oval(48, 54 + b, 2, 2, 'white', 3);
    for (let k = 0; k < 4; k++) S.line(40 + k * 5, 41 + b, 40 + k * 5, 60 + b, 'iron', 2);
    halo(S, 48, 52 + b, 18, 'glowR');
    // molten cracks across the body
    for (let i = 0; i < 10; i++) { let x = 26 + r() * 44, y = 32 + r() * 34 + b; for (let k = 0; k < 7; k++) { if (S.get(x, y) && !(Math.abs(x - 48) < 11 && Math.abs(y - 50 - b) < 10)) S.px(x, y, k % 3 ? 'glowR' : 'glowY', 2); x += r() < 0.5 ? 1 : -1; y += 1; } }
    // shoulders like slag boulders, arms
    S.oval(22, 36 + b, 12, 10, 'ash'); S.oval(74, 36 + b, 12, 10, 'ash');
    spots(S, 22, 34 + b, 9, 6, 4, 'glowR', r, 2);
    jointLimb(S, [[16, 42 + b], [12, 58 + b], [16, 72]], 6, 5, 'ash');
    S.oval(17, 74, 6, 5, 'ash');
    jointLimb(S, [[80, 42 + b], [84, 58 + b], [82, 70]], 6, 5, 'ash');
    // hammer: huge iron head on the ground, handle in the right fist
    S.line(82, 70, 86, 88, 'wood', undefined, 3);
    plate(S, 74, 84, 22, 10, 'iron'); S.rect(74, 84, 22, 1, 'glowR', 2);
    S.oval(82, 70, 6, 5, 'ash');
    // small head sunk between the shoulders, a mask of iron with a slit of fire
    S.oval(48, 26 + b, 9, 8, 'ash');
    plate(S, 41, 22 + b, 14, 10, 'iron');
    S.rect(42, 26 + b, 12, 2, 'glowR', fl); S.rect(45, 26 + b, 6, 2, 'glowY', 3);
    // smoke and embers rising from the head
    for (let i = 0; i < 4; i++) S.circ(52 + i * 2 + ((f + i) % 3), 16 - i * 4 - (f % 4), 1.5 + i * 0.4, 'ash', 1);
    motes(S, 24, 4, 50, 30, 8, 'glowR', f, 6);
  },

  gloam_heart(S, f) {
    const beat = [0, 2, 1, 0, 0, 2, 1, 0][f], r = hrand('heart3'), fl = FL[f];
    shadow(S, 48, 94, 36);
    halo(S, 48, 46, 34, 'glowR');
    // arteries and roots anchoring it to the ground and ceiling
    for (let i = 0; i < 8; i++) tendril(S, 30 + i * 5, 70, 22, 1.4 + (i - 4) * 0.1, (i % 2 ? 0.02 : -0.02), 2.4, i % 3 ? 'blood' : 'plum');
    for (let i = 0; i < 5; i++) tendril(S, 36 + i * 6, 24, 24, -1.6 + (i - 2) * 0.15, (i % 2 ? 0.03 : -0.03), 2.2, 'plum');
    // the heart itself, anatomical, swelling on the beat
    const R = 22 + beat;
    S.oval(42, 46, R * 0.85, R, 'blood');
    S.oval(56, 42, R * 0.6, R * 0.75, 'blood');
    S.oval(46, 62, R * 0.6, R * 0.5, 'blood');
    S.oval(36, 40, 8, 10, 'rose', 2); // highlight lobe
    // aorta and vessels on top, cut and cauterised with gold
    S.limb(48, 28, 46, 12, 6, 5, 'blood'); S.oval(46, 11, 5.5, 2.5, 'gold', 2); S.oval(46, 11, 3.5, 1.5, 'ink', 0);
    S.limb(58, 30, 66, 16, 4, 3, 'blood'); S.oval(66, 15, 3.5, 2, 'gold', 2);
    S.limb(38, 30, 30, 18, 3.5, 2.5, 'plum'); S.oval(30, 17, 3, 1.6, 'gold', 2);
    // veins of black and gold over the surface
    for (let i = 0; i < 7; i++) { let x = 30 + r() * 34, y = 34 + r() * 30; for (let k = 0; k < 10; k++) { if (S.get(x, y)) S.px(x, y, i % 3 ? 'ink' : 'gold', i % 3 ? 1 : 3); x += r() < 0.5 ? 1 : -1; y += r() < 0.6 ? 1 : 0; } }
    // the dying sun trapped inside, seen through a split
    S.oval(46, 50, 6, 9, 'ink', 0);
    S.oval(46, 50, 4, 7, 'glowY', fl - 1); S.oval(46, 50, 2, 4, 'white', 3);
    // a crown of thorns that was the King's, sunk into the flesh
    for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI, x = 46 + Math.cos(a) * 18, y = 32 + Math.sin(a) * 6; S.line(x, y, x + Math.cos(a) * 3, y + Math.sin(a) * 3 - 2, 'gold', 3); }
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; S.px(46 + Math.cos(a) * 18, 32 + Math.sin(a) * 4 + (k % 2), 'gold', 2); }
    // eyes opening in the flesh
    eye(S, 34, 54, 'glowY', f, 2); eye(S, 58, 50, 'glowY', (f + 2) % 8, 2); eye(S, 52, 64, 'glowY', (f + 5) % 8, 1);
    // blood drips and embers
    for (let i = 0; i < 4; i++) S.px(36 + i * 6, 72 + ((f * 2 + i * 5) % 18), 'blood', 3);
    motes(S, 18, 6, 60, 70, 10, 'glowR', f, 3);
  },
};

function hound(S, f, k, seed) {
  // shadowy dusk-dog: smoke fur, too many eyes, long jaw. k scales an alpha up (drawn in a 50 or 64 canvas)
  const b = BR[f], r = hrand(seed), sw = SW[f];
  const X = (x) => Math.round(x * k), Y = (y) => Math.round(y * k);
  const gy = k > 1 ? 62 : 48;
  shadow(S, X(26), gy, X(18));
  S.limb(X(34), Y(34), X(37), gy - 1, 2.6 * k, 2 * k, 'ink', 1); S.limb(X(16), Y(32), X(13), gy - 1, 2.6 * k, 2 * k, 'ink', 1);
  S.oval(X(28), Y(30) + b, 15 * k, 8 * k, 'ink', 1);
  // smoky fur trailing off the back
  for (let i = 0; i < 14; i++) { const x = X(16 + i * 2.2), y = Y(23) + b; S.line(x, y, x + 3 + sw, y - 3 - (i % 4), 'ink', 2); }
  for (let i = 0; i < 6; i++) S.px(X(40) + i * 2 + ((f + i) % 3), Y(22) - i - (f % 3), 'violet', 1);
  S.limb(X(20), Y(34), X(18), gy - 1, 3 * k, 2.2 * k, 'ink', 1); S.limb(X(36), Y(34), X(39), gy - 1, 3 * k, 2.2 * k, 'ink', 1);
  // tail of smoke
  tendril(S, X(42), Y(28) + b, Math.round(10 * k), -0.6 + sw * 0.08, -0.12, 2 * k, 'ink', 1);
  // head and long jaw, glowing violet eyes in a cluster
  S.oval(X(12), Y(26) + b, 7 * k, 6 * k, 'ink', 1);
  S.poly([X(0), Y(28) + b, X(10), Y(25) + b, X(10), Y(32) + b, X(1), Y(31) + b], 'ink', 1);
  S.tri(X(10), Y(21) + b, X(14), Y(13) + b, X(16), Y(22) + b, 'ink', 1);
  teeth(S, X(1), Y(30) + b, Math.round(4 * k), 1, 'pale', 2);
  for (const [dx, dy] of [[8, 24], [11, 23], [9, 27], [13, 26]]) eye(S, X(dx), Y(dy) + b, 'glowV', f, 1);
  halo(S, X(10), Y(25) + b, Math.round(6 * k), 'glowV');
  if (k > 1) { for (let i = 0; i < 5; i++) S.line(X(18) + i * 3, Y(20) + b, X(18) + i * 3 + 1, Y(14) + b - (i % 2) * 2, 'bone', 3); } // alpha's bone spines
}
