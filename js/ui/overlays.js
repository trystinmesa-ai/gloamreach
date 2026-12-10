// Shared chrome and overlay sheets: top bar, relic bar, deck/pile viewers, inspect sheets, settings.
import { h, toast, sheet, closeModal, openModal } from './dom.js';
import { cardEl, keywordBoxes, CHAR_NAME } from './cardview.js';
import { G } from '../run/run.js';
import * as Run from '../run/run.js';
import { R, cardDef, cardName } from '../engine/registry.js';
import { richText, GLOSSARY } from '../engine/text.js';
import { itemIcon, glyph, icon, sprite, spriteSize } from '../art/ink.js';
import { useDraughtInCombat, combatActive } from './combat.js';
import { getMeta, saveMeta, CHAR_ORDER } from '../core/meta.js';
import { ACTS, VIGILS, OMENS } from '../content/acts.js';
import * as Cloud from '../core/cloud.js';

export const rerender = () => window.dispatchEvent(new Event('gloam:render'));

// ---------------- top bar ----------------
export function topbar() {
  const r = G.run;
  const b = G.battle;
  const hp = b ? b.s.p.hp : r.hp, maxHp = b ? b.s.p.maxHp : r.maxHp;
  const slots = Run.draughtSlots();
  const dr = h('div', { class: 'draughts' });
  for (let i = 0; i < slots; i++) {
    const id = r.draughts[i];
    if (!id) { dr.append(h('div', { class: 'dslot empty' })); continue; }
    const def = R.draught(id);
    dr.append(h('button', { class: 'dslot', onclick: () => draughtSheet(i) }, itemIcon('draught', id, def.art)));
  }
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  return h('div', { class: 'topbar' },
    h('button', { class: 'tb-hp' + (ratio <= 0.3 ? ' low' : ''), onclick: () => heroSheet(), 'aria-label': 'Health' }, glyph('heart'), h('div', { class: 'tb-bar' }, h('div', { class: 'fill', style: { transform: `scaleX(${ratio})` } }), h('span', null, `${Math.max(0, hp)}/${maxHp}`))),
    h('div', { class: 'tb-gold' }, glyph('coin'), r.gold),
    dr,
    h('div', { class: 'grow' }),
    h('button', { class: 'iconbtn', onclick: () => showDeck(), 'aria-label': 'Deck' }, glyph('deck'), h('span', { class: 'badge' }, r.deck.length)),
    h('button', { class: 'iconbtn', onclick: () => settingsSheet(), 'aria-label': 'Menu' }, glyph('menu')));
}

/** Who you are playing this run: portrait, passive, Bond. */
export function heroSheet() {
  const ch = R.char(G.run.char);
  sheet(ch.name, h('div', { class: 'info' }, h('div', { class: 'portrait' }, sprite(ch.id, 0.5)), h('div', { class: 'dim center' }, ch.title),
    h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, ch.passive.name + ': '), h('span', { html: richText(ch.passive.text) })), itemInfo('relic', ch.relic)));
}

export function relicbar() {
  const r = G.run;
  const bar = h('div', { class: 'relicbar' });
  for (const rel of r.relics) {
    const def = R.relic(rel.id);
    const cnt = def.counter ? def.counter(rel.data, G.battle) : null;
    bar.append(h('button', { class: 'relic', 'data-id': rel.id, onclick: () => relicSheet(rel.id) }, itemIcon('relic', rel.id, def.art), cnt != null ? h('span', { class: 'cnt' }, cnt) : null));
  }
  for (const slot of ['weapon', 'armor', 'charm']) {
    const it = r.equip[slot];
    if (!it || combatActive()) continue;
    const def = R.equip(it.id);
    bar.append(h('button', { class: 'relic equip', onclick: () => equipSheet(it.id) }, itemIcon('equip', it.id, def.art)));
  }
  // a long collection folds into a drop-down instead of running off the screen
  const all = [...bar.children], room = Math.max(4, Math.floor((Math.min(window.innerWidth, 620) - 160) / 41));
  if (all.length > room) {
    for (const el of all.slice(room)) el.remove();
    bar.append(h('button', { class: 'relic-more', onclick: allRelicsSheet, 'aria-label': 'All relics' }, `+${all.length - room}`, h('i', null, '▾')));
  }
  bar.append(h('div', { class: 'floor' }, `${ACTS[r.act - 1].sub} · Floor ${r.stats.floors}`));
  return bar;
}

