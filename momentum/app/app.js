// Momentum: a money planner built around one question, what can I spend today?
// Everything is worked out from a few facts: what's in the bank, when you're paid, bills, goals, debts and what you've spent.
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CATS = ["Rent", "Bills", "Groceries", "Eating out", "Travel", "Health", "Shopping", "Fun"], FLEX = CATS.slice(2);
  const HUE = { Rent: "#7c86b8", Bills: "#4c5a9e", Groceries: "#ff5d3d", "Eating out": "#d4267f", Travel: "#7a3ff2", Health: "#0f9b84", Shopping: "#f5a623", Fun: "#2f57ff" };
  const ART = { trip: "A trip", laptop: "Gadget", rainy: "Rainy day", home: "Home", car: "Car", gift: "Gift", phone: "Phone", card: "Card" };
  const BANKS = ["HDFC Bank", "State Bank of India", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank", "Other bank"];
  const DAY = 864e5, now = new Date();
  let S, tab = "overview", pick = null, repM = 0, q = "";

  /* ---------- Dates and money ---------- */
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const D = (s) => new Date(s + "T12:00"), T0 = ymd(now);
  const plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const diff = (a, b) => Math.round((D(b) - D(a)) / DAY);
  const nice = (s, o = { day: "numeric", month: "short" }) => D(s).toLocaleDateString("en-IN", o);
  const on = (y, m, day) => ymd(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));
  const fmt = (n) => S.cur + Math.abs(Math.round(n)).toLocaleString(S.cur === "₹" ? "en-IN" : "en-US");
  const sg = (n) => (Math.round(n) < 0 ? "−" : "") + fmt(n);
  const sum = (a, f = (x) => x.amt) => a.reduce((t, x) => t + f(x), 0);
  const dots = (k, n) => Dots.html(k, typeof n === "string" ? n : sg(n));
  const art = (n) => `../art3d/${ART[n] ? n : "rainy"}.webp`;
  const monthName = (n) => new Date(now.getFullYear(), now.getMonth() + n, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

  /* ---------- Sample numbers, so the first look isn't empty ---------- */
  function seed() {
    const s = { v: 2, cur: "₹", payday: 1, income: 72000, balSet: true, start: 0, sample: true, accounts: [],
      budgets: { Rent: 18000, Bills: 8000, Groceries: 9000, "Eating out": 4500, Travel: 3500, Health: 2000, Shopping: 5000, Fun: 3000 }, entries: [],
      bills: [["Rent", 18000, 1, "Rent"], ["Broadband", 1299, 2], ["Electricity", 2150, 6], ["Music app", 119, 25], ["Phone", 399, 27], ["Gym", 1500, 28], ["Insurance", 2400, 30]].map(([n, amt, day, cat]) => ({ id: uid(), name: n, amt, day, cat: cat || "Bills", paid: {} })),
      goals: [["Goa trip", 45000, 21500, 4000, "trip"], ["New laptop", 85000, 34000, 5000, "laptop"], ["Rainy day", 100000, 52000, 3000, "rainy"]].map(([name, target, saved, per, a]) => ({ id: uid(), name, target, saved, per, art: a })),
      debts: [["Credit card", 24000, 9200, 36, 3000, "card"], ["Phone EMI", 30000, 12500, 14, 2500, "phone"], ["Car loan", 180000, 96000, 9.5, 6500, "car"]].map(([name, total, left, rate, pay, a]) => ({ id: uid(), name, total, left, rate, pay, art: a })),
      owed: [{ id: uid(), dir: "lent", who: "Riya", amt: 2500, due: plus(T0, 1), note: "Concert tickets", settled: false }, { id: uid(), dir: "borrowed", who: "Arjun", amt: 1200, due: plus(T0, 6), note: "Cab share", settled: false }] };
    const y = now.getFullYear(), m = now.getMonth(), add = (d, cat, amt, note, kind = "out", x = {}) => { const e = { id: uid(), date: d, cat, amt, note, kind, ...x }; if (d <= T0) s.entries.push(e); return d <= T0 ? e : null; };
    const DAILY = [[3, "Groceries", 1840, "Weekly shop"], [4, "Travel", 420, "Metro card"], [5, "Eating out", 680, "Lunch with Riya"], [7, "Fun", 499, "Film tickets"], [8, "Travel", 260, "Auto"], [9, "Groceries", 1460, "Weekly shop"], [10, "Health", 850, "Pharmacy"], [11, "Shopping", 2399, "Running shoes"], [12, "Eating out", 1420, "Dinner out"], [13, "Travel", 610, "Cab to airport"], [14, "Groceries", 540, "Vegetables and fruit"], [15, "Fun", 1200, "Concert"], [16, "Groceries", 1180, "Weekly shop"], [17, "Eating out", 390, "Coffee and cake"], [19, "Travel", 240, "Auto"], [20, "Eating out", 860, "Sunday brunch"], [21, "Groceries", 720, "Milk and eggs"], [22, "Shopping", 640, "Gift wrap"], [24, "Groceries", 980, "Weekly shop"], [26, "Eating out", 540, "Takeaway"], [28, "Fun", 350, "Bowling"]];
    for (let k = 5; k >= 0; k--) {
      const f = [1, 1.16, .9, 1.08, .97, 1.12][k], dt = (d) => on(y, m - k, d);
      add(dt(1), "Salary", 72000, "Salary", "in");
      s.bills.forEach((b) => { const d = dt(b.day), e = add(d, b.cat, b.amt, b.name); if (e) b.paid[d] = e.id; });
      DAILY.forEach(([d, c, a, n], i) => add(dt(d), c, Math.round((a * f * (k ? 1 + ((i * 7 + k * 5) % 9 - 4) / 30 : 1)) / 10) * 10, n));
      add(dt(2), "Goals", 4000, "Goa trip", "move", { goal: s.goals[0].id });
      add(dt(5), "Debts", 3000, "Credit card", "move", { debt: s.debts[0].id }); add(dt(5), "Debts", 6500, "Car loan", "move", { debt: s.debts[2].id });
      if (k) { add(dt(20), "Goals", 8000, "Savings", "move"); add(dt(12), "Debts", 2500, "Phone EMI", "move", { debt: s.debts[1].id }); }
    }
    s.start = 33400 - net(s.entries);
    const a = { id: uid(), name: "HDFC Bank", last4: "4821", count: s.entries.length, from: s.entries.map((e) => e.date).sort()[0], to: T0, bal: { amt: 33400, date: T0, ts: 1 } };
    s.accounts = [a]; s.entries.forEach((e) => (e.acct = a.id));
    return s;
  }
  const net = (a) => sum(a, (e) => (e.kind === "in" ? e.amt : -e.amt));
  function upgrade(s) {
    if (!s) return seed();
    if (s.v === 2) return s;
    const n = seed();
    const o = { ...n, ...s, v: 2 };
    if (s.sample) { o.entries = [...n.entries, ...s.entries.filter((e) => e.acct || e.raw)]; o.owed = [...(s.owed || []), ...n.owed]; o.budgets = n.budgets; }
    else Object.assign(o, { bills: [], goals: [], debts: [], owed: s.owed || [], start: 0, balSet: false, income: sum(s.entries.filter((e) => e.kind === "in" && e.date.startsWith(T0.slice(0, 7)))) });
    return o;
  }
  const blank = () => ({ v: 2, cur: S.cur, payday: S.payday, income: 0, balSet: false, start: 0, sample: false, accounts: [], budgets: S.budgets, entries: [], bills: [], goals: [], debts: [], owed: [] });
  const save = () => { S.entries.forEach((e) => { if (!e.ts) e.ts = Date.now(); }); return Store.set("momentum", S); };
  const keepBalance = (fn) => { const b = S.balSet ? bal() : 0; fn(); if (S.balSet) S.start += b - bal(); };
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2400); }

  /* ---------- The sums ---------- */
  const bal = (upto) => S.start + net(upto ? S.entries.filter((e) => e.date <= upto) : S.entries);
  function per() {
    let y = now.getFullYear(), m = now.getMonth(), a = on(y, m, S.payday); if (a > T0) a = on(y, m - 1, S.payday);
    const ad = D(a), b = on(ad.getFullYear(), ad.getMonth() + 1, S.payday);
    return { a, b, days: diff(a, b), day: diff(a, T0) + 1, left: diff(T0, b), in: (e) => e.date >= a && e.date < b };
  }
  // when a bill falls inside the pay period that starts at a
  function due(b, p, next = 0) { const d = D(p.a); let x = on(d.getFullYear(), d.getMonth() + next, b.day); if (x < (next ? p.b : p.a)) x = on(d.getFullYear(), d.getMonth() + next + 1, b.day); return x; }
  function calc() {
    const p = per(), cur = S.entries.filter(p.in), out = cur.filter((e) => e.kind === "out"), by = {};
    out.forEach((e) => (by[e.cat] = (by[e.cat] || 0) + e.amt));
    const bills = S.bills.map((b) => ({ b, d: due(b, p), paid: !!b.paid[due(b, p)] })).sort((x, y) => x.d.localeCompare(y.d));
    const moved = (k, id) => sum(cur.filter((e) => e[k] === id));
    const goals = S.goals.map((g) => ({ g, done: moved("goal", g.id), todo: Math.max(0, Math.min(g.per - moved("goal", g.id), g.target - g.saved)) }));
    const debts = S.debts.map((d) => ({ d, done: moved("debt", d.id), todo: Math.max(0, Math.min(d.pay - moved("debt", d.id), d.left)) }));
    const flexB = FLEX.reduce((t, c) => t + (S.budgets[c] || 0), 0), flexS = FLEX.reduce((t, c) => t + (by[c] || 0), 0);
    const billsLeft = sum(bills.filter((x) => !x.paid), (x) => x.b.amt), goalsLeft = sum(goals, (x) => x.todo), debtsLeft = sum(debts, (x) => x.todo);
    const bank = bal(), safe = bank - billsLeft - goalsLeft - debtsLeft;
    return { p, cur, out, by, bills, goals, debts, flexB, flexS, billsLeft, goalsLeft, debtsLeft, bank, safe, perDay: Math.max(0, safe) / Math.max(1, p.left) };
  }
  /* ---------- Bank accounts ----------
     Each account remembers a known balance (from its newest statement, or typed in) and the day it was true.
     Its balance today is that, plus every payment since. The money in the bank is all accounts added up. */
  const known = () => S.accounts.filter((a) => a.bal);
  const since = (e, b) => e.date > b.date || (e.date === b.date && (e.ts || 0) > b.ts);
  const acctBal = (a) => a.bal.amt + net(S.entries.filter((e) => e.acct === a.id && since(e, a.bal)));
  function syncBank() {
    const k = known(); if (!k.length) return;
    // payments not tied to an account count once they're newer than every statement; money put aside for goals always does
    const last = k.map((a) => a.bal).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts)[0];
    const loose = S.entries.filter((e) => !e.acct && (since(e, last) || e.goal));
    S.start += sum(k, acctBal) + net(loose) - bal(); S.balSet = true;
  }
  const months = (left, pay) => (left <= 0 ? 0 : pay > 0 ? Math.ceil(left / pay) : Infinity);
  function payoff(left, rate, pay) { let n = 0, i = 0, path = [left]; while (left > 0 && n < 360) { const x = (left * rate) / 1200; if (pay <= x) return { n: Infinity, i: Infinity, path }; i += x; left = left + x - pay; n++; path.push(Math.max(0, left)); } return { n, i, path }; }

  /* ---------- Pieces ---------- */
  const ic = (d) => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { overview: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z", spending: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", budgets: "M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.500 9H15z", bills: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4", goals: "M5 21V4h11l-2 4 2 4H5", debts: "M3 6h18v12H3zM3 10h18M7 15h4", reports: "M5 20V11M12 20V4M19 20v-6",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19", moon: "M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", tick: "M5 12.500l4.500 4.500L19 7.500", bin: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" };
  const TABS = [["overview", "Overview"], ["spending", "Spending"], ["budgets", "Budgets"], ["bills", "Bills"], ["goals", "Goals"], ["debts", "Debts"], ["reports", "Reports"]];
  const card = (cls, span, title, tag, body) => `<section class="card ${cls}" style="--s:${span}"><header><h2>${title}</h2>${tag || ""}</header>${body}</section>`;
  const tag = (t, c = "") => `<span class="tag num ${c}">${t}</span>`;
  const btn = (act, t, arg = "", c = "") => `<button type="button" class="b ${c}" data-act="${act}" data-arg="${arg}">${t}</button>`;
  const none = (t) => `<p class="none">${t}</p>`;
  const head = (a, b, facts, extra = "") => `<div class="head"><p class="date">${now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p><h1>${a} <span>${b}</span></h1><p class="facts-l">${facts.filter(Boolean).map((f) => `<span>${f}</span>`).join("")}</p>${extra}</div>`;
  const tickBtn = (x) => `<button type="button" class="tick" data-act="pay" data-arg="${x.b.id}|${x.d}" aria-pressed="${x.paid}" aria-label="${esc(x.b.name)} ${x.paid ? "paid, tap to undo" : "mark as paid"}">${ic(I.tick)}</button>`;

  function bankLine(c, id) {
    const pts = [], daily = []; let v = bal(plus(c.p.a, -1)); const hiSpend = [];
    for (let i = 0; i < c.p.days; i++) { const d = plus(c.p.a, i); if (d <= T0) { v = bal(d); hiSpend.push(sum(c.out.filter((e) => e.date === d && e.cat !== "Rent"))); } else { v -= sum(c.bills.filter((x) => !x.paid && x.d === d), (x) => x.b.amt) + Math.max(0, (c.flexB - c.flexS) / Math.max(1, c.p.left)) * .6; if (i === c.p.day) v -= sum(c.bills.filter((x) => !x.paid && x.d <= T0), (x) => x.b.amt); hiSpend.push(0); } pts.push({ v, l: `${sg(v)} · ${nice(d)}` }); }
    if (S.income) pts.push({ v: v + S.income, l: `${sg(v + S.income)} · Payday` }), hiSpend.push(0);
    const m = Math.max(1, ...hiSpend); let low = c.p.day - 1; pts.forEach((p, i) => { if (i >= c.p.day - 1 && i < c.p.days && p.v < pts[low].v) low = i; });
    return { html: Ch.line(id, pts, { now: c.p.day - 1, bars: hiSpend.map((x) => (x / m) * .5), at: low, axis: [nice(c.p.a), "Payday"] }), low: pts[low] };
  }
  const pieCats = (c) => FLEX.map((n) => ({ n, v: c.by[n] || 0, c: HUE[n] })).sort((a, b) => b.v - a.v);
  const entryRow = (e) => `<button type="button" class="row" data-act="edit" data-arg="${e.id}"><i class="sw" style="--c:${HUE[e.cat] || (e.kind === "in" ? "#5fd08a" : "#8d93b8")}"></i><span><b>${esc(e.note || e.cat)}</b><small>${esc(e.kind === "in" ? "Income" : e.cat)} · ${e.date === T0 ? "Today" : nice(e.date)}</small></span><em class="num">${e.kind === "in" ? "+" : "−"}${fmt(e.amt)}</em></button>`;
  function bankNote() {
    const a = S.accounts.filter((x) => x.to).sort((x, y) => x.to.localeCompare(y.to))[0];
    if (!S.accounts.length) return `<p class="nudge"><button type="button" data-act="acct" data-arg="">Add a bank account</button> and its payments sort themselves.</p>`;
    return a && diff(a.to, T0) > 6 ? `<p class="nudge">${esc(a.name)} is up to date until ${nice(a.to)}. <button type="button" data-act="file" data-arg="${a.id}">Add a newer statement</button></p>` : "";
  }
  const acctRow = (a, c) => {
    const mine = c.out.filter((e) => e.acct === a.id), by = {}, t = sum(mine) || 1, old = a.to ? diff(a.to, T0) : 0; mine.forEach((e) => (by[e.cat] = (by[e.cat] || 0) + e.amt));
    return `<li><p><button type="button" class="nm" data-act="acct" data-arg="${a.id}"><b>${esc(a.name)}${a.last4 ? ` ${esc(a.last4)}` : ""}</b><small>${a.to ? `${nice(a.from)} to ${nice(a.to)}, ${S.entries.filter((e) => e.acct === a.id).length} payments` : "No statement yet"}</small></button>${a.bal ? `<em class="num">${sg(acctBal(a))}</em>` : ""}</p>
      ${mine.length ? `<span class="strip">${Object.entries(by).map(([k, v]) => `<i style="flex:${v / t};background:${HUE[k] || "#99a"}" title="${k}"></i>`).join("")}</span><small>${fmt(sum(mine))} spent from it since ${nice(c.p.a)}</small>` : ""}
      ${old > 6 ? `<small class="stale">${old} days behind. Add a newer statement to catch up.</small>` : ""}${btn("file", a.to ? "Update with a newer statement" : "Add its statement", a.id, old > 6 || !a.to ? "lime" : "")}</li>`;
  };
  const latest = () => S.entries.map((e, i) => [e, i]).sort((a, b) => b[0].date.localeCompare(a[0].date) || b[1] - a[1]).map((x) => x[0]);

  /* ---------- Screens ---------- */
  const P = {
    overview(c) {
      const tight = FLEX.map((n) => [n, (c.by[n] || 0) / (S.budgets[n] || 1)]).filter(([n]) => S.budgets[n]).sort((a, b) => b[1] - a[1])[0], bl = bankLine(c, "bank");
      const next = [...c.bills.filter((x) => !x.paid), ...S.bills.map((b) => ({ b, d: due(b, c.p, 1), paid: !!b.paid[due(b, c.p, 1)] })).filter((x) => !x.paid).sort((a, b) => a.d.localeCompare(b.d))].slice(0, 12);
      const dueOwed = S.owed.filter((o) => !o.settled && o.due <= plus(T0, 1));
      const used = c.flexB ? c.flexS / c.flexB : 0; let payShown = false;
      return head(S.balSet ? `You can spend <b class="num">${fmt(c.perDay)}</b> a day.` : "Let’s find your number.", !S.balSet ? "Add your bank balance." : c.safe < 0 ? "Pause spending until payday." : tight && tight[1] > .8 ? `Go easy on ${tight[0].toLowerCase()}.` : "You’re doing fine.",
        [next[0] && `${esc(next[0].b.name)} takes <b class="num">${fmt(next[0].b.amt)}</b> ${next[0].d <= T0 ? "today" : next[0].d === plus(T0, 1) ? "tomorrow" : "on " + nice(next[0].d)}`, `Payday in <b>${c.p.left} days</b>`],
        `<form class="quickadd" id="qa"><input id="qa-i" type="text" autocomplete="off" maxlength="80" placeholder="Type it: coffee 180" aria-label="Add spending, like coffee 180"><button type="submit">Add</button></form>${bankNote()}${dueOwed.length ? `<p class="nudge"><b>Reminder</b> ${dueOwed.map((o) => (o.dir === "lent" ? `${esc(o.who)} owes you ${fmt(o.amt)}` : `You owe ${esc(o.who)} ${fmt(o.amt)}`)).join(", ")}. <button type="button" data-act="go" data-arg="debts">See it</button></p>` : ""}`)
        + card("blue wave safe", 5, "Safe to spend", S.balSet ? tag(c.safe < 0 ? "Too low" : used > 1 ? "Careful" : "On track", c.safe < 0 || used > 1 ? "coral" : "lime") : "", `${Ch.water("w-safe", c.safe / Math.max(1, S.income || c.bank))}<div class="big">${dots("safe", c.safe)}<p>${S.balSet ? `until payday, ${nice(c.p.b)}` : btn("settings", "Set your balance", "", "lime")}</p></div>${Ch.ring("r-safe", used, "of budget used")}
          <dl class="four"><div><dt>Bank</dt><dd class="num">${sg(c.bank)}</dd></div><div><dt>Bills</dt><dd class="num">−${fmt(c.billsLeft)}</dd></div><div><dt>Goals</dt><dd class="num">−${fmt(c.goalsLeft)}</dd></div><div><dt>Debts</dt><dd class="num">−${fmt(c.debtsLeft)}</dd></div></dl>`)
        + card("mag tall", 7, "Money in the bank", tag("Drag along it"), `<div class="big sm">${dots("bank", c.bank)}<p>lowest point ${bl.low.l.split(" · ").reverse().join(", ")}</p></div>${bl.html}`)
        + card("lite", 5, "Budgets", tag(`${fmt(Math.max(0, c.flexB - c.flexS))} left`), `<div class="split">${Ch.donut("d1", pieCats(c), `<b class="num">${fmt(c.flexS)}</b><small>of ${fmt(c.flexB)}<br>${c.p.left} days left</small>`, { of: c.flexB })}<ul class="mini">${pieCats(c).map((x) => `<li data-n="${x.n}"><span>${x.n}</span><em class="num">${fmt(x.v)}<small> / ${fmt(S.budgets[x.n] || 0)}</small></em>${Ch.meter("m1" + x.n, x.v / (S.budgets[x.n] || 1), x.v > (S.budgets[x.n] || 0) ? "over" : "").replace('class="meter', `style="--c:${x.c}" class="meter`)}</li>`).join("")}</ul></div>`)
        + card("vio", 7, "Goals", tag(c.goalsLeft ? `${fmt(c.goalsLeft)} still to save` : "All saved this month", c.goalsLeft ? "" : "lime"), S.goals.length ? `<div class="tiles">${S.goals.slice(0, 3).map((g) => `<div class="tile"><img src="${art(g.art)}" alt="" width="120" height="120"><b>${esc(g.name)}</b><small class="num">${fmt(g.saved)} of ${fmt(g.target)}</small>${Ch.meter("g1" + g.id, g.saved / g.target, "lime")}${g.saved >= g.target ? `<span class="done">Done</span>` : btn("goaladd", `Add ${fmt(Math.min(500, g.target - g.saved))}`, `${g.id}|500`)}</div>`).join("")}</div>` : none("Saving for something?") + btn("goal", "Add a goal"))
        + card("lite span2", 5, "Coming up", tag(`${fmt(c.billsLeft)} before payday`), next.length ? `<ul class="up">${next.map((x) => { const pd = !payShown && x.d >= c.p.b; if (pd) payShown = true; return `${pd ? `<li class="pd"><span>Payday</span><b>${c.p.left} days</b><em class="num">+${fmt(S.income)}</em></li>` : ""}<li><time>${x.d < T0 ? "Late" : x.d === T0 ? "Today" : x.d === plus(T0, 1) ? "Tomorrow" : nice(x.d)}</time><b>${esc(x.b.name)}</b><em class="num">${fmt(x.b.amt)}</em>${tickBtn(x)}</li>`; }).join("")}</ul>` : none("No bills yet.") + btn("bill", "Add a bill"))
        + card("pine", 7, "Latest", btn("go", "View all", "spending", "ghost"), `<div class="rows">${latest().slice(0, 4).map(entryRow).join("") || none("Nothing yet. Type your first one above.")}</div>`);
    },
    spending(c) {
      const top = Object.entries(c.by).filter(([k]) => k !== "Rent" && k !== "Bills").sort((a, b) => b[1] - a[1])[0], days = [];
      for (let i = 0; i < c.p.days; i++) { const d = plus(c.p.a, i), v = sum(c.out.filter((e) => e.date === d && FLEX.includes(e.cat))); days.push({ v, l: (i + 1) % 5 === 1 ? D(d).getDate() : "", on: d === T0, tip: `${nice(d)}, ${fmt(v)}`, d }); }
      const big = days.slice().sort((a, b) => b.v - a.v)[0], today = sum(c.out.filter((e) => e.date === T0)), acc = S.accounts;
      return head(`<b class="num">${fmt(c.flexS)}</b> spent so far.`, top ? `Most of it on ${top[0].toLowerCase()}.` : "Nothing yet.", [`About <b class="num">${fmt(c.flexS / Math.max(1, c.p.day))}</b> a day`, `${c.out.length} payments since ${nice(c.p.a)}`], `<div class="acts">${btn("add", "Add an entry", "", "ink")}${btn("acct", "Add a bank account", "", "line")}${btn("file", "Add a statement or screenshot", "", "line")}</div>`)
        + card("mag", 8, "Day by day", tag(big && big.v ? `Biggest, ${nice(big.d)}` : ""), `<div class="big sm">${dots("avg", c.flexS / Math.max(1, c.p.day))}<p>on an average day, without rent and bills</p></div>${Ch.bars("day", days)}`)
        + card("blue wave", 4, "Today", tag(today > c.perDay && S.balSet ? "Over" : "Fine", today > c.perDay && S.balSet ? "coral" : "lime"), `${Ch.water("w-today", c.perDay ? 1 - today / (today + c.perDay) : .1)}<div class="big">${dots("today", today)}<p>spent today${S.balSet ? `. You can still spend about ${fmt(c.perDay)}.` : "."}</p></div>`)
        + card("lite", 7, "Payments", `<input class="find" id="find" type="search" placeholder="Search" aria-label="Search payments" value="${esc(q)}">`, `<div id="plist">${plist()}</div>`)
        + `<div class="stack" style="--s:5">` + card("peach", 5, "Where it goes", tag(pick || "Press a name"), `<div class="split">${Ch.donut("d2", pieCats(c), `<b class="num">${fmt(pick ? c.by[pick] || 0 : c.flexS)}</b><small>${pick || "all together"}</small>`)}<ul class="names">${pieCats(c).map((x) => `<li><button type="button" data-act="pick" data-arg="${x.n}" aria-pressed="${pick === x.n}" data-n="${x.n}"><i class="sw" style="--c:${x.c}"></i>${x.n}<em class="num">${fmt(x.v)}</em></button></li>`).join("")}</ul></div>`)
        + card("vio", 5, "Bank accounts", tag(known().length ? `${sg(sum(known(), acctBal))} in all` : acc.length ? `${acc.length} added` : "Read on this phone"), acc.length ? `<ul class="accs">${acc.map((a) => acctRow(a, c)).join("")}</ul>${btn("acct", "Add another account")}` : `<p class="say">Add your bank, then drop in its statement. Next week, drop in a newer one: Momentum matches the dates, skips what it already has and adds only the new days.</p>${btn("acct", "Add a bank account", "", "lime")}`) + `</div>`;
    },
    budgets(c) {
      const left = c.flexB - c.flexS, share = c.p.day / c.p.days, ahead = c.flexB * share - c.flexS, pts = []; let v = 0;
      for (let i = 0; i < c.p.days; i++) { const d = plus(c.p.a, i); if (d <= T0) v += sum(c.out.filter((e) => e.date === d && FLEX.includes(e.cat))); else v += c.flexS / Math.max(1, c.p.day); pts.push({ v, l: `${fmt(v)} · ${nice(d)}` }); }
      const rows = CATS.filter((n) => S.budgets[n] !== undefined), over = FLEX.filter((n) => (c.by[n] || 0) > (S.budgets[n] || 0));
      const mf = P.mv.f || FLEX.slice().sort((a, b) => ((S.budgets[b] || 0) - (c.by[b] || 0)) - ((S.budgets[a] || 0) - (c.by[a] || 0)))[0], mt = P.mv.t || (over[0] && over[0] !== mf ? over[0] : FLEX.find((n) => n !== mf && n === "Eating out") || FLEX.find((n) => n !== mf)), free = Math.max(0, (S.budgets[mf] || 0) - (c.by[mf] || 0));
      P.mv = { f: mf, t: mt, n: Math.min(free, P.mv.n === undefined ? Math.round(free / 300) * 100 : P.mv.n) };
      return head(`<b class="num">${sg(left)}</b> left to spend.`, over.length ? `${over[0]} went over.` : ahead >= 0 ? "Ahead of pace." : "Slow down a little.", [`<b>${Math.round((c.flexB ? c.flexS / c.flexB : 0) * 100)}%</b> of the money used`, `<b>${Math.round(share * 100)}%</b> of the month gone`])
        + card("blue wave", 4, "Each day from now", tag(`${c.p.left} days`), `${Ch.water("w-bud", left / Math.max(1, c.flexB))}<div class="big">${dots("bday", Math.max(0, left) / Math.max(1, c.p.left))}<p>a day keeps every budget whole</p></div>`)
        + card("mag", 8, "Pace", tag(ahead >= 0 ? `${fmt(ahead)} under` : `${fmt(-ahead)} over`, ahead >= 0 ? "lime" : "coral"), `<div class="big sm">${dots("pace", pts[pts.length - 1].v)}<p>is where you’ll finish if you carry on like this. The plan is ${fmt(c.flexB)}.</p></div>${Ch.line("pace", pts, { now: c.p.day - 1, axis: [nice(c.p.a), nice(plus(c.p.b, -1))] })}`)
        + card("peach", 8, "Envelopes", tag(`${fmt(Object.values(S.budgets).reduce((a, b) => a + b, 0))} in all`), `<ul class="env">${rows.map((n) => { const s = c.by[n] || 0, b = S.budgets[n] || 0; return `<li><span><b>${n}</b><small class="num">${s > b ? `${fmt(s - b)} over` : `${fmt(b - s)} left`}</small></span><div class="step">${btn("bud", "−", n + "|-500")}<em class="num">${fmt(b)}</em>${btn("bud", "+", n + "|500")}</div>${Ch.meter("e" + n, s / Math.max(1, b), s > b ? "over" : "").replace('class="meter', `style="--c:${HUE[n]}" class="meter`)}</li>`; }).join("")}</ul>`)
        + card("pine", 4, "Move money", tag(`${fmt(free)} free`, "lime"), `<div class="big" id="mv-n">${dots("mv", P.mv.n)}</div><div class="two"><label>From<select id="mv-f">${FLEX.map((n) => `<option ${n === mf ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>To<select id="mv-t">${FLEX.map((n) => `<option ${n === mt ? "selected" : ""}>${n}</option>`).join("")}</select></label></div><input type="range" class="sl" id="mv-r" min="0" max="${Math.max(100, Math.floor(free / 100) * 100)}" step="100" value="${P.mv.n}" aria-label="Amount to move"><button type="button" class="b white" data-act="move" id="mv-b">Move ${fmt(P.mv.n)}</button>`);
    },
    bills(c) {
      const paid = c.bills.filter((x) => x.paid), left = c.bills.filter((x) => !x.paid), nx = left[0], wk = [], pts = []; let v = c.bank;
      for (let i = 0; i < 7; i++) { const d = plus(T0, i); wk.push({ v: sum(left.filter((x) => x.d === d || (!i && x.d < d)), (x) => x.b.amt), l: D(d).toLocaleDateString("en-IN", { weekday: "short" }), on: nx && (nx.d === d || (!i && nx.d < d)), tip: nice(d) }); }
      for (let i = 0; i < Math.max(2, c.p.left); i++) { const d = plus(T0, i); v -= sum(left.filter((x) => x.d === d || (!i && x.d < d)), (x) => x.b.amt); pts.push({ v, l: `${sg(v)} · ${nice(d)}` }); }
      const all = sum(S.bills), ok = c.bank >= c.billsLeft;
      return head(c.billsLeft ? `<b class="num">${fmt(c.billsLeft)}</b> of bills left.` : "Every bill is paid.", !S.bills.length ? "Add the ones you know." : ok ? "You have enough." : "You’re short, move some money.", [nx && `Next is ${esc(nx.b.name)}, ${nx.d <= T0 ? "now" : nice(nx.d)}`, `<b class="num">${sg(c.bank - c.billsLeft)}</b> stays in the bank after them`], `<div class="acts">${btn("bill", "Add a bill", "", "ink")}</div>`)
        + card("blue", 4, "Paid", tag(ok ? "Covered" : "Short", ok ? "lime" : "coral"), `<div class="big">${dots("bp", `${paid.length}/${S.bills.length}`)}<p>before payday, ${nice(c.p.b)}</p></div><div class="tanks" aria-hidden="true">${c.bills.map((x) => `<i class="${x.paid ? "on" : ""}"></i>`).join("")}</div>`)
        + card("vio", 4, nx ? esc(nx.b.name) : "Next bill", nx ? tag(nx.d < T0 ? "Late" : nx.d === T0 ? "Today" : nice(nx.d), nx.d < T0 ? "coral" : "") : "", nx ? `<div class="big">${dots("nx", nx.b.amt)}</div>${btn("pay", "Mark paid", `${nx.b.id}|${nx.d}`, "white")}${Ch.bars("wk", wk)}` : none("Nothing due. Enjoy it."))
        + card("mag", 4, "Bank after bills", tag(ok ? "Enough" : "Short", ok ? "lime" : "coral"), `<div class="big sm">${dots("bab", c.bank - c.billsLeft)}<p>on ${nice(plus(c.p.b, -1))}, before spending</p></div>${Ch.line("bab", pts, { step: true, now: pts.length - 1, axis: ["Today", nice(plus(c.p.b, -1))] })}`)
        + card("lite", 8, "All bills", tag(`${left.length} to go`), c.bills.length ? `<ul class="blist">${c.bills.map((x) => `<li class="${x.paid ? "paid" : ""}">${tickBtn(x)}<button type="button" class="nm" data-act="bill" data-arg="${x.b.id}"><b>${esc(x.b.name)}</b><small>${x.paid ? "Paid" : x.d < T0 ? "Late, was" : "Due"} ${nice(x.d)}</small></button><em class="num">${fmt(x.b.amt)}</em></li>`).join("")}</ul>` : none("Rent, phone, electricity. Add each once and tick it off every month."))
        + card("peach", 4, "Every month", tag(S.income ? `${Math.round((all / S.income) * 100)}% of pay` : ""), `<div class="big dk">${dots("em", all)}<p>${S.income ? "Each peg is one hundredth of your pay. The filled ones go to bills." : "in bills, before you spend anything"}</p></div>${S.income ? `<div class="pegs" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i class="${i < Math.round((all / S.income) * 100) ? "on" : ""}"></i>`).join("")}</div>` : ""}`);
    },
    goals(c) {
      const G = S.goals, saved = sum(G, (g) => g.saved), target = sum(G, (g) => g.target), pp = sum(G.filter((g) => g.saved < g.target), (g) => g.per);
      const eta = G.map((g) => ({ g, n: months(g.target - g.saved, g.per) })).filter((x) => x.g.saved < x.g.target).sort((a, b) => a.n - b.n), first = eta[0], far = Math.min(48, Math.max(1, ...eta.map((x) => (isFinite(x.n) ? x.n : 1))));
      const pts = Array.from({ length: far + 1 }, (_, i) => { const v = sum(G, (g) => Math.min(g.target, g.saved + g.per * i)); return { v, l: `${fmt(v)} · ${i ? monthName(i) : "Today"}` }; });
      const x = P.gx || 1000;
      return head(target > saved ? `<b class="num">${fmt(target - saved)}</b> left to save.` : G.length ? "Every goal is full." : "What are you saving for?", first ? `${esc(first.g.name)} comes first.` : G.length ? "Well done." : "Give it a name.", [pp && `<b class="num">${fmt(pp)}</b> saved each payday`, first && isFinite(first.n) && `First one lands in ${monthName(first.n)}`], `<div class="acts">${btn("goal", "Add a goal", "", "ink")}</div>`)
        + (G.length ? card("mag", 8, "The way there", tag(first && isFinite(first.n) ? `Done by ${monthName(Math.max(...eta.filter((e) => isFinite(e.n)).map((e) => e.n)))}` : "", "lime"), `<div class="big sm">${dots("gway", first && isFinite(first.n) ? String(first.n) : "0")}<p>paydays until ${first ? esc(first.g.name) : "nothing"}. Drag to look ahead.</p></div>${Ch.line("way", pts, { at: 0, marks: eta.filter((e) => e.n <= far).map((e) => ({ i: e.n, img: art(e.g.art) })), axis: ["Today", monthName(far)] })}`)
        + card("blue wave", 4, "Saved so far", tag(`${Math.round((saved / target) * 100)}%`, "lime"), `${Ch.water("w-goal", saved / target)}<div class="big">${dots("gs", saved)}<p>of ${fmt(target)}</p></div>`)
        + (first ? card("pine", 4, "Save a bit more", `<span class="tag lime num" id="gx-t">+${fmt(x)}</span>`, `<div id="gx">${gx(first, x)}</div><input type="range" class="sl" id="gx-r" min="0" max="${Math.max(2000, Math.ceil(first.g.per * 2 / 500) * 500)}" step="500" value="${x}" aria-label="Extra each payday"><button type="button" class="b white" data-act="gx" data-arg="${first.g.id}">Save ${fmt(first.g.per + x)} a payday</button>`) : "")
        + card("vio", first ? 8 : 12, "All goals", tag(`${G.length}`), `<ul class="glist">${c.goals.map(({ g, todo }) => `<li><img src="${art(g.art)}" alt="" width="84" height="84"><button type="button" class="nm" data-act="goal" data-arg="${g.id}"><b>${esc(g.name)}</b><small class="num">${g.saved >= g.target ? "Ready to spend" : `Ready ${isFinite(months(g.target - g.saved, g.per)) ? monthName(months(g.target - g.saved, g.per)) : "when you set an amount"}`}</small></button><em class="num">${fmt(g.saved)}<small> / ${fmt(g.target)}</small></em>${g.saved < g.target ? btn("goaladd", `Add ${fmt(todo || Math.min(1000, g.target - g.saved))}`, `${g.id}|${todo || 1000}`) : `<span class="done">Done</span>`}${Ch.meter("g2" + g.id, g.saved / g.target, "lime")}</li>`).join("")}</ul>`) : card("vio", 12, "No goals yet", "", `<div class="empty3d">${["trip", "laptop", "home"].map((a) => `<img src="${art(a)}" alt="" width="180" height="180">`).join("")}</div><p class="say">A trip, a laptop, a rainy-day fund. Name it, set how much, and Momentum works out the date.</p>${btn("goal", "Add your first goal", "", "lime")}`));
    },
    debts(c) {
      const L = S.debts.filter((d) => d.left > 0), left = sum(S.debts, (d) => d.left), total = sum(S.debts, (d) => d.total), run = L.map((d) => ({ d, r: payoff(d.left, d.rate, d.pay) })), far = Math.min(120, Math.max(1, ...run.map((x) => (isFinite(x.r.n) ? x.r.n : 1)))), hot = L.slice().sort((a, b) => b.rate - a.rate)[0];
      const pts = Array.from({ length: far + 1 }, (_, i) => { const v = sum(run, (x) => (x.r.path[i] === undefined ? (isFinite(x.r.n) ? 0 : x.d.left) : x.r.path[i])); return { v, l: `${fmt(v)} · ${i ? monthName(i) : "Today"}` }; });
      const int = sum(run, (x) => (isFinite(x.r.i) ? x.r.i : 0)), x = P.dx || 1000, owed = S.owed.filter((o) => !o.settled).sort((a, b) => a.due.localeCompare(b.due)), inn = sum(owed.filter((o) => o.dir === "lent")), outt = sum(owed.filter((o) => o.dir !== "lent"));
      return head(left ? `<b class="num">${fmt(left)}</b> left to pay off.` : "You owe the bank nothing.", hot ? `${esc(hot.name)} goes first.` : "Keep it that way.", [L.length && `Free by <b>${monthName(far)}</b>`, int > 0 && `<b class="num">${fmt(int)}</b> of interest to come`], `<div class="acts">${btn("debt", "Add a debt", "", "ink")}${btn("owe", "Lent or borrowed", "", "line")}</div>`)
        + (L.length ? card("mag", 8, "Down to zero", tag(monthName(far), "lime"), `<div class="big sm">${dots("dz", String(far))}<p>paydays until the last one is gone</p></div>${Ch.line("dz", pts, { at: 0, marks: run.filter((r) => r.r.n <= far).map((r) => ({ i: r.r.n, img: art(r.d.art) })), axis: ["Today", monthName(far)] })}`)
        + card("blue wave", 4, "Paid off so far", tag(`${Math.round(((total - left) / total) * 100)}%`, "lime"), `${Ch.water("w-debt", left / total)}<div class="big">${dots("dp", total - left)}<p>of ${fmt(total)}. The water is what you still owe.</p></div>`)
        + card("pine", 4, "Pay a bit more", `<span class="tag lime num" id="dx-t">+${fmt(x)}</span>`, `<div id="dx">${dx(hot, x)}</div><input type="range" class="sl" id="dx-r" min="0" max="5000" step="500" value="${x}" aria-label="Extra each payday"><button type="button" class="b white" data-act="dx" data-arg="${hot.id}">Pay ${fmt(hot.pay + x)} a payday</button>`)
        + card("peach", 8, "All debts", tag(`${fmt(sum(L, (d) => d.pay))} a payday`), `<ul class="glist">${c.debts.map(({ d, todo }) => `<li><img src="${art(d.art)}" alt="" width="84" height="84"><button type="button" class="nm" data-act="debt" data-arg="${d.id}"><b>${esc(d.name)}</b><small>${d.left > 0 ? `${d.rate}% interest, ends ${isFinite(payoff(d.left, d.rate, d.pay).n) ? monthName(payoff(d.left, d.rate, d.pay).n) : "never at this rate"}` : "Paid off"}</small></button><em class="num">${fmt(d.left)}<small> left</small></em>${d.left > 0 ? (todo ? btn("debtpay", `Pay ${fmt(todo)}`, `${d.id}|${todo}`) : `<span class="done">Paid this month</span>`) : `<span class="done">Done</span>`}${Ch.meter("db" + d.id, 1 - d.left / d.total)}</li>`).join("")}</ul>`) : "")
        + card("vio", 12, "Between friends", tag(owed.length ? `${fmt(inn)} coming, ${fmt(outt)} to return` : "Lent or borrowed"), owed.length ? `<ul class="owe">${owed.map((o) => `<li class="${o.due < T0 ? "late" : ""}"><span><b>${o.dir === "lent" ? `${esc(o.who)} owes you` : `You owe ${esc(o.who)}`}</b><small>${o.due < T0 ? "Overdue since" : "Due"} ${nice(o.due)}${o.note ? ", " + esc(o.note) : ""}</small></span><em class="num">${fmt(o.amt)}</em><div>${btn("settle", "Settled", o.id)}${btn("ics", "Add to calendar", o.id)}</div></li>`).join("")}</ul>${"Notification" in window && Notification.permission === "default" ? btn("notif", "Turn on reminders", "", "lime") : ""}` : none("Lent someone money, or borrowed some? Add it with a date and Momentum reminds you."));
    },
    reports() {
      const R = []; for (let k = 5; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1), key = ymd(d).slice(0, 7), es = S.entries.filter((e) => e.date.startsWith(key)), i = sum(es.filter((e) => e.kind === "in")), o = es.filter((e) => e.kind === "out"); R.push({ k, d, i, o: sum(o), b: sum(o.filter((e) => e.cat === "Rent" || e.cat === "Bills")), kept: i - sum(o), by: o.reduce((a, e) => ((a[e.cat] = (a[e.cat] || 0) + e.amt), a), {}) }); }
      const full = R.filter((r) => r.k && r.i), best = full.slice().sort((a, b) => b.kept - a.kept)[0], kept = sum(full, (r) => r.kept), inn = sum(full, (r) => r.i), sel = R.find((r) => r.k === repM) || R[5], nm = (r, o = { month: "long" }) => r.d.toLocaleDateString("en-IN", o), mk = Math.max(1, ...R.map((r) => Math.abs(r.kept)));
      const cats = CATS.map((n) => ({ n, v: sel.by[n] || 0, c: HUE[n] })).filter((x) => x.v).sort((a, b) => b.v - a.v);
      return head(best ? `${nm(best)} was your best month.` : "Your months will show up here.", best ? `You kept ${fmt(best.kept)}.` : "Come back after payday.", [full.length && `<b class="num">${fmt(kept)}</b> kept since ${nm(full[0])}`], `<div class="acts">${btn("csv", "Export CSV", "", "ink")}</div>`)
        + card("mag", 8, "In and out", tag("Pale is money in, white is money out"), `<div class="big sm">${dots("rk", kept)}<p>kept over the last ${full.length || 0} full months</p></div>${Ch.bars("rep", R.map((r) => ({ v: r.i, v2: r.o, l: nm(r, { month: "short" }), on: r.k === sel.k, arg: r.k, tip: `In ${fmt(r.i)}, out ${fmt(r.o)}` })), { pair: true, act: "month" })}`)
        + card("blue wave", 4, "Share you keep", tag(inn && kept / inn > .2 ? "Strong" : "Growing", "lime"), `${Ch.water("w-rep", inn ? kept / inn : .1)}<div class="big">${dots("rs", `${inn ? Math.round((kept / inn) * 100) : 0}%`)}<p>of what you earn, before goals and debts</p></div>`)
        + card("lite", 7, "Month by month", tag("Press a month"), `<div class="tw"><table><thead><tr><th>Month</th><th>In</th><th>Bills</th><th>Spending</th><th>Kept</th></tr></thead><tbody>${R.slice().reverse().map((r) => `<tr data-act="month" data-arg="${r.k}" tabindex="0" class="${r.k === sel.k ? "on" : ""}"><td>${nm(r)}</td><td class="num">${fmt(r.i)}</td><td class="num">${fmt(r.b)}</td><td class="num">${fmt(r.o - r.b)}</td><td class="num"><span class="kp"><i style="width:${(Math.max(0, r.kept) / mk) * 46}px"></i>${sg(r.kept)}</span></td></tr>`).join("")}</tbody></table></div>`)
        + card("peach", 5, nm(sel), tag("Where it went"), `<div class="big dk sm">${dots("rm", sel.o)}</div><div class="split">${Ch.donut("d3", cats, `<b class="num">${sg(sel.kept)}</b><small>kept</small>`)}<ul class="names">${cats.map((x) => `<li data-n="${x.n}"><span><i class="sw" style="--c:${x.c}"></i>${x.n}<em class="num">${fmt(x.v)}</em></span></li>`).join("")}</ul></div>`);
    },
  };
  P.mv = {};
  const gx = ({ g }, x) => { const a = months(g.target - g.saved, g.per), b = months(g.target - g.saved, g.per + x), n = isFinite(a) ? a - b : b; return `<div class="big sm">${dots("gx", String(n))}<p>payday${n === 1 ? "" : "s"} sooner for ${esc(g.name)}</p></div><p class="ba"><span>Now</span><b>${isFinite(a) ? monthName(a) : "No date"}</b></p>${Ch.meter("gxa", isFinite(a) ? 1 : 0)}<p class="ba"><span>With ${fmt(x)} more</span><b>${isFinite(b) ? monthName(b) : "No date"}</b></p>${Ch.meter("gxb", isFinite(a) ? b / Math.max(1, a) : .5, "lime")}`; };
  const dx = (d, x) => { const a = payoff(d.left, d.rate, d.pay), b = payoff(d.left, d.rate, d.pay + x), s = isFinite(a.i) ? a.i - b.i : 0; return `<div class="big sm">${dots("dx", Math.max(0, s))}<p>less interest on ${esc(d.name)}</p></div><p class="ba"><span>Now</span><b>${isFinite(a.n) ? monthName(a.n) : "Never"}</b></p>${Ch.meter("dxa", 1)}<p class="ba"><span>With ${fmt(x)} more</span><b>${isFinite(b.n) ? monthName(b.n) : "Never"}</b></p>${Ch.meter("dxb", isFinite(a.n) ? b.n / Math.max(1, a.n) : .6, "lime")}`; };
  function plist() {
    const l = latest().filter((e) => (!pick || e.cat === pick) && (!q || `${e.note} ${e.cat} ${e.amt}`.toLowerCase().includes(q.toLowerCase()))).slice(0, 40);
    return l.length ? `<ul class="pays">${l.map((e) => `<li><time>${e.date === T0 ? "Today" : nice(e.date)}</time><button type="button" class="nm" data-act="edit" data-arg="${e.id}"><b>${esc(e.note || e.cat)}</b></button>${e.kind === "out" ? `<select data-cat="${e.id}" aria-label="Category for ${esc(e.note)}">${CATS.map((k) => `<option ${k === e.cat ? "selected" : ""}>${k}</option>`).join("")}</select>` : `<span class="k">${e.kind === "in" ? "Income" : esc(e.cat)}</span>`}<em class="num">${e.kind === "in" ? "+" : "−"}${fmt(e.amt)}</em><button type="button" class="bin" data-act="del" data-arg="${e.id}" aria-label="Delete ${esc(e.note)}">${ic(I.bin)}</button></li>`).join("")}</ul>` : none(q || pick ? "Nothing matches that." : "Nothing yet.");
  }

  /* ---------- Drawing the screen ---------- */
  function render(enter) {
    const pg = $("#page"), y = scrollY;
    pg.innerHTML = `<div class="grid" data-tab="${tab}">${P[tab](calc())}</div>${S.sample ? `<p class="sample">These are sample numbers, so you can look around. ${btn("fresh", "Start with my own")}</p>` : ""}`;
    Dots.play(pg); Ch.play(pg);
    $("#nav").innerHTML = TABS.map(([k, l]) => `<button type="button" data-act="go" data-arg="${k}" ${k === tab ? 'aria-current="page"' : ""}>${ic(I[k])}<span>${l}</span></button>`).join("");
    const cur = $("#nav [aria-current]"); if (cur && innerWidth < 900) cur.parentElement.scrollTo({ left: cur.offsetLeft - innerWidth / 2 + cur.offsetWidth / 2, behavior: enter ? "smooth" : "auto" });
    document.title = `${TABS.find((t) => t[0] === tab)[1]} · Momentum`;
    if (enter) {
      scrollTo(0, 0);
      if (!reduce) {
        $$(".head > *").forEach((e, i) => e.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: i * 50, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }));
        $$(".grid .card").forEach((e, i) => e.animate([{ opacity: 0, transform: "translateY(46px) scale(.94)", filter: "blur(8px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 720, delay: 60 + i * 70, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }));
        pg.classList.add("draw"); setTimeout(() => pg.classList.remove("draw"), 1800);
      }
    } else scrollTo(0, y);
  }
  const go = (t) => { if (!P[t] || t === "mv") return; tab = t; if (location.hash.slice(1) !== t) history.replaceState(null, "", "#" + t); Dots.forget(); Ch.forget(); render(true); };
  function change(msg) { syncBank(); save(); render(); if (msg) toast(msg); }

  /* ---------- Type it: "coffee 180", "+5000 refund", "cab 240 yesterday" ---------- */
  const WORDS = [["Eating out", /\b(coffee|lunch|dinner|breakfast|brunch|snacks?|tea|chai|food|takeaway|juice|beer|drinks?)\b/i], ["Groceries", /\b(milk|eggs?|bread|vegetables?|veggies|fruits?|rice|groceries|atta|dal)\b/i], ["Travel", /\b(cab|auto|bus|train|metro|flight|petrol|taxi|parking|toll)\b/i], ["Fun", /\b(movie|film|game|concert|party|bowling|book)\b/i], ["Health", /\b(medicines?|doctor|dentist|pharmacy|gym)\b/i], ["Rent", /\brent\b/i], ["Bills", /\b(electricity|broadband|wifi|recharge|water bill)\b/i]];
  function quick(txt) {
    const m = txt.replace(/,/g, "").match(/([+])?\s*(?:₹|rs\.?|\$|€|£)?\s*(\d+(?:\.\d+)?)(k)?\b/i); if (!m) return null;
    const amt = Math.round(+m[2] * (m[3] ? 1000 : 1)); if (!amt) return null;
    let note = txt.replace(/,/g, "").replace(m[0], " "), date = T0;
    if (/\byesterday\b/i.test(note)) { date = plus(T0, -1); note = note.replace(/\byesterday\b/i, ""); }
    note = note.replace(/\b(for|on|today)\b/gi, " ").replace(/[₹$€£]/g, "").replace(/\s+/g, " ").trim();
    const inc = m[1] === "+" || /\b(salary|refund|received|bonus|income)\b/i.test(note), w = WORDS.find(([, re]) => re.test(note));
    note = note ? note[0].toUpperCase() + note.slice(1) : inc ? "Income" : "Spending";
    return { id: uid(), date, amt, note, kind: inc ? "in" : "out", cat: inc ? "Income" : w ? w[0] : Bank.categorise(note) };
  }
  function addQuick(ev) {
    ev.preventDefault(); const inp = $("#qa-i"), e = quick(inp.value);
    if (!e) { toast("Add an amount too, like coffee 180"); inp.focus(); return; }
    const a = inp.getBoundingClientRect(), chip = document.createElement("span"); chip.className = "fly num"; chip.textContent = `${e.note} ${fmt(e.amt)}`; document.body.appendChild(chip);
    const done = () => { chip.remove(); S.entries.push(e); change(`${e.note}, ${fmt(e.amt)}, filed under ${e.cat.toLowerCase()}`); const n = $("#qa-i"); if (n) n.focus({ preventScroll: true }); };
    const t = $(".safe .dots"); if (reduce || !t) return done();
    const b = t.getBoundingClientRect(); chip.style.left = a.left + 20 + "px"; chip.style.top = a.top + 8 + "px"; inp.value = "";
    const x = b.left - a.left + b.width / 2 - 60, y = Math.max(-a.top, Math.min(innerHeight - a.top - 60, b.top - a.top));
    chip.animate([{ transform: "none" }, { transform: `translate(${x * .55}px,${y - 40}px) scale(1.15)`, offset: .55 }, { transform: `translate(${x}px,${y}px) scale(.4)`, opacity: .2 }], { duration: 640, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = done;
  }

  /* ---------- Sheets ---------- */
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
        ${S.accounts.length ? field(it.kind === "in" ? "Paid into" : "Paid from", `<select id="e-acct"><option value="">Cash or not sure</option>${acctOpts(it.acct)}</select>`) : ""}
        <div class="actions"><button class="btn" id="e-save" type="button">Save</button><button class="btn ghost" id="e-cancel" type="button">Cancel</button>${e ? `<button class="btn danger" id="e-del" type="button">Delete</button>` : ""}</div>`;
    };
    draw();
    const keep = () => { it.note = $("#e-note").value; it.date = $("#e-date").value || it.date; if ($("#e-acct")) it.acct = $("#e-acct").value || undefined; };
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
      else if (b.id === "e-del") { undo(e); $("#sheet").close(); change("Deleted"); }
      else if (b.id === "e-save") {
        it.amt = parseFloat(typed) || 0;
        if (!it.amt) { toast("Type an amount first"); return; }
        if (e && Bank.isSt(e)) { it.d0 = e.d0 || e.date; it.a0 = e.a0 || e.amt; }
        const pf = $("#e-acct"); if (pf) { if (pf.value) it.acct = pf.value; else delete it.acct; if (e && !it.acct) delete e.acct; }
        if (e) Object.assign(e, it); else S.entries.push(it);
        $("#sheet").close(); change(e ? "Saved" : it.kind === "in" ? "Income added" : "Spending added");
      }
    };
    $("#sheet").showModal();
  }

  function exportCsv() {
    const rows = [["date", "type", "category", "amount", "note"], ...S.entries.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, e.kind === "in" ? "income" : e.kind === "move" ? "moved" : "spending", e.cat, e.amt, `"${(e.note || "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
    a.download = "momentum.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- Add a file: statements (CSV) or payment screenshots, for any account ---------- */
  const acctOpts = (sel) => S.accounts.map((a) => `<option value="${a.id}" ${a.id === sel ? "selected" : ""}>${esc(a.name)}${a.last4 ? " " + esc(a.last4) : ""}</option>`).join("");
  const clearSample = () => { if (S.sample) { S = blank(); toast("Sample numbers cleared to make room for yours"); } };
  function acctSheet(id) {
    const a = S.sample ? null : S.accounts.find((x) => x.id === id), names = a && !BANKS.includes(a.name) ? [a.name, ...BANKS] : BANKS;
    form(a ? "Edit account" : "Add a bank account", field("Bank", `<select id="x-n">${names.map((b) => `<option ${a && a.name === b ? "selected" : ""}>${b}</option>`).join("")}</select>`) + `<div class="row2">${field("Last 4 digits of the account", `<input type="text" id="x-4" inputmode="numeric" maxlength="4" placeholder="4821" value="${esc(a ? a.last4 || "" : "")}">`)}${field("Balance now, if you know it", inNum("x-b", a && a.bal ? Math.round(acctBal(a)) : "", "32000"))}</div>`,
      () => {
        clearSample();
        const last4 = $("#x-4").value.replace(/\D/g, "").slice(0, 4), typed = $("#x-b").value.trim(), t = a || { id: uid(), count: 0 }, before = a && a.bal ? Math.round(acctBal(a)) : null;
        Object.assign(t, { name: $("#x-n").value, last4 }); if (!a) S.accounts.push(t);
        if (typed && val("#x-b") !== before) { t.bal = { amt: val("#x-b"), date: T0, ts: Date.now() }; syncBank(); }
        if (!a) setTimeout(() => fileSheet(t.id), 380);
        return a ? "Account saved" : "Account added. Now add its statement.";
      }, a && (() => { S.accounts = S.accounts.filter((x) => x !== a); S.entries.forEach((e) => { if (e.acct === a.id) delete e.acct; }); }), a ? "Deleting the account keeps its payments." : "Momentum never asks for your bank login. A statement fills in the balance for you, and the total in your bank becomes all your accounts added up.");
  }
  function fileSheet(want) {
    if (S.sample) want = "";
    const acc = S.sample ? [] : S.accounts, sel0 = acc.some((a) => a.id === want) ? want : acc.length ? acc[0].id : "__new";
    $("#sheet-body").innerHTML = `<h2>Add a statement</h2>
      <p class="hint">Download a statement as CSV from your netbanking, or take a screenshot of a payment. Dates can overlap with what you added before: only the new payments go in. Everything is read on this phone.</p>
      ${field("Which account is it from?", `<select id="fa-acct">${acctOpts(sel0)}<option value="__new" ${sel0 === "__new" ? "selected" : ""}>New account…</option></select>`)}
      <div id="fa-new" ${sel0 === "__new" ? "" : "hidden"}>${field("Bank name", `<select id="fa-bank">${BANKS.map((b) => `<option>${b}</option>`).join("")}</select>`)}</div>
      <div class="actions"><label class="btn">Choose files<input type="file" id="fa-files" accept=".csv,text/csv,.txt,.tsv,.xls,image/*" multiple hidden></label><button class="btn ghost" id="fa-cancel" type="button">Close</button></div>
      <div class="fa-log" id="fa-log" aria-live="polite"></div>`;
    const sel = $("#fa-acct");
    sel.onchange = () => ($("#fa-new").hidden = sel.value !== "__new");
    $("#sheet-body").onclick = (e) => { if (e.target.id === "fa-cancel") $("#sheet").close(); };
    $("#fa-files").onchange = async (e) => {
      const files = [...e.target.files], log = $("#fa-log"); let made = null; e.target.value = "";
      for (const f of files) {
        const line = document.createElement("p"); line.textContent = `Reading ${f.name}…`; log.appendChild(line);
        const shot = /^image\//.test(f.type); let found = null;
        try { if (shot) { const p = Bank.parseShot(await OCR.read(f)); if (p) found = [{ ...p, date: p.date || T0 }]; } else found = Bank.parse(await f.text()); } catch (err) { found = null; }
        if (!found || !found.length) { line.innerHTML = `<b>${esc(f.name)}</b> couldn’t be read. ${shot ? "Try a clearer screenshot." : "Download the statement as CSV from netbanking and try that."}`; continue; }
        clearSample();
        // the account you picked, unless the statement itself says it belongs to another one
        let a = made || S.accounts.find((x) => x.id === sel.value), say = "";
        if (found.last4) {
          const own = S.accounts.find((x) => x.last4 === found.last4);
          if (own && own !== a) { a = own; say = ` It belongs to your account ending ${found.last4}, so it went there.`; }
          else if (!own && a && a.last4) { a = { id: uid(), name: a.name, last4: found.last4, count: 0 }; S.accounts.push(a); say = ` It’s from an account ending ${found.last4}, so that was added for you.`; }
        }
        if (!a) { a = { id: uid(), name: $("#fa-bank").value, last4: found.last4 || "", count: 0 }; S.accounts.push(a); made = a; }
        if (!a.last4 && found.last4) a.last4 = found.last4;
        let r; const oldTo = a.to;
        keepBalance(() => { r = Bank.merge(found, S.entries, a.id, a.gone); S.entries.push(...r.fresh.map((x) => ({ id: uid(), acct: a.id, ts: 1, ...x }))); });
        a.count = (a.count || 0) + r.fresh.length;
        if (!shot) {
          const gap = oldTo && found.from > plus(oldTo, 3) ? ` Nothing between ${nice(oldTo)} and ${nice(found.from)} yet, so add a statement for those days if you paid for anything.` : "";
          a.from = a.from && a.from < found.from ? a.from : found.from; a.to = oldTo && oldTo > found.to ? oldTo : found.to;
          if (found.closing !== undefined && (!a.bal || found.to >= a.bal.date)) a.bal = { amt: found.closing, date: found.to, ts: Date.now() };
          line.innerHTML = `<b>${nice(found.from)} to ${nice(found.to)}</b> ${r.fresh.length ? `${r.fresh.length} new payment${r.fresh.length === 1 ? "" : "s"} added.` : "Nothing new, you’re up to date."}${r.same ? ` ${r.same} already here, skipped.` : ""}${r.linked ? ` ${r.linked} matched what you’d typed in.` : ""}${found.closing !== undefined ? ` Balance ${sg(acctBal(a))}.` : ""}${gap}${say}`;
        } else line.innerHTML = r.fresh.length ? `<b>${esc(r.fresh[0].note)}, ${fmt(r.fresh[0].amt)}</b> filed under ${esc(r.fresh[0].cat.toLowerCase())}.` : `<b>${esc(found[0].note)}, ${fmt(found[0].amt)}</b> is already here, skipped.`;
        syncBank();
      }
      if (sel.isConnected && S.accounts.length) { sel.innerHTML = acctOpts(made ? made.id : sel.value) + `<option value="__new">New account…</option>`; $("#fa-new").hidden = sel.value !== "__new"; }
      change();
    };
    $("#sheet").showModal();
  }

  function ics(o) {
    const d = o.due.replace(/-/g, ""), title = o.dir === "lent" ? `${o.who} owes you ${fmt(o.amt)}` : `Return ${fmt(o.amt)} to ${o.who}`;
    const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Momentum//EN", "BEGIN:VEVENT", `UID:${o.id}@momentum`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${title}`, `DESCRIPTION:${(o.note || "").replace(/[,;]/g, " ")}`, "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/calendar" })); a.download = "momentum-reminder.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  const field = (l, html) => `<label class="field"><span>${l}</span>${html}</label>`;
  const inNum = (id, v, ph = "0") => `<input type="text" inputmode="decimal" id="${id}" value="${v || v === 0 ? v : ""}" placeholder="${ph}">`;
  const val = (id) => Math.round(parseFloat($(id).value.replace(/[^\d.\-]/g, "")) || 0);
  const artPick = (cur, list) => `<div class="artpick" role="group" aria-label="Picture">${list.map((a) => `<button type="button" data-pic="${a}" aria-pressed="${a === cur}" aria-label="${ART[a]}"><img src="${art(a)}" alt="" width="64" height="64"></button>`).join("")}</div>`;
  // one small form helper for bills, goals, debts and money owed
  function form(title, body, onSave, onDel, note = "") {
    $("#sheet-body").innerHTML = `<h2>${title}</h2>${body}${note ? `<p class="hint">${note}</p>` : ""}<div class="actions"><button class="btn" id="f-ok" type="button">Save</button><button class="btn ghost" id="f-no" type="button">Cancel</button>${onDel ? `<button class="btn danger" id="f-del" type="button">Delete</button>` : ""}</div>`;
    $("#sheet-body").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.pic) $$("[data-pic]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      else if (b.dataset.dir) $$("[data-dir]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      else if (b.id === "f-no") $("#sheet").close();
      else if (b.id === "f-del") { onDel(); $("#sheet").close(); change("Deleted"); }
      else if (b.id === "f-ok") { const m = onSave(); if (m === false) return; $("#sheet").close(); change(m); }
    };
    $("#sheet").showModal();
  }
  const pic = () => ($('[data-pic][aria-pressed="true"]') || { dataset: { pic: "rainy" } }).dataset.pic;
  function billSheet(id) {
    const b = S.bills.find((x) => x.id === id);
    form(b ? "Edit bill" : "Add a bill", field("What is it?", `<input type="text" id="x-n" maxlength="40" placeholder="Electricity" value="${esc(b ? b.name : "")}">`) + field("How much each month", inNum("x-a", b && b.amt, "1200")) + field("Day of the month it’s due", inNum("x-d", b && b.day, "6")),
      () => { const name = $("#x-n").value.trim(), amt = val("#x-a"), day = Math.min(31, Math.max(1, val("#x-d") || 1)); if (!name || !amt) { toast("Add a name and an amount"); return false; } const o = { name, amt, day, cat: /\brent\b/i.test(name) ? "Rent" : "Bills" }; if (b) Object.assign(b, o); else S.bills.push({ id: uid(), paid: {}, ...o }); return "Bill saved"; }, b && (() => (S.bills = S.bills.filter((x) => x !== b))));
  }
  function goalSheet(id) {
    const g = S.goals.find((x) => x.id === id);
    form(g ? "Edit goal" : "Add a goal", artPick(g ? g.art : "trip", ["trip", "laptop", "rainy", "home", "car", "gift", "phone"]) + field("What for?", `<input type="text" id="x-n" maxlength="40" placeholder="Goa trip" value="${esc(g ? g.name : "")}">`) + `<div class="row2">${field("How much in all", inNum("x-t", g && g.target, "45000"))}${field("Saved already", inNum("x-s", g && g.saved))}</div>` + field("Put aside each payday", inNum("x-p", g && g.per, "4000")),
      () => { const name = $("#x-n").value.trim(), target = val("#x-t"); if (!name || !target) { toast("Add a name and an amount"); return false; } const o = { name, target, saved: Math.max(0, val("#x-s")), per: Math.max(0, val("#x-p")), art: pic() }; if (g) Object.assign(g, o); else S.goals.push({ id: uid(), ...o }); return "Goal saved"; }, g && (() => (S.goals = S.goals.filter((x) => x !== g))));
  }
  function debtSheet(id) {
    const d = S.debts.find((x) => x.id === id);
    form(d ? "Edit debt" : "Add a debt", artPick(d ? d.art : "card", ["card", "phone", "car", "home", "laptop"]) + field("What is it?", `<input type="text" id="x-n" maxlength="40" placeholder="Credit card" value="${esc(d ? d.name : "")}">`) + `<div class="row2">${field("Borrowed in all", inNum("x-t", d && d.total, "24000"))}${field("Left to pay", inNum("x-l", d && d.left, "9200"))}</div><div class="row2">${field("Interest, % a year", inNum("x-r", d && d.rate, "14"))}${field("You pay each month", inNum("x-p", d && d.pay, "3000"))}</div>`,
      () => { const name = $("#x-n").value.trim(), left = Math.max(0, val("#x-l")), total = Math.max(val("#x-t"), left); if (!name || !total) { toast("Add a name and an amount"); return false; } const o = { name, total, left, rate: Math.max(0, parseFloat($("#x-r").value) || 0), pay: Math.max(0, val("#x-p")), art: pic() }; if (d) Object.assign(d, o); else S.debts.push({ id: uid(), ...o }); return "Debt saved"; }, d && (() => (S.debts = S.debts.filter((x) => x !== d))));
  }
  function owedSheet() {
    form("Lent or borrowed", `<div class="kind" role="group" aria-label="Direction"><button type="button" data-dir="lent" aria-pressed="true">I lent money</button><button type="button" data-dir="borrowed" aria-pressed="false">I borrowed money</button></div>` + field("Who", `<input type="text" id="x-n" maxlength="40" placeholder="Rahul">`) + `<div class="row2">${field("Amount", inNum("x-a", "", "5000"))}${field("Remind me on", `<input type="date" id="x-d" value="${plus(T0, 7)}">`)}</div>` + field("Note", `<input type="text" id="x-o" maxlength="60" placeholder="For the Goa trip">`),
      () => { const who = $("#x-n").value.trim(), amt = val("#x-a"); if (!who || !amt) { toast("Add a name and an amount"); return false; } S.owed.push({ id: uid(), dir: $('[data-dir][aria-pressed="true"]').dataset.dir, who, amt, due: $("#x-d").value || T0, note: $("#x-o").value.trim(), settled: false }); return "Saved. Momentum will remind you when you open it."; });
  }
  function settings() {
    form("Your basics", (known().length && !S.sample ? `<p class="hint">You have ${sg(bal())} in the bank, worked out from your accounts. To correct it, press an account’s name under Spending.</p>` : field("Money in the bank right now", inNum("x-b", S.balSet ? Math.round(bal()) : "", "32000"))) + `<div class="row2">${field("Payday, day of the month", inNum("x-d", S.payday))}${field("What you’re paid each month", inNum("x-i", S.income, "60000"))}</div>` + field("Currency", `<select id="x-c">${["₹", "$", "€", "£"].map((c) => `<option ${c === S.cur ? "selected" : ""}>${c}</option>`).join("")}</select>`),
      () => { S.cur = $("#x-c").value; S.payday = Math.min(28, Math.max(1, val("#x-d") || 1)); S.income = Math.max(0, val("#x-i")); if ($("#x-b") && $("#x-b").value.trim()) { S.balSet = true; S.start += val("#x-b") - bal(); } return "Saved"; }, null, "Momentum never connects to your bank. All of this stays on this device.");
  }
  function notify() {
    const due = S.owed.filter((o) => !o.settled && o.due <= plus(T0, 1));
    if (S.sample || !due.length || !("Notification" in window) || Notification.permission !== "granted") return;
    const k = "momentum:notified:" + T0; if (localStorage.getItem(k)) return; localStorage.setItem(k, 1);
    due.forEach((o) => { try { new Notification("Momentum reminder", { body: o.dir === "lent" ? `${o.who} owes you ${fmt(o.amt)}` : `You owe ${o.who} ${fmt(o.amt)}`, icon: "../favicon.svg" }); } catch (e) {} });
  }

  /* ---------- What each button does ---------- */
  const A = {
    go, add: () => entrySheet(), edit: (id) => { const e = S.entries.find((x) => x.id === id); if (e) (e.kind === "move" ? toast("This went to a goal or a debt. Delete it from Payments to undo it.") : entrySheet(e)); },
    del: (id) => { const e = S.entries.find((x) => x.id === id); if (!e) return; undo(e); change(`${e.note || e.cat} deleted`); },
    file: (id) => fileSheet(id), acct: (id) => acctSheet(id), csv: exportCsv, settings, bill: billSheet, goal: goalSheet, debt: debtSheet, owe: owedSheet,
    pick: (n) => { pick = pick === n ? null : n; render(); }, month: (k) => { repM = +k; render(); },
    pay: (a) => { const [id, d] = a.split("|"), b = S.bills.find((x) => x.id === id); if (b.paid[d]) { S.entries = S.entries.filter((e) => e.id !== b.paid[d]); delete b.paid[d]; change(`${b.name} is back on the list`); } else { const e = { id: uid(), date: T0, cat: b.cat, amt: b.amt, note: b.name, kind: "out", raw: `bill:${b.id}:${d}` }; S.entries.push(e); b.paid[d] = e.id; change(`${b.name} paid. ${sg(calc().safe)} is safe to spend.`); } },
    goaladd: (a) => { const [id, n] = a.split("|"), g = S.goals.find((x) => x.id === id), amt = Math.min(+n, g.target - g.saved); g.saved += amt; S.entries.push({ id: uid(), date: T0, cat: "Goals", amt, note: g.name, kind: "move", goal: id }); change(g.saved >= g.target ? `${g.name} is fully saved!` : `${fmt(amt)} put aside for ${g.name}`); if (g.saved >= g.target) coins(); },
    debtpay: (a) => { const [id, n] = a.split("|"), d = S.debts.find((x) => x.id === id), amt = Math.min(+n, d.left); d.left -= amt; S.entries.push({ id: uid(), date: T0, cat: "Debts", amt, note: d.name, kind: "move", debt: id }); change(d.left <= 0 ? `${d.name} is gone!` : `${fmt(amt)} paid off ${d.name}`); if (d.left <= 0) coins(); },
    gx: (id) => { const g = S.goals.find((x) => x.id === id), x = P.gx || 1000; g.per += x; P.gx = 0; P.gx = undefined; change(`${g.name} gets ${fmt(g.per)} every payday`); },
    dx: (id) => { const d = S.debts.find((x) => x.id === id), x = P.dx || 1000; d.pay += x; P.dx = undefined; change(`${d.name} gets ${fmt(d.pay)} every payday`); },
    bud: (a) => { const [n, s] = a.split("|"); S.budgets[n] = Math.max(0, (S.budgets[n] || 0) + +s); change(); },
    move: () => { const { f, t, n } = P.mv; if (!n || f === t) return toast("Pick two different budgets and an amount"); S.budgets[f] -= n; S.budgets[t] = (S.budgets[t] || 0) + n; P.mv = {}; change(`${fmt(n)} moved from ${f.toLowerCase()} to ${t.toLowerCase()}`); },
    settle: (id) => { const o = S.owed.find((x) => x.id === id); o.settled = true; change("Settled"); },
    ics: (id) => ics(S.owed.find((x) => x.id === id)), notif: () => Notification.requestPermission().then(() => render()),
    fresh: () => { S = blank(); save(); go("overview"); settings(); },
    theme: (_, b) => { const d = document.documentElement, t = d.dataset.theme === "dark" ? "light" : "dark", r = b.getBoundingClientRect(), set = () => { d.dataset.theme = t; paintTools(); }; try { localStorage.setItem("momentum:theme", t); } catch (e) {} if (!document.startViewTransition || reduce) return set(); d.style.setProperty("--vx", r.left + r.width / 2 + "px"); d.style.setProperty("--vy", r.top + r.height / 2 + "px"); document.startViewTransition(set); },
  };
  // deleting a payment also undoes what it did: bill ticks, goal savings, debt payments
  function undo(e) {
    S.entries = S.entries.filter((x) => x !== e);
    const ac = e.acct && Bank.isSt(e) && S.accounts.find((x) => x.id === e.acct);
    if (ac) (ac.gone = ac.gone || []).push({ d: e.d0 || e.date, a: e.a0 || e.amt, k: e.kind === "in" ? "in" : "out", r: Bank.flat(e.raw) });
    S.bills.forEach((b) => Object.keys(b.paid).forEach((k) => { if (b.paid[k] === e.id) delete b.paid[k]; }));
    const g = e.goal && S.goals.find((x) => x.id === e.goal), d = e.debt && S.debts.find((x) => x.id === e.debt);
    if (g) g.saved = Math.max(0, g.saved - e.amt); if (d) d.left = Math.min(d.total, d.left + e.amt);
  }
  // a finished goal or debt drops a handful of coins
  function coins() {
    if (reduce) return;
    for (let i = 0; i < 16; i++) { const c = document.createElement("i"); c.className = "coin rain"; c.style.left = 6 + Math.random() * 88 + "vw"; document.body.appendChild(c); c.animate([{ transform: "translateY(-15vh) scale(1.1)" }, { transform: `translateY(112vh) rotate(${Math.random() * 90 - 45}deg)` }], { duration: 1300 + Math.random() * 900, delay: i * 55, easing: "cubic-bezier(.4,0,.9,.6)", fill: "both" }).onfinish = () => c.remove(); }
  }
  function paintTools() { const dark = document.documentElement.dataset.theme === "dark"; $("#theme-b").innerHTML = ic(dark ? I.sun : I.moon); $("#set-b").innerHTML = ic(I.gear); $('meta[name="theme-color"]').content = dark ? "#0c1026" : "#cfe6f7"; }

  document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b || b.closest(".sheet") || !b.dataset.act) return; const f = A[b.dataset.act]; if (f) f(b.dataset.arg, b); });
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-act]")) { e.preventDefault(); A.month(e.target.dataset.arg); } });
  document.addEventListener("submit", (e) => { if (e.target.id === "qa") addQuick(e); });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "find") { q = t.value; $("#plist").innerHTML = plist(); }
    else if (t.id === "mv-r") { P.mv.n = +t.value; Dots.set($("#mv-n"), "mv", fmt(P.mv.n)); $("#mv-b").textContent = `Move ${fmt(P.mv.n)}`; }
    else if (t.id === "gx-r" || t.id === "dx-r") {
      const k = t.id.slice(0, 2), x = +t.value, host = $("#" + k), b = t.nextElementSibling; P[k] = x;
      const it = (k === "gx" ? S.goals : S.debts).find((o) => o.id === b.dataset.arg);
      host.innerHTML = k === "gx" ? gx({ g: it }, x) : dx(it, x); Dots.play(host); Ch.play(host);
      $(`#${k}-t`).textContent = `+${fmt(x)}`; b.textContent = k === "gx" ? `Save ${fmt(it.per + x)} a payday` : `Pay ${fmt(it.pay + x)} a payday`;
    }
    fill(t);
  });
  const fill = (t) => { if (t.type === "range") t.style.setProperty("--v", ((t.value - t.min) / (t.max - t.min || 1)) * 100 + "%"); };
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.cat && t.tagName === "SELECT") { const x = S.entries.find((k) => k.id === t.dataset.cat); x.cat = t.value; change(`${x.note} filed under ${t.value.toLowerCase()}`); }
    else if (t.id === "mv-f" || t.id === "mv-t") { P.mv = { f: $("#mv-f").value, t: $("#mv-t").value }; render(); }
  });
  // naming a category anywhere lights up its slice
  document.addEventListener("pointerover", (e) => { const n = e.target.closest && e.target.closest("[data-n]"), c = n && n.closest(".card"); $$(".donut.dim").forEach((d) => d.classList.remove("dim")); $$(".dn.hot").forEach((d) => d.classList.remove("hot")); if (!c) return; const d = c.querySelector(".donut"), s = d && d.querySelector(`.dn[data-n="${n.dataset.n}"]`); if (s) { d.classList.add("dim"); s.classList.add("hot"); } });
  new MutationObserver(() => $$('input[type="range"]').forEach(fill)).observe($("#page"), { childList: true, subtree: true });
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") $("#sheet").close(); });
  addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== tab) go(h); });
  Store.get("momentum").then((v) => { S = upgrade(v); S.accounts = S.accounts || []; S.entries.forEach((e) => { if (!e.ts) e.ts = 1; }); if (!v || v.v !== 2) save(); paintTools(); go(P[location.hash.slice(1)] ? location.hash.slice(1) : "overview"); notify(); });
})();
