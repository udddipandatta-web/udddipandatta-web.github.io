// The website: your work between Vermeer and Hokusai, a painting's way from the table to the wall, and the doors to the rooms.
(function () {
  const $ = (q) => document.querySelector(q), { hung, emptyFrame, door, doors, still } = Wall;
  const master = (id) => Museum.masters.works.find((w) => w.id === id), plates = Museum.first[0].works, plate = (id) => plates.find((w) => w.id === id);
  const near = (el, go, margin = "0px", at = 0) => { const io = new IntersectionObserver((es) => es.forEach((e) => go(e.isIntersecting)), { rootMargin: margin, threshold: at }); io.observe(el); };

  /* The middle frame. It's empty first, then the light goes down and comes up on somebody's work. */
  const three = $("#three");
  three.innerHTML = `${hung(master("pearl"), { large: true, eager: true })}<div class="yours" id="yours">${emptyFrame("").replace(/--r:\.8/, "--r:.75").replace(/<span class="empty-frame"><\/span>/, '<span class="blank-pic">Yours</span>').replace("</figure>", '<span class="plaque"><b>Your title here</b><span>Your name, 2026</span></span></figure>')}</div>${hung(master("wave"), { large: true, eager: true })}`;
  const yours = $("#yours"), rest = (ms) => new Promise((r) => setTimeout(r, ms));
  let seen = true, show = ["plate-phyllo", "plate-canape", "plate-thali", "plate-patisserie"].map(plate);
  near(yours, (on) => (seen = on));
  async function change(html) {
    const old = yours.lastElementChild, box = document.createElement("div"); box.innerHTML = html; const next = box.firstElementChild, im = next.querySelector("img");
    if (im) { try { await im.decode(); } catch (e) { return; } }
    old.classList.add("dark"); await rest(750);
    next.classList.add("dark", "off"); yours.append(next); next.getBoundingClientRect(); next.classList.remove("off"); old.classList.add("off"); await rest(720);
    old.remove(); next.classList.remove("dark");
  }
  async function cycle() {
    const blank = yours.innerHTML; await rest(2600);
    for (let i = 0; ; i = (i + 1) % (show.length + 1)) {
      while (!seen || document.hidden) await rest(400);
      await change(i === show.length ? blank : hung(show[i], { large: true, eager: true })); await rest(i === show.length ? 3000 : 5200);
    }
  }
  if (!still) cycle();
  $("#drawer-pic").innerHTML = hung(plate("plate-patisserie"), { large: true });

  /* From the table to the wall. Everything is worked out from one number, p, so it runs the same forwards and backwards. */
  const SHEET = [[0.19988, 0.31668], [0.74432, 0.24878], [0.92012, 0.80149], [0.13153, 0.86984]]; // where the painting's corners are in the photo
  const PHOTO = [1120, 1400], FLAT = [960, 1200], stage = $("#stage"), S = (c) => $(".st-" + c), says = [...document.querySelectorAll(".say")];
  const parts = Object.fromEntries(["wall", "photo", "pool", "lamp", "frame", "mount", "flat", "shade", "lines", "label"].map((k) => [k, S(k)])), poly = parts.lines.querySelector("polygon"), dots = parts.lines.querySelector("g"), sides = [...parts.frame.children];
  dots.innerHTML = '<circle r="11"/>'.repeat(4);
  const clamp = (v) => Math.min(1, Math.max(0, v)), part = (p, a, b) => clamp((p - a) / (b - a)), soft = (t) => t * t * t * (t * (6 * t - 15) + 10), out = (t) => 1 - Math.pow(1 - t, 3), mix = (a, b, t) => a + (b - a) * t;
  let g = null;
  function measure() {
    const W = stage.clientWidth, H = stage.clientHeight, big = innerWidth >= 860, h = Math.min(H * 0.92, (W * 0.92) / 0.8), w = h * 0.8, x = (W - w) / 2, y = (H - h) / 2;
    const ah = Math.min(H * (big ? 0.54 : 0.5), (W * 0.54) / 0.8), aw = ah * 0.8, fw = big ? 19 : 13, mw = Math.round(aw * 0.07), ax = (W - aw) / 2, ay = (H - ah) / 2 - (big ? 6 : 4);
    g = { W, H, x, y, w, h, ax, ay, aw, ah, fw, mw, quad: SHEET.map(([a, b]) => [x + a * w, y + b * h]), edge: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], flat: [[ax, ay], [ax + aw, ay], [ax + aw, ay + ah], [ax, ay + ah]] };
    const ox = ax - mw - fw, oy = ay - mw - fw, ow = aw + 2 * (mw + fw), oh = ah + 2 * (mw + fw); Object.assign(g, { ox, oy, ow, oh });
    const put = (el, l, t, a, b) => { el.style.left = l + "px"; el.style.top = t + "px"; if (a) el.style.width = a + "px"; if (b) el.style.height = b + "px"; };
    put(sides[0], ox, oy, ow, fw); put(sides[1], ox + ow - fw, oy, fw, oh); put(sides[2], ox, oy + oh - fw, ow, fw); put(sides[3], ox, oy, fw, oh);
    sides[0].style.clipPath = `polygon(0 0,100% 0,calc(100% - ${fw}px) 100%,${fw}px 100%)`; sides[1].style.clipPath = `polygon(0 ${fw}px,100% 0,100% 100%,0 calc(100% - ${fw}px))`; sides[2].style.clipPath = `polygon(${fw}px 0,calc(100% - ${fw}px) 0,100% 100%,0 100%)`; sides[3].style.clipPath = `polygon(0 0,100% ${fw}px,100% calc(100% - ${fw}px),0 100%)`;
    parts.frame.style.setProperty("--l", ox + "px"); parts.frame.style.setProperty("--t", oy + "px"); parts.frame.style.setProperty("--w", ow + "px"); parts.frame.style.setProperty("--h", oh + "px"); parts.frame.style.setProperty("--f", fw + "px");
    put(parts.shade, ox - 1, oy - 1, ow + 2, oh + 2); put(parts.label, ox, oy + oh + (big ? 26 : 18)); const lw = Math.min(150, ow * 0.44); put(parts.lamp, W / 2 - lw / 2, oy - 24, lw); put(parts.pool, W / 2 - ow * 0.95, oy - oh * 0.2, ow * 1.9, oh * 1.32);
    parts.photo.style.width = w + "px"; parts.photo.style.height = h + "px"; parts.flat.style.width = FLAT[0] + "px"; parts.flat.style.height = FLAT[1] + "px";
  }
  // The transform that lays a w by h picture onto any four corners.
  function onto([a, b, c, d], w, h) {
    const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], k = x1 * y2 - x2 * y1, m = (sx * y2 - x2 * sy) / k, n = (x1 * sy - sx * y1) / k;
    return `matrix3d(${[(b[0] - a[0] + m * b[0]) / w, (b[1] - a[1] + m * b[1]) / w, 0, m / w, (d[0] - a[0] + n * d[0]) / h, (d[1] - a[1] + n * d[1]) / h, 0, n / h, 0, 0, 1, 0, a[0], a[1], 0, 1].map((v) => +v.toFixed(8)).join()})`;
  }
  const STOPS = [0, 0.17, 0.43, 0.63, 0.8, 1.01];
  function draw(p) {
    if (!g) return; const el = parts, on = (e, v) => { e.style.opacity = v; e.style.visibility = v <= 0.001 ? "hidden" : "visible"; };
    says.forEach((s, i) => { const v = Math.min(i ? part(p, STOPS[i], STOPS[i] + 0.03) : 1, i < 4 ? 1 - part(p, STOPS[i + 1] - 0.035, STOPS[i + 1] - 0.005) : 1); if (!still) { on(s, v); s.style.transform = `translateY(${(p < STOPS[i] + 0.05 ? 1 - v : v - 1) * 14}px)`; } });
    const z = mix(1.05, 1, out(part(p, 0, 0.16))); el.photo.style.transform = `translate(${g.x - (g.w * (z - 1)) / 2}px,${g.y - (g.h * (z - 1)) / 2}px) scale(${z})`; on(el.photo, 1 - soft(part(p, 0.31, 0.4)));
    const turn = soft(part(p, 0.3, 0.42)), at = g.quad.map((q, i) => { const t = soft(part(p, 0.18 + i * 0.018, 0.225 + i * 0.018)); return [0, 1].map((k) => mix(mix(g.edge[i][k], q[k], t), g.flat[i][k], turn)); });
    poly.setAttribute("points", at.map((q) => q.join()).join(" ")); [...dots.children].forEach((c, i) => { c.setAttribute("cx", at[i][0]); c.setAttribute("cy", at[i][1]); }); on(el.lines, Math.min(part(p, 0.155, 0.18), 1 - part(p, 0.405, 0.435)));
    el.flat.style.transform = onto(at, ...FLAT); on(el.flat, p >= 0.299 ? 1 : 0);
    const light = soft(part(p, 0.86, 0.93)); on(el.wall, soft(part(p, 0.3, 0.43)) * mix(0.62, 1, light));
    const grow = soft(part(p, 0.445, 0.505)), mw = g.mw * grow; Object.assign(el.mount.style, { left: g.ax - mw + "px", top: g.ay - mw + "px", width: g.aw + 2 * mw + "px", height: g.ah + 2 * mw + "px" }); on(el.mount, p > 0.44 ? 1 : 0);
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, y], i) => { const t = part(p, 0.48 + i * 0.016, 0.55 + i * 0.016), far = (1 - out(t)) * 90; sides[i].style.transform = `translate(${x * far}px,${y * far}px)`; on(sides[i], part(t, 0, 0.5)); });
    el.frame.style.setProperty("--on", part(p, 0.59, 0.63)); on(el.shade, p > 0.6 ? 0.42 * part(p, 0.62, 0.66) * (1 - light) : 0);
    const tag = part(p, 0.65, 0.71); on(el.label, tag * mix(0.62, 1, light)); el.label.style.transform = `translateY(${(1 - out(tag)) * 26}px)`; el.label.lastElementChild.style.opacity = part(p, 0.69, 0.74);
    const lamp = part(p, 0.81, 0.86); on(el.lamp, lamp); el.lamp.style.transform = `translateY(${(1 - out(lamp)) * -34}px)`; el.lamp.style.setProperty("--glow", light); on(el.pool, light);
  }
  const now = { p: 0 }, moving = !still && window.gsap && window.ScrollTrigger;
  if (moving) document.documentElement.classList.add("go");
  const fit = () => { measure(); draw(moving ? now.p : 1); };
  fit(); addEventListener("resize", fit); if (document.fonts) document.fonts.ready.then(fit);
  if (moving) gsap.to(now, { p: 1, ease: "none", onUpdate: () => draw(now.p), scrollTrigger: { trigger: ".make", start: () => "top " + $(".nav").offsetHeight, end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });

  /* Rooms */
  const box = $("#doors"), five = ["pearl", "starry", "wave", "shakuntala", "monalisa"].map(master);
  const fill = (list) => { box.innerHTML = list.slice(0, 4).map((r) => door(r, r.works)).join("") + door(Museum.masters, five, { sub: "The permanent collection, 14 works" }) + door({ title: "Your room", wall: "oxblood" }, [], { href: "#/hang", sub: "Empty, and waiting for your first work" }); };
  fill(Museum.first); let end = doors(box);
  near(box, async function once(on) { if (!on || box.dataset.asked) return; box.dataset.asked = 1; const m = await Museum.rooms(); if (m.list.length > Museum.first.length) { fill(m.list); end(); end = doors(box); if (window.ScrollTrigger) ScrollTrigger.refresh(); } }, "900px");
  Museum.newest().then((ws) => { const theirs = ws.filter((w) => w.sent && w.w / w.h <= 0.95).slice(0, 4); if (theirs.length) show = [...theirs, ...show].slice(0, 6); }).catch(() => {});

  /* The last light comes on when you get there. */
  $("#space-frame").innerHTML = emptyFrame(""); const space = $("#space"); if (still) space.classList.remove("dark"); else near(space, (on) => space.classList.toggle("dark", !on), "0px", 0.45);
})();
