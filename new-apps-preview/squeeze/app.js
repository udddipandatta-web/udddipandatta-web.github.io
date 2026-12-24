import { Scene } from './scene.js';
import { place as makePlace, poses } from './planner.js';

const $ = id => document.getElementById(id), KEY = 'squeeze.v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };

/* ---------- things and places ---------- */
const KINDS = { sofa: ['Sofa', { w: 200, d: 88, h: 82 }], mattress: ['Mattress', { w: 190, d: 150, h: 20 }], fridge: ['Fridge', { w: 70, d: 72, h: 175 }], wardrobe: ['Wardrobe', { w: 120, d: 60, h: 195 }], table: ['Table', { w: 180, d: 90, h: 75 }], washer: ['Washer', { w: 60, d: 60, h: 85 }], box: ['Big box', { w: 100, d: 60, h: 60 }] };
const RANGE = { sofa: { w: [100, 300], d: [60, 120], h: [55, 110] }, mattress: { w: [180, 220], d: [70, 200], h: [8, 40] }, fridge: { w: [45, 100], d: [45, 90], h: [80, 210] }, wardrobe: { w: [50, 260], d: [30, 80], h: [120, 260] }, table: { w: [70, 280], d: [50, 130], h: [40, 110] }, washer: { w: [45, 80], d: [40, 80], h: [70, 110] }, box: { w: [30, 280], d: [20, 150], h: [20, 220] } };
const it = k => k === 'sofa' ? 'the sofa' : k === 'box' ? 'the box' : 'the ' + KINDS[k][0].toLowerCase();
const WAYS = { straight: ['Straight in', 'M6 24h16M42 24h16'], hall: ['Off a hall', ''], corner: ['Round a corner', ''], lift: ['In a lift', ''] };
const PIC = { straight: ['M4 28h16M44 28h16', 'M32 56V12M24 20l8-8 8 8'], hall: ['M4 26h26M54 26h6M4 52h56', 'M8 39h26q8 0 8-8V10M34 17l8-8 8 8'], corner: ['M4 26h26V4M4 52h52V4', 'M8 39h27q8 0 8-8V11M35 18l8-8 8 8'], lift: ['M22 32H10V6h44v26H42', 'M32 58V18M24 26l8-8 8 8'] };
const PF = { door: ['Door width', 55, 160], doorH: ['Door height', 170, 260], hall: ['Hall width', 60, 250], past: ['Hall goes on past the door', 0, 300], hall2: ['Hall after the corner', 60, 250], after: ['Corner to the door', 0, 400], ceil: ['Ceiling', 200, 400], cabW: ['Lift width', 70, 250], cabD: ['Lift depth', 70, 280], cabH: ['Lift height', 190, 300] };
const SHOW = { straight: ['door', 'doorH', 'ceil'], hall: ['door', 'hall', 'doorH', 'past', 'ceil'], corner: ['hall', 'hall2', 'door', 'after', 'doorH', 'ceil'], lift: ['door', 'doorH', 'cabW', 'cabD', 'cabH', 'ceil'] };
const base = () => ({ kind: 'sofa', t: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, { ...v[1] }])), way: 'hall', p: { door: 88, doorH: 205, hall: 105, past: 120, hall2: 105, after: 120, ceil: 275, cabW: 110, cabD: 140, cabH: 220, hinge: 'left' }, unit: 'cm' });
let S = base(); try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.kind in KINDS && d.p) { const b = base(); S = { ...b, ...d, p: { ...b.p, ...d.p }, t: { ...b.t, ...d.t } }; } } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const thing = () => { const t = { ...S.t[S.kind] }; if (S.kind === 'sofa') { t.arm = Math.min(t.h - 6, Math.max(48, t.h * .73)); t.back = Math.max(20, t.d * .29); } return t; }, way = () => ({ ...S.p, way: S.way });

