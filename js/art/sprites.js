// Hero and monster sprites, drawn in code. Each recipe draws one animation frame f (0..3).
// Heroes face right; monsters face left. f%2 = breath offset, f===2 = blink.
import { frames, hrand } from './px.js';
import { NF } from './kit.js';
import { FOES1 } from './foes1.js';
import { FOES2 } from './foes2.js';
import { FOES3 } from './foes3.js';
import { HEROES2, HERO_SIZE } from './heroes.js';

const SIZES = { s: [36, 36], m: [50, 50], l: [64, 64], xl: [96, 96], hero: HERO_SIZE, thrall: [24, 24] };
const OLD = { s: 34, m: 46, l: 58, xl: 84 };
// legacy 4-frame recipes on the 8-frame clock: breathe on 2..5, blink once
const LEGACY = [0, 0, 1, 3, 1, 1, 0, 2];
export const sizeOf = (k) => SIZES[k] || SIZES.m;

// ---------- shared bits ----------
function eyes(S, x, y, ramp = 'glowY', gap = 3, f = 0, size = 1) {
  if (f === 2) { S.px(x, y, 'ink', 1); S.px(x + gap, y, 'ink', 1); return; }
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) { S.px(x + i, y + j, ramp, 3); S.px(x + gap + i, y + j, ramp, 3); }
}
function thorns(S, cx, cy, rx, ry, n, ramp, rnd) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    const ox = Math.cos(a) * 3, oy = Math.sin(a) * 3;
    S.line(x, y, x + ox, y + oy, ramp);
  }
}
function shadow(S, cx, y, rx) { S.oval(cx, y, rx, 1.6, 'ink', 0); }

// ================= HEROES =================
const HEROES = {
  hexwife(S, f) {
    const b = f % 2;
    shadow(S, 25, 55, 14);
    // staff
    S.line(9, 14, 11, 55, 'bark', undefined, 2);
    S.circ(9, 12, 2.5, 'bark'); S.px(9, 12, 'glowG', 3);
    // skirt
    S.poly([13, 55, 37, 55, 33, 36, 17, 36], 'cloth');
    // shawl mass
    S.oval(24, 33 - b * 0.5, 14, 11, 'moss');
    S.poly([9, 40, 39, 40, 35, 25, 13, 25], 'moss');
    const r = hrand('hexwife');
    thorns(S, 24, 32 - b * 0.5, 14, 10, 14, 'bark', r);
    for (let i = 0; i < 6; i++) S.px(14 + i * 4, 37 + (i % 2), 'leaf', 3);
    // hood + face
    S.oval(28, 19 - b, 7, 7, 'cloth');
    S.oval(30, 21 - b, 4, 4.5, 'pale');
    S.px(29, 24 - b, 'pale', 1); S.px(31, 25 - b, 'ink', 1);
    eyes(S, 29, 20 - b, 'glowG', 3, f);
    // antler crown
    S.line(25, 13 - b, 22, 5 - b, 'bark'); S.line(23, 8 - b, 19, 6 - b, 'bark'); S.line(22, 5 - b, 23, 2 - b, 'bark');
    S.line(31, 13 - b, 35, 5 - b, 'bark'); S.line(34, 8 - b, 38, 6 - b, 'bark'); S.line(35, 5 - b, 34, 2 - b, 'bark');
    // arm + witch jar
    S.limb(31, 30 - b, 39, 31 - b, 2, 1.6, 'cloth');
    S.rect(38, 27 - b, 6, 7, f % 2 ? 'glowG' : 'glowG', f % 2 ? 2 : 3);
    S.rect(39, 25 - b, 4, 2, 'bark');
    S.px(40, 29 - b, 'white', 3);
    S.px(40, 31 - b, 'leaf', 4);
  },
  bellmonk(S, f) {
    const b = f % 2;
    shadow(S, 25, 55, 15);
    // bell on back
    S.poly([6, 40, 20, 40, 18, 22, 8, 22], 'brass');
    S.oval(13, 22, 5, 3, 'brass');
    S.rect(5, 39, 17, 2, 'brass', 1);
    S.px(13, 42, 'iron');
    // robe
    S.poly([12, 55, 40, 55, 36, 28, 16, 28], 'rust');
    S.rect(15, 43, 22, 2, 'gold');
    S.oval(26, 30 - b * 0.5, 10, 6, 'rust');
    // rope belt
    S.line(17, 38, 35, 38, 'sand');
    // head (shaved)
    S.oval(28, 18 - b, 6, 6.5, 'skin');
    S.px(31, 21 - b, 'skin', 1);
    eyes(S, 29, 18 - b, 'ink', 3, f === 2 ? 2 : 9);
    S.px(29, 18 - b, 'ink', 0); S.px(32, 18 - b, 'ink', 0);
    S.line(26, 14 - b, 31, 14 - b, 'ember', 3); // tilak line
    // beard
    S.poly([25, 22 - b, 32, 22 - b, 30, 27 - b, 27, 27 - b], 'bone');
    // arms in mudra
    S.limb(34, 32 - b, 39, 27 - b, 2.2, 1.8, 'rust');
    S.circ(39, 26 - b, 1.8, 'skin');
    // orbiting glyphs
    const a = (f / 4) * Math.PI * 2;
    const g = [['moss', 0], ['glowB', 2.1], ['glowR', 4.2]];
    for (const [ramp, off] of g) { const x = 26 + Math.cos(a + off) * 17, y = 26 + Math.sin(a + off) * 6; S.circ(x, y, 1.4, ramp === 'moss' ? 'glowG' : ramp, 3); }
  },
  gravecaller(S, f) {
    const b = f % 2;
    shadow(S, 25, 55, 13);
    // spade
    S.line(36, 8, 36, 50, 'wood', undefined, 2);
    S.poly([32, 50, 40, 50, 39, 56, 33, 56], 'iron');
    S.rect(33, 7, 7, 2, 'wood');
    // coat
    S.poly([15, 55, 33, 55, 31, 26, 18, 26], 'slate');
    S.poly([15, 55, 21, 55, 21, 30, 17, 30], 'ink');
    // bone charms
    for (let i = 0; i < 4; i++) S.px(19 + i * 3, 36 + (i % 2), 'bone', 3);
    // head: long hair, pale face
    S.oval(24, 17 - b, 6, 7, 'ink');
    S.oval(26, 18 - b, 4, 5, 'pale');
    S.poly([18, 16 - b, 21, 16 - b, 21, 32 - b, 17, 30 - b], 'ink');
    eyes(S, 25, 18 - b, 'glowB', 3, f);
    S.px(27, 22 - b, 'rose', 1);
    // arm to spade
    S.limb(29, 29 - b, 35, 30 - b, 2, 1.6, 'slate');
    // soul lantern in left hand
    S.limb(19, 30 - b, 13, 35 - b, 1.8, 1.5, 'slate');
    S.line(12, 35 - b, 12, 38 - b, 'iron');
    S.rect(9, 38 - b, 6, 7, 'iron');
    S.rect(10, 39 - b, 4, 5, 'glowB', f % 2 ? 2 : 3);
  },
  twiceborn(S, f) {
    const b = f % 2;
    shadow(S, 25, 55, 13);
    // gown (split)
    S.poly([14, 55, 36, 55, 32, 28, 18, 28], 'pale');
    S.poly([25, 55, 36, 55, 32, 28, 25, 28], 'violet');
    // halo (cracked mirror)
    S.circ(25, 15 - b, 10, 'glowY', 2);
    S.circ(25, 15 - b, 8.5, null);
    for (let y = 0; y < 30; y++) for (let x = 25; x < 40; x++) if (S.get(x, y) && y < 26) S.px(x, y, 'glowV', 2);
    S.line(26, 4 - b, 23, 9 - b, 'white', 3);
    // head
    S.oval(25, 17 - b, 5, 6, 'pale');
    S.oval(27.5, 17 - b, 2.6, 6, 'violet');
    eyes(S, 23, 17 - b, 'glowY', 0, f);
    if (f !== 2) S.px(28, 17 - b, 'glowV', 4);
    // hair
    S.poly([19, 12 - b, 25, 9 - b, 25, 30 - b, 19, 26 - b], 'gold');
    S.poly([25, 9 - b, 31, 12 - b, 31, 26 - b, 25, 30 - b], 'ink');
    // arms: left holds light, right holds shadow shard
    S.limb(18, 31 - b, 12, 35 - b, 1.8, 1.5, 'pale');
    S.circ(11, 36 - b, 2.2, 'glowY', 3);
    S.limb(32, 31 - b, 38, 34 - b, 1.8, 1.5, 'violet');
    S.tri(37, 30 - b, 42, 33 - b, 38, 38 - b, 'glowV', 2);
  },
  diviner(S, f) {
    const b = f % 2;
    shadow(S, 25, 55, 15);
    // squat robe with fetishes
    S.oval(25, 44, 14, 11, 'plum');
    S.rect(12, 44, 26, 11, 'plum');
    const r = hrand('div');
    for (let i = 0; i < 7; i++) { const x = 13 + i * 4; S.line(x, 36, x, 41 + (i % 3), 'sand'); S.px(x, 42 + (i % 3), i % 2 ? 'bone' : 'gold', 3); }
    // bird skull hood
    S.oval(26, 26 - b, 10, 8, 'cloth');
    S.oval(28, 23 - b, 7, 5.5, 'bone');
    S.poly([33, 22 - b, 44, 25 - b, 33, 27 - b], 'bone');
    S.px(43, 25 - b, 'bone', 1);
    S.circ(30, 22 - b, 1.8, 'ink', 0);
    if (f !== 2) S.px(30, 22 - b, 'glowP', 3);
    // feathers
    for (let i = 0; i < 5; i++) S.line(17 + i * 2, 20 - b, 14 + i * 2, 12 - b + (i % 2), 'ink');
    // hands with bones
    S.limb(32, 38 - b, 39, 36 - b, 2, 1.7, 'plum');
    S.circ(40, 36 - b, 2, 'skin');
    S.rect(41, 33 - b - (f % 2), 2, 2, 'bone', 4); S.rect(43, 35 - b + (f % 2), 2, 2, 'bone', 4);
    r();
  },
};

