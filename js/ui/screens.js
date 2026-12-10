// Non-combat screens. Each render function builds into `root` and calls `go()` to re-route.
import { h, toast, sheet, closeModal, openModal } from './dom.js';
import { cardEl, RARITY, keywordBoxes } from './cardview.js';
import { topbar, relicbar, itemInfo, showDeck, cardZoom, compendiumSheet, howToSheet, settingsSheet } from './overlays.js';
import { G } from '../run/run.js';
import * as Run from '../run/run.js';
import { R, cardDef } from '../engine/registry.js';
import { richText } from '../engine/text.js';
import { sprite, spriteSize, icon, itemIcon, nodeIcon, glyph, sceneUrl } from '../art/ink.js';
import { hrand, RAMPS } from '../art/px.js';
import { FxLayer } from './fx.js';
import { juice, cardScene } from './juice.js';
import { ACTS, VIGILS, OMENS } from '../content/acts.js';
import { CHAR_ORDER, charUnlocked, maxVigil, omensUnlocked, bondTier, getMeta, BOND_XP } from '../core/meta.js';

const screen = (cls, ...kids) => h('div', { class: 'screen ' + cls }, ...kids);
const chrome = () => [topbar(), relicbar()];
const rule = () => h('div', { class: 'rule' }, h('i'));
const heading = (title, sub) => h('div', { class: 'heading' }, sub ? h('div', { class: 'eyebrow' }, sub) : null, h('h1', null, title), rule());
const socket = (ic, cls = '') => h('div', { class: 'socket ' + cls }, ic);
const stagger = (els) => els.forEach((e, i) => { e.style.animationDelay = 0.12 + i * 0.08 + 's'; });
/** sprite scaled so its drawing is `px` CSS pixels tall */
const fit = (id, px, cls, opts) => { const s = spriteSize(id); return sprite(id, px / (s.h * s.k), cls, opts); };
const standing = (id, px, cls = '', opts = {}) => h('div', { class: 'stand ' + cls }, h('div', { class: 'ground' }), fit(id, px, '', opts));

// ================= title =================
export function renderTitle(root, go, nav) {
  const has = Run.hasSave();
  const menu = h('div', { class: 'menu' });
  if (has) menu.append(h('button', { class: 'btn gold big', onclick: () => { if (Run.resume()) go(); else { toast('Save could not be loaded.'); nav('title'); } } }, 'Continue'));
  menu.append(h('button', { class: 'btn big' + (has ? '' : ' gold'), onclick: () => {
    if (!has) return nav('charsel');
    sheet('Start a new run?', h('div', { class: 'info' }, h('p', null, 'Your current run will be abandoned and counted as a loss.')), {
      footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Cancel'), h('button', { class: 'btn red', onclick: () => { closeModal(); Run.resume(); Run.abandonRun(); G.run = null; G.battle = null; nav('charsel'); } }, 'Abandon & start')],
    });
  } }, 'New Run'));
  const tile = (ic, label, fn) => h('button', { class: 'tile', onclick: fn }, icon(ic), h('span', null, label));
  menu.append(h('div', { class: 'tiles' }, tile('book', 'Compendium', () => compendiumSheet()), tile('lantern', 'How to play', () => howToSheet()), tile('hourglass', 'Settings', () => settingsSheet())));
  // everyone you can play sits around the fire; those still locked are shadows
  const spots = { hexwife: [16, 30, false, 178], bellmonk: [31, 36.5, false, 158], gravecaller: [85, 30, true, 178], twiceborn: [71, 36.5, true, 158], diviner: [50, 43.5, false, 128] };
  const camp = h('div', { class: 'camp' });
  const fire = standing('campfire', 108, 'fire', { dur: 0.9 });
  fire.style.left = '50%'; fire.style.bottom = '40.6vh';
  for (const id of ['diviner', 'bellmonk', 'twiceborn', 'hexwife', 'gravecaller']) {
    if (id === 'bellmonk') camp.append(fire);
    const [x, up, flip, px] = spots[id];
    const el = standing(id, Math.min(px, window.innerHeight * px / 844), charUnlocked(id) ? '' : 'shadow', { flip });
    el.style.left = x + '%'; el.style.bottom = (up === 30 && window.innerHeight < 720 ? 35 : up) + 'vh';
    camp.append(el);
  }
  const st = getMeta().stats;
  root.append(screen('title',
    h('div', { class: 'logo' }, h('div', { class: 'word' }, h('small', null, 'The Last'), 'Lantern'), rule(), h('div', { class: 'motto' }, 'The sun is dead. Long live the dark.')),
    camp, menu,
    h('div', { class: 'title-foot' }, st.runs ? [h('span', null, `${st.runs} run${st.runs === 1 ? '' : 's'}`), h('i'), h('span', null, `${st.wins} victor${st.wins === 1 ? 'y' : 'ies'}`)] : 'Share → Add to Home Screen to install')));
}

