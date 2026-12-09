// Central content registry. Content modules register definitions here; the engine and UI look them up by id.
const maps = {};
function table(kind) { return maps[kind] || (maps[kind] = new Map()); }

export const R = {
  add(kind, defs) {
    const t = table(kind);
    for (const d of defs) {
      if (t.has(d.id)) console.warn(`duplicate ${kind} id: ${d.id}`);
      t.set(d.id, d);
    }
  },
  get(kind, id) {
    const d = table(kind).get(id);
    if (!d) throw new Error(`unknown ${kind}: ${id}`);
    return d;
  },
  has(kind, id) { return table(kind).has(id); },
  all(kind) { return [...table(kind).values()]; },
  card: (id) => R.get('card', id),
  status: (id) => R.get('status', id),
  relic: (id) => R.get('relic', id),
  equip: (id) => R.get('equip', id),
  draught: (id) => R.get('draught', id),
  foe: (id) => R.get('foe', id),
  char: (id) => R.get('char', id),
  event: (id) => R.get('event', id),
};

/** Resolve a card instance to its effective definition (handles two-faced cards). */
export function cardDef(c) {
  const d = R.card(c.id);
  if (!d.faces) return d;
  const face = d.faces[c.f || 0];
  return Object.assign(Object.create(d), face, { faceIndex: c.f || 0 });
}

/** Numeric values of a card instance (upgrade + permanent mods). */
export function cardVals(c) {
  const d = cardDef(c);
  const v = Object.assign({}, d.v, c.up ? d.up : null);
  if (c.m) for (const k in c.m) v[k] = (v[k] || 0) + c.m[k];
  return v;
}

export function baseCost(c) {
  const d = cardDef(c);
  if (c.up && d.upCost !== undefined) return d.upCost;
  return d.cost;
}

export function cardName(c) { return cardDef(c).name + (c.up ? '+' : ''); }

export function isUpgradable(c) {
  const d = R.card(c.id);
  return !c.up && !d.noUp && d.type !== 'curse' && d.type !== 'status';
}
