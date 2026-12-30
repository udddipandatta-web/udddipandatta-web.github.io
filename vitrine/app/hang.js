// Hang a work: photo, frame, label, then up it goes.
window.Hang = (function () {
  const { esc, WALLS, FRAMES, MOUNTS, colour, still, hung, emptyFrame } = Wall;
  const STEPS = ["Photo", "Frame", "Label", "Hang"];
  let d = null, root, easel, body, busy = false;
  const fresh = () => ({ step: 0, src: null, quad: null, pics: null, url: "", w: 4, h: 5, frame: "gold", mount: 0, title: "", maker: Mine.room.maker, year: "", made: "", size: "", words: "", up: "", edit: "" });
  const asWork = () => ({ ...d, id: d.edit || "new", large: d.url, small: "" });

  function page(id) {
    return { tab: "hang", title: "Hang a work", html: `<section class="hanging"><div class="easel" id="easel"></div><div class="hang-body" id="hang-body"></div></section><input type="file" id="file" accept="image/*" hidden>`,
      wake(el) { root = el; easel = el.querySelector("#easel"); body = el.querySelector("#hang-body"); start(id); return () => { root = null; }; } };
  }
  async function start(id) {
    if (id && Mine.find(id)) { const w = Mine.find(id), v = await Mine.view(w); d = { ...fresh(), ...w, step: 1, url: v.large, edit: id, up: "" }; }
    else if (!d || d.up || d.edit) d = fresh();
    if (!root) return;
    easel.style.setProperty("--wall", colour(Mine.room.wall));
    root.querySelector("#file").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) take(f); });
    easel.addEventListener("dragover", (e) => { e.preventDefault(); easel.classList.add("over"); }); easel.addEventListener("dragleave", () => easel.classList.remove("over"));
    easel.addEventListener("drop", (e) => { e.preventDefault(); easel.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f && d.step === 0) take(f); });
    draw();
  }
  const choose = () => root.querySelector("#file").click();
  async function take(file) {
    if (busy) return; busy = true; const f = easel.querySelector(".empty-frame"); if (f) f.textContent = "Opening your photo…";
    try { d.src = await Straighten.open(file); d.quad = corners(); d.step = 0; draw(); } catch (e) { UI.toast(e.message); if (f) f.textContent = "Your work goes here"; }
    busy = false;
  }
  const corners = () => [[0, 0], [d.src.width, 0], [d.src.width, d.src.height], [0, d.src.height]];

  function draw() { if (!root) return; drawEasel(); drawBody(); if (innerWidth < 860) scrollTo({ top: 0, behavior: "instant" }); }
  function drawEasel() {
    easel.className = "easel" + (d.step === 0 && !d.src ? " drop" : "") + (d.step === 0 && d.src ? " straighten" : "") + (d.step === 2 ? " with-label" : "") + (d.step === 3 ? " last" : "") + (d.step === 3 && !d.up ? " dark" : "");
    if (d.step === 0) return d.src ? straighten() : ((easel.innerHTML = emptyFrame("Your work goes here")), (easel.onclick = choose));
    easel.onclick = null;
    easel.innerHTML = hung(asWork(), { link: false, large: true, eager: true, plaque: d.step >= 2 });
    if (d.step === 3 && !d.up) { easel.querySelector(".frame").style.transform = "translateY(-22px) scale(1.06)"; const p = easel.querySelector(".plaque"); if (p) p.style.opacity = 0; }
  }
  const trail = () => `<ol class="trail" aria-label="Steps">${STEPS.map((s, i) => `<li${i === d.step ? ' aria-current="step"' : ""}>${i < d.step && !d.up && !(d.edit && i === 0) ? `<button type="button" data-to="${i}">${s}</button>` : s}</li>`).join("")}</ol>`;
  const bar = (back, next, o = "") => `<div class="hang-bar">${back ? `<button class="btn ghost" type="button" data-do="${back[0]}">${back[1]}</button>` : ""}<button class="btn" type="button" data-do="${next[0]}" ${o}>${next[1]}</button></div>`;
  const opt = (kind, k, name, on, inner, style = "") => `<button class="opt" type="button" data-pick="${kind}" data-v="${k}" aria-pressed="${on}"><i style="${style}">${inner}</i>${esc(name)}</button>`;
  const field = (k, label, hint, max, extra = "") => `<label class="field"><span>${label}${hint ? ` <small>${hint}</small>` : ""}</span><input name="${k}" value="${esc(d[k])}" maxlength="${max}" autocomplete="off" ${extra}></label>`;

  let kind = "frame";
  const group = (k, name, opts, say) => `<div class="kind${k === kind ? " on" : ""}" data-group="${k}"><h2>${name}</h2><div class="opts">${opts.join("")}</div>${say ? `<p class="say">${say}</p>` : ""}</div>`;
  function drawBody() {
    const s = d.step, wall = `--wall:${colour(Mine.room.wall)}`;
    if (s === 0 && !d.src) body.innerHTML = `${trail()}<h1>Hang a work</h1><p class="lede">Take a photo of what you made, or choose one you already have. Stand straight in front of it, in daylight, with the flash off.</p><p class="lede quiet">It stays on this ${UI.here} until you decide to show it.</p>${bar(null, ["choose", "Choose a photo"])}`;
    else if (s === 0) body.innerHTML = `${trail()}<h1>Straighten it</h1><p class="lede">Drag the four corners to the edges of your work. To use the whole photo, leave them where they are.</p><div class="row" style="margin-top:14px"><button class="btn ghost small" type="button" data-do="turn">Turn it</button><button class="btn ghost small" type="button" data-do="whole">Whole photo</button><button class="link" type="button" data-do="choose">Another photo</button></div>${bar(null, ["flat", "Use this picture"])}`;
    else if (s === 1) body.innerHTML = `${trail()}<h1>Choose a frame</h1><div class="pickers"><div class="kinds" role="group" aria-label="What to change">${[["frame", "Frame"], ["mount", "Mount"], ["wall", "Wall"]].map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${n}</button>`).join("")}</div>
      ${group("frame", "Frame", Object.entries(FRAMES).map(([k, n]) => opt("frame", k, n, d.frame === k, `<span class="hung" data-frame="${k}" data-mount="0"><span class="frame"><span class="mount"></span></span></span>`, wall)))}
      ${group("mount", "Mount", MOUNTS.map((n, k) => opt("mount", k, n, d.mount === k, `<span style="position:absolute;inset:10px 22px;background:#5f7fae;border:${[0, 5, 11][k]}px solid #f6f2ea"></span>`, wall)))}
      ${group("wall", "Wall", Object.entries(WALLS).map(([k, [n, c]]) => opt("wall", k, n, Mine.room.wall === k, "", `--wall:${c}`)), "The colour is for your whole room.")}</div>${bar(d.edit ? ["leave", "Cancel"] : ["back", "Back"], ["next", "Write the label"])}`;
    else if (s === 2) body.innerHTML = `${trail()}<h1>Write the label</h1><form id="label-form" novalidate>${field("title", "Title", "", 80, "required")}${field("maker", "Made by", "Your name, or the one you work under", 60, "required")}<div class="two">${field("made", "Made of", "Optional", 80, 'placeholder="Oil on canvas"')}${field("year", "Year", "Optional", 20, `inputmode="numeric" placeholder="${new Date().getFullYear()}"`)}</div>${field("size", "Size", "Optional", 40, 'placeholder="40 × 60 cm"')}
      <label class="field"><span>About it <small id="left"></small></span><textarea name="words" maxlength="600" placeholder="How did it start? What should people look for?">${esc(d.words)}</textarea></label></form>${bar(["back", "Back"], ["next", d.edit ? "See it on the wall" : "To the wall"])}`;
    else if (!d.up) body.innerHTML = `${trail()}<h1>${d.edit ? "Put it back up" : "Ready to hang"}</h1><p class="lede">${d.edit ? (d.sid && d.state === "hung" ? "A new frame goes up right away. If you changed the words, the curator reads them before the work is on public view again." : d.sid ? "The curator will see the new label and frame." : "The new label and frame are saved to your wall.") : "It’s straight, framed and labelled. Up it goes."}</p>${bar(["back", "Back"], ["hang", d.edit ? "Save changes" : "Hang it"])}`;
    else body.innerHTML = `${trail()}<h1>It’s up.</h1><p class="lede">It hangs on your own wall now, and only you can see it. Would you like the museum to show it to everyone?</p><div class="row" style="margin-top:22px"><button class="btn" type="button" data-do="show">Show it to everyone</button><a class="link" href="#/mine">Keep it to myself for now</a></div>`;
    const f = body.querySelector("#label-form"); if (f) { count(); f.addEventListener("input", typed); f.addEventListener("submit", (e) => { e.preventDefault(); act("next"); }); }
    body.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.kind) { kind = b.dataset.kind; body.querySelectorAll("[data-kind]").forEach((x) => x.setAttribute("aria-pressed", x === b)); body.querySelectorAll("[data-group]").forEach((g) => g.classList.toggle("on", g.dataset.group === kind)); } else if (b.dataset.to) { d.step = +b.dataset.to; draw(); } else if (b.dataset.pick) pick(b); else if (b.dataset.do) act(b.dataset.do, b);
    };
  }
  const count = () => { const el = body.querySelector("#left"); if (el) el.textContent = d.words ? `${600 - d.words.length} left` : "Optional"; };
  function typed(e) {
    d[e.target.name] = e.target.value; count(); const o = e.target.parentElement.querySelector(".oops"); if (o) o.remove(); const p = easel.querySelector(".plaque"); if (!p) return;
    p.outerHTML = Wall.plaque(asWork(), { link: false });
  }
  function pick(b) {
    const { pick: kind, v } = b.dataset, fig = easel.querySelector(".hung");
    b.parentElement.querySelectorAll(".opt").forEach((x) => x.setAttribute("aria-pressed", x === b));
    if (kind === "wall") { Mine.room.wall = v; easel.style.setProperty("--wall", colour(v)); body.querySelectorAll('[data-pick="frame"] i,[data-pick="mount"] i').forEach((i) => i.style.setProperty("--wall", colour(v))); Mine.save(); if (Mine.token()) Api.saveRoom({ wall: v }, Mine.token()).catch(() => {}); return; }
    d[kind] = kind === "mount" ? +v : v; fig.dataset[kind] = v;
  }
  async function act(what, b) {
    if (what === "choose") return choose();
    if (what === "leave") return App.go("#/mine");
    if (what === "back") { d.step -= 1; return draw(); }
    if (what === "turn") { d.src = Straighten.turn(d.src); d.quad = corners(); return drawEasel(); }
    if (what === "whole") { d.quad = corners(); return drawEasel(); }
    if (what === "show") return MyWall.send(d.up);
    if (busy) return;
    if (what === "flat") {
      if (!Straighten.sound(d.quad, d.src.width, d.src.height)) return UI.toast("Drag the corners out so they go around your work");
      busy = true; b.disabled = true; b.textContent = "Straightening…"; await new Promise((r) => setTimeout(r, 40));
      try {
        const flat = Straighten.whole(d.quad, d.src.width, d.src.height) ? d.src : Straighten.flatten(d.src, d.quad), p = await Straighten.save(flat);
        if (d.url) URL.revokeObjectURL(d.url);
        d.pics = { l: p.l, s: p.s }; d.w = p.w; d.h = p.h; d.url = URL.createObjectURL(p.l); d.step = 1; busy = false; draw(); if (Math.max(p.w, p.h) < 700) UI.toast("This photo is small, so it may look soft up close");
      } catch (e) { busy = false; b.disabled = false; b.textContent = "Use this picture"; UI.toast(e.message); }
      return;
    }
    if (what === "next") {
      if (d.step === 2) {
        for (const [k, say] of [["title", "Give it a title. “Untitled” is fine, too."], ["maker", "Add your name, or the name you work under."]]) if (!d[k].trim()) { const i = body.querySelector(`[name=${k}]`); let o = i.parentElement.querySelector(".oops"); if (!o) { o = document.createElement("p"); o.className = "oops"; o.setAttribute("role", "alert"); i.after(o); } o.textContent = say; i.focus(); return; }
        ["title", "maker", "year", "made", "size", "words"].forEach((k) => (d[k] = d[k].trim())); if (!Mine.room.maker) Mine.room.maker = d.maker;
      }
      d.step += 1; return draw();
    }
    if (what === "hang") { busy = true; b.disabled = true; try { await up(); } catch (e) { b.disabled = false; UI.toast(e && e.name === "QuotaExceededError" ? `This ${UI.here} is out of space. Free some up and try again` : e.message); } busy = false; }
  }
  // The frame comes off your hands, touches the wall, settles, and then the lamp goes on.
  async function up() {
    const label = { title: d.title, maker: d.maker, year: d.year, made: d.made, size: d.size, words: d.words, frame: d.frame, mount: d.mount };
    if (d.edit) {
      const w = Mine.find(d.edit), resend = w.sid && w.state !== "private"; if (resend) { const got = await Api.change(w.sid, label, Mine.token()); w.state = got.state; w.note = ""; Museum.forget(Mine.room.slug); }
      Object.assign(w, label); await Mine.save();
    } else { d.up = "my" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await Mine.add({ id: d.up, ...label, w: d.w, h: d.h, state: "private", at: Date.now() }, d.pics); }
    const frame = easel.querySelector(".frame"), plaque = easel.querySelector(".plaque");
    if (!still) await frame.animate([{ transform: "translateY(-22px) scale(1.06)" }, { transform: "translateY(1px) scale(1) rotate(-.7deg)", offset: .52, easing: "ease-in-out" }, { transform: "translateY(0) scale(1) rotate(.35deg)", offset: .78, easing: "ease-in-out" }, { transform: "none" }], { duration: 1150, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" }).finished;
    frame.getAnimations().forEach((a) => a.cancel()); frame.style.transform = "";
    easel.classList.remove("dark"); if (plaque) { plaque.style.transition = "opacity .8s .35s"; plaque.style.opacity = 1; }
    if (navigator.vibrate) navigator.vibrate(12);
    await new Promise((r) => setTimeout(r, still ? 0 : 900));
    if (d.edit) { d = null; UI.toast("Saved"); return App.go("#/mine"); }
    drawBody();
  }

  /* Four corners you can drag, with a magnifier so your finger never hides the edge */
  function straighten() {
    easel.onclick = null; const box = easel.getBoundingClientRect(), pad = 34, k = Math.min((box.width - pad * 2) / d.src.width, (box.height - pad * 2) / d.src.height), W = d.src.width * k, H = d.src.height * k;
    easel.innerHTML = `<div class="straight"><div class="straight-in" style="width:${W}px;height:${H}px"><canvas></canvas><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path fill="#060d18" fill-opacity=".62" fill-rule="evenodd"/><polygon fill="none" stroke="#d9bd84" stroke-width="2"/></svg>${["Top left", "Top right", "Bottom right", "Bottom left"].map((n, i) => `<button class="corner" type="button" data-i="${i}" aria-label="${n} corner. Move it with the arrow keys."></button>`).join("")}</div><div class="loupe" aria-hidden="true"><canvas width="224" height="224"></canvas></div></div>`;
    const c = easel.querySelector(".straight-in canvas"), dpr = Math.min(2, devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; const cx = c.getContext("2d"); cx.imageSmoothingQuality = "high"; cx.drawImage(d.src, 0, 0, c.width, c.height);
    const path = easel.querySelector("path"), poly = easel.querySelector("polygon"), dots = [...easel.querySelectorAll(".corner")], loupe = easel.querySelector(".loupe"), lx = loupe.firstElementChild.getContext("2d");
    const paint = () => { const q = d.quad.map(([x, y]) => [x * k, y * k]), pts = q.map((p) => p.join(",")).join(" "); poly.setAttribute("points", pts); path.setAttribute("d", `M0 0H${W}V${H}H0Z M${q.map((p) => p.join(" ")).join("L")}Z`); dots.forEach((b, i) => { b.style.left = q[i][0] + "px"; b.style.top = q[i][1] + "px"; }); };
    const move = (i, x, y) => { d.quad[i] = [Math.max(0, Math.min(d.src.width, x)), Math.max(0, Math.min(d.src.height, y))]; paint(); };
    const peer = (i) => { const [x, y] = d.quad[i], r = 46 / k / 1.4; lx.fillStyle = "#060d18"; lx.fillRect(0, 0, 224, 224); lx.drawImage(d.src, x - r, y - r, r * 2, r * 2, 0, 0, 224, 224); const leftSide = x < d.src.width / 2; loupe.style.cssText = `top:12px;${leftSide ? "right" : "left"}:12px`; loupe.classList.add("on"); };
    dots.forEach((b, i) => {
      let off = null;
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); off = [d.quad[i][0] * k - e.clientX, d.quad[i][1] * k - e.clientY]; peer(i); });
      b.addEventListener("pointermove", (e) => { if (!off) return; move(i, (e.clientX + off[0]) / k, (e.clientY + off[1]) / k); peer(i); });
      const end = () => { off = null; loupe.classList.remove("on"); }; b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
      b.addEventListener("keydown", (e) => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!s) return; e.preventDefault(); const n = (e.shiftKey ? 10 : 2) / k; move(i, d.quad[i][0] + s[0] * n, d.quad[i][1] + s[1] * n); peer(i); clearTimeout(b.t); b.t = setTimeout(() => loupe.classList.remove("on"), 900); });
    });
    paint();
  }
  return { page };
})();
