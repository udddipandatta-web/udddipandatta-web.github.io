import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const net = navigator.connection || {};
const slow = !!net.saveData || /(^|-)[23]g$/.test(net.effectiveType || "");
const wide = matchMedia("(min-width: 861px)");
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

/* smooth scroll */
let lenis;
if (!calm && mouse) {
  lenis = new Lenis({ lerp: 0.12, anchors: { offset: 0 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
window.__go = (y) => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: "auto" }));
const goTo = (y) => (lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }));

/* header hides on the way down, returns on the way up */
const nav = $("#nav");
let last = 0;
// over the pinned hero there is nothing for the bar to cover, so it stays clear and the steam can rise past it
const live = document.documentElement.classList.contains("live") && $("#hero");
const clear = () => (live && wide.matches ? live.offsetHeight - innerHeight : 40);
const menu = $("#menuBtn");
const shut = () => { nav.classList.remove("is-open"); menu.setAttribute("aria-expanded", "false"); menu.textContent = "Menu"; };
if (menu) {
  menu.onclick = () => { if (nav.classList.contains("is-open")) return shut(); nav.classList.add("is-open"); menu.setAttribute("aria-expanded", "true"); menu.textContent = "Close"; };
  $("#links").addEventListener("click", (e) => e.target.closest("a") && shut());
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) { shut(); menu.focus(); } });
}
addEventListener("scroll", () => {
  const y = scrollY;
  nav.classList.toggle("is-solid", y > clear());
  if (Math.abs(y - last) > 6) { nav.classList.toggle("is-up", y > last && y > Math.max(500, clear()) && !nav.classList.contains("is-open")); last = y; }
}, { passive: true });

/* headlines rise from behind their mask */
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
$$(".mask:not(.mask--load)").forEach((el) => seen.observe(el));

/* films: load and play only while on screen */
let paused = calm || slow;
const loops = $$("video.loop");
const vis = new Set();
const play = (v) => { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); };
const sync = () => loops.forEach((v) => (vis.has(v) && !paused ? play(v) : v.pause()));
const vo = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); sync(); }, { threshold: 0.2 });
loops.forEach((v) => vo.observe(v));
const pause = $("#pause");
if (pause) {
  const label = () => { pause.textContent = paused ? "Play the films" : "Pause the films"; pause.setAttribute("aria-pressed", paused); };
  pause.onclick = () => { paused = !paused; label(); sync(); };
  label();
}

/* the film player */
const box = $("#cinema");
if (box) {
  const v = $("#cinemaV");
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-film]");
    if (!b) return;
    v.src = b.dataset.film;
    $("#cinema-t").textContent = b.dataset.title;
    $("#cinemaN").textContent = /Godrej/.test(b.dataset.title) ? "Concept film. Not an official Godrej Properties film. Film by Finely Tossed." : "";
    lenis?.stop();
    box.showModal();
    v.play().catch(() => {});
  });
  $("#cinemaX").onclick = () => box.close();
  box.addEventListener("click", (e) => e.target === box && box.close());
  box.addEventListener("close", () => { v.pause(); v.removeAttribute("src"); v.load(); lenis?.start(); });
}

