import Lenis from "lenis";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const net = navigator.connection || {};
const slow = !!net.saveData || /(^|-)[23]g$/.test(net.effectiveType || "");
const small = matchMedia("(max-width: 860px)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;
const ICON = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>' };

/* smooth wheel scrolling, on a mouse only. It rests when nothing moves. */
let lenis;
if (!calm && mouse) {
  lenis = new Lenis({ lerp: 0.14 });
  let on = 0;
  const tick = (t) => { lenis.raf(t); on = lenis.isScrolling ? requestAnimationFrame(tick) : 0; };
  const wake = () => { if (!on) on = requestAnimationFrame(tick); };
  ["wheel", "scroll", "keydown", "pointerdown"].forEach((e) => addEventListener(e, wake, { passive: true }));
  lenis.wake = wake;
}
/* a stacked panel reports where it is stuck, not where it lives, so ask the flow */
const topOf = (el) => { let y = 0; const p = getComputedStyle(el).position === "sticky"; if (p) el.style.position = "relative"; y = el.getBoundingClientRect().top + scrollY; if (p) el.style.position = ""; return y; };
const goTo = (el) => {
  const y = el.id === "top" ? 0 : Math.max(0, Math.round(topOf(el)));
  if (lenis) { lenis.resize(); lenis.scrollTo(y, { duration: 0.9 }); lenis.wake(); } else scrollTo({ top: y, behavior: calm ? "auto" : "smooth" });
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || a.origin + a.pathname !== location.origin + location.pathname || e.metaKey || e.ctrlKey) return;
  const to = document.getElementById(a.hash.slice(1));
  if (!to) return;
  e.preventDefault();
  if (menu?.open) { menu.close(); lenis?.start(); }
  history.pushState(null, "", a.hash);
  goTo(to);
  if (to.id !== "top") { to.tabIndex = -1; to.focus({ preventScroll: true }); to.style.outline = "none"; }
  if ("toss" in a.dataset) setTimeout(() => toss?.(), 700);
});

/* header: clear over the film, solid after it, away on the way down and back on the way up */
const nav = $("#nav"), menu = $("#menu"), hero = $("#hero");
let lastY = 0;
const heroEnd = () => (hero ? hero.offsetHeight - innerHeight : 0);
addEventListener("scroll", () => {
  const y = scrollY; nav.classList.toggle("is-solid", y > Math.max(8, heroEnd()));
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle("is-up", y > lastY && y > Math.max(400, heroEnd())); lastY = y; }
}, { passive: true });
$("#menuBtn").onclick = () => { menu.showModal(); lenis?.stop(); };
$("#menuX").onclick = () => menu.close();
menu.addEventListener("close", () => lenis?.start());

/* things that happen once, when they come into view */
const once = (els, opt, fn) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach((el) => el && io.observe(el)); };
once($$(".mask:not(.mask--load)"), { rootMargin: "0px 0px -8% 0px" }, (el) => el.classList.add("is-in"));
once([$("#row")], { rootMargin: "0px 0px -22% 0px" }, (el) => el.classList.add("is-in"));

/* poster pictures wait until they are nearly on screen */
once($$("video[data-poster]"), { rootMargin: "1100px 0px" }, (v) => (v.poster = ((calm || slow) && v.dataset.end) || v.dataset.poster));

/* looping film clips: fetched and played only while on screen */
let paused = calm || slow;
const loops = $$("video.loop"), vis = new Set();
const sync = () => loops.forEach((v) => { if (vis.has(v) && !paused) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); });
const vo = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); sync(); }, { threshold: 0.2 });
loops.forEach((v) => vo.observe(v));
const pause = $("#pause");
if (pause) {
  const label = () => { pause.textContent = paused ? "Play the films" : "Pause the films"; pause.setAttribute("aria-pressed", paused); };
  pause.onclick = () => { paused = !paused; label(); sync(); };
  label();
}

