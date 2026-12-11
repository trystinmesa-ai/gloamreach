// The combat engine. Knows nothing about specific cards, enemies or characters:
// content plugs in through hooks (events) and mods (number pipelines).
import { R, cardDef, cardVals, baseCost } from './registry.js';
import * as rng from '../core/rng.js';

export const MAX_HAND = 10;
// These guard (or hurt) you while enemies act, so they wear off after the enemy turn, not before it.
const LATE = ['exposed', 'veil'];

export class Battle {
  /** @param run the run object (relics, equipment, deck…); @param s serialisable battle state */
  constructor(run, s) {
    this.run = run;
    this.s = s;
    this.char = R.char(run.char);
    this.fxq = [];
    this.pend = null;     // pending choice {req, gen, finish}
    this.depth = 0;
    this.ctx = {};        // per-play scratch (e.g. resonant flag)
  }

  // ---------- creation ----------
  static create(run, enc, seed) {
    const p = {
      kind: 'p', uid: 'p', hp: run.hp, maxHp: run.maxHp, block: 0, st: {}, mech: {},
    };
    const s = {
      turn: 0, phase: 'start', enc: enc.id, kind: enc.kind,
      p, foes: [], draw: [], hand: [], disc: [], exh: [],
      cnt: { combatCards: 0, turnCards: 0, turnAtk: 0, turnSkill: 0, turnPow: 0, hpLostCombat: 0, hpLostTurn: 0, exhausted: 0, foesKilled: 0 },
      eq: {}, rng: rng.stream(seed), uidN: 1, focus: null, energy: 0, baseEnergy: 3,
      gold: 0, flags: {},
    };
    const b = new Battle(run, s);
    for (const fid of enc.foes) b.spawn(fid);
    b.start();
    return b;
  }

  // ---------- small helpers ----------
  get p() { return this.s.p; }
  get foes() { return this.s.foes.filter((f) => !f.dead); }
  get rng() { return this.s.rng; }
  uid() { return 'c' + (this.s.uidN++); }
  ent(uid) { return uid === 'p' ? this.s.p : this.s.foes.find((f) => f.uid === uid); }
  fx(type, data = {}) { this.fxq.push({ type, ...data }); }
  takeFx() { const q = this.fxq; this.fxq = []; return q; }
  randomFoe() { const f = this.foes; return f.length ? rng.pick(this.rng, f) : null; }
  focusFoe() {
    const f = this.s.focus && this.ent(this.s.focus);
    if (f && !f.dead) return f;
    return this.foes[0] || null;
  }
  has(ent, id) { return (ent.st[id] || 0) > 0; }
  stacks(ent, id) { return ent.st[id] || 0; }
  hasRelic(id) { return this.run.relics.some((r) => r.id === id); }
  relicData(id) { const r = this.run.relics.find((x) => x.id === id); return r && r.data; }
  isOver() { return this.s.phase === 'won' || this.s.phase === 'lost'; }
  get energy() { return this.s.energy; }

  // ---------- listeners / events ----------
  *listeners() {
    const p = this.s.p;
    yield { src: this.char, owner: p, kind: 'char' };
    for (const r of this.run.relics) yield { src: R.relic(r.id), owner: p, data: r.data || (r.data = {}), kind: 'relic', id: r.id };
    for (const slot of ['weapon', 'armor', 'charm']) {
      const it = this.run.equip[slot];
      if (it) yield { src: R.equip(it.id), owner: p, data: it, kind: 'equip', slot };
    }
    for (const id of Object.keys(p.st)) if (R.has('status', id)) yield { src: R.status(id), owner: p, n: p.st[id], kind: 'status', id };
    for (const f of this.s.foes) {
      if (f.dead) continue;
      for (const id of Object.keys(f.st)) if (R.has('status', id)) yield { src: R.status(id), owner: f, n: f.st[id], kind: 'status', id };
      yield { src: R.foe(f.id), owner: f, kind: 'foe' };
    }
  }

  emit(evt, d = {}) {
    if (this.depth > 30) return;
    this.depth++;
    try {
      const ls = [...this.listeners()];
      for (const l of ls) {
        if (l.owner.dead && l.kind !== 'char') continue;
        const f = l.src.hooks && l.src.hooks[evt];
        if (f) f.call(l.src, this, d, l);
        if (this.isOver() && evt !== 'combatEnd') break;
      }
      this.chargeEquip(evt, d);
    } finally { this.depth--; }
  }