// ================= character select =================
let selChar = null, selVigil = 0, selOmens = new Set();
const HOME = { hexwife: 'mirewood', bellmonk: 'cloister', gravecaller: 'crypt', twiceborn: 'crown', diviner: 'rest' };
const UNLOCK = { gravecaller: 'Defeat an Act I boss to unlock.', twiceborn: 'Reach Act III to unlock.', diviner: 'Win a run to unlock.' };
export function charBackdrop() { return HOME[selChar] || 'mirewood'; }
export function renderCharSel(root, go, nav) {
  if (!selChar || !charUnlocked(selChar)) selChar = 'hexwife';
  const wrap = screen('charsel');
  const draw = () => {
    wrap.innerHTML = '';
    window.dispatchEvent(new CustomEvent('gloam:backdrop', { detail: charBackdrop() }));
    const ch = R.char(selChar);
    const tier = bondTier(selChar), xp = getMeta().bond[selChar] || 0, prev = BOND_XP[tier] || 0, nextXp = BOND_XP[tier + 1];
    const rel = R.relic(ch.relic);
    const tabs = h('div', { class: 'chartabs' });
    for (const id of CHAR_ORDER) {
      const un = charUnlocked(id);
      const t = h('button', { class: 'chartab' + (id === selChar ? ' on' : '') + (un ? '' : ' locked'), 'aria-label': R.char(id).name }, h('div', { class: 'face' }, fit(id, 132, 'still')), un ? null : glyph('lock'));
      t.addEventListener('click', () => {
        if (!un) { toast(UNLOCK[id]); return; }
        selChar = id; selVigil = Math.min(selVigil, maxVigil(id)); draw();
      });
      tabs.append(t);
    }
    const mv = maxVigil(selChar);
    const opts = h('div', { class: 'diff' });
    if (mv > 0) {
      opts.append(h('div', { class: 'vigil' },
        h('button', { class: 'step', 'aria-label': 'Lower', onclick: () => { selVigil = Math.max(0, selVigil - 1); draw(); } }, glyph('back')),
        h('button', { class: 'v', onclick: () => sheet('Vigil', h('div', { class: 'list' }, h('p', { class: 'dim' }, 'Win to unlock the next Vigil. Each adds one rule on top of all the ones before it.'), VIGILS.map((v) => h('div', { class: 'lrow' + (v.n <= selVigil ? '' : ' locked') }, h('div', null, h('b', null, `Vigil ${v.n} · ${v.name}`), h('div', null, v.text)))))) }, selVigil ? `Vigil ${selVigil} · ${VIGILS[selVigil - 1].name}` : 'No Vigil'),
        h('button', { class: 'step', 'aria-label': 'Higher', onclick: () => { selVigil = Math.min(mv, selVigil + 1); draw(); } }, glyph('fwd'))));
    }
    if (omensUnlocked()) for (const o of OMENS) opts.append(h('button', { class: 'omen' + (selOmens.has(o.id) ? ' on' : ''), onclick: () => { selOmens.has(o.id) ? selOmens.delete(o.id) : selOmens.add(o.id); draw(); toast(o.text); } }, o.name));
    const art = h('div', { class: 'char-art' }, standing(selChar, Math.min(300, window.innerHeight * 0.36)));
    wrap.append(
      h('div', { class: 'char-top' }, h('button', { class: 'iconbtn', onclick: () => nav('title'), 'aria-label': 'Back' }, glyph('back')), h('div', { class: 'eyebrow' }, 'Choose your wanderer'), h('button', { class: 'iconbtn', onclick: () => loreSheet(selChar), 'aria-label': 'Story' }, glyph('book'))),
      art,
      h('div', { class: 'char-name' }, h('h1', null, ch.name), h('div', { class: 'ti' }, ch.title)),
      h('div', { class: 'panel char-panel' },
        h('div', { class: 'chips' },
          h('span', { class: 'chip' }, glyph('heart'), ch.hp), h('span', { class: 'chip' }, glyph('coin'), ch.gold),
          h('span', { class: 'chip bond' }, `Bond ${tier}`, h('i', null, h('b', { style: { width: (nextXp ? Math.min(100, ((xp - prev) / (nextXp - prev)) * 100) : 100) + '%' } })))),
        h('div', { class: 'char-body scroll' },
          h('div', { class: 'feat' }, socket(icon(HOME_ICON[selChar])), h('div', null, h('b', null, ch.passive.name), h('span', { html: richText(ch.passive.text) }))),
          h('button', { class: 'feat', onclick: () => starterSheet(selChar) }, socket(itemIcon('relic', rel.id, rel.art)), h('div', null, h('b', null, rel.name), h('span', { html: richText(rel.text) }))),
          h('button', { class: 'feat more', onclick: () => starterSheet(selChar) }, socket(icon('cards')), h('div', null, h('b', null, 'Starting deck'), h('span', null, `${ch.starter.length} cards. Tap to look through them.`))))),
      ...(opts.children.length ? [opts] : []),
      tabs,
      h('div', { class: 'char-go' }, h('button', { class: 'btn gold big', onclick: () => { Run.newRun(selChar, selVigil, [...selOmens]); go(); } }, 'Begin')));
  };
  draw();
  root.append(wrap);
}
const HOME_ICON = { hexwife: 'eye', bellmonk: 'bell', gravecaller: 'skull', twiceborn: 'mirror', diviner: 'dice' };
function loreSheet(id) {
  const ch = R.char(id);
  sheet(ch.name, h('div', { class: 'info' }, h('div', { class: 'portrait' }, fit(id, 220)), h('div', { class: 'center dim' }, ch.title), h('p', null, ch.blurb), h('p', { class: 'lore' }, ch.lore)));
}
function starterSheet(id) {
  const ch = R.char(id);
  const grid = h('div', { class: 'grid' });
  ch.starter.forEach((cid, i) => { const c = { u: 's' + i, id: cid, up: 0 }; const el = cardEl(c, {}); el.addEventListener('click', () => cardZoom(c)); grid.append(el); });
  sheet(`${ch.name}'s start`, h('div', null, itemInfo('relic', ch.relic), rule(), grid));
}

