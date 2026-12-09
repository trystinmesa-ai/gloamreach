// Battle stage: the ground the fighters stand on plus act scenery (back props, floor detail, foreground).
// Drawn once per act and size at art resolution, then scaled up with pixelated rendering.
// Layout contract with combat.js: feet stand on the line `h * GROUND` from the top.
import { Spr, hrand } from './px.js';

export const GROUND = 0.72; // fraction of stage height where feet stand

const FLOOR = {
  mirewood: { top: '#2a3f26', a: '#1b2b1a', b: '#131f13', c: '#0b140c', edge: '#4a6a36', speck: ['#3c5a2c', '#5d7d3e', '#1f3320'] },
  cloister: { top: '#3a3f5c', a: '#272b45', b: '#1b1e33', c: '#101222', edge: '#5c6488', speck: ['#454b6b', '#2f6f96', '#1b4a66'] },
  crown: { top: '#5a3a24', a: '#3e2618', b: '#2a1810', c: '#170c08', edge: '#8a6034', speck: ['#b08024', '#6b4612', '#d9601a'] },
  heart: { top: '#5c1a2a', a: '#40101e', b: '#2a0a14', c: '#16040a', edge: '#8a2a3e', speck: ['#c43a3a', '#62284f', '#ec7462'] },
};