  mod(name, v, d = {}) {
    for (const l of this.listeners()) {
      const f = l.src.mods && l.src.mods[name];
      if (f) v = f.call(l.src, this, v, d, l);
    }
    return v;
  }

  // ---------- lifecycle ----------
  spawn(fid, opts = {}) {
    const def = R.foe(fid);
    const vig = this.run.vigil || 0;
    let hp = Array.isArray(def.hp) ? rng.ri(this.rng, def.hp[0], def.hp[1]) : def.hp;
    const tier = def.tier || 'normal';
    if (tier === 'normal' && vig >= 7) hp = Math.round(hp * 1.12);
    if (tier === 'elite' && vig >= 3) hp = Math.round(hp * 1.12);
    if (tier === 'boss' && vig >= 4) hp = Math.round(hp * 1.1);
    if (def.final && vig >= 10) hp = Math.round(hp * 1.1);
    if (opts.hp) hp = opts.hp;
    // drop long-dead minions so endless summoners don't grow the foe list forever
    if (opts.at === undefined) this.s.foes = this.s.foes.filter((x) => !(x.dead && x.minion));
    const f = {
      kind: 'f', uid: 'f' + (this.s.uidN++), id: fid, name: def.name, hp, maxHp: hp, block: 0,
      st: {}, move: null, hist: [], mem: {}, dead: false, minion: !!opts.minion,
    };
    if (opts.at !== undefined) this.s.foes.splice(opts.at, 0, f); else this.s.foes.push(f);
    if (def.init) def.init(this, f);
    if (vig >= 9 && tier !== 'normal') { f.st.sigil = (f.st.sigil || 0) + 1; f.block = (f.block || 0) + 15; }
    if (this.s.phase !== 'start') {
      f.move = this.chooseMove(f);
      this.fx('spawn', { uid: f.uid });
    }
    return f;
  }

  start() {
    const s = this.s;
    s.baseEnergy = this.mod('baseEnergy', 3);
    const deck = this.run.deck.map((c) => ({ ...c, tmp: undefined }));
    rng.shuffle(this.rng, deck);
    // innate cards go on top (end of array = top)
    const inn = (c) => { const d = cardDef(c); return d.innate || (c.up && d.innateUp) ? 1 : 0; };
    deck.sort((a, b) => inn(a) - inn(b));
    s.draw = deck;
    for (const slot of ['weapon', 'armor', 'charm']) if (this.run.equip[slot]) s.eq[slot] = R.equip(this.run.equip[slot].id).startCharge || 0;
    if (this.char.setup) this.char.setup(this);
    this.emit('combatStart');
    for (const f of this.s.foes) f.move = this.chooseMove(f);
    this.startTurn();
  }

  startTurn() {
    const s = this.s, p = s.p;
    s.turn++;
    s.phase = 'player';
    if (s.turn > 1 && !this.has(p, 'bulwark')) p.block = Math.min(p.block, this.mod('keepBlock', 0, {}));
    s.cnt.turnCards = s.cnt.turnAtk = s.cnt.turnSkill = s.cnt.turnPow = s.cnt.hpLostTurn = 0;
    s.lastType = null;
    s.energy = Math.max(0, this.mod('turnEnergy', s.baseEnergy, { turn: s.turn }));
    this.emit('turnStart', { who: p, turn: s.turn });
    if (this.isOver()) return;
    const n = this.mod('drawCount', 5, { turn: s.turn });
    this.draw(n);
    this.emit('turnStartAfterDraw', { who: p, turn: s.turn });
  }