/* ---------- words ---------- */
const len = v => { if (S.unit === 'cm') return `${Math.round(v)}\u00a0cm`; const n = Math.round(v / 2.54), f = Math.floor(n / 12), i = n % 12; return f && n >= 24 ? `${f}′${i ? ` ${i}″` : ''}` : `${n}″`; };
const small = v => S.unit === 'cm' ? (v < .9 ? 'under 1\u00a0cm' : `${Math.floor(v + .1)}\u00a0cm`) : (v < .7 ? 'under ¼″' : `${(Math.floor(v / 2.54 * 4) / 4).toString().replace('0.25', '¼').replace('0.5', '½').replace('0.75', '¾').replace('.25', '¼').replace('.5', '½').replace('.75', '¾')}″`);
const far = v => S.unit === 'cm' ? (v >= 95 ? `${(v / 100).toFixed(1).replace('.0', '')} m` : `${Math.round(v / 5) * 5} cm`) : `${Math.max(1, Math.round(v / 30.5))} ft`;
const HOLDS = { feet: { any: 'on its feet', fridge: 'upright', washer: 'upright', wardrobe: 'upright', box: 'the right way up' }, side: { any: 'on its long side', sofa: 'on its back', mattress: 'on its long edge', wardrobe: 'lying on its back' }, end: { any: 'standing on one end', mattress: 'standing on its short edge', wardrobe: 'on its narrow side' } };
const hold = id => HOLDS[id][S.kind] || HOLDS[id].any;
const FIRST = { feet: { any: 'Lift it on its feet, one person at each end.', fridge: 'Keep it upright and strap the door shut.', washer: 'Keep it upright. Drain the hose first.', wardrobe: 'Empty it, tape the doors, keep it upright.', box: 'Carry it the right way up, one person at each end.' }, side: { any: 'Tip it onto its long side.', sofa: 'Tip it onto its back.', mattress: 'Stand it on its long edge.', wardrobe: 'Empty it, tape the doors, lay it on its back.' }, end: { any: 'Stand it on one end.', sofa: 'Stand it on one end, arm to the floor.', mattress: 'Stand it up on its short edge.', wardrobe: 'Empty it, tape the doors, tip it onto its narrow side.' } };
function stepText(s, i, all) {
  const inn = S.way === 'lift' ? 'the lift' : 'the room', d = Math.round(Math.abs(s.deg) / 5) * 5, dir = s.deg > 0 ? 'to the left' : 'to the right', full = d > 330;
  if (s.k === 't') { const much = full ? 'all the way round' : `${d} degrees ${dir}`; return s.cm < 25 ? `Turn it ${much} on the spot.` : { out: `Turn it ${much} as you come up to the door.`, door: `Feed one end into the doorway and turn it ${much}.`, thru: `Turn it ${much} as it goes through the door.`, rest: `Keep turning, ${much}, as the back end comes through.`, in: `Turn it ${much} inside ${inn}.` }[s.at]; }
  return { out: S.way === 'straight' || S.way === 'lift' ? `Carry it ${far(s.cm)} to the door.` : `Carry it ${far(s.cm)} along the hall.`, door: i ? `Slide it ${far(s.cm)} further into the doorway.` : `Carry it ${far(s.cm)} into the doorway.`, thru: `Go straight through the door, ${far(s.cm)}.`, rest: `Bring the rest through, ${far(s.cm)}.`, in: `Carry it ${far(s.cm)} into ${inn}.` }[s.at];
}

