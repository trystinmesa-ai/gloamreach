// Combat screen: field, hand, targeting, drag-to-play, and fx playback.
import { h, sleep, toast, sheet, closeModal, openModal } from './dom.js';
import { cardEl, keywordBoxes } from './cardview.js';
import { G } from '../run/run.js';
import * as Run from '../run/run.js';
import { R, cardDef } from '../engine/registry.js';
import { sprite, spriteSize, glyph, icon, itemIcon, inkMotif, THRALL_SPRITE } from '../art/ink.js';
import { topbar, relicbar, showDeck, showPile, showStatusInfo, flashRelic } from './overlays.js';
import { cardText } from '../engine/text.js';
import { THRALLS } from '../content/heroes/gravecaller.js';
import { FxLayer } from './fx.js';
import { cardStyle, runHit, runSelf, runTarget, foeHit, SELF_SHIELDS } from './cardanim.js';
import { RAMPS } from '../art/px.js';

let ui = null;

export function renderCombat(root, go) {
  const b = G.battle;
  ui = { root, go, b, sel: null, armed: null, busy: false, queue: [], els: {}, foeEls: new Map(), thr: new Map(), cardEls: new Map(), go };
  const field = h('div', { class: 'field' });
  const foes = h('div', { class: 'foes' });
  const hero = h('div', { class: 'hero' });
  const thralls = h('div', { class: 'thralls' });
  const mech = h('div', { class: 'mech' });
  const equips = h('div', { class: 'equips' });
  field.append(foes, hero, thralls, mech, equips);
  field.addEventListener('click', (e) => { if (e.target === field || e.target === foes) deselect(); });
  const hand = h('div', { class: 'hand' });
  const energy = h('div', { class: 'energy' });
  const endBtn = h('button', { class: 'btn gold endturn', onclick: () => { if (performance.now() - tapped > 500) endTurn(); } }, 'End Turn');
  // answers the finger itself: a thumb that slides a little still counts as one tap
  let tapped = -1e9;
  endBtn.addEventListener('pointerdown', (e) => { try { endBtn.setPointerCapture(e.pointerId); } catch {} });
  endBtn.addEventListener('pointerup', (e) => {
    const r = endBtn.getBoundingClientRect(), m = 22;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    tapped = performance.now(); endTurn();
  });
  const piles = h('div', { class: 'piles' },
    h('button', { class: 'pile', onclick: () => showPile('draw') }, glyph('deck'), h('span', { 'data-p': 'draw' })),
    h('button', { class: 'pile', onclick: () => showPile('disc') }, glyph('discard'), h('span', { 'data-p': 'disc' })),
    h('button', { class: 'pile', onclick: () => showPile('exh') }, glyph('exhaust'), h('span', { 'data-p': 'exh' })));
  const handzone = h('div', { class: 'handzone' }, energy, piles, endBtn, hand);
  const preview = h('div', { class: 'preview' });
  const screen = h('div', { class: 'screen combat' }, topbar(), relicbar(), field, handzone, preview);
  root.append(screen);
  Object.assign(ui.els, { screen, field, foes, hero, thralls, mech, equips, hand, energy, endBtn, piles, preview });
  buildStage();
  buildHero();
  if (b.s.turn === 1 && !b.s.flags.introShown) screen.classList.add('opening');
  ui.fx = new FxLayer(field);
  update();
  // first-turn intro
  if (b.s.turn === 1 && !b.s.flags.introShown) { b.s.flags.introShown = true; banner(G.run.screen.kind === 'boss' ? R.foe(b.s.foes.find((f) => R.foe(f.id).tier === 'boss')?.id || b.s.foes[0].id).name : G.run.screen.kind === 'elite' ? 'Elite' : 'Battle'); }
  const fx = b.takeFx(); // discard setup fx
  void fx;
  if (b.pend) showPick();
}

// ---------------- building blocks ----------------
function fieldSize() { const r = ui.els.field.getBoundingClientRect(); return { w: r.width || 380, h: r.height || 420 }; }

// how many CSS px one art px takes; heroes and enemies share it so their sizes stay true to each other
function artScale() {
  const { w, h: fh } = fieldSize();
  return Math.max(0.3, Math.min(0.66, w / 700, (fh - ui.feet - 40) / 560));
}

// where characters stand: on the backdrop's ground line, but always leaving room for the bars below
function buildStage() {
  const r = ui.els.field.getBoundingClientRect();
  const ground = window.innerHeight * 0.65;
  ui.feet = Math.round(Math.max(86, Math.min(r.height * 0.34, r.bottom - ground)));
  // Sable's Thralls stand in their own rank in front, so everyone else steps back to make room
  if (G.run.char === 'gravecaller') ui.feet = Math.round(Math.max(ui.feet, Math.min(170, r.height * 0.45)));
  ui.els.field.style.setProperty('--feet', ui.feet + 'px');
}

function buildHero() {
  const el = ui.els.hero;
  el.innerHTML = '';
  const spr = sprite(G.run.char, artScale());
  spr.addEventListener('click', () => showStatusInfo(ui.b.p, true));
  const bars = h('div', { class: 'bars' }, h('div', { class: 'hpbar' }, h('div', { class: 'ghost' }), h('div', { class: 'fill' }), h('div', { class: 'lbl' })), h('div', { class: 'statuses' }));
  el.append(h('div', { class: 'ground' }), spr, bars);
  ui.heroEl = el;
}

// enemies shrink together, never below what reads well; their frames carry margins, so neighbours may overlap a little
function foeScale() {
  const { w, h: fh } = fieldSize();
  const list = ui.b.foes.length ? ui.b.foes : ui.b.s.foes;
  let sumW = 0, maxH = 0;
  for (const f of list) { const s = spriteSize(f.id); sumW += s.w * s.k; maxH = Math.max(maxH, (s.h - s.foot) * s.k); }
  const avail = w * 0.64;
  const squeeze = list.length > 3 ? 2 : list.length > 2 ? 1.75 : list.length > 1 ? 1.4 : 1.12;
  return Math.max(0.26, Math.min(artScale(), (avail * squeeze) / Math.max(1, sumW), (fh - ui.feet - 48 - (list.length > 2 ? 34 : 0) - (ui.els.mech.childElementCount ? 62 : 0)) / Math.max(1, maxH)));
}

// each enemy gets a slot sized by its bulk; crowds stand in two ranks so nobody's bars collide
function layoutFoes() {
  const list = ui.b.s.foes.filter((f) => !f.dead && ui.foeEls.has(f.uid));
  const n = list.length;
  if (!n) return;
  const left = 0.37;
  // the hero's middle sits on the same line at every screen width, so their bars never leave the screen
  const W = fieldSize().w, mid = Math.max(64, W * (n > 2 ? 0.17 : 0.2));
  ui.els.hero.style.left = Math.round(mid - ui.els.hero.offsetWidth / 2) + 'px';
  ui.els.foes.style.left = left * 100 + '%';
  const lane = fieldSize().w * (1 - left) - (n > 2 ? 14 : 4);
  const bulk = list.map((f) => { const s = spriteSize(f.id); return Math.sqrt(s.w * s.k); });
  const total = bulk.reduce((a, x) => a + x, 0);
  list.forEach((f, i) => {
    const el = ui.foeEls.get(f.uid), slot = (lane * bulk[i]) / total, back = n > 2 && i % 2 === 0;
    const def = R.foe(f.id), full = def.tier === 'boss' ? 168 : def.tier === 'elite' ? 118 : 88;
    el.style.width = slot + 'px';
    el.classList.toggle('back', back); el.classList.toggle('crowd', n > 2);
    el.style.setProperty('--stw', Math.max(50, Math.min(138, slot - 2)) + 'px');
    el.style.setProperty('--barw', Math.min(full, n > 2 ? Math.min(78, slot * 1.3) : slot - 14) + 'px');
  });
}