  endTurn() {
    const s = this.s, p = s.p;
    if (s.phase !== 'player' || this.pend) return false;
    s.phase = 'ending';
    // cards in hand with end-of-turn effects (curses, burns)
    for (const c of s.hand.slice()) {
      const d = cardDef(c);
      if (d.inHandTurnEnd) d.inHandTurnEnd(this, c);
      if (this.isOver()) return true;
    }
    this.emit('turnEnd', { who: p });
    if (this.isOver()) return true;
    // discard hand (retain / ethereal)
    const keep = [];
    for (const c of s.hand) {
      const d = cardDef(c);
      if (d.ethereal) { this.moveToExhaust(c); continue; }
      if (d.retain || (c.up && d.retainUp) || (c.tmp && c.tmp.retain) || this.mod('retain', false, { card: c })) { keep.push(c); continue; }
      s.disc.push(c); this.emit('discarded', { card: c, endOfTurn: true });
    }
    s.hand = keep;
    for (const c of s.hand) if (c.tmp) delete c.tmp.retain;
    for (const c of s.hand.concat(s.disc, s.draw)) if (c.tmp && c.tmp.turnOnly) delete c.tmp;
    this.tickStatuses(p, LATE);
    this.emit('afterTurnEnd', { who: p });
    if (this.isOver()) return true;
    this.foeTurn();
    return true;
  }

  foeTurn() {
    const s = this.s;
    s.phase = 'foes';
    const late = LATE.filter((id) => this.has(s.p, id)); // ones gained during this enemy turn last through the next
    for (const f of s.foes.slice()) {
      if (f.dead || this.isOver()) continue;
      f.block = this.has(f, 'stoneskin') ? f.block : 0;
      if (this.has(f, 'veil')) { f.st.veil--; if (f.st.veil <= 0) delete f.st.veil; }
      this.emit('foeTurnStart', { who: f });
      if (f.dead) continue;
      if (this.has(f, 'stun')) { this.fx('text', { uid: f.uid, msg: 'Stunned', col: 'grey' }); }
      else this.doMove(f);
      if (this.isOver()) return;
      this.emit('turnEnd', { who: f });
      if (this.isOver()) return;
      this.tickStatuses(f, ['veil']);
    }
    for (const id of late) if (s.p.st[id]) { s.p.st[id]--; if (s.p.st[id] <= 0) delete s.p.st[id]; }
    for (const f of this.foes) f.move = this.chooseMove(f);
    if (!this.isOver()) this.startTurn();
  }

  tickStatuses(ent, skip = []) {
    for (const id of Object.keys(ent.st)) {
      if (skip.includes(id)) continue;
      if (!R.has('status', id)) continue;
      const def = R.status(id);
      if (def.temp) delete ent.st[id];
      else if (def.decay && !this.mod('noDecay', false, { ent, id })) { ent.st[id] -= 1; if (ent.st[id] <= 0) delete ent.st[id]; }
    }
  }

  // ---------- foe AI ----------
  chooseMove(f) {
    const def = R.foe(f.id);
    const key = def.next(this, f, this.rng);
    return key;
  }

  moveDef(f) { return R.foe(f.id).moves[f.move]; }

  doMove(f) {
    const def = R.foe(f.id);
    const m = def.moves[f.move];
    if (!m) return;
    this.fx('foeAct', { uid: f.uid, move: m.name || f.move });
    if (m.blk) this.block(f, this.scaleBlk(m.blk), {});
    if (m.atk) {
      const hits = typeof m.hits === 'function' ? m.hits(this, f) : (m.hits || 1);
      const base = this.foeAtk(f, m);
      for (let i = 0; i < hits; i++) {
        if (this.isOver() || f.dead) break;
        this.fx('lunge', { uid: f.uid });
        this.attack(f, this.s.p, base, { foeMove: f.move });
      }
    }
    if (m.fx && !f.dead && !this.isOver()) m.fx(this, f);
    f.hist.push(f.move);
    if (f.hist.length > 6) f.hist.shift();
  }

  /** Base damage of a foe move including difficulty scaling. */
  foeAtk(f, m) {
    let v = typeof m.atk === 'function' ? m.atk(this, f) : m.atk;
    const vig = this.run.vigil || 0;
    const tier = R.foe(f.id).tier || 'normal';
    if ((tier === 'normal' && vig >= 2) || (tier === 'elite' && vig >= 3) || (tier === 'boss' && vig >= 4)) v = Math.ceil(v * 1.1);
    return v;
  }
  scaleBlk(v) { return v; }

