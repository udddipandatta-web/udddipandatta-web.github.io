// Everything that hangs: framed pictures, labels, the rooms you look into, and the walk along a wall.
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WALLS = { midnight: ["Midnight", "#17315a"], bottle: ["Bottle green", "#123c31"], oxblood: ["Oxblood", "#4a1822"], peacock: ["Peacock", "#0f4653"], olive: ["Olive", "#3a3d22"], graphite: ["Graphite", "#2b2f37"] };
  const FRAMES = { gold: "Gold leaf", black: "Black and gold", walnut: "Walnut", white: "Gallery white", brass: "Thin brass", none: "No frame" };
  const MOUNTS = ["No mount", "Narrow mount", "Wide mount"];
  const base = document.documentElement.dataset.app || ""; // the website sits outside the app and links into it
  const colour = (k) => (WALLS[k] || WALLS.midnight)[1];
  const ratio = (w) => Math.min(4, Math.max(0.25, w.w && w.h ? w.w / w.h : 0.8));
  const line = (w) => [w.maker, w.year].filter(Boolean).join(", ");

  const img = (w, o) => `<img src="${esc(o.large ? w.large : w.small)}" alt="${esc(w.title || "Untitled")}${w.maker ? ", by " + esc(w.maker) : ""}" width="${w.w || 800}" height="${w.h || 1000}" decoding="async"${o.eager ? "" : ' loading="lazy"'}>`;
  function plaque(w, o = {}) {
    const second = o.inRoom ? [w.made, w.year].filter(Boolean).join(", ") : line(w);
    const inner = `<b>${esc(w.title || "Untitled")}</b>${second ? `<span>${esc(second)}</span>` : ""}`;
    return o.link === false ? `<figcaption class="plaque">${inner}</figcaption>` : `<a class="plaque" href="${base}#/work/${encodeURIComponent(w.id)}" tabindex="-1">${inner}</a>`;
  }
  function hung(w, o = {}) {
    const open = o.link === false ? `<span class="frame"${o.zoom ? ` data-zoom role="button" tabindex="0" aria-label="Look closer at ${esc(w.title)}"` : ""}>` : `<a class="frame" href="${base}#/work/${encodeURIComponent(w.id)}">`;
    return `<figure class="hung" data-frame="${FRAMES[w.frame] ? w.frame : "gold"}" data-mount="${+w.mount || 0}" style="--r:${ratio(w).toFixed(4)}"><span class="pool" aria-hidden="true"></span><span class="lamp" aria-hidden="true"></span>${open}<span class="mount">${img(w, o)}</span>${o.link === false ? "</span>" : "</a>"}${o.plaque === false ? "" : plaque(w, o)}</figure>`;
  }
  const emptyFrame = (text) => `<figure class="hung" data-frame="gold" data-mount="0" style="--r:.8"><span class="pool" aria-hidden="true"></span><span class="lamp" aria-hidden="true"></span><span class="frame"><span class="mount"><span class="empty-frame">${text || ""}</span></span></span></figure>`;

  // A doorway: five planes in perspective with the room's own pictures on them.
  const mini = (w, h) => (w ? `<span class="mini" data-frame="${FRAMES[w.frame] ? w.frame : "gold"}" style="--r:${ratio(w).toFixed(3)};--mh:${h}cqh"><img src="${esc(w.small)}" alt="" loading="lazy" decoding="async"></span>` : "");
  function door(room, works, o = {}) {
    const [a, b, c, d, e] = works, wide = [a, b, c].filter(Boolean).reduce((n, w) => n + ratio(w), 0);
    const h = Math.min(44, 92 / Math.max(1.2, wide));
    const back = works.length ? (c ? mini(b, h) + mini(a, h) + mini(c, h) : mini(a, h) + mini(b, h)) : `<span class="mini" style="--r:.8;--mh:42cqh"><span style="display:block;height:42cqh;aspect-ratio:.8;background:color-mix(in oklab,var(--w0),#000 34%)"></span></span>`;
    return `<a class="door" href="${base}${o.href || "#/room/" + encodeURIComponent(room.slug)}" style="--wall:${colour(room.wall)}"><span class="box"><span class="scene"><i class="pl-ceil"></i><i class="pl-floor"></i><i class="pl-left">${mini(d, 40)}</i><i class="pl-right">${mini(e, 40)}</i><i class="pl-back">${back}</i></span></span><b>${esc(room.title)}</b><small>${esc(o.sub || `${room.maker}, ${room.count || works.length} ${(room.count || works.length) === 1 ? "work" : "works"}`)}</small></a>`;
  }
  // As a doorway moves up the screen you see less of its floor and more of its ceiling; a mouse lets you lean left and right.
  function doors(root) {
    const boxes = [...root.querySelectorAll(".box")]; if (!boxes.length || still) return () => {};
    const seen = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); tick(); }, { rootMargin: "80px" });
    let raf = 0, mx = 0.5;
    const draw = () => { raf = 0; seen.forEach((b) => { const r = b.getBoundingClientRect(), t = Math.min(1, Math.max(0, (r.top + r.height / 2) / innerHeight)); b.style.setProperty("--py", (74 - 60 * t).toFixed(1) + "%"); b.style.setProperty("--px", (66 - 32 * mx).toFixed(1) + "%"); }); };
    const tick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const move = (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth; tick(); } };
    const enter = (e) => {
      const a = e.target.closest(".door"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const scene = a.querySelector(".scene"); e.preventDefault();
      scene.style.transition = "transform .5s cubic-bezier(.5,0,.85,.55)"; scene.style.transform = "translateZ(66cqw)";
      setTimeout(() => { location.href = a.href; }, 330);
    };
    boxes.forEach((b) => io.observe(b)); addEventListener("scroll", tick, { passive: true }); addEventListener("pointermove", move, { passive: true }); root.addEventListener("click", enter);
    return () => { io.disconnect(); removeEventListener("scroll", tick); removeEventListener("pointermove", move); root.removeEventListener("click", enter); cancelAnimationFrame(raf); };
  }

  const ARROW = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function walkHTML(o) {
    return `<section class="walk${o.short ? " short" : ""}" style="--wall:${colour(o.wall)}" aria-label="${esc(o.label)}">
      <div class="walk-track" tabindex="0" role="group" aria-label="${esc(o.label)}. Use the left and right arrow keys to walk.">${o.bays.map((b) => `<div class="bay${b.text ? " bay-text" : " dark"}"${b.id ? ` data-id="${esc(b.id)}"` : ""}>${b.html}</div>`).join("")}</div>
      <div class="walk-nav">${o.left || "<span></span>"}<span class="steps-lr"><button class="arrow" type="button" data-step="-1" aria-label="Walk back">${ARROW("M15 5l-7 7 7 7")}</button><span class="walk-count" aria-live="polite"></span><button class="arrow" type="button" data-step="1" aria-label="Walk on">${ARROW("M9 5l7 7-7 7")}</button></span></div></section>`;
  }
  // One work is lit at a time: whichever you're standing in front of.
  function walk(root, o = {}) {
    const track = root.querySelector(".walk-track"), bays = [...track.children], count = root.querySelector(".walk-count"), arrows = root.querySelectorAll(".arrow");
    const works = bays.filter((b) => !b.classList.contains("bay-text")), total = works.length;
    let cur = -1, raf = 0, pull = 0, rest = 0;
    const left = (b) => b.offsetLeft - track.offsetLeft - (track.clientWidth - b.offsetWidth) / 2;
    const nearest = () => { let best = 0, gap = 1e9; bays.forEach((b, i) => { const g = Math.abs(left(b) - track.scrollLeft); if (g < gap) { gap = g; best = i; } }); return best; };
    function stand(i) {
      if (i === cur) return; cur = i;
      bays.forEach((b, k) => b.classList.toggle(b.classList.contains("bay-text") ? "away" : "dark", k !== i));
      const n = works.indexOf(bays[i]); count.textContent = n < 0 ? "" : `${n + 1} of ${total}`;
      arrows[0].disabled = i === 0; arrows[1].disabled = i === bays.length - 1;
      if (o.onStand) o.onStand(bays[i], i);
    }
    const go = (i, now) => { i = Math.max(0, Math.min(bays.length - 1, i)); track.scrollTo({ left: left(bays[i]), behavior: now || still ? "instant" : "smooth" }); if (now) stand(i); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; stand(nearest()); }); };
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const end = e.deltaY > 0 ? cur === bays.length - 1 : cur === 0; if (end) return;
      e.preventDefault(); if (Date.now() < rest) return;
      pull += e.deltaY; if (Math.abs(pull) > 50) { go(cur + Math.sign(pull)); pull = 0; rest = Date.now() + 420; }
    };
    const onKey = (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(cur + (e.key === "ArrowRight" ? 1 : -1)); } };
    const onStep = (e) => { const b = e.target.closest("[data-step]"); if (b) go(cur + +b.dataset.step); };
    const onSize = () => go(cur, true);
    track.addEventListener("scroll", onScroll, { passive: true }); root.addEventListener("wheel", onWheel, { passive: false }); track.addEventListener("keydown", onKey); root.addEventListener("click", onStep); addEventListener("resize", onSize);
    const from = o.start ? bays.findIndex((b) => b.dataset.id === o.start) : 0; go(from < 0 ? 0 : from, true);
    return { go, bays, at: () => cur, stop: () => { removeEventListener("resize", onSize); cancelAnimationFrame(raf); } };
  }
  window.Wall = { esc, still, WALLS, FRAMES, MOUNTS, colour, ratio, hung, plaque, emptyFrame, door, doors, walkHTML, walk };
})();