// ================= act intro =================
export function renderActIntro(root, go) {
  const A = ACTS[G.run.act - 1];
  root.append(screen('actintro',
    h('div', { class: 'actname' }, h('div', { class: 'eyebrow' }, A.sub), h('h1', null, A.name), rule()),
    h('div', { class: 'grow' }, h('div', { class: 'walker' }, standing(G.run.char, Math.min(250, window.innerHeight * 0.3)))),
    h('div', { class: 'panel' }, h('p', { class: 'lore' }, A.intro)),
    h('div', { class: 'bottombar' }, h('button', { class: 'btn gold big', onclick: () => { Run.beginAct(); go(); } }, A.final ? 'Descend' : 'Enter'))));
}

// ================= map =================
const NODE_NAME = { fight: 'Battle', elite: 'Elite', event: 'Unknown', rest: 'Rest', shop: 'Shop', treasure: 'Treasure', shrine: 'Shrine', boss: 'Boss' };
export function renderMap(root, go) {
  const r = G.run, map = r.map, A = ACTS[r.act - 1];
  const avail = Run.available();
  const isAvail = (n) => avail.some((a) => a.r === n.r && a.c === n.c && !!a.boss === !!n.boss);
  const W = Math.min(root.clientWidth || 380, 520);
  const ROWH = 82, PADB = 74, BOSSH = 150;
  const H = Math.max(PADB + (map.rows - 1) * ROWH + BOSSH + 170, root.clientHeight - 150);
  const colW = (W - 24) / 7;
  const pos = (n) => {
    const j = hrand(`${r.seed}:${r.act}:${n.r},${n.c}`);
    const jx = map.final ? 0 : (j() - 0.5) * colW * 0.06, jy = map.final ? 0 : (j() - 0.5) * 14;
    return { x: 12 + colW * (n.c + 0.5) + jx, y: H - PADB - n.r * ROWH + jy };
  };
  const bossPos = { x: W / 2, y: H - PADB - (map.rows - 1) * ROWH - BOSSH };
  const inner = h('div', { class: 'map-inner', style: { width: W + 'px', height: H + 'px', backgroundImage: `url(${sceneUrl('map_' + A.id)})` } });
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  const visited = new Set(r.visitedAct === r.act ? r.visited || [] : []) /* each act starts fresh */;
  const curKey = r.pos && !r.pos.boss ? `${r.pos.r},${r.pos.c}` : null;
  const trail = (a, b, kind, seed) => {
    const j = hrand(seed), mx = (a.x + b.x) / 2 + (j() - 0.5) * 22, my = (a.y + b.y) / 2 + (j() - 0.5) * 10;
    const d = `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`;
    for (const cls of ['under', 'over ' + kind]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'trail ' + cls); svg.append(p); }
  };
  const nodes = Object.values(map.nodes);
  for (const n of nodes) {
    const here = `${n.r},${n.c}` === curKey;
    for (const c of n.next) { const m = map.nodes[`${n.r + 1},${c}`]; if (m) trail(pos(n), pos(m), visited.has(`${n.r},${n.c}`) && visited.has(`${m.r},${c}`) ? 'walked' : here ? 'next' : '', `${n.r},${n.c}>${c}`); }
    if (n.r === map.rows - 1) trail(pos(n), bossPos, here ? 'next' : '', `${n.c}>b`);
  }
  inner.append(svg, h('div', { class: 'mapmist' }), h('div', { class: 'mapmist two' }));
  for (const n of nodes) {
    const p = pos(n), k = `${n.r},${n.c}`;
    const el = h('button', { class: 'node ' + n.type + (k === curKey ? ' cur' : '') + (isAvail(n) ? ' avail' : ''), style: { left: p.x + 'px', top: p.y + 'px' }, 'aria-label': NODE_NAME[n.type] },
      nodeIcon(n.type), k === curKey ? h('div', { class: 'me' }, fit(r.char, 62)) : null);
    el.addEventListener('click', () => tapNode(n));
    inner.append(el);
  }
  const bossNode = { boss: true, r: map.rows, c: 3, type: 'boss' };
  const bs = spriteSize(r.bossId);
  const bossEl = h('button', { class: 'node boss' + (isAvail(bossNode) ? ' avail' : ''), style: { left: bossPos.x + 'px', top: bossPos.y + 'px' }, 'aria-label': 'Boss' }, h('div', { class: 'lair' }, sprite(r.bossId, 116 / (Math.max(bs.h, bs.w) * bs.k))));
  bossEl.addEventListener('click', () => tapNode(bossNode));
  inner.append(bossEl, h('div', { class: 'bossname', style: { left: bossPos.x + 'px', top: bossPos.y + 62 + 'px' } }, R.foe(r.bossId).name));
  let moving = false;
  function tapNode(n) {
    if (!isAvail(n)) {
      if (n.boss) toast(`${R.foe(r.bossId).name} waits at the end of the act.`);
      else toast(NODE_NAME[n.type] + (visited.has(`${n.r},${n.c}`) ? ' (visited)' : ': not reachable yet'));
      return;
    }
    if (moving) return;
    const enter = () => { r.visitedAct = r.act; r.visited = [...visited, ...(n.boss ? [] : [`${n.r},${n.c}`])]; Run.enterNode(n); go(); const t = G.run.screen.type; if (n.type === 'event' && SURPRISE[t]) toast(SURPRISE[t]); };
    if ((window.__speed || 1) <= 0.05) { enter(); return; }
    // your wanderer walks the path, then the dark closes over the place they reached
    moving = true;
    const to = n.boss ? bossPos : pos(n), me = inner.querySelector('.node .me'), k = window.__speed || 1;
    const from = curKey ? pos(map.nodes[curKey]) : { x: to.x - 20, y: H - 4 };
    if (me) me.remove();
    const left = to.x < from.x - 4, w = h('div', { class: 'walkman', style: { left: from.x + 'px', top: from.y + 'px' } }, fit(r.char, 62, '', { flip: left }));
    inner.append(w);
    const steps = 4, dx = to.x - from.x, dy = to.y - from.y, fr = [];
    for (let i = 0; i <= steps * 2; i++) { const t = i / (steps * 2); fr.push({ transform: `translate(${dx * t}px, ${dy * t - (i % 2) * 9}px) rotate(${i % 2 ? (i % 4 === 1 ? 4 : -4) : 0}deg)` }); }
    w.animate(fr, { duration: 620 * k, fill: 'both', easing: 'ease-in-out' });
    scroller.scrollTo({ top: Math.max(0, to.y - scroller.clientHeight * 0.55), behavior: 'smooth' });
    setTimeout(() => {
      if (!inner.isConnected) return;
      const mr = inner.getBoundingClientRect(), el = h('div', { class: 'iris close' }, h('i', { style: { left: mr.left + to.x + 'px', top: mr.top + to.y + 'px' } }));
      document.body.append(el);
      setTimeout(() => { el.remove(); if (inner.isConnected) enter(); }, 400 * k);
    }, 660 * k);
  }
  const scroller = h('div', { class: 'map' }, inner);
  const legend = h('div', { class: 'maplegend' }, ['fight', 'elite', 'event', 'rest', 'shop', 'treasure'].map((t) => h('span', null, nodeIcon(t), NODE_NAME[t])));
  root.append(screen('mapscreen', ...chrome(), h('div', { class: 'mapwrap' }, scroller, h('div', { class: 'plaque' }, h('small', null, A.sub), h('b', null, A.name))), legend));
  requestAnimationFrame(() => {
    const target = avail.length ? (avail[0].boss ? bossPos.y : pos(avail[0]).y) : H;
    scroller.scrollTop = Math.max(0, target - scroller.clientHeight * 0.62);
  });
}

