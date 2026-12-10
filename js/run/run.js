// Run controller: state, node flow, rewards, shop, rest, events, saving. UI-agnostic.
import { R, cardDef, isUpgradable } from '../engine/registry.js';
import { Battle } from '../engine/battle.js';
import * as rng from '../core/rng.js';
import { store, load, erase } from '../core/save.js';
import { getMeta, lockedIds, recordRun, markSeen, saveMeta, flushMeta } from '../core/meta.js';
import { ACTS } from '../content/acts.js';
import { generateMap, reachable } from './map.js';

const KEY = 'gloam.run';
export const G = { run: null, battle: null, listeners: new Set() };

// ---------- persistence ----------
export function save() {
  const r = G.run;
  if (!r) return;
  if (G.battle && r.screen.type === 'combat') r.battle = G.battle.s;
  if (r.screen.type === 'death' || r.screen.type === 'victory') return;
  if (r.pos && r.hist && r.hist.length) r.hist[r.hist.length - 1].h = r.hp;
  store(KEY, r);
  flushMeta();
}
export function loadRun() {
  const r = load(KEY);
  if (!r || !r.char || !R.has('char', r.char)) return null;
  return r;
}
export function hasSave() { return !!loadRun(); }
export function abandonSave() { erase(KEY); }
export function resume() {
  const r = loadRun();
  if (!r) return false;
  G.run = r;
  // a card mid-resolution (app closed during a choice) is returned to the discard pile
  if (r.battle && r.battle.playing) { r.battle.disc.push(r.battle.playing); r.battle.playing = null; }
  G.battle = r.screen.type === 'combat' && r.battle ? new Battle(r, r.battle) : null;
  return true;
}

// ---------- what each road pays ----------
// The harder the fight, the better the loot: a chest is free, so an elite must beat it, and more so each act.
const RELIC_ODDS = { // [common, uncommon, rare] for acts I, II, III
  chest: [[60, 33, 7], [55, 35, 10], [50, 38, 12]],
  elite: [[35, 45, 20], [25, 45, 30], [15, 45, 40]],
};
const RELIC_PRICE = { common: 150, uncommon: 225, rare: 300, shop: 180 };
const relicRarity = (from, stream = G.run.rng.reward) => rng.weighted(stream, RELIC_ODDS[from][Math.min(3, G.run.act) - 1].map((w, i) => [['common', 'uncommon', 'rare'][i], w]));

// ---------- helpers ----------
/** Jot something down on the current floor's line in the run history. */
function note(...x) { const r = G.run, l = r && r.pos && r.hist && r.hist[r.hist.length - 1]; if (l) (l.g ||= []).push(x); }
let uidCounter = 0;
export function cardUid() { return 'd' + Date.now().toString(36) + (uidCounter++).toString(36); }
const mk = (id, up = 0) => ({ u: cardUid(), id, up: up ? 1 : 0 });
export const act = () => ACTS[G.run.act - 1];
const gm = (name, v) => { for (const r of G.run.relics) { const d = R.relic(r.id); if (d.run && d.run[name]) v = d.run[name](v, G.run); } return v; };
export function draughtSlots() { return gm('draughtSlots', 3) - (G.run.vigil >= 9 ? 0 : 0); }

export function newRun(charId, vigil = 0, omens = []) {
  const ch = R.char(charId);
  const seed = rng.newSeed();
  const run = {
    v: 1, seed, char: charId, vigil, omens,
    rng: { map: rng.stream(seed ^ 0x1111), reward: rng.stream(seed ^ 0x2222), event: rng.stream(seed ^ 0x3333), shop: rng.stream(seed ^ 0x4444), combat: rng.stream(seed ^ 0x5555) },
    act: 1, hp: ch.hp, maxHp: ch.hp, gold: ch.gold,
    deck: ch.starter.map((id) => mk(id)),
    relics: [{ id: ch.relic, data: {} }],
    equip: { weapon: null, armor: null, charm: null },
    draughts: vigil >= 6 ? [] : ['ghoulblood'],
    map: null, pos: null, bossId: null, hist: [],
    screen: { type: 'actIntro' }, queue: [], after: null,
    cnt: { fights: 0, removes: 0, rarePity: 0, draughtChance: 40, lastEnc: [], lastElite: null, eventsSeen: [] },
    stats: { floors: 0, kills: 0, bossesKilled: 0, elitesKilled: 0, damageDealt: 0, goldEarned: 0, cardsPlayed: 0, startedAt: Date.now() },
  };
  G.run = run; G.battle = null;
  if (vigil >= 6) run.deck.push(mk('doubt'));
  if (omens.includes('glass_soul')) { run.maxHp = Math.ceil(run.maxHp / 2); run.hp = Math.min(run.hp, run.maxHp); gainRelic(randomRelic('rare')); }
  if (omens.includes('cursed_start')) { for (let i = 0; i < 3; i++) addCurse(); gainRelic(randomRelic('boss')); }
  startAct(1);
  return run;
}

