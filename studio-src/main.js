import Lenis from "lenis";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 860px)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;
/* night or daylight. Whatever was photographed in both has a twin whose name ends in -l. */
const themed = () => root.dataset.theme === "light";
const lit = (u, light = themed()) => (light ? u.replace(/(-m)?\.(mp4|webp)$/, "-l$1.$2") : u);
/* what each film has to do when the light changes (swaps), and what it can fetch beforehand (ahead) */
const swaps = [], ahead = [];
const ICON = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>' };

/* Scrolling. A trackpad or a finger is already smooth, so the browser keeps it, off the page's own thread, and nothing here can
   hold it up. Only a mouse wheel that jumps in steps is evened out, from the moment one is used. */
let lenis, rolling = 0;
const roll = (t) => { lenis?.raf(t); rolling = lenis?.isScrolling ? requestAnimationFrame(roll) : 0; };
const wake = () => { if (lenis && !rolling) rolling = requestAnimationFrame(roll); };
let stepping = false, rolled = -1e4;
/* lines instead of pixels, whole notches of 120, or a Mac's 4.0002: that is a wheel. A Mac trackpad counts in whole pixels, three to one. */
const notched = (e) => e.deltaMode !== 0 || (!!e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && Math.abs(e.wheelDeltaY + 3 * e.deltaY) > 1) || (/Mac/.test(navigator.platform) && e.deltaY % 1 !== 0);
if (!calm && mouse) {
  addEventListener("wheel", (e) => {
    if (e.ctrlKey || !e.deltaY || $("dialog[open]")) return;
    if (e.timeStamp - rolled > 180) stepping = notched(e); rolled = e.timeStamp; /* the first turn of a movement tells which hand it is */
    if (stepping) { lenis ||= new Lenis({ lerp: 0.1 }); wake(); } else if (lenis) { lenis.destroy(); lenis = undefined; }
  }, { passive: true });
  ["scroll", "keydown", "pointerdown"].forEach((e) => addEventListener(e, wake, { passive: true }));
}
/* a jump to a part of the page: quick off the mark, long and soft at the end. Any touch of yours takes over. */
let gliding = 0;
const glide = (y, ms = 1000) => {
  const from = scrollY, t0 = performance.now(), end = Math.min(y, root.scrollHeight - innerHeight); cancelAnimationFrame(gliding);
  const step = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / ms)); scrollTo({ top: from + (end - from) * (1 - (1 - p) ** 4), behavior: "instant" }); gliding = p < 1 ? requestAnimationFrame(step) : 0; };
  gliding = requestAnimationFrame(step);
};
["wheel", "touchstart", "pointerdown", "keydown"].forEach((e) => addEventListener(e, () => { cancelAnimationFrame(gliding); gliding = 0; }, { passive: true }));
/* a stacked panel reports where it is stuck, not where it lives, so ask the flow */
const topOf = (el) => { let y = 0; const p = getComputedStyle(el).position === "sticky"; if (p) el.style.position = "relative"; y = el.getBoundingClientRect().top + scrollY; if (p) el.style.position = ""; return y; };
const goTo = (el) => {
  const y = el.id === "top" ? 0 : Math.max(0, Math.round(topOf(el)));
  if (lenis) { lenis.destroy(); lenis = undefined; } if (calm) scrollTo({ top: y, behavior: "instant" }); else glide(y);
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || a.origin + a.pathname !== location.origin + location.pathname || e.metaKey || e.ctrlKey) return;
  const to = document.getElementById(a.hash.slice(1));
  if (!to) return;
  e.preventDefault();
  history.pushState(null, "", a.hash); steps++;
  if (menu?.open) {
    /* the page moves while the menu still covers it, then the menu lifts away */
    if (lenis) { lenis.destroy(); lenis = undefined; } scrollTo({ top: to.id === "top" ? 0 : topOf(to), behavior: "instant" });
    shut(menu, 380);
  } else goTo(to);
  if (to.id !== "top") { to.tabIndex = -1; to.focus({ preventScroll: true }); to.style.outline = "none"; }
});

/* a dialog leaves the way it came: its closing motion plays, then it closes */
const shut = (d, ms) => { if (!d.open || d.dataset.out) return; if (calm) return d.close(); d.dataset.out = ""; setTimeout(() => { d.close(); delete d.dataset.out; }, ms); };
/* going to another page of ours: the thing you pressed answers first, then the page changes. Browsers that can't
   carry one page into the next get a short scale and fade instead. */
const leave = (go, el) => {
  const off = typeof go === "string" ? () => { location.href = go; } : go;
  mark(el);
  if (calm) return void off();
  el?.classList.add("is-go");
  setTimeout(() => { if ("onpagereveal" in window) off(); else { root.classList.add("is-leaving"); setTimeout(off, 240); } }, el?.closest(".shelf") ? 280 : el ? 150 : 0);
};
/* Back means back: the page you came from, with the thing you pressed where it was on your screen. Each page remembers the
   link you left by and how high it stood; the page puts it there again when you return. */
