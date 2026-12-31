// Khatwa: a real recording from a phone in a pocket and the answers our model gave for it. The person is a drawing; the movement follows person.js of the project.
import { C, clamp, ease } from "./stage.js";
import { say } from "./real.js";
import { RECORDINGS } from "./khatwa-data.js";

const TAU = Math.PI * 2, W = 1060, HT = 660, RATE = 50, WIN = 256, STEP = 64, ONE = 9, SHOWN = 330;
const LOOK = { wlk: ["Walking", "#ffc21a"], jog: ["Jogging", "#ff7a5c"], ups: ["Going up", "#2cb8f5"], dws: ["Going down", "#a886ff"], sit: ["Sitting", "#2fcf8b"], std: ["Standing", "#ff9cc2"] };
export const ACTIVITIES = RECORDINGS.map((r) => [r.id, LOOK[r.id][0]]);

/* ---------- the person: lengths in metres, x forwards, y up, z towards us ---------- */
const THIGH = 0.44, SHIN = 0.43, ARM = 0.29, FOREARM = 0.27, ANKLE = 0.085, TREAD = 0.29, RISE = 0.17, LIFT = 0.85;
const MOVES = {
  wlk: { stride: 1.22, rise: 0, stance: 0.62, reach: 0.33, lift: 0.1, kick: 0.05, hip: 0.85, bounce: 0.008, lean: 0.05, swing: 0.5, elbow: 0.35 },
  jog: { stride: 2.05, rise: 0, stance: 0.36, reach: 0.27, lift: 0.16, kick: 0.34, hip: 0.83, bounce: 0.02, lean: 0.17, swing: 0.85, elbow: 1.6 },
  ups: { stride: 2 * TREAD, rise: 2 * RISE, stance: 0.62, reach: 0.24, lift: 0.17, kick: 0.05, hip: 0.86, bounce: 0.005, lean: 0.16, swing: 0.4, elbow: 0.5 },
  dws: { stride: 2 * TREAD, rise: -2 * RISE, stance: 0.62, reach: 0.2, lift: 0.1, kick: 0.03, hip: 0.82, bounce: 0.005, lean: -0.02, swing: 0.32, elbow: 0.45 },
};
const wrap = (t) => t - Math.floor(t);
function foot(m, p) {
  const travel = m.stride * m.stance, slope = m.rise / m.stride, flat = m.rise ? 0 : 1;
  if (p < m.stance) { const d = p / m.stance, x = m.reach - travel * d, heel = ease((d - 0.6) / 0.4); return [x + 0.05 * heel, slope * x + 0.08 * heel, -0.75 * heel + 0.22 * Math.max(0, 1 - d * 7) * flat]; }
  const d = (p - m.stance) / (1 - m.stance), x = m.reach - travel + travel * ease(d), heel = 1 - ease(d * 1.5);
  return [x + 0.05 * heel, slope * x + m.lift * Math.sin(Math.PI * d) + m.kick * Math.sin(Math.PI * Math.min(1, d * 1.35)) ** 2 + 0.08 * heel, -0.75 * heel - m.kick * 2.2 * Math.sin(Math.PI * d) + 0.22 * ease(d * 3 - 2) * flat];
}
/** Hip height, lean, both feet (x, y, pitch), both arms and both elbows, as one list so that two poses can be mixed. */
function pose(id, p) {
  if (id === "sit") return [0.42, -0.06, 0.42, 0, 0, 0.36, 0, 0, 0.62, 0.62, 1, 1, 0];
  if (id === "std") return [0.862, 0, 0.03, 0, 0, -0.03, 0, 0, 0.04, 0.04, 0.14, 0.14, 0];
  const m = MOVES[id], s = Math.cos(TAU * (p - 0.05));
  return [m.hip - m.bounce * Math.cos(2 * TAU * (p - (id === "jog" ? m.stance / 2 : 0))), m.lean, ...foot(m, p), ...foot(m, wrap(p + 0.5)), -m.swing * s, m.swing * s, m.elbow + 0.25 * s, m.elbow - 0.25 * s, m.rise ? LIFT : 0];
}
const TURN = 0.42, S = 212, OX = 212, OY = 604, cosT = Math.cos(TURN), sinT = Math.sin(TURN);
const at = (x, y, z = 0) => [OX + S * (x * cosT - z * sinT), OY - S * y + S * 0.16 * (z * cosT + x * sinT)];
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const N = 11, SHADE = Array.from({ length: N }, (_, i) => mix([84, 92, 122], [250, 251, 255], Math.sin((i / (N - 1)) * Math.PI / 2)));

