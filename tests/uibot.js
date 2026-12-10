// UI smoke bot: drives the real DOM through a run. Paste/import in the page: (await import('/tests/uibot.js')).run({god:true})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const btn = (txt, root = document) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(txt) && !b.classList.contains('off') && !b.disabled);
const tap = (el) => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, clientX: 10, clientY: 10 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: 10, clientY: 10 })); };
const log = [];
export async function run(opts = {}) {
  const G = window.gloam.G;
  window.__speed = opts.speed ?? 0.02;
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));
  const seen = {};
  let steps = 0, lastScreen = '', same = 0;
  while (steps++ < (opts.max || 3000)) {
    await sleep(opts.tick || 40);
    if ($('#modal.open')) { await handleModal(); continue; }
    const r = G.run;
    if (!r) { if (btn('Continue')) btn('Continue').click(); else if (btn('Begin')) btn('Begin').click(); else if (btn('New Run')) btn('New Run').click(); continue; }
    const t = r.screen.type;
    seen[t] = (seen[t] || 0) + 1;
    const key = t + JSON.stringify(r.screen).length + (G.battle ? G.battle.s.turn + ':' + G.battle.s.hand.length + ':' + G.battle.s.energy : '');
    if (key === lastScreen) { if (++same > 200) { errors.push('stuck on ' + t); break; } } else { same = 0; lastScreen = key; }
    if (opts.god && r.maxHp < 999) { r.maxHp = 999; r.hp = 999; if (G.battle) { G.battle.s.p.maxHp = 999; G.battle.s.p.hp = 999; } }
    if (opts.god && G.battle && G.battle.s.p.hp < 500) { r.hp = 999; G.battle.s.p.hp = 999; G.battle.s.p.maxHp = 999; }
    if (t === 'death' || t === 'victory') { log.push(t); break; }
    if (t === 'actIntro') btn('Enter')?.click() || btn('Descend')?.click();
    else if (t === 'map') { const n = $$('.node.avail'); if (n.length) n[Math.floor(Math.random() * n.length)].click(); }
    else if (t === 'combat') await combatStep(G);
    else if (t === 'reward') { const it = $$('.reward:not(.taken)').filter((e) => !e.textContent.includes('slots full')); if (it.length) it[0].click(); else btn('Continue')?.click() || btn('Onward')?.click(); }
    else if (t === 'shop') { const c = $$('.shopitem:not(.sold) .ibox').filter((e) => !e.querySelector('.price.cant')); if (c.length && Math.random() < 0.5) c[0].click(); else btn('Leave').click(); }
    else if (t === 'rest') { if (btn('Continue')) btn('Continue').click(); else $$('.restopt')[Math.random() < 0.5 ? 0 : 1].click(); }
    else if (t === 'treasure') { if ($('.chest')) $('.chest').click(); else btn('Continue').click(); }
    else if (t === 'event') { const c = $$('.choice:not([disabled])'); c[Math.floor(Math.random() * c.length)].click(); }
    else if (t === 'pick') { const w = $$('.pickwrap'); if (w.length) { w[0].click(); await sleep(20); } (btn('Confirm') || btn('Skip') || btn('Back'))?.click(); }
    else if (t === 'offer') { /* modal handles it */ }
  }
  return { result: log.at(-1), floors: G.run && G.run.stats.floors, act: G.run && G.run.act, steps, seen, errors };
}
export async function handleModal() {
  const m = $('#modal');
  const cards = m.querySelectorAll('.cardpick .card, .grid .card');
  if (m.querySelector('.cardpick')) { cards[0].click(); await sleep(20); (btn('Take', m) || btn('Skip', m)).click(); return; }
  if (btn('Take', m)) return btn('Take', m).click();
  if (btn('Equip new', m)) return btn('Equip new', m).click();
  if (btn('Buy', m)) return btn('Buy', m).click();
  if (m.querySelector('.lrow') && m.querySelector('.sheet-head h2')?.textContent === 'Boss relic') return m.querySelector('.lrow').click();
  if (btn('Confirm', m) || m.querySelector('.grid')) { const g = m.querySelectorAll('.grid .card'); if (g.length) g[0].click(); await sleep(20); const c = btn('Confirm', m) || btn('Skip', m); if (c) return c.click(); }
  (btn('Close', m) || btn('Back', m) || btn('Cancel', m) || btn('Skip', m))?.click();
}
async function combatStep(G) {
  const b = G.battle;
  if (!b || b.s.phase !== 'player') return;
  if (b.s.turn > 12 && !b.pend) { const C = await import('/js/ui/combat.js'); await C.act(() => { for (const f of [...b.foes]) b.attack(b.p, f, 9999); return true; }); return; } // the immortal bot must not stall forever
  const cards = $$('.hand .card.playable');
  if (!cards.length) { btn('End Turn')?.click(); await sleep(60); return; }
  const el = cards[Math.floor(Math.random() * cards.length)];
  tap(el);
  await sleep(10);
  const play = btn('Play', $('.preview'));
  if (play) { play.click(); return; }
  const foe = $$('.foe:not(.dead)')[0];
  if (foe) foe.click();
}