function startAct(n) {
  const r = G.run;
  r.act = n;
  const A = ACTS[n - 1];
  r.map = generateMap(r.rng.map, A, { vigil: r.vigil, eliteBoost: r.omens.includes('elite_hunt') });
  r.pos = null;
  r.visited = [];
  r.visitedAct = n;
  r.bossId = rng.pick(r.rng.map, A.bosses);
  r.cnt.fights = 0; r.cnt.lastEnc = []; r.cnt.lastElite = null; r.cnt.q = null;
  r.screen = { type: 'actIntro' };
}

export function beginAct() { G.run.screen = { type: 'map' }; save(); }
export function available() { return reachable(G.run.map, G.run.pos); }

// ---------- node entry ----------
export function enterNode(node) {
  const r = G.run;
  if (r.screen.type !== 'map') return;
  const ok = available().some((n) => n.r === node.r && n.c === node.c && !!n.boss === !!node.boss);
  if (!ok) return;
  r.pos = node.boss ? { boss: true, r: node.r, c: node.c } : { r: node.r, c: node.c };
  r.stats.floors++;
  let t = node.boss ? 'boss' : node.type;
  const q = t === 'event';
  if (q) t = whatIsIt();
  r.after = null;
  (r.hist ||= []).push({ a: r.act, n: r.stats.floors, t, ...(q && t !== 'event' ? { q: 1 } : {}) });
  if (t === 'fight') startFight(pickEncounter('normal'), 'normal');
  else if (t === 'elite') startFight(pickEncounter('elite'), 'elite');
  else if (t === 'boss') startFight({ id: r.bossId, foes: [r.bossId] }, 'boss');
  else if (t === 'rest') r.screen = { type: 'rest', done: false };
  else if (t === 'shop') r.screen = { type: 'shop', stock: makeShop() };
  else if (t === 'treasure') r.screen = { type: 'treasure', relic: randomRelicId(relicRarity('chest')), opened: false };
  else if (t === 'event') r.screen = { type: 'event', id: pickEvent(), page: 'start' };
  else if (t === 'shrine') r.screen = { type: 'event', id: 'shrine_' + r.char, page: 'start' };
  if (r.screen.type === 'event') r.hist[r.hist.length - 1].e = r.screen.id;
  save();
}

/** A ? room is usually a story, but not always. Each surprise grows likelier until it happens. */
function whatIsIt() {
  const r = G.run, q = (r.cnt.q ||= { fight: 10, shop: 3, treasure: 2 }), step = { fight: 10, shop: 3, treasure: 2 };
  const t = rng.weighted(r.rng.event, [...Object.entries(q), ['event', Math.max(0, 100 - q.fight - q.shop - q.treasure)]]);
  for (const k in step) q[k] = k === t ? step[k] : q[k] + step[k];
  return t;
}

function pickEncounter(kind) {
  const r = G.run, A = act();
  if (kind === 'elite') {
    const opts = A.elites.filter((e) => e.join() !== r.cnt.lastElite);
    const foes = rng.pick(r.rng.map, opts.length ? opts : A.elites);
    r.cnt.lastElite = foes.join();
    return { id: foes.join('+'), foes };
  }
  const pool = r.cnt.fights < 3 ? A.easy : A.hard;
  const opts = pool.filter((e) => !r.cnt.lastEnc.includes(e.join()));
  const foes = rng.pick(r.rng.map, opts.length ? opts : pool);
  r.cnt.lastEnc = [foes.join(), ...r.cnt.lastEnc].slice(0, 2);
  r.cnt.fights++;
  return { id: foes.join('+'), foes };
}