const slot = "left:" + location.pathname, links = [...document.links];
const forget = () => { try { sessionStorage.removeItem(slot); } catch {} };
const mark = (a) => { if (!a || a.matches(".back")) return forget(); try { sessionStorage.setItem(slot, JSON.stringify({ i: links.indexOf(a), href: a.href, top: a.getBoundingClientRect().top })); } catch {} };
/* steps inside this page (a jump to a part of it) are not pages, so Back passes over them */
let steps = 0; addEventListener("popstate", () => { steps = Math.max(0, steps - 1); });
const before = () => {
  const n = self.navigation, at = n?.currentEntry?.index ?? -1, e = at > 0 && n.entries().slice(0, at).reverse().find((x) => !x.sameDocument);
  if (e) return () => n.traverseTo(e.key).finished?.catch(() => {});
  if (!n && document.referrer.startsWith(location.origin + "/") && new URL(document.referrer).pathname !== location.pathname && history.length > 1 + steps) return () => history.go(-1 - steps);
};
const here = (a, ms) => { $$(".is-here").forEach((x) => x.classList.remove("is-here")); if (!a?.closest(".shelf")) return; a.classList.add("is-here"); setTimeout(() => a.classList.remove("is-here"), ms); };
if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
  let was; try { was = JSON.parse(sessionStorage.getItem(slot)); } catch {} forget();
  const a = was && links[was.i];
  if (a && a.href === was.href) {
    here(a, 2600); $("#row")?.classList.add("is-in", "is-set");
    let free = false; const put = () => { const d = a.getBoundingClientRect().top - was.top; if (!free && Math.abs(d) > 1) scrollTo({ top: scrollY + d, behavior: "instant" }); };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => addEventListener(e, () => { free = true; }, { once: true, passive: true }));
    put(); requestAnimationFrame(put); addEventListener("load", () => { put(); setTimeout(put, 120); setTimeout(() => { free = true; }, 700); }, { once: true });
  }
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || !/^http/.test(a.protocol) || a.pathname === location.pathname) return;
  e.preventDefault(); leave((a.matches(".back") && before()) || a.href, a);
});

/* header: always there. Clear over the pan, solid after it. */
const nav = $("#nav"), menu = $("#menu"), hero = $("#hero");
let heroEnd = 8;
const measureHero = () => (heroEnd = Math.max(8, hero ? hero.offsetHeight - innerHeight - 60 : 0));
measureHero(); addEventListener("resize", measureHero);
let low; const solid = () => { const v = scrollY > heroEnd; if (v !== low) nav.classList.toggle("is-solid", (low = v)); };
addEventListener("scroll", solid, { passive: true }); solid();
$("#menuBtn").onclick = () => { menu.showModal(); menu.focus({ preventScroll: true }); lenis?.stop(); }; /* the menu itself is in focus, so nothing in it opens with a ring around it */
$("#menuX").onclick = () => shut(menu, 380);
menu.addEventListener("cancel", (e) => { if (!calm) { e.preventDefault(); shut(menu, 380); } });
menu.addEventListener("close", () => lenis?.start());

/* things that happen once, when they come into view */
const once = (els, opt, fn) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach((el) => el && io.observe(el)); };
once($$(".mask:not(.mask--load)"), { rootMargin: "0px 0px -8% 0px" }, (el) => el.classList.add("is-in"));
once([$("#row")], { rootMargin: "0px 0px -22% 0px" }, (el) => el.classList.add("is-in"));

/* poster pictures wait until they are nearly on screen */
once($$("video[data-poster]"), { rootMargin: "1100px 0px" }, (v) => { const face = () => { const p = (calm && v.dataset.end) || v.dataset.poster; v.poster = "lit" in v.dataset ? lit(p) : p; }; face(); if ("lit" in v.dataset) swaps.push(face); });

/* Moving pictures keep moving. A slow or dropped connection never switches them off: a clip that should be playing and is not
   is asked again, and fetched again if it broke. Where the browser refuses to play by itself (a Mac saving its battery), the
   clip is wound on by hand, picture by picture. */
