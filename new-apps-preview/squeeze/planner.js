/* Finds a way to carry a thing through a place. Everything is in centimetres.
   The thing's footprint is one or two convex shapes; the place is a list of convex walls.
   For every angle the walls are grown by the footprint, which turns the thing into a single point,
   and the point is then walked through (x, y, angle) one small step at a time. */
export const RES = 2.5, TURN = 3, HAND = 1;           // grid step, degrees per step, and the free room we insist on per side
const WALL = 12, LEAF = 4, rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/* ---------- places ---------- */
export function place(p, reach) {
  const walls = [], R = Math.max(220, reach + 70), w = p.door, T = 14; let box, start, room, cab = null, areas, doorY = 0, doorX = 0;
  if (p.way === 'hall' || p.way === 'straight') {
    const depth = p.way === 'hall' ? p.hall : reach + 40, S = p.way === 'hall' ? reach + 60 : Math.max(140, reach / 2 + 40), E = p.way === 'hall' ? w + p.past : w + Math.max(140, reach / 2 + 40), rx0 = Math.min(-150, w / 2 - reach / 2 - 60), rx1 = Math.max(w + 150, w / 2 + reach / 2 + 60);
    walls.push(rect(Math.min(rx0, -S) - T, 0, 0, WALL), rect(w, 0, Math.max(rx1, E) + T, WALL), rect(-S - T, -depth - T, E + T, -depth), rect(E, -depth - T, E + T, 0));
    if (p.way === 'straight') walls.push(rect(-S - T, -depth - T, -S, 0));
    room = [rx0, WALL, rx1, WALL + R]; areas = [[-S, -depth, E, 0], [0, 0, w, WALL], room]; box = [-S - 20, -depth, Math.max(rx1, E), WALL + R]; if (rx0 < box[0]) box[0] = rx0;
    start = p.way === 'hall' ? { x: -S + reach / 2, y: -depth / 2 } : { x: w / 2, y: -depth + reach / 2 + 10 };
  } else if (p.way === 'corner') {
    const a = p.hall, b = p.hall2, D = p.after, S = reach + 40, x0 = b / 2 - w / 2, rx0 = Math.min(b / 2 - 160, b / 2 - reach / 2 - 60), rx1 = b - rx0;
    walls.push(rect(-S - T, -a - T, b + T, -a), rect(b, -a - T, b + T, D + WALL), rect(-S - T, 0, 0, Math.max(D, 1)), rect(Math.min(rx0, 0) - T, D, x0, D + WALL), rect(x0 + w, D, Math.max(rx1, b) + T, D + WALL));
    room = [rx0, D + WALL, rx1, D + WALL + R]; areas = [[-S, -a, b, 0], [0, 0, b, D], [x0, D, x0 + w, D + WALL], room]; box = [Math.min(-S, rx0) - 20, -a, Math.max(rx1, b), D + WALL + R]; start = { x: -S + reach / 2, y: -a / 2 }; doorY = D; doorX = x0;
  } else {
    const S = Math.max(150, reach / 2 + 50), Y = reach + 40, cx = w / 2; walls.push(rect(cx - S - T, 0, 0, WALL), rect(w, 0, cx + S + T, WALL), rect(cx - S - T, -Y - T, cx + S + T, -Y), rect(cx - S - T, -Y, cx - S, 0), rect(cx + S, -Y, cx + S + T, 0));
    cab = [cx - p.cabW / 2, WALL, cx + p.cabW / 2, WALL + p.cabD]; walls.push(rect(cab[0] - T, WALL, cab[0], cab[3] + T), rect(cab[2], WALL, cab[2] + T, cab[3] + T), rect(cab[0] - T, cab[3], cab[2] + T, cab[3] + T));
    room = cab; areas = [[cx - S, -Y, cx + S, 0], [0, 0, w, WALL], cab]; box = [cx - S, -Y, cx + S, cab[3]]; start = { x: cx, y: -Y + reach / 2 + 10 };
  }
  if (p.way !== 'lift') { const [a, b, c, d] = room; walls.push(rect(a - T, b, a, d + T), rect(c, b, c + T, d + T), rect(a - T, d, c + T, d + T)); }
  let leaf = null; if (p.way !== 'lift' && p.hinge !== 'off') { // the open door, standing 100 degrees open inside the room
    const right = p.hinge === 'right', hx = right ? doorX + w : doorX, an = (right ? 80 : 100) * Math.PI / 180, ux = Math.cos(an), uy = Math.sin(an), s = right ? -1 : 1, n = [s * uy, -s * ux], y = doorY + WALL;
    leaf = [[hx, y], [hx + ux * w, y + uy * w], [hx + ux * w + n[0] * LEAF, y + uy * w + n[1] * LEAF], [hx + n[0] * LEAF, y + n[1] * LEAF]]; walls.push(leaf);
  }
  return { walls, areas, room, cab, box, start, leaf, door: [doorX, doorY, w] };
}

