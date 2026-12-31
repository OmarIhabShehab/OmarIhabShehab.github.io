// One short animation for each project, showing how it works. All are drawn on a 480 by 300 sheet that is scaled to fit.
import { C, clamp, ease, hash, gauss } from "./stage.js";
import { pulse } from "./link.js";
import { COIL } from "./coil-data.js";
import { RECORDINGS } from "./khatwa-data.js";

const TAU = Math.PI * 2;
const hex = (v) => v.toString(16).toUpperCase().padStart(2, "0");

function sheet(c, w, h, color) {
  const k = Math.min(w / 480, h / 300), min = 11.5 / k;
  c.fillStyle = C.ground; c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(147,160,194,.09)"; c.lineWidth = 1; c.beginPath();
  const g = 30 * k; for (let x = (w / 2) % g; x < w; x += g) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = (h / 2) % g; y < h; y += g) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
  c.translate((w - 480 * k) / 2, (h - 300 * k) / 2); c.scale(k, k); c.lineJoin = c.lineCap = "round";
  const s = {
    c, color,
    text(t, x, y, col = C.dim, size = 14, align = "left", weight = 500) { c.font = `${weight} ${Math.max(size, min)}px Archivo,sans-serif`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(t, x, y); },
    path(p, col, lw = 2, glow = false) {
      const go = () => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
      c.strokeStyle = col; if (glow) { const a = c.globalAlpha; c.globalAlpha = a * 0.16; c.lineWidth = lw * 4.5; go(); c.globalAlpha = a; } c.lineWidth = lw; go();
    },
    box(x, y, bw, bh, fill = C.panel, stroke = C.faint, r = 6) { c.beginPath(); c.roundRect(x, y, bw, bh, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); } },
    dot(x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
  };
  return s;
}
const along = (p, f) => {
  const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); let d = clamp(f) * L.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const u = d / L[i]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; } d -= L[i]; }
  return p.at(-1);
};

/* ---------- ARM-1 ---------- */
const SEG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg", "abcefg", "fgedc", "afed", "bcdeg", "afged", "afge"];
const SEGXY = { a: [3, 0, 17, 0], b: [20, 3, 20, 17], c: [20, 23, 20, 37], d: [3, 40, 17, 40], e: [0, 23, 0, 37], f: [0, 3, 0, 17], g: [3, 20, 17, 20] };
const W1 = [[222, 86], [256, 86], [256, 68], [290, 68]], W2 = [[222, 146], [246, 146], [246, 222], [290, 222]], W3 = [[330, 98], [330, 192]], W4 = [[370, 222], [390, 222], [390, 86], [370, 86]], W5 = [[290, 86], [272, 86], [272, 206], [222, 206]], W6 = [[370, 66], [434, 66], [434, 108]];
export const cpuState = { x: 5, y: 3 };
function cpu(s, t) {
  const { x, y } = cpuState, sum = (x + y) & 255, D = 1.9, n = t / D, i = Math.min(5, Math.floor(n % 6.4)), f = clamp((n % 6.4) - i), done = f > 0.8;
  const A = i > 1 || (i === 1 && f > 0.92) ? sum : i === 1 || (i === 0 && done) ? x : null, saved = i > 2 || (i === 2 && done), shown = i > 3 || (i === 3 && done);
  ["LDA 9", "ADD A", "STR B", "OUT", "HLT"].forEach((op, j) => { const on = j === i; if (on) s.box(12, 48 + j * 43, 84, 34, s.color, null); s.text(op, 24, 66 + j * 43, on ? "#16130a" : j < i ? C.ink : C.dim, 16, "left", 600); });
  for (const p of [W1, W2, W3, W4, W5, W6]) s.path(p, C.faint, 3);
  const go = (p, v, f0 = 0, f1 = 0.8) => { if (f < f0) return; s.path(p, s.color, 3, true); if (f < f1) { const [px, py] = along(p, ease((f - f0) / (f1 - f0))); s.box(px - 17, py - 13, 34, 26, s.color, null, 13); s.text(hex(v), px, py + 1, "#16130a", 15, "center", 700); } };
  s.box(128, 40, 94, 196); s.text("Memory", 175, 24, C.dim, 14, "center");
  [["9", hex(x), 86], ["A", hex(y), 146], ["B", saved ? hex(sum) : "\u2013", 206]].forEach(([a, v, yy], j) => { const on = (j === 0 && i === 0) || (j === 1 && i === 1) || (j === 2 && i === 2 && done); s.box(136, yy - 22, 78, 44, on ? "#3a3413" : C.ground, on ? s.color : C.faint); s.text(a, 150, yy, C.dim, 14); s.text(v, 200, yy, C.ink, 18, "right", 600); });
  s.box(290, 48, 80, 50, C.panel, i < 5 ? s.color : C.faint); s.text("A", 302, 73, C.dim, 14); s.text(A == null ? "\u2013" : hex(A), 358, 73, C.ink, 20, "right", 600);
  const c = s.c; c.beginPath(); c.moveTo(290, 192); c.lineTo(370, 202); c.lineTo(370, 242); c.lineTo(290, 252); c.closePath(); c.fillStyle = i === 1 ? "#3a3413" : C.panel; c.fill(); c.strokeStyle = i === 1 ? s.color : C.faint; c.lineWidth = 1.5; c.stroke(); s.text("Add", 330, 222, C.ink, 15, "center", 600);
  s.box(398, 108, 72, 76, "#1a0a0c", C.faint); s.text("Display", 434, 202, C.dim, 14, "center");
  [sum >> 4, sum & 15].forEach((d, j) => Object.entries(SEGXY).forEach(([k, [x0, y0, x1, y1]]) => { const on = shown && SEG[d].includes(k), ox = 409 + j * 29, oy = 126; s.path([[ox + x0, oy + y0], [ox + x1, oy + y1]], on ? "#ff5b3d" : "#3a1619", 4, on); }));
  if (i === 0) go(W1, x); if (i === 1) { go(W2, y, 0, 0.45); go(W3, x, 0, 0.45); if (f > 0.5) go(W4, sum, 0.5, 0.92); } if (i === 2) go(W5, sum); if (i === 3) go(W6, sum);
}

