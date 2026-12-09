// Act II — the Drowned Cloister. Creatures face left. Canvas sizes: s 36, m 50, l 64, xl 96.
import { BR, SW, FL, blink, hrand, shadow, eye, eyes, halo, fur, teeth, drape, plate, skull, tendril, spots, cracks, flame, motes, jointLimb } from './kit.js';

function bubbles(S, x, y, h, f, seed = 0) { for (let i = 0; i < 3; i++) { const yy = y - ((f * 2 + i * 5 + seed) % h); S.px(x + ((i + seed) % 3) - 1, yy, 'water', 4); } }

export const FOES2 = {
  chorister(S, f) {
    const b = BR[f], r = hrand('ch2'), sw = SW[f];
    shadow(S, 25, 48, 12);
    // waterlogged choir robe with a lace collar, floating slightly
    drape(S, 25, 16 + b, 14, 22, 46, 'slate', r, sw);
    S.poly([18, 16 + b, 32, 16 + b, 29, 21 + b, 21, 21 + b], 'bone', 3);
    for (let x = 19; x < 32; x += 2) S.px(x, 21 + b, 'bone', 2);
    // hymnal held open in both hands, pages dripping
    S.limb(20, 22 + b, 14, 27 + b, 1.8, 1.4, 'slate'); S.limb(30, 22 + b, 20, 28 + b, 1.8, 1.4, 'slate');
    S.rect(11, 25 + b, 11, 6, 'rust'); S.rect(12, 25 + b, 4, 5, 'bone', 3); S.rect(17, 25 + b, 4, 5, 'bone', 3);
    S.px(14, 32 + b + (f % 4), 'water', 4);
    // drowned face: bloated, pale, mouth open in song, seaweed hair
    S.oval(24, 10 + b, 6, 6.5, 'water', 3);
    S.oval(22, 11 + b, 1, 1, 'ink', 0); S.oval(26, 11 + b, 1, 1, 'ink', 0);
    eye(S, 22, 11 + b, 'glowB', f); eye(S, 26, 11 + b, 'glowB', f);
    S.oval(24, 15 + b, 1.5, 1 + (f % 4 < 2 ? 1 : 0), 'ink', 0);
    fur(S, 18, 5 + b, 30, 5 + b, 7, 'teal', r, 0);
    // sound: little floating notes / ripples
    for (let i = 0; i < 2; i++) { const nx = 6 + i * 5, ny = 8 - ((f + i * 3) % 6); S.px(nx, ny, 'glowB', 3); S.px(nx + 1, ny - 1, 'glowB', 2); }
    bubbles(S, 30, 14, 12, f);
  },

  candle_wraith(S, f) {
    const b = BR[f], fl = FL[f], sw = SW[f];
    shadow(S, 25, 48, 10);
    halo(S, 24, 10, 9, 'glowY');
    // a tall melted candle body with wax streams, flame for a head
    S.poly([17, 48, 33, 48, 31, 16 + b, 19, 16 + b], 'bone');
    for (let i = 0; i < 6; i++) { const x = 18 + i * 2.6, l = 6 + ((i * 5) % 11); S.line(x, 16 + b, x, 16 + b + l, 'bone', 4); S.circ(x, 16 + b + l, 1, 'bone', 4); }
    S.oval(25, 17 + b, 7, 2.5, 'bone', 4);
    S.line(25, 16 + b, 25, 12 + b, 'ink', 1); // wick
    // the flame face (emissive), flickering
    S.tri(19, 14 + b, 25, 0 + b - (fl === 2 ? 1 : 0), 31, 14 + b, 'glowY', 2);
    S.tri(21, 14 + b, 25, 4 + b, 29, 14 + b, 'glowY', 3);
    S.tri(23, 14 + b, 25, 8 + b, 27, 14 + b, 'white', 3);
    if (!blink(f)) { S.px(23, 10 + b, 'ember', 0); S.px(27, 10 + b, 'ember', 0); }
    S.rect(24, 12 + b, 3, 1, 'ember', 0);
    // ghostly wax arms
    tendril(S, 19, 26 + b, 10, 2.9 + sw * 0.05, 0.08, 1.6, 'pale', 3);
    tendril(S, 31, 26 + b, 9, 0.4, -0.12, 1.4, 'pale', 3);
    // dripping wax pool at base
    S.oval(25, 47, 11, 2, 'bone', 3);
    motes(S, 14, 0, 22, 10, 3, 'glowY', f, 4);
  },

  barnacle_monk(S, f) {
    const b = BR[f] * 0, r = hrand('bm2'); // he is very still
    shadow(S, 32, 62, 18);
    // kneeling monk crusted in barnacles and coral, rooted to the floor
    S.oval(32, 54, 17, 8, 'cloth');
    drape(S, 32, 26, 20, 30, 56, 'cloth', r, 0);
    S.oval(30, 22, 11, 9, 'cloth');
    // hands pressed together in prayer
    S.limb(24, 32, 20, 38, 2.4, 2, 'cloth'); S.oval(19, 37, 3, 4, 'pale');
    // barnacle clusters everywhere
    for (let i = 0; i < 26; i++) {
      const x = 15 + r() * 34, y = 16 + r() * 42;
      if (!S.get(x, y)) continue;
      S.circ(x, y, 1.2 + r() * 1.4, 'bone', 3); S.px(x, y, 'ink', 1);
    }
    for (let i = 0; i < 5; i++) { const x = 18 + i * 7, y = 56; S.line(x, y, x - 1, y - 6 - (i % 3) * 2, 'rose', 3); S.px(x - 1, y - 7 - (i % 3) * 2, 'rose', 4); } // coral
    // hood shadow with two very calm lights
    S.oval(27, 23, 5, 5, 'ink', 0);
    eyes(S, 25, 23, 3, 'glowB', f);
    // seaweed drifting from the hood
    for (let i = 0; i < 4; i++) S.line(34 + i * 3, 15, 35 + i * 3 + SW[f], 22 + i * 2, 'teal', 2);
    bubbles(S, 28, 14, 14, f, 2); bubbles(S, 40, 20, 16, f, 5);
  },

  ink_eel(S, f) {
    const r = hrand('eel2'), ph = f / 8 * Math.PI * 2;
    shadow(S, 26, 48, 16);
    // a long eel coiling in the air, body built from segments along a wave
    let px = 46, py = 34;
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = 46 - i * 1.5, y = 34 - t * 16 + Math.sin(ph + i * 0.45) * 4;
      const rr = 2 + Math.sin(t * Math.PI) * 3.5;
      S.oval(x, y, rr, rr, 'ink', 2); S.px(x, y - rr + 1, 'violet', 3);
      if (i % 3 === 0) S.px(x, y + rr - 1, 'slate', 1);
      px = x; py = y;
    }
    // fins along the back
    for (let i = 4; i < 22; i += 3) { const x = 46 - i * 1.5, y = 34 - (i / 25) * 16 + Math.sin(ph + i * 0.45) * 4; S.tri(x - 1, y - 4, x + 2, y - 8, x + 3, y - 3, 'violet', 2); }
    // head with a hooked jaw and page scraps in its teeth
    S.oval(px - 3, py - 1, 6, 4.5, 'ink', 2);
    S.poly([px - 12, py, px - 4, py - 3, px - 4, py + 3], 'ink', 2);
    teeth(S, px - 11, py, 4, 1, 'bone', 2);
    S.rect(px - 10, py + 2, 4, 3, 'bone', 3); S.px(px - 9, py + 3, 'ink', 1);
    eye(S, px - 4, py - 2, 'glowV', f, 2);
    // ink trail clouds
    for (let i = 0; i < 6; i++) S.circ(44 + ((i * 5 + f) % 6), 40 + (i % 3) * 2, 1 + (i % 2), 'ink', 1);
  },

  bellmite(S, f) {
    const b = BR[f], r = hrand('bm2'), wing = f % 2;
    shadow(S, 18, 34, 9);
    // bronze beetle with a tiny bell for a shell
    for (let k = 0; k < 3; k++) { S.line(14 + k * 4, 28, 11 + k * 5, 34, 'iron'); }
    if (wing) { S.oval(12, 15 + b, 7, 3, 'glowB', 1); S.oval(25, 15 + b, 7, 3, 'glowB', 1); }
    S.poly([10, 29 + b, 27, 29 + b, 24, 15 + b, 13, 15 + b], 'brass');
    S.oval(18.5, 15 + b, 6, 3, 'brass', 3);
    S.rect(9, 28 + b, 19, 2, 'brass', 1);
    S.line(18, 15 + b, 18, 29 + b, 'brass', 4);
    S.circ(18, 30 + b, 1.5, 'iron');
    cracks(S, 11, 16 + b, 14, 12, 2, 'brass', r);
    spots(S, 18, 22 + b, 6, 5, 3, 'teal', r, 3); // verdigris
    // head with mandibles and antennae
    S.oval(8, 24 + b, 4, 3.5, 'iron');
    S.line(5, 26 + b, 3, 28 + b, 'iron'); S.line(5, 23 + b, 3, 21 + b, 'iron');
    S.line(7, 21 + b, 3, 15 + b, 'iron'); S.line(9, 21 + b, 9, 15 + b, 'iron');
    eye(S, 7, 23 + b, 'glowY', f, 2);
    // hum lines
    if (f % 2) { S.px(30, 18, 'glowY', 2); S.px(32, 16, 'glowY', 2); S.px(31, 20, 'glowY', 2); }
  },

  salt_saint(S, f) {
    const r = hrand('ss2');
    shadow(S, 25, 48, 13);
    // stone plinth
    plate(S, 13, 41, 24, 7, 'pale');
    S.rect(12, 46, 26, 2, 'pale', 1);
    // robed statue, hands raised in blessing, cracked
    drape(S, 25, 14, 12, 18, 41, 'pale', r, 0);
    S.limb(20, 20, 13, 14, 2, 1.6, 'pale'); S.oval(12, 13, 2, 2.5, 'pale', 3);
    S.limb(30, 20, 35, 26, 2, 1.6, 'pale');
    S.oval(25, 9, 5, 5.5, 'pale', 3);
    S.oval(25, 6, 6, 2, 'pale', 2); // veil top
    S.circ(25, 4, 6, null);
    halo(S, 25, 6, 8, 'glowY');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; S.px(25 + Math.cos(a) * 7, 7 + Math.sin(a) * 4, 'gold', 3); } // halo ring
    // closed stone eyes weeping salt
    S.line(22, 9, 23, 9, 'ash', 1); S.line(27, 9, 28, 9, 'ash', 1);
    for (const x of [22, 28]) for (let k = 0; k < 3; k++) S.px(x, 11 + ((f + k * 3) % 10), 'white', 3);
    cracks(S, 15, 14, 20, 26, 4, 'pale', r);
    // salt crystals piling around the base
    for (let i = 0; i < 7; i++) { const x = 12 + i * 4, h = 2 + (i * 3) % 4; S.tri(x - 1, 41, x, 41 - h, x + 1, 41, 'white', 2); }
  },

  abbot_of_salt(S, f) {
    const b = BR[f], r = hrand('ab2'), sw = SW[f];
    shadow(S, 32, 62, 20);
    // vast vestments, gold-trimmed, hem dissolving into water
    drape(S, 32, 22 + b, 22, 40, 60, 'plum', r, sw);
    S.poly([28, 22 + b, 36, 22 + b, 38, 60, 26, 60], 'gold', 2); // stole
    for (let y = 26; y < 58; y += 6) { S.rect(30, y + b, 4, 2, 'blood', 2); }
    for (let i = 0; i < 9; i++) S.px(13 + i * 4.5, 60, 'water', 4);
    // a mitre and a gaunt drowned face
    S.oval(32, 18 + b, 7, 7, 'water', 3);
    S.poly([25, 13 + b, 39, 13 + b, 36, 1 + b, 32, -2 + b, 28, 1 + b], 'bone', 3);
    S.rect(31, 2 + b, 2, 11, 'gold', 3); S.rect(28, 6 + b, 8, 2, 'gold', 3);
    S.rect(27, 12 + b, 10, 2, 'gold', 2);
    S.oval(29, 18 + b, 1.5, 1.5, 'ink', 0); S.oval(35, 18 + b, 1.5, 1.5, 'ink', 0);
    eye(S, 29, 18 + b, 'glowB', f); eye(S, 35, 18 + b, 'glowB', f);
    S.line(30, 22 + b, 34, 22 + b, 'ink', 1);
    // crosier crook in one hand, a lantern of trapped souls in the other
    S.line(10, 4, 12, 61, 'brass', undefined, 2);
    S.line(10, 4, 6, 2, 'brass'); S.line(6, 2, 5, 6, 'brass'); S.line(5, 6, 7, 8, 'brass');
    S.limb(23, 28 + b, 12, 32 + b, 2.5, 2, 'plum'); S.circ(12, 32 + b, 2, 'water', 3);
    S.limb(41, 28 + b, 48, 36 + b, 2.5, 2, 'plum');
    S.line(48, 36 + b, 48, 40 + b, 'iron');
    S.rect(45, 40 + b, 7, 9, 'iron'); S.rect(46, 41 + b, 5, 7, 'glowB', 1);
    for (let i = 0; i < 3; i++) S.px(47 + i, 42 + b + ((f + i * 2) % 5), 'glowB', 4);
    halo(S, 48, 44 + b, 6, 'glowB');
  },

  gargoyle_l(S, f) { gargoyle(S, f, 'glowY', 'sand', false); },
  gargoyle_r(S, f) { gargoyle(S, f, 'glowV', 'slate', true); },

  reliquary_golem(S, f) {
    const b = BR[f], r = hrand('rg2');
    shadow(S, 48, 94, 32);
    // legs: stacked reliquary boxes
    plate(S, 30, 70, 12, 24, 'brass'); plate(S, 54, 70, 12, 24, 'brass');
    S.rect(32, 76, 8, 8, 'wood'); S.rect(56, 76, 8, 8, 'wood');
    // torso: a cathedral-front reliquary with lit windows (holy relics inside)
    plate(S, 24, 36 + b, 48, 36, 'brass');
    S.rect(28, 40 + b, 40, 28, 'wood');
    for (let i = 0; i < 3; i++) {
      const x = 32 + i * 12;
      S.rect(x, 46 + b, 8, 14, 'ink', 0); S.tri(x, 46 + b, x + 4, 42 + b, x + 8, 46 + b, 'ink', 0);
      S.rect(x + 1, 47 + b, 6, 12, 'glowY', i === 1 ? FL[f] : 2);
      if (i === 0) skull(S, x + 4, 52 + b, 1, 'bone'); if (i === 2) { S.line(x + 2, 50 + b, x + 6, 56 + b, 'bone'); S.line(x + 6, 50 + b, x + 2, 56 + b, 'bone'); }
      if (i === 1) { S.oval(x + 4, 52 + b, 2, 3, 'blood', 3); }
    }
    halo(S, 48, 54 + b, 16, 'glowY');
    for (let i = 0; i < 8; i++) S.circ(27 + i * 6, 38 + b, 1, 'gold', 4); // studs
    // shoulders: two domed reliquaries, arms of chained censers
    S.oval(20, 40 + b, 9, 7, 'brass'); S.oval(76, 40 + b, 9, 7, 'brass');
    S.px(18, 36 + b, 'gold', 4); S.px(74, 36 + b, 'gold', 4);
    jointLimb(S, [[16, 46 + b], [10, 60 + b], [12, 72 + SW[f]]], 4, 3, 'brass');
    S.oval(12, 76 + SW[f], 6, 5, 'iron'); S.px(12, 76 + SW[f], 'glowY', 3);
    jointLimb(S, [[80, 46 + b], [86, 60 + b], [84, 72]], 4, 3, 'brass');
    S.oval(84, 76, 6, 5, 'iron');
    // head: a gilded saint's mask on a small spire
    S.rect(42, 22 + b, 12, 14, 'gold');
    S.tri(40, 22 + b, 48, 8 + b, 56, 22 + b, 'brass');
    S.circ(48, 6 + b, 2, 'gold', 4);
    eyes(S, 44, 28 + b, 7, 'glowY', f, 2);
    S.rect(45, 33 + b, 6, 1, 'ink', 1);
    cracks(S, 24, 36 + b, 48, 36, 4, 'brass', r);
    motes(S, 30, 30, 36, 20, 4, 'glowY', f, 7);
  },

  drowned_bell(S, f) {
    const sw = SW[f], b = BR[f], r = hrand('db2');
    shadow(S, 48, 94, 34);
    // broken beam and chains it still hangs from
    S.rect(16, 2, 64, 5, 'wood'); S.rect(16, 2, 64, 1, 'wood', 4);
    S.line(30, 7, 40 + sw, 16, 'iron'); S.line(66, 7, 56 + sw, 16, 'iron');
    // the great bell, barnacled and green with verdigris, swaying
    const cx = 48 + sw;
    S.poly([cx - 26, 80, cx + 26, 80, cx + 19, 24, cx - 19, 24], 'brass');
    S.oval(cx, 24, 19, 8, 'brass');
    S.oval(cx, 18, 7, 4, 'brass', 3); S.rect(cx - 3, 12, 6, 6, 'iron');
    S.rect(cx - 28, 78, 56, 6, 'brass', 3); S.rect(cx - 28, 83, 56, 1, 'brass', 1);
    for (let y = 34; y < 78; y += 11) { const hw = Math.floor(19 + ((y - 24) / 56) * 7) - 1; S.rect(cx - hw, y, hw * 2 + 1, 1, 'brass', 1); }
    spots(S, cx + 6, 54, 16, 22, 18, 'teal', r, 3);
    for (let i = 0; i < 12; i++) { const x = cx - 20 + r() * 40, y = 30 + r() * 46; if (S.get(x, y)) { S.circ(x, y, 1.3, 'bone', 3); S.px(x, y, 'ink', 1); } }
    // an engraved sun, defaced, now a weeping eye
    S.circ(cx, 50, 8, 'gold', 2); S.circ(cx, 50, 6, 'brass');
    S.oval(cx, 50, 5, 3, 'ink', 0);
    eye(S, cx - 1, 50, 'glowB', f, 3);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; S.line(cx + Math.cos(a) * 9, 50 + Math.sin(a) * 9, cx + Math.cos(a) * 12, 50 + Math.sin(a) * 12, 'gold', 2); }
    // the dark mouth with a clapper made of a skull
    S.oval(cx, 84, 22, 4, 'ink', 0);
    S.line(cx, 70, cx - sw * 2, 84, 'iron');
    skull(S, cx - sw * 2, 87, 1.6, 'bone', 'glowB', f);
    // seawater pouring off the rim
    for (let i = 0; i < 7; i++) { const x = cx - 24 + i * 8; S.line(x, 84, x, 86 + ((i * 3 + f) % 7), 'water', 3); }
    motes(S, 20, 30, 56, 50, 5, 'glowB', f, 3);
  },

  mother_leech(S, f) {
    const b = BR[f], r = hrand('ml2'), sw = SW[f];
    shadow(S, 48, 94, 38);
    // pool of blood she lies in
    S.oval(50, 92, 40, 4, 'blood', 1); S.px(18, 91, 'blood', 4); S.px(76, 92, 'blood', 4);
    // huge segmented body, raised in an S toward the hero
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = 80 - i * 6, y = 82 - Math.sin(t * Math.PI * 0.9) * 30 - t * 8 + (i > 5 ? b : 0);
      const rr = 13 - Math.abs(t - 0.45) * 10;
      S.oval(x, y, rr, rr * 0.9, 'blood');
      S.oval(x, y + rr * 0.5, rr * 0.8, rr * 0.3, 'rose', 2); // belly
      S.line(x - rr * 0.6, y - rr * 0.7, x + rr * 0.6, y - rr * 0.7, 'blood', 3);
    }
    spots(S, 60, 64, 24, 16, 14, 'plum', r, 2);
    // the head: a round lamprey maw ringed with teeth, facing left
    const hx = 26, hy = 44 + b;
    S.oval(hx, hy, 14, 13, 'blood');
    S.oval(hx - 4, hy, 10, 10, 'rose', 2);
    S.oval(hx - 5, hy, 7, 7, 'ink', 0);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; S.px(hx - 5 + Math.cos(a) * 7, hy + Math.sin(a) * 7, 'bone', 4); S.px(hx - 5 + Math.cos(a) * 5, hy + Math.sin(a) * 5, 'bone', 3); }
    S.oval(hx - 5, hy, 3, 3, 'blood', 0);
    // many small eyes around the maw
    for (const [dx, dy] of [[4, -10], [8, -6], [10, 0], [8, 7], [3, 11]]) eye(S, hx + dx, hy + dy, 'glowY', (f + dx) % 8, 1);
    // feelers
    tendril(S, hx - 10, hy - 8, 12, -2.4 + sw * 0.05, -0.08, 1.4, 'rose');
    tendril(S, hx - 10, hy + 8, 12, 2.4 - sw * 0.05, 0.08, 1.4, 'rose');
    // dripping
    for (let i = 0; i < 3; i++) S.px(hx - 6 + i * 3, hy + 14 + ((f * 2 + i * 3) % 8), 'blood', 3);
  },

  leechling(S, f) {
    const b = BR[f], sw = SW[f];
    shadow(S, 18, 34, 10);
    for (let i = 0; i < 5; i++) { const x = 28 - i * 4, y = 30 - (i === 4 ? 3 + b : i * 0.5); S.oval(x, y, 4 - i * 0.2, 3.6, 'blood'); S.px(x, y - 3, 'blood', 3); }
    S.oval(10, 25 + b, 5, 5, 'blood');
    S.oval(7, 25 + b, 3, 3, 'ink', 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; S.px(7 + Math.cos(a) * 3, 25 + b + Math.sin(a) * 3, 'bone', 4); }
    eye(S, 12, 22 + b, 'glowY', f);
    S.px(4, 29 + ((f * 2) % 5), 'blood', 3);
  },
};

