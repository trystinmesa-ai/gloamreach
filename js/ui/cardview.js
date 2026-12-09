// Card DOM rendering.
import { h } from './dom.js';
import { cardDef, baseCost, R } from '../engine/registry.js';
import { cardText, keywordsOf } from '../engine/text.js';
import { cardArt } from '../art/icons.js';

const TYPE_NAME = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse', status: 'Status' };
const CHAR_NAME = { hexwife: 'Hexwife', bellmonk: 'Bellmonk', gravecaller: 'Gravecaller', twiceborn: 'Twice-Born', diviner: 'Diviner', any: 'Neutral' };

export function cardEl(c, opts = {}) {
  const d = cardDef(c);
  const base = R.card(c.id);
  const g = opts.g;
  const cls = ['card', d.type, base.rarity, c.up ? 'up' : '', opts.big ? 'big' : '', opts.cls || ''].join(' ');
  const el = h('div', { class: cls, 'data-u': c.u });
  el.append(h('div', { class: 'gem' }));
  if (!d.unplayable) {
    let cost = baseCost(c), shown = cost, mod = '';
    if (g && g.s) { shown = g.cost(c); if (shown !== 'X' && cost !== 'X') mod = shown < cost ? 'mod-down' : shown > cost ? 'mod-up' : ''; }
    el.append(h('div', { class: 'cost ' + mod }, shown));
  }
  if (d.glyph) el.append(h('div', { class: 'glyph ' + d.glyph }));
  if (base.faces) el.append(h('div', { class: 'face ' + ((c.f || 0) ? 'shade' : 'light') }, (c.f || 0) ? '☾' : '☀'));
  el.append(h('div', { class: 'name' }, d.name + (c.up ? '+' : '')));
  const art = cardArt(c.id, base.art, base.char, d.type, base.faces ? (c.f || 0) : 0);
  const ac = document.createElement('canvas'); ac.width = 48; ac.height = 30; ac.className = 'art';
  ac.getContext('2d').drawImage(art, 0, 0);
  el.append(ac);
  const glyphName = d.glyph ? ' · ' + d.glyph[0].toUpperCase() + d.glyph.slice(1) : '';
  el.append(h('div', { class: 'type' }, (TYPE_NAME[d.type] || d.type) + glyphName));
  el.append(h('div', { class: 'text' }, h('div', { html: cardText(c, g, opts.tgt) })));
  return el;
}

export function keywordBoxes(c) {
  const out = keywordsOf(c).map(({ k, v }) => h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, k), ': ', v));
  const base = R.card(c.id);
  if (base.faces) {
    const other = { ...c, f: 1 - (c.f || 0) };
    const od = cardDef(other);
    out.unshift(h('div', { class: 'kwbox' }, h('span', { class: 'kw' }, (c.f || 0) ? 'Light face: ' : 'Shade face: '), `${od.name} (${od.cost}) — `, h('span', { html: cardText(other) })));
  }
  return out;
}
export { CHAR_NAME };
