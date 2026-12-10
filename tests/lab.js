// Balance lab worker: plays whole runs headlessly. Started by tests/lab.html; never touches real saves.
const mem = new Map();
self.window = self;
self.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
const { setNamespace } = await import('../js/core/save.js');
await import('../js/content/index.js');
const { R, cardDef } = await import('../js/engine/registry.js');
const Run = await import('../js/run/run.js');
const { Battle } = await import('../js/engine/battle.js');
const { getMeta } = await import('../js/core/meta.js');
const rng = await import('../js/core/rng.js');
const G = Run.G;
setNamespace('lab:');

// ---------- fast copies ----------
function copy(x) {
  if (x === null || typeof x !== 'object') return x;
  if (Array.isArray(x)) { const a = new Array(x.length); for (let i = 0; i < x.length; i++) a[i] = copy(x[i]); return a; }
  const o = {}; for (const k in x) o[k] = copy(x[k]); return o;
}
function clone(b) {
  const r = b.run;
  const run = { char: r.char, vigil: r.vigil, omens: r.omens, gold: r.gold, deck: r.deck, relics: copy(r.relics), equip: r.equip, draughts: r.draughts.slice() };
  return new Battle(run, copy(b.s));
}
const pickN = (o, n) => { // give up the worst card
  const v = (c) => { const d = R.card(c.id); return d.type === 'curse' || d.type === 'status' ? -5 : (RAR[d.rarity] || 0); };
  return o.slice().sort((a, c) => v(a) - v(c)).slice(0, n).map((c) => c.u);
};
function resolve(b) { let g = 0; while (b.pend && g++ < 10) { const q = b.pend.req, n = q.n || 1; const o = /Exhaust/.test(q.prompt || '') ? pickN(q.options, n) : pickN(q.options, q.options.length).reverse().slice(0, n); b.answer(o); } }