// ================= reward =================
export function renderReward(root, go) {
  const s = G.run.screen;
  const list = h('div', { class: 'rewards' });
  s.items.forEach((it, i) => {
    let ic, label, sub = '', desc = '', cls = '';
    if (it.t === 'gold') { ic = icon('coin'); label = `${it.n} Gold`; cls = 'gold'; }
    else if (it.t === 'cards') { ic = icon('cards'); label = 'Add a card'; sub = `Choose 1 of ${it.options.length}`; cls = 'cards'; }
    else if (it.t === 'relic') { const d = R.relic(it.id); ic = itemIcon('relic', it.id, d.art); label = d.name; sub = `${{ common: 'Common', uncommon: 'Uncommon', rare: 'Rare', boss: 'Boss', shop: 'Shop' }[d.rarity] || ''} relic`; desc = d.text; cls = d.rarity; }
    else if (it.t === 'equip') { const d = R.equip(it.id); ic = itemIcon('equip', it.id, d.art); label = d.name; const cur = G.run.equip[d.slot]; sub = `${d.slot[0].toUpperCase() + d.slot.slice(1)}${cur ? `, replaces ${R.equip(cur.id).name}` : ''}`; desc = `${d.text} Active: ${d.activeText}`; cls = 'uncommon'; }
    else if (it.t === 'draught') { const d = R.draught(it.id); ic = itemIcon('draught', it.id, d.art); label = d.name; sub = Run.canTakeDraught() ? 'Draught' : 'Draught (slots full)'; desc = d.text; }
    else if (it.t === 'bossRelic') { ic = icon('crown'); label = 'Boss relic'; sub = 'Choose 1 of 3'; cls = 'rare'; }
    const el = h('button', { class: 'reward ' + cls + (it.taken ? ' taken' : '') }, socket(ic, cls), h('div', { class: 'rtext' }, h('b', null, label), sub ? h('small', null, sub) : null, desc ? h('span', { class: 'rdesc', html: richText(desc) }) : null), it.taken ? glyph('check') : glyph('fwd'));
    el.addEventListener('click', () => onReward(i, go, el));
    list.append(el);
  });
  stagger([...list.children]);
  const title = s.kind === 'boss' ? 'The boss falls' : s.kind === 'elite' ? 'Elite slain' : s.kind === 'find' ? 'A find' : 'Victory';
  const leave = h('button', { class: 'btn gold big', onclick: () => {
    const gi = s.items.findIndex((x) => !x.taken && x.t === 'gold');
    if (gi >= 0) Run.claim(gi);
    const left = s.items.filter((x) => !x.taken && (x.t === 'relic' || x.t === 'bossRelic' || x.t === 'equip' || (x.t === 'cards' && !x.seen)));
    const done = () => { Run.leaveReward(); go(); };
    if (!left.length) return done();
    sheet('Leave without it?', h('div', { class: 'info' }, h('p', { class: 'center' }, `You have not taken: ${left.map((x) => (x.t === 'cards' ? 'a card' : x.t === 'bossRelic' ? 'a boss relic' : x.t === 'relic' ? R.relic(x.id).name : R.equip(x.id).name)).join(', ')}.`)), { footer: [h('button', { class: 'btn ghost', onclick: () => { closeModal(); done(); } }, 'Leave it'), h('button', { class: 'btn gold', onclick: () => closeModal() }, 'Go back')] });
  } }, s.kind === 'boss' ? 'Onward' : 'Continue');
  root.append(screen('rewardscreen', ...chrome(), heading(title),
    h('div', { class: 'spoils' }, h('div', { class: 'rays' }), standing(G.run.char, 178, 'sp-hero'), standing(s.kind === 'normal' ? 'loot' : 'chest_open', s.kind === 'normal' ? 104 : 148, 'sp-loot')),
    h('div', { class: 'panel grow reward-panel' }, h('div', { class: 'scroll' }, list)), h('div', { class: 'bottombar' }, leave)));
}
function onReward(i, go, el) {
  const s = G.run.screen, it = s.items[i];
  if (it.t === 'cards') it.seen = 1;
  if (it.t === 'cards') return cardChoice(it.options, (k) => juice(null, () => { Run.claim(i, k); go(); }), 'Choose a card');
  if (it.t === 'bossRelic') return relicChoice(it.options, (k) => juice(null, () => { Run.claim(i, k); go(); }));
  if (it.t === 'draught' && !Run.canTakeDraught()) { toast('Draught slots full. Tap a draught at the top to discard one.'); return; }
  if (it.t === 'equip' && G.run.equip[R.equip(it.id).slot]) {
    sheet('Replace equipment?', h('div', null, itemInfo('equip', it.id), h('p', { class: 'center dim' }, 'Replaces:'), itemInfo('equip', G.run.equip[R.equip(it.id).slot].id)), {
      footer: [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Keep old'), h('button', { class: 'btn gold', onclick: () => { closeModal(); juice(el, () => { Run.claim(i); go(); }); } }, 'Equip new')],
    });
    return;
  }
  if (it.t === 'relic' || it.t === 'equip' || it.t === 'draught') {
    const name = it.t === 'relic' ? R.relic(it.id).name : it.t === 'equip' ? R.equip(it.id).name : R.draught(it.id).name;
    juice(el, () => { Run.claim(i); go(); }); toast(`Took ${name}`);
    return;
  }
  juice(el, () => { Run.claim(i); go(); });
}
/** Full-screen card pick: the options in a row, the chosen one shown large below. */
function cardChoice(cards, onPick, title, opts = {}) {
  let chosen = -1;
  const grid = h('div', { class: 'cardpick n' + cards.length });
  const detail = h('div', { class: 'pick-detail' });
  const take = h('button', { class: 'btn gold' }, 'Take');
  const choose = (k) => {
    chosen = k;
    [...grid.children].forEach((x, j) => x.classList.toggle('chosen', j === k));
    detail.innerHTML = '';
    detail.append(h('div', { class: 'zoomcard' }, cardEl(cards[k], { big: true })), h('div', { class: 'kws' }, keywordBoxes(cards[k])));
  };
  cards.forEach((c, k) => { const el = cardEl(c, {}); el.addEventListener('click', () => choose(k)); grid.append(el); });
  stagger([...grid.children]);
  take.addEventListener('click', () => { if (chosen < 0) return; closeModal(); onPick(chosen); });
  openModal(h('div', { class: 'sheet pick-sheet' },
    h('div', { class: 'sheet-head' }, h('h2', null, title), h('button', { class: 'btn small', onclick: () => { const keep = document.querySelector('#modal').firstChild; showDeck({ onClose: () => openModal(keep) }); } }, 'Deck')),
    grid, h('div', { class: 'sheet-body scroll' }, detail),
    h('div', { class: 'bottombar' }, opts.onBack ? h('button', { class: 'btn ghost', onclick: () => { closeModal(); opts.onBack(); } }, 'Back') : null,
      h('button', { class: 'btn ghost', onclick: () => { closeModal(); if (opts.onSkip) opts.onSkip(); } }, opts.onSkip ? 'Skip' : 'Back'), take)));
  if (cards.length) choose(Math.floor(cards.length / 2));
}
function relicChoice(ids, onPick) {
  const list = h('div', { class: 'rewards' });
  for (const [k, id] of ids.entries()) {
    const d = R.relic(id);
    const row = h('button', { class: 'reward lrow rare' }, socket(itemIcon('relic', id, d.art), 'rare'), h('div', { class: 'rtext' }, h('b', null, d.name), h('span', { class: 'rdesc', html: richText(d.text) })), glyph('fwd'));
    row.addEventListener('click', () => sheet(d.name, itemInfo('relic', id), { footer: [h('button', { class: 'btn ghost', onclick: () => relicChoice(ids, onPick) }, 'Back'), h('button', { class: 'btn gold', onclick: () => { closeModal(); onPick(k); } }, 'Take')] }));
    list.append(row);
  }
  sheet('Boss relic', h('div', { class: 'relic-choice' }, h('div', { class: 'crownlight' }, icon('crown')), h('p', { class: 'lore' }, 'Take one. The others return to the dark.'), list));
}

// ================= shop =================
// the moth who keeps the shop has opinions
const LINES = {
  hello: ['Everything is for sale. Especially you.', 'Mind the candles. They are mine.', 'You smell of lamp oil. Lovely.', 'Gold first. Questions never.', 'Ah, a customer with a pulse!'],
  chat: ['Moths do not bite. Mostly.', 'I knew the sun. Dreadful tipper.', 'No refunds. No returns. No ghosts.', 'Touch my wings and I double the price.', 'Was the dark always this thick?', 'Buy something. The shelf is lonely.'],
  buy: ['A fine choice. Truly. No, truly.', 'It was cursed anyway.', 'Pleasure robbing you.', 'Use it before it uses you.', 'Oh, I will miss that one.'],
  burn: ['Ashes to ashes. Smells divine.', 'I do love a little fire.'],
  poor: ['That is not enough gold, dear.', 'I do not take buttons.', 'Come back heavier.'],
};
let shopSays = '', shopFor = '';
const pickLine = (k) => { const l = LINES[k].filter((x) => x !== shopSays); return l[Math.floor(Math.random() * l.length)]; };
export function renderShop(root, go) {
  const st = G.run.screen.stock, gold = G.run.gold;
  if (!shopSays || shopFor !== `${G.run.seed}:${G.run.stats.floors}`) { shopSays = pickLine('hello'); shopFor = `${G.run.seed}:${G.run.stats.floors}`; }
  const quip = h('div', { class: 'quip' }, shopSays);
  const say = (t) => { shopSays = t; quip.textContent = t; quip.classList.remove('again'); void quip.offsetWidth; quip.classList.add('again'); };
  const price = (it) => h('div', { class: 'price' + (gold < it.price ? ' cant' : '') + (it.sale ? ' sale' : '') }, glyph('coin'), it.price);
  const tryBuy = (kind, i, name, from) => {
    const it = kind === 'remove' ? st.remove : st[kind][i];
    if (G.run.gold < it.price) { toast('Not enough gold.'); say(pickLine('poor')); return; }
    if (kind === 'draughts' && !Run.canTakeDraught()) { toast('Draught slots full.'); return; }
    let ok = false;
    juice(from, () => { ok = Run.buy(kind, i); if (ok) { if (name) toast(`Bought ${name}.`); shopSays = pickLine(kind === 'remove' ? 'burn' : 'buy'); go(); } });
  };
  const buyBtns = (it, fn) => [h('button', { class: 'btn ghost', onclick: () => closeModal() }, 'Back'), h('button', { class: 'btn gold' + (gold < it.price ? ' off' : ''), onclick: () => { closeModal(); fn(); } }, `Buy · ${it.price}`)];
  const cards = h('div', { class: 'shopgrid' });
  st.cards.forEach((it, i) => {
    const el = cardEl(it.card, {});
    el.addEventListener('click', () => sheet(cardDef(it.card).name, h('div', { class: 'pick-detail' }, h('div', { class: 'zoomcard' }, cardEl(it.card, { big: true })), h('div', { class: 'kws' }, keywordBoxes(it.card))), { footer: buyBtns(it, () => tryBuy('cards', i, cardDef(it.card).name, el)) }));
    cards.append(h('div', { class: 'shopitem' + (it.sold ? ' sold' : '') }, el, price(it)));
  });
  const items = h('div', { class: 'shoprow' });
  const addItem = (kind, k, it, i) => {
    const d = kind === 'relic' ? R.relic(it.id) : kind === 'equip' ? R.equip(it.id) : R.draught(it.id);
    const box = h('button', { class: 'ibox' }, socket(itemIcon(kind, it.id, d.art), d.rarity || ''), h('div', { class: 'iname' }, d.name), RARITY[d.rarity] ? h('div', { class: 'irar ' + d.rarity }, RARITY[d.rarity]) : null, price(it));
    box.addEventListener('click', () => sheet(d.name, h('div', null, itemInfo(kind, it.id), kind === 'equip' && G.run.equip[d.slot] ? h('p', { class: 'center dim' }, `Replaces your ${R.equip(G.run.equip[d.slot].id).name}.`) : null), { footer: buyBtns(it, () => tryBuy(k, i, d.name, box)) }));
    items.append(h('div', { class: 'shopitem' + (it.sold ? ' sold' : '') }, box));
  };
  st.relics.forEach((it, i) => addItem('relic', 'relics', it, i));
  st.equip.forEach((it, i) => addItem('equip', 'equip', it, i));
  st.draughts.forEach((it, i) => addItem('draught', 'draughts', it, i));
  const rem = h('button', { class: 'ibox' }, socket(icon('flame'), 'burn'), h('div', { class: 'iname' }, 'Burn a card'), price(st.remove));
  rem.addEventListener('click', () => { if (!st.remove.used && Run.buy('remove')) go(); });
  items.append(h('div', { class: 'shopitem' + (st.remove.used ? ' sold' : '') }, rem));
  const shelf = (label, body) => h('div', { class: 'shelf' }, h('div', { class: 'shelf-tag' }, h('span', null, label)), body);
  root.append(screen('shop', ...chrome(),
    h('button', { class: 'stall', 'aria-label': 'Merchant', onclick: () => say(pickLine('chat')) }, quip),
    h('div', { class: 'counter scroll' }, shelf('Cards', cards), shelf('Curios', items)),
    h('div', { class: 'bottombar' }, h('button', { class: 'btn gold big', onclick: () => { Run.leaveShop(); go(); } }, 'Leave'))));
}

// ================= rest =================
let justRested = false;
export function renderRest(root, go) {
  const s = G.run.screen;
  const heal = Run.restHealAmount(), can = Run.pickable('upgrade').length > 0;
  const body = s.done
    ? h('div', { class: 'panel rest-panel' }, h('p', { class: 'lore' }, 'The embers settle. You rise, a little more ready.'))
    : h('div', { class: 'restopts' },
      h('button', { class: 'restopt', onclick: (e) => { juice(e.currentTarget, () => { Run.rest('mend'); toast(`Healed ${Math.min(heal, G.run.maxHp)} HP.`); justRested = true; go(); }); } }, icon('n_heal'), h('b', null, 'Mend'), h('small', null, `Heal ${heal} HP`)),
      h('button', { class: 'restopt' + (can ? '' : ' off'), onclick: () => { if (!can) { toast('Nothing to upgrade.'); return; } Run.rest('hone'); go(); } }, icon('n_hone'), h('b', null, 'Hone'), h('small', null, 'Upgrade a card')));
  root.append(screen('rest', ...chrome(), heading(s.done ? 'Rested' : 'A dying campfire'),
    h('div', { class: 'grow restscene' }, h('div', { class: 'fireglow' }), standing('campfire', 120, 'rs-fire', { dur: 0.9 }), standing(G.run.char, 178, 'rs-hero')),
    body, s.done ? h('div', { class: 'bottombar' }, h('button', { class: 'btn gold big', onclick: () => { Run.proceed(); go(); } }, 'Continue')) : h('div', { class: 'rest-foot' }, 'The fire has one more hour in it.')));
  if (s.done && justRested) {
    justRested = false;
    const scr = root.querySelector('.rest'), hero = scr.querySelector('.rs-hero .spr'), fire = scr.querySelector('.rs-fire');
    fire.classList.add('flare');
    const fx = new FxLayer(scr), p = fx.at(hero);
    fx.heal(p); fx.aura(p, RAMPS.glowG, true); fx.after(380, () => fx.heal(p));
  }
}

// ================= treasure =================
export function renderTreasure(root, go) {
  const s = G.run.screen;
  const d = s.opened ? R.relic(s.relic) : null;
  const scene = h('div', { class: 'grow vault' }, h('div', { class: 'rays' + (s.opened ? ' lit' : '') }),
    s.opened ? h('div', { class: 'found' }, itemIcon('relic', s.relic, d.art)) : null,
    s.opened ? h('div', { class: 'chestbox' }, standing('chest_open', 190, 'vault-chest')) : h('button', { class: 'chest', 'aria-label': 'Open the chest', onclick: (e) => {
      const el = e.currentTarget; if (el.classList.contains('bursting')) return;
      const open = () => {
        juice(el, () => { Run.openTreasure(); go(); });
        const scr = root.querySelector('.treasure'); if (!scr || (window.__speed || 1) <= 0.05) return;
        scr.append(h('div', { class: 'lightburst' }));
        const fx = new FxLayer(scr), p = fx.at(scr.querySelector('.vault-chest .spr'), 0.45);
        fx.burst(p.x, p.y, RAMPS.glowY, 70, 0.34, 1100, 0.0006); fx.ring(p.x, p.y, 190, RAMPS.glowY, 520); fx.after(160, () => fx.burst(p.x, p.y - 20, RAMPS.glowY, 40, 0.24, 1000, 0.0006));
      };
      if ((window.__speed || 1) <= 0.05) { open(); return; }
      el.classList.add('bursting'); setTimeout(open, 620);
    } }, standing('chest', 176)), standing(G.run.char, 150, 'vault-hero'));
  root.append(screen('treasure', ...chrome(), heading(s.opened ? d.name : 'A sealed reliquary'), scene,
    s.opened ? h('div', { class: 'panel found-panel' }, h('p', { html: richText(d.text) }), d.flavor ? h('p', { class: 'lore' }, d.flavor) : null, s.gold ? h('div', { class: 'chip' }, glyph('coin'), `+${s.gold} gold`) : null)
      : h('div', { class: 'taphint' }, 'Tap the chest to open it'),
    s.opened ? h('div', { class: 'bottombar' }, h('button', { class: 'btn gold big', onclick: () => { Run.proceed(); go(); } }, 'Continue')) : h('div', { class: 'bottombar' })));
}

// ================= event =================
const SURPRISE = { combat: 'An ambush!', shop: 'A merchant, out here?', treasure: 'A hidden cache!' };
let evSeen = '';
export function renderEvent(root, go) {
  const r = G.run, s = r.screen;
  const ev = R.event(s.id);
  const page = Run.eventPage(s);
  const prop = ev.prop || { altar_thorn: 'ev_altar' }[ev.art] || 'ev_' + ev.art;
  const choices = h('div', { class: 'choices' });
  page.choices.forEach((ch, i) => {
    const ok = !ch.cond || ch.cond(r, Run.eventApi());
    const desc = typeof ch.desc === 'function' ? ch.desc(r) : ch.desc;
    const b = h('button', { class: 'choice', disabled: !ok }, h('div', null, h('span', { html: richText(ch.label) }), desc ? h('small', { html: richText(desc) }) : null), ok ? glyph('fwd') : glyph('lock'));
    b.addEventListener('click', () => { if (!ok) return; juice(b, () => { Run.chooseEvent(i); go(); }); });
    choices.append(b);
  });
  const text = typeof page.text === 'function' ? page.text(r) : page.text;
  const tall = Math.min(300, window.innerHeight * 0.33);
  root.append(screen('event', ...chrome(),
    h('div', { class: 'ev-scene' + (evSeen === s.id + r.stats.floors ? '' : ' arriving') }, h('div', { class: 'ev-glow' }), standing(prop, tall * (ev.size || 1), 'ev-prop'), standing(r.char, tall * 0.6, 'ev-hero')),
    h('div', { class: 'panel ev-panel' }, h('h2', null, ev.title), rule(), h('div', { class: 'scroll ev-body' }, h('p', { html: richText(text) }), gotList(s.got), choices))));
  evSeen = s.id + r.stats.floors;
}

/** what the last choice really changed, spelled out */
function gotList(got) {
  if (!got || !got.length) return null;
  const list = h('div', { class: 'got' });
  for (const x of got) {
    let ic, verb, name, sub = '', open = null;
    if (x.t === 'card') { ic = icon('cards'); verb = x.up ? 'Upgraded' : x.lost ? 'Lost' : 'Added'; name = cardDef(x.c).name + (x.c.up ? '+' : ''); sub = RARITY[R.card(x.c.id).rarity] || (R.card(x.c.id).type === 'curse' ? 'Curse' : ''); open = () => cardZoom(x.c); }
    else if (['relic', 'equip', 'draught'].includes(x.t)) { const d = R[x.t](x.id); ic = itemIcon(x.t, x.id, d.art); verb = x.lost ? 'Lost' : 'Gained'; name = d.name; sub = d.text || ''; open = () => sheet(d.name, itemInfo(x.t, x.id)); }
    else { ic = x.t === 'gold' ? icon('coin') : icon('n_heal'); verb = x.t === 'hp' && x.n > 0 ? 'Healed' : x.n > 0 ? 'Gained' : 'Lost'; name = `${Math.abs(x.n)} ${{ gold: 'gold', hp: 'HP', maxHp: 'Max HP' }[x.t]}`; }
    const bad = x.lost ? x.t !== 'card' : x.n < 0 || (x.t === 'card' && R.card(x.c.id).type === 'curse');
    list.append(h(open ? 'button' : 'div', { class: 'gotrow' + (bad ? ' bad' : ''), onclick: open }, socket(ic), h('div', null, h('b', null, `${verb} ${name}`), sub ? h('small', { html: richText(sub) }) : null), open ? glyph('fwd') : null));
  }
  return list;
}

// ================= pick (remove / upgrade / transform / duplicate) =================
const PICK_TITLE = { upgrade: 'Upgrade a card', remove: 'Remove a card', removeCurse: 'Remove a curse', transform: 'Transform a card', duplicate: 'Duplicate a card' };
export function renderPick(root, go) {
  const s = G.run.screen;
  const opts = Run.pickable(s.mode);
  const n = s.n || 1, cost = s.shop && !s.shop.stock.remove.used ? s.shop.stock.remove.price : 0;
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
      confirm.textContent = cost ? `Burn · ${cost} gold` : chosen.size && n > 1 ? `Confirm (${chosen.size}/${n})` : 'Confirm';
    });
    redraw[c.u] = draw;
    grid.append(wrap);
  }
  confirm.addEventListener('click', async () => {
    if (!chosen.size || confirm.dataset.busy) return;
    if (cost && G.run.gold < cost) { toast('Not enough gold.'); return; }
    confirm.dataset.busy = 1;
    const ids = [...chosen], deck = G.run.deck, before = ids.map((u) => ({ ...deck.find((c) => c.u === u) })), at = ids.map((u) => deck.findIndex((c) => c.u === u)), mode = s.mode;
    Run.confirmPick(ids);
    if (s.shop) shopSays = pickLine('burn');
    const after = mode === 'upgrade' ? ids.map((u) => G.run.deck.find((c) => c.u === u)) : mode === 'transform' ? at.map((i) => G.run.deck[i]) : [];
    await cardScene(mode, before, after);
    go();
  });
  const cancel = Run.canGoBack() ? h('button', { class: 'btn ghost', onclick: () => { Run.goBack(); go(); } }, 'Back') : null;
  const skip = !cancel || G.run.undoAt ? h('button', { class: 'btn ghost', onclick: () => { Run.confirmPick([]); go(); } }, 'Skip') : null;
  root.append(screen('pick', ...chrome(), heading(s.shop ? 'Burn a card' : PICK_TITLE[s.mode] || 'Choose', cost ? `${cost} gold, paid only if you burn one` : s.mode === 'upgrade' ? 'Selected cards preview their upgrade' : n > 1 ? `Choose ${n}` : ''), h('div', { class: 'scroll grow' }, grid), h('div', { class: 'bottombar' }, cancel, skip, confirm)));
}
const redraw = {};

