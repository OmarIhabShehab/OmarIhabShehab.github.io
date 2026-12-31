// Everything about Omar that GitHub does not know, plus the code that reads the repositories live.
export const ME = {
  user: "OmarIhabShehab",
  name: "Omar Ihab",
  title: "Communications and Information Engineering Student",
  place: "Giza, Egypt",
  phone: "+20 111 172 6477", // shown on the CV only
  email: "ihabomar452@gmail.com",
  linkedin: "linkedin.com/in/omarihabshehab",
  github: "github.com/OmarIhabShehab",
  site: "omarihabshehab.github.io",
  summary: "Third-year engineering student focusing on machine learning and deep learning, seeking an internship in AI, signal processing or embedded systems. Projects include activity recognition on a phone, two SystemVerilog processors and Arduino motor control.",
  school: "Zewail City of Science and Technology",
  schoolDates: "Aug 2024 – Aug 2028 (expected)",
  degree: "B.Sc. in Communications and Information Engineering",
  coursework: "Computer Architecture, Digital Signal Processing, Signals and Systems, Control Systems, Circuits and Electronics, Electromagnetic Fields and Waves, Operating Systems, Data Structures and Algorithms",
  skills: [
    ["Machine learning and deep learning", "classification, SVM, random forests, time-series features"],
    ["Digital hardware", "SystemVerilog, RTL design, computer architecture, PCB design, ModelSim, Proteus"],
    ["Embedded systems and control", "Arduino, PI control, DC motor control, MOSFET switching circuits"],
    ["Signal processing", "FIR and IIR filter design, matched filters, bit error rate (BER) analysis"],
    ["Programming and simulation", "C++, Python, MATLAB, Simulink, Logisim"],
  ],
  leadership: [["Organizing Committee Head", "AWS Cloud Club", "Mar 2026 – Present"]],
  languages: "Arabic (native), English (professional working proficiency)",
};

