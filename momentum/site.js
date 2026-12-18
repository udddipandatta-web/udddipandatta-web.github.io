(function () {
  const reduce = window.FT.reduce;
  if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);

  // Headlines: words stretch from condensed to wide (Archivo's width axis)
  ["#hero-h", "#end-h"].forEach((sel, n) => {
    const el = document.querySelector(sel);
    el.innerHTML = el.textContent.split(" ").map((w) => `<span class="w">${w}</span>`).join(" ");
    if (reduce) return;
    gsap.from(el.querySelectorAll(".w"), { fontStretch: "62%", opacity: 0, y: 30, duration: 1.2, ease: "expo.out", stagger: 0.07,
      scrollTrigger: n ? { trigger: el, start: "top 80%" } : undefined, delay: n ? 0 : 0.1 });
  });

  // Odometer
  const odo = document.getElementById("odo"), value = "₹768";
  odo.innerHTML = [...value].map((ch) => /\d/.test(ch)
    ? `<span class="col" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<span>${i % 10}</span>`).join("")}</span>`
    : `<span aria-hidden="true">${ch}</span>`).join("");
  const cols = odo.querySelectorAll(".col"), digits = value.replace(/\D/g, "");
  cols.forEach((c, i) => {
    const target = 10 + +digits[i];
    if (reduce) gsap.set(c, { y: -target + "em" });
    else gsap.fromTo(c, { y: 0 }, { y: -target + "em", duration: 2.2 + i * 0.35, ease: "expo.out", delay: 0.4 });
  });

  // Pace chart
  const svg = document.getElementById("pace-svg"), W = 600, H = 380, P = { l: 40, r: 10, t: 10, b: 30 };
  const X = (d) => P.l + ((d - 1) / 30) * (W - P.l - P.r), Y = (v) => H - P.b - (v / 31000) * (H - P.t - P.b);
  let g = "";
  for (let v = 0; v <= 30000; v += 10000) g += `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="0" y="${Y(v) + 4}">${v / 1000}k</text>`;
  [1, 8, 15, 22, 29].forEach((d) => (g += `<text x="${X(d) - 6}" y="${H - 8}">${d}</text>`));
  svg.querySelector(".grid").innerHTML = g;
  const flex = 31000, daily = [0, 640, 980, 0, 1200, 310, 2240, 120, 0, 860, 1520, 690, 2100, 300, 450, 1180, 0, 760, 420, 1300, 540, 980, 0, 760, 2200, 600, 340, 880, 1100, 420, 860];
  let cum = 0; const pts = daily.map((v, i) => [i + 1, (cum += v)]);
  document.getElementById("pace-line").setAttribute("d", `M${X(1)} ${Y(flex / 31)} L${X(31)} ${Y(flex)}`);
  document.getElementById("spend-line").setAttribute("d", "M" + pts.map(([d, v]) => `${X(d).toFixed(1)} ${Y(v).toFixed(1)}`).join(" L"));
  const dot = document.getElementById("dot"), read = document.getElementById("readout");
  const fmt = (n) => "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");
  function at(p) {
    const d = Math.max(1, Math.min(31, Math.round(1 + p * 30))), v = pts[d - 1][1], pace = (flex / 31) * d;
    dot.setAttribute("cx", X(d)); dot.setAttribute("cy", Y(v));
    read.innerHTML = `Day ${d} · ` + (v <= pace ? `<mark>${fmt(pace - v)}</mark> ahead` : `<mark>${fmt(v - pace)}</mark> behind`);
  }
  at(0);
  if (reduce) at(1);
  else {
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".pace", start: "top top", end: "+=1400", pin: true, scrub: 0.5 } });
    tl.from("#pace-line", { drawSVG: "0%", duration: 0.25, ease: "none" })
      .from("#spend-line", { drawSVG: "0%", duration: 1, ease: "none", onUpdate() { at(this.progress()); } });
  }

  // Budget bars
  const cats = [["Rent", 18000, 18000], ["Bills", 4500, 3449], ["Groceries", 9000, 7020], ["Eating out", 4000, 4380], ["Travel", 3500, 1290], ["Health", 2000, 850], ["Shopping", 5000, 2399], ["Fun", 3000, 1699]];
  const list = document.getElementById("cat-list");
  list.innerHTML = cats.map(([c, b, s]) => `<li class="${s > b ? "over" : ""}"><b>${c}</b><span class="num">${fmt(s)} / ${fmt(b)}</span><span class="t"><span data-w="${Math.min(100, (s / b) * 100)}"></span></span></li>`).join("");
  list.querySelectorAll(".t span").forEach((el, i) => {
    if (reduce) { el.style.width = el.dataset.w + "%"; return; }
    gsap.to(el, { width: el.dataset.w + "%", duration: 1.4, ease: "expo.out", delay: (i % 2) * 0.08 + Math.floor(i / 2) * 0.06, scrollTrigger: { trigger: list, start: "top 75%" } });
  });

  // Keypad demo
  const keys = [...document.querySelectorAll(".pad-keys span")], amt = document.getElementById("pad-amt");
  const key = (k) => keys.find((s) => s.textContent === k);
  const tl = gsap.timeline({ paused: true });
  let typed = "";
  ["4", "5", "0"].forEach((k, i) => {
    tl.call(() => { key(k).classList.add("hit"); typed += k; amt.textContent = typed; }, null, 0.3 + i * 0.35)
      .call(() => key(k).classList.remove("hit"), null, 0.45 + i * 0.35);
  });
  tl.call(() => document.querySelector(".pad-cats span").classList.add("on"), null, 1.5)
    .to("#pad-toast", { opacity: 1, y: -6, duration: 0.4 }, 1.9);
  if (reduce) tl.progress(1);
  else ScrollTrigger.create({ trigger: ".entry", start: "top 60%", once: true, onEnter: () => tl.play() });
})();
