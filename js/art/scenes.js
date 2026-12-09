// Scene vignettes for non-combat rooms: the shop merchant, reward spoils, and one illustration per event.
// 120x64 art pixels, auto-shaded by Spr, over a small act-tinted backdrop. Deterministic per id.
import { Spr, hrand } from './px.js';

export const SW = 120, SH = 64;
const BACK = {
  1: ['#071410', '#10261e', '#1a3a2c', '#0b1a12'],
  2: ['#080a1c', '#14183a', '#22285a', '#0c0f24'],
  3: ['#140906', '#2a140b', '#45200f', '#1a0d08'],
  4: ['#0e0208', '#240612', '#3e0c1e', '#14040a'],
};

function backdrop(c, act, r, opt = {}) {
  const B = BACK[act] || BACK[1];
  for (let y = 0; y < SH; y++) {
    const t = y / SH, i = t < 0.33 ? 0 : t < 0.66 ? 1 : 2;
    c.fillStyle = B[i]; c.fillRect(0, y, SW, 1);
    if (t > 0.28 && t < 0.38 || t > 0.61 && t < 0.71) { c.fillStyle = B[Math.min(2, i + 1)]; for (let x = y & 1; x < SW; x += 2) c.fillRect(x, y, 1, 1); }
  }
  for (let k = 0; k < 22; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.15 + r() * 0.3) + ')'; c.fillRect(Math.floor(r() * SW), Math.floor(r() * SH * 0.5), 1, 1); }
  // light pool behind the subject
  const g = c.createRadialGradient(SW / 2, SH * 0.6, 2, SW / 2, SH * 0.6, 46);
  g.addColorStop(0, opt.glow || 'rgba(255,220,150,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  // ground
  c.fillStyle = B[3]; c.fillRect(0, SH - 12, SW, 12);
  c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(0, SH - 12, SW, 1);
}
function finish(c, S) {
  c.drawImage(S.render(), 0, 0);
  // vignette corners
  const g = c.createRadialGradient(SW / 2, SH / 2, SH * 0.45, SW / 2, SH / 2, SW * 0.7);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
  c.fillStyle = g; c.fillRect(0, 0, SW, SH);
}
const G0 = SH - 12; // ground line

// ---------- shared figure pieces ----------
function robe(S, x, top, wid, ramp, hood = true) {
  S.poly([x - wid * 0.35, top + 6, x + wid * 0.35, top + 6, x + wid * 0.6, G0, x - wid * 0.6, G0], ramp);
  if (hood) { S.oval(x, top + 4, wid * 0.32, 5, ramp); S.oval(x, top + 5, wid * 0.2, 3, 'ink', 0); }
}
function eyes(S, x, y, ramp = 'glowY', gap = 2) { S.px(x - gap, y, ramp, 3); S.px(x + gap, y, ramp, 3); }
function candle(S, x, y, h) { S.rect(x, y - h, 2, h, 'bone'); S.px(x, y - h - 1, 'glowY', 3); S.px(x + 1, y - h - 1, 'glowY', 2); S.px(x, y - h - 2, 'glowY', 2); }
function skull(S, x, y) { S.oval(x, y, 3, 2.5, 'bone'); S.rect(x - 2, y + 2, 4, 2, 'bone'); S.px(x - 1, y, 'ink', 0); S.px(x + 1, y, 'ink', 0); }
function coinPile(S, x, y, n, r) { for (let i = 0; i < n; i++) { const a = r() * Math.PI, d = r() * 6; S.oval(x + Math.cos(a) * d * 1.6, y - Math.sin(a) * d * 0.6, 1.6, 1, 'gold'); } }
function moth(S, x, y, ramp = 'pale') { S.tri(x, y, x - 3, y - 2, x - 3, y + 2, ramp); S.tri(x, y, x + 3, y - 2, x + 3, y + 2, ramp); S.px(x, y, 'ink', 1); }
function lantern(S, x, y) { S.rect(x - 2, y, 5, 6, 'iron'); S.rect(x - 1, y + 1, 3, 4, 'glowY'); S.px(x, y - 1, 'iron'); }
function bottle(S, x, y, ramp) { S.rect(x - 1, y - 7, 2, 2, 'bone'); S.oval(x, y - 3, 2.5, 3, ramp); }
function tree(S, x, h, r) { S.rect(x - 2, G0 - h, 4, h, 'bark'); for (let k = 0; k < 6; k++) { const by = G0 - h + r() * h * 0.6, dir = r() < 0.5 ? -1 : 1; S.line(x, by, x + dir * (4 + r() * 8), by - 3 - r() * 4, 'bark'); } }

