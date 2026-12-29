// Two scenes that use the projects themselves: the Ghost Shift game playing on its own, and the motor on our bench.
import { C, clamp, ease } from "./stage.js";
import { RUNS } from "./motor-data.js";
import { GhostHuntGame, FLOORS, POLICIES, NO_INPUT, activeAt, short } from "./ghost-shift/engine.js";
import { Hotel, drawBuilding, COLORS, GHOSTS, VIEW } from "./ghost-shift/draw.js";

const TAU = Math.PI * 2;
export const say = (c, s, x, y, size, col, align = "left", weight = 600) => { c.font = `${weight} ${size}px Archivo,sans-serif`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = col; c.fillText(s, x, y); };

/* ---------- Ghost Shift ---------- */
const FLOOR = 1, SPEED = 1.5;
/** The hunter plays by itself: corridor, door, room, beam. */
function bot(game) {
  const t = game.target(); if (t < 0) return NO_INPUT;
  const room = t % 6, top = room < 3, x = 70 + (room % 3) * 410, door = x + (room % 2 ? 125 : 195), { player } = game;
  const inside = Math.abs(player.x - (x + 160)) < 150 && (top ? player.y < 335 : player.y > 490);
  const spot = { x: door, y: top ? 325 : 500 };
  let to = spot;
  if (!inside && Math.abs(player.x - door) > 12) { to = { x: door, y: 414 }; if (Math.abs(player.y - 414) > 34) to = { x: player.x, y: 414 }; }
  const dx = to.x - player.x, dy = to.y - player.y, ghost = game.ghostPosition(t), near = inside && Math.hypot(ghost.x - player.x, ghost.y - player.y) < 215;
  return { ...NO_INPUT, left: dx < -5, right: dx > 5, up: dy < -5, down: dy > 5, channel: near, autoAim: near, aim: near ? ghost : { x: player.x + dx, y: player.y + dy } };
}
export function ghostShift() {
  const hotel = Object.create(Hotel.prototype), building = document.createElement("canvas");
  let policy = 0, game, last = 0, over = 0, walking = false, key = "";
  const start = (p) => { policy = p; over = 0; game = new GhostHuntGame(FLOORS[FLOOR].processes, p, FLOOR); game.hurt = () => {}; };
  const step = (dt) => { const i = bot(game); walking = i.left || i.right || i.up || i.down; game.battery = 100; game.update(i, dt); if (game.state !== "playing" && (over += dt) > 4) start((policy + 1) % 4); };
  start(0);
  const draw = (c, w, h, t) => {
    if (t < last) { start(policy); last = 0; }
    for (let d = Math.min(12, t - last) * SPEED; d > 0; d -= 0.033) step(Math.min(d, 0.033)); last = t;
    const mapH = (w * VIEW.h) / VIEW.w, k = w / VIEW.w, dpr = c.canvas.width / w;
    if (key !== `${w}|${dpr}`) { key = `${w}|${dpr}`; building.width = Math.round(w * dpr); building.height = Math.round(mapH * dpr); const b = building.getContext("2d"); b.setTransform(k * dpr, 0, 0, k * dpr, -VIEW.x * k * dpr, -VIEW.y * k * dpr); drawBuilding(b, game); }
    c.fillStyle = COLORS.background; c.fillRect(0, 0, w, h); c.drawImage(building, 0, 0, w, mapH);
    c.save(); c.beginPath(); c.rect(0, 0, w, mapH); c.clip(); c.scale(k, k); c.translate(-VIEW.x, -VIEW.y);
    hotel.g = c; hotel.text = Math.max(13, 11 / k); hotel.drawScene(game, game.elapsed, walking, null); c.restore();

    // the CPU time line of the game's own screen
    const s = game.schedule, rest = h - mapH, size = clamp(rest * 0.19, 11.5, 17), y = mapH + rest * 0.46, bh = rest * 0.36, X = (u) => 12 + ((w - 24) * u) / s.finish, on = activeAt(s, game.clock);
    say(c, POLICIES[policy].name, 12, mapH + rest * 0.23, size * 1.1, COLORS.gold, "left", 700);
    say(c, on < 0 ? `Shift over. Average wait ${short(s.averageWaiting)} time units` : `Running G${game.processes[on].id}`, w - 12, mapH + rest * 0.23, size, COLORS.ink, "right");
    for (const seg of s.timeline) {
      const x = X(seg.start), bw = X(seg.end) - x - 2, d = clamp((game.clock - seg.start) / (seg.end - seg.start));
      c.fillStyle = COLORS.panel; c.fillRect(x, y, bw, bh); if (seg.process < 0) continue; c.fillStyle = GHOSTS[seg.process % 6]; c.fillRect(x, y, bw * d, bh); c.strokeStyle = COLORS.border; c.lineWidth = 1; c.strokeRect(x, y, bw, bh);
      if (bw > size * 1.7) say(c, "G" + game.processes[seg.process].id, x + bw / 2, y + bh / 2 + 1, size, d > 0.55 ? COLORS.background : COLORS.quiet, "center");
    }
    c.fillStyle = COLORS.gold; c.fillRect(X(game.clock) - 1, y - 4, 2.5, bh + 8);
  };
  return { draw, still: 5, choose: (p) => { start(p); last = 0; }, get policy() { return policy; } };
}