function makeFoeEl(f, count) {
  const def = R.foe(f.id);
  const scale = foeScale();
  const spr = sprite(f.id, scale);
  const el = h('div', { class: 'foe', 'data-uid': f.uid },
    h('div', { class: 'ground' }), h('div', { class: 'intent' }), spr,
    h('div', { class: 'bars' }, h('div', { class: 'hpbar' }, h('div', { class: 'ghost' }), h('div', { class: 'fill' }), h('div', { class: 'lbl' })), h('div', { class: 'statuses' })));
  if (['elite', 'boss'].includes(def.tier)) el.classList.add(def.tier);
  el.addEventListener('click', (e) => { e.stopPropagation(); onFoeTap(foeUnder(e.clientX, e.clientY) || f.uid); });
  el.style.order = ui.b.s.foes.indexOf(f);
  return el;
}

function setHp(el, hp, max, block) {
  const bar = el.querySelector('.hpbar');
  if (!bar) return;
  const r = Math.max(0, hp) / max;
  bar.querySelector('.fill').style.transform = `scaleX(${r})`;
  bar.querySelector('.ghost').style.transform = `scaleX(${r})`;
  bar.querySelector('.lbl').textContent = `${Math.max(0, hp)}/${max}`;
  el.classList.toggle('warded', block > 0);
  let bk = bar.querySelector('.blk');
  if (block > 0) { if (!bk) { bk = h('div', { class: 'blk' }); bar.append(bk); } bk.textContent = block; bar.classList.add('blocked'); }
  else { if (bk) bk.remove(); bar.classList.remove('blocked'); }
}

function renderStatuses(el, ent) {
  const box = el.querySelector('.statuses');
  if (!box) return;
  const prev = box.dataset.sig || '';
  const ids = Object.keys(ent.st).filter((id) => R.has('status', id));
  const sig = ids.map((id) => id + ent.st[id]).join(',');
  if (sig === prev) return;
  box.dataset.sig = sig;
  const old = Object.fromEntries((prev ? prev.split(',') : []).map((s) => [s.replace(/-?\d+$/, ''), s]));
  box.innerHTML = '';
  for (const id of ids) {
    const def = R.status(id);
    const n = ent.st[id];
    const st = h('div', { class: 'st' + (old[id] !== id + n ? ' pop' : '') }, glyph(def.icon), (def.power && n === 1) || id === 'bulwark' || id === 'stoneskin' ? null : h('b', null, n));
    box.append(st);
  }
}

function intentEl(f) {
  const box = h('div', { class: 'intent' });
  if (G.run.relics.some((r) => R.relic(r.id).hidesIntent)) { box.append(glyph('unknown')); return box; }
  for (const it of ui.b.intent(f)) {
    box.append(glyph(it.t, 'i-' + it.t));
    if (it.t === 'atk') box.append(h('span', { class: 'atk' }, it.hits > 1 ? `${it.v}x${it.hits}` : it.v));
  }
  return box;
}

// ---------------- full sync from state ----------------
function update() {
  const b = ui.b, s = b.s;
  renderMech();
  // foes
  const count = s.foes.filter((f) => !f.dead).length;
  for (const f of s.foes) {
    let el = ui.foeEls.get(f.uid);
    if (!el && f.dead) continue;
    if (!el) { el = makeFoeEl(f, Math.max(count, 1)); ui.foeEls.set(f.uid, el); ui.els.foes.append(el); }
    el.style.order = s.foes.indexOf(f);
    if (f.dead) { el.classList.add('dead'); setTimeout(() => { el.classList.add('hidden'); }, 450); continue; }
    el.querySelector('.intent').replaceWith(intentEl(f));
    setHp(el, f.hp, f.maxHp, f.block);
    renderStatuses(el, f);
    el.classList.toggle('targetable', !!needsTarget());
    el.classList.toggle('target', s.focus === f.uid && G.run.char === 'gravecaller');
  }
  layoutFoes();
  markDoomed();
  // hero
  setHp(ui.heroEl, s.p.hp, s.p.maxHp, s.p.block);
  renderStatuses(ui.heroEl, s.p);
  // energy & piles
  ui.els.energy.innerHTML = `<b>${s.energy}</b><small>/${s.baseEnergy}</small>`;
  ui.els.energy.classList.toggle('empty', s.energy === 0);
  for (const sp of ui.els.piles.querySelectorAll('[data-p]')) sp.textContent = s[sp.dataset.p].length;
  const anyPlayable = s.hand.some((c) => b.canPlay(c));
  ui.els.endBtn.classList.toggle('urgent', !anyPlayable && s.phase === 'player');
  ui.els.endBtn.classList.toggle('off', s.phase !== 'player');
  renderEquips();
  layoutHand();
  renderForecast();
  renderPreview();
  updateTopbar();
}

function updateTopbar() {
  const tb = ui.els.screen.querySelector('.topbar');
  if (tb) tb.replaceWith(topbar());
}

