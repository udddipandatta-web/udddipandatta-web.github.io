// The museum's server. Nothing leaves this phone until you ask for a place on public view.
window.Api = (function () {
  const root = "/api/";
  async function call(path, o = {}) {
    let r;
    try { r = await fetch(root + path, o); } catch (e) { throw new Error("The museum can’t be reached. Check your connection and try again."); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const err = new Error(j.error || "Something went wrong at the museum. Try again in a minute."); err.status = r.status; throw err; }
    return j;
  }
  const auth = (token) => (token ? { Authorization: "Bearer " + token } : {});
  const json = (method, body, token) => ({ method, headers: { "Content-Type": "application/json", ...auth(token) }, body: JSON.stringify(body) });
  return {
    museum: (before) => call("museum" + (before ? "?before=" + before : "")),
    room: (slug) => call("rooms/" + encodeURIComponent(slug)),
    work: (id) => call("works/" + encodeURIComponent(id)),
    find: (q) => call("find?q=" + encodeURIComponent(q)),
    hello: () => call("hello"),
    mine: (token) => call("mine", { headers: auth(token) }),
    send(meta, pics, token) {
      const f = new FormData(); f.append("meta", JSON.stringify(meta)); f.append("l", pics.l, "l"); f.append("s", pics.s, "s");
      return call("works", { method: "POST", headers: auth(token), body: f });
    },
    change: (id, work, token) => call("works/" + id, json("PUT", work, token)),
    remove: (id, token) => call("works/" + id, { method: "DELETE", headers: auth(token) }),
    saveRoom: (room, token) => call("mine", json("PUT", room, token)),
    order: (ids, token) => call("mine/order", json("PUT", { ids }, token)),
    closeRoom: (token) => call("mine", { method: "DELETE", headers: auth(token) }),
    report: (id, why) => call("works/" + id + "/report", json("POST", { why })),
    // The robot check, if the museum has one switched on. It shows up only when a new room is opened.
    human(el, got) {
      let id = null;
      call("hello").then(({ human: key }) => {
        if (!key) return;
        const draw = () => { if (el.isConnected) id = window.turnstile.render(el, { sitekey: key, theme: "dark", size: "flexible", callback: got, "expired-callback": () => got("") }); };
        if (window.turnstile) return draw();
        const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = draw; document.head.append(s);
      }).catch(() => {});
      return { again() { if (id !== null && el.isConnected) { got(""); window.turnstile.reset(id); } } };
    },
    desk: {
      load: (k) => call("desk", { headers: auth(k) }),
      work: (id, body, k) => call("desk/works/" + id, json("POST", body, k)),
      room: (id, body, k) => call("desk/rooms/" + id, json("POST", body, k)),
      settle: (id, k) => call("desk/reports/" + id, json("POST", {}, k)),
    },
    async picture(id, size, token) { const r = await fetch(`${root}pic/${id}/${size}`, { headers: auth(token) }); if (!r.ok) throw new Error("That picture couldn’t be fetched."); return r.blob(); },
  };
})();
