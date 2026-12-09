// Crash-safe storage: two alternating slots per key, each with a sequence number and a hash.
// A torn or corrupted write leaves the other slot intact.
function fnv(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
const seqs = {};
// Tests set a namespace so they never touch real saves.
let NS = '';
export function setNamespace(ns) { NS = ns; }
function read(slot) {
  try {
    const raw = localStorage.getItem(NS + slot);
    if (!raw) return null;
    const rec = JSON.parse(raw);
    if (!rec || typeof rec.data !== 'string' || fnv(rec.data) !== rec.h) return null;
    return rec;
  } catch { return null; }
}
export function store(key, obj) {
  const data = JSON.stringify(obj);
  const a = read(key + '.a'), b = read(key + '.b');
  const seq = Math.max(seqs[key] || 0, a ? a.seq : 0, b ? b.seq : 0) + 1;
  seqs[key] = seq;
  const slot = key + (seq % 2 ? '.a' : '.b');
  try { localStorage.setItem(NS + slot, JSON.stringify({ seq, h: fnv(data), data, t: Date.now() })); return true; }
  catch (e) { console.error('save failed', e); return false; }
}
export function load(key) {
  const a = read(key + '.a'), b = read(key + '.b');
  const best = [a, b].filter(Boolean).sort((x, y) => y.seq - x.seq);
  for (const rec of best) {
    try { seqs[key] = Math.max(seqs[key] || 0, rec.seq); return JSON.parse(rec.data); } catch { /* try older */ }
  }
  return null;
}
export function erase(key) {
  try { localStorage.removeItem(NS + key + '.a'); localStorage.removeItem(NS + key + '.b'); } catch { /* ignore */ }
  seqs[key] = 0;
}
export function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* ignore */ }
}
