// Non-combat screens. Each render function builds into `root` and calls `go()` to re-route.
import { h, pix, toast, sheet, closeModal } from './dom.js';
import { animSprite } from './anim.js';
import { cardEl, keywordBoxes, CHAR_NAME } from './cardview.js';
import { topbar, relicbar, itemInfo, showDeck, cardZoom, compendiumSheet, howToSheet, settingsSheet } from './overlays.js';
import { G } from '../run/run.js';
import * as Run from '../run/run.js';
import { R, cardDef } from '../engine/registry.js';
import { richText } from '../engine/text.js';
import { heroFrames, foeFrames } from '../art/sprites.js';
import { itemIcon, nodeIcon, uiIcon, cardArt } from '../art/icons.js';
import { hrand } from '../art/px.js';
import { merchantFrames, spoilsScene, eventScene } from '../art/scenes.js';
import { ACTS, VIGILS, OMENS } from '../content/acts.js';
import { CHAR_ORDER, charUnlocked, maxVigil, omensUnlocked, bondTier, getMeta, BOND_XP } from '../core/meta.js';

const screen = (cls, ...kids) => h('div', { class: 'screen ' + cls }, ...kids);
const chrome = () => [topbar(), relicbar()];

// ================= title =================
export function renderTitle(root, go, nav) {
  const has = Run.hasSave();
  const menu = h('div', { class: 'menu' });
  if (has) menu.append(h('button', { class: 'btn gold', onclick: () => { if (Run.resume()) go(); else { toast('Save could not be loaded.'); nav('title'); } } }, 'Continue'));
  menu.append(h('button', { class: 'btn' + (has ? '' : ' gold'), onclick: () => {
    if (!has) return nav('charsel');
    sheet('Start a new run?', h('div', { class: 'info' }, h('p', null, 'Your current run will be abandoned and counted as a loss.')), {
      footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Cancel'), h('button', { class: 'btn red', onclick: () => { closeModal(); Run.resume(); Run.abandonRun(); G.run = null; G.battle = null; nav('charsel'); } }, 'Abandon & start')],
    });
  } }, 'New Run'));
  menu.append(h('button', { class: 'btn', onclick: () => compendiumSheet() }, 'Compendium'));
  menu.append(h('div', { style: { display: 'flex', gap: '12px' } },
    h('button', { class: 'btn ghost', style: { flex: 1 }, onclick: () => howToSheet() }, 'How to play'),
    h('button', { class: 'btn ghost', style: { flex: 1 }, onclick: () => settingsSheet() }, 'Settings')));
  const heroes = h('div', { class: 'title-heroes' });
  CHAR_ORDER.filter(charUnlocked).forEach((id, i) => heroes.append(animSprite(heroFrames(id), 2, 'spr', { off: i })));
  root.append(screen('center title',
    h('div', { class: 'title-logo' }, 'GLOAMREACH'),
    h('div', { class: 'title-sub' }, 'the sun is dead · long live the dark'),
    heroes, menu,
    h('div', { class: 'title-foot dim' }, getMeta().stats.runs ? `${getMeta().stats.runs} runs · ${getMeta().stats.wins} victories` : 'Install: Share → Add to Home Screen')));
}