/* turntable sprites rendered in Blender */
function sprite(el, cols, rows, still) {
  const n = cols * rows;
  let ready = 0;
  const cur = { f: still };
  const draw = () => { const i = Math.round(cur.f); el.style.backgroundPosition = `${((i % cols) / (cols - 1)) * 100}% ${(Math.floor(i / cols) / (rows - 1)) * 100}%`; };
  const load = () => ready || (ready = new Promise((ok) => { const im = new Image(); im.onload = () => { el.style.backgroundImage = `url("${im.src}")`; draw(); el.classList.add("is-on"); ok(); }; im.src = el.dataset.src; }));
  return { n, load, to: (f, d = 0.7) => load().then(() => gsap.to(cur, { f, duration: d, ease: "power2.out", overwrite: true, onUpdate: draw })) };
}
$$(".dish").forEach((li) => {
  const s = sprite($(".sprite", li), 4, 4, 0);
  if (mouse && !calm) { li.addEventListener("pointerenter", () => s.to(s.n - 1, 0.9)); li.addEventListener("pointerleave", () => s.to(0, 0.9)); }
  else if (!calm && !slow) ScrollTrigger.create({ trigger: li, start: "top 95%", end: "bottom 15%", onUpdate: (t) => s.to(t.progress * (s.n - 1), 0.3) });
});
const steel = $("[data-steel]");
if (steel) {
  const s = sprite($(".sprite", steel), 6, 4, 12);
  ScrollTrigger.create({ trigger: steel, start: "top bottom+=600", once: true, onEnter: () => s.load() });
  if (!calm) ScrollTrigger.create({ trigger: steel, start: "top bottom", end: "max", onUpdate: (t) => s.to(t.progress * (s.n - 1), 0.4) });
}

/* work: filters, tilt and film preview */
const cards = $$(".card");
$$(".filters button").forEach((b) => (b.onclick = () => {
  $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  const f = b.dataset.f;
  const on = cards.filter((c) => { const show = f === "all" || c.dataset.cats.split(" ").includes(f); c.hidden = !show; return show; });
  $("#count").textContent = `${on.length} projects shown`;
  if (!calm) gsap.fromTo(on, { y: 36, clipPath: "inset(0 0 14% 0)" }, { y: 0, clipPath: "inset(0 0 0% 0)", duration: 0.7, stagger: 0.05, ease: "power3.out", clearProps: "all" });
  ScrollTrigger.refresh();
}));
if (mouse && !calm) cards.forEach((c) => {
  const pic = $(".card__pic", c), peek = $(".peek", c);
  c.addEventListener("pointermove", (e) => {
    const r = pic.getBoundingClientRect();
    pic.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 5}deg`);
    pic.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 5}deg`);
  });
  c.addEventListener("pointerenter", () => { if (!peek || slow) return; if (!peek.src) peek.src = peek.dataset.src; peek.play().then(() => c.matches(":hover") && c.classList.add("is-peek")).catch(() => {}); });
  c.addEventListener("pointerleave", () => { pic.style.removeProperty("--rx"); pic.style.removeProperty("--ry"); c.classList.remove("is-peek"); peek?.pause(); });
});

if (!calm) {
  const lead = $(".film--lead .film__box");
  if (lead) gsap.fromTo(lead, { clipPath: "inset(12% 9% 12% 9%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: lead, start: "top 95%", end: "top 35%", scrub: 0.6 } });
  const face = $(".founder figure img");
  if (face) gsap.fromTo(face, { yPercent: 0 }, { yPercent: -9, ease: "none", scrollTrigger: { trigger: face, start: "top bottom", end: "bottom top", scrub: true } });

  /* the cloche lifts off the work */
  const cloche = $("#cloche");
  if (cloche) gsap.fromTo(".cloche__dome", { yPercent: 0, rotation: 0 }, { yPercent: -46, rotation: 5, ease: "power1.inOut", scrollTrigger: { trigger: cloche, start: "center 82%", end: "center 42%", scrub: 0.6 } });

  /* tickets slide along the rail one behind the other, swing to a stop and get their stamp */
  const rail = $(".rail"), track = $("#track");
  if (rail) {
    const tickets = $$(".ticket", track), mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", () => {
      rail.classList.add("is-live");
      const tl = gsap.timeline({ scrollTrigger: { trigger: rail, start: "top 40%", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } });
      tickets.forEach((t, i) => {
        const at = i * 0.2;
        tl.fromTo(t, { x: () => innerWidth * 1.05 - t.offsetLeft }, { x: 0, duration: 0.2, ease: "power2.out" }, at)
          .fromTo(t, { "--sw": "7deg" }, { "--sw": "-3deg", duration: 0.15, ease: "power1.inOut" }, at).to(t, { "--sw": "0deg", duration: 0.07, ease: "power1.out" }, at + 0.15)
          .fromTo($(".stamp", t), { scale: 1.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.05, ease: "power3.in" }, at + 0.2);
      });
      tl.to({}, { duration: 0.12 });
      return () => rail.classList.remove("is-live");
    });
    mm.add("(max-width: 860px)", () => {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); gsap.fromTo($(".stamp", e.target), { scale: 1.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, delay: 0.35, ease: "power3.in" }); } }), { threshold: 0.7 });
      tickets.forEach((t) => io.observe(t));
      return () => io.disconnect();
    });
  }
}

