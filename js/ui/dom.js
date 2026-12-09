// Tiny DOM helpers.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms * (window.__speed || 1)));

/** Canvas element showing `src` scaled by an integer factor. */
export function pix(src, scale = 2, cls) {
  const c = document.createElement('canvas');
  c.width = src.width * scale; c.height = src.height * scale;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, c.width, c.height);
  if (cls) c.className = cls;
  return c;
}

export function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), 2800);
}

const modalRoot = () => document.getElementById('modal');
export function openModal(el) {
  const m = modalRoot();
  m.innerHTML = '';
  m.append(el);
  m.classList.add('open');
}
export function closeModal() { const m = modalRoot(); m.innerHTML = ''; m.classList.remove('open'); }
export function sheet(title, body, opts = {}) {
  const el = h('div', { class: 'sheet' },
    h('div', { class: 'sheet-head' }, h('h2', null, title), opts.right || null, opts.noClose ? null : h('button', { class: 'btn small', onclick: () => { closeModal(); opts.onClose && opts.onClose(); } }, 'Close')),
    h('div', { class: 'sheet-body scroll' }, body),
    opts.footer ? h('div', { class: 'bottombar' }, opts.footer) : null);
  openModal(el);
  return el;
}
