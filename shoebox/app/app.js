// Shoebox: reads screenshots on the device, files them into albums, makes them searchable.
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const ALBUMS = ["Chats", "Money", "Travel", "Plans", "Places", "Notes", "Saved posts", "Other"];
  const RULES = [
    ["Money", /(₹|rs\.?\s?\d|upi|paid|payment|transaction|invoice|total|order #|refund|amount)/i],
    ["Places", /(\d+\s?min\b.*\bkm\b|directions|route|traffic|\broad\b|\bmarg\b|nearby)/is],
    ["Travel", /(boarding|flight|gate\s?\d|seat\s?\d|pnr|check-?in|departure|arrival|hotel booking|platform)/i],
    ["Chats", /(online|typing|last seen|\bsend me\b|\bsee you\b|\bok+\b|\bhaha|\bthanks\b|delivered|read\s\d)/i],
    ["Plans", /(\b(mon|tues|wednes|thurs|fri|satur|sun)day\b.*\b\d{1,2}(:\d{2})?\s?(am|pm)\b|appointment|meeting|reminder|\bcall with\b|\d{1,2}\s(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s\d{4}.*\d:\d\d)/is],
    ["Saved posts", /(likes|replies|followers|retweet|reposts|comments)/i],
    ["Notes", /(notes?\b|password|wifi|recipe|ingredients|\btbsp\b|\bcup\b|todo|list)/i],
  ];
  const sortInto = (t) => { for (const [a, re] of RULES) if (re.test(t)) return a; return "Other"; };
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
  let S = { shots: [] }, filter = "";

  function seed() {
    return { sample: true, shots: SEED.map(([k, text, ago]) => ({ id: uid(), src: "../samples/" + k + ".jpg", text, album: sortInto(text), at: Date.now() - ago * 864e5 })) };
  }
  const save = () => Store.set("shoebox", S);
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2000); }
  const ago = (t) => { const d = Math.round((Date.now() - t) / 864e5); return d === 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };

  // Things worth copying out of a screenshot
  function finds(t) {
    const out = new Set();
    (t.match(/(?:password|code|otp|pin)\s*[:\-]?\s*([A-Za-z0-9-]{4,})/gi) || []).forEach((m) => out.add(m.split(/[:\s-]+/).pop()));
    (t.match(/₹\s?[\d,]+(\.\d+)?/g) || []).forEach((m) => out.add(m));
    (t.match(/\b\d{1,2}:\d{2}\s?(?:AM|PM|am|pm)?/g) || []).slice(0, 2).forEach((m) => out.add(m.trim()));
    (t.match(/\b[A-Z]{2}\s?\d{3,4}\b/g) || []).forEach((m) => out.add(m));
    (t.match(/#\d{4,}/g) || []).forEach((m) => out.add(m));
    (t.match(/https?:\/\/\S+/g) || []).forEach((m) => out.add(m));
    return [...out].slice(0, 6);
  }

  const views = {
    home() {
      const by = (a) => S.shots.filter((s) => s.album === a).sort((x, y) => y.at - x.at);
      const used = ALBUMS.filter((a) => by(a).length);
      return `<div class="h"><h1>Albums</h1><small>${S.shots.length} screenshots</small></div>
        ${S.shots.length ? "" : `<p class="empty">Your shoebox is empty. Tap Add screenshots and pick a few from your photos. Shoebox reads the words in each one, right here on your phone.</p>`}
        <div class="albums">${used.map((a, i) => { const ss = by(a); return `<a class="album fade" style="animation-delay:${i * 40}ms" href="#/album/${encodeURIComponent(a)}"><span class="stack">${ss.slice(0, 3).reverse().map((s) => `<img src="${s.src}" alt="">`).join("")}</span><b>${a}</b><small>${ss.length} · ${ago(ss[0].at)}</small></a>`; }).join("")}</div>
        <div class="h"><h2>Recent</h2></div>
        <div class="shots">${S.shots.slice().sort((a, b) => b.at - a.at).slice(0, 9).map(thumb).join("")}</div>
        ${S.sample ? `<p style="margin-top:22px;font-size:14px;color:var(--muted)">These are sample screenshots. <button class="link" id="clear" type="button" style="border:0;background:none;color:var(--accent);text-decoration:underline;padding:0;font-weight:600">Empty the box</button></p>` : ""}`;
    },
    album(a) {
      const ss = S.shots.filter((s) => s.album === a).sort((x, y) => y.at - x.at);
      return `<a class="back" href="#/">All albums</a><div class="h"><h1>${esc(a)}</h1><small>${ss.length}</small></div>
        <div class="chips">${ALBUMS.filter((x) => S.shots.some((s) => s.album === x)).map((x) => `<a class="chip ${x === a ? "on" : ""}" href="#/album/${encodeURIComponent(x)}">${x}</a>`).join("")}</div>
        <div class="shots">${ss.map(thumb).join("")}</div>`;
    },
    shot(id) {
      const s = S.shots.find((x) => x.id === id); if (!s) return views.home();
      const f = finds(s.text);
      return `<a class="back" href="#/album/${encodeURIComponent(s.album)}">${esc(s.album)}</a>
        <div class="detail fade"><img src="${s.src}" alt="Screenshot">
        <div class="meta"><span>${ago(s.at)} · in</span><select id="move" aria-label="Album">${ALBUMS.map((a) => `<option ${a === s.album ? "selected" : ""}>${a}</option>`).join("")}</select></div>
        ${f.length ? `<div><p style="font-size:13px;color:var(--muted);margin-bottom:8px">Tap to copy</p><div class="found">${f.map((x) => `<button type="button" data-copy="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>` : ""}
        <div><p style="font-size:13px;color:var(--muted);margin-bottom:8px">Text Shoebox read</p><div class="text">${esc(s.text || "No words found in this one.")}</div></div>
        <div class="row"><button class="btn" type="button" data-copy="${esc(s.text)}">Copy all text</button><button class="btn danger" id="del" type="button" data-del="${s.id}">Remove from Shoebox</button></div></div>`;
    },
  };
  const thumb = (s, i) => `<a class="shot fade" style="animation-delay:${(i % 9) * 30}ms" href="#/shot/${s.id}"><img src="${s.src}" alt="" loading="lazy"><small>${esc((s.text.split("\n").find((l) => l.length > 3) || s.album).slice(0, 40))}</small></a>`;

  function search(q) {
    const t = q.toLowerCase(), re = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig");
    const hits = S.shots.filter((s) => s.text.toLowerCase().includes(t) || s.album.toLowerCase().includes(t));
    return `<div class="h"><h1>${hits.length} found</h1><small>for “${esc(q)}”</small></div>` + (hits.length
      ? `<div class="shots">${hits.map((s) => { const line = s.text.split("\n").find((l) => l.toLowerCase().includes(t)) || s.text.split("\n")[0]; return `<a class="hit fade" href="#/shot/${s.id}"><img src="${s.src}" alt=""><div><b>${s.album} · ${ago(s.at)}</b><p>${esc(line).replace(re, (m) => `<mark>${m}</mark>`)}</p></div></a>`; }).join("")}</div>`
      : `<p class="empty">No screenshot mentions that. Try a name, an amount or a place.</p>`);
  }

  function route() {
    if (filter) { $("#main").innerHTML = search(filter); return; }
    const [, v = "", arg] = location.hash.split("/");
    $("#main").innerHTML = (views[v] || views.home)(arg && decodeURIComponent(arg));
  }

  async function addFiles(files) {
    const list = [...files].filter((f) => f.type.startsWith("image/")); if (!list.length) return;
    const p = $("#progress"); p.hidden = false;
    if (S.sample) { S = { shots: [] }; }
    let n = 0;
    for (const f of list) {
      n++; p.textContent = `Reading ${n} of ${list.length}…`;
      const img = await shrinkImage(f, 1100, 0.8);
      let text = "";
      try {
        OCR.onProgress = (m) => { if (m.status === "recognizing text") p.textContent = `Reading ${n} of ${list.length}… ${Math.round(m.progress * 100)}%`; else if (m.status) p.textContent = `Getting ready to read (first time only)…`; };
        text = await OCR.read(img.canvas);
      } catch (e) { console.warn(e); }
      S.shots.push({ id: uid(), src: img.data, text, album: sortInto(text), at: f.lastModified || Date.now() });
      await save(); route();
    }
    p.hidden = true; toast(`${list.length} screenshot${list.length > 1 ? "s" : ""} filed`);
  }

  $("#files").addEventListener("change", (e) => { addFiles(e.target.files); e.target.value = ""; });
  $("#q").addEventListener("input", (e) => { filter = e.target.value.trim(); route(); });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.copy !== undefined) { try { await navigator.clipboard.writeText(b.dataset.copy); toast("Copied"); } catch { toast("Couldn't copy here"); } }
    else if (b.dataset.del) { S.shots = S.shots.filter((s) => s.id !== b.dataset.del); save(); location.hash = "#/"; toast("Removed"); }
    else if (b.id === "clear") { S = { shots: [] }; save(); route(); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id !== "move") return;
    const id = location.hash.split("/")[2], s = S.shots.find((x) => x.id === id); s.album = e.target.value; save(); toast(`Moved to ${s.album}`);
  });
  addEventListener("hashchange", () => { scrollTo(0, 0); route(); });
  // Allow dropping files anywhere on desktop
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });
  Store.get("shoebox").then((v) => { S = v || seed(); route(); });
})();
