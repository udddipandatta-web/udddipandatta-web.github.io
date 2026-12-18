// Vitrine: a small, ad-free museum. Saved works and notes stay on this device.
(function () {
  const $ = (s) => document.querySelector(s);
  const main = $("#main");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const W = window.WORKS, byId = (id) => W.find((w) => w.id === id), P = "../";
  let saved = {}; // id -> note text ("" if saved without a note)
  const dayIndex = Math.floor(Date.now() / 864e5) % W.length;

  const card = (w) => `<a class="card fade" href="#/work/${w.id}"><span class="im"><img src="${P + w.small}" alt="${esc(w.title)}, ${esc(w.artist)}" loading="lazy"></span><b>${esc(w.title)}</b><small>${esc(w.artist)}, ${w.date}</small></a>`;

  const views = {
    home() {
      const w = W[dayIndex];
      return `<p class="kick">Today’s work</p>
        <a class="today-work fade" href="#/work/${w.id}"><div class="frame"><img src="${P + w.img}" alt="${esc(w.title)}"></div>
        <h1>${esc(w.title)}</h1><p class="byline">${esc(w.artist)}, ${w.date}</p></a>
        <p class="lead">${esc(w.text)}</p>
        <div class="btns"><button class="btn" data-minute="${w.id}" type="button">Look for one minute</button><a class="btn ghost" href="#/work/${w.id}">About this work</a></div>
        <h2 class="h2">Also in the collection</h2>
        <div class="shelf">${W.filter((x) => x !== w).slice(0, 6).map(card).join("")}</div>`;
    },
    rooms() {
      const rooms = ["Paintings", "Prints", "Sculpture"];
      return `<p class="kick">Rooms</p><h1 class="h2" style="margin-top:6px">Walk through by kind</h1><div class="rooms">${rooms.map((r) => {
        const ws = W.filter((w) => w.room === r);
        return `<a class="room fade" href="#/room/${r}"><img src="${P + ws[0].small}" alt=""><span>${r}</span><small>${ws.length} works</small></a>`;
      }).join("")}</div>`;
    },
    room(r) {
      const ws = W.filter((w) => w.room === r);
      return `<p class="kick"><a href="#/rooms" style="color:inherit">Rooms</a></p><h1 class="h2" style="margin-top:6px">${esc(r)}</h1><div class="shelf">${ws.map(card).join("")}</div>`;
    },
    time() {
      const ws = W.slice().sort((a, b) => a.year - b.year);
      return `<p class="kick">Timeline</p><h1 class="h2" style="margin-top:6px">Two thousand years, oldest first</h1><ol class="timeline">${ws.map((w) => `<li class="fade"><a href="#/work/${w.id}"><img src="${P + w.small}" alt="" loading="lazy"><span><span class="yr">${w.date}</span><b>${esc(w.title)}</b><small style="color:var(--muted)">${esc(w.artist)}</small></span></a></li>`).join("")}</ol>`;
    },
    saved() {
      const ws = Object.keys(saved).map(byId).filter(Boolean);
      return `<p class="kick">Saved</p><h1 class="h2" style="margin-top:6px">Your own wall</h1>` + (ws.length
        ? `<div class="shelf">${ws.map(card).join("")}</div>`
        : `<p class="empty">Nothing saved yet. Open any work and tap Save to wall. You can write a note next to it, too.</p>`);
    },
    search() {
      return `<p class="kick">Search</p><input class="search" id="q" type="search" placeholder="Title, artist, museum, year" aria-label="Search the collection" autofocus><div class="shelf" id="results">${W.map(card).join("")}</div>`;
    },
    work(id) {
      const w = byId(id); if (!w) return views.home();
      const isSaved = id in saved;
      return `<article class="work"><div class="work-hero"><img src="${P + w.img}" alt="${esc(w.title)}, ${esc(w.artist)}" data-zoom="${w.id}"></div>
        <h1>${esc(w.title)}</h1><p class="byline" style="text-align:left">${esc(w.artist)}</p>
        <dl class="facts"><dt>Date</dt><dd>${w.date}</dd><dt>Medium</dt><dd>${esc(w.medium)}</dd><dt>Where</dt><dd>${esc(w.place)}</dd><dt>Room</dt><dd>${w.room}</dd></dl>
        <p class="lead">${esc(w.text)}</p>
        <div class="btns"><button class="btn" data-minute="${w.id}" type="button">Look for one minute</button>
        <button class="btn ghost" data-zoom="${w.id}" type="button">Look closer</button>
        <button class="btn ghost" data-save="${w.id}" type="button" aria-pressed="${isSaved}">${isSaved ? "On your wall" : "Save to wall"}</button></div>
        ${isSaved ? `<label class="kick" for="note" style="display:block;margin:18px 0 8px">Your note</label><textarea class="note" id="note" data-note="${w.id}" placeholder="What did you notice?">${esc(saved[id])}</textarea>` : ""}
        <p class="credit">${w.credit}. <a href="${w.source}" rel="noopener" target="_blank">Source</a></p></article>`;
    },
  };

  function route() {
    const [, name = "", arg] = location.hash.split("/");
    const v = name || "home";
    main.innerHTML = (views[v] || views.home)(arg && decodeURIComponent(arg));
    document.querySelectorAll(".tabs a").forEach((a) => (a.dataset.tab === (v === "room" ? "rooms" : v === "work" || v === "search" ? "" : v) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    scrollTo(0, 0);
    const q = $("#q");
    if (q) q.addEventListener("input", () => {
      const t = q.value.trim().toLowerCase();
      const r = W.filter((w) => [w.title, w.artist, w.place, w.date, w.room, w.medium].join(" ").toLowerCase().includes(t));
      $("#results").innerHTML = r.length ? r.map(card).join("") : `<p class="empty" style="grid-column:1/-1">Nothing matches “${esc(q.value)}”.</p>`;
    });
  }

  /* Viewer: drag, wheel and pinch zoom; optional one-minute guided look */
  const viewer = $("#viewer"), stage = $("#stage"), img = $("#viewer-img");
  let s = 1, x = 0, y = 0, timer = null;
  const apply = () => (img.style.transform = `translate(${x}px,${y}px) scale(${s})`);
  let fadeT;
  function open(id, minute) {
    const w = byId(id); img.src = P + w.img; img.alt = w.title; s = 1; x = 0; y = 0; apply();
    viewer.hidden = false; document.body.style.overflow = "hidden"; $("#viewer-close").focus();
    $("#prompt").textContent = ""; clearInterval(timer);
    $("#viewer-hint").textContent = minute ? "One minute. Just look." : "Drag to look around. Scroll or pinch to zoom.";
    if (minute) {
      const prompts = ["Where does the light come from?", "Find the brightest spot. Now the darkest.", "What is happening just outside the frame?", "Look at one small corner for ten seconds.", "What would it sound like in there?", "That’s a minute. Stay as long as you like."];
      let i = 0; const next = () => { const p = $("#prompt"); p.style.opacity = 0; clearTimeout(fadeT); fadeT = setTimeout(() => { p.textContent = prompts[i++]; p.style.opacity = 1; }, 500); if (i >= prompts.length - 1) clearInterval(timer); };
      next(); timer = setInterval(next, 12000);
    }
  }
  function close() { viewer.hidden = true; document.body.style.overflow = ""; clearInterval(timer); clearTimeout(fadeT); }
  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = img.getBoundingClientRect(), k = Math.exp(-e.deltaY * 0.0015), ns = Math.min(6, Math.max(1, s * k));
    const px = e.clientX - r.left, py = e.clientY - r.top; x -= (px / s) * (ns - s); y -= (py / s) * (ns - s); s = ns; if (s === 1) { x = 0; y = 0; } apply();
  }, { passive: false });
  const pts = new Map(); let last = null, pinch = null;
  stage.addEventListener("pointerdown", (e) => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s }; } });
  stage.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; s = Math.min(6, Math.max(1, (pinch.s * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d)); apply(); return; }
    if (last && s > 1) { x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; apply(); }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = null; };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("dblclick", () => { s = s > 1 ? 1 : 2.5; x = s > 1 ? -img.clientWidth * 0.75 : 0; y = s > 1 ? -img.clientHeight * 0.75 : 0; apply(); });
  $("#viewer-close").addEventListener("click", close);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !viewer.hidden) close(); });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-zoom],[data-minute],[data-save]"); if (!t) return;
    if (t.dataset.minute) open(t.dataset.minute, true);
    else if (t.dataset.zoom) open(t.dataset.zoom, false);
    else if (t.dataset.save) { const id = t.dataset.save; if (id in saved) delete saved[id]; else saved[id] = ""; Store.set("vitrine-saved", saved); route(); }
  });
  document.addEventListener("input", (e) => { if (e.target.dataset.note) { saved[e.target.dataset.note] = e.target.value; clearTimeout(route.t); route.t = setTimeout(() => Store.set("vitrine-saved", saved), 400); } });
  addEventListener("hashchange", route);
  Store.get("vitrine-saved").then((v) => { saved = v || {}; route(); });
})();
