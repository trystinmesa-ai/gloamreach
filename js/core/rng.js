// Seeded RNG streams. A stream is a plain object {s:int} so it serialises with the save.
export function stream(seed) { return { s: seed | 0 }; }
export function rnd(st) {
  st.s = (st.s + 0x6D2B79F5) | 0;
  let t = st.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const ri = (st, a, b) => a + Math.floor(rnd(st) * (b - a + 1));
export const chance = (st, p) => rnd(st) < p;
export const pick = (st, arr) => arr[Math.floor(rnd(st) * arr.length)];
export function shuffle(st, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd(st) * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
/** entries: [[item, weight], ...] */
export function weighted(st, entries) {
  const tot = entries.reduce((a, e) => a + e[1], 0);
  let r = rnd(st) * tot;
  for (const [it, w] of entries) { if ((r -= w) < 0) return it; }
  return entries[entries.length - 1][0];
}
/** n distinct picks */
export function sample(st, arr, n) { return shuffle(st, arr.slice()).slice(0, n); }
export function newSeed() { return (Math.random() * 2 ** 31) | 0; }
