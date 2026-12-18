(function () {
  const { reduce } = window.FT;
  // Rail of garments
  const rail = [["coat", "#c4a57a"], ["shirt", "#f1ece2"], ["knit", "#c26a4a"], ["dress", "#2b2a2c"], ["knit", "#7c8a5a"], ["shirt", "#4f6b8f"], ["coat", "#4b4c50"]];
  const hook = '<svg class="hook" viewBox="0 0 100 38" aria-hidden="true"><path d="M50 30 L50 16 Q50 6 58 6 Q64 7 63 13" fill="none" stroke="#6b5c47" stroke-width="2.4" stroke-linecap="round"/><path d="M50 22 L12 37 L88 37 Z" fill="none" stroke="#6b5c47" stroke-width="2.4" stroke-linejoin="round"/></svg>';
  const box = document.getElementById("hangers");
  box.innerHTML = rail.map(([t, c]) => `<div class="hanger">${hook}${Garments.svg(t, c)}</div>`).join("");
  const hs = box.querySelectorAll(".hanger");
  if (!reduce) {
    gsap.from(hs, { yPercent: -120, opacity: 0, duration: 1.1, ease: "power4.out", stagger: { each: 0.08, from: "center" }, delay: 0.25 });
    gsap.fromTo(hs, { rotation: (i) => (i % 2 ? 7 : -7) }, { rotation: 0, duration: 2.2, ease: "elastic.out(1, 0.25)", stagger: { each: 0.08, from: "center" }, delay: 0.5 });
    // Scroll: the rail parts in the middle as you leave the hero
    gsap.to(hs, { x: (i) => (i - 3) * 60, rotation: (i) => (i - 3) * 2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
  }

  // Week section: phone screen follows the active day
  const week = [
    ["Monday", "Client meeting", [["shirt", "#f1ece2"], ["trousers", "#4b4c50"], ["loafer", "#2b2a2c"], ["bag", "#9a6b43"]]],
    ["Tuesday", "Soft knit day", [["knit", "#c4a57a"], ["trousers", "#d9cdb6"], ["boot", "#5c3b28"], ["tote", "#d9cdb6"]]],
    ["Wednesday", "Studio", [["tee", "#2e3f5c"], ["jeans", "#4f6b8f"], ["coat", "#c4a57a"], ["sneaker", "#f1ece2"]]],
    ["Thursday", "Lunch out", [["knit", "#c26a4a"], ["skirt", "#7c8a5a"], ["loafer", "#2b2a2c"], ["bag", "#9a6b43"]]],
    ["Friday", "Dinner", [["dress", "#2b2a2c"], ["coat", "#4b4c50"], ["loafer", "#2b2a2c"]]],
    ["Saturday", "Errands", [["tee", "#f1ece2"], ["jeans", "#4f6b8f"], ["sneaker", "#f1ece2"], ["tote", "#d9cdb6"]]],
    ["Sunday", "Slow Sunday", [["knit", "#7c8a5a"], ["trousers", "#d9cdb6"], ["sneaker", "#f1ece2"]]],
  ];
  const names = { shirt: "Linen shirt", trousers: "Trousers", loafer: "Loafers", bag: "Bag", knit: "Knit", boot: "Boots", tote: "Tote", tee: "Tee", jeans: "Jeans", coat: "Coat", sneaker: "Sneakers", skirt: "Skirt", dress: "Slip dress" };
  const mini = document.getElementById("mini"), lis = document.querySelectorAll("#days li");
  lis.forEach((li, i) => (li.dataset.look = week[i][1]));
  let cur = -1;
  function show(i) {
    if (i === cur) return; cur = i;
    const [d, n, its] = week[i];
    lis.forEach((li, k) => li.classList.toggle("on", k === i));
    mini.innerHTML = `<span class="d">${d} · planned</span><h4>${n}</h4><div class="col">${its.map(([t, c]) => `<div style="--c:${c}">${Garments.svg(t, c)}</div>`).join("")}</div><p class="names">${its.map(([t]) => names[t]).join(", ")}</p>`;
    if (!reduce) gsap.from(mini.querySelectorAll(".col div, h4"), { y: 14, opacity: 0, duration: 0.5, stagger: 0.04, ease: "power2.out" });
  }
  show(0);
  const mm = gsap.matchMedia();
  mm.add("(min-width: 861px) and (prefers-reduced-motion: no-preference)", () => {
    ScrollTrigger.create({ trigger: ".week", start: "top top", end: "+=1600", pin: true, scrub: true,
      onUpdate: (s) => show(Math.min(6, Math.floor(s.progress * 7))) });
  });
  mm.add("(max-width: 860px), (prefers-reduced-motion: reduce)", () => {
    lis.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: "top 70%", onEnter: () => show(i), onEnterBack: () => show(i) }));
  });

})();
