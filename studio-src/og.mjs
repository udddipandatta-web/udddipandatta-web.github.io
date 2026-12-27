// Share pictures, one per page: node studio-src/og.mjs (needs Playwright and the site served at BASE)
import { createRequire } from "node:module";
import { projects } from "./projects.mjs";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8102/", OUT = new URL("../studio/og/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const css = `*{margin:0;box-sizing:border-box}@font-face{font-family:Y;src:url(${BASE}studio/fonts/young-serif.woff2)}@font-face{font-family:H;src:url(${BASE}studio/fonts/hanken.woff2);font-weight:100 900}
body{width:1200px;height:630px;overflow:hidden;background:#f4f1ea;color:#17150f;font:600 25px/1.35 H;position:relative}h1{font:400 58px/1.05 Y;letter-spacing:-.02em;text-wrap:balance}
.t{position:absolute;left:56px;top:54px;bottom:50px;width:510px;display:flex;flex-direction:column;justify-content:space-between}.t p{margin-top:20px;color:#4d483d}.l{display:flex;gap:16px;align-items:center}
.pan{position:absolute;right:-6px;top:0;height:630px}.b{position:absolute;right:0;top:0;width:590px;height:630px;object-fit:cover}`;
const logo = `<div class="l"><svg viewBox="185 380 710 320" height="44"><path fill="#131215" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>Finely Tossed</div>`;
const page = (pic, h, sub) => `<style>${css}</style><body>${pic}<div class="t"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${logo}</div>`;
const all = [["home", page(`<img class="pan" src="${BASE}studio/art/toss.webp">`, "We build the software a business actually opens every day.")],
  ...projects.map((p) => [p.slug, page(`<img class="b" src="${BASE}studio/media/${p.key === "trilogy" ? p.poster : p.key + "-set.webp"}">`, p.h1, p.note || p.name)])];
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1200, height: 630 } });
await g.goto(BASE + "terms/");
for (const [n, h] of all) { await g.setContent(h, { waitUntil: "load" }); await g.evaluate(() => document.fonts.ready); await g.screenshot({ path: `${OUT}${n}.jpg`, type: "jpeg", quality: 84 }); }
await b.close(); console.log(all.length, "share pictures");
