import { ME, loadProjects, esc } from "./data.js";
const $ = (s) => document.querySelector(s);
const PDF_LIB = ["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"];
let all = [], chosen = new Set(), phone = ME.phone, focus = "";

/* ---------- one content model, used by the page, the PDF and the Word file ---------- */
// ATS parsers and the PDF's built-in font handle Western characters only.
const plain = (s) => String(s).replace(/[—―]/g, "–").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\u00a0/g, " ").replace(/[^\x20-\x7e\u00a1-\u00ff–•]/g, "").replace(/ {2,}/g, " ").trim();
const first = (list, test) => (focus ? [...list.filter(test), ...list.filter((x) => !test(x))] : list);

function model(projects) {
  const mixed = projects.some((p) => !p.team);
  const blocks = [
    { t: "name", s: ME.name }, { t: "p", s: ME.title },
    { t: "p", s: [ME.place, phone, ME.email].filter(Boolean).join(" | "), links: [[ME.email, "mailto:" + ME.email]] },
    { t: "p", s: `${ME.linkedin} | ${ME.github}`, links: [[ME.linkedin, "https://www." + ME.linkedin], [ME.github, "https://" + ME.github]] },
    { t: "h", s: "Summary" }, { t: "p", s: ME.summary },
    { t: "h", s: "Education" }, { t: "row", b: ME.school, s: ", " + ME.place, d: ME.schoolDates },
    { t: "p", s: ME.degree }, { t: "p", s: "Coursework: " + ME.coursework },
    { t: "h", s: "Technical Skills" }, ...first(ME.skills, ([h]) => h.startsWith(focus.split(" ")[0])).map(([b, s]) => ({ t: "li", b: b + ": ", s })),
    { t: "h", s: "Projects" }, { t: "p", s: mixed ? "Code and reports are on GitHub." : "Team course projects. Code and reports are on GitHub." },
  ];
  for (const p of projects) {
    const tools = plain([mixed && p.team ? "Team project" : "", p.tools].filter(Boolean).join(", "));
    blocks.push({ t: "row", b: plain(p.name), s: tools ? " | " + tools : "", d: p.dates, gap: 4 }, ...p.points.map(plain).filter(Boolean).map((s) => ({ t: "li", s })));
  }
  blocks.push({ t: "h", s: "Leadership" }, ...ME.leadership.map(([b, s, d]) => ({ t: "row", b, s: ", " + s, d })), { t: "h", s: "Languages" }, { t: "p", s: ME.languages });
  return blocks;
}

/* ---------- PDF ---------- */
let lib;
const loadLib = () => (lib ||= (async () => {
  for (const src of PDF_LIB) {
    const ok = await new Promise((done) => { const s = document.createElement("script"); s.src = src; s.onload = () => done(true); s.onerror = () => done(false); document.head.append(s); });
    if (ok && window.jspdf) return window.jspdf.jsPDF;
  }
  lib = null; throw new Error("The PDF library did not load");
})());

