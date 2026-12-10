// The "Lantern-Lit Ink" art layer. Everything here is pre-drawn art in assets/, shown with plain CSS
// (sprite strips animate with steps(), icons come from one atlas), so it stays smooth and cheap on phones.
import { SPRITES, ICONS, SCENES, MORE_SCENES, CARD_SHEETS } from './atlas.js';

const BASE = new URL('../../assets/', import.meta.url).href;
const PPU = 150; // art pixels per world unit, shared by every character so they all stand at one scale
const url = (p) => BASE + p;
const img = new Map();

export function loadImage(path) {
  if (!img.has(path)) img.set(path, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => { img.delete(path); res(null); }; i.src = url(path); }));
  return img.get(path);
}
let atlasImg = null;
const sceneImg = {}, cardSheet = {};
/** Loads what every screen needs (icons + backdrops). Resolves even when offline files are missing. */
export async function preload() {
  const jobs = [loadImage('sprites/icons.webp').then((i) => { atlasImg = i; })];
  for (const s of SCENES) jobs.push(loadImage(`scenes/${s}.webp`).then((i) => { sceneImg[s] = i; }));
  for (const s of Object.keys(CARD_SHEETS)) jobs.push(loadImage(`cards/${s}.webp`).then((i) => { cardSheet[s] = i; }));
  await Promise.all(jobs);
}
/** Quietly fetches the rest afterwards so the game also works offline. */
export async function prefetchAll() {
  const list = [...Object.keys(SPRITES).map((k) => `sprites/${k}.webp`), ...MORE_SCENES.map((k) => `scenes/${k}.webp`), ...['mirewood', 'cloister', 'crown', 'heart'].map((k) => `scenes/map_${k}.webp`)];
  for (const p of list) { try { await (await fetch(url(p))).blob(); } catch { return; } await new Promise((r) => setTimeout(r, 60)); }
}
export const preloadSprites = (ids) => Promise.all(ids.map((k) => loadImage(`sprites/${SPRITES[k] ? k : 'mossling'}.webp`)));
export const sceneUrl = (id) => url(`scenes/${id}.webp`);

// ---------------- sprites ----------------
export const THRALL_SPRITE = { skel: 't_skel', ghoul: 't_ghoul', wisp: 't_wisp', rat: 't_rat', colossus: 't_colossus' };
export function spriteSize(id) {
  const [w, h, n, by, wh] = SPRITES[id] || SPRITES.mossling;
  return { w, h, n, foot: -by * (h / wh), units: wh, k: PPU / (h / wh) };
}
/** An animated character. `scale` is CSS px per art px. Its bottom edge is the ground the character stands on. */
export function sprite(id, scale = 0.5, cls = '', opts = {}) {
  const key = SPRITES[id] ? id : 'mossling';
  const s = spriteSize(key), k = scale * s.k;
  const el = document.createElement('div');
  el.className = 'spr ink ' + cls + (s.n > 1 ? ' anim' : '');
  el.style.width = s.w * k + 'px'; el.style.height = s.h * k + 'px';
  el.style.marginBottom = -s.foot * k + 'px';
  const st = document.createElement('div');
  st.className = 'strip' + (opts.flip ? ' flip' : '');
  st.style.backgroundImage = `url(${url(`sprites/${key}.webp`)})`;
  st.style.backgroundSize = `${s.n * 100}% 100%`;
  if (s.n > 1) { st.style.setProperty('--to', (s.n / (s.n - 1)) * 100 + '%'); st.style.animationTimingFunction = `steps(${s.n})`; st.style.animationDuration = (opts.dur || s.n * 0.17) + 's'; st.style.animationDelay = -(opts.off ?? Math.random() * 2) + 's'; }
  el.append(st);
  return el;
}

