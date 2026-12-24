import { Cloth } from './cloth.js';
import { measure, combine, middle, picture, column, at, echo, clapSound, convolve, pluck, soften, soakOf, rand, SOFT, ROWS, COLS } from './dsp.js';

const $ = id => document.getElementById(id), KEY = 'clap.v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), SPAN = 2.1;
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const sec = v => v >= 9.95 ? v.toFixed(0) : v.toFixed(1), secs = v => `${sec(v)}\u00a0s`;

/* ---------- rooms and uses ---------- */
const ROOMS = { flat: ['Empty flat', [4.6, 3.6, 2.8], [1.45, 1.6, 1.5, 1.4, 1.3, 1.05]], bath: ['Tiled bathroom', [2.4, 1.8, 2.6], [.95, 1.15, 1.2, 1.1, 1, .8]], cafe: ['Busy café', [10, 7, 3.2], [1.1, 1.15, 1.2, 1.15, 1.05, .85]], hall: ['Stone hall', [22, 12, 9], [4.3, 4.2, 3.8, 3.4, 2.8, 2]] };
const USES = { talk: ['Calls', .28, .6, ['Every word lands clean. Leave it as it is.', 'Words run into each other a little.', 'Words smear. People will ask you to say it again.', 'Hardly a word survives in here.']], record: ['Recording', .12, .35, ['Quiet enough to record in.', 'A good mic will still hear the room.', 'Every take will sound like a stairwell.', 'Record somewhere else, or right under a blanket.']], music: ['Music', .55, 1.3, ['Lively, with room for every note.', 'Rich, but fast playing turns to mush.', 'Slow songs only.', 'Made for choirs. Drums will hate it.']], film: ['Films', .2, .5, ['Dialogue will be easy to follow.', 'You’ll nudge the volume up for the talking.', 'You’ll want subtitles.', 'Subtitles, always.']] };
const base = () => ({ from: 'flat', size: ROOMS.flat[1].slice(), rt: null, sure: null, have: {}, use: 'talk', mine: null });
let S = base(); try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.size && d.use in USES && (d.from in ROOMS || d.mine)) S = { ...base(), ...d }; } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...S, rt: S.from === 'mine' ? S.rt : null })); } catch {} };
const vol = () => S.size[0] * S.size[1] * S.size[2], any = () => Object.values(S.have).some(Boolean), later = () => any() ? soften(S.rt, vol(), S.have) : S.rt;

let pic = null, cloth = null, SR = 44100;
/* a listed room goes through the same ears as a real one: a clap is played in it, then measured */
function visit(k, keep) {
  const [, size, rt] = ROOMS[k]; S.from = k; if (!keep) { S.size = size.slice(); S.have = {}; } const V = size[0] * size[1] * size[2], h = echo(rt, soakOf(rt, V), V, SR, 11), c = convolve(clapSound(SR), h), x = new Float32Array(Math.round(Math.max(2.6, rt[1] * 1.35) * SR)), g = rand(2); x.set(c.subarray(0, x.length)); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] = x[i] / p * .7 + (g() - .5) * .0006;
  const m = combine([measure(x, SR)]); S.rt = m.rt; S.sure = m.sure; pic = picture(x, SR, SPAN); all();
}
function shaped(p, a, b) { if (a === b) return p; const o = new Float32Array(p.length); for (let r = 0; r < ROWS; r++) { const k = 60 / 50 * SPAN / COLS * (1 / at(b, r) - 1 / at(a, r)); for (let c = 0; c < COLS; c++) o[r * COLS + c] = Math.max(0, p[r * COLS + c] - k * c); } return o; }

