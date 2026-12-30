// The small message at the bottom, and the sheet that slides up for questions.
window.UI = (function () {
  const toastEl = document.getElementById("toast"), sheetEl = document.getElementById("sheet");
  function toast(t) { toastEl.textContent = t; toastEl.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("on"), 2600); }
  const sheet = {
    open(html, onSubmit) {
      sheetEl.innerHTML = `<form class="sheet-body" novalidate>${html}</form>`; if (!sheetEl.open) sheetEl.showModal(); sheetEl.scrollTop = 0;
      const form = sheetEl.firstElementChild, first = form.querySelector("h2"); if (first) { first.tabIndex = -1; first.style.outline = "0"; first.focus(); }
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); if (!onSubmit || form.dataset.busy) return;
        const go = form.querySelector("[type=submit]"), said = go && go.textContent, old = form.querySelector(".oops"); if (old) old.remove();
        form.dataset.busy = "1"; if (go) { go.disabled = true; if (go.dataset.wait) go.textContent = go.dataset.wait; }
        try { await onSubmit(new FormData(form), form); } catch (err) { sheet.oops(err.message, form); }
        delete form.dataset.busy; if (go && go.isConnected) { go.disabled = false; go.textContent = said; }
      });
    },
    oops(text, form) { form = form || sheetEl.firstElementChild; if (!form.isConnected) return toast(text); const p = document.createElement("p"); p.className = "oops"; p.setAttribute("role", "alert"); p.textContent = text; const row = form.querySelector(":scope > .row:last-of-type"); form.insertBefore(p, row); row.scrollIntoView({ block: "nearest", behavior: "smooth" }); },
    close() { if (sheetEl.open) sheetEl.close(); },
  };
  sheetEl.addEventListener("click", (e) => { if (e.target === sheetEl || e.target.closest("[data-shut]")) sheet.close(); });
  // What to call the thing in front of you.
  const here = !matchMedia("(pointer:coarse)").matches ? "computer" : Math.min(screen.width, screen.height) > 700 ? "tablet" : "phone";
  return { toast, sheet, here };
})();
