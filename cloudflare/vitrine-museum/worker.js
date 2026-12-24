// Vitrine's museum: the makers' rooms, their works, and the curator's desk.
// Words live in D1 and pictures in KV. Nothing is public until the curator has hung it.

const WALLS = ["midnight", "bottle", "oxblood", "peacock", "olive", "graphite"];
const FRAMES = ["gold", "black", "walnut", "white", "brass", "none"];
const RESERVED = ["permanent", "gone-in-ten-minutes"]; // rooms that come with the app
const DAY = 864e5;
// KV's free plan gives the whole account 1 GB and 1,000 writes a day, and Taxtray keeps its files there too. The museum leaves room for it.
const MUSEUM_HOLDS = 700e6; // bytes of pictures
const WORKS_A_DAY = 300; // two writes each
const ROOM_HOLDS = 40;
const WAITING_PER_ROOM = 12;
const NEW_ROOMS_A_DAY = 10; // whole neighbourhoods can share one mobile address
const REPORTS_A_DAY = 20;
const LARGE = 1.5e6;
const SMALL = 4e5;

const SAFE = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY" };

class Oops extends Error {
  constructor(status, say) { super(say); this.status = status; }
}
const gone = () => new Oops(404, "That isn’t on view.");
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SAFE, ...headers } });

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, ""), ip = req.headers.get("CF-Connecting-IP") || "local";
    try {
      const reading = req.method === "GET" || req.method === "HEAD";
      const { success } = await (reading ? env.READS : env.WRITES).limit({ key: ip });
      if (!success) throw new Oops(429, "That’s a lot at once. Wait a minute and try again.");
      const c = { req, env, ctx, url, ip, now: Date.now() };
      for (const [method, pattern, handle] of ROUTES) {
        const m = pattern.exec(path);
        if (m && (method === req.method || (method === "GET" && req.method === "HEAD"))) return await handle(c, ...m.slice(1));
      }
      throw new Oops(404, "There’s nothing at this address.");
    } catch (e) {
      if (e instanceof Oops) return json({ error: e.message }, e.status);
      console.error(JSON.stringify({ at: `${req.method} ${path.replace(/[a-z0-9]{12,}/g, "…")}`, error: String(e && e.message), stack: String(e && e.stack).slice(0, 600) }));
      return json({ error: "Something went wrong at the museum. Try again in a minute." }, 500);
    }
  },

  // Once a night: turned-down works, old tallies and leftover pictures go.
  async scheduled(event, env) {
    const now = Date.now(), old = now - 30 * DAY;
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO bin (id) SELECT id FROM works WHERE state IN ('declined', 'down') AND moved_at < ?").bind(old),
      env.DB.prepare("DELETE FROM works WHERE state IN ('declined', 'down') AND moved_at < ?").bind(old),
      env.DB.prepare("DELETE FROM rooms WHERE made_at < ? AND NOT EXISTS (SELECT 1 FROM works WHERE works.room = rooms.id)").bind(old),
      env.DB.prepare("DELETE FROM tally WHERE day < ?").bind(Math.floor(now / DAY) - 1),
    ]);
    await empty(env);
  },
};

const ROUTES = [
  ["GET", /^\/api\/hello$/, ({ env }) => json({ human: env.TURNSTILE_SECRET ? env.TURNSTILE_KEY : "" })],
  ["GET", /^\/api\/museum$/, museum],
  ["GET", /^\/api\/rooms\/([^/]{1,90})$/, room],
  ["GET", /^\/api\/works\/([a-z0-9]{8,20})$/, work],
  ["GET", /^\/api\/find$/, find],
  ["GET", /^\/api\/pic\/([a-z0-9]{8,20})\/([ls])$/, picture],
  ["GET", /^\/r\/([^/]{1,90})$/, shared],
  ["POST", /^\/api\/works$/, send],
  ["PUT", /^\/api\/works\/([a-z0-9]{8,20})$/, relabel],
  ["DELETE", /^\/api\/works\/([a-z0-9]{8,20})$/, takeOff],
  ["POST", /^\/api\/works\/([a-z0-9]{8,20})\/report$/, report],
  ["GET", /^\/api\/mine$/, mine],
  ["PUT", /^\/api\/mine$/, rename],
  ["PUT", /^\/api\/mine\/order$/, order],
  ["DELETE", /^\/api\/mine$/, closeMine],
  ["GET", /^\/api\/desk$/, desk],
  ["POST", /^\/api\/desk\/works\/([a-z0-9]{8,20})$/, decide],
  ["POST", /^\/api\/desk\/rooms\/([a-z0-9]{8,20})$/, decideRoom],
  ["POST", /^\/api\/desk\/reports\/(\d{1,12})$/, settle],
];

