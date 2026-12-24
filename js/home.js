import { ME, loadProjects, esc } from "./data.js";
const $ = (s) => document.querySelector(s);

/* ---------- ARM-1: runs the board's own demo program with the visitor's numbers ---------- */
const SEG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg", "abcefg", "fgedc", "afed", "bcdeg", "afged", "afge"];
const PATH = { a: "M4 2H16", b: "M18 4V16", c: "M18 20V32", d: "M4 34H16", e: "M2 20V32", f: "M2 4V16", g: "M4 18H16" };
const digit = (n) => `<svg viewBox="-2 -2 24 40">${Object.entries(PATH).map(([s, d]) => `<path d="${d}"${SEG[n].includes(s) ? ' class="on"' : ""}/>`).join("")}</svg>`;
const show = (v) => { $("#seg").innerHTML = v == null ? "" : digit(v >> 4) + digit(v & 15); };
const PROGRAM = [
  ["LDA 9", (s) => { s.a = s.x; return `A = ${s.a}`; }],
  ["ADD A", (s) => { s.a = (s.a + s.y) & 255; return `A = ${s.a}`; }],
  ["STR B", (s) => { s.m = s.a; return `memory B = ${s.m}`; }],
  ["OUT", (s) => { show(s.a); return `display = ${s.a.toString(16).toUpperCase().padStart(2, "0")} in hex`; }],
  ["HLT", () => "stopped"],
];
$("#prog").innerHTML = PROGRAM.map(([op]) => `<li>${op}</li>`).join("");
let timer;
function run(animate) {
  clearTimeout(timer);
  const num = (el) => { const v = Math.min(127, Math.max(0, Math.round(+el.value || 0))); el.value = v; return v; };
  const s = { x: num($("#x")), y: num($("#y")) }, items = [...$("#prog").children];
  items.forEach((li) => (li.className = ""));
  show(null);
  const step = (i) => {
    const text = PROGRAM[i][1](s);
    items.forEach((li, j) => (li.className = j < i ? "done" : j === i ? "now" : ""));
    if (i < PROGRAM.length - 1) {
      $("#trace").textContent = text;
      animate ? (timer = setTimeout(step, 650, i + 1)) : step(i + 1);
    } else $("#trace").textContent = `${s.x} + ${s.y} = ${s.a}, shown as ${s.a.toString(16).toUpperCase().padStart(2, "0")} in hex`;
  };
  step(0);
}
$("#cpu").addEventListener("submit", (e) => { e.preventDefault(); run(!matchMedia("(prefers-reduced-motion:reduce)").matches); });
run(false);

/* ---------- projects ---------- */
// A repository without a picture gets circuit traces drawn from its name, so each one looks different.
function traces(name) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9) >>> 0) / 4294967296;
  let p = "", v = "";
  for (let i = 0; i < 13; i++) {
    const y = 18 + i * 14, x = 40 + rnd() * 150, d = (rnd() < 0.5 ? -1 : 1) * (14 + Math.round(rnd() * 2) * 14), end = x + 60 + rnd() * 130;
    p += `M0 ${y}H${x.toFixed()}l${Math.abs(d)} ${d}H${end.toFixed()}`;
    v += `<circle cx="${end.toFixed()}" cy="${y + d}" r="4.5"/>`;
  }
  return `<svg class="traces" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${p}"/>${v}</svg>`;
}
const isNew = (p) => !p.known && Date.now() - new Date(p.created) < 45 * 864e5;
const card = (p) => `<article class="card${p.big ? " big" : ""}">
  <a class="pic" href="${esc(p.url)}" tabindex="-1" aria-hidden="true">${p.img ? `<img src="img/${p.img}" alt="" loading="lazy">` : traces(p.id)}</a>
  <div class="txt"><p class="meta">${isNew(p) ? '<b class="new">New</b>' : ""}${esc(p.area)}, ${esc(p.dates)}</p>
  <h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3>
  ${p.text ? `<p>${esc(p.text)}</p>` : ""}
  ${p.tools ? `<p class="tools">${esc(p.tools)}</p>` : ""}
  <p class="links"><a href="${esc(p.url)}">${p.known ? "Code and report" : "Code on GitHub"}</a>${p.live ? `<a href="${esc(p.live)}">Open the live site</a>` : ""}</p></div></article>`;

let all = [], pick = "All";
function draw() {
  const areas = ["All", ...new Set(all.map((p) => p.area))];
  if (!areas.includes(pick)) pick = "All";
  $("#filter").innerHTML = areas.map((a) => `<button type="button" aria-pressed="${a === pick}" data-a="${esc(a)}">${esc(a)}</button>`).join("");
  // Small cards sit in pairs, so an odd one out takes the full width.
  const list = all.filter((p) => pick === "All" || p.area === pick), small = list.filter((p) => !p.big);
  const odd = small.length % 2 ? small.at(-1) : null;
  $("#grid").innerHTML = list.map((p) => card(p === odd ? { ...p, big: true } : p)).join("");
}
$("#filter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) { pick = b.dataset.a; draw(); $(`#filter [data-a="${pick}"]`).focus(); }
});
loadProjects().then(({ projects, source }) => {
  all = projects; draw();
  $("#live").textContent = source === "live" ? `${all.length} projects, read from GitHub just now` : `${all.length} projects, from the last saved copy. GitHub did not answer.`;
  $("#live").classList.toggle("ok", source === "live");
}).catch(() => { $("#live").innerHTML = `The project list did not load. <a href="https://${ME.github}?tab=repositories">See it on GitHub</a>.`; });

$("#skills").innerHTML = ME.skills.map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join("");
$("#courses").innerHTML = ME.coursework.split(", ").map((c) => `<li>${c}</li>`).join("");
