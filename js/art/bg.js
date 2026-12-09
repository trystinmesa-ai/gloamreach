// Animated act backgrounds: pre-rendered parallax layers + live fog and particles at low resolution.
import { hrand } from './px.js';

export const BW = 144, BH = 256;

const THEMES = {
  mirewood: { sky: ['#06110f', '#0d2620', '#1a3b30'], far: '#0f2620', mid: '#0a1c17', near: '#06120f', fog: 'rgba(120,190,160,', mote: ['#c4ff8a', '#ff9ad0', '#f2ffd0'], moon: '#d9f2c4', kind: 'forest' },
  cloister: { sky: ['#070818', '#121436', '#232057'], far: '#171a3d', mid: '#0f1130', near: '#080a20', fog: 'rgba(120,140,220,', mote: ['#ffd34a', '#fff19a', '#a8dcff'], moon: '#e8e0ff', kind: 'abbey' },
  crown: { sky: ['#120806', '#2a120a', '#4a1e0e'], far: '#2e150c', mid: '#1f0d08', near: '#120705', fog: 'rgba(240,140,80,', mote: ['#ffd88a', '#ff4a36', '#f59e3a'], moon: '#ffcf8a', kind: 'ruins' },
  heart: { sky: ['#0a0208', '#200512', '#3c0a1c'], far: '#2a0714', mid: '#1a040c', near: '#0e0206', fog: 'rgba(220,60,90,', mote: ['#ff4a36', '#ff9a7a', '#ffe0d0'], moon: '#ff6a6a', kind: 'heart' },
  title: { sky: ['#05040a', '#100c1c', '#1e1630'], far: '#140f22', mid: '#0c0916', near: '#06050c', fog: 'rgba(170,150,220,', mote: ['#ffd34a', '#c4ff8a', '#a8dcff'], moon: '#f2e6c8', kind: 'title' },
};

function silhouetteTrees(c, r, y0, col, n, hMin, hMax, wid) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * BW), h = hMin + r() * (hMax - hMin), w = wid + r() * wid;
    c.fillRect(x - w / 2, y0 - h, w, h + 40);
    for (let k = 0; k < 6; k++) { const by = y0 - h + r() * h * 0.8, bl = 3 + r() * 10, dir = r() < 0.5 ? -1 : 1; for (let j = 0; j < bl; j++) c.fillRect(x + dir * j, by - j * 0.6, 1, 1); }
    // canopy tufts
    for (let k = 0; k < 8; k++) { const cx = x + (r() - 0.5) * w * 4, cy = y0 - h + r() * 8; c.beginPath(); c.arc(cx, cy, 3 + r() * 6, 0, 7); c.fill(); }
  }
}
function arches(c, r, y0, col, n, hMin, hMax) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * BW), h = hMin + r() * (hMax - hMin), w = 8 + r() * 14;
    c.fillRect(x, y0 - h, w, h + 60);
    // gothic window cut-out
    c.clearRect(x + w * 0.3, y0 - h + 6, w * 0.4, h * 0.35);
    c.beginPath(); c.moveTo(x + w * 0.3, y0 - h + 6); c.lineTo(x + w * 0.5, y0 - h); c.lineTo(x + w * 0.7, y0 - h + 6); c.fill();
    if (r() < 0.6) { c.beginPath(); c.moveTo(x - 1, y0 - h); c.lineTo(x + w / 2, y0 - h - 10 - r() * 14); c.lineTo(x + w + 1, y0 - h); c.fill(); }
  }
}
function ruins(c, r, y0, col, n, hMin, hMax) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * BW), h = hMin + r() * (hMax - hMin), w = 5 + r() * 9;
    c.fillRect(x, y0 - h, w, h + 60);
    for (let k = 0; k < 4; k++) c.fillRect(x - 1 + r() * w, y0 - h - r() * 4, 2 + r() * 3, 3);
    if (r() < 0.3) c.fillRect(x - 6, y0 - h, w + 12, 3);
  }
}

