// A tiny key and value store on this phone (IndexedDB). If the browser refuses to keep anything, it falls back to memory for this visit.
(function () {
  const DB = "ft-app", STORE = "kv", mem = new Map();
  let dbp, kept = true;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB + ":" + location.hostname + location.pathname.split("/")[1], 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, mode), q = fn(t.objectStore(STORE));
      t.oncomplete = () => res(q && q.result);
      t.onerror = t.onabort = () => rej(t.error);
    });
  }
  const safe = (work, spare) => work().catch((e) => { if (e && e.name === "QuotaExceededError") throw e; kept = false; return spare(); });
  window.Store = {
    get: (k) => (mem.has(k) ? Promise.resolve(mem.get(k)) : safe(() => tx("readonly", (s) => s.get(k)), () => undefined)),
    set: (k, v) => safe(() => tx("readwrite", (s) => s.put(v, k)), () => { mem.set(k, v); }),
    del: (k) => { mem.delete(k); return safe(() => tx("readwrite", (s) => s.delete(k)), () => {}); },
    kept: () => kept,
  };
})();
