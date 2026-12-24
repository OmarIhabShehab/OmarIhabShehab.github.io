// The transform lab: draw a signal or type a formula, pick a transform, and watch the signal being built again from it.
import { C, mount, isPaused, clamp } from "./stage.js";
import { N, LEN, H, KINDS, SIGMA, transform, rebuild, laplaceAt, formula } from "./transforms.js";

const PRESETS = [["Pulse", "rect((x-m)/2)"], ["Bell", "exp(-(x-m)^2)"], ["Wave burst", "exp(-(x-m)^2/2)*cos(5(x-m))"], ["Decay", "exp(-x)*step(x)"], ["Triangle", "tri((x-m)/2)"]];
export const labControls = `<div class="lab-row"><span class="seg" role="group" aria-label="Transform">${Object.keys(KINDS).map((k, i) => `<button type="button" data-k="${k}" aria-pressed="${!i}">${k}</button>`).join("")}</span>
<span class="chips" role="group" aria-label="Ready signals">${PRESETS.map(([n], i) => `<button type="button" data-p="${i}">${n}</button>`).join("")}<button type="button" data-clear>Clear</button></span></div>
<form class="lab-row formula"><label for="fx" id="fx-l">f(x) =</label><input id="fx" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="exp(-x^2) * sin(3x)"><button class="btn small">Plot</button><output id="fx-e" role="status"></output></form>`;

