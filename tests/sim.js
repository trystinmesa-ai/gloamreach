// Auto-player: runs whole runs with a simple greedy bot to catch crashes and gauge balance.
import { setNamespace } from '../js/core/save.js';
import '../js/content/index.js';
import { R, cardDef } from '../js/engine/registry.js';
import * as Run from '../js/run/run.js';
import { G } from '../js/run/run.js';

setNamespace('sim:');
const out = [];
const log = (...a) => { out.push(a.join(' ')); };

function botTurn(b) {
  let guard = 0;
  while (b.s.phase === 'player' && guard++ < 60) {
    if (b.pend) { const o = b.pend.req.options; b.answer(o.slice(0, b.pend.req.n || 1).map((c) => c.u)); continue; }
    // character actions
    if (b.char.id === 'twiceborn' && b.p.mech.refl > 0) { const c = b.s.hand.find((x) => R.card(x.id).faces && Math.random() < 0.3); if (c) b.charAction('flip', c.u); }
    if (b.char.id === 'diviner' && b.p.mech.omens > 0) { const d = b.p.mech.dice.find((x) => x.v <= 2); if (d) b.charAction('reroll', d.id); }
    for (const slot of ['weapon', 'armor', 'charm']) if (b.canUseEquip(slot)) b.useEquip(slot, b.foes[0] && b.foes[0].uid);
    const playable = b.s.hand.filter((c) => b.canPlay(c));
    if (!playable.length) break;
    // prefer powers, then attacks if enemies attacking low, else random
    playable.sort((a, c) => score(b, c) - score(b, a));
    const c = playable[0];
    const tgt = b.foes.slice().sort((x, y) => x.hp - y.hp)[0];
    b.play(c.u, tgt && tgt.uid);
    if (b.isOver()) return;
  }
  if (b.s.phase === 'player' && !b.pend) b.endTurn();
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
      let turns = 0;
      while (!G.battle.isOver() && turns++ < 80) { botTurn(G.battle); Run.afterAction(); if (!G.battle) break; }
      if (G.battle && !G.battle.isOver()) { return { won: false, stuck: true, act: r.act, floor: r.stats.floors, cause: G.lastFoes }; }
      if (G.battle) Run.afterAction();
    }
    else if (s.type === 'reward') {
      s.items.forEach((it, i) => { if (it.t === 'cards') Run.claim(i, Math.random() < 0.85 ? Math.floor(Math.random() * it.options.length) : -1); else if (it.t === 'bossRelic') Run.claim(i, 0); else Run.claim(i); });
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
