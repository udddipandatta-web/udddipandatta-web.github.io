// Share pictures, one per page: node studio-src/og.mjs (needs Playwright and the site served at BASE)
import { createRequire } from "node:module";
import { projects } from "./projects.mjs";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8102/", OUT = new URL("../studio/og/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const F = `-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",Helvetica,Arial,sans-serif`;
const css = `*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#0a090c;color:#f7f6f2;font:600 25px/1.35 ${F};position:relative}h1{font:800 66px/.96 ${F};letter-spacing:-.05em;text-wrap:balance}
.t{position:absolute;left:56px;top:54px;bottom:50px;width:510px;display:flex;flex-direction:column;justify-content:space-between}.t p{margin-top:20px;color:#d6d4cf}.l{display:flex;gap:16px;align-items:center}
.b{position:absolute;inset:0;width:1200px;height:630px;object-fit:cover;object-position:100% 50%}body::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,9,12,.9),rgba(10,9,12,.5) 38%,rgba(10,9,12,0) 60%)}.t{z-index:1}`;
const logo = `<div class="l"><svg viewBox="185 380 710 320" height="44"><path fill="#f7f6f2" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>Finely Tossed</div>`;
const page = (pic, h, sub) => `<style>${css}</style><body>${pic}<div class="t"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${logo}</div>`;
const all = [["home", page(`<img class="b" src="${BASE}studio/art/hero-air.webp">`, "We build the software a business actually opens every day.")],
  ...projects.map((p) => [p.slug, page(`<img class="b" src="${BASE}studio/media/${p.key === "trilogy" ? p.poster : "s-" + p.key + ".webp"}">`, p.h1, p.note || p.name)])];
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1200, height: 630 } });
await g.goto(BASE + "terms/");
for (const [n, h] of all) { await g.setContent(h, { waitUntil: "load" }); await g.evaluate(() => document.fonts.ready); await g.screenshot({ path: `${OUT}${n}.jpg`, type: "jpeg", quality: 84 }); }
await b.close(); console.log(all.length, "share pictures");
