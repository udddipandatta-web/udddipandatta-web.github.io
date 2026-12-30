// Vitrine's background music. It starts by itself; browsers that insist on a tap first get it on the first tap or key anywhere.
// One small column of bars in the corner turns it off and on, and the choice is remembered. Web Audio loops it without a gap.
(function () {
  const b = document.getElementById("sound"); if (!b) return;
  const src = b.dataset.src, KEY = "vitrine:sound"; let on = true, ctx, gain, node, buf, t0 = 0, ducked = false;
  try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  const paint = () => { const live = on && ctx && ctx.state === "running" && !!node; b.classList.toggle("live", live); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Turn music off" : "Turn music on"); b.title = on ? "Music on" : "Music off"; };
  const level = (v, s) => { if (gain) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(v, ctx.currentTime, s); } };
  async function start() {
    if (!on) return;
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); ctx.onstatechange = paint; }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (!buf) { buf = fetch(src).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)); }
    let d; try { d = await buf; } catch (e) { buf = null; return; }
    if (!node) {
      node = ctx.createBufferSource(); node.buffer = d; node.loop = true; node.connect(gain);
      let at = 0; try { at = +sessionStorage.getItem(KEY + ":at") || 0; } catch (e) {}
      node.start(0, at % d.duration); t0 = ctx.currentTime - at;
    }
    if (on && !ducked) level(.55, 1.1);
    paint();
  }
  b.addEventListener("click", (e) => { e.stopPropagation(); on = !on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (x) {} if (on) start(); else { level(0, .15); setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 700); } paint(); });
  const first = (e) => { if (b.contains(e.target)) return; start(); if (ctx && ctx.state === "running") ["pointerup", "keydown", "touchend"].forEach((n) => removeEventListener(n, first, true)); };
  ["pointerup", "keydown", "touchend"].forEach((n) => addEventListener(n, first, true));
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
  addEventListener("pagehide", () => { if (node) try { sessionStorage.setItem(KEY + ":at", String(ctx.currentTime - t0)); } catch (e) {} });
  document.querySelectorAll("video").forEach((v) => { v.addEventListener("play", () => { ducked = true; level(0, .3); }); ["pause", "ended"].forEach((n) => v.addEventListener(n, () => { ducked = false; if (on) level(.55, .8); })); });
  paint(); if (on) start();
})();