function pickEvent() {
  const r = G.run;
  const pool = R.all('event').filter((e) => !e.shrine && e.acts.includes(Math.min(3, r.act)) && !r.cnt.eventsSeen.includes(e.id));
  const ev = pool.length ? rng.pick(r.rng.event, pool) : rng.pick(r.rng.event, R.all('event').filter((e) => !e.shrine));
  r.cnt.eventsSeen.push(ev.id);
  return ev.id;
}

export function startFight(enc, kind, extra = {}) {
  const r = G.run;
  enc = { ...enc, kind };
  G.battle = Battle.create(r, enc, rng.ri(r.rng.combat, 1, 2 ** 30));
  r.screen = { type: 'combat', kind, ...extra };
  r.battle = G.battle.s;
  if (r.pos && r.hist && r.hist.length) r.hist[r.hist.length - 1].f = enc.foes;
  for (const f of G.battle.s.foes) markSeen('foes', f.id);
}

// ---------- combat bridge ----------
/** Call after every battle action. Returns 'won' | 'lost' | null. */
export function afterAction() {
  const b = G.battle, r = G.run;
  if (!b) return null;
  r.hp = b.s.p.hp;
  if (b.s.phase === 'won') { onWin(); return 'won'; }
  if (b.s.phase === 'lost') { onDeath(); return 'lost'; }
  save();
  return null;
}

function onWin() {
  const r = G.run, b = G.battle;
  const kind = r.screen.kind;
  r.hp = Math.max(1, b.s.p.hp);
  r.stats.kills += b.s.cnt.foesKilled;
  r.stats.cardsPlayed += b.s.cnt.combatCards;
  if (kind === 'elite') r.stats.elitesKilled++;
  if (kind === 'boss') r.stats.bossesKilled++;
  // equipment state lives on run.equip; relic data persists in run.relics
  G.battle = null; r.battle = null;
  const items = [];
  const ea = 5 * (Math.min(3, r.act) - 1);
  const goldN = kind === 'boss' ? rng.ri(r.rng.reward, 95, 105) : kind === 'elite' ? rng.ri(r.rng.reward, 25 + ea, 35 + ea) : rng.ri(r.rng.reward, 10, 20);
  items.push({ t: 'gold', n: goldAmt(goldN) });
  if (kind !== 'boss' || !ACTS[r.act - 1].final) items.push({ t: 'cards', options: cardChoices(kind) });
  if (kind === 'elite') {
    const first = randomRelicId(relicRarity('elite'));
    items.push({ t: 'relic', id: first });
    if (r.omens.includes('elite_hunt')) items.push({ t: 'relic', id: randomRelicId('common', [first]) });
    if (rng.chance(r.rng.reward, 0.2)) items.push({ t: 'equip', id: randomEquipId() });
  }
  if (r.screen.bonus) items.push({ t: 'relic', id: randomRelicId(r.screen.bonus) });
  const dc = r.cnt.draughtChance;
  if (kind !== 'boss' && rng.ri(r.rng.reward, 1, 100) <= dc) { items.push({ t: 'draught', id: randomDraughtId() }); r.cnt.draughtChance = Math.max(10, r.cnt.draughtChance - 10); }
  else r.cnt.draughtChance = Math.min(80, r.cnt.draughtChance + 10);
  if (kind === 'boss' && !ACTS[r.act - 1].final) items.push({ t: 'bossRelic', options: bossRelicChoices() });
  if (kind === 'boss' && ACTS[r.act - 1].final) { victory(); return; }
  r.screen = { type: 'reward', items, kind, from: r.screen.event ? 'event' : 'node' };
  save();
}

function onDeath() {
  const r = G.run;
  r.hp = 0;
  const msgs = recordRun(r, false);
  r.screen = { type: 'death', msgs };
  G.battle = null; r.battle = null;
  abandonSave();
}
function victory() {
  const r = G.run;
  const msgs = recordRun(r, true);
  r.screen = { type: 'victory', msgs };
  abandonSave();
}
export function abandonRun() {
  const r = G.run;
  if (!r) return;
  const msgs = recordRun(r, false, true);
  r.screen = { type: 'death', msgs, abandoned: true };
  G.battle = null;
  abandonSave();
}

function goldAmt(n) { let v = gm('gold', n); if (G.run.vigil >= 8) v = Math.round(v * 0.75); return v; }
export function gainGold(n) { G.run.gold += n; if (n > 0) G.run.stats.goldEarned += n; }

