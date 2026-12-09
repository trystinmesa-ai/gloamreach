// Battle effects layer: two canvases (one behind the fighters, one in front) running short inked, glowing
// effects. Units are CSS px. Everything advances through step(dt), so tests can scrub effects frame by frame.
// Glows are pre-rendered sprites, never canvas shadows, to stay quick on phones.
import { RAMPS } from '../art/px.js';
import { drawIcon } from '../art/ink.js';

const PI = Math.PI, TAU = PI * 2, INK = '#0a0706';
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const seg = (t, a, b) => clamp((t - a) / (b - a));
const out = (t) => 1 - (1 - t) ** 3, inn = (t) => t * t * t, io = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
/** 0→1→0: quick in, hold, fade out */
const env = (t, a = 0.15, b = 0.7) => (t < a ? t / a : t > b ? 1 - (t - b) / (1 - b) : 1);
const FIRE = ['#5c1a06', '#d9501a', '#ffa03a', '#ffe08a', '#fff6d8'];
const BLOOD = ['#2a0408', '#8a1420', '#d42c34', '#ff8a70', '#ffe0d0'];

export class FxLayer {
  constructor(field) {
    this.field = field;
    const r = field.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    this.W = r.width; this.fieldH = r.height; this.H = r.height + 120; // effects may spill a little below the field
    const mk = (cls) => {
      const cv = document.createElement('canvas');
      cv.width = this.W * d; cv.height = this.H * d; cv.className = cls;
      cv.style.width = this.W + 'px'; cv.style.height = this.H + 'px';
      field.append(cv);
      const c = cv.getContext('2d'); c.scale(d, d);
      return c;
    };
    this.b = mk('fxlayer fxback'); this.c = mk('fxlayer');
    this.parts = []; this.items = []; this.timers = []; this.running = false; this.backDirty = false;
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
      const dt = Math.min(80, now - last) / (window.__speed || 1); last = now;
      if (!this.field.isConnected) { this.running = false; return; }
      this.step(dt);
      if (!this.parts.length && !this.items.length && !this.timers.length) { this.running = false; return; }
      requestAnimationFrame(tick);
    };
    if (!this.manual) requestAnimationFrame(tick);
  }
  step(dt) {
    const due = [];
    this.timers = this.timers.filter((x) => { x.ms -= dt; if (x.ms <= 0) { due.push(x.fn); return false; } return true; });
    for (const fn of due) fn();
    const c = this.c, b = this.b;
    c.clearRect(0, 0, this.W, this.H);
    if (this.backDirty) { b.clearRect(0, 0, this.W, this.H); this.backDirty = false; }
    for (const it of this.items) {
      it.t += dt;
      if (it.t < 0) continue;
      const x = it.back ? b : c;
      if (it.back) this.backDirty = true;
      x.save(); it.draw(x, Math.min(1, it.t / it.dur)); x.restore();
    }
    this.items = this.items.filter((it) => it.t < it.dur);
    c.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const life = 1 - p.t / p.life;
      if (life <= 0 || p.t < 0) continue;
      c.globalAlpha = Math.min(1, life * 1.5);
      const s = (p.s || 1) * (0.5 + life * 0.5) * 5;
      c.drawImage(spark(p.col), p.x - s, p.y - s, s * 2, s * 2);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    this.parts = this.parts.filter((p) => p.t < p.life);
    if (this.parts.length > 320) this.parts.splice(0, this.parts.length - 320);
    if (!this.parts.length && !this.items.length) { c.clearRect(0, 0, this.W, this.H); b.clearRect(0, 0, this.W, this.H); }
  }
  add(p) { this.parts.push({ t: 0, vx: 0, vy: 0, ...p }); this.run(); }
  item(dur, draw, o = {}) { this.items.push({ t: -(o.delay || 0), dur, draw, back: !!o.back }); this.run(); }
  after(ms, fn) { this.timers.push({ ms, fn }); this.run(); }

  // ---------- small parts ----------
  burst(x, y, cols, n = 14, speed = 0.16, life = 420, g = 0.0004) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.04, g, col: cols[1 + (i % (cols.length - 1))], life: life * rnd(0.6, 1.2), s: rnd(0.6, 1.4) });
    }
  }
  ring(x, y, rad, cols, dur = 300, squash = 1, o = {}) {
    this.item(dur, (c, t) => {
      const R = 6 + rad * out(t);
      for (const [w, col] of [[9, INK], [5, cols[2]], [1.8, cols[4] || '#fff']]) { c.globalAlpha = (1 - t) * (col === INK ? 0.55 : 1); c.strokeStyle = col; c.lineWidth = w * (1 - t) + 0.4; c.beginPath(); c.ellipse(x, y, R, R * squash, 0, 0, TAU); c.stroke(); }
    }, o);
  }
  /** an inked crescent with a burning edge */
  slash(x, y, size, cols, angle = -0.7) {
    const len = size * 1.3;
    this.item(280, (c, t) => {
      const sweep = out(seg(t, 0, 0.45)), tail = inn(seg(t, 0.4, 1)), fade = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
      c.translate(x, y); c.rotate(angle); c.globalAlpha = fade;
      const a = -len + len * 1.4 * tail, b = -len + len * 2 * sweep;
      const shape = (th) => { c.beginPath(); c.moveTo(a, 0); c.quadraticCurveTo((a + b) / 2, -size * 0.5 - th, b, 0); c.quadraticCurveTo((a + b) / 2, -size * 0.5 + th, a, 0); c.fill(); };
      c.fillStyle = INK; shape(size * 0.32); c.fillStyle = cols[2]; shape(size * 0.2); c.fillStyle = cols[4] || '#fff'; shape(size * 0.09);
    });
    this.after(90, () => this.burst(x, y, cols, 12, 0.16, 320));
  }
  star(x, y, R, cols, dur = 230) { // inked impact star
    const rot = rnd(0, 1);
    this.item(dur, (c, t) => {
      c.translate(x, y); c.rotate(rot); c.globalAlpha = 1 - inn(t); const r0 = R * (0.55 + 0.45 * out(seg(t, 0, 0.5)));
      for (const [k, col] of [[1.28, INK], [1, cols[2]], [0.6, cols[3]], [0.3, '#fff']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = r0 * k * (i % 2 ? 0.45 : i % 4 ? 1 : 0.8); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
    });
  }
  smash(x, y, cols, size = 48) { this.ring(x, y, size * 1.5, cols, 300, 0.75); this.star(x, y, size, cols); this.burst(x, y, cols, 20, 0.24, 460, 0.001); }
  /** dust and cracked earth where something heavy lands */
  dust(x, y, w) {
    for (let i = 0; i < 9; i++) { const dx = rnd(-1, 1) * w * 0.5, r = rnd(6, 13), up = rnd(6, 24); this.item(rnd(380, 560), (c, t) => { c.globalAlpha = 0.5 * (1 - t); c.fillStyle = '#6a5c4c'; c.beginPath(); c.arc(x + dx * (0.4 + out(t)), y - up * out(t), r * (0.5 + t), 0, TAU); c.fill(); }); }
    this.item(460, (c, t) => { c.globalAlpha = env(t, 0.05, 0.5); c.strokeStyle = INK; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, L = w * 0.5 * out(seg(t, 0, 0.3)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + 0.2) * L * 0.5, y + Math.sin(a + 0.2) * L * 0.14); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.3); c.stroke(); } });
  }
  fire(x, y, w, n = 40) {
    for (let i = 0; i < n; i++) this.add({ x: x + rnd(-0.5, 0.5) * w * 0.8, y: y + rnd(0, 20), vx: rnd(-0.025, 0.025), vy: -rnd(0.07, 0.24), col: FIRE[1 + Math.floor(Math.random() * 3)], life: rnd(320, 700), s: rnd(1.2, 3.2) });
  }
  /** motes pulled from one place into another along curves */
  stream(a, b, cols, n = 14, dur = 420) {
    for (let i = 0; i < n; i++) {
      const bend = rnd(-70, 40), ox = rnd(-16, 16), oy = rnd(-22, 22), s = rnd(5, 10), col = cols[2 + (i % 2)];
      this.item(dur, (c, t) => {
        const e = t * t, x = lerp(a.x + ox, b.x, e), y = lerp(a.y + oy, b.y, e) + Math.sin(e * PI) * bend;
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9 * env(t, 0.1, 0.85);
        for (let k = 0; k < 3; k++) { const q = Math.max(0, e - k * 0.05), r = s * (1 - k * 0.25); c.drawImage(spark(col), lerp(a.x + ox, b.x, q) - r, lerp(a.y + oy, b.y, q) + Math.sin(q * PI) * bend - r, r * 2, r * 2); }
        void x; void y;
      }, { delay: i * 16 });
    }
  }
  glow(c, x, y, r, col, a = 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.drawImage(spark(col), x - r, y - r, r * 2, r * 2); c.restore(); }
  puff(x, y, r, col, dx, dy, dur, delay = 0) { this.item(dur, (c, t) => { c.globalAlpha = 0.5 * env(t, 0.2, 0.4); c.fillStyle = col; c.beginPath(); c.arc(x + dx * out(t), y + dy * out(t), r * (0.5 + t * 0.9), 0, TAU); c.fill(); }, { delay }); }

  // ---------- around a fighter ----------
  /** Block: warding plates circle the body, passing behind it and in front, then lock into place */
  plates(p, cols = RAMPS.glowB, big = 1) {
    const rad = Math.min(p.w, p.h) * 0.37 * big, n = 5, rx = rad * 0.95, ry = rad * 0.27, x = p.x, y = p.y + p.h * 0.06;
    this.ring(x, p.y + p.h * 0.36, rad * 1.1, cols, 480, 0.28, { back: true });
    const draw = (front) => (c, t) => {
      const e = out(t), fade = env(t, 0.12, 0.74), close = seg(t, 0.74, 1);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + e * 6.6, z = Math.sin(a);
        if ((z >= 0) !== front) continue;
        const s = rad * (0.25 + 0.06 * z), k = 1 - close * 0.55;
        c.save(); c.translate(x + Math.cos(a) * rx * k, y + z * ry * k); c.scale(0.45 + 0.55 * Math.abs(z), 1);
        c.globalAlpha = fade * (0.78 + 0.22 * z);
        const path = (q) => { c.beginPath(); c.moveTo(0, -s * q * 1.25); c.lineTo(s * q, -s * q * 0.85); c.lineTo(s * q * 0.95, s * q * 0.25); c.quadraticCurveTo(s * q * 0.6, s * q * 1.1, 0, s * q * 1.45); c.quadraticCurveTo(-s * q * 0.6, s * q * 1.1, -s * q * 0.95, s * q * 0.25); c.lineTo(-s * q, -s * q * 0.85); c.closePath(); };
        this.glow(c, 0, 0, s * 2.1, cols[1], 0.5);
        for (const [q, col] of [[1.18, INK], [1, cols[3]], [0.78, cols[1]], [0.4, cols[2]]]) { c.fillStyle = col; path(q); c.fill(); }
        c.restore();
      }
    };
    this.item(820, draw(false), { back: true }); this.item(820, draw(true));
    this.after(640, () => this.ring(x, y, rad * 0.9, cols, 240));
  }
  /** the card's own drawing circles the body as a ward (bones, thorns, mirrors, bells…) */
  orbit(p, icon, cols, n = 5) {
    const rad = Math.min(p.w, p.h) * 0.38, x = p.x, y = p.y + p.h * 0.06;
    this.ring(x, p.y + p.h * 0.36, rad * 1.1, cols, 520, 0.28, { back: true });
    const draw = (front) => (c, t) => {
      const e = out(t), fade = env(t, 0.12, 0.76), spread = out(seg(t, 0, 0.25)) * (1 - inn(seg(t, 0.8, 1)) * 0.6);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + e * 6.8, z = Math.sin(a);
        if ((z >= 0) !== front) continue;
        const px = x + Math.cos(a) * rad * spread, py = y + z * rad * 0.28 * spread, s = rad * (0.72 + 0.14 * z);
        c.globalAlpha = fade; this.glow(c, px, py, s * 0.8, cols[2], 0.75);
        c.globalAlpha = fade; drawIcon(c, icon, px, py, s, Math.sin(a * 2) * 0.25);
      }
    };
    this.item(940, draw(false), { back: true }); this.item(940, draw(true));
  }
  /** Powers: the card's emblem rises behind the hero in a wheel of light, then sinks into them */
  emblem(p, icon, cols) {
    const x = p.x, y = p.y - p.h * 0.12, R = Math.min(p.w, p.h) * 0.5;
    this.item(1050, (c, t) => {
      const a = env(t, 0.18, 0.68), s = R * (0.5 + 0.5 * out(seg(t, 0, 0.3)));
      c.globalAlpha = a; this.glow(c, x, y, s * 1.9, cols[1], 0.9);
      c.save(); c.translate(x, y); c.rotate(t * 0.9); c.globalAlpha = a * 0.38; c.fillStyle = cols[2];
      for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(q - 0.08) * s * 1.6, Math.sin(q - 0.08) * s * 1.6); c.lineTo(Math.cos(q + 0.08) * s * 1.6, Math.sin(q + 0.08) * s * 1.6); c.fill(); }
      c.restore(); c.globalAlpha = a;
      for (const [w, col] of [[6, INK], [2.5, cols[3]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(x, y, s * 0.98, 0, TAU); c.stroke(); }
    }, { back: true });
    this.item(1050, (c, t) => {
      const sink = inn(seg(t, 0.6, 1)), s = R * 1.15 * out(seg(t, 0, 0.3)) * (1 - sink * 0.8);
      c.globalAlpha = env(t, 0.12, 0.85); const yy = lerp(y - p.h * 0.3, p.y, sink);
      this.glow(c, x, yy, s * 0.8, cols[1], 0.8); drawIcon(c, icon, x, yy, s);
    });
    this.after(760, () => this.ring(x, p.y, R * 0.9, cols, 380));
    this.aura(p, cols, true);
  }
  aura(p, cols, ring = true) {
    for (let i = 0; i < 26; i++) this.add({ x: p.x + rnd(-0.35, 0.35) * p.w, y: p.y + p.h * rnd(0.15, 0.4), vy: -rnd(0.07, 0.2), col: cols[1 + (i % 3)], life: rnd(550, 950), s: rnd(0.8, 1.7) });
    if (ring) { this.ring(p.x, p.y + p.h * 0.36, p.w * 0.5, cols, 520, 0.28, { back: true }); this.after(130, () => this.ring(p.x, p.y + p.h * 0.36, p.w * 0.36, cols, 480, 0.28, { back: true })); }
  }
  heal(p) {
    const cols = RAMPS.glowG;
    for (let i = 0; i < 22; i++) this.add({ x: p.x + rnd(-0.35, 0.35) * p.w, y: p.y + rnd(20, 60), vy: -rnd(0.06, 0.13), col: cols[2 + (i % 3)], life: rnd(700, 1000), s: rnd(0.8, 1.8) });
    for (let i = 0; i < 6; i++) { const px = p.x + rnd(-0.3, 0.3) * p.w, py = p.y + rnd(20, 55); this.item(720, (c, t) => { c.globalAlpha = 1 - t; c.translate(px, py - t * 64); c.fillStyle = INK; c.fillRect(-5, -11, 10, 22); c.fillRect(-11, -5, 22, 10); c.fillStyle = cols[2]; c.fillRect(-3, -9, 6, 18); c.fillRect(-9, -3, 18, 6); }, { delay: i * 45 }); }
  }
  /** one card flicks from the hero down to the hand */
  flick(p, i = 0) {
    const tx = this.W / 2 + rnd(-60, 60), ty = this.H - 20, sp = rnd(3, 6), up = rnd(40, 80);
    this.item(430, (c, t) => {
      const e = io(t); c.translate(lerp(p.x, tx, e), lerp(p.y - 20, ty, e) - Math.sin(e * PI) * up); c.rotate(t * sp); c.globalAlpha = env(t, 0.1, 0.85); c.scale(1, Math.cos(t * 7) * 0.4 + 0.6);
      c.fillStyle = INK; c.fillRect(-13, -18, 26, 36); c.fillStyle = '#c8974a'; c.fillRect(-11, -16, 22, 32); c.fillStyle = '#3a1e14'; c.fillRect(-9, -14, 18, 28); c.fillStyle = '#ffc850'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 0); c.lineTo(0, 8); c.lineTo(-5, 0); c.fill();
    }, { delay: i * 60 });
  }
  /** embers fly into the energy lantern */
  charge(p) { this.stream({ x: p.x, y: p.y }, { x: 41, y: this.fieldH + 25 }, FIRE, 12, 420); this.after(430, () => this.ring(41, this.fieldH + 25, 46, FIRE, 320)); }
  /** blood paid: drops tear loose and fall */
  pay(p) { for (let i = 0; i < 5; i++) { const x = p.x + rnd(-0.2, 0.2) * p.w, y = p.y + rnd(-20, 20), vx = rnd(-30, 30); this.item(520, (c, t) => { c.globalAlpha = 1 - inn(t); drawIcon(c, 'drop', x + vx * t, y - 50 * t + 130 * t * t, 30, vx * 0.01); }, { delay: i * 35 }); } this.burst(p.x, p.y, BLOOD, 18, 0.15, 420, 0.0009); }
  toss(p, icon, cols) { this.item(640, (c, t) => { const y = p.y - p.h * 0.3 - Math.sin(t * PI) * 90; c.globalAlpha = env(t, 0.08, 0.85); this.glow(c, p.x, y, 46, cols[1], 0.8); drawIcon(c, icon, p.x, y, 62, 0, Math.cos(t * 16)); }); this.after(560, () => this.burst(p.x, p.y - p.h * 0.3, cols, 18)); }
  gale(p, cols) { for (let k = 0; k < 4; k++) this.item(520, (c, t) => { const a0 = t * 7 + k * 1.6, rx = p.w * (0.3 + k * 0.05), y = p.y + p.h * (0.32 - k * 0.16) - t * 24; c.globalAlpha = env(t, 0.2, 0.6); c.lineCap = 'round'; for (const [w, col] of [[8, INK], [4, cols[3]], [1.5, '#fff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(p.x, y, rx, rx * 0.26, 0, a0, a0 + 2.3); c.stroke(); } }, { delay: k * 45 }); }
  /** a great bell swings above the fighter and tolls */
  bell(p, cols, icon = 'bell') {
    const x = p.x, y = p.y - p.h * 0.5;
    this.item(800, (c, t) => { c.globalAlpha = env(t, 0.12, 0.75); this.glow(c, x, y, 80, cols[1], 0.8); c.translate(x, y - 46); c.rotate(Math.sin(t * 12) * 0.5 * (1 - t)); drawIcon(c, icon, 0, 46, 104); });
    for (let k = 0; k < 3; k++) this.after(130 + k * 110, () => this.ring(x, y, 190, cols, 520));
  }
  roll(p, n = 3) { for (let i = 0; i < n; i++) { const tx = this.W - 50 - i * 44, v = 1 + Math.floor(Math.random() * 6), sp = rnd(5, 9); this.item(560, (c, t) => { const e = io(t), x = lerp(p.x, tx, e), y = lerp(p.y, 34, e) - Math.abs(Math.sin(t * PI * 2)) * 40 * (1 - t); c.globalAlpha = env(t, 0.1, 0.9); die(c, x, y, 34, t * sp, t < 0.6 ? 1 + (Math.floor(t * 30) % 6) : v); }, { delay: i * 60 }); } }
  rage(p) { this.fire(p.x, p.y + p.h * 0.3, p.w * 0.7, 46); this.ring(p.x, p.y + p.h * 0.36, p.w * 0.5, FIRE, 460, 0.28, { back: true }); }
  vortex(p, cols) { this.item(620, (c, t) => { c.translate(p.x, p.y); c.rotate(-t * 8); c.globalAlpha = env(t, 0.2, 0.7); c.lineCap = 'round'; for (let k = 0; k < 4; k++) { c.rotate(PI / 2); for (const [w, col] of [[8, INK], [4, cols[2]], [1.4, cols[4]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let j = 0; j <= 14; j++) { const q = j / 14, r = p.w * 0.36 * q * (1.15 - 0.5 * t); c.lineTo(Math.cos(q * 3.4) * r, Math.sin(q * 3.4) * r); } c.stroke(); } } }); this.after(420, () => this.burst(p.x, p.y, cols, 20, 0.2)); }
  /** something claws its way out of the ground */
  rise(p, cols = RAMPS.glowB) {
    const gy = p.y + p.h * 0.42;
    this.ring(p.x, gy, 44, cols, 460, 0.3, { back: true });
    this.item(620, (c, t) => { const a = env(t, 0.15, 0.6), g = c.createLinearGradient(0, gy - 110, 0, gy); g.addColorStop(0, cols[2] + '00'); g.addColorStop(1, cols[2] + 'b0'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(p.x - 22, gy - 110, 44, 110); }, { back: true });
    this.item(420, (c, t) => { c.beginPath(); c.rect(p.x - 50, gy - 120, 100, 120); c.clip(); c.globalAlpha = env(t, 0.05, 0.6); drawIcon(c, 'hand', p.x, gy + 34 - out(t) * 50, 62, Math.sin(t * 14) * 0.12); });
    this.dust(p.x, gy, 60); this.burst(p.x, gy - 10, cols, 14, 0.12, 460);
  }
  shatter(p, cols = RAMPS.glowB) { for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), v = rnd(40, 110), s = rnd(6, 14), rot = rnd(-6, 6); this.item(480, (c, t) => { const e = out(t); c.globalAlpha = 1 - inn(t); c.translate(p.x + Math.cos(a) * v * e, p.y + Math.sin(a) * v * e + 60 * t * t); c.rotate(rot * t + a); for (const [k, col] of [[1.35, INK], [1, cols[3]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(-s * k, 0); c.lineTo(s * 0.4 * k, -s * 0.6 * k); c.lineTo(s * k, s * 0.5 * k); c.fill(); } }); } this.ring(p.x, p.y, 70, cols, 280); }

  // ---------- curses laid on a target ----------
  gaze(t, cols) { // a witch-eye opens over the target and stares it down
    const y = t.y - t.h * 0.42, R = Math.min(60, t.w * 0.3);
    this.item(680, (c, u) => {
      const open = Math.min(out(seg(u, 0, 0.25)), 1 - seg(u, 0.78, 1)); c.globalAlpha = env(u, 0.1, 0.8);
      const g = c.createLinearGradient(0, y, 0, t.y + t.h * 0.4); g.addColorStop(0, cols[2] + 'b0'); g.addColorStop(1, cols[2] + '00'); c.fillStyle = g;
      c.beginPath(); c.moveTo(t.x - R * 0.2, y); c.lineTo(t.x + R * 0.2, y); c.lineTo(t.x + t.w * 0.3 * open, t.y + t.h * 0.4); c.lineTo(t.x - t.w * 0.3 * open, t.y + t.h * 0.4); c.fill();
      c.translate(t.x, y); this.glow(c, 0, 0, R * 1.9, cols[1], 0.9);
      const lid = (k) => { c.beginPath(); c.moveTo(-R * k, 0); c.quadraticCurveTo(0, -R * 0.95 * open * k, R * k, 0); c.quadraticCurveTo(0, R * 0.95 * open * k, -R * k, 0); };
      c.fillStyle = INK; lid(1.22); c.fill(); lid(1); c.fillStyle = cols[3]; c.fill(); c.clip(); c.fillStyle = cols[1]; c.beginPath(); c.arc(0, 0, R * 0.38, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, R * 0.1, R * 0.34, 0, 0, TAU); c.fill();
    });
    this.after(260, () => this.burst(t.x, t.y, cols, 16, 0.12, 460, -0.0002));
    return 230;
  }
  mark(t, cols) { // hunter's brackets close in
    this.item(560, (c, u) => { const e = out(seg(u, 0, 0.45)), R = lerp(t.w * 0.6, t.w * 0.28, e); c.translate(t.x, t.y); c.rotate((1 - e) * 1.4); c.globalAlpha = env(u, 0.15, 0.7); for (const [w, col] of [[9, INK], [4.5, cols[2]], [1.6, cols[4]]]) { c.lineWidth = w; c.strokeStyle = col; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, R, i * PI / 2 + 0.3, i * PI / 2 + 1.27); c.stroke(); c.beginPath(); c.moveTo(Math.cos(i * PI / 2) * R * 1.2, Math.sin(i * PI / 2) * R * 1.2); c.lineTo(Math.cos(i * PI / 2) * R * 0.7, Math.sin(i * PI / 2) * R * 0.7); c.stroke(); } } });
    this.after(240, () => this.burst(t.x, t.y, cols, 14));
    return 220;
  }
  fog(a, t, cols) { for (let i = 0; i < 16; i++) this.puff(lerp(a.x, t.x, 0.15) + rnd(-10, 10), a.y - 20 + rnd(-16, 16), rnd(12, 26), i % 2 ? cols[3] : cols[2], (t.x - a.x) * rnd(0.7, 1), (t.y - a.y) + rnd(-40, 40), rnd(480, 700), i * 18); this.after(260, () => this.burst(t.x, t.y, cols, 18, 0.1, 520)); return 280; }
  bloom(t, icon, cols) { for (let i = 0; i < 7; i++) { const x = t.x + (i - 3) * t.w * 0.09, y = t.y + t.h * 0.38 - Math.abs(i % 2) * 8; this.item(620, (c, u) => { const s = 44 * out(seg(u, 0, 0.35)); c.globalAlpha = env(u, 0.05, 0.75); this.glow(c, x, y - s * 0.4, s * 0.8, cols[1], 0.6); drawIcon(c, icon, x, y - s * 0.45, s, (i - 3) * 0.12); }, { delay: i * 40 }); } this.after(300, () => this.burst(t.x, t.y, cols, 22, 0.14, 520, -0.0003)); return 240; }
  rune(t, cols) {
    const x = t.x, y = t.y - t.h * 0.1;
    this.item(460, (c, u) => { const yy = y - 46 * (1 - out(seg(u, 0, 0.5))), fade = u > 0.65 ? 1 - (u - 0.65) / 0.35 : 1, R = 30 * (1 + Math.max(0, u - 0.65)); c.translate(x, yy); c.rotate(u * 1.6); c.globalAlpha = fade; this.glow(c, 0, 0, R * 2, cols[1], 0.7); for (const [w, col] of [[7, INK], [3.5, cols[2]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 2 * TAU / 3; c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } c.stroke(); } });
    this.after(260, () => this.burst(x, y, cols, 14, 0.13, 360));
    return 180;
  }

  // ---------- attacks: from a → target t, k = which hit of the card. Each returns ms until it lands ----------
  swing(a, t, icon, cols, k = 0) {
    const size = clamp(t.h * 0.6, 84, 150), R = size * 0.42, dir = k % 2 ? -1 : 1, px = t.x - size * 0.28, py = t.y + size * 0.1;
    this.item(330, (c, u) => {
      const ang = lerp(-2.3, 0.75, io(seg(u, 0.05, 0.5))); c.translate(px, py); c.scale(1, dir);
      for (let g = 3; g >= 0; g--) { c.globalAlpha = (g ? 0.22 : 1) * env(u, 0.05, 0.6); const q = ang - g * 0.24 * (u < 0.55 ? 1 : 0); c.save(); c.rotate(q); drawIcon(c, icon, R, 0, size, PI / 4, 1, dir); c.restore(); }
    });
    this.after(120, () => { this.slash(t.x, t.y, size * 0.5, cols, dir > 0 ? 0.9 : -0.9); });
    return 135;
  }
  cleave(t, icon, cols) { // one enormous arc through the whole enemy line
    const x0 = this.W * 0.36, x1 = this.W * 1.02, y = t.y;
    this.item(380, (c, u) => { const e = io(seg(u, 0.05, 0.6)), x = lerp(x0, x1, e); c.globalAlpha = env(u, 0.08, 0.65); for (let g = 3; g >= 0; g--) { c.globalAlpha = (g ? 0.2 : 1) * env(u, 0.08, 0.65); drawIcon(c, icon, x - g * 22, y - Math.sin(e * PI) * 46 + g * 4, 140, -0.9 + e * 2.4 - g * 0.12); } });
    this.after(70, () => this.slash((x0 + x1) / 2, y + 6, this.W * 0.27, cols, 0.04));
    return 170;
  }
  stab(a, t, icon, cols, k = 0) {
    const y = t.y + (k % 3 - 1) * 14, ang = (k % 3 - 1) * 0.16;
    this.item(250, (c, u) => { const e = u < 0.4 ? inn(u / 0.4) : 1, x = lerp(t.x - 170, t.x + 4, e) - 22 * seg(u, 0.6, 1); c.globalAlpha = env(u, 0.1, 0.65); c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha *= 0.8; c.fillStyle = cols[3]; c.beginPath(); c.moveTo(-130 * (1 - seg(u, 0.4, 0.9)), 0); c.lineTo(0, -5); c.lineTo(16, 0); c.lineTo(0, 5); c.fill(); c.restore(); drawIcon(c, icon, x, y, 88, ang + PI / 4); });
    this.after(100, () => { this.star(t.x + 14, y, 26, cols); this.burst(t.x + 14, y, cols, 14, 0.2, 300); });
    return 105;
  }
  toss2(a, t, icon, cols, k = 0) { // thrown, spinning
    const d = k ? 150 : 220, sy = a.y - 20, arc = rnd(24, 50), sp = rnd(9, 13);
    this.item(d, (c, u) => { for (let g = 2; g >= 0; g--) { const q = Math.max(0, u - g * 0.07); c.globalAlpha = g ? 0.25 : 1; const x = lerp(a.x + a.w * 0.2, t.x, q), y = lerp(sy, t.y, q) - Math.sin(q * PI) * arc; if (!g) this.glow(c, x, y, 34, cols[1], 0.7); drawIcon(c, icon, x, y, 56, q * sp); } });
    this.after(d, () => { this.star(t.x, t.y, 30, cols); this.burst(t.x, t.y, cols, 16, 0.2, 360, 0.0007); });
    return d;
  }
  dice(a, t, cols, k = 0) {
    const d = k ? 150 : 230, v = 1 + Math.floor(Math.random() * 6), arc = rnd(40, 80), sp = rnd(8, 12), bx = rnd(-50, 50);
    this.item(d + 260, (c, u) => { const ms = u * (d + 260); if (ms < d) { const q = ms / d; const x = lerp(a.x + a.w * 0.2, t.x, q), y = lerp(a.y - 20, t.y, q) - Math.sin(q * PI) * arc; this.glow(c, x, y, 40, cols[1], 0.7); die(c, x, y, 40, q * sp, 1 + (Math.floor(q * 12) % 6)); } else { const q = (ms - d) / 260; c.globalAlpha = 1 - inn(q); die(c, t.x + bx * q, t.y - Math.sin(q * 2.4) * 50 + 40 * q, 36, sp + q * 4, v); } });
    this.after(d, () => this.smash(t.x, t.y, cols, 34));
    return d;
  }
  drop(a, t, icon, cols) {
    const size = clamp(t.h * 0.75, 110, 180);
    this.item(620, (c, u) => { const f = inn(seg(u, 0, 0.38)), sq = u > 0.38 && u < 0.55 ? 0.14 * (1 - (u - 0.38) / 0.17) : 0; c.globalAlpha = env(u, 0.05, 0.72); const y = lerp(-size, t.y - size * 0.04, f); this.glow(c, t.x, y, size * 0.8, cols[1], 0.6); drawIcon(c, icon, t.x, y + size * sq * 0.5, size, 0, 1 + sq, 1 - sq); });
    this.after(235, () => { this.smash(t.x, t.y + t.h * 0.1, cols, 60); this.dust(t.x, t.y + t.h * 0.42, 120); });
    return 240;
  }
  punch(a, t, icon, cols, k = 0) {
    const y = t.y + ((k * 37) % 50) - 25, x = t.x + ((k * 53) % 34) - 17;
    this.item(230, (c, u) => { const e = inn(seg(u, 0, 0.45)); c.globalAlpha = env(u, 0.08, 0.6); const px = lerp(x - 150, x - 8, e); c.lineCap = 'round'; c.strokeStyle = cols[3]; c.lineWidth = 3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(px - 40 - 60 * e, y + i * 13); c.lineTo(px - 34, y + i * 13); c.stroke(); } this.glow(c, px, y, 56, cols[1], 0.9); drawIcon(c, icon, px, y, 92, icon === 'fist' ? PI / 2 : 0.1); });
    this.after(100, () => this.smash(x, y, cols, 42));
    return 105;
  }
  firefist(a, t, icon, cols, k = 0) { this.punch(a, t, 'fist', FIRE, k); this.after(105, () => this.fire(t.x, t.y + t.h * 0.2, t.w * 0.7, 34)); return 110; }
  pillar(a, t) { this.item(460, (c, u) => { const w = t.w * 0.28 * env(u, 0.2, 0.6), y = t.y + t.h * 0.42; c.globalAlpha = env(u, 0.1, 0.6); for (const [k, col] of [[1.25, INK], [1, FIRE[1]], [0.68, FIRE[2]], [0.36, FIRE[3]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(t.x - w * k, y); for (let j = 0; j <= 8; j++) c.lineTo(t.x - w * k * (0.75 + 0.25 * Math.sin(j * 2 + u * 22)) * (1 - j / 11), y - t.h * 1.1 * (j / 8) * out(seg(u, 0, 0.3))); for (let j = 8; j >= 0; j--) c.lineTo(t.x + w * k * (0.75 + 0.25 * Math.sin(j * 2.3 + u * 19)) * (1 - j / 11), y - t.h * 1.1 * (j / 8) * out(seg(u, 0, 0.3))); c.fill(); } }); this.fire(t.x, t.y + t.h * 0.3, t.w * 0.7, 30); return 130; }
  lash(a, t, icon, cols, k = 0) { // a thorned whip, or a chain
    const sx = a.x + (t.x > a.x ? 1 : -1) * a.w * 0.2, sy = a.y - 10, dir = k % 2 ? -1 : 1, chain = icon === 'chain';
    this.item(340, (c, u) => {
      const ext = out(seg(u, 0, 0.42)), back = inn(seg(u, 0.55, 1)), L = ext * (1 - back); c.globalAlpha = env(u, 0.05, 0.75); c.lineCap = 'round'; c.lineJoin = 'round';
      const at = (q) => [lerp(sx, t.x, q * L), lerp(sy, t.y, q * L) - dir * Math.sin(q * PI) * 80 * (1 - ext * 0.75) - Math.sin(q * 9 - u * 14) * 9 * (1 - q)];
      for (const [w, col] of [[11, INK], [6, cols[1]], [2, cols[3]]]) { if (chain && w < 11) c.setLineDash([9, 6]); c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= 18; i++) c.lineTo(...at(i / 18)); c.stroke(); }
      c.setLineDash([]); if (!chain) { c.strokeStyle = cols[3]; c.lineWidth = 2.5; for (let i = 3; i < 18; i += 2) { const [x, y] = at(i / 18); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + (i % 4 < 2 ? -10 : 10)); c.stroke(); } }
    });
    this.after(140, () => { this.slash(t.x, t.y, Math.max(30, t.w * 0.26), cols, dir * 0.5); this.star(t.x, t.y, 24, cols); });
    return 150;
  }
  grasp(a, t, icon, cols, k = 0) {
    const gy = t.y + t.h * 0.42, x = t.x + (k ? rnd(-24, 24) : 0), size = clamp(t.h * 0.8, 100, 170);
    this.item(560, (c, u) => { c.beginPath(); c.rect(x - size, gy - size * 1.5, size * 2, size * 1.5); c.clip(); const up = out(seg(u, 0, 0.35)) - inn(seg(u, 0.65, 1)); this.glow(c, x, gy - size * 0.3, size * 0.8, cols[1], 0.5 * up); drawIcon(c, icon, x, gy + size * 0.5 - up * size * 0.95, size, Math.sin(u * 16) * 0.06, u > 0.35 ? 0.88 : 1); });
    this.dust(x, gy, 90); this.after(170, () => { this.star(t.x, t.y, 40, cols); this.burst(t.x, t.y, cols, 16); });
    return k ? 100 : 180;
  }
  vines(a, t, icon, cols) {
    const x = t.x, yG = t.y + t.h * 0.44, height = t.h * 0.8; cols = ['#0c1a10', '#2c5a2c', '#6d9c55', '#c4ff8a', '#f2ffd0'];
    for (let v = -2; v <= 2; v++) {
      const bx = x + v * 15, lean = v * 0.22, hh = height * (1 - Math.abs(v) * 0.16);
      this.item(480, (c, u) => {
        const top = hh * out(seg(u, 0, 0.4)); c.globalAlpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1; c.lineCap = 'round';
        const px = (q) => bx + Math.sin(q * 0.07 + v) * 7 + lean * q;
        for (const [w, col] of [[10, INK], [6, cols[1]], [2, cols[2]]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let q = 0; q <= top; q += 6) c.lineTo(px(q), yG - q); c.stroke(); }
        c.strokeStyle = cols[3]; c.lineWidth = 2.5; for (let q = 12; q < top; q += 16) { const d = q % 32 < 16 ? 1 : -1; c.beginPath(); c.moveTo(px(q), yG - q); c.lineTo(px(q) + d * 11, yG - q - 8); c.stroke(); }
      });
    }
    this.dust(x, yG, 80); this.after(140, () => this.burst(x, t.y, cols, 14, 0.14, 360));
    return 150;
  }
  swarm(a, t, icon, cols, k = 0, n = 6) {
    for (let i = 0; i < n; i++) { const bend = rnd(-110, 60), ex = t.x + rnd(-18, 18), ey = t.y + rnd(-26, 26), s = rnd(34, 50); this.item(300, (c, u) => { const e = u * u * 0.6 + u * 0.4, x = lerp(a.x + 10, ex, e), y = lerp(a.y, ey, e) + Math.sin(e * PI) * bend + Math.sin(u * 30) * 4; c.globalAlpha = env(u, 0.15, 0.95); this.glow(c, x, y, s * 0.8, cols[1], 0.9); drawIcon(c, icon, x, y, s, Math.sin(u * 20) * 0.2); }, { delay: i * 32 }); this.after(300 + i * 32, () => this.burst(ex, ey, cols, 7, 0.15, 300)); }
    this.after(310, () => this.star(t.x, t.y, 34, cols));
    return 300;
  }
  bolt(a, t, icon, cols, k = 0, size = 10) {
    const d = k ? 130 : 220, sx = a.x + (t.x > a.x ? 1 : -1) * a.w * 0.2, sy = a.y - a.h * 0.06;
    this.item(d, (c, u) => { const e = io(u), x = lerp(sx, t.x, e), y = lerp(sy, t.y, e) - Math.sin(e * PI) * 26; this.glow(c, x, y, size * 4.4, cols[2], 1); if (icon) drawIcon(c, icon, x, y, size * 5, u * 5); else { c.fillStyle = INK; c.beginPath(); c.arc(x, y, size * 1.2, 0, TAU); c.fill(); c.fillStyle = cols[2]; c.beginPath(); c.arc(x, y, size, 0, TAU); c.fill(); c.fillStyle = cols[4] || '#fff'; c.beginPath(); c.arc(x, y, size * 0.5, 0, TAU); c.fill(); } for (let q = 0; q < 2; q++) this.add({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: -(t.x - sx) / 4000, col: cols[1 + q], life: 300, s: 1.1 }); });
    this.after(d, () => { this.burst(t.x, t.y, cols, 22, 0.22, 420); this.ring(t.x, t.y, 54, cols, 280); this.star(t.x, t.y, 28, cols); });
    return d;
  }
  fireball(a, t, icon, cols, k = 0) { const d = this.bolt(a, t, null, FIRE, k, 13); this.after(d, () => this.fire(t.x, t.y + t.h * 0.2, t.w * 0.6, 30)); return d; }
  beam(a, t, icon, cols) {
    const w = clamp(t.w * 0.24, 26, 64);
    this.item(440, (c, u) => { const k = env(u, 0.18, 0.5), y = t.y + t.h * 0.42; c.globalAlpha = k; for (const [q, col, al] of [[1.7, cols[1], 0.35], [1, cols[2], 0.75], [0.5, '#fff', 0.9]]) { c.globalAlpha = k * al; c.fillStyle = col; c.beginPath(); c.moveTo(t.x - w * q * 0.55, 0); c.lineTo(t.x + w * q * 0.55, 0); c.lineTo(t.x + w * q * k, y); c.ellipse(t.x, y, w * q * k, w * q * 0.28, 0, 0, PI); c.lineTo(t.x - w * q * k, y); c.fill(); } });
    if (icon) this.item(560, (c, u) => { c.globalAlpha = env(u, 0.15, 0.65); const y = Math.max(60, t.y - t.h * 0.85); this.glow(c, t.x, y, 80, cols[1], 0.9); drawIcon(c, icon, t.x, y, 96 * out(seg(u, 0, 0.3)), 0); });
    this.after(130, () => { this.ring(t.x, t.y + t.h * 0.4, t.w * 0.5, cols, 380, 0.3); this.burst(t.x, t.y, cols, 24, 0.2, 460, -0.0003); });
    return 140;
  }
  eclipse(a, t, icon, cols, k = 0) { // the dark sun opens over the battlefield
    if (k) { this.smash(t.x, t.y, cols, 44); return 40; }
    const x = this.W * 0.68, y = Math.max(90, t.y - t.h * 0.95), R = 52;
    this.item(620, (c, u) => { c.globalAlpha = 0.55 * env(u, 0.2, 0.6); c.fillStyle = '#05030c'; c.fillRect(0, 0, this.W, this.H); }, { back: true });
    this.item(680, (c, u) => { const s = R * out(seg(u, 0, 0.3)); c.globalAlpha = env(u, 0.1, 0.7); this.glow(c, x, y, s * 3, cols[1], 1); c.save(); c.translate(x, y); c.rotate(u * 2); c.fillStyle = cols[3]; for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU; c.beginPath(); c.moveTo(Math.cos(q - 0.12) * s, Math.sin(q - 0.12) * s); c.lineTo(Math.cos(q) * s * (i % 2 ? 1.5 : 1.9), Math.sin(q) * s * (i % 2 ? 1.5 : 1.9)); c.lineTo(Math.cos(q + 0.12) * s, Math.sin(q + 0.12) * s); c.fill(); } c.restore(); c.fillStyle = cols[3]; c.beginPath(); c.arc(x, y, s * 1.06, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); });
    this.after(230, () => { this.stream({ x, y }, t, cols, 14, 200); });
    this.after(330, () => this.smash(t.x, t.y, cols, 44));
    return 340;
  }
  thunder(a, t, icon, cols) {
    const pts = []; for (let i = 0; i <= 9; i++) pts.push([t.x + (i === 9 ? 0 : rnd(-26, 26)), lerp(0, t.y + t.h * 0.1, i / 9)]);
    this.item(300, (c, u) => { c.globalAlpha = u < 0.2 || (u > 0.3 && u < 0.6) ? 1 : 1 - u; c.lineJoin = 'miter'; for (const [w, col] of [[14, INK], [8, cols[2]], [3, '#fff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (const p of pts) c.lineTo(...p); c.stroke(); } });
    this.item(160, (c, u) => { c.globalAlpha = 0.25 * (1 - u); c.fillStyle = cols[3]; c.fillRect(0, 0, this.W, this.H); });
    this.smash(t.x, t.y, cols, 40);
    return 70;
  }
  toll(a, t, icon, cols, k = 0) { if (!k) this.bell(a, cols); this.after(k ? 0 : 230, () => { this.ring(t.x, t.y, 80, cols, 340); this.smash(t.x, t.y, cols, 44); }); return k ? 40 : 240; }
  gust(a, t, icon, cols, k = 0) { for (let q = 0; q < 3; q++) { const oy = (q - 1) * 30, d = q * 35; this.item(300, (c, u) => { const x = lerp(a.x + 20, t.x + 20, io(u)), y = lerp(a.y, t.y, u) + oy, s = 30; c.globalAlpha = env(u, 0.15, 0.75); c.lineCap = 'round'; for (const [w, col] of [[10, INK], [5.5, cols[3]], [2, '#fff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(x - s, y, s, -1.1, 1.1); c.stroke(); } }, { delay: d }); } this.after(190, () => { this.slash(t.x, t.y, Math.max(34, t.w * 0.3), cols, k % 2 ? 0.2 : -0.2); }); return 190; }
  wave(a, t, icon, cols) { for (let q = 0; q < 3; q++) this.item(460, (c, u) => { const R = 30 + (this.W * 0.95) * out(u); c.globalAlpha = (1 - u); c.lineCap = 'round'; for (const [w, col] of [[13, INK], [7, cols[2]], [2.4, cols[4]]]) { c.lineWidth = w * (1 - u * 0.5); c.strokeStyle = col; c.beginPath(); c.arc(a.x, a.y, R, -0.62, 0.62); c.stroke(); } }, { delay: q * 80 }); this.after(170, () => this.burst(t.x, t.y, cols, 14)); return 180; }
  blood(a, t, icon, cols, k = 0) { this.slash(t.x, t.y, Math.max(40, t.w * 0.36), BLOOD, k % 2 ? 0.6 : -0.6); this.after(60, () => { for (let i = 0; i < 4; i++) { const vx = rnd(-60, 60), vy = rnd(60, 120); this.item(460, (c, u) => { c.globalAlpha = 1 - inn(u); drawIcon(c, 'drop', t.x + vx * u, t.y - vy * u + 160 * u * u, 26, vx * 0.01); }); } }); return 80; }
  drain(a, t, icon, cols, k = 0) { const d = this.lash(a, t, icon, BLOOD, k); this.after(d + 60, () => this.stream(t, a, BLOOD, 12)); return d; }
  reap(a, t, icon, cols, k = 0) { const d = this.swing(a, t, icon, cols, k); if (!k) this.after(d + 40, () => this.stream(t, a, cols, 16, 480)); return d; }
  shards(a, t, icon, cols, k = 0) { for (let i = 0; i < 5; i++) { const oy = (i - 2) * 16; this.item(170, (c, u) => { const x = lerp(a.x + 20, t.x + rnd(-2, 2), u), y = lerp(a.y - 20 + oy * 2, t.y + oy, u); this.glow(c, x, y, 26, cols[1], 0.8); drawIcon(c, 'shard', x, y, 44, 0.8 + oy * 0.01); }, { delay: i * 22 }); } this.after(190, () => { this.shatter(t, cols); this.star(t.x, t.y, 34, cols); }); return 190; }
  /** rows of teeth snap shut */
  bite(a, t, icon, cols) {
    const R = Math.max(40, Math.min(64, t.w * 0.3));
    this.item(340, (c, u) => { const gap = u < 0.4 ? lerp(R * 1.1, 0, inn(u / 0.4)) : 0; c.globalAlpha = env(u, 0.12, 0.6); c.translate(t.x, t.y); for (const s of [-1, 1]) { for (const [k, col] of [[5, INK], [0, '#f2ead2']]) { c.fillStyle = col; for (let i = -2; i <= 2; i++) { const x = i * R * 0.36, w = R * 0.19 + k, base = s * (gap + R * 0.55 - Math.abs(i) * 5), tip = s * (gap - R * 0.12); c.beginPath(); c.moveTo(x - w, base + s * k); c.lineTo(x + w, base + s * k); c.lineTo(x, tip - s * k); c.fill(); } } } });
    this.after(130, () => { this.burst(t.x, t.y, BLOOD, 18, 0.18, 360, 0.0008); this.star(t.x, t.y, 28, BLOOD); });
    return 135;
  }
  claw(a, t) { for (const off of [-16, 0, 16]) this.slash(t.x + off, t.y + off * 0.3, Math.max(32, t.w * 0.26), ['#2a0408', '#8a1420', '#c8242c', '#ff8a70', '#fff0e0'], -1.1); return 70; }
  sonic(a, t, icon, cols) { for (let q = 0; q < 3; q++) this.after(q * 70, () => this.ring(lerp(a.x, t.x, 0.3 + q * 0.35), lerp(a.y, t.y, 0.3 + q * 0.35), 60, cols, 320)); this.after(190, () => this.star(t.x, t.y, 34, cols)); return 190; }
}
function die(c, x, y, s, rot, v) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const r = s / 2; c.fillStyle = INK; c.fillRect(-r - 2, -r - 2, s + 4, s + 4); c.fillStyle = '#e8dcc0'; c.fillRect(-r, -r, s, s); c.fillStyle = '#b8a67c'; c.fillRect(-r, r - s * 0.14, s, s * 0.14);
  c.fillStyle = '#3a0f1c'; const q = s * 0.26, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [[0, 0]];
  for (const [a, b] of P) { c.beginPath(); c.arc(a * q, b * q, s * 0.1, 0, TAU); c.fill(); }
  c.restore();
}
const sparks = {};
function spark(col) {
  if (sparks[col]) return sparks[col];
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(0.5, col + '50'); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.fillRect(0, 0, 48, 48);
  return (sparks[col] = c);
}
