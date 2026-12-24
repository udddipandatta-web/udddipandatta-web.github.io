// The battery model. No DOM in here, so it can be tested on its own.

export const ITEMS = {
  bedfan:  { name: 'Bedroom fan',    w: 75,  room: 'bedroom', hot: 'fan2', fan: 1, off: null, on: 1, keep: 9, presets: [['Old fan', 75], ['BLDC fan', 30]] },
  router:  { name: 'Wi-Fi',          w: 12,  hot: 'router', off: null, on: 1, keep: 6, presets: [['Router', 12], ['Router and mesh', 25]] },
  fridge:  { name: 'Fridge',         w: 110, duty: .4, hot: 'fridge', off: null, on: 1, keep: 8, surge: 3, presets: [['Single door', 90], ['Double door', 140], ['Inverter fridge', 80]], note: 'The motor runs about 40% of the time, and that is what gets counted. A closed fridge stays safe for about 4 hours without power.' },
  bedlamp: { name: 'Bedside lamp',   w: 7,   hot: 'bedlamp', off: 23.5, on: 1, keep: 4, presets: [['LED', 7], ['Old bulb', 40]] },
  bedroom: { name: 'Bedroom light',  w: 18,  hot: 'bedroom', off: 23, on: 1, keep: 4, presets: [['LED', 9], ['LED panel', 18], ['Old tube', 40]] },
  livfan:  { name: 'Living fan',     w: 75,  hot: 'fan1', fan: 1, off: 23, on: 1, keep: 3, presets: [['Old fan', 75], ['BLDC fan', 30]] },
  living:  { name: 'Living light',   w: 20,  hot: 'living', off: 23, on: 1, keep: 3, presets: [['LED tube', 20], ['Old tube', 40]] },
  tv:      { name: 'TV',             w: 80,  hot: 'tv', off: 22.5, on: 1, keep: 1, presets: [['32 inch', 50], ['43 inch', 80], ['55 inch', 120]] },
  kitchen: { name: 'Kitchen light',  w: 9,   hot: 'kitchen', off: 22.5, on: 1, keep: 2, presets: [['LED', 9], ['Old bulb', 60]] },
  laptop:  { name: 'Laptop charger', w: 60,  hot: 'laptop', off: 24, on: 1, keep: 2, presets: [['Laptop', 60], ['Gaming laptop', 180], ['Phone only', 15]] },
  study:   { name: 'Study light',    w: 9,   hot: 'study', off: 24, on: 1, keep: 2, presets: [['LED', 9], ['Old bulb', 40]] },
  stufan:  { name: 'Study fan',      w: 75,  hot: 'fan3', fan: 1, off: 24, on: 0, keep: 2, presets: [['Old fan', 75], ['BLDC fan', 30]] },
  string:  { name: 'Terrace lights', w: 15,  hot: 'string', off: 23, on: 0, keep: 0, presets: [['LED string', 15]] },
  ac:      { name: 'AC',             w: 950, duty: .75, hot: 'ac', off: null, on: 0, keep: 1, surge: 1.6, presets: [['1 ton', 950], ['1.5 ton', 1400]], note: 'The compressor rests about a quarter of the time. Most home inverters can’t run an AC at all.' },
  pump:    { name: 'Water pump',     w: 750, hot: 'pump', off: 21.5, on: 0, keep: 0, surge: 2.5, presets: [['0.5 HP', 450], ['1 HP', 750]], note: 'A motor pulls two to three times this for a second when it starts.' },
};

// k: how much a fast discharge shrinks a battery (Peukert). use: share you can take before the inverter cuts out.
export const TYPES = {
  tubular: { label: 'tubular', k: 1.15, use: .85, fade: .07 },
  flat:    { label: 'flat plate', k: 1.22, use: .75, fade: .12 },
  lithium: { label: 'lithium', k: 1.02, use: .92, fade: .025 },
};
const EFF = .85, IDLE = 12, STEP = 5; // minutes

export const clockToHours = s => { const [h, m] = s.split(':').map(Number); return h + m / 60; };