// ---------- content pools ----------
function classPool(rarity) {
  const r = G.run, locked = lockedIds(r.char);
  return R.all('card').filter((c) => c.char === r.char && (rarity === 'any' ? ['common', 'uncommon', 'rare'].includes(c.rarity) : c.rarity === rarity) && !locked.has(c.id));
}
function neutralPool(rarity) { return R.all('card').filter((c) => c.char === 'any' && c.rarity === rarity); }

export function rollCard(kind, exclude = new Set()) {
  const r = G.run;
  let w = kind === 'elite' ? [['common', 46], ['uncommon', 42], ['rare', 12]] : kind === 'boss' ? [['rare', 1]] : [['common', 60], ['uncommon', 34], ['rare', 6]];
  if (kind !== 'boss') w = w.map(([k, v]) => [k, k === 'rare' ? v + r.cnt.rarePity : k === 'common' ? Math.max(5, v - r.cnt.rarePity) : v]);
  const rarity = rng.weighted(r.rng.reward, w);
  if (rarity === 'rare') r.cnt.rarePity = 0; else if (rarity === 'common') r.cnt.rarePity = Math.min(25, r.cnt.rarePity + 1);
  let pool = classPool(rarity);
  if (rarity !== 'rare' && rng.chance(r.rng.reward, 0.12)) pool = neutralPool(rarity);
  pool = pool.filter((c) => !exclude.has(c.id));
  if (!pool.length) pool = classPool('common').filter((c) => !exclude.has(c.id));
  const def = rng.pick(r.rng.reward, pool);
  const upChance = ([0, 0, 0.12, 0.25, 0.3][r.act] || 0) * (r.vigil >= 8 ? 0.5 : 1);
  const c = mk(def.id, def.faces ? 0 : 0);
  if (rng.chance(r.rng.reward, upChance) && isUpgradable(c)) c.up = 1;
  return c;
}
function cardChoices(kind) {
  const n = Math.max(1, gm('cardChoices', 3));
  const ex = new Set();
  const out = [];
  for (let i = 0; i < n; i++) { const c = rollCard(kind, ex); ex.add(c.id); out.push(c); }
  return out;
}
export function classCards(rarity, n) {
  const r = G.run;
  let pool = rarity === 'uncommon+' ? classPool('uncommon').concat(classPool('rare')) : classPool(rarity);
  return rng.sample(r.rng.event, pool, n).map((d) => mk(d.id));
}

function ownedRelic(id) { return G.run.relics.some((x) => x.id === id); }
export function randomRelicId(rarity, not = []) {
  const r = G.run, locked = lockedIds(r.char);
  let pool = R.all('relic').filter((d) => d.rarity === rarity && (!d.char || d.char === r.char) && !ownedRelic(d.id) && !locked.has(d.id) && !not.includes(d.id));
  if (!pool.length) pool = R.all('relic').filter((d) => ['common', 'uncommon', 'rare'].includes(d.rarity) && (!d.char || d.char === r.char) && !ownedRelic(d.id) && !not.includes(d.id));
  if (!pool.length) return 'blood_vial';
  return rng.pick(r.rng.reward, pool).id;
}
const randomRelic = randomRelicId;
function bossRelicChoices() {
  const pool = R.all('relic').filter((d) => d.rarity === 'boss' && !ownedRelic(d.id));
  // always a real choice: one that gives energy at a price, one with no price at all, and one wild card
  const s = G.run.rng.reward, out = [];
  for (const set of [pool.filter((d) => d.mods && d.mods.baseEnergy), pool.filter((d) => d.safe), pool]) {
    const left = set.filter((d) => !out.includes(d.id));
    if (left.length) out.push(rng.pick(s, left).id);
  }
  while (out.length < Math.min(3, pool.length)) out.push(rng.pick(s, pool.filter((d) => !out.includes(d.id))).id);
  return rng.shuffle(s, out);
}
export function randomEquipId(exclude = []) {
  const r = G.run;
  const owned = Object.values(r.equip).filter(Boolean).map((e) => e.id);
  const pool = R.all('equip').filter((d) => !owned.includes(d.id) && !exclude.includes(d.id));
  return rng.pick(r.rng.reward, pool).id;
}
export function randomDraughtId(rngS) {
  const r = G.run;
  const pool = R.all('draught').filter((d) => !d.char || d.char === r.char);
  return rng.pick(rngS || r.rng.reward, pool).id;
}

