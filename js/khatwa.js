// Khatwa. Daily activities: a real recording from a phone in a pocket and the answers our model gave for it. Exercises: the result of every test window. The person is a drawing; the movement follows person.js of the project.
import { C, clamp, ease } from "./stage.js";
import { say } from "./real.js";
import { RECORDINGS, EXERCISES } from "./khatwa-data.js";

const TAU = Math.PI * 2, W = 1060, HT = 660, RATE = 50, WIN = 256, STEP = 64, ONE = 9, SHOWN = 330;
const LOOK = { wlk: ["Walking", "#ffc21a"], jog: ["Jogging", "#ff7a5c"], ups: ["Going up", "#2cb8f5"], dws: ["Going down", "#a886ff"], sit: ["Sitting", "#2fcf8b"], std: ["Standing", "#ff9cc2"],
  sqt: ["Squats", "#c6e600"], psh: ["Push-ups", "#ff8a1f"], plk: ["Plank", "#25d3cf"], jmp: ["Jumping", "#ff7bea"], jck: ["Jumping jacks", "#ff5470"], oth: ["another activity", "#e4e9f7"] };
const LIST = [...RECORDINGS, ...EXERCISES], AUTO = ["wlk", "sqt", "jog", "psh", "ups", "jck", "sit", "dws", "plk", "jmp", "std"].map((id) => LIST.findIndex((r) => r.id === id));
export const ACTIVITIES = LIST.map((r) => [r.id, LOOK[r.id][0]]);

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
/** The body in one straight line, with the toes and the hands or elbows on the ground. */
function onFloor(high, arm, elbow) { const r = Math.asin((high - 0.13) / 1.4), f = [-0.86565 * Math.cos(r), 0.045, -1.15]; return [0.13 + 0.86565 * Math.sin(r) - ANKLE, Math.PI / 2 - r, ...f, ...f, arm, arm, elbow, elbow, 0, 0, SIDE]; }
function exercise(id, p) {
  const n = (1 - Math.cos(TAU * p)) / 2;
  if (id === "plk") return onFloor(0.37, 0, Math.PI / 2);
  if (id === "psh") { const e = 0.6 - 0.3 * n, a = Math.acos(Math.min(1, (e - 0.045) / 0.56)); return onFloor(e, -a, 2 * a); }
  if (id === "sqt") return [0.862 - 0.42 * n, 0.62 * n, 0.03 + 0.14 * n, 0, 0, -0.01 + 0.14 * n, 0, 0, 1.45 * n, 1.45 * n, 0.14, 0.14, 0, 0, SIDE];
  if (id === "jck") { const o = ease(n), y = 0.1 * Math.abs(Math.sin(TAU * p)); return [0.862 + y - 0.04 * o, 0, 0, y, -2 * y, 0, y, -2 * y, 0.05, 0.05, 0.12, 0.12, 0, o, 1.12]; }
  const r = clamp((p - 0.35) / 0.45), y = 1.2 * r * (1 - r), d = y > 0 ? 0 : 0.16 * Math.sin(Math.PI * wrap((p + 0.2) / 0.55)), f = y > 0 ? -0.7 * Math.sin(Math.PI * r) : 0;
  return [0.862 + y - d, 0.9 * d, 0, y, f, -0.03, y, f, 0.1 + 5 * y, 0.1 + 5 * y, 0.4, 0.4, 0, 0, SIDE];
}
/** Hip height, lean, both feet (x, y, pitch), both arms, both elbows, height above the ground, how far arms and legs are open to the sides, and the turn towards us, as one list so that two poses can be mixed. */
const SIDE = 0.42;
function pose(id, p) {
  if (LOOK[id] && !MOVES[id] && id !== "sit" && id !== "std") return exercise(id, p);
  if (id === "sit") return [0.42, -0.06, 0.42, 0, 0, 0.36, 0, 0, 0.62, 0.62, 1, 1, 0, 0, SIDE];
  if (id === "std") return [0.862, 0, 0.03, 0, 0, -0.03, 0, 0, 0.04, 0.04, 0.14, 0.14, 0, 0, SIDE];
  const m = MOVES[id], s = Math.cos(TAU * (p - 0.05));
  return [m.hip - m.bounce * Math.cos(2 * TAU * (p - (id === "jog" ? m.stance / 2 : 0))), m.lean, ...foot(m, p), ...foot(m, wrap(p + 0.5)), -m.swing * s, m.swing * s, m.elbow + 0.25 * s, m.elbow - 0.25 * s, m.rise ? LIFT : 0, 0, SIDE];
}
const S = 212, OX = 212, OY = 604;
let cosT, sinT; const face = (turn) => { cosT = Math.cos(turn); sinT = Math.sin(turn); }; face(SIDE);
const at = (x, y, z = 0) => [OX + S * (x * cosT - z * sinT), OY - S * y + S * 0.16 * (z * cosT + x * sinT)];
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const N = 11, SHADE = Array.from({ length: N }, (_, i) => mix([84, 92, 122], [250, 251, 255], Math.sin((i / (N - 1)) * Math.PI / 2)));