export function allRelicsSheet() {
  const r = G.run, list = h('div', { class: 'rewards' });
  const row = (kind, id, sub) => { const d = kind === 'relic' ? R.relic(id) : R.equip(id); list.append(h('div', { class: 'reward' }, h('div', { class: 'socket ' + (d.rarity || '') }, itemIcon(kind, id, d.art)), h('div', { class: 'rtext' }, h('b', null, d.name), h('small', null, sub), h('span', { class: 'rdesc', html: richText(d.text + (d.activeText ? ` Active: ${d.activeText}` : '')) })))); };
  for (const slot of ['weapon', 'armor', 'charm']) if (r.equip[slot]) row('equip', r.equip[slot].id, slot[0].toUpperCase() + slot.slice(1));
  for (const x of r.relics) row('relic', x.id, `${RAR[R.relic(x.id).rarity] || ''} relic`);
  sheet(`Relics (${r.relics.length})`, list);
}

export function flashRelic(id) {
  const el = document.querySelector(`.relic[data-id="${id}"]`);
  if (!el) return;
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}

// ---------------- item sheets ----------------
const RAR = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', boss: 'Boss', shop: 'Shop', starter: 'Starter', special: 'Special' };
export function itemInfo(kind, id) {
  const def = kind === 'relic' ? R.relic(id) : kind === 'equip' ? R.equip(id) : R.draught(id);
  const big = h('div', { class: 'socket big' + (def.rarity ? ' ' + def.rarity : '') }, itemIcon(kind, id, def.art));
  const sub = kind === 'relic' ? `${RAR[def.rarity] || ''} relic${def.char ? ' · ' + CHAR_NAME[def.char] : ''}` : kind === 'equip' ? `${def.slot[0].toUpperCase() + def.slot.slice(1)} · equipment` : 'Draught';
  const box = h('div', { class: 'info' },
    h('div', { class: 'center' }, big),
    h('h3', { class: 'center' }, def.name), h('div', { class: 'dim center' }, sub),
    h('p', { html: richText(def.text || '') }));
  if (kind === 'equip') {
    box.append(h('p', null, h('span', { class: 'kw' }, 'Active: '), h('span', { html: richText(def.activeText || '') })));
    if (def.charge) box.append(h('p', { class: 'dim' }, `Needs ${def.charge.max} charge. Charge resets each combat.`));
  }
  if (def.flavor) box.append(h('p', { class: 'lore' }, def.flavor));
  for (const k of Object.keys(GLOSSARY)) if ((def.text || '').includes(`[${k}]`) || (def.activeText || '').includes(`[${k}]`)) box.append(h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, k), ': ', GLOSSARY[k]));
  return box;
}
export function relicSheet(id) { sheet('Relic', itemInfo('relic', id)); }
export function equipSheet(id) { sheet('Equipment', itemInfo('equip', id)); }

function draughtSheet(i) {
  const r = G.run;
  const id = r.draughts[i];
  const def = R.draught(id);
  const inCombat = combatActive() && G.battle && G.battle.s.phase === 'player';
  const btns = [];
  if (inCombat) btns.push(h('button', { class: 'btn gold', onclick: () => useDraughtInCombat(i) }, 'Drink'));
  else if (def.outside) btns.push(h('button', { class: 'btn gold', onclick: () => { closeModal(); if (Run.useDraughtOutside(i)) { toast(`${def.name} drunk.`); rerender(); } } }, 'Drink'));
  btns.push(h('button', { class: 'btn red', onclick: () => { closeModal(); Run.discardDraught(i); if (G.battle) G.battle.run = G.run; rerender(); } }, 'Discard'));
  const body = itemInfo('draught', id);
  if (!inCombat && !def.outside) body.append(h('p', { class: 'dim' }, 'Can only be drunk during your turn in combat.'));
  sheet('Draught', body, { footer: btns });
}

