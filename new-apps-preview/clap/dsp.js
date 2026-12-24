/* Listening to a clap and working out how long a room keeps it. */
export const BANDS = [125, 250, 500, 1000, 2000, 4000];

export function biquad(type, f, q, sr) { // plain cookbook filters
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q); let b;
  if (type === 'band') b = [a, 0, -a]; else if (type === 'low') b = [(1 - c) / 2, 1 - c, (1 - c) / 2]; else b = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const n = 1 + a; return [b[0] / n, b[1] / n, b[2] / n, -2 * c / n, (1 - a) / n];
}
export function filter(x, k, out = new Float32Array(x.length)) { let a = 0, b = 0, c = 0, d = 0; const [b0, b1, b2, a1, a2] = k; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * a + b2 * b - a1 * c - a2 * d; b = a; a = v; d = c; c = y; out[i] = y; } return out; }
const octave = (x, f, sr) => { const lo = f / Math.SQRT2, hi = Math.min(f * Math.SQRT2, sr * .47); let y = x; for (const q of [.5098, .6013, .9, 2.5629]) { y = filter(y, biquad('high', lo, q, sr)); y = filter(y, biquad('low', hi, q, sr)); } return y; };

/* one band of one clap: backwards sum of the energy, noise taken out, slope of the fall */
function decay(y, sr) {
  const step = Math.round(sr * .004), n = Math.floor(y.length / step), e = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * step; j < (i + 1) * step; j++) s += y[j] * y[j]; e[i] = s / step; }
  const tail = [...e.slice(Math.floor(n * .82))].sort((a, b) => a - b), noise = tail.reduce((a, b) => a + b, 0) / tail.length || 1e-20; let pk = 0; for (let i = 0; i < n; i++) if (e[i] > e[pk]) pk = i;
  const range = 10 * Math.log10(e[pk] / noise); if (range < 18) return { rt: null, range };
  let rt = 1, end = n, best = null;
  for (let pass = 0; pass < 5; pass++) { // stop where the fall meets the noise, and add back what was cut off
    const m = Math.max(2, Math.round(.02 / .004)); let k = pk + m; for (; k < n - m; k++) { let s = 0; for (let j = k; j < k + m; j++) s += e[j]; if (s / m < noise * (pass ? 3.2 : 4)) break; } end = Math.min(n, k); if (end - pk < 5) return { rt: null, range };
    const lvl = Math.max(0, (e[end - 1] + e[end - 2] + e[end - 3]) / 3 - noise), c = lvl * (rt / 13.8) / .004, E = new Float64Array(end); let s = c; for (let i = end - 1; i >= pk; i--) { s += Math.max(0, e[i] - noise); E[i] = s; }
    const top = E[pk], db = i => 10 * Math.log10(E[i] / top), fit = (a, b) => { let sx = 0, sy = 0, xx = 0, xy = 0, yy = 0, N = 0; for (let i = pk; i < end; i++) { const d = db(i); if (d > a) continue; if (d < b) break; const t = (i - pk) * .004; sx += t; sy += d; xx += t * t; xy += t * d; yy += d * d; N++; } if (N < 4) return null; const v = N * xx - sx * sx, m = (N * xy - sx * sy) / v, r = (N * xy - sx * sy) / Math.sqrt(v * (N * yy - sy * sy)); return m < 0 ? { rt: -60 / m, r2: r * r, N } : null; };
    best = (range > 42 && fit(-5, -35)) || (range > 31 && fit(-5, -25)) || fit(-4, Math.max(-20, -(range - 9))); if (!best) return { rt: null, range }; if (Math.abs(best.rt - rt) < .004) break; rt = best.rt;
  }
  return { rt: best.rt, range, r2: best.r2 };
}
export function measure(x, sr) { return BANDS.map(f => { const d = decay(octave(x, f, sr), sr); return d.rt && d.rt > .06 && d.rt < 12 && d.r2 > .9 ? d : { ...d, rt: null }; }); }
/* several claps: middle value per band; bands a clap can't fill borrow from the next one up */
export function combine(list) {
  const out = BANDS.map((_, b) => { const v = list.map(l => l[b].rt).filter(Boolean).sort((a, c) => a - c); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; }), sure = out.map(Boolean);
  if (!out.some(Boolean)) return null; for (let b = 4; b >= 0; b--) out[b] ??= out[b + 1]; for (let b = 1; b < 6; b++) out[b] ??= out[b - 1]; return { rt: out, sure };
}
export const middle = rt => (rt[2] + rt[3] + rt[4]) / 3;

