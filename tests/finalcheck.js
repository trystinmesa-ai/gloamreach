// Whole-game check through the real interface: every fight and enemy move, every event choice, save-and-reopen on every screen.
await import('/tests/dbg.js');
const bot = await import('/tests/uibot.js'), { ACTS } = await import('/js/content/acts.js');
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], G = window.gloam.G;
const errs = []; window.__errs = errs;
const ce = console.error;
console.error = (...a) => { errs.push((window.__cur || '') + ' ' + a.map((x) => (x && x.message) || x).join(' ').slice(0, 160)); ce(...a); };
addEventListener('unhandledrejection', (e) => errs.push((window.__cur || '') + ' rej ' + (e.reason && e.reason.message)));
const until = async (f, ms = 9000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await wait(15); } return false; };
const HERO = ['hexwife', 'bellmonk', 'gravecaller', 'twiceborn', 'diviner'];
const fresh = (ch, act) => { Run.abandonSave(); Run.newRun(ch, 0, []); const r = Run.G.run; r.act = act; Run.beginAct(); r.pos = null; r.gold = 300; r.hp = 50; G.battle = null; return r; };
const still = () => { if (window.__still) return; window.__still = document.createElement('style'); window.__still.textContent = '*{transition:none!important;animation-duration:.001s!important;animation-delay:0s!important}'; document.head.append(window.__still); };
const note = (o, k, v) => { if (!v.length) return; o[k] = o[k] || []; for (const x of v) if (!o[k].includes(x)) o[k].push(x); };
export const out = { fights: {}, events: {}, moves: {}, layout: {}, resume: {} };

export async function fights(heroes = HERO, turns = 9) {
  still(); window.__speed = 0.03; let k = 0;
  for (const a of ACTS) {
    const groups = [['normal', a.easy.concat(a.hard)], ['elite', a.elites], ['boss', a.bosses.map((x) => [x])]];
    for (const [kind, pool] of groups) for (const foes of pool) {
      const ch = heroes[k++ % heroes.length], r = fresh(ch, a.n), key = foes.join('+') + '/' + ch;
      window.__cur = key; out.at = key;
      Run.startFight({ id: 'x', foes }, kind);
      const b = G.battle; r.maxHp = 9999; r.hp = 9999; b.p.maxHp = 9999; b.p.hp = 9999; b.s.flags.introShown = true;
      window.gloam.render(); await wait(80);
      for (let t = 0; t < turns; t++) {
        const t0 = b.s.turn;
        for (const f of b.s.foes) if (!f.dead) { out.moves[f.id] = out.moves[f.id] || {}; out.moves[f.id][f.move] = 1; f.hp = f.maxHp; }
        note(out.layout, key, audit());
        const c = b.s.hand.find((x) => b.canPlay(x));
        if (c && !b.pend) { C.act(() => b.play(c.u, b.foes[0] && b.foes[0].uid), { playedU: c.u }); await wait(60); }
        for (let g = 0; g < 6 && $('#modal.open'); g++) { await bot.handleModal(); await wait(80); }
        const bt = $('.endturn'); if (bt) bt.click();
        if (!await until(() => b.s.turn > t0 || b.isOver() || $('#modal.open'), 8000)) { out.fights[key] = 'turn stuck at ' + t0; break; }
        await until(() => !$('.endturn') || !$('.endturn').classList.contains('off'), 6000); await wait(40);
        if (G.run.screen.type !== 'combat') break;
      }
      const won = () => ['reward', 'victory'].includes(G.run.screen.type);
      for (let g = 0; g < 8 && !won(); g++) {
        try { C.act(() => { for (const f of b.foes.slice()) b.attack(b.p, f, 99999); return true; }); } catch (e) { errs.push(key + ' kill ' + e.message); }
        await until(won, 1800);
      }
      if (!won()) out.fights[key] = 'not won: ' + JSON.stringify([G.run.screen.type, b.s.phase, b.foes.map((f) => f.id + f.hp)]);
      else { await until(() => $('.rewardscreen, .end'), 3000); await wait(60); note(out.layout, 'reward ' + kind, auditScreen()); }
    }
  }
  for (const f of R.all('foe')) { const seen = out.moves[f.id] || {}, miss = Object.keys(f.moves || {}).filter((m) => !seen[m]); if (miss.length) out.fights['unseen ' + f.id] = miss.join(); }
  out.fightsDone = 1;
}

