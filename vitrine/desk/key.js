// The curator's link carries the key once. After that it stays in this browser and out of the address bar.
(function () {
  const m = /^#k=([a-z0-9]{32,64})$/.exec(location.hash); let key = m ? m[1] : "";
  if (m) history.replaceState(null, "", location.pathname);
  try { if (key) localStorage.setItem("vitrine-desk", key); else key = localStorage.getItem("vitrine-desk") || ""; } catch (e) {}
  Desk.open(document.getElementById("main"), key);
  addEventListener("hashchange", () => location.reload());
})();
