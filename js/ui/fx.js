// Battle effects layer: a canvas over the battlefield running short inked, glowing effects
// (slashes, bolts, vines, smashes, fire, circling shields, auras, seals, heals). Units are CSS px.
import { RAMPS } from '../art/px.js';
import { motifFor, CHAR_PAL } from '../art/motifs.js';
import { R, cardDef } from '../engine/registry.js';
import { cardText } from '../engine/text.js';

const COL = (ramp, i = 2) => (RAMPS[ramp] || RAMPS.white)[i];

export class FxLayer {
  constructor(field) {
    this.field = field;
    const r = field.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    this.cv = document.createElement('canvas');
    this.W = r.width; this.H = r.height + 120; // effects may spill a little below the field
    this.cv.width = this.W * d; this.cv.height = this.H * d;
    this.cv.className = 'fxlayer';
    this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px';
    field.append(this.cv);
    this.c = this.cv.getContext('2d'); this.c.scale(d, d);
    this.parts = []; this.items = []; this.running = false;
  }
  /** centre of an element in field px */
  at(el, ay = 0.5) {
    const fr = this.field.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + r.height * ay, w: r.width, h: r.height };
  }
  run() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(50, now - last) / (window.__speed || 1); last = now;
      const c = this.c;
      c.clearRect(0, 0, this.W, this.H);
      for (const it of this.items) { it.t += dt; c.save(); it.draw(c, Math.min(1, it.t / it.dur)); c.restore(); }
      this.items = this.items.filter((it) => it.t < it.dur);
      c.globalCompositeOperation = 'lighter';
      for (const p of this.parts) {
        p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const life = 1 - p.t / p.life;
        if (life <= 0) continue;
        c.globalAlpha = Math.min(1, life * 1.5);
        const s = (p.s || 1) * (0.5 + life * 0.5) * 5;
        c.drawImage(spark(p.col), p.x - s, p.y - s, s * 2, s * 2);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      this.parts = this.parts.filter((p) => p.t < p.life);
      if (!this.field.isConnected || (!this.parts.length && !this.items.length)) { this.running = false; c.clearRect(0, 0, this.W, this.H); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  add(p) { this.parts.push({ t: 0, vx: 0, vy: 0, ...p }); this.run(); }
  item(dur, draw) { this.items.push({ t: 0, dur, draw }); this.run(); }

  // ---------- effects ----------
  burst(x, y, cols, n = 14, speed = 0.16, life = 420, g = 0.0004) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.04, g, col: cols[i % cols.length], life: life * (0.6 + Math.random() * 0.6), s: 0.6 + Math.random() * 0.8 });
    }
  }
  /** an inked crescent with a burning edge */
  slash(x, y, size, cols, angle = -0.7) {
    const len = size * 1.25;
    this.item(260, (c, t) => {
      const sweep = Math.min(1, t * 2.2), fade = t > 0.5 ? 1 - (t - 0.5) / 0.5 : 1;
      c.translate(x, y); c.rotate(angle); c.globalAlpha = fade;
      const a = -len, b = -len + len * 2 * sweep;
      const shape = (th) => { c.beginPath(); c.moveTo(a, 0); c.quadraticCurveTo((a + b) / 2, -size * 0.5 - th, b, 0); c.quadraticCurveTo((a + b) / 2, -size * 0.5 + th, a, 0); c.fill(); };
      c.fillStyle = '#0a0706'; shape(size * 0.3);
      c.shadowColor = cols[1]; c.shadowBlur = 18; c.fillStyle = cols[1]; shape(size * 0.2);
      c.fillStyle = cols[3] || '#fff'; shape(size * 0.09);
    });
    setTimeout(() => this.burst(x, y, cols, 12, 0.14, 320), 90);
  }
  bolt(a, b, cols, size = 9) {
    const dur = 230;
    return new Promise((res) => {
      let done = false;
      this.item(dur, (c, t) => {
        const e = t * t * (3 - 2 * t);
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 26;
        c.shadowColor = cols[2]; c.shadowBlur = 24;
        c.fillStyle = cols[1]; c.beginPath(); c.arc(x, y, size, 0, 7); c.fill();
        c.fillStyle = cols[3] || '#fff'; c.beginPath(); c.arc(x, y, size * 0.5, 0, 7); c.fill();
        for (let k = 0; k < 2; k++) this.add({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: -(b.x - a.x) / 4000, vy: 0, col: cols[1 + (k % 2)], life: 300, s: 1.1 });
        if (t >= 1 && !done) { done = true; this.burst(b.x, b.y, cols, 22, 0.22, 420); this.ringFx(b.x, b.y, 54, cols); res(); }
      });
      setTimeout(() => { if (!done) { done = true; res(); } }, dur * (window.__speed || 1) + 60);
    });
  }
  ringFx(x, y, rad, cols, dur = 260, squash = 1) {
    this.item(dur, (c, t) => {
      c.globalAlpha = 1 - t; c.strokeStyle = cols[2]; c.shadowColor = cols[2]; c.shadowBlur = 14; c.lineWidth = 7 * (1 - t) + 0.5;
      c.beginPath(); c.ellipse(x, y, 6 + rad * t, (6 + rad * t) * squash, 0, 0, 7); c.stroke();
    });
  }
  vines(x, yGround, height, cols) {
    for (let v = -2; v <= 2; v++) {
      const bx = x + v * 15, lean = v * 0.22, hh = height * (1 - Math.abs(v) * 0.16);
      this.item(460, (c, t) => {
        const grow = Math.min(1, t * 2.6), fade = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1, top = hh * grow;
        c.globalAlpha = fade; c.lineCap = 'round';
        const px = (k) => bx + Math.sin(k * 0.07 + v) * 7 + lean * k;
        for (const [w, col] of [[10, '#0a0706'], [6, cols[1]], [2, cols[3]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let k = 0; k <= top; k += 6) c.lineTo(px(k), yGround - k); c.stroke(); }
        c.strokeStyle = cols[3]; c.lineWidth = 2.5; for (let k = 12; k < top; k += 16) { const d = k % 32 < 16 ? 1 : -1; c.beginPath(); c.moveTo(px(k), yGround - k); c.lineTo(px(k) + d * 11, yGround - k - 8); c.stroke(); }
      });
    }
    setTimeout(() => this.burst(x, yGround - height * 0.5, cols, 14, 0.12, 360), 140);
  }
  smash(x, y, cols) {
    this.ringFx(x, y, 70, cols, 300, 0.75);
    this.item(220, (c, t) => { // inked impact star
      c.translate(x, y); c.globalAlpha = 1 - t; const R = 34 + t * 34;
      for (const [k, col] of [[1.25, '#0a0706'], [1, cols[2]], [0.55, cols[3] || '#fff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + 0.2, r = R * k * (i % 2 ? 0.45 : 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
    });
    this.burst(x, y, cols, 22, 0.24, 480, 0.001);
  }
  fire(x, y, w) {
    const cols = [COL('glowR', 2), COL('ember', 3), COL('glowY', 2), COL('glowY', 3)];
    for (let i = 0; i < 46; i++) this.add({ x: x + (Math.random() - 0.5) * w * 0.8, y: y + Math.random() * 20, vx: (Math.random() - 0.5) * 0.05, vy: -0.07 - Math.random() * 0.17, col: cols[Math.floor(Math.random() * cols.length)], life: 350 + Math.random() * 420, s: 1.2 + Math.random() * 2 });
  }
  /** Block: warding plates of light circle the body, then lock into place */
  shield(x, y, rad, cols) {
    const n = 5, rx = rad * 0.85, ry = rad * 0.26;
    this.ringFx(x, y + rad * 0.55, rad, cols, 480, 0.3);
    this.item(720, (c, t) => {
      const e = 1 - Math.pow(1 - t, 2), fade = t < 0.15 ? t / 0.15 : t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      const list = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + e * 6.8; return { a, z: Math.sin(a) }; }).sort((p, q) => p.z - q.z);
      for (const { a, z } of list) {
        const s = rad * (0.2 + 0.06 * z) * (t > 0.7 ? 1 + (t - 0.7) : 1), px = x + Math.cos(a) * rx, py = y + z * ry;
        c.save(); c.translate(px, py); c.scale(Math.max(0.35, Math.abs(Math.sin(a)) * 0.7 + 0.3), 1);
        c.globalAlpha = fade * (0.55 + 0.45 * z); c.shadowColor = cols[2]; c.shadowBlur = 16;
        const path = (k) => { c.beginPath(); c.moveTo(0, -s * k * 1.25); c.lineTo(s * k, -s * k * 0.85); c.lineTo(s * k * 0.95, s * k * 0.25); c.quadraticCurveTo(s * k * 0.6, s * k * 1.1, 0, s * k * 1.45); c.quadraticCurveTo(-s * k * 0.6, s * k * 1.1, -s * k * 0.95, s * k * 0.25); c.lineTo(-s * k, -s * k * 0.85); c.closePath(); };
        path(1.15); c.fillStyle = '#0a0a10'; c.fill(); c.shadowBlur = 0; path(1); c.fillStyle = cols[2]; c.fill(); path(0.72); c.fillStyle = cols[1]; c.fill(); path(0.3); c.fillStyle = cols[4] || '#fff'; c.fill();
        c.restore();
      }
    });
  }
  aura(x, y, w, h, cols, ring = true) {
    for (let i = 0; i < 30; i++) this.add({ x: x + (Math.random() - 0.5) * w * 0.7, y: y + h * 0.45 - Math.random() * h * 0.3, vy: -0.07 - Math.random() * 0.13, col: cols[1 + (i % 3)], life: 550 + Math.random() * 400, s: 0.8 + Math.random() * 0.9 });
    if (ring) { this.ringFx(x, y + h * 0.42, w * 0.62, cols, 520, 0.28); setTimeout(() => this.ringFx(x, y + h * 0.42, w * 0.45, cols, 480, 0.28), 130); }
  }
  /** a curse seal that drops onto a target and breaks */
  rune(x, y, cols) {
    this.item(420, (c, t) => {
      const yy = y - 46 * (1 - Math.min(1, t * 2)), fade = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1, R = 25 * (t > 0.65 ? 1 + (t - 0.65) : 1);
      c.translate(x, yy); c.rotate(t * 1.6); c.globalAlpha = fade; c.shadowColor = cols[2]; c.shadowBlur = 18;
      for (const [w, col] of [[7, '#0a0706'], [3.5, cols[2]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 2 * 6.283 / 3; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.stroke(); }
      c.fillStyle = cols[3]; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill();
    });
    setTimeout(() => this.burst(x, y, cols, 14, 0.13, 360), 260);
  }
  heal(x, y, w) {
    const cols = [COL('glowG', 2), COL('glowG', 3), COL('glowG', 4)];
    for (let i = 0; i < 26; i++) this.add({ x: x + (Math.random() - 0.5) * w * 0.7, y: y + 20 + Math.random() * 40, vy: -0.06 - Math.random() * 0.07, col: cols[i % 3], life: 700 + Math.random() * 300, s: 0.8 + Math.random() });
    for (let i = 0; i < 6; i++) { const px = x + (Math.random() - 0.5) * w * 0.6, py = y + 30 + Math.random() * 30, d = Math.random() * 0.3; this.item(800, (c, t) => { if (t < d) return; const u = (t - d) / (1 - d); c.globalAlpha = 1 - u; c.translate(px, py - u * 60); c.fillStyle = '#0a1406'; c.fillRect(-4, -10, 8, 20); c.fillRect(-10, -4, 20, 8); c.fillStyle = cols[1]; c.fillRect(-2.5, -8, 5, 16); c.fillRect(-8, -2.5, 16, 5); }); }
  }
  claw(x, y, size = 34) { const cols = [COL('blood', 1), '#c8242c', '#ff8a70', '#fff0e0']; for (const off of [-16, 0, 16]) this.slash(x + off, y + off * 0.3, size, cols, -1.1); }
}
const sparks = {};
function spark(col) {
  if (sparks[col]) return sparks[col];
  const c = document.createElement('canvas'); c.width = c.height = 24;
  const x = c.getContext('2d'), g = x.createRadialGradient(12, 12, 0, 12, 12, 12);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 24, 24);
  return (sparks[col] = c);
}

// ---------- choosing an effect for a card ----------
const MAGIC = new Set(['eye', 'spiral', 'rune', 'star', 'wisp', 'moth', 'sun', 'mirror', 'lantern', 'candle', 'heart', 'door', 'book']);
const BLUNT = new Set(['fist', 'rock', 'bell', 'bone', 'hand', 'coin', 'dice', 'skull', 'chain', 'hourglass', 'jar', 'ring', 'scales', 'crown']);
const NATURE = new Set(['thorns', 'root', 'leaf', 'mushroom']);

/** Describe how a card should look when played: { hero: 'dash'|'hop'|'rise', hit: style, cols } */
export function cardStyle(c, charId) {
  const d = cardDef(c), base = R.card(c.id);
  if (d.anim) return d.anim;
  const motif = motifFor(base.art || c.id);
  const pal = CHAR_PAL[base.char] || CHAR_PAL[charId] || CHAR_PAL.any;
  const glow = RAMPS[pal.g] || RAMPS.glowY;
  let text = '';
  try { text = cardText(c).replace(/<[^>]+>/g, ''); } catch { /* ignore */ }
  if (d.type === 'attack') {
    let hit = 'slash';
    if (motif === 'flame') hit = 'fire';
    else if (motif === 'drop') hit = 'blood';
    else if (NATURE.has(motif)) hit = 'vines';
    else if (MAGIC.has(motif)) hit = 'bolt';
    else if (BLUNT.has(motif)) hit = 'smash';
    else if (motif === 'wind' || motif === 'wave') hit = 'gust';
    const all = d.target !== 'enemy';
    return { hero: hit === 'bolt' ? 'cast' : 'dash', hit, all, cols: hit === 'slash' ? [COL('iron', 2), COL('white', 1), COL('white', 4), COL('white', 4)] : glow };
  }
  if (d.type === 'power') return { hero: 'rise', self: 'aura', cols: glow };
  if (/Block/.test(text) && !/damage/.test(text)) return { hero: 'brace', self: 'shield', cols: RAMPS.glowB };
  if (/Heal/.test(text)) return { hero: 'hop', self: 'heal', cols: RAMPS.glowG };
  if (d.target === 'enemy') return { hero: 'cast', hit: 'rune', cols: glow };
  if (/ALL enemies/.test(text)) return { hero: 'cast', hit: 'rune', all: true, cols: glow };
  return { hero: 'hop', self: 'aura', cols: glow, ring: false };
}