// Hand-written details for known repositories. A repository that is not here still shows up, from its GitHub data.
// `cv` is the order on the CV; leave it out to keep a project off the CV.
export const KNOWN = {
  "8-Bit-Microprocessor-PCB-SystemVerilog": {
    name: "ARM-1 8-Bit Processor", area: "Hardware", img: "arm1.jpg", alt: "The finished ARM-1 board with its logic chips, lamps and two-digit display", scene: "cpu", see: "Each instruction moves one value between memory, register A, the adder and the display. Try your own numbers.", big: true, cv: 1,
    text: "A processor with six instructions, designed in Logisim, written in SystemVerilog and built as a dual-layer board.",
    tools: "SystemVerilog, Logisim, Proteus", dates: "Mar 2026 – Jun 2026",
    points: ["Designed a processor with six instructions and hardwired control in Logisim, then in SystemVerilog as a multi-cycle design, and built it as a dual-layer PCB with a 7-segment display."],
  },
  "32-Bit-Pipelined-Processor": {
    name: "32-Bit Pipelined Processor", area: "Hardware", scene: "pipeline", see: "One new instruction starts every cycle. Arrows hand a result to the next instruction early. The outlined D is a one-cycle wait for memory.", img: "pipeline.png", alt: "Pipeline diagram showing forwarded results and one load-use stall", cv: 2,
    text: "A 5-stage pipeline for a subset of ARM instructions, with data forwarding, stalls and branch flushing.",
    tools: "SystemVerilog, ModelSim", dates: "Feb 2026 – Jun 2026",
    points: ["Implemented a 5-stage pipeline for an ARM subset with data forwarding, stalls and branch flushing."],
  },
  "lifi-audio-link": {
    name: "Li-Fi Audio Link", area: "Signal processing", scene: "lifi", see: "Photos of our two boards. The waveforms come from a model of the circuit and run 500 times slower. The sound plays at real speed.", img: "lifi.jpg", alt: "Both boards on the bench with a breadboard, an Arduino, a 9 V battery, a power supply and an oscilloscope that shows the 100 kHz carrier", big: true, cv: 3,
    note: "Put together from several lab photos: the boards, the oscilloscope and the power supply were photographed separately. The screen shows the 100 kHz carrier we measured.",
    text: "Two circuit boards that send sound across a table on a beam of light. A 100 kHz carrier keeps the hum of the room lamp out of the speaker.",
    tools: "MATLAB, KiCad, Arduino, analog circuits", dates: "Sep 2026 – Dec 2026",
    points: ["Built and tested two boards that send sound over light, with AM on a 100 kHz carrier (team of three)."],
  },
  "antenna-motor-control": {
    name: "Antenna and Motor Control", area: "Embedded and control", scene: "motor", see: "Our own bench. Both curves are recordings from the motor's encoder, smoothed, the average of three steps, played 4 times slower.", img: "motor.jpg", alt: "Test bench with a DC motor, breadboard, Arduino, motor driver and power supply", big: true, cv: 4,
    text: "Speed control of a real DC motor. Changes to the control method cut average overshoot at 70% speed from 10.3% to 3.5%.",
    tools: "Arduino, MATLAB, Simulink", dates: "Sep 2026 – Dec 2026",
    points: ["Designed a PI speed controller that runs on an Arduino every 0.01 s. Changes to the control method cut average overshoot at 70% speed from 10.3% to 3.5% on the real motor.",
      "Designed a lag-lead antenna compensator: 22.7% overshoot and 1.77 s settling time in simulation."],
  },
  "CoilGun": {
    name: "Coil Gun", area: "Embedded and control", scene: "coil", see: "Our coil to scale, about 12 times slower, with the force from our model at 4 A. The 40 ms pulse covers the maximum force and stops before the middle, where the force would reverse.", img: "coilgun.png", alt: "Measured exit speeds of the slug compared with the models", big: true, cv: 5,
    text: "A 300-turn coil that launches a steel slug. The best models predict the filmed exit speeds within 5.5% on average. I did the hardware.",
    tools: "Arduino, power electronics, electromagnetics", dates: "Sep 2026 – Dec 2026",
    points: ["Responsible for the hardware: an Arduino times the pulse, and a MOSFET with a flyback diode switches the 300-turn coil. The best force models predict the measured exit speeds within 5.5% on average."],
  },
  "DSP-ECG-Denoising-Speech-Equalizer": {
    name: "ECG Denoising and Speech Equalizer", area: "Signal processing", scene: "ecg", see: "A heartbeat enters with drift, mains hum and muscle noise, and leaves the filter clean. This one is a drawing; the picture shows the real recording.", img: "ecg.png", alt: "An ECG recording before and after filtering", cv: 6,
    text: "FIR and IIR filters that improve the signal-to-noise ratio of a real heart recording by 7.7 to 8.0 dB.",
    tools: "MATLAB", dates: "Mar 2026 – Jun 2026",
    points: ["Designed filters for baseline wander, 60 Hz and muscle noise: 7.7 to 8.0 dB better SNR on MIT-BIH 106."],
  },
  "PAM-Matched-Filter-BER-Analysis": {
    name: "PAM Matched Filter Receivers", area: "Signal processing", scene: "pam", see: "Received symbols drawn on top of each other. When noise closes the gaps, the receiver starts to confuse the four levels.", img: "pam.png", alt: "Bit error rate curves for 2-PAM and 4-PAM, theory against simulation", cv: 7,
    text: "2-PAM and 4-PAM receivers over a noisy channel. I built the Simulink models and compared their bit error rate with MATLAB.",
    tools: "Simulink, MATLAB", dates: "Mar 2026 – Jun 2026",
    points: ["Built Simulink models of 2-PAM and 4-PAM receivers and compared their BER with MATLAB results."],
  },
  "ghost-shift": {
    name: "Ghost Shift, a CPU Scheduling Game", area: "Software", scene: "ghost", see: "The game itself, playing on its own. The hunter is the CPU and goes to the ghost that the policy picks. Choose a policy.", img: "ghost.jpg", alt: "Ghost Shift title art: a haunted hotel at night", big: true, cv: 8,
    text: "Every ghost is a process and you are the CPU. Four scheduling policies, playable in the browser or on Windows.",
    tools: "C++, operating systems", dates: "Sep 2026 – Dec 2026",
    points: ["Developed a C++17 game for Windows that runs FCFS, SJF, SRTF and Priority scheduling."],
  },
  "integral-transforms-as-spectral-expansions": {
    name: "Integral Transforms", area: "Mathematics", lab: true, big: true, see: "Draw with your finger or mouse, or type a formula. The bright line is your signal, built again from its transform.", img: "transforms.jpg", alt: "Field lines and equipotentials around a charged disk",
    text: "Fourier, Laplace, Hankel and Mellin transforms derived from one formula, with an animated talk.",
    tools: "Python, Manim, partial differential equations", dates: "Sep 2026 – Dec 2026",
    points: ["Derived the Fourier, Laplace, Hankel and Mellin transforms from one formula and checked nine results numerically in Python."],
  },
  "Sensor-Signal-Conditioning-Circuit": {
    name: "Thermocouple Signal Conditioning", area: "Embedded and control", scene: "sensor", see: "A tiny, noisy sensor voltage is amplified, then filtered, until a controller can read it.", img: "sensor.jpg", alt: "Oscilloscope connected to the thermocouple circuit",
    text: "An analog circuit that amplifies and filters a K-type thermocouple signal to a 0–5 V output. I did the block diagram, simulation and documentation.",
    tools: "Simulink, Proteus, analog circuits", dates: "Spring 2026",
    points: ["Designed the block diagram and simulation of a circuit that amplifies and filters a K-type thermocouple signal to a 0 to 5 V output."],
  },
};

