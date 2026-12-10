// Rewards and losses you can see: coins pour into the purse, relics and cards fly home, blows flash the screen.
import { h, sleep } from './dom.js';
import { cardEl } from './cardview.js';
import { G } from '../run/run.js';
import { R } from '../engine/registry.js';
import { icon, itemIcon } from '../art/ink.js';

const S = (ms) => ms * (window.__speed || 1);
const fast = () => (window.__speed || 1) <= 0.05; // automated runs skip the show
const q = (s) => document.querySelector(s);
const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const snap = () => { const r = G.run; return r && { hp: r.hp, gold: r.gold, relics: r.relics.map((x) => x.id), deck: r.deck.map((c) => c.u), dr: r.draughts.filter(Boolean).length, eq: Object.values(r.equip).filter(Boolean).map((x) => x.id) }; };
const bump = (el) => { if (!el) return; el.classList.remove('got'); void el.offsetWidth; el.classList.add('got'); };

function fly(node, from, to, { ms = 620, delay = 0, size = 40, spin = 0, lift = 70, end } = {}) {
  const el = h('div', { class: 'flyer', style: { left: from.x - size / 2 + 'px', top: from.y - size / 2 + 'px', width: size + 'px', height: size + 'px' } }, node);
  document.body.append(el);
  const dx = to.x - from.x, dy = to.y - from.y;
  el.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: `translate(${dx * 0.06}px, ${-lift}px) scale(1.15)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.6,0,.8,.5)' }, { transform: `translate(${dx}px, ${dy}px) scale(.45) rotate(${spin}deg)`, opacity: 1 }], { duration: S(ms), delay: S(delay), fill: 'both', easing: 'ease-out' });
  setTimeout(() => { el.remove(); end && end(); }, S(ms + delay));
}
function note(el, text, cls) {
  if (!el) return;
  const p = mid(el.getBoundingClientRect());
  const f = h('div', { class: 'hudnote ' + cls, style: { left: p.x + 'px', top: p.y + 22 + 'px' } }, text);
  document.body.append(f); setTimeout(() => f.remove(), S(1300));
}
/** run `fn` (which changes the run and redraws), then show what was won or lost, starting from `src` */
export function juice(src, fn) {
  const a = snap(), from = src && src.getBoundingClientRect ? mid(src.getBoundingClientRect()) : { x: innerWidth / 2, y: innerHeight / 2 };
  fn();
  const z = snap();
  if (!a || !z || fast() || !q('.topbar')) return;
  const dg = z.gold - a.gold, dh = z.hp - a.hp;
  const purse = q('.tb-gold');
  if (dg > 0 && purse) {
    const n = Math.min(11, 3 + Math.ceil(dg / 12)), to = mid(purse.getBoundingClientRect()), txt = purse.lastChild;
    txt.textContent = a.gold;
    for (let i = 0; i < n; i++) fly(icon('coin'), { x: from.x + (Math.random() - 0.5) * 90, y: from.y + (Math.random() - 0.5) * 40 }, to, { size: 26, delay: i * 45, spin: 400, lift: 40 + Math.random() * 70, end: () => { if (purse.isConnected) { txt.textContent = Math.round(a.gold + (dg * (i + 1)) / n); bump(purse); } } });
  } else if (dg < 0 && purse) { bump(purse); note(purse, dg, 'bad'); }
  if (dh < 0) { const v = h('div', { class: 'hurt' }); document.body.append(v); setTimeout(() => v.remove(), S(700)); note(q('.tb-hp'), dh, 'bad'); const sc = q('#app'); sc.classList.add('jolt'); setTimeout(() => sc.classList.remove('jolt'), S(360)); }
  else if (dh > 0) { note(q('.tb-hp'), '+' + dh, 'good'); bump(q('.tb-hp')); }
  let d = 0;
  for (const id of z.relics) if (!a.relics.includes(id)) {
    const el = q(`.relicbar .relic[data-id="${id}"]`); if (!el) continue;
    el.style.opacity = 0; fly(itemIcon('relic', id, R.relic(id).art), from, mid(el.getBoundingClientRect()), { size: 74, ms: 900, delay: d, end: () => { el.style.opacity = ''; bump(el); } }); d += 160;
  }
  for (const id of z.eq) if (!a.eq.includes(id)) { const el = [...document.querySelectorAll('.relicbar .equip')].pop(); if (el) fly(itemIcon('equip', id, R.equip(id).art), from, mid(el.getBoundingClientRect()), { size: 70, ms: 800, delay: d, end: () => bump(el) }); }
  if (z.dr > a.dr) { const el = [...document.querySelectorAll('.dslot:not(.empty)')].pop(); if (el) fly(el.firstChild.cloneNode(true), from, mid(el.getBoundingClientRect()), { size: 56, delay: d, end: () => bump(el) }); }
  const deckBtn = q('.iconbtn[aria-label=Deck]');
  for (const c of G.run.deck.filter((x) => !a.deck.includes(x.u)).slice(0, 4)) if (deckBtn) { const to = mid(deckBtn.getBoundingClientRect()), el = cardEl(c, {}); fly(el, { x: from.x, y: Math.min(from.y, innerHeight * 0.6) }, to, { size: 104, ms: 760, delay: d, spin: 200, lift: 40, end: () => bump(deckBtn) }); d += 140; }
}

const HAMMER = '<svg viewBox="0 0 150 150"><g stroke="#0a0605" stroke-width="5" stroke-linejoin="round"><path d="M22 140L34 146L98 52L86 44Z" fill="#6a4426"/><path d="M28 136L88 48" stroke="#8e6238" stroke-width="4"/><path d="M58 30L72 10L138 52L124 74Z" fill="#6f7886"/><path d="M62 28L74 14L136 53" fill="none" stroke="#aab4c0" stroke-width="5"/><path d="M58 30L72 10L62 4L46 26Z" fill="#4a525e"/><path d="M80 34l8 16M92 42l8 16M104 50l8 16" stroke="#2c323a" stroke-width="3"/></g></svg>';
/** a short scene for changing cards: hammered at the anvil, burned, doubled or remade */
export async function cardScene(mode, before, after) {
  if (fast() || !before.length) return;
  const row = h('div', { class: 'cs-row' });
  const veil = h('div', { class: 'cardscene ' + mode }, row);
  let skip = false; veil.addEventListener('click', () => { skip = true; });
  const wait = async (ms) => { for (let t = 0; t < ms && !skip; t += 40) await sleep(40); };
  before.forEach((c) => row.append(h('div', { class: 'cs-card' }, cardEl(c, { big: before.length === 1 }))));
  document.body.append(veil);
  await wait(320);
  const sparks = (n) => { const r = row.getBoundingClientRect(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 120, s = h('i', { class: 'cs-spark', style: { left: r.left + r.width / 2 + 'px', top: r.top + r.height * 0.45 + 'px' } }); s.style.setProperty('--dx', Math.cos(a) * v + 'px'); s.style.setProperty('--dy', Math.sin(a) * v * 0.8 - 40 + 'px'); veil.append(s); setTimeout(() => s.remove(), S(650)); } };
  const swap = () => { [...row.children].forEach((x, i) => { if (after[i]) x.replaceChildren(cardEl(after[i], { big: before.length === 1 })); x.classList.add('flash'); }); };
  if (mode === 'upgrade') {
    const ham = h('div', { class: 'cs-hammer', html: HAMMER }); veil.append(ham);
    for (let i = 0; i < 3 && !skip; i++) { await wait(230); row.classList.remove('struck'); void row.offsetWidth; row.classList.add('struck'); sparks(i === 2 ? 26 : 12); await wait(120); }
    ham.remove(); swap(); await wait(850);
  } else if (mode === 'remove' || mode === 'removeCurse') { row.classList.add('burn'); sparks(14); await wait(850); }
  else if (mode === 'transform') { row.classList.add('turn'); await wait(420); swap(); sparks(20); await wait(800); }
  else { row.append(h('div', { class: 'cs-card twin' }, cardEl(before[0], { big: false }))); sparks(14); await wait(900); }
  veil.classList.add('out'); await sleep(200); veil.remove();
}
