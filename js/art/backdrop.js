// The painted backdrop behind every screen, brought to life: lamps flicker, mist crawls, leaves and embers drift,
// crows cross the moon and eyes open in the dark.
import { sceneUrl } from './ink.js';
import { LAMPS } from './atlas.js';

const IW = 800, IH = 1560; // every painting's size; things painted on it are placed as fractions of this
// motes: [colour, colour, count, rise speed]; mist: colour; fall: what drifts down; fly: what crosses the sky; eyes: places eyes may open
const M = (a, b, n, v) => [a, b, n, v];
const LIFE = {
  mirewood: { motes: M('#c8ff8a', '#8affb0', 14, -0.2), mist: '#3a5048', fall: 'leaf', fly: 'crow', sky: [0.2, 0.33], eyes: [[0.06, 0.47], [0.93, 0.45], [0.3, 0.5], [0.68, 0.49], [0.45, 0.485]] },
  mirewood_b: { motes: M('#8dffb0', '#c8e8ff', 12, -0.22), mist: '#4a5a72', fly: 'crow', sky: [0.12, 0.3], wisps: '#8dffc0', eyes: [[0.05, 0.45], [0.94, 0.43], [0.3, 0.5]] },
  mirewood_c: { motes: M('#a8ff6a', '#6affc0', 22, -0.35), mist: '#2c5a48', fall: 'leaf', wisps: '#a8ff8a', eyes: [[0.07, 0.44], [0.94, 0.45]] },
  cloister: { motes: M('#a8dcff', '#ffd890', 12, -0.15), mist: '#34587a', fall: 'drip' },
  cloister_b: { motes: M('#ffd890', '#a8dcff', 14, -0.12), mist: '#2c5468', fall: 'page' },
  cloister_c: { motes: M('#a8dcff', '#8affff', 16, -0.2), mist: '#2c5a80', fall: 'drip' },
  crown: { motes: M('#ff9a3a', '#ffd070', 20, -0.7), mist: '#5a3020', fall: 'ash' },
  crown_b: { motes: M('#ff8a2a', '#ffc050', 30, -1.1), mist: '#6a3418', fall: 'ash', fly: 'crow', sky: [0.22, 0.36] },
  crown_c: { motes: M('#ff9a3a', '#ffd070', 16, -0.5), mist: '#5a241a', fall: 'ash' },
  heart: { motes: M('#ff6a7a', '#ffb0a0', 18, -0.4), mist: '#5a1428', beat: true },
  title: { motes: M('#ffc86a', '#ffe0a0', 16, -0.5), mist: '#3c4454', fly: 'bat', sky: [0.18, 0.34], eyes: [[0.05, 0.43], [0.95, 0.42]] },
  dawn: { motes: M('#fff0b0', '#ffd070', 26, -0.35), mist: '#e8b070', fall: 'leaf', fly: 'crow', sky: [0.08, 0.26] },
  shop: { motes: M('#ffd88a', '#ffb050', 14, -0.15), blink: [[0.474, 0.216], [0.535, 0.216]] },
  rest: { motes: M('#ffb04a', '#ffd88a', 18, -0.7), mist: '#2c3c50', fall: 'leaf', eyes: [[0.08, 0.46], [0.34, 0.475], [0.88, 0.46], [0.62, 0.45]] },
  rest_cloister: { motes: M('#ffb04a', '#a8dcff', 18, -0.6), mist: '#34587a', fall: 'drip' },
  rest_crown: { motes: M('#ffb04a', '#ff8a3a', 22, -0.8), mist: '#5a3020', fall: 'ash', fly: 'crow', sky: [0.2, 0.34] },
  crypt: { motes: M('#ffd88a', '#c8b8ff', 14, -0.12), mist: '#403650' },
  vault_mire: { motes: M('#ffd88a', '#8dffa0', 18, -0.2), mist: '#33503a', fall: 'leaf' },
  vault_crown: { motes: M('#ffd88a', '#ffb050', 18, -0.3), mist: '#5a3420' },
};
const FALL_N = { leaf: 5, ash: 14, drip: 4, page: 3 };
const R = Math.random, TAU = Math.PI * 2;