// Team projects that live in a teammate's account, so GitHub does not list them with mine. They come first.
const SHARED = [{
  id: "khatwa", known: true, team: true, onCv: true, cv: 0.5, created: "2026-12-25T21:50:53Z",
  name: "Khatwa, a Coach in Your Pocket", area: "Machine learning", scene: "khatwa", see: "Daily activities: real recordings from our phones and the real answers of our six-activity model. Exercises: our own recordings too, shown as the real result of every test window, mistakes last. All from people left out of training. Only the moving person and the count are drawn.", img: "khatwa.jpg", alt: "Opening slide of the 3D talk: six figures walk, jog, climb stairs up and down, sit and stand, each with a phone in the pocket, above the names of the four team members", big: true,
  text: "A phone in your pocket knows what you are doing: six daily activities and five exercises, with a coach that counts aloud. It was right in 94.6% of the windows from people left out of training. Only four people have been tested so far. I worked with Mohamed Tamer on collecting and preparing the data, training the model, and finding and fixing its mistakes. We also collected the exercise data together, and Mohamed added and tested the exercises.",
  tools: "Python, Java, Android, SVM, tree ensembles, Three.js", dates: "Fall 2026",
  points: ["With a teammate, collected and preprocessed phone sensor data, trained the classifier, and found and fixed its errors: macro-F1 of 0.935 on six activities, for people left out of training (four tested)."],
  url: "https://github.com/MohamedO6/khatwa", code: "Code of the talk and first app", more: ["https://github.com/MohamedO6/khatwa-coach-app", "Code of the coach app"], live: "https://khatwa-rouge.vercel.app", liveText: "Open the 3D talk",
}];

const API = `https://api.github.com/users/${ME.user}/repos?per_page=100&sort=created`;
const KEY = "repos-v1", FRESH = 2 * 60 * 1000;
const CONTROL = ["cv", "hide"]; // topics that steer the site and are not shown

const month = (iso) => new Date(iso).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
const caps = (s) => s.replace(/\b(fpga|uart|spi|i2c|usb|pcb|cpu|gpu|alu|risc|vga|pwm|adc|dac|dsp|fft|iot|ai|ml|api|rtl|vhdl|stm32|esp32|rtos|pid|rf|led|lcd|ble|can|ofdm|qam|ecg|cv|os)\b/gi, (w) => w.toUpperCase());
const human = (s) => caps(s.replace(/[-_]+/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase())).trim();
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

function area(r) {
  const t = [r.language || "", ...(r.topics || []), r.name].join(" ").toLowerCase();
  if (/verilog|vhdl|fpga|\brtl\b|pcb|processor/.test(t)) return "Hardware";
  if (/arduino|embedded|stm32|esp32|robot|control|motor|circuit|iot/.test(t)) return "Embedded and control";
  if (/matlab|dsp|signal|filter|audio|communication|modulation|antenna/.test(t)) return "Signal processing";
  return "Software";
}

export function toProject(r) {
  const topics = r.topics || [], k = KNOWN[r.name];
  const extra = topics.filter((t) => !CONTROL.includes(t));
  const desc = (r.description || "").trim();
  const from = month(r.created_at), to = month(r.pushed_at || r.created_at);
  const auto = {
    name: human(r.name), area: area(r), text: desc,
    tools: [r.language, ...extra.filter((t) => t !== (r.language || "").toLowerCase()).slice(0, 3).map((t) => caps(t.replace(/-/g, " ")))].filter(Boolean).join(", "),
    dates: from === to ? from : `${from} – ${to}`,
    points: desc ? [/[.!?]$/.test(desc) ? desc : desc + "."] : [],
  };
  return {
    ...auto, ...(k || {}), id: r.name, known: !!k, url: safeUrl(r.html_url), live: safeUrl(r.homepage),
    created: r.created_at, team: !!k, onCv: k ? k.cv != null : topics.includes("cv"),
  };
}

function clean(repos) {
  const mine = repos
    .filter((r) => !r.fork && !r.private && r.name !== ME.user && r.name.toLowerCase() !== ME.site && !(r.topics || []).includes("hide"))
    .map(toProject);
  return [...SHARED.map((p) => ({ ...p })), ...mine];
}

// Order: shared team projects, then repositories without hand-written details first (they are the newest work), then the known ones in the order above.
function order(list) {
  const rank = Object.keys(KNOWN), shared = (p) => SHARED.some((s) => s.id === p.id);
  return list.sort((a, b) => shared(b) - shared(a) || a.known - b.known || (a.known ? rank.indexOf(a.id) - rank.indexOf(b.id) : b.created.localeCompare(a.created)));
}

/** Reads GitHub now; falls back to the last good answer in this browser, then to the copy saved with the site. */
export async function loadProjects() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (saved && Date.now() - saved.at < FRESH) return { projects: order(clean(saved.repos)), source: "live", at: saved.at };
  try {
    const res = await fetch(API, { headers: { Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(res.status);
    const repos = (await res.json()).map(({ name, description, language, topics, homepage, html_url, created_at, pushed_at, fork, private: p }) =>
      ({ name, description, language, topics, homepage, html_url, created_at, pushed_at, fork, private: p }));
    const at = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify({ at, repos })); } catch {}
    return { projects: order(clean(repos)), source: "live", at };
  } catch {
    if (saved) return { projects: order(clean(saved.repos)), source: "saved", at: saved.at };
    const repos = await (await fetch("data/repos.json")).json();
    return { projects: order(clean(repos)), source: "saved", at: null };
  }
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
