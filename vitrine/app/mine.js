// My wall: your own works, what the curator said about each one, and your room's name and words.
window.MyWall = (function () {
  const { esc, WALLS, colour, hung, emptyFrame, walkHTML, walk } = Wall;
  const field = (k, label, hint, v, max) => `<label class="field"><span>${label}${hint ? ` <small>${hint}</small>` : ""}</span><input name="${k}" value="${esc(v)}" maxlength="${max}" autocomplete="off"></label>`;
  const area = (k, label, hint, v, max) => `<label class="field"><span>${label}${hint ? ` <small>${hint}</small>` : ""}</span><textarea name="${k}" maxlength="${max}">${esc(v)}</textarea></label>`;
  const roomName = () => Mine.room.title || (Mine.room.maker ? `${Mine.room.maker}’s room` : "My room");
  let at = "";

  const SAY = {
    private: ["Only you can see this", `It hangs on this ${UI.here} and nowhere else.`],
    waiting: ["With the curator", "Every work is looked at before it goes on public view. The answer will show up here."],
    hung: ["On public view", "Anyone who visits the museum can walk up to it."],
    declined: ["Not hung this time", "The curator didn’t give a reason."],
    down: ["Taken down by the curator", "It’s no longer on public view. It still hangs here on your own wall."],
  };
  function state(w, i, n) {
    const [b, p] = SAY[w.state] || SAY.private, note = (w.state === "declined" || w.state === "down") && w.note ? `The curator wrote: ${w.note}` : p;
    return `<b>${b}</b><p>${esc(note)}</p><div class="row">${w.state === "private" || w.state === "down" || w.state === "declined" ? `<button class="btn small" type="button" data-send="${w.id}">${w.state === "private" ? "Show it to everyone" : "Ask again"}</button>` : ""}${w.state === "hung" ? `<button class="btn small" type="button" data-share-mine>Share my room</button>` : ""}
      <a class="link" href="#/hang/${w.id}">Change it</a>${n > 1 ? `<button class="link" type="button" data-move="-1" ${i === 0 ? "hidden" : ""}>Move left</button><button class="link" type="button" data-move="1" ${i === n - 1 ? "hidden" : ""}>Move right</button>` : ""}<button class="link" type="button" data-down="${w.id}">Take it down</button></div>`;
  }

  async function page({ saved, savedAs }) {
    const works = await Mine.all(), keep = (await Promise.all(Object.keys(saved).map((id) => Museum.work(id).catch(() => null)))).filter(Boolean), gone = Object.keys(saved).filter((id) => !keep.some((w) => w.id === id) && savedAs[id]);
    const live = Mine.works.some((w) => w.state === "hung"), pub = Mine.token();
    const wallPart = works.length
      ? `${walkHTML({ short: true, wall: Mine.room.wall, label: "My wall", left: `<a href="#/hang">Hang another</a>`, bays: works.map((w, i) => ({ id: w.id, html: hung(w, { large: true, eager: i < 2, inRoom: true }) })) })}<div class="state" id="state" aria-live="polite"></div>
        <section class="panel"><h2>${esc(roomName())}</h2><p>${Mine.room.words ? esc(Mine.room.words) : "Give your room a name and a few words for the wall at its door."}</p>${Mine.room.wordsWaiting ? `<p class="quiet">Your new words are with the curator.</p>` : ""}<div class="row"><button class="btn ghost small" type="button" data-room>Name your room</button>${live ? `<button class="link" type="button" data-share-mine>Share it</button><a class="link" href="#/room/${esc(Mine.room.slug)}">See it as a visitor</a>` : ""}</div></section>`
      : `<section class="blank">${emptyFrame("")}</section><header class="head"><h1>This wall is yours.</h1><p>Hang something you made. It stays on this ${UI.here}, and only you can see it until you decide to show it.</p><div class="row" style="margin-top:20px"><a class="btn" href="#/hang">Hang a work</a></div></header>`;
    return {
      tab: "mine", title: "My wall",
      html: `${wallPart}
        ${keep.length || gone.length ? `<section class="sec"><h2>Works you saved</h2>${keep.length ? `<div class="strip">${keep.map((w) => hung(w)).join("")}</div>` : ""}${gone.map((id) => `<p class="lede">${esc(savedAs[id].title)} by ${esc(savedAs[id].maker)} is no longer on view.</p>`).join("")}</section>` : ""}
        ${pub ? `<section class="panel"><h2>Your key</h2><p>There’s no password. Your room opens with a secret link that lives on this ${UI.here}. Copy it somewhere safe, or open it on another device to look after your room from there.</p><div class="row"><button class="btn ghost small" type="button" data-key>Copy my key</button><button class="link" type="button" data-close>Close my room</button></div></section>` : ""}<div class="end-pad"></div>`,
      wake(el) {
        const box = el.querySelector("#state"); let w, i;
        const wk = works.length && walk(el.querySelector(".walk"), { start: at, onStand(bay, k) { i = k; at = bay.dataset.id; w = Mine.find(at); box.innerHTML = state(w, i, works.length); } });
        const click = async (e) => {
          const b = e.target.closest("button"); if (!b) return; const t = b.dataset;
          if (t.send) send(t.send);
          else if (t.down) down(Mine.find(t.down));
          else if (t.move) { const a = Mine.works, j = i + +t.move; [a[i], a[j]] = [a[j], a[i]]; await Mine.save(); if (pub) Api.order(a.filter((x) => x.sid).map((x) => x.sid), Mine.token()).then(() => Museum.forget(Mine.room.slug)).catch(() => {}); App.route(); }
          else if ("room" in t) room();
          else if ("shareMine" in t) App.share(roomName(), `${roomName()}, by ${Mine.room.maker}, in Vitrine`, App.roomLink(Mine.room.slug));
          else if ("key" in t) { const link = `${location.origin}/app/#/key/${Mine.token()}`; try { await navigator.clipboard.writeText(link); UI.toast("Key copied. Keep it to yourself"); } catch (x) { UI.sheet.open(`<h2>Your key</h2><p class="lede">Keep this link to yourself. Anyone who has it can change your room.</p><label class="field"><span>Link</span><input readonly value="${esc(link)}"></label><div class="row"><button class="btn small" type="button" data-shut>Done</button></div>`); } }
          else if ("close" in t) closeRoom();
        };
        el.addEventListener("click", click);
        return () => { el.removeEventListener("click", click); if (wk) wk.stop(); };
      },
    };
  }

  /* Asking for a place on public view */
  async function send(id) {
    const w = Mine.find(id); if (!w) return; const known = !!Mine.token(); let human = "", box = null;
    const again = w.sid && w.state !== "private"; // the museum still has the picture
    UI.sheet.open(`<h2>Show it to everyone</h2><p class="lede">“${esc(w.title)}” goes to the curator first. Once it’s approved, anyone can see it.</p>
      ${known ? "" : `${field("maker", "Your name on the wall", "", Mine.room.maker || w.maker, 60)}<div class="two">${field("title", "Room name", "Optional", Mine.room.title, 60)}${field("city", "City", "Optional", Mine.room.city, 60)}</div>${area("words", "A few words at the door", "Optional", Mine.room.words, 400)}`}
      <label class="tick"><input type="checkbox" name="own"><span>I made this myself, and nobody in the picture minds being seen.</span></label>
      <label class="tick"><input type="checkbox" name="age"><span>I’m 18 or older, or my parent or guardian is doing this with me. We’re fine with the <a href="../terms.html#rules" target="_blank" rel="noopener">house rules</a>.</span></label><div id="human" style="margin-top:16px"></div>
      <div class="row"><button class="btn" type="submit" data-wait="Sending…">Send to the curator</button><button class="link" type="button" data-shut>Not yet</button></div>`, async (f) => {
      if (!known) { const maker = f.get("maker").trim(); if (!maker) throw new Error("Add your name, or the name you work under."); Object.assign(Mine.room, { maker, title: f.get("title").trim(), city: f.get("city").trim(), words: f.get("words").trim() }); await Mine.save(); }
      if (!f.get("own") || !f.get("age")) throw new Error("Tick both boxes first, please.");
      const label = { title: w.title, year: w.year, made: w.made, size: w.size, words: w.words, frame: w.frame, mount: w.mount, w: w.w, h: w.h };
      try { await go(); } catch (e) { if (e.status !== 401 || !known) throw e; await Mine.shut(); UI.sheet.close(); UI.toast("Your old room was closed, so this opens a new one"); return send(id); }
      w.state = "waiting"; w.note = ""; at = id; await Mine.save(); UI.sheet.close(); App.go("#/mine"); UI.toast("Sent to the curator");
      async function go() {
        if (again) return Api.change(w.sid, label, Mine.token());
        const pics = await Store.get("pic:" + id), R = Mine.room;
        let got; try { got = await Api.send({ work: label, human, room: known ? undefined : { maker: R.maker, title: R.title || roomName(), city: R.city, words: R.words, wall: R.wall } }, pics, Mine.token()); } finally { if (box) box.again(); }
        if (got.room) Object.assign(R, { id: got.room.id, key: got.room.key, slug: got.room.slug }); w.sid = got.work.id;
      }
    });
    if (!known) box = Api.human(document.getElementById("human"), (t) => (human = t));
  }

  function down(w) {
    const out = w.sid && (w.state === "hung" || w.state === "waiting");
    UI.sheet.open(`<h2>Take it down?</h2><p class="lede">${out ? "You can take it off public view and keep it on your own wall, or delete it everywhere." : `This deletes the work and its label from this ${UI.here}.`}</p><div class="row">${out ? `<button class="btn" type="submit" name="how" value="off" data-wait="Taking it down…">Only off public view</button><button class="btn ghost" type="button" id="all">Delete it everywhere</button>` : `<button class="btn" type="submit" data-wait="Deleting…">Delete it</button>`}<button class="link" type="button" data-shut>Keep it</button></div>`, () => gone(!out));
    async function gone(all) {
      if (w.sid) { try { await Api.remove(w.sid, Mine.token()); } catch (e) { if (e.status !== 404) throw e; } Museum.forget(Mine.room.slug); }
      if (all) await Mine.drop(w.id); else { delete w.sid; w.state = "private"; w.note = ""; await Mine.save(); }
      UI.sheet.close(); UI.toast(all ? "Deleted" : "Off public view"); App.go("#/mine");
    }
    const all = document.getElementById("all"); if (all) all.addEventListener("click", () => gone(true).catch((e) => UI.sheet.oops(e.message)));
  }
  function room() {
    const R = Mine.room;
    UI.sheet.open(`<h2>Your room</h2>${field("title", "Name of the room", "", R.title || "", 60)}${field("maker", "Your name on the wall", "", R.maker, 60)}${field("city", "City", "Optional", R.city, 60)}${area("words", "A few words at the door", "Optional", R.words, 400)}${R.id ? `<p class="fine">New words are read by the curator before visitors see them.</p>` : ""}<div class="row"><button class="btn" type="submit" data-wait="Saving…">Save</button><button class="link" type="button" data-shut>Cancel</button></div>`, async (f) => {
      const next = { title: f.get("title").trim(), maker: f.get("maker").trim(), city: f.get("city").trim(), words: f.get("words").trim() }; if (!next.maker) throw new Error("Add your name, or the name you work under.");
      if (Mine.token()) { const got = await Api.saveRoom({ ...next, title: next.title || `${next.maker}’s room` }, Mine.token()); R.wordsWaiting = got.waiting; }
      Object.assign(R, next); await Mine.save(); UI.sheet.close(); UI.toast("Saved"); App.route();
    });
  }
  function closeRoom() {
    UI.sheet.open(`<h2>Close your room?</h2><p class="lede">Your room and every work in it come off public view, and their pictures are deleted from the museum. Your own wall on this ${UI.here} stays as it is.</p><div class="row"><button class="btn" type="submit" data-wait="Closing…">Close my room</button><button class="link" type="button" data-shut>Keep it open</button></div>`, async () => {
      await Api.closeRoom(Mine.token()); await Mine.shut(); UI.sheet.close(); UI.toast("Your room is closed"); App.route();
    });
  }

  // Opening your key on another phone brings the room and its works over.
  async function keyPage(key) {
    const got = await Api.mine(key), [id, secret] = key.split(".");
    return {
      tab: "mine", title: "Open my room", html: `<header class="head"><h1>Is this your room?</h1><p>${esc(got.room.title)}, by ${esc(got.room.maker)}. Opening it here lets this ${UI.here} change it.</p><div class="row" style="margin-top:22px"><button class="btn" type="button" id="open-it">Open my room here</button><a class="link" href="#/">Not now</a></div></header>`,
      wake(el) {
        el.querySelector("#open-it").addEventListener("click", async (e) => {
          const b = e.target; b.disabled = true; b.textContent = "Bringing it over…";
          try {
            const have = new Set(Mine.works.map((w) => w.sid)); Object.assign(Mine.room, { id, key: secret, slug: got.room.slug, maker: got.room.maker, title: got.room.title, city: got.room.city, words: got.room.words, wall: got.room.wall });
            for (const s of got.works) { if (have.has(s.id)) continue; const [l, small] = await Promise.all([Api.picture(s.id, "l", key), Api.picture(s.id, "s", key)]); await Mine.add({ id: "my" + s.id, sid: s.id, title: s.title, maker: got.room.maker, year: s.year, made: s.made, size: s.size, words: s.words, frame: s.frame, mount: s.mount, w: s.w, h: s.h, state: s.state, note: s.note, at: s.at }, { l, s: small }); }
            await Mine.save(); App.go("#/mine");
          } catch (x) { b.disabled = false; b.textContent = "Open my room here"; UI.toast(x.message); }
        });
      },
    };
  }
  return { page, send, keyPage };
})();
