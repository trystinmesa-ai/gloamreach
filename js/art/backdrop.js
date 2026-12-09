// The painted backdrop behind every screen, plus a light layer of drifting motes.
import { sceneUrl } from './ink.js';

const MOTES = { mirewood: ['#c8ff8a', '#8affb0', 14, -0.2], cloister: ['#a8dcff', '#ffd890', 12, -0.15], crown: ['#ff9a3a', '#ffd070', 18, -0.7], heart: ['#ff6a7a', '#ffb0a0', 16, -0.4], title: ['#ffc86a', '#ffe0a0', 14, -0.35], shop: ['#ffd88a', '#ffb050', 10, -0.15], rest: ['#ffb04a', '#ffd88a', 16, -0.6], crypt: ['#ffd88a', '#c8b8ff', 10, -0.12] };
const dot = {};
function soft(col) {
  if (dot[col]) return dot[col];
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#fff'); g.addColorStop(0.18, col); g.addColorStop(0.5, col + '40'); g.addColorStop(1, col + '00');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return (dot[col] = c);
}
export function createBackdrop(root) {
  root.innerHTML = '<div class="bd-far"></div><div class="bd"><div class="bd-img"></div><div class="bd-shade"></div><canvas></canvas></div>';
  const far = root.querySelector('.bd-far'), box = root.querySelector('.bd'), im = root.querySelector('.bd-img'), shade = root.querySelector('.bd-shade'), cv = root.querySelector('canvas');
  const c = cv.getContext('2d');
  let cur = '', ps = [], theme = MOTES.title, W = 0, H = 0;
  const size = () => { W = cv.width = Math.round(box.clientWidth / 1.5); H = cv.height = Math.round(box.clientHeight / 1.5); };
  const spawn = (any) => ({ x: Math.random() * W, y: any ? Math.random() * H : H + 6, s: 2 + Math.random() * 5, v: theme[3] * (0.5 + Math.random()), ph: Math.random() * 9, col: theme[Math.random() < 0.6 ? 0 : 1] });
  const set = (id, { mode = '', shift = 0, zoom = 1 } = {}) => {
    const key = `${id}|${mode}|${shift}|${zoom}`;
    if (key === cur) return;
    if (!cur.startsWith(id + '|')) { im.style.backgroundImage = far.style.backgroundImage = `url(${sceneUrl(id)})`; im.classList.remove('in'); void im.offsetWidth; im.classList.add('in'); theme = MOTES[id] || MOTES.title; ps = []; }
    im.style.transform = `translateY(${shift}%) scale(${zoom})`;
    shade.className = 'bd-shade ' + mode;
    cur = key;
  };
  let last = 0;
  const tick = (t) => {
    requestAnimationFrame(tick);
    if (document.hidden || t - last < 40) return;
    last = t;
    if (Math.abs(box.clientWidth / 1.5 - W) > 1 || Math.abs(box.clientHeight / 1.5 - H) > 1) size();
    while (ps.length < theme[2]) ps.push(spawn(true));
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    ps.forEach((p, i) => {
      p.y += p.v; p.x += Math.sin(t / 1400 + p.ph) * 0.35;
      if (p.y < -8) ps[i] = spawn(false);
      c.globalAlpha = 0.35 + 0.35 * Math.sin(t / 500 + p.ph * 3);
      if (c.globalAlpha > 0.02) c.drawImage(soft(p.col), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
    });
  };
  return { set, start() { size(); requestAnimationFrame(tick); } };
}