// ---------- judging a position ----------
function incoming(b) { let n = 0; for (const f of b.foes) for (const it of b.intent(f)) if (it.t === 'atk') n += it.v * (it.hits || 1); return n; }
const W = { might: 5, ward: 4, hex: 4.5, wither: 1.2, feeble: 4, exposed: 5, bleed: 2, cadence: 1.6, radiance: 1.8, penance: 1, thorns: 3, shroud: 5, sigil: 3, brittle: 3, dread: 3, drain: 6, insight: 3, surge: 5, veil: 10, ritual: 7, enrage: 3, regrowth: 3 };
function sts(ent, mul) {
  let n = 0;
  for (const k in ent.st) { const v = ent.st[k]; if (!R.has('status', k)) continue; const d = R.status(k); const w = d.power ? 9 : (W[k] ?? 1.5); n += (d.kind === 'debuff' ? -1 : 1) * w * Math.sign(v) * Math.min(Math.abs(v), d.power ? 3 : 25); }
  return n * mul;
}
function judge(b, hpW) {
  if (b.s.phase === 'won') return 5e4 + b.p.hp * hpW;
  if (b.s.phase === 'lost') return -1e6;
  let v = b.p.hp * hpW - Math.max(0, incoming(b) - b.p.block) * hpW * 0.35;
  for (const f of b.s.foes) { if (f.dead) { if (!f.minion) v += 14; else v += 5; } else v += -f.hp * 1.05 + sts(f, -0.55) - (f.block || 0) * 0.2; }
  v += sts(b.p, 1);
  const m = b.p.mech || {};
  if (m.thralls) for (const t of m.thralls) v += t.atk * 2.2 + Math.min(12, t.hp) * 0.5;
  v += (m.refl || 0) * 1.2 + (m.omens || 0) * 1;
  for (const c of b.s.hand) { const t = R.card(c.id).type; v += t === 'curse' || t === 'status' ? -2 : 0; }
  return v;
}
function judgeEnd(y, hpW) {
  if (y.isOver()) return judge(y, hpW);
  const z = clone(y);
  try { z.endTurn(); resolve(z); } catch (e) { return judge(y, hpW) - 50; }
  return judge(z, hpW);
}
// ---------- planning a turn ----------
export const P = { beam: 4, depth: 9 };
function moves(b, pots) {
  const out = [], seen = new Set();
  for (const c of b.s.hand) {
    if (!b.canPlay(c)) continue;
    const k0 = c.id + (c.up || 0) + (c.f || 0) + JSON.stringify(c.tmp || 0);
    if (seen.has(k0)) continue; seen.add(k0);
    const t = b.needsTarget(c) ? b.foes.map((f) => f.uid) : [null];
    for (const u of t) out.push({ k: 'play', u: c.u, t: u, key: k0 + u, pow: cardDef(c).type === 'power' });
  }
  if (b.char.id === 'twiceborn') { const fs = new Set(); for (const c of b.s.hand) { if (!R.card(c.id).faces || fs.has(c.id + c.f)) continue; fs.add(c.id + c.f); if (b.p.mech.refl > 0 || b.s.flags.freeFlips > 0) out.push({ k: 'flip', u: c.u, key: 'F' + c.id + c.f }); } }
  if (b.char.id === 'diviner' && b.p.mech.omens > 0) { const ds = b.p.mech.dice; if (ds.length) { const lo = ds.reduce((a, x) => (x.v < a.v ? x : a)); if (lo.v <= 3) out.push({ k: 'reroll', u: lo.id, key: 'R' + lo.id + lo.v }); } }
  for (const slot of ['weapon', 'armor', 'charm']) if (b.canUseEquip(slot)) out.push({ k: 'eq', slot, t: b.foes[0] && b.foes[0].uid, key: 'E' + slot });
  if (pots) b.run.draughts.forEach((id, i) => { const d = R.draught(id); out.push({ k: 'pot', i, t: d.target === 'enemy' ? b.foes.slice().sort((x, y) => y.hp - x.hp)[0].uid : null, key: 'P' + id, cost: pots }); });
  return out;
}
function doMove(b, m) {
  let ok;
  if (m.k === 'play') ok = b.play(m.u, m.t);
  else if (m.k === 'flip') ok = b.charAction('flip', m.u);
  else if (m.k === 'reroll') ok = b.charAction('reroll', m.u);
  else if (m.k === 'eq') ok = b.useEquip(m.slot, m.t);
  else ok = b.useDraught(m.i, m.t);
  resolve(b); b.fxq.length = 0;
  return ok;
}
function plan(b, hpW, pots) {
  const root = clone(b);
  // no peeking: the plan sees a different shuffle and different dice than the real fight
  rng.shuffle({ s: (Math.random() * 1e9) | 0 }, root.s.draw); root.s.rng = { s: (Math.random() * 1e9) | 0 };
  let best = { seq: [], v: judgeEnd(root, hpW) };
  let beam = [{ x: root, seq: [], add: 0 }];
  for (let d = 0; d < P.depth && beam.length; d++) {
    const next = [], seen = new Set();
    for (const n of beam) {
      if (n.x.isOver()) continue;
      for (const m of moves(n.x, pots)) {
        const key = n.seq.map((s) => s.key).concat(m.key).sort().join('|');
        if (seen.has(key)) continue; seen.add(key);
        const y = clone(n.x);
        try { if (!doMove(y, m)) continue; } catch (e) { continue; }
        const add = n.add + (m.pow ? Math.max(0, 12 - b.s.turn * 2) : 0) - (m.cost || 0);
        next.push({ x: y, seq: [...n.seq, m], add, h: judge(y, hpW) + y.p.block * 0.8 * (incoming(y) > y.p.block ? 1 : 0.2) + add + y.s.energy * 1.5 + (y.p.mech && y.p.mech.dice ? y.p.mech.dice.reduce((a, d) => a + d.v, 0) * 0.9 : 0) });
      }
    }
    next.sort((a, c) => c.h - a.h);
    beam = next.slice(0, P.beam);
    for (const n of beam) { const v = judgeEnd(n.x, hpW) + n.add; if (v > best.v) best = { seq: n.seq, v }; }
  }
  return best.seq;
}
let PLAYS = null; // what each card really did: 'id|act' -> [plays, damage, biggest hit, energy]
const pool_ = (b) => b.s.foes.reduce((a, f) => a + (f.dead ? 0 : Math.max(0, f.hp) + f.block), 0);
let SKILL = 1; // 1 = careful, 0 = plays whatever looks fun
function turn(b, pots) {
  if (!SKILL) { let g = 0; while (b.s.phase === 'player' && g++ < 30) { const ms = moves(b, 0).filter((m) => m.k === 'play'); if (!ms.length) break; doMove(b, ms[Math.floor(Math.random() * ms.length)]); } if (b.s.phase === 'player') b.endTurn(); resolve(b); b.fxq.length = 0; return; }
  for (let g = 0; g < 14 && b.s.phase === 'player'; g++) {
    const hpW = b.s.kind === 'boss' ? 1.9 : 2.8;
    const seq = plan(b, hpW, pots);
    if (!seq.length) break;
    let re = false;
    for (const m of seq) {
      const n0 = b.s.hand.length;
      if (b.s.phase !== 'player') return;
      const c0 = m.k === 'play' && b.s.hand.find((x) => x.u === m.u), hp0 = c0 && pool_(b), en0 = b.s.energy;
      if (!doMove(b, m)) { re = true; break; }
      if (c0 && PLAYS) { const k = c0.id + (c0.f ? ':1' : '') + (c0.up ? '+' : '') + '|' + G.run.act, p = (PLAYS[k] ||= [0, 0, 0, 0]), d = Math.max(0, hp0 - pool_(b)); p[0]++; p[1] += d; p[2] = Math.max(p[2], d); p[3] += en0 - b.s.energy; }
      if (b.s.hand.length > n0 - 1 || m.k === 'reroll') { re = true; break; } // new cards: think again
    }
    if (!re) break;
  }
  if (b.s.phase === 'player') { b.endTurn(); resolve(b); }
  b.fxq.length = 0;
}