// ---------- gaining things ----------
export function gainRelic(id) {
  const r = G.run;
  if (ownedRelic(id)) return;
  r.relics.push({ id, data: {} });
  note('r', id);
  markSeen('relics', id);
  const d = R.relic(id);
  if (d.pickup) d.pickup(r, eventApi());
}
export function addCard(c) {
  const r = G.run;
  const times = r.omens.includes('hoarder') && !['curse', 'status'].includes(R.card(c.id).type) ? 3 : 1;
  for (let i = 0; i < times; i++) r.deck.push(i === 0 ? c : { ...c, u: cardUid() });
  note('c', c.id, c.up ? 1 : 0, times);
  markSeen('cards', c.id);
}
export function addCurse() {
  const ids = ['doubt', 'regret', 'gnawing_rot', 'leaden_dread', 'vow_of_silence'];
  const c = mk(rng.pick(G.run.rng.event, ids));
  G.run.deck.push(c);
  note('c', c.id, 0, 1);
}
export function canTakeDraught() { return G.run.draughts.length < draughtSlots(); }
export function equipItem(id) {
  const d = R.equip(id);
  G.run.equip[d.slot] = { id };
  note('q', id);
}

// ---------- rewards screen ----------
export function claim(i, sub) {
  const r = G.run, s = r.screen;
  const it = s.items[i];
  if (!it || it.taken) return false;
  if (it.t === 'gold') { gainGold(it.n); it.taken = true; }
  else if (it.t === 'relic') { gainRelic(it.id); it.taken = true; }
  else if (it.t === 'equip') { equipItem(it.id); it.taken = true; }
  else if (it.t === 'draught') { if (!canTakeDraught()) return false; r.draughts.push(it.id); it.taken = true; }
  else if (it.t === 'cards') { const c = it.options[sub]; if (!c) return false; addCard(c); it.taken = true; }
  else if (it.t === 'bossRelic') { const id = it.options[sub]; if (!id) return false; gainRelic(id); it.taken = true; }
  save();
  return true;
}
export function leaveReward() {
  const r = G.run;
  const s = r.screen;
  if (s.kind === 'boss') { nextAct(); return; }
  proceed();
}
function nextAct() {
  const r = G.run;
  const missing = r.maxHp - r.hp;
  r.hp = Math.min(r.maxHp, r.hp + Math.ceil(missing * (r.vigil >= 5 ? 0.4 : 0.7)));
  startAct(r.act + 1);
  save();
}

/** Continue: process queued event outcomes, then return to `after` or the map. */
export function proceed() { step(); const r = G.run; if (r.undo && !['pick', 'offer'].includes(r.screen.type)) { delete r.undo; delete r.undoAt; save(); } }
function step() {
  const r = G.run;
  if (r.queue.length) {
    const q = r.queue.shift();
    if (q.type === 'pick') {
      const opts = pickable(q.mode);
      if (!opts.length) return step();
      r.screen = { type: 'pick', mode: q.mode, n: Math.min(q.n, opts.length) };
    } else if (q.type === 'spoils') r.screen = { type: 'reward', kind: 'find', items: q.items };
    else if (q.type === 'offer') r.screen = { type: 'offer', cards: q.cards };
    else if (q.type === 'fight') { startFight(q.foes ? { id: q.foes.join('+'), foes: q.foes } : pickEncounter(q.elite ? 'elite' : 'normal'), q.elite ? 'elite' : 'normal', { event: true, bonus: q.bonus }); }
    save();
    return;
  }
  if (r.after) { r.screen = r.after; r.after = null; }
  else r.screen = { type: 'map' };
  save();
}