// ---------------- character mechanics ----------------
function renderMech() {
  const b = ui.b, m = b.p.mech, ch = G.run.char;
  const box = ui.els.mech;
  box.innerHTML = '';
  if (ch === 'gravecaller') {
    if (!ui.busy) syncThralls(m.thralls || []);
  } else if (ch === 'diviner') {
    const tray = h('div', { class: 'dice' });
    for (const d of m.dice || []) {
      const el = h('button', { class: 'die' + (d.v > 6 ? ' big' : ''), 'data-id': d.id }, d.v);
      el.addEventListener('click', () => {
        if (m.omens < 1) { toast('No Omens left to reroll. You gain 1 each turn.'); return; }
        act(() => b.charAction('reroll', d.id));
      });
      tray.append(el);
    }
    box.append(tray, h('div', { class: 'omens' }, h('div', { class: 'pips' }, [0, 1, 2, 3].slice(0, Math.max(3, m.omens)).map((i) => h('div', { class: 'pip omen' + (i < m.omens ? ' on' : '') }))), 'Omens'));
  } else if (ch === 'twiceborn') {
    box.append(h('div', { class: 'refl' }, h('div', { class: 'pips' }, Array.from({ length: Math.max(3, m.refl) }, (_, i) => h('div', { class: 'pip' + (i < m.refl ? ' on' : '') }))), 'Reflections'));
  } else if (ch === 'bellmonk') {
    const seq = m.seq || [];
    const gl = h('div', { class: 'glyphs' }, [0, 1, 2].map((i) => h('div', { class: 'g ' + (seq[i] ? 'glyph ' + seq[i] : 'empty') })));
    box.append(h('div', { class: 'omens' }, gl, 'Triad'));
  }
}
// Thralls keep their own elements so a battle can be replayed hit by hit instead of jumping to its result
function addThrall(t) {
  if (ui.thr.has(t.id)) return ui.thr.get(t.id);
  const el = h('div', { class: 'thrall', 'data-id': t.id }, sprite(THRALL_SPRITE[t.k] || 't_skel', t.k === 'colossus' ? 0.4 : 0.37), h('div', { class: 'ta' }, h('span', { class: 'a' }, glyph('atk'), h('b')), h('span', { class: 'h' }, glyph('heart'), h('b'))));
  const rec = { el, ...t };
  el.addEventListener('click', () => {
    const front = ui.thr.values().next().value === rec;
    sheet(Run_THRALL(rec.k), h('div', { class: 'info' },
      h('p', null, `${rec.atk} attack, ${rec.hp} of ${rec.max} HP. ${THRALLS[rec.k]?.text || ''}`),
      h('p', null, 'At the end of your turn it attacks the marked enemy: the last one you targeted.'),
      h('p', null, front ? 'It stands in front, so enemy attacks hit it first, after your Block. Damage it cannot soak carries on to the minion behind it, and only then to you.' : 'Damage the minions in front of it cannot soak carries on to this one before it reaches you.')));
  });
  ui.thr.set(t.id, rec);
  ui.els.thralls.append(el);
  paintThrall(rec);
  return rec;
}
function paintThrall(rec) {
  rec.el.querySelector('.a b').textContent = rec.atk; rec.el.querySelector('.h b').textContent = Math.max(0, rec.hp);
  let i = 0; for (const r of ui.thr.values()) r.el.classList.toggle('front', i++ === 0);
}
function dropThrall(id) {
  const rec = ui.thr.get(id);
  if (!rec) return;
  ui.thr.delete(id);
  rec.el.classList.add('dead'); setTimeout(() => rec.el.remove(), 380);
  for (const r of ui.thr.values()) paintThrall(r);
}
function syncThralls(list) {
  for (const id of [...ui.thr.keys()]) if (!list.some((t) => t.id === id)) dropThrall(id);
  for (const t of list) { const rec = addThrall(t); Object.assign(rec, t); paintThrall(rec); }
}
/** a skull marks each Thrall that the attacks shown overhead will fell this turn */
function markDoomed() {
  if (!ui.thr.size) return;
  const b = ui.b, hidden = G.run.relics.some((r) => R.relic(r.id).hidesIntent);
  let dmg = 0; // Thralls fall before Block is touched
  if (!hidden && b.s.phase === 'player') for (const f of b.foes) for (const it of b.intent(f)) if (it.t === 'atk') dmg += it.v * (it.hits || 1);
  for (const r of ui.thr.values()) { r.el.classList.toggle('doomed', !hidden && dmg >= r.hp); dmg -= r.hp; }
}
const thrallEl = (id) => { const rec = ui.thr.get(id); return rec ? rec.el : null; };

const Run_THRALL = (k) => (THRALLS[k] ? THRALLS[k].name : k);

function renderEquips() {
  const box = ui.els.equips;
  box.innerHTML = '';
  for (const slot of ['weapon', 'armor', 'charm']) {
    const it = G.run.equip[slot];
    if (!it) continue;
    const def = R.equip(it.id);
    const cur = ui.b.s.eq[slot] || 0, max = def.charge.max;
    const ready = cur >= max;
    const el = h('button', { class: 'eq' + (ready ? ' ready' : '') + (ui.armed && ui.armed.slot === slot ? ' armed' : '') },
      itemIcon('equip', def.id, def.art), h('div', { class: 'charge', style: { width: `${Math.min(100, (cur / max) * 100)}%` } }));
    el.addEventListener('click', () => onEquip(slot));
    box.append(el);
  }
}

function onEquip(slot) {
  const b = ui.b;
  const def = R.equip(G.run.equip[slot].id);
  if (!b.canUseEquip(slot)) {
    sheet(def.name, h('div', { class: 'info' }, h('p', null, def.text), h('p', null, h('span', { class: 'kw' }, 'Active: '), h('span', { html: def.activeText })), h('p', { class: 'dim' }, `Charge: ${b.s.eq[slot] || 0}/${def.charge.max}`)));
    return;
  }
  if (def.activeTarget === 'enemy' && b.foes.length > 1) { deselect(); ui.armed = { slot }; toast('Choose a target'); update(); return; }
  act(() => b.useEquip(slot, b.foes[0] && b.foes[0].uid));
}

// ---------------- hand layout ----------------
function layoutHand() {
  const b = ui.b, s = b.s;
  const hand = ui.els.hand;
  const W = hand.getBoundingClientRect().width || 380;
  const n = s.hand.length;
  const cw = 104;
  const seen = new Set();
  let dealt = 0;
  const spread = Math.min(cw * 0.86, (W - cw - 12) / Math.max(1, n - 1));
  s.hand.forEach((c, i) => {
    seen.add(c.u);
    let el = ui.cardEls.get(c.u);
    const key = `${c.id}|${c.up}|${c.f || 0}|${b.cost(c)}|${b.canPlay(c)}|${(c.tmp && c.tmp.bonus) || 0}|${cardTextSig(c)}`;
    if (!el || el.dataset.key !== key) {
      const ne = cardEl(c, { g: b, cls: (b.canPlay(c) ? 'playable' : 'unplayable') });
      ne.dataset.key = key;
      attachCardInput(ne, c.u);
      if (el) { ne.style.transform = el.style.transform; el.replaceWith(ne); }
      else { // dealt from the draw pile, one after another
        const p = pileRect('draw'), hr = hand.getBoundingClientRect(), d = T_(55 * dealt++);
        ne.style.transform = `translate(${p.x - hr.left - hr.width / 2 - cw / 2}px, ${p.y - hr.bottom + 75}px) rotate(-40deg) scale(.12)`; ne.style.opacity = '0'; hand.append(ne); void ne.offsetWidth;
        ne.style.transitionDelay = d + 'ms'; ne.style.transitionDuration = '.34s, .12s'; requestAnimationFrame(() => { ne.style.opacity = '1'; });
        setTimeout(() => { ne.style.transitionDelay = ne.style.transitionDuration = ''; }, d + 360);
      }
      el = ne; ui.cardEls.set(c.u, el);
    }
    const off = (i - (n - 1) / 2);
    const x = off * spread - cw / 2;
    const rot = off * Math.min(2.5, 14 / Math.max(n, 1));
    const y = Math.abs(off) * Math.abs(off) * 1.6 + (ui.sel === c.u ? -26 : 0);
    el.style.zIndex = 10 + i;
    el.classList.toggle('sel', ui.sel === c.u);
    if (!el.classList.contains('dragging')) requestAnimationFrame(() => { el.style.transform = `translate(${x}px, ${y}px) rotate(${ui.sel === c.u ? 0 : rot}deg)`; });
  });
  for (const [u, el] of ui.cardEls) if (!seen.has(u)) { el.remove(); ui.cardEls.delete(u); }
}
function cardTextSig(c) { try { return cardText(c, ui.b).length; } catch { return 0; } }

function needsTarget() {
  if (ui.armed) return true;
  if (!ui.sel) return false;
  const c = ui.b.s.hand.find((x) => x.u === ui.sel);
  return c && ui.b.needsTarget(c) && ui.b.canPlay(c);
}

// ---------------- selection & preview ----------------
function select(u) {
  ui.armed = null;
  // second tap on the selected card plays it (or asks for a target when there are several enemies)
  if (ui.sel === u) { const c = ui.b.s.hand.find((x) => x.u === u); if (c && ui.b.canPlay(c)) { tryPlay(u); return; } ui.sel = null; update(); return; }
  ui.sel = u;
  update();
}
function deselect() { if (ui.sel || ui.armed) { ui.sel = null; ui.armed = null; update(); } }

