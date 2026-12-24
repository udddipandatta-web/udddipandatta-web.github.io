import { sun, zone, moment, toRoom, windowsOf, lit, floorSun, pieceSun, stretches, CITIES } from './sun.js';
import { Scene, SIZE } from './scene.js';

const $ = id => document.getElementById(id), KEY = 'sunpatch.v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- state ---------- */
const now = new Date(), YEAR = now.getFullYear(), doy = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5);
const TODAY = Math.min(364, doy(now));
const defRoom = () => ({ city: CITIES[0].slice(), facing: 168, w: 4.2, d: 3.9, h: 2.8, win: { w: 2.2, h: 1.6, sill: .7 }, second: 'none', shade: .4, block: { on: false, far: 12, up: 3 }, items: { bed: { x: 1.02, z: 2.72, r: 3 }, desk: { x: 3.32, z: .78, r: 2 }, plant: { x: .42, z: .45, r: 0 } } });
let room = defRoom(), saved = [], fresh = true;
try { const mine = Intl.DateTimeFormat().resolvedOptions().timeZone.replace('Calcutta', 'Kolkata'), c = CITIES.find(c => c[3] === mine); if (c) room.city = c.slice(); } catch {}
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.room?.city) { room = { ...defRoom(), ...d.room }; saved = d.saved || []; fresh = false; } } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ room, saved })); } catch {} };
let day = TODAY, hour = 9, sel = null, scene, wins = windowsOf(room), offs = {}, plan = [], patch = null, spots = {}, touched = false;