/* ---------- pipeline ---------- */
const PIPE = [["ADD r3,r1,r2", "FDEMW", 0], ["SUB r4,r3,r1", "FDEMW", 1], ["STR r4,[#12]", "FDEMW", 2], ["LDR r5,[#12]", "FDEMW", 3], ["ADD r6,r5,r2", "FDDEMW", 4]];
const FWD = [[0, 1, 3], [1, 2, 4], [3, 4, 7]];
function pipeline(s, t) {
  const now = (t / 0.75) % 14.5, X = (k) => 122 + k * 35, Y = (r) => 50 + r * 47, head = Math.min(now, 10);
  for (let k = 0; k < 10; k++) s.text(String(k + 1), X(k) + 16, 28, k === Math.floor(now) ? s.color : C.dim, 13, "center", k === Math.floor(now) ? 700 : 500);
  if (now < 10) { s.c.fillStyle = "rgba(255,209,69,.1)"; s.c.fillRect(X(Math.floor(head)) - 1, 14, 34, 278); }
  PIPE.forEach(([op, st, off], r) => {
    s.text(op, 8, Y(r) + 18, now >= off ? C.ink : C.dim, 13, "left", 600);
    [...st].forEach((ch, j) => {
      const age = now - off - j; if (age < 0) { s.box(X(off + j), Y(r), 32, 36, null, "rgba(147,160,194,.14)", 5); return; }
      const wait = r === 4 && j === 2, pop = 1 + 0.18 * Math.max(0, 1 - age * 3), hot = age < 1; s.c.save(); s.c.translate(X(off + j) + 16, Y(r) + 18); s.c.scale(pop, pop);
      s.box(-16, -18, 32, 36, wait ? C.ground : hot ? s.color : "#4a4119", wait ? C.pink : null, 5); s.text(ch, 0, 1, wait ? C.pink : hot ? "#16130a" : C.ink, 15, "center", 700); s.c.restore();
    });
  });
  FWD.forEach(([a, b, k]) => { const f = ease((now - k - 0.1) * 2.2); if (f <= 0) return; const x = X(k) + 16, y0 = Y(a) + 29, y1 = Y(b) + 4, y = y0 + (y1 - y0) * f; s.path([[x, y0], [x, y]], C.green, 3.5, true); if (f > 0.6) s.path([[x - 5, y - 6], [x, y], [x + 5, y - 6]], C.green, 3.5); });
}

