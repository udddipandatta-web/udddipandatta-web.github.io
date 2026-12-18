// Drape: closet, looks and a week planner. All data stays in this browser (IndexedDB).
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CATS = ["All", "Tops", "Bottoms", "Dresses", "Layers", "Shoes", "Bags"];
  const OCC = ["Casual", "Work", "Dinner", "Formal", "Workout"];
  const COLORS = ["#f1ece2", "#d9cdb6", "#c4a57a", "#9a6b43", "#5c3b28", "#2b2a2c", "#4b4c50", "#8d9196", "#2e3f5c", "#4f6b8f", "#4a5a2b", "#7c8a5a", "#8b2e2a", "#c26a4a", "#d8a7a0", "#e2c36b"];
  const NEUTRAL = new Set(["#f1ece2", "#d9cdb6", "#c4a57a", "#2b2a2c", "#4b4c50", "#8d9196", "#2e3f5c", "#5c3b28"]);
  const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const today = new Date(); today.setHours(12, 0, 0, 0);

  let S = null, cat = "All", occ = "All", month = new Date(today.getFullYear(), today.getMonth(), 1), sel = dkey(today);

  function seed() {
    const it = (name, type, color) => ({ id: uid(), name, type, color, cat: Garments.categoryOf(type) });
    const items = [
      it("Navy tee", "tee", "#2e3f5c"), it("Oat linen shirt", "shirt", "#f1ece2"), it("Camel knit", "knit", "#c4a57a"),
      it("Rust knit", "knit", "#c26a4a"), it("Charcoal trousers", "trousers", "#4b4c50"), it("Cream trousers", "trousers", "#d9cdb6"),
      it("Mid-blue jeans", "jeans", "#4f6b8f"), it("Black slip dress", "dress", "#2b2a2c"), it("Pleated skirt", "skirt", "#7c8a5a"),
      it("Trench coat", "coat", "#c4a57a"), it("Wool overcoat", "coat", "#2b2a2c"), it("White sneakers", "sneaker", "#f1ece2"),
      it("Brown boots", "boot", "#5c3b28"), it("Black loafers", "loafer", "#2b2a2c"), it("Tan bag", "bag", "#9a6b43"), it("Canvas tote", "tote", "#d9cdb6"),
    ];
    const by = (n) => items.find((i) => i.name === n).id;
    const looks = [
      { id: uid(), name: "Client meeting", occ: "Work", items: [by("Oat linen shirt"), by("Charcoal trousers"), by("Black loafers"), by("Tan bag")] },
      { id: uid(), name: "Weekend errands", occ: "Casual", items: [by("Navy tee"), by("Mid-blue jeans"), by("White sneakers"), by("Canvas tote")] },
      { id: uid(), name: "Dinner out", occ: "Dinner", items: [by("Black slip dress"), by("Wool overcoat"), by("Black loafers")] },
      { id: uid(), name: "Soft Friday", occ: "Work", items: [by("Camel knit"), by("Cream trousers"), by("Brown boots"), by("Tan bag")] },
    ];
    const plan = {};
    plan[dkey(addDays(today, 1))] = looks[0].id;
    plan[dkey(addDays(today, 3))] = looks[2].id;
    return { items, looks, plan, worn: {} };
  }

  async function load() { S = (await Store.get("drape")) || seed(); render(); }
  const save = () => Store.set("drape", S);
  const item = (id) => S.items.find((i) => i.id === id);
  const look = (id) => S.looks.find((l) => l.id === id);

  function pic(i) {
    if (!i) return "";
    return i.photo ? `<img src="${i.photo}" alt="">` : Garments.svg(i.type, i.color);
  }
  function collage(l) {
    const its = (l ? l.items : []).map(item).filter(Boolean).slice(0, 4);
    return `<div class="collage n${its.length}">${its.map((i) => `<div class="c" style="--c:${i.color}">${pic(i)}</div>`).join("")}</div>`;
  }
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 1800); }

  /* ---------- Closet ---------- */
  function renderCloset() {
    $("#cat-chips").innerHTML = CATS.map((c) => `<button class="chip" role="tab" aria-selected="${c === cat}" data-cat="${c}">${c}</button>`).join("");
    const list = S.items.filter((i) => cat === "All" || i.cat === cat);
    $("#closet-count").textContent = `${S.items.length} pieces · ${S.looks.length} looks`;
    $("#closet-grid").innerHTML = list.length
      ? list.map((i) => `<button class="tile fade-in" data-item="${i.id}" style="--c:${i.color}"><span class="pic">${pic(i)}</span><b>${esc(i.name)}</b><small>${i.cat}${lastWorn(i.id)}</small></button>`).join("")
      : `<p class="empty">Nothing in ${cat.toLowerCase()} yet. Add a piece with a photo, or pick a sketch.</p>`;
  }
  function lastWorn(id) {
    const days = Object.keys(S.plan).filter((k) => k <= dkey(today) && look(S.plan[k]) && look(S.plan[k]).items.includes(id)).sort();
    if (!days.length) return "";
    const n = Math.round((today - new Date(days.at(-1) + "T12:00:00")) / 864e5);
    return n === 0 ? " · today" : ` · worn ${n}d ago`;
  }

  function itemSheet(existing) {
    const it = existing ? { ...existing } : { id: uid(), name: "", type: "tee", color: "#2e3f5c", cat: "Tops" };
    const types = Object.keys(Garments.types);
    const draw = () => {
      $("#sheet-body").innerHTML = `
        <h2>${existing ? "Edit piece" : "Add a piece"}</h2>
        <label class="field"><span>Name</span><input type="text" id="f-name" maxlength="40" value="${esc(it.name)}" placeholder="Olive overshirt"></label>
        <div class="field"><span>Photo (optional)</span>
          <div class="photo-in">${it.photo ? `<img src="${it.photo}" alt="">` : ""}
            <label class="btn ghost small">${it.photo ? "Change photo" : "Take or choose a photo"}<input type="file" accept="image/*" id="f-photo" hidden></label>
            ${it.photo ? `<button class="btn ghost small" id="f-nophoto" type="button">Use a sketch</button>` : ""}</div></div>
        <div class="field"><span>Kind</span><div class="pick">${types.map((t) => `<button type="button" data-type="${t}" aria-pressed="${t === it.type}" aria-label="${t}">${Garments.svg(t, it.color)}</button>`).join("")}</div></div>
        <div class="field"><span>Colour</span><div class="swatches">${COLORS.map((c) => `<button type="button" data-col="${c}" style="--c:${c}" aria-label="Colour ${c}" aria-pressed="${c === it.color}"></button>`).join("")}</div></div>
        <div class="actions"><button class="btn" id="f-save" type="button">Save</button>
        <button class="btn ghost" id="f-cancel" type="button">Cancel</button>
        ${existing ? `<button class="btn danger" id="f-del" type="button">Remove</button>` : ""}</div>`;
    };
    draw();
    const body = $("#sheet-body");
    body.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      it.name = $("#f-name").value;
      if (b.dataset.type) { it.type = b.dataset.type; it.cat = Garments.categoryOf(it.type); draw(); }
      else if (b.dataset.col) { it.color = b.dataset.col; draw(); }
      else if (b.id === "f-nophoto") { delete it.photo; draw(); }
      else if (b.id === "f-cancel") $("#sheet").close();
      else if (b.id === "f-del") { S.items = S.items.filter((x) => x.id !== it.id); S.looks.forEach((l) => (l.items = l.items.filter((x) => x !== it.id))); const gone = S.looks.filter((l) => !l.items.length).map((l) => l.id); S.looks = S.looks.filter((l) => l.items.length); for (const k in S.plan) if (gone.includes(S.plan[k])) delete S.plan[k]; save(); $("#sheet").close(); render(); toast("Removed"); }
      else if (b.id === "f-save") {
        it.name = it.name.trim() || `${it.type[0].toUpperCase() + it.type.slice(1)}`;
        if (existing) { Object.assign(existing, it); if (!it.photo) delete existing.photo; } else S.items.unshift(it);
        save(); $("#sheet").close(); render(); toast(existing ? "Saved" : "Added to your closet");
      }
    };
    const handler = body.onchange = async (e) => {
      if (e.target.id !== "f-photo" || !e.target.files[0]) return;
      it.name = $("#f-name").value;
      const r = await shrinkImage(e.target.files[0], 700);
      if (!$("#sheet").open || $("#sheet-body") !== body || body.onchange !== handler) return;
      it.photo = r.data; it.color = nearest(avgColor(r.canvas)); draw();
    };
    $("#sheet").showModal();
  }
  function avgColor(c) {
    const ctx = c.getContext("2d"), w = c.width, h = c.height;
    const d = ctx.getImageData(Math.floor(w * 0.3), Math.floor(h * 0.3), Math.max(1, Math.floor(w * 0.4)), Math.max(1, Math.floor(h * 0.4))).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    return [r / n, g / n, b / n];
  }
  function nearest([r, g, b]) {
    let best = COLORS[0], bd = 1e9;
    COLORS.forEach((c) => { const x = parseInt(c.slice(1), 16), dr = (x >> 16) - r, dg = ((x >> 8) & 255) - g, db = (x & 255) - b, dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; best = c; } });
    return best;
  }

  /* ---------- Looks ---------- */
  function renderLooks() {
    $("#occ-chips").innerHTML = ["All", ...OCC].map((c) => `<button class="chip" role="tab" aria-selected="${c === occ}" data-occ="${c}">${c}</button>`).join("");
    const list = S.looks.filter((l) => occ === "All" || l.occ === occ);
    $("#looks-grid").innerHTML = list.length
      ? list.map((l) => `<button class="look fade-in" data-look="${l.id}">${collage(l)}<b>${esc(l.name)}</b><small>${l.occ} · ${l.items.length} pieces</small></button>`).join("")
      : `<p class="empty">No ${occ === "All" ? "" : occ.toLowerCase() + " "}looks yet. Tap New look and let Drape suggest one.</p>`;
  }

  const SLOTS = [["Top or dress", ["Tops", "Dresses"]], ["Bottom", ["Bottoms"]], ["Layer", ["Layers"]], ["Shoes", ["Shoes"]], ["Bag", ["Bags"]]];
  function suggest(o) {
    const recent = new Set();
    for (let k = -3; k <= 0; k++) { const l = look(S.plan[dkey(addDays(today, k))]); if (l) l.items.forEach((x) => recent.add(x)); }
    const pick = (cats, avoidLoud) => {
      let pool = S.items.filter((i) => cats.includes(i.cat) && !recent.has(i.id));
      if (!pool.length) pool = S.items.filter((i) => cats.includes(i.cat));
      if (avoidLoud) pool = pool.filter((i) => NEUTRAL.has(i.color)).concat(pool.length ? [] : []);
      return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    };
    const top = pick(o === "Dinner" || o === "Formal" ? ["Dresses", "Tops"] : ["Tops"]);
    const loud = top && !NEUTRAL.has(top.color);
    const out = [top];
    if (top && top.cat !== "Dresses") out.push(pick(["Bottoms"], loud) || pick(["Bottoms"]));
    if (o !== "Workout" && Math.random() > 0.35) out.push(pick(["Layers"], loud) || null);
    out.push((o === "Workout" && S.items.find((i) => i.type === "sneaker")) || pick(["Shoes"], loud) || pick(["Shoes"]));
    if (o === "Work" || o === "Dinner") out.push(pick(["Bags"]));
    return out.filter(Boolean).map((i) => i.id);
  }

  function lookSheet(existing) {
    const l = existing ? { ...existing, items: [...existing.items] } : { id: uid(), name: "", occ: occ === "All" ? "Casual" : occ, items: [] };
    if (!existing && S.items.length) l.items = suggest(l.occ);
    const draw = () => {
      $("#sheet-body").innerHTML = `
        <h2>${existing ? "Edit look" : "New look"}</h2>
        ${collage(l)}
        <label class="field" style="margin-top:14px"><span>Name</span><input type="text" id="l-name" maxlength="40" value="${esc(l.name)}" placeholder="Thursday client lunch"></label>
        <label class="field"><span>Occasion</span><select id="l-occ">${OCC.map((o) => `<option ${o === l.occ ? "selected" : ""}>${o}</option>`).join("")}</select></label>
        <div class="actions" style="margin:0 0 16px"><button class="btn ghost small" id="l-suggest" type="button">Suggest a different one</button></div>
        ${SLOTS.map(([label, cats]) => { const its = S.items.filter((i) => cats.includes(i.cat)); return its.length ? `<div class="slot"><span>${label}</span><div class="row">${its.map((i) => `<button type="button" data-pick="${i.id}" data-cats="${cats.join(",")}" aria-pressed="${l.items.includes(i.id)}" aria-label="${esc(i.name)}" style="background:color-mix(in oklab,${i.color} 12%,var(--card))">${pic(i)}</button>`).join("")}</div></div>` : ""; }).join("")}
        <div class="actions"><button class="btn" id="l-save" type="button">Save look</button><button class="btn ghost" id="l-cancel" type="button">Cancel</button>
        ${existing ? `<button class="btn ghost" id="l-wear" type="button">Wear tomorrow</button><button class="btn danger" id="l-del" type="button">Delete</button>` : ""}</div>`;
    };
    draw();
    const body = $("#sheet-body");
    const keep = () => { l.name = $("#l-name").value; l.occ = $("#l-occ").value; };
    body.onchange = (e) => { if (e.target.id === "l-occ") { keep(); } };
    body.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return; keep();
      if (b.dataset.pick) {
        const id = b.dataset.pick, cats = b.dataset.cats.split(",");
        if (l.items.includes(id)) l.items = l.items.filter((x) => x !== id);
        else { l.items = l.items.filter((x) => !cats.includes(item(x).cat)); if (cats.includes("Tops") && item(id).cat === "Dresses") l.items = l.items.filter((x) => item(x).cat !== "Bottoms"); if (item(id).cat === "Bottoms") l.items = l.items.filter((x) => item(x).cat !== "Dresses"); l.items.push(id); }
        draw();
      } else if (b.id === "l-suggest") { l.items = suggest(l.occ); draw(); }
      else if (b.id === "l-cancel") $("#sheet").close();
      else if (b.id === "l-del") { S.looks = S.looks.filter((x) => x.id !== l.id); for (const k in S.plan) if (S.plan[k] === l.id) delete S.plan[k]; save(); $("#sheet").close(); render(); toast("Look deleted"); }
      else if (b.id === "l-wear") { S.plan[dkey(addDays(today, 1))] = l.id; save(); $("#sheet").close(); render(); toast("Set for tomorrow"); }
      else if (b.id === "l-save") {
        if (!l.items.length) { toast("Pick at least one piece"); return; }
        l.name = l.name.trim() || `${l.occ} look`;
        if (existing) Object.assign(existing, l); else S.looks.unshift(l);
        save(); $("#sheet").close(); render(); toast("Look saved");
      }
    };
    $("#sheet").showModal();
  }

  /* ---------- Week ---------- */
  function renderWeek() {
    const t = look(S.plan[dkey(addDays(today, 1))]);
    $("#tomorrow").innerHTML = t
      ? `${collage(t)}<div><p>Tomorrow, ${addDays(today, 1).toLocaleDateString("en-IN", { weekday: "long" })}</p><h2>${esc(t.name)}</h2><p>${t.items.map((x) => esc(item(x)?.name || "")).join(", ")}</p></div>`
      : `<div class="collage n1"><div class="c"></div></div><div><p>Tomorrow</p><h2>Nothing planned</h2><p>Pick a day below and give it a look.</p></div>`;
    $("#month-label").textContent = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const first = new Date(month); const start = addDays(first, -((first.getDay() + 6) % 7));
    let h = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span class="dow">${d}</span>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i); d.setHours(12); const k = dkey(d);
      if (i >= 35 && d.getMonth() !== month.getMonth()) break;
      h += `<button class="day${d.getMonth() !== month.getMonth() ? " out" : ""}${S.plan[k] ? " has" : ""}${k === dkey(today) ? " today" : ""}" data-day="${k}" aria-pressed="${k === sel}" aria-label="${d.toDateString()}">${d.getDate()}</button>`;
    }
    $("#cal-grid").innerHTML = h;
    const l = look(S.plan[sel]); const sd = new Date(sel + "T12:00:00");
    $("#day-detail").innerHTML = `<h3>${sd.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h3>` + (l
      ? `<div class="day-row">${collage(l)}<div><b>${esc(l.name)}</b><p class="items-line">${l.items.map((x) => esc(item(x)?.name || "")).join(", ")}</p><div class="btn-row"><button class="btn small" data-assign="${sel}">Change look</button><button class="btn small ghost" data-clear="${sel}">Clear day</button></div></div></div>`
      : `<p class="items-line">No look for this day.</p><button class="btn small" data-assign="${sel}">Choose a look</button>`);
  }
  function assignSheet(k) {
    $("#sheet-body").innerHTML = `<h2>Choose a look</h2><div class="look-pick">${S.looks.map((l) => `<button data-set="${l.id}">${collage(l)}<span>${esc(l.name)}</span></button>`).join("")}</div><div class="actions"><button class="btn ghost" id="a-cancel" type="button">Cancel</button></div>`;
    $("#sheet-body").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.set) { S.plan[k] = b.dataset.set; save(); render(); toast("Planned"); }
      $("#sheet").close();
    };
    $("#sheet").showModal();
  }
  function planWeek() {
    if (!S.looks.length) { toast("Make a look first"); return; }
    let filled = 0; let last = null;
    for (let i = 1; i <= 7; i++) {
      const k = dkey(addDays(today, i)); if (S.plan[k]) { last = S.plan[k]; continue; }
      const d = addDays(today, i).getDay(), weekend = d === 0 || d === 6;
      let pool = S.looks.filter((l) => l.id !== last && (weekend ? l.occ !== "Work" : true));
      if (!pool.length) pool = S.looks.filter((l) => !weekend || l.occ !== "Work");
      if (pool.length > 1) pool = pool.filter((l) => l.id !== last);
      if (!pool.length) continue;
      const workFirst = pool.filter((l) => !weekend && l.occ === "Work");
      const from = workFirst.length && Math.random() > 0.3 ? workFirst : pool;
      const pick = from[Math.floor(Math.random() * from.length)];
      S.plan[k] = pick.id; last = pick.id; filled++;
    }
    save(); render(); toast(filled ? `Planned ${filled} day${filled > 1 ? "s" : ""}` : "Your week is already planned");
  }

  /* ---------- Shell ---------- */
  let view = (location.hash || "#closet").slice(1);
  function render() {
    ["closet", "looks", "week"].forEach((v) => ($("#v-" + v).hidden = v !== view));
    document.querySelectorAll(".tabs button").forEach((b) => (b.dataset.view === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
    if (view === "closet") renderCloset(); else if (view === "looks") renderLooks(); else renderWeek();
  }
  $("#today").textContent = today.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.view) { view = b.dataset.view; history.replaceState(null, "", "#" + view); render(); scrollTo(0, 0); }
    else if (b.dataset.cat) { cat = b.dataset.cat; renderCloset(); }
    else if (b.dataset.occ) { occ = b.dataset.occ; renderLooks(); }
    else if (b.dataset.item) itemSheet(item(b.dataset.item));
    else if (b.dataset.look && !b.closest(".sheet")) lookSheet(look(b.dataset.look));
    else if (b.dataset.day) { sel = b.dataset.day; renderWeek(); }
    else if (b.dataset.assign) assignSheet(b.dataset.assign);
    else if (b.dataset.clear) { delete S.plan[b.dataset.clear]; save(); renderWeek(); }
    else if (b.id === "add-item") itemSheet();
    else if (b.id === "new-look") lookSheet();
    else if (b.id === "plan-week") planWeek();
    else if (b.id === "prev-m") { month.setMonth(month.getMonth() - 1); renderWeek(); }
    else if (b.id === "next-m") { month.setMonth(month.getMonth() + 1); renderWeek(); }
  });
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") $("#sheet").close(); });
  load();
})();