/* ---------- things ---------- */
// what: { w, d, h, arm, back } standing normally. Three ways to hold it: on its feet, on its long side, on one end.
export function poses(kind, t) {
  const c = (a, b) => rect(-a / 2, -b / 2, a / 2, b / 2), L = [];
  const feet = { id: 'feet', parts: [c(t.w, t.d)], high: t.h, reach: t.w }, side = { id: 'side', parts: [c(t.w, t.h)], high: t.d, reach: t.w }, end = { id: 'end', high: t.w, reach: Math.hypot(t.d, t.h), parts: kind === 'sofa' ? [rect(-t.h / 2, -t.d / 2, -t.h / 2 + t.arm, t.d / 2), rect(-t.h / 2, -t.d / 2, t.h / 2, -t.d / 2 + t.back)] : [c(t.h, t.d)] };
  if (kind === 'fridge' || kind === 'washer') L.push(feet); else if (kind === 'mattress') L.push(side, end); else L.push(feet, side, end);
  return L;
}
const spin = (P, a) => { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const grow = (P, m) => { const xs = P.map(q => q[0]), ys = P.map(q => q[1]), a = Math.min(...xs) - m, b = Math.max(...xs) + m, c = Math.min(...ys) - m, d = Math.max(...ys) + m; return a < b && c < d ? rect(a, c, b, d) : null; };
function hull(p) { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const f = q => { const o = []; for (const c of q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (c[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (c[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(c); } o.pop(); return o; }; return [...f(p), ...f([...p].reverse())]; }

/* ---------- the search ---------- */
export function solve(pl, pose, m, want = false, exact = false) {
  const parts = pose.parts.map(P => grow(P, m)); if (parts.some(p => !p)) return { ok: true };
  const [x0, y0, x1, y1] = pl.box, W = Math.ceil((x1 - x0) / RES) + 1, H = Math.ceil((y1 - y0) / RES) + 1, turnOnly180 = pose.parts.length === 1, A = (turnOnly180 ? 180 : 360) / TURN, N = W * H, bad = new Uint8Array(N * A), lowY = new Float32Array(A), hiY = new Float32Array(A), loX = new Float32Array(A), hiX = new Float32Array(A);
  for (let k = 0; k < A; k++) {
    const R = parts.map(P => spin(P, k * TURN * Math.PI / 180)), all = R.flat(); lowY[k] = Math.min(...all.map(q => q[1])); hiY[k] = Math.max(...all.map(q => q[1])); loX[k] = Math.min(...all.map(q => q[0])); hiX[k] = Math.max(...all.map(q => q[0]));
    for (const O of pl.walls) for (const P of R) {
      const h = hull(O.flatMap(o => P.map(q => [o[0] - q[0], o[1] - q[1]]))); let a = 1e9, b = -1e9; for (const q of h) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
      const j0 = Math.max(0, Math.ceil((a - y0) / RES)), j1 = Math.min(H - 1, Math.floor((b - y0) / RES));
      for (let j = j0; j <= j1; j++) { const y = y0 + j * RES; let l = 1e9, r = -1e9; for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; if ((p[1] <= y && q[1] >= y) || (q[1] <= y && p[1] >= y)) { if (Math.abs(p[1] - q[1]) < 1e-9) { l = Math.min(l, p[0], q[0]); r = Math.max(r, p[0], q[0]); } else { const x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); l = Math.min(l, x); r = Math.max(r, x); } } }
        const i0 = Math.max(0, Math.floor((l - x0) / RES + 1e-6) + 1), i1 = Math.min(W - 1, Math.ceil((r - x0) / RES - 1e-6) - 1); if (y > a + 1e-6 && y < b - 1e-6 && i1 >= i0) bad.fill(1, k * N + j * W + i0, k * N + j * W + i1 + 1); }
    }
  }
  const from = want ? new Int8Array(N * A).fill(-1) : null, q = new Int32Array(N * A); let head = 0, tail = 0;
  const si = Math.round((pl.start.x - x0) / RES), sj = Math.round((pl.start.y - y0) / RES);
  for (let k = 0; k < A; k++) for (const o of [0, 1, -1, 2, -2]) { const s = k * N + (sj + o) * W + si; if (!bad[s]) { bad[s] = 2; if (from) from[s] = 27; q[tail++] = s; break; } }
  if (!tail) return { ok: false, blocked: 'start', path: [] };
  const [ra, rb, rc, rd] = pl.room, lift = !!pl.cab, D = []; for (let c = 0; c < 27; c++) D.push([c % 3 - 1, (c / 3 | 0) % 3 - 1, (c / 9 | 0) - 1]);
  const ord = [...D.keys()].filter(c => c !== 13).sort((a, b) => D[a].reduce((s, v) => s + Math.abs(v), 0) - D[b].reduce((s, v) => s + Math.abs(v), 0));
  // two free spots can still have a wall corner between them: look at the move itself, but only close to a wall
  const by = n => { const k = n / N | 0; return bad[n - 1] === 1 || bad[n + 1] === 1 || bad[n - W] === 1 || bad[n + W] === 1 || bad[(k + 1) % A * N + n % N] === 1 || bad[(k + A - 1) % A * N + n % N] === 1; };
  const slides = (s, n, i, j, k, c) => { if (!by(s) && !by(n)) return true; const [dx, dy, dk] = D[c]; for (const f of dk ? [.5, .25, .75] : [.5]) if (clash(pl, pose, .25, x0 + (i + dx * f) * RES, y0 + (j + dy * f) * RES, (k + dk * f) * TURN)) return false; return true; };
  if (!want) ord.sort((a, b) => D[a][1] - D[b][1]); // a plain yes or no: always try deeper in first
  const quarter = 90 / TURN; let best = -1, bestV = -1e9, goal = -1;
  while (head < tail) {
    const s = want ? q[head++] : q[--tail], k = s / N | 0, r = s % N, j = r / W | 0, i = r % W, x = x0 + i * RES, y = y0 + j * RES;
    if (y + lowY[k] >= rb + (lift ? 0 : 12) && (lift ? y + hiY[k] <= rd : k % quarter === 0 && x + loX[k] > ra + 15 && x + hiX[k] < rc - 15)) { goal = s; break; }
    if (want) { const v = Math.min(y + lowY[k], rb) + Math.min(y, rb) * .3 - (y < rb ? Math.abs(x - pl.door[0] - pl.door[2] / 2) * .25 : 0); if (v > bestV) { bestV = v; best = s; } }
    for (const c of ord) { const [dx, dy, dk] = D[c], a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= W || b >= H) continue; let e = k + dk; if (e < 0) e += A; else if (e >= A) e -= A; const n = e * N + b * W + a; if (bad[n]) continue; if (exact && !slides(s, n, i, j, k, c)) continue; bad[n] = 2; if (from) from[n] = c; q[tail++] = n; }
  }
  if (!want) return { ok: goal >= 0 };
  const path = []; let s = goal >= 0 ? goal : best, turns = 0; const raw = [];
  while (from[s] !== 27) { const c = from[s]; raw.push([s, c]); const [dx, dy, dk] = D[c]; let k = (s / N | 0) - dk, r = s % N, j = (r / W | 0) - dy, i = r % W - dx; k = (k + A) % A; s = k * N + j * W + i; }
  let a = (s / N | 0) * TURN; const r0 = s % N; path.push([x0 + r0 % W * RES, y0 + (r0 / W | 0) * RES, a]);
  for (const [n, c] of raw.reverse()) { a += D[c][2] * TURN; const r = n % N; path.push([x0 + r % W * RES, y0 + (r / W | 0) * RES, a]); }
  return { ok: goal >= 0, path };
}

/* ---------- exact check of one position ---------- */
export function clash(pl, pose, m, x, y, deg) {
  for (const P of pose.parts) { const g = grow(P, m); if (!g) continue; const q = spin(g, deg * Math.PI / 180).map(v => [v[0] + x, v[1] + y]); for (const O of pl.walls) if (over(q, O)) return true; } return false;
}
function over(A, B) { for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0]; let mx = -1e9, mn = 1e9; for (const p of P) mx = Math.max(mx, p[0] * nx + p[1] * ny); for (const p of Q) mn = Math.min(mn, p[0] * nx + p[1] * ny); if (mn >= mx - 1e-6 * Math.hypot(nx, ny)) return false; let mx2 = -1e9, mn2 = 1e9; for (const p of Q) mx2 = Math.max(mx2, p[0] * nx + p[1] * ny); for (const p of P) mn2 = Math.min(mn2, p[0] * nx + p[1] * ny); if (mn2 >= mx2 - 1e-6 * Math.hypot(nx, ny)) return false; } return true; }