// ---------------- deck & piles ----------------
export function showDeck(opts = {}) {
  const cards = opts.cards || Run.deckSorted();
  const grid = h('div', { class: 'grid' });
  for (const c of cards) {
    const el = cardEl(c, {});
    el.addEventListener('click', () => cardZoom(c));
    grid.append(el);
  }
  if (!cards.length) grid.append(h('p', { class: 'dim' }, 'Empty.'));
  sheet(opts.title || `Deck (${cards.length})`, grid, { onClose: opts.onClose });
}
export function showPile(which) {
  const b = G.battle;
  if (!b) return;
  const names = { draw: 'Draw pile', disc: 'Discard pile', exh: 'Exhausted' };
  let cards = b.s[which].slice();
  // the draw pile is shown sorted so its order is not revealed
  if (which === 'draw') cards.sort((x, y) => cardDef(x).name.localeCompare(cardDef(y).name));
  showDeck({ cards, title: `${names[which]} (${cards.length})` });
}
export function cardZoom(c) {
  const under = document.querySelector('#modal').firstChild; // closing returns to the sheet this was opened from
  const close = () => (under ? openModal(under) : closeModal());
  const wrap = h('div', { class: 'zoom', onclick: (e) => { if (e.target === wrap) close(); } });
  const up = c.up ? null : (R.card(c.id).upgrade || R.card(c.id).faces) && !['curse', 'status'].includes(cardDef(c).type) ? { ...c, up: 1 } : null;
  let showUp = false;
  const holder = h('div', { class: 'zoomcard' });
  const draw = () => {
    holder.innerHTML = '';
    const cc = showUp ? up : c;
    holder.append(cardEl(cc, { big: true }), h('div', { class: 'kws' }, keywordBoxes(cc)));
  };
  draw();
  const bar = h('div', { class: 'bottombar' },
    up ? h('button', { class: 'btn small', onclick: (e) => { showUp = !showUp; e.target.textContent = showUp ? 'Show base' : 'Show upgraded'; draw(); } }, 'Show upgraded') : null,
    h('button', { class: 'btn small', onclick: close }, 'Close'));
  wrap.append(holder, bar);
  openModal(h('div', { class: 'sheet' }, wrap));
}

// ---------------- entity inspect ----------------
export function showStatusInfo(ent, isPlayer) {
  const b = G.battle;
  const body = h('div', { class: 'info' });
  if (isPlayer) {
    const ch = R.char(G.run.char);
    body.append(h('h3', null, `${ch.name}`), h('div', { class: 'dim' }, `${ch.title} · ${ent.hp}/${ent.maxHp} HP${ent.block ? ` · ${ent.block} Block` : ''}`));
    body.append(h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, ch.passive.name), ': ', h('span', { html: richText(ch.passive.text) })));
  } else {
    const def = R.foe(ent.id);
    body.append(h('h3', null, def.name), h('div', { class: 'dim' }, `${ent.hp}/${ent.maxHp} HP${ent.block ? ` · ${ent.block} Block` : ''}`));
    if (def.lore) body.append(h("p", { class: "lore" }, def.lore));
    if (b) {
      const hidden = G.run.relics.some((x) => R.relic(x.id).hidesIntent);
      const its = hidden ? [] : b.intent(ent);
      const m = b.moveDef(ent);
      if (its.length) {
        const parts = its.map((it) => it.t === 'atk' ? `attack for ${it.v}${it.hits > 1 ? ` × ${it.hits}` : ''}` : ({ blk: 'defend', buff: 'strengthen itself', debuff: 'weaken you', summon: 'summon allies', curse: 'curse your deck', unknown: 'do something unknown' }[it.t] || it.t));
        body.append(h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, 'Intent: '), `${m && m.name ? m.name + ' — ' : ''}${parts.join(', ')}.`));
      }
      if (def.passive) body.append(h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, def.passive.name + ': '), h('span', { html: richText(def.passive.text) })));
    }
  }
  const ids = Object.keys(ent.st).filter((id) => R.has('status', id) && ent.st[id]);
  if (!ids.length) body.append(h('p', { class: 'dim' }, 'No effects.'));
  for (const id of ids) {
    const d = R.status(id);
    const n = ent.st[id];
    const desc = typeof d.desc === 'function' ? d.desc(n, ent) : d.desc || '';
    body.append(h('div', { class: 'row st-row' }, glyph(d.icon), h('div', null, h('b', null, `${d.name}${d.power && n === 1 ? '' : ' ' + n}`), h('div', { html: richText(desc) }))));
  }
  if (isPlayer && G.run.char === 'gravecaller' && ent.mech.thralls && ent.mech.thralls.length) {
    body.append(h('div', { class: 'dim' }, 'Thralls take hits before you, front to back. Damage left over carries on to the next one, then to you.'));
  }
  sheet(isPlayer ? 'You' : 'Enemy', body);
}

