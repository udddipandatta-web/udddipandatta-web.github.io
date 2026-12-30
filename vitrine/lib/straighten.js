// Turns a photo taken at an angle into a flat picture, and saves it at two sizes. All of it happens on the phone.
(function () {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // Read a picked file the right way up, no larger than we need.
  function open(file, max = 2200) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * k, im.naturalHeight * k), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("That file couldn’t be opened as a picture. Try a JPG or PNG.")); };
      im.src = url;
    });
  }
  function turn(src) { const c = canvas(src.height, src.width), x = c.getContext("2d"); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); return c; }

  // The 3x3 map from the unit square to the four corners (top left, top right, bottom right, bottom left).
  function homography([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
  }
  function flatten(src, q, max = 1600) {
    let W = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, H = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
    const k = Math.min(1, max / Math.max(W, H)); W = Math.max(2, Math.round(W * k)); H = Math.max(2, Math.round(H * k));
    const [a, b, c, d, e, f, g, h] = homography(q), sw = src.width, sh = src.height;
    const from = src.getContext("2d").getImageData(0, 0, sw, sh).data, out = canvas(W, H), x2 = out.getContext("2d"), to = x2.createImageData(W, H), o = to.data;
    for (let y = 0, j = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++, j += 4) {
        const u = x / (W - 1), z = g * u + h * v + 1;
        const X = Math.min(sw - 1.001, Math.max(0, (a * u + b * v + c) / z)), Y = Math.min(sh - 1.001, Math.max(0, (d * u + e * v + f) / z));
        const xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi, p = (yi * sw + xi) * 4, p2 = p + sw * 4;
        for (let n = 0; n < 3; n++) o[j + n] = (from[p + n] * (1 - fx) + from[p + 4 + n] * fx) * (1 - fy) + (from[p2 + n] * (1 - fx) + from[p2 + 4 + n] * fx) * fy;
        o[j + 3] = 255;
      }
    }
    x2.putImageData(to, 0, 0); return out;
  }
  // A corner folded into the picture leaves nothing to flatten.
  function sound(q, w, h) {
    const tri = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    return q.every((p, i) => tri(q[(i + 3) % 4], p, q[(i + 1) % 4]) > w * h * 0.02);
  }
  const whole = (q, w, h) => [[0, 0], [w, 0], [w, h], [0, h]].every((c, i) => dist(c, q[i]) < Math.max(w, h) * 0.006);

  // Halve step by step, so fine lines survive the shrinking.
  function shrink(src, max) {
    const k = Math.min(1, max / Math.max(src.width, src.height)), W = Math.round(src.width * k), H = Math.round(src.height * k); let c = src;
    while (c.width > W * 2) { const n = canvas(c.width / 2, c.height / 2); const x = n.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, n.width, n.height); c = n; }
    const out = canvas(W, H), x = out.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.drawImage(c, 0, 0, W, H); return out;
  }
  const blob = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));
  async function pack(src, max, q, limit, types) {
    const c = shrink(src, max);
    for (const type of types) {
      let b = await blob(c, type, q); if (!b || b.type !== type) continue;
      for (let n = q - 0.08; b.size > limit && n > 0.4; n -= 0.08) b = await blob(c, type, n);
      return { blob: b, w: c.width, h: c.height };
    }
    throw new Error("This browser couldn’t save the picture.");
  }
  // The small one is always a JPEG, because that's what chat apps show beside a shared link.
  async function save(src) { const l = await pack(src, 1600, 0.84, 9e5, ["image/webp", "image/jpeg"]), s = await pack(src, 560, 0.8, 16e4, ["image/jpeg"]); return { l: l.blob, s: s.blob, w: l.w, h: l.h }; }
  window.Straighten = { open, turn, flatten, sound, whole, save };
})();
