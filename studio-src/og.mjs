// Share pictures, one per page: node studio-src/og.mjs (needs Playwright and the site served at BASE)
import { createRequire } from "node:module";
import { projects } from "./projects.mjs";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8102/", OUT = new URL("../studio/og/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const key = (p) => ({ "trident-agra": "trident", "uddipan-cooks": "cooks", "fresh-cut-salon": "salon", "ganga-to-gomti": "ganga" })[p.slug] || p.slug;
const M = "studio/media/";
const css = `*{margin:0;box-sizing:border-box}@font-face{font-family:Y;src:url(${BASE}studio/fonts/young-serif.woff2)}@font-face{font-family:H;src:url(${BASE}studio/fonts/hanken.woff2);font-weight:100 900}
body{width:1200px;height:630px;overflow:hidden;background:#131215;color:#f7f6f2;font:600 26px/1.3 H;position:relative}h1{font:400 62px/1.05 Y;letter-spacing:-.02em;text-wrap:balance}
.t{position:absolute;left:60px;top:56px;bottom:52px;width:560px;display:flex;flex-direction:column;justify-content:space-between}.t p{margin-top:20px;color:#c3c1bc}.l{display:flex;gap:16px;align-items:center}.l img{height:44px}
.pan{position:absolute;right:-30px;top:-10px;width:650px}.d{position:absolute;left:680px;top:90px;height:640px;border-radius:10px 0 0 0}.m{position:absolute;right:110px;top:70px;width:330px;border-radius:34px;border:9px solid #37353b}.b{position:absolute;right:0;top:0;bottom:0;width:530px}.f{position:absolute;inset:0;width:1200px;height:630px;object-fit:cover}.on{background:linear-gradient(90deg,rgba(19,18,21,.92),rgba(19,18,21,.75) 46%,rgba(19,18,21,0) 72%);position:absolute;inset:0}`;
const logo = `<div class="l"><svg viewBox="185 380 710 320" height="44"><path fill="#f7f6f2" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>Finely Tossed</div>`;
const page = (pic, h, sub) => `<style>${css}</style><body>${pic}<div class="t"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${logo}</div>`;
const col = { green: "#087c55", coral: "#ff5d37", ink: "#1e1d21" };
const all = [["home", page(`<img class="pan" src="${BASE}studio/art/toss.webp">`, "We build the software a business actually opens every day.")],
  ...projects.map((p) => { const k = key(p), film = k === "godrej-trilogy" || k === "ganga";
    const pic = film ? `<img class="f" ${k === "ganga" ? 'style="transform:scale(1.3);transform-origin:60% 100%"' : ""} src="${BASE}${M}${p.poster}"><div class="on"></div>` : `<div class="b" style="background:${col[p.on]}"></div>` + (p.look === "phone" ? `<img class="m" src="${BASE}${M}${k}-m.webp">` : `<img class="d" src="${BASE}${M}${k}-d.webp">`);
    return [p.slug, page(pic, p.h1, p.note || p.name)]; })];
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1200, height: 630 } });
await g.goto(BASE + "terms/");
for (const [n, h] of all) { await g.setContent(h, { waitUntil: "load" }); await g.evaluate(() => document.fonts.ready); await g.screenshot({ path: `${OUT}${n}.jpg`, type: "jpeg", quality: 82 }); }
await b.close(); console.log(all.length, "share pictures");