/** Numbers over each enemy: what the selected card would really do to it. `over` = the enemy under the finger. */
function renderForecast(over = null) {
  for (const el of ui.els.screen.querySelectorAll('.fc, .bite')) el.remove();
  ui.forecast = {};
  const b = ui.b;
  if (b.s.phase !== 'player' || b.pend || ui.busy) return;
  let fn = null, aimed = false;
  const c = ui.sel && b.s.hand.find((x) => x.u === ui.sel);
  if (c && b.canPlay(c)) { aimed = b.needsTarget(c); fn = (y, t) => y.play(c.u, t); }
  else if (ui.armed && ui.armed.slot) { aimed = true; const s = ui.armed.slot; fn = (y, t) => y.useEquip(s, t); }
  else if (ui.armed && ui.armed.draught !== undefined) { aimed = true; const i = ui.armed.draught; fn = (y, t) => y.useDraught(i, t); }
  if (!fn) return;
  const all = {};
  try {
    if (!aimed) Object.assign(all, b.forecast((y) => fn(y, null)));
    else if (over || b.foes.length === 1) Object.assign(all, b.forecast((y) => fn(y, over || b.foes[0].uid)));
    else for (const f of b.foes) { const r = b.forecast((y) => fn(y, f.uid)); if (r && r[f.uid]) all[f.uid] = r[f.uid]; }
  } catch (e) { console.warn('forecast', e); return; }
  ui.forecast = all;
  for (const uid in all) {
    const r = all[uid], el = entEl(uid), ent = b.ent(uid);
    if (!el || !ent || ent.dead || !(r.hi || r.blocked)) continue;
    el.append(h('div', { class: 'fc' + (r.dead ? ' dead' : '') + (uid === 'p' ? ' self' : '') }, r.dead && uid !== 'p' ? icon('skull') : null, h('b', null, fcNum(r)), r.blocked ? h('small', null, `${r.blocked} blocked`) : null));
    const bar = el.querySelector('.hpbar'), left = Math.max(0, ent.hp - r.lo) / ent.maxHp;
    if (r.lo) bar.querySelector('.fill').after(h('div', { class: 'bite', style: { left: left * 100 + '%', width: Math.max(0, ent.hp / ent.maxHp - left) * 100 + '%' } }));
  }
}
const fcNum = (r) => (r.lo === r.hi ? r.hi : `~${r.lo}-${r.hi}`);

function renderPreview() {
  const box = ui.els.preview;
  box.innerHTML = '';
  if (!ui.sel) return;
  const b = ui.b;
  const c = b.s.hand.find((x) => x.u === ui.sel);
  if (!c) { ui.sel = null; return; }
  const d = cardDef(c);
  const tgt = b.foes.length === 1 ? b.foes[0] : null;
  const big = cardEl(c, { g: b, tgt, big: true });
  big.addEventListener('click', () => tryPlay(c.u));
  const can = b.canPlay(c);
  let hint = '';
  if (!can) hint = d.unplayable ? 'This card cannot be played.' : (b.cost(c) !== 'X' && b.cost(c) > b.s.energy) ? 'Not enough energy.' : 'Cannot be played right now.';
  else if (b.needsTarget(c) && b.foes.length > 1) hint = 'Tap an enemy to play';
  else {
    const hits = b.foes.filter((f) => ui.forecast[f.uid] && (ui.forecast[f.uid].hi || ui.forecast[f.uid].blocked));
    const txt = hits.map((f) => { const r = ui.forecast[f.uid]; return fcNum(r) + (r.dead ? ' (kills)' : r.blocked ? ` (${r.blocked} blocked)` : ''); });
    if (txt.length) hint = `${d.type === 'attack' ? 'Deals' : 'Would deal'} ${txt.length > 1 && new Set(txt).size === 1 ? txt[0] + ' to each' : txt.join(', ')}`;
  }
  const acts = h('div', { class: 'acts' });
  if (R.card(c.id).faces && G.run.char === 'twiceborn') {
    const m = b.p.mech, free = (b.s.flags.freeFlips || 0) > 0;
    acts.append(h('button', { class: 'btn small' + (m.refl < 1 && !free ? ' off' : ''), onclick: (e) => { e.stopPropagation(); act(() => b.charAction('flip', c.u)); } }, free ? 'Flip (free)' : 'Flip ◈1'));
  }
  if (can && !(b.needsTarget(c) && b.foes.length > 1)) acts.append(h('button', { class: 'btn gold small', onclick: (e) => { e.stopPropagation(); tryPlay(c.u); } }, 'Play'));
  acts.append(h('button', { class: 'btn ghost small', onclick: (e) => { e.stopPropagation(); deselect(); } }, 'Cancel'));
  const targeting = can && b.needsTarget(c) && b.foes.length > 1;
  if (!targeting) box.append(big);
  if (hint) box.append(h('div', { class: 'hint' }, hint));
  box.append(acts);
  const kws = keywordBoxes(c);
  if (kws.length && !targeting) box.append(h('div', { class: 'kws' }, kws.slice(0, 3)));
  box.classList.toggle('targeting', targeting);
}

function tryPlay(u, targetUid) {
  const b = ui.b;
  const c = b.s.hand.find((x) => x.u === u);
  if (!c) return;
  if (!b.canPlay(c)) { toast(cardDef(c).unplayable ? 'Unplayable' : 'Not enough energy'); return; }
  if (b.needsTarget(c) && !targetUid) { if (b.foes.length === 1) targetUid = b.foes[0].uid; else { ui.sel = u; update(); return; } }
  ui.sel = null;
  act(() => b.play(u, targetUid), { playedU: u });
}

function onFoeTap(uid) {
  const b = ui.b;
  if (ui.armed) {
    const a = ui.armed; ui.armed = null;
    if (a.slot) act(() => b.useEquip(a.slot, uid));
    else if (a.draught !== undefined) act(() => b.useDraught(a.draught, uid));
    return;
  }
  if (ui.sel) {
    const c = b.s.hand.find((x) => x.u === ui.sel);
    if (c && b.needsTarget(c)) { tryPlay(c.u, uid); return; }
  }
  const f = b.ent(uid);
  if (f) showStatusInfo(f, false);
}