/* rendered clips: loaded whole, so they never stop halfway */
const src = (v) => (small && v.dataset.small) || v.dataset.src;
const ready = (v) => new Promise((ok, no) => { if (v.readyState > 3) return ok(); v.addEventListener("canplaythrough", ok, { once: true }); v.addEventListener("error", no, { once: true }); v.preload = "auto"; if (!v.src) v.src = src(v); v.load(); });
/* the cloche and the steel mark play once, then hold their last frame */
$$("video[data-once]").forEach((v) => {
  if (calm || slow) return;
  once([v], { rootMargin: "900px 0px" }, () => { const got = ready(v); once([v], { threshold: 0.55 }, () => got.then(() => v.play()).catch(() => {})); });
  if (mouse) v.addEventListener("click", () => { if (v.ended) { v.currentTime = 0; v.play(); } });
});

/* scroll scenes: how far through a tall section the reader is, 0 to 1 */
const scenes = [];
let due = 0;
const run = () => { due = 0; scenes.forEach((f) => f()); };
const ask = () => (due ||= requestAnimationFrame(run));
addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
const scene = (el, fn) => scenes.push(() => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 1.2 && r.bottom > -innerHeight * 0.2) fn(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))), r); });
const span = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const still = calm || slow;
if (still) root.classList.add("is-still");

/* a clip that follows the scroll: every frame is a key frame, held in memory, so it can be stepped either way */
const follow = (v) => {
  let want = 0, at = -1, on = 0, got;
  const load = () => (got ||= fetch(src(v)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { v.src = URL.createObjectURL(b); v.preload = "auto"; v.load(); return new Promise((ok, no) => { v.addEventListener("loadeddata", ok, { once: true }); v.addEventListener("error", no, { once: true }); }); }));
  const step = () => { const now = at + (want - at) * 0.24, near = Math.abs(want - now) < 0.012; at = near ? want : now; const free = !v.seeking; if (free) v.currentTime = at; on = near && free ? 0 : requestAnimationFrame(step); };
  return { load, stop() { cancelAnimationFrame(on); on = 0; }, get at() { return at; }, set at(t) { at = t; }, to(t) { want = Math.min(t, (v.duration || t) - 0.02); if (at < 0) at = v.currentTime; if (!on) on = requestAnimationFrame(step); } };
};

/* the pan: tossed when the page opens, everything hangs in the air, and your scroll lets it fall */
let toss;
const pan = $("#pan");
if (pan && !still) {
  const v = $("#panV"), end = $("#panEnd"), clip = follow(v), TOP = 23 / 24;
  let p = 0, busy = 0;
  const float = () => { if (!busy) return; const u = v.currentTime / TOP; if (u >= 1 || p > 0.02) { v.pause(); busy = 0; clip.at = v.currentTime; if (p > 0.02) paint(); else { v.currentTime = TOP; clip.at = TOP; pan.classList.add("is-top"); } return; } v.playbackRate = Math.max(0.22, 1 - 0.8 * Math.max(0, u - 0.45) / 0.55); requestAnimationFrame(float); };
  const paint = () => {
    hero.classList.toggle("is-gone", p > 0.13); hero.classList.toggle("is-story", p > 0.34 && p < 0.8);
    if (!v.src || busy) return;
    pan.classList.toggle("is-top", p < 0.004); pan.classList.toggle("is-end", p > 0.93 && !!end.src);
    if (p > 0 || clip.at > TOP) clip.to(TOP + span(p, 0.03, 0.92) * ((v.duration || 3.16) - TOP));
  };
  const fly = () => clip.load().then(() => { if (p > 0.02) { pan.classList.add("is-live"); return paint(); } clip.stop(); pan.classList.remove("is-top"); busy = 1; v.currentTime = 0; return v.play().then(() => { pan.classList.add("is-live"); float(); }); }).catch(() => { busy = 0; pan.classList.remove("is-live"); });
  toss = () => { if (p > 0.02) { goTo(hero); setTimeout(fly, 950); } else if (!busy) fly(); throwWord?.(); };
  scene(hero, (q) => { p = q; paint(); });
  $("#toss").onclick = toss;
  const start = () => { fly(); setTimeout(() => (end.src = end.dataset.src), 2500); };
  document.readyState === "complete" ? start() : addEventListener("load", start, { once: true });
} else $("#toss")?.remove();