// ---------- the merchant (shop) ----------
/** Animated merchant frames: a robed figure made of moths and coins behind a laden counter. */
export function merchantFrames(act = 1) {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const r = hrand('merchant');
    const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
    const c = cv.getContext('2d');
    backdrop(c, act, r, { glow: 'rgba(255,200,120,0.28)' });
    const S = new Spr(SW, SH);
    // hanging wares: lanterns, bones, charms on a line
    S.line(6, 6, SW - 6, 9, 'bark');
    for (let k = 0; k < 7; k++) { const x = 14 + k * 15, y = 7 + Math.round(k * 0.4); S.line(x, y, x, y + 4 + (k % 3) * 2, 'iron'); if (k % 3 === 0) lantern(S, x, y + 6 + (k % 3) * 2); else if (k % 3 === 1) skull(S, x, y + 9); else S.circ(x, y + 9, 2, 'brass'); }
    // the merchant: hunched robe, hood with glowing coin-eyes, moth-wing shawl
    const mx = 60, bob = f === 1 || f === 2 ? 1 : 0;
    robe(S, mx, 14 + bob, 30, 'cloth');
    S.poly([mx - 16, 24 + bob, mx - 4, 20 + bob, mx - 6, 36, mx - 20, 34], 'pale');
    S.poly([mx + 16, 24 + bob, mx + 4, 20 + bob, mx + 6, 36, mx + 20, 34], 'pale');
    for (let k = 0; k < 4; k++) { S.px(mx - 14 + k * 2, 27 + bob + k, 'ash'); S.px(mx + 14 - k * 2, 27 + bob + k, 'ash'); }
    S.circ(mx - 2, 19 + bob, 1, 'glowY', 2); S.circ(mx + 2, 19 + bob, 1, 'glowY', 2);
    // long fingers on the counter, one holding a coin
    S.line(mx - 10, 38, mx - 6, 41, 'bone'); S.line(mx + 10, 38, mx + 7, 41, 'bone'); S.circ(mx + 8, 40, 1.5, 'gold');
    // counter: plank top with a cloth runner and wares
    S.rect(14, 41, 92, 4, 'wood'); S.rect(16, 45, 88, G0 - 45, 'bark');
    S.rect(24, 41, 72, 2, 'plum');
    for (let k = 0; k < 6; k++) S.rect(18 + k * 15, 47, 1, G0 - 49, 'bark', 1);
    bottle(S, 26, 41, 'glowG'); bottle(S, 31, 41, 'glowR'); bottle(S, 89, 41, 'glowB');
    coinPile(S, 98, 40, 12, r);
    candle(S, 19, 41, 5); candle(S, 102, 41, 4);
    S.rect(36, 37, 8, 4, 'wood'); S.rect(37, 36, 6, 1, 'bone'); // a little book
    // moths circling the hood (animated)
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + f * 0.5, x = mx + Math.cos(a) * 22, y = 18 + Math.sin(a) * 7; moth(S, Math.round(x), Math.round(y), k % 2 ? 'pale' : 'bone'); }
    finish(c, S);
    frames.push(cv);
  }
  return frames;
}