// ================= character select =================
let selChar = null, selVigil = 0, selOmens = new Set();
export function renderCharSel(root, go, nav) {
  if (!selChar || !charUnlocked(selChar)) selChar = 'hexwife';
  const tabs = h('div', { class: 'chartabs' });
  const info = h('div', { class: 'charinfo scroll' });
  const bar = h('div', { class: 'selbar' });
  const draw = () => {
    tabs.innerHTML = ''; info.innerHTML = ''; bar.innerHTML = '';
    for (const id of CHAR_ORDER) {
      const un = charUnlocked(id);
      const t = h('button', { class: 'chartab' + (id === selChar ? ' on' : '') + (un ? '' : ' locked') }, pix(heroFrames(id)[0], 1), un ? null : h('span', { class: 'lock' }, '🔒'));
      t.addEventListener('click', () => {
        if (!un) { toast({ gravecaller: 'Defeat an Act I boss to unlock.', twiceborn: 'Reach Act III to unlock.', diviner: 'Win a run to unlock.' }[id]); return; }
        selChar = id; selVigil = Math.min(selVigil, maxVigil(id)); draw();
      });
      tabs.append(t);
    }
    const ch = R.char(selChar);
    const tier = bondTier(selChar), xp = getMeta().bond[selChar] || 0;
    const nextXp = BOND_XP[tier + 1];
    info.append(animSprite(heroFrames(selChar), 3, 'big-spr'),
      h('h2', null, ch.name), h('div', { class: 'ti' }, ch.title),
      h('div', { class: 'dim' }, `${ch.hp} HP · ${ch.gold} gold · Bond ${tier}${nextXp ? ` (${xp}/${nextXp})` : ' (max)'}`),
      h('p', null, ch.blurb),
      h('div', { class: 'passive' }, h('span', { class: 'kw' }, ch.passive.name + ': '), h('span', { html: richText(ch.passive.text) })),
      h('button', { class: 'btn small ghost', onclick: () => starterSheet(selChar) }, 'Starting deck & relic'),
      h('p', { class: 'lore' }, ch.lore));
    const mv = maxVigil(selChar);
    if (mv > 0) {
      bar.append(h('div', { class: 'vigil' },
        h('button', { class: 'btn small', onclick: () => { selVigil = Math.max(0, selVigil - 1); draw(); } }, '−'),
        h('div', { class: 'v' }, selVigil ? `Vigil ${selVigil}` : 'No Vigil'),
        h('button', { class: 'btn small', onclick: () => { selVigil = Math.min(mv, selVigil + 1); draw(); } }, '+')));
      if (selVigil) bar.append(h('div', { class: 'dim small center' }, VIGILS.slice(0, selVigil).map((v) => v.text).slice(-2).join(' ') + (selVigil > 2 ? ` (+${selVigil - 2} more)` : '')));
    }
    if (omensUnlocked()) {
      const ol = h('div', { class: 'omenlist' });
      for (const o of OMENS) ol.append(h('button', { class: 'omen' + (selOmens.has(o.id) ? ' on' : ''), onclick: () => { selOmens.has(o.id) ? selOmens.delete(o.id) : selOmens.add(o.id); draw(); toast(o.text); } }, o.name));
      bar.append(ol);
    }
    bar.append(h('div', { style: { display: 'flex', gap: '12px' } },
      h('button', { class: 'btn ghost', onclick: () => nav('title') }, 'Back'),
      h('button', { class: 'btn gold', style: { minWidth: '180px' }, onclick: () => { Run.newRun(selChar, selVigil, [...selOmens]); go(); } }, 'Begin')));
  };
  draw();
  root.append(screen('charsel', tabs, info, bar));
}
function starterSheet(id) {
  const ch = R.char(id);
  const grid = h('div', { class: 'grid' });
  ch.starter.forEach((cid, i) => { const c = { u: 's' + i, id: cid, up: 0 }; const el = cardEl(c, {}); el.addEventListener('click', () => cardZoom(c)); grid.append(el); });
  sheet(`${ch.name}'s start`, h('div', null, itemInfo('relic', ch.relic), grid));
}

// ================= act intro =================
export function renderActIntro(root, go) {
  const A = ACTS[G.run.act - 1];
  root.append(screen('center actintro',
    h('div', { class: 'title-sub' }, A.sub),
    h('div', { class: 'title-logo act' }, A.name),
    h('p', { class: 'lore', style: { margin: '18px 24px' } }, A.intro),
    h('button', { class: 'btn gold', onclick: () => { Run.beginAct(); go(); } }, A.final ? 'Descend' : 'Enter')));
}