/** A rounded limb, lit from the upper left. */
function limb(c, a, b, r, dark = 1) {
  c.lineCap = "round";
  SHADE.forEach((q, i) => { const o = (-r * S * 0.42 * i) / N; c.strokeStyle = `rgb(${q.map((v) => Math.round(v * dark))})`; c.lineWidth = 2 * r * S * (1 - i / N); c.beginPath(); c.moveTo(a[0] + o, a[1] + o); c.lineTo(b[0] + o + 0.01, b[1] + o); c.stroke(); });
}
function person(c, q, color) {
  const up = q[12], hip = [0, q[0] + ANKLE + up], sh = [Math.sin(q[1]) * 0.53, hip[1] + Math.cos(q[1]) * 0.53];
  const leg = (i) => {
    const z = i ? -0.095 : 0.095, [fx, fy, pitch] = q.slice(2 + i * 3, 5 + i * 3); let dx = fx - hip[0], dy = fy + ANKLE + up - hip[1], d = Math.hypot(dx, dy); const most = (THIGH + SHIN) * 0.998;
    if (d > most) { dx *= most / d; dy *= most / d; d = most; }
    const along = (THIGH ** 2 - SHIN ** 2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, THIGH ** 2 - along ** 2)), ank = [hip[0] + dx, hip[1] + dy], knee = [hip[0] + (dx * along - dy * out) / d, hip[1] + (dy * along + dx * out) / d], dark = i ? 0.62 : 1;
    limb(c, at(ank[0] - 0.02, ank[1] - 0.032, z), at(ank[0] + Math.cos(pitch) * 0.15, ank[1] + Math.sin(pitch) * 0.15 - 0.032, z), 0.05, dark);
    limb(c, at(...knee, z), at(...ank, z), 0.06, dark); limb(c, at(...hip, z), at(...knee, z), 0.082, dark); return knee;
  };
  const arm = (i) => {
    const z = i ? -0.215 : 0.215, a = q[8 + i], b = a + q[10 + i], top = [sh[0], sh[1] - 0.045], el = [top[0] + Math.sin(a) * ARM, top[1] - Math.cos(a) * ARM], hand = [el[0] + Math.sin(b) * FOREARM, el[1] - Math.cos(b) * FOREARM], dark = i ? 0.62 : 1;
    limb(c, at(...el, z * 1.16), at(...hand, z * 1.09), 0.045, dark); limb(c, at(...top, z), at(...el, z * 1.16), 0.052, dark);
  };
  arm(1); leg(1);
  limb(c, at(hip[0], hip[1], -0.05), at(hip[0], hip[1], 0.05), 0.11, 0.9);
  const t = (u) => at(hip[0] + (sh[0] - hip[0]) * u, hip[1] + (sh[1] - hip[1]) * u); limb(c, t(0.24), t(0.88), 0.155);
  const head = at(sh[0] + Math.sin(q[1]) * 0.2 + 0.015, sh[1] + 0.215); limb(c, head, head, 0.125);
  const knee = leg(0);
  // the phone in the front pocket
  const p = at(hip[0] + (knee[0] - hip[0]) * 0.36, hip[1] + (knee[1] - hip[1]) * 0.36, 0.19), k = at(...knee, 0.19), o = at(...hip, 0.19), g = c.createRadialGradient(...p, 4, ...p, 74);
  g.addColorStop(0, color + "cc"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.beginPath(); c.arc(...p, 74, 0, TAU); c.fill();
  c.save(); c.translate(...p); c.rotate(Math.atan2(k[1] - o[1], k[0] - o[0]) - Math.PI / 2); c.fillStyle = "#0b0d14"; c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-11, -21, 22, 42, 5); c.fill(); c.stroke(); c.restore();
  arm(0); return p;
}
function stairs(c, id, p) {
  const m = MOVES[id], slope = m.rise / m.stride, list = [];
  for (let i = 0; i < 13; i++) { const x = m.reach + 0.05 - m.stride * p + (i - 6) * TREAD; if (Math.abs(x) < 3.2 * TREAD) list.push([x, LIFT + slope * x, clamp((3.2 * TREAD - Math.abs(x)) / TREAD)]); }
  for (const [x, top, a] of list) {
    const l = x - TREAD / 2, r = x + TREAD / 2, z = 0.42, quad = (col, ...pts) => { c.fillStyle = col; c.beginPath(); pts.forEach((q, j) => (j ? c.lineTo(...at(...q)) : c.moveTo(...at(...q)))); c.closePath(); c.fill(); };
    c.globalAlpha = a; quad("#5d6885", [l, top, -z], [r, top, -z], [r, top, z], [l, top, z]); quad("#333d5a", [l, top, z], [r, top, z], [r, 0, z], [l, 0, z]);
    if (slope < 0) quad("#222b45", [r, top, z], [r, top, -z], [r, top + slope * TREAD, -z], [r, top + slope * TREAD, z]);
  }
  c.globalAlpha = 1;
}

