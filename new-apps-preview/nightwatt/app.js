import { ITEMS, TYPES, clockToHours, after, loadAt, run, advise } from './model.js';
import { House } from './house.js';

const $ = id => document.getElementById(id), KEY = 'nightwatt.v1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ---------- state ---------- */
const fresh = () => ({ start: 21, goal: 6, battery: { type: 'tubular', ah: 150, count: 1, age: 1, soc: 100, va: 1100 },
  things: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, { on: !!v.on, w: v.w, off: v.off }])), live: null, log: [] });
let S = fresh();
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.battery) { const f = fresh(); S = { ...f, ...d, battery: { ...f.battery, ...d.battery }, things: { ...f.things, ...d.things } }; } } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
let play = null; // hours after the cut that the house is showing; null means the start (or now, when live)

const goalH = () => after(S.start, S.goal) || 24;
const span = () => Math.min(24, Math.ceil(goalH() + 1));
const sim = () => ({ start: S.start, battery: S.battery, items: Object.fromEntries(Object.entries(S.things).map(([k, t]) => [k, { on: t.on, w: t.w, until: t.off === null ? 99 : after(S.start, t.off) || 24 }])) });
const nowH = () => S.live ? (Date.now() - S.live) / 36e5 : 0;
const head = () => play ?? nowH();

/* ---------- words ---------- */
const clock = h => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440, H = Math.floor(m / 60), M = m % 60; if (!M && H % 12 === 0) return H ? 'noon' : 'midnight'; return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
const dur = h => { const m = Math.max(0, Math.round(h * 60)), H = Math.floor(m / 60), M = m % 60; return [H && `${H} h`, (M || !H) && `${M} min`].filter(Boolean).join(' '); };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const lower = id => { const n = ITEMS[id].name; return /^(AC|TV|Wi)/.test(n) ? n : n.toLowerCase(); };

