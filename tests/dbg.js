// Console helpers for looking at any battle or screen: (await import('/tests/dbg.js'))
const Run = await import('/js/run/run.js'), { R } = await import('/js/engine/registry.js'), GC = await import('/js/content/heroes/gravecaller.js'), C = await import('/js/ui/combat.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(window, { Run, R, GC, C, wait });
window.T = async (ch, act, foes, kind, thr = []) => {
  Run.abandonSave(); Run.newRun(ch, 0, []); Run.G.run.act = act; Run.beginAct(); Run.startFight({ id: 'x', foes }, kind || 'normal');
  const b = Run.G.battle; for (const k of thr) GC.summon(b, k);
  b.takeFx(); b.s.flags.introShown = true; window.gloam.render(); await wait(1200); return 'ok';
};
window.SC = async (s, ch, act) => { Run.abandonSave(); Run.newRun(ch || 'bellmonk', 0, []); Run.G.battle = null; Run.G.run.act = act || 1; Run.G.run.screen = s; window.gloam.render(); await wait(1200); return 'ok'; };
/** overlapping or off-screen pieces of the current battle */
window.audit = () => {
  const box = (e) => e.getBoundingClientRect(), out = [], W = innerWidth, hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
  const it = [];
  for (const f of document.querySelectorAll('.foe:not(.dead)')) { const n = f.dataset.uid; it.push([n + ' hp', box(f.querySelector('.hpbar'))], [n + ' intent', box(f.querySelector('.intent'))]); const st = f.querySelector('.statuses'); if (st.children.length) it.push([n + ' st', box(st)]); }
  it.push(['hero hp', box(document.querySelector('.hero .hpbar'))]); const hs = document.querySelector('.hero .statuses'); if (hs.children.length) it.push(['hero st', box(hs)]);
  for (const t of document.querySelectorAll('.thrall')) it.push(['thrall' + t.dataset.id, box(t.querySelector('.ta'))]);
  for (const [n, s] of [['mech', '.mech > *'], ['eq', '.eq'], ['relic', '.relicbar > *'], ['energy', '.energy'], ['piles', '.pile'], ['end', '.endturn'], ['top', '.topbar']]) document.querySelectorAll(s).forEach((e, i) => it.push([n + i, box(e)]));
  for (let i = 0; i < it.length; i++) { const [n, a] = it[i]; if (a.left < -2 || a.right > W + 2 || a.top < 0) out.push(n + ' offscreen'); for (let j = i + 1; j < it.length; j++) if (hit(a, it[j][1])) out.push(n + ' × ' + it[j][0]); }
  // every enemy must be the thing you hit when you tap its body and its bar
  for (const f of document.querySelectorAll('.foe:not(.dead)')) for (const sel of ['.hpbar', '.ground']) { const r = box(f.querySelector(sel)), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 - (sel === '.ground' ? 24 : 0)); if (!el || !el.closest('.foe')) out.push('tap blocked: ' + f.dataset.uid + sel + ' by ' + (el && el.className)); }
  return out;
};
/** audits every fight in the game with the given hero at the current screen size */
window.auditAll = async (ch, stress) => {
  const { ACTS } = await import('/js/content/acts.js'), bad = {};
  for (const a of ACTS) for (const [kind, pool] of [['normal', a.easy.concat(a.hard)], ['elite', a.elites], ['boss', a.bosses.map((x) => [x])]]) for (const foes of pool) {
    Run.abandonSave(); Run.newRun(ch, 0, []); const r = Run.G.run; r.act = a.n; Run.beginAct();
    if (stress) { for (const e of R.all('equip').slice(0, 1)) void e; for (const s of ['weapon', 'armor', 'charm']) { const e = R.all('equip').find((x) => x.slot === s); if (e) r.equip[s] = { id: e.id }; } }
    Run.startFight({ id: 'x', foes }, kind);
    const b = Run.G.battle; b.s.flags.introShown = true;
    if (stress) { if (foes[0] === 'sporemother') for (let i = 0; i < 2; i++) b.spawn('sporeling', { minion: true, at: 0 }); if (foes[0] === 'mother_leech') for (let i = 0; i < 2; i++) b.spawn('leechling', { minion: true }); if (foes[0] === 'gloamhound_alpha') for (let i = 0; i < 2; i++) b.spawn('gloamhound', { minion: true }); for (const id of ['might', 'thorns', 'feeble', 'exposed', 'bleed', 'sigil']) if (R.has('status', id)) b.p.st[id] = 2; for (const f of b.foes) for (const id of ['might', 'hex', 'bleed']) if (R.has('status', id)) f.st[id] = 12; b.p.block = 12; if (ch === 'gravecaller') for (const k of ['ghoul', 'wisp', 'rat']) GC.summon(b, k); b.draw(5); }
    b.takeFx(); window.gloam.render(); await wait(60);
    const o = window.audit(); if (o.length) bad[foes.join('+')] = o;
  }
  return bad;
};