/* ---------- coil gun ---------- */
// To scale, from the calculated field. The slug bends the lines because it is magnetized.
const MM = 2.1, ZC = 145, RC0 = 158, NZ = 39, LEVELS = [1.2, 3.5, 6, 8.5, 11, 13.5].map((r) => { const j = COIL.R.findIndex((q) => q >= r), u = (r - COIL.R[j - 1]) / (COIL.R[j] - COIL.R[j - 1]), p = COIL.psi[0]; return p[j - 1] + (p[j] - p[j - 1]) * u; });
let heat = null;
function heatmap() {
  const w = NZ * 2 - 1, h = 61, im = new ImageData(w, h), stops = [[12, 19, 38], [20, 62, 110], [38, 150, 205], [170, 236, 255]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = clamp(COIL.B[Math.abs(i - NZ + 1)][Math.abs(j - 30)] / 225) * 2.999, n = Math.floor(q), o = (j * w + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = stops[n][k] + (stops[n + 1][k] - stops[n][k]) * (q - n); im.data[o + 3] = 255; }
  heat = document.createElement("canvas"); heat.width = w; heat.height = h; heat.getContext("2d").putImageData(im, 0, 0);
}
function fieldLines(x, drive) {
  const { R, psi, slug } = COIL, n = slug.length, L = 18.5, q = []; for (let i = 0; i <= n; i++) q.push([x - L / 2 + (i * L) / n, ((slug[i] || 0) - (slug[i - 1] || 0)) * drive]);
  const lines = LEVELS.map(() => ({ in: [], out: [] }));
  for (let i = 1 - NZ; i < NZ; i++) {
    const z = i * 2.5, s = (z - x + L / 2) / (L / n), body = s >= 0 && s < n ? slug[Math.floor(s)] * drive : 0;
    // charge at each end of a piece of the slug, plus the flux inside the steel
    const col = R.map((r, j) => { let v = psi[Math.abs(i)][j] + body * Math.min(1, (r / 1.55) ** 2); if (r) for (const [zq, m] of q) { const d = z - zq; v -= (m / 2) * Math.sign(d) * (1 - Math.abs(d) / Math.hypot(d, r)); } return v; });
    LEVELS.forEach((lv, k) => {
      const at = (j) => [ZC + z * MM, (R[j - 1] + ((R[j] - R[j - 1]) * (lv - col[j - 1])) / (col[j] - col[j - 1])) * MM];
      for (let j = 1; j < R.length; j++) if (col[j] >= lv && col[j - 1] < lv) { lines[k].in.push(at(j)); break; }
      for (let j = R.length - 1; j > 0; j--) if (col[j] < lv && col[j - 1] >= lv) { lines[k].out.push(at(j)); break; }
    });
  }
  // The outer lines leave the sheet between two columns: carry them on in the same direction.
  for (const { in: l, out } of lines) if (!out.length && l.length > 2) for (const front of [true, false]) {
    const [a, b] = front ? [l[0], l[1]] : [l.at(-1), l.at(-2)]; if (a[0] < 6 || a[0] > 284 || a[1] <= b[1]) continue;
    const u = (60 * MM - a[1]) / (a[1] - b[1]), e = [a[0] + (a[0] - b[0]) * u, 60 * MM]; front ? l.unshift(e) : l.push(e);
  }
  return lines;
}
function coil(s, t) {
  const c = s.c, T = t % 1.9, OFF = 40, ms = (T - 0.25) * 80, on = ms >= 0 && ms < OFF, I = clamp(ms / 4) * clamp((OFF + 2 - ms) / 4), u = clamp(ms, 0, 129.99), n = Math.floor(u), x = COIL.x[n] + (COIL.x[n + 1] - COIL.x[n]) * (u - n);
  if (!heat) heatmap();
  c.save(); c.beginPath(); c.roundRect(6, 34, 278, 248, 6); c.clip(); c.fillStyle = "#0c1326"; c.fillRect(6, 34, 278, 248);
  c.globalAlpha = I * 0.85; c.imageSmoothingEnabled = true; c.drawImage(heat, ZC - (NZ - 0.5) * 2.5 * MM, RC0 - 61 * MM, (NZ * 2 - 1) * 2.5 * MM, 122 * MM); c.globalAlpha = 1;
  // winding, cut through: current comes out at the top and goes in at the bottom
  for (const sg of [-1, 1]) {
    s.box(ZC - 27.5 * MM, sg < 0 ? RC0 - 30 * MM : RC0 + 15 * MM, 55 * MM, 15 * MM, "rgba(30,22,20,.55)", null, 2);
    for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { const px = ZC + (i - 5) * 5 * MM, py = RC0 + sg * (17.5 + j * 5) * MM; s.dot(px, py, 4.6, I > 0.05 ? "#e8964a" : "#8a5a34"); c.strokeStyle = "#3a2010"; c.lineWidth = 1.2; if (sg < 0) s.dot(px, py, 1.4, "#3a2010"); else { c.beginPath(); c.moveTo(px - 2.2, py - 2.2); c.lineTo(px + 2.2, py + 2.2); c.moveTo(px + 2.2, py - 2.2); c.lineTo(px - 2.2, py + 2.2); c.stroke(); } }
  }
  for (const sg of [-1, 1]) s.path([[0, RC0 + sg * 14.2 * MM], [290, RC0 + sg * 14.2 * MM]], "#53618b", 1.5);
  if (I > 0.02) {
    for (const l of fieldLines(x, COIL.drive[n])) for (const sg of [-1, 1]) {
      const a = l.in.map(([px, r]) => [px, RC0 + sg * r]), b = l.out.map(([px, r]) => [px, RC0 + sg * r]).reverse();
      c.globalAlpha = I * 0.95; c.setLineDash([10, 6]); c.lineDashOffset = -t * 60;
      if (a.length > 1) s.path(a, "#e9f8ff", 1.4); if (b.length > 1) s.path(b, "#e9f8ff", 1.4);
      c.setLineDash([]); const h = a.find(([px]) => px > ZC + 30 * MM); if (h) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(h[0] + 6, h[1]); c.lineTo(h[0] - 2, h[1] - 3.5); c.lineTo(h[0] - 2, h[1] + 3.5); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  const sx = ZC + x * MM, sw = 18.5 * MM, sh = 3.1 * MM, g = c.createLinearGradient(0, RC0 - sh / 2, 0, RC0 + sh / 2); g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#b9c2d6"); g.addColorStop(1, "#6b7488");
  c.beginPath(); c.roundRect(sx - sw / 2, RC0 - sh / 2, sw, sh, 1.5); c.fillStyle = g; c.fill(); c.strokeStyle = "#0c1326"; c.lineWidth = 1; c.stroke(); c.restore();
  s.text(on ? "Coil on" : "Coil off", 8, 18, on ? s.color : C.dim, 17, "left", 700);

  // force against position, only the part that pulls the slug in
  const F = COIL.F, X = (z) => 304 + ((z + 45) / 45) * 160, Y = (f) => 254 - f * 8.2, f = (z) => { const q = clamp(z + 45, 0, 44.99), i = Math.floor(q); return F[i] + (F[i + 1] - F[i]) * (q - i); };
  const top = F.indexOf(Math.max(...F)), off = COIL.x[OFF], z = Math.min(x, off), curve = (a, b) => { const p = []; for (let q = a; q < b; q += 0.5) p.push([X(q), Y(f(q))]); p.push([X(b), Y(f(b))]); return p; };
  s.text("Force on the slug", 304, 18, C.ink, 15, "left", 700); s.path([[304, 254], [468, 254]], "#53618b", 1.5);
  s.path(curve(-45, 0), "#53618b", 2);
  if (ms > 0) { const p = curve(-27.5, z); c.fillStyle = "rgba(69,207,255,.2)"; c.beginPath(); c.moveTo(X(-27.5), 254); p.forEach(([a, b]) => c.lineTo(a, b)); c.lineTo(X(z), 254); c.fill(); s.path(p, s.color, 3, true); }
  c.setLineDash([4, 5]); s.path([[X(top - 45), Y(F[top]) + 8], [X(top - 45), 254]], C.yellow, 1.5); c.setLineDash([]);
  s.dot(X(top - 45), Y(F[top]), 6, C.yellow); s.text(`Max ${Math.round(F[top])} mN`, X(top - 45), Y(F[top]) - 22, C.yellow, 17, "center", 700);
  if (on) s.dot(X(x), Y(f(x)), 5, "#fff"); s.text("Middle", 468, 272, C.dim, 13, "right"); s.text("Start", X(-27.5), 272, C.dim, 13, "center");
}
/* ---------- ECG ---------- */
const bump = (x, m, w, a) => a * Math.exp(-(((x - m) / w) ** 2));
const beat = (u) => { const x = u - Math.floor(u); return bump(x, 0.2, 0.035, 0.13) + bump(x, 0.365, 0.012, -0.13) + bump(x, 0.4, 0.014, 1) + bump(x, 0.437, 0.013, -0.27) + bump(x, 0.65, 0.055, 0.28); };
function ecg(s, t) {
  const du = 0.006, sc = 170, off = t * 0.42, bar = 240 + Math.sin(t * 0.5) * 70, L = [], R = [];
  for (let j = Math.floor(-off / du); (j * du + off) * sc < 484; j++) {
    const u = j * du, x = (u + off) * sc, clean = beat(-u + 1e3), dirty = clean + 0.2 * Math.sin(u * 4.1) + 0.085 * Math.sin(u * 190) + 0.055 * gauss(j + 1e5);
    if (x <= bar + 1) L.push([x, 190 - dirty * 118]); if (x >= bar - 1) R.push([x, 190 - clean * 118]);
  }
  if (L.length > 1) s.path(L, "#a9b3cf", 2); if (R.length > 1) s.path(R, s.color, 3, true);
  s.box(bar - 5, 34, 10, 232, C.ink, null, 5); s.box(bar - 34, 262, 68, 28, C.ink, null, 14); s.text("Filter", bar, 277, C.ground, 14, "center", 700);
  s.text("Recorded", 14, 22, C.dim, 15, "left", 600); s.text("Filtered", 466, 22, s.color, 15, "right", 600);
}

/* ---------- PAM eye ---------- */
const LV = [-3, -1, 1, 3], RC = Array.from({ length: 1201 }, (_, i) => pulse((i - 600) / 100)), rc = (x) => RC[Math.round(x * 100) + 600] || 0;
function pam(s, t) {
  const sg = 0.06 + 0.42 * (0.5 - 0.5 * Math.cos(t * 0.55)), X = (u) => 30 + (u + 1) * 140, Y = (v) => 150 - v * 34, k1 = Math.floor(t * 14) + 60;
  for (const v of [-2, 0, 2]) { s.c.setLineDash([4, 6]); s.path([[30, Y(v)], [310, Y(v)]], C.faint, 1.5); } s.c.setLineDash([]);
  for (let k = k1 - 36; k < k1; k++) {
    const a = (j) => LV[Math.floor(hash(k + j) * 4)], p = [];
    for (let u = -1; u <= 1.001; u += 0.05) { let v = 0; for (let j = -4; j <= 4; j++) v += a(j) * rc(u - j); const q = (u + 1) * 5, f = Math.floor(q); v += sg * (gauss(k * 5 + f + 9e4) * (1 - q + f) + gauss(k * 5 + f + 1 + 9e4) * (q - f)); p.push([X(u), Y(v)]); }
    s.c.globalAlpha = 0.12 + 0.4 * ((k - k1 + 36) / 36); s.path(p, s.color, 1.5);
  }
  s.c.globalAlpha = 1; s.path([[170, 24], [170, 276]], C.ink, 1.5);
  for (let k = k1 - 140; k < k1; k++) { const a = LV[Math.floor(hash(k) * 4)], v = a + sg * gauss(k * 5 + 5 + 9e4), wrong = Math.abs(v - a) > 1; s.dot(352 + hash(k + 777) * 56, Y(v), 2.6, wrong ? C.yellow : s.color); }
  ["10", "11", "01", "00"].forEach((b, i) => s.text(b, 448, Y(3 - i * 2), C.ink, 15, "center", 600));
  s.text("Read here", 170, 290, C.ink, 13, "center", 600); s.text("Samples", 380, 22, C.dim, 14, "center"); s.text("Noise", 330, 284, C.dim, 14); s.box(380, 280, 84, 8, C.faint, null, 4); s.box(380, 280, 84 * clamp(sg / 0.48), 8, C.yellow, null, 4);
}

/* ---------- thermocouple ---------- */
function sensor(s, t) {
  const c = s.c, v = (u) => Math.sin(u * 0.9) * 0.6 + Math.sin(u * 0.37) * 0.4;
  const wave = (x0, x1, y, a, nz, col, lw) => { const p = [], d = 0.05; for (let j = Math.ceil((t * 2 - x1 / 26) / d); j * d <= t * 2 - x0 / 26; j++) p.push([(t * 2 - j * d) * 26, y - a * (v(j * d) + nz * gauss(j + 4e5))]); if (p.length > 1) s.path(p, col, lw, lw > 2.5); };
  s.path([[10, 150], [470, 150]], "rgba(147,160,194,.2)", 1.5);
  wave(10, 104, 150, 11, 0.3, "#a9b3cf", 2);
  wave(174, 246, 150, 62, 0.3, "#d6dcf0", 2);
  wave(336, 470, 150, 62, 0, s.color, 3.5);
  c.beginPath(); c.moveTo(104, 104); c.lineTo(174, 150); c.lineTo(104, 196); c.closePath(); c.fillStyle = C.panel; c.fill(); c.strokeStyle = s.color; c.lineWidth = 2; c.stroke(); s.box(248, 108, 88, 84, C.panel, s.color, 8);
  const q = []; for (let i = 0; i <= 60; i++) q.push([262 + i, 134 + 36 * ease((i - 22) / 30)]); s.path(q, C.ink, 2.5);
  s.text("Sensor", 52, 222, C.dim, 14, "center", 600); s.text("Amplify", 134, 222, C.ink, 14, "center", 600); s.text("Filter", 292, 222, C.ink, 14, "center", 600);
  c.setLineDash([4, 5]); s.path([[340, 82], [470, 82]], C.dim, 1.2); s.path([[340, 218], [470, 218]], C.dim, 1.2); c.setLineDash([]); s.text("5 V", 470, 66, C.ink, 14, "right", 600); s.text("0 V", 470, 235, C.ink, 14, "right", 600);
}

/* ---------- a new repository without its own scene: a circuit drawn from its name ---------- */
function board(name) {
  let h = 7; for (const ch of name) h = Math.imul(h, 31) + ch.charCodeAt(0); const rnd = (i) => hash(h + i * 101);
  const P = Array.from({ length: 11 }, (_, i) => { const y = 24 + i * 25, x = 50 + rnd(i) * 210, d = (rnd(i + 50) < 0.5 ? -1 : 1) * 25 * Math.ceil(rnd(i + 90) * 2), y2 = clamp(y + d, 12, 288); return [[-60, y], [x, y], [x + Math.abs(y2 - y), y2], [Math.min(462, x + 130 + rnd(i + 130) * 230), y2]]; });
  return (s, t) => P.forEach((p, i) => { s.path(p, C.faint, 3); const f = (t * 0.28 + rnd(i + 200)) % 1.3, tail = []; for (let k = 0; k <= 10; k++) tail.push(along(p, f - 0.16 + k * 0.016)); if (f < 1.16) s.path(tail, s.color, 3.5, true); const [x, y] = p[3]; s.dot(x, y, 7, f > 0.95 && f < 1.25 ? s.color : C.faint); s.dot(x, y, 3, C.ground); });
}

const WALK = RECORDINGS[0].signal;
/* ---------- the skills strip: one signal, five forms ---------- */
const strip = [
  (u) => Math.sin(u * 1.1) * 0.75,
  (u) => (hash(Math.floor(u / 1.4) + 60) > 0.5 ? 0.8 : -0.8),
  (u) => { const x = u / 1.1, d = 0.5 + 0.35 * Math.sin(Math.floor(x) * 0.7); return x - Math.floor(x) < d ? 0.8 : -0.8; },
  (u) => Math.round(Math.sin(u * 0.8) * 4) / 5,
  (u) => WALK[(((Math.round(u * 14) % 1024) + 1024) % 1024)] / 125, // a real walk, felt by a phone in a pocket
];
export const skill = (i, color) => (c, w, h, t) => { const p = []; for (let x = 0; x <= w; x += 1.5) p.push([x, h / 2 - strip[i](x / 20 - t * 1.6) * h * 0.36]); c.lineJoin = "round"; for (const [lw, a] of [[9, 0.14], [2.5, 1]]) { c.globalAlpha = a; c.lineWidth = lw; c.strokeStyle = color; c.beginPath(); p.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; };

const SCENES = { cpu: [cpu, 9.6], pipeline: [pipeline, 8.4], coil: [coil, 0.55], ecg: [ecg, 1], pam: [pam, 3], sensor: [sensor, 3] };
/** Returns [draw, the moment to show when motion is off]. */
export function scene(p, color) {
  const [f, still] = SCENES[p.scene] || [board(p.id), 2];
  return [(c, w, h, t) => { c.save(); f(sheet(c, w, h, color), t); c.restore(); }, still];
}
