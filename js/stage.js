// Runs every canvas on the page: one clock, only what is on screen, and one switch to stop it all.
export const C = { ink: "#edf2ff", dim: "#93a0c2", faint: "#2a3658", panel: "#16203a", ground: "#0c1326", yellow: "#ffd145", cyan: "#45cfff", pink: "#ff6aa9", green: "#56e39f", violet: "#b9a2ff", orange: "#ff9a5c" };
export const AREA = { "Machine learning": C.orange, Hardware: C.yellow, "Embedded and control": C.cyan, "Signal processing": C.pink, Software: C.green, Mathematics: C.violet };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
/** A repeatable random number from 0 to 1 for any whole number. */
export const hash = (n) => { n = Math.imul(n ^ (n >>> 15), 0x85ebca6b) ^ 0x9e3779b9; n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Bell-shaped noise with standard deviation 1. */
export const gauss = (n) => { let s = 0; for (let i = 0; i < 6; i++) s += hash(n * 7 + i * 7919); return (s - 3) * Math.SQRT2; };

const live = new Set(), items = new Map();
let paused = matchMedia("(prefers-reduced-motion:reduce)").matches;
try { const v = localStorage.getItem("motion"); if (v) paused = v === "off"; } catch {}
export const isPaused = () => paused;

function size(it) {
  // Layout size, so the entrance movement does not distort the drawing.
  const r = { width: it.canvas.clientWidth, height: it.canvas.clientHeight }, d = Math.min(2, devicePixelRatio || 1);
  it.w = r.width; it.h = r.height;
  it.canvas.width = Math.round(r.width * d); it.canvas.height = Math.round(r.height * d);
  it.c.setTransform(d, 0, 0, d, 0, 0);
}
function paint(it) { if (it.w && it.h) { it.c.clearRect(0, 0, it.w, it.h); it.draw(it.c, it.w, it.h, it.t); } }

const near = new IntersectionObserver((es) => es.forEach((e) => { const it = items.get(e.target); if (it) e.isIntersecting ? live.add(it) : live.delete(it); }));
const sized = new ResizeObserver((es) => es.forEach((e) => { const it = items.get(e.target); if (it) { size(it); paint(it); } }));

/** draw(context, width, height, seconds). `still` is the moment shown when motion is off. */
export function mount(canvas, draw, still = 0) {
  const it = { canvas, draw, c: canvas.getContext("2d"), t: paused ? still : 0, still, w: 0, h: 0 };
  items.set(canvas, it); near.observe(canvas); sized.observe(canvas);
  return { restart: () => { it.t = paused ? still : 0; paint(it); }, paint: () => paint(it) };
}
export function unmount(canvas) { const it = items.get(canvas); if (it) { live.delete(it); items.delete(canvas); near.unobserve(canvas); sized.unobserve(canvas); } }

let last = 0;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!paused) { for (const it of live) { it.t += dt; paint(it); } requestAnimationFrame(tick); }
}
export function setPaused(v) {
  const was = paused; paused = v;
  try { localStorage.setItem("motion", v ? "off" : "on"); } catch {}
  if (v) for (const it of items.values()) { it.t = it.still; paint(it); }
  else if (was) { last = performance.now(); requestAnimationFrame(tick); }
}
if (!paused) requestAnimationFrame((n) => { last = n; tick(n); });
document.fonts?.ready.then(() => { for (const it of items.values()) paint(it); });
