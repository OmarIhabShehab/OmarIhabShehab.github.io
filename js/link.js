// The opening: the name is really sent. Every letter becomes 8 bits, 4 symbols on 4 levels, goes through
// noise, and is read back at the receiver. The headline shows what the receiver decided.
import { C, mount, isPaused, gauss, clamp, ease } from "./stage.js";

const RATE = 6.5, SPAN = 5, SUB = 6; // symbols per second, pulse length, noise points per symbol
const GRAY = [-3, -1, 3, 1]; // 00 01 10 11
const BITS = { "-3": 0, "-1": 1, 3: 2, 1: 3 };
const B = 0.5;
export const pulse = (x) => {
  if (Math.abs(x) < 1e-6) return 1;
  const d = 1 - (2 * B * x) ** 2, s = Math.sin(Math.PI * x) / (Math.PI * x);
  return Math.abs(d) < 1e-6 ? (Math.PI / 4) * Math.sin(Math.PI / (2 * B)) / (Math.PI / (2 * B)) : (s * Math.cos(Math.PI * B * x)) / d;
};

export function startLink({ canvas, heading, slider, readout }) {
  const word = heading.textContent, sym = [];
  for (const ch of word) for (let s = 6; s >= 0; s -= 2) sym.push(GRAY[(ch.charCodeAt(0) >> s) & 3]);
  const N = sym.length, at = (k) => sym[((k % N) + N) % N];

  heading.setAttribute("aria-label", word);
  heading.innerHTML = [...word].map((ch) => `<span aria-hidden="true">${ch === " " ? "&nbsp;" : ch}</span>`).join("");
  const letters = [...heading.children];
  // Each letter keeps its place, so a wrong one does not move the others.
  const fix = () => { letters.forEach((s, i) => { s.style.width = ""; s.textContent = word[i] === " " ? "\u00a0" : word[i]; s.className = ""; }); letters.map((s) => s.getBoundingClientRect().width).forEach((w, i) => (letters[i].style.width = w / parseFloat(getComputedStyle(heading).fontSize) + "em")); };
  document.fonts.ready.then(fix);

  let sigma = 0, next = 0, history = [], code = 0;
  const noise = (k) => gauss(k) * sigma; // k counts noise points; every SUB-th one is a decision instant
  const setNoise = () => { sigma = (+slider.value / 100) ** 1.4 * 1.7; if (isPaused()) view.paint(); };
  const decide = (k) => { const v = at(k) + noise(k * SUB); return v < -2 ? -3 : v < 0 ? -1 : v < 2 ? 1 : 3; };

  function receive(k) {
    const got = decide(k), pos = ((k % N) + N) % N, i = pos >> 2;
    history.push(got !== at(k)); if (history.length > 100) history.shift();
    code = ((code << 2) | BITS[got]) & 255;
    if (pos % 4 === 3) {
      const ok = code === word.charCodeAt(i), el = letters[i];
      el.textContent = ok ? (word[i] === " " ? "\u00a0" : word[i]) : code > 32 && code < 127 ? String.fromCharCode(code) : "\u25a1";
      el.className = ""; void el.offsetWidth; el.className = ok ? "ok" : "bad";
    }
    if (k % 4 === 0) { const bad = history.filter(Boolean).length; readout.textContent = `${bad} of the last ${history.length} symbols read wrong`; }
  }

  function draw(c, w, h, t) {
    const now = t * RATE, small = w < 700, step = small ? 26 : clamp(w / 30, 34, 58);
    const rx = Math.round(w * (small ? 0.7 : 0.72)), mid = h * 0.53, amp = Math.min(h * 0.105, 46), y = (v) => mid - v * amp;
    if (!isPaused()) { if (now - next > 8) next = Math.floor(now); while (next <= now) receive(next++); }

    // instrument grid
    c.lineWidth = 1; c.strokeStyle = "rgba(147,160,194,.13)"; c.beginPath();
    for (let x = rx % step; x < w; x += step) { c.moveTo(x, 34); c.lineTo(x, h - 8); }
    for (const v of [-3, -1, 1, 3]) { c.moveTo(0, y(v)); c.lineTo(w, y(v)); }
    c.stroke();
    // the noisy stretch
    const z0 = rx * 0.34, z1 = rx * 0.78, haze = c.createLinearGradient(z0, 0, z1, 0);
    haze.addColorStop(0, "rgba(255,106,169,0)"); haze.addColorStop(0.5, `rgba(255,106,169,${0.05 + clamp(sigma) * 0.2})`); haze.addColorStop(1, "rgba(255,106,169,0)");
    c.fillStyle = haze; c.fillRect(z0, 34, z1 - z0, h - 42);

    // the travelling wave: clean at the left, noisy by the time it reaches the receiver
    const du = 1 / SUB / 2, uEnd = now + rx / step, k0 = Math.ceil(now / du), pts = [];
    for (let k = k0 - 1; k * du <= uEnd + du; k++) {
      const u = Math.max(now, k * du), x = rx - (u - now) * step, m = Math.round(u);
      let v = 0; for (let j = m - SPAN; j <= m + SPAN; j++) v += at(j) * pulse(u - j);
      const q = u * SUB, f = Math.floor(q), n = noise(f) * (1 - (q - f)) + noise(f + 1) * (q - f);
      pts.push([x, y(v + n * ease((x - z0) / (z1 - z0)))]);
    }
    const col = c.createLinearGradient(0, 0, rx, 0); col.addColorStop(0, C.cyan); col.addColorStop(0.35, C.cyan); col.addColorStop(0.85, C.yellow); col.addColorStop(1, C.yellow);
    c.save(); c.beginPath(); c.rect(0, 34, w, h - 42); c.clip();
    c.strokeStyle = col; c.lineJoin = c.lineCap = "round";
    for (const [lw, a] of [[11, 0.1], [5, 0.2], [2.4, 1]]) { c.globalAlpha = a; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, yy], i) => (i ? c.lineTo(x, yy) : c.moveTo(x, yy))); c.stroke(); }
    c.globalAlpha = 1; c.restore();

    // what the receiver decided
    c.lineWidth = 3; c.font = `600 ${small ? 12 : 14}px Archivo,sans-serif`; c.textAlign = "center";
    for (let k = Math.floor(now); rx + (now - k) * step < w + step; k--) {
      const x = rx + (now - k - 1) * step, a = Math.max(rx, x), b = x + step, d = decide(k), wrong = d !== at(k);
      if (b <= rx) continue;
      const prev = decide(k - 1);
      c.strokeStyle = wrong ? C.pink : C.green; c.beginPath(); c.moveTo(a, y(d)); c.lineTo(b, y(d)); c.lineTo(b, y(prev)); c.stroke();
      if (b - a > step * 0.7) { c.fillStyle = wrong ? C.pink : C.dim; c.fillText(BITS[d].toString(2).padStart(2, "0"), (a + b) / 2, h - 14); }
    }
    // the receiver
    c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(rx, 34); c.lineTo(rx, h - 8); c.stroke();
    c.fillStyle = C.ink; c.beginPath(); c.arc(rx, pts[0][1], 7, 0, 7); c.fill();

    c.textBaseline = "alphabetic"; c.fillStyle = C.ink; c.textAlign = "left";
    c.fillText("Sent", small ? 16 : Math.max(16, w * 0.05), 22);
    c.textAlign = "center"; c.fillText(small ? "Noise" : "Noisy channel", (z0 + z1) / 2, 22); c.fillText("Received", rx + (small ? 34 : 70), 22);
  }
  const view = mount(canvas, draw, 6);
  slider.addEventListener("input", setNoise); setNoise();
  return { reset: fix };
}