function gargoyle(S, f, glow, stone, dusk) {
  const b = BR[f], r = hrand('garg' + glow), flap = [0, -1, -2, -1, 0, 1, 1, 0][f];
  shadow(S, 32, 62, 18);
  // perch: broken cornice block
  plate(S, 16, 54, 32, 8, stone); S.rect(14, 54, 36, 2, stone, 4);
  // wings, bat-like stone membranes
  const wing = (dir) => {
    const x0 = 32 + dir * 6;
    S.poly([x0, 22 + b, x0 + dir * 26, 6 + flap, x0 + dir * 28, 30 + flap, x0 + dir * 8, 38 + b], stone, 1);
    for (let k = 0; k < 3; k++) S.line(x0, 22 + b, x0 + dir * (14 + k * 6), 10 + flap + k * 7, stone, 3);
    S.circ(x0 + dir * 26, 6 + flap, 1.4, stone, 4);
  };
  wing(-1); wing(1);
  // crouched body
  S.oval(32, 42 + b, 11, 11, stone);
  S.oval(32, 47, 13, 6, stone, 1);
  S.limb(24, 46, 20, 54, 3, 2.5, stone); S.limb(40, 46, 44, 54, 3, 2.5, stone);
  for (let k = 0; k < 3; k++) { S.line(20, 54, 18 + k * 2, 55, 'ink', 1); S.line(44, 54, 42 + k * 2, 55, 'ink', 1); }
  // head: horned, grimacing, jaw open
  S.oval(30, 26 + b, 8, 7, stone);
  S.tri(23, 22 + b, 20, 12 + b, 27, 20 + b, stone, 3); S.tri(33, 20 + b, 38, 12 + b, 37, 22 + b, stone, 3);
  S.poly([21, 28 + b, 28, 27 + b, 28, 33 + b, 22, 32 + b], stone);
  S.rect(22, 30 + b, 6, 2, 'ink', 0); teeth(S, 22, 30 + b, 3, 1, 'bone', 2);
  eyes(S, 26, 25 + b, 5, glow, f, 2);
  halo(S, 28, 26 + b, 7, glow);
  cracks(S, 22, 30, 20, 22, 4, stone, r);
  // moss and a sun/moon carving on the chest
  if (dusk) { S.circ(32, 42 + b, 3, 'glowV', 1); S.circ(33, 41 + b, 2.5, stone); } else { S.circ(32, 42 + b, 3, 'gold', 2); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; S.px(32 + Math.cos(a) * 5, 42 + b + Math.sin(a) * 5, 'gold', 2); } }
  fur(S, 18, 54, 46, 54, 2, 'moss', r, 0);
}
