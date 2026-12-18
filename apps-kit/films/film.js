// Film helpers. Each film builds window.TL (a paused GSAP timeline); render.cjs seeks it frame by frame.
window.TL = gsap.timeline({ paused: true });
// Centre anything with .mid through GSAP (CSS translate and GSAP transforms do not mix).
document.addEventListener("DOMContentLoaded", () => gsap.set(".mid", { xPercent: -50, yPercent: -50 }));
// Split a caption's words (text nodes only, so inner markup survives).
function words(el) {
  if (typeof el === "string") el = document.querySelector(el);
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach((n) => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) frag.appendChild(document.createTextNode(w));
      else { const s = document.createElement("span"); s.className = "wd"; s.textContent = w; frag.appendChild(s); }
    });
    n.replaceWith(frag);
  });
  return el.querySelectorAll(".wd");
}
// Caption in at `at`, out at `out` (seconds).
function cap(sel, at, out, opts = {}) {
  const ws = words(sel);
  gsap.set(sel, { opacity: 1 });
  TL.fromTo(ws, { yPercent: 110, opacity: 0, rotate: opts.rot ?? 4 }, { yPercent: 0, opacity: 1, rotate: 0, duration: 0.8, ease: "expo.out", stagger: opts.stagger ?? 0.06 }, at);
  if (out != null) TL.to(ws, { yPercent: -60, opacity: 0, duration: 0.5, ease: "power2.in", stagger: 0.03 }, out);
}
// Phone screens are stacked <img class="scr">; show(imgs, i, at) cross-fades to the i-th one.
function show(imgs, i, at, d = 0.5) {
  imgs = [...imgs];
  TL.to(imgs[i], { opacity: 1, duration: d, ease: "power1.inOut" }, at);
  TL.to(imgs.filter((_, k) => k !== i), { opacity: 0, duration: d, ease: "power1.inOut" }, at);
}
function screens(phoneSel, names) {
  const sc = document.querySelector(phoneSel + " .screen");
  sc.insertAdjacentHTML("afterbegin", names.map((n, i) => `<img class="scr" src="screens/${n}.jpg" style="opacity:${i ? 0 : 1}" alt="">`).join(""));
  return sc.querySelectorAll("img.scr");
}
window.FILM_READY = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]).then(() => new Promise((r) => setTimeout(r, 300)));
