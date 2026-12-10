// Card DOM rendering.
import { h } from './dom.js';
import { cardDef, baseCost, R } from '../engine/registry.js';
import { cardText, keywordsOf } from '../engine/text.js';
import { cardArt, CW, CH } from '../art/ink.js';

const TYPE_NAME = { attack: 'Attack', skill: 'Skill', power: 'Power', curse: 'Curse', status: 'Status' };
export const RARITY = { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare' };
const CHAR_NAME = { hexwife: 'Hexwife', bellmonk: 'Bellmonk', gravecaller: 'Gravecaller', twiceborn: 'Twice-Born', diviner: 'Diviner', any: 'Neutral' };

export function cardEl(c, opts = {}) {
  const d = cardDef(c);
  const base = R.card(c.id);
  const g = opts.g;
  const cls = ['card', d.type, base.rarity, c.up ? 'up' : '', opts.big ? 'big' : '', opts.cls || ''].join(' ');
  const el = h('div', { class: cls, 'data-u': c.u });
  if (!d.unplayable) {
    let cost = baseCost(c), shown = cost, mod = '';
    if (g && g.s) { shown = g.cost(c); if (shown !== 'X' && cost !== 'X') mod = shown < cost ? 'mod-down' : shown > cost ? 'mod-up' : ''; }
    el.append(h('div', { class: 'cost ' + mod }, shown));
  }
  if (d.glyph) el.append(h('div', { class: 'glyph ' + d.glyph }));
  if (base.faces) el.append(h('div', { class: 'face ' + ((c.f || 0) ? 'shade' : 'light') }, (c.f || 0) ? '☾' : '☀'));
  const name = d.name + (c.up ? '+' : ''), text = cardText(c, g, opts.tgt), plain = text.replace(/<[^>]+>/g, '');
  el.append(h('div', { class: 'name' }, name));
  const art = cardArt(c.id, base.art, base.char, d.type, plain, base.faces ? (c.f || 0) : 0);
  const ac = document.createElement('canvas'); ac.width = CW; ac.height = CH;
  ac.getContext('2d').drawImage(art, 0, 0);
  el.append(h('div', { class: 'art' }, ac));
  const glyphName = d.glyph ? ' · ' + d.glyph[0].toUpperCase() + d.glyph.slice(1) : '';
  el.append(h('div', { class: 'type' }, h('span', null, (TYPE_NAME[d.type] || d.type) + glyphName)));
  // pick the largest text size whose estimated line count fits the box
  const segs = text.split(/<br\s*\/?>|\n/).map((t) => t.replace(/<[^>]+>/g, '').length).filter(Boolean);
  const lines = (perLine) => segs.reduce((a, n) => a + Math.ceil(n / perLine), 0);
  const size = plain.length < 24 && lines(14) <= 2 ? ' l' : lines(15) <= 3 ? '' : lines(16) <= 4 ? ' s' : lines(18) <= 5 ? ' xs' : ' xxs';
  el.append(h('div', { class: 'text' + size }, h('div', { html: text })));
  if (RARITY[base.rarity]) el.append(h('div', { class: 'rar' }, RARITY[base.rarity]));
  el.querySelector('.name').style.setProperty('--nf', name.length > 18 ? 0.083 : name.length > 14 ? 0.094 : name.length > 11 ? 0.106 : 0.12);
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
