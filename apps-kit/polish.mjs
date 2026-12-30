// node apps-kit/polish.mjs : writes lib/polish.css and lib/polish.js into the four apps and links them once from every page.
import { readFileSync as r, writeFileSync as w, existsSync } from "node:fs";
const root = new URL("../", import.meta.url).pathname;
for (const app of ["momentum", "vitrine", "folio", "shoebox"]) {
  w(`${root}${app}/lib/polish.css`, r(`${root}apps-kit/polish.css`, "utf8") + r(`${root}apps-kit/polish/${app}.css`, "utf8"));
  w(`${root}${app}/lib/polish.js`, r(`${root}apps-kit/polish.js`, "utf8"));
  for (const page of ["index.html", "privacy.html", "terms.html", "app/index.html"]) {
    const f = `${root}${app}/${page}`; if (!existsSync(f)) continue;
    let h = r(f, "utf8"); if (h.includes("lib/polish.css")) continue;
    const up = page.startsWith("app/") ? "../" : "";
    const i = h.lastIndexOf('<link rel="stylesheet"'), j = h.indexOf(">", i) + 1;
    h = h.slice(0, j) + `${h[j] === "\n" ? "\n" : ""}<link rel="stylesheet" href="${up}lib/polish.css">` + h.slice(j);
    const s = h.lastIndexOf(page.startsWith("app/") ? '<script src="app.js"' : '<script src="site.js"');
    if (s > 0) h = h.slice(0, s) + `<script src="${up}lib/polish.js"></script>\n` + h.slice(s);
    w(f, h);
  }
}
