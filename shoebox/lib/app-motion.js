// App motion layer, shared by the Finely Tossed apps. Needs Motion (lib/motion-dom.min.js, global "Motion").
// It watches the page instead of being called, so each app's own code stays as it is:
//  - a section that stops being hidden, or a <main> whose content is replaced, slides in
//  - containers listed in <body data-stagger=".grid,.looks"> deal their new children in, one after another
//  - the current tab gets an ink bar that springs to it
//  - buttons and tiles give under the finger
//  - dialogs rise in and drop out; the toast pops
//  - [data-count] numbers roll to their new value
(function () {
  const M = window.Motion;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!M || reduce) { window.FTM = { reduce: true, count: (el, to, fmt) => (el.textContent = fmt(Math.round(to))) }; return; }
  const { animate, stagger, press } = M;
  const soft = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 };
  const snappy = { type: "spring", stiffness: 620, damping: 34 };
  const css = document.createElement("style");
  css.textContent = `.tab-ink{position:absolute;top:-1px;left:0;height:2px;width:1px;background:currentColor;transform-origin:0 0;pointer-events:none;color:var(--ink)}
.tabs{isolation:isolate}.tabs [aria-current]::before,.tabs .on::before{opacity:0!important}
.ftm-hide{opacity:0}`;
  document.head.appendChild(css);

  const staggerSel = (document.body.dataset.stagger || "").split(",").map((s) => s.trim()).filter(Boolean);
  const main = document.querySelector("main");
  let lastTab = 0;

  function deal(container, nodes) {
    const els = nodes.filter((n) => n.nodeType === 1 && !n.matches(".empty")).slice(0, 14);
    if (!els.length) return;
    animate(els, { opacity: [0, 1], y: [18, 0], scale: [0.965, 1] }, { ...soft, delay: stagger(0.035) });
  }
  function enterPage(el, dir) {
    if (document.documentElement.classList.contains("vt")) return;
    animate(el, { opacity: [0, 1], x: [dir * 26, 0] }, { ...soft, stiffness: 300 });
  }

  // Section reveals and replaced content
  const mo = new MutationObserver((recs) => {
    const dealt = new Set();
    for (const r of recs) {
      if (r.type === "attributes" && r.attributeName === "hidden" && !r.target.hidden && r.target.parentElement === main) {
        const idx = tabIndex(); enterPage(r.target, idx >= lastTab ? 1 : -1); lastTab = idx;
      }
      if (r.type !== "childList" || !r.addedNodes.length) continue;
      const t = r.target;
      if (t === main && r.removedNodes.length) { const idx = tabIndex(); enterPage(main, idx >= lastTab ? 1 : -1); lastTab = idx; }
      for (const sel of staggerSel) {
        // the container itself, or a container inside freshly added markup
        if (t.matches && t.matches(sel) && !dealt.has(t)) { dealt.add(t); deal(t, [...t.children]); }
        r.addedNodes.forEach((n) => n.nodeType === 1 && n.querySelectorAll && n.querySelectorAll(sel).forEach((c) => { if (!dealt.has(c)) { dealt.add(c); deal(c, [...c.children]); } }));
      }
    }
    placeInk();
  });
  if (main) mo.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  // Tab ink
  const tabs = document.querySelector(".tabs");
  let ink;
  function current() { return tabs && (tabs.querySelector("[aria-current]") || tabs.querySelector(".on")); }
  function tabIndex() { const c = current(); return c ? [...tabs.children].indexOf(c) : 0; }
  function placeInk(instant) {
    const c = current(); if (!ink) return;
    ink.style.opacity = c ? 1 : 0; if (!c) return;
    const x = c.offsetLeft + c.offsetWidth * 0.3, w = c.offsetWidth * 0.4;
    animate(ink, { x, scaleX: w }, instant ? { duration: 0 } : snappy);
  }
  if (tabs) {
    if (getComputedStyle(tabs).position === "static") tabs.style.position = "relative";
    ink = document.createElement("i"); ink.className = "tab-ink"; ink.setAttribute("aria-hidden", "true"); tabs.appendChild(ink);
    lastTab = tabIndex();
    new MutationObserver(() => placeInk()).observe(tabs, { attributes: true, subtree: true, attributeFilter: ["aria-current", "class"] });
    addEventListener("resize", () => placeInk(true));
    requestAnimationFrame(() => placeInk(true));
  }

  // Press feedback
  press("button, .btn, .tile, a.card, [data-press]", (el) => {
    if (el.disabled || el.closest(".tabs")) return;
    animate(el, { scale: 0.955 }, snappy);
    return () => animate(el, { scale: 1 }, { type: "spring", stiffness: 500, damping: 15 });
  });

  // Dialogs: rise in, drop out
  const D = HTMLDialogElement.prototype, show = D.showModal, close = D.close;
  D.showModal = function () {
    show.call(this);
    const wide = innerWidth > 640 && !this.classList.contains("sheet");
    animate(this, { opacity: [0, 1], y: [wide ? 24 : 120, 0], scale: [wide ? 0.97 : 1, 1] }, { type: "spring", stiffness: 330, damping: 30 });
    const kids = this.querySelectorAll(".sheet-body > *");
    if (kids.length) animate([...kids].slice(0, 10), { opacity: [0, 1], y: [14, 0] }, { ...soft, delay: stagger(0.03, { startDelay: 0.06 }) });
  };
  D.close = function (v) {
    if (!this.open || this._closing) return close.call(this, v);
    this._closing = true;
    animate(this, { opacity: 0, y: innerWidth > 640 ? 16 : 80 }, { duration: 0.2, ease: [0.4, 0, 1, 1] }).then(() => {
      this._closing = false; close.call(this, v); this.style.transform = ""; this.style.opacity = "";
    });
  };
  document.addEventListener("cancel", (e) => { if (e.target instanceof HTMLDialogElement) { e.preventDefault(); e.target.close(); } }, true);

  // Toast
  const toast = document.getElementById("toast");
  if (toast) new MutationObserver(() => {
    if (toast.classList.contains("on")) animate(toast, { scale: [0.86, 1] }, { type: "spring", stiffness: 520, damping: 18 });
  }).observe(toast, { attributes: true, attributeFilter: ["class"] });

  // Rolling numbers: el.dataset.count holds the target; text keeps whatever prefix/format the formatter gives.
  function count(el, to, fmt) {
    const from = +(el.dataset.shown || 0);
    el.dataset.shown = to;
    animate(from, to, { duration: Math.min(1.4, 0.5 + Math.abs(to - from) / 40000), ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (el.textContent = fmt(Math.round(v))) });
  }
  window.FTM = { reduce: false, animate, stagger, spring: soft, count };
})();
