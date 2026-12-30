// Vitrine: a museum anyone can hang their work in. This file is the front door: the pages, the way between them, and the viewer.
(function () {
  const { esc, hung, door, doors, walkHTML, walk, colour, still } = Wall, { toast, sheet } = UI;
  const $ = (s, r) => (r || document).querySelector(s), main = $("#main");
  const mouse = matchMedia("(hover:hover)").matches;
  let saved = {}, savedAs = {}; // id -> your note, id -> what the label said when you saved it
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + "s"}`;

  async function share(title, text, url) {
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { sheet.open(`<h2>Copy this link</h2><label class="field"><span>Link</span><input readonly value="${esc(url)}" onfocus="this.select()"></label><div class="row"><button class="btn small" type="button" data-shut>Done</button></div>`); }
  }
  const roomLink = (slug) => location.origin + (Museum.first.some((r) => r.slug === slug) || slug === "permanent" ? "/app/#/room/" : "/r/") + slug;

  /* Pages. Each one returns its markup and, if it needs one, a function that wakes it up and one that puts it to sleep. */
  const pages = {
    async visit() {
      const [today, news, m, own] = [await Museum.today(), await Museum.newest(), await Museum.rooms(), Mine.works];
      const n = (s) => own.filter((w) => w.state === s).length, line = n("waiting") ? `${n("waiting")} with the curator` : n("hung") ? `${n("hung")} on view` : "Only you can see it";
      return {
        tab: "visit", title: "Vitrine: hang your work in a museum",
        html: `${own.length ? `<a class="mine-line" href="#/mine"><span>Your wall has ${many(own.length, "work")}</span><b>${line}</b></a>` : ""}
        <section class="entrance"><h1>What did you make?</h1>
          <div class="entrance-pic">${hung(today, { plaque: false, large: true, eager: true })}${Wall.plaque(today)}</div>
          <div class="entrance-copy"><div class="row"><a class="btn" href="#/hang">Hang a work</a><a class="link" href="#/rooms">Walk the rooms</a></div>
          <p>Paintings, photographs, clay, cloth, cake. Photograph it, put it in a frame and write its label. Once the curator has seen it, it hangs where anyone can walk up to it.</p></div></section>
        <section class="sec"><h2>On the walls today</h2><div class="strip">${beside(news.filter((w) => w !== today).slice(0, 7)).map((w) => hung(w)).join("")}</div></section>
        <section class="sec"><h2>Step into a room</h2><div class="doors">${m.list.slice(0, 3).map((r) => door(r, r.works)).join("")}${door(Museum.masters, pickFive(Museum.masters.works), { sub: "The permanent collection, 14 works" })}</div></section>
        <section class="house"><h2>Your work stays yours</h2><p>Take it down whenever you like. There are no likes here, no follower counts and no adverts. One person, the curator, looks at every work before it goes up.</p>
          <div class="row"><a class="btn ghost" href="#/hang">Hang a work</a><a class="link" href="../terms.html#rules">House rules</a></div></section>
        <nav class="foot-links" aria-label="About"><a href="../privacy.html">Privacy</a><a href="../terms.html">Terms</a><a href="https://finelytossed.com" rel="noopener">Made by Finely Tossed</a></nav>`,
        wake: (el) => doors(el),
      };
    },
    async rooms() {
      const m = await Museum.rooms(), own = await Mine.all();
      return {
        tab: "rooms", title: "Rooms",
        html: `<header class="head"><h1>Rooms</h1><p>Every maker gets a room of their own. Step in and walk along the wall.</p></header>
        <div class="doors">${m.list.map((r) => door(r, r.works)).join("")}${door(Museum.masters, pickFive(Museum.masters.works), { sub: "The permanent collection, 14 works" })}
        ${own.length ? "" : door({ title: "Your room", wall: Mine.room.wall }, [], { href: "#/hang", sub: "Empty, and waiting for your first work" })}</div>
        ${m.more ? `<div class="pad more"><button class="btn ghost" type="button" id="more">More rooms</button></div>` : ""}`,
        wake(el) {
          const more = $("#more", el); let end = doors(el);
          if (more) more.addEventListener("click", async () => {
            more.disabled = true; more.textContent = "Opening more rooms…"; const got = await Museum.moreRooms(); more.disabled = false; more.textContent = "More rooms";
            if (got.away) return toast("The museum can’t be reached. Try again in a minute");
            $(".doors", el).insertAdjacentHTML("beforeend", got.rooms.map((r) => door(r, r.works)).join("")); more.hidden = !got.more; end(); end = doors(el);
          });
          return () => end();
        },
      };
    },
    async room(slug) {
      const r = await Museum.room(slug), list = [...(await Museum.rooms()).list, Museum.masters], i = list.findIndex((x) => x.slug === r.slug), next = list[(i + 1) % list.length];
      const bays = [
        { text: true, html: `<h1>${esc(r.title)}</h1><p class="by">${esc(r.maker)}${r.city ? ", " + esc(r.city) : ""}</p>${r.words ? `<p class="words">${esc(r.words)}</p>` : ""}<p class="hint">${mouse ? "Walk on with the arrows, your keyboard or the mouse wheel." : "Swipe to walk along the wall."}</p>` },
        ...r.works.map((w, k) => ({ id: w.id, html: hung(w, { inRoom: !r.masters, large: true, eager: k < 2 }) })),
        { text: true, html: `<h2>${r.masters ? "There’s space for yours, too." : "That’s the whole room."}</h2><div class="row" style="margin-top:20px">${r.masters ? `<a class="btn" href="#/hang">Hang a work</a>` : `<button class="btn" type="button" data-share-room="${esc(r.slug)}" data-t="${esc(r.title)}" data-m="${esc(r.maker)}">Share this room</button><a class="link" href="#/hang">Hang a work of your own</a>`}</div>${next && next.slug !== r.slug ? `<p class="words">Next door: <a href="#/room/${encodeURIComponent(next.slug)}">${esc(next.title)}</a>, ${esc(next.maker)}.</p>` : ""}` },
      ];
      return {
        tab: "rooms", title: `${r.title}, ${r.maker}`, wall: r.wall,
        html: walkHTML({ wall: r.wall, label: `${r.title}, by ${r.maker}`, left: `<a href="#/rooms">All rooms</a>`, bays }),
        wake: (el) => walk(el.querySelector(".walk"), { start: r.works.some((w) => w.id === lastWork) ? lastWork : "" }).stop,
      };
    },
    async work(id) {
      const own = Mine.find(id), w = own ? await Mine.view(own) : await Museum.work(id), isSaved = id in saved;
      const facts = [w.made, w.year, w.size, w.place].filter(Boolean).join(". ");
      return {
        tab: own ? "mine" : "", title: `${w.title || "Untitled"}${w.maker ? ", " + w.maker : ""}`, wall: w.wall, work: w,
        html: `<article class="work"><div class="work-wall" style="--wall:${colour(w.wall)}">${hung(w, { link: false, zoom: true, plaque: false, large: true, eager: true })}</div>
        <div class="work-text"><h1>${esc(w.title || "Untitled")}</h1>${own ? `<a class="by" href="#/mine">${esc(w.maker || "You")}</a>` : `<a class="by" href="#/room/${encodeURIComponent(w.room)}">${esc(w.maker)}</a>`}
        <div class="row"><button class="btn" type="button" data-minute>Look for one minute</button>${own ? `<a class="btn ghost" href="#/mine">Back to my wall</a>` : `<button class="btn ghost" type="button" data-save="${esc(id)}" aria-pressed="${isSaved}">${isSaved ? "Saved" : "Save"}</button><button class="link" type="button" data-share-work>Share</button>`}</div>
        ${isSaved && !own ? `<label class="field note-box"><span>Your note <small>Only on this ${UI.here}</small></span><textarea data-note="${esc(id)}" placeholder="What did you notice?">${esc(saved[id])}</textarea></label>` : ""}
        ${facts ? `<p class="facts">${esc(facts)}</p>` : ""}${w.words ? `<p class="words">${esc(w.words)}</p>` : ""}
        <p class="fine">${w.source ? `${esc(w.credit)}. <a href="${esc(w.source)}" rel="noopener" target="_blank">Source</a>` : own ? "" : `This work belongs to ${esc(w.maker)}.${w.sent ? ` <button type="button" data-report="${esc(id)}">Report it</button>` : ""}`}</p></div></article>`,
      };
    },
    hang: (id) => Hang.page(id),
    mine: () => MyWall.page({ saved, savedAs }),
    async search() {
      const all = [...(await Museum.newest()), ...Museum.masters.works], hits = (ws) => (ws.length ? ws.map((w) => hung(w)).join("") : "");
      return {
        tab: "", title: "Search",
        html: `<header class="head"><h1>Search</h1><label class="field"><span class="sr">Search the museum</span><input class="search" id="q" type="search" placeholder="A title, a maker, a material" autocomplete="off" enterkeyhint="search"></label></header><div class="hits" id="hits">${hits(all.slice(0, 12))}</div>`,
        wake(el) {
          const q = $("#q", el), box = $("#hits", el); let t, n = 0;
          q.addEventListener("input", () => {
            clearTimeout(t); const s = q.value.trim().toLowerCase(), my = ++n;
            const here = s ? all.filter((w) => [w.title, w.maker, w.made, w.year, w.place, w.roomTitle].join(" ").toLowerCase().includes(s)) : all.slice(0, 12);
            const show = (ws) => { box.innerHTML = hits(ws) || `<p class="quiet">Nothing here called “${esc(q.value.trim())}” yet.</p>`; };
            show(here); if (s.length < 2) return;
            t = setTimeout(async () => { try { const ids = new Set(here.map((w) => w.id)), more = (await Museum.find(s)).filter((w) => !ids.has(w.id)); if (my === n && more.length) show([...here, ...more]); } catch (e) {} }, 350);
          });
          if (mouse) q.focus({ preventScroll: true });
        },
      };
    },
    key: (k) => MyWall.keyPage(k),
  };
  // New work hangs right beside the old masters: three of them join it at the entrance, different ones each day.
  const beside = (fresh) => {
    const old = Museum.masters.works.filter((w) => !["venus", "milo"].includes(w.id)), d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
    return fresh.flatMap((w, i) => (i % 2 || i > 4 ? [w] : [w, old[(d + i * 2) % old.length]]));
  };
  const pickFive = (ws) => ["pearl", "starry", "wave", "shakuntala", "monalisa"].map((id) => ws.find((w) => w.id === id));

  /* Moving between pages. The picture you tap grows into its own page and shrinks back to its place on the wall. */
  let lastWork = "", asleep = null, turn = 0, was = "";
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#/work/"]'); if (!a) return; const box = a.closest(".hung,.entrance-pic"), im = box && box.querySelector("img"); if (im) im.style.viewTransitionName = "art"; }, true);
  const lost = (err) => ({ tab: "", title: "Vitrine", html: `<header class="head"><h1>${err && err.status === 404 ? "That wall is bare." : "The door is stuck."}</h1><p>${esc(err && err.status === 404 ? "The work or room you’re looking for isn’t on view." : (err && err.message) || "Something went wrong.")}</p><div class="row" style="margin-top:22px"><a class="btn" href="#/">Back to the entrance</a></div></header>` });
  async function route() {
    const [, name = "", arg = ""] = location.hash.split("/"), my = ++turn, make = pages[name || "visit"] || pages.visit;
    let page; try { page = await make(decodeURIComponent(arg)); } catch (err) { console.error(err); page = lost(err); }
    if (my !== turn) return;
    const swap = () => {
      if (asleep) { asleep(); asleep = null; }
      document.querySelectorAll(".tabs a").forEach((a) => (a.dataset.tab === page.tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      main.innerHTML = page.html; document.title = page.title; scrollTo(0, 0); now = page;
      const end = page.wake && page.wake(main); asleep = typeof end === "function" ? end : null;
    };
    const art = !still && document.startViewTransition && (name === "work") !== (was === "work") && [name, was].includes("work");
    was = name; if (name === "work") lastWork = decodeURIComponent(arg);
    if (!art) return swap();
    document.documentElement.classList.add("vt");
    const t = document.startViewTransition(() => {
      swap();
      const im = name === "work" ? main.querySelector(".work-wall img") : [...main.querySelectorAll(".hung")].filter((f) => f.querySelector(`a[href="#/work/${CSS.escape(lastWork)}"], a[href="#/work/${encodeURIComponent(lastWork)}"]`)).map((f) => f.querySelector("img"))[0];
      if (im) im.style.viewTransitionName = "art";
    });
    t.finished.finally(() => { document.documentElement.classList.remove("vt"); main.querySelectorAll("img").forEach((i) => (i.style.viewTransitionName = "")); });
  }
  let now = {};

  /* The viewer: drag, wheel and pinch; and one guided minute */
  const viewer = $("#viewer"), stage = $("#stage"), pic = $("#viewer-img"), prompt = $("#prompt");
  let s = 1, x = 0, y = 0, timer = 0, fade = 0;
  const apply = () => (pic.style.transform = `translate(${x}px,${y}px) scale(${s})`);
  function look(w, minute) {
    const said = $("#toast"); if (said) said.classList.remove("on"); // nothing in the way of the picture
    pic.src = w.large; pic.alt = w.title; s = 1; x = y = 0; apply(); viewer.hidden = false; document.body.style.overflow = "hidden"; $("#viewer-close").focus();
    if (!still) viewer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-out" });
    prompt.textContent = ""; clearInterval(timer); clearTimeout(fade);
    $("#viewer-hint").textContent = minute ? "One minute. Just look." : mouse ? "Drag to look around, scroll to zoom." : "Pinch to zoom, drag to look around.";
    if (!minute) return;
    const say = ["Where does the light come from?", "Find the brightest spot. Now the darkest.", "What would it feel like to touch?", "Look at one small corner for ten seconds.", "What did the maker do last?", "That’s a minute. Stay as long as you like."];
    let i = 0; const next = () => { prompt.style.opacity = 0; clearTimeout(fade); fade = setTimeout(() => { prompt.textContent = say[i++]; prompt.style.opacity = 1; if (i >= say.length) clearInterval(timer); }, 600); };
    next(); timer = setInterval(next, 12000);
  }
  function shut() { if (viewer.hidden) return; clearInterval(timer); clearTimeout(fade); document.body.style.overflow = ""; if (still) { viewer.hidden = true; return; } viewer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: "ease-in" }).finished.then(() => (viewer.hidden = true)); }
  stage.addEventListener("wheel", (e) => { e.preventDefault(); const r = pic.getBoundingClientRect(), n = Math.min(6, Math.max(1, s * Math.exp(-e.deltaY * 0.0015))); zoomAt(e.clientX - r.left, e.clientY - r.top, n); }, { passive: false });
  const zoomAt = (px, py, n) => { x -= (px / s) * (n - s); y -= (py / s) * (n - s); s = n; if (s === 1) x = y = 0; apply(); };
  const pts = new Map(); let last = null, pinch = null;
  const mid = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  stage.addEventListener("pointerdown", (e) => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) pinch = { ...mid(), s }; });
  stage.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch) { const m = mid(), r = pic.getBoundingClientRect(); zoomAt(m.x - r.left, m.y - r.top, Math.min(6, Math.max(1, (pinch.s * m.d) / pinch.d))); return; }
    if (last && s > 1) { x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; apply(); }
  });
  const lift = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = null; };
  stage.addEventListener("pointerup", lift); stage.addEventListener("pointercancel", lift);
  stage.addEventListener("dblclick", (e) => { const r = pic.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, s > 1 ? 1 : 2.5); });
  $("#viewer-close").addEventListener("click", shut);
  addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-zoom]")) { e.preventDefault(); look(now.work); } });

  const REASONS = ["It isn’t the maker’s own work", "It shows me, or someone who didn’t agree to it", "It’s hateful, sexual or violent", "Something else"];
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-zoom],[data-minute],[data-save],[data-share-work],[data-share-room],[data-report]"); if (!t) return;
    const d = t.dataset;
    if ("minute" in d) look(now.work, true);
    else if ("zoom" in d) look(now.work);
    else if ("shareWork" in d) share(now.work.title, `${now.work.title}, by ${now.work.maker}`, location.origin + "/app/#/work/" + encodeURIComponent(now.work.id));
    else if (d.shareRoom) share(d.t, `${d.t}, a room by ${d.m} in Vitrine`, roomLink(d.shareRoom));
    else if (d.save) { const id = d.save; if (id in saved) { delete saved[id]; delete savedAs[id]; } else { saved[id] = ""; const w = now.work; savedAs[id] = { title: w.title, maker: w.maker }; toast("Saved. You’ll find it under My wall"); } Store.set("vitrine-saved", saved); Store.set("vitrine-saved-as", savedAs); route(); }
    else if (d.report) sheet.open(`<h2>Report this work</h2><p class="lede">The curator reads every report and takes down anything that breaks the house rules.</p>${REASONS.map((r, i) => `<label class="tick"><input type="radio" name="why" value="${esc(r)}"${i ? "" : " checked"}><span>${esc(r)}</span></label>`).join("")}<label class="field"><span>Anything the curator should know <small>Optional</small></span><textarea name="more" maxlength="400"></textarea></label><div class="row"><button class="btn" type="submit" data-wait="Sending…">Send report</button><button class="link" type="button" data-shut>Cancel</button></div>`,
      async (f) => { await Api.report(d.report, [f.get("why"), f.get("more")].filter(Boolean).join(". ")); sheet.close(); toast("Thank you. The curator will look at it"); });
  });
  document.addEventListener("input", (e) => { const id = e.target.dataset && e.target.dataset.note; if (!id) return; saved[id] = e.target.value; clearTimeout(route.t); route.t = setTimeout(() => Store.set("vitrine-saved", saved), 400); });

  window.App = { share, roomLink, route, many, go: (h) => { if (location.hash === h) route(); else location.hash = h; } };
  // Back after a while away: ask the museum what has changed.
  let left = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { left = Date.now(); return; }
    if (Date.now() - left < 2e4) return;
    Museum.fresh(); Mine.refresh().then((c) => { if (c && (now.tab === "visit" || now.tab === "mine")) route(); });
  });
  addEventListener("hashchange", route);
  // A link to the page you're already on starts that page again, so "Hang" is ready for the next work.
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#/"]'); if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); route(); } });
  Promise.all([Store.get("vitrine-saved"), Store.get("vitrine-saved-as"), Mine.load()]).then(([a, b]) => { saved = a || {}; savedAs = b || {}; route(); Mine.refresh().then((c) => { if (c && (now.tab === "visit" || now.tab === "mine")) route(); }); });
})();