// ================= THRALLS =================
const THRALL_ART = {
  skel(S, f) { const b = f % 2; S.circ(12, 7 - b, 4, 'bone'); S.px(10, 7 - b, 'glowB', 3); S.px(13, 7 - b, 'glowB', 3); S.rect(11, 11 - b, 3, 7, 'bone'); for (let i = 0; i < 3; i++) S.line(8, 12 + i * 2 - b, 16, 12 + i * 2 - b, 'bone'); S.line(11, 18, 9, 23, 'bone'); S.line(13, 18, 15, 23, 'bone'); S.line(16, 12 - b, 19, 17, 'iron'); },
  ghoul(S, f) { const b = f % 2; S.oval(12, 14 - b, 7, 6, 'teal'); S.oval(15, 9 - b, 4, 4, 'teal'); S.px(16, 8 - b, 'glowR', 3); S.px(18, 10 - b, 'bone', 4); S.limb(16, 15, 20, 21, 1.5, 1, 'teal'); S.limb(8, 17, 7, 23, 1.6, 1.2, 'teal'); S.limb(13, 18, 14, 23, 1.6, 1.2, 'teal'); },
  wisp(S, f) { const b = f % 2; S.circ(12, 11 - b, 5, 'glowB', 2); S.circ(12, 10 - b, 3, 'glowB', 3); S.tri(8, 13 - b, 16, 13 - b, 12 - (f % 2 ? 2 : -2), 22, 'glowB', 1); S.px(11, 10 - b, 'white', 4); S.px(13, 10 - b, 'white', 4); },
  rat(S, f) { const b = f % 2; S.oval(12, 17, 6, 3.5 - b * 0.5, 'ash'); S.oval(17, 15, 3, 2.5, 'ash'); S.px(19, 14, 'glowR', 3); S.line(6, 17, 2, 14 + b, 'rose'); S.px(16, 12, 'rose', 3); },
  colossus(S, f) { const b = f % 2; S.oval(12, 13 - b, 9, 9, 'bone'); S.circ(12, 6 - b, 4, 'bone'); S.px(10, 6 - b, 'glowB', 3); S.px(13, 6 - b, 'glowB', 3); for (let i = 0; i < 4; i++) S.line(5, 10 + i * 3 - b, 19, 10 + i * 3 - b, 'bone', 1); S.limb(4, 12, 2, 21, 2, 2, 'bone'); S.limb(20, 12, 22, 21, 2, 2, 'bone'); },
};