const wind = (v) => {
  if (v.wound) return; v.wound = true;
  fetch(v.currentSrc || v.src).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { const t = v.currentTime; v.src = URL.createObjectURL(b); v.preload = "auto"; v.load(); v.currentTime = t; }).catch(() => {});
  let last = 0;
  const step = (t) => {
    const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t;
    if (!v.paused) { v.wound = false; return; }
    if (v.due?.() && v.readyState > 1 && !v.seeking) {
      if (!v.rolling) { v.rolling = true; v.dispatchEvent(new Event("playing")); }
      const d = v.duration, n = v.currentTime + dt * v.playbackRate;
      if (n < d - 0.02) v.currentTime = n; else if (v.loop) v.currentTime = 0; else { v.rolling = false; v.dispatchEvent(new Event("ended")); }
    } else if (!v.due?.()) v.rolling = false;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const go = (v) => (v.wound ? Promise.resolve() : v.play().catch((e) => { if (e.name !== "NotAllowedError") throw e; wind(v); }));
const steady = (v, due) => {
  let last = -1, stuck = 0, tries = 0, slow = 0; v.due = () => !document.hidden && due();
  v.addEventListener("error", () => { if (v.src && tries++ < 8) setTimeout(() => { if (v.error) { v.load(); if (v.due()) go(v).catch(() => {}); } }, 700); });
  setInterval(() => {
    if (!v.due() || !v.src || v.wound) { stuck = 0; return; }
    if (v.currentTime !== last) { last = v.currentTime; stuck = tries = 0; return; }
    if (++stuck < 3) return; stuck = 0;
    if (v.error || (v.readyState < 3 && (v.networkState !== 2 || ++slow > 2))) { slow = 0; if (tries++ > 8) return; const t = v.currentTime; v.load(); v.currentTime = t; }
    go(v).catch(() => {});
  }, 1000);
};

/* looping film clips: fetched and played only while on screen */
let paused = calm;
const loops = $$("video.loop"), vis = new Set();
const sync = () => loops.forEach((v) => { if (vis.has(v) && !paused) { if (!v.src) v.src = v.dataset.src; go(v).catch(() => {}); } else v.pause(); });
const vo = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); sync(); }, { threshold: 0.2 });
loops.forEach((v) => { vo.observe(v); if (!calm) steady(v, () => vis.has(v) && !paused); });
const pause = $("#pause");
if (pause) {
  /* one small round button, no words. The films themselves answer to a click too. */
  const film = $$("[data-films]");
  const label = () => { pause.innerHTML = paused ? ICON.play : ICON.pause; pause.setAttribute("aria-label", paused ? "Play the films" : "Pause the films"); film.forEach((f) => (f.dataset.cue = paused ? "play" : "pause")); };
  [pause, ...film].forEach((el) => (el.onclick = () => { paused = !paused; label(); sync(); }));
  label();
}

/* rendered clips: loaded whole, so they never stop halfway */
const src = (v, light) => { const u = (small && v.dataset.small) || v.dataset.src; return "lit" in v.dataset ? lit(u, light) : u; };
const shows = (v) => new Promise((ok) => { v.addEventListener("loadeddata", ok, { once: true }); v.addEventListener("error", ok, { once: true }); });
const ready = (v, left = 4) => loaded(v).catch((e) => { if (!left) throw e; return new Promise((ok) => setTimeout(ok, 1500)).then(() => { v.removeAttribute("src"); return ready(v, left - 1); }); });
const loaded = (v) => new Promise((ok, no) => { if (v.readyState > 3) return ok(); v.addEventListener("canplaythrough", ok, { once: true }); v.addEventListener("error", no, { once: true }); v.preload = "auto"; if (!v.src) v.src = src(v); v.load(); });
/* the steel mark makes a full turn, stands still in the steam for a moment (a second clip, from its last frame), then turns again,
   for as long as you look at it */
const steel = $("#steel");
if (steel && !calm) {
  const a = $("#ftA"), b = $("#ftB");
  let seen = false, done = false, on = false, rest = 0;
  const turn = () => { if (!done || !seen) return; done = false; a.currentTime = 0; go(a).then(() => { steel.classList.remove("is-held"); setTimeout(() => { if (!done) b.pause(); }, 700); }).catch(() => { done = true; }); };
  const keep = () => { const v = done ? b : a; if (seen && on && !document.hidden) go(v).catch(() => {}); else { a.pause(); b.pause(); } };
  once([steel], { rootMargin: "900px 0px" }, () => { const got = ready(a); a.addEventListener("playing", () => { b.src = src(b); b.preload = "auto"; b.load(); }, { once: true }); once([steel], { threshold: 0.5 }, () => got.then(() => { on = true; keep(); }).catch(() => {})); });
  steady(a, () => seen && on && !done); steady(b, () => seen && on && done && !!b.src);
  /* the steam is a pause between two turns. If it is slow to arrive, the mark turns again without it. */
  a.addEventListener("ended", () => { done = true; keep(); clearTimeout(rest); rest = setTimeout(turn, 3200); });
  b.addEventListener("playing", () => { if (!done) return; steel.classList.add("is-held"); clearTimeout(rest); rest = setTimeout(turn, 2600); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && done) { clearTimeout(rest); rest = setTimeout(turn, 2600); } keep(); }).observe(steel);
  document.addEventListener("visibilitychange", keep);
  swaps.push(() => { if (!a.src) return; clearTimeout(rest); done = false; steel.classList.remove("is-held"); b.pause(); a.src = src(a); if (b.src) b.src = src(b); keep(); return shows(a); });
  if (mouse) steel.addEventListener("click", turn);
}