const cache = new Map();
/** Returns a canvas w×h (art pixels) for act `id`. */
export function stageCanvas(id, w, h) {
  const key = `${id}:${w}x${h}`;
  if (cache.has(key)) return cache.get(key);
  const F = FLOOR[id] || FLOOR.mirewood;
  const r = hrand('stage:' + id);
  const gy = Math.round(h * GROUND) - 6; // floor's back edge sits a little behind the feet
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');

  // ---- floor band with depth: lighter near the back edge, darker toward the camera ----
  for (let y = gy; y < h; y++) {
    const t = (y - gy) / (h - gy);
    const col = t < 0.08 ? F.top : t < 0.35 ? F.a : t < 0.7 ? F.b : F.c;
    c.fillStyle = col; c.fillRect(0, y, w, 1);
    // dither the band boundaries
    if (t > 0.3 && t < 0.4) { c.fillStyle = F.b; for (let x = (y & 1); x < w; x += 2) c.fillRect(x, y, 1, 1); }
    if (t > 0.65 && t < 0.75) { c.fillStyle = F.c; for (let x = (y & 1); x < w; x += 2) c.fillRect(x, y, 1, 1); }
  }
  // uneven back edge with a highlight rim
  for (let x = 0; x < w; x++) {
    const bump = Math.round(Math.sin(x * 0.11) * 1.5 + Math.sin(x * 0.37 + 2) * 1);
    c.fillStyle = F.top; c.fillRect(x, gy - 1 + bump, 1, 2 - bump);
    c.fillStyle = F.edge; c.fillRect(x, gy - 1 + bump, 1, 1);
  }
  // floor texture
  for (let i = 0; i < w * 1.4; i++) {
    const x = Math.floor(r() * w), y = gy + 2 + Math.floor(Math.pow(r(), 0.8) * (h - gy - 2));
    c.fillStyle = F.speck[Math.floor(r() * F.speck.length)];
    c.globalAlpha = 0.35 + 0.5 * (1 - (y - gy) / (h - gy));
    c.fillRect(x, y, r() < 0.3 ? 2 : 1, 1);
  }
  c.globalAlpha = 1;

  // ---- act scenery ----
  const S = new Spr(w, h);
  (PROPS[id] || PROPS.mirewood)(S, w, h, gy, r, c);
  c.drawImage(S.render(), 0, 0);
  // soft contact shadows where the fighters stand
  c.fillStyle = 'rgba(0,0,0,0.35)';
  const fy = Math.round(h * GROUND);
  ellipse(c, w * 0.2, fy, w * 0.13, 3);
  ellipse(c, w * 0.7, fy, w * 0.26, 3);
  // vignette toward the bottom edge so cards read on top
  const g = c.createLinearGradient(0, h * 0.85, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  c.fillStyle = g; c.fillRect(0, h * 0.85, w, h * 0.15);
  cache.set(key, cv);
  return cv;
}
function ellipse(c, cx, cy, rx, ry) { c.beginPath(); c.ellipse(Math.round(cx), cy, rx, ry, 0, 0, 7); c.fill(); }

// ---------- prop helpers (Spr, auto-shaded) ----------
function mushroom(S, x, y, s, cap = 'fungus', glow = false) {
  S.rect(x - 1, y - 4 * s, 2 + (s > 1 ? 1 : 0), 4 * s, 'bone');
  S.oval(x, y - 4 * s, 3 * s, 1.6 * s, cap);
  if (glow) { S.px(x - s, y - 4 * s - 1, 'glowP', 3); S.px(x + s, y - 4 * s, 'glowP', 3); }
}
function rock(S, x, y, rw, rh, ramp = 'slate') { S.oval(x, y - rh / 2, rw / 2, rh / 2, ramp); S.rect(x - rw / 2 + 1, y - 1, rw - 2, 1, ramp, 1); }
function lanternPost(S, x, y, hgt) {
  S.rect(x, y - hgt, 2, hgt, 'bark');
  S.line(x + 1, y - hgt, x + 6, y - hgt - 2, 'bark');
  S.line(x + 6, y - hgt - 2, x + 6, y - hgt + 1, 'iron');
  S.rect(x + 4, y - hgt + 1, 5, 6, 'iron');
  S.rect(x + 5, y - hgt + 2, 3, 4, 'glowY');
}
function fern(S, x, y, s, ramp = 'leaf') { for (let k = -2; k <= 2; k++) S.line(x, y, x + k * 2 * s, y - (5 - Math.abs(k)) * s, ramp); }
function root(S, x0, y0, len, dir, r) { let x = x0, y = y0; for (let i = 0; i < len; i++) { S.px(x, y, 'bark'); S.px(x, y + 1, 'bark'); x += dir; if (r() < 0.35) y += r() < 0.5 ? -1 : 1; } }
function pillarStump(S, x, y, pw, ph, ramp = 'slate') {
  S.rect(x, y - ph, pw, ph, ramp);
  S.rect(x - 1, y - 3, pw + 2, 3, ramp, 1);
  for (let k = 0; k < pw; k += 3) S.rect(x + k, y - ph, 1, ph - 3, ramp, 1);
  // broken top
  for (let k = 0; k < pw; k++) if ((k * 7) % 5 < 2) S.px(x + k, y - ph - 1, ramp);
}
function candle(S, x, y, hgt) { S.rect(x, y - hgt, 2, hgt, 'bone'); S.px(x, y - hgt - 1, 'glowY', 3); S.px(x, y - hgt - 2, 'glowY', 2); S.px(x + 1, y - hgt - 1, 'glowY', 2); }
function brazier(S, x, y) {
  S.rect(x - 1, y - 8, 2, 8, 'iron');
  S.line(x - 4, y, x - 1, y - 3, 'iron'); S.line(x + 4, y, x + 1, y - 3, 'iron');
  S.poly([x - 5, y - 11, x + 5, y - 11, x + 3, y - 8, x - 3, y - 8], 'iron');
  S.tri(x - 4, y - 11, x, y - 19, x + 4, y - 11, 'glowR'); S.tri(x - 2, y - 11, x, y - 16, x + 2, y - 11, 'glowY');
}
function bone(S, x, y, len) { S.line(x, y, x + len, y - 1, 'bone'); S.circ(x, y, 1, 'bone'); S.circ(x + len, y - 1, 1, 'bone'); }

// ---------- per-act scenery ----------
const PROPS = {
  mirewood(S, w, h, gy, r) {
    // gnarled trunks framing both edges, rising out of the floor
    trunk(S, 7, gy + 4, 13, gy + 6, r);
    trunk(S, w - 9, gy + 4, 15, gy + 6, r);
    // overhanging boughs with leaf clumps and hanging glow-vines
    bough(S, 10, 18, w * 0.42, 30, r); bough(S, 12, 46, w * 0.25, 52, r);
    bough(S, w - 12, 10, w * 0.6, 24, r); bough(S, w - 12, 40, w * 0.78, 50, r);
    for (const vx of [w * 0.18, w * 0.33, w * 0.7, w * 0.86]) vine(S, Math.round(vx), 22 + Math.floor(r() * 20), 18 + Math.floor(r() * 26), r);
    for (let x = 18; x < w - 18; x += 10 + Math.floor(r() * 18)) { if (r() < 0.5) fern(S, x, gy + 1, 1, r() < 0.5 ? 'leaf' : 'moss'); }
    mushroom(S, w * 0.08 + 6, gy + 3, 2, 'fungus', true); mushroom(S, w * 0.08 + 12, gy + 4, 1, 'fungus', true);
    mushroom(S, w * 0.93 - 8, gy + 3, 1, 'rust');
    lanternPost(S, Math.round(w * 0.43), gy + 1, 26);
    rock(S, w * 0.55, gy + 2, 10, 5, 'moss'); rock(S, w * 0.3, gy + 3, 7, 4, 'slate');
    root(S, 14, gy + 8, 30, 1, r); root(S, w - 14, gy + 10, 34, -1, r);
    // foreground grass tufts and a fallen log
    for (let x = 0; x < w; x += 4 + Math.floor(r() * 9)) for (let k = 0; k < 3; k++) S.line(x + k, h - 1, x + k + (r() < 0.5 ? -1 : 1), h - 4 - Math.floor(r() * 4), 'moss');
    S.limb(w * 0.62, h - 6, w * 0.86, h - 9, 3, 2.5, 'bark');
    mushroom(S, w * 0.7, h - 9, 1, 'fungus', true);
  },
  cloister(S, w, h, gy, r, c) {
    // full columns carrying a broken gothic arch overhead
    pillarStump(S, 2, gy + 6, 12, gy + 6, 'slate');
    pillarStump(S, w - 14, gy + 6, 12, gy + 6, 'slate');
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1), ay = 12 + Math.round(Math.pow(Math.abs(t - 0.5) * 2, 2) * 14);
      if (x > w * 0.44 && x < w * 0.56) continue; // the keystone has fallen
      S.rect(x, ay, 1, 6, 'slate'); if (x % 8 === 0) S.rect(x, ay, 1, 6, 'slate', 1);
    }
    // hanging censers on chains
    for (const cx of [Math.round(w * 0.24), Math.round(w * 0.76)]) { S.line(cx, 20, cx, 44, 'iron'); S.oval(cx, 48, 4, 3, 'brass'); S.px(cx, 51, 'glowY', 3); S.px(cx - 1, 52, 'glowY', 2); }
    // seaweed draped from the arch
    for (let k = 0; k < 7; k++) vine(S, Math.round(16 + r() * (w - 32)), 24, 8 + Math.floor(r() * 14), r, 'teal', 'glowB');
    pillarStump(S, Math.round(w * 0.46), gy + 2, 6, 14, 'slate');
    // standing candelabra
    const cx = Math.round(w * 0.3);
    S.rect(cx, gy - 18, 2, 20, 'brass'); S.line(cx - 5, gy - 14, cx + 6, gy - 14, 'brass');
    candle(S, cx - 5, gy - 14, 4); candle(S, cx + 5, gy - 14, 4); candle(S, cx, gy - 18, 5);
    for (let k = 0; k < 6; k++) candle(S, Math.round(w * 0.6 + k * 4 + r() * 3), gy + 2 + Math.floor(r() * 3), 2 + Math.floor(r() * 4));
    // puddles of seawater on the flagstones
    for (let k = 0; k < 5; k++) { const px = Math.floor(r() * w), py = gy + 8 + Math.floor(r() * (h - gy - 14)); S.oval(px, py, 4 + r() * 8, 1 + r(), 'water', 2); S.px(px - 2, py, 'water', 4); }
    // flagstone seams
    c.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = gy + 6, row = 0; y < h; y += 6 + row, row++) { c.fillRect(0, y, w, 1); for (let x = (row % 2) * 7; x < w; x += 14) c.fillRect(x, y - 6 - row + 1, 1, 6 + row - 1); }
    // broken bell in the foreground
    S.oval(w * 0.16, h - 6, 9, 6, 'brass'); S.rect(w * 0.16 - 9, h - 4, 18, 4, null);
  },
  crown(S, w, h, gy, r) {
    // shattered columns of the throne hall, gilded
    pillarStump(S, 3, gy + 6, 9, 46, 'sand');
    pillarStump(S, w - 12, gy + 6, 9, 58, 'sand');
    S.rect(w - 14, gy - 52, 13, 3, 'gold');
    brazier(S, Math.round(w * 0.28), gy + 1);
    brazier(S, Math.round(w * 0.88), gy + 2);
    // a fallen statue head
    const hx = Math.round(w * 0.5), hy = gy + 2;
    S.oval(hx, hy - 6, 7, 6, 'sand'); S.rect(hx - 4, hy - 13, 8, 3, 'gold'); S.px(hx - 2, hy - 6, 'ink', 0); S.px(hx + 2, hy - 6, 'ink', 0);
    for (let k = 0; k < 14; k++) rock(S, r() * w, gy + 3 + r() * 10, 3 + r() * 5, 2 + r() * 3, r() < 0.3 ? 'gold' : 'sand');
    // tattered banners and hanging chains with a cracked chandelier
    for (const [bx, bw] of [[14, 12], [w - 28, 12]]) {
      S.rect(bx - 2, 4, bw + 4, 2, 'iron');
      S.poly([bx, 6, bx + bw, 6, bx + bw, 44, bx + bw / 2, 38, bx, 44], 'blood');
      S.rect(bx + bw / 2 - 2, 14, 4, 4, 'gold'); S.rect(bx + 1, 6, 1, 36, 'blood', 1);
    }
    const chx = Math.round(w * 0.55);
    S.line(chx, 0, chx, 22, 'iron'); S.line(chx - 14, 28, chx, 22, 'iron'); S.line(chx + 14, 28, chx, 22, 'iron');
    S.rect(chx - 16, 28, 33, 3, 'gold');
    for (const dx of [-14, -5, 5, 14]) candle(S, chx + dx, 28, 3);
    // embers drifting low
    for (let k = 0; k < 20; k++) S.px(Math.floor(r() * w), gy - Math.floor(r() * 30), r() < 0.5 ? 'glowR' : 'glowY', 2);
  },
  heart(S, w, h, gy, r) {
    // veined cavern walls closing in from the sides
    for (const side of [0, 1]) {
      for (let y = 0; y < gy + 8; y++) {
        const wid = 10 + Math.round(Math.sin(y * 0.09 + side * 3) * 4 + (y / gy) * 8);
        const x0 = side ? w - wid : 0;
        S.rect(x0, y, wid, 1, 'plum');
      }
    }
    for (let k = 0; k < 8; k++) {
      let x = r() * w, y = gy + 2;
      for (let i = 0; i < 40; i++) { S.px(x, y, 'blood', 3); x += (r() - 0.5) * 3; y += r() * 1.6; if (y > h - 1) break; }
    }
    // stalactites of bone and flesh dripping from the ceiling
    for (let x = 4; x < w - 4; x += 6 + Math.floor(r() * 10)) {
      const len = 6 + Math.floor(r() * 26);
      S.tri(x - 3, 0, x, len, x + 3, 0, r() < 0.4 ? 'bone' : 'plum');
      if (r() < 0.4) S.px(x, len + 3, 'blood', 3);
    }
    // a great artery crossing overhead
    for (let x = 0; x < w; x++) { const y = 30 + Math.round(Math.sin(x * 0.05) * 6); S.rect(x, y, 1, 4, 'rose'); }
    // pulsing nodules and bone spikes
    for (let k = 0; k < 6; k++) { const x = Math.floor(r() * w); S.circ(x, gy + 2 + r() * 8, 2 + r() * 2, 'rose'); }
    for (let k = 0; k < 7; k++) { const x = Math.floor(8 + r() * (w - 16)); S.tri(x - 2, gy + 3, x, gy - 7 - r() * 8, x + 2, gy + 3, 'bone'); }
    bone(S, w * 0.4, h - 6, 12); bone(S, w * 0.75, h - 9, 9);
  },
};
function bough(S, x0, y0, x1, y1, r) {
  S.limb(x0, y0, x1, y1, 3, 1, 'bark');
  for (let k = 0; k < 7; k++) {
    const t = 0.3 + r() * 0.7, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    S.oval(x + (r() - 0.5) * 6, y - 2 + r() * 4, 4 + r() * 4, 2.5 + r() * 2, r() < 0.5 ? 'leaf' : 'moss');
  }
}
function vine(S, x, y0, len, r, ramp = 'moss', bulb = 'glowG') {
  let x1 = x;
  for (let y = y0; y < y0 + len; y++) { S.px(x1, y, ramp); if (r() < 0.25) x1 += r() < 0.5 ? -1 : 1; if (r() < 0.12) S.px(x1 + 1, y, 'leaf'); }
  S.px(x1, y0 + len, bulb, 3); S.px(x1, y0 + len + 1, bulb, 2);
}
function trunk(S, x, y, tw, hgt, r) {
  S.rect(x - tw / 2, y - hgt, tw, hgt, 'bark');
  // bark grooves
  for (let k = 0; k < tw; k += 3) for (let yy = y - hgt; yy < y; yy++) if ((yy + k) % 7 < 4) S.px(x - tw / 2 + k, yy, 'bark', 1);
  // flared roots
  S.tri(x - tw / 2 - 6, y, x - tw / 2, y - 8, x - tw / 2 + 2, y, 'bark');
  S.tri(x + tw / 2 - 2, y, x + tw / 2, y - 8, x + tw / 2 + 6, y, 'bark');
  // moss patches
  for (let k = 0; k < 10; k++) S.px(x - tw / 2 + r() * tw, y - r() * hgt, 'moss');
}
