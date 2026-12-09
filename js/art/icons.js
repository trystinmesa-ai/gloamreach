// Motif library: card illustrations, relic/item icons, status & intent icons, map node icons.
import { Spr, hrand, RAMPS } from './px.js';

const cache = new Map();
const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

// ---------- motifs: draw centered in a w x h box using palette {a: main ramp, b: second ramp, g: glow ramp} ----------
const M = {
  blade(S, w, h, p, r) { const cx = w / 2, cy = h / 2; const L = Math.min(w, h) * 0.42; S.line(cx - L, cy + L, cx + L * 0.8, cy - L * 0.8, 'iron', undefined, 3); S.line(cx - L * 0.5, cy + L * 0.2, cx - L * 0.1, cy + L * 0.65, p.b); S.line(cx - L, cy + L, cx - L * 0.6, cy + L * 0.6, 'wood', undefined, 2); S.line(cx - L * 0.4, cy + L * 0.4, cx + L * 0.7, cy - L * 0.7, 'white', 3); },
  slash(S, w, h, p) { const cx = w / 2, cy = h / 2; for (let i = 0; i < 3; i++) S.line(cx - 12 + i * 5, cy + 9, cx + 4 + i * 5, cy - 9, p.g, 2 + (i === 1 ? 1 : 0)); },
  shield(S, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.38; S.poly([cx - R, cy - R * 0.9, cx + R, cy - R * 0.9, cx + R, cy, cx, cy + R * 1.1, cx - R, cy], p.a); S.poly([cx - R * 0.55, cy - R * 0.55, cx + R * 0.55, cy - R * 0.55, cx + R * 0.55, cy - R * 0.05, cx, cy + R * 0.6, cx - R * 0.55, cy - R * 0.05], p.b); S.px(cx, cy - R * 0.2, p.g, 3); },
  eye(S, w, h, p, r) { const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36; S.oval(cx, cy, R * 1.4, R * 0.75, 'bone'); S.circ(cx, cy, R * 0.6, p.g, 2); S.circ(cx, cy, R * 0.28, 'ink', 0); S.px(cx - R * 0.25, cy - R * 0.3, 'white', 4); for (let i = 0; i < 5; i++) S.line(cx - R * 1.2 + i * R * 0.6, cy - R * 0.75, cx - R * 1.4 + i * R * 0.7, cy - R * 1.2, p.a); },
  scythe(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx - 10, cy + 12, cx + 6, cy - 12, 'wood', undefined, 2); for (let i = 0; i < 14; i++) { const t = i / 13, x = cx + 6 - Math.sin(t * 2.4) * 16, y = cy - 12 + t * 6 + Math.cos(t * 3) * 2; S.circ(x, y, 1.3 - t * 0.5, 'iron'); } S.px(cx - 6, cy - 9, p.g, 3); },
  skull(S, w, h, p) { const cx = w / 2, cy = h / 2 - 1, R = Math.min(w, h) * 0.32; S.oval(cx, cy, R, R * 0.95, 'bone'); S.rect(cx - R * 0.55, cy + R * 0.6, R * 1.1, R * 0.6, 'bone'); S.circ(cx - R * 0.4, cy, R * 0.28, 'ink', 0); S.circ(cx + R * 0.4, cy, R * 0.28, 'ink', 0); S.px(cx - R * 0.4, cy, p.g, 3); S.px(cx + R * 0.4, cy, p.g, 3); S.px(cx, cy + R * 0.4, 'ink', 0); },
  bell(S, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36; S.poly([cx - R * 0.6, cy - R * 0.6, cx + R * 0.6, cy - R * 0.6, cx + R, cy + R * 0.7, cx - R, cy + R * 0.7], 'brass'); S.oval(cx, cy - R * 0.6, R * 0.6, R * 0.35, 'brass'); S.rect(cx - R * 1.1, cy + R * 0.65, R * 2.2, 2, 'brass', 1); S.circ(cx, cy + R * 0.95, R * 0.22, 'iron'); for (let i = 1; i <= 2; i++) { S.line(cx + R + i * 3, cy - 4, cx + R + i * 3, cy + 4, p.g, 2); S.line(cx - R - i * 3, cy - 4, cx - R - i * 3, cy + 4, p.g, 2); } },
  flame(S, w, h, p, r) { const cx = w / 2, cy = h / 2 + 2, R = Math.min(w, h) * 0.38; S.poly([cx - R * 0.8, cy + R * 0.5, cx, cy - R * 1.3, cx + R * 0.8, cy + R * 0.5, cx, cy + R * 0.9], 'glowR', 2); S.poly([cx - R * 0.5, cy + R * 0.5, cx + R * 0.1, cy - R * 0.7, cx + R * 0.5, cy + R * 0.5, cx, cy + R * 0.8], 'glowY', 2); S.oval(cx, cy + R * 0.4, R * 0.25, R * 0.3, 'white', 3); },
  wind(S, w, h, p) { const cx = w / 2, cy = h / 2; for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) { const t = i / 19, a = t * 4.5 + k * 2; S.px(cx - 14 + t * 28, cy - 6 + k * 6 + Math.sin(a) * 2, p.g, 2 + (i % 3 === 0 ? 1 : 0)); } },
  rock(S, w, h, p) { const cx = w / 2, cy = h / 2 + 2; S.poly([cx - 13, cy + 8, cx - 9, cy - 5, cx - 1, cy - 10, cx + 8, cy - 6, cx + 13, cy + 8], 'slate'); S.poly([cx - 4, cy + 8, cx - 1, cy - 2, cx + 6, cy + 1, cx + 7, cy + 8], 'iron'); S.line(cx - 6, cy - 2, cx - 3, cy + 3, 'ink', 0); },
  dice(S, w, h, p, r) { const draw = (x, y, n) => { S.rect(x, y, 9, 9, 'bone'); const pips = { 1: [[4, 4]], 2: [[2, 2], [6, 6]], 3: [[2, 2], [4, 4], [6, 6]], 4: [[2, 2], [6, 2], [2, 6], [6, 6]], 5: [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]], 6: [[2, 2], [6, 2], [2, 4], [6, 4], [2, 6], [6, 6]] }[n]; for (const [a, b] of pips) S.px(x + a, y + b, 'ink', 0); }; draw(w / 2 - 11, h / 2 - 5, 1 + Math.floor(r() * 6)); draw(w / 2 + 1, h / 2 - 2, 1 + Math.floor(r() * 6)); },
  mirror(S, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36; S.oval(cx, cy, R * 0.8, R, 'gold'); S.oval(cx, cy, R * 0.6, R * 0.8, 'pale', 3); S.oval(cx + R * 0.15, cy, R * 0.4, R * 0.75, 'violet', 2); S.line(cx - R * 0.3, cy - R * 0.6, cx + R * 0.2, cy + R * 0.5, 'white', 4); },
  sun(S, w, h, p) { const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.22; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; S.line(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3, cx + Math.cos(a) * R * 2, cy + Math.sin(a) * R * 2, 'glowY', 2); } S.circ(cx, cy, R, 'glowY', 3); S.circ(cx, cy, R * 0.5, 'white', 3); },
  drop(S, w, h, p) { const cx = w / 2, cy = h / 2 + 2, R = Math.min(w, h) * 0.3; S.circ(cx, cy, R, 'blood'); S.tri(cx - R * 0.85, cy - R * 0.4, cx, cy - R * 2, cx + R * 0.85, cy - R * 0.4, 'blood'); S.px(cx - R * 0.4, cy - R * 0.2, 'rose', 4); },
  thorns(S, w, h, p, r) { const cx = w / 2, cy = h / 2; for (let k = 0; k < 3; k++) { let x = cx - 14, y = cy - 6 + k * 6; for (let i = 0; i < 14; i++) { const nx = x + 2, ny = y + (r() - 0.5) * 3; S.line(x, y, nx, ny, 'bark'); if (i % 3 === 0) S.line(nx, ny, nx + 1, ny - 3, 'bark'); x = nx; y = ny; } } S.px(cx + 3, cy, p.g, 3); },
  moth(S, w, h, p) { const cx = w / 2, cy = h / 2; S.poly([cx, cy, cx - 13, cy - 8, cx - 12, cy + 7], 'violet'); S.poly([cx, cy, cx + 13, cy - 8, cx + 12, cy + 7], 'violet'); S.circ(cx - 7, cy - 2, 2, 'glowY', 2); S.circ(cx + 7, cy - 2, 2, 'glowY', 2); S.oval(cx, cy, 1.5, 6, 'cloth'); },
  lantern(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx, cy - 12, cx, cy - 8, 'iron'); S.rect(cx - 5, cy - 8, 10, 2, 'iron'); S.rect(cx - 4, cy - 6, 8, 11, p.g, 2); S.rect(cx - 2, cy - 4, 4, 6, 'white', 3); S.rect(cx - 5, cy + 5, 10, 2, 'iron'); S.line(cx - 4, cy - 6, cx - 4, cy + 4, 'iron'); S.line(cx + 4, cy - 6, cx + 4, cy + 4, 'iron'); },
  wisp(S, w, h, p) { const cx = w / 2, cy = h / 2; S.circ(cx, cy - 2, 6, p.g, 2); S.circ(cx, cy - 3, 3.5, p.g, 3); S.tri(cx - 5, cy + 1, cx + 5, cy + 1, cx + 3, cy + 11, p.g, 1); S.px(cx - 2, cy - 3, 'white', 4); S.px(cx + 2, cy - 3, 'white', 4); },
  rat(S, w, h, p) { const cx = w / 2, cy = h / 2 + 3; S.oval(cx, cy, 8, 4.5, 'ash'); S.oval(cx + 7, cy - 2, 4, 3.5, 'ash'); S.px(cx + 9, cy - 3, 'glowR', 3); S.line(cx - 8, cy, cx - 14, cy - 5, 'rose'); },
  hand(S, w, h, p) { const cx = w / 2, cy = h / 2 + 3; S.rect(cx - 13, cy + 6, 26, 4, 'bark'); S.oval(cx, cy + 1, 5, 4, 'pale'); for (let i = 0; i < 4; i++) S.line(cx - 4 + i * 2.6, cy - 1, cx - 5 + i * 3, cy - 9 + (i === 0 ? 3 : 0), 'pale', undefined, 2); S.px(cx, cy - 12, p.g, 3); },
  coin(S, w, h, p) { const cx = w / 2, cy = h / 2; S.circ(cx, cy, 8, 'gold'); S.circ(cx, cy, 5.5, 'gold', 1); S.circ(cx, cy, 2, p.g, 3); },
  hourglass(S, w, h, p) { const cx = w / 2, cy = h / 2; S.rect(cx - 7, cy - 11, 14, 2, 'wood'); S.rect(cx - 7, cy + 9, 14, 2, 'wood'); S.poly([cx - 5, cy - 9, cx + 5, cy - 9, cx, cy, ], 'glowB', 2); S.poly([cx, cy, cx + 5, cy + 9, cx - 5, cy + 9], 'sand'); },
  root(S, w, h, p, r) { const cx = w / 2, cy = h / 2; for (let k = 0; k < 4; k++) { let x = cx + (k - 1.5) * 4, y = cy - 12; for (let i = 0; i < 10; i++) { const nx = x + (r() - 0.5) * 4, ny = y + 2.4; S.line(x, y, nx, ny, 'bark', undefined, 2 - i * 0.12); x = nx; y = ny; } } },
  mushroom(S, w, h, p) { const cx = w / 2, cy = h / 2; S.rect(cx - 2, cy - 1, 4, 10, 'pale'); S.oval(cx, cy - 3, 10, 6, 'fungus'); S.px(cx - 4, cy - 5, 'bone', 4); S.px(cx + 3, cy - 6, 'bone', 4); },
  chain(S, w, h, p) { const cx = w / 2, cy = h / 2; for (let i = 0; i < 4; i++) { S.oval(cx - 12 + i * 8, cy - 4 + (i % 2) * 6, 4, 3, 'iron'); S.oval(cx - 12 + i * 8, cy - 4 + (i % 2) * 6, 2, 1, null); } },
  heart(S, w, h, p) { const cx = w / 2, cy = h / 2; S.circ(cx - 4, cy - 2, 5, 'blood'); S.circ(cx + 4, cy - 2, 5, 'blood'); S.tri(cx - 9, cy, cx + 9, cy, cx, cy + 10, 'blood'); S.px(cx - 5, cy - 4, 'rose', 4); },
  crown(S, w, h, p) { const cx = w / 2, cy = h / 2 + 2; S.poly([cx - 11, cy + 5, cx + 11, cy + 5, cx + 12, cy - 7, cx + 6, cy - 1, cx, cy - 9, cx - 6, cy - 1, cx - 12, cy - 7], 'gold'); S.px(cx, cy - 2, 'glowR', 3); S.px(cx - 6, cy + 2, 'glowB', 3); S.px(cx + 6, cy + 2, 'glowG', 3); },
  jar(S, w, h, p) { const cx = w / 2, cy = h / 2; S.rect(cx - 6, cy - 5, 12, 13, p.g, 2); S.rect(cx - 4, cy - 9, 8, 4, 'bark'); S.px(cx - 3, cy - 2, 'white', 4); },
  ring(S, w, h, p) { const cx = w / 2, cy = h / 2 + 2; S.circ(cx, cy, 7, 'gold'); S.circ(cx, cy, 4.5, null); S.circ(cx, cy - 7, 2.5, p.g, 3); },
  feather(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx - 8, cy + 10, cx + 8, cy - 10, 'pale'); for (let i = 0; i < 10; i++) { const x = cx - 6 + i * 1.5, y = cy + 8 - i * 2; S.line(x, y, x - 4, y - 2, p.a); S.line(x, y, x + 2, y + 3, p.a); } },
  bone(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx - 9, cy + 6, cx + 9, cy - 6, 'bone', undefined, 3); for (const [x, y] of [[cx - 10, cy + 5], [cx - 8, cy + 8], [cx + 10, cy - 5], [cx + 8, cy - 8]]) S.circ(x, y, 2.2, 'bone'); },
  candle(S, w, h, p) { const cx = w / 2, cy = h / 2; S.rect(cx - 3, cy - 2, 6, 12, 'bone'); S.oval(cx, cy - 7, 2.5, 4, 'glowY', 2); S.px(cx, cy - 6, 'white', 3); },
  wave(S, w, h, p) { const cx = w / 2, cy = h / 2; for (let k = 0; k < 3; k++) for (let i = 0; i < 28; i++) S.px(cx - 14 + i, cy - 5 + k * 5 + Math.sin(i * 0.5 + k) * 2, 'water', 3); },
  fist(S, w, h, p) { const cx = w / 2, cy = h / 2; S.oval(cx, cy, 8, 7, p.a === 'moss' ? 'skin' : 'skin'); for (let i = 0; i < 4; i++) S.line(cx - 5 + i * 3.2, cy - 6, cx - 5 + i * 3.2, cy - 2, 'skin', 1); S.limb(cx - 6, cy + 6, cx - 12, cy + 12, 3, 3, p.a); S.px(cx + 9, cy - 4, p.g, 3); },
  scales(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx, cy - 10, cx, cy + 9, 'brass'); S.line(cx - 11, cy - 6, cx + 11, cy - 6, 'brass'); S.oval(cx - 10, cy + 1, 4, 2, 'glowY', 2); S.oval(cx + 10, cy + 1, 4, 2, 'glowV', 2); S.line(cx - 11, cy - 6, cx - 13, cy, 'brass'); S.line(cx + 11, cy - 6, cx + 13, cy, 'brass'); S.rect(cx - 4, cy + 9, 8, 2, 'brass'); },
  spiral(S, w, h, p) { const cx = w / 2, cy = h / 2; for (let i = 0; i < 60; i++) { const a = i * 0.32, rr = i * 0.2; S.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, p.g, 2 + (i % 4 === 0 ? 1 : 0)); } },
  leaf(S, w, h, p) { const cx = w / 2, cy = h / 2; S.oval(cx, cy, 5, 10, 'leaf'); S.line(cx, cy - 10, cx, cy + 12, 'moss'); },
  door(S, w, h, p) { const cx = w / 2, cy = h / 2; S.rect(cx - 7, cy - 6, 14, 17, 'violet'); S.oval(cx, cy - 6, 7, 6, 'violet'); S.rect(cx - 5, cy - 4, 10, 15, 'glowV', 2); },
  book(S, w, h, p) { const cx = w / 2, cy = h / 2; S.poly([cx - 12, cy - 6, cx, cy - 4, cx, cy + 8, cx - 12, cy + 6], 'pale'); S.poly([cx + 12, cy - 6, cx, cy - 4, cx, cy + 8, cx + 12, cy + 6], 'pale'); for (let i = 0; i < 3; i++) S.line(cx - 10, cy - 2 + i * 3, cx - 3, cy - 1 + i * 3, 'ink', 1); },
  star(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx - 8, cy, cx + 8, cy, p.g, 3); S.line(cx, cy - 8, cx, cy + 8, p.g, 3); S.line(cx - 4, cy - 4, cx + 4, cy + 4, p.g, 2); S.line(cx - 4, cy + 4, cx + 4, cy - 4, p.g, 2); S.px(cx, cy, 'white', 4); },
  flask(S, w, h, p) { const cx = w / 2, cy = h / 2 + 2; S.circ(cx, cy + 1, 6, p.g, 2); S.rect(cx - 2, cy - 9, 4, 5, 'pale', 3); S.rect(cx - 3, cy - 10, 6, 2, 'bark'); S.px(cx - 2, cy - 1, 'white', 4); },
  weapon(S, w, h, p) { M.blade(S, w, h, p); },
  armor(S, w, h, p) { const cx = w / 2, cy = h / 2; S.poly([cx - 9, cy - 9, cx + 9, cy - 9, cx + 11, cy - 3, cx + 7, cy + 10, cx - 7, cy + 10, cx - 11, cy - 3], p.a); S.oval(cx, cy - 9, 4, 2, null); S.line(cx, cy - 6, cx, cy + 9, p.b); },
  rune(S, w, h, p) { const cx = w / 2, cy = h / 2; S.line(cx, cy - 10, cx, cy + 10, p.g, 3); S.line(cx, cy - 4, cx - 7, cy - 10, p.g, 3); S.line(cx, cy + 2, cx + 7, cy - 4, p.g, 3); S.line(cx, cy + 4, cx - 6, cy + 10, p.g, 2); },
};

