// Act I — the Mirewood. Creatures face left. Canvas sizes: s 36, m 50, l 64, xl 96 (feet on the bottom rows).
import { BR, SW, FL, blink, hrand, shadow, eye, eyes, halo, fur, teeth, drape, plate, skull, tendril, spots, cracks, flame, motes, jointLimb } from './kit.js';

export const FOES1 = {
  mossling(S, f) {
    const b = BR[f], r = hrand('moss1');
    shadow(S, 18, 34, 11);
    // stubby root feet
    S.limb(12, 28, 10, 34, 2, 1.5, 'bark'); S.limb(24, 28, 26, 34, 2, 1.5, 'bark');
    // lumpy moss body made of clumps
    S.oval(18, 22 + b, 11, 9 - b * 0.5, 'moss');
    S.oval(12, 18 + b, 6, 5, 'moss'); S.oval(24, 17 + b, 6, 6, 'leaf'); S.oval(18, 13 + b, 6, 4, 'moss');
    fur(S, 8, 25 + b, 28, 25 + b, 4, 'moss', r, 0, 1);
    spots(S, 18, 18 + b, 9, 7, 7, 'leaf', r, 4);
    // tiny flowers and a dewdrop
    S.px(13, 14 + b, 'rose', 4); S.px(25, 13 + b, 'glowY', 3); S.px(22, 24 + b, 'fungus', 4);
    // hollow face with glowing eyes and an open mouth (hungry for warmth)
    S.oval(14, 20 + b, 5, 3.5, 'ink', 0);
    eyes(S, 12, 19 + b, 4, 'glowG', f, 1);
    S.rect(13, 22 + b, 3, 1, 'ink', 1);
    // reaching twig arm
    S.limb(8, 22 + b, 3, 19 + SW[f], 1.5, 1, 'bark'); S.line(3, 19 + SW[f], 1, 17 + SW[f], 'bark'); S.line(3, 19 + SW[f], 1, 21, 'bark');
  },

  gloom_moth(S, f) {
    const up = [0, 1, 2, 3, 2, 1, 0, -1][f], r = hrand('moth1');
    shadow(S, 18, 35, 7);
    const cy = 16 + Math.round(up / 2);
    // four wings (back pair darker), beating
    const wing = (dir, back) => {
      const lift = back ? -up : up, x0 = 18;
      S.poly([x0, cy - 1, x0 + dir * 15, cy - 9 - lift, x0 + dir * 17, cy + 1 - lift, x0 + dir * 4, cy + 3], back ? 'violet' : 'plum', back ? 1 : undefined);
      if (!back) {
        S.circ(x0 + dir * 11, cy - 3 - lift, 2.5, 'glowY', 2); S.px(x0 + dir * 11, cy - 3 - lift, 'ink', 0); // eye-spot
        S.line(x0 + dir * 3, cy, x0 + dir * 15, cy - 8 - lift, 'plum', 1);
        S.px(x0 + dir * 16, cy - lift, 'pale', 4);
      }
      S.poly([x0, cy + 2, x0 + dir * 9, cy + 10 - lift * 0.4, x0 + dir * 5, cy + 4], back ? 'violet' : 'plum', back ? 1 : 2);
    };
    wing(-1, true); wing(1, true); wing(-1, false); wing(1, false);
    // fuzzy body
    S.oval(18, cy + 3, 2.5, 6, 'ash');
    for (let i = 0; i < 5; i++) S.rect(16, cy + i * 2, 5, 1, 'ash', i % 2 ? 1 : 3);
    S.oval(17, cy - 4, 3, 2.5, 'pale');
    fur(S, 15, cy - 2, 21, cy - 2, 1.5, 'pale', r, 0, 3);
    // feathered antennae
    S.line(16, cy - 6, 11, cy - 11, 'ash'); S.line(19, cy - 6, 23, cy - 11, 'ash');
    S.px(12, cy - 10, 'pale', 3); S.px(22, cy - 10, 'pale', 3);
    eyes(S, 15, cy - 4, 3, 'glowR', f);
    // drifting dust
    motes(S, 6, cy + 4, 24, 14, 4, 'glowY', f, 3);
  },

  thornhound(S, f) {
    const b = BR[f], r = hrand('hound1'), tl = SW[f];
    shadow(S, 26, 48, 18);
    // far legs
    S.limb(34, 36, 36, 47, 2.5, 2, 'bark', 1); S.limb(16, 34, 13, 47, 2.5, 2, 'bark', 1);
    // body: lean, low, ribs showing
    S.oval(28, 32 + b * 0.5, 15, 8, 'bark');
    S.oval(30, 35 + b * 0.5, 10, 4, 'bark', 1);
    for (let i = 0; i < 4; i++) S.line(24 + i * 3, 30, 25 + i * 3, 37, 'bark', 1);
    // briar fur along the spine — thorny spikes
    for (let i = 0; i < 12; i++) { const x = 15 + i * 2.6, y = 25 + b * 0.5 + Math.abs(i - 6) * 0.3; S.line(x, y, x + 1.5, y - 4 - (i % 3), 'bark', 3); S.px(x + 2, y - 5 - (i % 3), 'bone', 4); }
    fur(S, 16, 37, 38, 38, 3, 'bark', r, 0, 1);
    // tail of brambles
    S.limb(42, 30, 47, 23 + tl, 2, 1, 'bark'); S.line(45, 26 + tl, 48, 26 + tl, 'bone'); S.line(46, 24 + tl, 44, 21 + tl, 'bone');
    // near legs with paws
    S.limb(20, 36, 18, 47, 3, 2, 'bark'); S.limb(36, 36, 38, 47, 3, 2, 'bark');
    S.rect(15, 46, 5, 2, 'ink', 1); S.rect(36, 46, 5, 2, 'ink', 1);
    // head: long snarling muzzle, ears back
    S.oval(12, 28 + b, 7, 6, 'bark');
    S.poly([1, 30 + b, 9, 27 + b, 10, 34 + b, 2, 33 + b], 'bark');
    S.tri(13, 23 + b, 17, 17 + b, 18, 25 + b, 'bark'); S.px(16, 20 + b, 'rust', 3);
    S.px(1, 30 + b, 'ink', 0);
    teeth(S, 2, 32 + b, 4, 1, 'bone', 2);
    S.line(2, 34 + b, 8, 34 + b, 'blood', 1);
    eye(S, 9, 27 + b, 'glowR', f, 2);
    S.line(8, 26 + b, 11, 25 + b, 'ink', 0); // angry brow
    // drool
    if (f % 4 === 1) S.px(4, 35 + b, 'water', 4);
  },

  bog_wretch(S, f) {
    const b = BR[f], r = hrand('wretch1'), sw = SW[f];
    shadow(S, 26, 48, 15);
    S.oval(26, 47, 17, 2.5, 'water', 1); S.px(14, 46, 'water', 4); S.px(36, 47, 'water', 4); S.px(25, 46, 'water', 4);
    // hunched grey body leaning toward the hero, sunk into the bog
    S.oval(29, 36 + b, 11, 10, 'ash');
    S.oval(25, 27 + b, 10, 8, 'ash');
    S.poly([18, 46, 40, 46, 38, 38, 20, 38], 'ash', 1);
    for (let i = 0; i < 4; i++) S.line(23 + i * 3, 30 + b, 24 + i * 3, 37 + b, 'ash', 1); // ribs/spine bumps
    // weed hanging from shoulders and head, uneven lengths
    for (let i = 0; i < 16; i++) { const x = 15 + i * 1.7, y = 21 + b + Math.abs(i - 8) * 0.5; S.line(x, y, x + sw * 0.5, y + 5 + ((i * 7) % 9), i % 3 ? 'moss' : 'leaf'); }
    // head jutting forward, jaw hanging open
    S.oval(15, 22 + b, 6, 6, 'ash');
    S.oval(13, 23 + b, 4, 3.5, 'ink', 0);
    eyes(S, 11, 22 + b, 3, 'glowG', f);
    S.rect(11, 27 + b, 4, 3, 'ink', 0); S.px(11, 27 + b, 'bone', 3); S.px(14, 27 + b, 'bone', 3);
    fur(S, 10, 17 + b, 20, 17 + b, 5, 'moss', r, -1);
    // one long arm reaching, one dragging in the water
    jointLimb(S, [[19, 30 + b], [10, 34 + b], [4, 29 + sw]], 2.4, 1.4, 'ash');
    for (let k = 0; k < 3; k++) S.line(4, 29 + sw, 1, 26 + k * 2 + sw, 'bone');
    jointLimb(S, [[34, 32 + b], [40, 40], [38, 46]], 2.4, 1.6, 'ash');
    S.circ(27, 33 + b, 1.5, 'rust'); S.line(23, 28 + b, 27, 32 + b, 'iron'); // drowned medallion
    S.px(10, 36 + ((f * 2) % 8), 'water', 3); S.px(31, 30 + ((f * 3) % 10), 'water', 3);
  },

  lanternjaw(S, f) {
    const b = BR[f], r = hrand('lj1'), lure = SW[f];
    shadow(S, 34, 62, 26);
    // squat toad body, warty, wide
    S.oval(36, 46 + b * 0.5, 25, 15, 'moss');
    S.oval(38, 52 + b * 0.5, 19, 8, 'sand', 2); // pale belly
    for (let i = 0; i < 5; i++) S.line(26 + i * 6, 48, 27 + i * 6, 58, 'sand', 3);
    spots(S, 40, 40 + b, 18, 9, 16, 'moss', r, 4);
    spots(S, 42, 42 + b, 16, 8, 7, 'rust', r, 2);
    // back legs folded
    S.oval(54, 54, 9, 7, 'moss'); S.limb(50, 60, 60, 61, 2.5, 2, 'moss'); S.rect(56, 61, 7, 1, 'moss', 1);
    // front legs splayed
    S.limb(22, 52, 17, 61, 3, 2.5, 'moss'); for (let k = 0; k < 3; k++) S.line(17, 61, 13 + k * 3, 62, 'moss');
    // huge head and jaw (mouth slightly open, teeth)
    S.oval(20, 40 + b, 15, 11, 'moss');
    S.poly([5, 44 + b, 34, 44 + b, 30, 50 + b, 8, 50 + b], 'moss', 1);
    S.rect(7, 44 + b, 24, 2, 'ink', 0);
    S.rect(9, 46 + b, 20, 2, 'blood', 2);
    teeth(S, 8, 44 + b, 11, 1, 'bone', 2);
    teeth(S, 9, 47 + b, 10, -1, 'bone', 2);
    // bulging eyes on top
    S.circ(15, 31 + b, 4, 'moss'); S.circ(26, 30 + b, 4, 'moss');
    eye(S, 14, 30 + b, 'glowY', f, 2); eye(S, 25, 29 + b, 'glowY', f, 2);
    // the lure: a stalk from the forehead ending in a warm lit window ("home")
    S.line(20, 30 + b, 16, 18, 'moss'); S.line(16, 18, 8 + lure, 10, 'moss');
    S.line(8 + lure, 10, 6 + lure, 14, 'iron');
    halo(S, 6 + lure, 17, 6, 'glowY');
    S.rect(3 + lure, 14, 7, 7, 'wood'); S.tri(2 + lure, 14, 6 + lure, 10, 10 + lure, 14, 'wood');
    S.rect(5 + lure, 16, 3, 3, 'glowY', FL[f]); S.px(6 + lure, 17, 'wood', 1);
  },

  rotcap(S, f) {
    const b = BR[f], r = hrand('rot1'), sw = SW[f];
    shadow(S, 32, 62, 18);
    // shambling legs (the old body, rotting cloth)
    S.limb(26, 46, 23, 61, 3.5, 3, 'cloth'); S.limb(38, 46, 41, 61, 3.5, 3, 'cloth');
    S.rect(20, 60, 6, 2, 'bark'); S.rect(39, 60, 6, 2, 'bark');
    // torso hunched under the weight of the cap
    drape(S, 32, 30 + b, 18, 22, 49, 'cloth', r, sw * 0.5);
    S.rect(26, 38 + b, 12, 2, 'rust'); // belt
    // fungal growths bursting from the body
    for (let i = 0; i < 6; i++) { const x = 25 + i * 3, y = 34 + (i % 3) * 4 + b; S.oval(x, y, 1.8, 1.2, 'fungus', 3); }
    // dangling arms, one ends in mycelium tendrils
    jointLimb(S, [[24, 32 + b], [18, 42 + b], [16, 50 + sw]], 2.5, 1.8, 'pale');
    tendril(S, 16, 50 + sw, 7, 1.7, 0.08, 1, 'bone', 3);
    tendril(S, 15, 50 + sw, 6, 2.2, -0.05, 0.8, 'bone', 3);
    jointLimb(S, [[40, 32 + b], [45, 42 + b], [46, 49]], 2.5, 1.8, 'pale');
    // the head is gone — a huge cap in its place, gills below
    S.oval(32, 22 + b, 22, 11, 'rust');
    S.oval(28, 16 + b, 12, 5, 'rust', 3);
    S.oval(32, 30 + b, 19, 3, 'rust', 0);
    for (let i = 0; i < 14; i++) S.line(15 + i * 2.5, 29 + b, 32 + (15 + i * 2.5 - 32) * 0.4, 32 + b, 'sand', 1);
    spots(S, 32, 19 + b, 18, 7, 12, 'bone', r, 4);
    // remnant face peeking under the cap
    S.oval(31, 33 + b, 4, 3, 'pale', 3);
    eyes(S, 29, 33 + b, 3, 'glowP', f);
    // spore puffs
    motes(S, 10, 8, 44, 16, 6, 'glowP', f, 5);
  },

  hollow_pilgrim(S, f) {
    const b = BR[f], r = hrand('pil1'), sw = SW[f];
    shadow(S, 26, 48, 13);
    // walking staff with a sunken-shrine charm
    S.line(9, 6, 12, 48, 'bark', undefined, 2);
    S.circ(9, 6, 2, 'bark'); S.line(9, 8, 9, 13, 'iron'); S.oval(9, 14, 2, 2.5, 'brass');
    // robe: long, tattered, wind-blown
    drape(S, 27, 14 + b, 14, 24, 47, 'sand', r, sw);
    S.poly([20, 14 + b, 34, 14 + b, 30, 26 + b, 24, 26 + b], 'sand', 3);
    S.line(22, 28 + b, 33, 30 + b, 'wood');
    // pack on the back with a bedroll
    S.rect(32, 16 + b, 8, 12, 'wood'); S.oval(36, 15 + b, 5, 2.5, 'cloth');
    // arm holding the staff
    S.limb(23, 20 + b, 12, 24 + b, 2, 1.5, 'sand'); S.circ(11, 24 + b, 1.5, 'pale');
    // deep hood with nothing inside but two dim lights
    S.oval(25, 10 + b, 7, 7, 'sand');
    S.poly([18, 12 + b, 26, 3 + b, 32, 12 + b], 'sand');
    S.oval(23, 12 + b, 4, 4.5, 'ink', 0);
    eyes(S, 21, 12 + b, 3, 'glowB', f);
    // prayer beads swinging
    for (let i = 0; i < 5; i++) S.px(27 + i, 22 + b + Math.round(Math.sin(i + f * 0.8)), i === 2 ? 'gold' : 'bone', 3);
  },

  antlered_thing(S, f) {
    const b = BR[f], r = hrand('ant1'), sw = SW[f];
    shadow(S, 32, 62, 22);
    // long thin legs, backwards-jointed
    jointLimb(S, [[26, 40], [22, 50], [25, 61]], 3, 2, 'ink');
    jointLimb(S, [[40, 40], [44, 50], [41, 61]], 3, 2, 'ink');
    // emaciated dark body wrapped in rags and fur
    S.oval(33, 34 + b, 13, 12, 'ink', 1);
    drape(S, 33, 26 + b, 24, 28, 44, 'cloth', r, sw * 0.5);
    fur(S, 21, 26 + b, 45, 26 + b, 6, 'ash', r, 0, 1);
    for (let i = 0; i < 5; i++) S.line(28 + i * 2.5, 31 + b, 28 + i * 2.5, 38 + b, 'bone', 2); // ribs showing through
    // very long arms, claws to the ground
    jointLimb(S, [[23, 28 + b], [13, 38 + b], [9, 52 + sw]], 2.5, 1.5, 'ink');
    for (let k = 0; k < 4; k++) S.line(9, 52 + sw, 4 + k * 2, 58 + sw, 'bone');
    jointLimb(S, [[43, 28 + b], [52, 38 + b], [54, 50]], 2.5, 1.5, 'ink');
    for (let k = 0; k < 3; k++) S.line(54, 50, 52 + k * 3, 56, 'bone');
    // stag skull mask
    skull(S, 31, 18 + b, 2.2, 'bone', 'glowR', f);
    S.poly([26, 22 + b, 36, 22 + b, 33, 30 + b, 29, 30 + b], 'bone');
    S.px(30, 29 + b, 'ink', 0); S.px(32, 29 + b, 'ink', 0);
    cracks(S, 25, 12 + b, 12, 10, 3, 'bone', r);
    // something dark seeps from under the mask
    S.line(29, 31 + b, 28, 34 + b + (f % 4 === 2 ? 1 : 0), 'blood', 2);
    // wide antlers with tattered hanging cloth strips
    const ant = (dir) => {
      S.line(31 + dir * 4, 13 + b, 31 + dir * 16, 1 + b, 'bone', undefined, 2);
      S.line(31 + dir * 9, 8 + b, 31 + dir * 18, 9 + b, 'bone');
      S.line(31 + dir * 12, 5 + b, 31 + dir * 10, 0 + b, 'bone');
      S.line(31 + dir * 15, 9 + b, 31 + dir * 15, 15 + b + sw, 'cloth', 3);
    };
    ant(-1); ant(1);
  },

  mire_knight(S, f) {
    const b = BR[f], r = hrand('mk1');
    shadow(S, 32, 62, 20);
    // armored legs, greaves crusted with mud
    plate(S, 24, 46, 6, 15, 'iron'); plate(S, 35, 46, 6, 15, 'iron');
    S.rect(23, 58, 8, 4, 'bark'); S.rect(34, 58, 8, 4, 'bark');
    // tabard, torn and weed-hung
    drape(S, 32, 30 + b, 18, 20, 50, 'teal', r, SW[f] * 0.4);
    S.rect(30, 34 + b, 4, 10, 'gold', 2); S.rect(28, 37 + b, 8, 2, 'gold', 2); // faded sun sigil
    // breastplate + pauldrons
    plate(S, 23, 22 + b, 18, 10, 'iron');
    S.oval(21, 23 + b, 5, 4, 'iron'); S.oval(43, 23 + b, 5, 4, 'iron');
    S.px(20, 21 + b, 'iron', 4); S.px(42, 21 + b, 'iron', 4);
    cracks(S, 23, 22 + b, 18, 10, 3, 'iron', r);
    // weed and barnacles growing on the armor
    fur(S, 17, 25 + b, 25, 25 + b, 4, 'moss', r, 0);
    spots(S, 40, 26 + b, 4, 3, 3, 'bone', r, 3);
    // great helm with visor slit, plume rotted to strands
    plate(S, 26, 8 + b, 12, 13, 'iron');
    S.oval(32, 8 + b, 6, 3, 'iron');
    S.rect(27, 13 + b, 10, 2, 'ink', 0);
    eye(S, 29, 13 + b, 'glowB', f, 1); eye(S, 33, 13 + b, 'glowB', f, 1);
    for (let i = 0; i < 5; i++) S.line(32 + i, 5 + b, 36 + i * 2, 12 + b + i, 'rust', 1);
    // tower shield (left, toward the hero) and a long spear
    S.line(46, 0, 46, 61, 'wood', undefined, 2); S.tri(44, 3, 46, -3, 48, 3, 'iron');
    S.limb(42, 28 + b, 46, 34 + b, 2.5, 2, 'iron');
    S.poly([8, 22 + b, 22, 22 + b, 22, 48 + b, 15, 54 + b, 8, 48 + b], 'iron');
    S.poly([10, 24 + b, 20, 24 + b, 20, 47 + b, 15, 52 + b, 10, 47 + b], 'teal');
    S.circ(15, 35 + b, 3, 'gold', 2); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; S.px(15 + Math.cos(a) * 5, 35 + b + Math.sin(a) * 5, 'gold', 2); }
    S.rect(8, 22 + b, 14, 1, 'iron', 4);
    spots(S, 13, 44 + b, 4, 4, 3, 'moss', r, 3);
  },

  willow_wight(S, f) {
    const b = BR[f], r = hrand('ww1'), sw = SW[f];
    shadow(S, 32, 62, 20);
    // roots spreading into the ground
    for (let i = 0; i < 7; i++) S.line(32, 52, 18 + i * 5, 62, 'bark', 2);
    // twisted trunk body
    S.poly([24, 58, 40, 58, 37, 26, 27, 26], 'bark');
    for (let y = 28; y < 58; y += 3) S.line(27 + (y % 6 ? 1 : 0), y, 37, y + 2, 'bark', 1);
    // weeping face in the bark
    S.oval(31, 34, 6, 7, 'ink', 0);
    eyes(S, 28, 32, 5, 'glowB', f, 2);
    S.line(29, 34, 28, 41 + (f % 4), 'glowB', 2); S.line(34, 34, 35, 40 + ((f + 2) % 4), 'glowB', 2); // tears
    S.oval(31, 39, 2, 1.5, 'ink', 1);
    // canopy: drooping strands of willow, swaying
    S.oval(32, 16 + b, 20, 10, 'leaf');
    S.oval(28, 11 + b, 11, 5, 'leaf', 3);
    for (let i = 0; i < 18; i++) { const x = 13 + i * 2.2; S.line(x, 18 + b, x + sw - 1 + (i % 2), 30 + b + (i % 4) * 4 + (i > 4 && i < 13 ? 6 : 0), i % 3 ? 'leaf' : 'moss'); }
    // grasping branch arms
    jointLimb(S, [[26, 30], [14, 26 + sw], [5, 30 + sw]], 2.5, 1, 'bark');
    for (let k = 0; k < 3; k++) S.line(5, 30 + sw, 1, 26 + k * 3 + sw, 'bark');
    jointLimb(S, [[38, 30], [50, 24], [57, 28 - sw]], 2.5, 1, 'bark');
    // glowing seed pods
    S.circ(16, 22 + b, 1.5, 'glowB', FL[f]); S.circ(46, 21 + b, 1.5, 'glowB', FL[(f + 3) % 8]);
  },

  whipling(S, f) {
    const sw = SW[f], b = BR[f], r = hrand('whip1');
    shadow(S, 18, 34, 9);
    // a coil of whip-like willow shoots on a bulb root
    S.oval(18, 29, 7, 5, 'bark');
    S.oval(18, 31, 6, 2, 'bark', 1);
    for (let i = 0; i < 4; i++) S.line(13 + i * 3, 33, 12 + i * 3.5, 35, 'bark', 1);
    // whips, curling
    tendril(S, 14, 26, 18, -1.9 + sw * 0.05, -0.08, 1.4, 'leaf');
    tendril(S, 20, 25, 16, -1.3 - sw * 0.05, 0.06, 1.3, 'moss');
    const [tx, ty] = tendril(S, 17, 26, 20, -2.4 + sw * 0.08, 0.1, 1.5, 'leaf');
    S.px(tx, ty, 'glowG', 3);
    for (let i = 0; i < 6; i++) S.px(10 + i * 3, 12 + (i * 7) % 12, 'leaf', 4); // leaves on the whips
    // eye in the bulb
    S.oval(17, 28 + b, 3, 2, 'ink', 0); eye(S, 16, 28 + b, 'glowR', f, 2);
    spots(S, 18, 29, 5, 3, 3, 'moss', r, 3);
  },

  sporeling(S, f) {
    const b = BR[f], r = hrand('spl1');
    shadow(S, 18, 34, 9);
    S.limb(14, 28, 13, 34, 1.8, 1.4, 'bone'); S.limb(22, 28, 23, 34, 1.8, 1.4, 'bone');
    S.oval(18, 25 + b, 6, 6, 'pale');
    S.oval(18, 16 + b, 11, 7, 'fungus');
    S.oval(15, 13 + b, 5, 2.5, 'fungus', 4);
    S.oval(18, 21 + b, 9, 2, 'fungus', 0);
    spots(S, 18, 15 + b, 9, 4, 5, 'bone', r, 4);
    S.oval(16, 25 + b, 3, 2.5, 'ink', 0); eyes(S, 14, 24 + b, 3, 'glowP', f);
    S.px(16, 27 + b, 'ink', 1);
    S.limb(12, 24 + b, 8, 22 + SW[f], 1.3, 1, 'pale'); S.limb(24, 24 + b, 27, 27, 1.3, 1, 'pale');
    motes(S, 8, 2, 22, 10, 3, 'glowP', f, 2);
  },
};