// ---------------- drag to play ----------------
function attachCardInput(el, u) {
  let sx = 0, sy = 0, dragging = false, down = false, pid = null, base = '';
  el.addEventListener('pointerdown', (e) => {
    down = true; dragging = false; sx = e.clientX; sy = e.clientY; pid = e.pointerId; base = el.style.transform;
    try { el.setPointerCapture(pid); } catch {}
  });
  el.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!dragging && (dy < -18 || Math.abs(dx) > 24 && dy < -8)) {
      dragging = true; el.classList.add('dragging'); ui.hot = undefined;
      ui.sel = u; ui.armed = null;
      ui.els.preview.innerHTML = '';
      for (const fe of ui.foeEls.values()) fe.classList.toggle('targetable', ui.b.needsTarget(ui.b.s.hand.find((x) => x.u === u) || {}));
    }
    if (dragging) {
      const card = ui.b.s.hand.find((x) => x.u === u), hr = ui.els.hand.getBoundingClientRect();
      const aim = card && ui.b.needsTarget(card) && ui.b.canPlay(card) && e.clientY < hr.top - 6;
      el.classList.toggle('aiming', !!aim);
      if (aim) { el.style.transform = 'translate(-52px, -14px)'; aimArrow(hr.left + hr.width / 2, hr.top + 6, e.clientX, e.clientY, !!foeUnder(e.clientX, e.clientY)); }
      else { aimArrow(); el.style.transform = `${base} translate(${dx}px, ${dy}px)`; el.classList.toggle('ready', e.clientY < hr.top - 30 && !!card && ui.b.canPlay(card)); }
      const over = foeUnder(e.clientX, e.clientY);
      const hot = e.clientY < hr.top - 6 ? (card && ui.b.needsTarget(card) ? over || '' : 'all') : null;
      if (hot !== ui.hot) { ui.hot = hot; if (hot === null) { for (const x of ui.els.screen.querySelectorAll('.fc, .bite')) x.remove(); } else renderForecast(over); }
      for (const [uid, fe] of ui.foeEls) fe.classList.toggle('target', uid === over);
    }
  });
  const end = (e) => {
    if (!down) return;
    down = false;
    if (!dragging) { select(u); return; }
    el.classList.remove('dragging', 'aiming', 'ready'); aimArrow();
    dragging = false;
    const b = ui.b;
    const c = b.s.hand.find((x) => x.u === u);
    for (const fe of ui.foeEls.values()) fe.classList.remove('target');
    const handTop = ui.els.hand.getBoundingClientRect().top;
    const over = foeUnder(e.clientX, e.clientY);
    if (c && b.canPlay(c)) {
      if (b.needsTarget(c)) { if (over) { tryPlay(u, over); return; } if (b.foes.length === 1 && e.clientY < handTop - 30) { tryPlay(u, b.foes[0].uid); return; } }
      else if (e.clientY < handTop - 30) { tryPlay(u); return; }
    } else if (c && e.clientY < handTop - 30) toast(cardDef(c).unplayable ? 'Unplayable' : 'Not enough energy');
    ui.sel = null;
    update();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', (e) => { down = false; if (dragging) { dragging = false; el.classList.remove('dragging', 'aiming', 'ready'); aimArrow(); ui.sel = null; update(); } });
}
// sprites overlap in a crowd, so a tap picks the enemy whose middle is nearest
function foeUnder(x, y) {
  let best = null, bd = Infinity;
  for (const [uid, fe] of ui.foeEls) {
    if (fe.classList.contains('dead')) continue;
    const r = fe.getBoundingClientRect(), sr = fe.querySelector('.spr').getBoundingClientRect(), br = fe.querySelector('.bars').getBoundingClientRect();
    const inner = sr.width * 0.16;
    if (x < Math.min(r.left, sr.left + inner) - 6 || x > Math.max(r.right, sr.right - inner) + 6 || y < r.top - 10 || y > br.bottom + 10) continue;
    const mid = r.left + r.width / 2, onBar = y > br.top - 6 && x > br.left - 4 && x < br.right + 4;
    const d = onBar ? 0 : Math.abs(x - mid) + Math.max(0, sr.top - y);
    if (d < bd) { bd = d; best = uid; }
  }
  return best;
}

// ---------------- actions & fx ----------------
export async function act(fn, opt = {}) {
  // taps made while an animation is playing are queued, not dropped
  if (ui.busy) { ui.queue.push(() => act(fn, opt)); return; }
  const b = ui.b, snap = opt.playedU ? battleSnap() : null; // playing a card that then asks for a choice can be taken back
  const ok = fn();
  if (ok === false) { update(); runQueued(); return; } // a refused tap must not hold up whatever was tapped after it
  ui.busy = true;
  try {
    ui.sel = null; renderForecast(); renderPreview(); // nothing may stand between the player and the animation
    if (opt.playedU) sendCard(opt.playedU);
    ui.els.energy.innerHTML = `<b>${b.s.energy}</b><small>/${b.s.baseEnergy}</small>`;
    layoutHand();
    await playFx(b.takeFx());
  } finally { ui.busy = false; ui.style = null; }
  if (b.pend) { ui.queue = []; ui.snap = snap && canTakeBack(snap) ? snap : opt.keep ? ui.snap : null; update(); showPick(); return; }
  ui.snap = null;
  const res = Run.afterAction();
  if (res === 'won') { ui.queue = []; update(); banner(G.run.screen.type === 'victory' ? 'The Heart stops' : 'Victory'); await sleep(900); ui.go(); return; }
  if (res === 'lost') { ui.queue = []; update(); banner('Defeated'); await sleep(1300); ui.go(); return; }
  update();
  runQueued();
}
const BSNAP = ['relics', 'equip', 'draughts', 'gold', 'hp'];
function battleSnap() { const r = G.run; return JSON.stringify({ s: ui.b.s, ...Object.fromEntries(BSNAP.map((k) => [k, r[k]])) }); }
/** only if nothing new was learned: no card drawn, no die rolled */
function canTakeBack(snap) { const a = JSON.parse(snap).s, s = ui.b.s; return JSON.stringify(a.rng) === JSON.stringify(s.rng) && a.draw.length === s.draw.length && !ui.b.isOver(); }
function takeBack(snap) {
  const { s, ...rest } = JSON.parse(snap), b = ui.b;
  Object.assign(G.run, rest);
  b.s = G.run.battle = s; b.pend = null; b.ctx = {}; b.fxq = [];
  Run.save(); ui.go();
}
function runQueued() { const next = ui.queue.shift(); if (next) next(); }

async function endTurn() {
  const b = ui.b;
  if (ui.busy) { if (!ui.queue.endQueued) { ui.queue.endQueued = true; ui.els.endBtn.classList.add('off'); ui.queue.push(() => { ui.queue.endQueued = false; endTurn(); }); } return; }
  if (b.s.phase !== 'player' || b.pend) return;
  ui.sel = null; ui.armed = null;
  ui.busy = true;
  ui.els.endBtn.classList.add('off');
  try {
    renderPreview();
    b.endTurn();
    const fx = b.takeFx();
    if (sweepHand((u) => { const c = b.s.hand.find((x) => x.u === u); return c && cardDef(c).retain; })) await sleep(260);
    const split = fx.findIndex((x) => x.type === 'foeAct');
    await playFx(split >= 0 ? fx.slice(0, split) : fx);
    if (split >= 0) { banner('Enemy Turn', 700); await sleep(500); await playFx(fx.slice(split)); }
    if (!b.isOver()) { ui.busy = false; update(); ui.busy = true; banner('Your Turn', 700); }
  } finally { ui.busy = false; ui.style = null; }
  const res = Run.afterAction();
  if (res === 'won') { banner(G.run.screen.type === 'victory' ? 'The Heart stops' : 'Victory'); await sleep(900); ui.go(); return; }
  if (res === 'lost') { banner('Defeated'); await sleep(1300); ui.go(); return; }
  update();
  ui.queue = [];
}

