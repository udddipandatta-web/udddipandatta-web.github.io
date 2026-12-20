/* =========================================================================
   Sagar Singh · culinary portfolio
   1. Plate data + card rendering
   2. Motion (GSAP + ScrollTrigger inside matchMedia; reduced motion = static)
   3. Filters (Flip), tasting-notes drawer, magnetic tilt
   4. Copy email, mailto form, print CV
   Dish names were not supplied, so titles describe what is on the plate.
   ========================================================================= */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) document.documentElement.classList.add("reduced");

  /* ---------- 1. Plates ---------- */
  const CAT = { dimsum: "Dim sum", rolls: "Rolls", plated: "Plated" };
  const PLATES = [
    { img: "rolls-sauce", w: 1600, h: 739, cat: "rolls", shape: "full", title: "Rolls on slate, sauce ribbons",
      tech: "Rolled and sliced; sauces piped across the slate", plate: "Nori-wrapped and leaf-wrapped rolls in a line, ribbons of yellow, green and white sauce, edible flowers." },
    { img: "dimsum-green", w: 1024, h: 1280, cat: "dimsum", title: "Green open-top dumplings",
      tech: "Steamed; wrapper gathered open at the top", plate: "Three green wrappers with a clear filling, orange roe and micro-herbs, on steamer paper." },
    { img: "dimsum-saffron", w: 1024, h: 1280, cat: "dimsum", title: "Golden crescent dumplings",
      tech: "Steamed; crescent pleat", plate: "Three golden-yellow pleated wrappers, each crowned with a magenta flower, on steamer paper." },
    { img: "dimsum-rose", w: 1024, h: 1280, cat: "dimsum", title: "Pink shell dumplings",
      tech: "Steamed; shell pleat", plate: "Three pink wrappers pleated like shells, finished with dill fronds, on steamer paper." },
    { img: "tasting-plate", w: 719, h: 1600, cat: "plated", shape: "tall", title: "Small bites on a long plate",
      tech: "Composed plate; garnish placed by hand", plate: "Small bites on banana leaf along a long white plate, a dark dipping sauce, a pink garnish and pea shoots." },
    { img: "dimsum-leaf", w: 719, h: 1600, cat: "dimsum", shape: "tall", title: "Dumplings on banana leaf",
      tech: "Steamed in bamboo", plate: "Four white dumplings with green tops on banana leaf, in a bamboo steamer." },
    { img: "rolls-plate", w: 719, h: 1600, cat: "rolls", shape: "tall", title: "Leaf roll and nori roll",
      tech: "Rolled and sliced; plated on banana leaf", plate: "A leaf-wrapped roll and a nori roll with red roe, sprouts and a pea shoot, on a long white plate." },
    { img: "rolls-row", w: 1600, h: 739, cat: "rolls", shape: "full", title: "Rolls in two coats",
      tech: "Rolled, coated and sliced", plate: "Rows of rolls on slate: some in a bright crust, others topped with green flakes, roe and flowers." },
    { img: "blue-rice", w: 1169, h: 1143, cat: "plated", title: "Blue rice, golden curry",
      tech: "Rice moulded into a dome; curry poured around", plate: "A dome of blue rice in a golden curry with blistered cherry tomatoes and a herb leaf, in a white bowl." },
    { img: "skewers", w: 895, h: 973, cat: "plated", title: "Charred skewers",
      tech: "Charred on the skewer; finished with a drizzle", plate: "Five skewers with a dark crust, a white drizzle and spring onion, with a bowl of dipping sauce." },
    { img: "dimsum-crystal", w: 719, h: 1600, cat: "dimsum", title: "Clear-skin dumplings",
      tech: "Steamed in bamboo; translucent wrapper", plate: "Translucent wrappers with green filling showing through, on banana leaf in a bamboo steamer." },
  ];

  const grid = $("#grid");
  grid.innerHTML = PLATES.map((p, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `<li class="card${p.shape ? " card--" + p.shape : ""}" data-cat="${p.cat}" data-i="${i}">
      <button class="card__btn" type="button" aria-haspopup="dialog" aria-label="Tasting notes: ${p.title}">
        <span class="card__img"><img src="img/${p.img}-720.webp" width="${p.w}" height="${p.h}" alt="${p.plate}" loading="lazy" decoding="async"><span class="card__no mono">${n}</span></span>
        <span class="card__meta"><span class="card__title">${p.title}</span><span class="card__cat mono">${CAT[p.cat]}</span></span>
      </button></li>`;
  }).join("");

  /* ---------- Small helpers ---------- */
  // Wrap each word of [data-split] headings so lines can rise from a mask.
  $$("[data-split]").forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(" ");
  });

  const toast = $("#toast");
  let toastT;
  const say = (msg) => {
    toast.textContent = msg; toast.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("is-on"), 2200);
  };

  /* ---------- 2. Motion ---------- */
  const hasGsap = typeof gsap !== "undefined";
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, Flip);

  // Scroll progress bar + chapter spine. Runs for everyone; it only reflects position.
  const progress = $("#progress"), spineFill = $("#spineFill");
  const chapters = $$("[data-chapter]");
  const links = $$(".spine a");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? scrollY / max : 0;
      progress.style.transform = `scaleX(${p})`;
      // Spine fills from the first chapter to the end of the page
      const start = chapters[0].offsetTop - innerHeight * 0.5;
      const sp = Math.min(1, Math.max(0, (scrollY - start) / (max - start)));
      spineFill.style.transform = `scaleY(${sp})`;
      let cur = "";
      chapters.forEach((c) => { if (c.getBoundingClientRect().top < innerHeight * 0.45) cur = c.id; });
      links.forEach((a) => a.classList.toggle("is-on", a.dataset.ch === cur));
      ticking = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (hasGsap) {
    const mm = gsap.matchMedia();

    // Reduced motion: no preloader, everything already in place.
    mm.add("(prefers-reduced-motion: reduce)", () => {
      $("#curtain").remove();
      gsap.set(".spine", { opacity: 1 });
    });

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ease = "expo.out";

      /* Preloader -> hero handoff. Curtain is gone by ~1.1s. */
      const intro = gsap.timeline({ defaults: { ease } });
      intro
        .to(".curtain__name", { yPercent: -105, duration: .55, ease: "power3.out" }, 0)
        .to(".curtain__rule", { scaleX: 1, duration: .5, ease: "power2.inOut" }, .1)
        .to(".curtain__name", { yPercent: -210, duration: .35, ease: "power3.in" }, .62)
        .to("#curtain", { clipPath: "inset(0 0 100% 0)", duration: .5, ease: "power4.inOut" }, .62)
        .set("#curtain", { display: "none" })
        .from("[data-line]", { yPercent: 110, duration: 1.1, stagger: .09 }, .78)
        .from(".plane--main", { clipPath: "inset(100% 0 0 0 round 6px)", duration: 1.2, ease: "power4.inOut" }, .7)
        .from(".plane--main img", { scale: 1.25, duration: 1.6 }, .7)
        .from(".plane--back", { y: 60, opacity: 0, duration: 1.2 }, .95)
        .from("[data-hero]", { y: 24, opacity: 0, duration: .9, stagger: .07 }, .95)
        .to(".spine", { opacity: 1, duration: .6 }, 1.3);

      /* Hero depth on scroll: planes drift at different rates */
      $$(".plane").forEach((el) => {
        const d = parseFloat(el.dataset.depth) || .5;
        gsap.to(el, { yPercent: -18 * d, ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      });

      /* Venue ribbon slides with scroll */
      gsap.fromTo("#ribbon", { xPercent: 0 }, { xPercent: -30, ease: "none",
        scrollTrigger: { trigger: ".ribbon", start: "top bottom", end: "bottom top", scrub: .6 } });

      /* Section headings: words rise out of their masks */
      $$("[data-split]").forEach((el) => {
        gsap.from($$(".w > span", el), { yPercent: 110, duration: 1, ease, stagger: .035,
          scrollTrigger: { trigger: el, start: "top 85%" } });
      });

      /* Generic rise */
      $$("[data-rise]").forEach((el) => {
        gsap.from(el, { y: 40, opacity: 0, duration: 1, ease,
          scrollTrigger: { trigger: el, start: "top 88%" } });
      });

      /* Image reveal + inner parallax */
      $$("[data-reveal]").forEach((el) => {
        gsap.from(el, { clipPath: "inset(0 0 100% 0)", duration: 1.3, ease: "power4.inOut",
          scrollTrigger: { trigger: el, start: "top 80%" } });
        gsap.fromTo($("img", el), { yPercent: -8 }, { yPercent: 0, ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });

      /* The Pass: cards arrive in a stagger, image unmasking upward */
      ScrollTrigger.batch(".card", {
        start: "top 90%", once: true,
        onEnter: (els) => {
          gsap.from(els, { y: 60, opacity: 0, duration: 1, ease, stagger: .08 });
          gsap.from(els.map((e) => $(".card__img", e)), { clipPath: "inset(18% 0 0 0)", duration: 1.2, ease, stagger: .08 });
        },
      });

      /* Hero pointer depth (fine pointers only) */
      if (matchMedia("(pointer: fine)").matches) {
        const stage = $("#stage");
        const planes = $$(".plane", stage).map((el) => ({
          d: parseFloat(el.dataset.depth) || .5,
          x: gsap.quickTo(el, "x", { duration: .9, ease: "power3.out" }),
          y: gsap.quickTo(el, "y", { duration: .9, ease: "power3.out" }),
        }));
        const move = (e) => {
          const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
          planes.forEach((p) => { p.x(nx * 22 * p.d); p.y(ny * 16 * p.d); });
        };
        $(".hero").addEventListener("pointermove", move);
        return () => $(".hero").removeEventListener("pointermove", move);
      }
    });

    /* Magnetic tilt on cards: fine pointer + motion allowed */
    mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
      const offs = $$(".card__btn").map((btn) => {
        const rx = gsap.quickTo(btn, "rotationX", { duration: .6, ease: "power3.out" });
        const ry = gsap.quickTo(btn, "rotationY", { duration: .6, ease: "power3.out" });
        const tx = gsap.quickTo(btn, "x", { duration: .6, ease: "power3.out" });
        const ty = gsap.quickTo(btn, "y", { duration: .6, ease: "power3.out" });
        let r = null;
        const enter = () => { r = btn.getBoundingClientRect(); };
        const move = (e) => {
          if (!r) r = btn.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
          ry(nx * 8); rx(-ny * 8); tx(nx * 10); ty(ny * 10);
        };
        const leave = () => { r = null; rx(0); ry(0); tx(0); ty(0); };
        btn.addEventListener("pointerenter", enter);
        btn.addEventListener("pointermove", move);
        btn.addEventListener("pointerleave", leave);
        return () => { btn.removeEventListener("pointerenter", enter); btn.removeEventListener("pointermove", move); btn.removeEventListener("pointerleave", leave); };
      });
      return () => offs.forEach((f) => f());
    });
  } else {
    // No GSAP (blocked or failed): just show the page.
    const c = $("#curtain"); if (c) c.remove();
  }

  /* ---------- 3a. Filters (Flip keeps cards gliding into place) ---------- */
  const filterBtns = $$("#filters button");
  filterBtns.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f;
    filterBtns.forEach((x) => { const on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on); });
    const cards = $$(".card");
    const state = hasGsap && !reduced ? Flip.getState(cards) : null;
    cards.forEach((c) => { c.hidden = !(f === "all" || c.dataset.cat === f); });
    if (state) {
      Flip.from(state, { duration: .7, ease: "power3.inOut", absolute: true, scale: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .5 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: .94, duration: .35 }),
        onComplete: () => ScrollTrigger.refresh() });
    }
  }));

  /* ---------- 3b. Tasting notes drawer ---------- */
  const drawer = $("#drawer"), panel = $(".drawer__panel"), dImg = $("#dImg");
  let lastFocus = null;
  const openDrawer = (i, fromImg) => {
    const p = PLATES[i];
    dImg.src = `img/${p.img}-1400.webp`; dImg.width = p.w; dImg.height = p.h; dImg.alt = p.plate;
    $("#dNo").textContent = `Plate ${String(i + 1).padStart(2, "0")} · ${CAT[p.cat]}`;
    $("#dTitle").textContent = p.title;
    const rows = [
      ["Station", "Asian & Oriental section"],
      ["Technique", p.tech],
      ["On the plate", p.plate],
      ["Pairing", "To be confirmed"],
      ["Provenance", "Venue to be confirmed"],
    ];
    $("#dNotes").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    lastFocus = document.activeElement;
    drawer.hidden = false;
    document.body.style.overflow = "hidden";
    if (hasGsap && !reduced) {
      // Shared-element feel: the photo grows out of the card it came from.
      const a = fromImg.getBoundingClientRect();
      gsap.fromTo(".drawer__scrim", { opacity: 0 }, { opacity: 1, duration: .4 });
      gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: .7, ease: "expo.out" });
      const go = () => {
        const b = dImg.getBoundingClientRect();
        if (!b.width) return;
        gsap.fromTo(dImg,
          { x: a.left - b.left, y: a.top - b.top, scaleX: a.width / b.width, scaleY: a.height / b.height, transformOrigin: "0 0" },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: .8, ease: "expo.out" });
      };
      dImg.complete ? go() : dImg.addEventListener("load", go, { once: true });
      gsap.from(".drawer__body > *", { y: 20, opacity: 0, duration: .6, stagger: .05, delay: .2, ease: "power3.out" });
    }
    $(".drawer__x").focus();
  };
  const closeDrawer = () => {
    const done = () => { drawer.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
    if (hasGsap && !reduced) {
      gsap.to(".drawer__scrim", { opacity: 0, duration: .3 });
      gsap.to(panel, { xPercent: 100, duration: .45, ease: "power3.in", onComplete: done });
    } else done();
  };
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".card__btn"); if (!btn) return;
    openDrawer(+btn.parentElement.dataset.i, $("img", btn));
  });
  drawer.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeDrawer(); });
  addEventListener("keydown", (e) => {
    if (drawer.hidden) return;
    if (e.key === "Escape") closeDrawer();
    if (e.key === "Tab") { // keep focus inside the dialog
      const f = $$("button, [href]", panel); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- 4. Copy, form, print ---------- */
  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const text = b.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    const label = $("span", b), was = label.textContent;
    b.classList.add("is-done"); label.textContent = "Copied";
    say("Email copied: " + text);
    setTimeout(() => { b.classList.remove("is-done"); label.textContent = was; }, 1800);
  }));

  // The form builds an email in the visitor's own mail app; nothing is sent from this site.
  $("#form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target; let ok = true;
    $$("[required]", f).forEach((el) => { const bad = !el.value.trim(); el.setAttribute("aria-invalid", bad); if (bad) ok = false; });
    if (!ok) { $("#formNote").textContent = "Please add your name and a message."; return; }
    const d = Object.fromEntries(new FormData(f));
    const subject = `${d.topic}: ${d.name}${d.org ? " (" + d.org + ")" : ""}`;
    const body = `${d.msg}\n\n${d.name}${d.org ? "\n" + d.org : ""}`;
    location.href = `mailto:Sagarsingh05872@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    $("#formNote").textContent = "Your email app should open now. If it does not, use the address on the left.";
  });

  $$("[data-print]").forEach((b) => b.addEventListener("click", () => print()));

  // Smooth anchors that land below the fixed bar
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); const t = id.length > 1 && $(id); if (!t) return;
    e.preventDefault();
    scrollTo({ top: id === "#top" ? 0 : t.getBoundingClientRect().top + scrollY - 63, behavior: reduced ? "auto" : "smooth" });
    history.replaceState(null, "", id);
  }));
})();