/* the cloche opens under your scroll */
const lid = $("#lidV");
if (lid && !still) { const c = follow(lid); let ok = 0, q = 0; once([$("#lift")], { rootMargin: "1200px 0px" }, () => c.load().then(() => { ok = 1; c.to(span(q, 0.08, 0.8) * lid.duration); }).catch(() => {})); scene($("#lift"), (p) => { q = p; if (ok) c.to(span(p, 0.08, 0.8) * lid.duration); }); }

/* pictures settle as their screen arrives */
if (!calm) $$(".course, .card").forEach((el) => { const pic = $(".card__pic", el); scene(el, (p, r) => pic.style.setProperty("--in", Math.max(0, Math.min(1, 1 - r.top / innerHeight)).toFixed(3))); });

/* tickets slide along the rail one behind the other, swing to a stop and get their stamp */
const rail = $("#process");
if (rail) {
  const ts = $$(".ticket", rail), wide = matchMedia("(min-width: 861px)");
  if (still) ts.forEach((t) => t.classList.add("is-in"));
  else {
    const mode = () => { rail.classList.toggle("is-live", wide.matches); if (!wide.matches) ts.forEach((t) => (t.style.transform = "")); }; mode(); wide.addEventListener("change", mode);
    scene(rail, (p, r) => { if (!wide.matches) return; const q = r.top > 0 ? 0 : p; ts.forEach((t, i) => { const u = span(q, i * 0.2, i * 0.2 + 0.24), e = 1 - (1 - u) ** 3; t.style.transform = u < 1 ? `translateX(${(1 - e) * (innerWidth * 1.05 - t.offsetLeft)}px) rotate(${7 * Math.sin(u * Math.PI * 1.7) * (1 - u)}deg)` : ""; t.classList.toggle("is-in", u >= 1); }); });
    once(ts, { threshold: 0.7 }, (t) => { if (!wide.matches) t.classList.add("is-in"); });
  }
}
addEventListener("load", ask); ask();

/* "Finely Tossed.": every letter is a small weight on a spring. They are thrown up when the page opens, the cursor
   pushes them aside, a click throws them again, and they jump when you scroll. */