  /** Intent summary for UI. */
  intent(f) {
    const m = this.moveDef(f);
    if (!m) return [];
    const out = [];
    if (m.atk) {
      const hits = typeof m.hits === 'function' ? m.hits(this, f) : (m.hits || 1);
      out.push({ t: 'atk', v: this.previewAttack(f, this.s.p, this.foeAtk(f, m)), hits });
    }
    if (m.blk) out.push({ t: 'blk' });
    for (const t of (m.tags || [])) out.push({ t });
    if (!out.length) out.push({ t: 'unknown' });
    return out;
  }

  // ---------- damage / block / hp ----------
  previewAttack(src, tgt, base) {
    let add = this.mod('atkAdd', 0, { src, tgt, preview: true });
    let mul = this.mod('atkMul', 1, { src, tgt, preview: true });
    let dmg = (base + add) * mul;
    if (tgt) dmg *= this.mod('defMul', 1, { src, tgt, preview: true });
    return Math.max(0, Math.floor(dmg));
  }

  /** What an action would really do right now, found by trying it on a copy of the battle.
   *  Returns { uid: { lo, hi, blocked, dead } } or null. Luck is rolled differently each try, so a range never gives the real roll away. */
  forecast(fn) {
    const out = {};
    for (let i = 0; i < 4 || (i < 20 && Object.values(out).some((o) => o.lo !== o.hi)); i++) {
      const r = this.run, run = { ...r, relics: structuredClone(r.relics), equip: structuredClone(r.equip), draughts: r.draughts.slice() };
      const y = new Battle(run, structuredClone(this.s));
      y.s.rng = rng.stream((Math.random() * 2 ** 30) | 0);
      rng.shuffle(y.s.rng, y.s.draw);
      if (fn(y) === false) return null;
      for (let k = 0; y.pend && k < 6; k++) { const q = y.pend.req; y.answer(q.options.slice(0, q.n || 1).map((c) => c.u)); }
      const now = {};
      for (const x of y.takeFx()) {
        if (x.type !== 'dmg' && x.type !== 'blocked') continue;
        const o = (now[x.uid] ||= { n: 0, blocked: 0 });
        if (x.type === 'dmg') o.n += x.n; else o.blocked += x.n;
      }
      for (const uid of new Set([...Object.keys(now), ...Object.keys(out)])) {
        const o = now[uid] || { n: 0, blocked: 0 }, e = y.ent(uid), dead = !!(e && (e.dead || e.hp <= 0)), was = out[uid];
        if (!was) out[uid] = { lo: i ? 0 : o.n, hi: o.n, blocked: o.blocked, dead: dead && !i };
        else { was.lo = Math.min(was.lo, o.n); was.hi = Math.max(was.hi, o.n); was.blocked = Math.max(was.blocked, o.blocked); was.dead = was.dead && dead; }
      }
    }
    return out;
  }

  /** An attack from src to tgt. Returns unblocked damage dealt. */
  attack(src, tgt, base, opt = {}) {
    if (!tgt || tgt.dead || this.isOver()) return 0;
    const d = { src, tgt, card: opt.card, base };
    let dmg = (base + this.mod('atkAdd', 0, d)) * this.mod('atkMul', 1, d);
    dmg = Math.max(0, Math.floor(dmg * this.mod('defMul', 1, d)));
    const dealt = this.hit(src, tgt, dmg, { attack: true, card: opt.card });
    return dealt;
  }

  /** Raw damage (non-attack unless opt.attack). Goes through block unless pierce. */
  hit(src, tgt, dmg, opt = {}) {
    if (!tgt || tgt.dead || this.isOver()) return 0;
    dmg = Math.max(0, Math.floor(this.mod('incoming', dmg, { src, tgt, attack: !!opt.attack })));
    let rest = dmg, absorbed = false, spill = false;
    // Sable's Thralls stand in front of everything: they fall one by one before her Block, and her Block goes before her HP
    if (tgt.kind === 'p' && rest > 0 && this.char.absorb) {
      rest = this.char.absorb(this, rest, src, opt);
      absorbed = rest === 0; // the Thralls took all of it
      spill = rest > 0 && rest < dmg;
      if (this.isOver()) return 0;
    }
    if (!opt.pierce && rest > 0 && tgt.block > 0) {
      const b = Math.min(tgt.block, rest);
      tgt.block -= b; rest -= b;
      this.fx('blocked', { uid: tgt.uid, n: b, block: tgt.block });
      if (tgt.block === 0) this.emit('blockBroken', { who: tgt, src });
    }
    if (rest > 0) this.loseHp(tgt, rest, { src, attack: opt.attack, card: opt.card, quiet: false, spill });
    else this.fx('dmg', { uid: tgt.uid, n: 0, hp: tgt.hp, block: tgt.block, attack: !!opt.attack, absorbed, spill });
    if (opt.attack && src && src.uid && !this.isOver()) this.emit('attacked', { src, tgt, dmg, unblocked: rest, card: opt.card });
    return rest;
  }