const layerCache = {};
function buildLayers(key) {
  if (layerCache[key]) return layerCache[key];
  const T = THEMES[key] || THEMES.title;
  const r = hrand('bg' + key);
  const base = document.createElement('canvas'); base.width = BW; base.height = BH;
  const c = base.getContext('2d');
  // banded dithered sky
  const bands = T.sky;
  for (let y = 0; y < BH; y++) {
    const t = y / BH, f = t * (bands.length - 1), i = Math.min(bands.length - 2, Math.floor(f)), fr = f - i;
    for (let x = 0; x < BW; x++) { const use = fr > 0.5 ? ((x + y) % 2 === 0 && fr < 0.75 ? i : i + 1) : ((x + y) % 2 === 0 && fr > 0.25 ? i + 1 : i); c.fillStyle = bands[use]; c.fillRect(x, y, 1, 1); }
  }
  // moon / light source
  c.fillStyle = T.moon; c.globalAlpha = 0.08; c.beginPath(); c.arc(BW * 0.7, BH * 0.18, 30, 0, 7); c.fill();
  c.globalAlpha = 0.18; c.beginPath(); c.arc(BW * 0.7, BH * 0.18, 16, 0, 7); c.fill();
  c.globalAlpha = 0.9; c.beginPath(); c.arc(BW * 0.7, BH * 0.18, 8, 0, 7); c.fill(); c.globalAlpha = 1;
  if (T.kind === 'heart') { c.fillStyle = T.sky[2]; c.globalAlpha = 0.6; c.beginPath(); c.arc(BW * 0.7, BH * 0.18, 9, 0, 7); c.fill(); c.globalAlpha = 1; }
  // stars
  for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.2 ? T.moon : 'rgba(255,255,255,0.35)'; c.fillRect(Math.floor(r() * BW), Math.floor(r() * BH * 0.45), 1, 1); }
  const shapes = { forest: silhouetteTrees, abbey: arches, ruins, heart: ruins, title: silhouetteTrees }[T.kind];
  shapes(c, r, BH * 0.62, T.far, 14, 40, 90, 3);
  // light shafts
  c.globalAlpha = 0.06; c.fillStyle = T.moon;
  for (let i = 0; i < 4; i++) { const x = r() * BW; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 8, 0); c.lineTo(x - 30, BH); c.lineTo(x - 44, BH); c.fill(); }
  c.globalAlpha = 1;
  shapes(c, r, BH * 0.72, T.mid, 10, 30, 70, 5);
  // ground
  c.fillStyle = T.near; c.fillRect(0, BH * 0.78, BW, BH);
  for (let x = 0; x < BW; x++) { const h = 2 + Math.sin(x * 0.2) * 2 + r() * 2; c.fillRect(x, BH * 0.78 - h, 1, h); }
  if (T.kind === 'abbey' || T.kind === 'heart') { c.fillStyle = 'rgba(120,140,255,0.08)'; if (T.kind === 'heart') c.fillStyle = 'rgba(255,60,90,0.1)'; for (let y = BH * 0.8; y < BH; y += 3) c.fillRect(0, y, BW, 1); }
  layerCache[key] = { base, T };
  return layerCache[key];
}

/** Live background controller bound to a canvas. */
export function createBackground(canvas) {
  canvas.width = BW; canvas.height = BH;
  const c = canvas.getContext('2d');
  let key = 'title', layers = buildLayers(key), raf = 0, t = 0, last = 0, running = false;
  const r = hrand('motes');
  let motes = [];
  const spawn = () => { motes = []; for (let i = 0; i < 26; i++) motes.push({ x: r() * BW, y: r() * BH, vx: (r() - 0.5) * 0.08, vy: -0.03 - r() * 0.12, ph: r() * 6.28, col: layers.T.mote[i % layers.T.mote.length], s: r() < 0.15 ? 2 : 1 }); };
  spawn();
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 50) return; // ~20 fps is plenty for ambience
    last = now; t += 1;
    c.drawImage(layers.base, 0, 0);
    // drifting fog bands
    const F = layers.T.fog;
    for (let k = 0; k < 3; k++) {
      const y = BH * (0.55 + k * 0.1), off = (t * (0.15 + k * 0.1)) % BW;
      c.fillStyle = F + (0.05 + k * 0.025) + ')';
      for (let x = -BW; x < BW * 2; x += 2) { const yy = y + Math.sin((x + off) * 0.05 + k) * 4; c.fillRect(x - off + BW * 0, yy, 2, 10 + k * 4); }
    }
    for (const m of motes) {
      m.x += m.vx + Math.sin(t * 0.03 + m.ph) * 0.05; m.y += m.vy;
      if (m.y < -2) { m.y = BH + 2; m.x = r() * BW; }
      if (m.x < -2) m.x = BW + 1; if (m.x > BW + 2) m.x = -1;
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.05 + m.ph));
      c.globalAlpha = a; c.fillStyle = m.col; c.fillRect(Math.round(m.x), Math.round(m.y), m.s, m.s); c.globalAlpha = 1;
    }
  }
  return {
    set(k) { if (k === key) return; key = k; layers = buildLayers(k); spawn(); c.drawImage(layers.base, 0, 0); },
    start() { if (running) return; running = true; raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
    get key() { return key; },
  };
}