// ---------- building a deck ----------
const RAR = { starter: 0, common: 1, uncommon: 1.7, rare: 2.4 };
let LIFT = {}; // learned value of each card
let DRAFT = 'smart';
function cardWorth(c, deck) {
  const d = R.card(c.id);
  if (d.type === 'curse' || d.type === 'status') return -9;
  let v = LIFT[c.id] !== undefined ? LIFT[c.id] : RAR[d.rarity] || 1;
  const same = deck.filter((x) => x.id === c.id).length;
  v -= same * (d.type === 'power' ? 1.2 : 0.5);
  if (c.up) v += 0.6;
  return v;
}
function chooseCard(opts, deck) {
  if (DRAFT === 'random') return Math.random() < 0.75 ? Math.floor(Math.random() * opts.length) : -1;
  let bi = -1, bv = deck.length > 26 ? 2.4 : deck.length > 20 ? 1.5 : deck.length > 15 ? 0.8 : -0.5;
  opts.forEach((c, i) => { const v = cardWorth(c, deck) + (Math.random() - 0.5) * 0.4; if (v > bv) { bv = v; bi = i; } });
  return bi;
}
function nodeWorth(n, r) {
  const f = r.hp / r.maxHp;
  if (DRAFT === 'random') return Math.random();
  switch (n.type) {
    case 'elite': return f > 0.75 ? (r.deck.filter((c) => !/starter/.test(R.card(c.id).rarity)).length >= 4 ? 3.2 : 0.5) : f > 0.55 ? 0.6 : -4;
    case 'rest': return f < 0.5 ? 5 : f < 0.75 ? 2.6 : 2;
    case 'shop': return r.gold > 180 ? 3 : r.gold > 90 ? 1.8 : 0.6;
    case 'event': return 1.5; case 'shrine': return 2.4; case 'treasure': return 2;
    case 'fight': return f > 0.5 ? 1.6 : 0.2;
    default: return 0;
  }
}
function route(r) { // look ahead down every road
  const av = Run.available();
  if (av.length === 1 || av[0].boss) return av[0];
  const map = r.map, at = (a, c) => map.nodes[a + ',' + c];
  const look = (n, d) => { if (!n) return 0; let v = nodeWorth(n, r); if (d > 0 && n.next && n.next.length) v += 0.8 * Math.max(...n.next.map((c) => look(at(n.r + 1, c), d - 1))); return v; };
  return av.map((n) => [n, look(n, 4) + Math.random() * 0.3]).sort((a, b) => b[1] - a[1])[0][0];
}