/* scroll scenes: how far through a tall section the reader is, 0 to 1 */
const scenes = [];
let due = 0;
const run = () => { due = 0; const rs = scenes.map((s) => s.el.getBoundingClientRect()); scenes.forEach((s, i) => { const r = rs[i]; if (r.top < innerHeight * s.reach && r.bottom > innerHeight * (1 - s.reach)) s.fn(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))), r, rs); }); };
/* sets a value on an element, and leaves it alone when it is already that */
const set = (el, k, v) => { if (!el || el["_" + k] === v) return; el["_" + k] = v; el.style.setProperty(k, v); };
const ask = () => (due ||= requestAnimationFrame(run));
addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
const scene = (el, fn, reach = 1.2) => scenes.push({ el, fn, reach });
const span = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const still = calm;
if (still) root.classList.add("is-still");

/* a clip that follows the scroll: every frame is a key frame, held in memory, so it can be stepped either way */
const follow = (v) => {
  let want = 0, at = -1, on = 0, got;
  const load = () => (got ||= fetch(src(v)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { v.src = URL.createObjectURL(b); v.preload = "auto"; v.load(); return new Promise((ok, no) => { v.addEventListener("loadeddata", ok, { once: true }); v.addEventListener("error", no, { once: true }); }); }));
  const step = () => { const now = at + (want - at) * 0.24, near = Math.abs(want - now) < 0.012; at = near ? want : now; const free = !v.seeking; if (free) v.currentTime = at; on = near && free ? 0 : requestAnimationFrame(step); };
  return { load, async swap() { if (!got) return; got = 0; cancelAnimationFrame(on); on = 0; const t = Math.max(0, at); try { await load(); v.currentTime = Math.min(t, v.duration - 0.02); } catch {} }, stop() { cancelAnimationFrame(on); on = 0; }, get at() { return at; }, set at(t) { at = t; }, to(t) { want = Math.min(t, (v.duration || t) - 0.02); if (at < 0) at = v.currentTime; if (!on) on = requestAnimationFrame(step); } };
};

/* the pan: one clip that ends exactly as it begins, so it can go round for ever. Click the pan to stop it, click again
   and it goes on. */
const pan = $("#pan");
if (pan && !still) {
  const a = $("#panA"), stop = $("#panPause");
  let held = false, seen = true;
  /* a click holds the pan still while you are on it. Move away, scroll, press again, or just wait six seconds, and it tosses on:
     it can never be left standing. From the keyboard it holds for as long as the button has the focus. */
  const free = () => { if (!held) return; held = false; label(); keep(); };
  const keep = () => { if (seen && !held && !document.hidden) go(a).catch(() => {}); else a.pause(); };
  const label = () => { stop.dataset.cue = held ? "play" : "pause"; stop.setAttribute("aria-label", held ? "Play the pan" : "Pause the pan"); };
  steady(a, () => seen && !held);
  a.addEventListener("playing", () => a.classList.add("is-on"));
  /* some browsers hold back a film until the first touch */
  ["pointerdown", "keydown", "touchend"].forEach((e) => addEventListener(e, () => a.paused && !a.wound && keep(), { passive: true }));
  document.addEventListener("visibilitychange", keep);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; keep(); }).observe(pan);
  let back; stop.onclick = (e) => { held = !held; label(); keep(); clearTimeout(back); if (held && e.detail) back = setTimeout(free, 6000); };
  stop.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") free(); }); stop.addEventListener("blur", free); addEventListener("scroll", free, { passive: true }); addEventListener("pagehide", free); addEventListener("pointerdown", (e) => { if (e.target !== stop) free(); }, { passive: true });
  label();
  /* in the other light: the same toss, picked up at the same moment */
  const kept = {};
  ahead.push((light) => { if (!a.src || !seen) return; const u = src(a, light); return kept[u] || fetch(u).then((r) => (r.ok ? r.blob() : Promise.reject())).then((f) => { kept[u] = URL.createObjectURL(f); }).catch(() => {}); });
  swaps.push(async () => {
    if (!a.src) return; const t = a.currentTime, u = src(a);
    a.classList.remove("is-on"); a.src = kept[u] || u; a.preload = "auto"; const seenIt = shows(a); a.currentTime = t; await seenIt; if (a.videoWidth) a.classList.add("is-on"); keep();
  });
  const start = () => { a.src = src(a); a.preload = "auto"; keep(); };
  /* as soon as the still picture of the pan is there, not when the whole page is */
  const face = $(themed() ? ".t-l img" : ".t-d img", pan); face.decode().catch(() => {}).then(start);
  /* the page moves on: the words change while the pan goes on tossing */
  scene(hero, (p) => { set(pan, "--p", p.toFixed(3)); hero.classList.toggle("is-gone", p > 0.3); hero.classList.toggle("is-story", p > 0.42); });
}