/** A rounded limb, lit from the upper left. */
function limb(c, a, b, r, dark = 1) {
  c.lineCap = "round";
  SHADE.forEach((q, i) => { const o = (-r * S * 0.42 * i) / N; c.strokeStyle = `rgb(${q.map((v) => Math.round(v * dark))})`; c.lineWidth = 2 * r * S * (1 - i / N); c.beginPath(); c.moveTo(a[0] + o, a[1] + o); c.lineTo(b[0] + o + 0.01, b[1] + o); c.stroke(); });
}
function person(c, q, color) {
  face(q[14]); const up = q[12], open = q[13], far = 0.62 + 0.3 * open, hip = [0, q[0] + ANKLE + up], sh = [Math.sin(q[1]) * 0.53, hip[1] + Math.cos(q[1]) * 0.53];
  const leg = (i) => {
    const z = i ? -0.095 : 0.095, zf = z + Math.sign(z) * 0.3 * open, zk = (z + zf) / 2, [fx, fy, pitch] = q.slice(2 + i * 3, 5 + i * 3); let dx = fx - hip[0], dy = fy + ANKLE + up - hip[1], d = Math.hypot(dx, dy); const most = (THIGH + SHIN) * 0.998;
    if (d > most) { dx *= most / d; dy *= most / d; d = most; }
    const along = (THIGH ** 2 - SHIN ** 2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, THIGH ** 2 - along ** 2)), ank = [hip[0] + dx, hip[1] + dy], knee = [hip[0] + (dx * along - dy * out) / d, hip[1] + (dy * along + dx * out) / d], dark = i ? far : 1;
    limb(c, at(ank[0] - 0.02, ank[1] - 0.032, zf), at(ank[0] + Math.cos(pitch) * 0.15, ank[1] + Math.sin(pitch) * 0.15 - 0.032, zf), 0.05, dark);
    limb(c, at(...knee, zk), at(...ank, zf), 0.06, dark); limb(c, at(...hip, z), at(...knee, zk), 0.082, dark); return knee;
  };
  const arm = (i) => {
    const z = i ? -0.215 : 0.215, a = q[8 + i], b = a + q[10 + i], top = [sh[0], sh[1] - 0.045], el = [top[0] + Math.sin(a) * ARM, top[1] - Math.cos(a) * ARM], hand = [el[0] + Math.sin(b) * FOREARM, el[1] - Math.cos(b) * FOREARM], dark = i ? far : 1;
    if (open > 0.001) { const e = 2.7 * open, side = Math.sign(z), z1 = z + side * Math.sin(e) * ARM, y1 = top[1] - Math.cos(e) * ARM; limb(c, at(top[0], y1, z1), at(top[0], y1 - Math.cos(e) * FOREARM, z1 + side * Math.sin(e) * FOREARM), 0.045, dark); limb(c, at(...top, z), at(top[0], y1, z1), 0.052, dark); return; }
    limb(c, at(...el, z * 1.16), at(...hand, z * 1.09), 0.045, dark); limb(c, at(...top, z), at(...el, z * 1.16), 0.052, dark);
  };
  arm(1); leg(1);
  limb(c, at(hip[0], hip[1], -0.05), at(hip[0], hip[1], 0.05), 0.11, 0.9);
  const t = (u) => at(hip[0] + (sh[0] - hip[0]) * u, hip[1] + (sh[1] - hip[1]) * u); limb(c, t(0.24), t(0.88), 0.155);
  const head = at(sh[0] + Math.sin(q[1]) * 0.2 + 0.015, sh[1] + 0.215 * Math.cos(q[1])); limb(c, head, head, 0.125);
  const knee = leg(0);
  // the phone in the front pocket
  const p = at(hip[0] + (knee[0] - hip[0]) * 0.36, hip[1] + (knee[1] - hip[1]) * 0.36, 0.19), k = at(...knee, 0.19), o = at(...hip, 0.19), g = c.createRadialGradient(...p, 4, ...p, 74);
  g.addColorStop(0, color + "cc"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.beginPath(); c.arc(...p, 74, 0, TAU); c.fill();
  c.save(); c.translate(...p); c.rotate(Math.atan2(k[1] - o[1], k[0] - o[0]) - Math.PI / 2); c.fillStyle = "#0b0d14"; c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath(); c.roundRect(-11, -21, 22, 42, 5); c.fill(); c.stroke(); c.restore();
  arm(0); face(SIDE); return p;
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
    const whole = (1152 - WIN) / RATE, turn = Math.floor(t / ONE), i = chosen ?? AUTO[turn % AUTO.length], s = chosen == null ? t % ONE : t % whole, R = LIST[i], daily = i < RECORDINGS.length, [name, color] = LOOK[R.id];
    const k = Math.max(w / W, h / HT), wide = w > 520, fs = Math.max(17, 12 / k), pos = WIN + s * RATE, n = daily ? Math.min(R.says.length - 1, Math.floor((pos - WIN) / STEP)) : 0, moves = MOVES[R.id], phase = wrap((s * R.rate) / 2);
    c.save(); c.translate((w - W * k) / 2, (h - HT * k) / 2); c.scale(k, k); c.lineJoin = "round";
    c.fillStyle = "#0c1326"; c.fillRect(0, 0, W, HT);
    const g = c.createRadialGradient(OX, 330, 20, OX, 330, 430); g.addColorStop(0, color + "66"); g.addColorStop(1, color + "00"); c.fillStyle = g; c.fillRect(0, 0, W, HT);

    // the ground, moving backwards at walking speed
    c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(OX, OY + 6, R.id === "psh" || R.id === "plk" ? 178 : 118, 17, 0, 0, TAU); c.fill();
    if (moves && !moves.rise) { c.strokeStyle = color; c.lineWidth = 4; c.lineCap = "round"; for (let j = 0; j < 7; j++) { const x = 1.1 - wrap(j / 7 + (s * R.rate * moves.stride) / 2 / 2.2) * 2.2, a = at(x, 0, 0.5); c.globalAlpha = 0.75 * clamp((1.1 - Math.abs(x)) * 3); c.beginPath(); c.moveTo(...a); c.lineTo(a[0] + 26, a[1]); c.stroke(); } c.globalAlpha = 1; }
    if (moves?.rise) stairs(c, R.id, phase);
    if (R.id === "sit") { const [x, y] = at(-0.05, 0.42), hgt = 0.42 * S; c.fillStyle = "#5d6885"; c.beginPath(); c.roundRect(x - 58, y, 116, 22, 6); c.fill(); c.fillStyle = "#333d5a"; c.fillRect(x - 50, y + 20, 100, hgt - 10); }
    const before = LIST[AUTO[(turn + AUTO.length - 1) % AUTO.length]], u = chosen == null && turn > 0 ? ease(s / 0.5) : 1;
    const phone = person(c, u < 1 ? mix(pose(before.id, wrap((ONE * before.rate) / 2)), pose(R.id, phase), u) : pose(R.id, phase), color);

    // the last seconds of the recording, and the five seconds that the newest answer comes from
    const G = { x: wide ? 424 : 440, y: 18, w: wide ? 618 : 602, h: wide ? 338 : 280 }, x0 = G.x + 20, x1 = G.x + G.w - 20, X = (j) => x1 - ((pos - j) / SHOWN) * (x1 - x0), mid = G.y + (wide ? 214 : 190), Y = (v) => mid - (clamp(v, -230, 330) / 330) * (wide ? 146 : 104);
    c.strokeStyle = color; c.lineWidth = 3; c.setLineDash([3, 11]); c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(...phone); c.bezierCurveTo(phone[0] + 120, phone[1], G.x - 90, mid, G.x, mid); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(10,15,30,.93)"; c.beginPath(); c.roundRect(G.x, G.y, G.w, G.h, 14); c.fill();
    if (daily) recording(); else results();
    function recording() {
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
    }

    // an exercise: one tile for each test window, in the colour of the answer, and the coach that counts
    function results() {
      say(c, wide ? "Every test window of this exercise" : "Every test window", x0, G.y + (wide ? 28 : 34), fs * (wide ? 1.08 : 1), C.ink, "left", 700);
      const tiles = [...Array(R.right).fill(R.id), ...Object.entries(R.wrong).flatMap(([id, m]) => Array(m).fill(id))], cols = tiles.length > 160 ? 22 : 16, top = G.y + (wide ? 54 : 66), cw = (x1 - x0 + 4) / cols, ch = (G.y + G.h - 16 - top) / Math.ceil(tiles.length / cols), seen = Math.ceil(clamp(s / 2.5) * tiles.length);
      tiles.slice(0, seen).forEach((id, j) => { const x = x0 + (j % cols) * cw, y = top + Math.floor(j / cols) * ch; c.fillStyle = LOOK[id][1]; c.beginPath(); c.roundRect(x, y, cw - 4, ch - 4, 4); c.fill(); if (id !== R.id) { c.strokeStyle = "#0a0f1e"; c.lineWidth = 3.5; c.lineCap = "round"; const mx = x + cw / 2 - 2, my = y + ch / 2 - 2; c.beginPath(); c.moveTo(mx - 5, my - 5); c.lineTo(mx + 5, my + 5); c.moveTo(mx + 5, my - 5); c.lineTo(mx - 5, my + 5); c.stroke(); } });
      const y = G.y + G.h + (wide ? 42 : 46), missed = Object.entries(R.wrong).map(([id, m]) => `${m} as ${LOOK[id][0].toLowerCase()}`);
      say(c, "The model was right in", x0, y, fs, "#c3cce2", "left", 500);
      say(c, `${R.right} of ${tiles.length}`, x0 - 2, y + (wide ? 58 : 66), wide ? 74 : 82, color, "left", 750);
      say(c, wide ? "Wrong answers, marked ✕:" : "Wrong ✕", x0, y + (wide ? 128 : 134), fs, "#c3cce2", "left", 500);
      if (wide) say(c, missed.join(", "), x0, y + 158, fs, C.ink); else missed.forEach((m, j) => say(c, m, x0, y + 176 + j * 40, fs, C.ink));
      const hold = R.id === "plk", count = hold ? Math.floor(s) : Math.floor((s * R.rate) / 2 + (R.id === "jmp" ? 0.2 : 0));
      say(c, hold ? `${count} s` : count, 24, wide ? 104 : 134, 86, color, "left", 750);
    }

    // what the person was really doing
    c.font = `650 ${fs}px Archivo,sans-serif`; const label = name, lw = c.measureText(label).width + fs * 1.3; c.fillStyle = color; c.beginPath(); c.roundRect(20, 20, lw, fs * 1.8, fs * 0.9); c.fill(); say(c, label, 20 + lw / 2, 20 + fs * 0.93, fs, "#0a0f1e", "center", 650);
    c.restore();
  };
  return { draw, still: 6.2, choose: (id) => { const i = LIST.findIndex((r) => r.id === id); chosen = i; } };
}