/* ---------- the plan ---------- */
let R = null, A = null;
function think() {
  const s = sim(); R = run(s, { horizon: 24 }); A = advise(s, goalH()); words(); curve(); advice(); rows(); save();
}
function words() {
  const g = goalH(), t = nowH(), dies = S.start + R.hours;
  $('open-battery').textContent = `${S.battery.count > 1 ? S.battery.count + ' × ' : ''}${S.battery.ah} Ah ${TYPES[S.battery.type].label}`;
  let big, sub;
  if (R.trip !== null) { big = 'Too much for the inverter'; sub = `It can give ${Math.round(R.limit)} W. ${R.trip < .1 ? 'It would shut off straight away.' : `It would shut off at ${clock(S.start + R.trip)}.`}`; }
  else if (R.never) { big = 'All night, and more'; sub = 'The battery lasts over 24 hours like this.'; }
  else if (S.live && t >= R.hours) { big = 'Running on fumes'; sub = `By our count it should have gone at ${clock(dies)}.`; }
  else {
    big = S.live ? `${dur(R.hours - t)} left` : `Dark at ${clock(dies)}`;
    const gap = R.hours - g, until = S.live ? `Dark at ${clock(dies)}.` : `That’s ${dur(R.hours)} of power.`;
    sub = Math.abs(gap) < 1 / 12 ? `${until} Right on time.` : gap > 0 ? `${until} ${dur(gap)} to spare.` : `${until} You need ${dur(-gap)} more.`;
  }
  $('big').textContent = big; $('sub').textContent = sub;
}
function curve() {
  const n = span(), W = 1000, H = 104, svg = $('curve'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const X = h => h / n * W, Y = c => 26 + (1 - c) * (H - 44);
  const pts = R.curve.map((c, i) => [i * R.step, R.trip !== null && i * R.step > R.trip ? 0 : c]).filter(p => p[0] <= n);
  const d = 'M' + pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('L'), base = H - 18, end = X(Math.min(n, R.hours));
  const step = n > 14 ? 4 : n > 7 ? 2 : 1; let ticks = '';
  for (let c = Math.ceil(S.start); c <= S.start + n; c++) if (c % step === 0) ticks += `<line x1="${X(c - S.start)}" x2="${X(c - S.start)}" y1="${base}" y2="${base + 5}" stroke="#5f858d" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  svg.innerHTML = `<path d="${d}L${X(pts.at(-1)[0])},${base}L0,${base}Z" fill="#ffd257" opacity=".9"/>
    <rect x="${end}" y="${base - 2}" width="${Math.max(0, W - end)}" height="2" fill="#2b5563"/>
    <line x1="${X(goalH())}" x2="${X(goalH())}" y1="22" y2="${base}" stroke="#eef4ef" stroke-width="1.5" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    ${ticks}<line id="ph" y1="16" y2="${base}" stroke="#eef4ef" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  document.querySelectorAll('.curve .tk').forEach(e => e.remove());
  for (let c = Math.ceil(S.start); c < S.start + n; c++) if (c % step === 0) {
    const f = (c - S.start) / n; if (f > .95) continue;
    const t = el('span', { className: 'tk', textContent: clock(c).replace(':00', '') }); t.style.left = f * 100 + '%'; if (f < .03) t.style.transform = 'none'; $('play').after(t);
  }
  $('play').max = Math.round(n * 60); $('play').step = 5; marker();
}
function marker() {
  const n = span(), h = Math.min(head(), n), x = h / n, at = $('at');
  $('ph')?.setAttribute('x1', x * 1000); $('ph')?.setAttribute('x2', x * 1000);
  $('play').value = Math.round(h * 60); $('play').setAttribute('aria-valuetext', clock(S.start + h));
  at.textContent = clock(S.start + h); const w = $('curve').clientWidth, half = at.offsetWidth / 2;
  at.style.left = Math.max(half, Math.min(w - half, x * w)) + 'px';
}
function advice() {
  const box = $('advice'); box.replaceChildren();
  const p = t => box.append(el('p', { textContent: t }));
  const until = clock(S.start + goalH());
  if (A.ok) {
    const off = Object.keys(S.things).filter(k => !S.things[k].on && k !== 'pump' && k !== 'ac').sort((a, b) => ITEMS[b].keep - ITEMS[a].keep);
    const extra = off.find(k => { const s = sim(); s.items[k] = { on: true, w: S.things[k].w, until: goalH() }; const r = run(s); return r.trip === null && r.hours >= goalH(); });
    p(`You’ll make it to ${until}.` + (extra ? ` You could even keep the ${lower(extra)} on all night.` : '')); return;
  }
  if (!A.reach && !A.changes.length) { p(`Even with almost everything off, this battery won’t reach ${until}.`); }
  else {
    const off = A.changes.filter(c => c.off).map(c => lower(c.id)), late = A.changes.filter(c => !c.off && !c.bldc).map(c => lower(c.id)), bldc = A.changes.filter(c => c.bldc).map(c => lower(c.id));
    const s = [off.length && `leave the ${list(off)} off`, late.length && `switch the ${list(late)} off at 11 pm`, bldc.length && `change the ${list(bldc)} to a 30 W BLDC fan`].filter(Boolean);
    const t = list(s); p(`${t[0].toUpperCase()}${t.slice(1)}. ` + (A.reach ? `Then the lights last until ${until}.` : `That gets you to ${clock(S.start + A.hours)}, the best this battery can do.`));
    const fr = A.changes.find(c => c.id === 'fridge'); if (fr && goalH() - (fr.off ? 0 : after(S.start, 23)) > 4) box.append(el('p', { className: 'warn', textContent: 'A closed fridge stays safe for about 4 hours, so eat or move the milk and meat first.' }));
  }
  if (A.changes.length) box.append(el('button', { type: 'button', className: 'main', textContent: 'Do that', onclick() {
    for (const c of A.changes) { const t = S.things[c.id]; if (c.off) t.on = false; else if (c.bldc) t.w = 30; else t.off = 23; } think();
  } }));
}

/* ---------- rows ---------- */
const rowEls = {};
function buildRows() {
  for (const id in ITEMS) {
    const row = el('div', { className: 'row' }), bar = el('div', { className: 'bar' }), rng = el('input', { type: 'range', min: 0, step: 15 });
    const inn = el('span', { className: 'in' }), out = el('span', { className: 'out' }), b = el('b'), sw = el('button', { type: 'button', className: 'sw' }), nm = el('button', { type: 'button', className: 'name' });
    inn.ariaHidden = out.ariaHidden = b.ariaHidden = 'true';
    bar.append(el('i'), inn, out, b, rng, nm); row.append(bar, sw); $('rows').append(row);
    rng.oninput = () => { const t = S.things[id], v = +rng.value / 60; t.on = v > 0; t.off = v >= span() - .01 ? null : (S.start + Math.max(.25, v)) % 24; think(); };
    sw.onclick = () => flip(id); nm.onclick = () => openItem(id); nm.ariaLabel = `${ITEMS[id].name}, change its watts`;
    rowEls[id] = { row, bar, rng, inn, out, b, sw };
  }
}
function rows() {
  const n = span();
  for (const id in rowEls) {
    const r = rowEls[id], t = S.things[id], until = t.off === null ? n : Math.min(n, after(S.start, t.off) || 24), f = until / n;
    const html = () => [document.createTextNode(ITEMS[id].name), el('small', { textContent: `${t.w} W` })];
    r.inn.replaceChildren(...html()); r.out.replaceChildren(...html());
    r.bar.style.setProperty('--f', f); r.row.classList.toggle('off', !t.on); r.row.classList.toggle('long', f > .985);
    r.b.textContent = !t.on ? 'off' : f > .985 ? 'all night' : `till ${clock(S.start + until).replace(':00', '')}`;
    r.b.hidden = t.on && f > .62 && f <= .985;
    r.rng.max = Math.round(n * 60); if (document.activeElement !== r.rng || Math.abs(+r.rng.value - until * 60) > 15) r.rng.value = until * 60;
    r.rng.ariaLabel = `${ITEMS[id].name} goes off at`; r.rng.ariaValueText = t.on ? (f > .985 ? 'on all night' : clock(S.start + until)) : 'off';
    r.sw.ariaLabel = ITEMS[id].name; r.sw.setAttribute('aria-pressed', t.on);
  }
}
let toastT;
function flip(id, at) {
  const before = R.hours, t = S.things[id], h = head();
  t.on = !t.on; if (t.on && t.off !== null && after(S.start, t.off) <= h) t.off = null;
  think();
  const d = R.hours - before, big = Math.abs(d) >= 1 / 60 && !R.never && R.trip === null;
  say(`${ITEMS[id].name} ${t.on ? 'on' : 'off'}${big ? `, ${d > 0 ? '+' : '−'}${dur(Math.abs(d))}` : ''}`, at);
}
function say(text, at) {
  const e = $('toast'), st = document.querySelector('.stage'); e.textContent = text;
  const w = e.offsetWidth, x = at ? at[0] : st.clientWidth / 2, y = at ? at[1] - 52 : st.clientHeight - 52;
  e.style.transform = `translate(${Math.max(12, Math.min(st.clientWidth - w - 12, x - w / 2))}px,${y}px)`;
  e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1700);
}

