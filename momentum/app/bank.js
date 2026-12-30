// Momentum bank accounts: add an account, then bring in its statement (the CSV every Indian netbanking
// site lets you download). Each line is read on this phone, sorted into a category by what the
// merchant name says, and added to your month. Nothing is sent anywhere.
(function () {
  const RULES = [
    ["Groceries", /bigbasket|blinkit|zepto|dmart|d-mart|grofers|instamart|reliance ?fresh|more retail|grocer|supermarket|kirana|nature'?s basket|jiomart/i],
    ["Eating out", /swiggy|zomato|restaurant|cafe|café|starbucks|dominos|domino's|mcdonald|kfc|pizza|burger|eatsure|haldiram|chai|bakery/i],
    ["Travel", /uber|ola ?cabs|olacabs|rapido|irctc|metro|indigo|air ?india|vistara|redbus|makemytrip|goibibo|petrol|fuel|hpcl|bpcl|iocl|indian oil|fastag|parking/i],
    ["Bills", /electricity|bescom|tata ?power|adani|airtel|jio|vodafone|vi |bsnl|broadband|act fibernet|water|gas|lpg|indane|insurance|lic|emi|loan/i],
    ["Rent", /rent|landlord|nobroker|housing/i],
    ["Health", /pharm|apollo|medplus|1mg|netmeds|hospital|clinic|diagnostic|lab|doctor|practo|cult\.?fit|gym/i],
    ["Shopping", /amazon|flipkart|myntra|ajio|nykaa|meesho|tata ?cliq|croma|decathlon|ikea|zara|h&m|uniqlo|lifestyle|shoppers stop/i],
    ["Fun", /netflix|spotify|prime video|hotstar|bookmyshow|pvr|inox|steam|playstation|youtube premium|zee5|sonyliv/i],
  ];
  function categorise(text) { for (const [c, re] of RULES) if (re.test(text)) return c; return "Shopping"; }

  // CSV parsing that copes with quoted fields and the header rows banks put above the table
  function rows(txt) {
    // some banks separate columns with tabs or semicolons, and then commas are part of the amounts
    const h = txt.split(/\r?\n/).find((l) => /date/i.test(l) && /narration|description|remarks|particulars|details/i.test(l)) || "", n = (c) => h.split(c).length;
    const sep = n("\t") > 3 ? "\t" : n(";") > n(",") ? ";" : ",";
    const out = []; let row = [], f = "", q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(f.trim()); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(f.trim()); out.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f || row.length) { row.push(f.trim()); out.push(row); }
    return out.filter((r) => r.some((x) => x));
  }
  const num = (s) => { const v = parseFloat(String(s || "").replace(/[^\d.\-]/g, "")); return isFinite(v) ? v : 0; };
  function toDate(s) {
    s = String(s || "").trim();
    let m = s.match(/^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{2,4})/);
    if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; }
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})[\s\-]([A-Za-z]{3})[A-Za-z]*[\s\-,]+(\d{2,4})/);
    if (m) { const mo = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 + 1; const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; if (mo > 0) return `${y}-${String(mo).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; }
    return null;
  }

  // Find the header row and the columns we need, whatever the bank calls them
  function parse(txt) {
    const R = rows(txt);
    const hi = R.findIndex((r) => r.some((c) => /date/i.test(c)) && r.some((c) => /narration|description|remarks|particulars|details/i.test(c)));
    if (hi < 0) throw new Error("no-header");
    const H = R[hi].map((c) => c.toLowerCase());
    const col = (re) => H.findIndex((c) => re.test(c));
    const cDate = col(/^(txn |transaction |value )?date|date$/), cDesc = col(/narration|description|remarks|particulars|details/);
    const cType = col(/^(dr ?\/ ?cr|cr ?\/ ?dr|debit ?\/ ?credit|(transaction |txn )?type)/), cBal = col(/balance/);
    const pickCol = (re) => H.findIndex((c, i) => i !== cType && i !== cBal && re.test(c));
    const cOut = pickCol(/withdraw|debit|dr\b/), cIn = pickCol(/deposit|credit|cr\b/), cAmt = pickCol(/^amount|amount ?\(|(transaction|txn) amount/);
    const out = [];
    for (const r of R.slice(hi + 1)) {
      const date = toDate(r[cDate]); if (!date) continue;
      const desc = (r[cDesc] || "").replace(/\s+/g, " ").trim();
      let amtOut = cOut >= 0 ? Math.abs(num(r[cOut])) : 0, amtIn = cIn >= 0 ? Math.abs(num(r[cIn])) : 0;
      if (cOut < 0 && cAmt >= 0) { const a = num(r[cAmt]), dr = cType >= 0 ? /^d/i.test(r[cType] || "") : a < 0 || /dr/i.test(r[cAmt]); if (dr) amtOut = Math.abs(a); else amtIn = Math.abs(a); }
      const bal = cBal >= 0 && /\d/.test(r[cBal] || "") ? num(r[cBal]) * (/dr/i.test(r[cBal]) ? -1 : 1) : null, base = { date, raw: desc, note: tidy(desc), bal, net: amtIn - amtOut, st: true };
      if (amtOut > 0) out.push({ ...base, kind: "out", amt: Math.round(amtOut), cat: categorise(desc) });
      else if (amtIn > 0) out.push({ ...base, kind: "in", amt: Math.round(amtIn), cat: "Income" });
    }
    return facts(out, R.slice(0, hi).map((r) => r.join(" ")).join("\n"));
  }
  // What the statement says about itself: the days it covers, the balance on its last day, and which account it is
  function facts(list, top) {
    const d = list.map((x) => x.date).sort(), m = top.match(/(?:account|a\/c)\s*(?:no|number|num)?\.?\s*[:\-]?\s*'?([\dXx*]{4,})/i);
    list.from = d[0]; list.to = d[d.length - 1]; list.last4 = m && /\d{4}$/.test(m[1]) ? m[1].slice(-4) : "";
    const n = list.length;
    if (n && list.every((x) => x.bal !== null)) {
      const a = list[0], z = list[n - 1], up = a.date !== z.date ? a.date < z.date : n < 2 || Math.abs(list[1].bal - (a.bal + list[1].net)) < 0.02;
      list.closing = Math.round((up ? z : a).bal);
    }
    list.forEach((x) => { delete x.bal; delete x.net; });
    return list;
  }

  /* Merge a statement into what's already here. A statement is the full story for its days, so every line is paired with
     a payment we already have, and only the lines left over are new. In order:
       1. same account, day, amount and text       (the overlap between last week's file and today's)
       2. same account, day and amount             (the bank worded it differently this time)
       3. typed in, ticked off or from a screenshot, same amount, up to 3 days apart (then it's marked as that payment)
     Each payment can be paired once, so two equal payments on one day stay two. Deleted ones stay deleted. */
  const flat = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const isSt = (e) => e.st || (!!e.acct && !!e.raw && !/^(shot|bill):/.test(e.raw));
  const days = (a, b) => Math.abs(Math.round((new Date(a + "T12:00") - new Date(b + "T12:00")) / 864e5));
  function merge(found, entries, acct, gone) {
    const dir = (e) => (e.kind === "in" ? "in" : "out"), was = (e) => ({ d: e.d0 || e.date, a: e.a0 || e.amt, r: flat(e.raw || e.note) });
    const pool = [...entries.filter((e) => e.acct === acct || !e.acct).map((e) => ({ e, st: isSt(e), k: dir(e), ...was(e) })), ...(gone || []).map((g) => ({ st: true, k: g.k, d: g.d, a: g.a, r: g.r }))];
    let left = found.slice(), same = 0, linked = 0;
    const pass = (ok, hit) => { left = left.filter((x) => { let best = null, bd = 9; for (const p of pool) { if (p.used || p.k !== dir(x) || p.a !== x.amt || !ok(p, x)) continue; const n = days(p.d, x.date); if (n < bd) { bd = n; best = p; } } if (!best) return true; best.used = true; hit(best, x); return false; }); };
    pass((p, x) => p.d === x.date && p.r === flat(x.raw), () => same++);
    pass((p, x) => p.st && x.st && p.d === x.date, () => same++);
    pass((p, x) => (!p.st || !x.st) && days(p.d, x.date) <= 3, (p, x) => { linked++; if (p.e) { p.e.acct = acct; if (x.st) { p.e.st = true; p.e.date = x.date; p.e.raw = x.raw; p.e.d0 = x.date; p.e.a0 = x.amt; } } });
    return { fresh: left, same, linked };
  }
  // "UPI/DR/412345678901/SWIGGY/YESB/..." -> "Swiggy"
  function tidy(d) {
    const parts = d.split(/[\/|]| - |-(?=[A-Za-z])/).map((x) => x.trim()).filter((x) => x && !/^\d+$/.test(x) && !/^(upi|dr|cr|imps|neft|pos|ach|nach|rtgs|mb|ib|ref|txn|payment|to|from)$/i.test(x) && x.length > 2);
    const name = (parts.find((p) => RULES.some(([, re]) => re.test(p))) || parts[0] || d).slice(0, 32);
    return name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }
  // A payment screenshot (GPay, PhonePe, Paytm, bank app) read by OCR: amount, who, when, which way
  function parseShot(text) {
    const t = text.replace(/[|]/g, " ");
    const amtM = t.match(/(?:₹|\brs\.?|\binr)[ \t]*([\d,]+(?:\.\d{1,2})?)/i) || t.match(/(?:^|\n)[^\d\n]{0,3}([\d]{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?)\s*(?:\n|$)/) || t.match(/\b([\d]{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?)\b/);
    if (!amtM) return null;
    const amt = Math.round(parseFloat(amtM[1].replace(/,/g, "")));
    if (!amt) return null;
    const incoming = /received from|credited|money received|you received/i.test(t);
    const whoM = t.match(/(?:paid to|payment to|sent to|to:|transferred to|received from|from:)\s*\n?\s*([A-Za-z][A-Za-z0-9 .&'-]{2,40})/i);
    const who = whoM ? whoM[1].trim().replace(/\s{2,}/g, " ") : "Payment";
    let date = null;
    const d1 = t.match(/(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*,?\s+(\d{4})/i);
    if (d1) { const mo = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(d1[2].toLowerCase()) / 3 + 1; date = `${d1[3]}-${String(mo).padStart(2, "0")}-${String(d1[1]).padStart(2, "0")}`; }
    else { const d2 = t.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/); if (d2) date = toDate(d2[0]); }
    return { amt, note: who.slice(0, 32), kind: incoming ? "in" : "out", cat: incoming ? "Income" : categorise(who + " " + t), date, raw: `shot:${who}:${amt}:${date}` };
  }
  window.Bank = { parse, categorise, parseShot, merge, isSt, flat };
})();