/* the cloche opens under your scroll */
const lid = $("#lidV");
if (lid && !still) { const c = follow(lid); swaps.push(c.swap); let ok = 0, q = 0; once([$("#lift")], { rootMargin: "1200px 0px" }, () => c.load().then(() => { ok = 1; c.to(span(q, 0.08, 0.8) * lid.duration); }).catch(() => {})); scene($("#lift"), (p) => { q = p; if (ok) c.to(span(p, 0.08, 0.8) * lid.duration); }); }

/* pictures settle as their screen arrives */
/* the picture settles and the pan turns as a panel slides in. Both are kept as ready-made layers from just before the panel arrives until the
   next one has covered it, so a step of the scroll only moves them and never has to paint them again. */
if (!calm) $$(".course, .card").forEach((el) => { const pic = $(".card__pic", el), hob = $(".hob", el); let near;
  scene(el, (p, r, rs) => {
    const v = Math.max(0, Math.min(1, 1 - r.top / innerHeight)).toFixed(3); set(pic, "--in", v); set(hob, "--in", v);
    let n = el.nextElementSibling; while (n?.hidden) n = n.nextElementSibling; const k = scenes.findIndex((s) => s.el === n), on = r.top < innerHeight * 1.7 && r.bottom > -innerHeight * 0.7 && !(k >= 0 && rs[k].top <= 0);
    if (on !== near) el.classList.toggle("is-near", (near = on));
  }, 2); });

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
if (big) { if (scrollY < 40) { big.seen = true; big.toss(true); } }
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
  if (v) { once([card], { rootMargin: "700px 0px" }, () => { v.preload = "auto"; v.src = src(v); }); swaps.push(() => { if (v.src) v.src = src(v); }); }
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
addEventListener("pageshow", (e) => { if (!e.persisted) return; forget(); naps.forEach((f) => f()); here($(".is-go"), 2600); $$(".is-go").forEach((x) => x.classList.remove("is-go")); root.classList.remove("is-leaving"); if (menu.open) menu.close(); });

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

/* THE CORD. A rope with weight: pull it down, let go, and the whole site changes from daylight to night. Pull again to go back.
   The rope is a chain of points, drawn with a picture of real three-strand cotton. It moves only when something moves it. */