const dots = {};
function soft(col) {
  if (dots[col]) return dots[col];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.18, col); g.addColorStop(0.5, col + '40'); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (dots[col] = c);
}
function halo(col) {
  const key = 'h' + col; if (dots[key]) return dots[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, col + 'b0'); g.addColorStop(0.4, col + '44'); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (dots[key] = c);
}
// a bank of mist, drawn once per colour
function bank(col) {
  const key = 'm' + col; if (dots[key]) return dots[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 22; i++) {
    const r = 14 + R() * 22, px = 34 + R() * 188, py = 32 + (R() - 0.5) * 16, g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, col + '38'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 256, 64);
  }
  return (dots[key] = c);
}
function crow(c, x, y, s, flap, bat) {
  c.beginPath();
  const w = Math.sin(flap) * 0.7;
  c.moveTo(x - s, y - w * s); c.quadraticCurveTo(x - s * 0.45, y - w * s * 0.5 - s * 0.28, x, y);
  c.quadraticCurveTo(x + s * 0.45, y - w * s * 0.5 - s * 0.28, x + s, y - w * s);
  if (bat) { c.lineTo(x + s * 0.6, y + s * 0.1 - w * s * 0.3); c.lineTo(x + s * 0.3, y - w * s * 0.1 + s * 0.02); }
  c.quadraticCurveTo(x + s * 0.3, y + s * 0.12, x, y + s * 0.34);
  if (bat) { c.lineTo(x - s * 0.3, y - w * s * 0.1 + s * 0.02); c.lineTo(x - s * 0.6, y + s * 0.1 - w * s * 0.3); }
  c.quadraticCurveTo(x - s * 0.3, y + s * 0.12, x - s, y - w * s);
  c.fill();
}