/* What visitors see */
const shownWork = (w) => ({ id: w.id, title: w.title, year: w.year, made: w.made, size: w.size, words: w.words, frame: w.frame, mount: w.mount, w: w.w, h: w.h, at: w.hung_at });
const shownRoom = (r, works) => ({ slug: r.slug, title: r.title, maker: r.maker, city: r.city, words: r.words, wall: r.wall, count: r.hung, ...(works && { works: works.map(shownWork) }) });

async function museum({ env, url }) {
  const before = Number(url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER, take = 24;
  const { results: rooms } = await env.DB.prepare("SELECT * FROM rooms WHERE hung > 0 AND last < ? ORDER BY last DESC LIMIT ?").bind(before, take + 1).all();
  const page = rooms.slice(0, take), more = rooms.length > take ? page[take - 1].last : 0;
  let works = [];
  if (page.length) {
    ({ results: works } = await env.DB.prepare(
      `SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY room ORDER BY hung_at DESC) AS nth FROM works WHERE state = 'hung' AND room IN (${page.map(() => "?").join()})) WHERE nth <= 6`,
    ).bind(...page.map((r) => r.id)).all());
  }
  return json({ rooms: page.map((r) => shownRoom(r, works.filter((w) => w.room === r.id))), more }, 200, { "Cache-Control": "public, max-age=30" });
}

async function openRoom(env, slug) {
  const r = await env.DB.prepare("SELECT * FROM rooms WHERE slug = ? AND hung > 0").bind(decode(slug)).first();
  if (!r) throw gone();
  const { results } = await env.DB.prepare("SELECT * FROM works WHERE room = ? AND state = 'hung' ORDER BY place, sent_at").bind(r.id).all();
  return shownRoom(r, results);
}
async function room({ env }, slug) { return json(await openRoom(env, slug), 200, { "Cache-Control": "public, max-age=30" }); }

async function work({ env }, id) {
  const w = await env.DB.prepare("SELECT * FROM works WHERE id = ? AND state = 'hung'").bind(id).first();
  if (!w) throw gone();
  const r = await env.DB.prepare("SELECT * FROM rooms WHERE id = ?").bind(w.room).first();
  return json({ work: shownWork(w), room: shownRoom(r) }, 200, { "Cache-Control": "public, max-age=30" });
}

async function find({ env, url }) {
  const q = tidy(url.searchParams.get("q"), 60);
  if (!q) return json({ works: [] });
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const { results } = await env.DB.prepare(
    `SELECT w.*, r.slug AS r_slug, r.title AS r_title, r.maker AS r_maker, r.wall AS r_wall FROM works w JOIN rooms r ON r.id = w.room
     WHERE w.state = 'hung' AND (w.title LIKE ?1 ESCAPE '\\' OR w.made LIKE ?1 ESCAPE '\\' OR w.year LIKE ?1 ESCAPE '\\' OR r.maker LIKE ?1 ESCAPE '\\' OR r.title LIKE ?1 ESCAPE '\\' OR r.city LIKE ?1 ESCAPE '\\')
     ORDER BY w.hung_at DESC LIMIT 40`,
  ).bind(like).all();
  return json({ works: results.map((w) => ({ ...shownWork(w), room: { slug: w.r_slug, title: w.r_title, maker: w.r_maker, wall: w.r_wall } })) }, 200, { "Cache-Control": "public, max-age=30" });
}

// Hung pictures are for everyone and stay in browsers for an hour. The rest open only for their maker and the curator.
async function picture({ req, env }, id, size) {
  const w = await env.DB.prepare("SELECT state, room FROM works WHERE id = ?").bind(id).first();
  if (!w) throw gone();
  const open = w.state === "hung", tag = `"${id}-${size}"`;
  if (!open && !(await isCurator(req, env)) && (await owner(req, env).catch(() => ({}))).id !== w.room) throw gone();
  const headers = { ...SAFE, "Content-Security-Policy": "default-src 'none'; sandbox", ETag: tag, "Cache-Control": open ? "public, max-age=3600" : "private, no-store" };
  if (open && req.headers.get("If-None-Match") === tag) return new Response(null, { status: 304, headers });
  const { value, metadata } = await env.PICS.getWithMetadata(`${size}:${id}`, { type: "stream", cacheTtl: 86400 });
  if (!value) throw gone();
  return new Response(value, { headers: { ...headers, "Content-Type": metadata.type, ...(metadata.bytes && { "Content-Length": String(metadata.bytes) }) } });
}

// A room's address for sharing. Chat apps read its picture and words from here, people walk straight through to the room.
async function shared({ env, url }, slug) {
  let r; try { r = await openRoom(env, slug); } catch (e) { return Response.redirect(`${url.origin}/app/#/rooms`, 302); }
  const to = `/app/#/room/${encodeURIComponent(r.slug)}`, title = html(`${r.title}, by ${r.maker}`), words = html(r.words.replace(/\s+/g, " ").slice(0, 180) || `${r.count} ${r.count === 1 ? "work" : "works"} on view in Vitrine, the museum anyone can hang their work in.`), w = r.works[0];
  const pic = `${url.origin}/api/pic/${w.id}/s`, small = Math.min(1, 560 / Math.max(w.w, w.h));
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${words}"><meta property="og:type" content="website"><meta property="og:site_name" content="Vitrine"><meta property="og:title" content="${title}"><meta property="og:description" content="${words}"><meta property="og:url" content="${url.origin}/r/${encodeURIComponent(r.slug)}"><meta property="og:image" content="${pic}"><meta property="og:image:width" content="${Math.round(w.w * small)}"><meta property="og:image:height" content="${Math.round(w.h * small)}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0a1628"><meta http-equiv="refresh" content="0;url=${to}"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a1628;color:#f4efe6;font:18px/1.5 system-ui,sans-serif}a{color:#d9bd84}</style></head><body><a href="${to}">Step into ${title}</a></body></html>`,
    { headers: { ...SAFE, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" } });
}

/* What makers do */
async function send({ req, env, ctx, ip, now }) {
  const size = Number(req.headers.get("Content-Length"));
  if (!size || size > LARGE + SMALL + 2e4) throw new Oops(413, "That picture is too big for the museum. Try a smaller photo.");
  const has = req.headers.has("Authorization"), known = has ? await owner(req, env) : null;
  let form, meta;
  try { form = await req.formData(); meta = JSON.parse(form.get("meta")); } catch (e) { throw new Oops(400, "That didn’t arrive in one piece. Try again."); }
  const label = clean(meta.work), large = await photo(form.get("l"), LARGE), small = await photo(form.get("s"), SMALL);
  const held = (await env.DB.prepare("SELECT SUM(bytes) AS n FROM works").first("n")) || 0, bytes = large.bytes.byteLength + small.bytes.byteLength;
  if (held + bytes > MUSEUM_HOLDS) throw new Oops(409, "Every wall is taken right now. Your work is safe on this phone, so please try again another day.");

  const id = code(14), put = [];
  let r = known, key = "";
  if (known) {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(state = 'waiting') AS waiting, MAX(place) AS place FROM works WHERE room = ?").bind(known.id).first();
    if (n.n >= ROOM_HOLDS) throw new Oops(409, `A room holds ${ROOM_HOLDS} works. Take one down to make space.`);
    if (n.waiting >= WAITING_PER_ROOM) throw new Oops(409, `${WAITING_PER_ROOM} of your works are with the curator already. Send more once they’ve been seen.`);
    label.place = (n.place || 0) + 1;
  } else {
    await human(env, meta.human, ip);
    await count(env, ip, "room", NEW_ROOMS_A_DAY, now, "That’s as many new rooms as one address can open in a day. Try again tomorrow.");
    const words = roomWords(meta.room); key = code(32);
    r = { id: code(12), slug: await address(env, words.title), ...words, wall: WALLS.includes(meta.room.wall) ? meta.room.wall : "midnight" };
    put.push(env.DB.prepare("INSERT INTO rooms (id, slug, key, maker, title, city, words, wall, made_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(r.id, r.slug, await hash(key), r.maker, r.title, r.city, r.words, r.wall, now));
    label.place = 1;
  }
  await count(env, "everyone", "work", WORKS_A_DAY, now, "The museum has taken in all it can today. Your work is safe on this phone, so please send it again tomorrow.");
  put.push(env.DB.prepare("INSERT INTO works (id, room, state, title, year, made, size, words, frame, mount, w, h, bytes, place, sent_at, moved_at) VALUES (?, ?, 'waiting', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, r.id, label.title, label.year, label.made, label.size, label.words, label.frame, label.mount, label.w, label.h, bytes, label.place, now, now));
  await Promise.all([["l", large], ["s", small]].map(([k, p]) => env.PICS.put(`${k}:${id}`, p.bytes, { metadata: { type: p.type, bytes: p.bytes.byteLength } })));
  try { await env.DB.batch(put); } catch (e) { ctx.waitUntil(Promise.all([env.PICS.delete(`l:${id}`), env.PICS.delete(`s:${id}`)])); throw e; }
  ctx.waitUntil(tell(env, now, `“${label.title}” by ${r.maker} is waiting for you.`));
  return json({ work: { id }, ...(key && { room: { id: r.id, key, slug: r.slug } }) }, 201);
}

// New words send a work back to the curator. A new frame doesn't.
async function relabel({ req, env, ctx, now }, id) {
  const r = await owner(req, env), w = await env.DB.prepare("SELECT * FROM works WHERE id = ? AND room = ?").bind(id, r.id).first();
  if (!w) throw gone();
  const next = clean({ ...(await body(req)), w: w.w, h: w.h }), same = ["title", "year", "made", "size", "words"].every((k) => next[k] === w[k]);
  const state = same && w.state === "hung" ? "hung" : "waiting";
  await env.DB.batch([
    env.DB.prepare("UPDATE works SET title = ?, year = ?, made = ?, size = ?, words = ?, frame = ?, mount = ?, state = ?, note = '', rev = rev + 1, moved_at = ? WHERE id = ?").bind(next.title, next.year, next.made, next.size, next.words, next.frame, next.mount, state, now, id),
    recount(env, r.id),
  ]);
  if (state === "waiting" && w.state !== "waiting") ctx.waitUntil(tell(env, now, `“${next.title}” by ${r.maker} is waiting for you.`));
  return json({ state });
}

async function takeOff({ req, env, ctx }, id) {
  const r = await owner(req, env), w = await env.DB.prepare("SELECT id FROM works WHERE id = ? AND room = ?").bind(id, r.id).first();
  if (!w) throw gone();
  await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO bin (id) VALUES (?)").bind(id), env.DB.prepare("DELETE FROM works WHERE id = ?").bind(id), recount(env, r.id)]);
  ctx.waitUntil(empty(env));
  return json({ ok: true });
}

async function mine({ req, env }) {
  const r = await owner(req, env);
  const { results } = await env.DB.prepare("SELECT * FROM works WHERE room = ? ORDER BY place, sent_at").bind(r.id).all();
  const words = r.next ? { ...r, ...JSON.parse(r.next) } : r;
  return json({ room: { slug: r.slug, title: words.title, maker: words.maker, city: words.city, words: words.words, wall: r.wall, waiting: !!r.next }, works: results.map((w) => ({ ...shownWork(w), at: w.sent_at, state: w.state, note: w.note })) });
}

// The wall's colour changes at once. New words wait for the curator, and visitors keep reading the old ones until then.
async function rename({ req, env, ctx, now }) {
  const r = await owner(req, env), b = await body(req);
  if (WALLS.includes(b.wall)) await env.DB.prepare("UPDATE rooms SET wall = ? WHERE id = ?").bind(b.wall, r.id).run();
  if (!("title" in b) && !("maker" in b) && !("words" in b) && !("city" in b)) return json({ waiting: !!r.next });
  const next = roomWords({ title: b.title ?? r.title, maker: b.maker ?? r.maker, city: b.city ?? r.city, words: b.words ?? r.words });
  const same = Object.keys(next).every((k) => next[k] === r[k]);
  await env.DB.prepare("UPDATE rooms SET next = ? WHERE id = ?").bind(same ? null : JSON.stringify(next), r.id).run();
  if (!same && !r.next) ctx.waitUntil(tell(env, now, `${r.maker} has new words for their room.`));
  return json({ waiting: !same });
}

async function order({ req, env }) {
  const r = await owner(req, env), { ids } = await body(req);
  if (!Array.isArray(ids) || !ids.length || ids.length > ROOM_HOLDS || !ids.every((i) => typeof i === "string")) throw new Oops(400, "That order didn’t make sense.");
  await env.DB.batch(ids.map((id, i) => env.DB.prepare("UPDATE works SET place = ? WHERE id = ? AND room = ?").bind(i + 1, id, r.id)));
  return json({ ok: true });
}

async function closeMine({ req, env, ctx }) { await close(env, (await owner(req, env)).id); ctx.waitUntil(empty(env)); return json({ ok: true }); }
const close = (env, id) => env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO bin (id) SELECT id FROM works WHERE room = ?").bind(id), env.DB.prepare("DELETE FROM rooms WHERE id = ?").bind(id)]);

async function report({ req, env, ctx, ip, now }, id) {
  const why = tidy((await body(req)).why, 520), w = await env.DB.prepare("SELECT title FROM works WHERE id = ? AND state = 'hung'").bind(id).first();
  if (!w) throw gone();
  if (!why) throw new Oops(400, "Tell the curator what’s wrong with it.");
  await count(env, ip, "report", REPORTS_A_DAY, now, "The curator has your reports. Thank you.");
  await env.DB.prepare("INSERT INTO reports (work, why, at) VALUES (?, ?, ?)").bind(id, why, now).run();
  ctx.waitUntil(tell(env, now, `Someone reported “${w.title}”.`));
  return json({ ok: true });
}

/* The curator's desk */
async function desk({ req, env, ctx }) {
  await curator(req, env); ctx.waitUntil(empty(env));
  const pick = "w.*, r.slug AS r_slug, r.title AS r_title, r.maker AS r_maker, r.city AS r_city, r.words AS r_words, r.wall AS r_wall, r.hung AS r_hung FROM works w JOIN rooms r ON r.id = w.room";
  const [waiting, hung, words, reports, counts] = await env.DB.batch([
    env.DB.prepare(`SELECT ${pick} WHERE w.state = 'waiting' ORDER BY w.moved_at LIMIT 60`),
    env.DB.prepare(`SELECT ${pick} WHERE w.state = 'hung' ORDER BY w.hung_at DESC LIMIT 60`),
    env.DB.prepare("SELECT * FROM rooms WHERE next IS NOT NULL LIMIT 60"),
    env.DB.prepare("SELECT id, work, why, at FROM reports ORDER BY at LIMIT 100"),
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM works WHERE state = 'waiting') AS waiting, (SELECT COUNT(*) FROM works WHERE state = 'hung') AS hung, (SELECT COALESCE(SUM(bytes), 0) FROM works) AS bytes, (SELECT COUNT(*) FROM rooms WHERE hung > 0) AS rooms"),
  ]);
  const full = (w) => ({ ...shownWork(w), at: w.moved_at, state: w.state, rev: w.rev, room: { id: w.room, slug: w.r_slug, title: w.r_title, maker: w.r_maker, city: w.r_city, words: w.r_words, wall: w.r_wall, hung: w.r_hung } });
  const about = reports.results.length ? (await env.DB.prepare(`SELECT ${pick} WHERE w.id IN (${reports.results.map(() => "?").join()})`).bind(...reports.results.map((x) => x.work)).all()).results.map(full) : [];
  return json({
    waiting: waiting.results.map(full), hung: hung.results.map(full),
    words: words.results.map((r) => ({ id: r.id, slug: r.slug, now: { title: r.title, maker: r.maker, city: r.city, words: r.words }, next: JSON.parse(r.next), text: r.next })),
    reports: reports.results.map((x) => ({ id: x.id, why: x.why, at: x.at, work: about.find((w) => w.id === x.work) })).filter((x) => x.work),
    counts: { ...counts.results[0], holds: MUSEUM_HOLDS },
  });
}

async function decide({ req, env, now }, id) {
  await curator(req, env);
  const { do: what, note, rev } = await body(req), state = { hang: "hung", decline: "declined", down: "down" }[what];
  if (!state) throw new Oops(400, "Hang it, decline it, or take it down?");
  const w = await env.DB.prepare("SELECT * FROM works WHERE id = ?").bind(id).first();
  if (!w) throw new Oops(404, "The maker has taken it back.");
  if (w.rev !== rev) throw new Oops(409, "The maker changed this label while you were reading. Look at it once more.");
  await env.DB.batch([
    env.DB.prepare("UPDATE works SET state = ?, note = ?, moved_at = ?, hung_at = CASE WHEN ? = 'hung' THEN COALESCE(hung_at, ?) ELSE hung_at END WHERE id = ? AND rev = ?").bind(state, state === "hung" ? "" : tidy(note, 300, true), now, state, now, id, rev),
    env.DB.prepare("DELETE FROM reports WHERE work = ? AND ? <> 'hung'").bind(id, state),
    recount(env, w.room),
  ]);
  return json({ state });
}

async function decideRoom({ req, env, ctx }, id) {
  await curator(req, env);
  const { do: what, text } = await body(req);
  if (what === "close") { await close(env, id); ctx.waitUntil(empty(env)); return json({ ok: true }); }
  const r = await env.DB.prepare("SELECT next FROM rooms WHERE id = ?").bind(id).first();
  if (!r || !r.next) throw new Oops(404, "There’s nothing waiting for this room.");
  if (r.next !== text) throw new Oops(409, "The maker changed these words while you were reading. Look at them once more.");
  const n = JSON.parse(r.next);
  if (what === "accept") await env.DB.prepare("UPDATE rooms SET title = ?, maker = ?, city = ?, words = ?, next = NULL WHERE id = ? AND next = ?").bind(n.title, n.maker, n.city, n.words, id, text).run();
  else if (what === "refuse") await env.DB.prepare("UPDATE rooms SET next = NULL WHERE id = ? AND next = ?").bind(id, text).run();
  else throw new Oops(400, "Accept the words or keep the old ones?");
  return json({ ok: true });
}

async function settle({ req, env }, id) { await curator(req, env); await env.DB.prepare("DELETE FROM reports WHERE id = ?").bind(Number(id)).run(); return json({ ok: true }); }

/* Who's asking */
const NO_KEY = "This phone doesn’t have the key to that room.";
async function owner(req, env) {
  const [, id, key] = /^Bearer ([a-z0-9]{12})\.([a-z0-9]{32})$/.exec(req.headers.get("Authorization") || "") || [];
  if (!id) throw new Oops(401, NO_KEY);
  const r = await env.DB.prepare("SELECT * FROM rooms WHERE id = ?").bind(id).first();
  if (!r || !same(r.key, await hash(key))) throw new Oops(401, NO_KEY);
  return r;
}
async function isCurator(req, env) {
  const [, key] = /^Bearer desk\.([a-z0-9]{32,64})$/.exec(req.headers.get("Authorization") || "") || [];
  return !!key && !!env.DESK_HASH && same(env.DESK_HASH, await hash(key));
}
async function curator(req, env) { if (!(await isCurator(req, env))) throw new Oops(401, "This desk opens only with the curator’s key."); }

async function human(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return;
  const f = new FormData(); f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(token || "")); f.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f }).then((x) => x.json()).catch(() => ({}));
  if (!r.success) throw new Oops(403, "We couldn’t tell that you’re a person. Wait for the check above the button, then send it again.");
}

async function count(env, ip, what, most, now, say) {
  const who = (await hash(`${env.SALT}|${ip}`)).slice(0, 32), day = Math.floor(now / DAY);
  const n = await env.DB.prepare("INSERT INTO tally (who, what, day) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET n = n + 1 RETURNING n").bind(who, what, day).first("n");
  if (n > most) throw new Oops(429, say);
}

/* Small tools */
const recount = (env, id) => env.DB.prepare("UPDATE rooms SET hung = (SELECT COUNT(*) FROM works WHERE room = rooms.id AND state = 'hung'), last = COALESCE((SELECT MAX(hung_at) FROM works WHERE room = rooms.id AND state = 'hung'), 0) WHERE id = ?").bind(id);

// Pictures leave KV here. If KV is busy they stay on the list and go next time.
async function empty(env) {
  const { results } = await env.DB.prepare("SELECT id FROM bin LIMIT 60").all();
  if (!results.length) return;
  const done = (await Promise.allSettled(results.map(async ({ id }) => { await Promise.all([env.PICS.delete(`l:${id}`), env.PICS.delete(`s:${id}`)]); return id; }))).filter((x) => x.status === "fulfilled").map((x) => x.value);
  if (done.length) await env.DB.batch(done.map((id) => env.DB.prepare("DELETE FROM bin WHERE id = ?").bind(id)));
}

// One email an hour at most, and only if the curator asked for them.
async function tell(env, now, what) {
  if (!env.RESEND_KEY || !env.ALERT_TO) return;
  const { meta } = await env.DB.prepare("INSERT INTO facts (k, v) VALUES ('told', ?1) ON CONFLICT DO UPDATE SET v = excluded.v WHERE CAST(v AS INTEGER) < ?1 - 3600000").bind(String(now)).run();
  if (!meta.changes) return;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env.RESEND_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Vitrine <vitrine@finelytossed.com>", to: [env.ALERT_TO], subject: "Vitrine: " + what, text: `${what}\n\nOpen the desk: https://vitrine.finelytossed.com/desk/\n\nYou get one of these an hour at most.` }) });
  if (!r.ok) console.error(JSON.stringify({ at: "tell", status: r.status }));
}

async function photo(f, most) {
  if (!f || typeof f === "string") throw new Oops(400, "The picture didn’t arrive. Try again.");
  if (f.size > most) throw new Oops(413, "That picture is too big for the museum. Try a smaller photo.");
  const bytes = await f.arrayBuffer(), b = new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength)), at = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  const type = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" : at(0, "RIFF") && at(8, "WEBP") ? "image/webp" : "";
  if (!type) throw new Oops(415, "That doesn’t look like a photo.");
  return { bytes, type };
}

async function body(req) {
  if (Number(req.headers.get("Content-Length")) > 2e4) throw new Oops(413, "That’s too long.");
  try { const b = await req.json(); if (b && typeof b === "object") return b; } catch (e) {}
  throw new Oops(400, "That didn’t arrive in one piece. Try again.");
}

function clean(w) {
  if (!w || typeof w !== "object") throw new Oops(400, "That didn’t arrive in one piece. Try again.");
  const title = tidy(w.title, 80), side = (v) => Math.min(4000, Math.max(1, Math.round(Number(v)) || 1000));
  if (!title) throw new Oops(400, "Give it a title. “Untitled” is fine, too.");
  return { title, year: tidy(w.year, 40), made: tidy(w.made, 120), size: tidy(w.size, 60), words: tidy(w.words, 600, true), frame: FRAMES.includes(w.frame) ? w.frame : "gold", mount: [1, 2].includes(w.mount) ? w.mount : 0, w: side(w.w), h: side(w.h) };
}
function roomWords(r) {
  const maker = tidy(r && r.maker, 60);
  if (!maker) throw new Oops(400, "Add your name, or the name you work under.");
  return { maker, title: tidy(r.title, 60) || `${maker}’s room`, city: tidy(r.city, 60), words: tidy(r.words, 400, true) };
}
// Control characters and text-direction tricks go. Letters from every script stay.
function tidy(v, max, lines) {
  let s = String(v ?? "").normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u2028-\u202e\u2060-\u2069\ufeff]/g, (c) => (c === "\t" ? " " : ""));
  s = lines ? s.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return [...s.trim()].slice(0, max).join("").trim();
}
async function address(env, title) {
  const s = title.normalize("NFKD").replace(/[\u0300-\u036f’']/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  if (s.length > 2 && !RESERVED.includes(s) && !(await env.DB.prepare("SELECT 1 FROM rooms WHERE slug = ?").bind(s).first())) return s;
  return `${s || "room"}-${code(5)}`;
}
const decode = (s) => { try { return decodeURIComponent(s); } catch (e) { throw gone(); } };
const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const LETTERS = "23456789abcdefghjkmnpqrstuvwxyz"; // 31 of them, none easily mistaken for another
function code(n) {
  let s = "";
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && s.length < n) s += LETTERS[b % 31];
  return s;
}
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
function same(a, b) { const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b); return x.byteLength === y.byteLength && crypto.subtle.timingSafeEqual(x, y); }