/* rows that scroll sideways on a phone can be reached with the keyboard */
const reach = () => $$("#track, .looks--up").forEach((el) => (el.scrollWidth > el.clientWidth + 4 ? (el.tabIndex = 0) : el.removeAttribute("tabindex")));
reach(); addEventListener("resize", reach);

/* before and after */
$$("[data-cmp]").forEach((f) => { const i = $("input", f); i.addEventListener("input", () => f.style.setProperty("--x", `${i.value}%`)); });

/* contact: the form prints a kitchen ticket */
const order = $("#order");
if (order) {
  const slip = $("#slip"), body = $("#slipBody");
  let text = "";
  order.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = order.who.value.trim(), brief = order.brief.value.trim();
    const need = $$("[name=need]:checked", order).map((x) => x.value).join(", ");
    if (!brief && !need) { $("#err").textContent = "Pick what you need, or tell us in a line, and we'll print it."; order.brief.setAttribute("aria-invalid", "true"); $(".chips", order).classList.add("is-bad"); order.brief.focus(); return; }
    $("#err").textContent = ""; order.brief.removeAttribute("aria-invalid"); $(".chips", order).classList.remove("is-bad");
    const now = new Date();
    $("#slipMeta").textContent = now.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const rows = [["Name", name], ["Order", need], ["Notes", brief]].filter((r) => r[1]);
    const dl = document.createElement("dl");
    rows.forEach(([k, v]) => { const d = document.createElement("div"), t = document.createElement("dt"), x = document.createElement("dd"); t.textContent = k; x.textContent = v; d.append(t, x); dl.append(d); });
    body.replaceChildren(dl);
    text = `Hello Finely Tossed,\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n`;
    const mail = $("#sendMail"), wa = $("#sendWa");
    mail.href = `mailto:${mail.dataset.to}?subject=${encodeURIComponent("New project" + (need ? ": " + need : ""))}&body=${encodeURIComponent(text)}`;
    if (wa) wa.href = `https://wa.me/${wa.dataset.n}?text=${encodeURIComponent(text)}`;
    $("#slipGo").hidden = false;
    slip.classList.remove("is-print"); void slip.offsetWidth; slip.classList.add("is-print");
    if (!wide.matches) goTo($("#printer").getBoundingClientRect().top + scrollY - 80);
    slip.focus({ preventScroll: true });
  });
  $("#copy").onclick = async (e) => { try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied"; } catch { e.target.textContent = "Couldn't copy. Select the text above."; } setTimeout(() => (e.target.textContent = "Copy the ticket"), 2200); };
}

/* the pan. The picture stays if the visitor prefers less motion, is on a slow line, or has no WebGL. */
const hero = $("#hero");
if (hero && !calm && !slow) {
  const start = () => import("./scene.js").then((m) => m.start({ gsap, ScrollTrigger, hero, wide })).catch(() => { hero.classList.remove("is-gl"); document.documentElement.classList.remove("live"); ScrollTrigger.refresh(); });
  if (mouse) { const go = () => (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(start, { timeout: 1500 }); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); }
  else { const once = () => { ["touchstart", "scroll", "pointerdown", "keydown"].forEach((t) => removeEventListener(t, once)); start(); }; ["touchstart", "scroll", "pointerdown", "keydown"].forEach((t) => addEventListener(t, once, { passive: true })); }
}
document.fonts?.ready.then(() => ScrollTrigger.refresh());
