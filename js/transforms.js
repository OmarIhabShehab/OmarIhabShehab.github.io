// The mathematics of the transform lab: no drawing here.
// A signal is N + 1 samples over 10 units and is zero outside.
export const N = 500, LEN = 10, H = LEN / N;

/** Bessel function J0, by the rational approximations in Numerical Recipes. */
export function j0(x) {
  x = Math.abs(x);
  if (x < 8) {
    const y = x * x;
    return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 + y * -184.9052456))))) /
      (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y)))));
  }
  const z = 8 / x, y = z * z, a = x - 0.785398164;
  return Math.sqrt(0.636619772 / x) * (Math.cos(a) * (1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)))) -
    z * Math.sin(a) * (-0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)))));
}

const weight = (i) => (i === 0 || i === N ? 0.5 : 1);
const line = (x0, sigma) => ({
  forward(f, w) { let re = 0, im = 0; for (let i = 0; i <= N; i++) { if (!f[i]) continue; const x = x0 + i * H, a = weight(i) * f[i] * Math.exp(-sigma * x); re += a * Math.cos(w * x); im -= a * Math.sin(w * x); } return [re * H, im * H]; },
  back: (F, w, x) => (Math.exp(sigma * x) * (F[0] * Math.cos(w * x) - F[1] * Math.sin(w * x))) / Math.PI,
});
export const SIGMA = 0.1, MELLIN_C = 0.5;
export const KINDS = {
  Fourier: { x0: -5, v: "x", p: "\u03c9", out: "|F(\u03c9)|", max: 20, M: 200, mirror: true, say: "sine waves up to \u03c9 =", ...line(-5, 0) },
  Laplace: { x0: 0, v: "t", p: "\u03c9", out: "F(s)", max: 20, M: 200, plane: true, say: "the white line up to \u03c9 =", ...line(0, SIGMA) },
  Hankel: {
    x0: 0, v: "r", p: "k", out: "F(k)", max: 20, M: 200, signed: true, say: "ring waves up to k =",
    forward(f, k) { let s = 0; for (let i = 1; i <= N; i++) if (f[i]) s += weight(i) * f[i] * j0(k * i * H) * i * H; return [s * H, 0]; },
    back: (F, k, r) => F[0] * j0(k * r) * k,
  },
  Mellin: {
    x0: 0, v: "r", p: "\u03c4", out: "|F(\u00bd + i\u03c4)|", max: 40, M: 400, mirror: true, say: "powers of r up to \u03c4 =",
    // Exact for the straight pieces between samples, so the end at r = 0 is safe.
    forward(f, t) {
      const pow = (r, c) => { if (!r) return [0, 0]; const m = r ** c, a = t * Math.log(r); return [m * Math.cos(a), m * Math.sin(a)]; };
      const over = ([a, b], c) => { const d = c * c + t * t; return [(a * c + b * t) / d, (b * c - a * t) / d]; };
      let re = 0, im = 0, p0 = [0, 0], q0 = [0, 0];
      for (let i = 0; i < N; i++) {
        const r1 = (i + 1) * H, p1 = pow(r1, MELLIN_C), q1 = pow(r1, MELLIN_C + 1), b = (f[i + 1] - f[i]) / H, a = f[i] - b * i * H;
        if (f[i] || f[i + 1]) { const P = over([p1[0] - p0[0], p1[1] - p0[1]], MELLIN_C), Q = over([q1[0] - q0[0], q1[1] - q0[1]], MELLIN_C + 1); re += a * P[0] + b * Q[0]; im += a * P[1] + b * Q[1]; }
        p0 = p1; q0 = q1;
      }
      return [re, im];
    },
    back(F, t, r) { if (r < 0.03) return 0; const a = t * Math.log(r); return (r ** -MELLIN_C * (F[0] * Math.cos(a) + F[1] * Math.sin(a))) / Math.PI; },
  },
};

