import { ME, loadProjects, esc } from "./data.js";
import { AREA, C, mount, unmount, isPaused, setPaused } from "./stage.js";
import { startLink } from "./link.js";
import { scene, skill, cpuState } from "./scenes.js";
import { ghostShift, motorBench } from "./real.js";
import { lifiLink } from "./lifi.js";
import { khatwa, ACTIVITIES } from "./khatwa.js";
import { labControls, startLab } from "./lab.js";
const $ = (s) => document.querySelector(s);

const link = startLink({ canvas: $("#link"), heading: $("#name"), slider: $("#noise"), readout: $("#errors") });

/* ---------- one switch for all motion ---------- */
const motion = $("#motion");
const label = () => { motion.innerHTML = `${isPaused() ? "Play" : "Pause"}<span class="opt"> motion</span>`; motion.setAttribute("aria-label", isPaused() ? "Play motion" : "Pause motion"); document.documentElement.classList.toggle("still", isPaused()); };
motion.addEventListener("click", () => { setPaused(!isPaused()); if (isPaused()) link.reset(); label(); });
label();

/* ---------- projects ---------- */
const isNew = (p) => !p.known && Date.now() - new Date(p.created) < 45 * 864e5;
// Keeps names such as "8-Bit" on one line.
const title = (s) => esc(s).replace(/\S*-\S*/g, (w) => (w.length < 16 ? `<span class="nb">${w}</span>` : w));
const see = (p) => p.see || "A circuit drawn from this repository's name.";
const POLICY = `<span class="chips" role="group" aria-label="Scheduling policy">${["FCFS", "SJF", "SRTF", "Priority"].map((n, i) => `<button type="button" data-policy="${i}">${n}</button>`).join("")}</span>`;
const WAYS = `<span class="chips" role="group" aria-label="How the sound travels"><button type="button" data-way="am" aria-pressed="false">100 kHz carrier</button><button type="button" data-way="bb" aria-pressed="false">No carrier</button><button type="button" data-listen aria-pressed="false">Listen</button></span>`;
const DOING = `<span class="chips" role="group" aria-label="Activity">${ACTIVITIES.map(([id, n]) => `<button type="button" data-way="${id}" aria-pressed="false">${n}</button>`).join("")}</span>`;
const OWN = { khatwa, ghost: ghostShift, motor: motorBench, lifi: lifiLink };
const card = (p, wide, flip) => `<article class="card${wide ? " wide" : ""}${flip ? " flip" : ""}${p.lab ? " lab" : ""}" style="--ch:${AREA[p.area] || C.green}" data-id="${esc(p.id)}">
  <figure><div class="stage"><canvas role="img" aria-label="Animation. ${esc(see(p))}"></canvas>${p.img ? `<img src="img/${p.img}" alt="${esc(p.alt)}" loading="lazy" hidden>` : ""}${p.lab ? '<div class="pad" aria-hidden="true"></div>' : ""}</div>
  <figcaption>${p.img ? `<span class="seg" role="group" aria-label="View"><button type="button" data-v="0" aria-pressed="true">How it works</button><button type="button" data-v="1" aria-pressed="false">Picture</button></span>` : ""}<span class="see">${esc(p.see || "")}</span>
  ${p.scene === "ghost" ? POLICY : p.scene === "lifi" ? WAYS : p.scene === "khatwa" ? DOING : ""}${p.lab ? labControls : ""}
  ${p.scene === "cpu" ? `<form class="cpu"><label class="vh" for="x">First number</label><input id="x" type="number" min="0" max="127" value="${cpuState.x}" inputmode="numeric"><span>+</span><label class="vh" for="y">Second number</label><input id="y" type="number" min="0" max="127" value="${cpuState.y}" inputmode="numeric"><button class="btn small">Run</button><output id="sum"></output></form>` : ""}</figcaption></figure>
  <div class="txt"><p class="meta">${isNew(p) ? '<b class="new">New</b>' : ""}<span class="area">${esc(p.area)}</span> ${esc(p.dates)}</p>
  <h3><a href="${esc(p.url)}">${title(p.name)}</a></h3>
  ${p.text ? `<p>${esc(p.text)}</p>` : ""}
  ${p.tools ? `<ul class="tools" aria-label="Tools">${p.tools.split(", ").map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
  <p class="links"><a href="${esc(p.url)}">${esc(p.code || (p.known ? "Code and report" : "Code on GitHub"))}</a>${p.more ? `<a href="${esc(p.more[0])}">${esc(p.more[1])}</a>` : ""}${p.live ? `<a href="${esc(p.live)}">${esc(p.liveText || "Open the live site")}</a>` : ""}</p></div></article>`;

let all = [], pick = "All", views = {};
function draw() {
  const areas = ["All", ...new Set(all.map((p) => p.area))];
  if (!areas.includes(pick)) pick = "All";
  $("#filter").innerHTML = areas.map((a) => `<button type="button" style="--ch:${AREA[a] || C.ink}" aria-pressed="${a === pick}" data-a="${esc(a)}">${esc(a)}</button>`).join("");
  // Large projects take the full width and the others stand in pairs. One left without a partner is large too.
  const found = all.filter((p) => pick === "All" || p.area === pick), list = [], big = new Set(); let half = null;
  found.forEach((p, i) => { if (p.big || (!i && !p.known)) { big.add(p); list.push(p); } else if (half) { list.push(half, p); half = null; } else half = p; });
  if (half) { big.add(half); list.push(half); }
  let side = 0;
  document.querySelectorAll("#grid canvas").forEach(unmount); Object.values(views).forEach((v) => v.own?.stop?.()); views = {};
  $("#grid").innerHTML = list.map((p) => card(p, big.has(p), big.has(p) && !p.lab && side++ % 2 === 1)).join("");
  $("#grid").querySelectorAll(".card").forEach((el, i) => { const p = list[i], canvas = el.querySelector("canvas"), own = OWN[p.scene]?.();
    views[p.id] = p.lab ? startLab(el, AREA[p.area]) : own ? mount(canvas, own.draw, own.still) : mount(canvas, ...scene(p, AREA[p.area] || C.green));
    if (own) { own.view = views[p.id]; views[p.id].own = own; } });
}
function choose(a) {
  const go = () => { pick = a; draw(); };
  document.startViewTransition && !isPaused() ? document.startViewTransition(go) : go();
}
$("#filter").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { choose(b.dataset.a); requestAnimationFrame(() => setTimeout(() => $("#filter [aria-pressed=true]")?.focus({ preventScroll: true }), 60)); } });
$("#grid").addEventListener("click", (e) => {
  const q = e.target.closest("[data-policy],[data-way],[data-listen]");
  if (q) {
    const el = q.closest(".card"), v = views[el.dataset.id]; el.querySelector('[data-v="0"]').click();
    if (q.matches("[data-listen]")) return void v.own.listen(q);
    v.own.choose(q.dataset.way ?? +q.dataset.policy); v.restart(); el.querySelectorAll("[data-way]").forEach((x) => x.setAttribute("aria-pressed", x === q)); return;
  }
  const b = e.target.closest("[data-v]"); if (!b) return;
  const el = b.closest(".card"), pic = b.dataset.v === "1";
  el.querySelector("canvas").hidden = pic; const pad = el.querySelector(".pad"); if (pad) pad.hidden = pic; el.querySelector("img").hidden = !pic;
  const p = all.find((x) => x.id === el.dataset.id); if (p.note) el.querySelector(".see").textContent = pic ? p.note : p.see;
  b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
});
$("#grid").addEventListener("submit", (e) => {
  if (!e.target.matches(".cpu")) return;
  e.preventDefault(); const f = e.target, num = (el) => (el.value = Math.min(127, Math.max(0, Math.round(+el.value || 0)))) * 1;
  cpuState.x = num(f.querySelector("#x")); cpuState.y = num(f.querySelector("#y")); const s = cpuState.x + cpuState.y;
  f.querySelector("output").textContent = `${cpuState.x} + ${cpuState.y} = ${s}, or ${s.toString(16).toUpperCase().padStart(2, "0")} in hex`;
  const el = f.closest(".card"); el.querySelector('[data-v="0"]').click(); views[el.dataset.id].restart();
});
loadProjects().then(({ projects, source }) => {
  all = projects; draw();
  $("#live").textContent = source === "live" ? `${all.length} projects, read from GitHub just now` : `${all.length} projects, from the last saved copy. GitHub did not answer.`;
  $("#live").classList.toggle("ok", source === "live");
}).catch(() => { $("#live").innerHTML = `The project list did not load. <a href="https://${ME.github}?tab=repositories">See it on GitHub</a>.`; });

/* ---------- skills: the same signal in five forms ---------- */
const ORDER = [["Machine learning and deep learning", "Machine learning", 4], ["Signal processing", "Signal processing", 0], ["Digital hardware", "Hardware", 1], ["Embedded systems and control", "Embedded and control", 2], ["Programming and simulation", "Software", 3]];
$("#skills").innerHTML = ORDER.map(([h, a]) => `<div style="--ch:${AREA[a]}"><canvas aria-hidden="true"></canvas><h3>${h}</h3><ul>${ME.skills.find(([n]) => n === h)[1].split(", ").map((x) => `<li>${esc(x[0].toUpperCase() + x.slice(1))}</li>`).join("")}</ul></div>`).join("");
$("#skills").querySelectorAll("canvas").forEach((c, i) => mount(c, skill(ORDER[i][2], AREA[ORDER[i][1]]), 2));
$("#courses").innerHTML = ME.coursework.split(", ").map((c) => `<li>${c}</li>`).join("");