// ================= MONSTERS =================
// Coordinates are within the sprite's size box. Monsters face LEFT.
const FOES = {
  // ---- Act I ----
  mossling(S, f) { const b = f % 2; shadow(S, 17, 31, 10); S.oval(17, 22 + b * 0.5, 11, 9 - b * 0.5, 'moss'); const r = hrand('moss'); for (let i = 0; i < 10; i++) S.px(8 + r() * 18, 15 + r() * 6, 'leaf', 4); S.oval(13, 13 + b, 3, 4, 'fungus'); S.oval(22, 12 + b, 4, 3, 'fungus'); S.px(22, 11 + b, 'fungus', 4); eyes(S, 11, 21, 'glowY', 5, f); S.rect(12, 26, 4, 1, 'ink', 0); },
  gloom_moth(S, f) { const w = f % 2 ? 2 : -1; S.poly([17, 15, 3, 6 + w, 2, 20, 15, 19], 'violet'); S.poly([17, 15, 31, 6 + w, 32, 20, 19, 19], 'violet'); S.circ(9, 12 + w * 0.5, 2.5, 'glowY', 2); S.circ(25, 12 + w * 0.5, 2.5, 'glowY', 2); S.oval(17, 18, 2.5, 7, 'cloth'); S.oval(17, 10, 2.5, 2.5, 'cloth'); eyes(S, 16, 10, 'glowR', 2, f); S.line(16, 8, 13, 3, 'cloth'); S.line(18, 8, 21, 3, 'cloth'); },
  thornhound(S, f) { const b = f % 2; shadow(S, 23, 43, 16); S.oval(25, 28 - b * 0.5, 13, 8, 'bark'); S.oval(11, 22 - b, 7, 6, 'bark'); S.poly([4, 22 - b, 8, 26 - b, 2, 27 - b], 'bark'); S.tri(9, 16 - b, 12, 10 - b, 14, 17 - b, 'bark'); eyes(S, 7, 21 - b, 'glowR', 3, f); S.px(4, 25 - b, 'bone', 4); for (const x of [15, 20, 31, 36]) S.limb(x, 33, x - 1, 42, 2, 1.4, 'bark'); thorns(S, 26, 25, 13, 7, 16, 'moss', hrand('hound')); S.line(37, 25, 44, 18 + b, 'bark', undefined, 2); },
  bog_wretch(S, f) { const b = f % 2; shadow(S, 23, 44, 13); S.poly([12, 44, 34, 44, 30, 20 - b, 16, 20 - b], 'teal'); S.oval(20, 15 - b, 7, 7, 'teal'); S.oval(18, 16 - b, 5, 5, 'pale', 1); eyes(S, 16, 15 - b, 'glowY', 4, f); S.rect(16, 19 - b, 5, 1, 'ink', 0); S.limb(14, 24 - b, 6, 34, 2, 1.5, 'teal'); for (let i = 0; i < 3; i++) S.line(6 - i, 34, 4 - i * 2, 38, 'bone'); for (let i = 0; i < 6; i++) S.line(13 + i * 4, 44, 13 + i * 4, 38 + (i % 3), 'moss'); S.line(22, 8 - b, 30, 30, 'moss'); },
  lanternjaw(S, f) { const b = f % 2; shadow(S, 30, 55, 24); S.oval(32, 40 - b, 24, 15 + b, 'moss'); S.oval(32, 47, 20, 8, 'sand', 1); S.poly([8, 38, 30, 40, 8, 46], 'ink', 0); S.line(8, 42, 28, 42, 'blood', 2); eyes(S, 18, 27 - b, 'glowY', 14, f, 2); S.circ(19, 27 - b, 3.5, 'moss', 3); S.circ(33, 27 - b, 3.5, 'moss', 3); S.px(19, 27 - b, 'glowY', 3); S.px(33, 27 - b, 'glowY', 3); S.line(26, 25 - b, 18, 10, 'moss', undefined, 2); S.line(18, 10, 10, 8, 'moss'); S.circ(9, 10 + (f % 2), 3.5, 'glowY', f % 2 ? 2 : 3); S.px(9, 9 + (f % 2), 'white', 3); const r = hrand('toad'); for (let i = 0; i < 12; i++) S.px(20 + r() * 30, 30 + r() * 12, 'fungus', 3); },
  rotcap(S, f) { const b = f % 2; shadow(S, 29, 56, 16); S.poly([18, 56, 40, 56, 37, 28, 21, 28], 'pale'); S.oval(29, 22 - b, 22, 11, 'fungus'); S.oval(29, 26 - b, 18, 4, 'fungus', 1); const r = hrand('rot'); for (let i = 0; i < 9; i++) S.circ(12 + r() * 34, 16 + r() * 7 - b, 1.5, 'bone', 4); for (let i = 0; i < 8; i++) S.line(15 + i * 4, 28 - b, 15 + i * 4, 31 - b, 'fungus', 1); eyes(S, 22, 35, 'glowP', 6, f); S.limb(21, 36, 10, 46, 3, 2, 'pale'); S.limb(37, 36, 46, 47, 3, 2, 'pale'); S.oval(8, 48, 3, 3, 'pale'); },
  hollow_pilgrim(S, f) { const b = f % 2; shadow(S, 23, 44, 12); S.poly([13, 44, 33, 44, 29, 16, 17, 16], 'cloth'); S.oval(23, 12 - b, 7, 7, 'cloth'); S.oval(21, 13 - b, 4, 5, 'ink', 0); eyes(S, 19, 12 - b, 'glowY', 3, f); S.line(14, 22, 6, 30, 'cloth', undefined, 2); S.line(6, 30, 6, 36 + b, 'iron'); S.rect(4, 36 + b, 5, 5, 'brass'); S.px(6, 38 + b, 'glowY', 3); S.line(30, 6, 30, 44, 'wood', undefined, 2); S.circ(30, 5, 2, 'wood'); },
  antlered_thing(S, f) { const b = f % 2; shadow(S, 29, 56, 18); S.poly([16, 56, 42, 56, 40, 24 - b, 18, 24 - b], 'ink'); S.poly([18, 30, 40, 30, 44, 50, 14, 50], 'cloth'); S.oval(26, 18 - b, 8, 7, 'bone'); S.oval(22, 21 - b, 5, 4, 'bone'); S.circ(23, 17 - b, 2, 'ink', 0); S.circ(29, 17 - b, 2, 'ink', 0); if (f !== 2) { S.px(23, 17 - b, 'glowR', 3); S.px(29, 17 - b, 'glowR', 3); } const ant = (dir) => { const x0 = 26 + dir * 6, y0 = 12 - b; S.line(x0, y0, x0 + dir * 12, y0 - 10, 'bone', undefined, 2); S.line(x0 + dir * 6, y0 - 5, x0 + dir * 8, y0 - 12, 'bone'); S.line(x0 + dir * 10, y0 - 8, x0 + dir * 16, y0 - 9, 'bone'); S.line(x0 + dir * 12, y0 - 10, x0 + dir * 12, y0 - 16, 'bone'); }; ant(-1); ant(1); S.limb(18, 30, 8, 42, 2.5, 2, 'ink'); for (let i = 0; i < 3; i++) S.line(8 - i, 42, 5 - i * 2, 47, 'bone'); },
  mire_knight(S, f) { const b = f % 2; shadow(S, 29, 56, 17); S.poly([18, 56, 40, 56, 38, 22 - b, 20, 22 - b], 'iron'); S.rect(18, 36, 22, 3, 'rust'); S.oval(29, 14 - b, 8, 9, 'iron'); S.rect(22, 13 - b, 10, 2, 'ink', 0); if (f !== 2) S.rect(23, 13 - b, 8, 1, 'glowB', 2); S.line(29, 4 - b, 29, 1 - b, 'rust', undefined, 2); S.poly([6, 22, 18, 22, 18, 44, 12, 50, 6, 44], 'iron'); S.line(12, 25, 12, 45, 'brass'); S.line(8, 33, 16, 33, 'brass'); for (let i = 0; i < 6; i++) S.px(20 + i * 3, 30 + (i % 2) * 8, 'moss', 3); S.line(42, 18, 46, 52, 'iron', undefined, 2); },
  willow_wight(S, f) { const s = f % 2 ? 1 : 0; shadow(S, 29, 56, 16); S.poly([22, 56, 36, 56, 33, 18, 25, 18], 'bark'); S.oval(29, 14, 15, 9, 'leaf'); for (let i = 0; i < 14; i++) { const x = 15 + i * 2.1; S.line(x, 16, x - 1 + s, 32 + ((i * 7) % 12), 'leaf'); } S.oval(29, 26, 5, 6, 'pale', 1); eyes(S, 26, 25, 'glowB', 5, f); S.line(27, 27, 26, 33, 'glowB', 2); S.line(32, 27, 33, 33, 'glowB', 2); },
  whipling(S, f) { const s = f % 2; shadow(S, 17, 32, 8); S.line(17, 32, 17 - s, 12, 'bark', undefined, 3); S.line(17 - s, 12, 8, 6 + s * 2, 'leaf', undefined, 2); S.line(17 - s, 16, 26, 10 - s, 'leaf'); S.px(15 - s, 16, 'glowY', 3); S.px(18 - s, 16, 'glowY', 3); },
  sporemother(S, f) {
    // a fungal matriarch: vast spotted cap with ribbed gills, pale veiled body, many thin arms, spores drifting
    const b = f % 2, r = hrand('spm2');
    shadow(S, 42, 82, 32);
    // root-skirt spreading over the ground
    for (let i = 0; i < 12; i++) { const x = 24 + i * 3.4; S.line(x, 76, x + (i - 6) * 1.6, 82, 'bone', 1); }
    // body: tall pale stalk with a lace veil (ring) hanging from under the cap
    S.poly([31, 82, 53, 82, 49, 40, 35, 40], 'pale');
    for (let y = 46; y < 80; y += 4) S.line(35 - (y - 46) * 0.12, y, 49 + (y - 46) * 0.12, y + 1, 'pale', 1);
    S.poly([24, 40 - b, 60, 40 - b, 56, 52 - b, 28, 52 - b], 'bone', 3);
    for (let x = 26; x < 58; x += 3) { S.line(x, 52 - b, x + 1, 56 - b + ((x * 7) % 3), 'bone', 2); S.px(x + 1, 48 - b, 'bone', 1); }
    // face: hollow eyes and a slit mouth with dripping spores
    S.oval(42, 60, 8, 8, 'pale', 3);
    S.oval(38, 58, 2.5, 3, 'ink', 0); S.oval(46, 58, 2.5, 3, 'ink', 0);
    S.px(38, 58, 'glowP', 3 + (f === 2 ? -1 : 0)); S.px(46, 58, 'glowP', 3 + (f === 2 ? -1 : 0));
    S.line(39, 64, 45, 64, 'ink', 0); S.px(41, 65 + b, 'glowP', 2); S.px(44, 66 + b, 'glowP', 2);
    // thin arms, two per side, long fingers cradling sporelings
    for (let i = 0; i < 2; i++) {
      const y = 50 + i * 9;
      S.limb(34, y, 18 - i * 4, y + 6 - b, 2, 1.5, 'pale'); S.limb(18 - i * 4, y + 6 - b, 14 - i * 4, y + 14, 1.5, 1, 'pale');
      S.limb(50, y, 66 + i * 4, y + 6 + b, 2, 1.5, 'pale'); S.limb(66 + i * 4, y + 6 + b, 70 + i * 4, y + 14, 1.5, 1, 'pale');
    }
    S.oval(12, 72, 4, 3, 'fungus'); S.rect(11, 74, 2, 3, 'bone'); S.oval(72, 72, 4, 3, 'fungus'); S.rect(71, 74, 2, 3, 'bone');
    // the cap: wide dome, rim, gill ribs underneath, scattered warts
    S.oval(42, 26 - b, 38, 18, 'fungus');
    S.oval(42, 16 - b, 26, 8, 'fungus', 3);
    S.oval(42, 38 - b, 34, 5, 'fungus', 0);
    for (let i = 0; i < 22; i++) { const x = 10 + i * 3.1; S.line(x, 36 - b, 42 + (x - 42) * 0.55, 40 - b, 'rose', 1); }
    for (let i = 0; i < 16; i++) { const a = r() * Math.PI, d = 0.3 + r() * 0.65; const x = 42 + Math.cos(a) * 34 * d, y = 28 - b - Math.sin(a) * 15 * d; S.circ(x, y, 1.5 + r() * 1.8, 'bone', 4); S.px(x - 1, y - 1, 'white', 2); }
    // spores drifting up (animated positions)
    for (let i = 0; i < 9; i++) { const x = 6 + ((i * 17 + f * 5) % 72), y = 6 + ((i * 11 + f * 7) % 30); S.px(x, y, 'glowP', 2 + (i % 2)); }
  },
  sporeling(S, f) { const b = f % 2; shadow(S, 17, 31, 8); S.oval(17, 15 - b, 10, 6, 'fungus'); S.px(13, 12 - b, 'bone', 4); S.px(21, 13 - b, 'bone', 4); S.rect(13, 19, 8, 9, 'pale'); eyes(S, 14, 22, 'glowP', 4, f); },
  hollow_stag(S, f) {
    // a towering hollowed hart: torn pale hide over a lit ribcage, mossy mane, candle-lit antlers, facing left
    const b = f % 2, fl = f === 1 || f === 3 ? 1 : 0, r = hrand('stag2');
    shadow(S, 46, 82, 32);
    // back legs (far side, darker) then front legs
    for (const [x, lean] of [[60, 1], [70, 2]]) { S.limb(x, 58 - b, x + lean, 70, 3.5, 2.5, 'pale', 1); S.limb(x + lean, 70, x + lean - 1, 80, 2.5, 1.8, 'pale', 1); S.rect(x + lean - 3, 79, 4, 2, 'ink', 1); }
    // body: hide with ragged lower edge
    S.oval(50, 50 - b, 26, 14, 'pale');
    for (let x = 28; x < 74; x += 3) S.line(x, 58 - b, x + (r() - 0.5) * 2, 62 - b + r() * 3, 'pale');
    // hollow flank: ribs over a warm light
    S.oval(50, 51 - b, 15, 8, 'ink', 0);
    S.oval(50, 52 - b, 10, 5, 'glowY', 1 + fl);
    S.oval(50, 52 - b, 5, 2.5, 'glowY', 3);
    for (let i = 0; i < 6; i++) { const x = 38 + i * 4.6; S.line(x, 43 - b, x + 1, 59 - b, 'bone'); S.px(x, 43 - b, 'bone', 4); }
    S.line(36, 43 - b, 64, 43 - b, 'bone'); // spine ridge
    // mossy mane and hanging strips of hide
    for (let i = 0; i < 18; i++) { const x = 22 + i * 1.6, y = 36 - b + Math.sin(i) * 2; S.line(x, y, x - 1, y + 6 + (i % 4), i % 3 ? 'moss' : 'leaf'); }
    for (let i = 0; i < 5; i++) S.line(30 + i * 9, 60 - b, 31 + i * 9, 66 - b + (i % 2) * 2, 'moss');
    // front legs, jointed with hooves
    for (const [x, lean] of [[30, -1], [40, 0]]) { S.limb(x, 56 - b, x + lean, 69, 4, 3, 'pale'); S.limb(x + lean, 69, x + lean + 1, 80, 3, 2, 'pale'); S.px(x + lean, 69, 'bone', 4); S.rect(x + lean - 2, 79, 5, 2, 'ink', 1); }
    // tail tuft
    S.line(75, 44 - b, 80, 40 - b, 'pale'); S.line(80, 40 - b, 82, 43 - b, 'moss');
    // neck and skull head
    S.limb(30, 46 - b, 18, 30 - b, 7, 5, 'pale');
    for (let i = 0; i < 4; i++) S.line(22 + i * 2, 36 - b - i * 3, 26 + i * 2, 38 - b - i * 3, 'pale', 1);
    S.oval(14, 27 - b, 8, 7, 'bone');
    S.poly([3, 28 - b, 10, 33 - b, 9, 25 - b, 2, 31 - b], 'bone'); // muzzle
    S.px(3, 30 - b, 'ink', 0); S.px(4, 31 - b, 'ink', 1);
    S.line(6, 33 - b, 12, 34 - b, 'bone', 1); // jaw line
    S.circ(12, 25 - b, 2.2, 'ink', 0);
    if (f !== 2) { S.px(12, 25 - b, 'glowY', 4); S.px(11, 25 - b, 'glowY', 2); } // blinks on frame 2
    S.line(15, 31 - b, 18, 33 - b, 'bone', 1); // cheek crack
    // antlers: thick tines with candle-light tips that flicker
    const ant = (x0, dir, len) => {
      S.line(x0, 21 - b, x0 + dir * len, 4 - b, 'bone', undefined, 2);
      S.line(x0 + dir * 3, 15 - b, x0 + dir * 11, 13 - b, 'bone', undefined, 2);
      S.line(x0 + dir * 6, 10 - b, x0 + dir * 1, 2 - b, 'bone');
      S.line(x0 + dir * 8, 7 - b, x0 + dir * 14, 3 - b, 'bone');
      for (const [tx, ty] of [[x0 + dir * len, 4 - b], [x0 + dir * 11, 13 - b], [x0 + dir * 1, 2 - b], [x0 + dir * 14, 3 - b]]) { S.px(tx, ty - 1, 'glowY', 2 + ((f + tx) % 2)); S.px(tx, ty - 2, 'glowY', 3 + fl - 1); }
    };
    ant(10, -1, 8); ant(18, 1, 12);
    // drifting light motes from the ribcage
    for (let i = 0; i < 3; i++) S.px(46 + i * 4 + f, 40 - b - ((f * 3 + i * 5) % 10), 'glowY', 3);
  },

  // ---- Act II ----
  chorister(S, f) { const b = f % 2; shadow(S, 23, 44, 11); S.poly([14, 44, 32, 44, 29, 16, 17, 16], 'slate'); S.poly([16, 18, 30, 18, 28, 26, 18, 26], 'pale'); S.oval(23, 11 - b, 6, 6.5, 'water'); S.oval(21, 15 - b, 2, 2.5 + (f % 2), 'ink', 0); eyes(S, 19, 10 - b, 'glowB', 4, f); S.circ(23, 4 - b, 6, 'glowY', 1); S.circ(23, 4 - b, 4.6, null); for (let i = 0; i < 3; i++) S.px(30 + i * 3, 8 - i * 2 - b, 'glowB', 3); },
  candle_wraith(S, f) { const fl = f % 2; shadow(S, 23, 44, 9); S.rect(17, 22, 12, 22, 'bone'); for (let i = 0; i < 4; i++) S.line(17 + i * 3, 22, 17 + i * 3, 27 + i * 2, 'bone', 4); S.line(23, 22, 23, 18, 'ink'); S.oval(23, 12 - fl, 5, 8, 'glowY', 2); S.oval(23, 14 - fl, 3, 4, 'glowY', 4); eyes(S, 20, 30, 'ink', 5, f === 2 ? 2 : 9); S.px(20, 30, 'glowR', 3); S.px(25, 30, 'glowR', 3); S.oval(23, 35, 2, 2.5, 'ink', 0); },
  barnacle_monk(S, f) { const b = f % 2; shadow(S, 29, 56, 18); S.poly([12, 56, 46, 56, 42, 22 - b, 16, 22 - b], 'cloth'); S.oval(29, 18 - b, 10, 10, 'slate'); const r = hrand('barn'); for (let i = 0; i < 22; i++) S.circ(14 + r() * 30, 18 + r() * 34, 1.6, 'pale', 3); eyes(S, 25, 18 - b, 'glowB', 6, f); S.limb(16, 30, 8, 42, 3, 3, 'slate'); S.circ(7, 44, 4, 'slate'); },
  ink_eel(S, f) { const s = f % 2 ? 2 : -2; S.limb(40, 36, 30, 30 + s, 5, 5, 'violet'); S.limb(30, 30 + s, 18, 34 - s, 5, 5, 'violet'); S.limb(18, 34 - s, 9, 22, 5, 4, 'violet'); S.oval(9, 18, 6, 5, 'violet'); S.poly([3, 19, 9, 22, 2, 23], 'violet'); eyes(S, 6, 16, 'glowY', 4, f); S.px(4, 21, 'bone', 4); for (let i = 0; i < 5; i++) S.px(14 + i * 6, 29 + (i % 2) * 4, 'glowV', 3); },
  bellmite(S, f) { const b = f % 2; shadow(S, 17, 31, 9); S.poly([8, 26, 26, 26, 23, 12 - b, 11, 12 - b], 'brass'); S.oval(17, 12 - b, 6, 3, 'brass'); S.rect(7, 25, 20, 2, 'brass', 1); eyes(S, 13, 19, 'glowG', 6, f); for (let i = 0; i < 3; i++) { S.line(9, 22 + i * 2, 4, 25 + i * 3, 'ink'); S.line(25, 22 + i * 2, 30, 25 + i * 3, 'ink'); } },
  salt_saint(S, f) { shadow(S, 23, 44, 11); S.poly([14, 44, 32, 44, 30, 16, 16, 16], 'pale'); S.oval(23, 11, 6, 7, 'pale'); S.circ(23, 4, 7, 'gold', 2); S.circ(23, 4, 5.5, null); eyes(S, 20, 10, 'ink', 4, f === 2 ? 2 : 9); S.line(20, 11, 20, 18 + (f % 2) * 2, 'white', 3); S.line(24, 11, 24, 17 + (f % 2) * 3, 'white', 3); S.limb(16, 22, 18, 28, 2, 2, 'pale'); S.limb(30, 22, 28, 28, 2, 2, 'pale'); },
  abbot_of_salt(S, f) { const b = f % 2; shadow(S, 29, 56, 18); S.poly([12, 56, 46, 56, 40, 18 - b, 18, 18 - b], 'slate'); S.poly([24, 56, 34, 56, 33, 20, 25, 20], 'gold'); S.oval(29, 14 - b, 7, 8, 'pale'); S.poly([21, 10 - b, 37, 10 - b, 33, -2 - b, 25, -2 - b], 'gold'); S.px(29, 3 - b, 'glowR', 3); eyes(S, 26, 13 - b, 'glowB', 5, f); S.line(14, 22, 6, 54, 'brass', undefined, 2); S.circ(6, 18, 4, 'brass'); S.circ(6, 18, 2.5, 'glowB', 2); for (let i = 0; i < 6; i++) S.px(16 + i * 5, 30 + (i % 3) * 7, 'white', 3); },
  gargoyle_l(S, f) { const w = f % 2 ? -2 : 0; shadow(S, 29, 56, 16); S.poly([6, 18 + w, 20, 26, 18, 40, 2, 34 + w], 'ash'); S.poly([52, 18 + w, 38, 26, 40, 40, 56, 34 + w], 'ash'); S.oval(29, 36, 11, 12, 'ash'); S.oval(29, 20, 7, 6, 'ash'); S.tri(22, 16, 24, 8, 26, 16, 'ash'); S.tri(32, 16, 34, 8, 36, 16, 'ash'); eyes(S, 25, 19, 'glowY', 6, f); S.rect(25, 24, 8, 1, 'ink', 0); S.limb(22, 46, 20, 55, 3, 2, 'ash'); S.limb(36, 46, 38, 55, 3, 2, 'ash'); },
  gargoyle_r(S, f) { FOES.gargoyle_l(S, f); for (let y = 0; y < 58; y++) for (let x = 0; x < 58; x++) if (S.get(x, y) === 0) continue; eyes(S, 25, 19, 'glowV', 6, f); },
  reliquary_golem(S, f) { const b = f % 2; shadow(S, 42, 82, 30); S.rect(22, 34 - b, 40, 34, 'brass'); S.rect(26, 38 - b, 32, 26, 'wood'); for (let i = 0; i < 3; i++) S.rect(29 + i * 10, 42 - b, 6, 9, 'glowY', 2); S.rect(30, 16 - b, 24, 18, 'brass'); S.tri(30, 16 - b, 42, 4 - b, 54, 16 - b, 'gold'); S.rect(34, 22 - b, 16, 4, 'ink', 0); if (f !== 2) S.rect(35, 23 - b, 14, 2, 'glowR', 2); S.limb(22, 38, 8, 58, 5, 6, 'brass'); S.limb(62, 38, 76, 58, 5, 6, 'brass'); S.circ(7, 62, 7, 'iron'); S.circ(77, 62, 7, 'iron'); S.rect(26, 68, 10, 14, 'brass'); S.rect(48, 68, 10, 14, 'brass'); for (let i = 0; i < 5; i++) S.circ(27 + i * 7, 32 - b, 1.5, 'bone', 4); },
  drowned_bell(S, f) { const s = f % 2 ? 1 : -1; shadow(S, 42, 82, 28); S.rect(40, 2, 4, 8, 'iron'); S.poly([18 + s, 70, 66 + s, 70, 58, 14, 26, 14], 'brass'); S.oval(42, 14, 16, 6, 'brass'); S.rect(14 + s, 68, 56, 5, 'brass', 1); const r = hrand('dbell'); for (let i = 0; i < 26; i++) S.circ(22 + r() * 40, 18 + r() * 50, 1.2 + r(), r() < 0.5 ? 'teal' : 'moss', 3); for (let i = 0; i < 6; i++) S.line(22 + i * 8, 72, 22 + i * 8 + s, 80, 'moss'); S.circ(42 + s * 2, 76, 5, 'iron'); eyes(S, 34, 40, 'glowB', 14, f, 3); S.line(30, 52, 54, 52, 'glowB', 1); },
  mother_leech(S, f) { const b = f % 2; shadow(S, 42, 82, 32); S.oval(46, 52 - b, 34, 22 + b, 'blood'); S.oval(46, 60 - b, 26, 10, 'rose', 1); for (let i = 0; i < 8; i++) S.line(18 + i * 8, 34 - b, 16 + i * 8, 70 - b, 'blood', 1); S.oval(14, 44, 12, 12, 'blood'); S.circ(12, 44, 8, 'ink', 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; S.px(12 + Math.cos(a) * 7, 44 + Math.sin(a) * 7, 'bone', 4); } eyes(S, 26, 30 - b, 'glowY', 6, f); S.px(40, 28 - b, 'glowY', 3); S.px(52, 30 - b, 'glowY', 3); },
  leechling(S, f) { const b = f % 2; shadow(S, 17, 31, 10); S.oval(19, 22, 11, 6 + b, 'blood'); S.circ(8, 21, 4, 'blood'); S.circ(7, 21, 2, 'ink', 0); S.px(14, 18, 'glowY', 3); },

  // ---- Act III ----
  crown_sentinel(S, f) { const b = f % 2; shadow(S, 29, 56, 16); S.rect(19, 22 - b, 20, 26, 'ash'); S.rect(17, 22 - b, 24, 4, 'gold'); S.oval(29, 14 - b, 7, 8, 'ash'); S.poly([22, 9 - b, 36, 9 - b, 38, 1 - b, 33, 5 - b, 29, 0 - b, 25, 5 - b, 20, 1 - b], 'gold'); eyes(S, 26, 14 - b, 'glowR', 5, f); S.rect(21, 48, 6, 8, 'ash'); S.rect(31, 48, 6, 8, 'ash'); S.line(12, 4, 12, 56, 'wood', undefined, 2); S.poly([7, 4, 17, 4, 15, 14, 9, 14], 'iron'); S.line(12, 0, 12, 4, 'iron'); S.limb(19, 28, 13, 32, 2.5, 2, 'ash'); },
  ember_imp(S, f) { const b = f % 2; shadow(S, 17, 31, 8); S.oval(17, 20 - b, 7, 7, 'ember'); S.tri(11, 15 - b, 12, 7 - b, 15, 14 - b, 'ember'); S.tri(19, 14 - b, 22, 7 - b, 23, 15 - b, 'ember'); eyes(S, 13, 19 - b, 'glowY', 5, f); S.rect(14, 23 - b, 6, 1, 'ink', 0); S.line(23, 24, 29, 18 + b, 'ember'); S.circ(29, 17 + b, 2, 'glowY', 3); S.line(14, 26, 12, 31, 'ember'); S.line(20, 26, 22, 31, 'ember'); },
  gilded_husk(S, f) { const b = f % 2; shadow(S, 29, 56, 15); S.poly([18, 56, 40, 56, 38, 20 - b, 20, 20 - b], 'gold'); S.oval(29, 14 - b, 8, 8, 'gold'); S.rect(23, 16 - b, 12, 2, 'ink', 0); eyes(S, 25, 12 - b, 'ink', 6, f === 2 ? 2 : 9); S.px(25, 12 - b, 'glowY', 4); S.px(31, 12 - b, 'glowY', 4); for (let i = 0; i < 9; i++) S.circ(22 + (i % 3) * 7, 26 + Math.floor(i / 3) * 8, 2, 'gold', 4); S.limb(20, 26, 10, 36, 2.5, 2, 'gold'); S.circ(9, 37, 3, 'gold', 4); S.line(26, 20, 26, 48, 'ink', 0); },
  root_wyrm(S, f) { const s = f % 2 ? 1 : -1; shadow(S, 29, 56, 22); S.limb(52, 56, 44, 40 + s, 7, 6, 'bark'); S.limb(44, 40 + s, 30, 30 - s, 6, 6, 'bark'); S.limb(30, 30 - s, 16, 22, 6, 6, 'bark'); S.oval(12, 18, 9, 8, 'bark'); S.poly([2, 18, 10, 24, 0, 26], 'bark'); eyes(S, 8, 15, 'glowG', 5, f); const r = hrand('wyrm'); for (let i = 0; i < 10; i++) S.line(20 + r() * 30, 26 + r() * 25, 18 + r() * 34, 30 + r() * 28, 'moss'); for (let i = 0; i < 5; i++) S.px(3 + i, 22, 'bone', 4); },
  mole_priest(S, f) { const b = f % 2; shadow(S, 23, 44, 12); S.poly([12, 44, 34, 44, 31, 18, 15, 18], 'plum'); S.oval(23, 14 - b, 8, 7, 'ash'); S.oval(15, 16 - b, 3, 2.5, 'rose'); eyes(S, 18, 12 - b, 'ink', 4, 9); S.limb(15, 26, 8, 30, 2.5, 2, 'ash'); for (let i = 0; i < 3; i++) S.line(7 - i, 30, 4 - i, 33, 'bone'); S.circ(23, 5 - b, 4, 'glowR', 2); S.circ(23, 5 - b, 2.5, null); },
  shadow_courtier(S, f) { const b = f % 2; shadow(S, 23, 44, 10); S.poly([15, 44, 31, 44, 27, 14 - b, 19, 14 - b], 'ink', 1); S.poly([17, 18, 29, 18, 23, 28], 'violet', 2); S.oval(23, 9 - b, 5, 6, 'ink', 1); eyes(S, 20, 9 - b, 'glowV', 4, f); S.poly([18, 4 - b, 28, 4 - b, 26, 0 - b, 20, 0 - b], 'violet'); S.line(15, 22, 5, 26, 'ink', 1); S.line(5, 26, 0, 25, 'iron'); },
  faceless_herald(S, f) { const b = f % 2; shadow(S, 29, 56, 16); S.poly([14, 56, 44, 56, 40, 20 - b, 18, 20 - b], 'rust'); S.poly([22, 56, 36, 56, 34, 24, 24, 24], 'gold'); S.oval(29, 13 - b, 8, 9, 'pale', 3); S.line(29, 5 - b, 29, 21 - b, 'pale', 2); S.limb(18, 26, 8, 20, 2.5, 2, 'rust'); S.line(8, 20, 2, 10, 'gold', undefined, 2); S.poly([0, 4, 6, 8, 2, 12], 'gold'); S.rect(16, 30, 26, 10, 'gold', 2); S.circ(29, 35, 3, 'glowR', 2); },
  ossuary_knight(S, f) { const b = f % 2; shadow(S, 29, 56, 17); const r = hrand('oss'); for (let i = 0; i < 28; i++) S.circ(18 + r() * 22, 20 + r() * 30 - b, 2 + r() * 1.5, 'bone'); S.oval(29, 12 - b, 7, 8, 'bone'); S.circ(26, 12 - b, 2, 'ink', 0); S.circ(32, 12 - b, 2, 'ink', 0); if (f !== 2) { S.px(26, 12 - b, 'glowB', 3); S.px(32, 12 - b, 'glowB', 3); } S.line(10, 6, 14, 54, 'iron', undefined, 3); S.rect(8, 18, 9, 2, 'iron'); S.limb(19, 28, 13, 30, 3, 2.5, 'bone'); S.rect(20, 48, 6, 8, 'bone'); S.rect(32, 48, 6, 8, 'bone'); },
  gloamhound_alpha(S, f) { const b = f % 2; shadow(S, 29, 56, 22); S.oval(33, 36 - b * 0.5, 18, 11, 'ink', 1); S.oval(13, 28 - b, 9, 8, 'ink', 1); S.poly([2, 28 - b, 10, 32 - b, 0, 34 - b], 'ink', 1); S.tri(9, 21 - b, 12, 12 - b, 16, 21 - b, 'ink', 1); eyes(S, 8, 27 - b, 'glowV', 4, f); for (const x of [18, 25, 40, 47]) S.limb(x, 42, x - 1, 55, 2.5, 2, 'ink', 1); for (let i = 0; i < 8; i++) S.line(24 + i * 4, 26 - b, 24 + i * 4 + 1, 22 - b - (i % 2) * 2, 'violet'); S.px(4, 32 - b, 'bone', 4); },
  gloamhound(S, f) { const b = f % 2; shadow(S, 23, 44, 15); S.oval(26, 28, 13, 8, 'ink', 1); S.oval(11, 22 - b, 7, 6, 'ink', 1); S.poly([3, 22 - b, 9, 26 - b, 1, 27 - b], 'ink', 1); S.tri(8, 17 - b, 10, 10 - b, 13, 17 - b, 'ink', 1); eyes(S, 7, 21 - b, 'glowV', 3, f); for (const x of [16, 21, 31, 36]) S.limb(x, 33, x - 1, 43, 2, 1.5, 'ink', 1); },
  pale_shadow(S, f) { const b = f % 2; shadow(S, 42, 82, 26); S.poly([22, 82, 62, 82, 56, 26 - b, 28, 26 - b], 'ink', 1); S.poly([28, 30, 56, 30, 60, 60, 24, 60], 'violet', 1); S.oval(42, 18 - b, 10, 11, 'ink', 1); S.poly([30, 10 - b, 54, 10 - b, 56, -2 - b, 49, 4 - b, 42, -4 - b, 35, 4 - b, 28, -2 - b], 'gold'); eyes(S, 37, 17 - b, 'white', 8, f, 2); S.limb(28, 34, 12, 46, 3, 2.5, 'ink', 1); S.line(12, 46, 4, 80, 'gold', undefined, 2); S.circ(12, 44, 3, 'glowV', 2); S.limb(56, 34, 70, 50, 3, 2.5, 'ink', 1); for (let i = 0; i < 6; i++) S.line(26 + i * 6, 82, 24 + i * 6 + b, 74, 'violet', 1); },
  ashen_colossus(S, f) { const b = f % 2; shadow(S, 42, 82, 32); S.oval(42, 46 - b, 26, 24, 'ash'); const r = hrand('col'); for (let i = 0; i < 12; i++) S.line(22 + r() * 40, 30 + r() * 30, 22 + r() * 40, 32 + r() * 34, 'ember', f % 2 ? 2 : 3); S.oval(42, 18 - b, 11, 10, 'ash'); S.rect(34, 18 - b, 16, 3, 'glowR', f % 2 ? 2 : 3); S.limb(18, 40, 6, 64, 7, 8, 'ash'); S.limb(66, 40, 78, 64, 7, 8, 'ash'); S.circ(5, 68, 8, 'ash'); S.circ(79, 68, 8, 'ash'); S.circ(42, 46 - b, 6, 'glowY', 2); S.rect(28, 66, 10, 16, 'ash'); S.rect(46, 66, 10, 16, 'ash'); },
  gloam_heart(S, f) { const b = f % 2; shadow(S, 42, 82, 30); const R = 22 + b; S.circ(34, 36, R * 0.75, 'blood'); S.circ(50, 36, R * 0.75, 'blood'); S.poly([14, 42, 70, 42, 42, 74 + b], 'blood'); S.oval(36, 30, 6, 5, 'rose', 3); for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.2; S.limb(42 + Math.cos(a - 1.57) * 10, 18, 42 + Math.cos(a - 1.57) * 30, -2 + (i % 2) * 4, 3, 1.5, 'plum'); } const r = hrand('heart'); for (let i = 0; i < 9; i++) S.line(28 + r() * 28, 30 + r() * 30, 30 + r() * 26, 34 + r() * 30, 'glowR', f % 2 ? 2 : 1); S.circ(42, 48, 6 + b, 'glowR', 2); S.circ(42, 48, 3, 'glowY', 3); },
};
FOES.gargoyle_r = (S, f) => { FOES.gargoyle_l(S, f); S.px(25, 19, 'glowV', 3); S.px(31, 19, 'glowV', 3); };