/* ---------- sheets ---------- */
const sheet = d => { d.showModal(); d.onclick = e => { if (e.target === d) d.close(); }; };
const fill = i => i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%');
let openId = null;
function openItem(id) { openId = id; $('it').textContent = ITEMS[id].name; $('item-note').textContent = ITEMS[id].note || ''; drawItem(); sheet($('item')); }
function drawItem() {
  const t = S.things[openId], I = ITEMS[openId], w = $('w'); w.max = I.w > 300 ? 2000 : 250; w.value = t.w; $('w-o').textContent = t.w + ' W'; fill(w);
  $('presets').replaceChildren(...I.presets.map(([n, v]) => { const b = el('button', { type: 'button', textContent: `${n}, ${v} W`, onclick() { t.w = v; think(); drawItem(); } }); b.setAttribute('aria-pressed', t.w === v); return b; }));
}
$('w').oninput = () => { S.things[openId].w = +$('w').value; think(); drawItem(); };
function drawBattery() {
  const b = S.battery;
  document.querySelector(`[name=type][value=${b.type}]`).checked = true; document.querySelector(`[name=count][value="${b.count}"]`).checked = true;
  for (const [id, text] of [['ah', b.ah + ' Ah'], ['age', b.age ? `${b.age} ${b.age === 1 ? 'year' : 'years'}` : 'New'], ['soc', b.soc + '%'], ['va', b.va + ' VA']]) { $(id).value = b[id]; $(id + '-o').textContent = text; fill($(id)); }
  const g = goalH(), opts = [['100 Ah tubular', { type: 'tubular', ah: 100 }], ['150 Ah tubular', { type: 'tubular', ah: 150 }], ['200 Ah tubular', { type: 'tubular', ah: 200 }], ['100 Ah lithium', { type: 'lithium', ah: 100 }], ['2 × 150 Ah', { type: 'tubular', ah: 150, count: 2 }]];
  const s = sim(), max = Math.max(g, 12);
  $('compare').replaceChildren(...opts.map(([n, o]) => {
    const r = run(s, { battery: { count: 1, age: 0, soc: 100, va: Math.max(b.va, 5000), ...o } }), i = el('i'); i.style.width = Math.min(100, r.hours / max * 100) + '%';
    return el('div', { className: 'cmp' + (r.hours >= g ? ' ok' : '') }, el('span', { textContent: n }), el('div', {}, i, el('b', { textContent: r.never ? 'over 24 h' : `${dur(r.hours)}, till ${clock(S.start + r.hours)}` })));
  }));
}
$('open-battery').onclick = () => { drawBattery(); sheet($('battery')); };
for (const n of ['type', 'count']) document.querySelectorAll(`[name=${n}]`).forEach(r => r.onchange = () => { S.battery[n] = n === 'count' ? +r.value : r.value; think(); drawBattery(); });
for (const id of ['ah', 'age', 'soc', 'va']) $(id).oninput = () => { S.battery[id] = +$(id).value; think(); drawBattery(); };

