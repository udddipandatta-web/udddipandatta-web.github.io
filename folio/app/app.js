// Folio: books of scanned pages, with text read on the device and PDF export.
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  let S = { books: [] }, current = null;
  const SAMPLE_TEXT = [
    "CHAPTER I.\nDown the Rabbit-Hole\nAlice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?”\nSo she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.\nThere was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, “Oh dear! Oh dear! I shall be late!”",
    "In another moment down went Alice after it, never once considering how in the world she was to get out again.\nThe rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well.\nEither the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything.",
  ];
  const seed = () => ({ sample: true, books: [{ id: uid(), title: "Alice’s Adventures in Wonderland", at: Date.now(), pages: SAMPLE_TEXT.map((t, i) => ({ id: uid(), img: `../samples/page-${i + 1}.jpg`, text: t })) }] });
  const save = () => Store.set("folio", S);
  const book = (id) => S.books.find((b) => b.id === id);
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2000); }
  const status = (t) => ($("#status").textContent = t || "");

  const views = {
    home() {
      return `<div class="h"><h1>Your books</h1><button class="btn small" id="new-book" type="button">New book</button></div>
        ${S.books.length ? `<ul class="books">${S.books.map((b) => `<li><a class="book" href="#/book/${b.id}"><span class="cover">${b.pages[0] ? `<img src="${b.pages[0].img}" alt="">` : ""}</span><span><b>${esc(b.title)}</b><small>${b.pages.length} page${b.pages.length === 1 ? "" : "s"}</small></span></a></li>`).join("")}</ul>`
          : `<p class="empty">No books yet. Start one, then photograph its pages.</p>`}
        <div class="how"><p>How it works</p><ol><li>Photograph a page, or a whole spread.</li><li>Folio finds the edges and flattens it.</li><li>It reads the words, on this phone. Copy them, search them, or save the book as a PDF.</li></ol></div>
        ${S.sample ? `<p class="note">The Alice pages are a sample. <button class="link" id="clear" type="button">Clear the shelf</button></p>` : ""}`;
    },
    book(id) {
      const b = book(id); if (!b) return views.home(); current = b;
      return `<a class="back" href="#/">All books</a>
        <div class="h"><h1 class="title" contenteditable="plaintext-only" spellcheck="false" data-title="${b.id}">${esc(b.title)}</h1></div>
        <div class="actions"><button class="btn" data-scan="cam" type="button">Scan a page</button><button class="btn ghost" data-scan="pick" type="button">From photos</button></div>
        <div class="pages">${b.pages.map((p, i) => `<a class="page" href="#/page/${b.id}/${p.id}"><img src="${p.img}" alt="Page ${i + 1}"><small>${i + 1}${p.text ? "" : " · reading"}</small></a>`).join("")}</div>
        ${b.pages.length ? `<div class="actions"><button class="btn ghost" id="pdf" type="button">Save as PDF</button><button class="btn ghost" id="txt" type="button">Save text</button><button class="btn ghost" id="copy-book" type="button">Copy all text</button></div>` : `<p class="empty">No pages yet. Tap Scan a page.</p>`}
        <button class="link danger" id="del-book" type="button">Delete this book</button>`;
    },
    page(bid, pid) {
      const b = book(bid), p = b && b.pages.find((x) => x.id === pid); if (!p) return views.home();
      const i = b.pages.indexOf(p);
      return `<a class="back" href="#/book/${b.id}">${esc(b.title)}</a><div class="h"><h1>Page ${i + 1}</h1><span class="pg-nav">${i > 0 ? `<a href="#/page/${b.id}/${b.pages[i - 1].id}">Previous</a>` : ""}${i < b.pages.length - 1 ? `<a href="#/page/${b.id}/${b.pages[i + 1].id}">Next</a>` : ""}</span></div>
        <img class="page-img" src="${p.img}" alt="Page ${i + 1}">
        <div class="text-h"><p>Text</p><button class="btn small" data-copy="${p.id}" type="button">Copy</button></div>
        <div class="text">${p.text ? esc(p.text) : "Reading this page…"}</div>
        <button class="link danger" data-delpage="${p.id}" type="button">Remove this page</button>`;
    },
  };
  function route() {
    const [, v = "", a, b] = location.hash.split("/");
    $("#main").innerHTML = (views[v] || views.home)(a, b);
  }

  /* ---------- Scanner ---------- */
  let queue = [], src = null, quad = null, split = 1, mode = "clean";
  const sc = $("#scanner"), canvas = $("#sc-canvas"), svg = $("#sc-svg");
  let scanBook = null;
  async function openScanner(files) {
    scanBook = current;
    queue = [...files].filter((f) => f.type.startsWith("image/")); if (!queue.length) return;
    sc.hidden = false; document.body.style.overflow = "hidden"; nextInQueue();
  }
  async function nextInQueue() {
    const f = queue.shift(); if (!f) { closeScanner(); return; }
    $("#sc-count").textContent = queue.length ? `${queue.length} more` : "";
    const r = await shrinkImage(f, 2000, 0.92); src = r.canvas;
    const stage = $("#sc-stage"), k = Math.min(stage.clientWidth / src.width, stage.clientHeight / src.height);
    canvas.width = src.width; canvas.height = src.height; canvas.getContext("2d").drawImage(src, 0, 0);
    canvas.style.width = src.width * k + "px"; canvas.style.height = src.height * k + "px";
    svg.setAttribute("viewBox", `0 0 ${src.width} ${src.height}`); svg.style.width = canvas.style.width; svg.style.height = canvas.style.height;
    quad = Scan.detect(src).map(([x, y]) => [x * src.width, y * src.height]);
    split = src.width > src.height * 1.15 ? 2 : 1; setSeg("split", split);
    drawQuad();
  }
  function drawQuad() {
    const r = Math.max(src.width, src.height) * 0.022;
    svg.innerHTML = `<polygon points="${quad.map((p) => p.join(",")).join(" ")}" class="q"/>` + (split === 2 ? `<line x1="${(quad[0][0] + quad[1][0]) / 2}" y1="${(quad[0][1] + quad[1][1]) / 2}" x2="${(quad[3][0] + quad[2][0]) / 2}" y2="${(quad[3][1] + quad[2][1]) / 2}" class="mid"/>` : "") + quad.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" data-i="${i}" class="hd" tabindex="0" aria-label="Corner ${i + 1}"/>`).join("");
  }
  let drag = -1;
  svg.addEventListener("pointerdown", (e) => { if (e.target.dataset.i) { drag = +e.target.dataset.i; svg.setPointerCapture(e.pointerId); } });
  svg.addEventListener("pointermove", (e) => {
    if (drag < 0) return; const r = svg.getBoundingClientRect();
    quad[drag] = [Math.max(0, Math.min(src.width, ((e.clientX - r.left) / r.width) * src.width)), Math.max(0, Math.min(src.height, ((e.clientY - r.top) / r.height) * src.height))]; drawQuad();
  });
  svg.addEventListener("pointerup", () => (drag = -1));
  svg.addEventListener("pointercancel", () => (drag = -1));
  function setSeg(kind, val) { document.querySelectorAll(`[data-${kind}]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[kind] == val))); $("#sc-save").textContent = split === 2 ? "Keep both pages" : "Keep page"; }
  function closeScanner() { sc.hidden = true; document.body.style.overflow = ""; route(); }
  async function keep() {
    // Every corner must make a real triangle with its neighbours, or the flattening has nothing to work with.
    const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    const minTri = Math.min(...quad.map((p, i) => tri(quad[(i + 3) % 4], p, quad[(i + 1) % 4])));
    if (minTri < src.width * src.height * 0.01) { status("Drag the corners out so they frame the page."); return; }
    $("#sc-save").disabled = true; status("Flattening…");
    await new Promise((r) => setTimeout(r, 30));
    const flat = Scan.warp(src, quad);
    const parts = split === 2 ? [Scan.half(flat, 0), Scan.half(flat, 1)] : [flat];
    const b = scanBook || current;
    if (!b) { closeScanner(); return; }
    const added = parts.map((c) => { Scan.look(c, mode); return { id: uid(), img: c.toDataURL("image/jpeg", 0.8), text: "", canvas: c }; });
    added.forEach(({ canvas: _, ...p }) => b.pages.push(p));
    if (S.sample) S.sample = false;
    await save(); $("#sc-save").disabled = false; status("");
    toast(added.length === 2 ? "Two pages kept" : "Page kept");
    readText(b, added);
    if (queue.length) nextInQueue(); else closeScanner();
  }
  let reading = Promise.resolve();
  function readText(b, added) { reading = reading.then(() => readTextNow(b, added)); return reading; }
  async function readTextNow(b, added) {
    for (const a of added) {
      OCR.onProgress = (m) => status(m.status === "recognizing text" ? `Reading page… ${Math.round(m.progress * 100)}%` : "Getting ready to read (first time only)…");
      try { const t = await OCR.read(a.canvas); const p = b.pages.find((x) => x.id === a.id); if (p) p.text = t || "(No words found on this page.)"; } catch (e) { console.warn(e); const p = b.pages.find((x) => x.id === a.id); if (p) p.text = "(Couldn't read this page. The photo is saved.)"; }
      await save(); if (!document.activeElement?.isContentEditable) route();
    }
    status("");
  }

  /* ---------- Actions ---------- */
  function download(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
  const fileName = (b, ext) => (b.title.replace(/[^\p{L}\p{N}\s-]/gu, "").trim() || "folio-scan").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 40) + "." + ext;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "new-book") { const nb = { id: uid(), title: "Untitled book", at: Date.now(), pages: [] }; S.books.unshift(nb); await save(); location.hash = `#/book/${nb.id}`; }
    else if (b.dataset.scan) { $("#" + b.dataset.scan).click(); }
    else if (b.dataset.split) { split = +b.dataset.split; setSeg("split", split); drawQuad(); }
    else if (b.dataset.look) { mode = b.dataset.look; setSeg("look", mode); }
    else if (b.id === "sc-save") keep();
    else if (b.id === "sc-cancel") { queue = []; closeScanner(); }
    else if (b.id === "pdf") { status("Making the PDF…"); download(await Scan.pdf(current.pages, current.title), fileName(current, "pdf")); status(""); }
    else if (b.id === "txt") download(new Blob([current.pages.map((p, i) => `Page ${i + 1}\n\n${p.text}`).join("\n\n")], { type: "text/plain" }), fileName(current, "txt"));
    else if (b.id === "copy-book") { try { await navigator.clipboard.writeText(current.pages.map((p) => p.text).join("\n\n")); Polish.say(b, "Copied"); } catch { toast("Couldn’t copy here"); } }
    else if (b.dataset.copy) { const p = current.pages.find((x) => x.id === b.dataset.copy); try { await navigator.clipboard.writeText(p.text); Polish.say(b, "Copied"); } catch { toast("Couldn’t copy here"); } }
    else if (b.dataset.delpage) { current.pages = current.pages.filter((x) => x.id !== b.dataset.delpage); await save(); location.hash = `#/book/${current.id}`; toast("Page removed"); }
    else if (b.id === "del-book") { S.books = S.books.filter((x) => x !== current); await save(); location.hash = "#/"; toast("Book deleted"); }
    else if (b.id === "clear") { S = { books: [] }; await save(); route(); }
  });
  ["cam", "pick"].forEach((id) => $("#" + id).addEventListener("change", (e) => { openScanner(e.target.files); e.target.value = ""; }));
  document.addEventListener("focusout", (e) => { if (e.target.dataset.title) { const b = book(e.target.dataset.title); b.title = e.target.textContent.trim() || "Untitled book"; save(); } });
  document.addEventListener("keydown", (e) => { if (e.target.dataset.title && e.key === "Enter") { e.preventDefault(); e.target.blur(); } });
  addEventListener("hashchange", () => { scrollTo(0, 0); route(); });
  Store.get("folio").then((v) => {
    S = v || seed(); route();
    const [, v2, a] = location.hash.split("/"); if (v2 === "page") current = book(a);
  });
  // keep `current` right when arriving straight on a page link
  addEventListener("hashchange", () => { const [, v, a] = location.hash.split("/"); if (v === "page" || v === "book") current = book(a); });
})();