// ---------- picks (remove / upgrade / transform / duplicate) ----------
export function pickable(mode) {
  const d = G.run.deck;
  if (mode === 'upgrade') return d.filter(isUpgradable);
  if (mode === 'removeCurse') return d.filter((c) => R.card(c.id).type === 'curse');
  if (mode === 'remove' || mode === 'transform') return d.filter((c) => R.card(c.id).rarity !== 'special' || R.card(c.id).type === 'curse');
  return d.slice();
}
export function applyPick(mode, uids) {
  const r = G.run;
  for (const u of uids) {
    const i = r.deck.findIndex((c) => c.u === u);
    if (i < 0) continue;
    const c = r.deck[i];
    if (mode === 'upgrade') { c.up = 1; note('u', c.id); }
    else if (mode === 'remove' || mode === 'removeCurse') { r.deck.splice(i, 1); note('x', c.id, c.up ? 1 : 0); }
    else if (mode === 'duplicate') { r.deck.push({ ...c, u: cardUid() }); note('c', c.id, c.up ? 1 : 0, 1); }
    else if (mode === 'transform') {
      const pool = classPool('any').filter((d) => d.id !== c.id);
      const nc = mk(rng.pick(r.rng.event, pool).id);
      r.deck.splice(i, 1, nc);
      note('x', c.id, c.up ? 1 : 0); note('c', nc.id, 0, 1);
    }
  }
}
/** changes made while an event is still running are added to what its last page says you got */
function tracked(fn) {
  const r = G.run, t0 = tally(r);
  fn();
  if (r.undo) r.undoAt = (r.undoAt || 0) + 1;
  if (r.after && r.after.type === 'event') r.after.got = (r.after.got || []).concat(gains(t0, r));
}
/** Leave a choice without making it. Nothing has been paid yet, or it is all given back. */
export function canGoBack() { const s = G.run.screen; return !!(s.rest || s.shop || G.run.undo); }
export function goBack() {
  const r = G.run, s = r.screen;
  if (s.rest) r.screen = { type: 'rest', done: false };
  else if (s.shop) r.screen = s.shop;
  else if (r.undo) G.run = JSON.parse(r.undo);
  save();
}
export function confirmPick(uids) {
  const r = G.run, s = r.screen;
  if (s.shop) { // the gold changes hands only once a card is really burned
    const rem = s.shop.stock.remove;
    if (uids.length) {
      if (!rem.used) { if (r.gold < rem.price) return; r.gold -= rem.price; rem.used = true; r.cnt.removes++; }
      applyPick(s.mode, uids);
    }
    r.screen = s.shop; save(); return;
  }
  tracked(() => applyPick(s.mode, uids));
  if (s.rest) { G.run.screen = { type: 'rest', done: true }; save(); return; }
  proceed();
}
export function takeOffer(i) {
  const s = G.run.screen;
  tracked(() => { if (i >= 0 && s.cards[i]) addCard(s.cards[i]); });
  proceed();
}

// ---------- rest ----------
export function restHealAmount() {
  const r = G.run;
  let v = Math.round(r.maxHp * 0.3);
  return gm('restHeal', v);
}
export function rest(choice) {
  const r = G.run;
  if (r.screen.type !== 'rest' || r.screen.done) return;
  if (choice === 'mend') { r.hp = Math.min(r.maxHp, r.hp + restHealAmount()); r.screen.done = true; }
  else if (choice === 'hone') { r.screen = { type: 'pick', mode: 'upgrade', n: 1, rest: true }; }
  save();
}

// ---------- treasure ----------
export function openTreasure() {
  const s = G.run.screen;
  if (s.opened) return;
  s.opened = true;
  gainRelic(s.relic);
  if (rng.chance(G.run.rng.reward, 0.5)) { s.gold = goldAmt(rng.ri(G.run.rng.reward, 20, 40)); gainGold(s.gold); }
  save();
}

