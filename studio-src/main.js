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
const goTo = (y) => (lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: calm ? "auto" : "smooth" }));

/* header hides on the way down, returns on the way up */
const nav = $("#nav");
let last = 0;
addEventListener("scroll", () => {
  const y = scrollY;
  nav.classList.toggle("is-solid", y > 40);
  if (Math.abs(y - last) > 6) { nav.classList.toggle("is-up", y > last && y > 500); last = y; }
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
  if (face) gsap.fromTo(face, { yPercent: 0 }, { yPercent: -15, ease: "none", scrollTrigger: { trigger: face, start: "top bottom", end: "bottom top", scrub: true } });

  /* tickets slide along the rail and swing as they go */
  const rail = $(".rail"), track = $("#track");
  if (rail) {
    const tickets = $$(".ticket", track);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", () => {
      rail.classList.add("is-live");
      const swing = tickets.map((t) => (v) => gsap.to(t, { "--sw": `${v}deg`, duration: 0.9, ease: "elastic.out(1, .45)", overwrite: "auto" }));
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      gsap.fromTo(track, { x: () => innerWidth * 0.5 }, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: rail, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true, onUpdate: (s) => { const v = gsap.utils.clamp(-7, 7, s.getVelocity() / 260); swing.forEach((q, i) => q(v * (1 - i * 0.12))); }, onScrubComplete: () => swing.forEach((q) => q(0)) } });
      return () => rail.classList.remove("is-live");
    });
    mm.add("(max-width: 860px)", () => tickets.forEach((t) => gsap.fromTo(t, { "--sw": "-5deg" }, { "--sw": "0deg", duration: 1.1, ease: "elastic.out(1, .5)", scrollTrigger: { trigger: t, start: "top 82%" } })));
  }
}

/* contact: the form prints a kitchen ticket */
const order = $("#order");
if (order) {
  const slip = $("#slip"), body = $("#slipBody");
  let text = "";
  order.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = order.who.value.trim(), brief = order.brief.value.trim();
    const need = $$("[name=need]:checked", order).map((x) => x.value).join(", ");
    if (!brief && !need) { $("#err").textContent = "Pick what you need, or tell us in a line, and we'll print it."; order.brief.focus(); return; }
    $("#err").textContent = "";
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
