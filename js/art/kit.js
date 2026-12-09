// Shared drawing kit for creature sprites (8-frame idle cycle).
// Frame helpers: BR = breathing offset, SW = sway, FL = glow flicker level, blink on frame 5.
import { hrand } from './px.js';

export const NF = 8;
export const BR = [0, 0, 1, 1, 1, 1, 0, 0];
export const SW = [0, 1, 1, 1, 0, -1, -1, -1];
export const FL = [3, 3, 2, 3, 3, 3, 2, 3];
export const blink = (f) => f === 5;
export { hrand };

export function shadow(S, cx, y, rx) { S.oval(cx, y, rx, 1.8, 'ink', 0); S.oval(cx, y, rx * 0.6, 1.2, 'ink', 0); }

/** A glowing eye: core + bright pupil + dim halo. size 1|2|3 */
export function eye(S, x, y, ramp, f, size = 1) {
  if (blink(f)) { S.rect(x - (size > 1 ? 1 : 0), y, size + (size > 1 ? 1 : 0), 1, 'ink', 1); return; }
  if (size === 1) { S.px(x, y, ramp, FL[f]); return; }
  S.rect(x, y, size, size, ramp, 2);
  S.px(x, y, ramp, 4);
  if (size >= 3) S.px(x + 1, y + 1, ramp, 3);
}
export function eyes(S, x, y, gap, ramp, f, size = 1) { eye(S, x, y, ramp, f, size); eye(S, x + gap, y, ramp, f, size); }

/** Soft emissive halo (dithered) around a point. */
export function halo(S, cx, cy, r, ramp) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y) / r;
    if (d > 1 || S.get(cx + x, cy + y)) continue;
    if (d < 0.55 ? ((x + y) & 1) === 0 : ((x & 1) === 0 && (y & 1) === 0)) S.px(cx + x, cy + y, ramp, 0);
  }
}

/** Fur / hair / grass strands along a span. */
export function fur(S, x0, y0, x1, y1, len, ramp, r, dir = 1, lvl) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * (0.6 + r() * 0.6);
    S.line(x, y, x + dir * l * 0.4, y + l, ramp, lvl);
  }
}
/** Row of teeth: dir 1 = pointing down, -1 = up. */
export function teeth(S, x, y, n, dir = 1, ramp = 'bone', gap = 2) {
  for (let i = 0; i < n; i++) { S.px(x + i * gap, y, ramp, 4); S.px(x + i * gap, y + dir, ramp, 3); if (i % 2 === 0) S.px(x + i * gap, y + dir * 2, ramp, 2); }
}
/** Hanging cloth with folds and a ragged hem. */
export function drape(S, cx, top, wTop, wBot, bottom, ramp, r, sway = 0) {
  S.poly([cx - wTop / 2, top, cx + wTop / 2, top, cx + wBot / 2 + sway, bottom, cx - wBot / 2 + sway, bottom], ramp);
  const folds = Math.max(2, Math.round(wBot / 5));
  for (let k = 1; k < folds; k++) {
    const t = k / folds, xt = cx - wTop / 2 + wTop * t, xb = cx - wBot / 2 + wBot * t + sway;
    S.line(xt, top + 2, xb, bottom - 1, ramp, 1);
    S.line(xt + 1, top + 3, xb + 1, bottom - 2, ramp, 3);
  }
  for (let x = Math.round(cx - wBot / 2 + sway); x < cx + wBot / 2 + sway; x++) if (r() < 0.45) S.px(x, bottom + (r() < 0.5 ? 1 : 0), ramp, 1); else S.px(x, bottom, null);
}
/** Riveted armor plate with a bright top edge. */
export function plate(S, x, y, w, h, ramp) {
  S.rect(x, y, w, h, ramp);
  S.rect(x, y, w, 1, ramp, 4);
  S.rect(x, y + h - 1, w, 1, ramp, 1);
  if (w > 5) { S.px(x + 1, y + 2, ramp, 4); S.px(x + w - 2, y + 2, ramp, 4); }
}
export function skull(S, x, y, s = 1, ramp = 'bone', glow = null, f = 0) {
  S.oval(x, y, 3 * s, 2.6 * s, ramp);
  S.rect(x - 2 * s, y + 2 * s, 4 * s, 2 * s, ramp);
  S.oval(x - 1.2 * s, y, 0.9 * s, 1 * s, 'ink', 0); S.oval(x + 1.2 * s, y, 0.9 * s, 1 * s, 'ink', 0);
  if (glow) { S.px(x - Math.round(1.2 * s), y, glow, FL[f]); S.px(x + Math.round(1.2 * s), y, glow, FL[f]); }
  for (let i = -1; i <= 1; i++) S.px(x + i * s, y + 3 * s, 'ink', 1);
}
/** Curling tendril/tentacle of decreasing thickness. */
export function tendril(S, x, y, len, ang, curl, r0, ramp, lvl) {
  let a = ang;
  for (let i = 0; i < len; i++) {
    const t = i / len, rr = Math.max(0.5, r0 * (1 - t));
    S.oval(x, y, rr, rr, ramp, lvl);
    x += Math.cos(a); y += Math.sin(a); a += curl * (0.5 + t);
  }
  return [x, y];
}
export function spots(S, cx, cy, rx, ry, n, ramp, r, lvl = 4) {
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d; S.circ(x, y, 0.8 + r() * 1.4, ramp, lvl); }
}
/** Hairline cracks inside an existing material. */
export function cracks(S, x0, y0, w, h, n, ramp, r) {
  for (let i = 0; i < n; i++) {
    let x = x0 + r() * w, y = y0 + r() * h;
    for (let k = 0; k < 6; k++) { if (S.get(x, y)) S.px(x, y, ramp, 0); x += r() < 0.5 ? 1 : -1; y += r() < 0.7 ? 1 : 0; }
  }
}
export function flame(S, x, y, f, h = 4, ramp = 'glowY', core = 'white') {
  const k = FL[f] === 2 ? 1 : 0;
  S.tri(x - 2, y, x, y - h - k, x + 2, y, ramp, 2);
  S.px(x, y - 1, core, 3); S.px(x, y - h + 1 - k, ramp, 4);
}
/** Motes drifting upward on a loop (emissive). */
export function motes(S, x0, y0, w, h, n, ramp, f, seed = 1) {
  for (let i = 0; i < n; i++) { const x = x0 + ((i * 37 + seed * 11) % w), y = y0 + h - ((i * 13 + f * 3 + seed) % h); S.px(x, y, ramp, 2 + (i % 2)); }
}
/** Segmented chitin/bone limb with joint knobs. */
export function jointLimb(S, pts, r0, r1, ramp) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
    S.limb(x0, y0, x1, y1, r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, ramp);
    if (i > 0) S.circ(x0, y0, r0 + (r1 - r0) * t0 + 0.6, ramp, 3);
  }
}
