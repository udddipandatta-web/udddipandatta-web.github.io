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
const bar = () => $("#nav").offsetHeight;
const goTo = (el) => {
  const y = el.id === "top" ? 0 : Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - bar()));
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

/* header: always there. The coral button waits while the same one is in view beside the pan. */
const nav = $("#nav"), menu = $("#menu");
addEventListener("scroll", () => nav.classList.toggle("is-off", scrollY > 8), { passive: true });
const heroCta = $("#heroCta");
if (heroCta) new IntersectionObserver(([e]) => document.body.classList.toggle("cta-out", !e.isIntersecting), { rootMargin: "-60px 0px 0px" }).observe(heroCta);
$("#menuBtn").onclick = () => { menu.showModal(); lenis?.stop(); };
$("#menuX").onclick = () => menu.close();
menu.addEventListener("close", () => lenis?.start());

/* things that happen once, when they come into view */
const once = (els, opt, fn) => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach((el) => el && io.observe(el)); };
once($$(".mask:not(.mask--load)"), { rootMargin: "0px 0px -8% 0px" }, (el) => el.classList.add("is-in"));
once([$("#row"), $("#track")], { rootMargin: "0px 0px -22% 0px" }, (el) => el.classList.add("is-in"));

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
  const label = () => { pause.innerHTML = `${paused ? ICON.play : ICON.pause}<span>${paused ? "Play the films" : "Pause the films"}</span>`; pause.setAttribute("aria-pressed", paused); };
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

/* the pan. The clip holds: the fall you see first, then the whole toss from rest to rest. */
let toss;
const pan = $("#pan");
if (pan) {
  const v = $("#panV"), REST = +v.dataset.rest || 2.3333;
  let got, stop = 0, again = false;
  const load = () => (got ||= ready(v));
  const show = () => pan.classList.add("is-live");
  const watch = () => { if (stop && v.currentTime >= stop) { v.pause(); v.currentTime = stop; stop = 0; if (again) { again = false; toss(); } return; } if (!v.paused) requestAnimationFrame(watch); };
  const run = (from, to) => { stop = to; const go = () => v.play().then(() => { show(); requestAnimationFrame(watch); }); if (Math.abs(v.currentTime - from) < 0.02) return go(); v.addEventListener("seeked", go, { once: true }); v.currentTime = from; };
  toss = () => load().then(() => { if (!v.paused && !v.ended && pan.classList.contains("is-live")) { again = true; return; } run(REST, 0); }).catch(() => {});
  v.addEventListener("ended", () => { if (again) { again = false; toss(); } });
  $("#toss").onclick = toss; v.onclick = toss; $(".pan__still").onclick = toss;
  if (!calm && !slow) { const start = () => load().then(() => { if (!pan.classList.contains("is-live")) run(0, REST); }).catch(() => {}); document.readyState === "complete" ? start() : addEventListener("load", start, { once: true }); }
}

/* shelf: things turn a little under the cursor */
if (mouse && !calm) $$(".shelf__row li").forEach((li) => {
  const o = $(".obj__o", li); let f = 4, want = 4, on = 0, ok = false;
  const step = () => { f += (want - f) * 0.22; if (Math.abs(want - f) < 0.04) f = want; o.style.backgroundPositionX = `${(Math.round(f) / 8) * 100}%`; if (f !== want) on = requestAnimationFrame(step); else { on = 0; if (want === 4) o.classList.remove("is-turn"); } };
  const go = (n) => { want = n; if (ok) { o.classList.add("is-turn"); if (!on) on = requestAnimationFrame(step); } };
  li.addEventListener("pointerenter", () => { if (!ok) { const im = new Image(); im.onload = () => { o.style.backgroundImage = `url("${im.src}")`; ok = true; go(want); }; im.src = o.dataset.turn; } });
  li.addEventListener("pointermove", (e) => { const r = li.getBoundingClientRect(); go(Math.max(0, Math.min(8, Math.round(((e.clientX - r.left) / r.width) * 8)))); });
  li.addEventListener("pointerleave", () => go(4));
});

/* the work: how many are shown decides how they sit, so no row is left half empty */
const cards = $$(".card");
const rows = { 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [2, 3, 2], 8: [2, 3, 3], 10: [2, 3, 2, 3] };
const seat = (on) => {
  if (small) return on.forEach((c, i) => c.classList.toggle("is-two", !i || (on.length % 2 === 0 && i === on.length - 1)));
  let i = 0; for (const n of rows[on.length] || [3]) for (let k = 0; k < n; k++) on[i++]?.classList.toggle("is-two", n === 2);
};
seat(cards);
$$(".filters button").forEach((b) => (b.onclick = () => {
  $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  const on = cards.filter((c) => { c.hidden = b.dataset.f !== "all" && !c.dataset.cats.split(" ").includes(b.dataset.f); return !c.hidden; });
  seat(on);
  $("#count").textContent = `${on.length} projects shown`;
  const list = $("#cards"); list.classList.remove("is-in"); void list.offsetWidth; list.classList.add("is-in");
  lenis?.resize();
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
const reach = () => $$("#track, #row, .strip, .looks").forEach((el) => (el.scrollWidth > el.clientWidth + 4 ? (el.tabIndex = 0) : el.removeAttribute("tabindex")));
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
    const lab = el?.closest?.("[data-label]"), btn = lab ? null : el?.closest?.(".btn, .mini, .filters button, .ctl__b");
    hold = btn; cur.classList.toggle("is-pull", !!btn); cur.classList.toggle("is-say", !!lab); if (lab) say.textContent = lab.dataset.label;
  };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; if (!cur.classList.contains("is-on")) { x = mx = e.clientX; y = my = e.clientY; dots.forEach((d) => { d.x = x; d.y = y; }); cur.classList.add("is-on"); } mx = e.clientX; my = e.clientY; look(e.target); if (!on) { last = performance.now(); on = requestAnimationFrame(frame); } }, { passive: true });
  addEventListener("scroll", () => { if (cur.classList.contains("is-on")) look(document.elementFromPoint(mx, my)); }, { passive: true });
  root.addEventListener("pointerleave", () => cur.classList.remove("is-on"));
}