/* ---------- words ---------- */
let shown = null, target = 0, message = null;
function verdict(m, u = S.use) { const [, lo, hi, say] = USES[u]; return m < lo * .75 ? (u === 'music' ? 'Too dead for music. It will feel like playing in a wardrobe.' : 'Very quiet and dry in here. Leave it as it is.') : say[m <= hi * 1.05 ? 0 : m <= hi * 1.7 ? 1 : m <= hi * 3.6 ? 2 : 3]; }
function drawAnswer() {
  const m = middle(later()), was = middle(S.rt); target = m; if (shown === null || calm) shown = m; $('was').textContent = !message && any() ? `was ${secs(was)}` : ''; $('sub').textContent = message ? message[1] : verdict(m); $('num').className = message ? 'words' : ''; $('num').textContent = message ? message[0] : secs(shown); $('room').textContent = message ? '' : S.from === 'mine' ? 'Your room' : ROOMS[S.from][0]; place();
}
const words = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1), COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], MANY = { rug: ['a thick rug', 'thick rugs'], curtain: ['heavy curtains on one window', 'windows of heavy curtains'], sofa: ['a fabric sofa', 'fabric sofas'], shelf: ['a full bookshelf', 'full bookshelves'], panel: ['a set of wall panels', 'sets of wall panels'] };
function advise() { // the fewest soft things that get there
  const [, , hi] = USES[S.use], have = { ...S.have }, add = {}; const now = () => middle(soften(S.rt, vol(), have)); let n = 0; if (now() <= hi * 1.05) return null; const cost = { rug: 1, curtain: 1.1, sofa: 1.7, shelf: 1.1, panel: 1.5 };
  while (now() > hi * 1.03 && n < 9) { let best = null; const cur = now(); for (const k in cost) { if ((have[k] || 0) >= SOFT[k].max) continue; have[k] = (have[k] || 0) + 1; const g = (cur - now()) / cost[k] / (1 + .35 * (add[k] || 0)); have[k]--; if (!best || g > best[1]) best = [k, g]; } if (!best) break; have[best[0]] = (have[best[0]] || 0) + 1; add[best[0]] = (add[best[0]] || 0) + 1; n++; }
  return { have, add, rt: now(), ok: now() <= hi * 1.05 };
}
function drawTip() {
  const a = advise(), t = $('tip'); if (!a) { t.replaceChildren(middle(later()) < USES[S.use][1] * .75 && S.use === 'music' ? 'Take something soft out, or play in the hallway.' : any() ? 'That’s enough. Nothing more to buy.' : 'Nothing to buy.'); return; }
  const list = words(Object.entries(a.add).map(([k, n]) => n === 1 ? MANY[k][0] : `${COUNT[n]} ${MANY[k][1]}`)), txt = `${list[0].toUpperCase()}${list.slice(1)} ${a.ok ? 'would bring it to' : 'only brings it down to'} ${secs(a.rt)}.${a.ok ? '' : ' This room is too big to hush with furniture.'}`; t.replaceChildren(txt, el('button', { type: 'button', className: 'main', textContent: 'Put them in', onclick() { S.have = a.have; all(); if (innerWidth < 900) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }));
}
const icon = d => `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="${d}"/></svg>`;
function drawSoft() {
  const m = middle(later()); for (const k in SOFT) { let row = $('it-' + k); const s = SOFT[k], n = S.have[k] || 0; if (!row) { row = el('div', { className: 'it', id: 'it-' + k }, el('img', { src: `soft/${k}.webp`, alt: '', width: 70, height: 70 }), el('div', {}, el('b', { textContent: s.name }), el('span'))); const st = el('div', { className: 'st' }), mk = (d, l, i) => { const b = el('button', { type: 'button', ariaLabel: l, innerHTML: icon(i) }); b.onclick = () => { S.have[k] = clamp((S.have[k] || 0) + d, 0, s.max); all(); }; return b; }; st.append(mk(-1, `One less: ${s.name}`, 'M3 10h14'), el('output'), mk(1, `One more: ${s.name}`, 'M3 10h14M10 3v14')); row.append(st); $('soft').append(row); }
    const d = m - middle(soften(S.rt, vol(), { ...S.have, [k]: n + 1 })); row.querySelector('span').textContent = n >= s.max ? s.size : `${s.size}. ${n ? 'One more takes' : 'Takes'} ${d < .05 ? 'under 0.1' : d.toFixed(1)}\u00a0s\u00a0off`; row.querySelector('output').textContent = n; const [a, b] = row.querySelectorAll('button'); a.disabled = !n; b.disabled = n >= s.max; }
  $('none').hidden = !any();
}
function drawBands() { const a = S.rt, b = later(), mx = Math.max(1, ...a), g = (v, i) => i.reduce((s, k) => s + v[k], 0) / i.length; $('bands').replaceChildren(...[['Thumps and hum', [0, 1]], ['Voices', [2, 3]], ['Hiss and clatter', [4, 5]]].map(([t, i]) => { const x = el('i'), y = el('i'); x.style.width = g(a, i) / mx * 100 + '%'; y.style.width = g(b, i) / mx * 100 + '%'; const r = el('div', { className: 'bd' }, el('span', { textContent: t }), el('b', { textContent: secs(g(b, i)) }), el('div', {}, x, y)); return r; })); }
function drawSize() { $('size').replaceChildren(...[['Long', 1.5, 30], ['Wide', 1.5, 20], ['High', 2, 12]].map(([t, lo, hi], i) => { const o = el('output'), n = el('input', { type: 'range', min: lo, max: hi, step: .1, value: S.size[i] }), f = () => { o.textContent = `${S.size[i].toFixed(1)} m`; n.style.setProperty('--p', (S.size[i] - lo) / (hi - lo) * 100 + '%'); n.ariaValueText = o.textContent; }; n.oninput = () => { S.size[i] = +n.value; f(); sound = {}; paintAll(); }; f(); return el('label', { className: 'sl' }, t, o, n); })); }
function drawPicks() {
  $('uses').replaceChildren(...Object.entries(USES).map(([k, u]) => { const b = el('button', { type: 'button', textContent: u[0], onclick() { S.use = k; all(); } }); b.setAttribute('aria-pressed', S.use === k); return b; }));
  const names = Object.entries(ROOMS).map(([k, r]) => [k, `${r[0]}`]); if (S.mine) names.unshift(['mine', 'Your room, last time']); $('rooms').replaceChildren(...names.map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, onclick() { stopAll(); if (k === 'mine') home(); else visit(k); if (innerWidth < 900) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }); b.setAttribute('aria-pressed', S.from === k); return b; }));
}
function home() { const m = S.mine; S.from = 'mine'; S.rt = m.rt; S.sure = m.sure; pic = Float32Array.from(m.pic, v => v / 200); S.have = {}; all(); }
function paintAll() { drawAnswer(); drawTip(); drawSoft(); drawBands(); marks(); store(); if (cloth && pic && !listening) { const b = later(); cloth.set(shaped(pic, S.rt, b), !started); cloth.before(any() ? pic : null); started = true; } }
let started = false; function all() { sound = {}; drawPicks(); drawSize(); if (!any() && side) side = 0; paintAll(); if (playing) restart(); }