// ---------------- cards in flight ----------------
const pileRect = (k) => { const r = ui.els.piles.querySelector(`[data-p=${k}]`).closest('.pile').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const bumpPile = (k) => { if (!ui || !ui.els.piles.isConnected) return; const sp = ui.els.piles.querySelector(`[data-p=${k}]`); sp.textContent = ui.b.s[k].length; pulse(sp.closest('.pile'), 'bump', 260); };
const T_ = (ms) => ms * (window.__speed || 1);
/** sweep an element (and a glowing tail) from its place to a point, shrinking and spinning as it goes */
function suck(el, r, to, { ms = 430, delay = 0, spin = 220, col = '', end } = {}) {
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = to.x - cx, dy = to.y - cy;
  const side = dx < 0 ? 1 : -1; // bow out to one side so it reads as a swirl
  const path = (k) => { const b = Math.sin(k * Math.PI) * 46 * side; return `translate(${(dx * k + b).toFixed(1)}px, ${(dy * k + Math.abs(b) * 0.7).toFixed(1)}px)`; };
  const frames = [0, 0.09, 0.4, 0.65, 0.85, 1].map((k) => ({ offset: k, transform: `${path(k * k)} rotate(${(spin * k * k * side * -1).toFixed(0)}deg) scale(${(k < 0.1 ? 1 - k * 4.4 : 0.6 * (1 - k) + 0.05).toFixed(3)})`, opacity: k === 1 ? 0.2 : 1 }));
  const go = (n, d) => n.animate(frames, { duration: T_(ms), delay: T_(d), easing: 'linear', fill: 'both' });
  go(el, delay);
  for (let i = 1; i <= 4; i++) {
    const g = h('div', { class: 'cardghost ' + col, style: { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', opacity: 0 } });
    document.body.append(g);
    g.animate(frames.map((f, j) => ({ ...f, opacity: j ? 0.5 - i * 0.1 : 0 })), { duration: T_(ms), delay: T_(delay + i * 26), easing: 'linear' });
    setTimeout(() => g.remove(), T_(ms + delay + i * 26));
  }
  setTimeout(() => { el.remove(); end && end(); }, T_(ms + delay));
}
// lift a hand card out of the hand, keeping it exactly where it is on screen
function detach(u) {
  const el = ui.cardEls.get(u);
  if (!el) return null;
  const r0 = el.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight;
  ui.cardEls.delete(u);
  el.className = el.className.replace(/\b(sel|playable|unplayable|dragging|aiming|ready)\b/g, '') + ' flycard';
  const r = { left: r0.left + (r0.width - w) / 2, top: r0.top + (r0.height - ht) / 2, width: w, height: ht };
  Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', bottom: 'auto', transform: 'none', transition: 'none', opacity: 1 });
  document.body.append(el);
  return { el, r };
}
/** a played card leaves at once: into the discard pile, up in flames, or into the hero as a lasting power */
function sendCard(u) {
  const b = ui.b, s = b.s;
  const c = b.findCard(u), d = c ? cardDef(c) : null, f = detach(u);
  if (!f) return;
  if (s.hand.some((x) => x.u === u)) { f.el.remove(); return; }
  if (d && d.type === 'power') { const p = sprOf('p').getBoundingClientRect(); suck(f.el, f.r, { x: p.left + p.width / 2, y: p.top + p.height * 0.45 }, { ms: 360, spin: 0, col: 'violet' }); return; }
  if (s.exh.some((x) => x.u === u) || (d && d.exhaust && !s.disc.some((x) => x.u === u))) {
    const down = Math.max(0, window.innerHeight - f.r.height - 36 - f.r.top); // burns down in the hand, never over the fight
    f.el.classList.add('burning');
    f.el.animate([{ transform: 'none' }, { transform: `translateY(${down}px) scale(.72)`, offset: 0.14 }, { transform: `translateY(${down - 16}px) scale(.66)` }], { duration: T_(620), fill: 'both', easing: 'ease-out' });
    for (let i = 0; i < 12; i++) { const e = h('i', { class: 'ember', style: { left: f.r.left + f.r.width * (0.1 + Math.random() * 0.8) + 'px', top: f.r.top + down + f.r.height * (0.9 - i * 0.07) + 'px', animationDelay: T_(60 + i * 38) + 'ms' } }); document.body.append(e); setTimeout(() => e.remove(), T_(1300)); }
    setTimeout(() => { f.el.remove(); bumpPile('exh'); }, T_(620));
    return;
  }
  suck(f.el, f.r, pileRect('disc'), { end: () => bumpPile('disc') });
}
/** the whole hand sweeps into the discard pile */
function sweepHand(keep) {
  let i = 0; const to = pileRect('disc');
  for (const u of [...ui.cardEls.keys()]) { if (keep(u)) continue; const f = detach(u); if (f) suck(f.el, f.r, to, { ms: 340, delay: 34 * i++, spin: 120, end: () => pulse(ui.els.piles.querySelector('[data-p=disc]').closest('.pile'), 'bump', 200) }); }
  return i;
}
/** the discard pile pours back into the draw pile */
function pourPiles() {
  const a = pileRect('disc'), z = pileRect('draw');
  for (let i = 0; i < 6; i++) {
    const g = h('div', { class: 'cardback-mini', style: { left: a.x - 9 + 'px', top: a.y - 12 + 'px' } }); document.body.append(g);
    g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(z.x - a.x) / 2}px, -44px) rotate(-160deg)`, opacity: 1 }, { transform: `translate(${z.x - a.x}px, ${z.y - a.y}px) rotate(-330deg) scale(.6)`, opacity: 0.4 }], { duration: T_(330), delay: T_(i * 45), fill: 'both', easing: 'ease-in-out' });
    setTimeout(() => g.remove(), T_(340 + i * 45));
  }
}
/** the aiming thread: ink-gold darts curving from the held card to the finger */
function aimArrow(x0, y0, x1, y1, hot) {
  let sv = ui.aim;
  if (x0 === undefined) { if (sv) { sv.remove(); ui.aim = null; } return; }
  if (!sv) { sv = ui.aim = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'aim'); document.body.append(sv); }
  const cx = x0 + (x1 - x0) * 0.1, cy = y1 - 30 + (y0 - y1) * 0.12, n = 13;
  const at = (t) => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
  let out = '';
  for (let i = 0; i < n; i++) { const t = i / n, [x, y] = at(t), [a, b] = at(t + 0.02), ang = Math.atan2(b - y, a - x) * 180 / Math.PI, k = 0.55 + t * 0.75; out += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${k.toFixed(2)})" d="M-7 -5 L5 0 L-7 5 L-4 0 Z"/>`; }
  const [x, y] = at(0.97), [a, b] = at(1), ang = Math.atan2(b - y, a - x) * 180 / Math.PI;
  sv.innerHTML = out + `<path transform="translate(${x1.toFixed(1)} ${y1.toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${hot ? 1.5 : 1.25})" d="M-18 -13 L10 0 L-18 13 L-11 0 Z"/>`;
  sv.classList.toggle('hot', hot);
}

function entEl(uid) { return uid === 'p' ? ui.heroEl : ui.foeEls.get(uid); }
function floatAt(uid, text, cls) {
  const el = entEl(uid);
  if (!el) return;
  const r = el.getBoundingClientRect(), fr = ui.els.screen.getBoundingClientRect();
  const f = h('div', { class: 'float ' + cls, style: { left: (r.left - fr.left + r.width / 2 + (Math.random() * 20 - 10)) + 'px', top: (r.top - fr.top + r.height * 0.35) + 'px' } }, text);
  ui.els.screen.append(f);
  setTimeout(() => f.remove(), 1000);
}
function pulse(el, cls, ms = 300) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }

export function banner(text, ms = 1100) {
  const el = h('div', { class: 'banner' }, text);
  (ui ? ui.els.screen : document.body).append(el);
  setTimeout(() => el.remove(), ms);
}

// ---------- effect helpers ----------
const sprOf = (uid) => { const el = entEl(uid); return el && (el.querySelector('.spr') || el); };
function heroMove(kind) {
  const el = ui.heroEl && ui.heroEl.querySelector('.spr');
  if (!el || !kind) return;
  const cls = 'act-' + kind;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 420 * (window.__speed || 1));
}
const posOf = (uid) => { const el = sprOf(uid); return el && ui.fx ? ui.fx.at(el) : null; };
async function impact(style, uid, k) {
  const t = posOf(uid), from = posOf('p');
  if (!t || !style.hit) return;
  await sleep(runHit(ui.fx, style.hit, style.cols, from || t, t, k));
}
/** a status's emblem stamps onto whoever receives it */
function stamp(uid, icon, bad) {
  const el = sprOf(uid); if (!el) return;
  const r = el.getBoundingClientRect(), fr = ui.els.screen.getBoundingClientRect();
  const g = h('div', { class: 'stamp ' + (bad ? 'bad' : 'good'), style: { left: r.left - fr.left + r.width / 2 + (Math.random() * 30 - 15) + 'px', top: r.top - fr.top + r.height * 0.42 + 'px' } }, glyph(icon));
  ui.els.screen.append(g); setTimeout(() => g.remove(), 800);
}
/** block going up: wards circle whoever gained it */
function wardUp(uid) {
  if (uid === 'p' && ui.style && ui.style.self && ui.style.self.some((x) => SELF_SHIELDS.has(x.fn))) return;
  const now = performance.now();
  if (now - (ui.lastWard?.[uid] || 0) < 700) return;
  (ui.lastWard ||= {})[uid] = now;
  const t = posOf(uid); if (t) ui.fx.plates(t);
}