  loseHp(tgt, n, opt = {}) {
    if (!tgt || tgt.dead || this.isOver() || n <= 0) return 0;
    n = Math.max(0, Math.floor(this.mod('hpLoss', n, { tgt, ...opt })));
    if (n <= 0) return 0;
    tgt.hp -= n;
    this.fx('dmg', { uid: tgt.uid, n, hp: Math.max(0, tgt.hp), block: tgt.block, attack: !!opt.attack, kind: opt.kind, spill: !!opt.spill });
    if (tgt.kind === 'p') { this.s.cnt.hpLostTurn += n; this.s.cnt.hpLostCombat += n; }
    this.emit('hpLost', { tgt, n, src: opt.src, attack: opt.attack, self: opt.self });
    if (tgt.hp <= 0) this.die(tgt, opt.src);
    return n;
  }

  heal(ent, n) {
    if (ent.dead || n <= 0) return 0;
    if (ent.kind === 'p') n = this.mod('heal', n, {});
    const before = ent.hp;
    ent.hp = Math.min(ent.maxHp, ent.hp + Math.floor(n));
    const g = ent.hp - before;
    if (g > 0) this.fx('heal', { uid: ent.uid, n: g, hp: ent.hp });
    return g;
  }

  die(ent, src) {
    if (ent.kind === 'p') {
      this.emit('playerDying', {});
      if (this.s.p.hp > 0) return;
      this.s.p.hp = 0;
      this.s.phase = 'lost';
      this.fx('die', { uid: 'p' });
      return;
    }
    if (ent.dead) return;
    const def = R.foe(ent.id);
    if (def.onDying) { def.onDying(this, ent); if (ent.hp > 0) return; }
    ent.hp = 0; ent.dead = true; ent.block = 0;
    this.s.cnt.foesKilled++;
    this.fx('die', { uid: ent.uid });
    const st = { ...ent.st };
    // dying foe's own hooks still see itself
    if (def.hooks && def.hooks.selfDied) def.hooks.selfDied(this, { foe: ent }, { owner: ent });
    this.emit('foeDied', { foe: ent, st, src });
    if (this.foes.length === 0 || this.foes.every((f) => f.minion && !R.foe(f.id).keepsFight)) {
      for (const f of this.foes) { f.dead = true; this.fx('die', { uid: f.uid }); }
      this.win();
    }
  }

  win() {
    if (this.isOver()) return;
    this.s.phase = 'won';
    this.emit('combatEnd', { won: true });
  }

  block(ent, n, opt = {}) {
    if (ent.dead) return 0;
    if (opt.card || opt.fromCard) {
      n = (n + this.mod('blkAdd', 0, { ent, card: opt.card })) * this.mod('blkMul', 1, { ent, card: opt.card });
    }
    n = Math.max(0, Math.floor(n));
    if (n <= 0) return 0;
    ent.block += n;
    this.fx('block', { uid: ent.uid, n, block: ent.block });
    this.emit('blockGained', { ent, n, card: opt.card });
    return n;
  }

  previewBlock(n) {
    n = (n + this.mod('blkAdd', 0, { ent: this.s.p, preview: true })) * this.mod('blkMul', 1, { ent: this.s.p, preview: true });
    return Math.max(0, Math.floor(n));
  }

