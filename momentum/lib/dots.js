// Dot-matrix money. Every character is a 5x7 grid of dots; when a number changes, only the dots that differ flip.
(function () {
  const G = {
    0: "01110 10001 10011 10101 11001 10001 01110", 1: "00100 01100 00100 00100 00100 00100 01110", 2: "01110 10001 00001 00110 01000 10000 11111",
    3: "11110 00001 00001 01110 00001 00001 11110", 4: "10010 10010 10010 11111 00010 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110",
    6: "01110 10000 11110 10001 10001 10001 01110", 7: "11111 00001 00010 00100 01000 01000 01000", 8: "01110 10001 10001 01110 10001 10001 01110",
    9: "01110 10001 10001 01111 00001 00001 01110", "₹": "11111 00010 11111 00010 11100 00100 00010", "$": "00100 01111 10100 01110 00101 11110 00100",
    "€": "00111 01000 11110 01000 11110 01000 00111", "£": "00110 01001 01000 11100 01000 01000 11111", "−": "00000 00000 00000 11111 00000 00000 00000",
    "/": "00001 00001 00010 00100 01000 10000 10000", "%": "11001 11001 00010 00100 01000 10011 10011", " ": "00000 00000 00000 00000 00000 00000 00000", ",": "00 00 00 00 00 01 10",
  };
  const prev = {};
  const cell = (ch) => (G[ch] || G[" "]).split(" ");
  // key: remembers what this spot showed last, so the change animates across re-renders
  function html(key, text) {
    const now = [...String(text)], old = [...(prev[key] || "")];
    while (old.length < now.length) old.unshift(" ");
    const from = old.slice(old.length - now.length);
    prev[key] = String(text);
    return `<span class="dots" role="img" aria-label="${text}">` + now.map((ch, i) => {
      const a = cell(ch), b = from[i] === undefined || (from[i] === ",") !== (ch === ",") ? null : cell(from[i]), w = a[0].length;
      let s = `<svg viewBox="0 0 ${w * 10} 70" style="--w:${w}" aria-hidden="true">`;
      a.forEach((row, y) => [...row].forEach((v, x) => {
        const was = b && b[y][x] === "1"; if (v === "0" && !was) return;
        s += `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="4.1" class="${was ? "on" : ""}" ${(v === "1") !== !!was ? `data-t="${v}" style="transition-delay:${(i * 34 + x * 14 + y * 18)}ms"` : ""}/>`;
      }));
      return s + "</svg>";
    }).join("") + "</span>";
  }
  function play(root) { requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll("circle[data-t]").forEach((c) => c.classList.toggle("on", c.dataset.t === "1")))); }
  function set(el, key, text) { if (prev[key] === String(text) && el.firstChild) return; el.innerHTML = html(key, text); play(el); }
  window.Dots = { html, play, set, forget: () => Object.keys(prev).forEach((k) => delete prev[k]) };
})();
