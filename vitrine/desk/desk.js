// The curator's desk: what's waiting, what's been reported, and what hangs now.
window.Desk = (function () {
  const { esc, hung, colour, still } = Wall, { toast, sheet } = UI;
  const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const n = (k, one, more) => `${k} ${k === 1 ? one : more}`;
  const facts = (w) => [w.made, w.year, w.size].filter(Boolean).join(". ");
  const frame = (w, size) => hung({ ...w, large: BLANK, small: BLANK }, { link: false, plaque: false }).replace("<img ", `<img data-pic="${esc(w.id)}" data-size="${size}" `);

  function full(w, buttons, extra) {
    const r = w.room;
    return `<article class="case" data-id="${esc(w.id)}"><div class="case-wall" style="--wall:${colour(r.wall)}">${frame(w, "l")}</div><div class="case-text">
      <h3>${esc(w.title)}</h3><p class="by">${esc(r.maker)}${r.city ? ", " + esc(r.city) : ""}</p>${facts(w) ? `<p class="facts">${esc(facts(w))}</p>` : ""}${w.words ? `<p class="words">${esc(w.words)}</p>` : ""}
      ${extra || ""}${r.hung ? `<p class="quiet">For “${esc(r.title)}”, where ${n(r.hung, "work hangs", "works hang")} already.</p>` : `<div class="opens"><b>This opens a new room: ${esc(r.title)}</b>${r.words ? `<p>${esc(r.words)}</p>` : ""}</div>`}
      <div class="row">${buttons}</div></div></article>`;
  }
  const NAMES = { title: "Room", maker: "Name", city: "City", words: "Words at the door" };
  const words = (r) => `<article class="case-words" data-room="${esc(r.id)}"><h3>${esc(r.now.title)}</h3>${Object.keys(NAMES).filter((k) => r.now[k] !== r.next[k]).map((k) => `<p class="facts">${NAMES[k]}</p><p class="was">${esc(r.now[k] || "Nothing")}</p><p class="words">${esc(r.next[k] || "Nothing")}</p>`).join("")}<div class="row"><button class="btn small" type="button" data-words="accept">Use the new words</button><button class="link" type="button" data-words="refuse">Keep the old ones</button></div></article>`;

  // Shows the desk inside el. Returns a function that puts it away.
  function open(el, key) {
    const token = "desk." + key, urls = new Map(); let d = null, io = null;
    const picture = async (im) => {
      const id = im.dataset.pic, size = im.dataset.size, k = id + size;
      try { if (!urls.has(k)) urls.set(k, URL.createObjectURL(await Api.picture(id, size, token))); im.src = urls.get(k); } catch (e) { im.alt = "This picture couldn’t be fetched"; }
    };
    async function load() {
      try { d = await Api.desk.load(token); } catch (e) {
        el.innerHTML = `<header class="head"><h1>${e.status === 401 ? "The desk is locked." : "The desk is stuck."}</h1><p>${e.status === 401 ? "It opens with the curator’s own link. Open that link once on this phone or computer and it stays open." : esc(e.message)}</p><div class="row" style="margin-top:22px"><button class="btn" type="button" data-again>Try again</button></div></header>`; return;
      }
      const busy = d.waiting.length + d.words.length + d.reports.length;
      el.innerHTML = `<header class="head"><h1>${busy ? "Your desk" : "Nothing is waiting."}</h1><p>${busy ? [d.waiting.length && n(d.counts.waiting, "work is waiting", "works are waiting"), d.reports.length && n(d.reports.length, "report", "reports"), d.words.length && n(d.words.length, "room has new words", "rooms have new words")].filter(Boolean).join(", ") + "." : "New works show up here before anyone else sees them."}</p></header>
        ${d.reports.length ? `<section class="desk-sec"><h2>Reported</h2>${group(d.reports).map(([w, whys]) => full(w, `<button class="btn" type="button" data-do="down">Take it down</button><button class="btn ghost" type="button" data-leave="${whys.map((x) => x.id).join()}">Leave it up</button>`, `<div class="opens"><b>${n(whys.length, "person wrote", "people wrote")}</b>${whys.map((x) => `<p>${esc(x.why)}</p>`).join("")}</div>`)).join("")}</section>` : ""}
        ${d.waiting.length ? `<section class="desk-sec"><h2>Waiting for you</h2>${d.waiting.map((w) => full(w, `<button class="btn" type="button" data-do="hang">Hang it</button><button class="btn ghost" type="button" data-do="decline">Not this time</button><button class="link" type="button" data-shutroom>Close this room</button>`)).join("")}</section>` : ""}
        ${d.words.length ? `<section class="desk-sec"><h2>New words</h2><div class="pad">${d.words.map(words).join("")}</div></section>` : ""}
        ${d.hung.length ? `<section class="desk-sec"><h2>On the walls</h2><div class="hits">${d.hung.map((w) => `<div class="up" data-id="${esc(w.id)}">${frame(w, "s")}<p><b>${esc(w.title)}</b>${esc(w.room.maker)}</p><button class="link" type="button" data-do="down">Take it down</button></div>`).join("")}</div></section>` : ""}
        <p class="desk-foot">${n(d.counts.hung, "work", "works")} on view in ${n(d.counts.rooms, "room", "rooms")}. Pictures use ${Math.ceil(d.counts.bytes / 1e6)} of ${Math.round(d.counts.holds / 1e6)} MB.</p>`;
      if (io) io.disconnect(); io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); picture(e.target); } }), { rootMargin: "400px" });
      el.querySelectorAll("[data-pic]").forEach((im) => io.observe(im));
    }
    const group = (list) => { const m = new Map(); list.forEach((x) => { const e = m.get(x.work.id) || [x.work, []]; e[1].push(x); m.set(x.work.id, e); }); return [...m.values()]; };
    const find = (id) => [...d.waiting, ...d.hung, ...d.reports.map((x) => x.work)].find((w) => w.id === id);
    const away = async (box) => { if (box && !still) await box.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-14px)" }], { duration: 260, easing: "ease-in", fill: "forwards" }).finished; const y = scrollY; await load(); scrollTo(0, d.waiting.length + d.words.length + d.reports.length ? y : 0); };

    async function click(e) {
      const b = e.target.closest("button"); if (!b || !el.contains(b)) return; const t = b.dataset, box = b.closest("[data-id],[data-room]"), w = box && box.dataset.id && find(box.dataset.id);
      const run = async (go, say) => { b.disabled = true; try { await go(); toast(say); await away(box); } catch (x) { toast(x.message); b.disabled = false; if (x.status === 409 || x.status === 404) load(); } };
      if ("again" in t) load();
      else if (t.do === "hang") run(() => Api.desk.work(w.id, { do: "hang", rev: w.rev }, token), "It’s up");
      else if (t.do) note(w, t.do, box);
      else if (t.leave) run(async () => { for (const id of t.leave.split(",")) await Api.desk.settle(id, token); }, "It stays up");
      else if (t.words) { const r = d.words.find((x) => x.id === box.dataset.room); run(() => Api.desk.room(r.id, { do: t.words, text: r.text }, token), t.words === "accept" ? "The new words are up" : "The old words stay"); }
      else if ("shutroom" in t) sheet.open(`<h2>Close this room?</h2><p class="lede">Everything in “${esc(w.room.title)}” comes down and its pictures are deleted from the museum. ${esc(w.room.maker)} keeps the copies on their own phone.</p><div class="row"><button class="btn" type="submit" data-wait="Closing…">Close the room</button><button class="link" type="button" data-shut>Keep it</button></div>`, async () => { await Api.desk.room(w.room.id, { do: "close" }, token); sheet.close(); toast("The room is closed"); await away(box); });
    }
    function note(w, what, box) {
      const SAY = what === "decline" ? ["The photo is dark or blurry. Try it again in daylight.", "Only your own work can hang here.", "This doesn’t fit the house rules."] : ["This isn’t your own work.", "Someone in the picture asked for it to come down.", "This doesn’t fit the house rules."];
      sheet.open(`<h2>${what === "decline" ? "Not this time" : "Take it down?"}</h2><p class="lede">${esc(w.room.maker)} will read your note under “${esc(w.title)}” on their own wall.</p><div class="says">${SAY.map((s) => `<button class="btn ghost small" type="button">${s}</button>`).join("")}</div><label class="field"><span>Your note <small>Optional</small></span><textarea name="note" maxlength="300"></textarea></label><div class="row"><button class="btn" type="submit" data-wait="One moment…">${what === "decline" ? "Send it back" : "Take it down"}</button><button class="link" type="button" data-shut>Cancel</button></div>`, async (f) => {
        try { await Api.desk.work(w.id, { do: what, note: f.get("note"), rev: w.rev }, token); } catch (x) { if (x.status === 409 || x.status === 404) load(); throw x; }
        sheet.close(); toast(what === "decline" ? "Sent back with your note" : "It’s down"); await away(box);
      });
      const form = document.querySelector("#sheet form"); form.querySelectorAll(".says button").forEach((b) => b.addEventListener("click", () => { form.note.value = b.textContent; form.note.focus(); }));
    }
    el.addEventListener("click", click); load();
    return () => { el.removeEventListener("click", click); if (io) io.disconnect(); urls.forEach((u) => URL.revokeObjectURL(u)); el.innerHTML = ""; };
  }
  return { open };
})();