const meta = $('meta[name="theme-color"]');
const remember = (v) => { try { v ? localStorage.removeItem("dark") : localStorage.setItem("dark", "1"); } catch {} };
const paint = (light) => { if (light) root.dataset.theme = "light"; else delete root.dataset.theme; meta.content = light ? "#e4dac6" : "#0d0b0a"; knob.setAttribute("aria-checked", light); tell(); };
const near = (fn, ms) => Promise.race([Promise.all(fn), new Promise((ok) => setTimeout(ok, ms))]).catch(() => {});
/* the other side's pictures, for what is on screen now, are fetched as soon as a hand reaches for the cord */
let packed;
const pack = (light) => (packed ||= Promise.all([...$$(light ? ".t-l" : ".t-d")].map((el) => {
  const twin = light ? el.previousElementSibling : el.nextElementSibling, r = twin.getBoundingClientRect(), im = el.matches("img") ? el : $("img", el);
  if (!r.width || r.bottom < -innerHeight * 0.4 || r.top > innerHeight * 1.4) return 0;
  im.loading = "eager"; return im.decode().catch(() => {});
}).concat(ahead.map((f) => f(light)))));
let turning = false;
const flip = async () => {
  if (turning) return; turning = true;
  const light = !themed();
  await near([pack(light)], 1500); packed = 0;
  remember(light);
  const change = async () => { paint(light); await near(swaps.map((f) => f()), 700); ask(); };
  if (calm || !document.startViewTransition) { await change(); turning = false; return; }
  root.dataset.flip = light ? "down" : "up";
  const vt = document.startViewTransition(change);
  try {
    await vt.ready;
    /* the blind: its lower edge sags towards the cord while it moves */
    const W = innerWidth + 40, H = innerHeight + 160, edge = (y, sag) => `path("M 0 -400 H ${W} V ${y} Q ${W * 0.66} ${y + sag} 0 ${y} Z")`;
    const down = [{ clipPath: edge(-130, 0) }, { clipPath: edge(H * 0.42, 190), offset: 0.5 }, { clipPath: edge(H, 0) }];
    root.animate(light ? down : down.reverse(), { duration: light ? 950 : 800, easing: "cubic-bezier(.5, 0, .3, 1)", fill: "both", pseudoElement: `::view-transition-${light ? "new" : "old"}(root)` });
  } catch {}
  await vt.finished.catch(() => {}); delete root.dataset.flip; turning = false;
};
const cord = document.createElement("aside"), knob = document.createElement("button"), rope = document.createElement("canvas"), sayIt = document.createElement("span");
cord.className = "cord"; cord.setAttribute("aria-label", "Night or daylight"); knob.type = "button"; knob.setAttribute("role", "switch"); knob.setAttribute("aria-label", "Daylight colours"); sayIt.className = "cord__say"; sayIt.setAttribute("aria-hidden", "true"); rope.setAttribute("aria-hidden", "true");
knob.append(sayIt); cord.append(rope, knob); nav.after(cord);
const tell = () => (sayIt.textContent = themed() ? "Pull for the dark" : "Pull for daylight");
paint(themed());
{
  const W = 260, H = 360, N = 13, ax = W - (small ? 13 : 23), size = small ? 0.82 : 1, thick = 9 * size, turn = 13.5 * size, kw = 30 * size, kh = 40 * size, ARM = 30;
  const dpr = small ? Math.min(3, Math.max(2, devicePixelRatio || 1)) : 2, g = rope.getContext("2d"); rope.width = W * dpr; rope.height = H * dpr;
  const long = () => (small ? (low ? 84 : 116) : low ? 122 : 172);
  let L = long(), s = 1, vs = 0, on = 0, last = 0, quiet = 0, spare = 0, drag = null, auto = 0, art = 0, strip;
  const P = Array.from({ length: N + 1 }, (_, i) => ({ x: ax, y: (L * i) / N, ox: ax, oy: (L * i) / N })), end = P[N];
  const draw = () => {
    knob.style.transform = `translate(${end.x.toFixed(1)}px,${end.y.toFixed(1)}px)`;
    if (art < 2) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    /* the picture of the rope is laid along the curve in thin slices */
    const pts = []; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)]; for (let k = 0; k < 5; k++) { const t = k / 5, t2 = t * t, t3 = t2 * t, f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3); pts.push([f("x"), f("y")]); } } pts.push([end.x, end.y + 3]);
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = themed() ? "rgba(70, 48, 20, .07)" : "rgba(0, 0, 0, .1)"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x - 3, y + 5) : g.moveTo(x - 3, y + 5))); [thick + 6, thick + 3, thick].forEach((w) => { g.lineWidth = w; g.stroke(); });
    let u = 0; for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i], dx = pts[i + 1][0] - x, dy = pts[i + 1][1] - y, d = Math.hypot(dx, dy); if (d < 0.01) continue; const c = dx / d, q = dy / d, w = (d / s / turn) * 72; g.setTransform(dpr * c, dpr * q, -dpr * q, dpr * c, dpr * x, dpr * y); g.drawImage(strip, u % 72, 0, w, 48, -0.3, -thick / 2, d + 0.6, thick); u += w; }
    const e = P[N - 2], r = Math.atan2(end.x - e.x, end.y - e.y); g.setTransform(dpr * Math.cos(r), -dpr * Math.sin(r), dpr * Math.sin(r), dpr * Math.cos(r), dpr * end.x, dpr * end.y); g.shadowColor = themed() ? "rgba(70, 48, 20, .3)" : "rgba(0, 0, 0, .35)"; g.shadowBlur = 5 * dpr; g.shadowOffsetX = -3 * dpr; g.shadowOffsetY = 5 * dpr; g.drawImage(pull, -kw / 2, -1, kw, kh); g.shadowColor = "transparent";
  };
  const step = (dt) => {
    const len = long(); L += (len - L) * Math.min(1, dt * 7);
    if (drag) { const dx = drag.x - ax, dy = drag.y, d = Math.hypot(dx, dy) || 1, far = d > L ? L + 92 * (1 - Math.exp(-(d - L) / 92)) : d; end.x = ax + (dx / d) * far; end.y = Math.max(8, (dy / d) * far); s = Math.max(1, far / L); vs = 0; } else { vs += (-520 * (s - 1) - 30 * vs) * dt; s += vs * dt; }
    const keep = Math.exp(-2.3 * dt), seg = (L * s) / N;
    P.forEach((p, i) => { if (!i || (drag && i === N)) { p.ox = p.x; p.oy = p.y; return; } let vx = (p.x - p.ox) * keep, vy = Math.max(-260 * dt, (p.y - p.oy) * keep); const v = Math.hypot(vx, vy) / dt; if (v > 560) { vx *= 560 / v; vy *= 560 / v; } p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + 2400 * dt * dt; });
    for (let n = 0; n < 14; n++) for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - seg) / d, wa = i ? 1 : 0, wb = i + 1 === N ? (drag ? 0 : 0.18) : 1, w = wa + wb || 1; a.x += dx * k * (wa / w); a.y += dy * k * (wa / w); b.x -= dx * k * (wb / w); b.y -= dy * k * (wb / w); }
  };
  const loop = (t) => {
    spare = Math.min(0.04, spare + (t - last) / 1000); last = t; const x = end.x, y = end.y, m = P[N >> 1].x;
    for (; spare >= 1 / 120; spare -= 1 / 120) step(1 / 120);
    draw();
    quiet = !drag && Math.abs(end.x - x) + Math.abs(end.y - y) + Math.abs(P[N >> 1].x - m) < 0.03 && Math.abs(L - long()) < 0.3 ? quiet + 1 : 0;
    on = quiet > 20 ? 0 : requestAnimationFrame(loop);
  };
  const wake = () => { quiet = 0; if (!on && !calm) { last = performance.now(); on = requestAnimationFrame(loop); } };
  const rest = () => { L = long(); P.forEach((p, i) => { p.x = p.ox = ax; p.y = p.oy = (L * i) / N; }); draw(); };
  const push = (vx, from = 1) => { P.forEach((p, i) => { if (i >= from) p.ox -= (vx * i) / N; }); wake(); };
  /* pressed instead of pulled: the cord does the pulling by itself */
  const byItself = () => {
    if (calm) return flip(); if (auto || turning) return; auto = 1; const y = end.y, x = end.x, t0 = performance.now(); pack(!themed());
    const go = (t) => { const p = Math.min(1, (t - t0) / 230); drag = { x: x - 10 * p, y: y + 84 * (1 - (1 - p) ** 3) }; wake(); if (p < 1) requestAnimationFrame(go); else setTimeout(() => { drag = null; auto = 0; wake(); flip(); }, 70); };
    requestAnimationFrame(go);
  };
  let grab = null, moved = false;
  const at = (e) => { const r = cord.getBoundingClientRect(); return { x: e.clientX - r.left - grab.x, y: e.clientY - r.top - grab.y }; };
  ["pointerenter", "focus"].forEach((e) => knob.addEventListener(e, () => { if (!turning) pack(!themed()); }));
  knob.addEventListener("pointerleave", () => { if (!grab) packed = 0; });
  knob.addEventListener("pointerdown", (e) => { if (e.button || auto) return; const r = cord.getBoundingClientRect(); grab = { x: e.clientX - r.left - end.x, y: e.clientY - r.top - end.y, sx: e.clientX, sy: e.clientY }; moved = false; knob.setPointerCapture(e.pointerId); pack(!themed()); });
  knob.addEventListener("pointermove", (e) => { if (!grab) return; if (!moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 5) return; moved = true; hush(); if (calm) return; drag = at(e); cord.classList.add("is-held"); wake(); });
  const drop = (e) => { if (!grab) return; const far = moved && (calm ? e.clientY - grab.sy > ARM : s * L - L > ARM * 0.62); grab = drag = null; cord.classList.remove("is-held"); wake(); if (far && e.type === "pointerup") flip(); };
  knob.addEventListener("pointerup", drop); knob.addEventListener("pointercancel", drop);
  knob.addEventListener("click", () => { hush(); if (moved) return void (moved = false); byItself(); });
  knob.addEventListener("dragstart", (e) => e.preventDefault());
  /* it hangs in the same air as you: scrolling sways it, a passing cursor brushes it */
  if (!calm) {
    let y0 = scrollY; addEventListener("scroll", () => { const d = Math.max(-50, Math.min(50, scrollY - y0)); y0 = scrollY; if (Math.abs(d) > 3) push(d * 0.012); else if (Math.abs(L - long()) > 0.5) wake(); }, { passive: true });
    if (mouse) addEventListener("pointermove", (e) => { if (grab || auto || e.clientY > end.y + kh || e.clientX < innerWidth - 90) return; const x = e.clientX - cord.getBoundingClientRect().left, i = Math.max(1, Math.min(N, Math.round((e.clientY / end.y) * N))), p = P[i]; if (Math.abs(x - p.x) < 16 && Math.abs(e.movementX) > 1) { p.ox -= Math.max(-3, Math.min(3, e.movementX * 0.22)); wake(); } }, { passive: true });
  } else addEventListener("scroll", () => { if (Math.abs(L - long()) > 1) rest(); }, { passive: true });
  /* the first time, it says what it is for */
  let told = 0; try { told = localStorage.getItem("cord"); } catch {}
  const hush = () => { cord.classList.remove("is-hint"); if (!told) { told = 1; try { localStorage.setItem("cord", "1"); } catch {} } };
  if (!told) setTimeout(() => { if (told || scrollY > heroEnd) return; cord.classList.add("is-hint"); if (!calm) push(2.4); setTimeout(() => cord.classList.remove("is-hint"), 6500); }, 2600);
  const base = import.meta.url, tex = new Image(), pull = new Image(), got = () => { if (++art < 2) return; strip = document.createElement("canvas"); strip.width = 288; strip.height = 48; const c = strip.getContext("2d"); for (let i = 0; i < 4; i++) c.drawImage(tex, i * 72, 0, 72, 48); draw(); };
  tex.onload = pull.onload = got; tex.src = new URL("art/rope.webp", base).href; pull.src = new URL("art/pull.webp", base).href;
  draw();
}
/* another tab, or a page kept in memory, may have pulled the cord meanwhile */
const agree = () => { let v = themed(); try { v = !localStorage.getItem("dark"); } catch {} if (v !== themed()) { paint(v); swaps.forEach((f) => f()); } };
addEventListener("storage", (e) => { if (e.key === "dark") agree(); }); addEventListener("pageshow", (e) => { if (e.persisted) agree(); });

