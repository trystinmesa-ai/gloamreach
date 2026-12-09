// Battle effects layer: a pixel canvas over the battlefield running short particle effects
// (slashes, bolts, vines, smashes, fire, shields, auras, runes, heals). Everything is drawn on the same
// art-pixel grid as the sprites, so effects stay crisp and pixelated.
import { RAMPS } from '../art/px.js';
import { motifFor, CHAR_PAL } from '../art/icons.js';
import { R, cardDef } from '../engine/registry.js';
import { cardText } from '../engine/text.js';

const COL = (ramp, i = 2) => (RAMPS[ramp] || RAMPS.white)[i];

export class FxLayer {
  constructor(field, scale) {
    this.field = field; this.S = scale;
    const r = field.getBoundingClientRect();
    this.cv = document.createElement('canvas');
    this.cv.width = Math.ceil(r.width / scale); this.cv.height = Math.ceil(r.height / scale);
    this.cv.className = 'fxlayer';
    this.cv.style.width = this.cv.width * scale + 'px'; this.cv.style.height = this.cv.height * scale + 'px';
    field.append(this.cv);
    this.c = this.cv.getContext('2d');
    this.parts = []; this.items = []; this.running = false;
  }
  /** centre of an element in art pixels; ay: 0 = top, 1 = bottom */
  at(el, ay = 0.5) {
    const fr = this.field.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left - fr.left + r.width / 2) / this.S, y: (r.top - fr.top + r.height * ay) / this.S, w: r.width / this.S, h: r.height / this.S };
  }
  run() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(50, now - last) / (window.__speed || 1); last = now;
      const c = this.c;
      c.clearRect(0, 0, this.cv.width, this.cv.height);
      for (const it of this.items) { it.t += dt; it.draw(c, Math.min(1, it.t / it.dur)); }
      this.items = this.items.filter((it) => it.t < it.dur);
      for (const p of this.parts) {
        p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const life = 1 - p.t / p.life;
        if (life <= 0) continue;
        c.globalAlpha = p.fade === false ? 1 : Math.min(1, life * 1.6);
        c.fillStyle = p.col;
        const s = p.s || 1;
        c.fillRect(Math.round(p.x), Math.round(p.y), s, s);
      }
      c.globalAlpha = 1;
      this.parts = this.parts.filter((p) => p.t < p.life);
      if (!this.field.isConnected || (!this.parts.length && !this.items.length)) { this.running = false; c.clearRect(0, 0, this.cv.width, this.cv.height); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  add(p) { this.parts.push({ t: 0, vx: 0, vy: 0, ...p }); this.run(); }
  item(dur, draw) { this.items.push({ t: 0, dur, draw }); this.run(); }

  // ---------- effects ----------
  burst(x, y, cols, n = 14, speed = 0.08, life = 380, g = 0.0002) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random());
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.02, g, col: cols[i % cols.length], life: life * (0.6 + Math.random() * 0.6), s: Math.random() < 0.3 ? 2 : 1 });
    }
  }
  /** crescent slash across a target, angle in radians */
  slash(x, y, size, cols, angle = -0.7) {
    this.item(220, (c, t) => {
      const sweep = Math.min(1, t * 1.8), fade = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
      c.globalAlpha = fade;
      for (let k = 0; k < 24 * sweep; k++) {
        const u = k / 24 - 0.5, px = x + Math.cos(angle) * u * size * 2, py = y + Math.sin(angle) * u * size * 2;
        const bow = Math.sin((u + 0.5) * Math.PI) * size * 0.35;
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        const thick = Math.max(1, Math.round(3 * Math.sin((u + 0.5) * Math.PI)));
        for (let j = 0; j < thick; j++) { c.fillStyle = j === 0 ? cols[2] : j === 1 ? cols[1] : cols[0]; c.fillRect(Math.round(px + nx * (bow - j)), Math.round(py + ny * (bow - j)), 1, 1); }
      }
      c.globalAlpha = 1;
    });
    setTimeout(() => this.burst(x, y, cols, 8, 0.06, 260), 90);
  }
  /** glowing projectile from a to b; resolves on impact */
  bolt(a, b, cols, size = 2) {
    const dur = 200;
    return new Promise((res) => {
      let done = false;
      this.item(dur, (c, t) => {
        const e = t * t * (3 - 2 * t);
        const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 10;
        c.fillStyle = cols[1]; c.fillRect(Math.round(x) - size, Math.round(y) - size, size * 2 + 1, size * 2 + 1);
        c.fillStyle = cols[2]; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        c.fillStyle = cols[3] || '#fff'; c.fillRect(Math.round(x), Math.round(y), 1, 1);
        if (Math.random() < 0.8) this.add({ x: x + (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 3, vx: -(b.x - a.x) / 4000, vy: 0, col: cols[Math.floor(Math.random() * 2)], life: 220 });
        if (t >= 1 && !done) { done = true; this.burst(b.x, b.y, cols, 16, 0.09, 360); res(); }
      });
      setTimeout(() => { if (!done) { done = true; res(); } }, dur * (window.__speed || 1) + 60);
    });
  }
  /** thorny vines erupting from the ground under a target */
  vines(x, yGround, height, cols) {
    for (let v = -1; v <= 1; v++) {
      const bx = x + v * 5, lean = v * 0.25;
      this.item(320, (c, t) => {
        const grow = Math.min(1, t * 2.2), fade = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1, hgt = height * (v === 0 ? 1 : 0.7) * grow;
        c.globalAlpha = fade;
        for (let k = 0; k < hgt; k++) {
          const px = Math.round(bx + Math.sin(k * 0.35 + v) * 1.5 + lean * k), py = Math.round(yGround - k);
          c.fillStyle = cols[1]; c.fillRect(px, py, 2, 1);
          if (k % 4 === 2) { c.fillStyle = cols[3]; c.fillRect(px + (k % 8 === 2 ? 2 : -1), py, 1, 1); }
        }
        c.globalAlpha = 1;
      });
    }
    setTimeout(() => this.burst(x, yGround - height * 0.6, cols, 10, 0.05, 300), 120);
  }
  /** heavy impact: expanding ring + debris that falls */
  smash(x, y, cols) {
    this.item(240, (c, t) => {
      const rad = 3 + t * 14; c.globalAlpha = 1 - t;
      c.fillStyle = cols[3];
      for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * rad), Math.round(y + Math.sin(a) * rad * 0.7), 1, 1); }
      c.globalAlpha = 1;
    });
    this.burst(x, y, cols, 18, 0.11, 420, 0.0006);
  }
  fire(x, y, w) {
    const cols = [COL('glowR', 1), COL('glowR', 2), COL('ember', 3), COL('glowY', 2), COL('glowY', 4)];
    for (let i = 0; i < 26; i++) this.add({ x: x + (Math.random() - 0.5) * w, y: y + Math.random() * 6, vx: (Math.random() - 0.5) * 0.02, vy: -0.03 - Math.random() * 0.06, col: cols[Math.floor(Math.random() * cols.length)], life: 300 + Math.random() * 300, s: Math.random() < 0.4 ? 2 : 1 });
  }
  /** hexagonal ward that flashes around the hero */
  shield(x, y, rad, cols) {
    this.item(380, (c, t) => {
      const grow = Math.min(1, t * 3), fade = t > 0.5 ? 1 - (t - 0.5) / 0.5 : 1;
      c.globalAlpha = fade;
      const rr = rad * (0.7 + 0.3 * grow);
      for (let s = 0; s < 6; s++) {
        const a0 = (s / 6) * Math.PI * 2 - Math.PI / 2, a1 = ((s + 1) / 6) * Math.PI * 2 - Math.PI / 2;
        for (let k = 0; k <= 10; k++) {
          const u = k / 10, px = x + (Math.cos(a0) * (1 - u) + Math.cos(a1) * u) * rr, py = y + (Math.sin(a0) * (1 - u) + Math.sin(a1) * u) * rr * 1.15;
          c.fillStyle = cols[3]; c.fillRect(Math.round(px), Math.round(py), 1, 1);
          c.fillStyle = cols[1]; c.fillRect(Math.round(px), Math.round(py) + 1, 1, 1);
        }
      }
      c.globalAlpha = 1;
    });
  }
  /** rising motes + ring for buffs and powers */
  aura(x, y, w, h, cols, ring = true) {
    for (let i = 0; i < 18; i++) this.add({ x: x + (Math.random() - 0.5) * w, y: y + h * 0.5 - Math.random() * h * 0.3, vy: -0.04 - Math.random() * 0.05, col: cols[1 + (i % 3)], life: 500 + Math.random() * 300 });
    if (ring) this.item(420, (c, t) => {
      c.globalAlpha = 1 - t; c.fillStyle = cols[2];
      const rx = w * 0.4 + t * w * 0.5, ry = 3 + t * 3;
      for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + h * 0.5 + Math.sin(a) * ry), 1, 1); }
      c.globalAlpha = 1;
    });
  }
  /** a curse rune that drops onto a target and shatters */
  rune(x, y, cols) {
    this.item(300, (c, t) => {
      const yy = y - 18 * (1 - Math.min(1, t * 1.6)), fade = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
      c.globalAlpha = fade;
      const px = Math.round(x), py = Math.round(yy);
      c.fillStyle = cols[2];
      for (let k = -4; k <= 4; k++) { c.fillRect(px + k, py - 4 + Math.abs(k), 1, 1); c.fillRect(px + k, py + 4 - Math.abs(k), 1, 1); }
      c.fillStyle = cols[3]; c.fillRect(px - 1, py - 1, 3, 3);
      c.globalAlpha = 1;
    });
    setTimeout(() => this.burst(x, y, cols, 10, 0.05, 300), 180);
  }
  heal(x, y, w) {
    const cols = [COL('glowG', 2), COL('glowG', 3), COL('glowG', 4)];
    for (let i = 0; i < 14; i++) {
      const px = x + (Math.random() - 0.5) * w, py = y + Math.random() * 10;
      this.add({ x: px, y: py, vy: -0.035, col: cols[i % 3], life: 600, s: 1 });
      if (i % 4 === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) this.add({ x: px + dx, y: py + dy, vy: -0.035, col: cols[2], life: 600 });
    }
  }
  claw(x, y) { const cols = [COL('blood', 1), COL('blood', 3), COL('white', 3), COL('white', 4)]; for (const off of [-4, 0, 4]) this.slash(x + off, y, 9, cols, -1.1); }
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