const MAP = [
  [/scythe|reap|harvest/, 'scythe'], [/skull|death|grave|bone_shield|ossuary|requiem|legion|conscript/, 'skull'], [/bell|toll|chord|hymn/, 'bell'],
  [/fire|flame|ember|cinder|kindle|kata|immolat|sixes|forge|ash_|heart_ember|crown_cinder/, 'flame'], [/feather|wind|gale|whirl|flurry|echo|wing/, 'wind'],
  [/stone|mountain|rock|fist_stone|stance/, 'rock'], [/dice|die|knuckle|jackpot|bones|pair|straight|avalanche|snake|weights|double|twist|ruin|pouch|crooked|clover|pile/, 'dice'],
  [/mirror|glass|shard|shatter|kaleido|reliquary|saint|split|twin/, 'mirror'], [/halo|sun|radiance|dawn|corona|eclipse|sunray|sunstone/, 'sun'],
  [/blood|lash|tithe|vial_red|drain|feast|feed|offering|martyr|leech/, 'drop'], [/thorn|bramble|nettle|needle|briar|snare|wire|crown_thorn|hedge/, 'thorns'],
  [/moth/, 'moth'], [/lantern/, 'lantern'], [/wisp|soul/, 'wisp'], [/rat/, 'rat'], [/ghoul|raise|exhume|hand|grasp|command/, 'hand'],
  [/coin|purse|gold/, 'coin'], [/hourglass|hour/, 'hourglass'], [/root|bark|grudge|wilt|effigy/, 'root'], [/mushroom|spore|fester|bloom|rot/, 'mushroom'],
  [/chain|bond|vow/, 'chain'], [/heart|requit|kiss/, 'heart'], [/crown/, 'crown'], [/jar|urn/, 'jar'], [/ring|charm|amulet|locket|beads|rosary/, 'ring'],
  [/eye|stare|glance|mark|whisper|lens|omen|newt/, 'eye'], [/candle|tallow|censer/, 'candle'], [/wave|tide|water|brine/, 'wave'],
  [/fist|palm|strike|swing|knuckle_|spade/, 'fist'], [/scales|judge/, 'scales'], [/spiral|curse_wave|spread|whisper_all|hex/, 'spiral'], [/leaf|regrow/, 'leaf'],
  [/door|other/, 'door'], [/book|tome|library|tapestry/, 'book'], [/blade|cut|slash|dagger|nail|sickle|halberd|cleave|flail/, 'blade'],
  [/shield|ward|wall|plate|mail|carapace|skin|hide|cloak|veil/, 'shield'], [/flask/, 'flask'], [/bargain|maw|rite|prayer|curse|sigil|seal|idol/, 'rune'],
];
export function motifFor(name) { for (const [re, m] of MAP) if (re.test(name)) return m; return 'star'; }