/* ---------- a path people could follow ---------- */
export function tidy(pl, pose, m, path) {
  const reach = pose.reach / 2, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.abs(b[2] - a[2]) * Math.PI / 180 * reach * .8, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const free = (a, b) => { const n = Math.ceil(len(a, b) / 1.5); for (let i = 1; i < n; i++) if (clash(pl, pose, m, ...mix(a, b, i / n))) return false; return true; };
  let p = path;
  const out = [p[0]]; let i = 0; while (i < p.length - 1) { let lo = i + 1, st = Math.min(p.length - 1 - i, 128); while (st >= 1) { const j = Math.min(p.length - 1, lo + st); if (j > lo && free(p[i], p[j])) lo = j; else st >>= 1; } out.push(p[lo]); i = lo; }
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const even = (p, s) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.round(len(p[i - 1], p[i]) / s)); for (let k = 1; k <= n; k++) o.push(mix(p[i - 1], p[i], k / n)); } return o; };
  p = even(out, 6);
  for (let t = 0; t < 160 && p.length > 4; t++) { let a = Math.floor(rnd() * p.length), b = Math.floor(rnd() * p.length); if (a > b) [a, b] = [b, a]; if (b - a < 3) continue; const n = Math.max(1, Math.round(len(p[a], p[b]) / 6)); if (n >= b - a) continue; if (free(p[a], p[b])) p.splice(a + 1, b - a - 1, ...Array.from({ length: n - 1 }, (_, i) => mix(p[a], p[b], (i + 1) / n))); }
  p = even(p, 4); for (let k = 0; k < 40; k++) for (let i = 1; i < p.length - 1; i++) { const q = p[i].map((v, j) => v * .3 + (p[i - 1][j] + p[i + 1][j]) * .35); if (!clash(pl, pose, m, ...q)) p[i] = q; }
  return p;
}