/* ---------- words ---------- */
const clock = h => { const m = Math.round(h * 60), H = Math.floor(m / 60) % 24, M = m % 60; if (!M && H === 12) return 'noon'; return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const r5 = h => Math.round(h * 12) / 12;
const span = ([a, b]) => { a = clock(r5(a)); b = clock(r5(b)); return a.slice(-2) === b.slice(-2) && a !== 'noon' && b !== 'noon' ? `${a.slice(0, -3)} to ${b}` : `${a} to ${b}`; };
const dur = h => { const m = Math.round(h * 12) * 5, H = Math.floor(m / 60), M = m % 60; return [H && `${H} h`, (M || !H) && `${M} min`].filter(Boolean).join(' '); };
const dateOf = d => new Date(Date.UTC(YEAR, 0, 1 + d)), dateText = d => dateOf(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], faceName = a => NAMES[Math.round(a / 45) % 8];
const total = a => a.reduce((s, x) => s + x[1] - x[0], 0), list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

/* ---------- sums ---------- */
const sunAt = (d, h, rm = room, cache = offs) => sun(moment(YEAR, d, h, rm.city[3], cache), rm.city[1], rm.city[2]);
const dirAt = (d, h, rm = room, cache) => toRoom(sunAt(d, h, rm, cache), rm.facing);
const MIN = .12; // square metres: less than this is a sliver, not a patch
const hoursOn = d => stretches(h => floorSun(room, wins, dirAt(d, h), 10) > MIN);
const pieceOn = (id, d) => stretches(h => pieceSun(room, wins, room.items[id], SIZE[id], dirAt(d, h)) >= .2);
function monthly(rm) { const w = windowsOf(rm), c = {}; return Array.from({ length: 12 }, (_, m) => { let n = 0; const d = Math.round(m * 30.4 + 15); for (let h = 4; h <= 21; h += .25) if (floorSun(rm, w, dirAt(d, h, rm, c), 7) > MIN) n++; return n / 4; }); }

function rebuild() { wins = windowsOf(room); offs = {}; keepIn(); scene?.build(room); scene?.furniture(room.items); drawYear(); roomName(); think(); }
function think() {
  plan = hoursOn(day); spots = {}; const big = $('big'), sub = $('sub'), t = total(plan), where = `${dateText(day)}, ${room.city[0]}`;
  if (plan.length) {
    big.textContent = plan.length > 2 ? `Sun on and off till ${clock(r5(plan.at(-1)[1]))}` : `Sun ${plan.map(span).join(', then ')}`; sub.textContent = `${dur(t)} on the floor. ${where}`;
  } else {
    big.textContent = 'No sun on the floor'; let n = null; for (let i = 1; i < 366; i += 2) if (hoursOn((day + i) % 365).length) { n = (day + i) % 365; break; }
    sub.textContent = n === null ? `Not on any day of the year. ${where}` : `Next from about ${dateText(n)}. ${where}`;
  }
  const d = Math.round(day); $('yt').textContent = day === TODAY ? 'The whole year' : dateText(day); $('today').hidden = day === TODAY; $('date').value = d; $('date').ariaValueText = dateText(d);
  facts(); drawRibbon(); tick(); store();
}
function facts() {
  const m = room.months ??= monthly(room), best = m.indexOf(Math.max(...m)), worst = m.indexOf(Math.min(...m)), mn = i => new Date(Date.UTC(2026, i, 1)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  $('facts').textContent = Math.max(...m) < .25 ? 'This room never gets direct sun on the floor. Cool in summer, but plan on lamps.' : m[best] - m[worst] < .5 ? `About ${dur(m[best])} of sun every day, all year.` : `Sunniest in ${mn(best)}, about ${dur(m[best])} a day. ${m[worst] < .25 ? `None in ${mn(worst)}.` : `Down to ${dur(m[worst])} in ${mn(worst)}.`}`;
}

/* ---------- the two pictures ---------- */
const DAY0 = 4, DAY1 = 21;
const skyAt = alt => { const st = [[-14, [13, 30, 82]], [-6, [38, 72, 158]], [0, [104, 158, 224]], [8, [106, 190, 246]], [40, [84, 180, 246]]]; let i = 0; while (i < st.length - 2 && alt > st[i + 1][0]) i++; const k = clamp((alt - st[i][0]) / (st[i + 1][0] - st[i][0]), 0, 1); return st[i][1].map((v, j) => Math.round(v + (st[i + 1][1][j] - v) * k)); };
function fit(c) { const q = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * q)) c.width = Math.round(w * q); if (c.height !== Math.round(h * q)) c.height = Math.round(h * q); const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); return [g, w, h]; }
function drawRibbon() {
  const [g, w, h] = fit($('ribbon')), n = Math.round(w / 2); let max = .1; const v = [];
  for (let i = 0; i <= n; i++) { const t = DAY0 + (DAY1 - DAY0) * i / n, s = sunAt(day, t), a = floorSun(room, wins, toRoom(s, room.facing), 16); v.push([s.alt, a]); max = Math.max(max, a); }
  v.forEach(([alt], i) => { g.fillStyle = `rgb(${skyAt(alt)})`; g.fillRect(i / n * w - 1.5, 0, 3.5, h); });
  max = Math.max(max, room.w * room.d * .3); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h); v.forEach(([, a], i) => g.lineTo(i / n * w, h - Math.min(1, a / max) * (h - 12))); g.lineTo(w, h); g.fill();
  g.font = '600 13px Gabarito'; g.textAlign = 'center'; for (let t = 6; t <= 18; t += 3) { const x = (t - DAY0) / (DAY1 - DAY0) * w, i = Math.round((t - DAY0) / (DAY1 - DAY0) * n), under = Math.min(1, v[i][1] / max) * (h - 12) > 14; g.fillStyle = under || v[i][0] > -4 ? '#101a33' : '#fff'; g.fillText(t === 12 ? 'noon' : t < 12 ? t + ' am' : t - 12 + ' pm', x, h - 6); }
}
let yearImg = null;
function drawYear() {
  delete room.months; const W = 122, H = 68, c = el('canvas', { width: W, height: H }), g = c.getContext('2d'), im = g.createImageData(W, H), full = room.w * room.d * .28;
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) {
    const d = Math.min(364, i * 3 + 1), t = DAY0 + (DAY1 - DAY0) * (j + .5) / H, s = sunAt(d, t), a = floorSun(room, wins, toRoom(s, room.facing), 13);
    let q = skyAt(s.alt); if (a > .03) { const k = Math.min(1, clamp(a / MIN, 0, 1) * .5 + .5 * a / full); q = q.map((v, n) => v + ([255, 255, 255][n] - v) * k); }
    im.data.set([...q, 255], (j * W + i) * 4);
  }
  g.putImageData(im, 0, 0); yearImg = c; markYear();
}
function markYear() {
  if (!yearImg) return; const [g, w, h] = fit($('year')); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(yearImg, 0, 0, w, h);
  const x = (day + .5) / 365 * w, y = (hour - DAY0) / (DAY1 - DAY0) * h; g.strokeStyle = '#101a33'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(clamp(x, 11, w - 11), clamp(y, 11, h - 11), 9, 0, 7); g.fill(); g.lineWidth = 3; g.stroke();
}

