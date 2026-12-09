// Pixel-art raster + auto-shader.
// Sprites are drawn into a material buffer (ramp id per pixel), then shaded with light from the top-left,
// dithered, and outlined with the darkest step of the neighbouring ramp. Emissive ramps skip shading.

// 5-step hue-shifted ramps: [darkest .. lightest]. Index 2 is the "flat" colour you draw with.
export const RAMPS = {
  ink: ['#0b0812', '#171222', '#241c33', '#352a47', '#4a3d5e'],
  bone: ['#3b2f2c', '#6e5c50', '#a8977f', '#d4c7a8', '#f2ead2'],
  skin: ['#3d2224', '#7a4639', '#b8765a', '#e0a582', '#f7d1b0'],
  pale: ['#2e2a3a', '#5e5873', '#9a94ad', '#c9c4d6', '#ede9f5'],
  moss: ['#0f2219', '#1f3d27', '#3b6633', '#6a9a45', '#a5c96a'],
  leaf: ['#122016', '#24402a', '#3f6b3c', '#6d9c55', '#a6cf7a'],
  bark: ['#1d130f', '#3b261b', '#5e3d29', '#87603f', '#b38c5c'],
  wood: ['#24160f', '#4a2e1d', '#74482b', '#a46d42', '#d29b62'],
  rust: ['#24100c', '#4f1f16', '#86362a', '#b9573f', '#e08560'],
  blood: ['#1c0608', '#4a0d14', '#8a1a22', '#c43a3a', '#ec7462'],
  ember: ['#3a1206', '#8a2f0a', '#d9601a', '#f59e3a', '#ffd88a'],
  gold: ['#2e1d08', '#6b4612', '#b08024', '#e2bd48', '#fff1a0'],
  brass: ['#241a0c', '#54401c', '#8a6c2e', '#bf9d4c', '#ead283'],
  iron: ['#14141c', '#2c2e3c', '#4c5164', '#7b8296', '#b4bccc'],
  slate: ['#0f1420', '#1f2a3d', '#33445e', '#52698a', '#8aa3c2'],
  water: ['#071420', '#0f2a3f', '#1b4a66', '#2f7896', '#68b6c9'],
  teal: ['#06181a', '#0f3334', '#1d5853', '#348478', '#6cbca2'],
  violet: ['#120a1f', '#2a1745', '#472a6e', '#6e4a9c', '#a888cf'],
  plum: ['#1a0a18', '#3c1736', '#62284f', '#8f4470', '#c27a9c'],
  rose: ['#2a0e18', '#5e1f33', '#9a3a52', '#cf6a7a', '#f2a7a8'],
  fungus: ['#2a1220', '#5c2440', '#94406a', '#d0729a', '#f5b5cc'],
  cloth: ['#140f1a', '#2a2133', '#43374f', '#62546f', '#8a7c96'],
  sand: ['#2b2116', '#5a4630', '#8e7550', '#c2a674', '#eadbaa'],
  ash: ['#141214', '#2d292c', '#4c4649', '#736b6c', '#a69c98'],
  // emissive (not shaded)
  glowG: ['#1d4d22', '#3d8a3a', '#7ed957', '#c4ff8a', '#f2ffd0'],
  glowY: ['#6b4c10', '#c48a1c', '#ffd34a', '#fff19a', '#fffbe0'],
  glowB: ['#163a66', '#2f6fc4', '#5fb4ff', '#a8dcff', '#e6f6ff'],
  glowR: ['#5c0d12', '#b0241e', '#ff4a36', '#ff9a7a', '#ffe0d0'],
  glowV: ['#3a1466', '#7032c4', '#b070ff', '#dab4ff', '#f6ecff'],
  glowP: ['#5c1240', '#b02a7a', '#ff6ab8', '#ffb0dc', '#ffe8f6'],
  white: ['#8a8a96', '#b8b8c4', '#e6e6ee', '#f6f6fa', '#ffffff'],
};
const NAMES = Object.keys(RAMPS);
const ID = Object.fromEntries(NAMES.map((n, i) => [n, i + 1]));
const EMISSIVE = new Set(['glowG', 'glowY', 'glowB', 'glowR', 'glowV', 'glowP', 'white']);
const hexToRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const RGB = NAMES.map((n) => RAMPS[n].map(hexToRgb));

