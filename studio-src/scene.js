// The pan mid-toss. Models, UVs and light are baked in Blender (see blender/), so everything here is unlit and cheap.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, MeshBasicMaterial, Vector3, Quaternion, Euler, CanvasTexture, SpriteMaterial, Sprite, SRGBColorSpace, DoubleSide, Mesh, CircleGeometry, Box3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

// where things hang, in units of half the art box: x, y, z, scale, rotation x y z
const POSE = {
  pan: [-0.27, -0.6, 0, 0.5, 0, 0, 0],
  bubble: [-0.62, 0.2, 0.1, 0.29, 0.1, 0.35, 0.16],
  qr: [0.08, 0.36, -0.1, 0.27, 0.05, -0.35, -0.14],
  coin: [-0.24, -0.1, 0.2, 0.25, 0.1, 0.55, 0.1],
  page: [0.6, -0.02, 0.1, 0.3, 0.25, -0.3, 0.2],
  painting: [-0.36, 0.7, -0.1, 0.25, 0.05, 0.4, 0.12],
  pad: [0.52, 0.72, 0, 0.27, 0.2, -0.35, -0.22],
  shoebox: [0.24, -0.16, 0.2, 0.2, 0, 0.3, -0.25],
  salon: [0.9, 0.38, -0.1, 0.2, 0, -0.45, 0.2],
  cooks: [-0.86, 0.56, 0, 0.2, 0, 0.45, -0.2],
  ganga: [0.1, 0.86, -0.1, 0.17, 0.1, 0.2, 0.3],
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const seg = (v, a, b) => clamp((v - a) / (b - a));
// falls, lands, gives one small hop
const land = (t) => (t < 0.72 ? (t / 0.72) ** 2 : 1 - Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.055);

export async function start({ gsap, ScrollTrigger, hero, wide }) {
  const stage = hero.querySelector("#stage"), canvas = hero.querySelector("#gl"), art = hero.querySelector("#art");
  const base = new URL("3d/", import.meta.url).href;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, wide.matches ? 1.75 : 1.5));
  const draco = new DRACOLoader().setDecoderPath(base), ktx = new KTX2Loader().detectSupport(renderer);
  ktx.init = function () {
    return (this.transcoderPending ||= fetch(base + "basis_transcoder.wasm").then((r) => r.arrayBuffer()).then((wasm) => this.workerPool.setWorkerCreator(() => {
      const w = new Worker(base + "ktx2-worker.js"), transcoderBinary = wasm.slice(0);
      w.postMessage({ type: "init", config: this.workerConfig, transcoderBinary }, [transcoderBinary]);
      return w;
    })));
  };
  const gltf = await new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx).loadAsync(base + "toss.glb");
  draco.dispose(); ktx.dispose();

  const scene = new Scene(), cam = new PerspectiveCamera(16, 1, 34, 46), rig = new Group();
  scene.add(rig);
  const items = [];
  for (const name of Object.keys(POSE)) {
    const src = gltf.scene.getObjectByName(name);
    if (!src) continue;
    const map = src.material.map; map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    src.material = new MeshBasicMaterial({ map, side: DoubleSide });
    src.position.set(0, 0, 0); src.rotation.set(0, 0, 0); src.scale.setScalar(1);
    const g = new Group(); g.add(src); rig.add(g);
    if (name === "pan") src.rotation.set(0.5, -0.42, 0.1, "YXZ");
    items.push({ name, g, p: POSE[name], q: new Quaternion().setFromEuler(new Euler(...POSE[name].slice(4))), slot: hero.querySelector(`[data-obj=${name}]`), hop: { y: 0, r: 0, z: 0 }, hot: 0, seed: items.length * 1.7 });
  }
  const pan = items[0], flying = items.slice(1);
  flying.forEach((it) => { const b = new Box3().setFromObject(it.g); it.low = -b.min.y; });

  // the soft shadow the food throws into the pan
  const dot = document.createElement("canvas"); dot.width = dot.height = 64;
  const dx = dot.getContext("2d"), dg = dx.createRadialGradient(32, 32, 2, 32, 32, 32);
  dg.addColorStop(0, "rgba(12,11,14,.95)"); dg.addColorStop(0.45, "rgba(12,11,14,.5)"); dg.addColorStop(1, "rgba(12,11,14,0)"); dx.fillStyle = dg; dx.fillRect(0, 0, 64, 64);
  const shade = new Mesh(new CircleGeometry(0.88, 40), new MeshBasicMaterial({ map: new CanvasTexture(dot), transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = 0.05; pan.g.children[0].add(shade);

  // steam, drawn once on a small canvas
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  // wisps: thin curling strands, each a run of soft dots
  for (let k = 0; k < 5; k++) {
    let px = 40 + Math.random() * 48, a = Math.random() * 6.3;
    for (let py = 122; py > 6; py -= 1.5) {
      px += Math.sin(py * 0.055 + a) * 0.95; const s = 3 + (122 - py) * 0.09, f = Math.sin((py / 128) * Math.PI) * 0.055;
      const g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, `rgba(247,246,242,${f})`); g.addColorStop(1, "rgba(247,246,242,0)"); x.fillStyle = g; x.fillRect(px - s, py - s, s * 2, s * 2);
    }
  }
  const tex = new CanvasTexture(c);
  const steam = Array.from({ length: wide.matches ? 26 : 12 }, (_, i) => { const m = new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }); const s = new Sprite(m); s.renderOrder = -1; scene.add(s); return { s, m, t: i / (wide.matches ? 26 : 12), k: Math.random() * 2 - 1 }; });

  // measure the page, so the objects follow the layout at any size
  let W = 1, H = 1, unit = 1, box = { x: 0, y: 0, u: 1 }, targets = [], roof = 2;
  const Z = 40;
  const toWorld = (px, py) => [(px - W / 2) * unit, (H / 2 - py) * unit];
  function measure() {
    const s = stage.getBoundingClientRect(); W = s.width; H = wide.matches ? s.height : art.getBoundingClientRect().bottom - s.top + 24;
    canvas.style.height = `${H}px`;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.z = Z;
    // one world unit is always the same share of the art box
    const a = art.getBoundingClientRect();
    unit = 2 / a.width; cam.fov = (2 * Math.atan((H * unit) / 2 / Z) * 180) / Math.PI; cam.updateProjectionMatrix();
    const [bx, by] = toWorld(a.left - s.left + a.width / 2, a.top - s.top + a.height / 2); box = { x: bx, y: by };
    // every object stands on the pass, so what lines up is its lowest point
    targets = flying.map((it) => { const r = it.slot.getBoundingClientRect(); const [tx, ty] = toWorld(r.left - s.left + r.width / 2, r.bottom - s.top); const k = (r.width * unit) / 1.62; return { x: tx, y: ty + it.low * k, s: k }; });
    roof = (H * unit) / 2 + 0.5;
  }

  let prog = 0, seen = true, mx = 0, my = 0, sx = 0, sy = 0;
  measure(); ScrollTrigger.refresh();
  const txt = hero.querySelector("#heroTxt"), story = hero.querySelector("#heroStory"), pass = hero.querySelector("#pass"), cap = hero.querySelector("#cap");
  const mm = gsap.matchMedia();
  let live = false;
  // Four beats: the headline, the catch (and the name), the flick, the landing.
  mm.add("(min-width: 861px)", () => {
    if (!document.documentElement.classList.contains("live")) return;
    live = true;
    const h = pass.querySelector("h2"), sub = pass.querySelector(".pass__s"), tabs = pass.querySelectorAll(".tab"), shelf = pass.querySelector(".shelf"), dots = pass.querySelectorAll(".under"), on = "inset(0% 0% -20% 0%)", off = "inset(0% 0% 100% 0%)";
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: 0.5, onUpdate: (s) => { prog = s.progress; canvas.style.zIndex = prog > 0.42 ? 3 : 1; } } });
    tl.fromTo(txt, { clipPath: on, y: 0 }, { y: -70, clipPath: off, duration: 0.12, ease: "power2.in" }, 0.03)
      .fromTo(cap, { clipPath: on }, { clipPath: off, duration: 0.07 }, 0.03)
      .set([txt, cap], { visibility: "hidden" }, 0.16)
      .fromTo(story, { clipPath: off, y: 70, visibility: "hidden" }, { clipPath: on, y: 0, visibility: "visible", duration: 0.1, ease: "power3.out" }, 0.13)
      .to(story, { clipPath: off, y: -70, duration: 0.09, ease: "power2.in" }, 0.39)
      .set(story, { visibility: "hidden" }, 0.49)
      .fromTo(shelf, { scaleX: 0 }, { scaleX: 1, duration: 0.09, ease: "power3.out" }, 0.43)
      .fromTo(dots, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.05, stagger: 0.018, ease: "power2.in" }, 0.54)
      .fromTo(tabs, { yPercent: -104 }, { yPercent: 0, duration: 0.07, stagger: 0.018, ease: "power3.out" }, 0.6)
      .fromTo(h, { clipPath: off, y: 60 }, { clipPath: on, y: 0, duration: 0.12, ease: "power3.out" }, 0.52)
      .fromTo(sub, { clipPath: off }, { clipPath: on, duration: 0.08 }, 0.62)
      .to({}, { duration: 0.06 }, 0.94);
    // Tab moves through the hero as if it were all on screen
    const to = (y) => window.__go(y);
    const into = () => prog < 0.9 && to(hero.offsetTop + hero.offsetHeight - innerHeight), back = () => prog > 0.02 && to(0);
    pass.addEventListener("focusin", into); txt.addEventListener("focusin", back);
    return () => { live = false; prog = 0; pass.removeEventListener("focusin", into); txt.removeEventListener("focusin", back); gsap.set([txt, story, pass, h, sub, cap, shelf, tabs, dots], { clearProps: "all" }); };
  });
  // on a phone the scene stays with the pan, and the pass below it fills by itself
  mm.add("(max-width: 860px)", () => { gsap.from(pass.querySelectorAll(".slot"), { yPercent: -115, duration: 0.8, stagger: 0.05, ease: "bounce.out", scrollTrigger: { trigger: pass, start: "top 78%" } }); });

  let busy = false;
  function toss(power = 1) {
    if (busy) return;
    busy = true; const k = (wide.matches ? 1 : 0.55) * power;
    gsap.timeline().to(pan.hop, { y: -0.16, r: -0.16, duration: 0.2, ease: "power2.in" }).to(pan.hop, { y: 0.14, r: 0.22, duration: 0.16, ease: "power3.out" }).to(pan.hop, { y: 0, r: 0, duration: 0.9, ease: "elastic.out(1, .5)" });
    flying.forEach((it, i) => {
      const up = (0.42 + ((i * 7) % 5) * 0.09) * k, d = 0.62 + up * 0.3, at = 0.24 + i * 0.022;
      gsap.timeline({ delay: at }).to(it.hop, { y: up, duration: d, ease: "power2.out" }).to(it.hop, { y: 0, duration: d, ease: "power2.in" }).to(it.hop, { y: 0.05, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 });
      // a coin can spin all the way round, the rest rock and keep their faces to you
      if (it.name === "coin") gsap.fromTo(it.hop, { r: 0 }, { r: Math.PI * 4, duration: d * 2, delay: at, ease: "power1.inOut", onComplete: () => (it.hop.r = 0) });
      else gsap.timeline({ delay: at }).to(it.hop, { r: i % 2 ? 0.8 : -0.8, z: i % 2 ? -0.5 : 0.5, duration: d * 0.8, ease: "power2.out" }).to(it.hop, { r: 0, z: 0, duration: d * 1.4, ease: "elastic.out(1, .6)" });
    });
    gsap.delayedCall(1.9, () => (busy = false));
  }
  hero.querySelector("#toss").addEventListener("click", () => toss());
  const grip = hero.querySelector("#grip");
  let from = null;
  grip.addEventListener("pointerenter", () => gsap.to(pan.hop, { r: 0.07, y: 0.03, duration: 0.4, ease: "back.out(2)" }));
  grip.addEventListener("pointerleave", () => { from = null; if (!busy) gsap.to(pan.hop, { r: 0, y: 0, duration: 0.5, ease: "power2.out" }); });
  grip.addEventListener("pointerdown", (e) => (from = { y: e.clientY, t: e.timeStamp }));
  grip.addEventListener("pointermove", (e) => { if (from && !busy && e.pointerType === "mouse") { pan.hop.y = clamp((from.y - e.clientY) / 500, -0.2, 0.2); } });
  grip.addEventListener("pointerup", (e) => { if (!from) return; const v = (from.y - e.clientY) / Math.max(40, e.timeStamp - from.t); from = null; toss(clamp(1 + v * 0.35, 1, 1.6)); });
  document.querySelectorAll("[data-toss]").forEach((a) => a.addEventListener("click", () => setTimeout(toss, 1300)));
  pass.querySelectorAll("a").forEach((a) => {
    const it = flying.find((f) => a.contains(f.slot));
    const on = () => gsap.to(it, { hot: 1, duration: 0.5, ease: "back.out(2)" }), off = () => gsap.to(it, { hot: 0, duration: 0.5, ease: "power2.out" });
    a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", off); a.addEventListener("blur", off);
  });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } }, { passive: true });
  new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe(canvas);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(measure, 80); }).observe(stage);

  const q0 = new Quaternion(), q1 = new Quaternion(), qa = new Quaternion(), e0 = new Euler(), up = new Vector3(0, 1, 0), front = new Vector3(0, 0, 1);
  function frame(t) {
    if (!seen) return;
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    const p0 = live ? prog : 0, calm = 1 - clamp(p0 * 6);
    const caught = ease(seg(p0, 0.05, 0.2)), dip = Math.sin(seg(p0, 0.12, 0.3) * Math.PI) * 0.12, flick = Math.sin(seg(p0, 0.27, 0.4) * Math.PI), gone = ease(seg(p0, 0.38, 0.54));
    pan.g.position.set(box.x + pan.p[0] - sx * 0.05, box.y + pan.p[1] + pan.hop.y + Math.sin(t * 0.9) * 0.012 * calm - dip + flick * 0.2 - gone * 2.4, 0);
    pan.g.scale.setScalar(pan.p[3]); pan.g.rotation.set(sy * 0.1, sx * 0.16, pan.hop.r - dip * 0.9 + flick * 0.34);
    pan.g.visible = gone < 0.999;
    let near = 0;
    flying.forEach((it, i) => {
      const p = it.p, to = targets[i], s = it.seed, deep = 0.4 + p[2] * 2;
      const fly = seg(p0, 0.3 + (i % 4) * 0.012, 0.45 + (i % 4) * 0.012), k = seg(p0, 0.47 + i * 0.018, 0.6 + i * 0.018);
      let x = box.x + p[0] + sx * 0.12 * deep + Math.sin(t * 0.5 + s) * 0.012, y = box.y + p[1] - sy * 0.1 * deep + Math.sin(t * 0.8 + s) * 0.022 + it.hop.y, z = p[2], sc = p[3];
      // caught: everything drops back into the pan
      const cx = box.x + pan.p[0] + (((i * 3) % 10) / 9 - 0.5) * 0.62, cy = box.y + pan.p[1] + 0.16 + ((i * 7) % 5) * 0.075 - dip + flick * 0.2;
      x += (cx - x) * caught; y += (cy - y) * caught; z += ((((i * 7) % 5) - 2) * -0.16 + 0.25 - z) * caught; sc *= 1 - caught * 0.12;
      // the flick: up and out of the top of the screen
      const out = 1 - (1 - fly) ** 2; y += (roof - y) * out; x += (to.x - x) * out * 0.35;
      near = Math.max(near, 1 - clamp((y - pan.g.position.y - 0.1) / 0.7));
      q0.copy(it.q); qa.setFromAxisAngle(up, it.hop.r + Math.sin(t * 0.6 + s) * 0.1 + sx * 0.5); q0.multiply(qa);
      if (it.hop.z || caught) { qa.setFromAxisAngle(front, (it.hop.z || 0) + caught * (i % 2 ? 0.4 : -0.4) * (1 - fly * 2)); q0.premultiply(qa); }
      if (k > 0) {
        // the landing: straight down onto the steel
        const f = land(k), top = roof + to.s; x = to.x; y = top + (to.y - top) * f + it.hot * to.s * 0.16; z = 0.1; sc = to.s * (1 + it.hot * 0.08);
        e0.set(0.06, 0.32 + it.hot * -0.6 + sx * 0.25, (1 - clamp(k / 0.8)) * (i % 2 ? 0.5 : -0.5)); it.g.quaternion.setFromEuler(e0);
      } else it.g.quaternion.copy(q0);
      it.g.visible = !(fly >= 1 && k <= 0);
      it.g.position.set(x, y, z); it.g.scale.setScalar(sc);
    });
    shade.material.opacity = 0.25 + near * 0.6;
    steam.forEach((o) => {
      // it leaves the middle of the pan and leans towards the headline
      const v = (o.t + t * 0.04) % 1, drift = wide.matches ? 1.3 : 0.25;
      o.s.position.set(pan.g.position.x + o.k * 0.26 - v * v * drift + Math.sin(t * 0.35 + o.k * 9) * 0.06, pan.g.position.y + 0.12 + v * 1.7, -1.2);
      o.s.scale.set(0.36 + v * 1.05, 0.7 + v * 1.05, 1); o.m.rotation = o.k * 0.3 + v * 0.7;
      o.m.opacity = Math.sin(Math.min(1, v * 1.15) * Math.PI) * 0.42 * (1 - gone);
    });
    renderer.render(scene, cam);
  }
  window.__toss = { frame, steam, set: (v) => { prog = v; }, renderer, stop: () => gsap.ticker.remove(tick) };
  const t0 = gsap.ticker.time, tick = (t) => frame(t - t0);
  frame(0);
  gsap.ticker.add(tick);
  canvas.addEventListener("webglcontextlost", () => { gsap.ticker.remove(tick); hero.classList.remove("is-gl"); });
  hero.classList.add("is-gl");
  // it tosses once by itself, so nobody has to guess that it can
  gsap.delayedCall(wide.matches ? 1.1 : 0.2, () => prog < 0.02 && scrollY < innerHeight * 0.4 && toss(0.9));
}
