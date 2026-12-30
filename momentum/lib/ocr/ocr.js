// On-device text recognition (Tesseract, self-hosted). Nothing is uploaded.
(function () {
  const base = new URL("./", document.currentScript.src).href;
  let wp = null;
  function worker(onProgress) {
    if (!wp) wp = Tesseract.createWorker("eng", 1, {
      workerPath: base + "worker.min.js",
      corePath: base + "core/tesseract-core-simd-lstm.wasm.js",
      langPath: base + "lang",
      workerBlobURL: false,
      logger: (m) => OCR.onProgress && OCR.onProgress(m),
    });
    return wp;
  }
  window.OCR = {
    onProgress: null,
    async read(image) {
      const w = await worker();
      const { data } = await w.recognize(image);
      return (data.text || "").replace(/\n{3,}/g, "\n\n").trim();
    },
  };
})();