// ---------------- icons ----------------
const COLS = 10, ROWS = Math.ceil(ICONS.length / COLS);
const cell = Object.fromEntries(ICONS.map((k, i) => [k, i]));
export const hasIcon = (k) => k in cell;
export function icon(name, cls = '') {
  const i = cell[name] ?? cell.star;
  const el = document.createElement('i');
  el.className = 'ic ' + cls;
  el.style.backgroundImage = `url(${url('sprites/icons.webp')})`;
  el.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`;
  el.style.backgroundPosition = `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`;
  return el;
}

// Which drawing stands for a card / relic / item, from its art name.
const RULES = [
  [/^flask_red|^vial_red/, 'flask_r'], [/^flask_(brown|yellow|gold)/, 'flask_y'], [/^flask_(green|thorn|hex)/, 'vial_g'], [/^flask_(white|silver|bone)/, 'vial_b'], [/^flask_blue/, 'flask_b'],
  [/^flask_(violet|black)/, 'flask_v'], [/^flask_dark/, 'vial_r'], [/^flask_mirror/, 'vial_v'], [/^flask/, 'flask_p'], [/^rack/, 'vial_v'],
  [/scythe|reap|harvest/, 'scythe'], [/sickle/, 'sickle'], [/spade|dirt/, 'spade'], [/halberd|flail|cleave/, 'halberd'], [/dagger|nail/, 'dagger'], [/doll|effigy/, 'doll'], [/acorn/, 'acorn'], [/tooth|maw|snake/, 'tooth'],
  [/^map$/, 'map'], [/compass/, 'compass'], [/sandal|boot|step/, 'boot'], [/purse/, 'purse'], [/censer/, 'censer'], [/rosary/, 'rosary'], [/beads|lockets/, 'beads'], [/reed|flute/, 'reed'], [/seal/, 'seal'],
  [/satchel|^bag|pocket|pouch/, 'pack'], [/wheel/, 'wheel'], [/halo/, 'halo'], [/shard|shatter|kaleido|split/, 'shard'], [/^ribs|carapace/, 'ribs'], [/needle|wire/, 'needle'], [/^eclipse|moon/, 'moon'],
  [/idol/, 'idol'], [/cloak|veil/, 'cloak'], [/plate|mail|thorn_cloak/, 'armor'], [/colossus|ossuary|legion/, 'helm'], [/lens/, 'compass'], [/feather/, 'feather'], [/prayer|conscript|red_tithe/, 'rune'],
  [/curse_doubt/, 'eye'], [/curse_regret/, 'mirror'], [/curse_rot/, 'mushroom'], [/curse_lead/, 'rock'], [/curse_vow/, 'chain'],
  [/skull|death|grave|bone_shield|requiem/, 'skull'], [/^ivory|^rattle|scavenge|^bones?$|fork/, 'bone'], [/bell|toll|chord|hymn|choir/, 'bell'],
  [/fire|flame|ember|cinder|kindle|kata|immolat|sixes|forge|^ash|_ash/, 'flame'], [/wind|gale|whirl|flurry|echo|wing|breath|tongues/, 'wind'],
  [/stone|mountain|rock|stance|rest/, 'rock'], [/dice|die|knuckle|jackpot|pair|straight|avalanche|weights|double|twist|ruin|crooked|clover|pile/, 'dice'],
  [/mirror|glass|reliquary|saint|twin/, 'mirror'], [/sun|radiance|dawn|corona/, 'sun'], [/blood|lash|tithe|drain|feast|feed|offering|martyr|leech|bleed|wound|cup|requit/, 'drop'],
  [/thorn|bramble|nettle|briar|snare|hedge/, 'thorns'], [/moth/, 'moth'], [/lantern/, 'lantern'], [/wisp|soul|tears/, 'wisp'], [/rat/, 'rat'], [/ghoul|raise|exhume|hand|grasp|command|corpse/, 'hand'],
  [/coin|gold/, 'coin'], [/hourglass|hour/, 'hourglass'], [/root|bark|grudge|wilt/, 'root'], [/mushroom|spore|fester|bloom|rot/, 'mushroom'], [/chain|bond|vow/, 'chain'], [/heart|kiss/, 'heart'], [/crown/, 'crown'],
  [/jar|urn/, 'jar'], [/ring|charm|amulet|locket/, 'ring'], [/eye|stare|glance|mark|whisper|omen|newt/, 'eye'], [/candle|tallow/, 'candle'], [/wave|tide|water|brine/, 'wave'], [/fist|palm|strike|swing/, 'fist'],
  [/scale|judge/, 'scales'], [/spiral|spread|hex|scatter|purge/, 'spiral'], [/leaf|regrow/, 'leaf'], [/door|other/, 'door'], [/book|tome|library|tapestry/, 'book'], [/blade|cut|slash/, 'blade'], [/shield|ward|wall|skin|hide/, 'shield'],
  [/bargain|rite|curse|sigil/, 'rune'],
];
export function inkMotif(name) { for (const [re, m] of RULES) if (re.test(name)) return m; return 'star'; }
export const itemIcon = (kind, id, art, cls) => icon(inkMotif(art || id), cls);
export const nodeIcon = (type) => icon('n_' + type);

// ---------------- card art ----------------
const LOOK = {
  hexwife: { scene: 'mirewood', glow: '#8fe05a', tint: '#2f5a24' },
  bellmonk: { scene: 'cloister', glow: '#ffb84a', tint: '#7a4a12' },
  gravecaller: { scene: 'crypt', glow: '#6ac4ff', tint: '#1c446a' },
  twiceborn: { scene: 'title', glow: '#b88aff', tint: '#4a2c86' },
  diviner: { scene: 'rest', glow: '#ff7ac8', tint: '#7a2460' },
  any: { scene: 'crown', glow: '#e8c890', tint: '#54483a' },
  curse: { scene: 'heart', glow: '#e02840', tint: '#4a0814' },
  status: { scene: 'heart', glow: '#c08a7a', tint: '#3a3230' },
};
const artCache = new Map();
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
export const CW = 360, CH = 203;
const cardCell = {};
for (const [s, ids] of Object.entries(CARD_SHEETS)) ids.forEach((id, i) => { cardCell[id] = [s, i]; });

/** Puts a card's picture on a CW x CH canvas. Every card has its own painting; cardArt is the stand-in if a sheet is missing. */
export function drawCardArt(c2d, id, artName, charId, type, text, face) {
  const at = cardCell[face ? id + '~1' : id] || cardCell[id], im = at && cardSheet[at[0]];
  if (im) { c2d.imageSmoothingQuality = 'high'; c2d.drawImage(im, (at[1] % 4) * CW, Math.floor(at[1] / 4) * CH, CW, CH, 0, 0, CW, CH); return; }
  const a = cardArt(id, artName, charId, type, text, face);
  c2d.drawImage(a, 0, 13, 220, 124, 0, 0, CW, CH);
}
const AW = 220, AH = 150;
/** Stand-in picture: a lit slice of the hero's world with the nearest icon in front of it. */
export function cardArt(id, artName, charId, type, text = '', face = 0) {
  const key = id + face;
  if (artCache.has(key)) return artCache.get(key);
  const L = face === 1 ? { scene: 'cloister', glow: '#9a7aff', tint: '#2a1660' } : LOOK[type === 'curse' ? 'curse' : type === 'status' ? 'status' : charId] || LOOK.any;
  const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
  const c = cv.getContext('2d'), r = hash(id + 'x' + face);
  c.fillStyle = '#0b0a0c'; c.fillRect(0, 0, AW, AH);
  const sc = sceneImg[L.scene];
  if (sc) { const sw = 420 + r() * 240, sh = (sw * AH) / AW, sx = r() * (sc.width - sw), sy = sc.height * (0.16 + r() * 0.3); c.globalAlpha = 0.85; c.drawImage(sc, sx, sy, sw, sh, 0, 0, AW, AH); c.globalAlpha = 1; }
  c.globalCompositeOperation = 'color'; c.globalAlpha = 0.75; c.fillStyle = L.tint; c.fillRect(0, 0, AW, AH);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5; c.fillRect(0, 0, AW, AH);
  // light behind the subject, with rays
  const cx = AW / 2, cy = AH / 2 + 2;
  const g = c.createRadialGradient(cx, cy, 6, cx, cy, 105); g.addColorStop(0, L.glow); g.addColorStop(0.4, L.glow + '70'); g.addColorStop(1, L.glow + '00');
  c.globalAlpha = type === 'power' ? 0.85 : 0.62; c.fillStyle = g; c.fillRect(0, 0, AW, AH);
  if (type === 'power' || type === 'attack') { c.globalAlpha = 0.2; c.fillStyle = L.glow; const n = type === 'power' ? 12 : 7; for (let i = 0; i < n; i++) { const a = type === 'power' ? (i / n) * 6.283 + r() : -0.8 + (r() - 0.5) * 0.5 + (i % 2) * Math.PI; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - 0.07) * 200, cy + Math.sin(a - 0.07) * 200); c.lineTo(cx + Math.cos(a + 0.07) * 200, cy + Math.sin(a + 0.07) * 200); c.fill(); } }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  // inked vignette
  const v = c.createRadialGradient(cx, cy, 45, cx, cy, 140); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000d'); c.fillStyle = v; c.fillRect(0, 0, AW, AH);
  const m = inkMotif(artName || id), many = /ALL|all enemies|random|times/i.test(text);
  const put = (x, y, size, rot, flip, alpha = 1) => {
    if (!atlasImg) return; const i = cell[m];
    c.save(); c.translate(x, y); c.rotate(rot); if (flip) c.scale(-1, 1); c.globalAlpha = alpha;
    c.shadowColor = alpha === 1 ? L.glow : '#000'; c.shadowBlur = alpha === 1 ? 16 : 4;
    c.drawImage(atlasImg, (i % COLS) * 160, Math.floor(i / COLS) * 160, 160, 160, -size / 2, -size / 2, size, size); c.restore();
  };
  const tilt = (r() - 0.5) * 0.5, flip = r() < 0.35 && m !== 'book';
  if (many) { put(cx - 62, cy + 8, 86, tilt - 0.25, flip, 0.8); put(cx + 62, cy + 8, 86, tilt + 0.25, flip, 0.8); put(cx, cy, 124, tilt * 0.4, flip); }
  else if (type === 'attack' && ['blade', 'dagger', 'scythe', 'sickle', 'halberd'].includes(m) && r() < 0.8) { put(cx - 20, cy + 6, 120, tilt - 0.35, !flip, 0.4); put(cx + 4, cy, 146, tilt, flip); }
  else put(cx, cy, 138 + r() * 12, tilt * 0.6, flip);
  // motes
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const x = r() * AW, y = r() * AH, s = 0.6 + r() * 1.9; c.globalAlpha = 0.25 + r() * 0.6; c.fillStyle = L.glow; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (atlasImg) artCache.set(key, cv);
  return cv;
}

// ---------------- small drawn glyphs: statuses, intents, controls (crisp at 16-28px) ----------------
const K = 'stroke="#0a0706" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
const line = (d, col, w = 2.4) => `<path d="${d}" fill="none" stroke="#0a0706" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, col) => `<path d="${d}" fill="${col}" ${K}/>`;
const dot = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${K}/>`;
const SH = 'M12 2.5 4 5v7c0 5 4 8 8 9.700 4-1.700 8-4.700 8-9.700V5z';
const SW = (c = '#dfe5ea') => fill('M20.500 2.500 20 8 10 18l-4-4L16 4z', c) + line('M4.500 13.500 10.500 19.500', '#e0a840', 2.2) + line('M6.500 17.500 3 21', '#9a6a3a', 2.6);
const FLAME = (a, b) => fill('M12 2c1 4 6 6 6 12a6 6.500 0 0 1-12 1c0-3 2-4 2.500-7 1.500 1 2 2 2.500 3C12.500 8 12.500 5 12 2z', a) + `<path d="M12 12c2 2 3 3 2.500 5.500a2.700 2.700 0 0 1-5 0C9 15.500 11 14.500 12 12z" fill="${b}"/>`;
const GLYPH = {
  might: SW(), fervor: SW('#ffb070'),
  ward: fill(SH, '#5a9ad0') + '<path d="M12 5 7 6.600V12c0 3 2.500 5 5 6.300z" fill="#a8d4f4"/>',
  exposed: fill(SH, '#c8742c') + line('M12 3l-2 6 4 3-3 8', '#2a0e04', 0.8),
  brittle: fill(SH, '#9a9aa4') + line('M7 7l5 5 4-5M12 12l-3 6M12 12l5 3', '#1a1a20', 0.6),
  feeble: fill('M13 11 17 7l4-5-5 4-4 4z', '#b8bcc4') + fill('M10.500 13 6 17.500 8 19l4.500-4.500z', '#b8bcc4') + line('M4 14l6 6', '#b07a2a', 2) + line('M9 8l2 2M15 14l2 2', '#ff6a4a', 1.4),
  thorns: line('M3 16c5-6 12 2 18-6', '#8a5a34', 3) + fill('M7 13 7 6l3.500 6zM13 14l3-8 1.500 7zM9 15l1 6 3-6z', '#9cc45a'),
  bleed: fill('M12 2c4 6 6.500 9 6.500 13a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 2z', '#d42c34') + '<path d="M8.500 14c0 3 1.500 4.500 3 5" stroke="#ff9a8a" stroke-width="1.600" fill="none" stroke-linecap="round"/>',
  regrowth: fill('M19 3C9 3 4 8 5 18c9 1 14-5 14-15z', '#6abf48') + line('M4 21 14 9', '#d4f0a0', 1.2),
  sigil: `<circle cx="12" cy="12" r="8.500" fill="#12304a" stroke="#0a0706" stroke-width="4"/><circle cx="12" cy="12" r="8.500" fill="none" stroke="#6ac4ff" stroke-width="1.800"/>` + line('M12 6v12M8 9l8 6M16 9l-8 6', '#bfe6ff', 1.2),
  stun: fill('M12 2l2.500 6.500L21 11l-6.500 2.500L12 20l-2.500-6.500L3 11l6.500-2.500z', '#ffd24a') + dot(19, 19, 2, '#fff0b0') + dot(5, 4.500, 1.600, '#fff0b0'),
  veil: fill('M3 15c0-4 3-5 4-5 0-4 3-6 6-6 4 0 5 3 5 5 2 0 4 2 4 5s-2 5-5 5H8c-3 0-5-1.500-5-4z', '#c8c4e0') + line('M6 16h8M10 12h7', '#8a84b4', 1),
  wither: fill('M19 3C9 3 4 8 5 18c9 1 14-5 14-15z', '#8a6a3a') + line('M4 21 14 9M11 8l-2 4M16 8l-2 5', '#2c1c0c', 0.8),
  hex: fill('M1.500 12C5 6 9 4.500 12 4.500S19 6 22.500 12C19 18 15 19.500 12 19.500S5 18 1.500 12z', '#b4ec7a') + dot(12, 12, 4.600, '#3c7a1c') + '<ellipse cx="12" cy="12" rx="1.300" ry="3.800" fill="#061004"/>',
  cadence: fill('M12 2.500c4 0 5.500 4 6 8.500.300 3 1 4.500 2.500 6h-17C5 15.500 5.700 14 6 11c.500-4.500 2-8.500 6-8.500z', '#e0a83a') + dot(12, 19.500, 2.300, '#fff0b0'),
  radiance: line('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', '#ffd24a', 2) + dot(12, 12, 5, '#fff0a0'),
  penance: FLAME('#8a5ae0', '#e4d0ff'),
  die: '<rect x="4" y="4" width="16" height="16" rx="3" fill="#f0e6cc" stroke="#0a0706" stroke-width="1.600"/>' + [[8.5, 8.5], [15.5, 8.5], [12, 12], [8.5, 15.5], [15.5, 15.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.600" fill="#1a1014"/>`).join(''),
  skull: fill('M12 2.500c-5 0-8.500 3.500-8.500 8 0 3 1.500 5 3.500 6v4.500h10V16.500c2-1 3.500-3 3.500-6 0-4.500-3.500-8-8.500-8z', '#e8dcc0') + '<ellipse cx="8.500" cy="11" rx="2.200" ry="2.600" fill="#160e10"/><ellipse cx="15.500" cy="11" rx="2.200" ry="2.600" fill="#160e10"/><path d="M12 13.500l-1.200 2.500h2.400zM9.500 18v3M12 18v3M14.500 18v3" fill="#160e10" stroke="#160e10"/>',
  draw: fill('M8 3h11v14H8z', '#3a5a8a') + fill('M5 6h11v15H5z', '#e8dcc0') + '<path d="M10.500 9.500l2.500 4-2.500 4-2.500-4z" fill="#3a5a8a"/>',
  energy: FLAME('#f0982a', '#fff0b0'),
  tide: line('M2 9c3-4 5-4 7 0s5 4 7 0 4-3 6-1', '#4ab0e0', 2.4) + line('M2 16c3-4 5-4 7 0s5 4 7 0 4-3 6-1', '#a8e4ff', 2.4),
  gale: line('M2 8h13a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3', '#a8dcff', 2.2),
  heart: fill('M12 21C4 15 2.500 11.500 2.500 8.500 2.500 5 5 3 7.500 3 9.500 3 11 4 12 6c1-2 2.500-3 4.500-3C19 3 21.500 5 21.500 8.500c0 3-1.500 6.500-9.500 12.500z', '#d8363c') + '<path d="M6 8.500c0-1.500 1-2.500 2.200-2.600" stroke="#ffb0a0" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
  coin: `<circle cx="12" cy="12" r="9" fill="#d89a2a" ${K}/><circle cx="12" cy="12" r="6" fill="#f4cc5a" stroke="#8a5a10" stroke-width="1.200"/><path d="M12 8l1.200 2.800L16 12l-2.800 1.200L12 16l-1.200-2.800L8 12l2.800-1.200z" fill="#8a5a10"/>`,
  // intents
  atk: SW(), blk: null, buff: fill('M12 2 21 12h-5v9H8v-9H3z', '#7ad04a'), debuff: fill('M12 22 3 12h5V3h8v9h5z', '#a46af0'), summon: null,
  curse: FLAME('#8a1c48', '#ff7a9a'), unknown: line('M8 8.500c0-5 8.500-5 8.500 0 0 3.500-4.500 3.500-4.500 7M12 20v.200', '#e8dcc0', 2.8),
  // controls
  deck: fill('M9 2.500h10.500v14H9z', '#4a2c1a') + fill('M6.500 4.500H17v14H6.500z', '#7a4a24') + fill('M4 7h10.500v14.500H4z', '#e0c898') + '<path d="M9.250 10l2.200 4.200-2.200 4.200-2.200-4.200z" fill="#8a2c20"/>',
  discard: fill('M4 6l11-3 4 14-11 3z', '#6a5a4c') + line('M8 21c6 2 13 0 13-7M21 14l-2.500 2.500M21 14l1.800 3', '#e8dcc0', 1.4),
  exhaust: FLAME('#6a5aa0', '#c8b8ff'),
  menu: fill('M10 2h4l.6 2.700 2 .800 2.300-1.500 2.800 2.800-1.500 2.300.800 2 2.700.600v4l-2.700.600-.800 2 1.500 2.300-2.800 2.800-2.300-1.500-2 .800L14 23h-4l-.600-2.700-2-.800-2.300 1.500-2.800-2.800 1.500-2.300-.800-2L.500 13.500v-4l2.700-.600.800-2-1.500-2.300 2.800-2.800 2.300 1.500 2-.800z', '#b89a6a') + '<circle cx="12" cy="11.800" r="3.600" fill="#1a1210" stroke="#0a0706" stroke-width="1.400"/>',
  book: fill('M3 4.500c3-1 6-1 9 1v15c-3-2-6-2-9-1z', '#e8d8b0') + fill('M21 4.500c-3-1-6-1-9 1v15c3-2 6-2 9-1z', '#d4be90') + '<path d="M5.500 9c1.500-.300 3-.200 4.500.400M5.500 12.500c1.500-.300 3-.200 4.500.400M14 9.400c1.500-.600 3-.700 4.500-.400M14 12.900c1.500-.600 3-.700 4.500-.400" stroke="#6a4a2a" stroke-width="1.100" fill="none"/>',
  help: line('M8 8.500c0-5 8.500-5 8.500 0 0 3.500-4.500 3.500-4.500 7M12 20v.200', '#f0cc6a', 2.8),
  lock: fill('M5 11h14v10H5z', '#b08a3a') + line('M8 11V8a4 4 0 0 1 8 0v3', '#c8c4bc', 2) + '<circle cx="12" cy="15.500" r="1.800" fill="#1a1008"/>',
  check: line('M4 13l5.500 5.500L20 6', '#f0cc6a', 3), back: line('M14 5l-7 7 7 7', '#e8dcc0', 2.6), fwd: line('M10 5l7 7-7 7', '#e8dcc0', 2.6),
  crown: fill('M3 19V7l5 5 4-8 4 8 5-5v12z', '#f0b83a') + '<circle cx="12" cy="15.500" r="1.800" fill="#d8363c"/>',
  retain: line('M6 12a6 6 0 1 1 2 4.500M6 12l-2.500-2.500M6 12l2.800-2', '#e8dcc0', 2), tear: null,
};
GLYPH.blk = GLYPH.ward; GLYPH.summon = GLYPH.skull;
export function glyph(name, cls = '') {
  const el = document.createElement('i');
  el.className = 'gl ' + cls;
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[name] || GLYPH.unknown}</svg>`;
  return el;
}
/** Paints one of the drawn icons onto a canvas (battle effects). */
export function drawIcon(c, name, x, y, size, rot = 0, sx = 1, sy = 1) {
  const i = cell[name] ?? cell.star;
  if (!atlasImg || size <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy);
  c.drawImage(atlasImg, (i % COLS) * 160, Math.floor(i / COLS) * 160, 160, 160, -size / 2, -size / 2, size, size); c.restore();
}