  // ---------- statuses ----------
  apply(src, tgt, id, n) {
    if (!tgt || tgt.dead || n === 0 || this.isOver()) return 0;
    const def = R.status(id);
    if (n > 0) n = this.mod('statusGain', n, { src, tgt, id, def });
    if (n > 0 && def.kind === 'debuff' && this.has(tgt, 'sigil')) {
      tgt.st.sigil--; if (!tgt.st.sigil) delete tgt.st.sigil;
      this.fx('text', { uid: tgt.uid, msg: 'Negated', col: 'grey' });
      return 0;
    }
    if (n <= 0 && !(n < 0)) return 0;
    const before = tgt.st[id] || 0;
    let v = before + n;
    if (def.max) v = Math.min(def.max, v);
    if (v <= 0 && !def.canNegative) delete tgt.st[id]; else tgt.st[id] = v;
    const gained = v - before;
    this.fx('status', { uid: tgt.uid, id, n: gained, total: tgt.st[id] || 0 });
    if (gained !== 0) this.emit('statusApplied', { src, tgt, id, n: gained, total: tgt.st[id] || 0 });
    return gained;
  }

  /** Remove up to `amount` (or all) stacks; fires statusConsumed. Returns removed count. */
  consume(tgt, id, amount = Infinity, opt = {}) {
    if (!tgt) return 0;
    const have = tgt.st[id] || 0;
    const take = Math.min(have, amount);
    if (take <= 0) return 0;
    const keep = !opt.force && this.mod("keepConsumed", false, { tgt, id, n: take });
    if (!keep) { tgt.st[id] = have - take; if (!tgt.st[id]) delete tgt.st[id]; }
    this.fx('status', { uid: tgt.uid, id, n: -take, total: tgt.st[id] || 0, consumed: true });
    this.emit('statusConsumed', { tgt, id, n: take, card: opt.card });
    return take;
  }

  setStatus(tgt, id, n) { if (n <= 0) delete tgt.st[id]; else tgt.st[id] = n; this.fx('status', { uid: tgt.uid, id, n: 0, total: n }); }

  // ---------- energy ----------
  gainEnergy(n) { this.s.energy = Math.max(0, this.s.energy + n); if (n) this.fx('energy', { n, energy: this.s.energy }); }

  // ---------- piles ----------
  shuffleDiscard() {
    const s = this.s;
    if (!s.disc.length) return false;
    s.draw = rng.shuffle(this.rng, s.disc.concat(s.draw));
    s.disc = [];
    this.fx('shuffle', {});
    this.emit('shuffled', {});
    return true;
  }

  draw(n) {
    const s = this.s;
    const drawn = [];
    if (this.has(s.p, 'nodraw')) return drawn;
    for (let i = 0; i < n; i++) {
      if (s.hand.length >= MAX_HAND) break;
      if (!s.draw.length && !this.shuffleDiscard()) break;
      const c = s.draw.pop();
      s.hand.push(c);
      drawn.push(c);
      this.fx('draw', { u: c.u });
      const d = cardDef(c);
      if (d.onDraw) d.onDraw(this, c);
      this.emit('drawn', { card: c });
      if (this.isOver()) break;
    }
    return drawn;
  }

  /** Make a new card instance (not in the deck). */
  makeCard(id, opts = {}) {
    const c = { u: this.uid(), id, up: opts.up ? 1 : 0 };
    if (opts.f) c.f = opts.f;
    if (opts.tmp) c.tmp = opts.tmp;
    return c;
  }

  addCard(id, where = 'hand', opts = {}) {
    const c = typeof id === 'string' ? this.makeCard(id, opts) : id;
    const s = this.s;
    if (where === 'hand' && s.hand.length >= MAX_HAND) where = 'disc';
    if (where === 'hand') s.hand.push(c);
    else if (where === 'draw') s.draw.splice(rng.ri(this.rng, 0, s.draw.length), 0, c);
    else if (where === 'drawTop') s.draw.push(c);
    else if (where === 'disc') s.disc.push(c);
    else if (where === 'exh') s.exh.push(c);
    this.fx('addCard', { u: c.u, id: c.id, where });
    this.emit('cardCreated', { card: c, where });
    return c;
  }