/** Hours from `start` (clock) to the clock time `h`, always 0..24. */
export const after = (start, h) => ((h - start) % 24 + 24) % 24;

export function loadAt(state, t, items = state.items) {
  let avg = 0, peak = 0;
  for (const id in items) {
    const it = items[id];
    if (!it.on || t >= it.until) continue;
    avg += it.w * (ITEMS[id].duty || 1); peak += it.w;
  }
  return { avg, peak };
}

export const usableAh = b => {
  const T = TYPES[b.type];
  return b.ah * T.use * Math.max(.4, 1 - T.fade * b.age) * b.soc / 100;
};

/** Runs the night. Returns hours lasted (Infinity-safe: capped at `horizon`), and the charge curve. */
export function run(state, { battery = state.battery, items = state.items, horizon = 24 } = {}) {
  const T = TYPES[battery.type], V = 12 * battery.count, full = usableAh({ ...battery, soc: 100 });
  let left = usableAh(battery);
  const i20 = battery.ah / 20, limit = battery.va * .8, curve = [], n = horizon * 60 / STEP;
  let dead = null, trip = null;
  for (let i = 0; i <= n; i++) {
    const t = i * STEP / 60;
    curve.push(Math.max(0, left / full));
    if (i === n) break;
    const { avg, peak } = loadAt(state, t, items);
    if (peak > limit && trip === null) { trip = t; }
    const amps = (avg / EFF + IDLE) / V;
    const drain = amps * Math.max(1, (amps / i20)) ** (T.k - 1);
    const next = left - drain * STEP / 60;
    if (next <= 0 && dead === null) { dead = t + STEP / 60 * left / (left - next); left = 0; continue; }
    left = Math.max(0, next);
  }
  return { hours: trip !== null && (dead === null || trip < dead) ? trip : dead ?? horizon, never: dead === null && trip === null, trip, limit, curve, step: STEP / 60 };
}

/** The gentlest set of switch-offs that reaches the goal. */
export function advise(state, goal) {
  const base = run(state);
  if (base.hours >= goal && base.trip === null) return { ok: true, spare: base };
  const items = structuredClone(state.items), changes = [];
  if (base.trip !== null) {
    const big = Object.keys(items).filter(id => items[id].on && items[id].until > base.trip).sort((a, b) => items[b].w - items[a].w);
    for (const id of big) {
      if (run(state, { items }).trip === null) break;
      items[id].on = false; changes.push({ id, off: true });
    }
  }
  const late = after(state.start, 23);
  const order = Object.keys(items).filter(id => items[id].on).sort((a, b) => ITEMS[a].keep - ITEMS[b].keep || items[b].w - items[a].w);
  const reach = () => run(state, { items }).hours >= goal;
  // First pass: switch things off at 11 at night. Second pass: leave them off altogether.
  for (const pass of ['late', 'off']) for (const id of order) {
    if (reach()) break;
    const it = items[id];
    if (!it.on || ITEMS[id].keep >= 9) continue;
    if (pass === 'late') { if (late > goal || it.until <= late) continue; it.until = late; }
    else it.on = false;
    const old = changes.find(c => c.id === id);
    if (old) old.off = pass === 'off'; else changes.push({ id, off: pass === 'off' });
  }
  if (!reach()) {
    for (const id of order) if (ITEMS[id].fan && items[id].on && items[id].w > 30) { items[id].w = 30; changes.push({ id, bldc: true }); if (reach()) break; }
  }
  // Give back anything that turned out not to matter, most missed first.
  for (const c of [...changes].sort((a, b) => ITEMS[b.id].keep - ITEMS[a.id].keep)) {
    const keep = items[c.id]; items[c.id] = structuredClone(state.items[c.id]);
    const r = run(state, { items });
    if (r.hours >= goal && r.trip === null) changes.splice(changes.indexOf(c), 1); else items[c.id] = keep;
  }
  const r = run(state, { items });
  return { ok: false, reach: r.hours >= goal && r.trip === null, hours: r.hours, changes, items, trip: base.trip };
}
