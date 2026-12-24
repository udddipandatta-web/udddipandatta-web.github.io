// Where the sun is, and what it reaches. No DOM in here, so it can be tested on its own.
const R = Math.PI / 180;

/** Sun position for a UTC time in ms. Altitude includes refraction. Degrees; azimuth clockwise from north. */
export function sun(ms, lat, lon) {
  const n = ms / 864e5 + 2440587.5 - 2451545, T = n / 36525;
  const L = (280.46646 + 36000.76983 * T) % 360, M = (357.52911 + 35999.05029 * T) * R;
  const C = (1.914602 - .004817 * T) * Math.sin(M) + .019993 * Math.sin(2 * M) + .000289 * Math.sin(3 * M);
  const om = (125.04 - 1934.136 * T) * R, l = (L + C - .00569 - .00478 * Math.sin(om)) * R, e = (23.4392911 - .0130042 * T + .00256 * Math.cos(om)) * R;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const ha = (280.46061837 + 360.98564736629 * n + lon) * R - ra, p = lat * R;
  const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(ha));
  const h = alt / R, ref = h > -1 ? 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * R) / 60 : 0;
  return { alt: h + ref, az: (az / R + 360) % 360 };
}

const fmts = {};
/** Offset of a time zone from UTC, in ms, at a given moment. */
export function zone(ms, tz) {
  const f = fmts[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const p = {}; for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4;
}
/** UTC ms for a day of the year and a clock hour in a zone. */
export function moment(year, day, hour, tz, cache) {
  const guess = Date.UTC(year, 0, 1 + day) + hour * 36e5;
  const off = cache ? (cache[day] ??= zone(Date.UTC(year, 0, 1 + day, 12), tz)) : zone(guess, tz);
  return guess - off;
}

/** Direction to the sun in room space: x right, y up, -z out of the main window. */
export function toRoom({ alt, az }, facing) {
  const a = alt * R, d = (az - facing) * R;
  return [Math.cos(a) * Math.sin(d), Math.sin(a), -Math.cos(a) * Math.cos(d)];
}

/** The openings of a room as planes with an outward axis. */
export function windowsOf(room) {
  const w = [{ side: 'back', c: room.w / 2, w: Math.min(room.win.w, room.w - .3), y0: room.win.sill, y1: Math.min(room.win.sill + room.win.h, room.h - .12) }];
  if (room.second !== 'none') w.push({ side: room.second, c: room.d * .5, w: Math.min(1.2, room.d - .4), y0: room.win.sill, y1: w[0].y1 });
  return w;
}

/** Does the sun, in direction s, reach the point p inside the room? */
export function lit(room, wins, p, s) {
  if (s[1] <= .003) return false;
  for (const w of wins) {
    const back = w.side === 'back', out = back ? -s[2] : w.side === 'left' ? -s[0] : s[0];
    if (out <= 1e-4) continue;
    const dist = back ? p[2] : w.side === 'left' ? p[0] : room.w - p[0], t = dist / out;
    const y = p[1] + s[1] * t, along = back ? p[0] + s[0] * t : p[2] + s[2] * t;
    if (y < w.y0 || y > w.y1 || Math.abs(along - w.c) > w.w / 2) continue;
    if (room.shade > 0 && (w.y1 + .1 - y) / s[1] * out < room.shade) continue;
    if (back && room.block.on) {
      const tb = (room.block.far + p[2]) / out, yb = p[1] + s[1] * tb, xb = p[0] + s[0] * tb;
      if (yb < room.block.up * 3 && Math.abs(xb - room.w / 2) < 14) continue;
    }
    return true;
  }
  return false;
}

/** Square metres of floor in the sun. */
export function floorSun(room, wins, s, n = 12) {
  if (s[1] <= .003) return 0;
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (lit(room, wins, [(i + .5) / n * room.w, .01, (j + .5) / n * room.d], s)) k++;
  return k / n / n * room.w * room.d;
}
/** Share of a piece of furniture that is in the sun, 0 to 1. */
export function pieceSun(room, wins, it, size, s) {
  const turn = it.r % 2, w = turn ? size.d : size.w, d = turn ? size.w : size.d; let k = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (lit(room, wins, [it.x + ((i + .5) / 6 - .5) * w, size.h, it.z + ((j + .5) / 6 - .5) * d], s)) k++;
  return k / 36;
}
/** Turns a test over the day into [from, to] stretches, in clock hours. */
export function stretches(test, step = 1 / 12) {
  const out = []; let from = null;
  for (let h = 3; h <= 22 + 1e-6; h += step) { const on = test(h); if (on && from === null) from = h; if (!on && from !== null) { if (h - from > step * 1.5) out.push([from, h]); from = null; } }
  return out;
}

export const CITIES = [
  ['Delhi', 28.61, 77.21, 'Asia/Kolkata'], ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Bengaluru', 12.97, 77.59, 'Asia/Kolkata'], ['Kolkata', 22.57, 88.36, 'Asia/Kolkata'], ['Chennai', 13.08, 80.27, 'Asia/Kolkata'], ['Hyderabad', 17.39, 78.49, 'Asia/Kolkata'], ['Pune', 18.52, 73.86, 'Asia/Kolkata'], ['Ahmedabad', 23.02, 72.57, 'Asia/Kolkata'], ['Jaipur', 26.91, 75.79, 'Asia/Kolkata'], ['Lucknow', 26.85, 80.95, 'Asia/Kolkata'], ['Agartala', 23.83, 91.28, 'Asia/Kolkata'], ['Guwahati', 26.14, 91.74, 'Asia/Kolkata'], ['Kochi', 9.93, 76.27, 'Asia/Kolkata'], ['Goa', 15.5, 73.83, 'Asia/Kolkata'], ['Chandigarh', 30.73, 76.78, 'Asia/Kolkata'],
  ['Amsterdam', 52.37, 4.9, 'Europe/Amsterdam'], ['Auckland', -36.85, 174.76, 'Pacific/Auckland'], ['Bangkok', 13.76, 100.5, 'Asia/Bangkok'], ['Barcelona', 41.39, 2.17, 'Europe/Madrid'], ['Berlin', 52.52, 13.4, 'Europe/Berlin'], ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Cape Town', -33.92, 18.42, 'Africa/Johannesburg'], ['Chicago', 41.88, -87.63, 'America/Chicago'], ['Colombo', 6.93, 79.85, 'Asia/Colombo'], ['Copenhagen', 55.68, 12.57, 'Europe/Copenhagen'], ['Dhaka', 23.81, 90.41, 'Asia/Dhaka'], ['Dubai', 25.2, 55.27, 'Asia/Dubai'], ['Dublin', 53.35, -6.26, 'Europe/Dublin'], ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'], ['Istanbul', 41.01, 28.98, 'Europe/Istanbul'], ['Kathmandu', 27.72, 85.32, 'Asia/Kathmandu'], ['Lagos', 6.52, 3.38, 'Africa/Lagos'], ['Lisbon', 38.72, -9.14, 'Europe/Lisbon'], ['London', 51.51, -.13, 'Europe/London'], ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'], ['Madrid', 40.42, -3.7, 'Europe/Madrid'], ['Melbourne', -37.81, 144.96, 'Australia/Melbourne'], ['Mexico City', 19.43, -99.13, 'America/Mexico_City'], ['Milan', 45.46, 9.19, 'Europe/Rome'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'], ['New York', 40.71, -74.01, 'America/New_York'], ['Paris', 48.86, 2.35, 'Europe/Paris'], ['San Francisco', 37.77, -122.42, 'America/Los_Angeles'], ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'], ['Seoul', 37.57, 126.98, 'Asia/Seoul'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'], ['Stockholm', 59.33, 18.07, 'Europe/Stockholm'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Toronto', 43.65, -79.38, 'America/Toronto'], ['Vancouver', 49.28, -123.12, 'America/Vancouver'],
];
