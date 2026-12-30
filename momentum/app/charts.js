// Small chart kit for Momentum: a line you can drag along, bars, a donut and a water level. All plain SVG and CSS.
(function () {
  const REG = {}, grown = {};
  const pct = (n) => (Math.round(n * 1000) / 10) + "%";
  // line: pts [{v, l}] ; o.now = index where the past ends (after it the line is dashed); o.step; o.bars [0..1]; o.at = index to rest on
  function line(id, pts, o = {}) {
    const n = pts.length, vs = pts.map((p) => p.v), hi = Math.max(...vs, 1), lo = Math.min(0, ...vs), W = 600, H = 200;
    const X = (i) => (n > 1 ? (i / (n - 1)) * W : 0), Y = (v) => H - ((v - lo) / (hi - lo)) * (H - 26) - 4;
    const path = (a, b) => { let d = `M${X(a).toFixed(1)} ${Y(pts[a].v).toFixed(1)}`; for (let i = a + 1; i <= b; i++) d += o.step ? `H${X(i).toFixed(1)}V${Y(pts[i].v).toFixed(1)}` : `L${X(i).toFixed(1)} ${Y(pts[i].v).toFixed(1)}`; return d; };
    const now = o.now === undefined ? n - 1 : Math.max(0, Math.min(n - 1, o.now));
    REG[id] = { pts, X: (i) => X(i) / W, Y: (v) => Y(v) / H, at: o.at === undefined ? now : o.at };
    const at = REG[id].at;
    return `<div class="ch" data-ch="${id}" style="--mx:${pct(X(at) / W)};--my:${pct(Y(pts[at].v) / H)}">
      ${o.bars ? `<div class="ch-bars" aria-hidden="true">${o.bars.map((b) => `<i style="height:${pct(b)}"></i>`).join("")}</div>` : ""}
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="ch-area" d="${path(0, now)}V${H}H0Z"/><path class="ch-l" d="${path(0, now)}"/>${now < n - 1 ? `<path class="ch-d" d="${path(now, n - 1)}"/>` : ""}</svg>
      ${(o.marks || []).map((m) => `<span class="ch-m" style="left:${pct(X(m.i) / W)};top:${pct(Y(pts[m.i].v) / H)}">${m.img ? `<img src="${m.img}" alt="">` : ""}</span>`).join("")}
      <b class="ch-dot"></b><em class="ch-tip num" data-side="${at > n * .72 ? "l" : at < n * .28 ? "r" : ""}">${pts[at].l}</em></div>
      ${o.axis ? `<div class="ch-ax">${o.axis.map((a) => `<span>${a}</span>`).join("")}</div>` : ""}`;
  }
  // bars: [{v, v2, l, on, tip}]
  function bars(id, list, o = {}) {
    const hi = Math.max(1, ...list.map((b) => Math.max(b.v, b.v2 || 0)));
    return `<div class="bars${o.pair ? " pair" : ""}" data-bars="${id}">${list.map((b, i) => `<div class="b${b.on ? " on" : ""}" data-tip="${b.tip || ""}"${b.arg !== undefined ? ` data-act="${o.act}" data-arg="${b.arg}"` : ""}>
      <span><i data-g="${id}${i}" data-p="height" data-to="${pct(b.v / hi)}" ${st(id + i, "height")}></i>${o.pair ? `<i class="two" data-g="${id}${i}b" data-p="height" data-to="${pct(b.v2 / hi)}" ${st(id + i + "b", "height")}></i>` : ""}</span><small>${b.l}</small></div>`).join("")}</div>`;
  }
  const st = (k, p) => `style="${p}:${grown[k] || "0%"}"`;
  const meter = (k, share, cls = "") => `<span class="meter ${cls}"><i data-g="${k}" data-p="width" data-to="${pct(Math.max(0, Math.min(1, share)))}" ${st(k, "width")}></i></span>`;
  // donut: [{n, v, c}] with a hole for a label
  function donut(id, list, mid, o = {}) {
    const sum = list.reduce((a, b) => a + b.v, 0) || 1, total = o.of || sum, R = 42, C = 2 * Math.PI * R, gap = list.length > 1 ? 11.5 : 0; let off = 0;
    return `<div class="donut" data-donut="${id}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="dn-bg"/>${list.filter((b) => b.v > 0).map((b) => {
      const len = Math.min(1, b.v / Math.max(total, sum)) * C, seg = `<circle cx="50" cy="50" r="${R}" class="dn" data-n="${b.n}" stroke="${b.c}" stroke-dasharray="${Math.max(.6, len - gap).toFixed(2)} ${C}" stroke-dashoffset="${(-off - gap / 2).toFixed(2)}"/>`; off += len; return seg; }).join("")}</svg><div class="dn-mid">${mid}</div></div>`;
  }
  const ring = (k, share, label) => `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="42" class="r" pathLength="100" data-g="${k}" data-p="stroke-dashoffset" data-to="${100 - Math.max(0, Math.min(1, share)) * 100}" style="stroke-dashoffset:${grown[k] || 100}"/></svg><span><b class="num">${Math.round(share * 100)}%</b><small>${label}</small></span></div>`;
  const wave = "M0 12C50 2 100 2 150 12S250 22 300 12 400 2 450 12 550 22 600 12V400H0Z";
  const water = (k, share) => `<div class="water" aria-hidden="true"><div data-g="${k}" data-p="top" data-to="${pct(1 - Math.max(.08, Math.min(.92, share)))}" style="top:${grown[k] || "100%"}"><svg viewBox="0 0 600 400" preserveAspectRatio="none"><path d="${wave}"/></svg><svg viewBox="0 0 600 400" preserveAspectRatio="none"><path d="${wave}"/></svg></div></div>`;
  function play(root) {
    requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll("[data-g]").forEach((e) => { e.style.setProperty(e.dataset.p, e.dataset.to); grown[e.dataset.g] = e.dataset.to; })));
  }
  // drag or hover along a line chart
  function move(e) {
    const c = e.target.closest && e.target.closest(".ch"); if (!c) return;
    const r = REG[c.dataset.ch], b = c.getBoundingClientRect(), i = Math.max(0, Math.min(r.pts.length - 1, Math.round(((e.clientX - b.left) / b.width) * (r.pts.length - 1))));
    show(c, i);
  }
  function show(c, i) {
    const r = REG[c.dataset.ch], f = i / Math.max(1, r.pts.length - 1), tip = c.querySelector(".ch-tip");
    c.style.setProperty("--mx", pct(r.X(i))); c.style.setProperty("--my", pct(r.Y(r.pts[i].v)));
    if (tip.textContent !== r.pts[i].l) tip.textContent = r.pts[i].l;
    tip.dataset.side = f > .72 ? "l" : f < .28 ? "r" : "";
  }
  document.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerdown", move, { passive: true });
  document.addEventListener("pointerout", (e) => { const c = e.target.closest && e.target.closest(".ch"); if (c && !c.contains(e.relatedTarget)) show(c, REG[c.dataset.ch].at); });
  window.Ch = { line, bars, meter, donut, ring, water, play, forget: () => Object.keys(grown).forEach((k) => delete grown[k]) };
})();