  removeFrom(pile, c) { const a = this.s[pile]; const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); return i >= 0; }
  pileOf(c) { for (const k of ['hand', 'draw', 'disc', 'exh']) if (this.s[k].includes(c)) return k; return null; }
  findCard(u) { for (const k of ['hand', 'draw', 'disc', 'exh']) { const c = this.s[k].find((x) => x.u === u); if (c) return c; } return this.s.playing && this.s.playing.u === u ? this.s.playing : null; }

  exhaust(c) {
    const pile = this.pileOf(c);
    if (pile) this.removeFrom(pile, c);
    this.moveToExhaust(c);
  }
  moveToExhaust(c) {
    this.s.exh.push(c);
    this.s.cnt.exhausted++;
    this.fx('exhaust', { u: c.u });
    const d = cardDef(c);
    if (d.onExhaust) d.onExhaust(this, c);
    this.emit('exhausted', { card: c });
  }
  discard(c) {
    const pile = this.pileOf(c);
    if (pile === 'hand') this.removeFrom('hand', c);
    else if (pile) return;
    this.s.disc.push(c);
    this.fx('discard', { u: c.u });
    const d = cardDef(c);
    if (d.onDiscard) d.onDiscard(this, c);
    this.emit('discarded', { card: c });
  }

  // ---------- playing cards ----------
  cost(c) {
    const d = cardDef(c);
    if (d.cost === 'X') return 'X';
    let v = baseCost(c);
    if (d.costFn) v = d.costFn(this, c, v);
    if (c.tmp && c.tmp.cost !== undefined) v = c.tmp.cost;
    if (c.tmp && c.tmp.costMod) v += c.tmp.costMod;
    v = this.mod('cost', v, { card: c, def: d });
    return Math.max(0, v);
  }

  canPlay(c) {
    if (this.s.phase !== 'player' || this.pend) return false;
    const d = cardDef(c);
    if (d.unplayable) return false;
    const cost = this.cost(c);
    if (cost !== 'X' && cost > this.s.energy) return false;
    if (d.canPlay && !d.canPlay(this, c)) return false;
    if (this.char.canPlay && !this.char.canPlay(this, c, d)) return false;
    if (this.mod('blockPlay', false, { card: c, def: d })) return false;
    return true;
  }

  needsTarget(c) { const d = cardDef(c); return d.target === 'enemy'; }

  play(u, targetUid) {
    const s = this.s;
    const c = s.hand.find((x) => x.u === u);
    if (!c || !this.canPlay(c)) return false;
    const d = cardDef(c);
    let tgt = null;
    if (d.target === 'enemy') {
      tgt = targetUid ? this.ent(targetUid) : (this.foes.length === 1 ? this.foes[0] : null);
      if (!tgt || tgt.dead || tgt.kind !== 'f') return false;
      s.focus = tgt.uid;
    }
    let cost = this.cost(c);
    let x = 0;
    if (cost === 'X') { x = s.energy; cost = s.energy; }
    s.energy -= cost;
    if (d.hpCost) this.loseHp(s.p, d.hpCost, { self: true, kind: 'blood' });
    if (this.isOver()) return true;
    this.removeFrom('hand', c);
    s.playing = c;
    const V = cardVals(c);
    V.x = x + (x ? this.mod('xBonus', 0, {}) : 0);
    this.ctx = { card: c, def: d, tgt, V, cost };
    this.fx('play', { u: c.u, id: c.id, tgt: tgt && tgt.uid });
    this.emit('beforePlay', { card: c, def: d, tgt, cost });
    const reps = 1 + this.mod('replay', 0, { card: c, def: d });
    const finish = () => {
      s.cnt.combatCards++; s.cnt.turnCards++;
      if (d.type === 'attack') s.cnt.turnAtk++;
      if (d.type === 'skill') s.cnt.turnSkill++;
      if (d.type === 'power') s.cnt.turnPow++;
      s.playing = null;
      if (d.type === 'power') this.fx('power', { u: c.u });
      else if (d.exhaust || (c.tmp && c.tmp.exhaust) || this.mod('exhaustPlayed', false, { card: c, def: d })) this.moveToExhaust(c);
      else if (d.returnToHand) s.hand.push(c);
      else if (d.toDrawTop) s.draw.push(c);
      else s.disc.push(c);
      s.prevType = s.lastType; s.lastType = d.type;
      s.lastCard = { id: c.id, up: c.up, f: c.f };
      this.emit('cardPlayed', { card: c, def: d, tgt, cost, V });
      this.ctx = {};
    };
    this.runPlay(d, c, tgt, V, reps, finish);
    return true;
  }

  runPlay(d, c, tgt, V, reps, finish) {
    const self = this;
    function* all() {
      for (let i = 0; i < reps; i++) {
        if (self.isOver()) break;
        if (tgt && tgt.dead) { if (d.target === 'enemy') { tgt = self.randomFoe(); if (!tgt) break; } }
        const r = d.play ? d.play(self, c, tgt, V) : null;
        if (r && typeof r.next === 'function') yield* r;
      }
    }
    this.step(all(), finish);
  }

  step(gen, finish, answer) {
    let r = gen.next(answer);
    while (!r.done) {
      const req = r.value;
      const opts = this.pickOptions(req);
      if (!opts.length) { r = gen.next([]); continue; }
      if (req.auto || (!req.optional && opts.length <= (req.n || 1))) {
        r = gen.next(opts.slice(0, req.n || 1).map((c) => c.u)); continue;
      }
      this.pend = { req: { ...req, options: opts }, gen, finish };
      return;
    }
    this.pend = null;
    finish();
  }

  /** UI answers a pending pick with an array of card uids. */
  answer(uids) {
    if (!this.pend) return;
    const { gen, finish } = this.pend;
    this.pend = null;
    this.step(gen, finish, uids || []);
  }

  pickOptions(req) {
    let list;
    if (req.from === 'list') list = req.cards;
    else list = this.s[req.from] ? this.s[req.from].slice() : [];
    if (req.filter) list = list.filter((c) => req.filter(c, cardDef(c)));
    return list;
  }

  /** For use inside card generators: `const [u] = yield g.pick({...})` */
  pick(req) { return { n: 1, min: 1, ...req }; }

  // ---------- equipment ----------
  chargeEquip(evt, d) {
    for (const slot of ['weapon', 'armor', 'charm']) {
      const it = this.run.equip[slot];
      if (!it) continue;
      const def = R.equip(it.id);
      const ch = def.charge;
      if (!ch || ch.evt !== evt) continue;
      const cur = this.s.eq[slot] || 0;
      if (cur >= ch.max) continue;
      if (ch.when && !ch.when(this, d)) continue;
      this.s.eq[slot] = Math.min(ch.max, cur + (ch.amt ? ch.amt(this, d) : 1));
      if (this.s.eq[slot] >= ch.max) this.fx('eqReady', { slot });
    }
  }
  canUseEquip(slot) {
    const it = this.run.equip[slot];
    if (!it || this.s.phase !== 'player' || this.pend) return false;
    const def = R.equip(it.id);
    return def.charge && (this.s.eq[slot] || 0) >= def.charge.max;
  }
  useEquip(slot, targetUid) {
    if (!this.canUseEquip(slot)) return false;
    const def = R.equip(this.run.equip[slot].id);
    let tgt = null;
    if (def.activeTarget === 'enemy') {
      tgt = targetUid ? this.ent(targetUid) : (this.foes.length === 1 ? this.foes[0] : null);
      if (!tgt || tgt.dead) return false;
    }
    this.s.eq[slot] = 0;
    this.fx('equip', { slot, id: def.id });
    def.active(this, tgt);
    this.emit('equipUsed', { slot, def });
    return true;
  }

  // ---------- draughts ----------
  useDraught(i, targetUid) {
    const id = this.run.draughts[i];
    if (!id || this.s.phase !== 'player' || this.pend) return false;
    const def = R.draught(id);
    let tgt = null;
    if (def.target === 'enemy') {
      tgt = targetUid ? this.ent(targetUid) : (this.foes.length === 1 ? this.foes[0] : null);
      if (!tgt || tgt.dead) return false;
    }
    this.run.draughts.splice(i, 1);
    this.fx('draught', { id });
    const r = def.use(this, tgt);
    this.emit('draughtUsed', { def });
    if (r && typeof r.next === 'function') this.step(r, () => {});
    return true;
  }

  // ---------- character actions (flip, reroll…) ----------
  charAction(name, arg) {
    const a = this.char.actions && this.char.actions[name];
    if (!a || this.s.phase !== 'player' || this.pend) return false;
    return a(this, arg);
  }
}
