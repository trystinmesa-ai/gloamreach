// Small AI helpers for enemy definitions.
import { weighted } from '../../core/rng.js';

/** Moves in a fixed loop. */
export const cycle = (...keys) => (g, f) => { f.mem.i = (f.mem.i ?? -1) + 1; return keys[f.mem.i % keys.length]; };
/** Weighted random, never the same move twice in a row (if alternatives exist). */
export const rand = (table) => (g, f, r) => {
  const last = f.hist[f.hist.length - 1] ?? f.move;
  const opts = table.filter(([k]) => k !== last);
  return weighted(r, opts.length ? opts : table);
};
/** Opening move(s) then another AI. */
export const opener = (keys, then) => (g, f, r) => {
  f.mem.o = (f.mem.o || 0);
  if (f.mem.o < keys.length) return keys[f.mem.o++];
  return then(g, f, r);
};
export const turnOf = (f) => (f.mem.t = (f.mem.t || 0) + 1);