export function khatwa() {
  let chosen = null;
  const draw = (c, w, h, t) => {
    const whole = (1152 - WIN) / RATE, turn = Math.floor(t / ONE), i = chosen ?? turn % 6, s = chosen == null ? t % ONE : t % whole, R = RECORDINGS[i], [name, color] = LOOK[R.id];
    const k = Math.max(w / W, h / HT), wide = w > 520, fs = Math.max(17, 12 / k), pos = WIN + s * RATE, n = Math.min(R.says.length - 1, Math.floor((pos - WIN) / STEP)), moves = MOVES[R.id], phase = wrap((s * R.rate) / 2);
    c.save(); c.translate((w - W * k) / 2, (h - HT * k) / 2); c.scale(k, k); c.lineJoin = "round";
    c.fillStyle = "#0c1326"; c.fillRect(0, 0, W, HT);
    const g = c.createRadialGradient(OX, 330, 20, OX, 330, 430); g.addColorStop(0, color + "66"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(0, 0, W, HT);

    // the ground, moving backwards at walking speed
    c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(OX, OY + 6, 118, 17, 0, 0, TAU); c.fill();
    if (moves && !moves.rise) { c.strokeStyle = color; c.lineWidth = 4; c.lineCap = "round"; for (let j = 0; j < 7; j++) { const x = 1.1 - wrap(j / 7 + (s * R.rate * moves.stride) / 2 / 2.2) * 2.2, a = at(x, 0, 0.5); c.globalAlpha = 0.75 * clamp((1.1 - Math.abs(x)) * 3); c.beginPath(); c.moveTo(...a); c.lineTo(a[0] + 26, a[1]); c.stroke(); } c.globalAlpha = 1; }
    if (moves?.rise) stairs(c, R.id, phase);
    if (R.id === "sit") { const [x, y] = at(-0.05, 0.42), hgt = 0.42 * S; c.fillStyle = "#5d6885"; c.beginPath(); c.roundRect(x - 58, y, 116, 22, 6); c.fill(); c.fillStyle = "#333d5a"; c.fillRect(x - 50, y + 20, 100, hgt - 10); }
    const before = LOOK[RECORDINGS[(i + 5) % 6].id] && RECORDINGS[(i + 5) % 6], u = chosen == null && turn > 0 ? ease(s / 0.5) : 1;
    const phone = person(c, u < 1 ? mix(pose(before.id, wrap((ONE * before.rate) / 2)), pose(R.id, phase), u) : pose(R.id, phase), color);

    // the last seconds of the recording, and the five seconds that the newest answer comes from
    const G = { x: wide ? 424 : 440, y: 18, w: wide ? 618 : 602, h: wide ? 338 : 280 }, x0 = G.x + 20, x1 = G.x + G.w - 20, X = (j) => x1 - ((pos - j) / SHOWN) * (x1 - x0), mid = G.y + (wide ? 214 : 190), Y = (v) => mid - (clamp(v, -230, 330) / 330) * (wide ? 146 : 104);
    c.strokeStyle = color; c.lineWidth = 3; c.setLineDash([3, 11]); c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(...phone); c.bezierCurveTo(phone[0] + 120, phone[1], G.x - 90, mid, G.x, mid); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(10,15,30,.93)"; c.beginPath(); c.roundRect(G.x, G.y, G.w, G.h, 14); c.fill();
    say(c, wide ? "What the phone feels, up and down" : "What the phone feels", x0, G.y + (wide ? 28 : 34), fs * (wide ? 1.08 : 1), C.ink, "left", 700);
    const a = Math.max(x0, X(n * STEP)), b = X(n * STEP + WIN), top = G.y + (wide ? 52 : 66), low = G.y + G.h - (wide ? 40 : 14);
    c.fillStyle = color + "2e"; c.beginPath(); c.roundRect(a, top, b - a, low - top, 8); c.fill();
    c.strokeStyle = C.faint; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, mid); c.lineTo(x1, mid); c.stroke();
    c.beginPath(); let first = true; for (let j = Math.max(0, Math.ceil(pos - SHOWN)); j <= pos && j < R.signal.length; j++) { first ? c.moveTo(X(j), Y(R.signal[j])) : c.lineTo(X(j), Y(R.signal[j])); first = false; }
    c.strokeStyle = color; c.lineWidth = wide ? 3 : 5; c.stroke();
    if (wide) say(c, "5 seconds for one answer", (a + b) / 2, G.y + G.h - 20, 16, "#c3cce2", "center", 500);

    // the answers of the model so far
    const q = +R.says[n], [says, tint] = LOOK[RECORDINGS[q].id], y = G.y + G.h + (wide ? 42 : 46), wrong = [...R.says.slice(0, n + 1)].filter((v) => +v !== i).length;
    say(c, "The model says", x0, y, fs, "#c3cce2", "left", 500);
    say(c, says, x0 - 2, y + (wide ? 58 : 66), wide ? 74 : 82, tint, "left", 750);
    const tw = (x1 - x0 + 6) / 15, ty = y + (wide ? 118 : 124), th = wide ? 48 : 54;
    for (let j = 0; j < 15; j++) {
      const x = x0 + j * tw; c.beginPath(); c.roundRect(x, ty, tw - 6, th, 6);
      if (j > n) { c.strokeStyle = C.faint; c.lineWidth = 2; c.stroke(); continue; }
      const v = +R.says[j]; c.fillStyle = LOOK[RECORDINGS[v].id][1]; c.fill();
      if (v !== i) { c.strokeStyle = "#0a0f1e"; c.lineWidth = 5; c.lineCap = "round"; const m = x + (tw - 6) / 2, r = 9; c.beginPath(); c.moveTo(m - r, ty + th / 2 - r); c.lineTo(m + r, ty + th / 2 + r); c.moveTo(m + r, ty + th / 2 - r); c.lineTo(m - r, ty + th / 2 + r); c.stroke(); }
    }
    say(c, `${n + 1 - wrong} of ${n + 1} right`, x0, ty + th + (wide ? 32 : 38), fs, C.ink);
    if (wide) say(c, "✕ is a wrong answer", x1, ty + th + 32, fs, "#c3cce2", "right", 500);

    // what the person was really doing
    c.font = `650 ${fs}px Archivo,sans-serif`; const label = name, lw = c.measureText(label).width + fs * 1.3; c.fillStyle = color; c.beginPath(); c.roundRect(20, 20, lw, fs * 1.8, fs * 0.9); c.fill(); say(c, label, 20 + lw / 2, 20 + fs * 0.93, fs, "#0a0f1e", "center", 650);
    c.restore();
  };
  return { draw, still: 6.2, choose: (id) => { const i = RECORDINGS.findIndex((r) => r.id === id); chosen = i; } };
}