// ================= offer (choose 1 of N cards from an event) =================
export function renderOffer(root, go) {
  const s = G.run.screen;
  root.append(screen('offer', ...chrome(), heading('An offering')));
  cardChoice(s.cards, (k) => { Run.takeOffer(k); go(); }, 'Choose a card', { onSkip: () => { Run.takeOffer(-1); go(); }, onBack: Run.canGoBack() ? () => { Run.goBack(); go(); } : null });
}

// ================= death / victory =================
export function renderEnd(root, go, nav) {
  const r = G.run, s = r.screen;
  const won = s.type === 'victory';
  const st = r.stats;
  const mins = Math.max(1, Math.round((Date.now() - st.startedAt) / 60000));
  const stat = (ic, n, label) => h('div', { class: 'estat' }, icon(ic), h('b', null, n), h('small', null, label));
  root.append(screen('end' + (won ? ' won' : ''),
    heading(won ? 'The Dawn Returns' : s.abandoned ? 'Run Abandoned' : 'You Have Fallen', `${ACTS[r.act - 1].name}${r.vigil ? ` · Vigil ${r.vigil}` : ''}`),
    h('div', { class: 'grow endscene' }, won ? h('div', { class: 'rays lit' }) : null, standing(r.char, Math.min(210, window.innerHeight * 0.25), won ? '' : 'fallen')),
    h('div', { class: 'panel' },
      h('p', { class: 'lore' }, won ? 'The Heart stops. Far above, for the first time in a hundred years, the sky turns grey, then gold.' : `${R.char(r.char).name} fell in ${ACTS[r.act - 1].name}. The Gloam keeps what it takes.`),
      h('div', { class: 'estats' }, stat('map', st.floors, 'floors'), stat('n_fight', st.kills, 'slain'), stat('n_elite', st.elitesKilled, 'elites'), stat('cards', st.cardsPlayed, 'cards'), stat('coin', st.goldEarned, 'gold'), stat('hourglass', mins, 'minutes')),
      (s.msgs || []).length ? h('div', { class: 'unlocks' }, s.msgs.map((m) => h('div', { class: 'unlock' }, m))) : null),
    h('div', { class: 'bottombar' },
      h('button', { class: 'btn', onclick: () => { G.run = null; G.battle = null; nav('title'); } }, 'Title'),
      h('button', { class: 'btn gold', onclick: () => { G.run = null; G.battle = null; nav('charsel'); } }, 'New Run'))));
  void go;
}