/* ---------- the motor bench ---------- */
const W = 1060, HT = 660, SLOW = 4, ON = 110, ALL = 160, GAP = 1.4;
const photo = new Image(); photo.src = "img/motor.jpg";
// Paths traced over the wires in the photo.
const WIRE = {
  supply: [[918, 160], [962, 205], [1018, 250], [1036, 305], [1008, 362], [930, 398], [850, 404], [770, 385], [700, 355], [622, 316], [586, 296]],
  toBoard: [[580, 291], [556, 258], [520, 243], [490, 262], [474, 300], [473, 395]],
  drive: [[474, 440], [505, 385], [552, 367], [610, 368], [655, 378]],
  motor: [[355, 345], [320, 337], [280, 352], [245, 398], [205, 460], [160, 505]],
  encoder: [[152, 500], [190, 440], [240, 375], [290, 325], [350, 303], [410, 303]],
};
export const smooth = (p) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d; for (let u = 0; u < 1; u += 0.1) o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u * u * u))); } o.push(p.at(-1)); return o; };
const PATH = Object.fromEntries(Object.entries(WIRE).map(([k, p]) => [k, smooth(p)]));
const ANGLE = Object.fromEntries(Object.entries(RUNS).map(([k, r]) => { let a = 0; return [k, r.rpm.map((v) => (a += (v / 60) * TAU * 0.01))]; }));