// ---------- reward spoils ----------
export function spoilsScene(kind = 'normal', act = 1) {
  const r = hrand('spoils' + kind);
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
  const c = cv.getContext('2d');
  backdrop(c, act, r, { glow: kind === 'boss' ? 'rgba(255,210,90,0.35)' : 'rgba(200,220,255,0.18)' });
  const S = new Spr(SW, SH);
  // a fallen foe's remains on the left, an open satchel of loot in the middle
  for (let k = 0; k < 5; k++) S.line(14 + k * 4, G0 - 1, 20 + k * 3, G0 - 4 - (k % 2) * 2, 'bone');
  skull(S, 30, G0 - 4);
  S.line(36, G0 - 2, 50, G0 - 12, 'iron'); S.line(50, G0 - 12, 53, G0 - 15, 'iron'); // broken blade
  if (kind === 'boss' || kind === 'elite') {
    // chest
    S.rect(52, G0 - 14, 26, 14, 'wood'); S.rect(52, G0 - 20, 26, 6, 'wood', 3);
    S.rect(52, G0 - 14, 26, 2, 'brass'); S.rect(63, G0 - 12, 4, 4, 'gold');
    S.rect(54, G0 - 22, 22, 2, 'glowY', 2);
    coinPile(S, 66, G0 - 15, 10, r);
  } else {
    S.oval(65, G0 - 6, 10, 6, 'cloth'); S.oval(65, G0 - 11, 7, 2, 'cloth', 1); S.line(58, G0 - 12, 72, G0 - 12, 'rust');
    coinPile(S, 78, G0 - 1, 9, r);
  }
  // a glowing card face standing up out of the loot
  S.rect(84, G0 - 22, 12, 17, 'bone'); S.rect(85, G0 - 21, 10, 8, 'ink', 1); S.circ(90, G0 - 17, 2, 'glowV');
  S.rect(86, G0 - 11, 8, 1, 'ash'); S.rect(86, G0 - 9, 6, 1, 'ash');
  for (let k = 0; k < 10; k++) S.px(84 + Math.floor(r() * 14), G0 - 24 - Math.floor(r() * 10), 'glowY', 2);
  finish(c, S);
  return cv;
}