export const CHAR_PAL = {
  hexwife: { a: 'moss', b: 'leaf', g: 'glowG', bg: ['#0e1a12', '#1d3322'] },
  bellmonk: { a: 'rust', b: 'brass', g: 'glowY', bg: ['#1c120a', '#3a2412'] },
  gravecaller: { a: 'slate', b: 'bone', g: 'glowB', bg: ['#0a1020', '#18263d'] },
  twiceborn: { a: 'violet', b: 'gold', g: 'glowV', bg: ['#140e22', '#2b2140'] },
  diviner: { a: 'plum', b: 'bone', g: 'glowP', bg: ['#1a0c18', '#36192f'] },
  any: { a: 'ash', b: 'iron', g: 'glowY', bg: ['#121014', '#2a2428'] },
  curse: { a: 'blood', b: 'ink', g: 'glowR', bg: ['#14060a', '#2e0c14'] },
  status: { a: 'ash', b: 'ink', g: 'glowR', bg: ['#101010', '#22201e'] },
};

/** Card illustration canvas (48x30). */
export function cardArt(id, artName, charId, type, face = 0) {
  return memo(`card:${id}:${face}`, () => {
    const W = 48, H = 30;
    const pal = CHAR_PAL[type === 'curse' ? 'curse' : type === 'status' ? 'status' : charId] || CHAR_PAL.any;
    const p = face === 1 ? { ...pal, g: 'glowV', a: 'violet', bg: ['#0c0814', '#1e1430'] } : pal;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, p.bg[1]); gr.addColorStop(1, p.bg[0]);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const r = hrand(id + face);
    // dithered horizon / atmosphere
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y > H * 0.65 && (x + y) % 2 === 0) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y, 1, 1); } }
    const glow = RAMPS[p.g][2];
    c.fillStyle = glow; c.globalAlpha = 0.18; c.beginPath(); c.arc(W / 2, H / 2, 13, 0, 7); c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { c.fillStyle = RAMPS[p.g][3]; c.globalAlpha = 0.5 + r() * 0.5; c.fillRect(Math.floor(r() * W), Math.floor(r() * H), 1, 1); }
    c.globalAlpha = 1;
    const S = new Spr(W, H);
    const m = M[motifFor(artName || id)] || M.star;
    m(S, W, H, p, r);
    c.drawImage(S.render(), 0, 0);
    // vignette
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < W; x++) { c.fillRect(x, 0, 1, 1); c.fillRect(x, H - 1, 1, 1); }
    for (let y = 0; y < H; y++) { c.fillRect(0, y, 1, 1); c.fillRect(W - 1, y, 1, 1); }
    return cv;
  });
}