/* ---------- pictures of sound: level by pitch and time ---------- */
export const ROWS = 48, COLS = 160;
const pitch = r => 90 * (9000 / 90) ** (r / (ROWS - 1));
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const u = i + k, v = u + l / 2, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
const N = 1024, HANN = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
export function column(x, at, sr) { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (x[at + i] || 0) * HANN[i]; fft(re, im); const o = new Float32Array(ROWS); for (let r = 0; r < ROWS; r++) { const f0 = pitch(r - .6) * N / sr, f1 = Math.max(f0 + 1, pitch(r + .6) * N / sr); let s = 0, k = 0; for (let i = Math.floor(f0); i <= Math.min(N / 2 - 1, Math.ceil(f1)); i++) { s += re[i] * re[i] + im[i] * im[i]; k++; } o[r] = 10 * Math.log10(s / k + 1e-9); } return o; }
export function picture(x, sr, span) { // rows by columns, 0 to 1, over `span` seconds, 50 dB deep
  const g = new Float32Array(ROWS * COLS), hop = span * sr / COLS; for (let c = 0; c < COLS; c++) { const v = column(x, Math.max(0, Math.round(c * hop - N * .3)), sr); for (let r = 0; r < ROWS; r++) g[r * COLS + c] = v[r]; }
  let m = -1e9; for (let r = 0; r < ROWS; r++) { let p = -1e9; for (let c = 0; c < 12; c++) p = Math.max(p, g[r * COLS + c]); m = Math.max(m, p); for (let c = 0; c < COLS; c++) g[r * COLS + c] -= p; } // every pitch from its own top, so the shape shows how it dies away
  const s = new Float32Array(g.length); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { let a = 0, w = 0; for (let i = -2; i <= 2; i++) for (let j = -6; j <= 6; j++) { const R = r + i, C = c + j; if (R < 0 || C < 0 || R >= ROWS || C >= COLS) continue; const k = Math.exp(-i * i / 3 - j * j / 11); a += g[R * COLS + C] * k; w += k; } s[r * COLS + c] = Math.max(0, Math.min(1, 1 + a / w / 50)); } return s;
}
export const at = (bands, r) => { const x = Math.log2(pitch(r) / 125), i = Math.max(0, Math.min(4, Math.floor(x))), k = Math.max(0, Math.min(1, x - i)); return bands[i] + (bands[i + 1] - bands[i]) * k; };