// ================= map =================
const NODE_NAME = { fight: 'Battle', elite: 'Elite', event: 'Unknown', rest: 'Rest', shop: 'Shop', treasure: 'Treasure', shrine: 'Shrine', boss: 'Boss' };
export function renderMap(root, go) {
  const r = G.run, map = r.map, A = ACTS[r.act - 1];
  const avail = Run.available();
  const isAvail = (n) => avail.some((a) => a.r === n.r && a.c === n.c && !!a.boss === !!n.boss);
  const W = Math.min(root.clientWidth || 380, 460);
  const ROWH = 76, PADB = 60, BOSSH = 150;
  const H = PADB + (map.rows - 1) * ROWH + BOSSH + 40;
  const colW = (W - 40) / 7;
  const pos = (n) => {
    const j = hrand(`${r.seed}:${r.act}:${n.r},${n.c}`);
    const jx = map.final ? 0 : (j() - 0.5) * colW * 0.22, jy = map.final ? 0 : (j() - 0.5) * 14;
    return { x: 20 + colW * (n.c + 0.5) + jx, y: H - PADB - n.r * ROWH + jy };
  };
  const bossPos = { x: W / 2, y: H - PADB - (map.rows - 1) * ROWH - BOSSH + 20 };
  const inner = h('div', { class: 'map-inner', style: { width: W + 'px', height: H + 'px' } });
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  const visited = new Set(r.visited || []);
  const line = (a, b, on) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
    l.setAttribute('stroke', on ? '#f2c55a' : '#6f6378'); l.setAttribute('stroke-width', on ? 3 : 2); l.setAttribute('stroke-dasharray', on ? '' : '4 6'); l.setAttribute('opacity', on ? 0.9 : 0.6);
    svg.append(l);
  };
  const nodes = Object.values(map.nodes);
  const curKey = r.pos && !r.pos.boss ? `${r.pos.r},${r.pos.c}` : null;
  for (const n of nodes) {
    for (const c of n.next) { const m = map.nodes[`${n.r + 1},${c}`]; if (m) line(pos(n), pos(m), visited.has(`${n.r},${n.c}`) && visited.has(`${m.r},${c}`)); }
    if (n.r === map.rows - 1) line(pos(n), bossPos, false);
  }
  inner.append(svg);
  for (const n of nodes) {
    const p = pos(n);
    const k = `${n.r},${n.c}`;
    const el = h('button', { class: 'node ' + n.type + (visited.has(k) ? ' done' : '') + (k === curKey ? ' cur' : '') + (isAvail(n) ? ' avail' : ''), style: { left: p.x + 'px', top: p.y + 'px' }, 'aria-label': NODE_NAME[n.type] }, pix(nodeIcon(n.type), 2));
    el.addEventListener('click', () => tapNode(n));
    inner.append(el);
  }
  const bossNode = { boss: true, r: map.rows, c: 3, type: 'boss' };
  const bossEl = h('button', { class: 'node boss' + (isAvail(bossNode) ? ' avail' : ''), style: { left: bossPos.x + 'px', top: bossPos.y + 'px' } }, pix(foeFrames(r.bossId, R.foe(r.bossId).size)[0], 1));
  bossEl.addEventListener('click', () => tapNode(bossNode));
  inner.append(bossEl);
  inner.append(h('div', { class: 'bossname', style: { left: bossPos.x + 'px', top: (bossPos.y + 52) + 'px' } }, R.foe(r.bossId).name));
  function tapNode(n) {
    if (!isAvail(n)) {
      if (n.boss) toast(`${R.foe(r.bossId).name} waits at the end of the act.`);
      else toast(NODE_NAME[n.type] + (visited.has(`${n.r},${n.c}`) ? ' (visited)' : ' — not reachable yet'));
      return;
    }
    r.visited = [...visited, ...(n.boss ? [] : [`${n.r},${n.c}`])];
    Run.enterNode(n);
    go();
  }
  const scroller = h('div', { class: 'map' }, inner);
  const legend = h('div', { class: 'maplegend' }, ['fight', 'elite', 'event', 'rest', 'shop', 'treasure'].map((t) => h('span', null, pix(nodeIcon(t), 1), NODE_NAME[t])));
  root.append(screen('mapscreen', ...chrome(), h('div', { class: 'acthead' }, `${A.sub} · ${A.name}`), h('div', { class: 'mapwrap' }, scroller), legend));
  // scroll so the current row is visible near the bottom
  requestAnimationFrame(() => {
    const target = avail.length ? (avail[0].boss ? bossPos.y : pos(avail[0]).y) : H;
    scroller.scrollTop = Math.max(0, target - scroller.clientHeight * 0.7);
  });
}

