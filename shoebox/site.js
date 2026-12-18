(function () {
  const reduce = window.FT.reduce;
  const stage = document.querySelector(".pile-stage"), tilesBox = document.getElementById("tiles"), labelsBox = document.getElementById("labels");
  const groups = [["Chats", ["chat", "quote"]], ["Money", ["pay", "order"]], ["Travel", ["flight", "map"]], ["Plans", ["cal"]], ["Notes", ["recipe", "wifi"]]];
  const order = groups.flatMap(([g, ks]) => ks.map((k) => [g, k]));
  const all = order.concat(order); // two of each so the pile looks real
  tilesBox.innerHTML = all.map(([, k]) => `<img src="samples/${k}.jpg" alt="">`).join("");
  labelsBox.innerHTML = groups.map(([g, ks]) => `<span>${g}<small>${ks.length * 2} screenshots</small></span>`).join("");
  const imgs = [...tilesBox.children], labels = [...labelsBox.children];

  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, tw = imgs[0].offsetWidth, th = imgs[0].offsetHeight;
    const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    // messy pile on the right
    const pile = imgs.map((_, i) => ({ x: W * 0.56 + rnd(i, 1) * (W * 0.4 - tw), y: H * 0.08 + rnd(i, 2) * (H * 0.8 - th), r: (rnd(i, 3) - 0.5) * 50 }));
    // tidy stacks along the bottom
    const colW = Math.min(220, (W - 40) / groups.length), startX = (W - colW * groups.length) / 2 + (colW - tw) / 2;
    const stacks = imgs.map((_, i) => {
      const [g] = all[i], gi = groups.findIndex(([n]) => n === g), k = all.slice(0, i).filter(([n]) => n === g).length;
      return { x: startX + gi * colW + k * 5, y: H - th - 70 - k * 6, r: (k - 1.5) * 3 };
    });
    labels.forEach((l, gi) => { l.style.left = startX + gi * colW + "px"; l.style.top = H - 56 + "px"; });
    return { pile, stacks };
  }

  let L = layout(), tl;
  function build() {
    L = layout();
    imgs.forEach((im, i) => gsap.set(im, { x: L.pile[i].x, y: L.pile[i].y, rotation: L.pile[i].r }));
    if (tl) { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); }
    if (reduce) { imgs.forEach((im, i) => gsap.set(im, { x: L.stacks[i].x, y: L.stacks[i].y, rotation: L.stacks[i].r })); gsap.set(labels, { opacity: 1 }); return; }
    tl = gsap.timeline({ scrollTrigger: { trigger: ".pile", start: "top top", end: "+=1200", pin: true, scrub: 0.7 } });
    tl.to(".pile-copy", { opacity: 0.08, duration: 0.3 }, 0)
      .to("#scroll-note", { opacity: 0, duration: 0.1 }, 0)
      .to(imgs, { x: (i) => L.stacks[i].x, y: (i) => L.stacks[i].y, rotation: (i) => L.stacks[i].r, duration: 1, ease: "power3.inOut", stagger: { each: 0.025, from: "random" } }, 0.05)
      .to(labels, { opacity: 1, y: -6, stagger: 0.05, duration: 0.3 }, 0.9)
      .to(".pile-copy", { opacity: 1, duration: 0.3 }, 1.1);
  }
  build();
  if (!reduce) gsap.from(imgs, { y: "-=" + innerHeight, rotation: "+=40", duration: 1.2, ease: "power3.out", stagger: { each: 0.04, from: "random" }, delay: 0.2 });
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); ScrollTrigger.refresh(); }, 200); });

  // Search demo types itself
  const q = document.getElementById("demo-q"), word = "wifi password";
  const demo = gsap.timeline({ paused: true });
  [...word].forEach((ch, i) => demo.call(() => (q.textContent = word.slice(0, i + 1)), null, i * 0.09));
  demo.to("#demo-hit", { opacity: 1, y: 0, duration: 0.6, ease: "expo.out" }, word.length * 0.09 + 0.3).from("#demo-hit", { y: 16, duration: 0.6 }, "<");
  if (reduce) demo.progress(1);
  else ScrollTrigger.create({ trigger: ".demo", start: "top 70%", once: true, onEnter: () => demo.play() });
})();