export function createBackdrop(root) {
  root.innerHTML = '<div class="bd-far"></div><div class="bd"><div class="bd-img"><canvas></canvas></div><div class="bd-shade"></div></div>';
  const far = root.querySelector('.bd-far'), box = root.querySelector('.bd'), im = root.querySelector('.bd-img'), shade = root.querySelector('.bd-shade'), cv = root.querySelector('canvas');
  const c = cv.getContext('2d');
  let cur = '', life = LIFE.title, lamps = [], ps = [], fall = [], fly = null, nextFly = 0, eyes = [], W = 0, H = 0, K = 1, ox = 0, oy = 0;
  // the painting covers its box; K/ox/oy map painting fractions onto the canvas
  const size = () => { W = cv.width = Math.round(box.clientWidth / 1.5); H = cv.height = Math.round(box.clientHeight / 1.5); K = Math.max(W / IW, H / IH); ox = (W - IW * K) / 2; oy = (H - IH * K) / 2; };
  const X = (f) => ox + f * IW * K, Y = (f) => oy + f * IH * K;
  const mote = (any) => ({ x: R() * W, y: any ? R() * H : H + 6, s: 2 + R() * 5, v: life.motes[3] * (0.5 + R()), ph: R() * 9, col: life.motes[R() < 0.6 ? 0 : 1] });
  const drop = (any) => ({ x: R() * W, y: any ? R() * H * 0.62 : -10, ph: R() * 9, s: 0.7 + R() * 0.8, end: H * (0.56 + R() * 0.12), v: 0.5 + R() * 0.6, hit: 0 });
  const set = (id, { mode = '', shift = 0, zoom = 1 } = {}) => {
    const key = `${id}|${mode}|${shift}|${zoom}`;
    if (key === cur) return;
    if (!cur.startsWith(id + '|')) {
      im.style.backgroundImage = far.style.backgroundImage = `url(${sceneUrl(id)})`; im.classList.remove('in'); void im.offsetWidth; im.classList.add('in');
      life = LIFE[id] || LIFE.title; lamps = (LAMPS[id] || []).map((l) => ({ x: l[0], y: l[1], img: halo(l[2]), r: l[3], ph: R() * 50 })); ps = []; fall = []; fly = null; nextFly = performance.now() + 2500 + R() * 6000;
      eyes = (life.eyes || []).map(([x, y]) => ({ x, y, t: performance.now() + 1500 + R() * 12000 }));
    }
    im.style.transform = `translateY(${shift}%) scale(${zoom})`;
    shade.className = 'bd-shade ' + mode;
    cur = key;
  };
  const draw = (t) => {
    c.clearRect(0, 0, W, H);
    // mist crawls along the ground, behind everyone
    if (life.mist) { const b = bank(life.mist); for (let i = 0; i < 4; i++) { const w = W * 1.5, x = ((t * (0.006 + i * 0.0025) * (i % 2 ? -1 : 1) + i * 97) % (w * 1.2) + w * 1.2) % (w * 1.2) - w * 0.6; c.globalAlpha = 0.55 + 0.25 * Math.sin(t / 2600 + i * 2); c.drawImage(b, x - w * 0.2, Y(0.5 + i * 0.035), w, H * 0.13); } }
    c.globalCompositeOperation = 'lighter';
    // lamps and fires breathe, each in its own time
    for (const l of lamps) {
      const s = t / 1000 + l.ph, f = 0.62 + 0.16 * Math.sin(s * 2.1) + 0.12 * Math.sin(s * 5.3 + 1) + 0.1 * Math.sin(s * 11.7 + 2), r = l.r * IH * K * 0.62 * (0.92 + 0.1 * f);
      c.globalAlpha = Math.max(0, Math.min(1, f * 0.62)); c.drawImage(l.img, X(l.x) - r, Y(l.y) - r, r * 2, r * 2);
    }
    if (life.beat) { const k = (t / 1000) % 1.5, b = Math.exp(-k * 5) + 0.7 * Math.exp(-Math.abs(k - 0.32) * 9) * (k > 0.3 ? 1 : 0); c.globalAlpha = Math.min(0.75, b * 0.6); const g = halo('#ff3a3a'), r = IH * K * 0.34; c.drawImage(g, X(0.5) - r, Y(0.39) - r, r * 2, r * 2); }
    if (life.wisps) for (let i = 0; i < 3; i++) { const a = t / (5200 + i * 1300) + i * 2.2, x = X(0.5 + 0.4 * Math.sin(a)), y = Y(0.47 + 0.035 * Math.sin(a * 2.7 + i)); for (let j = 0; j < 5; j++) { c.globalAlpha = (0.5 - j * 0.09) * (0.7 + 0.3 * Math.sin(t / 300 + i)); const r = 7 - j, u = a - j * 0.018; void u; c.drawImage(soft(life.wisps), X(0.5 + 0.4 * Math.sin(a - j * 0.02)) - r, y + j * 2 - r, r * 2, r * 2); } void x; }
    while (ps.length < life.motes[2]) ps.push(mote(true));
    ps.forEach((p, i) => {
      p.y += p.v; p.x += Math.sin(t / 1400 + p.ph) * 0.35;
      if (p.y < -8) ps[i] = mote(false);
      c.globalAlpha = Math.max(0, 0.35 + 0.35 * Math.sin(t / 500 + p.ph * 3));
      c.drawImage(soft(p.col), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    });
    c.globalCompositeOperation = 'source-over';
    const kind = life.fall;
    if (kind) {
      while (fall.length < FALL_N[kind]) fall.push(drop(true));
      fall.forEach((p, i) => {
        if (kind === 'drip') {
          if (p.hit) { const k = (t - p.hit) / 500; if (k > 1) { fall[i] = drop(false); fall[i].y = -20 - R() * H; return; } c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = '#a8dcff'; c.lineWidth = 1; c.beginPath(); c.ellipse(p.x, p.end, 3 + k * 13, 1 + k * 3.5, 0, 0, TAU); c.stroke(); return; }
          p.y += 9; c.globalAlpha = 0.55; c.strokeStyle = '#bfe6ff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x, p.y - 8); c.lineTo(p.x, p.y); c.stroke(); if (p.y > p.end) p.hit = t;
          return;
        }
        p.y += p.v * (kind === 'ash' ? 0.8 : 1); p.x += Math.sin(t / 900 + p.ph) * 0.9 + (kind === 'ash' ? 0.35 : 0.2);
        if (p.y > H * 0.72 || p.x > W + 12) fall[i] = drop(false);
        c.globalAlpha = kind === 'ash' ? 0.5 : 0.85 * Math.min(1, (H * 0.72 - p.y) / 40);
        c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(t / 700 + p.ph) * 1.2 + p.ph); c.scale(p.s, p.s * (0.35 + 0.65 * Math.abs(Math.cos(t / 620 + p.ph))));
        if (kind === 'leaf') { c.fillStyle = ['#6a3a16', '#8a5a1e', '#4c4a1c'][i % 3]; c.strokeStyle = '#0c0704'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(0, -4, 6, 0); c.quadraticCurveTo(0, 4, -5, 0); c.fill(); c.stroke(); }
        else if (kind === 'page') { c.fillStyle = '#d8c8a0'; c.strokeStyle = '#1a1008'; c.lineWidth = 0.8; c.fillRect(-5, -4, 10, 8); c.strokeRect(-5, -4, 10, 8); c.fillStyle = '#6a5840'; c.fillRect(-3, -2, 6, 1); c.fillRect(-3, 0.5, 5, 1); }
        else { c.fillStyle = '#8a7c70'; c.fillRect(-1.2, -0.8, 2.4, 1.6); }
        c.restore();
      });
    }
    // now and then something crosses the sky
    if (life.fly && t > nextFly) {
      if (!fly) { const n = life.fly === 'bat' ? 5 : 2 + Math.floor(R() * 3), dir = R() < 0.5 ? 1 : -1; fly = { t0: t, dir, y: life.sky[0] + R() * (life.sky[1] - life.sky[0]), b: Array.from({ length: n }, (_, i) => ({ dx: i * (14 + R() * 12), dy: (R() - 0.5) * 30, s: 5 + R() * 4, ph: R() * 6 })) }; }
      const k = (t - fly.t0) / 6500; c.fillStyle = '#07060a'; c.globalAlpha = 0.92;
      for (const b of fly.b) crow(c, fly.dir > 0 ? -20 + k * (W + 140) - b.dx : W + 20 - k * (W + 140) + b.dx, Y(fly.y) + b.dy + Math.sin(t / 420 + b.ph) * 5 - k * 14, b.s, t / 85 + b.ph, life.fly === 'bat');
      if (k > 1) { fly = null; nextFly = t + 9000 + R() * 14000; }
    }
    // the merchant blinks
    if (life.blink) { const k = (t % 4300) / 170; if (k < 1 || (k > 2 && k < 3)) { c.globalAlpha = 1; c.fillStyle = '#140d0c'; for (const [x, y] of life.blink) { c.beginPath(); c.ellipse(X(x), Y(y), 13 * K * 2, 15 * K * 2, 0, 0, TAU); c.fill(); } } }
    // eyes open in the dark, look about, blink and are gone
    for (const e of eyes) {
      const k = (t - e.t) / 3400; if (k < 0) continue; if (k > 1) { e.t = t + 7000 + R() * 16000; continue; }
      let o = Math.min(1, k * 9, (1 - k) * 9); if (Math.abs(k - 0.55) < 0.03) o = 0;
      if (o <= 0.02) continue;
      const x = X(e.x) + (k > 0.3 && k < 0.7 ? 1.5 : 0), y = Y(e.y); c.globalAlpha = 0.9; c.fillStyle = '#ffe27a';
      for (const d of [-3.4, 3.4]) { c.beginPath(); c.ellipse(x + d, y, 1.9, 1.7 * o, 0, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  };
  let last = 0;
  const tick = (t) => {
    requestAnimationFrame(tick);
    if (document.hidden || t - last < 40) return;
    last = t;
    if (Math.abs(box.clientWidth / 1.5 - W) > 1 || Math.abs(box.clientHeight / 1.5 - H) > 1) size();
    draw(t);
  };
  return { set, start() { size(); requestAnimationFrame(tick); } };
}