/** All values of the transform, for parameters 0 to max. */
export const transform = (kind, f) => { const k = KINDS[kind]; return Array.from({ length: k.M + 1 }, (_, m) => k.forward(f, (m * k.max) / k.M)); };

/** Adds the terms from index `from` up to `to` to the signal being rebuilt at the points xs. */
export function rebuild(kind, F, xs, sum, from, to) {
  const k = KINDS[kind], d = k.max / k.M;
  for (let m = from; m < to; m++) { const w = (m === 0 || m === k.M ? 0.5 : 1) * d; for (let j = 0; j < xs.length; j++) sum[j] += w * k.back(F[m], m * d, xs[j]); }
}

/** F(s) at any point of the plane, for the Laplace picture. */
export function laplaceAt(f, sigma, w) {
  const e = Math.exp(-sigma * H * 2), c = e * Math.cos(w * H * 2), s = -e * Math.sin(w * H * 2); let re = 0, im = 0;
  for (let i = N; i >= 0; i -= 2) { const a = re * c - im * s + f[i], b = re * s + im * c; re = a; im = b; }
  return [re * H * 2, im * H * 2];
}

/** Reads a formula such as "exp(-x^2) * sin(3x)" and returns a function of x. Nothing is executed as code. */
export function formula(text) {
  const src = text.toLowerCase().replace(/\s+/g, "").replace(/\*\*/g, "^").replace(/\u03c0/g, "pi").replace(/[\u2212\u2013]/g, "-").replace(/[\u00d7\u00b7]/g, "*");
  const tok = src.match(/\d*\.?\d+|[a-z]+|[-+*/^()|]/g) || []; if (!src || tok.join("") !== src) throw new Error("Use x, numbers, + - * / ^ and brackets.");
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, log: Math.log, sqrt: Math.sqrt, abs: Math.abs, sinc: (v) => (v ? Math.sin(v) / v : 1), j: j0, step: (v) => +(v >= 0), rect: (v) => +(Math.abs(v) <= 0.5), tri: (v) => Math.max(0, 1 - Math.abs(v)), sign: Math.sign };
  let i = 0; const eat = (t) => (tok[i] === t ? (i++, true) : false);
  const need = (t) => { if (!eat(t)) throw new Error(`A "${t}" is missing.`); };
  const sum = () => { let a = term(); for (;;) { if (eat("+")) { const l = a, r = term(); a = (x) => l(x) + r(x); } else if (eat("-")) { const l = a, r = term(); a = (x) => l(x) - r(x); } else return a; } };
  const term = () => { let a = sign(); for (;;) { if (eat("*")) { const l = a, r = sign(); a = (x) => l(x) * r(x); } else if (eat("/")) { const l = a, r = sign(); a = (x) => l(x) / r(x); } else if (tok[i] === "(" || /^[a-z\d.]/.test(tok[i] || "")) { const l = a, r = power(); a = (x) => l(x) * r(x); } else return a; } };
  const sign = () => { if (eat("-")) { const a = sign(); return (x) => -a(x); } eat("+"); return power(); };
  const power = () => { const a = atom(); if (!eat("^")) return a; const b = sign(); return (x) => a(x) ** b(x); };
  const atom = () => {
    const t = tok[i++]; if (t === undefined) throw new Error("The formula ends too early.");
    if (t === "(") { const a = sum(); need(")"); return a; }
    if (t === "|") { const a = sum(); need("|"); return (x) => Math.abs(a(x)); }
    if (/^[\d.]/.test(t)) { const v = +t; return () => v; }
    if (t === "x" || t === "t" || t === "r") return (x) => x;
    if (t === "pi") return () => Math.PI; if (t === "e") return () => Math.E;
    if (Object.hasOwn(FN, t)) { need("("); const a = sum(); need(")"); return (x) => FN[t](a(x)); }
    throw new Error(/^[a-z]/.test(t) ? `"${t}" is not known here.` : `"${t}" is in the wrong place.`);
  };
  const f = sum(); if (i < tok.length) throw new Error(`"${tok[i]}" is in the wrong place.`);
  return f;
}