// ---------------- settings / menu ----------------
export function settingsSheet() {
  const m = getMeta();
  const st = m.settings;
  const speeds = [[1, 'Normal'], [0.6, 'Fast'], [0.3, 'Fastest']];
  const body = h('div', { class: 'info' });
  const speedRow = h('div', { class: 'tabs' });
  const drawSpeed = () => {
    speedRow.innerHTML = '';
    for (const [v, n] of speeds) speedRow.append(h('button', { class: 'tab' + (st.speed === v ? ' on' : ''), onclick: () => { st.speed = v; window.__speed = v; saveMeta(); drawSpeed(); } }, n));
  };
  drawSpeed();
  const shakeBtn = h('button', { class: 'tab' + (st.shake ? ' on' : ''), onclick: () => { st.shake = !st.shake; window.__shake = st.shake; saveMeta(); shakeBtn.classList.toggle('on', st.shake); shakeBtn.textContent = st.shake ? 'Screen shake: on' : 'Screen shake: off'; } }, st.shake ? 'Screen shake: on' : 'Screen shake: off');
  body.append(h('h3', null, 'Animation speed'), speedRow, h('h3', null, 'Effects'), h('div', { class: 'tabs' }, shakeBtn));
  body.append(h('h3', null, 'Cloud backup'), cloudBox());
  body.append(h('h3', null, 'Help'), h('div', { class: 'tabs' }, h('button', { class: 'tab', onclick: () => glossarySheet() }, 'Keywords'), h('button', { class: 'tab', onclick: () => howToSheet() }, 'How to play')));
  if (G.run && !['death', 'victory'].includes(G.run.screen.type)) {
    body.append(h('h3', null, 'Run'), h('p', { class: 'dim' }, 'Your run is saved automatically after every action. You can close the app at any time.'),
      h('button', { class: 'btn red', onclick: () => confirmAbandon() }, 'Abandon run'));
  }
  body.append(h('p', { class: 'dim', style: { marginTop: '18px' } }, `The Last Lantern · build ${window.__VERSION || 'dev'}`));
  sheet('Menu', body);
}
// ---------------- cloud backup ----------------
function cloudBox() {
  const box = h('div', { class: 'cloudbox' });
  const ago = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
  const draw = () => {
    box.innerHTML = '';
    const u = Cloud.user();
    if (!u) {
      const email = h('input', { type: 'email', placeholder: 'Email', autocomplete: 'username', autocapitalize: 'off', class: 'field-in' });
      const pass = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password', class: 'field-in' });
      const msg = h('div', { class: 'dim small' }, 'Back up your unlocks, Bond, Vigils and compendium. Sign in with the same account you use for Tally and Pocket Meadow.');
      const go = h('button', { class: 'btn gold' }, 'Sign in');
      go.addEventListener('click', async () => {
        if (!email.value || !pass.value) { msg.textContent = 'Enter your email and password.'; return; }
        go.classList.add('off'); go.textContent = 'Signing in…';
        try { await Cloud.signIn(email.value, pass.value); toast('Signed in. Progress backed up.'); draw(); }
        catch (e) { msg.textContent = e.message; go.classList.remove('off'); go.textContent = 'Sign in'; }
      });
      box.append(msg, email, pass, go);
      return;
    }
    const st = Cloud.status;
    const line = st.state === 'syncing' ? 'Syncing…' : st.state === 'offline' ? 'Offline. Will sync when you’re back online.' : st.state === 'error' ? st.error : st.last ? `Backed up ${ago(st.last)}.` : 'Signed in.';
    box.append(h('div', null, `Signed in as ${u.email}`), h('div', { class: 'dim small' + (st.state === 'error' ? ' err' : '') }, line),
      h('div', { class: 'dim small' }, 'Runs in progress stay on this device.'),
      h('div', { class: 'tabs' },
        h('button', { class: 'tab', onclick: async () => { await Cloud.sync(); draw(); } }, 'Sync now'),
        h('button', { class: 'tab', onclick: async () => { await Cloud.signOut(); toast('Signed out. Progress stays on this device.'); draw(); } }, 'Sign out')));
  };
  draw();
  const off = Cloud.onStatus(() => { if (box.isConnected) draw(); else off(); });
  return box;
}

