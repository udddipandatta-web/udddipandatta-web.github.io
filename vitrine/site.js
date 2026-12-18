(function () {
  const reduce = window.FT.reduce;
  const frame = document.getElementById("zoom-frame"), cap = document.getElementById("zoom-cap");

  // Hero: scroll pulls you into the painting until it fills the screen
  if (!reduce) {
    const fit = () => {
      const r = frame.getBoundingClientRect();
      return Math.max(innerWidth / r.width, innerHeight / r.height) * 1.08;
    };
    gsap.timeline({ scrollTrigger: { trigger: "#zoom", start: "top top", end: "+=1500", pin: true, scrub: 0.8, invalidateOnRefresh: true } })
      .to(".zoom-copy", { opacity: 0, y: -60, duration: 0.3, ease: "none" }, 0)
      .to(frame, { scale: () => fit(), top: "50%", duration: 1, ease: "power2.inOut" }, 0)
      .to(cap, { opacity: 1, duration: 0.2 }, 0.85);
    gsap.from(frame, { y: 80, opacity: 0, duration: 1.4, ease: "expo.out", delay: 0.3 });
  } else cap.style.opacity = 1;

  // Rooms: images open like a curtain
  document.querySelectorAll(".room-row").forEach((row) => {
    if (reduce) return;
    const img = row.querySelector("img");
    gsap.timeline({ scrollTrigger: { trigger: row, start: "top 80%" } })
      .from(row.querySelector(".ri"), { clipPath: "inset(0 0 100% 0)", duration: 1.3, ease: "expo.inOut" })
      .from(img, { scale: 1.25, duration: 1.8, ease: "expo.out" }, 0.2)
      .from(row.querySelectorAll("b, small"), { y: 30, opacity: 0, stagger: 0.08 }, 0.5);
    gsap.to(img, { yPercent: 8, ease: "none", scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: true } });
  });

  // One minute: prompts light up one by one while the section is pinned
  const lis = document.querySelectorAll("#prompts li");
  const light = (i) => lis.forEach((li, k) => li.classList.toggle("on", k === i));
  if (reduce) lis.forEach((li) => li.classList.add("on"));
  else {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", () => {
      ScrollTrigger.create({ trigger: ".minute", start: "top top", end: "+=1400", pin: true, scrub: true, onUpdate: (s) => light(Math.min(lis.length - 1, Math.floor(s.progress * lis.length))) });
      gsap.fromTo(".minute-img", { scale: 1 }, { scale: 1.12, ease: "none", scrollTrigger: { trigger: ".minute", start: "top top", end: "+=1400", scrub: true } });
    });
    mm.add("(max-width: 860px)", () => { lis.forEach((li, i) => ScrollTrigger.create({ trigger: li, start: "top 65%", onEnter: () => light(i), onEnterBack: () => light(i) })); });
  }

  // Wall of saved works, hung at slightly different heights
  const picks = ["pearl", "wave", "wanderer", "sunflowers"].map((id) => WORKS.find((w) => w.id === id));
  const notes = ["The pearl is two brushstrokes.", "Fuji, tiny, in the middle of all that.", "I keep wanting to see his face.", "Painted for a friend's room."];
  const grid = document.getElementById("wall-grid");
  grid.innerHTML = picks.map((w, i) => `<figure style="margin-bottom:${[40, 0, 70, 20][i]}px"><img src="${w.small}" alt="${w.title}, ${w.artist}" loading="lazy"><figcaption>“${notes[i]}”</figcaption></figure>`).join("");
  if (!reduce) gsap.from(grid.children, { y: 60, opacity: 0, rotation: (i) => [-2, 1.5, -1, 2][i], stagger: 0.12, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: grid, start: "top 80%" } });
})();
