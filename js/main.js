// Boot + router. The run's `screen.type` decides what is shown; outside a run a local view (title/charsel) is used.
import './content/index.js';
import { G } from './run/run.js';
import { closeModal } from './ui/dom.js';
import { createBackdrop } from './art/backdrop.js';
import { preload, prefetchAll, preloadSprites } from './art/ink.js';
import { ACTS } from './content/acts.js';
import { getMeta } from './core/meta.js';
import { requestPersist } from './core/save.js';
import { renderCombat } from './ui/combat.js';
import * as S from './ui/screens.js';
import * as Cloud from './core/cloud.js';

export const VERSION = '0.10.0';
window.__VERSION = VERSION;

const app = document.getElementById('app');
const bg = createBackdrop(document.getElementById('bg'));
let view = 'title';

const settings = getMeta().settings;
window.__speed = settings.speed || 1;
window.__shake = settings.shake !== false;

function nav(v) { view = v; G.run = v === 'title' || v === 'charsel' ? G.run : G.run; render(); }
function go() { render(); }

const ROUTES = {
  actIntro: S.renderActIntro, map: S.renderMap, combat: renderCombat, reward: S.renderReward, shop: S.renderShop,
  rest: S.renderRest, treasure: S.renderTreasure, event: S.renderEvent, pick: S.renderPick, offer: S.renderOffer,
  death: S.renderEnd, victory: S.renderEnd,
};

// which painting sits behind each screen, and how it is lit
function BACKDROP(type, act) {
  switch (type) {
    case 'combat': return [act, { mode: 'battle' }];
    case 'shop': return ['shop', {}];
    case 'rest': return ['rest', { mode: 'menu' }];
    case 'treasure': return ['crypt', { mode: 'menu' }];
    case 'victory': return ['title', { mode: 'menu' }];
    case 'event': case 'reward': return [act, { mode: 'dim', shift: -15, zoom: 1.32 }];
    case 'actIntro': return [act, { mode: 'menu' }];
    case 'death': return [act, { mode: 'dim' }];
    default: return [act, { mode: 'dark' }];
  }
}
window.addEventListener('gloam:backdrop', (e) => bg.set(e.detail, { mode: 'menu', shift: -23, zoom: 1.5 }));

function render() {
  closeModal();
  app.innerHTML = '';
  const r = G.run;
  if (!r) {
    if (view === 'charsel') bg.set(S.charBackdrop(), { mode: 'menu', shift: -23, zoom: 1.5 });
    else bg.set('title', { mode: 'menu' });
    (view === 'charsel' ? S.renderCharSel : S.renderTitle)(app, go, nav);
    return;
  }
  const type = r.screen.type;
  bg.set(...BACKDROP(type, ACTS[r.act - 1].id));
  const fn = ROUTES[type];
  if (!fn) { console.error('unknown screen', type); r.screen = { type: 'map' }; return render(); }
  try { fn(app, go, nav); }
  catch (e) { console.error(e); showError(e); }
}

function showError(e) {
  app.innerHTML = '';
  const d = document.createElement('div');
  d.className = 'screen center';
  d.innerHTML = '<h2>Something broke</h2><p class="dim" style="padding:0 20px"></p><button class="btn gold">Back to title</button>';
  d.querySelector('p').textContent = String(e && e.message || e);
  d.querySelector('button').onclick = () => { G.run = null; G.battle = null; view = 'title'; render(); };
  app.append(d);
}

window.addEventListener('gloam:render', render);
// progress arrived from the cloud: refresh the title / character select (never interrupt a run)
window.addEventListener('gloam:meta', () => { if (!G.run && !document.querySelector('#modal.open')) render(); });
window.addEventListener('error', (e) => console.error('uncaught', e.error || e.message));
// re-layout on rotation / resize (debounced; skipped mid-combat animation by the combat screen's own guards)
let rz = null;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!document.querySelector('#modal.open')) render(); }, 250); });

// expose for tests/debugging
window.gloam = { G, render, nav };

bg.start();
// first paint waits (briefly) for icons, backdrops, title sprites and fonts so nothing pops in
Promise.race([
  Promise.all([preload(), preloadSprites(['hexwife', 'bellmonk', 'gravecaller', 'twiceborn', 'diviner', 'campfire']), document.fonts ? document.fonts.load('600 40px "Grenze Gotisch"').catch(() => {}) : null]),
  new Promise((r) => setTimeout(r, 9000)),
]).then(() => { render(); document.getElementById('boot')?.classList.add('done'); setTimeout(() => { document.getElementById('boot')?.remove(); prefetchAll(); }, 1500); });
requestPersist();
Cloud.start();

if ('serviceWorker' in navigator && !location.search.includes('nosw')) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW failed', e));
}