/* everything that changes colour changes together: one step every second and a half, and no work in between */
const born = -parseFloat(root.style.getPropertyValue("--clock")) || 0;
const together = () => { const t = (Date.now() % 180000) - born; document.getAnimations().forEach((a) => { if (/^live/.test(a.animationName || "")) a.currentTime = t < 0 ? t + 180000 : t; }); };
together(); addEventListener("load", together); if (!calm) setInterval(() => document.hidden || together(), 1500); addEventListener("pageshow", together);
/* a button that turns up late (slow line, something just shown) falls in step with the rest at once */
let inStep = 0; addEventListener("animationstart", (e) => { if (/^live/.test(e.animationName) && !inStep) inStep = requestAnimationFrame(() => { inStep = 0; together(); }); });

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
    const k = cur.classList.contains("is-cue") ? 1 : 1 - Math.pow(0.74, dt); x += (tx - x) * k; y += (ty - y) * k;
    cur.style.transform = `translate3d(${x}px,${y}px,0)`;
    let px = mx, py = my, far = 0;
    dots.forEach((d, i) => { const q = 1 - Math.pow(0.5 + i * 0.09, dt); d.x += (px - d.x) * q; d.y += (py - d.y) * q; const gap = Math.hypot(mx - d.x, my - d.y); far = Math.max(far, gap); d.el.style.transform = `translate3d(${d.x}px,${d.y}px,0)`; d.el.style.opacity = Math.min(0.5 - i * 0.1, gap / 60); px = d.x; py = d.y; });
    on = Math.abs(tx - x) + Math.abs(ty - y) + far > 0.3 ? requestAnimationFrame(frame) : 0;
  };
  const look = (el) => {
    const cue = el?.closest?.("[data-cue]"), lab = cue ? null : el?.closest?.("[data-label]"), btn = lab || cue ? null : el?.closest?.(".btn, .back, .nav__menu, .filters button, .ctl__b, .cord:not(.is-held) button");
    cur.classList.toggle("is-cue", !!cue); if (cue && sign.dataset.is !== cue.dataset.cue) { sign.dataset.is = cue.dataset.cue; sign.innerHTML = ICON[cue.dataset.cue]; }
    hold = btn; root.classList.toggle("on-cue", !!cue); cur.classList.toggle("is-pull", !!btn); cur.classList.toggle("is-say", !!lab); if (lab) say.textContent = lab.dataset.label;
  };
  /* an open dialog sits above everything, so the cursor moves into it */
  const move = (to) => { if (to !== home) { home = to; home.append(...all); together(); } };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; move(document.querySelector("dialog[open]") || document.body); root.classList.add("has-arr"); arr.classList.toggle("is-on", !e.target.closest?.("input[type=text], textarea, input[type=range]")); arr.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; if (!cur.classList.contains("is-on")) { x = mx = e.clientX; y = my = e.clientY; dots.forEach((d) => { d.x = x; d.y = y; }); cur.classList.add("is-on"); } mx = e.clientX; my = e.clientY; look(e.target); if (!on) { last = performance.now(); on = requestAnimationFrame(frame); } }, { passive: true });
  addEventListener("click", (e) => cur.classList.contains("is-on") && look(e.target));
  let later = 0; addEventListener("scroll", () => { if (!later) later = setTimeout(() => { later = 0; if (cur.classList.contains("is-on")) look(document.elementFromPoint(mx, my)); }, 140); }, { passive: true });
  root.addEventListener("pointerleave", () => { cur.classList.remove("is-on"); arr.classList.remove("is-on"); root.classList.remove("on-cue"); });
  document.addEventListener("close", () => move(document.body), true);
}
