// Runs before paint so dark mode never flashes white.
(function () {
  let t = null; try { t = localStorage.getItem("momentum:theme"); } catch (e) {}
  document.documentElement.dataset.theme = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
})();