// ---------- shop ----------
const vary = (r, v) => Math.round(v * (0.9 + rng.rnd(r) * 0.2));
function makeShop() {
  const r = G.run, sr = r.rng.shop;
  const priceCard = (c) => { const ra = R.card(c.id).rarity; return vary(sr, ra === 'rare' ? 150 : ra === 'uncommon' ? 76 : 50); };
  const cards = [];
  const ex = new Set();
  for (let i = 0; i < 5; i++) { const c = rollCard(i === 4 ? 'elite' : 'normal', ex); ex.add(c.id); cards.push({ card: c, price: priceCard(c) }); }
  for (const ra of ['uncommon', 'rare']) { const p = neutralPool(ra); if (p.length) { const d = rng.pick(sr, p); cards.push({ card: mk(d.id), price: priceCard({ id: d.id }) }); } }
  if (cards.length) { const sale = rng.ri(sr, 0, cards.length - 1); cards[sale].price = Math.round(cards[sale].price / 2); cards[sale].sale = true; }
  const relics = [];
  const rr = [0, 1].map(() => rng.weighted(sr, [['common', 50], ['uncommon', 38], ['rare', 12]]));
  const seen = new Set();
  for (const ra of rr) { const id = randomRelicId(ra, [...seen]); if (seen.has(id)) continue; seen.add(id); relics.push({ id, price: vary(sr, RELIC_PRICE[R.relic(id).rarity] || 150) }); }
  const shopRelics = R.all('relic').filter((d) => d.rarity === 'shop' && !ownedRelic(d.id));
  if (shopRelics.length) relics.push({ id: rng.pick(sr, shopRelics).id, price: vary(sr, RELIC_PRICE.shop) });
  const equip = [];
  const e1 = randomEquipId(); equip.push({ id: e1, price: vary(sr, R.equip(e1).price || 150) });
  const e2 = randomEquipId([e1]); if (e2 !== e1) equip.push({ id: e2, price: vary(sr, R.equip(e2).price || 150) });
  const draughts = [0, 1, 2].map(() => ({ id: randomDraughtId(sr), price: vary(sr, 60) }));
  const removeCost = gm('removeCost', 75 + 25 * r.cnt.removes);
  return { cards, relics, equip, draughts, remove: { price: removeCost, used: false } };
}
export function buy(kind, i) {
  const r = G.run, st = r.screen.stock;
  if (kind === 'remove') { if (st.remove.used) return false; r.screen = { type: 'pick', mode: 'remove', n: 1, shop: r.screen }; save(); return true; }
  const it = st[kind][i];
  if (!it || it.sold || it.used || r.gold < it.price) return false;
  if (kind === 'draughts' && !canTakeDraught()) return false;
  r.gold -= it.price;
  if (kind === 'cards') { addCard(it.card); it.sold = true; }
  else if (kind === 'relics') { gainRelic(it.id); it.sold = true; }
  else if (kind === 'equip') { equipItem(it.id); it.sold = true; }
  else if (kind === 'draughts') { r.draughts.push(it.id); it.sold = true; }
  save();
  return true;
}
export function leaveShop() { proceed(); }

// ---------- draughts outside combat ----------
export function useDraughtOutside(i) {
  const r = G.run;
  const id = r.draughts[i];
  if (!id) return false;
  const d = R.draught(id);
  if (!d.outside || !d.useRun) return false;
  d.useRun(r);
  r.draughts.splice(i, 1);
  save();
  return true;
}
export function discardDraught(i) { G.run.draughts.splice(i, 1); save(); }