/* ---------- hearing it ---------- */
let AC = null, playing = null, side = 0, src = 'voice', sound = {}, dry = {};
const ctx = () => { AC ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); return AC; };
async function dryOf(k) { const c = ctx(); if (dry[k]) return dry[k]; let x; if (k === 'voice') { const b = await c.decodeAudioData(await (await fetch('sound/voice.mp3')).arrayBuffer()); return dry[k] = b; } x = k === 'clap' ? (() => { const o = new Float32Array(Math.round(.7 * c.sampleRate)), q = clapSound(c.sampleRate); o.set(q); return o; })() : pluck(c.sampleRate); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const b = c.createBuffer(1, x.length, c.sampleRate); b.getChannelData(0).set(x.map(v => v / p * .8)); return dry[k] = b; }
function ir(rt) { const c = ctx(), V = vol(), a = soakOf(rt, V), L = echo(rt, a, V, c.sampleRate, 5, .8), R = echo(rt, a, V, c.sampleRate, 23, .8), b = c.createBuffer(2, L.length, c.sampleRate); b.getChannelData(0).set(L); b.getChannelData(1).set(R); return b; }
function stopAll() { if (playing) { const p = playing; playing = null; p.n.onended = null; p.out.gain.setTargetAtTime(0, AC.currentTime, .03); setTimeout(() => { try { p.n.stop(); } catch {} p.out.disconnect(); }, 200); } marks(); }
let token = 0; async function play() {
  const my = ++token; stopAll(); const c = ctx(), d = await dryOf(src); if (my !== token) return; sound.a ??= ir(S.rt); sound.b ??= any() ? ir(later()) : sound.a; const n = c.createBufferSource(), out = c.createGain(), lim = c.createDynamicsCompressor(), g = [c.createGain(), c.createGain()]; n.buffer = d; lim.threshold.value = -5; lim.ratio.value = 14; lim.attack.value = .002; out.gain.value = src === 'clap' ? .75 : .62;
  [sound.a, sound.b].forEach((b, i) => { const v = c.createConvolver(); v.normalize = false; v.buffer = b; g[i].gain.value = i === side ? 1 : 0; n.connect(v).connect(g[i]).connect(out); }); out.connect(lim).connect(c.destination); n.start(c.currentTime + .03); const p = playing = { n, out, g, t: c.currentTime, len: d.duration + Math.min(4, Math.max(...(side ? later() : S.rt)) * .9) }; clearTimeout(play.t); play.t = setTimeout(() => { if (playing === p) stopAll(); }, p.len * 1000 + 100); if (src === 'clap') hit(); marks();
}
const restart = () => play();
function flip(v) { if (v && !any()) { const a = advise(); if (a) { S.have = a.have; all(); } else return say('Nothing soft in here yet. Add a rug below and compare.'); } side = v; if (playing) { playing.g.forEach((g, i) => g.gain.setTargetAtTime(i === v ? 1 : 0, AC.currentTime, .025)); marks(); } else play(); }
function say(t) { $('tip').textContent = t; }
function marks() { document.querySelectorAll('#ab button').forEach(b => b.setAttribute('aria-pressed', !!playing && +b.dataset.v === side)); document.querySelectorAll('#src button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === src)); const b = document.querySelector('#ab [data-v="0"]'); b.textContent = any() ? 'Before' : 'As it is'; }
$('ab').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v; if (playing && side === v) stopAll(); else flip(v); };
$('src').onclick = e => { const b = e.target.closest('button'); if (!b) return; src = b.dataset.s; play(); };
$('none').onclick = () => { S.have = {}; all(); };

/* ---------- listening ---------- */
let listening = null; const hit = () => { const m = $('mark'); m.classList.add('hit'); setTimeout(() => m.classList.remove('hit'), 90); };
function tell(a, b, btn) { message = a ? [a, b] : null; if (btn) $('mic').textContent = btn; drawAnswer(); }
async function listen() {
  stopAll(); let st; tell('One moment', 'Allow the microphone when the phone asks.', 'Stop');
  const L = listening = { claps: [], stop() { this.dead = true; st?.getTracks().forEach(t => t.stop()); try { this.node?.disconnect(); this.in?.disconnect(); } catch {} } };
  try { if (!navigator.mediaDevices?.getUserMedia) throw 0; st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); } catch { if (L.dead) return; listening = null; tell('No mic', 'This phone or page won’t share its microphone. Record a clap with your camera or voice recorder and open it here, or pick a room below.', 'Try the mic again'); setTimeout(() => { if (!listening && message) { tell(null); paintAll(); } }, 9000); return; }
  if (L.dead) return st.getTracks().forEach(t => t.stop()); const c = ctx(), sr = c.sampleRate, ring = new Float32Array(Math.round(sr * 4)), node = L.node = c.createScriptProcessor(1024, 1, 1), input = L.in = c.createMediaStreamSource(st); let w = 0, floor = .004, since = -sr, trig = -1, blocks = 0; L.sr = sr; L.ring = ring; L.head = () => w;
  cloth?.before(null); L.live = new Float32Array(ROWS * COLS); L.acc = 0; tell('Clap once', 'Hard, then keep still until it goes quiet.', 'Stop'); $('mark').classList.add('open');
  node.onaudioprocess = e => { if (L.dead) return; const x = e.inputBuffer.getChannelData(0); let p = 0, pi = 0; for (let i = 0; i < x.length; i++) { ring[(w + i) % ring.length] = x[i]; const a = Math.abs(x[i]); if (a > p) { p = a; pi = i; } } blocks++;
    if (trig < 0 && blocks > 12 && w - since > sr * .5 && p > Math.max(.05, floor * 7)) { trig = w + pi; L.peak = p; hit(); } else if (trig < 0) floor += (p - floor) * .04; w += x.length;
    if (trig >= 0 && w > trig + sr * 2.7) { const n = Math.round(sr * 2.7), s = trig - Math.round(sr * .025), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = ring[(s + i + ring.length) % ring.length]; trig = -1; since = w; got(L, y); } };
  input.connect(node); node.connect(c.destination);
}
function got(L, y) {
  const m = measure(y, L.sr), good = m.slice(1, 5).filter(b => b.rt).length; if (good < 2) { tell('Louder', 'Too soft for the room to answer. Clap harder, or switch the fan off.', L.claps.length ? 'That’s enough' : 'Stop'); return; }
  L.claps.push(m); if (!L.pic || L.peak > L.top) { L.pic = picture(y, L.sr, SPAN); L.top = L.peak; } const r = combine(L.claps), left = 3 - L.claps.length; if (left <= 0) return finish(L); tell(secs(middle(r.rt)), left === 2 ? 'Two more, so one odd clap can’t fool it.' : 'Last one.', 'That’s enough');
}
function finish(L) { L.stop(); listening = null; $('mark').classList.remove('open'); $('mic').textContent = 'Measure again'; message = null; if (!L.claps.length) { started = false; paintAll(); return; } const r = combine(L.claps); S.from = 'mine'; S.rt = r.rt; S.sure = r.sure; S.have = {}; pic = L.pic; S.mine = { rt: r.rt, sure: r.sure, pic: Array.from(pic, v => Math.round(v * 200)) }; if (S.size[0] > 15) S.size = [4.5, 3.6, 2.8]; shown = null; all(); }
/* a clap recorded somewhere else */
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (listening) $('mic').click(); stopAll(); tell('Listening', f.name.length > 34 ? f.name.slice(0, 32) + '…' : f.name); const L = { claps: [], stop() {}, top: 0 }, bad = t => { tell('No clap', t); setTimeout(() => { if (!listening && message) { tell(null); paintAll(); } }, 6000); };
  try { const b = await ctx().decodeAudioData(await f.arrayBuffer()), sr = L.sr = b.sampleRate, x = b.getChannelData(0).slice(0, sr * 90), B = Math.round(sr * .02), n = x.length / B | 0, pk = Float32Array.from({ length: n }, (_, i) => { let p = 0; for (let j = i * B; j < (i + 1) * B; j++) p = Math.max(p, Math.abs(x[j])); return p; }), quiet = [...pk].sort((a, c) => a - c)[n * .2 | 0] || 1e-4, max = Math.max(...pk);
    for (let i = 1; i < n && L.claps.length < 5; i++) { if (pk[i] < max * .35 || pk[i] < quiet * 7 || pk[i] < pk[i - 1] * 3 && pk[i] < (pk[i - 2] || 0) * 3) continue; let end = Math.min(n, i + 135); for (let k = i + 15; k < end; k++) if (pk[k] > max * .35 && pk[k] > pk[k - 1] * 2.5) end = k; if ((end - i) * .02 > .5) { const y = x.slice(Math.max(0, i * B - Math.round(sr * .025)), end * B - B), m = measure(y, sr); if (m.slice(1, 5).filter(q => q.rt).length > 1) { L.claps.push(m); if (pk[i] > L.top) { L.top = pk[i]; L.pic = picture(y, sr, SPAN); } } } i = end - 1; }
  } catch { return bad('That file has no sound this page can read.'); }
  if (L.claps.length) finish(L); else bad('Nothing sharp enough in that recording. One hard clap, then two quiet seconds.');
};
$('mic').onclick = () => { if (listening) { const l = listening; if (!l.node) { l.stop(); listening = null; tell(null, '', 'Measure my room'); paintAll(); } else { finish(l); if (!l.claps.length) $('mic').textContent = 'Measure my room'; } } else listen(); };
function liveStep(dt) { const L = listening; if (!L?.live || !cloth) return; L.acc += dt * COLS / SPAN; const n = Math.min(12, L.acc | 0); if (!n) return; L.acc -= n; const g = L.live, tmp = new Float32Array(1024), w = L.head(), v = []; for (let k = 0; k < n; k++) { const s = w - 1024 - Math.round((n - 1 - k) * L.sr * SPAN / COLS); for (let i = 0; i < 1024; i++) tmp[i] = L.ring[(s + i + L.ring.length * 2) % L.ring.length]; v.push(column(tmp, 0, L.sr)); }
  for (let r = 0; r < ROWS; r++) { g.copyWithin(r * COLS + n, r * COLS, (r + 1) * COLS - n); for (let k = 0; k < n; k++) { const h = clamp((v[n - 1 - k][r] + 48) / 52, 0, 1); g[r * COLS + k] = h; } } if (calm && L.tick++ % 6) return; cloth.set(g, true); }

