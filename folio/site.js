(function () {
  const reduce = window.FT.reduce;
  const steps = document.querySelectorAll(".st"), typed = document.getElementById("typed");
  const text = "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it.";
  const on = (i) => steps.forEach((s, k) => s.classList.toggle("on", k === i));
  // Hero scan bed: a laser line sweeps the page; above it the page has become clean, selectable text
  const LINES = ["CHAPTER I.", "Down the Rabbit-Hole", "Alice was beginning to get very tired of sitting", "by her sister on the bank, and of having nothing", "to do: once or twice she had peeped into the book", "her sister was reading, but it had no pictures or", "conversations in it, “and what is the use of a book,”", "thought Alice “without pictures or conversations?”", "So she was considering in her own mind (as well as", "she could, for the hot day made her feel very sleepy", "and stupid), whether the pleasure of making a", "daisy-chain would be worth the trouble of getting", "up and picking the daisies, when suddenly a White", "Rabbit with pink eyes ran close by her."];
  const ocr = document.getElementById("ocr"), laser = document.getElementById("laser"), cnt = document.getElementById("scan-count");
  ocr.innerHTML = LINES.map((l, i) => `<span style="--i:${i}">${l}</span>`).join("");
  const spans = [...ocr.children];
  function at(p) {
    ocr.style.clipPath = `inset(0 0 ${(100 - p * 100).toFixed(2)}% 0)`;
    laser.style.top = (p * 100).toFixed(2) + "%";
    const n = Math.min(LINES.length, Math.floor(p * LINES.length + 0.2));
    cnt.textContent = p >= 1 ? `Done. ${LINES.length} lines, ready to copy` : `Reading line ${n} of ${LINES.length}`;
    spans.forEach((sp, i) => sp.classList.toggle("hit", i === n - 1));
  }
  if (reduce) at(1);
  else { const o = { p: 0 }; gsap.timeline({ repeat: -1, repeatDelay: 1.6, delay: 0.6 }).to(o, { p: 1, duration: 4.2, ease: "none", onUpdate: () => at(o.p) }).to(o, { p: 1, duration: 1.6 }).set(o, { p: 0, onComplete: () => at(0) }); }
  gsap.from(".hero-copy > *", { opacity: 0, y: 24, stagger: 0.1, duration: 1.2, ease: "expo.out" });

  gsap.set("#edges", { opacity: 0 });
  if (reduce) { gsap.set(["#photo"], { opacity: 0 }); gsap.set("#words", { opacity: 1 }); typed.textContent = text; on(3); return; }

  const state = { n: 0 };
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: ".scan", start: "top top", end: "+=2600", pin: true, scrub: 0.6,
    onUpdate: (s) => on(Math.min(3, Math.floor(s.progress * 4 * 0.999))) } });
  tl.fromTo("#photo img", { scale: 1.08 }, { scale: 1, duration: 1 })
    .to("#beam", { opacity: 1, duration: 0.1 }, 1)
    .fromTo("#beam", { top: "8%" }, { top: "92%", duration: 0.9, ease: "none" }, 1)
    .to("#beam", { opacity: 0, duration: 0.1 }, 1.9)
    .to("#edges", { opacity: 1, duration: 0.3 }, 1.3)
    .fromTo("#edges polygon", { strokeDasharray: "0 4000" }, { strokeDasharray: "4000 0", duration: 0.7 }, 1.3)
    .to("#photo", { opacity: 0, scale: 0.96, duration: 0.5 }, 2.3)
    .to("#flat", { opacity: 1, duration: 0.4 }, 2.4)
    .from("#flat img", { rotationY: (i) => (i ? -38 : 38), transformPerspective: 900, transformOrigin: (i) => (i ? "0% 50%" : "100% 50%"), x: (i) => (i ? -40 : 40), scale: 0.92, stagger: 0.08, duration: 0.7, ease: "expo.out" }, 2.4)
    .to("#flat", { opacity: 0, duration: 0.4 }, 3.4)
    .to("#words", { opacity: 1, duration: 0.4 }, 3.5)
    .to(state, { n: text.length, duration: 1, ease: "none", onUpdate: () => (typed.textContent = text.slice(0, Math.round(state.n))) }, 3.6)
    .to({}, { duration: 0.3 });
})();
