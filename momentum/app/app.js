// Momentum: a budget tracker built around one question: what can I spend today?
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const CATS = ["Rent", "Bills", "Groceries", "Eating out", "Travel", "Health", "Shopping", "Fun"];
  const now = new Date();
  let S, view = { y: now.getFullYear(), m: now.getMonth() }, range = "month";

  const fmt = (n, d = 0) => S.cur + Math.abs(Math.round(n)).toLocaleString(S.cur === "₹" ? "en-IN" : "en-US", { maximumFractionDigits: d });
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const inMonth = (e, y, m) => e.date.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`);

  function seed() {
    const budgets = { Rent: 18000, Bills: 4500, Groceries: 9000, "Eating out": 4000, Travel: 3500, Health: 2000, Shopping: 5000, Fun: 3000 };
    const entries = [], y = now.getFullYear(), m = now.getMonth(), today = now.getDate();
    const add = (day, cat, amt, note, kind = "out") => { if (day <= today) entries.push({ id: uid(), date: ymd(new Date(y, m, day)), cat, amt, note, kind }); };
    add(1, "Salary", 72000, "December salary", "in"); add(1, "Rent", 18000, "Flat rent"); add(2, "Bills", 1299, "Broadband");
    add(3, "Groceries", 1840, "Weekly shop"); add(4, "Travel", 420, "Metro card top-up"); add(5, "Eating out", 680, "Lunch with Riya");
    add(6, "Bills", 2150, "Electricity"); add(7, "Fun", 499, "Film tickets"); add(9, "Groceries", 2260, "Weekly shop");
    add(10, "Health", 850, "Pharmacy"); add(11, "Shopping", 2399, "Running shoes"); add(12, "Eating out", 1420, "Dinner out");
    add(13, "Travel", 610, "Cab to airport"); add(14, "Groceries", 940, "Vegetables and fruit"); add(15, "Fun", 1200, "Concert");
    add(16, "Groceries", 1980, "Weekly shop"); add(17, "Eating out", 390, "Coffee and cake"); add(18, "Travel", 260, "Auto");
    // a few months back, for the year view
    for (let k = 1; k <= 5; k++) { const d = new Date(y, m - k, 12); entries.push({ id: uid(), date: ymd(d), cat: "Groceries", amt: 7000 + k * 430, note: "Groceries", kind: "out" }, { id: uid(), date: ymd(new Date(y, m - k, 1)), cat: "Rent", amt: 18000, note: "Flat rent", kind: "out" }, { id: uid(), date: ymd(new Date(y, m - k, 20)), cat: "Eating out", amt: 2600 + k * 310, note: "Eating out", kind: "out" }); }
    return { cur: "₹", budgets, entries, sample: true };
  }
  const save = () => Store.set("momentum", S);
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 1800); }

  function render() {
    const { y, m } = view, isNow = y === now.getFullYear() && m === now.getMonth();
    const days = new Date(y, m + 1, 0).getDate(), day = isNow ? now.getDate() : days;
    const month = S.entries.filter((e) => inMonth(e, y, m));
    const spent = month.filter((e) => e.kind === "out").reduce((a, e) => a + e.amt, 0);
    const earned = month.filter((e) => e.kind === "in").reduce((a, e) => a + e.amt, 0);
    const budget = Object.values(S.budgets).reduce((a, b) => a + b, 0);
    const FIXED = ["Rent", "Bills"], isFixed = (e) => FIXED.includes(e.cat);
    const fixedBudget = FIXED.reduce((a, c) => a + (S.budgets[c] || 0), 0), flexBudget = budget - fixedBudget;
    const fixedSpent = month.filter((e) => e.kind === "out" && isFixed(e)).reduce((a, e) => a + e.amt, 0), flexSpent = spent - fixedSpent;
    const left = budget - spent, paceShare = day / days, spentShare = budget ? spent / budget : 0;
    const expected = fixedSpent + flexBudget * paceShare;
    $("#month-btn").textContent = new Date(y, m, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    $("#left").textContent = (left < 0 ? "−" : "") + fmt(left);
    $("#bar").classList.toggle("over", left < 0);
    $("#bar .spent").style.width = Math.min(100, spentShare * 100) + "%";
    $("#bar .mark-pace").style.left = `calc(${Math.min(100, budget ? (expected / budget) * 100 : 0)}% - 1px)`;
    $("#bar").setAttribute("aria-label", `Spent ${Math.round(spentShare * 100)} percent of budget, ${Math.round(paceShare * 100)} percent of the month gone`);
    $("#spent-l").textContent = `${fmt(spent)} of ${fmt(budget)} spent`;
    $("#pace-l").textContent = isNow ? `Day ${day} of ${days}` : "Month closed";
    const daysLeft = days - day + (isNow ? 1 : 0);
    const daily = daysLeft > 0 ? Math.max(0, left - Math.max(0, fixedBudget - fixedSpent)) / daysLeft : 0;
    $("#daily").textContent = fmt(daily);
    const diff = expected - spent;
    $("#verdict").innerHTML = !isNow ? (left >= 0 ? `Finished with <mark>${fmt(left)}</mark> to spare.` : `Went over by <mark>${fmt(-left)}</mark>.`)
      : diff >= 0 ? `You're <mark>${fmt(diff)}</mark> ahead of pace. Keep it up.` : `You're <mark>${fmt(-diff)}</mark> behind pace. Today's number already allows for it.`;
    $("#earned").textContent = fmt(earned);
    $("#bills").textContent = fmt(month.filter((e) => e.cat === "Bills" || e.cat === "Rent").reduce((a, e) => a + e.amt, 0));

    $("#cats").innerHTML = CATS.filter((c) => S.budgets[c]).map((c) => {
      const s = month.filter((e) => e.cat === c && e.kind === "out").reduce((a, e) => a + e.amt, 0), b = S.budgets[c];
      return `<li class="${s > b ? "over" : ""}"><b>${c}</b><span class="num">${fmt(s)} / ${fmt(b)}</span><span class="track"><span style="width:${Math.min(100, (s / b) * 100)}%"></span></span></li>`;
    }).join("");

    const sorted = month.slice().sort((a, b) => b.date.localeCompare(a.date));
    let h = "", last = "";
    sorted.slice(0, 40).forEach((e) => {
      if (e.date !== last) { last = e.date; h += `<p class="day-h">${new Date(e.date + "T12:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>`; }
      h += `<button class="entry" data-id="${e.id}"><b>${esc(e.note || e.cat)}</b><span class="num ${e.kind === "in" ? "in" : ""}">${e.kind === "in" ? "+" : "−"}${fmt(e.amt)}</span><small>${esc(e.kind === "in" ? "Income" : e.cat)}</small></button>`;
    });
    $("#entries").innerHTML = h || `<p class="sample">Nothing this month yet. Tap Add entry.</p>`;
    $("#sample").hidden = !S.sample;
    renderChart();
  }

  function renderChart() {
    document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-selected", b.dataset.range === range));
    const out = S.entries.filter((e) => e.kind === "out");
    let bars = [];
    if (range === "week") {
      for (let i = 6; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); const k = ymd(d); bars.push([d.toLocaleDateString("en-IN", { weekday: "narrow" }), out.filter((e) => e.date === k).reduce((a, e) => a + e.amt, 0)]); }
    } else if (range === "month") {
      const { y, m } = view, days = new Date(y, m + 1, 0).getDate();
      for (let w = 0; w < Math.ceil(days / 7); w++) { const a = w * 7 + 1, z = Math.min(days, a + 6); bars.push([`${a}–${z}`, out.filter((e) => inMonth(e, y, m) && +e.date.slice(8) >= a && +e.date.slice(8) <= z).reduce((s, e) => s + e.amt, 0)]); }
    } else {
      for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); bars.push([d.toLocaleDateString("en-IN", { month: "narrow" }), out.filter((e) => inMonth(e, d.getFullYear(), d.getMonth())).reduce((s, e) => s + e.amt, 0)]); }
    }
    const W = 320, H = 130, max = Math.max(1, ...bars.map((b) => b[1])), bw = W / bars.length;
    let svg = `<svg viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Spending by ${range === "year" ? "month" : range === "month" ? "week" : "day"}">`;
    bars.forEach(([lab, v], i) => {
      const h = Math.max(2, (v / max) * H), x = i * bw + bw * 0.18, w = bw * 0.64;
      svg += `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" rx="3" fill="${i === bars.length - 1 && range !== "month" ? "var(--accent)" : "color-mix(in oklab, var(--accent) 35%, var(--card))"}"><title>${lab}: ${fmt(v)}</title></rect>`;
      svg += `<text x="${x + w / 2}" y="${H + 16}" text-anchor="middle">${lab}</text>`;
    });
    $("#chart").innerHTML = svg + `</svg>`;
  }

  function entrySheet(e) {
    const it = e ? { ...e } : { id: uid(), date: ymd(now), cat: "Groceries", amt: 0, note: "", kind: "out" };
    let typed = e ? String(e.amt) : "";
    const draw = () => {
      $("#sheet-body").innerHTML = `
        <h2>${e ? "Edit entry" : "New entry"}</h2>
        <div class="kind"><button type="button" data-kind="out" aria-pressed="${it.kind === "out"}">Spent</button><button type="button" data-kind="in" aria-pressed="${it.kind === "in"}">Earned</button></div>
        <p class="amount num"><span class="cur">${S.cur}</span><span id="amt">${typed ? Number(typed).toLocaleString("en-IN") + (typed.endsWith(".") ? "." : "") : "0"}</span></p>
        <div class="keys">${["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"].map((k) => `<button type="button" data-key="${k}" aria-label="${k === "⌫" ? "Delete" : k}">${k}</button>`).join("")}</div>
        ${it.kind === "out" ? `<div class="catpick">${CATS.map((c) => `<button type="button" data-cat="${c}" aria-pressed="${c === it.cat}">${c}</button>`).join("")}</div>` : ""}
        <div class="row2"><input type="text" id="e-note" maxlength="60" placeholder="Note" value="${esc(it.note)}" aria-label="Note"><input type="date" id="e-date" value="${it.date}" aria-label="Date"></div>
        <div class="actions"><button class="btn" id="e-save" type="button">Save</button><button class="btn ghost" id="e-cancel" type="button">Cancel</button>${e ? `<button class="btn danger" id="e-del" type="button">Delete</button>` : ""}</div>`;
    };
    draw();
    const keep = () => { it.note = $("#e-note").value; it.date = $("#e-date").value || it.date; };
    $("#sheet-body").onclick = (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.key) {
        const k = b.dataset.key;
        if (k === "⌫") typed = typed.slice(0, -1);
        else if (k === "." && typed.includes(".")) return;
        else if (typed.replace(".", "").length < 9) typed = typed === "0" && k !== "." ? k : typed + k;
        $("#amt").textContent = typed ? Number(typed.split(".")[0] || 0).toLocaleString("en-IN") + (typed.includes(".") ? "." + typed.split(".")[1] : "") : "0";
        return;
      }
      keep();
      if (b.dataset.kind) { it.kind = b.dataset.kind; if (it.kind === "in") it.cat = "Salary"; else if (it.cat === "Salary") it.cat = "Groceries"; draw(); }
      else if (b.dataset.cat) { it.cat = b.dataset.cat; draw(); }
      else if (b.id === "e-cancel") $("#sheet").close();
      else if (b.id === "e-del") { S.entries = S.entries.filter((x) => x.id !== it.id); save(); $("#sheet").close(); render(); toast("Deleted"); }
      else if (b.id === "e-save") {
        it.amt = parseFloat(typed) || 0;
        if (!it.amt) { toast("Type an amount first"); return; }
        if (e) Object.assign(e, it); else S.entries.push(it);
        save(); $("#sheet").close(); render(); toast(it.kind === "in" ? "Income added" : "Spending added");
      }
    };
    $("#sheet").showModal();
  }

  function budgetSheet() {
    $("#sheet-body").innerHTML = `<h2>Monthly budgets</h2>
      <label class="field"><span>Currency</span><select id="b-cur">${["₹", "$", "€", "£"].map((c) => `<option ${c === S.cur ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      ${CATS.map((c) => `<label class="budget-row"><span>${c}</span><input type="number" inputmode="numeric" min="0" step="100" data-b="${c}" value="${S.budgets[c] || 0}"></label>`).join("")}
      <div class="actions"><button class="btn" id="b-save" type="button">Save budgets</button><button class="btn ghost" id="b-cancel" type="button">Cancel</button></div>`;
    $("#sheet-body").onclick = (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.id === "b-save") {
        document.querySelectorAll("[data-b]").forEach((i) => (S.budgets[i.dataset.b] = Math.max(0, +i.value || 0)));
        S.cur = $("#b-cur").value; save(); render(); toast("Budgets saved");
      }
      $("#sheet").close();
    };
    $("#sheet").showModal();
  }

  function exportCsv() {
    const rows = [["date", "type", "category", "amount", "note"], ...S.entries.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.kind === "in" ? "income" : "spending", e.cat, e.amt, `"${(e.note || "").replace(/"/g, '""')}"`])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    a.download = "momentum.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function monthSheet() {
    let h = `<h2>Choose a month</h2><div class="catpick">`;
    for (let k = 0; k < 12; k++) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); h += `<button type="button" data-ym="${d.getFullYear()}-${d.getMonth()}" aria-pressed="${d.getFullYear() === view.y && d.getMonth() === view.m}">${d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}</button>`; }
    $("#sheet-body").innerHTML = h + `</div>`;
    $("#sheet-body").onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return; const [y, m] = b.dataset.ym.split("-").map(Number); view = { y, m }; render(); $("#sheet").close(); };
    $("#sheet").showModal();
  }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b || b.closest(".sheet")) return;
    if (b.id === "add") entrySheet();
    else if (b.dataset.id) entrySheet(S.entries.find((e) => e.id === b.dataset.id));
    else if (b.dataset.range) { range = b.dataset.range; renderChart(); }
    else if (b.id === "edit-budgets") budgetSheet();
    else if (b.id === "export") exportCsv();
    else if (b.id === "month-btn") monthSheet();
    else if (b.id === "clear-sample") { S = { cur: S.cur, budgets: S.budgets, entries: [], sample: false }; save(); render(); toast("Fresh start. Budgets kept."); }
  });
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") $("#sheet").close(); });
  Store.get("momentum").then((v) => { S = v || seed(); render(); });
})();