const settle = async () => {
  for (let i = 0; i < 40; i++) {
    await wait(50);
    const s = G.run.screen;
    if (['map', 'combat', 'reward'].includes(s.type)) return s.type;
    note(out.layout, s.type + ' ' + (s.id || s.mode || ''), auditScreen());
    if ($('#modal.open')) { await bot.handleModal(); continue; }
    if (s.type === 'event') { $('.choice:not([disabled])').click(); continue; }
    if (s.type === 'pick') {
      $$('.pickwrap').slice(0, s.n || 1).forEach((w) => w.click()); await wait(30);
      const bs = $$('button');
      const b = bs.find((x) => /Confirm/.test(x.textContent) && !x.disabled && !x.classList.contains('off')) || bs.find((x) => /Skip/.test(x.textContent));
      if (b) b.click();
    }
  }
  return 'STUCK ' + G.run.screen.type;
};
export async function events() {
  still(); window.__speed = 0.03;
  for (const ev of R.all('event')) for (let i = 0; i < ev.pages.start.choices.length; i++) {
    const reps = /60%|50%|Roll|Something/.test(ev.pages.start.choices[i].desc || '') ? 5 : 1;
    for (let rep = 0; rep < reps; rep++) {
      const ch = ev.shrine || HERO[i % 5], r = fresh(ch, ev.acts ? ev.acts[0] : 2), id = ev.id + '#' + i;
      window.__cur = id; out.at = id;
      r.screen = { type: 'event', id: ev.id, page: 'start' }; window.gloam.render(); await wait(60);
      const c = $$('.choice')[i]; if (!c) { out.events[id] = 'no button'; continue; }
      note(out.layout, 'event ' + ev.id, auditScreen());
      c.click();
      const end = await settle();
      if (!['map', 'combat'].includes(end)) out.events[id] = end; else out.events.ok = (out.events.ok || 0) + 1;
    }
  }
  out.eventsDone = 1;
}

/** close and reopen the game on every kind of screen */
export async function resumes() {
  window.__speed = 0.03;
  const go = async (n, f) => {
    const r = fresh('gravecaller', 1); window.__cur = n; await f(r); Run.save();
    const a = JSON.stringify(G.run); G.run = null; G.battle = null;
    if (!Run.resume()) { out.resume[n] = 'no save'; return; }
    window.gloam.render(); await wait(150);
    out.resume[n] = JSON.stringify(G.run) !== a ? 'changed' : $('#app').children.length ? 'ok' : 'blank';
  };
  const node = (t) => { const n = Run.available()[0]; n.type = t; Run.enterNode(n); };
  for (const t of ['shop', 'rest', 'treasure', 'event', 'shrine', 'fight', 'elite']) await go(t, async () => node(t));
  await go('actIntro', async (r) => { r.screen = { type: 'actIntro' }; });
  await go('map', async () => {});
  await go('shop remove', async () => { node('shop'); Run.buy('remove'); });
  await go('hone', async () => { node('rest'); Run.rest('hone'); });
  await go('offer', async (r) => { r.screen = { type: 'offer', cards: Run.classCards('rare', 3) }; });
  await go('mid fight', async () => { node('fight'); G.battle.endTurn(); G.battle.takeFx(); });
  await go('boss reward', async () => { Run.startFight({ id: 'x', foes: ['sporemother'] }, 'boss'); const b = G.battle; for (const f of b.foes.slice()) b.attack(b.p, f, 9999); Run.afterAction(); });
}