/* ---------- one moment ---------- */
let S = { alt: 0, az: 0 }, dir = [0, 1, 0], sky = '#5bb8f5';
const FURN = Object.keys(SIZE);
const inside = (x, z, pad) => Object.entries(room.items).some(([id, t]) => { if (id === 'rug') return false; const s = SIZE[id], w = t.r % 2 ? s.d : s.w, d = t.r % 2 ? s.w : s.d; return Math.abs(x - t.x) < w / 2 + pad && Math.abs(z - t.z) < d / 2 + pad; });
function tick() {
  S = sunAt(day, hour); dir = toRoom(S, room.facing); const q = skyAt(S.alt); sky = `rgb(${q})`;
  const st = document.querySelector('.stage'); st.style.background = sky; st.style.setProperty('--on-sky', q[1] < 128 ? '#fff' : '#101a33'); document.querySelector('meta[name=theme-color]').content = '#' + q.map(v => v.toString(16).padStart(2, '0')).join('');
  // the patch: middle of everything lit, and the best place in it for a cat
  let n = 0, sx = 0, sz = 0; const N = 18, cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i + .5) / N * room.w, z = (j + .5) / N * room.d; if (lit(room, wins, [x, .01, z], dir)) { n++; sx += x; sz += z; if (x > .32 && z > .32 && x < room.w - .32 && z < room.d - .32 && !inside(x, z, .24)) cells.push([x, z]); } }
  patch = n ? { x: sx / n, z: sz / n, area: n / N / N * room.w * room.d } : null;
  if (scene) {
    scene.shafts(dir, S.alt > .5 ? .085 * clamp(S.alt / 8, 0, 1) : 0); const c = scene.C;
    let goal = null;
    if (cells.length) { const cx = cells.reduce((a, q) => a + q[0], 0) / cells.length, cz = cells.reduce((a, q) => a + q[1], 0) / cells.length; const b = cells.reduce((a, q) => Math.hypot(q[0] - cx, q[1] - cz) < Math.hypot(a[0] - cx, a[1] - cz) ? q : a); goal = [b[0], 0, b[1], 'curl']; }
    else for (const id of ['bed', 'sofa', 'rug']) if (room.items[id] && (S.alt < 3 || patch || id !== 'bed')) { const t = room.items[id], a = t.r * Math.PI / 2, o = id === 'bed' ? .55 : 0; goal = [t.x + Math.sin(a) * o, id === 'bed' ? .6 : id === 'sofa' ? .5 : .02, t.z - Math.cos(a) * o * -1, 'curl']; break; }
    if (!goal) { const x = clamp(room.w / 2, .4, room.w - .4); goal = [x, 0, .75, 'sit']; for (let k = 0; k < 9 && inside(goal[0], goal[2], .2); k++) goal[0] = .5 + (room.w - 1) * k / 8; }
    if (Math.hypot(goal[0] - c.to.x, goal[2] - c.to.z) > .16 || goal[3] !== c.want || goal[1] !== c.to.y) scene.catGoal(goal[0], goal[1], goal[2], goal[3], goal[3] === 'sit' ? Math.PI : .35);
  }
  const w = $('ribbon').clientWidth, x = (hour - DAY0) / (DAY1 - DAY0) * w, at = $('at'); at.textContent = clock(hour); const hw = at.offsetWidth / 2; at.style.left = clamp(x, hw, w - hw) + 'px'; $('time').value = hour * 60; $('time').ariaValueText = clock(hour);
  markYear(); tag();
}