function pdf(JsPDF, blocks, SIZE) {
  const doc = new JsPDF({ unit: "pt", format: "a4" }), L = 54, W = 595.28 - 108, LEAD = SIZE * 1.26, INK = [26, 26, 26], ACC = [31, 58, 95];
  let y = 54;
  const font = (bold, size = SIZE, color = INK) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color); };
  // Text is drawn without kerning, so it is measured without it too.
  const width = (s) => doc.getStringUnitWidth(s, { doKerning: false }) * SIZE;
  const wrap = (s, w) => { font(false); return doc.splitTextToSize(s, w); };
  for (const b of blocks) {
    if (b.t === "name") { font(true, 20, ACC); doc.text(b.s, L, y + 15); y += 23; }
    else if (b.t === "h") { y += 8; font(true, 11.5, ACC); doc.text(b.s, L, y + 9); doc.setDrawColor(...ACC); doc.setLineWidth(0.6); doc.line(L, y + 13, L + W, y + 13); y += 17; }
    else if (b.t === "row") {
      y += b.gap || 0; font(true); doc.text(b.b, L, y + 9); const w = width(b.b); font(false);
      const dw = width(b.d); let s = b.s;
      while (s && w + width(s) + dw + 12 > W) s = s.includes(",") ? s.slice(0, s.lastIndexOf(",")) : "";
      if (s) doc.text(s, L + w, y + 9); doc.text(b.d, L + W - dw, y + 9); y += LEAD;
    } else if (b.t === "li") {
      font(false); doc.text("•", L + 2, y + 9); let x = L + 13;
      if (b.b) { font(true); doc.text(b.b, x, y + 9); x += width(b.b); }
      const lines = b.b ? [b.s] : wrap(b.s, W - 13); font(false);
      for (const l of lines) { doc.text(l, x, y + 9); y += LEAD; }
      y += 0.8;
    } else {
      for (const l of wrap(b.s, W)) { doc.text(l, L, y + 9); y += LEAD; }
      for (const [t, url] of b.links || []) { font(false); doc.link(L + width(b.s.slice(0, b.s.indexOf(t))), y - LEAD, width(t), LEAD, { url }); }
    }
  }
  doc.setProperties({ title: "Omar Ihab CV", author: ME.name, subject: "Machine learning, signal processing and embedded systems internships" });
  doc.setLanguage("en-US");
  // The Word file runs a little longer than the PDF at 10 pt, so that size keeps 45 pt free for it.
  return { doc, fits: y <= 841.89 - 48 - (SIZE === 10 ? 45 : 0) };
}
// Keeps the CV on one page: slightly smaller type first, then the last projects are left out.
function onePage(JsPDF) {
  const list = selected(), out = [];
  for (;;) {
    for (const size of [10.5, 10]) {
      const r = pdf(JsPDF, model(list), size);
      if (r.fits || (size === 10 && list.length < 2)) return { doc: r.doc, list, out };
    }
    out.unshift(list.pop());
  }
}

/* ---------- Word: a .docx is a zip of XML files ---------- */
const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, dirSize = 0;
  const head = (sig, nums) => { const a = new DataView(new ArrayBuffer(4 + nums.reduce((s, [n]) => s + n, 0))); a.setUint32(0, sig, true); let o = 4; for (const [n, v] of nums) { n === 2 ? a.setUint16(o, v, true) : a.setUint32(o, v, true); o += n; } return new Uint8Array(a.buffer); };
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), d = enc.encode(text); let c = 0xffffffff;
    for (const b of d) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
    c = (c ^ 0xffffffff) >>> 0;
    const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    const local = head(0x04034b50, common), central = head(0x02014b50, [[2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]);
    parts.push(local, n, d); dir.push(central, n); at += local.length + n.length + d.length; dirSize += central.length + n.length;
  }
  const count = Object.keys(files).length;
  return new Blob([...parts, ...dir, head(0x06054b50, [[2, 0], [2, 0], [2, count], [2, count], [4, dirSize], [4, at], [2, 0]])], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
function docx(blocks) {
  const rels = [], NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const run = (s, pr = "") => (s ? `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(s)}</w:t></w:r>` : "");
  const par = (style, inner, extra = "") => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${extra}</w:pPr>${inner}</w:p>`;
  const linked = (b) => {
    let rest = b.s, x = "";
    for (const [t, url] of b.links) { const i = rest.indexOf(t); rels.push(url); x += run(rest.slice(0, i)) + `<w:hyperlink r:id="L${rels.length}">${run(t, '<w:color w:val="1F3A5F"/>')}</w:hyperlink>`; rest = rest.slice(i + t.length); }
    return x + run(rest);
  };
  const body = blocks.map((b) => {
    if (b.t === "name") return par("Title", run(b.s));
    if (b.t === "h") return par("Heading1", run(b.s));
    if (b.t === "li") return par("ListBullet", run(b.b, "<w:b/>") + run(b.s));
    if (b.t === "row") return par("", run(b.b, "<w:b/>") + run(b.s) + "<w:r><w:tab/></w:r>" + run(b.d), `<w:keepNext/><w:tabs><w:tab w:val="right" w:pos="9746"/></w:tabs><w:spacing w:before="${(b.gap || 0) * 20}" w:after="0"/>`);
    return par("", b.links ? linked(b) : run(b.s));
  }).join("");
  const style = (id, name, ppr, rpr) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  return zip({
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="R1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="R2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "docProps/core.xml": `${X}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Omar Ihab CV</dc:title><dc:creator>${ME.name}</dc:creator></cp:coreProperties>`,
    "word/document.xml": `${X}<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    "word/_rels/document.xml.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="S" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="N" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${rels.map((u, i) => `<Relationship Id="L${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(u)}" TargetMode="External"/>`).join("")}</Relationships>`,
    "word/numbering.xml": `${X}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="288" w:hanging="288"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
    "word/styles.xml": `${X}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="1A1A1A"/><w:sz w:val="22"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
      + style("Title", "Title", '<w:spacing w:after="20"/>', '<w:b/><w:color w:val="1F3A5F"/><w:sz w:val="44"/>')
      + style("Heading1", "heading 1", '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="1F3A5F"/></w:pBdr><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="1F3A5F"/><w:sz w:val="25"/>')
      + style("ListBullet", "List Bullet", '<w:numPr><w:numId w:val="1"/></w:numPr><w:spacing w:after="20"/>', "") + "</w:styles>",
  });
}