// ---------- events ----------
export function eventApi() {
  const r = G.run;
  return {
    gold: (n) => { if (n > 0) gainGold(n); else r.gold = Math.max(0, r.gold + n); },
    hp: (n) => { r.hp = Math.max(1, Math.min(r.maxHp, r.hp + n)); },
    heal: (n) => { r.hp = Math.min(r.maxHp, r.hp + n); },
    maxHp: (n) => { r.maxHp = Math.max(1, r.maxHp + n); r.hp = Math.max(1, Math.min(r.maxHp, r.hp + Math.max(0, n))); },
    addCard: (id) => addCard(mk(id)),
    addCurse: () => addCurse(),
    relic: (x) => gainRelic(R.has('relic', x || '') ? x : randomRelicId(x || rng.weighted(r.rng.event, [['common', 55], ['uncommon', 33], ['rare', 12]]))),
    // an empty slot is filled at once; otherwise you choose whether to swap
    equip: () => {
      const free = R.all('equip').filter((d) => !r.equip[d.slot]);
      if (free.length) equipItem(rng.pick(r.rng.event, free).id); else r.queue.push({ type: 'spoils', items: [{ t: 'equip', id: randomEquipId() }] });
    },
    relicBetween: (...odds) => gainRelic(randomRelicId(rng.weighted(r.rng.event, odds))),
    /** something precious is taken from you: a random upgraded or uncommon-or-better card */
    loseCard: () => {
      const good = r.deck.filter((c) => c.up || ['uncommon', 'rare'].includes(R.card(c.id).rarity)), pool = good.length ? good : pickable('remove');
      if (pool.length) applyPick('remove', [rng.pick(r.rng.event, pool).u]);
    },
    loseRelic: () => {
      const pool = r.relics.filter((x) => ['common', 'uncommon'].includes(R.relic(x.id).rarity));
      if (pool.length) { const x = rng.pick(r.rng.event, pool); r.relics.splice(r.relics.indexOf(x), 1); return x.id; }
    },
    draught: () => { const id = randomDraughtId(r.rng.event); if (canTakeDraught()) r.draughts.push(id); else r.queue.push({ type: 'spoils', items: [{ t: 'draught', id }] }); },
    pick: (mode, n) => r.queue.push({ type: 'pick', mode, n }),
    offerCards: (cards) => r.queue.push({ type: 'offer', cards }),
    fight: (foes, o = {}) => r.queue.push({ type: 'fight', foes, elite: !!o.elite, bonus: o.bonus }),
    rnd: () => rng.rnd(r.rng.event),
    ri: (a, b) => rng.ri(r.rng.event, a, b),
    classCards: (rarity, n) => classCards(rarity, n),
    upgradeRandom: (n) => { const ups = rng.shuffle(r.rng.event, r.deck.filter(isUpgradable)); for (const c of ups.slice(0, n)) { c.up = 1; note('u', c.id); } },
  };
}
export function chooseEvent(i) {
  const r = G.run, s = r.screen;
  const ev = R.event(s.id);
  const page = eventPage(s);
  const ch = page.choices[i];
  if (!ch || (ch.cond && !ch.cond(r, eventApi()))) return;
  delete r.undo; delete r.undoAt;
  const t0 = tally(r), back = JSON.stringify(r);
  const next = ch.go(r, eventApi());
  const got = gains(t0, r), kinds = r.queue.map((q) => q.type);
  if (next && ev.pages[next]) r.after = { type: 'event', id: s.id, page: next, got };
  else if ((got.length || kinds.length) && !kinds.includes('fight')) r.after = { type: 'event', id: s.id, page: 'got', got };
  else r.after = null;
  // a choice that opens a card picker can be backed out of until a card is picked
  if (['pick', 'offer'].includes(kinds[0]) && !kinds.includes('fight')) r.undo = back;
  proceed();
}
const DONE = { text: 'It is done.', choices: [{ label: 'Continue', go() {} }] };
export function eventPage(s) { return R.event(s.id).pages[s.page] || DONE; }

// ---------- what a choice gave you ----------
function tally(r) {
  return { gold: r.gold, hp: r.hp, maxHp: r.maxHp, relics: r.relics.map((x) => x.id), draughts: r.draughts.slice(), deck: new Map(r.deck.map((c) => [c.u, { ...c }])), equip: Object.values(r.equip).filter(Boolean).map((x) => x.id) };
}
/** everything that changed since `a`, in the order worth reading */
function gains(a, r) {
  const out = [], now = tally(r);
  const minus = (x, y) => { const left = y.slice(); return x.filter((v) => { const i = left.indexOf(v); if (i >= 0) { left.splice(i, 1); return false; } return true; }); };
  for (const [k, t] of [['relics', 'relic'], ['equip', 'equip'], ['draughts', 'draught']]) {
    for (const id of minus(now[k], a[k])) out.push({ t, id });
    for (const id of minus(a[k], now[k])) out.push({ t, id, lost: 1 });
  }
  for (const [u, c] of now.deck) { const o = a.deck.get(u); if (!o) out.push({ t: 'card', c }); else if (c.up && !o.up) out.push({ t: 'card', c, up: 1 }); }
  for (const [u, c] of a.deck) if (!now.deck.has(u)) out.push({ t: 'card', c, lost: 1 });
  if (now.gold !== a.gold) out.push({ t: 'gold', n: now.gold - a.gold });
  const dm = now.maxHp - a.maxHp, dh = now.hp - (dm > 0 ? a.hp + dm : Math.min(a.hp, now.maxHp));
  if (dm) out.push({ t: 'maxHp', n: dm });
  if (dh) out.push({ t: 'hp', n: dh });
  return out;
}

export function deckSorted() {
  const order = { attack: 0, skill: 1, power: 2, status: 3, curse: 4 };
  return G.run.deck.slice().sort((a, b) => (order[cardDef(a).type] - order[cardDef(b).type]) || cardDef(a).name.localeCompare(cardDef(b).name));
}

export { getMeta, saveMeta };
