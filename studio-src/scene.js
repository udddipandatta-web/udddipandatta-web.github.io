// The pan mid-toss. Models, UVs and light are baked in Blender (see blender/), so everything here is unlit and cheap.
import { WebGLRenderer, Scene, PerspectiveCamera, Group, MeshBasicMaterial, Vector3, Quaternion, Euler, CanvasTexture, SpriteMaterial, Sprite, SRGBColorSpace, DoubleSide } from "three";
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

  const scene = new Scene(), cam = new PerspectiveCamera(16, 1, 0.1, 200), rig = new Group();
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
    items.push({ name, g, p: POSE[name], q: new Quaternion().setFromEuler(new Euler(...POSE[name].slice(4))), slot: hero.querySelector(`[data-obj=${name}]`), hop: { y: 0, r: 0 }, hot: 0, seed: items.length * 1.7 });
  }
  const pan = items[0], flying = items.slice(1);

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
  let W = 1, H = 1, unit = 1, box = { x: 0, y: 0, u: 1 }, targets = [];
  const Z = 40;
  const toWorld = (px, py) => [(px - W / 2) * unit, (H / 2 - py) * unit];
  function measure() {
    const s = stage.getBoundingClientRect(); W = s.width; H = s.height;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.z = Z;
    // one world unit is always the same share of the art box
    const a = art.getBoundingClientRect();
    unit = 2 / a.width; cam.fov = (2 * Math.atan((H * unit) / 2 / Z) * 180) / Math.PI; cam.updateProjectionMatrix();
    const [bx, by] = toWorld(a.left - s.left + a.width / 2, a.top - s.top + a.height / 2); box = { x: bx, y: by };
    targets = flying.map((it) => { const r = it.slot.getBoundingClientRect(); const [tx, ty] = toWorld(r.left - s.left + r.width / 2, r.top - s.top + r.height / 2); return { x: tx, y: ty, s: (r.width * unit) / 1.62 }; });
  }

  let prog = 0, seen = true, mx = 0, my = 0, sx = 0, sy = 0;
  measure(); ScrollTrigger.refresh();
  const txt = hero.querySelector("#heroTxt"), chef = hero.querySelector("#heroChef"), pass = hero.querySelector("#pass");
  const mm = gsap.matchMedia();
  mm.add("(min-width: 861px)", () => {
    if (!document.documentElement.classList.contains("live")) return;
    const rows = pass.querySelectorAll("li"), h = pass.querySelector("h2");
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: hero, start: "top top", end: "bottom bottom", scrub: 0.5, onUpdate: (s) => (prog = clamp((s.progress - 0.06) / 0.72)) } });
    tl.to(txt, { y: () => -innerHeight * 0.5, clipPath: "inset(0% 0% 100% 0%)", duration: 0.26 }, 0.05)
      .to(chef, { y: -90, clipPath: "inset(0% 0% 100% 0%)", duration: 0.2 }, 0.06)
      .set([txt, chef], { visibility: "hidden" }, 0.32)
      .set(pass, { autoAlpha: 1 }, 0.3)
      .fromTo(h, { clipPath: "inset(0% 0% 100% 0%)", y: 60 }, { clipPath: "inset(0% 0% -20% 0%)", y: 0, duration: 0.22, ease: "power3.out" }, 0.3)
      .fromTo(rows, { clipPath: "inset(-200% 0% 100% 0%)" }, { clipPath: "inset(-200% 0% 0% 0%)", duration: 0.16, stagger: 0.02, ease: "power2.out" }, 0.5)
      .to({}, { duration: 0.12 });
    return () => gsap.set([txt, chef, pass, h, rows], { clearProps: "all" });
  });
  mm.add("(max-width: 860px)", () => {
    ScrollTrigger.create({ trigger: art, start: "top 18%", endTrigger: pass, end: "bottom 92%", scrub: true, onUpdate: (s) => (prog = s.progress) });
  });

  function toss() {
    const tl = gsap.timeline();
    tl.to(pan.hop, { y: -0.16, r: -0.16, duration: 0.2, ease: "power2.in" }).to(pan.hop, { y: 0.14, r: 0.22, duration: 0.16, ease: "power3.out" }).to(pan.hop, { y: 0, r: 0, duration: 0.9, ease: "elastic.out(1, .5)" });
    flying.forEach((it, i) => {
      const up = 0.42 + ((i * 7) % 5) * 0.09, d = 0.62 + up * 0.3;
      gsap.timeline({ delay: 0.24 + i * 0.022 }).to(it.hop, { y: up, duration: d, ease: "power2.out" }).to(it.hop, { y: 0, duration: d, ease: "power2.in" }).to(it.hop, { y: 0.05, duration: 0.18, ease: "power2.out", yoyo: true, repeat: 1 });
      gsap.fromTo(it.hop, { r: 0 }, { r: Math.PI * 2 * (i % 2 ? 1 : -1), duration: d * 2, delay: 0.24 + i * 0.022, ease: "power1.inOut", onComplete: () => (it.hop.r = 0) });
    });
  }
  const btn = hero.querySelector("#toss");
  btn.addEventListener("click", toss);
  document.querySelectorAll("[data-toss]").forEach((a) => a.addEventListener("click", () => setTimeout(toss, 1300)));
  pass.querySelectorAll("a").forEach((a) => {
    const it = flying.find((f) => a.contains(f.slot));
    const on = () => gsap.to(it, { hot: 1, duration: 0.5, ease: "back.out(2)" }), off = () => gsap.to(it, { hot: 0, duration: 0.5, ease: "power2.out" });
    a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", off); a.addEventListener("blur", off);
  });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } }, { passive: true });
  new IntersectionObserver((e) => (seen = e[0].isIntersecting)).observe(stage);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(measure, 80); }).observe(stage);

  const q0 = new Quaternion(), q1 = new Quaternion(), qa = new Quaternion(), e0 = new Euler(), up = new Vector3(0, 1, 0);
  function frame(t) {
    if (!seen) return;
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06;
    const calm = 1 - clamp(prog * 3);
    // the pan drops away once everything has left it
    const pe = ease(clamp(prog / 0.55));
    pan.g.position.set(box.x + pan.p[0] - sx * 0.05, box.y + pan.p[1] + pan.hop.y + Math.sin(t * 0.9) * 0.012 * calm - pe * 1.9, 0);
    pan.g.scale.setScalar(pan.p[3]); pan.g.rotation.set(sy * 0.1, sx * 0.16, pan.hop.r - pe * 0.7);
    pan.g.visible = pe < 0.999;
    flying.forEach((it, i) => {
      const p = it.p, to = targets[i], k = ease(clamp((prog - i * 0.022) / 0.76)), s = it.seed;
      const deep = 0.4 + p[2] * 2, near = 1 - k;
      const hx = box.x + p[0] + sx * 0.12 * deep + Math.sin(t * 0.5 + s) * 0.012, hy = box.y + p[1] - sy * 0.1 * deep + Math.sin(t * 0.8 + s) * 0.022 + it.hop.y;
      const arc = Math.sin(k * Math.PI) * 0.42;
      it.g.position.set(hx * near + to.x * k, hy * near + to.y * k + arc + it.hot * to.s * 0.16, p[2] * near + 0.3 * Math.sin(k * Math.PI));
      it.g.scale.setScalar((p[3] * near + to.s * k) * (1 + it.hot * 0.08));
      q0.copy(it.q); qa.setFromAxisAngle(up, it.hop.r + Math.sin(t * 0.6 + s) * 0.1 + sx * 0.5); q0.multiply(qa);
      e0.set(0.1, 0.32 + it.hot * -0.6 + sx * 0.25, 0); q1.setFromEuler(e0);
      it.g.quaternion.copy(q0).slerp(q1, k);
      if (k > 0 && k < 1) { qa.setFromAxisAngle(up, k * Math.PI * 2 * (i % 2 ? 1 : -1)); it.g.quaternion.multiply(qa); }
    });
    steam.forEach((o) => {
      const v = (o.t + t * 0.04) % 1, drift = wide.matches ? 1.35 : 0.25;
      o.s.position.set(box.x - 0.25 + o.k * 0.4 - v * v * drift + Math.sin(t * 0.35 + o.k * 9) * 0.06, box.y - 0.45 + v * 1.75, -1.2);
      o.s.scale.set(0.5 + v * 0.95, 0.9 + v * 0.9, 1); o.m.rotation = o.k * 0.3 + v * 0.7;
      o.m.opacity = Math.sin(v * Math.PI) * 0.4 * (1 - clamp(prog * 2.2));
    });
    renderer.render(scene, cam);
  }
  window.__toss = { frame, steam, set: (v) => { prog = v; }, renderer, stop: () => gsap.ticker.remove(tick) };
  const t0 = gsap.ticker.time, tick = (t) => frame(t - t0);
  frame(0);
  gsap.ticker.add(tick);
  canvas.addEventListener("webglcontextlost", () => { gsap.ticker.remove(tick); hero.classList.remove("is-gl"); });
  hero.classList.add("is-gl");
}
