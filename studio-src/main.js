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
  history.pushState(null, "", a.hash);
  if (menu?.open) {
    /* the page moves while the menu still covers it, then the menu lifts away */
    if (lenis) { lenis.resize(); lenis.scrollTo(to.id === "top" ? 0 : Math.round(topOf(to)), { immediate: true, force: true }); } else scrollTo({ top: to.id === "top" ? 0 : topOf(to), behavior: "instant" });
    shut(menu, 380);
  } else goTo(to);
  if (to.id !== "top") { to.tabIndex = -1; to.focus({ preventScroll: true }); to.style.outline = "none"; }
  if ("toss" in a.dataset) setTimeout(() => toss?.(), 1000);
});

/* a dialog leaves the way it came: its closing motion plays, then it closes */
const shut = (d, ms) => { if (!d.open || d.dataset.out) return; if (calm) return d.close(); d.dataset.out = ""; setTimeout(() => { d.close(); delete d.dataset.out; }, ms); };
/* going to another page of ours: the thing you pressed answers first, then the page changes. Browsers that can't
   carry one page into the next get a short scale and fade instead. */
const leave = (href, el) => {
  if (calm) return void (location.href = href);
  el?.classList.add("is-go");
  setTimeout(() => { if ("onpagereveal" in window) location.href = href; else { root.classList.add("is-leaving"); setTimeout(() => (location.href = href), 240); } }, el ? 150 : 0);
};
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || !/^http/.test(a.protocol) || a.pathname === location.pathname) return;
  e.preventDefault(); leave(a.href, a);
});

/* header: always there. Clear over the pan, solid after it. */
const nav = $("#nav"), menu = $("#menu"), hero = $("#hero");
let heroEnd = 8;
const measureHero = () => (heroEnd = Math.max(8, hero ? hero.offsetHeight - innerHeight - 60 : 0));
measureHero(); addEventListener("resize", measureHero);
const solid = () => nav.classList.toggle("is-solid", scrollY > heroEnd);
addEventListener("scroll", solid, { passive: true }); solid();
$("#menuBtn").onclick = () => { menu.showModal(); lenis?.stop(); };
$("#menuX").onclick = () => shut(menu, 380);
menu.addEventListener("cancel", (e) => { if (!calm) { e.preventDefault(); shut(menu, 380); } });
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
  /* one small round button, no words. The films themselves answer to a click too. */
  const film = $$("[data-films]");
  const label = () => { pause.innerHTML = paused ? ICON.play : ICON.pause; pause.setAttribute("aria-label", paused ? "Play the films" : "Pause the films"); film.forEach((f) => (f.dataset.cue = paused ? "play" : "pause")); };
  [pause, ...film].forEach((el) => (el.onclick = () => { paused = !paused; label(); sync(); }));
  label();
}

/* rendered clips: loaded whole, so they never stop halfway */
const src = (v) => (small && v.dataset.small) || v.dataset.src;
const ready = (v) => new Promise((ok, no) => { if (v.readyState > 3) return ok(); v.addEventListener("canplaythrough", ok, { once: true }); v.addEventListener("error", no, { once: true }); v.preload = "auto"; if (!v.src) v.src = src(v); v.load(); });
/* the steel mark makes a full turn, stands still in the steam for a moment (a second clip, from its last frame), then turns again,
   for as long as you look at it */
const steel = $("#steel");
if (steel && !calm && !slow) {
  const a = $("#ftA"), b = $("#ftB");
  let seen = false, done = false, on = false, rest = 0;
  const turn = () => { if (!done || !seen) return; done = false; a.currentTime = 0; a.play().then(() => { steel.classList.remove("is-held"); setTimeout(() => { if (!done) b.pause(); }, 700); }).catch(() => { done = true; }); };
  const keep = () => { const v = done ? b : a; if (seen && on && !document.hidden) v.play().catch(() => {}); else { a.pause(); b.pause(); } };
  once([steel], { rootMargin: "900px 0px" }, () => { const got = ready(a); a.addEventListener("playing", () => { b.src = src(b); b.preload = "auto"; b.load(); }, { once: true }); once([steel], { threshold: 0.5 }, () => got.then(() => { on = true; keep(); }).catch(() => {})); });
  a.addEventListener("ended", () => { done = true; keep(); });
  b.addEventListener("playing", () => { if (!done) return; steel.classList.add("is-held"); clearTimeout(rest); rest = setTimeout(turn, 2600); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; keep(); }).observe(steel);
  document.addEventListener("visibilitychange", keep);
  if (mouse) steel.addEventListener("click", turn);
}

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