/** Relic / equipment / draught icon (20x20). */
export function itemIcon(kind, id, artName, charId) {
  return memo(`item:${kind}:${id}`, () => {
    const S = new Spr(22, 22);
    const pal = CHAR_PAL[charId] || { a: 'brass', b: 'iron', g: kind === 'draught' ? pickGlow(id) : 'glowY' };
    let motif = kind === 'draught' ? 'flask' : motifFor(artName || id);
    if (kind === 'equip' && motif === 'star') motif = 'weapon';
    M[motif](S, 22, 22, pal, hrand(id));
    return S.render();
  });
}
function pickGlow(id) { const gl = ['glowR', 'glowG', 'glowB', 'glowY', 'glowV', 'glowP']; let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return gl[Math.abs(h) % gl.length]; }

// ---------- status & intent icons (13x13) ----------
const ST = {
  might(S) { S.line(2, 11, 10, 3, 'iron', undefined, 2); S.line(3, 7, 7, 11, 'brass'); S.px(10, 2, 'white', 4); },
  ward(S) { S.poly([2, 2, 11, 2, 11, 7, 6.5, 12, 2, 7], 'slate'); S.poly([4, 4, 9, 4, 9, 7, 6.5, 9.5, 4, 7], 'iron'); },
  exposed(S) { S.poly([2, 2, 11, 2, 11, 7, 6.5, 12, 2, 7], 'rust'); S.line(5, 2, 8, 11, 'ink', 0); },
  feeble(S) { S.line(2, 11, 6, 7, 'iron', undefined, 2); S.line(8, 5, 11, 2, 'iron', undefined, 2); S.px(7, 6, 'glowR', 3); },
  brittle(S) { S.poly([2, 2, 11, 2, 11, 7, 6.5, 12, 2, 7], 'ash'); S.line(4, 4, 9, 9, 'ink', 0); S.line(9, 4, 4, 9, 'ink', 0); },
  thorns(S) { S.line(1, 9, 12, 5, 'bark', undefined, 2); for (const x of [3, 6, 9]) S.line(x, 8 - (x / 4), x + 1, 3, 'bark'); },
  bleed(S) { S.circ(6.5, 8, 3.5, 'blood'); S.tri(3.5, 7, 6.5, 1, 9.5, 7, 'blood'); S.px(5, 7, 'rose', 4); },
  regrowth(S) { S.oval(6.5, 6.5, 3, 5.5, 'leaf'); S.line(6, 1, 6, 12, 'moss'); },
  sigil(S) { S.circ(6.5, 6.5, 5, 'glowB', 2); S.circ(6.5, 6.5, 3.4, null); S.line(6, 3, 6, 10, 'glowB', 3); },
  stun(S) { for (const [x, y] of [[3, 4], [9, 3], [6, 9]]) { S.px(x, y, 'glowY', 3); S.px(x - 1, y, 'glowY', 2); S.px(x + 1, y, 'glowY', 2); S.px(x, y - 1, 'glowY', 2); S.px(x, y + 1, 'glowY', 2); } },
  veil(S) { S.oval(6.5, 7, 5.5, 3.5, 'pale', 3); S.oval(4, 5, 3, 2.5, 'pale', 4); S.oval(9, 5, 2.5, 2, 'pale', 4); },
  wither(S) { S.oval(6.5, 6.5, 3, 5.5, 'bark'); S.line(6, 1, 6, 12, 'ink', 0); S.px(8, 4, 'ash', 3); },
  hex(S) { S.oval(6.5, 6.5, 5.5, 3.5, 'glowG', 2); S.circ(6.5, 6.5, 1.8, 'ink', 0); S.line(1, 1, 3, 3, 'glowG', 3); S.line(12, 1, 10, 3, 'glowG', 3); },
  cadence(S) { S.poly([3, 3, 10, 3, 11, 10, 2, 10], 'brass'); S.oval(6.5, 3, 3.5, 2, 'brass'); S.px(6, 11, 'iron', 2); },
  radiance(S) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; S.px(6.5 + Math.cos(a) * 5, 6.5 + Math.sin(a) * 5, 'glowY', 3); } S.circ(6.5, 6.5, 3, 'glowY', 3); },
  penance(S) { S.circ(6.5, 8, 3.5, 'glowV', 2); S.tri(3.5, 7, 6.5, 1, 9.5, 7, 'glowV', 2); },
  die(S) { S.rect(2, 2, 9, 9, 'bone'); S.px(4, 4, 'ink', 0); S.px(8, 8, 'ink', 0); S.px(6, 6, 'ink', 0); },
  skull(S) { S.circ(6.5, 5.5, 4, 'bone'); S.rect(4, 8, 5, 3, 'bone'); S.px(5, 5, 'ink', 0); S.px(8, 5, 'ink', 0); },
  draw(S) { S.rect(3, 2, 7, 9, 'pale'); S.rect(4, 3, 5, 7, 'slate'); S.px(6, 6, 'glowB', 3); },
  energy(S) { S.circ(6.5, 6.5, 5, 'glowY', 2); S.circ(6.5, 6.5, 2.5, 'white', 3); },
  tide(S) { M.wave(S, 13, 13, {}); },
  heart(S) { S.circ(4.5, 5, 3, 'blood'); S.circ(8.5, 5, 3, 'blood'); S.tri(1.5, 6, 11.5, 6, 6.5, 12, 'blood'); },
  gale(S) { for (let i = 0; i < 11; i++) { S.px(1 + i, 4 + Math.sin(i * 0.7) * 1.5, 'glowB', 3); S.px(1 + i, 9 + Math.sin(i * 0.7 + 2) * 1.5, 'glowB', 2); } },
  // intents
  atk(S) { S.line(2, 11, 10, 3, 'iron', undefined, 2); S.line(2, 8, 5, 11, 'rust', undefined, 2); S.px(10, 2, 'white', 4); S.px(11, 2, 'white', 4); },
  blk(S) { ST.ward(S); },
  buff(S) { S.tri(6.5, 1, 1, 7, 12, 7, 'glowG', 2); S.rect(4, 7, 5, 5, 'glowG', 2); },
  debuff(S) { S.tri(6.5, 12, 1, 6, 12, 6, 'glowV', 2); S.rect(4, 1, 5, 5, 'glowV', 2); },
  summon(S) { S.circ(6.5, 5, 3, 'bone'); S.line(6, 8, 6, 12, 'bone'); S.line(3, 10, 10, 10, 'bone'); S.px(5, 5, 'glowB', 3); S.px(8, 5, 'glowB', 3); },
  curse(S) { S.circ(6.5, 6.5, 5, 'plum'); S.circ(6.5, 6.5, 2, 'glowR', 3); },
  unknown(S) { S.circ(6.5, 4.5, 3.5, 'pale'); S.circ(6.5, 4.5, 1.5, null); S.rect(6, 7, 2, 2, 'pale'); S.rect(6, 10, 2, 2, 'pale'); S.px(9, 4, null); },
};
export function statusIcon(name) { return memo('st:' + name, () => { const S = new Spr(13, 13); (ST[name] || ST.unknown)(S); return S.render(); }); }