const X = 240, SWEEP = 5, HOLD = 1.6;
export function startLab(card, color) {
  const canvas = card.querySelector("canvas"), pad = card.querySelector(".pad"), out = card.querySelector("#fx-e"), input = card.querySelector("#fx");
  const f = new Float64Array(N + 1), sum = new Float64Array(X + 1);
  let kind = "Fourier", F = [], xs = [], done = 0, t0 = 0, range = 1, plane = null, touched = false, now = 0, last = null, box = null;

  function planeImage() {
    const w = 150, h = 240, im = new ImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const [a, b] = laplaceAt(f, -0.3 + (1.5 * i) / (w - 1), 20 - (40 * j) / (h - 1)), m = Math.hypot(a, b), hue = (Math.atan2(b, a) / Math.PI) * 3 + 3;
      const l = m < 1e-9 ? 0 : clamp(0.5 + Math.log10(m) * 0.32, 0.03, 1), band = 0.88 + 0.12 * ((((Math.log2(m + 1e-12) % 1) + 1) % 1)), o = (j * w + i) * 4;
      for (let c = 0; c < 3; c++) { const q = Math.abs((((hue + [0, 4, 2][c]) % 6) + 6) % 6 - 3) - 1; im.data[o + c] = 255 * l * band * (0.25 + 0.75 * clamp(q)); }
      im.data[o + 3] = 255;
    }
    const k = document.createElement("canvas"); k.width = w; k.height = h; k.getContext("2d").putImageData(im, 0, 0); return k;
  }
  function changed() {
    const k = KINDS[kind]; F = transform(kind, f); plane = k.plane ? planeImage() : null;
    xs = Array.from({ length: X + 1 }, (_, j) => k.x0 + (j * LEN) / X); sum.fill(0); done = 0; t0 = now; view?.paint();
  }
  function put(text) {
    const k = KINDS[kind], mid = kind === "Fourier" ? 0 : kind === "Laplace" ? 3 : 0;
    const g = formula(text.replace(/\bm\b/g, `(${mid})`)); let top = 0;
    for (let i = 0; i <= N; i++) { const v = g(k.x0 + i * H); f[i] = Number.isFinite(v) ? clamp(v, -1e6, 1e6) : 0; top = Math.max(top, Math.abs(f[i])); }
    range = top > 1e-9 ? Math.max(top, top < 1 ? top : 1) : 1; changed();
  }
  let source = PRESETS[0][1];
  const press = (sel, on) => card.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", b === on));

  card.querySelector("figcaption").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k) { kind = b.dataset.k; press("[data-k]", b); card.querySelector("#fx-l").textContent = `f(${KINDS[kind].v}) =`; source ? put(source) : changed(); }
    else if (b.dataset.p) { source = PRESETS[b.dataset.p][1]; out.textContent = ""; put(source); }
    else if ("clear" in b.dataset) { source = null; f.fill(0); range = 1; touched = false; out.textContent = ""; changed(); }
  });
  card.querySelector(".formula").addEventListener("submit", (e) => {
    e.preventDefault();
    try { formula(input.value); source = input.value; put(source); touched = true; out.textContent = ""; } catch (err) { out.textContent = err.message; }
  });

  // drawing by hand: every sample between two pointer positions is filled in
  const spot = (e) => { const r = pad.getBoundingClientRect(); return [clamp(((e.clientX - r.left) / r.width) * N, 0, N), clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1) * range * 1.15]; };
  pad.addEventListener("pointerdown", (e) => { pad.setPointerCapture(e.pointerId); if (source) { f.fill(0); range = 1; source = null; } touched = true; last = spot(e); f[Math.round(last[0])] = last[1]; });
  pad.addEventListener("pointermove", (e) => {
    if (!last) return;
    for (const ev of e.getCoalescedEvents?.() ?? [e]) { const q = spot(ev), a = Math.round(Math.min(last[0], q[0])), b = Math.round(Math.max(last[0], q[0])); for (let i = a; i <= b; i++) { const u = q[0] === last[0] ? 1 : (i - last[0]) / (q[0] - last[0]); f[i] = last[1] + (q[1] - last[1]) * clamp(u); } last = q; }
    view.paint();
  });
  const end = () => { if (last) { last = null; changed(); } };
  pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end);

  const tick = (v) => String(+v.toPrecision(2));
  function draw(c, w, h, t) {
    now = t; if (t < t0) t0 = t; const k = KINDS[kind], tall = w < 620, m = tall ? 14 : 22, top = 40, bot = 30;
    const A = tall ? { x: m, y: top, w: w - 2 * m, h: h / 2 - top - bot } : { x: m, y: top, w: w / 2 - m * 1.5, h: h - top - bot };
    const B = tall ? { x: m, y: h / 2 + top - 8, w: w - 2 * m, h: h / 2 - top - bot + 8 } : { x: w / 2 + m / 2, y: top, w: w / 2 - m * 1.5, h: h - top - bot };
    const key = [A.x, A.y, A.w, A.h].map(Math.round).join(); if (key !== box) { box = key; Object.assign(pad.style, { left: A.x + "px", top: A.y + "px", width: A.w + "px", height: A.h + "px" }); }
    const at = isPaused() ? 1 : clamp(((t - t0) % (SWEEP + HOLD)) / SWEEP), want = Math.round((k.M + 1) * at * at);
    if (want < done) { sum.fill(0); done = 0; } if (F.length && !last) { rebuild(kind, F, xs, sum, done, want); done = want; }
    const band = (Math.max(0, done - 1) * k.max) / k.M;

    c.fillStyle = C.ground; c.fillRect(0, 0, w, h);
    const text = (s, x, y, col = C.dim, align = "left", weight = 500, size = 14) => { c.font = `${weight} ${size}px Archivo,sans-serif`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x, y); };
    const stroke = (p, col, lw, glow) => { if (p.length < 2) return; c.lineJoin = c.lineCap = "round"; c.strokeStyle = col; for (const [l, a] of glow ? [[lw * 4, 0.16], [lw, 1]] : [[lw, 1]]) { c.globalAlpha = a; c.lineWidth = l; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; };
    const grid = (R, x0, x1, n, zero) => { c.fillStyle = "#0f1830"; c.fillRect(R.x, R.y, R.w, R.h); c.strokeStyle = "rgba(147,160,194,.14)"; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= n; i++) { const x = R.x + (R.w * i) / n; c.moveTo(x, R.y); c.lineTo(x, R.y + R.h); } c.stroke(); for (let i = x0 < 0 ? 1 : 0; i <= n; i += 2) text(tick(x0 + ((x1 - x0) * i) / n), clamp(R.x + (R.w * i) / n, R.x + 8, R.x + R.w - 10), R.y + R.h + 19, C.dim, "center", 500, 13); stroke([[R.x, zero], [R.x + R.w, zero]], "#53618b", 1.3); };

    // the signal
    const mid = A.y + A.h / 2, Y = (v) => mid - (v / (range * 1.15)) * (A.h / 2);
    grid(A, k.x0, k.x0 + LEN, 10, mid); text(`Your signal f(${k.v})`, A.x, A.y - 14, C.ink, "left", 600, 15);
    c.save(); c.beginPath(); c.rect(A.x, A.y, A.w, A.h); c.clip();
    const p = []; for (let i = 0; i <= N; i++) p.push([A.x + (A.w * i) / N, Y(f[i])]); stroke(p, "#c3cbe0", 2);
    if (!last && f.some((v) => v)) stroke(Array.from(sum, (v, j) => [A.x + (A.w * j) / X, Y(v)]).slice(kind === "Mellin" ? 1 : 0), color, 3, true);
    c.restore();
    if (!touched) text("Draw here", A.x + A.w - 12, A.y + 26, C.yellow, "right", 600, 15);

    // its transform
    text(`${kind} transform ${k.out}`, B.x, B.y - 14, C.ink, "left", 600, 15);
    if (k.plane) {
      c.imageSmoothingEnabled = true; c.drawImage(plane, B.x, B.y, B.w, B.h); const x = B.x + (B.w * (SIGMA + 0.3)) / 1.5, y0 = B.y + B.h / 2, dy = (B.h / 2) * (band / k.max);
      stroke([[x, B.y], [x, B.y + B.h]], "rgba(255,255,255,.35)", 1.5); stroke([[x, y0 - dy], [x, y0 + dy]], "#fff", 4, true);
      text("\u03c9 = 20", B.x + B.w - 10, B.y + 20, "#fff", "right", 500, 13); text("\u03c9 = -20", B.x + B.w - 10, B.y + B.h - 10, "#fff", "right", 500, 13); text("Brightness: size. Colour: phase.", x + 14, B.y + B.h - (tall ? 30 : 10), "#fff", "left", 500, 13);
      for (const s of [-0.3, 0, 0.5, 1.2]) text(s === 0 ? "\u03c3 = 0" : tick(s), clamp(B.x + (B.w * (s + 0.3)) / 1.5, B.x + 12, B.x + B.w - 10), B.y + B.h + 19, C.dim, "center", 500, 13);
    } else {
      const val = F.map(([a, b]) => (k.signed ? a : Math.hypot(a, b))), hi = Math.max(1e-9, ...val.map(Math.abs)), lo = k.signed && val.some((v) => v < -hi * 0.02), z = lo ? B.y + B.h * 0.55 : B.y + B.h - 4, S = (lo ? B.h * 0.5 : B.h * 0.9) / hi, show = kind === "Mellin" ? 20 : 20, x0 = k.mirror ? -show : 0;
      const px = (q) => B.x + (B.w * (q - x0)) / (show - x0), n = Math.round((show / k.max) * k.M); grid(B, x0, show, 10, z); text(tick(hi), B.x + 6, z - hi * S + 4, C.dim, "left", 500, 13);
      const pts = (a, b, s) => { const r = []; for (let i = a; i <= b; i++) r.push([px((s * i * k.max) / k.M), z - val[i] * S]); return r; };
      for (const s of k.mirror ? [1, -1] : [1]) { stroke(pts(0, n, s), "#5d5590", 2); const lit = pts(0, Math.min(n, Math.max(0, done - 1)), s); if (lit.length > 1) { c.fillStyle = "rgba(185,162,255,.16)"; c.beginPath(); c.moveTo(lit[0][0], z); lit.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(lit.at(-1)[0], z); c.fill(); stroke(lit, color, 3, true); } }
    }
    if (!tall) text(`Rebuilt with ${k.say} ${band.toFixed(1)}`, B.x + B.w, B.y - 14, C.dim, "right", 500, 14);
  }
  let view = null; put(source); view = mount(canvas, draw, 0);
  return { restart: changed, paint: view.paint };
}