/* ---------- drawing ---------- */
function place() {
  if (!cloth) return; const pt = (id, u, v, ax, ay) => { const t = $(id), [x, y] = cloth.spot(u, v); t.style.transform = `translate(${clamp(x + 7 - t.offsetWidth * ax, 8, document.querySelector('.stage').clientWidth - t.offsetWidth - 8)}px,${y - t.offsetHeight * ay}px)`; }; const at = s => s / SPAN; pt('t0', 1.1, .0, 0, .5); pt('t1', 1.1, at(.5), 0, .5); pt('t2', 1.1, at(1), 0, .5); pt('t3', 1.1, at(2), 0, .5); const low = (id, u, ax) => { const t = $(id), [x, y] = cloth.spot(u, 1.03, -.52); t.style.transform = `translate(${Math.max(8, x - t.offsetWidth * ax)}px,${y + (id === 'lo' ? 20 : 5)}px)`; }; low('lo', .0, 0); low('hi', .97, 1);
}
function layout() { if (!cloth) return; const s = document.querySelector('.stage'), big = s.clientWidth > 700, a = document.querySelector('.answer'); cloth.size(s.clientWidth, s.clientHeight, big ? 90 : a.offsetTop + 142, innerWidth >= 900 ? 70 : 158, big ? Math.min(330, s.clientWidth * .3) : 0); place(); }
let last = 0; function frame(ts) { requestAnimationFrame(frame); if (document.hidden) { last = ts; return; } const dt = clamp((ts - last) / 1000, .001, .05); last = ts;
  if (!message && shown !== null && Math.abs(target - shown) > .004) { shown += (target - shown) * Math.min(1, dt * 7); if (Math.abs(target - shown) < .02) shown = target; $('num').textContent = secs(shown); }
  if (listening) liveStep(dt); if (cloth && (listening || cloth.busy)) cloth.draw(dt, !!listening); }
try { cloth = Cloth($('cloth'), calm); } catch (e) { console.error(e); }
if (S.from === 'mine' && S.mine) { const h = S.have; home(); S.have = h; all(); } else visit(S.from in ROOMS ? S.from : 'flat', true);
if (S.mine) $('mic').textContent = 'Measure again'; if (cloth) { layout(); new ResizeObserver(layout).observe(document.querySelector('.stage')); requestAnimationFrame(frame); } if (location.hash === '#debug') globalThis.dbg = { S, all, got, get L() { return listening; }, play, flip, get playing() { return playing; } };
document.fonts?.ready.then(place); document.addEventListener('visibilitychange', () => { if (document.hidden && listening) $('mic').click(); });
