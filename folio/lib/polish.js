// Shared by the four apps and their sites. Small things only: a label that changes softly, and rows that fade at the edge.
(function () {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Put new content into a button. It blurs out, changes, and blurs back in; the button keeps its width so nothing beside it moves.
  function swap(el, html) {
    if (!el) return;
    let s = el.querySelector(":scope > .sw");
    if (!s) { s = document.createElement("span"); s.className = "sw"; s.append(...el.childNodes); el.append(s); }
    if (calm || !el.offsetWidth) { s.innerHTML = html; return; }
    clearTimeout(s._t); s.classList.remove("in"); s.classList.add("out");
    s._t = setTimeout(() => { s.innerHTML = html; s.classList.remove("out"); void s.offsetWidth; s.classList.add("in"); }, 130);
  }
  // "Copy" says "Copied" for a moment, then says what it said before.
  function say(el, text, ms = 1700) {
    if (!el) return;
    const s = el.querySelector(":scope > .sw"); el._was ??= (s || el).innerHTML;
    if (!el.style.minWidth) el.style.minWidth = el.offsetWidth + "px"; el.style.justifyContent = "center";
    swap(el, text); clearTimeout(el._back);
    el._back = setTimeout(() => { swap(el, el._was); setTimeout(() => { el.style.minWidth = ""; }, 200); }, ms);
  }
  window.Polish = { swap, say };

  const rows = document.documentElement.dataset.rows || ".tour-tabs,.tiles,.strip,.opts,.tw";
  const look = (r) => { const max = r.scrollWidth - r.clientWidth; r.classList.toggle("more-l", max > 4 && r.scrollLeft > 4); r.classList.toggle("more-r", max > 4 && r.scrollLeft < max - 4); };
  const seen = new WeakSet(), size = new ResizeObserver((l) => l.forEach((e) => look(e.target)));
  function find() {
    document.querySelectorAll(rows).forEach((r) => {
      if (seen.has(r) || !/auto|scroll/.test(getComputedStyle(r).overflowX)) return;
      seen.add(r); r.classList.add("edge"); look(r); size.observe(r); r.addEventListener("scroll", () => look(r), { passive: true });
    });
  }
  let due = 0; const soon = () => { due ||= requestAnimationFrame(() => { due = 0; find(); }); };
  find(); addEventListener("resize", soon); addEventListener("load", soon);
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
})();