/* ---------- the whole question ---------- */
const fitsHigh = (p, pose, t) => { const top = p.way === 'lift' ? Math.min(p.doorH, p.cabH) : p.doorH; if (pose.high > top - 1) return { over: pose.high - top + 1 }; if (pose.id === 'end' && Math.hypot(t.w, Math.min(t.d, t.h)) > p.ceil) return { tip: Math.hypot(t.w, Math.min(t.d, t.h)) - p.ceil }; return null; };
export function spare(pl, pose) { // free room per side, to about 3 mm; negative means it is too big by that much
  let lo, hi; if (solve(pl, pose, HAND).ok) { lo = HAND; hi = 25; if (solve(pl, pose, hi).ok) return hi; } else { lo = -20; hi = HAND; if (!solve(pl, pose, lo).ok) return null; }
  while (hi - lo > (hi < HAND + .1 && lo < -4 ? 2 : .4)) { const m = (lo + hi) / 2; if (solve(pl, pose, m).ok) lo = m; else hi = m; } return lo;
}
/* nearest wall on one side, and nearest wall on the other */
function near(P, Q) { let b = [1e9]; const seg = (p, u, v, flip) => { const dx = v[0] - u[0], dy = v[1] - u[1], t = Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy || 1))), q = [u[0] + dx * t, u[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < b[0] - 1e-9) b = flip ? [d, q, p] : [d, p, q]; }; for (const p of P) Q.forEach((u, i) => seg(p, u, Q[(i + 1) % Q.length], false)); for (const p of Q) P.forEach((u, i) => seg(p, u, P[(i + 1) % P.length], true)); return b; }
export function gaps(pl, pose, [x, y, deg]) {
  const R = pose.parts.map(P => spin(P, deg * Math.PI / 180).map(v => [v[0] + x, v[1] + y])), all = []; for (const O of pl.walls) for (const P of R) { if (over(P, O)) { const c = P[0]; all.push([0, c, c]); } else all.push(near(P, O)); }
  all.sort((a, b) => a[0] - b[0]); const a = all[0], u = g => [(g[2][0] - g[1][0]) / (g[0] || 1), (g[2][1] - g[1][1]) / (g[0] || 1)], ua = u(a); return [a, all.find(g => { const v = u(g); return g !== a && v[0] * ua[0] + v[1] * ua[1] < -.4; }) || null];
}

