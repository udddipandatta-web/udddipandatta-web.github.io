// Page geometry and clean-up, all in the browser.
(function () {
  // Find the page: the biggest bright region, then its four extreme corners.
  function detect(canvas) {
    const S = 220, k = S / Math.max(canvas.width, canvas.height), w = Math.max(1, Math.round(canvas.width * k)), h = Math.max(1, Math.round(canvas.height * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), hist = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) { const v = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0; L[i] = v; hist[v]++; }
    // Otsu threshold
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, th = 128;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
    let tl = null, tr = null, br = null, bl = null;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      if (L[y * w + X] <= th) continue;
      if (!tl || X + y < tl[0] + tl[1]) tl = [X, y];
      if (!br || X + y > br[0] + br[1]) br = [X, y];
      if (!tr || X - y > tr[0] - tr[1]) tr = [X, y];
      if (!bl || y - X > bl[1] - bl[0]) bl = [X, y];
    }
    if (!tl) return [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]];
    return [tl, tr, br, bl].map(([X, y]) => [X / w, y / h]);
  }

  // Solve the 3x3 homography mapping the unit square to quad q (pixel coords).
  function homography(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    return [x1 - x0 + g * x1, x3 - x0 + hh * x3, x0, y1 - y0 + g * y1, y3 - y0 + hh * y3, y0, g, hh];
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Flatten the quad (pixel corners tl,tr,br,bl) out of src canvas into a straight page.
  function warp(src, q, maxSide = 1500) {
    let W = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, H = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
    const k = Math.min(1, maxSide / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k);
    const [a, b, c, d, e, f, g, h] = homography(q);
    const sd = src.getContext("2d").getImageData(0, 0, src.width, src.height).data, sw = src.width, shh = src.height;
    const out = document.createElement("canvas"); out.width = W; out.height = H;
    const ctx = out.getContext("2d"), od = ctx.createImageData(W, H), o = od.data;
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const u = x / (W - 1), z = g * u + h * v + 1, X = (a * u + b * v + c) / z, Y = (d * u + e * v + f) / z;
        const xi = Math.min(X | 0, sw - 2), yi = Math.min(Y | 0, shh - 2), fx = Math.min(X - xi, 1), fy = Math.min(Y - yi, 1), j = (y * W + x) * 4;
        if (X < 0 || Y < 0 || X > sw - 1 || Y > shh - 1) { o[j] = o[j + 1] = o[j + 2] = 255; o[j + 3] = 255; continue; }
        const p = (yi * sw + xi) * 4, p2 = p + sw * 4;
        for (let ch = 0; ch < 3; ch++) o[j + ch] = (sd[p + ch] * (1 - fx) + sd[p + 4 + ch] * fx) * (1 - fy) + (sd[p2 + ch] * (1 - fx) + sd[p2 + 4 + ch] * fx) * fy;
        o[j + 3] = 255;
      }
    }
    ctx.putImageData(od, 0, 0);
    return out;
  }

  // Clean: lift the paper to white and deepen the ink. B&W: hard threshold. Original: untouched.
  function look(canvas, mode) {
    if (mode === "color") return canvas;
    const ctx = canvas.getContext("2d"), im = ctx.getImageData(0, 0, canvas.width, canvas.height), p = im.data, n = p.length / 4;
    const lum = new Uint8Array(n); const hist = new Array(256).fill(0);
    for (let i = 0; i < n; i++) { const v = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) | 0; lum[i] = v; hist[v]++; }
    let acc = 0, paper = 255; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.35) { paper = v; break; } }
    let ink = 0; acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { ink = v; break; } }
    const span = Math.max(30, paper - ink);
    for (let i = 0; i < n; i++) {
      let t = (lum[i] - ink) / span; t = Math.max(0, Math.min(1, t));
      if (mode === "bw") { const v = t > 0.62 ? 255 : 16; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; }
      else { t = t * t * (3 - 2 * t); t = Math.pow(t, 0.8); const v = 20 + t * 235; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; }
    }
    ctx.putImageData(im, 0, 0);
    return canvas;
  }

  function half(canvas, which) {
    const w = Math.floor(canvas.width / 2), c = document.createElement("canvas"); c.width = w; c.height = canvas.height;
    c.getContext("2d").drawImage(canvas, which ? canvas.width - w : 0, 0, w, canvas.height, 0, 0, w, canvas.height);
    return c;
  }

  // A minimal PDF: one JPEG per page.
  async function pdf(pages, title) {
    const enc = new TextEncoder(), parts = [], offs = [];
    let len = 0; const push = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const imgs = await Promise.all(pages.map(async (p) => { const r = await fetch(p.img); const b = new Uint8Array(await r.arrayBuffer()); const im = new Image(); im.src = p.img; await im.decode(); return { b, w: im.naturalWidth, h: im.naturalHeight }; }));
    const n = imgs.length, obj = (i, body) => { offs[i] = len; push(`${i} 0 obj\n`); body(); push(`\nendobj\n`); };
    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    obj(1, () => push(`<< /Type /Catalog /Pages 2 0 R >>`));
    obj(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${imgs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`));
    imgs.forEach((im, i) => {
      const pw = 432, ph = Math.round((pw * im.h) / im.w), P = 3 + i * 3, C = P + 1, I = P + 2, cs = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
      obj(P, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${I} 0 R >> >> /Contents ${C} 0 R >>`));
      obj(C, () => push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
      obj(I, () => { push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.b.length} >>\nstream\n`); push(im.b); push(`\nendstream`); });
    });
    const total = 3 + n * 3, xref = len;
    push(`xref\n0 ${total}\n0000000000 65535 f \n` + offs.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join(""));
    push(`trailer\n<< /Size ${total} /Root 1 0 R /Info << /Title (${title.replace(/[()\\]/g, "")}) /Producer (Folio) >> >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: "application/pdf" });
  }

  window.Scan = { detect, warp, look, half, pdf };
})();