/* ---------- asking ---------- */
let R = null, n = 0, busy = false, again = false, worker = null, planner = null, scene = null, helpNow = null, changed = 0;
try { worker = new Worker('worker.js', { type: 'module' }); worker.onmessage = e => got(e.data); worker.onerror = () => { worker = null; busy = false; ask(); }; } catch { worker = null; }
async function ask() {
  store(); if (busy) { again = true; return; } busy = true; again = false; const q = { n: ++n, p: way(), kind: S.kind, t: thing() };
  if (worker) worker.postMessage(q); else { planner ??= await import('./planner.js'); setTimeout(() => { const r = planner.check(q.p, q.kind, q.t); got({ n: q.n, r, q }); setTimeout(() => { if (n === q.n) got({ n: q.n, h: planner.help(q.p, q.kind, q.t, r.ok) }); }, 80); }, 20); }
}
function got(m) {
  if (m.r) { busy = false; R = m.r; helpNow = null; if (again) { ask(); } R.kind = S.kind; answer(); show(); } else if (m.h && m.n === n && !busy) { helpNow = m.h; answer(); }
}
function answer() {
  const big = $('big'), sub = $('sub'), g = R.near[R.tight][0][0], fix = []; big.dataset.ok = R.ok; const door = S.way === 'lift' ? 'the lift door' : 'the door', hi = R.all.every(a => a.no);
  if (R.ok) { big.textContent = g < 3 ? 'It goes in, just' : 'It goes in'; sub.textContent = `Carry it ${hold(R.id)}. ${small(g)[0].toUpperCase() + small(g).slice(1)} to spare at the tightest spot.`; }
  else { big.textContent = 'It won’t go'; const h = helpNow; sub.textContent = hi ? (R.all.every(a => a.no.over) ? `Too tall for ${door}, whichever way you turn it.` : `The ceiling is too low to stand it up, and it’s too tall for ${door} as it is.`) : R.path.length < 4 ? `Too big for the ${S.way === 'straight' || S.way === 'lift' ? 'landing' : 'hall'}, whichever way you turn it.` : `It sticks at ${R.path.at(-1)[1] < -20 && S.way === 'corner' ? 'the corner' : door}, even ${hold(R.id)}.`; }
  const h = helpNow; if (h && !R.ok) {
    if (h.hinge) fix.push(['Take the door off its hinges and it goes in.', () => S.p.hinge = 'off']);
    if (h.legs) fix.push([S.kind === 'table' ? 'Take the legs off and it goes in.' : 'Unscrew the feet, about 10 cm, and it goes in.', () => S.t[S.kind].h = S.kind === 'table' ? 40 : S.t[S.kind].h - 10, S.kind === 'table']);
    if (!fix.length && h.door) fix.push([`A ${len(h.door)} door would do it.`, null]); if (!fix.length && h.hall) fix.push([`A ${len(h.hall)} hall would do it.`, null]);
    if (h.long >= S.t[S.kind].w * .55 && S.kind !== 'fridge' && S.kind !== 'washer') fix.push([`The longest one this deep that goes in is ${len(h.long)}.`, null]); if (!fix.length) fix.push([S.kind === 'sofa' ? 'Look for one that comes apart, or measure a window.' : 'It has to come apart, or go in through a window.', null]);
  }
  $('fix').replaceChildren(...fix.slice(0, 3).map(([t, f, only]) => { const b = el('div', { className: 'fx' + (f && !only ? '' : ' say') }, el('span', { textContent: t })); if (f && !only) b.append(el('button', { type: 'button', textContent: 'Do that', onclick() { f(); controls(); touch(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } })); return b; }));
  $('how').hidden = !R.ok; if (R.ok) { const list = [{ text: FIRST[R.id][S.kind] || FIRST[R.id].any, u: 0 }, ...R.steps.map((s, i) => ({ text: stepText(s, i, R.steps), a: s.a }))]; if (R.id !== 'feet' && S.way !== 'lift' && S.kind !== 'mattress') list.push({ text: 'Set it back down.', end: true }); $('steps').replaceChildren(...list.map(s => { const b = el('button', { type: 'button', textContent: '', onclick() { playing = false; tm = s.end ? T.a + T.b : s.a !== undefined ? T.a + T.at[s.a] * T.b + .01 : 0; paint(); } }, el('span', { textContent: s.text })); b.s = s; return el('li', {}, b); })); }
  fitBig(); refit();
}

/* ---------- the move, in time ---------- */
let T = { a: 0, b: 1, c: 0, at: [0], total: 1 }, tm = 0, playing = false, axis = 'x', settle = null;
function show() {
  const P = R.path, at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + Math.abs(P[i][2] - P[i - 1][2]) * 1.1 + (R.near[i][0][0] < 8 ? 1.6 : 0)); const L = at.at(-1) || 1;
  const flat = R.id === 'feet'; T = { a: flat ? .5 : 1.2, b: Math.max(.6, L / 105), c: R.ok && S.way !== 'lift' ? (flat ? .5 : 1.2) : .5, at: at.map(v => v / L) }; T.total = T.a + T.b + T.c;
  const door = R.pl.door[1] + 6; let k = 0; P.forEach((q, i) => { if (Math.abs(q[1] - door) < Math.abs(P[k][1] - door)) k = i; }); const q = P[k][2] * Math.PI / 180; const sq = R.id === 'end' || S.kind === 'fridge' || S.kind === 'washer'; axis = sq ? (Math.abs(Math.sin(q)) > Math.abs(Math.cos(q)) ? 'x' : 'y') : 'x';
  landing(); if (scene) { scene.build(R.pl, way()); scene.put(S.kind, thing()); } if (performance.now() - changed < 700 || holding) { playing = false; tm = T.a + T.at[R.ok ? R.tight : P.length - 1] * T.b; } else { tm = 0; playing = !calm; if (calm) tm = T.a + T.at[R.ok ? R.tight : P.length - 1] * T.b; } paint();
}
// set it down so that it ends up lying clear of the walls
function landing() { settle = 0; if (R.id === 'feet' || S.way === 'lift') return; const e = R.path.at(-1), [a, b, c, d] = R.pl.room, t = thing(); for (const o of [0, 90, -90, 180]) { const an = (e[2] + o) * Math.PI / 180, hx = Math.abs(Math.cos(an)) * t.w / 2 + Math.abs(Math.sin(an)) * t.d / 2, hy = Math.abs(Math.sin(an)) * t.w / 2 + Math.abs(Math.cos(an)) * t.d / 2; const y = Math.max(e[1], b + hy + 6), x = clamp(e[0], a + hx + 6, c - hx - 6); if (y + hy < d) { const cost = Math.abs(o) / 3 + y - e[1] + Math.abs(x - e[0]); if (!settle || cost < settle.cost) settle = { o, x, y, cost }; } } }
function where() { // tm seconds -> position on the path
  const P = R.path, u = clamp((tm - T.a) / T.b, 0, 1); let i = 0; while (i < P.length - 2 && T.at[i + 1] <= u) i++; const j = Math.min(P.length - 1, i + 1), k = j === i ? 0 : clamp((u - T.at[i]) / (T.at[j] - T.at[i] || 1), 0, 1); return { i: k > .5 ? j : i, at: P[i].map((v, n) => v + (P[j][n] - v) * k) };
}
let lastH = 0; const refit = () => { const h = document.querySelector('.answer').offsetHeight; if (h !== lastH) { lastH = h; layout(); } };
let wide = 100, bw = [1, 2];
function fitBig() { const b = $('big'), w = $('sub').parentElement.clientWidth - 4; b.style.width = 'max-content'; b.style.fontStretch = '58%'; b.style.letterSpacing = '0'; const a = b.offsetWidth; b.style.fontStretch = '150%'; const c = b.offsetWidth; b.style.width = ''; bw = [58, clamp(58 + 92 * (w - a) / (c - a || 1), 58, 150)]; b.style.fontStretch = wide + '%'; }
function paint(dt = .016) {
  if (!R) return; const w = where(), tip = clamp(tm / T.a, 0, 1), down = clamp((tm - T.a - T.b) / T.c, 0, 1), mid = tm >= T.a && tm <= T.a + T.b, near = mid || tm > T.a ? (down > .15 ? null : R.near[w.i]) : null, g = near ? near[0][0] : 40, home = 'feet';
  const want = bw[0] + (bw[1] - bw[0]) * (R.ok ? clamp((g - 1) / 26, 0, 1) : tm < T.a ? 1 : clamp((g - 1) / 26, 0, 1) * .7); wide += (want - wide) * (calm ? 1 : Math.min(1, dt * 7)); $('big').style.fontStretch = wide.toFixed(1) + '%'; $('big').style.letterSpacing = -.03 * clamp((wide - 70) / 50, 0, 1) + 'em';
  const at = [...w.at]; let tp = tip; if (down > 0 && R.ok && settle) { const e = down * down * (3 - 2 * down); at[0] += (settle.x - at[0]) * e; at[1] += (settle.y - at[1]) * e; at[2] += settle.o * e; tp = 1 - down; }
  const stuck = !R.ok && down > 0 ? Math.sin(down * 26) * (1 - down) : 0, lift = Math.min(clamp(tm / T.a * 3 - 2, 0, 1), R.ok ? 1 - clamp(down * 2.5 - 1.5, 0, 1) : 1), hand = Math.min(clamp((tm - T.a + .35) / .35, 0, 1), R.ok && S.way !== 'lift' ? 1 - clamp(down * 6, 0, 1) : R.ok ? 1 - down : 1);
  if (scene) { scene.draw(dt, { at, hold: R.id, home, tip: tp, lift, shake: calm ? 0 : stuck, near: hand > .9 ? near : null, hand, axis }); tags(hand > .9 ? near : null); }
  const a = $('at'); if (document.activeElement !== a || !holdAt) a.value = tm / T.total * 1000; a.style.setProperty('--p', tm / T.total * 100 + '%'); let cur = 0; const btn = [...document.querySelectorAll('#steps button')]; btn.forEach((b, i) => { const s = b.s, st = s.end ? T.a + T.b : s.a !== undefined ? T.a + T.at[s.a] * T.b : 0; if (tm >= st) cur = i; }); btn.forEach((b, i) => b.setAttribute('aria-current', i === cur));
  $('go-i').setAttribute('d', playing ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 4l14 8-14 8z'); $('go').ariaLabel = playing ? 'Pause' : 'Play';
}
function tags(near) { const st = document.querySelector('.stage'), pos = []; for (const i of [0, 1]) { const t = $('g' + i), g = near?.[i]; t.hidden = !(g && g[0] < 40); if (t.hidden) continue; const v = small(g[0]); if (t.textContent !== v) t.textContent = v; const [x, y] = scene.screen((g[1][0] + g[2][0]) / 2, (g[1][1] + g[2][1]) / 2, 64), o = scene.screen(g[2][0] * 2 - g[1][0], g[2][1] * 2 - g[1][1], 64), w = t.offsetWidth, h = t.offsetHeight, dx = o[0] - x, dy = o[1] - y, l = Math.hypot(dx, dy) || 1; const X = clamp(x + dx / l * (w / 2 + 14) - w / 2, 8, st.clientWidth - w - 8), Y = clamp(y + dy / l * 24 - h / 2, 100, st.clientHeight - 70 - h); t.style.transform = `translate(${X}px,${Y}px)`; } }

/* ---------- controls ---------- */
let holding = false, holdAt = false, later; const touch = () => { changed = performance.now(); clearTimeout(later); ask(); later = setTimeout(function re() { if (holding || busy) return later = setTimeout(re, 200); if (R && !calm) { tm = 0; playing = true; } }, 950); };
addEventListener('pointerup', () => { holding = holdAt = false; }); addEventListener('pointercancel', () => { holding = holdAt = false; });
function slider(label, get, set, lo, hi) { const o = el('output'), i = el('input', { type: 'range', min: lo, max: hi, step: 1, value: clamp(get(), lo, hi) }), f = () => { o.textContent = len(+i.value); i.style.setProperty('--p', (i.value - lo) / (hi - lo) * 100 + '%'); i.ariaValueText = o.textContent; }; i.onpointerdown = () => holding = true; i.oninput = () => { set(+i.value); f(); touch(); }; f(); return el('label', { className: 'sl' }, el('span', { textContent: label }), o, i); }
let pics = {};
function controls() {
  $('unit').textContent = S.unit === 'cm' ? 'Use inches' : 'Use cm';
  $('things').replaceChildren(...Object.entries(KINDS).map(([k, [name]]) => { const b = el('button', { type: 'button', onclick() { S.kind = k; controls(); touch(); } }, el('img', { alt: '', src: pics[k] || 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=' }), name); b.setAttribute('aria-pressed', S.kind === k); return b; }));
  const t = S.t[S.kind], r = RANGE[S.kind], N = S.kind === 'mattress' ? ['Length', 'Width', 'Thickness'] : S.kind === 'sofa' || S.kind === 'table' ? ['Length', 'Depth', 'Height'] : ['Width', 'Depth', 'Height']; $('sizes').replaceChildren(...['w', 'd', 'h'].map((k, i) => slider(N[i], () => t[k], v => t[k] = v, ...r[k])));
  $('ways').replaceChildren(...Object.keys(WAYS).map(k => { const b = el('button', { type: 'button', onclick() { S.way = k; controls(); touch(); } }); b.innerHTML = `<svg viewBox="0 0 64 60" aria-hidden="true"><path class="w" d="${PIC[k][0]}"/><path class="a" d="${PIC[k][1]}"/></svg>${WAYS[k][0]}`; b.setAttribute('aria-pressed', S.way === k); return b; }));
  $('place').replaceChildren(...SHOW[S.way].map(k => slider(k === 'door' && S.way === 'lift' ? 'Lift door width' : k === 'doorH' && S.way === 'lift' ? 'Lift door height' : k === 'hall' && S.way === 'corner' ? 'Hall before the corner' : PF[k][0], () => S.p[k], v => S.p[k] = v, PF[k][1], PF[k][2])));
  $('hinge').hidden = S.way === 'lift'; document.querySelectorAll('[name=hinge]').forEach(i => { i.checked = i.value === S.p.hinge; i.onchange = () => { S.p.hinge = i.value; touch(); }; });
}
$('unit').onclick = () => { S.unit = S.unit === 'cm' ? 'in' : 'cm'; controls(); store(); if (R) { answer(); paint(); } };
$('go').onclick = () => { if (!R) return; if (playing) playing = false; else { if (tm >= T.total - .02) tm = 0; playing = true; } paint(); };
$('at').onpointerdown = () => holdAt = true; $('at').oninput = e => { playing = false; tm = e.target.value / 1000 * T.total; paint(); };
const cv = $('view'); let ptr = null; cv.onpointerdown = e => { ptr = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (ptr === null || !scene) return; scene.turn((ptr - e.clientX) * .006); ptr = e.clientX; }; cv.onpointerup = cv.onpointercancel = () => ptr = null;

/* ---------- go ---------- */
let last = 0; function frame(ts) { requestAnimationFrame(frame); if (document.hidden) { last = ts; return; } const dt = clamp((ts - last) / 1000, .001, .05); last = ts; if (!R) return; if (playing) { tm += dt; if (tm >= T.total) { tm = T.total; playing = false; } } paint(dt); }
function layout() { const st = document.querySelector('.stage'); if (!scene) return; const a = document.querySelector('.answer'); scene.size(st.clientWidth, st.clientHeight, st.clientWidth > 700 ? a.offsetTop + a.offsetHeight + 22 : a.offsetTop + a.offsetHeight + 14, st.clientWidth > 700 ? 90 : 62); if (R) { fitBig(); paint(); } }
controls(); ask(); document.fonts?.ready.then(() => R && fitBig());
Scene(cv, calm).then(s => { scene = s; pics = s.pictures(Object.keys(KINDS), 220); controls(); if (location.hash === '#debug') globalThis.dbg = { S, scene: s, get R() { return R; }, set(o) { Object.assign(S, o); controls(); touch(); }, at(u) { playing = false; tm = u * T.total; paint(); } }; if (R) show(); new ResizeObserver(layout).observe(document.querySelector('.stage')); layout(); requestAnimationFrame(frame); }).catch(e => { console.error(e); $('sub').textContent = 'The 3D view could not start on this device.'; });