/** an enemy's blow lands on the hero or on a Thrall */
async function foeStrike(uid, el) {
  const target = el || sprOf(uid); if (!target || !ui.fx) return;
  const t = ui.fx.at(target), from = ui.foe && posOf(ui.foe.uid), st = foeHit(ui.foe && ui.foe.move);
  await sleep(runHit(ui.fx, st.hit, st.cols, from || { ...t, x: ui.fx.W }, t, 0));
}
function floatOn(el, text, cls) {
  const r = el.getBoundingClientRect(), fr = ui.els.screen.getBoundingClientRect();
  const f = h('div', { class: 'float ' + cls, style: { left: r.left - fr.left + r.width / 2 + 'px', top: r.top - fr.top + 'px' } }, text);
  ui.els.screen.append(f); setTimeout(() => f.remove(), 1000);
}

/** a boss does not just vanish: it cracks, shudders, and goes up in light */
async function bossFalls(el, final) {
  const n = final ? 7 : 4, spr = el.querySelector('.spr');
  el.classList.add('falling');
  for (let i = 0; i < n; i++) {
    const t = ui.fx.at(spr), x = t.x + (Math.random() - 0.5) * t.w * 0.5, y = t.y + (Math.random() - 0.5) * t.h * 0.5;
    ui.fx.burst(x, y, RAMPS.glowY, 22, 0.24, 620); ui.fx.ring(x, y, 60 + i * 12, RAMPS.glowY, 320); pulse(el, 'hitflash', 160);
    await sleep(final ? 230 : 170);
  }
  const t = ui.fx.at(spr);
  ui.fx.burst(t.x, t.y, RAMPS.glowY, 90, 0.5, 1200, 0.0003); ui.fx.ring(t.x, t.y, 260, RAMPS.glowY, 620);
  const w = h('div', { class: 'whiteout' + (final ? ' dawn' : '') }); document.body.append(w); setTimeout(() => w.remove(), T_(final ? 2600 : 900));
  await sleep(final ? 500 : 160);
  el.classList.remove('falling');
}

