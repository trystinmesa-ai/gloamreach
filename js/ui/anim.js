// Global sprite animation ticker: animated canvases redraw their frame every ~250ms.
const live = new Set();
let frame = 0;
setInterval(() => {
  frame++;
  for (const a of live) {
    if (!a.el.isConnected) { live.delete(a); continue; }
    draw(a);
  }
}, 140);
function draw(a) {
  const src = a.frames[(frame + a.off) % a.frames.length];
  const c = a.el.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, a.el.width, a.el.height);
  if (a.flip) { c.save(); c.translate(a.el.width, 0); c.scale(-1, 1); }
  c.drawImage(src, 0, 0, a.el.width, a.el.height);
  if (a.flip) c.restore();
}
/** Create an animated sprite canvas. */
export function animSprite(frames, scale, cls = 'spr', opts = {}) {
  const el = document.createElement('canvas');
  el.width = frames[0].width * scale; el.height = frames[0].height * scale;
  el.className = cls;
  const a = { el, frames, off: opts.off || Math.floor(Math.random() * 8), flip: !!opts.flip };
  draw(a);
  live.add(a);
  return el;
}
