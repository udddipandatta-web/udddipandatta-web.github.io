(function () {
  const reduce = window.FT.reduce;
  const stage = document.querySelector(".pile-stage"), tilesBox = document.getElementById("tiles"), labelsBox = document.getElementById("labels");
  const groups = [["Chats", ["chat", "quote"]], ["Money", ["pay", "order"]], ["Travel", ["flight", "map"]], ["Plans", ["cal"]], ["Notes", ["recipe", "wifi"]]];
  const order = groups.flatMap(([g, ks]) => ks.map((k) => [g, k]));
  const all = order.concat(order); // two of each so the pile looks real
  tilesBox.innerHTML = all.map(([, k]) => `<img src="samples/${k}.jpg" alt="">`).join("");
  labelsBox.innerHTML = groups.map(([g, ks]) => `<span>${g}<small>${ks.length * 2}<i> screenshots</i></small></span>`).join("");
  const imgs = [...tilesBox.children], labels = [...labelsBox.children];

  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, tw = imgs[0].offsetWidth, th = imgs[0].offsetHeight;
    const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
    // messy pile under the words (never on top of them)
    const top = document.querySelector(".pile-copy").getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 20;
    const pile = imgs.map((_, i) => ({ x: W * 0.1 + rnd(i, 1) * (W * 0.8 - tw), y: top + rnd(i, 2) * Math.max(10, H - top - th - 30), r: (rnd(i, 3) - 0.5) * 40 }));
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

  // Search demo: a real search over nine sample screenshots. Matches lift and get read by a
  // scan line; the rest sink back. It types its first search by itself, then it's yours.
  const SEED = [
    ["chat", "Riya Sharma\nonline\nDinner Friday? I booked a table at Olive Tree, 8 pm\nYes! Send me the address\n14 Khan Market, first floor. Ask for the table under Riya\nPerfect, see you at 8", 2],
    ["pay", "Payment successful\n₹1,240\nPaid to Green Basket Grocers\n16 Dec 2026, 12:05 PM\nUPI transaction ID\n634918275510\nFrom: Savings account 4821", 2],
    ["flight", "Boarding pass\nDEL GOI\nNew Delhi Goa\nFlight FT 482\nDate 21 Dec 2026\nBoarding 06:10\nGate 14\nSeat 22A\nPassenger A. MEHTA", 4],
    ["recipe", "Notes\nDal tadka (Mum's)\n1 cup toor dal, washed\n3 cups water, pinch of turmeric\nPressure cook, 4 whistles\nTadka: 2 tbsp ghee, 1 tsp cumin, 4 garlic cloves, 2 dry red chillies, 1 onion, 1 tomato\nPour over the dal, simmer 5 min.\nFinish with lemon and coriander.", 9],
    ["map", "18 min (6.2 km)\nFastest route, light traffic\nLodhi Garden, Gate 1\nLodhi Road, New Delhi\nStart directions", 5],
    ["wifi", "Notes\nStudio wifi\nNetwork: FT-Guest\nPassword: mangoleaf42\nPrinter is the Brother on the second floor. Coffee machine code 2210.", 30],
    ["order", "Order delivered\nOrder #40213 · 15 Dec 2026\nTrail running shoes\nSize UK 9, grey\n₹2,399\nReturn window closes on 29 Dec 2026\nDelivered to: Flat 3B, Green Park", 3],
    ["cal", "Tuesday\n23 December\nDentist, Dr. Kapoor\n4:30 PM to 5:15 PM\nSmile Dental, Hauz Khas\nCall with design team\n6:00 PM to 6:30 PM", 1],
    ["quote", "\u201cMake it work, then make it beautiful, then make it fast.\u201d\nSaved from a talk on product design\n412 likes · 38 replies", 12],
  ];
  const gridEl = document.getElementById("demo-grid"), qIn = document.getElementById("demo-q"), countEl = document.getElementById("demo-count");
  const escH = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  gridEl.innerHTML = SEED.map(([k]) => `<figure class="ds"><span class="ds-img"><img src="samples/${k}.jpg" alt=""><i class="beam"></i></span><figcaption></figcaption></figure>`).join("");
  const cards = [...gridEl.children];
  function search(raw) {
    const t = raw.trim().toLowerCase();
    let n = 0;
    cards.forEach((c, i) => {
      const text = SEED[i][1], hit = t && text.toLowerCase().includes(t);
      const cap = c.querySelector("figcaption");
      if (hit) {
        n++;
        const line = text.split("\n").find((l) => l.toLowerCase().includes(t));
        const at = line.toLowerCase().indexOf(t);
        cap.innerHTML = escH(line.slice(0, at)) + "<mark>" + escH(line.slice(at, at + t.length)) + "</mark>" + escH(line.slice(at + t.length));
      } else cap.textContent = "";
      const state = !t ? "idle" : hit ? "hit" : "miss";
      if (c.dataset.state === state) return;
      c.dataset.state = state;
      if (reduce) return;
      gsap.to(c, { y: state === "hit" ? -10 : state === "miss" ? 10 : 0, scale: state === "hit" ? 1.04 : state === "miss" ? 0.94 : 1, opacity: state === "miss" ? 0.22 : 1, filter: state === "miss" ? "grayscale(1)" : "grayscale(0)", duration: 0.6, ease: "expo.out", delay: (i % 3) * 0.03 });
      if (state === "hit") gsap.fromTo(c.querySelector(".beam"), { yPercent: -10, opacity: 1 }, { yPercent: 1000, opacity: 0, duration: 0.9, ease: "power2.inOut" });
    });
    countEl.textContent = t ? (n ? `${n} screenshot${n > 1 ? "s mention" : " mentions"} “${raw.trim()}”` : `Nothing mentions “${raw.trim()}”`) : "Nine screenshots in the box";
  }
  search("");
  qIn.addEventListener("input", () => { typing && typing.kill(); search(qIn.value); });
  document.getElementById("demo-chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; typing && typing.kill(); qIn.value = b.textContent; search(qIn.value); });
  let typing = null;
  const first = "password";
  if (reduce) { qIn.value = first; search(first); }
  else ScrollTrigger.create({ trigger: "#demo", start: "top 70%", once: true, onEnter: () => {
    if (qIn.value) return;
    typing = gsap.timeline();
    [...first].forEach((ch, i) => typing.call(() => { qIn.value = first.slice(0, i + 1); search(qIn.value); }, null, 0.4 + i * 0.11));
  } });
  if (!reduce) gsap.from(cards.map((c) => c.querySelector(".ds-img")), { y: 50, opacity: 0, rotation: () => gsap.utils.random(-6, 6), stagger: { each: 0.05, from: "random" }, duration: 1, ease: "expo.out", scrollTrigger: { trigger: gridEl, start: "top 85%", once: true } });
})();