// ---------- map node icons (18x18) ----------
const NODE = {
  fight(S) { M.skull(S, 18, 18, { g: 'glowR' }); },
  elite(S) { M.skull(S, 18, 18, { g: 'glowR' }); S.line(4, 6, 1, 1, 'bone', undefined, 2); S.line(14, 6, 17, 1, 'bone', undefined, 2); },
  event(S) { S.circ(9, 6, 4, 'glowV', 2); S.circ(9, 6, 2, null); S.rect(8, 10, 2, 3, 'glowV', 2); S.rect(8, 14, 2, 2, 'glowV', 2); S.px(11, 7, null); S.px(12, 7, null); },
  rest(S) { S.line(3, 15, 15, 12, 'bark', undefined, 2); S.line(3, 12, 15, 15, 'bark', undefined, 2); M.flame(S, 18, 14, {}); },
  shop(S) { S.oval(9, 11, 6, 5, 'sand'); S.rect(7, 4, 4, 3, 'sand'); S.line(6, 6, 12, 6, 'bark'); S.px(9, 11, 'gold', 4); },
  treasure(S) { S.rect(2, 7, 14, 9, 'wood'); S.rect(2, 5, 14, 3, 'wood', 3); S.rect(2, 9, 14, 1, 'brass'); S.rect(8, 8, 2, 3, 'gold', 4); },
  boss(S) { M.crown(S, 18, 18, {}); },
  shrine(S) { S.rect(5, 9, 8, 7, 'slate'); S.tri(3, 9, 9, 3, 15, 9, 'slate'); M.candle(S, 18, 14, {}); },
};
export function nodeIcon(type) { return memo('node:' + type, () => { const S = new Spr(18, 18); (NODE[type] || NODE.fight)(S); return S.render(); }); }

/** A small UI icon from the motif library, e.g. 'coin', 'heart'. */
export function uiIcon(motif, glow = 'glowY', size = 16) { return memo(`ui:${motif}:${glow}:${size}`, () => { const S = new Spr(size, size); M[motif](S, size, size, { a: 'brass', b: 'iron', g: glow }, hrand(motif)); return S.render(); }); }
