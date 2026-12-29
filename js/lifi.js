// The light link between our two boards. The boards are photos; the light, the lamp and the sound follow the circuit model in lifi-data.js.
import { C, clamp } from "./stage.js";
import { say, smooth } from "./real.js";
import { LINK } from "./lifi-data.js";

const TAU = Math.PI * 2, W = 1060, HT = 660, S = 2.95, SWEEP = 5, ONE = 7.5; // 10 ms take 5 seconds
// Each board: the size and corner of its cut-out in the photo, the photo's pixels per millimetre, and its place here. Both have the same scale, S units per millimetre.
const TX = { pic: "tx", w: 792, h: 566, ox: 22, oy: 15, mm: 6.09, x: 12, y: 374 }, RX = { pic: "rx", w: 1324, h: 849, ox: 36, oy: 38, mm: 8.2, x: 572, y: 222 };
const at = (b, [x, y]) => [b.x + ((x - b.ox) * S) / b.mm, b.y + ((y - b.oy) * S) / b.mm], way = (b, p) => smooth(p.map((q) => at(b, q)));
// The parts in the order of the signal, traced over the photos. Without a carrier the jumper skips the filters and the diode.
const PATH = {
  send: way(TX, [[488, 72], [478, 138], [548, 176], [576, 214], [545, 229], [440, 232], [412, 258], [480, 258], [552, 266], [650, 318], [766, 342]]),
  carrier: way(RX, [[238, 100], [336, 188], [450, 238], [588, 216], [690, 134], [783, 160], [874, 214], [888, 257]]),
  sound: way(RX, [[888, 257], [968, 290], [988, 412], [1088, 384], [1136, 284], [1206, 323], [1130, 470], [820, 496], [545, 530], [592, 585], [702, 683], [830, 640], [1088, 742], [1318, 650]]),
  direct: way(RX, [[238, 100], [336, 188], [411, 212], [432, 400], [505, 530], [592, 585], [702, 683], [830, 640], [1088, 742], [1318, 650]]),
};
const LED = [462, 452], D1 = at(RX, [238, 100]), J4 = [at(TX, [768, 326]), at(TX, [768, 358])], J7 = at(RX, [1326, 648]), LAMP = [612, 66], SPK = [972, 586];