/* ---------- time ---------- */
const hhmm = h => { const m = Math.round(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
$('start').onchange = e => { if (!e.target.value || S.live) return timeFields(); S.start = clockToHours(e.target.value); play = null; think(); };
$('goal').onchange = e => { if (!e.target.value) return timeFields(); S.goal = clockToHours(e.target.value); think(); };
const timeFields = () => { $('start').value = hhmm(S.start); $('goal').value = hhmm(S.goal); $('start').disabled = !!S.live; };
$('play').oninput = () => { play = +$('play').value / 60; tour = null; marker(); };

/* ---------- a real cut ---------- */
function drawLive() { $('live').textContent = S.live ? 'Power’s back' : 'The power just went'; timeFields(); }
$('live').onclick = () => {
  if (S.live) {
    const mins = (Date.now() - S.live) / 6e4; if (mins >= 1) S.log.unshift({ at: S.live, mins: Math.round(mins) });
    S.live = null; play = null; say(mins >= 1 ? `Out for ${dur(mins / 60)}` : 'Back already. Not logged.');
  } else { const d = new Date(); S.live = d.getTime(); S.start = d.getHours() + d.getMinutes() / 60; play = null; tour = null; document.querySelector('.stage').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }
  drawLive(); think();
};
$('open-log').onclick = () => {
  const box = $('log-list'), m = new Date(), mine = S.log.filter(l => { const d = new Date(l.at); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); });
  box.replaceChildren();
  if (!S.log.length) box.append(el('p', { className: 'total', textContent: 'Nothing yet. Press “The power just went” in a real cut, and its length is kept here.' }));
  else {
    if (mine.length) box.append(el('p', { className: 'total', textContent: `${dur(mine.reduce((a, l) => a + l.mins, 0) / 60)} without power this month, over ${mine.length} ${mine.length === 1 ? 'cut' : 'cuts'}.` }));
    for (const l of S.log.slice(0, 60)) box.append(el('div', { className: 'lg' }, el('span', { textContent: new Date(l.at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) }), el('b', { textContent: dur(l.mins / 60) })));
  }
  sheet($('log'));
};
setInterval(() => { if (S.live && !document.hidden) { words(); if (play === null) marker(); } }, 5000);

/* ---------- the house ---------- */
const stage = document.querySelector('.stage'), cv = $('house'), fc = $('fans'), fx = fc.getContext('2d');
let house, box = [0, 0, 1, 1], ratio = 1;
const level = {}, LAMP = { bedlamp: 1, bedroom: 1, living: 1, kitchen: 1, study: 1, tv: 1, laptop: 1, router: 1, fridge: 1, ac: 1, pump: 1, string: 1 };
const FAN = { fan1: ['livfan', 'living'], fan2: ['bedfan', 'bedroom'], fan3: ['stufan', 'study'] }, spin = { fan1: 0, fan2: 1, fan3: 2 }, vel = { fan1: 0, fan2: 0, fan3: 0 };
function size() {
  ratio = Math.min(2, devicePixelRatio || 1); const w = stage.clientWidth, h = stage.clientHeight;
  for (const c of [cv, fc]) { c.width = w * ratio; c.height = h * ratio; }
  const wide = w > 700, s = wide ? Math.min(w * .98, h * .9) : Math.min(w * 1.13, h - 158);
  box = [(w - s) / 2, h - s * (wide ? 1.0 : .985), s, s]; if (wide && w - s > 260) box[0] = w - s - 24;
  document.querySelectorAll('#hot button').forEach(b => { const p = house.meta.hot[ITEMS[b.dataset.id].hot]; b.style.left = box[0] + p[0] * s + 'px'; b.style.top = box[1] + p[1] * s + 'px'; });
  marker();
}
const moon = k => { const w = cv.width, h = cv.height, wide = stage.clientWidth > 700, up = Math.sin(k * Math.PI); return wide ? [w * (.68 + .28 * k), h * (.2 - .1 * up)] : [w * (.06 + .88 * k), h * (.44 - .11 * up)]; };
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let last = 0, tour = calm ? null : { t: 0 }, deadAt = {};
function frame(ts) {
  requestAnimationFrame(frame); if (document.hidden) return;
  const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts;
  if (tour) { tour.t += dt; const e = tour.t, n = span(); if (e > .9) { const k = Math.min(1, (e - .9) / 7); play = (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) * n; if (k >= 1 && e > 8.7) { play = null; tour = null; } marker(); } }
  const h = head(), alive = h < R.hours || R.never, c = (S.start + h) % 24, items = sim().items, T = ts / 1000;
  const on = id => alive && items[id].on && h < items[id].until;
  let k = 0;
  for (const g in LAMP) {
    let to = on(g) ? 1 : 0; const cur = level[g] ?? 0; k++;
    if (!alive && cur > .02) { deadAt[g] ??= T + k * .035; if (T < deadAt[g]) to = 1; } else if (alive) delete deadAt[g];
    level[g] = cur + (to - cur) * (1 - Math.exp(-dt * (to > cur ? 9 : 16)));
  }
  const I = { ...level }; I.tv *= .82 + .1 * Math.sin(T * 1.7) + .08 * Math.sin(T * 5.3 + 2 * Math.sin(T * .9));
  I.inverter = alive ? 1 : Math.sin(T * 5) > .6 ? .5 : .02;
  const day = smooth(5.2, 6.8, c) * (1 - smooth(17.6, 19.2, c)); I.moon = 1 - day * .5; I.dawn = day * .8;
  const lit = Object.keys(LAMP).some(g => level[g] > .1); I.moon *= lit ? 1 : 1.35;
  const mix = (a, b) => a.map((x, i) => x + (b[i] - x) * day), sky = mix(alive ? [.043, .184, .231] : [.03, .13, .17], [.16, .42, .47]);
  house.draw({ I, box: box.map(x => x * ratio), sky, dawn: day, moon: moon(Math.min(1, after(18.5, c) / 11)), T: calm ? 0 : T });
  // fan blades
  fx.setTransform(ratio * box[2], 0, 0, ratio * box[2], ratio * box[0], ratio * box[1]); fx.clearRect(-1, -1, 3, 3);
  for (const f in FAN) {
    const [id, lamp] = FAN[f], g = house.meta.fans[f]; vel[f] += ((on(id) ? 11 : 0) - vel[f]) * (1 - Math.exp(-dt * (on(id) ? 1.6 : .8))); spin[f] += vel[f] * dt * (calm ? 0 : 1);
    const ux = [g.x[0] - g.c[0], g.x[1] - g.c[1]], uy = [g.y[0] - g.c[0], g.y[1] - g.c[1]], P = (a, r) => [g.c[0] + (ux[0] * Math.cos(a) + uy[0] * Math.sin(a)) * r, g.c[1] + .004 + (ux[1] * Math.cos(a) + uy[1] * Math.sin(a)) * r];
    const b = Math.min(1, .16 + .62 * (level[lamp] || 0) + (f === 'fan2' ? .3 * (level.bedlamp || 0) : f === 'fan1' ? .18 * (level.tv || 0) : .2 * (level.laptop || 0)) + .4 * day);
    const ghosts = vel[f] > 1.5 ? 6 : 1; fx.fillStyle = `rgba(${215 * b | 0},${222 * b | 0},${214 * b | 0},${ghosts > 1 ? .22 : 1})`;
    for (let q = 0; q < ghosts; q++) for (let j = 0; j < 3; j++) {
      const a = spin[f] + j * 2.0944 - q * vel[f] * .0075; fx.beginPath();
      [P(a - .5, .14), P(a - .13, 1), P(a + .1, 1), P(a + .5, .14)].forEach((p, i) => i ? fx.lineTo(...p) : fx.moveTo(...p)); fx.fill();
    }
  }
}

/* ---------- go ---------- */
buildRows(); drawLive(); think();
House(cv, 'house').then(h => {
  if (!h) { stage.classList.add('flat'); return; }
  house = h;
  for (const id in ITEMS) {
    const b = el('button', { type: 'button', ariaLabel: `${ITEMS[id].name}: switch on or off` }); b.dataset.id = id;
    b.onclick = () => { tour = null; flip(id, [parseFloat(b.style.left), parseFloat(b.style.top)]); }; $('hot').append(b);
  }
  size(); new ResizeObserver(size).observe(stage); stage.classList.add('ready'); requestAnimationFrame(frame);
});
