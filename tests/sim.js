// Auto-player: runs whole runs with a simple greedy bot to catch crashes and gauge balance.
import { setNamespace } from '../js/core/save.js';
import '../js/content/index.js';
import { R, cardDef } from '../js/engine/registry.js';
import * as Run from '../js/run/run.js';
import { G } from '../js/run/run.js';
import { Battle } from '../js/engine/battle.js';

setNamespace('sim:');
const out = [];
const log = (...a) => { out.push(a.join(' ')); };

// ---------- smart bot: one-step lookahead on a cloned battle ----------
export const BOT = { mode: 'smart' };
export const FIGHTS = [];
function incoming(b) {
  let n = 0;
  for (const f of b.foes) for (const it of b.intent(f)) if (it.t === 'atk') n += it.v * (it.hits || 1);
  return n;
}
function debuffStacks(ent) { let n = 0; for (const [k, v] of Object.entries(ent.st || {})) { if (R.has('status', k) && R.status(k).kind === 'debuff' && v > 0) n += Math.min(v, 12); } return n; }
function buffStacks(ent) { let n = 0; for (const [k, v] of Object.entries(ent.st || {})) { if (R.has('status', k) && R.status(k).kind === 'buff' && v > 0) n += Math.min(v, 12); } return n; }
function value(b) {
  if (b.isOver && b.isOver()) return b.p.hp > 0 ? 1e6 + b.p.hp * 10 : -1e6;
  const inc = incoming(b);
  let v = b.p.hp * 2.2 - Math.max(0, inc - b.p.block) * 2;
  for (const f of b.s.foes) v -= f.dead ? -25 : f.hp * 1 + debuffStacks(f) * -1.4;
  v += buffStacks(b.p) * 2.2;
  v += b.s.hand.length * 0.5;
  const m = b.p.mech || {};
  v += (m.thralls ? m.thralls.length * 3 : 0) + (m.refl || 0) * 0.6 + (m.omens || 0) * 0.5;
  return v;
}
function clone(b) { const c = new Battle(structuredClone(b.run), structuredClone(b.s)); return c; }
function resolvePend(b) { let g = 0; while (b.pend && g++ < 10) { const o = b.pend.req.options; b.answer(o.slice(0, b.pend.req.n || 1).map((c) => c.u)); } }
function tryCard(b, c, tgt) {
  try { const x = clone(b); x.play(c.u, tgt); resolvePend(x); x.takeFx && x.takeFx(); return value(x) + (cardDef(c).type === 'power' ? Math.max(0, 8 - b.s.turn * 2) : 0); } catch (e) { return -Infinity; }
}
// Plan the whole turn: beam search over play sequences; each line is judged after the enemy turn runs on a clone.
function endValue(y) {
  if (y.isOver()) return value(y);
  const z = clone(y);
  try { z.endTurn(); resolvePend(z); z.takeFx && z.takeFx(); } catch (e) { return value(y) - 50; }
  if (z.isOver()) return value(z);
  // after the enemy acted: hp lost is real now; next intent counts half
  let v = z.p.hp * 3 - Math.max(0, incoming(z) - z.p.block) * 0.6;
  for (const f of z.s.foes) v -= f.dead ? -25 : f.hp + debuffStacks(f) * -1.2;
  v += buffStacks(z.p) * 2;
  const m = z.p.mech || {};
  v += (m.thralls ? m.thralls.length * 3 : 0) + (m.refl || 0) * 0.6 + (m.omens || 0) * 0.5;
  return v;
}
export const PLAN = { beam: 5, depth: 7 };
function planTurn(b) {
  const root = { x: b, seq: [] };
  let best = { seq: [], v: endValue(b) };
  let beam = [root];
  for (let d = 0; d < PLAN.depth && beam.length; d++) {
    const next = [], seen = new Set();
    for (const node of beam) {
      const x = node.x;
      for (const c of x.s.hand) {
        if (!x.canPlay(c)) continue;
        const tgts = x.needsTarget(c) ? x.foes.map((f) => f.uid) : [x.foes[0] && x.foes[0].uid];
        for (const t of tgts) {
          const key = node.seq.map((q) => q[2]).concat(c.id + '>' + t).sort().join('|');
          if (seen.has(key)) continue; seen.add(key);
          let y;
          try { y = clone(x); y.play(c.u, t); resolvePend(y); y.takeFx && y.takeFx(); } catch (e) { continue; }
          const pow = cardDef(c).type === 'power' ? Math.max(0, 10 - b.s.turn * 2) : 0;
          next.push({ x: y, seq: [...node.seq, [c.u, t, c.id + '>' + t]], h: value(y) + pow + (node.pow || 0), pow: (node.pow || 0) + pow });
        }
      }
    }
    next.sort((a, c) => c.h - a.h);
    beam = next.slice(0, PLAN.beam);
    for (const n of beam) { const v = endValue(n.x) + n.pow; if (v > best.v) best = { seq: n.seq, v }; if (n.x.isOver()) beam = beam.filter((q) => q !== n); }
  }
  return best.seq;
}
export function botTurn(b) {
  let guard = 0;
  if (b.char.id === 'twiceborn' && b.p.mech.refl > 0) { const c = b.s.hand.find((x) => R.card(x.id).faces && Math.random() < 0.3); if (c) b.charAction('flip', c.u); }
  if (b.char.id === 'diviner' && b.p.mech.omens > 0) { const d = b.p.mech.dice.find((x) => x.v <= 2); if (d) b.charAction('reroll', d.id); }
  for (const slot of ['weapon', 'armor', 'charm']) if (b.canUseEquip(slot)) b.useEquip(slot, b.foes[0] && b.foes[0].uid);
  if (BOT.mode === 'smart') {
    const seq = planTurn(b);
    for (const [u, t] of seq) {
      if (b.isOver() || b.s.phase !== 'player') return;
      if (b.pend) resolvePend(b);
      const c = b.s.hand.find((x) => x.u === u);
      if (!c || !b.canPlay(c)) break;
      b.play(u, b.foes.some((f) => f.uid === t) ? t : b.foes[0] && b.foes[0].uid);
    }
    if (b.pend) resolvePend(b);
    if (b.s.phase === 'player' && !b.isOver()) b.endTurn();
    return;
  }
  while (b.s.phase === 'player' && guard++ < 60) {
    if (b.pend) { resolvePend(b); continue; }
    const playable = b.s.hand.filter((c) => b.canPlay(c));
    if (!playable.length) break;
    playable.sort((a, c) => score(b, c) - score(b, a));
    const tgt = b.foes.slice().sort((x, y) => x.hp - y.hp)[0];
    b.play(playable[0].u, tgt && tgt.uid);
    if (b.isOver()) return;
  }
  if (b.s.phase === 'player' && !b.pend) b.endTurn();
}
const RARITY = { starter: 0, common: 1, uncommon: 2, rare: 3.2 };
function pickCard(opts, deckSize) {
  if (BOT.mode !== 'smart') return Math.random() < 0.85 ? Math.floor(Math.random() * opts.length) : -1;
  let bi = -1, bv = deckSize > 22 ? 2.6 : deckSize > 16 ? 1.6 : 0.5;
  opts.forEach((c, i) => { const d = R.card(c.id); let v = (RARITY[d.rarity] || 1) + (d.type === 'power' ? 0.8 : 0) + Math.random() * 0.8; if (d.char === 'curse' || d.char === 'status') v = -9; if (v > bv) { bv = v; bi = i; } });
  return bi;
}
function score(b, c) {
  const d = cardDef(c);
  let s = Math.random();
  if (d.type === 'power') s += 3;
  if (d.type === 'attack') s += 1.2;
  const cost = b.cost(c); if (cost === 0) s += 0.5;
  return s;
}