function confirmAbandon() {
  sheet('Abandon run?', h('div', { class: 'info' }, h('p', null, 'This ends the run as a loss. You still earn Bond for floors cleared. This cannot be undone.')), {
    footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Keep playing'), h('button', { class: 'btn red', onclick: () => { closeModal(); Run.abandonRun(); rerender(); } }, 'Abandon')],
  });
}
export function glossarySheet() {
  const body = h('div', { class: 'list' });
  for (const [k, v] of Object.entries(GLOSSARY).sort((a, b) => a[0].localeCompare(b[0]))) body.append(h('div', { class: 'lrow' }, h('div', null, h('b', { class: 'kw' }, k), h('div', null, v))));
  sheet('Keywords', body);
}
export function howToSheet() {
  const P = (ic, t) => h('div', { class: 'howrow' }, h('div', { class: 'socket' }, icon(ic)), h('p', { html: richText(t) }));
  sheet('How to play', h('div', { class: 'info' },
    P('n_rest', 'Each turn you get energy (the number at bottom left) and draw 5 cards. <b>Tap a card</b> to see it large, then tap <b>Play</b>, or tap an enemy to target it. You can also <b>drag</b> a card upward to play it.'),
    P('n_fight', 'The icon above each enemy shows what it will do next turn. A red number is an attack. Gain [Block] to absorb damage; Block disappears at the start of your next turn.'),
    P('n_event', 'Pick up an attack and a number appears over each enemy: the <b>real damage</b> it will take, after Block and every bonus. A skull means it dies. Tap enemies, yourself, relics, equipment and draughts to read what they do.'),
    P('cards', 'Cards come in three rarities, named on the bottom edge: <b>Common</b> (grey), <b>Uncommon</b> (blue) and <b>Rare</b> (gold). Starter cards are bronze.'),
    P('n_hone', 'Equipment charges up during combat. When it glows, tap it to use its active ability.'),
    P('n_treasure', 'Choose your path on the map. Elites hit hard, but they always drop a relic, and better ones the deeper you go. A <b>?</b> can be a gift, a gamble, a trap or an ambush. Rest sites heal you or upgrade a card. Defeat the boss at the end of each act.'),
    P('n_boss', 'Death is permanent. Each run earns <b>Bond</b> with your character, which unlocks new cards and relics. Winning unlocks harder <b>Vigils</b>.')));
}

// ---------------- compendium ----------------
export function compendiumSheet() {
  const m = getMeta();
  const tabs = h('div', { class: 'tabs' });
  const list = h('div', { class: 'list' });
  const kinds = [['cards', 'Cards'], ['relics', 'Relics'], ['foes', 'Bestiary'], ['runs', 'History']];
  let cur = 'cards';
  const draw = () => {
    tabs.innerHTML = ''; list.innerHTML = '';
    for (const [k, n] of kinds) tabs.append(h('button', { class: 'tab' + (cur === k ? ' on' : ''), onclick: () => { cur = k; draw(); } }, n));
    if (cur === 'cards') {
      const all = R.all('card').filter((c) => ['common', 'uncommon', 'rare'].includes(c.rarity));
      const seen = all.filter((c) => m.seen.cards[c.id]).length;
      list.append(h('div', { class: 'dim center' }, `${seen}/${all.length} discovered`));
      const grid = h('div', { class: 'grid' });
      for (const ch of [...CHAR_ORDER, 'any']) for (const d of all.filter((c) => c.char === ch)) {
        if (!m.seen.cards[d.id]) { grid.append(h('div', { class: 'card status unknown' }, h('div', { class: 'cardback' }, icon('n_event')))); continue; }
        const c = { u: 'cmp' + d.id, id: d.id, up: 0 };
        const el = cardEl(c, {});
        el.addEventListener('click', () => cardZoom(c));
        grid.append(el);
      }
      list.append(grid);
    } else if (cur === 'relics') {
      for (const d of R.all('relic')) {
        const known = m.seen.relics[d.id];
        list.append(h('div', { class: 'lrow' + (known ? '' : ' locked') }, h('div', { class: 'socket' + (known ? ' ' + d.rarity : ' hid') }, itemIcon('relic', d.id, d.art)), h('div', null, h('b', null, known ? d.name : '???'), h('div', { html: known ? richText(d.text) : RAR[d.rarity] || '' }))));
      }
    } else if (cur === 'foes') {
      for (const d of R.all('foe')) {
        const known = m.seen.foes[d.id];
        list.append(h('div', { class: 'lrow foe-row' + (known ? '' : ' locked') }, h('div', { class: 'foe-pic' + (known ? '' : ' hid') }, sprite(d.id, 82 / Math.max(spriteSize(d.id).h, spriteSize(d.id).w) / spriteSize(d.id).k, 'still')), h('div', null, h('b', null, known ? d.name : '???'), h('div', { class: 'dim' }, known ? `${d.tier || "normal"} · ${d.lore || ""}` : ''))));
      }
    } else {
      const s = m.stats;
      list.append(h('div', { class: 'center dim' }, `Runs: ${s.runs} · Wins: ${s.wins}`));
      for (const e of m.log) list.append(h('button', { class: 'lrow', onclick: () => runSheet(e) }, h('div', { class: 'grow' }, h('b', null, `${CHAR_NAME[e.char]} — ${runResult(e)}`), h('div', { class: 'dim' }, `Floor ${e.floor} · Vigil ${e.vigil} · ${new Date(e.t).toLocaleDateString()}`)), h('span', { class: 'chev' }, glyph('fwd'))));
      if (!m.log.length) list.append(h('p', { class: 'dim center' }, 'No runs yet.'));
    }
  };
  draw();
  sheet('Compendium', h('div', null, tabs, list));
}

