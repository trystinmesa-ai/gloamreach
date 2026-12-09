// Branching map generation (7 columns x N rows, paths that branch and merge).
import * as rng from '../core/rng.js';

export const COLS = 7;

/** Returns { rows, nodes: {"r,c": {r,c,type,next:[c...]}}, boss } */
export function generateMap(r, act, opts = {}) {
  if (act.final) {
    const nodes = {
      '0,3': { r: 0, c: 3, type: 'rest', next: [3] },
      '1,3': { r: 1, c: 3, type: 'shop', next: [3] },
    };
    return { rows: 2, nodes, final: true };
  }
  const ROWS = act.rows;
  const nodes = {};
  const key = (row, c) => `${row},${c}`;
  const starts = [];
  for (let p = 0; p < 6; p++) {
    let c = rng.ri(r, 0, COLS - 1);
    if (p < 2) { while (starts.includes(c) && starts.length < COLS) c = rng.ri(r, 0, COLS - 1); }
    starts.push(c);
    for (let row = 0; row < ROWS; row++) {
      const k = key(row, c);
      if (!nodes[k]) nodes[k] = { r: row, c, type: null, next: [] };
      if (row === ROWS - 1) break;
      let nc = Math.max(0, Math.min(COLS - 1, c + rng.ri(r, -1, 1)));
      // avoid crossing an existing edge
      const crossKey = key(row, nc);
      if (nc !== c && nodes[crossKey] && nodes[crossKey].next.includes(c)) nc = c;
      if (!nodes[k].next.includes(nc)) nodes[k].next.push(nc);
      c = nc;
    }
  }
  // parents
  const parents = {};
  for (const n of Object.values(nodes)) for (const nc of n.next) (parents[key(n.r + 1, nc)] ||= []).push(n);

  const eliteW = opts.eliteBoost ? 22 : opts.vigil >= 7 ? 14 : 9;
  const table = (row) => {
    const t = [['fight', 46], ['event', 22]];
    if (row >= 4) t.push(['elite', eliteW]);
    if (row >= 4 && row !== ROWS - 2) t.push(['rest', 11]);
    if (row >= 2) t.push(['shop', 6]);
    return t;
  };
  let shrineUsed = false;
  const rowsSorted = Object.values(nodes).sort((a, b) => a.r - b.r);
  for (const n of rowsSorted) {
    if (n.r === 0) { n.type = 'fight'; continue; }
    if (n.r === 6) { n.type = 'treasure'; continue; }
    if (n.r === ROWS - 1) { n.type = 'rest'; continue; }
    const ps = parents[key(n.r, n.c)] || [];
    for (let tries = 0; tries < 12; tries++) {
      let t = rng.weighted(r, table(n.r));
      if (!shrineUsed && n.r >= 3 && n.r <= 9 && rng.chance(r, 0.05)) t = 'shrine';
      const bad = ['rest', 'shop', 'elite', 'shrine'].includes(t) && ps.some((p) => p.type === t);
      if (bad) continue;
      n.type = t;
      break;
    }
    if (!n.type) n.type = 'fight';
    if (n.type === 'shrine') shrineUsed = true;
  }
  // ensure at least one shop & one elite exists on the map
  const list = Object.values(nodes);
  if (!list.some((n) => n.type === 'shop')) { const cand = list.filter((n) => n.r >= 3 && n.r <= 9 && n.type === 'fight'); if (cand.length) rng.pick(r, cand).type = 'shop'; }
  if (!list.some((n) => n.type === 'elite')) { const cand = list.filter((n) => n.r >= 5 && n.r <= 10 && n.type === 'fight'); if (cand.length) rng.pick(r, cand).type = 'elite'; }
  return { rows: ROWS, nodes };
}

export function nodeAt(map, row, c) { return map.nodes[`${row},${c}`]; }

/** Nodes the player can move to next. pos null = start of act. */
export function reachable(map, pos) {
  if (!pos) return Object.values(map.nodes).filter((n) => n.r === 0);
  if (pos.boss) return [];
  const cur = nodeAt(map, pos.r, pos.c);
  if (!cur) return [];
  if (cur.r === map.rows - 1) return [{ boss: true, r: map.rows, c: 3, type: 'boss' }];
  return cur.next.map((c) => nodeAt(map, cur.r + 1, c)).filter(Boolean);
}