/* the pan: one clip that ends exactly as it begins, so it can go round for ever. The button plays a second clip, a
   bigger toss, which starts from the pan at rest and comes back to the same rest. Click the pan itself to stop it anywhere. */
let toss;
/* the pan button: its letters are what is in the pan. Press it and they fly, turn over and land where they were. */
$$(".skillet").forEach((b) => {
  const t = $(".skillet__t", b), p = $(".skillet__p", b), R = Math.random;
  t.replaceChildren(...[...t.textContent].map((c) => { const s = document.createElement("span"); s.textContent = c === " " ? "\u00a0" : c; return s; }));
  if (calm) return;
  b.addEventListener("click", () => {
    if (b.dataset.busy) return; b.dataset.busy = 1;
    b.classList.remove("is-toss"); void b.offsetWidth; b.classList.add("is-toss");
    p.animate([{ transform: "none", easing: "ease-in-out" }, { transform: "translateY(5px) rotate(6deg)", offset: 0.14, easing: "cubic-bezier(.2,.7,.3,1)" }, { transform: "translate(-4px,-16px) rotate(-17deg)", offset: 0.32, easing: "ease-in-out" }, { transform: "translateY(-3px) rotate(-3deg)", offset: 0.62, easing: "ease-in" }, { transform: "translateY(5px) rotate(3deg)", offset: 0.8, easing: "ease-out" }, { transform: "translateY(-1px) rotate(-.6deg)", offset: 0.92, easing: "ease-in-out" }, { transform: "none" }], { duration: 1080 }).onfinish = () => { delete b.dataset.busy; };
    [...t.children].forEach((s, i) => { const h = -(b.offsetHeight * (0.62 + R() * 0.4)), x = (R() - 0.5) * 26, r = (R() < 0.5 ? -1 : 1) * (R() < 0.35 ? 360 : 180 + R() * 60), end = Math.round(r / 360) * 360; s.animate([{ transform: "none", easing: "cubic-bezier(.2,.75,.45,1)" }, { transform: `translate(${x}px,${h}px) rotate(${r * 0.5}deg)`, offset: 0.46, easing: "cubic-bezier(.55,0,.8,.35)" }, { transform: `translate(0,3px) rotate(${end}deg)`, offset: 0.86, easing: "ease-out" }, { transform: `translate(0,-4px) rotate(${end}deg)`, offset: 0.93, easing: "ease-in" }, { transform: `translate(0,0) rotate(${end}deg)` }], { duration: 760, delay: 190 + i * 9 }); });
  });
});
const pan = $("#pan");
/* on a phone the header already says "Start a project", so the pan's own buttons take that place */
if (pan && small && !still) $(".hero__cta").append($(".hero__toss"));
if (pan && !still) {
  const a = $("#panA"), b = $("#panB"), stop = $("#panPause"), REST = 3.86;
  let held = false, seen = true, big = 0, got;
  const show = (v) => [a, b].forEach((x) => x.classList.toggle("is-on", x === v));
  const keep = () => { if (seen && !held && !document.hidden) (big === 2 ? b : a).play().catch(() => {}); else { a.pause(); b.pause(); } };
  const label = () => { stop.dataset.cue = held ? "play" : "pause"; stop.setAttribute("aria-label", held ? "Play the pan" : "Pause the pan"); };
  const loadB = () => (got ||= ready(b));
  a.addEventListener("playing", () => { if (big !== 2) show(a); });
  a.addEventListener("canplaythrough", () => setTimeout(() => loadB().catch(() => {}), 600), { once: true });
  b.addEventListener("ended", () => { big = 0; a.currentTime = 0; a.playbackRate = 1; keep(); });
  /* some browsers hold back a film until the first touch */
  ["pointerdown", "keydown", "touchend"].forEach((e) => addEventListener(e, () => a.paused && keep(), { passive: true }));
  document.addEventListener("visibilitychange", keep);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; keep(); }).observe(pan);
  /* bring the loop to rest, quickly if it is mid-air, then throw */
  const throwBig = () => {
    held = false; label(); keep();
    if (big) return;
    big = 1; loadB().catch(() => {});
    const wait = () => {
      const t = a.currentTime, rest = t < 0.14 || t >= REST;
      a.playbackRate = rest ? 1 : 2.4;
      if (b.error) { big = 0; a.playbackRate = 1; return; }
      if (!rest || b.readyState < 3) return requestAnimationFrame(wait);
      big = 2; b.currentTime = 0;
      b.play().then(() => { show(b); a.pause(); a.playbackRate = 1; }).catch(() => { big = 0; a.playbackRate = 1; });
    };
    wait();
  };
  toss = () => { throwWord?.(); throwBig(); };
  $("#toss").addEventListener("click", () => toss());
  stop.onclick = () => { held = !held; label(); keep(); };
  label();
  const start = () => { a.src = src(a); a.preload = "auto"; keep(); };
  document.readyState === "complete" ? start() : addEventListener("load", start, { once: true });
  /* the page moves on: the words change while the pan goes on tossing */
  scene(hero, (p) => { pan.style.setProperty("--p", p.toFixed(3)); hero.classList.toggle("is-gone", p > 0.3); hero.classList.toggle("is-story", p > 0.42); });
}

