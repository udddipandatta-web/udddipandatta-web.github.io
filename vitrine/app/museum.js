// What hangs where. The permanent collection and the first room come with the app, makers' rooms come from the museum's server,
// and your own wall stays on this phone until you ask for a place on public view.
(function () {
  const P = document.documentElement.dataset.app ? "" : "../";
  const masters = {
    id: "permanent", slug: "permanent", title: "Two Thousand Years", maker: "The permanent collection", wall: "midnight", fixed: true, masters: true,
    words: "The museum’s own pictures, oldest first. They belong to everyone, and they’re good company.",
    works: WORKS.slice().sort((a, b) => a.year - b.year).map((w) => ({ id: w.id, title: w.title, maker: w.artist, year: w.date, made: w.medium, place: w.place, words: w.text, frame: w.frame, mount: w.mount, w: w.w, h: w.h, large: P + w.img, small: P + w.small, credit: w.credit, source: w.source })),
  };
  const first = ROOMS.map((r) => ({ ...r, fixed: true, works: r.works.map((w) => ({ ...w, maker: r.maker, large: `${P}rooms/plates/${w.pic}.webp`, small: `${P}rooms/plates/${w.pic}-s.webp` })) }));
  [...first, masters].forEach((r) => { r.count = r.works.length; r.works.forEach((w) => { w.room = r.slug; w.roomTitle = r.title; w.wall = r.wall; }); });
  const works = new Map(), rooms = new Map();
  const keep = (w) => { works.set(w.id, w); return w; };
  [...first, masters].forEach((r) => { rooms.set(r.slug, r); r.works.forEach(keep); });

  const pic = (id, size) => (Api.pic ? Api.pic(id, size) : `/api/pic/${id}/${size}`);
  const fromServer = (w, r) => keep({ id: w.id, title: w.title, maker: r.maker, year: w.year, made: w.made, size: w.size, words: w.words, frame: w.frame, mount: w.mount, w: w.w, h: w.h, at: w.at, room: r.slug, roomTitle: r.title, wall: r.wall, sent: true, large: pic(w.id, "l"), small: pic(w.id, "s") });
  const roomFrom = (r) => ({ ...r, works: (r.works || []).map((w) => fromServer(w, r)) });

  let open = null; // the makers' rooms that are on public view right now
  const Museum = {
    masters, first, works,
    async load(again) {
      if (!open || again) open = Api.museum().then((m) => { const list = m.rooms.map(roomFrom); list.forEach((r) => { if (!rooms.has(r.slug) || !rooms.get(r.slug).whole) rooms.set(r.slug, r); }); return { rooms: list, more: m.more }; }).catch(() => { open = null; return { rooms: [], more: false, away: true }; });
      return open;
    },
    async rooms() { const m = await this.load(); return { list: [...m.rooms, ...first], more: m.more, away: m.away }; },
    async room(slug) {
      const r = rooms.get(slug); if (r && (r.fixed || r.whole)) return r;
      const got = roomFrom(await Api.room(slug)); got.whole = true; rooms.set(slug, got); return got;
    },
    async work(id) { if (works.has(id)) return works.get(id); const got = await Api.work(id); return fromServer(got.work, got.room); },
    async newest() { const m = await this.load(); return [...m.rooms.flatMap((r) => r.works).sort((a, b) => b.at - a.at), ...first.flatMap((r) => r.works)]; },
    // The entrance changes at midnight: one maker's work a day.
    async today() { const all = await this.newest(); return all[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) % all.length]; },
    async moreRooms() {
      const m = await this.load(); if (!m.more) return { rooms: [], more: 0 };
      try { const got = await Api.museum(m.more), list = got.rooms.map(roomFrom).filter((r) => !m.rooms.some((x) => x.slug === r.slug)); m.rooms.push(...list); m.more = got.more; return { rooms: list, more: got.more }; } catch (e) { return { away: true }; }
    },
    async find(q) { return (await Api.find(q)).works.map((w) => fromServer(w, w.room)); },
    forget(slug) { rooms.delete(slug); open = null; },
    // Everything the server told us may be old by now. What came with the app stays.
    fresh() { open = null; rooms.forEach((r, k) => { if (!r.fixed) rooms.delete(k); }); works.forEach((w, k) => { if (w.sent) works.delete(k); }); },
  };
  window.Museum = Museum;

  /* Your own wall */
  const urls = new Map();
  const Mine = {
    room: { maker: "", title: "", words: "", city: "", wall: "midnight" }, works: [],
    async load() { const v = await Store.get("vitrine-mine"); if (v) { this.room = { ...this.room, ...v.room }; this.works = v.works || []; } },
    save() { return Store.set("vitrine-mine", { room: this.room, works: this.works }); },
    find(id) { return this.works.find((w) => w.id === id); },
    async pics(id) {
      if (urls.has(id)) return urls.get(id);
      const p = await Store.get("pic:" + id); if (!p) return { l: "", s: "" };
      const u = { l: URL.createObjectURL(p.l), s: URL.createObjectURL(p.s) }; urls.set(id, u); return u;
    },
    async view(w) { const u = await this.pics(w.id); return { ...w, maker: w.maker || this.room.maker, large: u.l, small: u.s, wall: this.room.wall, mine: true }; },
    async all() { return Promise.all(this.works.map((w) => this.view(w))); },
    async add(w, pics) { await Store.set("pic:" + w.id, pics); this.works.push(w); await this.save(); return w; },
    async drop(id) { const u = urls.get(id); if (u) { URL.revokeObjectURL(u.l); URL.revokeObjectURL(u.s); urls.delete(id); } this.works = this.works.filter((w) => w.id !== id); await Store.del("pic:" + id); await this.save(); },
    token() { return this.room.id && this.room.key ? `${this.room.id}.${this.room.key}` : ""; },
    // The room is gone from the museum. Its works stay here on this phone.
    async shut(state) { const old = this.room.slug; ["id", "key", "slug", "wordsWaiting"].forEach((k) => delete this.room[k]); this.works.forEach((w) => { if (w.sid) { w.state = state && w.state !== "declined" ? state : "private"; w.note = ""; delete w.sid; } }); await this.save(); Museum.forget(old); },
    // Ask the museum what the curator has decided since last time.
    async refresh() {
      if (!this.token()) return false;
      let got; try { got = await Api.mine(this.token()); } catch (e) { if (e.status !== 401) return false; await this.shut("down"); return true; } // the museum has closed the room
      let changed = false;
      this.works.forEach((w) => { if (!w.sid) return; const s = got.works.find((x) => x.id === w.sid), state = s ? s.state : w.state === "declined" ? "declined" : "down", note = s ? s.note : w.note || ""; if (!s) { delete w.sid; changed = true; } if (w.state !== state || (w.note || "") !== note) { w.state = state; w.note = note; changed = true; } });
      if (this.room.slug !== got.room.slug || this.room.wordsWaiting !== got.room.waiting) { this.room.slug = got.room.slug; this.room.wordsWaiting = got.room.waiting; changed = true; }
      if (changed) { await this.save(); Museum.forget(this.room.slug); }
      return changed;
    },
  };
  window.Mine = Mine;
})();
