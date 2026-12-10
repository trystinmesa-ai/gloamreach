// Branching map generation (7 columns x N rows, paths that branch and merge).
// Many maps are drawn and the one that offers the best choices is kept: a safe way and a greedy way,
// campfires spread through the act but never on every path, and forks that lead to different things.
import * as rng from '../core/rng.js';

export const COLS = 7;
const TREASURE = 6;

/** Returns { rows, nodes: {"r,c": {r,c,type,next:[c...]}}, boss } */
export function generateMap(r, act, opts = {}) {
  if (act.final) {
    if (opts.vigil >= 10) return { rows: 1, nodes: { '0,3': { r: 0, c: 3, type: 'shop', next: [] } }, final: true };
    const nodes = {
      '0,3': { r: 0, c: 3, type: 'rest', next: [3] },
      '1,3': { r: 1, c: 3, type: 'shop', next: [3] },
    };
    return { rows: 2, nodes, final: true };
  }
  let best = null, bs = -Infinity;
  for (let i = 0; i < 60; i++) {
    const m = draft(r, act.rows, opts);
    const s = judge(m, opts);
    if (s > bs) { bs = s; best = m; }
    if (s >= 0 && i > 8) break; // nothing to complain about
  }
  return { rows: act.rows, nodes: best };
}

function draft(r, ROWS, opts) {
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
  const parents = {};
  for (const n of Object.values(nodes)) for (const nc of n.next) (parents[key(n.r + 1, nc)] ||= []).push(n);

  const eliteW = opts.eliteBoost ? 34 : opts.vigil >= 1 ? 25 : 17;
  const table = (row) => {
    const t = [['fight', 44], ['event', 24]];
    if (row >= 3) t.push(['elite', eliteW]);
    if (row >= 3 && row <= ROWS - 3) t.push(['rest', 18]); // the row under the last campfire never has another
    if (row >= 2) t.push(['shop', 8]);
    return t;
  };
  let shrineUsed = false;
  for (const n of Object.values(nodes).sort((a, b) => a.r - b.r || a.c - b.c)) {
    if (n.r === 0) { n.type = 'fight'; continue; }
    if (n.r === TREASURE) { n.type = 'treasure'; continue; }
    if (n.r === ROWS - 1) { n.type = 'rest'; continue; }
    const ps = parents[key(n.r, n.c)] || [];
    const sib = new Set();
    for (const p of ps) for (const c of p.next) { const x = nodes[key(n.r, c)]; if (x !== n && x.type) sib.add(x.type); }
    for (let tries = 0; tries < 16; tries++) {
      let t = rng.weighted(r, table(n.r));
      if (!shrineUsed && n.r >= 3 && n.r <= 9 && rng.chance(r, 0.05)) t = 'shrine';
      const special = t !== 'fight';
      if (['rest', 'shop', 'elite', 'shrine'].includes(t) && ps.some((p) => p.type === t)) continue;
      if (t === 'event' && ps.some((p) => p.type === 'event' && (parents[key(p.r, p.c)] || []).some((q) => q.type === 'event'))) continue;
      if (sib.has(t) && (special || tries < 5)) continue; // a fork should be a choice
      n.type = t;
      break;
    }
    if (!n.type) n.type = 'fight';
    if (n.type === 'shrine') shrineUsed = true;
  }
  return nodes;
}

/** Every way through the map, as counts of what it passes. */
export function routes(nodes, rows) {
  const out = [];
  const walk = (n, path) => {
    path.push(n);
    if (n.r === rows - 1) out.push(path.slice());
    else for (const c of n.next) walk(nodes[`${n.r + 1},${c}`], path);
    path.pop();
  };
  for (const n of Object.values(nodes)) if (n.r === 0) walk(n, []);
  return out;
}

/** 0 = a good map; every complaint costs points. */
export function judge(nodes, opts = {}) {
  const rows = 1 + Math.max(...Object.values(nodes).map((n) => n.r));
  const ps = routes(nodes, rows);
  const cnt = (p, t) => p.filter((n) => n.type === t && n.r < rows - 1).length;
  const R = ps.map((p) => ({ rest: cnt(p, 'rest'), elite: cnt(p, 'elite'), shop: cnt(p, 'shop'), fight: cnt(p, 'fight'), p }));
  const list = Object.values(nodes), num = (t, a, b) => list.filter((n) => n.type === t && n.r >= a && n.r <= b).length;
  let s = 0;
  const need = (ok, w) => { if (!ok) s -= w; };
  const max = (k) => Math.max(...R.map((x) => x[k])), min = (k) => Math.min(...R.map((x) => x[k]));
  // campfires: some in each half, none of it free
  need(num('rest', 1, TREASURE - 1) >= 1, 4);
  need(num('rest', TREASURE + 1, rows - 2) >= 1, 4);
  need(num('rest', 1, rows - 2) >= 3, 4);
  need(max('rest') <= 2, 4);
  need(min('rest') === 0, 3);
  // a quiet road and a greedy one
  need(min('elite') === 0, 4);
  need(max('elite') >= 3, 4);
  need(max('elite') <= (opts.eliteBoost ? 6 : opts.vigil >= 1 ? 5 : 4), 3);
  need(num('elite', 0, rows) >= (opts.eliteBoost ? 8 : opts.vigil >= 1 ? 6 : 4), 4);
  need(num('elite', 0, rows) <= (opts.eliteBoost ? 14 : opts.vigil >= 1 ? 10 : 7), 2);
  need(R.some((x) => x.elite >= 2 && x.rest === 0), 2); // greed without a net
  need(R.some((x) => x.elite >= 2 && x.rest >= 1), 2); // greed with one
  // something to spend gold on, but not down every road
  need(num('shop', 0, rows) >= 2, 3);
  need(max('shop') <= 2, 2);
  need(R.filter((x) => x.shop >= 1).length >= R.length * 0.3, 2);
  // no road is all fighting or all strolling
  need(max('fight') <= 7, 3);
  need(min('fight') >= 2, 2);
  // forks lead to different things
  const forks = list.filter((n) => n.next.length > 1 && n.r + 1 !== TREASURE && n.r < rows - 2);
  const real = forks.filter((n) => new Set(n.next.map((c) => nodes[`${n.r + 1},${c}`].type)).size > 1).length;
  need(forks.length >= 6, 2);
  need(real >= forks.length * 0.75, 3);
  // elites keep different company: not all next to a fire, not all far from one
  const near = list.filter((n) => n.type === 'elite').map((n) => n.next.some((c) => nodes[`${n.r + 1},${c}`].type === 'rest') || list.some((q) => q.type === 'rest' && q.r === n.r - 1 && q.next.includes(n.c)));
  need(near.some((x) => x), 2);
  need(near.some((x) => !x), 2);
  return s;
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