export function motorBench() {
  const flow = { supply: 0, encoder: 0, drive: 0 }; let last = 0;
  const draw = (c, w, h, t) => {
    const one = (ALL / 100) * SLOW + GAP, T = t % (one * 2), final = T >= one, name = final ? "final" : "plain", run = RUNS[name], i = clamp(Math.floor(((T % one) / SLOW) * 100), 0, ALL - 1);
    const rpm = run.rpm[i], pwm = run.pwm[i], dt = clamp(t - last, 0, 0.1); last = t;
    flow.supply += dt * Math.max(0, pwm) * 0.9; flow.drive += dt * pwm * 0.9; flow.encoder += dt * rpm * 2.2;
    const k = Math.max(w / W, h / HT), fs = Math.max(17, 12 / k); c.save(); c.translate((w - W * k) / 2, (h - HT * k) / 2); c.scale(k, k);
    c.fillStyle = C.ground; c.fillRect(0, 0, W, HT); if (photo.complete && photo.naturalWidth) c.drawImage(photo, 0, 0, W, HT);
    c.fillStyle = "rgba(8,12,26,.36)"; c.fillRect(0, 0, W, HT); c.lineCap = c.lineJoin = "round";

    // current and encoder pulses, moving in the real wires
    const pulses = (p, off, col, amount) => { if (amount < 0.03) return; c.setLineDash([10, 26]); c.lineDashOffset = -off; for (const [lw, a] of [[15, 0.22], [5, 1]]) { c.globalAlpha = a * clamp(amount); c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); p.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; c.setLineDash([]); };
    const load = Math.abs(pwm) / 150;
    pulses(PATH.supply, flow.supply, C.yellow, load); pulses(PATH.toBoard, flow.supply, C.yellow, load); pulses(PATH.drive, -flow.drive, C.yellow, load); pulses(PATH.motor, flow.drive, C.yellow, load); pulses(PATH.encoder, flow.encoder, C.cyan, rpm / 40);

    const tag = (s, x, y) => { c.font = `600 ${fs}px Archivo,sans-serif`; const tw = c.measureText(s).width + fs * 1.1; c.fillStyle = "rgba(10,16,32,.86)"; c.beginPath(); c.roundRect(x - tw / 2, y - fs * 0.85, tw, fs * 1.7, fs * 0.85); c.fill(); say(c, s, x, y + 1, fs, C.ink, "center"); };
    if (w > 520) { tag("Arduino", 392, 226); tag("Motor driver", 700, 455); tag("12 V supply", 800, 285); } tag("Motor", w > 520 ? 88 : 105, w > 520 ? 478 : 470);

    // a close look at the shaft
    const cx = 372, cy = 566, R = 82; c.strokeStyle = "rgba(237,242,255,.75)"; c.lineWidth = 2; c.beginPath(); c.moveTo(212, 612); c.lineTo(cx - 74, cy - 34); c.moveTo(208, 634); c.lineTo(cx - 62, cy + 54); c.stroke();
    const metal = c.createRadialGradient(cx - 28, cy - 34, 8, cx, cy, R); metal.addColorStop(0, "#e6e4df"); metal.addColorStop(0.55, "#a9a69f"); metal.addColorStop(1, "#55534f"); c.fillStyle = metal; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke();
    for (let q = 0; q < 6; q++) { const a = (q * TAU) / 6 + 0.3, x = cx + Math.cos(a) * 60, y = cy + Math.sin(a) * 60; c.fillStyle = "#3b3a37"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + 1, 7, 0.3, 2.8); c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.arc(cx + 5, cy + 7, 36, 0, TAU); c.fill(); c.fillStyle = "#c9b98c"; c.beginPath(); c.arc(cx, cy, 35, 0, TAU); c.fill(); c.strokeStyle = "#7d7048"; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(ANGLE[name][i] + (final ? ANGLE.plain.at(-1) : 0)); const st = c.createLinearGradient(-24, -24, 24, 24); st.addColorStop(0, "#ffffff"); st.addColorStop(0.5, "#b8bcc4"); st.addColorStop(1, "#767b86"); c.fillStyle = st; c.beginPath(); c.arc(0, 0, 25, 0.62, TAU - 0.62); c.closePath(); c.fill(); c.strokeStyle = "#4a4e58"; c.lineWidth = 1.5; c.stroke(); c.restore();
    say(c, `${Math.max(0, Math.round(rpm))} rpm`, cx + R + 18, cy - fs * 0.75, fs * 1.5, C.ink, "left", 700); say(c, pwm < -4 ? "Braking" : `PWM ${Math.max(0, pwm)} of 255`, cx + R + 18, cy + fs * 0.95, fs, pwm < -4 ? C.pink : C.yellow);

    // the recording
    const G = { x: 18, y: 18, w: w > 520 ? 520 : 600, h: 196 }, X = (n) => G.x + 16 + ((G.w - 32) * n) / ALL, Y = (v) => G.y + G.h - 16 - (v / 100) * (G.h - 56);
    c.fillStyle = "rgba(10,16,32,.9)"; c.beginPath(); c.roundRect(G.x, G.y, G.w, G.h, 12); c.fill();
    c.setLineDash([6, 7]); c.strokeStyle = C.dim; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(0), Y(79.3)); c.lineTo(X(ON), Y(79.3)); c.lineTo(X(ON), Y(0)); c.lineTo(X(ALL), Y(0)); c.stroke(); c.setLineDash([]);
    const curve = (r, n, col, lw) => { if (n < 1) return; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let j = 0; j <= n; j++) j ? c.lineTo(X(j), Y(r.rpm[j])) : c.moveTo(X(j), Y(r.rpm[j])); c.stroke(); };
    curve(RUNS.plain, final ? ALL - 1 : i, "#b9c2da", final ? 2 : 3.5); if (final) { c.globalAlpha = 0.2; curve(RUNS.final, i, C.cyan, 13); c.globalAlpha = 1; curve(RUNS.final, i, C.cyan, 4); }
    c.fillStyle = C.ink; c.beginPath(); c.arc(X(i), Y(rpm), 6, 0, TAU); c.fill();
    say(c, `${final ? "Final controller: 3.5%" : "Plain PI: 10.3%"} ${w > 520 ? "average " : ""}overshoot`, G.x + 16, G.y + 22, fs * 1.08, final ? C.cyan : "#d5dcef", "left", 700);
    c.restore();
  };
  photo.addEventListener("load", () => api.view?.paint()); const api = { draw, still: 11.2 }; return api;
}