export function heroFrames(id) { const [w, h] = SIZES.hero; return frames('hero:' + id, NF, (S, f) => (HEROES2[id] || HEROES2.hexwife)(S, f), w, h, { detail: true, rim: '#ffd9a0', rimSide: 1 }); }
const NEW_FOES = { ...FOES1, ...FOES2, ...FOES3 };
export function foeFrames(id, size) {
  const [w, h] = sizeOf(size);
  const opt = { detail: true, rim: '#b8d4ff', rimSide: -1 };
  if (NEW_FOES[id]) return frames('foe:' + id, NF, (S, f) => NEW_FOES[id](S, f), w, h, opt);
  const o = OLD[size] || OLD.m;
  return frames('foe:' + id, NF, (S, f) => {
    const fn = FOES[id], lf = LEGACY[f];
    if (fn) fn(S, lf); else { S.oval(o / 2, o / 2, o / 3, o / 3, 'ash'); eyes(S, o / 2 - 3, o / 2, 'glowR', 6, lf); }
    S.shift(Math.round((w - o) / 2), h - o);
  }, w, h, opt);
}
export function thrallFrames(k) { const [w, h] = SIZES.thrall; return frames('thrall:' + k, NF, (S, f) => (THRALL_ART[k] || THRALL_ART.skel)(S, LEGACY[f]), w, h); }
