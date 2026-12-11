// Card text rendering: live numbers + keyword glossary.
import { R, cardDef, cardVals } from './registry.js';

export const GLOSSARY = {
  Exhaust: 'Removed from play until the end of combat.',
  Retain: 'Not discarded at the end of your turn.',
  Innate: 'Starts each combat in your opening hand.',
  Ethereal: 'If still in hand at end of turn, it is Exhausted.',
  Unplayable: 'Cannot be played.',
  Block: 'Prevents damage. Removed at the start of your turn.',
  Might: 'Each stack adds 1 damage to attacks.',
  Ward: 'Each stack adds 1 Block to cards that grant Block.',
  Exposed: 'Takes 50% more attack damage. Decreases each turn.',
  Feeble: 'Deals 25% less attack damage. Decreases each turn.',
  Brittle: 'Gains 25% less Block from cards. Decreases each turn.',
  Thorns: 'When attacked, deal this much damage to the attacker.',
  Briar: 'Thorns that last only this turn.',
  Bleed: 'Loses that much HP at end of turn, then decreases by 1.',
  Regrowth: 'Heals that much at end of turn, then decreases by 1.',
  Sigil: 'Negates the next debuff.',
  Stun: 'Skips its next action.',
  Veil: 'All damage taken is reduced to 1.',
  Edge: 'Your next attack deals extra damage.',
  Dread: 'Draw fewer cards next turn.',
  Surge: 'Gain extra energy next turn.',
  Insight: 'Draw extra cards next turn.',
  Shroud: 'Gain Block at the start of each turn.',
  Hex: 'A curse that does nothing alone. Reap and other cards Consume it. Consuming it gives Bramble that much Block. When a Hexed enemy dies, its Hex spreads to all enemies.',
  Consume: 'Remove stacks of a status to fuel an effect.',
  Wither: 'Attacks deal 1 less damage per stack. Decreases by 1 each turn.',
  Glyph: 'Orrin\'s cards are Root, Gale or Ember.',
  Cadence: 'Gained when you play a different glyph than your last card. Halves at end of turn.',
  Resonance: 'Bonus when this card\'s glyph matches the last card played.',
  Triad: 'Root, Gale and Ember played in a row ring the Bell: 4 damage to ALL enemies and draw 1.',
  Toll: 'Consumes Cadence.',
  Thrall: 'A minion. Attacks the marked enemy at end of turn and takes enemy attack damage before your Block and HP do.',
  Summon: 'Raise a Thrall (max 4).',
  Sacrifice: 'Destroy your front Thrall for an effect.',
  Flip: 'Turn a two-faced card to its other face. Costs 1 Reflection.',
  Reflection: 'Spent to Flip cards. Gain 2 each turn (max 3).',
  Light: 'The radiant face of a two-faced card.',
  Shade: 'The shadow face of a two-faced card.',
  Radiance: 'Stacks on Ysolde. Some cards release it as damage or Block.',
  Penance: 'Gained when you lose HP from your own cards. Attacks deal +1 damage per 2 Penance.',
  Shard: 'A 0-cost fragment that Exhausts.',
  Die: 'Marrow rolls 3 knucklebones each turn. Cards spend them; value matters.',
  Spend: 'Use up a die from the tray.',
  Omen: 'Spend to reroll a die. Gain 1 each turn (max 3).',
  Fortune: 'Rolling a pair grants 5 Block. Triples grant 1 energy and draw 2.',
  Wound: 'An unplayable status card.',
};

const FLAG_ORDER = ['innate', 'retain', 'ethereal', 'unplayable'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function cardText(c, g = null, tgt = null) {
  const d = cardDef(c);
  const V = cardVals(c);
  let t = (c.up && d.upText) || d.text || '';
  if (typeof t === 'function') t = t(V, g, c);
  t = t.replace(/\{(\w+)\}/g, (m, k) => {
    const base = V[k];
    if (base === undefined) return m;
    let val = base;
    if (g && g.s && k.startsWith('dmg')) val = g.previewAttack(g.p, tgt, base);
    else if (g && g.s && k.startsWith('blk')) val = g.previewBlock(base);
    const upg = c.up && d.up && d.up[k] !== undefined;
    const cls = val > base ? 'up' : val < base ? 'down' : upg ? 'upg' : '';
    return `<b class="n ${cls}">${val}</b>`;
  });
  t = t.replace(/\[([A-Za-z ]+?)\]/g, (m, k) => `<span class="kw">${k}</span>`);
  t = t.replace(/\n/g, '<br>');
  const pre = FLAG_ORDER.filter((f) => d[f]).map((f) => `<span class="kw">${cap(f)}</span>`);
  let out = (pre.length ? pre.join('. ') + '.<br>' : '') + t;
  if (d.exhaust) out += (t ? '<br>' : '') + '<span class="kw">Exhaust</span>.';
  return out;
}

/** Glossary entries relevant to a card. */
let STATUS_WORDS = null;
function statusWords() {
  if (STATUS_WORDS) return STATUS_WORDS;
  STATUS_WORDS = new Map();
  for (const d of R.all('status')) {
    if (!d.name || GLOSSARY[d.name]) continue;
    let v = d.lore || (typeof d.desc === 'function' ? d.desc('X') : d.desc) || '';
    v = String(v).replace(/^X /, '');
    if (v) STATUS_WORDS.set(d.name, v);
  }
  return STATUS_WORDS;
}
const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Keyword/status explanations for a card: flags + every glossary term or status name in its rendered text. */
export function keywordsOf(c) {
  const d = cardDef(c);
  let t = '';
  try { t = cardText(c).replace(/<[^>]+>/g, ' '); } catch { t = String((c.up && d.upText) || d.text || ''); }
  const keys = [];
  const add = (k) => { if (!keys.includes(k)) keys.push(k); };
  for (const f of FLAG_ORDER) if (d[f]) add(cap(f));
  if (d.exhaust) add('Exhaust');
  for (const m of t.matchAll(/\[([A-Za-z ]+?)\]/g)) add(m[1]);
  if (d.glyph) add('Glyph');
  if (d.faces) add('Flip');
  const sw = statusWords();
  for (const k of [...Object.keys(GLOSSARY), ...sw.keys()]) if (new RegExp(`\\b${esc(k)}\\b`).test(t)) add(k);
  return keys.filter((k) => GLOSSARY[k] || sw.has(k)).map((k) => ({ k, v: GLOSSARY[k] || sw.get(k) }));
}

export function glossaryHtml(text) {
  const keys = new Set();
  for (const m of String(text).matchAll(/\[([A-Za-z ]+?)\]/g)) keys.add(m[1]);
  return [...keys].filter((k) => GLOSSARY[k]);
}

export function richText(t) {
  return String(t).replace(/\[([A-Za-z ]+?)\]/g, (m, k) => `<span class="kw">${k}</span>`).replace(/\n/g, '<br>');
}

export { R };
