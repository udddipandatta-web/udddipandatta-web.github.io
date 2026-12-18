// Hand-drawn garment sketches used for the sample wardrobe and the landing page.
// Each sketch is one silhouette plus a few fold lines, coloured in a single hue.
(function () {
  const S = {
    tee: {
      cat: "Tops",
      body: "M30 12 L42 7 Q50 14 58 7 L70 12 L88 28 L78 38 L72 33 L72 110 L28 110 L28 33 L22 38 L12 28 Z",
      lines: "M42 7 Q50 16 58 7 M28 33 L28 40 M72 33 L72 40 M38 60 Q40 80 37 104",
    },
    shirt: {
      cat: "Tops",
      body: "M30 12 L42 7 L50 15 L58 7 L70 12 L84 24 L92 78 L82 80 L72 36 L72 110 L28 110 L28 36 L18 80 L8 78 L16 24 Z",
      lines: "M42 7 L45 18 L50 15 L55 18 L58 7 M50 15 L50 110 M84 70 L91 69 M16 70 L9 69",
      dots: [[53, 30], [53, 48], [53, 66], [53, 84]],
    },
    knit: {
      cat: "Tops",
      body: "M32 12 L42 8 Q50 13 58 8 L68 12 L84 24 L91 82 L81 84 L72 38 L73 108 L27 108 L28 38 L19 84 L9 82 L16 24 Z",
      lines: "M42 8 Q50 17 58 8 M27 100 L73 100 M11 76 L89 76 M33 100 L33 108 M41 100 L41 108 M50 100 L50 108 M59 100 L59 108 M67 100 L67 108",
    },
    coat: {
      cat: "Layers",
      body: "M32 8 L44 4 L50 30 L56 4 L68 8 L84 20 L90 102 L80 103 L72 42 L74 116 L26 116 L28 42 L20 103 L10 102 L16 20 Z",
      lines: "M44 4 L39 22 L50 42 M56 4 L61 22 L50 42 M50 42 L50 116 M34 70 L42 70 M58 70 L66 70",
      dots: [[46, 56], [46, 72], [54, 56], [54, 72]],
    },
    trousers: {
      cat: "Bottoms",
      body: "M30 6 L70 6 L75 114 L56 114 L50 42 L44 114 L25 114 Z",
      lines: "M30 13 L70 13 M50 13 L50 42 M37 22 L36 110 M63 22 L64 110",
    },
    jeans: {
      cat: "Bottoms",
      body: "M30 6 L70 6 L74 114 L56 114 L50 40 L44 114 L26 114 Z",
      lines: "M30 13 L70 13 M50 13 L50 40 M33 15 Q38 26 46 22 M67 15 Q62 26 54 22 M28 104 L44 104 M56 104 L72 104",
    },
    skirt: {
      cat: "Bottoms",
      body: "M34 18 L66 18 L82 100 L18 100 Z",
      lines: "M34 25 L66 25 M42 25 L36 100 M58 25 L64 100 M50 25 L50 100",
    },
    dress: {
      cat: "Dresses",
      body: "M38 6 L44 6 Q50 15 56 6 L62 6 L65 36 L82 114 L18 114 L35 36 Z",
      lines: "M35 36 L65 36 M44 6 Q50 15 56 6 M42 36 L34 114 M58 36 L66 114",
    },
    sneaker: {
      cat: "Shoes",
      body: "M10 74 Q12 54 28 52 L42 50 Q52 61 70 65 L86 69 Q94 73 92 86 L10 86 Z",
      sole: "M10 86 L92 86 L91 93 Q50 96 11 93 Z",
      lines: "M40 54 L48 62 M36 56 L44 64 M32 58 L40 66 M20 74 L88 76",
    },
    boot: {
      cat: "Shoes",
      body: "M30 18 L54 18 L56 66 Q78 70 88 80 L88 88 L30 88 Z",
      sole: "M30 88 L88 88 L88 95 L30 95 Z",
      lines: "M30 26 L54 26 M48 30 L48 62",
    },
    loafer: {
      cat: "Shoes",
      body: "M8 80 Q10 64 26 62 L60 62 Q84 64 92 76 Q94 84 88 86 L8 86 Z",
      sole: "M8 86 L90 86 L89 92 L9 92 Z",
      lines: "M44 62 Q46 72 60 72 Q72 72 76 66 M52 68 L66 68",
    },
    bag: {
      cat: "Bags",
      body: "M20 48 L80 48 L86 106 L14 106 Z",
      lines: "M20 58 L80 58 M48 58 L48 66 L52 66 L52 58",
      strap: "M34 48 Q34 22 50 22 Q66 22 66 48",
    },
    tote: {
      cat: "Bags",
      body: "M18 40 L82 40 L78 110 L22 110 Z",
      lines: "M26 40 L26 110 M74 40 L74 110",
      strap: "M32 40 Q32 12 50 12 Q68 12 68 40",
    },
  };

  function svg(type, color, opts = {}) {
    const s = S[type] || S.tee;
    const dark = `color-mix(in oklab, ${color} 62%, #1a1410)`;
    const light = `color-mix(in oklab, ${color} 55%, #fffaf0)`;
    const sw = opts.stroke || 1.6;
    let o = `<svg viewBox="0 0 100 120" class="sk" aria-hidden="true" style="--c:${color}">`;
    if (s.strap) o += `<path d="${s.strap}" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
    o += `<path class="sk-body" d="${s.body}" fill="${color}" stroke="${dark}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    if (s.sole) o += `<path d="${s.sole}" fill="${light}" stroke="${dark}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    o += `<path d="${s.lines}" fill="none" stroke="${dark}" stroke-width="${sw * 0.75}" stroke-linecap="round" opacity=".55"/>`;
    (s.dots || []).forEach(([x, y]) => (o += `<circle cx="${x}" cy="${y}" r="1.6" fill="${dark}" opacity=".7"/>`));
    return o + "</svg>";
  }

  window.Garments = { types: S, svg, categoryOf: (t) => (S[t] ? S[t].cat : "Tops") };
})();