let throwWord;
const words = calm ? [] : $$(".word").map((word) => {
  $$(".word__l", word).forEach((l) => [...l.childNodes].forEach((n) => { if (n.nodeType === 3) n.replaceWith(...[...n.textContent].map((c) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; return s; })); }));
  const bs = $$(".ch, i", word).map((el) => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, air: 0, wait: 0 })), m = { x: 0, y: 0, on: false }, R = Math.random;
  let on = 0, last = 0, seen = false;
  const measure = () => { bs.forEach((b) => (b.el.style.transform = "none")); const o = word.getBoundingClientRect(); bs.forEach((b) => { const r = b.el.getBoundingClientRect(); b.hx = r.left - o.left + r.width / 2; b.hy = r.top - o.top + r.height / 2; b.w = r.width; }); };
  const step = (t) => {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t; let e = 0; const o = m.on ? word.getBoundingClientRect() : null;
    bs.forEach((b) => {
      if (b.wait > 0) { b.wait -= dt; e = 9; return; }
      let ax = 0, ay = 0, ar = 0;
      if (b.air > 0) { b.air -= dt; ay = 3200; } else { ax = -95 * b.x - 12 * b.vx; ay = -95 * b.y - 12 * b.vy; ar = -110 * b.r - 13 * b.vr; }
      if (o) { const dx = o.left + b.hx + b.x - m.x, dy = o.top + b.hy + b.y - m.y, d = Math.hypot(dx, dy) || 1, z = Math.max(130, b.w * 1.5); if (d < z) { const f = (1 - d / z) * 8000; ax += (dx / d) * f; ay += (dy / d) * f; ar += (dx / d) * f * 0.06; } }
      b.vx += ax * dt; b.vy += ay * dt; b.vr += ar * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) rotate(${b.r.toFixed(1)}deg)`;
      e = Math.max(e, Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.r) + (Math.abs(b.vx) + Math.abs(b.vy)) * 0.05);
    });
    if (e > 0.25 && seen) on = requestAnimationFrame(step); else { on = 0; if (e <= 0.25) bs.forEach((b) => { b.x = b.y = b.r = b.vx = b.vy = b.vr = 0; b.el.style.transform = ""; }); }
  };
  const go = () => { if (!on && seen) { last = performance.now(); on = requestAnimationFrame(step); } };
  const toss = (below) => { measure(); bs.forEach((b, i) => { if (below) { b.x = (R() - 0.5) * 160; b.y = innerHeight * 0.75 + R() * 80; b.r = (R() - 0.5) * 90; b.vx = (R() - 0.5) * 300; b.vy = -(1700 + R() * 500); b.vr = (R() - 0.5) * 900; b.air = 0.3 + i * 0.012; b.wait = i * 0.018; b.el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`; } else { b.vx += (R() - 0.5) * 700; b.vy -= 900 + R() * 700; b.vr += (R() - 0.5) * 1100; b.air = 0.32 + R() * 0.18; b.wait = R() * 0.08; } }); go(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(word);
  if (mouse) { const zone = word.closest(".stage, .foot"); zone.addEventListener("pointermove", (e) => { m.x = e.clientX; m.y = e.clientY; m.on = true; if (!bs[0].w) measure(); go(); }); zone.addEventListener("pointerleave", () => (m.on = false)); }
  word.addEventListener("click", () => toss(false)); addEventListener("resize", measure);
  let y0 = scrollY; addEventListener("scroll", () => { const d = Math.max(-60, Math.min(60, scrollY - y0)); y0 = scrollY; if (seen && Math.abs(d) > 2) { bs.forEach((b) => { b.vy -= d * (3 + R() * 9); b.vr += d * (R() - 0.5) * 9; }); go(); } }, { passive: true });
  return { toss, set seen(s) { seen = s; }, hero: !word.classList.contains("word--foot"), word };
});
const big = words.find((w) => w.hero);
if (big) { throwWord = () => big.toss(false); if (scrollY < 40) { big.seen = true; big.toss(true); } }
const foot = words.find((w) => !w.hero); if (foot) once([foot.word], { threshold: 0.5 }, () => foot.toss(false));

/* shelf: things turn a little under the cursor */
if (mouse && !calm) $$(".shelf__row li").forEach((li) => {
  const o = $(".obj__o", li); let f = 4, want = 4, on = 0, ok = false;
  const step = () => { f += (want - f) * 0.22; if (Math.abs(want - f) < 0.04) f = want; o.style.backgroundPositionX = `${(Math.round(f) / 8) * 100}%`; if (f !== want) on = requestAnimationFrame(step); else { on = 0; if (want === 4) o.classList.remove("is-turn"); } };
  const go = (n) => { want = n; if (ok) { o.classList.add("is-turn"); if (!on) on = requestAnimationFrame(step); } };
  li.addEventListener("pointerenter", () => { if (!ok) { const im = new Image(); im.onload = () => { o.style.backgroundImage = `url("${im.src}")`; ok = true; go(want); }; im.src = o.dataset.turn; } });
  li.addEventListener("pointermove", (e) => { const r = li.getBoundingClientRect(); go(Math.max(0, Math.min(8, Math.round(((e.clientX - r.left) / r.width) * 8)))); });
  li.addEventListener("pointerleave", () => go(4));
});

/* the work: filters */
const cards = $$(".card");
$$(".filters button").forEach((b) => (b.onclick = () => {
  $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  const on = cards.filter((c) => { c.hidden = b.dataset.f !== "all" && !c.dataset.cats.split(" ").includes(b.dataset.f); return !c.hidden; });
  $("#count").textContent = `${on.length} projects shown`;
  lenis?.resize(); ask();
}));