// ---------- a whole run ----------
export function play(ch, vigil, opt = {}) {
  const rec = { ch, vigil, picks: [], relics: [], fights: [], won: false };
  PLAYS = rec.plays = {};
  Run.newRun(ch, vigil, opt.omens || []);
  let steps = 0;
  while (steps++ < 600) {
    const r = G.run, s = r.screen;
    if (s.type === 'death' || s.type === 'victory') break;
    if (s.type === 'actIntro') { Run.beginAct(); rec['hpAct' + r.act] = r.hp / r.maxHp; rec['deckAct' + r.act] = r.deck.length; }
    else if (s.type === 'map') Run.enterNode(route(r));
    else if (s.type === 'combat') {
      const b = G.battle, f = { act: r.act, kind: b.s.kind, foes: b.s.foes.map((x) => x.id).sort().join('+'), hp0: r.hp, max: r.maxHp, floor: r.stats.floors };
      let t = 0;
      while (!b.isOver() && t++ < 60) turn(b, r.draughts.length && SKILL ? (b.s.kind === 'boss' ? 6 : b.s.kind === 'elite' ? 16 : r.hp < r.maxHp * 0.3 ? 18 : 0) : 0);
      f.turns = t; f.hp1 = b.p.hp; f.won = b.s.phase === 'won'; rec.fights.push(f);
      if (!b.isOver()) { b.p.hp = 0; b.s.phase = 'lost'; f.stuck = 1; }
      Run.afterAction();
    }
    else if (s.type === 'reward') {
      s.items.forEach((it, i) => {
        if (it.t === 'cards') { const k = chooseCard(it.options, r.deck); rec.picks.push({ o: it.options.map((c) => c.id), k: k < 0 ? null : it.options[k].id, a: r.act }); if (k >= 0) Run.claim(i, k); }
        else if (it.t === 'bossRelic') { const k = Math.floor(Math.random() * it.options.length); rec.relics.push(it.options[k]); Run.claim(i, k); }
        else { if (it.t === 'relic') rec.relics.push(it.id); Run.claim(i); }
      });
      Run.leaveReward();
    }
    else if (s.type === 'rest') { const f = r.hp / r.maxHp, last = r.pos && r.pos.r === r.map.rows - 1; if (!s.done) Run.rest(f < (last ? 0.72 : 0.6) && Run.restHealAmount() > 0 ? 'mend' : 'hone'); if (G.run.screen.type === 'rest') Run.proceed(); }
    else if (s.type === 'pick') {
      const o = Run.pickable(s.mode);
      const w = (c) => { const d = R.card(c.id); if (d.type === 'curse') return -9; return cardWorth(c, []) + (d.rarity === 'starter' ? -1 : 0); };
      const sorted = o.slice().sort((a, b) => w(b) - w(a));
      const list = ['remove', 'transform', 'removeCurse'].includes(s.mode) ? sorted.reverse() : sorted;
      Run.confirmPick(list.slice(0, s.n).map((c) => c.u));
    }
    else if (s.type === 'offer') { const k = chooseCard(s.cards, r.deck); Run.takeOffer(k); }
    else if (s.type === 'shop') {
      const st = s.stock, curse = r.deck.some((c) => R.card(c.id).type === 'curse');
      if (DRAFT !== 'random' && !st.remove.used && r.gold >= st.remove.price && (curse || (r.deck.filter((c) => R.card(c.id).rarity === 'starter').length > 4 && Math.random() < 0.6))) { Run.buy('remove'); continue; }
      st.relics.forEach((x, i) => { if (!x.sold && r.gold >= x.price) { rec.relics.push(x.id); Run.buy('relics', i); } });
      st.cards.forEach((c, i) => { if (!c.sold && r.gold >= c.price && cardWorth(c.card, r.deck) > 1.6) Run.buy('cards', i); });
      st.draughts.forEach((x, i) => { if (!x.sold && r.gold >= x.price + 30) Run.buy('draughts', i); });
      Run.leaveShop();
    }
    else if (s.type === 'treasure') { Run.openTreasure(); rec.relics.push(s.relic); Run.proceed(); }
    else if (s.type === 'event') {
      const p = Run.eventPage(s);
      let ok = p.choices.map((c, i) => [c, i]).filter(([c]) => !c.cond || c.cond(r, Run.eventApi()));
      if (DRAFT !== 'random') { if (r.hp < r.maxHp * 0.5) ok = ok.filter(([c]) => !/Lose \d+ HP|elite|fight/i.test(c.desc || '')).length ? ok.filter(([c]) => !/Lose \d+ HP|elite|fight/i.test(c.desc || '')) : ok; const good = ok.filter(([c]) => (c.desc || '') && !/curse|Regret|Dread|Rot|Doubt/i.test(c.desc)); if (good.length) ok = good; }
      Run.chooseEvent(ok[Math.floor(Math.random() * ok.length)][1]);
    } else throw new Error('screen ' + s.type);
  }
  const r = G.run;
  rec.won = r.screen.type === 'victory'; rec.act = r.act; rec.floors = r.stats.floors; rec.deck = r.deck.map((c) => c.id); rec.allRelics = r.relics.map((x) => x.id);
  if (steps >= 600) rec.stuck = r.screen.type;
  const lf = rec.fights[rec.fights.length - 1];
  rec.killer = rec.won ? null : lf && lf.foes;
  return rec;
}

self.onmessage = (e) => {
  const { id, ch, vigil, omens, skill, draft, lift, bond, beam } = e.data;
  SKILL = skill ?? 1; DRAFT = draft || 'smart'; LIFT = lift || {}; if (beam) P.beam = beam;
  getMeta().bond = bond === 0 ? {} : { hexwife: 999, bellmonk: 999, gravecaller: 999, twiceborn: 999, diviner: 999 };
  let out;
  try { out = play(ch, vigil || 0, { omens }); } catch (err) { out = { ch, error: String((err && err.stack) || err).slice(0, 500) }; }
  postMessage({ id, out });
};
postMessage({ ready: 1 });