export function simRun(charId, vigil = 0, god = false) {
  Run.newRun(charId, vigil, []);
  if (god) { G.run.maxHp = G.run.hp = 5000; }
  Run.beginAct();
  let steps = 0;
  while (steps++ < 4000) {
    const r = G.run, s = r.screen;
    if (s.type === 'death') return { won: false, act: r.act, floor: r.stats.floors, hp: 0, cause: G.lastFoes };
    if (s.type === 'victory') return { won: true, act: r.act, floor: r.stats.floors, hp: r.hp };
    if (s.type === 'actIntro') Run.beginAct();
    else if (s.type === 'map') { const av = Run.available(); const pref = av.find((n) => n.type === 'rest' && r.hp < r.maxHp * 0.5) || av.find((n) => n.type === 'elite' && r.hp > r.maxHp * 0.7) || av[Math.floor(Math.random() * av.length)]; Run.enterNode(pref); }
    else if (s.type === 'combat') {
      G.lastFoes = G.battle.s.foes.map((f) => f.id).join('+');
      const rec = { ch: charId, act: r.act, kind: G.battle.s.kind, foes: G.lastFoes, hp0: r.hp, max: r.maxHp, deck: r.deck.length, relics: (r.relics || []).length };
      let turns = 0;
      while (!G.battle.isOver() && turns++ < 80) { botTurn(G.battle); Run.afterAction(); if (!G.battle) break; }
      rec.turns = turns; rec.won = G.run.screen.type !== "death" && (!G.battle || G.battle.p.hp > 0); rec.hp1 = G.battle ? G.battle.p.hp : r.hp; rec.left = G.battle ? G.battle.s.foes.reduce((a, f) => a + (f.dead ? 0 : f.hp), 0) : 0; FIGHTS.push(rec);
      if (G.battle && !G.battle.isOver()) { return { won: false, stuck: true, act: r.act, floor: r.stats.floors, cause: G.lastFoes }; }
      if (G.battle) Run.afterAction();
    }
    else if (s.type === 'reward') {
      s.items.forEach((it, i) => { if (it.t === 'cards') Run.claim(i, pickCard(it.options, r.deck.length)); else if (it.t === 'bossRelic') Run.claim(i, 0); else Run.claim(i); });
      Run.leaveReward();
    }
    else if (s.type === 'rest') { if (r.hp < r.maxHp * 0.6) Run.rest('mend'); else Run.rest('hone'); if (G.run.screen.type === 'rest') Run.proceed(); }
    else if (s.type === 'pick') { const opts = Run.pickable(s.mode); Run.confirmPick(opts.slice(0, s.n).map((c) => c.u)); }
    else if (s.type === 'offer') Run.takeOffer(0);
    else if (s.type === 'shop') { const st = s.stock; st.cards.forEach((c, i) => { if (Math.random() < 0.3) Run.buy('cards', i); }); st.relics.forEach((c, i) => Run.buy('relics', i)); Run.leaveShop(); }
    else if (s.type === 'treasure') { Run.openTreasure(); Run.proceed(); }
    else if (s.type === 'event') { const ev = R.event(s.id); const p = ev.pages[s.page]; const ok = p.choices.map((c, i) => [c, i]).filter(([c]) => !c.cond || c.cond(r, Run.eventApi())); Run.chooseEvent(ok[Math.floor(Math.random() * ok.length)][1]); }
    else throw new Error('unknown screen ' + s.type);
  }
  return { won: false, stuck: true, screen: G.run.screen.type };
}