/* the film player, with small controls of our own */
const box = $("#cinema");
if (box) {
  const v = $("#cinemaV"), seek = $("#cSeek"), btn = $("#cPlay"), mute = $("#cMute");
  let y = 0, from, held = false;
  const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const paint = () => { const d = v.duration || 0, p = d ? v.currentTime / d : 0; if (!held) seek.value = Math.round(p * 1000); seek.style.setProperty("--p", `${p * 100}%`); seek.setAttribute("aria-valuetext", `${mm(v.currentTime)} of ${mm(d)}`); $("#cTime").textContent = `${mm(v.currentTime)} / ${mm(d)}`; };
  const state = () => { btn.innerHTML = v.paused ? ICON.play : ICON.pause; btn.setAttribute("aria-label", v.paused ? "Play" : "Pause"); };
  const flip = () => (v.paused ? v.play().catch(() => {}) : v.pause());
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-film]");
    if (!b) return;
    y = scrollY; from = b;
    v.poster = b.dataset.poster; v.src = b.dataset.film; v.muted = false; box.style.removeProperty("--r"); $(".cinema__in").classList.toggle("is-up", /vitrine|shoebox|folio|momentum/.test(b.dataset.film)); v.style.setProperty("--r", $(".cinema__in").classList.contains("is-up") ? "9 / 16" : "16 / 9");
    $("#cinema-t").textContent = b.dataset.title; $("#cinemaN").textContent = b.dataset.note || "";
    mute.hidden = "mute" in b.dataset; mute.textContent = "Sound on"; mute.setAttribute("aria-pressed", "false");
    lenis?.stop(); box.showModal(); btn.focus(); v.play().catch(() => {}); state();
  });
  btn.onclick = flip; v.onclick = flip;
  mute.onclick = () => { v.muted = !v.muted; mute.textContent = v.muted ? "Sound off" : "Sound on"; mute.setAttribute("aria-pressed", v.muted); };
  seek.addEventListener("input", () => { held = true; if (v.duration) v.currentTime = (seek.value / 1000) * v.duration; paint(); });
  seek.addEventListener("change", () => (held = false));
  ["timeupdate", "loadedmetadata", "seeked"].forEach((e) => v.addEventListener(e, paint)); ["play", "pause", "ended"].forEach((e) => v.addEventListener(e, state));
  $("#cinemaX").onclick = () => box.close();
  box.addEventListener("close", () => { v.pause(); v.removeAttribute("src"); v.load(); lenis?.start(); from?.focus({ preventScroll: true }); if (scrollY !== y) scrollTo({ top: y, behavior: "instant" }); });
}

/* rows that scroll sideways can be reached with the keyboard */
const reach = () => $$("#track, .looks").forEach((el) => (el.scrollWidth > el.clientWidth + 4 ? (el.tabIndex = 0) : el.removeAttribute("tabindex")));
reach(); addEventListener("resize", reach);

/* before and after */
$$("[data-cmp]").forEach((f) => { const i = $("input", f); i.addEventListener("input", () => f.style.setProperty("--x", `${i.value}%`)); });

/* contact: the form prints a kitchen ticket */
const order = $("#order");
if (order) {
  const slip = $("#slip"), body = $("#slipBody"), f = (n) => order.elements[n];
  let text = "";
  const reachable = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) || (/^[+\d][\d\s().-]*$/.test(s) && s.replace(/\D/g, "").length >= 8 && s.replace(/\D/g, "").length <= 15);
  const wrong = (el, id, msg) => { $(id).textContent = msg; msg ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid"); return !!msg; };
  order.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = f("who").value.trim(), at = f("reach").value.trim(), brief = f("brief").value.trim();
    const need = $$("[name=need]:checked", order).map((x) => x.value).join(", ");
    const a = wrong(f("reach"), "#err-reach", !at ? "Leave an email or a WhatsApp number, so we can answer you." : reachable(at) ? "" : "That doesn't look like an email or a phone number. Check it once?");
    const b = wrong(f("brief"), "#err", brief || need ? "" : "Pick what you need, or tell us in a line, and we'll print it.");
    if (a || b) return f(a ? "reach" : "brief").focus();
    $("#slipMeta").textContent = new Date().toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const list = [["Name", name], ["Reply to", at], ["Order", need], ["Notes", brief]].filter((r) => r[1]);
    const dl = document.createElement("dl");
    list.forEach(([k, v]) => { const d = document.createElement("div"), t = document.createElement("dt"), x = document.createElement("dd"); t.textContent = k; x.textContent = v; d.append(t, x); dl.append(d); });
    body.replaceChildren(dl);
    text = `Hello Finely Tossed,\n\n${list.map(([k, v]) => `${k}: ${v}`).join("\n")}\n`;
    const mail = $("#sendMail"), wa = $("#sendWa");
    mail.href = `mailto:${mail.dataset.to}?subject=${encodeURIComponent("New project" + (need ? ": " + need : ""))}&body=${encodeURIComponent(text)}`;
    if (wa) wa.href = `https://wa.me/${wa.dataset.n}?text=${encodeURIComponent(text)}`;
    $("#slipGo").hidden = false;
    slip.classList.remove("is-print"); void slip.offsetWidth; slip.classList.add("is-print");
    if (small) goTo($("#printer"));
    slip.focus({ preventScroll: true });
  });
  $("#copy").onclick = async (e) => { try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied"; } catch { e.target.textContent = "Couldn't copy. Select the text above."; } setTimeout(() => (e.target.textContent = "Copy the ticket"), 2200); };
}