/* ---------- furniture ---------- */
const PLURAL = { bed: 'Bed', sofa: 'Sofa', desk: 'Desk', plant: 'Plant', rug: 'Rug' };
function keepIn() { for (const id in room.items) { const t = room.items[id], s = SIZE[id], w = (t.r % 2 ? s.d : s.w) / 2 + .03, d = (t.r % 2 ? s.w : s.d) / 2 + .03; t.x = w * 2 > room.w ? room.w / 2 : clamp(t.x, w, room.w - w); t.z = d * 2 > room.d ? room.d / 2 : clamp(t.z, d, room.d - d); } }
function tagText(id) {
  const on = spots[id] ??= pieceOn(id, day), t = total(on), when = list(on.map(span));
  if (id === 'plant') { const kind = t >= 6 ? 'Cactus, basil and chillies will love it.' : t >= 4 ? 'Good for aloe, mint and hibiscus.' : t >= 1.5 ? 'Good for money plant, monstera and palms.' : 'Pick a snake plant or a peace lily.'; return `${t ? dur(t) + ' of sun today.' : 'No direct sun here today.'} ${kind}`; }
  if (!t) return id === 'desk' ? 'No sun on the desk today, so no glare.' : `No sun on the ${id} today.`;
  if (id === 'desk') return `Glare on the desk from ${when}.`;
  if (id === 'bed') return on[0][0] < 9 ? `Sun on the bed from ${when}. A free alarm clock.` : `Sun on the bed from ${when}.`;
  if (id === 'rug') return `Sun on the rug from ${when}. Dark dyes fade first.`;
  return `Sun on the ${id} from ${when}.`;
}
function tag() {
  const t = $('tag'); if (!sel || !room.items[sel.id] || sel.drag || !scene) { t.hidden = true; return; }
  $('tag-t').textContent = tagText(sel.id); t.hidden = false; place();
}
function place() { const t = $('tag'); if (t.hidden) return; const i = room.items[sel.id], st = document.querySelector('.stage'), [x, y] = scene.screen(i.x, SIZE[sel.id].h + .5, i.z), w = t.offsetWidth, h = t.offsetHeight; t.style.transform = `translate(${clamp(x - w / 2, 12, st.clientWidth - w - 12)}px,${clamp(y - h, 56, st.clientHeight - h - 12)}px)`; }
$('turn').onclick = () => { const t = room.items[sel.id]; t.r = (t.r + 1) % 4; if (!t.r) t.r = 4; keepIn(); moved(); };
$('away').onclick = () => { delete room.items[sel.id]; sel = null; scene.furniture(room.items); put(); moved(); };
function moved() { spots = {}; scene.furniture(room.items); tick(); store(); }
function put() {
  $('put').replaceChildren(...FURN.map(id => { const b = el('button', { type: 'button', textContent: PLURAL[id], onclick() {
    if (room.items[id]) { delete room.items[id]; if (sel?.id === id) sel = null; }
    else { let best = null; for (let x = .5; x < room.w; x += .25) for (let z = .5; z < room.d; z += .25) { const s = SIZE[id]; if (x < s.w / 2 || z < s.d / 2 || x > room.w - s.w / 2 || z > room.d - s.d / 2) continue; const q = Math.min(3, ...Object.values(room.items).map(t => Math.hypot(t.x - x, t.z - z))); if (!best || q > best[2]) best = [x, z, q]; } room.items[id] = { x: best?.[0] ?? room.w / 2, z: best?.[1] ?? room.d / 2, r: 0 }; keepIn(); sel = { id }; }
    put(); moved();
  } }); b.setAttribute('aria-pressed', !!room.items[id]); return b; }));
}

