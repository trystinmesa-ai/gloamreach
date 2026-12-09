// Optional cloud backup of long-term progress (Supabase, plain fetch, no SDK).
// Uses the same Supabase project and login as Tally and Pocket Meadow.
// Only meta progress is synced. Progress only ever grows, so syncing is pull → merge → push:
// no revision checks and no "which copy wins" questions. Runs in progress never leave the device.
import { getMeta, mergeMeta, saveMeta, onMetaChange } from './meta.js';

const SUPABASE_URL = 'https://wyadiallryxhdpucndve.supabase.co';
// Publishable key: meant to ship in browser code. Row Level Security limits
// every account to its own row, and signed-out requests get nothing.
const SUPABASE_KEY = 'sb_publishable_9h8nhpmzskqiDjT2v-dZQw_dUsfnR5T';
const TABLE = 'gloam_progress';
const SESSION_KEY = 'gloam.session';

const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } },
};

export class Offline extends Error { constructor() { super('Can’t reach the server.'); } }
export class NotSetUp extends Error { constructor() { super('Cloud backup isn’t switched on yet (the gloam_progress table is missing).'); } }
class SignedOut extends Error { constructor() { super('Signed out'); } }

// ---------- status ----------
/** state: off | syncing | ok | offline | error */
export const status = { state: 'off', last: null, error: '' };
const subs = new Set();
export const onStatus = (fn) => { subs.add(fn); return () => subs.delete(fn); };
function setStatus(p) { Object.assign(status, p); for (const f of subs) f(status); }

// for tests: swap in a fake fetch
let doFetch = (...a) => fetch(...a);
export function _setFetch(f) { doFetch = f; }

const session = () => ls.get(SESSION_KEY);
export const user = () => session()?.user ?? null;

function saveSession(j) {
  ls.set(SESSION_KEY, {
    access_token: j.access_token, refresh_token: j.refresh_token,
    expires_at: j.expires_at ?? Math.floor(Date.now() / 1000) + j.expires_in,
    user: { id: j.user.id, email: j.user.email },
  });
}

async function call(url, { method = 'GET', body, token, prefer, keepalive } = {}) {
  let res;
  try {
    res = await doFetch(url, {
      method, keepalive,
      headers: {
        apikey: SUPABASE_KEY, 'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new Offline(); }
  const text = await res.text();
  let j = null;
  try { j = text ? JSON.parse(text) : null; } catch { /* not json */ }
  if (!res.ok) {
    const code = j?.error_code || j?.code || j?.error;
    if (res.status === 404 || code === '42P01' || code === 'PGRST205') throw new NotSetUp();
    throw Object.assign(new Error(j?.msg || j?.error_description || j?.message || `Server error ${res.status}`), { status: res.status, code });
  }
  return j;
}
const auth = (path, opts) => call(`${SUPABASE_URL}/auth/v1/${path}`, opts);

let refreshing = null;
async function token() {
  const s = session();
  if (!s) throw new SignedOut();
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  refreshing ??= auth('token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } })
    .then(saveSession, (e) => {
      if (e.status >= 400 && e.status < 500) { ls.set(SESSION_KEY, null); setStatus({ state: 'off' }); throw new SignedOut(); }
      throw e;
    })
    .finally(() => { refreshing = null; });
  await refreshing;
  return session().access_token;
}
const rest = async (path, opts = {}) => call(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, token: await token() });

// ---------- account ----------
export async function signIn(email, password) {
  let j;
  try { j = await auth('token?grant_type=password', { method: 'POST', body: { email: email.trim(), password } }); }
  catch (e) {
    if (e.status === 400 || e.code === 'invalid_credentials') throw new Error('Wrong email or password.');
    throw e;
  }
  saveSession(j);
  setStatus({ state: 'ok', error: '' });
  await sync();
  return j.user;
}
export async function signOut() {
  const s = session();
  ls.set(SESSION_KEY, null);
  setStatus({ state: 'off', error: '' });
  if (s) try { await call(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', token: s.access_token }); } catch { /* ignore */ }
}

// ---------- sync ----------
const cloudCopy = () => { const m = getMeta(); const { settings, ...rest } = m; return rest; };
let running = null;
/** Pull the cloud copy, merge it into this device's progress, push the result. */
export function sync() {
  if (!user()) return Promise.resolve(false);
  running ??= (async () => {
    setStatus({ state: 'syncing' });
    try {
      const uid = user().id;
      // always pull first: an upload without a merge could drop another device's progress
      const rows = await rest(`${TABLE}?select=data&user_id=eq.${uid}`);
      if (rows && rows[0] && rows[0].data) {
        const before = JSON.stringify(cloudCopy());
        mergeMeta(rows[0].data);
        if (JSON.stringify(cloudCopy()) !== before) { saveMeta({ silent: true }); window.dispatchEvent(new Event('gloam:meta')); }
      }
      await rest(`${TABLE}?on_conflict=user_id`, { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { user_id: uid, data: cloudCopy() } });
      dirty = false;
      setStatus({ state: 'ok', last: Date.now(), error: '' });
      return true;
    } catch (e) {
      if (e instanceof SignedOut) return false;
      setStatus({ state: e instanceof Offline ? 'offline' : 'error', error: e.message });
      return false;
    } finally { running = null; }
  })();
  return running;
}

// Sync soon after progress changes (end of a run, new discoveries), when the app is hidden, and when it comes back.
let dirty = false, timer = null;
export function start() {
  if (user()) { setStatus({ state: 'ok' }); sync(); }
  onMetaChange(() => {
    if (!user()) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 4000);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && dirty && user()) sync();
    if (document.visibilityState === 'visible' && user()) sync();
  });
}