/* the cursor: your own arrow stays, a ring follows it. Buttons pull it in, work turns it into a label. */
if (mouse && !calm) {
  const cur = document.createElement("div"); cur.className = "cur"; cur.setAttribute("aria-hidden", "true"); cur.innerHTML = '<b class="cur__ring"><span></span></b>';
  const dots = [0, 1, 2, 3].map((i) => { const d = document.createElement("div"); d.className = "dot"; d.setAttribute("aria-hidden", "true"); return { el: d, x: 0, y: 0 }; });
  document.body.append(...dots.map((d) => d.el), cur);
  const say = $("span", cur); let mx = 0, my = 0, x = 0, y = 0, on = 0, hold = null, last = 0;
  const frame = (t) => {
    const dt = Math.min(3, (t - last) / 16.7 || 1); last = t;
    let tx = mx, ty = my;
    if (hold) { const r = hold.getBoundingClientRect(); tx = r.left + r.width / 2 + (mx - r.left - r.width / 2) * 0.35; ty = r.top + r.height / 2 + (my - r.top - r.height / 2) * 0.35; }
    const k = 1 - Math.pow(0.74, dt); x += (tx - x) * k; y += (ty - y) * k;
    cur.style.transform = `translate3d(${x}px,${y}px,0)`;
    let px = mx, py = my, far = 0;
    dots.forEach((d, i) => { const q = 1 - Math.pow(0.5 + i * 0.09, dt); d.x += (px - d.x) * q; d.y += (py - d.y) * q; const gap = Math.hypot(mx - d.x, my - d.y); far = Math.max(far, gap); d.el.style.transform = `translate3d(${d.x}px,${d.y}px,0)`; d.el.style.opacity = Math.min(0.5 - i * 0.1, gap / 60); px = d.x; py = d.y; });
    on = Math.abs(tx - x) + Math.abs(ty - y) + far > 0.3 ? requestAnimationFrame(frame) : 0;
  };
  const look = (el) => {
    const lab = el?.closest?.("[data-label]"), btn = lab ? null : el?.closest?.(".btn, .filters button, .ctl__b");
    hold = btn; cur.classList.toggle("is-pull", !!btn); cur.classList.toggle("is-say", !!lab); if (lab) say.textContent = lab.dataset.label;
  };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; if (!cur.classList.contains("is-on")) { x = mx = e.clientX; y = my = e.clientY; dots.forEach((d) => { d.x = x; d.y = y; }); cur.classList.add("is-on"); } mx = e.clientX; my = e.clientY; look(e.target); if (!on) { last = performance.now(); on = requestAnimationFrame(frame); } }, { passive: true });
  addEventListener("scroll", () => { if (cur.classList.contains("is-on")) look(document.elementFromPoint(mx, my)); }, { passive: true });
  root.addEventListener("pointerleave", () => cur.classList.remove("is-on"));
}