// ================= reward =================
export function renderReward(root, go) {
  const s = G.run.screen;
  const list = h('div', { class: 'rewards' });
  s.items.forEach((it, i) => {
    let icon, label, sub = '', desc = '';
    if (it.t === 'gold') { icon = uiIcon('coin', 'glowY', 16); label = `${it.n} gold`; }
    else if (it.t === 'cards') { icon = uiIcon('book', 'glowB', 16); label = 'Add a card to your deck'; }
    else if (it.t === 'relic') { const d = R.relic(it.id); icon = itemIcon('relic', it.id, d.art, d.char); label = d.name; sub = 'Relic'; desc = d.text; }
    else if (it.t === 'equip') { const d = R.equip(it.id); icon = itemIcon('equip', it.id, d.art); label = d.name; const cur = G.run.equip[d.slot]; sub = `${d.slot}${cur ? ` · replaces ${R.equip(cur.id).name}` : ''}`; desc = `${d.text} Active: ${d.activeText}`; }
    else if (it.t === 'draught') { const d = R.draught(it.id); icon = itemIcon('draught', it.id, d.art, d.char); label = d.name; sub = Run.canTakeDraught() ? 'Draught' : 'Draught · slots full'; desc = d.text; }
    else if (it.t === 'bossRelic') { icon = uiIcon('crown', 'glowY', 16); label = 'Choose a boss relic'; }
    const el = h('button', { class: 'reward' + (it.taken ? ' taken' : '') }, pix(icon, 2), h('div', null, label, sub ? h('small', null, sub) : null, desc ? h('span', { class: 'rdesc', html: richText(desc) }) : null));
    el.addEventListener('click', () => onReward(i, go));
    list.append(el);
  });
  const title = s.kind === 'boss' ? 'The boss falls' : s.kind === 'elite' ? 'Elite slain' : 'Victory';
  const leave = h('button', { class: 'btn gold', onclick: () => {
    const gi = s.items.findIndex((x) => !x.taken && x.t === 'gold');
    if (gi >= 0) Run.claim(gi);
    Run.leaveReward(); go();
  } }, s.kind === 'boss' ? 'Onward' : 'Continue');
  const scene = pix(spoilsScene(s.kind, G.run.act), 3, 'scene');
  root.append(screen('rewardscreen', ...chrome(), h('div', { class: 'page scroll' }, h('div', { class: 'scenewrap' }, scene), h('h2', null, title), list), h('div', { class: 'bottombar' }, leave)));
}
function onReward(i, go) {
  const s = G.run.screen, it = s.items[i];
  if (it.t === 'cards') return cardChoice(it.options, (k) => { Run.claim(i, k); go(); }, 'Choose a card');
  if (it.t === 'bossRelic') return relicChoice(it.options, (k) => { Run.claim(i, k); go(); });
  if (it.t === 'draught' && !Run.canTakeDraught()) { toast('Draught slots full. Tap a draught at the top to discard one.'); return; }
  if (it.t === 'equip' && G.run.equip[R.equip(it.id).slot]) {
    sheet('Replace equipment?', h('div', null, itemInfo('equip', it.id), h('p', { class: 'center dim' }, 'Replaces:'), itemInfo('equip', G.run.equip[R.equip(it.id).slot].id)), {
      footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Keep old'), h('button', { class: 'btn gold', onclick: () => { closeModal(); Run.claim(i); go(); } }, 'Equip new')],
    });
    return;
  }
  if (it.t === 'relic' || it.t === 'equip' || it.t === 'draught') {
    const name = it.t === 'relic' ? R.relic(it.id).name : it.t === 'equip' ? R.equip(it.id).name : R.draught(it.id).name;
    Run.claim(i); toast(`Took ${name}`); go();
    return;
  }
  Run.claim(i);
  go();
}
function cardChoice(cards, onPick, title, opts = {}) {
  let chosen = -1;
  const grid = h('div', { class: 'cardpick' });
  const kws = h('div', { class: 'kws' });
  const take = h('button', { class: 'btn gold off' }, 'Take');
  cards.forEach((c, k) => {
    const el = cardEl(c, {});
    el.addEventListener('click', () => {
      if (chosen === k) { closeModal(); onPick(k); return; }
      chosen = k;
      [...grid.children].forEach((x, j) => x.classList.toggle('chosen', j === chosen));
      take.classList.toggle('off', chosen < 0);
      kws.innerHTML = '';
      if (chosen >= 0) kws.append(h('div', { class: 'zoomcard' }, cardEl(c, { big: true }), h('div', { class: 'kws' }, keywordBoxes(c))));
    });
    grid.append(el);
  });
  take.addEventListener('click', () => { if (chosen < 0) return; closeModal(); onPick(chosen); });
  sheet(title, h('div', null, h('p', { class: 'dim center' }, 'Tap a card to read it, tap it again (or Take) to add it.'), grid, kws), {
    footer: [h('button', { class: 'btn ghost', onclick: () => { closeModal(); if (opts.onSkip) opts.onSkip(); } }, opts.skipLabel || 'Skip'), take],
    right: h('button', { class: 'btn small', onclick: () => showDeck() }, 'Deck'), noClose: true,
  });
}
function relicChoice(ids, onPick) {
  const list = h('div', { class: 'list' });
  for (const [k, id] of ids.entries()) {
    const d = R.relic(id);
    const row = h('button', { class: 'lrow' }, pix(itemIcon('relic', id, d.art, d.char), 2), h('div', null, h('b', null, d.name), h('div', { html: richText(d.text) })));
    row.addEventListener('click', () => sheet(d.name, itemInfo('relic', id), { footer: [h('button', { class: 'btn ghost', onclick: () => relicChoice(ids, onPick) }, 'Back'), h('button', { class: 'btn gold', onclick: () => { closeModal(); onPick(k); } }, 'Take')] }));
    list.append(row);
  }
  sheet('Boss relic', list);
}

