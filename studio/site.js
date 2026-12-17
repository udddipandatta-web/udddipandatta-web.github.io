// Finely Tossed studio site. No libraries.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Years since founding, and the footer year
  const now = new Date();
  $$("[data-years]").forEach((el) => (el.textContent = now.getFullYear() - 2019));
  $$("[data-year]").forEach((el) => (el.textContent = now.getFullYear()));

  /* ---------- 1. The toss ----------
     Every letter of "Finely Tossed" and every phone in the stack is a small body
     on a spring tied to its place in the layout. On load they are thrown up from
     below the fold, fall, and the springs pull them home. The pointer pushes them
     away; a tap or click on the word throws them again. */
  const word = $("#toss");
  const bodies = [];
  if (word) {
    $$(".hero__line", word).forEach((line) => {
      const nodes = [...line.childNodes];
      line.textContent = "";
      nodes.forEach((n) => {
        if (n.nodeType === 3) {
          for (const c of n.textContent) {
            const s = document.createElement("span");
            s.className = "ch";
            s.textContent = c;
            line.appendChild(s);
          }
        } else {
          n.classList.add("ch");
          line.appendChild(n);
        }
      });
    });
    $$(".ch", word).forEach((el) => bodies.push({ el, kind: "ch" }));
    $$("#stack img").forEach((el) => bodies.push({ el, kind: "card" }));
  }

  const hero = $(".hero");
  let pointer = { x: -9999, y: -9999, active: false };
  let running = false;

  function measure() {
    bodies.forEach((b) => {
      const t = b.el.style.transform;
      b.el.style.transform = "none";
      const r = b.el.getBoundingClientRect();
      b.el.style.transform = t;
      b.hx = r.left + r.width / 2;
      b.hy = r.top + r.height / 2 + window.scrollY;
      b.w = r.width;
    });
  }

  function throwAll(fromBelow) {
    const H = window.innerHeight;
    const W = window.innerWidth;
    bodies.forEach((b, i) => {
      if (fromBelow) {
        // start in a heap just under the bottom of the screen, centre-left
        b.x = W * 0.42 + (Math.random() - 0.5) * 120 - b.hx;
        b.y = H + 80 + Math.random() * 60 - (b.hy - window.scrollY);
        b.r = (Math.random() - 0.5) * 90;
        b.vx = (Math.random() - 0.5) * 300;
        b.vy = -(1500 + Math.random() * 500);
        b.vr = (Math.random() - 0.5) * 900;
        b.air = 0.28 + (b.kind === "card" ? 0.12 : 0) + i * 0.012;
        b.delay = i * 0.018;
      } else {
        b.vx = (b.vx || 0) + (Math.random() - 0.5) * 700;
        b.vy = (b.vy || 0) - (900 + Math.random() * 700);
        b.vr = (b.vr || 0) + (Math.random() - 0.5) * 1100;
        b.air = 0.32 + Math.random() * 0.18;
        b.delay = Math.random() * 0.08;
      }
      b.x = b.x || 0; b.y = b.y || 0; b.r = b.r || 0;
    });
    start();
  }

  let last = 0;
  function step(t) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    let energy = 0;
    const G = 3200;
    const scrollY = window.scrollY;
    bodies.forEach((b) => {
      if (b.delay > 0) { b.delay -= dt; render(b); energy += 1; return; }
      // forces
      let ax = 0, ay = 0, ar = 0;
      if (b.air > 0) {
        b.air -= dt;
        ay += G;
      } else {
        const k = b.kind === "card" ? 70 : 95;
        const c = b.kind === "card" ? 11 : 12;
        ax += -k * b.x - c * b.vx;
        ay += -k * b.y - c * b.vy;
        ar += -110 * b.r - 13 * b.vr;
      }
      if (pointer.active && b.kind === "ch") {
        const px = b.hx + b.x, py = b.hy - scrollY + b.y;
        const dx = px - pointer.x, dy = py - pointer.y;
        const d2 = dx * dx + dy * dy;
        const R = Math.max(140, b.w * 1.6);
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / R) * 9000;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
          ar += (dx / d) * f * 0.06;
        }
      }
      b.vx += ax * dt; b.vy += ay * dt; b.vr += ar * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      render(b);
      energy += Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.vx) * 0.05 + Math.abs(b.vy) * 0.05 + Math.abs(b.r);
    });
    if (energy > 0.6 * bodies.length * 0.02 || pointer.active) {
      requestAnimationFrame(step);
    } else {
      bodies.forEach((b) => { b.x = b.y = b.r = b.vx = b.vy = b.vr = 0; b.el.style.transform = ""; });
      running = false;
    }
  }
  function render(b) {
    b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.r.toFixed(1)}deg)`;
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(step);
  }

  if (word && !reduce) {
    measure();
    throwAll(true);
    window.addEventListener("resize", () => { measure(); });
    if (matchMedia("(pointer: fine)").matches) {
      hero.addEventListener("pointermove", (e) => { pointer = { x: e.clientX, y: e.clientY, active: true }; start(); });
      hero.addEventListener("pointerleave", () => { pointer.active = false; });
    }
    word.addEventListener("click", () => throwAll(false));
    $("#tossAgain").addEventListener("click", () => throwAll(false));
  } else if ($("#tossAgain")) {
    $("#tossAgain").hidden = true;
  }

  /* ---------- Nav background after the hero starts to scroll ---------- */
  const nav = $("#nav");
  const onNav = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  onNav();
  window.addEventListener("scroll", onNav, { passive: true });

  /* ---------- 2. Words light up as you read ---------- */
  $$(".reveal-words").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });
  const wordSets = $$(".reveal-words").map((el) => ({ el, ws: $$(".w", el) }));

  /* ---------- 3. What we make: the line nearest the middle is lit ---------- */
  const makeItems = $$("#makeList li");
  const makeImg = $("#makeImg");
  let makeOn = -1;
  function setMake(i) {
    if (i === makeOn) return;
    makeOn = i;
    makeItems.forEach((li, j) => li.classList.toggle("on", j === i));
    if (!makeImg) return;
    const src = makeItems[i].dataset.img;
    if (makeImg.getAttribute("src") === src) return;
    makeImg.classList.add("swap");
    setTimeout(() => {
      makeImg.src = src;
      makeImg.onload = () => makeImg.classList.remove("swap");
    }, 220);
  }
  // preload those images so the swap is instant
  makeItems.forEach((li) => { const i = new Image(); i.src = li.dataset.img; });

  /* ---------- 4. Work rail: vertical scroll drives sideways movement ---------- */
  const rail = $("#rail"), track = $("#track"), bar = $("#railBar");
  const cases = $$(".case");
  const wide = matchMedia("(min-width: 861px)");
  function sizeRail() {
    if (!wide.matches) { rail.style.height = ""; track.style.transform = ""; return; }
    const extra = track.scrollWidth - window.innerWidth;
    rail.style.height = window.innerHeight + extra + "px";
  }

  /* ---------- Scroll loop ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;

      wordSets.forEach(({ el, ws }) => {
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
        const n = Math.round(p * ws.length);
        ws.forEach((w, i) => w.classList.toggle("on", reduce || i < n));
      });

      if (makeItems.length) {
        let best = 0, bestD = Infinity;
        makeItems.forEach((li, i) => {
          const r = li.getBoundingClientRect();
          const d = Math.abs(r.top + r.height / 2 - vh * 0.5);
          if (d < bestD) { bestD = d; best = i; }
        });
        setMake(best);
      }

      if (wide.matches && rail) {
        const r = rail.getBoundingClientRect();
        const total = rail.offsetHeight - vh;
        const p = Math.min(1, Math.max(0, -r.top / total));
        const dist = track.scrollWidth - window.innerWidth;
        track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
        if (bar) bar.style.width = p * 100 + "%";
        if (!reduce) {
          cases.forEach((c, i) => {
            // how far this case is from the centre of the screen, in screen widths
            const off = i - p * (cases.length - 1);
            $$("[data-depth]", c).forEach((f) => {
              const d = parseFloat(f.dataset.depth);
              f.style.transform = `translate3d(${(off * d * 160).toFixed(1)}px, ${(Math.abs(off) * d * 30).toFixed(1)}px, 0) rotate(${(off * d * 2).toFixed(2)}deg)`;
            });
          });
        }
      }

      const fp = $(".founder__photo img");
      if (fp && !reduce) {
        const r = fp.parentElement.getBoundingClientRect();
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        fp.style.transform = `scale(1.12) translate3d(0, ${(p * 40).toFixed(1)}px, 0)`;
      }
    });
  }
  sizeRail();
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { sizeRail(); onScroll(); });
  window.addEventListener("load", () => { sizeRail(); onScroll(); });

  /* ---------- Videos play only while on screen ---------- */
  const vio = new IntersectionObserver((es) => {
    es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = "auto"; if (!reduce) v.play().catch(() => {}); }
      else v.pause();
    });
  }, { threshold: 0.25 });
  $$("video").forEach((v) => vio.observe(v));

  /* ---------- Loading placeholder on frames ---------- */
  $$(".frame").forEach((f) => {
    const m = f.querySelector("img, video");
    if (!m) return;
    const done = () => f.classList.remove("is-loading");
    if (m.tagName === "IMG") { if (!m.complete) { f.classList.add("is-loading"); m.addEventListener("load", done); m.addEventListener("error", done); } }
    else if (m.readyState < 2) { f.classList.add("is-loading"); m.addEventListener("loadeddata", done); m.addEventListener("error", done); if (m.poster) { const p = new Image(); p.onload = done; p.src = m.poster; } }
  });

  /* ---------- Fade up on enter ---------- */
  const upEls = $$(".case__text, .steps li, .founder__text, .oneclick li, .composer, .facts div, .work__head, .process h2");
  upEls.forEach((el) => el.classList.add("up"));
  const uio = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); uio.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  upEls.forEach((el) => uio.observe(el));

  /* ---------- Contact composer: builds an email, nothing is sent from here ---------- */
  const chips = $$(".chip");
  chips.forEach((c) => c.addEventListener("click", () => c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true")));
  const send = $("#send");
  if (send) send.addEventListener("click", () => {
    const picked = chips.filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.textContent.toLowerCase());
    const brief = $("#brief").value.trim();
    const subject = picked.length ? `Project enquiry: ${picked.join(", ")}` : "Project enquiry";
    const body = [
      "Hello Finely Tossed,",
      "",
      picked.length ? `We need ${picked.join(", ")}.` : "",
      brief,
      "",
      "Sent from finelytossed.com",
    ].filter((l, i, a) => l !== "" || (a[i - 1] !== "" && i > 0)).join("\n");
    location.href = `mailto:udddipandatta@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