export class Spr {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.m = new Uint8Array(w * h);   // material (ramp id, 0 = empty)
    this.l = new Int8Array(w * h);    // level offset relative to shaded base
    this.fix = new Uint8Array(w * h); // 1 = fixed level (no auto shading)
  }
  idx(x, y) { return (y | 0) * this.w + (x | 0); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  /** set pixel; lvl undefined = auto shaded (base 2); number = fixed level */
  px(x, y, ramp, lvl) {
    x |= 0; y |= 0;
    if (!this.in(x, y)) return;
    const i = this.idx(x, y);
    if (ramp === null) { this.m[i] = 0; return; }
    this.m[i] = ID[ramp];
    if (lvl === undefined) { this.l[i] = 0; this.fix[i] = 0; } else { this.l[i] = lvl; this.fix[i] = 1; }
  }
  get(x, y) { return this.in(x, y) ? this.m[this.idx(x, y)] : 0; }
  rect(x, y, w, h, ramp, lvl) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, ramp, lvl); }
  oval(cx, cy, rx, ry, ramp, lvl) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
      if (dx * dx + dy * dy <= 1) this.px(x, y, ramp, lvl);
    }
  }
  circ(cx, cy, r, ramp, lvl) { this.oval(cx, cy, r, r, ramp, lvl); }
  line(x0, y0, x1, y1, ramp, lvl, th = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      if (th <= 1) this.px(Math.round(x), Math.round(y), ramp, lvl);
      else this.oval(x, y, th / 2 - 0.2, th / 2 - 0.2, ramp, lvl);
    }
  }
  /** filled polygon: pts = [x,y, x,y, ...] */
  poly(pts, ramp, lvl) {
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < pts.length; i += 2) { minY = Math.min(minY, pts[i]); maxY = Math.max(maxY, pts[i]); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i += 2) {
        const x1 = pts[i], y1 = pts[i + 1], x2 = pts[(i + 2) % pts.length], y2 = pts[(i + 3) % pts.length];
        if ((y1 <= y + 0.5 && y2 > y + 0.5) || (y2 <= y + 0.5 && y1 > y + 0.5)) xs.push(x1 + ((y + 0.5 - y1) * (x2 - x1)) / (y2 - y1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, ramp, lvl);
    }
  }
  tri(x0, y0, x1, y1, x2, y2, ramp, lvl) { this.poly([x0, y0, x1, y1, x2, y2], ramp, lvl); }
  /** tapered limb from (x0,y0) radius r0 to (x1,y1) radius r1 */
  limb(x0, y0, x1, y1, r0, r1, ramp, lvl) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let k = 0; k <= n; k++) { const t = k / n; this.oval(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, r0 + (r1 - r0) * t, ramp, lvl); }
  }
  /** move everything drawn so far by (dx, dy) */
  shift(dx, dy) {
    const { w, h } = this, m = new Uint8Array(w * h), l = new Int8Array(w * h), fx = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const a = y * w + x, b = ny * w + nx; m[b] = this.m[a]; l[b] = this.l[a]; fx[b] = this.fix[a];
    }
    this.m = m; this.l = l; this.fix = fx;
  }
  /** mirror left half onto right half (for symmetric creatures) */
  mirror() {
    const W = this.w;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < W / 2; x++) {
      const a = this.idx(x, y), b = this.idx(W - 1 - x, y);
      this.m[b] = this.m[a]; this.l[b] = this.l[a]; this.fix[b] = this.fix[a];
    }
  }
  /** Shade + outline and return a canvas. */
  render(opt = {}) {
    const { w, h, m, l, fix } = this;
    const out = new Uint8ClampedArray(w * h * 4);
    const outline = opt.outline !== false;
    const L = new Int8Array(w * h);
    const rim = new Uint8Array(w * h);
    let top = h, bottom = 0;
    if (opt.detail) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (y < top) top = y; if (y > bottom) bottom = y; }
    const rimRgb = opt.rim ? hexToRgb(opt.rim) : null;
    const empty = (x, y) => !this.in(x, y) || m[this.idx(x, y)] === 0;
    const other = (x, y, mat) => empty(x, y) || m[this.idx(x, y)] !== mat;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mat = m[i];
      if (!mat) continue;
      if (fix[i]) { L[i] = l[i]; continue; }
      const em = EMISSIVE.has(NAMES[mat - 1]);
      if (em) { L[i] = 2 + l[i]; continue; }
      let lv = 2;
      // highlight on top-left edges
      if (other(x - 1, y - 1, mat) || other(x, y - 1, mat)) lv += 1;
      if (empty(x - 1, y) && empty(x, y - 1)) lv += 0;
      // core shadow toward bottom-right
      if (other(x + 1, y + 1, mat) || other(x, y + 1, mat)) lv -= 1;
      else if (other(x + 2, y + 2, mat) && ((x + y) & 1)) lv -= 1; // dither band
      // occlusion under overlapping different materials
      if (!empty(x, y - 1) && m[this.idx(x, y - 1)] !== mat && !empty(x, y - 2) && m[this.idx(x, y - 2)] !== mat) lv -= 1;
      L[i] = Math.max(0, Math.min(4, lv + l[i]));
      if (opt.detail) {
        // material texture: clumpy value noise on interior pixels so large flat areas read as fur/stone/cloth
        const inner = !other(x - 1, y, mat) && !other(x + 1, y, mat) && !other(x, y - 1, mat) && !other(x, y + 1, mat);
        if (inner) {
          const n = cellNoise(x >> 1, y >> 1, mat) * 0.6 + cellNoise(x, y, mat + 7) * 0.4;
          if (n < 0.16) L[i] = Math.max(0, L[i] - 1); else if (n > 0.93) L[i] = Math.min(4, L[i] + 1);
        }
        // ambient occlusion toward the feet
        if (y > bottom - (bottom - top) * 0.18 && ((x + y) & 1)) L[i] = Math.max(0, L[i] - 1);
        // rim light on the edge that faces the other fighter
        if (opt.rim && empty(x + opt.rimSide, y) && !empty(x - opt.rimSide, y)) rim[i] = 1;
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mat = m[i];
      let c = null;
      if (mat) {
        c = RGB[mat - 1][Math.max(0, Math.min(4, L[i]))];
        if (rim[i]) c = [Math.round(c[0] * 0.45 + rimRgb[0] * 0.55), Math.round(c[1] * 0.45 + rimRgb[1] * 0.55), Math.round(c[2] * 0.45 + rimRgb[2] * 0.55)];
      }
      else if (outline) {
        // selective outline: darkest step of a neighbouring material
        let nm = 0;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const xx = x + dx, yy = y + dy; if (this.in(xx, yy) && m[yy * w + xx]) { nm = m[yy * w + xx]; break; } }
        if (nm) { const n = NAMES[nm - 1]; c = EMISSIVE.has(n) ? null : (opt.outlineColor ? hexToRgb(opt.outlineColor) : darker(RGB[nm - 1][0])); }
      }
      if (c) { out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; }
    }
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);
    return cv;
  }
}
function cellNoise(x, y, k) { let t = Math.imul(x * 374761393 + y * 668265263 + k * 2147483647, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }
function darker(c) { return [Math.round(c[0] * 0.6), Math.round(c[1] * 0.55), Math.round(c[2] * 0.7)]; }

/** Simple deterministic hash RNG for art variation. */
export function hrand(seed) {
  let s = typeof seed === 'string' ? [...seed].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 7) : seed | 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const cache = new Map();
/** Cache sprite frames: key -> array of canvases */
export function frames(key, n, draw, w, h, opt) {
  if (cache.has(key)) return cache.get(key);
  const arr = [];
  for (let f = 0; f < n; f++) { const s = new Spr(w, h); draw(s, f); arr.push(s.render(opt)); }
  cache.set(key, arr);
  return arr;
}
export function single(key, draw, w, h, opt) { return frames(key, 1, (s) => draw(s), w, h, opt)[0]; }

/** Copy a canvas into a display canvas at integer scale. */
export function blit(dst, src, scale) {
  dst.width = src.width * scale; dst.height = src.height * scale;
  const c = dst.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, dst.width, dst.height);
  c.drawImage(src, 0, 0, dst.width, dst.height);
}
export function toDataURL(cv, scale = 1) {
  if (scale === 1) return cv.toDataURL();
  const d = document.createElement('canvas'); blit(d, cv, scale); return d.toDataURL();
}