window.AA = async (chs = ['gravecaller', 'diviner'], stress = true) => {
  const st = document.createElement('style'); st.textContent = '*{transition:none!important;animation-duration:.001s!important}'; document.head.append(st);
  const o = {}; for (const ch of chs) { const bad = await window.auditAll(ch, stress); for (const k in bad) for (const x of bad[k]) (o[ch[0] + ' ' + x] ||= []).push(k.replace(/[a-z_]+/g, (w) => w.slice(0, 5))); }
  st.remove(); return innerWidth + 'x' + innerHeight + ' ' + JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length > 2 ? v.length : v.join(' ')])));
};
/** generic check of whatever is on screen: buttons that overlap, leave the screen, or can't be tapped; clipped text */
window.auditScreen = () => {
  const out = [], vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(e).visibility !== 'hidden'; };
  const root = document.querySelector('#modal.open') || document.getElementById('app');
  const bt = [...root.querySelectorAll('button, .node.avail, .reward, .ibox, .restopt, .choice, .pickwrap')].filter(vis), lab = (e) => (e.className + ':' + e.textContent.trim().slice(0, 14));
  const scrolls = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) return true; return false; };
  bt.forEach((a, i) => {
    const r = a.getBoundingClientRect();
    if (!scrolls(a) && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) out.push('off: ' + lab(a));
    if (r.top > 0 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth) { const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (el && !a.contains(el) && !el.contains(a) && !scrolls(a)) out.push('covered: ' + lab(a) + ' by ' + el.className); }
    for (const b of bt.slice(i + 1)) { if (a.contains(b) || b.contains(a)) continue; const q = b.getBoundingClientRect(); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3) out.push('overlap: ' + lab(a) + ' × ' + lab(b)); }
  });
  for (const e of root.querySelectorAll('*')) if (!e.children.length && e.textContent.trim() && vis(e)) { const r = e.getBoundingClientRect(); if ((r.left < -2 || r.right > innerWidth + 2) && !scrolls(e)) out.push('text off: ' + e.className + ':' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden') out.push('clipped: ' + e.className + ':' + e.textContent.slice(0, 20)); }
  for (const t of root.querySelectorAll('.card .text, .card .name')) if (vis(t)) { const k = t.firstElementChild || t; if (t.scrollHeight > t.clientHeight + 3 && t.classList.contains('text')) out.push('card text: ' + k.textContent.slice(0, 24)); if (t.scrollWidth > t.clientWidth + 3) out.push('card name: ' + t.textContent.slice(0, 24)); }
  return [...new Set(out)];
};
window.auditScreens = async () => {
  const o = {}, note = async (n) => { await wait(120); const x = auditScreen(); if (x.length) o[n] = x.slice(0, 6); };
  const go = async (s, ch, act) => { await SC0(s, ch, act); };
  const SC0 = async (s, ch, act) => { Run.abandonSave(); Run.newRun(ch || 'bellmonk', 0, []); Run.G.battle = null; Run.G.run.act = act || 1; Run.beginAct(); Run.G.run.gold = 500; if (s) Run.G.run.screen = s; window.gloam.render(); };
  Run.G.run = null; window.gloam.nav('title'); await note('title'); window.gloam.nav('charsel'); await note('charsel');
  for (const b of [...document.querySelectorAll('.portrait, .por, [class*=portrait]')]) { b.click(); await note('charsel2'); }
  for (let a = 1; a <= 4; a++) { await go(null, 'hexwife', a); await note('map' + a); await go({ type: 'actIntro' }, 'hexwife', a); await note('intro' + a); }
  for (const t of ['rest', 'shop', 'treasure']) { await go(null, 'twiceborn', 2); const id = Run.available()[0]; const M = Run.G.run.map.nodes; const node = typeof id === 'object' ? id : M[id]; node.type = node.t = t; try { Run.enterNode(node); window.gloam.render(); await note(t); } catch (e) { o[t] = String(e); } }
  for (const e of R.all('event')) { await go({ type: 'event', id: e.id, page: 'start' }, 'hexwife', 2); await note('ev ' + e.id); }
  await go({ type: 'reward', kind: 'elite', from: 'node', items: [{ t: 'gold', n: 40 }, { t: 'relic', id: R.all('relic')[0].id }, { t: 'draught', id: R.all('draught')[0].id }] }, 'hexwife', 2); await note('reward');
  await go({ type: 'death', msgs: ['A new relic awaits.'] }); await note('death'); await go({ type: 'victory', msgs: ['A new relic awaits.'] }); await note('victory');
  await go({ type: 'pick', mode: 'upgrade', n: 1, rest: true }); await note('pick');
  const OV = await import('/js/ui/overlays.js'); await go(null); for (const k of ['compendiumSheet', 'howToSheet', 'settingsSheet', 'showDeck']) { try { OV[k](); await note(k); } catch (e) { o[k] = String(e); } }
  // every card, as dealt
  const { cardEl } = await import('/js/ui/cardview.js'); const D = await import('/js/ui/dom.js'); const grid = document.createElement('div'); grid.className = 'grid'; for (const c of R.all('card')) for (const f of c.faces ? [0, 1] : [0]) for (const up of [0, 1]) grid.append(cardEl({ id: c.id, u: 'x', up, f })); D.sheet('x', grid); await wait(300); const x = auditScreen().filter((y) => y.startsWith('card')); if (x.length) o.cards = x;
  return innerWidth + 'x' + innerHeight + ' ' + JSON.stringify(o);
};
/** plays every card (both faces), collecting any error thrown on the way and any animation that lasts too long */
window.playAll = async () => {
  const errs = [], on = (e) => errs.push((window.__cur || '') + ' ' + (e.message || e.reason)); addEventListener('error', on); addEventListener('unhandledrejection', on);
  const { FxLayer } = await import('/js/ui/fx.js'); let n = 0; window.__speed = 0.1;
  for (const c of R.all('card')) { if (['curse', 'status'].includes(c.type)) continue; for (const f of c.faces ? [0, 1] : [0]) {
    const ch = c.char && c.char !== 'any' ? c.char : 'hexwife'; window.__cur = c.id + f;
    await T0(ch); const b = Run.G.battle, s = b.s; s.energy = 9; s.p.maxHp = s.p.hp = 200; for (const x of s.foes) { x.hp = x.maxHp = 300; x.st.hex = 6; }
    if (ch === 'gravecaller') { GC.summon(b, 'skel'); GC.summon(b, 'wisp'); b.p.mech.graves.push('skel'); } if (b.p.mech.cadence !== undefined) b.p.mech.cadence = 4; b.p.st.radiance = 4; b.p.st.cadence = 4; b.p.st.penance = 4; b.p.block = 5;
    if (b.p.mech.dice) b.p.mech.dice = [1, 2, 3, 3].map((v, i) => ({ id: 90 + i, v }));
    s.hand = [{ u: 'zz', id: c.id, up: 0, f }, { u: 'z1', id: 'wound', up: 0 }, { u: 'z2', id: c.faces ? c.id : 'rusted_nail', up: 0, f: 0 }]; b.takeFx(); C.refreshCombat();
    let ok; try { const p = C.act(() => ok = b.play('zz', b.foes[0].uid)); await Promise.race([p, wait(4000).then(() => errs.push(window.__cur + ' slow'))]); } catch (e) { errs.push(window.__cur + ' ' + e.message); }
    if (b.pend) { b.answer([b.pend.req.options[0].u]); b.takeFx(); } if (ok === false) errs.push(window.__cur + ' unplayable here'); n++;
  } }
  window.__speed = 1; removeEventListener('error', on); removeEventListener('unhandledrejection', on); return n + ' plays ' + JSON.stringify(errs);
};
const T0 = async (ch) => { Run.abandonSave(); Run.newRun(ch, 0, []); Run.beginAct(); Run.startFight({ id: 'x', foes: ['mossling', 'bog_wretch'] }, 'normal'); Run.G.battle.s.flags.introShown = true; Run.G.battle.takeFx(); window.gloam.render(); };