// ================= shop =================
export function renderShop(root, go) {
  const st = G.run.screen.stock, gold = G.run.gold;
  const price = (it) => h('div', { class: 'price' + (gold < it.price ? ' cant' : '') + (it.sale ? ' sale' : '') }, pix(uiIcon('coin', 'glowY', 16), 1), it.price);
  const tryBuy = (kind, i, name) => {
    const it = kind === 'remove' ? st.remove : st[kind][i];
    if (G.run.gold < it.price) { toast('Not enough gold.'); return; }
    if (kind === 'draughts' && !Run.canTakeDraught()) { toast('Draught slots full.'); return; }
    if (Run.buy(kind, i)) { if (name) toast(`Bought ${name}.`); go(); }
  };
  const cards = h('div', { class: 'shopgrid' });
  st.cards.forEach((it, i) => {
    const el = cardEl(it.card, {});
    el.addEventListener('click', () => {
      const body = h('div', { class: 'zoomcard' }, cardEl(it.card, { big: true }), h('div', { class: 'kws' }, keywordBoxes(it.card)));
      sheet(cardDef(it.card).name, body, { footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Back'), h('button', { class: 'btn gold' + (gold < it.price ? ' off' : ''), onclick: () => { closeModal(); tryBuy('cards', i, cardDef(it.card).name); } }, `Buy · ${it.price}`)] });
    });
    cards.append(h('div', { class: 'shopitem' + (it.sold ? ' sold' : '') }, el, price(it)));
  });
  const items = h('div', { class: 'shoprow' });
  const addItem = (kind, k, it, i) => {
    const d = kind === 'relic' ? R.relic(it.id) : kind === 'equip' ? R.equip(it.id) : R.draught(it.id);
    const box = h('button', { class: 'ibox' }, pix(itemIcon(kind, it.id, d.art, d.char), 2), h('div', null, d.name), price(it));
    box.addEventListener('click', () => sheet(d.name, itemInfo(kind, it.id), { footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Back'), h('button', { class: 'btn gold' + (gold < it.price ? ' off' : ''), onclick: () => { closeModal(); tryBuy(k, i, d.name); } }, `Buy · ${it.price}`)] }));
    items.append(h('div', { class: 'shopitem' + (it.sold ? ' sold' : '') }, box));
  };
  st.relics.forEach((it, i) => addItem('relic', 'relics', it, i));
  st.equip.forEach((it, i) => addItem('equip', 'equip', it, i));
  st.draughts.forEach((it, i) => addItem('draught', 'draughts', it, i));
  const rem = h('button', { class: 'ibox' + (st.remove.used ? ' sold' : '') }, pix(uiIcon('flame', 'glowR', 16), 2), h('div', null, 'Remove a card'), price(st.remove));
  rem.addEventListener('click', () => { if (!st.remove.used) tryBuy('remove'); });
  items.append(h('div', { class: 'shopitem' + (st.remove.used ? ' sold' : '') }, rem));
  root.append(screen('shop', ...chrome(),
    h('div', { class: 'page scroll' }, h('div', { class: 'scenewrap' }, animSprite(merchantFrames(G.run.act), 3, 'scene', { fps: 4 })), h('h2', null, 'The Ossuary Market'), h('p', { class: 'lore' }, 'A merchant made of moths and coins. "Everything is for sale. Especially you."'),
      h('div', { class: 'cloth' }, cards), h('div', { class: 'shelf' }, items)),
    h('div', { class: 'bottombar' }, h('button', { class: 'btn gold', onclick: () => { Run.leaveShop(); go(); } }, 'Leave'))));
}

// ================= rest =================
export function renderRest(root, go) {
  const s = G.run.screen;
  const fire = animSprite([0, 1, 2, 3].map((i) => campfireFrame(i)), 4, 'campfire');
  const body = h('div', { class: 'page center' }, h('h2', null, 'A dying campfire'), fire);
  if (!s.done) {
    const heal = Run.restHealAmount();
    body.append(h('div', { class: 'restopts' },
      h('button', { class: 'restopt', onclick: () => { Run.rest('mend'); toast(`Healed ${Math.min(heal, G.run.maxHp)} HP.`); go(); } }, pix(uiIcon('heart', 'glowR', 16), 3), 'Mend', h('small', null, `Heal ${heal} HP`)),
      h('button', { class: 'restopt' + (Run.pickable('upgrade').length ? '' : ' off'), onclick: () => { if (!Run.pickable('upgrade').length) { toast('Nothing to upgrade.'); return; } Run.rest('hone'); go(); } }, pix(uiIcon('blade', 'glowY', 16), 3), 'Hone', h('small', null, 'Upgrade a card'))));
  } else body.append(h('p', { class: 'lore' }, 'The embers settle. You rise, a little more ready.'));
  root.append(screen('rest', ...chrome(), body, s.done ? h('div', { class: 'bottombar' }, h('button', { class: 'btn gold', onclick: () => { Run.proceed(); go(); } }, 'Continue')) : null));
}
const fireCache = [];
function campfireFrame(i) {
  if (fireCache[i]) return fireCache[i];
  const c = document.createElement('canvas'); c.width = 40; c.height = 40;
  const x = c.getContext('2d');
  const rnd = hrand('fire' + i);
  x.fillStyle = '#3a2418'; x.fillRect(8, 33, 24, 3); x.fillRect(11, 30, 18, 3);
  x.fillStyle = '#5a3a24'; x.fillRect(9, 33, 22, 1);
  const cols = ['#7a1e12', '#d0461c', '#f28a24', '#ffd04a', '#fff3b0'];
  for (let layer = 0; layer < 5; layer++) {
    const w = 14 - layer * 2.4, hgt = 22 - layer * 3.6;
    x.fillStyle = cols[layer];
    for (let yy = 0; yy < hgt; yy++) {
      const t = yy / hgt;
      const ww = Math.max(1, Math.round(w * (1 - t * t) + (rnd() - 0.5) * 2));
      const sx = Math.round(20 - ww / 2 + Math.sin(yy * 0.5 + i * 1.6) * t * 2.5);
      x.fillRect(sx, 31 - yy, ww, 1);
    }
  }
  for (let k = 0; k < 3; k++) { x.fillStyle = '#ffd04a'; x.fillRect(Math.round(12 + rnd() * 16), Math.round(4 + rnd() * 8), 1, 1); }
  return (fireCache[i] = c);
}

// ================= treasure =================
export function renderTreasure(root, go) {
  const s = G.run.screen;
  const body = h('div', { class: 'page center' }, h('h2', null, s.opened ? 'Inside the chest' : 'A sealed reliquary'));
  if (!s.opened) {
    body.append(h('button', { class: 'chest', onclick: () => { Run.openTreasure(); go(); } }, pix(nodeIcon('treasure'), 7)), h('p', { class: 'dim' }, 'Tap to open'));
  } else {
    const d = R.relic(s.relic);
    body.append(itemInfo('relic', s.relic));
    if (s.gold) body.append(h('div', { class: 'unlock' }, `+${s.gold} gold`));
    void d;
  }
  root.append(screen('treasure', ...chrome(), body, s.opened ? h('div', { class: 'bottombar' }, h('button', { class: 'btn gold', onclick: () => { Run.proceed(); go(); } }, 'Continue')) : null));
}

// ================= event =================
export function renderEvent(root, go) {
  const r = G.run, s = r.screen;
  const ev = R.event(s.id);
  const page = ev.pages[s.page];
  const art = h('div', { class: 'scenewrap' }, pix(eventScene(ev.id, ev.art, r.act), 3, 'scene'));
  const choices = h('div', { class: 'choices' });
  page.choices.forEach((ch, i) => {
    const ok = !ch.cond || ch.cond(r, Run.eventApi());
    const desc = typeof ch.desc === 'function' ? ch.desc(r) : ch.desc;
    const b = h('button', { class: 'choice', disabled: !ok }, h('span', { html: richText(ch.label) }), desc ? h('small', { html: richText(desc) }) : null);
    b.addEventListener('click', () => { if (!ok) return; Run.chooseEvent(i); go(); });
    choices.append(b);
  });
  const text = typeof page.text === 'function' ? page.text(r) : page.text;
  root.append(screen('event', ...chrome(), h('div', { class: 'page scroll' }, h('div', { class: 'eventbox panel' }, art, h('h2', null, ev.title), h('p', { html: richText(text) }), choices))));
}

// ================= pick (remove / upgrade / transform / duplicate) =================
const PICK_TITLE = { upgrade: 'Upgrade a card', remove: 'Remove a card', removeCurse: 'Remove a curse', transform: 'Transform a card', duplicate: 'Duplicate a card' };
export function renderPick(root, go) {
  const s = G.run.screen;
  const opts = Run.pickable(s.mode);
  const n = s.n || 1;
  const chosen = new Set();
  const grid = h('div', { class: 'grid' });
  const confirm = h('button', { class: 'btn gold off' }, 'Confirm');
  const order = { attack: 0, skill: 1, power: 2, status: 3, curse: 4 };
  opts.sort((a, b) => (order[cardDef(a).type] - order[cardDef(b).type]) || cardDef(a).name.localeCompare(cardDef(b).name));
  for (const c of opts) {
    const wrap = h('div', { class: 'pickwrap' });
    const draw = () => { wrap.innerHTML = ''; const show = s.mode === 'upgrade' && chosen.has(c.u) ? { ...c, up: 1 } : c; const el = cardEl(show, { cls: chosen.has(c.u) ? 'chosen' : '' }); wrap.append(el); };
    draw();
    wrap.addEventListener('click', () => {
      if (chosen.has(c.u)) chosen.delete(c.u); else { if (chosen.size >= n) { const first = chosen.values().next().value; chosen.delete(first); redraw[first] && redraw[first](); } chosen.add(c.u); }
      draw();
      confirm.classList.toggle('off', chosen.size === 0);
      confirm.textContent = chosen.size ? `Confirm (${chosen.size}/${n})` : 'Confirm';
    });
    redraw[c.u] = draw;
    grid.append(wrap);
  }
  confirm.addEventListener('click', () => { if (!chosen.size) return; Run.confirmPick([...chosen]); go(); });
  const cancel = s.rest ? h('button', { class: 'btn ghost', onclick: () => { G.run.screen = { type: 'rest', done: false }; Run.save(); go(); } }, 'Back') : null;
  const skip = !s.rest && !s.shop ? h('button', { class: 'btn ghost', onclick: () => { Run.confirmPick([]); go(); } }, 'Skip') : null;
  root.append(screen('pick', ...chrome(), h('div', { class: 'page scroll' }, h('h2', null, PICK_TITLE[s.mode] || 'Choose'), s.mode === 'upgrade' ? h('p', { class: 'dim' }, 'Selected cards preview their upgrade.') : null, grid), h('div', { class: 'bottombar' }, cancel, skip, confirm)));
}
const redraw = {};

// ================= offer (choose 1 of N cards from an event) =================
export function renderOffer(root, go) {
  const s = G.run.screen;
  root.append(screen('offer', ...chrome(), h('div', { class: 'page center' }, h('h2', null, 'An offering'))));
  cardChoice(s.cards, (k) => { Run.takeOffer(k); go(); }, 'Choose a card', { onSkip: () => { Run.takeOffer(-1); go(); } });
}

// ================= death / victory =================
export function renderEnd(root, go, nav) {
  const r = G.run, s = r.screen;
  const won = s.type === 'victory';
  const st = r.stats;
  const mins = Math.max(1, Math.round((Date.now() - st.startedAt) / 60000));
  root.append(screen('center end',
    h('div', { class: 'endtitle' }, won ? 'The Dawn Returns' : s.abandoned ? 'Run Abandoned' : 'You Have Fallen'),
    animSprite(heroFrames(r.char), 3, 'spr' + (won ? '' : ' fallen')),
    h('p', { class: 'lore', style: { margin: '10px 24px' } }, won ? 'The Heart stops. Somewhere far above, for the first time in a hundred years, the sky turns grey, then gold.' : `${R.char(r.char).name} fell in ${ACTS[r.act - 1].name}. The Gloam keeps what it takes.`),
    h('div', { class: 'endstats' }, `Floor ${st.floors} · Act ${r.act}${r.vigil ? ` · Vigil ${r.vigil}` : ''}`, h('br'), `${st.kills} foes slain · ${st.elitesKilled} elites · ${st.bossesKilled} bosses`, h('br'), `${st.cardsPlayed} cards played · ${st.goldEarned} gold earned · ${mins} min`),
    h('div', { class: 'unlocks' }, (s.msgs || []).map((m) => h('div', { class: 'unlock' }, m))),
    h('div', { class: 'menu' },
      h('button', { class: 'btn gold', onclick: () => { G.run = null; G.battle = null; nav('charsel'); } }, 'New Run'),
      h('button', { class: 'btn', onclick: () => { G.run = null; G.battle = null; nav('title'); } }, 'Title'))));
  void go;
}