/* ---------- making a room's echo ---------- */
export function rand(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* rt: seconds per band, soak: square metres of "perfect sponge" per band, r: how far away the listener stands */
export function echo(rt, soak, volume, sr, seed = 5, r = 1.6) {
  const long = Math.min(4.5, Math.max(.25, Math.max(...rt) * 1.05)), n = Math.round(long * sr), out = new Float32Array(n), g = rand(seed), raw = new Float32Array(n); for (let i = 0; i < n; i++) raw[i] = g() + g() + g() - 1.5;
  const gap = Math.round(Math.min(.03, .0022 * Math.cbrt(volume)) * sr);
  BANDS.forEach((f, b) => { const y = octave(raw, f, sr), k = Math.exp(-6.9078 / (rt[b] * sr)); let v = 1, e = 0; for (let i = gap; i < n; i++) { const s = y[i] * v; y[i] = s; e += s * s; v *= k; } const want = 16 * Math.PI * r * r / Math.max(.5, soak[b]) * 1.414 * f / sr, q = Math.sqrt(want / (e || 1)) * .9; for (let i = gap; i < n; i++) { const up = Math.min(1, (i - gap) / (.004 * sr)); out[i] += y[i] * q * up; } });
  out[0] += 1; return out;
}
export function clapSound(sr, seed = 3) { const n = Math.round(.03 * sr), x = new Float32Array(n), g = rand(seed); for (let i = 0; i < n; i++) x[i] = (g() * 2 - 1) * Math.exp(-i / sr / .0035) * Math.min(1, i / (sr * .0004)); const y = filter(x, biquad('low', 5200, .6, sr)); return filter(y, biquad('high', 260, .7, sr)); }
export function convolve(x, h) { const L = x.length + h.length - 1; let n = 1; while (n < L) n <<= 1; const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); a.set(x); c.set(h); fft(a, b); fft(c, d); for (let i = 0; i < n; i++) { const r = a[i] * c[i] - b[i] * d[i], m = a[i] * d[i] + b[i] * c[i]; a[i] = r; b[i] = -m; } fft(a, b); const o = new Float32Array(L); for (let i = 0; i < L; i++) o[i] = a[i] / n; return o; }
export function pluck(sr) { // a slow broken chord on nylon strings
  const notes = [[0, 164.81], [.32, 246.94], [.64, 329.63], [.96, 392], [1.28, 493.88], [1.75, 440], [2.07, 329.63], [2.5, 220], [2.5, 329.63]], x = new Float32Array(Math.round(4.6 * sr)), g = rand(9);
  for (const [t, f] of notes) { const p = sr / f - .5, D = Math.floor(p), fr = p - D, buf = new Float32Array(D + 1), s = Math.round(t * sr); let lp = 0; for (let i = 0; i <= D; i++) { lp += ((g() * 2 - 1) - lp) * .45; buf[i] = lp; } let i = 0, prev = 0; for (let k = s; k < x.length; k++) { const a = buf[i], b = buf[(i + 1) % (D + 1)], v = a + (b - a) * fr; x[k] += v * .5 * Math.min(1, (x.length - k) / (sr * .3)); const o = (v + prev) * .5 * .9965; prev = v; buf[i] = o; i = (i + 1) % (D + 1); } } return x;
}

/* ---------- what soft things do (square metres of sponge added, per band) ---------- */
const area = (m2, a, under = [.02, .03, .04, .05, .05, .05]) => a.map((v, i) => m2 * Math.max(0, v - under[i]));
export const SOFT = {
  rug: { name: 'Thick rug', size: '3 by 2 m', max: 4, add: area(6, [.08, .24, .57, .69, .71, .73]) },
  curtain: { name: 'Heavy curtains', size: 'one window, wall to wall', max: 6, add: area(6.5, [.12, .3, .5, .63, .70, .73]) },
  sofa: { name: 'Fabric sofa', size: 'three seats', max: 3, add: area(4, [.49, .66, .80, .88, .82, .70], [0, 0, 0, 0, 0, 0]) },
  shelf: { name: 'Full bookshelf', size: '2 by 1 m of books', max: 6, add: area(2.4, [.3, .4, .4, .35, .3, .3], [0, 0, 0, 0, 0, 0]) },
  panel: { name: 'Wall panels', size: 'four, 5 cm rockwool', max: 8, add: area(2.9, [.22, .60, .92, .90, .88, .88]) },
  people: { name: 'People', size: 'each one counts', max: 12, add: [.25, .35, .42, .46, .5, .5] },
};
export const soakOf = (rt, V) => rt.map(t => .161 * V / t);
export function soften(rt, V, have) { return soakOf(rt, V).map((a, b) => .161 * V / (a + Object.entries(have).reduce((s, [k, n]) => s + SOFT[k].add[b] * n, 0))); }