/* ---------- page ---------- */
const selected = () => first(all.filter((p) => chosen.has(p.id)), (p) => p.area.startsWith(focus.split(" ")[0]) || (focus === "Digital hardware" && p.area === "Hardware"));
function preview(blocks) {
  const link = (b) => (b.links || []).reduce((s, [t, u]) => s.replace(esc(t), `<a href="${esc(u)}">${esc(t)}</a>`), esc(b.s));
  let html = "", open = false;
  for (const b of blocks) {
    if (open !== (b.t === "li")) { html += open ? "</ul>" : "<ul>"; open = !open; }
    const strong = b.b ? `<b>${esc(b.b)}</b>` : "";
    html += b.t === "name" ? `<h1>${esc(b.s)}</h1>` : b.t === "h" ? `<h2>${esc(b.s)}</h2>` : b.t === "li" ? `<li>${strong}${esc(b.s)}</li>` : b.t === "row" ? `<p class="row"><span>${strong}${esc(b.s)}</span><span>${esc(b.d)}</span></p>` : `<p>${link(b)}</p>`;
  }
  $("#sheet").innerHTML = html;
}
async function refresh() {
  let list = selected(), out = [];
  try { ({ list, out } = onePage(await loadLib())); } catch {}
  preview(model(list));
  $("#note").textContent = out.length ? `Left out to stay on one page: ${out.map((p) => p.name).join(", ")}.` : "";
  $("#note").hidden = !out.length;
  return list;
}
function save(blob, name) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export const makePdf = async () => onePage(await loadLib()).doc.output("blob");
export const makeDocx = async () => docx(model(await refresh()));
const button = (id, make, name) => $(id).addEventListener("click", async (e) => {
  const b = e.currentTarget; b.disabled = true;
  try { save(await make(), name); $("#status").textContent = "The file is in your downloads."; }
  catch { $("#status").textContent = "The PDF could not be made. Check the connection, or download the Word file."; }
  b.disabled = false;
});
button("#pdf", makePdf, "Omar_Ihab_CV.pdf");
button("#docx", makeDocx, "Omar_Ihab_CV.docx");

// cv.html#edit shows the options for tailoring the CV to one job. Choices stay in this browser.
function editor() {
  const on = location.hash === "#edit";
  $("#edit").hidden = !on;
  if (on) $("#choices").innerHTML = all.map((p) => `<label><input type="checkbox" value="${esc(p.id)}"${chosen.has(p.id) ? " checked" : ""}> ${esc(p.name)}</label>`).join("");
}
$("#edit").addEventListener("input", () => {
  chosen = new Set([...document.querySelectorAll("#choices input:checked")].map((i) => i.value));
  phone = plain($("#phone").value); focus = $("#focus").value;
  try { localStorage.setItem("cv-phone", phone); } catch {}
  refresh();
});
addEventListener("hashchange", () => { editor(); });

export const ready = loadProjects().then(async ({ projects }) => {
  all = projects.sort((a, b) => a.known - b.known || (a.cv || 99) - (b.cv || 99));
  chosen = new Set(all.filter((p) => p.onCv).map((p) => p.id));
  if (location.hash === "#edit") { try { $("#phone").value = phone = localStorage.getItem("cv-phone") ?? ME.phone; } catch {} }
  editor(); await refresh();
  $("#pdf").disabled = $("#docx").disabled = false;
}).catch(() => { $("#status").textContent = "The project list did not load. Try again in a minute."; });
