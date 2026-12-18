// Shared motion setup: Lenis smooth scroll driving GSAP ScrollTrigger, plus data-attribute reveals.
// data-reveal            fade + rise
// data-reveal="lines"    split into lines, each rises from a mask
// data-reveal="chars"    split into characters
// data-group             children fade together as one group (no overlap ghosting)
(function () {
  if (!window.gsap || !window.ScrollTrigger) return; // no animation library: leave everything visible
  document.documentElement.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []), ...(window.Flip ? [Flip] : []));
  gsap.defaults({ ease: "power3.out", duration: 0.9 });

  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -20 }); }
      })
    );
  }
  window.FT = { lenis, reduce };

  function reveals() {
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      const kind = el.dataset.reveal;
      if (reduce) { gsap.set(el, { opacity: 1 }); return; }
      const st = { trigger: el, start: "top 86%", once: true };
      if ((kind === "lines" || kind === "chars") && window.SplitText) {
        gsap.set(el, { opacity: 1 });
        const split = SplitText.create(el, { type: kind === "chars" ? "lines,chars" : "lines", mask: "lines", autoSplit: true,
          onSplit(self) {
            return gsap.from(kind === "chars" ? self.chars : self.lines, {
              yPercent: 110, duration: kind === "chars" ? 0.8 : 1, stagger: kind === "chars" ? 0.018 : 0.09,
              ease: "expo.out", scrollTrigger: st });
          } });
      } else {
        gsap.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, scrollTrigger: st, delay: +el.dataset.delay || 0 });
      }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reveals); else reveals();
})();