/* ---------- words for the carriers ---------- */
export function steps(pl, pose, path, way) {
  if (path.length < 3) return []; const n = path.length, dist = [0]; for (let i = 1; i < n; i++) dist.push(dist[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const kind = path.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3); return Math.abs(path[b][2] - path[a][2]) > 5 ? 't' : 'm'; });
  let runs = []; for (let i = 0; i < n; i++) { const r = runs.at(-1); if (r && r.k === kind[i]) r.b = i; else runs.push({ k: kind[i], a: i, b: i }); }
  const turn = r => path[r.b][2] - path[Math.max(0, r.a - 1)][2], move = r => dist[r.b] - dist[Math.max(0, r.a - 1)];
  const join = () => { const o = []; for (const r of runs) { const p = o.at(-1); if (p && p.k === r.k && (r.k === 'm' || Math.sign(turn(p)) === Math.sign(turn(r)))) p.b = r.b; else o.push(r); } runs = o; };
  runs.forEach(r => { if (r.k === 't' && Math.abs(turn(r)) < 14) r.k = 'm'; }); join(); runs = runs.filter((r, i) => { if (r.k === 'm' && move(r) < 22 && runs.length > 1) { const p = runs[i - 1], q = runs[i + 1]; if (p) p.b = r.b; else if (q) q.a = r.a; return false; } return true; }); join();
  const wall = pl.door[1], half = i => { const R = pose.parts.flatMap(P => spin(P, path[i][2] * Math.PI / 180)).map(v => v[1] + path[i][1]); return [Math.min(...R), Math.max(...R)]; };
  return runs.map(r => { const [a0, a1] = half(r.a), [b0] = half(r.b), at = a0 >= wall + WALL - 3 ? 'in' : b0 >= wall + WALL - 3 && a1 <= wall + 14 ? 'thru' : b0 >= wall + WALL - 3 ? 'rest' : half(r.b)[1] > wall + 4 ? 'door' : 'out'; return { k: r.k, a: r.a, b: r.b, deg: turn(r), cm: move(r), at }; });
}