/* the cloche opens under your scroll */
const lid = $("#lidV");
if (lid && !still) { const c = follow(lid); let ok = 0, q = 0; once([$("#lift")], { rootMargin: "1200px 0px" }, () => c.load().then(() => { ok = 1; c.to(span(q, 0.08, 0.8) * lid.duration); }).catch(() => {})); scene($("#lift"), (p) => { q = p; if (ok) c.to(span(p, 0.08, 0.8) * lid.duration); }); }

/* pictures settle as their screen arrives */
if (!calm) $$(".course, .card").forEach((el) => { const pic = $(".card__pic", el), hob = $(".hob", el); scene(el, (p, r) => { const v = Math.max(0, Math.min(1, 1 - r.top / innerHeight)).toFixed(3); pic.style.setProperty("--in", v); hob?.style.setProperty("--in", v); }); });

/* kitchen dockets print down from under the rail, one after the other, dead straight, and get their stamp */
const rail = $("#process");
if (rail) {
  const ts = $$(".slot", rail), wide = matchMedia("(min-width: 861px)");
  if (still) ts.forEach((t) => t.classList.add("is-in"));
  else {
    const paper = ts.map((t) => $(".ticket", t));
    const mode = () => { rail.classList.toggle("is-live", wide.matches); if (!wide.matches) paper.forEach((t) => (t.style.transform = "")); };
    mode(); wide.addEventListener("change", mode);
    scene(rail, (p, r) => {
      if (!wide.matches) return;
      const q = r.top > 0 ? Math.max(0, 0.16 - (r.top / innerHeight) * 0.4) : 0.16 + p * 0.84;
      ts.forEach((t, i) => { const u = span(q, i * 0.19, i * 0.19 + 0.24), e = 1 - (1 - u) ** 2; paper[i].style.transform = u < 1 ? `translateY(${((e - 1) * 103).toFixed(2)}%)` : ""; t.classList.toggle("is-in", u >= 1); });
    });
    once(ts, { threshold: 0.6 }, (t) => { if (!wide.matches) t.classList.add("is-in"); });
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

/* click a project: its colour comes in, its object moves, then the project opens. The menu opens and its film starts. */
const naps = [];
if (!calm) cards.forEach((card) => {
  const v = $(".card__v", card), link = $("h3 a", card), k = card.dataset.k; let busy = false;
  if (v) once([card], { rootMargin: "700px 0px" }, () => { v.preload = "auto"; v.src = v.dataset.src; });
  const go = () => { if (k === "ganga") { busy = false; $("[data-film]", card)?.click(); document.addEventListener("close", () => { card.classList.remove("is-lit"); v?.classList.remove("is-on"); }, { capture: true, once: true }); } else leave(link.href); };
  naps.push(() => { busy = false; card.classList.remove("is-lit"); if (v) { v.classList.remove("is-on"); v.pause(); } });
  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (k === "trilogy" && e.currentTarget !== link) return $("[data-film]", card).click();
    if (k === "trilogy") return;
    e.preventDefault(); if (busy) return; busy = true; card.classList.add("is-lit");
    const pic = $(".card__pic", card).getBoundingClientRect(); if (pic.top < -40 || pic.bottom > innerHeight + 200) goTo(card);
    if (!v || v.error || v.readyState < 2) return setTimeout(go, 800);
    v.currentTime = 0; v.addEventListener("ended", () => setTimeout(go, 380), { once: true });
    setTimeout(() => v.play().then(() => v.classList.add("is-on")).catch(go), 260);
  };
  $(".card__pic", card).addEventListener("click", open); link.addEventListener("click", open);
});
/* coming back with the browser's own button: put everything to sleep again */
addEventListener("pageshow", (e) => { if (!e.persisted) return; naps.forEach((f) => f()); $$(".is-go").forEach((x) => x.classList.remove("is-go")); root.classList.remove("is-leaving"); if (menu.open) menu.close(); });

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
  /* a finished film goes back to its poster, never to a black frame */
  v.addEventListener("ended", () => { v.load(); state(); paint(); });
  $("#cinemaX").onclick = () => { v.pause(); shut(box, 300); };
  box.addEventListener("cancel", (e) => { if (!calm) { e.preventDefault(); v.pause(); shut(box, 300); } });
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

/* everything that changes colour changes together */
const together = () => document.getAnimations().forEach((a) => { if (/^live/.test(a.animationName || "")) a.startTime = 0; });
together(); addEventListener("load", together);

/* the cursor: an arrow in the live colour, a ring follows it. Buttons pull it in, work turns it into a label. */
if (mouse && !calm) {
  const cur = document.createElement("div"); cur.className = "cur"; cur.setAttribute("aria-hidden", "true"); cur.innerHTML = '<b class="cur__ring"><span></span><em></em></b>';
  const dots = [0, 1, 2, 3].map((i) => { const d = document.createElement("div"); d.className = "dot"; d.setAttribute("aria-hidden", "true"); return { el: d, x: 0, y: 0 }; });
  const arr = document.createElement("div"); arr.className = "arr"; arr.setAttribute("aria-hidden", "true"); arr.innerHTML = '<svg viewBox="0 0 22 27" width="22" height="27"><path d="M2 2v20.5l5.6-5 3.5 7.6 3.9-1.8-3.4-7.4h7.6z"/></svg>';
  const all = [...dots.map((d) => d.el), cur, arr]; let home = document.body; home.append(...all); together();
  const say = $("span", cur), sign = $("em", cur); let mx = 0, my = 0, x = 0, y = 0, on = 0, hold = null, last = 0;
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
    const cue = el?.closest?.("[data-cue]"), lab = cue ? null : el?.closest?.("[data-label]"), btn = lab || cue ? null : el?.closest?.(".btn, .back, .nav__menu, .filters button, .ctl__b");
    cur.classList.toggle("is-cue", !!cue); if (cue && sign.dataset.is !== cue.dataset.cue) { sign.dataset.is = cue.dataset.cue; sign.innerHTML = ICON[cue.dataset.cue]; }
    hold = btn; cur.classList.toggle("is-pull", !!btn); cur.classList.toggle("is-say", !!lab); if (lab) say.textContent = lab.dataset.label;
  };
  /* an open dialog sits above everything, so the cursor moves into it */
  const move = (to) => { if (to !== home) { home = to; home.append(...all); together(); } };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; move(document.querySelector("dialog[open]") || document.body); root.classList.add("has-arr"); arr.classList.toggle("is-on", !e.target.closest?.("input[type=text], textarea, input[type=range]")); arr.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; if (!cur.classList.contains("is-on")) { x = mx = e.clientX; y = my = e.clientY; dots.forEach((d) => { d.x = x; d.y = y; }); cur.classList.add("is-on"); } mx = e.clientX; my = e.clientY; look(e.target); if (!on) { last = performance.now(); on = requestAnimationFrame(frame); } }, { passive: true });
  addEventListener("click", (e) => cur.classList.contains("is-on") && look(e.target));
  addEventListener("scroll", () => { if (cur.classList.contains("is-on")) look(document.elementFromPoint(mx, my)); }, { passive: true });
  root.addEventListener("pointerleave", () => { cur.classList.remove("is-on"); arr.classList.remove("is-on"); });
  document.addEventListener("close", () => move(document.body), true);
}