export function batch(n = 10, god = false, chars = ['hexwife', 'bellmonk', 'gravecaller', 'twiceborn', 'diviner']) {
  const res = {};
  for (const ch of chars) {
    res[ch] = { runs: 0, wins: 0, acts: [0, 0, 0, 0, 0], errors: [], stuck: 0, deaths: {} };
    for (let i = 0; i < n; i++) {
      try {
        const r = simRun(ch, 0, god);
        res[ch].runs++; if (r.won) res[ch].wins++; res[ch].acts[r.act]++;
        if (r.stuck) res[ch].stuck++;
        if (!r.won && r.cause) res[ch].deaths[r.cause] = (res[ch].deaths[r.cause] || 0) + 1;
      } catch (e) { res[ch].errors.push(String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); }
    }
  }
  return res;
}
window.sim = { simRun, batch, G, Run, R };

/** Per act/fight-kind loss rates + per-character win rates. */
export function balance(n = 8, chars) {
  FIGHTS.length = 0;
  const r = batch(n, false, chars);
  const g = {};
  for (const f of FIGHTS) {
    const k = `A${f.act} ${f.kind}`;
    const x = (g[k] = g[k] || { n: 0, lost: 0, dmg: 0, hp0: 0, turns: 0, deck: 0 });
    x.n++; if (!f.won) x.lost++; x.dmg += Math.max(0, f.hp0 - f.hp1); x.hp0 += f.hp0 / f.max; x.turns += f.turns; x.deck += f.deck;
  }
  const rows = Object.entries(g).sort().map(([k, x]) => `${k}: n${x.n} lost ${x.lost} (${Math.round((100 * x.lost) / x.n)}%) avgDmg ${(x.dmg / x.n).toFixed(1)} hpIn ${Math.round((100 * x.hp0) / x.n)}% turns ${(x.turns / x.n).toFixed(1)} deck ${(x.deck / x.n).toFixed(1)}`);
  let w = 0, tot = 0; const per = [];
  for (const [k, v] of Object.entries(r)) { w += v.wins; tot += v.runs; per.push(`${k} ${v.wins}/${v.runs} reached ${v.acts.join(',')}${v.errors.length ? ' ERR ' + v.errors[0] : ''}${v.stuck ? ' stuck ' + v.stuck : ''}`); }
  const deaths = {}; for (const f of FIGHTS) if (!f.won) deaths[f.foes] = (deaths[f.foes] || 0) + 1;
  return rows.join('\n') + '\n' + per.join('\n') + `\nTOTAL ${w}/${tot}\nkillers: ` + Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join('×')).join(' ');
}
window.sim.balance = balance;