// ---------- events ----------
const EV = {
  shrine(S, r) { S.rect(52, 18, 16, G0 - 18, 'slate'); S.tri(50, 18, 60, 8, 70, 18, 'slate'); S.oval(60, 28, 4, 5, 'pale'); S.px(58, 27, 'ink', 0); S.px(62, 27, 'ink', 0); S.line(58, 28, 57, 40, 'ink', 0); S.line(62, 28, 63, 40, 'ink', 0); S.oval(60, G0 - 1, 12, 2, 'ink', 1); for (const x of [46, 50, 70, 74]) candle(S, x, G0, 3 + (x % 3)); },
  peddler(S) { robe(S, 60, 14, 26, 'rust'); lantern(S, 56, 16); lantern(S, 63, 16); S.line(70, 20, 82, G0, 'bark'); lantern(S, 82, 14); S.line(82, 14, 82, 10, 'iron'); S.rect(38, G0 - 8, 12, 8, 'wood'); lantern(S, 41, G0 - 14); lantern(S, 47, G0 - 13); },
  mushrooms(S, r) { for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, x = 60 + Math.cos(a) * 30, y = G0 - 2 + Math.sin(a) * 5, s = 1 + (k % 3 === 0 ? 1 : 0); S.rect(x - 1, y - 4 * s, 2, 4 * s, 'bone'); S.oval(x, y - 4 * s, 3 * s, 1.6 * s, 'fungus'); S.px(x, y - 4 * s - 1, 'glowP', 3); } S.oval(60, G0 - 2, 6, 2, 'ink', 1); eyes(S, 60, G0 - 2, 'glowR'); },
  pilgrim(S) { robe(S, 58, 26, 20, 'sand'); S.oval(58, 30, 3, 3, 'skin'); S.line(66, 38, 72, 42, 'bone'); S.oval(73, 43, 3, 2, 'iron'); S.line(48, 22, 46, G0, 'bark'); for (let k = 0; k < 4; k++) S.line(54, 38 + k * 2, 62, 38 + k * 2, 'bone', 1); },
  dice(S, r) { S.rect(46, G0 - 14, 28, 14, 'slate'); S.rect(44, G0 - 16, 32, 3, 'slate', 3); for (const [x, sit] of [[36, 0], [84, 1], [60, 2]]) { if (sit === 2) continue; skull(S, x, G0 - 20); S.rect(x - 2, G0 - 17, 4, 8, 'bone'); S.line(x - 2, G0 - 14, x + (sit ? -8 : 8), G0 - 16, 'bone'); } for (const [x, y] of [[54, G0 - 18], [60, G0 - 17], [66, G0 - 18]]) { S.rect(x - 2, y - 2, 4, 4, 'bone'); S.px(x, y, 'ink', 0); } S.rect(58, G0 - 26, 4, 0, 'bone'); },
  pool(S) { S.oval(60, G0 + 2, 34, 8, 'water', 2); S.oval(60, G0 + 2, 28, 5, 'water', 3); S.oval(60, G0, 4, 2, 'white'); for (const x of [26, 94]) { S.rect(x - 1, G0 - 8, 2, 8, 'leaf'); S.line(x, G0 - 8, x - 3, G0 - 12, 'leaf'); } robe(S, 60, G0 - 22, 10, 'water', true); },
  hag(S) { robe(S, 60, 12, 30, 'ink'); for (let k = 0; k < 10; k++) S.line(46 + k * 3, 24 + (k % 2), 44 + k * 3, 40, 'ink', 2); S.oval(60, 18, 4, 4, 'pale'); eyes(S, 60, 18, 'glowY', 1); S.line(60, 20, 64, 23, 'pale'); S.line(72, 28, 82, 14, 'bark'); S.circ(82, 13, 2, 'glowG'); S.tri(36, 24, 40, 20, 44, 24, 'ink'); S.px(41, 22, 'glowR', 3); },
  reliquary(S) { S.oval(60, G0 + 4, 50, 12, 'water', 1); S.rect(48, G0 - 12, 24, 12, 'gold'); S.tri(46, G0 - 12, 60, G0 - 22, 74, G0 - 12, 'gold'); S.rect(58, G0 - 18, 4, 6, 'glowY'); for (let k = 0; k < 14; k++) { const x = 30 + k * 4, y = G0 - 2 + Math.round(Math.sin(k * 0.8) * 2); S.px(x, y, 'teal', 3); } eyes(S, 88, G0 - 3, 'glowR', 1); },
  library(S, r) { for (const x of [18, 44, 76, 102]) { S.rect(x - 10, 8, 20, G0 - 8, 'wood'); for (let y = 14; y < G0; y += 9) { S.rect(x - 10, y, 20, 1, 'wood', 1); for (let b = 0; b < 6; b++) S.rect(x - 9 + b * 3, y - 6, 2, 6, ['rust', 'slate', 'plum', 'moss'][Math.floor(r() * 4)]); } } S.oval(60, G0 - 18, 8, 3, 'bone'); S.px(60, G0 - 22, 'glowY', 3); for (let k = 0; k < 8; k++) S.px(56 + k, G0 - 26 - (k % 3), 'ink', 1); },
  bells(S, r) { S.rect(58, 12, 4, G0 - 12, 'bark'); for (let k = 0; k < 6; k++) { const dir = k % 2 ? 1 : -1, y = 14 + k * 5; S.line(60, y + 4, 60 + dir * (14 + k * 2), y, 'bark'); } for (let k = 0; k < 16; k++) { const x = 34 + Math.floor(r() * 52), y = 16 + Math.floor(r() * 26); S.line(x, y - 2, x, y, 'iron'); S.oval(x, y + 1, 1.5, 1.5, 'brass'); } S.oval(76, 24, 2.5, 2.5, 'glowY'); },
  statue(S) { S.oval(60, 22, 20, 18, 'sand'); S.rect(40, 30, 40, G0 - 30, 'sand'); S.rect(44, 4, 32, 6, 'gold'); for (const x of [46, 54, 62, 70]) S.tri(x, 4, x + 3, -2, x + 6, 4, 'gold'); S.circ(52, 20, 3, 'gold'); S.rect(65, 19, 6, 2, 'ink', 0); S.line(48, 30, 72, 30, 'sand', 1); S.oval(60, G0, 40, 3, 'sand', 1); },
  forge(S, r) { S.rect(40, G0 - 10, 18, 10, 'iron'); S.rect(36, G0 - 13, 26, 4, 'iron', 3); S.rect(70, G0 - 26, 22, 26, 'slate'); S.rect(74, G0 - 16, 14, 10, 'ink', 0); for (let k = 0; k < 12; k++) S.px(75 + Math.floor(r() * 12), G0 - 8 - Math.floor(r() * 8), r() < 0.5 ? 'ash' : 'white', 2); S.line(48, G0 - 15, 56, G0 - 24, 'wood'); S.rect(54, G0 - 27, 6, 4, 'iron'); },
  knight(S) { S.rect(52, 20, 16, 22, 'iron'); S.oval(60, 16, 6, 6, 'iron'); S.rect(56, 15, 8, 1, 'ink', 0); S.rect(54, 42, 5, G0 - 42, 'iron'); S.rect(61, 42, 5, G0 - 42, 'iron'); S.line(72, 14, 72, G0, 'iron'); S.rect(69, 30, 7, 2, 'brass'); S.rect(42, 26, 9, 14, 'teal'); for (let k = 0; k < 6; k++) S.px(50 + k * 3, 24 + (k % 2) * 8, 'moss'); S.tri(84, G0, 90, G0 - 8, 96, G0, 'glowR'); S.tri(87, G0, 90, G0 - 5, 93, G0, 'glowY'); },
  well(S) { S.oval(60, G0 - 6, 16, 6, 'slate'); S.rect(44, G0 - 12, 32, 10, 'slate'); S.oval(60, G0 - 12, 14, 4, 'ink', 0); S.rect(46, 16, 2, G0 - 28, 'wood'); S.rect(72, 16, 2, G0 - 28, 'wood'); S.tri(42, 18, 60, 8, 78, 18, 'wood'); S.line(60, 18, 60, 30, 'iron'); S.rect(58, 30, 4, 4, 'wood'); for (let k = 0; k < 5; k++) S.px(52 + k * 4, G0 - 12, 'glowB', 2); },
  altar_thorn(S, r) { S.rect(46, G0 - 14, 28, 14, 'bark'); for (let k = 0; k < 20; k++) { const x = 40 + r() * 40, y = G0 - r() * 30; S.line(x, y, x + (r() - 0.5) * 10, y - 6, 'leaf'); S.px(x, y - 3, 'bone'); } S.circ(60, G0 - 20, 3, 'glowG'); },
  belfry(S) { S.rect(44, 10, 4, G0 - 10, 'slate'); S.rect(72, 10, 4, G0 - 10, 'slate'); S.tri(40, 12, 60, 0, 80, 12, 'slate'); S.rect(44, 12, 32, 3, 'slate', 3); S.line(60, 15, 60, 24, 'iron'); S.oval(60, 34, 9, 6, 'ink', 0); for (let k = 0; k < 6; k++) S.px(52 + k * 3, 30 + (k % 2) * 6, 'glowY', 2); },
  grave(S) { S.rect(30, G0 - 4, 40, 6, 'bark'); S.rect(32, G0 - 2, 36, 4, 'ink', 0); S.rect(74, G0 - 26, 14, 26, 'slate'); S.oval(81, G0 - 26, 7, 4, 'slate'); S.line(26, G0 - 10, 30, G0, 'wood'); S.rect(24, G0 - 14, 6, 4, 'iron'); S.circ(81, G0 - 16, 2, 'glowB'); },
  chapel(S, r) { for (let k = 0; k < 5; k++) { const x = 20 + k * 20; S.rect(x - 6, 10, 12, G0 - 14, 'pale'); S.rect(x - 4, 12, 8, G0 - 18, 'white', 1); S.tri(x - 6, 10, x, 4, x + 6, 10, 'pale'); robe(S, x, 26, 6, k % 2 ? 'violet' : 'gold'); } },
  augur(S) { S.rect(36, G0 - 14, 48, 4, 'wood'); S.rect(40, G0 - 10, 3, 10, 'wood'); S.rect(77, G0 - 10, 3, 10, 'wood'); S.rect(42, G0 - 15, 36, 1, 'plum'); for (const [x, y] of [[50, -17], [56, -18], [62, -17], [70, -18]]) S.rect(x, G0 + y, 3, 2, 'bone'); candle(S, 44, G0 - 15, 6); candle(S, 76, G0 - 15, 5); S.oval(60, 18, 8, 6, 'glowP', 1); eyes(S, 60, 18, 'white'); },
};

const evCache = new Map();
export function eventScene(id, art, act = 1) {
  const key = id + ':' + act;
  if (evCache.has(key)) return evCache.get(key);
  const r = hrand('ev' + id);
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
  const c = cv.getContext('2d');
  backdrop(c, act, r);
  const S = new Spr(SW, SH);
  // framing trees / pillars per act, behind the subject
  if (act === 1) { tree(S, 8, 50, r); tree(S, 112, 44, r); }
  else if (act === 2) { S.rect(2, 4, 8, G0 - 4, 'slate'); S.rect(110, 4, 8, G0 - 4, 'slate'); }
  else { S.rect(4, 20, 7, G0 - 20, 'sand'); S.rect(109, 12, 7, G0 - 12, 'sand'); }
  (EV[art] || EV.shrine)(S, r);
  finish(c, S);
  evCache.set(key, cv);
  return cv;
}
export const EVENT_ART = Object.keys(EV);