// ---------------- one past run ----------------
const ACT_NAME = (n) => (n >= 4 ? 'the Gloam Heart' : `Act ${n}`);
const runResult = (e) => (e.won ? 'Victory' : `${e.abandoned ? 'Abandoned in' : 'Fell in'} ${ACT_NAME(e.act)}`);
const tally = (names) => { const n = {}; for (const x of names) n[x] = (n[x] || 0) + 1; return Object.entries(n).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(', '); };
const foeNames = (ids) => tally(ids.filter((id) => R.has('foe', id)).map((id) => R.foe(id).name));

/** Open `show()` as a sheet on top of the current one; closing it comes back here, scrolled where you were. */
function stacked(show) {
  const under = document.querySelector('#modal').firstChild;
  const top = under ? [under, ...under.querySelectorAll('.scroll')].map((el) => [el, el.scrollTop]) : [];
  show(() => { if (under) { openModal(under); for (const [el, y] of top) el.scrollTop = y; } });
}

export function runSheet(e) {
  const details = !!e.deck;
  const tabs = h('div', { class: 'tabs' }), body = h('div', null);
  const stat = (ic, n, label) => h('div', { class: 'estat' }, icon(ic), h('b', null, n), h('small', null, label));
  const when = new Date(e.t).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  const size = spriteSize(e.char), omens = (e.omens || []).map((id) => (OMENS.find((o) => o.id === id) || {}).name).filter(Boolean);
  const head = h('div', null,
    h('div', { class: 'runhead' }, h('div', { class: 'foe-pic' }, sprite(e.char, 82 / Math.max(size.h, size.w) / size.k, 'still')),
      h('div', null, h('b', null, runResult(e)), h('div', null, `Floor ${e.floor} · ${e.vigil ? `Vigil ${e.vigil} (${VIGILS[e.vigil - 1].name})` : 'No Vigil'}`),
        !e.won && e.foes && e.foes.length ? h('div', { class: 'dim' }, `Slain by ${foeNames(e.foes)}`) : null,
        omens.length ? h('div', { class: 'dim' }, `Omens: ${omens.join(', ')}`) : null, h('div', { class: 'dim' }, when))),
    details ? h('div', { class: 'estats' }, stat('n_fight', e.kills, 'slain'), stat('n_elite', e.elites, 'elites'), stat('cards', e.cards, 'cards played'), stat('coin', e.earned, 'gold earned'), stat('hourglass', e.mins, 'minutes'), stat('map', `${Math.max(0, e.hp)}/${e.maxHp}`, 'final HP')) : null);
  const views = {
    deck() {
      const order = { attack: 0, skill: 1, power: 2, status: 3, curse: 4 };
      const cards = e.deck.filter(([id]) => R.has('card', id)).map(([id, up], i) => ({ u: 'h' + i, id, up: up ? 1 : 0 }));
      cards.sort((a, b) => order[cardDef(a).type] - order[cardDef(b).type] || cardDef(a).name.localeCompare(cardDef(b).name));
      const grid = h('div', { class: 'grid' });
      for (const c of cards) { const el = cardEl(c, {}); el.addEventListener('click', () => cardZoom(c)); grid.append(el); }
      return grid;
    },
    items() {
      const out = h('div', null);
      for (const [title, kind, ids] of [['Relics', 'relic', e.relics], ['Equipment', 'equip', e.equip], ['Draughts left over', 'draught', e.draughts]]) {
        const known = ids.filter((id) => R.has(kind, id));
        if (!known.length) continue;
        const row = h('div', { class: 'runitems' });
        for (const id of known) { const def = R.get(kind, id); row.append(h('button', { class: 'ibox', onclick: () => stacked((back) => sheet(kind === 'relic' ? 'Relic' : kind === 'equip' ? 'Equipment' : 'Draught', itemInfo(kind, id), { onClose: back })) }, h('div', { class: 'socket ' + (def.rarity || '') }, itemIcon(kind, id, def.art)), h('div', { class: 'iname' }, def.name))); }
        out.append(h('div', { class: 'acthead' }, title), row);
      }
      return out;
    },
    journey() {
      const out = h('div', { class: 'list' }), NAME = { fight: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop', treasure: 'Treasure', boss: 'Boss', event: 'Event', shrine: 'Shrine' };
      const cn = (id, up) => (R.has('card', id) ? cardName({ id, up }) : 'a lost card');
      const say = { c: (id, up, n) => `+ ${cn(id, up)}${n > 1 ? ` ×${n}` : ''}`, u: (id) => `${cn(id, 0)} upgraded`, x: (id, up) => `− ${cn(id, up)}`, r: (id) => `+ ${R.has('relic', id) ? R.relic(id).name : 'a lost relic'}`, q: (id) => `+ ${R.has('equip', id) ? R.equip(id).name : 'lost equipment'}` };
      let act = 0;
      if (!e.floor) out.append(h('p', { class: 'dim center' }, 'This run ended before the first step.'));
      else if (e.hist.length < e.floor) out.append(h('p', { class: 'dim center' }, 'The first floors of this run were played before the journey was recorded.'));
      for (const f of e.hist) {
        if (f.a !== act) { act = f.a; out.append(h('div', { class: 'acthead' }, `${ACTS[act - 1].sub} · ${ACTS[act - 1].name}`)); }
        const what = f.f ? foeNames(f.f) : f.e && R.has('event', f.e) ? R.event(f.e).title : '';
        const gains = (f.g || []).filter(([k]) => say[k]);
        out.append(h('div', { class: 'lrow' }, h('div', { class: 'socket' }, icon('n_' + f.t)),
          h('div', { class: 'grow' }, h('b', null, `${f.n}. ${what || NAME[f.t]}`), what || f.q ? h('div', { class: 'dim' }, (f.q ? '? · ' : '') + NAME[f.t]) : null,
            gains.length ? h('div', { class: 'gains' }, gains.map(([k, ...a]) => h('div', { class: k === 'x' ? 'lost' : '' }, say[k](...a)))) : null),
          f.h !== undefined ? h('div', { class: 'dim' }, `${Math.max(0, f.h)} HP`) : null));
      }
      return out;
    },
  };
  const kinds = details ? [['deck', `Deck (${e.deck.length})`], ['items', 'Relics'], ['journey', 'Journey']] : [];
  let cur = 'deck';
  const draw = () => {
    tabs.innerHTML = ''; body.innerHTML = '';
    for (const [k, n] of kinds) tabs.append(h('button', { class: 'tab' + (cur === k ? ' on' : ''), onclick: () => { cur = k; draw(); } }, n));
    body.append(details ? views[cur]() : h('p', { class: 'dim center' }, 'This run was finished before full run details were saved, so its deck and relics are unknown. Runs you finish from now on keep everything.'));
  };
  draw();
  stacked((back) => sheet(R.char(e.char).name, h('div', null, head, tabs, body), { onClose: back }));
}
