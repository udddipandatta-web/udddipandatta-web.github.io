(function () {
  const reduce = window.FT.reduce;
  const steps = document.querySelectorAll(".st"), typed = document.getElementById("typed");
  const text = "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it.";
  const on = (i) => steps.forEach((s, k) => s.classList.toggle("on", k === i));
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
    .from("#flat img", { rotation: (i) => (i ? 4 : -4), x: (i) => (i ? -60 : 60), scale: 0.9, stagger: 0.08, duration: 0.7, ease: "expo.out" }, 2.4)
    .to("#flat", { opacity: 0, duration: 0.4 }, 3.4)
    .to("#words", { opacity: 1, duration: 0.4 }, 3.5)
    .to(state, { n: text.length, duration: 1, ease: "none", onUpdate: () => (typed.textContent = text.slice(0, Math.round(state.n))) }, 3.6)
    .to({}, { duration: 0.3 });
})();