/* ---------- touch ---------- */
const cv = $('room'); let ptr = null;
const xy = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
cv.addEventListener('pointerdown', e => { if (!scene || ptr) return; tour = null; const [x, y] = xy(e), id = scene.hit(x, y), f = scene.floorAt(x, y); ptr = { id, x, y, px: x, go: false, pid: e.pointerId, off: id && room.items[id] && f ? [room.items[id].x - f.x, room.items[id].z - f.z] : null }; if (ptr.off) { cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('touchmove', e => { if (ptr?.off) e.preventDefault(); }, { passive: false }); cv.addEventListener('touchstart', e => { if (ptr?.off) e.preventDefault(); }, { passive: false });
cv.addEventListener('pointermove', e => {
  const [x, y] = xy(e); if (!ptr) { if (scene && e.pointerType === 'mouse') cv.style.cursor = scene.hit(x, y) ? 'grab' : 'default'; return; }
  if (e.pointerId !== ptr.pid) return; if (!ptr.go && Math.hypot(x - ptr.x, y - ptr.y) < 6) return; ptr.go = true;
  if (ptr.off) { const f = scene.floorAt(x, y); if (!f) return; const t = room.items[ptr.id]; t.x = f.x + ptr.off[0]; t.z = f.z + ptr.off[1]; keepIn(); sel = { id: ptr.id, drag: true }; spots = {}; scene.furniture(room.items); tick(); }
  else { scene.turn((ptr.px - x) * .006); ptr.px = x; if (!cv.hasPointerCapture(e.pointerId)) try { cv.setPointerCapture(e.pointerId); } catch {} }
});
const up = e => { if (!ptr || e.pointerId !== ptr.pid) return; const p = ptr; ptr = null; if (!p.go && e.type === 'pointerup') { if (p.id === 'cat') { const c = scene.C; if (c.pose === 'curl') { c.want = 'sit'; c.look = scene.yaw; clearTimeout(up.t); up.t = setTimeout(() => { c.want = 'curl'; c.look = .35; c.to.x += 1; tick(); }, 2600); } } else sel = p.id ? (sel?.id === p.id ? null : { id: p.id }) : null; } else if (sel) sel.drag = false; tag(); store(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
$('time').oninput = e => { tour = null; hour = e.target.value / 60; tick(); };
const yc = $('year'), pick = e => { const b = yc.getBoundingClientRect(); const d = clamp(Math.round((e.clientX - b.left) / b.width * 365), 0, 364); hour = clamp(DAY0 + (e.clientY - b.top) / b.height * (DAY1 - DAY0), DAY0, DAY1); hour = r5(hour); if (d !== day) { day = d; think(); } else tick(); };
yc.onpointerdown = e => { tour = null; yc.setPointerCapture(e.pointerId); pick(e); }; yc.onpointermove = e => { if (yc.hasPointerCapture(e.pointerId)) pick(e); };
$('date').oninput = e => { day = +e.target.value; think(); }; $('today').onclick = () => { day = TODAY; think(); };

/* ---------- the room sheet ---------- */
const sheet = d => { d.showModal(); d.onclick = e => { if (e.target === d) d.close(); }; }, fill = i => i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%');
const roomName = () => { $('room-name').textContent = `Window looks ${faceName(room.facing)}, ${room.w.toFixed(1)} by ${room.d.toFixed(1)} m, ${room.city[0]}`; };
$('city').append(...CITIES.map((c, i) => el('option', { value: i, textContent: c[0] })));
const m1 = v => v.toFixed(1) + ' m', FIELDS = [['w', () => room.w, v => room.w = v, m1], ['d', () => room.d, v => room.d = v, m1], ['ww', () => room.win.w, v => room.win.w = v, m1], ['wh', () => room.win.h, v => room.win.h = v, m1], ['ws', () => room.win.sill, v => room.win.sill = v, v => v ? m1(v) : 'on the floor'], ['sh', () => room.shade, v => room.shade = v, v => v ? m1(v) + ' deep' : 'none'], ['bf', () => room.block.far, v => room.block.far = v, v => v + ' m'], ['bu', () => room.block.up, v => room.block.up = v, v => String(v)]];
let later; const soon = () => { clearTimeout(later); later = setTimeout(rebuild, 90); };
function drawSetup() {
  for (const [id, get, , text] of FIELDS) { $(id).value = get(); $(id + '-o').textContent = text(get()); fill($(id)); }
  $('city').value = CITIES.findIndex(c => c[0] === room.city[0]); document.querySelector(`[name=second][value=${room.second}]`).checked = true; document.querySelector(`[name=block][value="${+room.block.on}"]`).checked = true; $('block-f').hidden = !room.block.on; dial();
}
for (const [id, , set] of FIELDS) $(id).oninput = e => { set(+e.target.value); drawSetup(); soon(); };
$('city').onchange = e => { room.city = CITIES[e.target.value].slice(); soon(); };
document.querySelectorAll('[name=second]').forEach(i => i.onchange = () => { room.second = i.value; soon(); }); document.querySelectorAll('[name=block]').forEach(i => i.onchange = () => { room.block.on = i.value === '1'; drawSetup(); soon(); });
const D = $('dial');
D.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="#123f9e"/>${Array.from({ length: 24 }, (_, i) => `<line y1="-94" y2="${i % 6 ? -87 : -80}" stroke="#fff" stroke-width="${i % 6 ? 1.5 : 3}" transform="rotate(${i * 15})"/>`).join('')}${[['N', 0, -62], ['E', 69, 7], ['S', 0, 76], ['W', -69, 7]].map(([t, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="19" font-weight="700" fill="#fff" font-family="Gabarito">${t}</text>`).join('')}<g id="needle"><path d="M0 0-30-50A58 58 0 0 1 30-50z" fill="#ffd21f"/><rect x="-18" y="-14" width="36" height="28" rx="3" fill="#f6fbff"/><path d="M-12-14h24" stroke="#101a33" stroke-width="5"/></g></svg>`;
function dial() { $('needle').setAttribute('transform', `rotate(${room.facing})`); const n = faceName(room.facing); $('face').textContent = n[0].toUpperCase() + n.slice(1); D.setAttribute('aria-valuenow', Math.round(room.facing)); D.setAttribute('aria-valuetext', n); }
const setFace = a => { room.facing = (Math.round(a) + 360) % 360; dial(); soon(); };
const spinTo = e => { const b = D.getBoundingClientRect(); setFace(Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI); };
D.onpointerdown = e => { D.setPointerCapture(e.pointerId); spinTo(e); }; D.onpointermove = e => { if (D.hasPointerCapture(e.pointerId)) spinTo(e); };
D.onkeydown = e => { const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); setFace(room.facing + k); } };
let compass = null; const hint = t => $('phone-n').textContent = t;
$('phone').onclick = async () => {
  if (compass) return stopCompass('Set.');
  try { const soon = t => new Promise(r => setTimeout(r, t)), ask = await Promise.race([globalThis.claude?.use?.('permissions'), soon(1200)]); if (ask && await ask.state?.('motion') !== 'granted') await ask.request?.(['motion']); } catch {}
  try { if (globalThis.DeviceOrientationEvent?.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return hint('The phone said no. Turn the dial by hand.'); } catch { return hint('No compass here. Turn the dial by hand.'); }
  let got = false; compass = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null); if (h === null || h === undefined) return; got = true; hint('Hold it flat, top edge pointing out of the window. Then tap Set.'); setFace(h); };
  addEventListener('deviceorientationabsolute', compass); addEventListener('deviceorientation', compass); $('phone').textContent = 'Set'; hint('Looking for the compass'); setTimeout(() => { if (compass && !got) stopCompass('No compass on this device. Turn the dial by hand.'); }, 2500);
};
function stopCompass(t) { removeEventListener('deviceorientationabsolute', compass); removeEventListener('deviceorientation', compass); compass = null; $('phone').textContent = 'Use my phone'; hint(t || ''); }
$('open-room').onclick = () => { drawSetup(); sheet($('setup')); }; $('setup').onclose = () => compass && stopCompass();

/* ---------- saved rooms ---------- */
function drawSaved() {
  const box = $('saved-list'); if (!saved.length) return box.replaceChildren(el('p', { className: 'empty', textContent: 'Viewing a few flats? Keep a room for each and see them side by side.' }));
  const max = Math.max(1, ...saved.flatMap(s => s.months));
  box.replaceChildren(...saved.map((s, i) => { const bars = el('div', { className: 'bars', ariaHidden: 'true' }, ...s.months.map(m => { const b = el('i'); b.style.height = m / max * 100 + '%'; return b; }));
    return el('div', { className: 'sv' }, el('h3', { textContent: s.name }), el('div', { className: 'acts' }, el('button', { type: 'button', className: 'quiet', textContent: 'Open', onclick() { room = structuredClone(s.room); sel = null; put(); rebuild(); $('saved').close(); } }), el('button', { type: 'button', className: 'quiet', textContent: 'Remove', onclick() { saved.splice(i, 1); store(); drawSaved(); } })),
      el('p', { textContent: `Looks ${faceName(s.room.facing)}. About ${dur(s.months.reduce((a, b) => a + b, 0) / 12)} a day over the year.` }), el('span'), bars); }));
}
$('open-saved').onclick = () => { drawSaved(); $('nm').value = ''; sheet($('saved')); };
$('keep').onclick = () => { const r = structuredClone(room); delete r.months; saved.unshift({ name: $('nm').value.trim() || `${room.city[0]}, looks ${faceName(room.facing)}`, room: r, months: monthly(room) }); $('nm').value = ''; store(); drawSaved(); };
$('nm').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('keep').click(); } };

/* ---------- go ---------- */
$('months').append(...'JFMAMJJASOND'.split('').map(t => el('span', { textContent: t })));
let tour = null, last = 0;
function frame(ts) {
  requestAnimationFrame(frame); if (document.hidden) { last = ts; return; } const dt = clamp((ts - last) / 1000, .001, .05); last = ts;
  if (tour) { tour.t += dt; const k = clamp((tour.t - .8) / 9, 0, 1), e = k * k * (3 - 2 * k); hour = tour.a + (tour.b - tour.a) * e; tick(); if (k === 1) { hour = r5(hour); tour = null; tick(); } }
  scene.moveCat(dt, !!tour); scene.draw(dt, { s: dir, alt: S.alt, patch, sel, sky }); place();
}
function layout() { const st = document.querySelector('.stage'); if (scene) scene.size(st.clientWidth, st.clientHeight, document.querySelector('.answer').offsetTop + document.querySelector('.answer').offsetHeight + (st.clientWidth > 700 ? 6 : 4)); drawRibbon(); markYear(); tick(); }
put(); drawYear(); roomName(); think();
if (plan.length) hour = r5((plan[0][0] + plan[0][1]) / 2);
document.fonts?.ready.then(() => drawRibbon());
Scene(cv, calm).then(s => {
  scene = s; if (location.hash === '#debug') globalThis.dbg = { s, tick, set: (d, h) => { day = d; hour = h; think(); } }; s.build(room); s.furniture(room.items); layout(); s.C.pos.set(s.C.to.x, 0, s.C.to.z); s.C.y = s.C.to.y; new ResizeObserver(layout).observe(document.querySelector('.stage'));
  if (!calm && plan.length) { tour = { t: 0, a: Math.max(DAY0, plan[0][0] - .6), b: plan[0][0] + (plan[0][1] - plan[0][0]) * .62 }; hour = tour.a; tick(); }
  document.querySelector('.stage').classList.add('ready'); requestAnimationFrame(frame);
}).catch(e => { console.error(e); $('sub').textContent += '. The 3D view could not start on this device.'; });
