(function () {
  const reduce = window.FT.reduce, $ = (s) => document.querySelector(s);

  /* Hero: the Blender render plays once as its frames arrive, then rests on the last one */
  const cv = $("#coins"), cx = cv.getContext("2d"), N = 80, im = []; let f = 0, t0 = 0;
  const draw = (i) => { const m = im[i]; if (m && m.complete && m.naturalWidth) { cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(m, 0, 0, cv.width, cv.height); return true; } };
  const load = (i) => { const m = new Image(); m.src = `hero/${String(i).padStart(3, "0")}.webp`; im[i] = m; return m.decode().catch(() => {}); };
  if (reduce) load(N - 1).then(() => draw(N - 1));
  else Promise.all(Array.from({ length: N }, (_, i) => load(i))).then(() => { t0 = performance.now(); requestAnimationFrame(tick); });
  function tick(t) { const n = Math.min(N - 1, Math.floor((t - t0) / 40)); if (n !== f || !n) { f = n; draw(n); } if (n < N - 1) requestAnimationFrame(tick); }
  // tap the coins to drop them again
  cv.addEventListener("click", () => { if (!reduce && f === N - 1) { t0 = performance.now(); f = 0; requestAnimationFrame(tick); } });
  if (!reduce) {
    gsap.from(".hero-copy > *", { y: 50, opacity: 0, filter: "blur(10px)", duration: 1.1, ease: "expo.out", stagger: .09 });
    gsap.from("#today", { y: 90, opacity: 0, scale: .9, duration: 1.2, ease: "back.out(1.4)", delay: .7 });
    gsap.to(".coins", { yPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* The number: what's left after bills and savings, over the days that remain */
  const day = $("#day"), spent = (d) => [0, 640, 980, 0, 1200, 310, 2240, 120, 0, 860, 1520, 690, 2100, 300, 450, 1180, 0, 760, 420, 1300, 540, 980, 0, 760, 2200, 600, 340, 880, 1100, 420].slice(0, d - 1).reduce((a, b) => a + b, 0);
  const setDay = () => { const d = +day.value; $("#day-l").textContent = d; day.style.setProperty("--v", ((d - 1) / 29) * 100 + "%"); Dots.set($("#today-n"), "today", "₹" + Math.round((32000 - spent(d)) / (31 - d)).toLocaleString("en-IN")); };
  day.addEventListener("input", setDay); setTimeout(setDay, reduce ? 0 : 1100);

  /* The tour. r = the card to push into, in the screenshot's own pixels (1440 wide, 1100 tall) */
  const S = [
    ["overview", "Safe to spend", "What’s in the bank, minus everything already promised.", [887, 30, 519, 297]],
    ["spending", "Where it goes", "Press a name to see only its payments.", [887, 664, 519, 326]],
    ["budgets", "Move money", "Went over on dinner? Take it from groceries.", [994, 645, 412, 430]],
    ["bills", "Tick it. Paid.", "The next bill waits here with its day.", [566, 232, 412, 438]],
    ["goals", "Get there sooner", "Slide to see what a little more each month does.", [139, 739, 412, 361]],
    ["debts", "Down to zero", "The month each debt ends, and the last one.", [139, 285, 839, 438]],
    ["reports", "Your best month", "What came in, what went out, what you kept.", [139, 285, 839, 393]],
  ];
  const stage = $("#stage"), copy = $("#tour-copy"), tabs = $("#tour-tabs"), W = 1440, H = 1100; let cur = -1;
  S.forEach(([k]) => { const i = document.createElement("img"); i.src = `shots/${k}-light.webp`; i.alt = `Momentum, the ${k} screen`; i.loading = "lazy"; i.decoding = "async"; stage.appendChild(i); });
  tabs.innerHTML = S.map(([k], i) => `<button type="button" data-i="${i}" aria-pressed="false">${k[0].toUpperCase() + k.slice(1)}</button>`).join("");
  const imgs = [...stage.querySelectorAll("img")];
  function wide() { const b = stage.getBoundingClientRect(), base = innerWidth <= 900 ? b.height / H : b.width / W; return { b, base }; }
  function zoom(r) {
    const { b, base } = wide(), k = Math.min((b.width * .86) / (r[2] * base), (b.height * .84) / (r[3] * base));
    const w = W * base * k, h = H * base * k, x = b.width / 2 - (r[0] + r[2] / 2) * base * k, y = b.height / 2 - (r[1] + r[3] / 2) * base * k;
    return { scale: k, x: Math.min(0, Math.max(b.width - w, x)), y: Math.min(0, Math.max(b.height - h, y)) };
  }
  function show(i) {
    if (i === cur) return; const old = cur; cur = i; const s = S[i];
    [...tabs.children].forEach((t, n) => t.setAttribute("aria-pressed", String(n === i)));
    if (innerWidth <= 900) { const t = tabs.children[i]; tabs.scrollTo({ left: t.offsetLeft - innerWidth / 2 + t.offsetWidth / 2, behavior: "smooth" }); }
    const d = document.createElement("div"); d.innerHTML = `<h2>${s[1]}</h2><p>${s[2]}</p>`; const prev = [...copy.children]; copy.appendChild(d);
    const z = zoom(s[3]);
    if (reduce) { prev.forEach((p) => p.remove()); imgs.forEach((m, n) => gsap.set(m, n === i ? { opacity: 1, ...z } : { opacity: 0 })); return; }
    prev.forEach((p) => gsap.to(p, { y: -40, opacity: 0, filter: "blur(8px)", duration: .35, ease: "power2.in", onComplete: () => p.remove() }));
    gsap.from(d.children, { y: 60, opacity: 0, filter: "blur(10px)", duration: .9, ease: "expo.out", stagger: .08, delay: old < 0 ? 0 : .2 });
    imgs.forEach((m, n) => { if (n !== i && n !== old) { gsap.killTweensOf(m); gsap.set(m, { opacity: 0 }); } });
    const m = imgs[i]; gsap.killTweensOf(m);
    if (old >= 0) { const o = imgs[old]; gsap.killTweensOf(o); gsap.to(o, { scale: 1, x: 0, y: 0, filter: "blur(14px)", opacity: 0, duration: .5, ease: "power2.in" }); }
    gsap.set(m, { zIndex: i + 1 });
    gsap.fromTo(m, { scale: 1, x: 0, y: 0, opacity: 0, filter: "blur(14px)" }, { opacity: 1, filter: "blur(0px)", duration: .55, ease: "power2.out", delay: old < 0 ? 0 : .3 });
    gsap.to(m, { ...z, duration: 1.25, ease: "expo.inOut", delay: old < 0 ? .5 : .8 });
  }
  const tour = $("#tour"), at = () => { const r = tour.getBoundingClientRect(), p = -r.top / (r.height - innerHeight); return Math.max(0, Math.min(S.length - 1, Math.floor(p * S.length))); };
  ScrollTrigger.create({ trigger: tour, start: "top 70%", end: "bottom bottom", onUpdate: () => show(at()), onEnter: () => show(at()) });
  tabs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const y = tour.offsetTop + ((+b.dataset.i + .5) / S.length) * (tour.offsetHeight - innerHeight); window.FT.lenis ? window.FT.lenis.scrollTo(y, { duration: 1.2 }) : scrollTo(0, y); });
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (cur >= 0) gsap.set(imgs[cur], zoom(S[cur][3])); }, 150); });

  /* Dark mode comparison */
  const cmp = $("#cmp"); cmp.querySelector("input").addEventListener("input", (e) => cmp.style.setProperty("--x", e.target.value + "%"));

  if (!reduce) {
    gsap.from("#obj li", { y: 140, opacity: 0, rotate: (i) => (i % 2 ? 8 : -8), scale: .7, duration: 1.2, ease: "back.out(1.5)", stagger: .09, scrollTrigger: { trigger: "#obj", start: "top 82%" } });
    document.querySelectorAll("#sort li").forEach((li, i) => { gsap.timeline({ scrollTrigger: { trigger: "#sort", start: "top 78%" }, delay: i * .16 }).from(li, { x: 90, opacity: 0, duration: .7, ease: "expo.out" }).from(li.querySelector("em"), { scale: 0, duration: .5, ease: "back.out(2.4)" }, "-=.25"); });
    gsap.fromTo(cmp, { "--x": "100%" }, { "--x": "55%", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: cmp, start: "top 70%", once: true } });
    // coins fall past the last line as you scroll into it
    const end = $(".end"); [8, 21, 74, 88, 47].forEach((x, i) => { const c = document.createElement("i"); c.className = "coin"; c.setAttribute("aria-hidden", "true"); c.style.left = x + "%"; c.style.zIndex = -1; end.appendChild(c); gsap.fromTo(c, { y: -160 - i * 70 }, { y: () => end.offsetHeight + 80, ease: "none", scrollTrigger: { trigger: end, start: "top bottom", end: "bottom bottom", scrub: .4 + i * .25 } }); });
  }
})();