export function lifiLink() {
  const pics = Object.fromEntries(["tx", "rx", "led", "lamp", "speaker"].map((n) => { const i = new Image(); i.src = `img/lifi-${n}.webp`; i.onload = () => { key = ""; api.view?.paint(); }; return [n, i]; }));
  const table = document.createElement("canvas"); let key = "", last = 0, flow = 0, chosen = null, now = "bb";
  const put = (c, n, x, y, w, h) => pics[n].complete && pics[n].naturalWidth && c.drawImage(pics[n], x, y, w, h);

  /** Everything that stands still, painted once for each size. */
  const build = (w, h, k, dpr) => {
    table.width = Math.round(w * dpr); table.height = Math.round(h * dpr); const c = table.getContext("2d");
    c.setTransform(k * dpr, 0, 0, k * dpr, ((w - W * k) / 2) * dpr, ((h - HT * k) / 2) * dpr);
    const g = c.createRadialGradient(600, 120, 40, 560, 330, 760); g.addColorStop(0, "#34373d"); g.addColorStop(0.5, "#1e2127"); g.addColorStop(1, "#101216"); c.fillStyle = g; c.fillRect(-200, -200, W + 400, HT + 400);
    c.shadowColor = "rgba(0,0,0,.65)"; c.shadowBlur = 22 * k * dpr; c.shadowOffsetY = 9 * k * dpr;
    for (const b of [TX, RX]) put(c, b.pic, b.x, b.y, (b.w * S) / b.mm, (b.h * S) / b.mm);
    c.shadowBlur = 5 * k * dpr; c.shadowOffsetY = 4 * k * dpr; c.lineCap = "round"; c.lineWidth = 5;
    const wire = (col, a, p, q, b) => { c.strokeStyle = col; c.beginPath(); c.moveTo(...a); c.bezierCurveTo(...p, ...q, ...b); c.stroke(); };
    wire("#c0392b", J4[0], [J4[0][0] + 44, J4[0][1] - 18], [LED[0] - 78, LED[1] - 34], [LED[0] + 22, LED[1] - 14]); wire("#0b0c0f", J4[1], [J4[1][0] + 56, J4[1][1] + 26], [LED[0] - 40, LED[1] + 78], [LED[0] - 22, LED[1] + 10]);
    wire("#c0392b", J7, [J7[0] + 34, J7[1] + 22], [SPK[0] + 78, SPK[1] - 70], [SPK[0] + 26, SPK[1] - 34]); wire("#0b0c0f", [J7[0], J7[1] + 11], [J7[0] + 14, J7[1] + 52], [SPK[0] + 60, SPK[1] - 60], [SPK[0] + 12, SPK[1] - 40]);
    put(c, "led", LED[0] - 41, LED[1] - 55, 82, 98); put(c, "speaker", SPK[0] - 57, SPK[1] - 67, 114, 133);
    c.save(); c.translate(LAMP[0], 0); c.rotate(Math.PI); put(c, "lamp", -31, -104, 62, 105); c.restore();
  };

  const draw = (c, w, h, t) => {
    const T = t % (2 * ONE), mode = chosen ?? (T < ONE ? "bb" : "am"), am = mode === "am", L = LINK[mode], n = L.j8.length, s = T % ONE, phase = (s % SWEEP) / SWEEP, i = Math.min(n - 1, Math.floor(phase * n)), done = Math.min(n - 1, Math.floor((s / SWEEP) * n));
    const k = Math.max(w / W, h / HT), wide = w > 520, fs = Math.max(17, 12 / k), dpr = c.canvas.width / w, tint = am ? C.cyan : C.pink;
    if (mode !== now) { now = mode; if (node) play(); }
    if (key !== `${w}|${h}|${dpr}`) { key = `${w}|${h}|${dpr}`; build(w, h, k, dpr); }
    flow += clamp(t - last, 0, 0.1) * 95; last = t;
    c.drawImage(table, 0, 0, w, h); c.save(); c.translate((w - W * k) / 2, (h - HT * k) / 2); c.scale(k, k); c.lineCap = c.lineJoin = "round";

    // the room lamp flickers 100 times a second, and the LED follows the signal without ever going dark
    const lamp = 1 + 0.35 * Math.sin(TAU * phase), high = Math.floor(phase * 20) % 2 === 0, light = (high ? (am ? 166 : 201) : 131) / 201;
    const glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.3, `rgba(${col},${a * 0.36})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    glow(LAMP[0], LAMP[1], 330, "255,226,160", 0.42 * lamp); glow(LAMP[0], LAMP[1], 64, "255,246,220", 0.6 * lamp);
    const a = Math.atan2(D1[1] - LED[1], D1[0] - LED[0]), ux = Math.cos(a), uy = Math.sin(a), g = c.createLinearGradient(...LED, ...D1); g.addColorStop(0, `rgba(255,255,255,${0.95 * light})`); g.addColorStop(1, `rgba(255,243,207,${0.3 * light})`);
    const edge = (p, along, side) => [p[0] + ux * along - uy * side, p[1] + uy * along + ux * side];
    c.fillStyle = g; c.beginPath(); c.moveTo(...edge(LED, 4, -13)); c.lineTo(...edge(D1, 8, -30)); c.lineTo(...edge(D1, 8, 30)); c.lineTo(...edge(LED, 4, 13)); c.closePath(); c.fill(); glow(...LED, 44, "255,255,255", 0.9 * light);

    // the signal on its way through the parts
    const pulses = (p, col) => { c.setLineDash([9, 22]); c.lineDashOffset = -flow; c.strokeStyle = col; for (const [lw, q] of [[14, 0.25], [4.5, 1]]) { c.globalAlpha = q; c.lineWidth = lw; c.beginPath(); p.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.globalAlpha = 1; c.setLineDash([]); };
    pulses(PATH.send, am ? C.yellow : C.cyan); if (am) { pulses(PATH.carrier, C.yellow); pulses(PATH.sound, C.cyan); } else pulses(PATH.direct, C.pink);
    c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.arc(...D1, 12, 0, TAU); c.stroke();

    // sound from the speaker: one wave for each period of the tone, uneven when the hum is in it
    for (let j = 0; j < 5; j++) { const r = 74 + ((phase * 10 + j) % 5) * 27, hum = am ? 1 : 0.55 + 0.45 * Math.sin(TAU * (phase - (r - 74) / 270)); c.globalAlpha = clamp((209 - r) / 90) * hum; c.strokeStyle = tint; c.lineWidth = am ? 4 : 2 + 5 * hum; c.beginPath(); c.arc(SPK[0] - 4, SPK[1], r, Math.PI * 0.84, Math.PI * 1.16); c.stroke(); } c.globalAlpha = 1;

    const tag = (q, x, y) => { c.font = `600 ${fs}px Archivo,sans-serif`; const tw = c.measureText(q).width + fs * 1.1; c.fillStyle = "rgba(10,12,18,.82)"; c.beginPath(); c.roundRect(x - tw / 2, y - fs * 0.85, tw, fs * 1.7, fs * 0.85); c.fill(); say(c, q, x, y + 1, fs, C.ink, "center"); };
    tag("Transmitter", wide ? 206 : 160, wide ? 352 : 322); tag("Receiver", wide ? 640 : 690, wide ? 552 : 580); if (wide) { tag("Room lamp", 706, 58); say(c, "About 30 cm,", 484, 530, fs, C.ink, "center"); say(c, "not to scale", 484, 530 + fs * 1.35, fs, C.ink, "center"); } else tag("Lamp", 740, 60);

    // the two waveforms, drawn like on an oscilloscope
    const G = { x: 18, y: 18, w: 524, h: 234 }, x0 = G.x + (wide ? 126 : 150), x1 = G.x + G.w - 18, X = (j) => x0 + ((x1 - x0) * j) / (n - 1), rows = [[G.y + 58, 74], [G.y + 146, 74]];
    c.fillStyle = "rgba(10,14,26,.92)"; c.beginPath(); c.roundRect(G.x, G.y, G.w, G.h, 12); c.fill();
    say(c, wide ? (am ? "On a 100 kHz carrier, only the tone comes out" : "Without a carrier, the lamp hums as loud as the tone") : am ? "Carrier: clean tone" : "No carrier: loud hum", G.x + 16, G.y + 27, wide ? fs * 1.08 : fs, tint, "left", 700);
    c.strokeStyle = C.faint; c.lineWidth = 1.5; for (const [y, q] of rows) { c.beginPath(); c.moveTo(x0, y + q); c.lineTo(x1, y + q); c.stroke(); }
    const Y1 = (v) => rows[0][0] + rows[0][1] * (1 - (v - 168) / 64), Y2 = (v) => rows[1][0] + rows[1][1] * (0.5 - (v / 999) * 0.46);
    c.beginPath(); for (let j = 0; j <= done; j++) j ? c.lineTo(X(j), Y1(L.hi[j])) : c.moveTo(X(j), Y1(L.hi[j])); for (let j = done; j >= 0; j--) c.lineTo(X(j), Y1(L.lo[j])); c.closePath(); c.fillStyle = "rgba(255,209,69,.5)"; c.fill(); c.strokeStyle = C.yellow; c.lineWidth = wide ? 2 : 3; c.stroke();
    c.beginPath(); for (let j = 0; j <= done; j++) j ? c.lineTo(X(j), Y2(L.j8[j])) : c.moveTo(X(j), Y2(L.j8[j])); c.strokeStyle = tint; c.lineWidth = wide ? 3 : 5; c.stroke();
    if (s < SWEEP) { c.fillStyle = C.ink; for (const y of [Y1((L.lo[done] + L.hi[done]) / 2), Y2(L.j8[done])]) { c.beginPath(); c.arc(X(done), y, wide ? 5 : 8, 0, TAU); c.fill(); } }
    if (wide) { say(c, "Photodiode", G.x + 16, rows[0][0] + 28, fs, C.ink); say(c, "Speaker", G.x + 16, rows[1][0] + 14, fs, C.ink); say(c, `${am ? "1.1 V" : "63 mV"} tone`, G.x + 16, rows[1][0] + 37, 15, "#c3cce2", "left", 500); say(c, `${am ? "0.1 mV" : "67 mV"} hum`, G.x + 16, rows[1][0] + 57, 15, "#c3cce2", "left", 500); }
    else { say(c, "Light", G.x + 16, rows[0][0] + 40, fs, C.ink); say(c, "Sound", G.x + 16, rows[1][0] + 40, fs, C.ink); }
    c.restore();
  };

  // The voltage that goes to the speaker, as sound. Both ways play equally loud, as if the volume was turned up to match.
  let audio, node, gain, button;
  const fade = () => { const q = audio.currentTime; gain.gain.setValueAtTime(gain.gain.value, q); gain.gain.linearRampToValueAtTime(0, q + 0.04); node.stop(q + 0.05); node = null; };
  const play = () => {
    if (node) fade();
    const y = LINK[now].j8, buffer = audio.createBuffer(1, y.length, 48000), q = audio.currentTime; buffer.copyToChannel(Float32Array.from(y, (v) => (v / 999) * 0.2), 0);
    node = audio.createBufferSource(); gain = audio.createGain(); node.buffer = buffer; node.loop = true; gain.gain.setValueAtTime(0, q); gain.gain.linearRampToValueAtTime(1, q + 0.04); node.connect(gain).connect(audio.destination); node.start();
  };
  const stop = () => { if (node) fade(); if (button) { button.textContent = "Listen"; button.setAttribute("aria-pressed", "false"); } };
  const listen = async (b) => { button = b; if (node) return stop(); audio ??= new AudioContext(); await audio.resume(); play(); b.textContent = "Stop sound"; b.setAttribute("aria-pressed", "true"); };
  document.addEventListener("visibilitychange", () => document.hidden && stop());

  const api = { draw, still: ONE + SWEEP * 1.12, choose: (m) => { chosen = m; last = 0; }, listen, stop }; return api;
}