async function playFx(list) {
  const b = ui.b;
  let hpChanged = false;
  for (const fx of list) {
    switch (fx.type) {
      case 'dmg': {
        const el = entEl(fx.uid);
        if (el && fx.attack && ui.fx) {
          if (fx.uid === 'p') { if (!fx.absorbed && !fx.spill) await foeStrike('p'); }
          else if (ui.style && ui.style.hit) await impact(ui.style, fx.uid, ui.hitN++);
        }
        if (fx.absorbed) break; // a Thrall took all of it
        if (fx.kind === 'blood' && fx.uid === 'p' && posOf('p')) ui.fx.pay(posOf('p'));
        if (el) {
          const ent = b.ent(fx.uid);
          if (fx.n > 0) { floatAt(fx.uid, fx.n, fx.n >= 20 ? 'big' : 'dmg'); pulse(el, 'hitflash', 220); if (window.__shake !== false) pulse(el, 'shake', 280); }
          else floatAt(fx.uid, 'Blocked', 'blk');
          if (ent) setHp(el, fx.hp, ent.maxHp, fx.block);
          hpChanged = true;
        }
        await sleep(fx.n > 0 ? 120 : 60);
        break;
      }
      case 'blocked': { const t = posOf(fx.uid); if (t) { if (fx.block === 0) ui.fx.shatter(t); else ui.fx.ring(t.x, t.y, t.w * 0.36, RAMPS.glowB, 240); } break; }
      case 'block': { const el = entEl(fx.uid); const ent = b.ent(fx.uid); if (el && ent) { wardUp(fx.uid); floatAt(fx.uid, '+' + fx.n, 'blk'); setHp(el, ent.hp, ent.maxHp, fx.block); } await sleep(70); break; }
      case 'heal': { if (ui.fx && sprOf(fx.uid)) ui.fx.heal(posOf(fx.uid)); }
      // falls through to the number/HP update
      case 'healNum': { const el = entEl(fx.uid); const ent = b.ent(fx.uid); if (el && ent) { floatAt(fx.uid, '+' + fx.n, 'heal'); setHp(el, fx.hp, ent.maxHp, ent.block); } await sleep(80); break; }
      case 'status': {
        const el = entEl(fx.uid); const ent = b.ent(fx.uid);
        if (el && ent) renderStatuses(el, ent);
        if (fx.n > 0 && R.has('status', fx.id)) { const sd = R.status(fx.id); stamp(fx.uid, sd.icon, sd.kind === 'debuff'); if (sd.kind === 'buff' && fx.uid !== 'p' && !ui.style && posOf(fx.uid)) ui.fx.aura(posOf(fx.uid), RAMPS.glowR, false); }
        await sleep(40); break;
      }
      case 'die': { if (!fx.uid) { if (G.run.char === 'diviner' && posOf('p')) ui.fx.roll(posOf('p'), 1); renderMech(); await sleep(60); break; } if (ui.fx && fx.uid !== 'p' && sprOf(fx.uid)) { const t = ui.fx.at(sprOf(fx.uid)); ui.fx.burst(t.x, t.y, [RAMPS.ash[1], RAMPS.ash[3], RAMPS.bone[3]], 34, 0.16, 700, 0.0005); } const el = entEl(fx.uid); if (el && fx.uid !== 'p') { const de = b.ent(fx.uid) || b.s.foes.find((f) => f.uid === fx.uid); if (de && R.foe(de.id).tier === 'boss' && ui.fx) await bossFalls(el, R.foe(de.id).final); el.classList.add('dead'); } await sleep(200); break; }
      case 'lunge': { const el = entEl(fx.uid); pulse(el, 'lunge-l', 360); await sleep(170); break; }
      case 'foeAct': {
        ui.style = null; ui.foe = { uid: fx.uid, move: fx.move };
        const el = entEl(fx.uid);
        if (el) { const lab = h('div', { class: 'foeact' }, fx.move); el.append(lab); setTimeout(() => lab.remove(), 900); }
        await sleep(380);
        break;
      }
      case 'spawn': update(); await sleep(200); break;
      case 'energy': pulse(ui.els.energy, 'pulse'); ui.els.energy.innerHTML = `<b>${fx.energy}</b><small>/${b.s.baseEnergy}</small>`; if (fx.n > 0 && posOf('p')) ui.fx.charge(posOf('p')); break;
      case 'bell': { const r = h('div', { class: 'ring' }); ui.els.field.append(r); setTimeout(() => r.remove(), 650); floatAt('p', 'BONG', 'txt'); await sleep(260); break; }
      case 'text': floatAt(fx.uid, fx.msg, 'txt'); await sleep(200); break;
      case 'phase': { const el = entEl(fx.uid), ent = b.ent(fx.uid), t = posOf(fx.uid); banner(fx.msg, 1800); if (el && t) { pulse(el, 'shake', 400); for (let i = 0; i < 3; i++) { ui.fx.burst(t.x, t.y, RAMPS.glowR, 34, 0.3, 800); ui.fx.ring(t.x, t.y, 120 + i * 40, RAMPS.glowR, 460); await sleep(300); } el.classList.add('raging'); if (ent) setHp(el, ent.hp, ent.maxHp, ent.block); } await sleep(700); break; }
      case 'relic': flashRelic(fx.id); break;
      case 'summon': { const rec = addThrall(fx.t || { id: fx.id, k: fx.k, atk: 0, hp: 0, max: 0 }); rec.el.classList.add('rising'); if (ui.fx) ui.fx.rise(ui.fx.at(rec.el)); await sleep(190); break; }
      case 'thrallHit': {
        const el = thrallEl(fx.id), rec = ui.thr.get(fx.id);
        if (el && rec) { if (fx.spill) { const t = ui.fx.at(el); ui.fx.burst(t.x, t.y, RAMPS.glowR, 14, 0.14, 300); await sleep(90); } else await foeStrike(null, el); rec.hp = fx.hp; paintThrall(rec); pulse(el, 'shake', 280); pulse(el, 'hitflash', 220); floatOn(el, fx.n, 'dmg'); }
        await sleep(160); break;
      }
      case 'thrallDie': { const el = thrallEl(fx.id); if (el && ui.fx) { const t = ui.fx.at(el); ui.fx.burst(t.x, t.y, RAMPS.bone, 24, 0.16, 520); ui.fx.stream(t, posOf('p') || t, RAMPS.glowB, 6, 480); } dropThrall(fx.id); await sleep(150); break; }
      case 'thrallAtk': { const el = thrallEl(fx.id), rec = ui.thr.get(fx.id); if (el) { ui.style = { hit: { fn: rec.k === 'wisp' ? 'bolt' : rec.k === 'colossus' ? 'smash' : rec.k === 'skel' ? 'slash' : 'bite', icon: null }, cols: RAMPS.glowB, self: [] }; ui.hitN = 0; pulse(el, 'leap', 420); } await sleep(170); break; }
      case 'draw': if (ui.style && ui.style.hero && posOf('p')) ui.fx.flick(posOf('p'), ui.flicks = (ui.flicks || 0) + 1); break;
      case 'equip': { const def = R.equip(fx.id); ui.style = { hit: { fn: 'bolt', icon: null }, cols: RAMPS.glowY, self: [] }; ui.hitN = 0; if (posOf('p')) ui.fx.emblem(posOf('p'), inkMotif(def.art || fx.id), RAMPS.glowY); await sleep(260); break; }
      case 'draught': { const def = R.draught(fx.id), m = inkMotif(def.art || fx.id); ui.style = { hit: { fn: 'bolt', icon: null }, cols: RAMPS.glowG, self: [] }; ui.hitN = 0; const p = posOf('p'); if (p) ui.fx.toss(p, m, RAMPS.glowG); await sleep(300); break; }
      case 'spendDie': case 'reroll': if (fx.type === 'reroll' && posOf('p')) ui.fx.roll(posOf('p'), 1); renderMech(); await sleep(60); break;
      case 'flip': if (posOf('p')) ui.fx.orbit(posOf('p'), 'mirror', RAMPS.glowV, 3); layoutHand(); await sleep(120); break;
      case 'shuffle': pourPiles(); break;
      case 'play': {
        const card = ui.b.findCard(fx.u) || { id: fx.id, u: fx.u };
        const S = ui.style = cardStyle(card, G.run.char); ui.hitN = 0; ui.flicks = 0;
        heroMove(S.hero);
        const p = posOf('p');
        let ms = S.hero === 'dash' ? 130 : 110;
        if (p) {
          for (const e of S.self) { if (e.fn === 'rally') { for (const r of ui.thr.values()) { pulse(r.el, 'rally', 600); ui.fx.aura(ui.fx.at(r.el), RAMPS.glowB, false); } } else runSelf(ui.fx, e, S.cols, p); ms = Math.max(ms, e.fn === 'emblem' ? 420 : 160); }
          const tg = S.tgt.length ? (fx.tgt ? [fx.tgt] : ui.b.s.foes.filter((f) => ui.foeEls.has(f.uid) && !ui.foeEls.get(f.uid).classList.contains('dead')).map((f) => f.uid)) : [];
          for (const u of tg) { const t = posOf(u); if (t) for (const e of S.tgt) ms = Math.max(ms, runTarget(ui.fx, e, S.cols, p, t) || 0); }
        }
        await sleep(ms);
        break;
      }
      default: break;
    }
  }
  void hpChanged;
}

// ---------------- mid-card picks ----------------
function showPick() {
  const b = ui.b;
  const req = b.pend.req;
  const n = req.n || 1;
  const chosen = new Set();
  const grid = h('div', { class: 'grid' });
  const confirm = h('button', { class: 'btn gold off' }, 'Confirm');
  for (const c of req.options) {
    const el = cardEl(c, { g: b });
    el.addEventListener('click', () => {
      if (chosen.has(c.u)) chosen.delete(c.u); else { if (chosen.size >= n) chosen.clear(); chosen.add(c.u); }
      for (const x of grid.children) x.classList.toggle('chosen', chosen.has(x.dataset.u));
      confirm.classList.toggle('off', chosen.size === 0);
    });
    grid.append(el);
  }
  confirm.addEventListener('click', () => { closeModal(); act(() => { b.answer([...chosen]); return true; }); });
  const skip = req.optional ? h('button', { class: 'btn ghost', onclick: () => { closeModal(); act(() => { b.answer([]); return true; }); } }, 'Skip') : null;
  const snap = ui.snap, back = snap ? h('button', { class: 'btn ghost', onclick: () => { b.pend = null; closeModal(); takeBack(snap); } }, 'Back') : null;
  sheet(req.prompt || 'Choose a card', grid, { noClose: true, footer: [back, skip, confirm] });
}

// an info sheet can open over a pick; when it closes, the pick must come back or the fight is stuck
window.addEventListener('gloam:closed', () => queueMicrotask(() => { if (combatActive() && ui.b.pend && !ui.busy && !document.querySelector('#modal.open')) showPick(); }));

// draught use from topbar (called by overlays)
export function useDraughtInCombat(i) {
  const b = G.battle;
  if (!b || !ui || ui.busy) return;
  const def = R.draught(G.run.draughts[i]);
  if (def.target === 'enemy' && b.foes.length > 1) { closeModal(); ui.sel = null; ui.armed = { draught: i }; toast('Choose a target'); update(); return; }
  closeModal();
  act(() => b.useDraught(i, b.foes[0] && b.foes[0].uid));
}
export function combatActive() { return !!(ui && G.battle && ui.root.isConnected); }
export function refreshCombat() { if (combatActive()) update(); }
export { showDeck };