const clean = (pl, pose, P) => { for (let i = 1; i < P.length; i++) for (const f of [.25, .5, .75, 1]) if (clash(pl, pose, .1, ...P[i - 1].map((v, k) => v + (P[i][k] - v) * f))) return false; return true; };
export function check(p, kind, t, skip = [], depth = 0) {
  const res = []; for (const pose of poses(kind, t)) { const pl = place(p, pose.reach), h = fitsHigh(p, pose, t); res.push(h ? { id: pose.id, no: h, gap: null } : { id: pose.id, gap: skip.includes(pose.id) ? 0 : spare(pl, pose), pose, pl }); }
  const run = res.filter(r => r.gap !== null), good = run.filter(r => r.gap >= HAND), pick = good.find(r => r.gap >= 3) || good.sort((a, b) => b.gap - a.gap)[0] || run.sort((a, b) => b.gap - a.gap)[0] || null, pose = pick?.pose || poses(kind, t)[0], pl = pick?.pl || place(p, pose.reach); let ok = !!pick && pick.gap >= HAND;
  let path = null; if (pick) {
    const m = ok ? Math.max(HAND, pick.gap - .8) : HAND; let s = solve(pl, pose, m, true); if (ok && (!s.ok || !clean(pl, pose, s.path))) { s = solve(pl, pose, m, true, true); if (!s.ok && m > HAND) s = solve(pl, pose, HAND, true, true); if (!s.ok) { if (depth < 3) return check(p, kind, t, [...skip, pose.id], depth + 1); ok = false; } }
    if (s.path.length) { path = tidy(pl, pose, ok ? Math.max(.92, m - .4) : .3, s.path); if (!clean(pl, pose, path)) path = tidy(pl, pose, .1, s.path); if (!clean(pl, pose, path)) path = s.path; }
  }
  path ??= [[pl.start.x, pl.start.y, 0]]; const near = path.map(q => gaps(pl, pose, q)); let tight = 0; near.forEach((g, i) => { if (g[0][0] < near[tight][0][0]) tight = i; });
  return { ok, id: pose.id, gap: pick?.gap ?? null, high: pose.high, path, near, tight, steps: ok ? steps(pl, pose, path) : [], pl, all: res.map(({ id, gap, no }) => ({ id, gap, no })) };
}
const goes = (p, kind, t) => poses(kind, t).some(pose => !fitsHigh(p, pose, t) && solve(place(p, pose.reach), pose, HAND).ok);
const least = (lo, hi, ok, st = 1) => { if (!ok(hi)) return null; while (hi - lo > st) { const m = Math.round((lo + hi) / 2); if (ok(m)) hi = m; else lo = m; } return hi; };
export function help(p, kind, t, ok) { // what would change the answer
  const o = {}; if (p.way !== 'lift' && p.hinge !== 'off') o.hinge = goes({ ...p, hinge: 'off' }, kind, t);
  if ((kind === 'sofa' || kind === 'table') && t.h > 45) o.legs = goes(p, kind, { ...t, h: t.h - (kind === 'sofa' ? 10 : 0), ...(kind === 'table' ? { h: 8 } : { arm: t.arm - 10 }) });
  if (!ok) { o.door = least(p.door, 140, v => goes({ ...p, door: v }, kind, t)); if (p.way === 'hall' || p.way === 'corner') o.hall = least(p.hall, 220, v => goes({ ...p, hall: v }, kind, t)); }
  const g = v => goes(p, kind, { ...t, w: v }); let lo = 40, hi = 300; if (g(hi)) o.long = hi; else if (g(lo)) { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g(m)) lo = m; else hi = m; } o.long = lo; } return o;
}
