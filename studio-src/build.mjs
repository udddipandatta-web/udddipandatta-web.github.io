// Builds the Finely Tossed studio site into the repo root: node studio-src/build.mjs
// LINKS="" (or any address) changes what the site's own links point at; the default is the live address.
import { projects, slots, courses } from "./projects.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUT || join(here, "..");
const SITE = "https://finelytossed.com/";
const LINKS = process.env.LINKS ?? SITE;
const EMAIL = "Uddipan@finelytossed.com", BACKUP = "udddipandatta@gmail.com";
const mail = (a, q = "") => `mailto:${a}${q}`;
const IG = "https://www.instagram.com/finely_tossed";
const LINKEDIN = "https://www.linkedin.com/in/uddipandatta-694a212a2";
// Fill this in (country code first, digits only) and every WhatsApp button appears.
const WHATSAPP = process.env.WHATSAPP || "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const by = Object.fromEntries(projects.map((p) => [p.slug, p]));
const words = (s) => s.split(" ").map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
const secs = (n) => (n > 59 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : `${n} s`);
const logo = (light) => `<svg class="mark" viewBox="185 380 710 320" aria-hidden="true"><path fill="${light ? "currentColor" : "#131215"}" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>`;
const icon = { play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>`, pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>` };

/* the colour is a clock: every page and every visit joins it where it is */
const early = `document.documentElement.classList.add("js");try{if(localStorage.getItem("light"))document.documentElement.dataset.theme="light"}catch(e){}document.documentElement.style.setProperty("--clock",-(Date.now()%180000)+"ms");addEventListener("pagereveal",function(e){var n=self.navigation&&navigation.activation,h=document.documentElement;if(!e.viewTransition||!n||!n.from||!n.from.url)return;var w=function(u){return/\\/work\\//.test(u)},b=n.navigationType==="traverse"?n.entry.index<n.from.index:w(n.from.url)&&!w(n.entry.url);h.dataset.go=b?"back":"on";setTimeout(function(){delete h.dataset.go},1300)})`;
const csp = `default-src 'self'; script-src 'self' 'sha256-${createHash("sha256").update(early).digest("base64")}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests`;

const head = ({ title, desc, path, r, ld, search, og = "home", ogAlt = "A steel pan tossing a chat bubble, a QR card, a coin and a book, beside the words We build the software a business actually opens every day", index = true, pre = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="Content-Security-Policy" content="${csp}" />
<meta name="referrer" content="strict-origin-when-cross-origin" />
<title>${esc(title)}</title>
<meta name="claude:search" content="${esc(search || desc)}" />
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE}${path}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Finely Tossed" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE}${path}" />
<meta property="og:image" content="${SITE}studio/og/${og}.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${esc(ogAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#0d0b0a" />
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml" />
${pre}${index ? "" : '<meta name="robots" content="noindex" />\n'}<link rel="stylesheet" href="${r}studio/site.css" />
<script>${early}</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>`;

// the pan you can press: a rendered steel pan, its words lie in it
const skillet = (r, t) => `<span class="skillet__p" aria-hidden="true"><img src="${r}studio/art/toss.webp" alt="" width="900" height="396" decoding="async" /><span class="skillet__t">${t}</span></span><span class="skillet__s" aria-hidden="true"><i></i><i></i><i></i></span>`;
// the same pan from above, behind a project's title. Its handle goes right, then left, down the page.
const hob = (r, cls = "", lazy = true) => `<span class="hob${cls}" aria-hidden="true">${["", "-l"].map((l) => `<img class="t-${l ? "l" : "d"}" src="${r}studio/art/hob${l}.webp" srcset="${r}studio/art/hob${l}-800.webp 800w, ${r}studio/art/hob${l}.webp 1500w" sizes="(max-width: 860px) 150vw, 62vw" alt="" width="1500" height="1905" ${lazy || l ? 'loading="lazy" ' : ""}decoding="async" />`).join("")}</span>`;
const sections = [["films", "Films"], ["services", "Services"], ["work", "Work"], ["process", "Process"], ["founder", "Founder"], ["contact", "Contact"]];
const header = (home, back = "#work") => { const h = home ? "" : LINKS || "../../"; return `<a class="skip" href="#main">Skip to the content</a>
<header class="nav" id="nav">
  ${home ? "" : `<a class="back" href="${h}${back}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7M8 12h12"/></svg>Back</a>`}
  <a class="nav__home" href="${home ? "#top" : h}" aria-label="Finely Tossed, home">${logo(true)}<span>Finely Tossed</span></a>
  <nav class="nav__links" aria-label="Sections">${sections.slice(0, 5).map(([id, t]) => `<a href="${h}#${id}">${t}</a>`).join("")}</nav>
  <a class="btn btn--cu nav__cta" href="${h}#contact">Start a project</a>
  <button class="nav__menu" id="menuBtn" type="button" aria-haspopup="dialog" aria-controls="menu"><i aria-hidden="true"></i>Menu</button>
</header>
<dialog class="over" id="menu" aria-label="Menu">
  <div class="over__bar"><a class="nav__home" href="${home ? "#top" : h}" aria-label="Finely Tossed, home">${logo(true)}<span>Finely Tossed</span></a><button class="nav__menu nav__menu--x" id="menuX" type="button">Close</button></div>
  <nav aria-label="Main"><ol>${sections.map(([id, t]) => `<li><a href="${h}#${id}">${t}</a></li>`).join("")}</ol></nav>
  <p class="over__foot"><a class="lnk" href="${mail(EMAIL)}">${EMAIL}</a><a class="lnk" href="${IG}" target="_blank" rel="noopener">@finely_tossed</a></p>
</dialog>`; };

const footer = (r, home) => { const h = home ? "" : LINKS || r, l = LINKS || r; return `<footer class="foot">
  <div class="foot__steel" id="steel"><noscript><img src="${r}studio/art/ft.webp" alt="The Finely Tossed mark in brushed steel, with a coral and a green slash" /></noscript><video id="ftA" data-lit data-src="${r}studio/art/ft.mp4" data-small="${r}studio/art/ft-m.mp4" data-poster="${r}studio/art/ft.webp" width="1296" height="594" muted playsinline preload="none" aria-label="The Finely Tossed mark in brushed steel, with a coral and a green slash, makes a slow full turn, rests facing you while steam rises around it, and turns again"></video><video id="ftB" data-lit data-src="${r}studio/art/ft-steam.mp4" data-small="${r}studio/art/ft-steam-m.mp4" width="1296" height="594" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>
  <p class="word word--foot" aria-hidden="true"><span class="word__l">Finely</span> <span class="word__l">Tossed<i>.</i></span></p>
  <div class="foot__row">
    <p class="foot__name">Finely Tossed<br /><span>App studio, India, since 2019</span></p>
    <ul>
      <li><a href="${mail(EMAIL)}">${EMAIL}</a></li>
      <li><a href="${mail(BACKUP)}">${BACKUP}</a> <span>(backup)</span></li>
      ${WHATSAPP ? `<li><a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
    </ul>
    <ul>
      <li><a href="${IG}" target="_blank" rel="noopener">Instagram @finely_tossed</a></li>
      <li><a href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a></li>
    </ul>
    <ul>
      <li><a href="${h}#work">All the work</a></li>
      <li><a href="${l}privacy/">Privacy</a></li>
      <li><a href="${l}terms/">Terms</a></li>
    </ul>
    <p class="foot__c">© 2026 Finely Tossed</p>
  </div>
</footer>`; };

const org = { "@type": "Organization", "@id": SITE + "#studio", name: "Finely Tossed", url: SITE, logo: SITE + "studio/logo.png", foundingDate: "2019", areaServed: "IN", email: EMAIL, sameAs: [IG], description: "App studio in India. Apps, websites, automations, launch films and games.", founder: { "@id": SITE + "#founder" } };
const person = { "@type": "Person", "@id": SITE + "#founder", name: "Uddipan Datta", jobTitle: "Founder, Finely Tossed", knowsLanguage: ["English", "Hindi", "Bengali"], worksFor: [{ "@id": SITE + "#studio" }, { "@type": "Organization", name: "The Oberoi Group" }], sameAs: [LINKEDIN, "https://cooks.finelytossed.com"] };

const A = "studio/media/";
const film = (p, r = "") => `data-film="${r}${A}${p.film}" data-poster="${r}${A}${p.poster}" data-title="${esc(p.name)}"${p.note ? ` data-note="${esc(p.note)}"` : ""}${p.sound ? "" : " data-mute"}`;
const loop = (p, r, alt) => `<noscript><img src="${r}${A}${p.poster}" alt="${esc(alt)}" /></noscript><video class="loop" data-src="${r}${A}${p.loop}" data-poster="${r}${A}${p.poster}" muted loop playsinline preload="none" aria-label="${esc(alt)}"></video>`;
const set = (p, r, sizes, extra = 'loading="lazy"', alt = "") => p.key === "trilogy" ? `<img src="${r}${A}trilogy.webp" alt="${esc(alt)}" width="1440" height="810" ${extra} decoding="async" />` : scene(p.key, r, sizes, extra, alt);
// every scene was photographed twice, at night and by day on beige paper. The page shows the one that matches the light.
const shot = (f, r, sizes, extra, alt, side) => `<img class="t-${side ? "l" : "d"}" ${f[0] === "o" ? `src="${r}${A}${f}${side}.webp"` : `src="${r}${A}${f}${side}.webp" srcset="${r}${A}${f}${side}-960.webp 960w, ${r}${A}${f}${side}.webp 1920w" sizes="${sizes}"`} alt="${esc(alt)}" width="${f[0] === "o" ? 1280 : 1920}" height="${f[0] === "o" ? 720 : 1080}" ${side ? 'loading="lazy"' : extra} decoding="async" />`;
const scene = (k, r, sizes, extra = 'loading="lazy"', alt = "") => ["", "-l"].map((side) => shot((r && CLIP.includes(k) ? "o-" : "s-") + k, r, sizes, extra, alt, side)).join("");

// every project gets a screen of its own
const CLIP = ["salon", "cooks", "ganga"];
const card = (p) => `<li class="card" id="w-${p.key}" data-k="${p.key}" data-cats="${p.cats.join(" ")}">
  <div class="card__pic" data-label="Open">${p.key === "trilogy" ? loop(p, "", "Clips from the Godrej Trilogy concept film, no sound") : set(p, "", "(max-width: 860px) 160vw, 100vw")}${CLIP.includes(p.key) ? `<video class="card__v" data-lit data-src="${A}c-${p.key}.mp4" width="1280" height="720" muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video>` : ""}</div>
  ${hob("")}
  <div class="card__txt">
    <span class="tag tag--${p.tag.split(" ")[0].toLowerCase()}">${p.tag}</span>
    <h3><a href="${LINKS}work/${p.slug}/">${esc(p.short || p.name)}</a></h3>
    <p>${esc(p.line)}${p.note ? ` <strong>${esc(p.note)}</strong>` : ""}</p>
    <p class="card__go">${p.live ? `<a class="btn btn--cu" href="${p.live}" target="_blank" rel="noopener">Open it<span class="sr">, ${esc(p.name)}</span></a>` : `<button class="btn btn--cu" type="button" ${film(p)}>Watch with sound</button>`}<a class="btn btn--line" href="${LINKS}work/${p.slug}/">How we made it<span class="sr">, ${esc(p.name)}</span></a></p>
    ${p.live ? `<p class="card__more"><a class="lnk" href="${p.live}" target="_blank" rel="noopener">${p.live.replace("https://", "")}</a>${p.film ? `<button class="lnk" type="button" ${film(p)}>Watch the film, ${secs(p.secs)}<span class="sr">, ${esc(p.name)}</span></button>` : ""}</p>` : ""}
  </div>
</li>`;

const proof = ([kind, to, t]) => kind === "film" ? `<button class="lnk" type="button" ${film(by[to])}>${esc(t)}<span class="sr">, play the film</span></button>` : kind === "toss" ? `<a class="skillet skillet--s" href="${to}" data-toss aria-label="${esc(t)}">${skillet("", esc(t))}</a>` : `<a class="lnk" href="${kind === "live" ? by[to].live : to}" target="_blank" rel="noopener">${esc(t)}</a>`;

const steps = [
  ["01", "We visit", "We sit where the work happens, at the pass, the front desk or the filing cabinet, and watch how the day actually runs.", "Seen"],
  ["02", "We draft", "You get a working preview on your own phone. Tap it, break it, tell us what's wrong.", "Tasted"],
  ["03", "We build", "We finish it with you screen by screen, then put it live on your own address.", "Served"],
  ["04", "We stay", "Hosting, fixes and changes after launch. The person who built it is the person who answers.", "Kept hot"],
];
const filters = [["all", "All"], ["hospitality", "Hospitality"], ["business", "Business tools"], ["apps", "Our apps"], ["films", "Films"]];
const films = projects.filter((p) => p.film);
const obj = (k, r = "") => `<span class="obj"><img class="obj__s" src="${r}studio/shelf/${k}-s.webp" alt="" width="400" height="400" loading="lazy" decoding="async" /><span class="obj__o" data-turn="${r}studio/shelf/${k}-turn.webp"><img src="${r}studio/shelf/${k}.webp" alt="" width="400" height="400" loading="lazy" decoding="async" /></span></span>`;

const home = `${head({ title: "Finely Tossed: app studio in India. Apps, websites, launch films", desc: "Finely Tossed is an app studio in India. We design and build apps, websites, WhatsApp automations, launch films and games for people who would rather be running their business.", path: "", r: "", search: "Website of an app studio. A steel frying pan on wet black stone keeps tossing a chat bubble, a QR card, a coin, a phone, a book, a painting and a game controller, and catching them again. A shelf of the same objects, films, a menu of services in four courses, nine live projects, the process as kitchen tickets, the founder's story and a contact form that prints a ticket.", pre: `<link rel="preload" as="image" href="studio/art/hero.webp" imagesrcset="studio/art/hero-1120.webp 1120w, studio/art/hero.webp 2240w" imagesizes="(max-width: 860px) 200vw, 100vw" media="(prefers-reduced-motion: no-preference)" fetchpriority="high" />\n`, ld: { "@context": "https://schema.org", "@graph": [org, person, { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "Finely Tossed", publisher: { "@id": SITE + "#studio" } }] } })}
<body class="home" id="top">
${header(true)}
<main id="main">

<section class="hero" id="hero" aria-labelledby="h1">
  <div class="stage">
    <div class="film0" id="pan">
      <picture class="t-d">
        <source media="(prefers-reduced-motion: reduce)" srcset="studio/art/hero-air-1120.webp 1120w, studio/art/hero-air.webp 2240w" sizes="(max-width: 860px) 200vw, 100vw" />
        <img src="studio/art/hero.webp" srcset="studio/art/hero-1120.webp 1120w, studio/art/hero.webp 2240w" sizes="(max-width: 860px) 200vw, 100vw" alt="A brushed steel frying pan on black stone, tossing eleven things: a green chat bubble, a QR card, an open book, a framed painting, a rupee coin, a box of screenshots, scissors, a red menu, a game controller, a phone and a small cloche, with salt, chilli and basil." width="2240" height="1260" fetchpriority="high" />
      </picture>
      <picture class="t-l">
        <source media="(prefers-reduced-motion: reduce)" srcset="studio/art/hero-air-l-1120.webp 1120w, studio/art/hero-air-l.webp 2240w" sizes="(max-width: 860px) 200vw, 100vw" />
        <img src="studio/art/hero-l.webp" srcset="studio/art/hero-l-1120.webp 1120w, studio/art/hero-l.webp 2240w" sizes="(max-width: 860px) 200vw, 100vw" alt="A brushed steel frying pan in daylight on beige paper, tossing eleven things: a green chat bubble, a QR card, an open book, a framed painting, a rupee coin, a box of screenshots, scissors, a red menu, a game controller, a phone and a small cloche." width="2240" height="1260" loading="lazy" />
      </picture>
      <video id="panA" data-lit data-src="studio/art/pan.mp4" data-small="studio/art/pan-m.mp4" width="1280" height="720" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
      <video id="panB" data-lit data-src="studio/art/pan-big.mp4" data-small="studio/art/pan-big-m.mp4" width="1280" height="720" muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
      <button class="film0__hit" id="panPause" type="button" data-cue="pause" aria-label="Pause the pan"></button>
    </div>
    <div class="hero__txt" id="heroTxt">
      <p class="word" id="word" role="img" aria-label="Finely Tossed"><span class="word__l" aria-hidden="true">Finely</span><span class="word__l word__l--2" aria-hidden="true">Tossed<i>.</i></span></p>
      <div class="hero__cta"><a class="btn btn--cu" href="#work">See live work</a><a class="btn btn--cu" href="${WHATSAPP ? `https://wa.me/${WHATSAPP}?text=Hello%20Finely%20Tossed` : "#contact"}">Start a project</a></div>
    </div>
    <div class="hero__toss"><button class="skillet" id="toss" type="button" aria-label="Toss the pan">${skillet("", "Toss the pan")}</button></div>
    <div class="hero__story" id="heroStory">
      <h1 id="h1">We build the software a business actually opens every day.</h1>
      <p class="hero__sub">We design and build apps, websites, automations, launch films and games for people who would rather be running their business than wrestling with software. The menu a guest scans, the booking page a client taps, the system that chases a missing document so a person doesn't have to.</p>
      <p class="hero__trust">App studio, India, since 2019. 9 projects live. Founder&#8209;led.</p>
    </div>
  </div>
</section>

<section class="shelf" id="shelf" aria-labelledby="shelf-h">
  <div class="wrap">
    <div class="shelf__top"><h2 id="shelf-h" class="mask">${words("Everything in the pan is something we built.")}</h2><p>Pick one up to see how it was made. Nine are ours. The tenth place is yours.</p></div>
    <ul class="shelf__row" id="row">
      ${slots.map((s, i) => `<li style="--i:${i}"><a href="${LINKS}work/${s}/" data-label="Pick up">${obj(by[s].obj)}<span class="tick">${esc(by[s].short || by[s].name)}</span></a></li>`).join("\n      ")}
      <li class="is-you" style="--i:9"><a href="#contact" data-label="Take it">${obj("yours")}<span class="tick">Yours, next</span></a></li>
    </ul>
  </div>
</section>

<section class="reel" id="films" aria-labelledby="films-h">
  <div class="reel__v" data-films data-cue="pause">${loop(by["godrej-trilogy"], "", "Clips from the Godrej Trilogy concept film: the Worli coast, the Sea Link and the tower, no sound")}</div>
  <div class="wrap reel__txt">
    <h2 id="films-h" class="mask">${words("We make the film, too.")}</h2>
    <p>You've built something. Now somebody has to stop scrolling and understand it. We write, animate and render the film in the same studio that builds the product.</p>
    <p class="card__go"><button class="btn btn--cu" type="button" ${film(by["godrej-trilogy"])}>Watch with sound<span class="sr">, Godrej Trilogy concept film</span></button><button class="pz" id="pause" type="button" aria-label="Pause the films"></button></p>
    <p class="reel__note"><b>Concept film. Not an official Godrej Properties film.</b> Film by Finely Tossed.</p>
  </div>
</section>

<section class="reel reel--up" aria-labelledby="mo-h"><div class="wrap">
  <div class="reel__say"><h2 id="mo-h" class="mask">${words("One idea. One number. 36 seconds.")}</h2>
    <p>Momentum tells you what you can spend today. The launch film has to say it before a thumb moves on.</p>
    <p class="card__go"><button class="btn btn--cu" type="button" ${film(by.momentum)}>Watch with sound<span class="sr">, Momentum launch film</span></button></p></div>
  <div class="reel__box reel__box--up" data-films data-cue="pause">${loop(by.momentum, "", "Clips from the Momentum launch film, no sound")}</div>
</div></section>

<section class="reel reel--tax" aria-labelledby="tx-h"><div class="wrap">
  <div class="reel__box" data-films data-cue="pause">${loop(by.taxtray, "", "Clips from the Taxtray explainer, no sound")}</div>
  <div class="reel__say"><h2 id="tx-h" class="mask">${words("What it does, before anyone asks.")}</h2>
    <p>The Taxtray explainer, 48 seconds. Written, animated and voiced here.</p>
    <p class="card__go"><button class="btn btn--cu" type="button" ${film(by.taxtray)}>Watch with sound<span class="sr">, Taxtray explainer</span></button></p></div>
  <ul class="strip" aria-label="More films">
    ${["ganga-to-gomti", "vitrine", "shoebox", "folio"].map((s) => by[s]).map((p) => `<li><button type="button" ${film(p)} data-label="Play"><img src="${A}${p.poster.replace(".webp", "-s.webp")}" alt="" width="320" height="180" loading="lazy" decoding="async" /><span><b>${esc(p.name)}</b> ${p.slug === "ganga-to-gomti" ? "Menu film" : "Launch film"}, ${secs(p.secs).replace(" ", "&nbsp;")}</span></button></li>`).join("\n    ")}
  </ul>
</div></section>

<div class="menu" id="services">
  <div class="menu__top"><div class="wrap"><h2 class="mask">${words("What we make, in four courses")}</h2></div></div>
  ${courses.map((c) => `<section class="course" aria-labelledby="c-${c.art}">
    <div class="card__pic">${scene(c.art, "", "(max-width: 860px) 160vw, 100vw", undefined, c.alt)}</div>
    <div class="course__in"><p class="course__no">${c.no}</p><h3 id="c-${c.art}">${c.title}</h3><p class="course__say">${c.say}</p>
      <ul>${c.dishes.map(([n, t, pr]) => `<li><h4>${n}</h4><p>${t}</p>${pr.length ? `<p class="dish__go">${pr.map(proof).join("")}</p>` : ""}</li>`).join("")}</ul></div>
  </section>`).join("\n  ")}
</div>

<section class="work" id="work" aria-labelledby="work-h">
  <div class="lift" id="lift"><div class="lift__pin">
    <div class="lid"><noscript><img src="studio/art/cloche.webp" alt="" /></noscript><video id="lidV" data-lit data-src="studio/art/cloche.mp4" data-small="studio/art/cloche-m.mp4" data-end="studio/art/cloche-open.webp" data-poster="studio/art/cloche.webp" width="1200" height="750" muted playsinline preload="none" aria-label="A steel cloche opens from one side. Under it, on a steel tray, are the ten things from the pan."></video></div>
    <div class="wrap work__say"><h2 id="work-h" class="mask">${words("Nine things we built, all of them live. Open any one and use it.")}</h2></div>
  </div></div>
  <p class="wrap work__tenth">The tenth is a concept film. That one you can only watch.</p>
  <div class="filters" role="group" aria-label="Filter the work"><div class="wrap">
    ${filters.map(([k, t], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${t} <span>${k === "all" ? projects.length : projects.filter((p) => p.cats.includes(k)).length}</span></button>`).join("")}
  </div></div>
  <p class="sr" id="count" role="status"></p>
  <ul class="cards" id="cards">
${projects.map(card).join("\n")}
  </ul>
</section>

<section class="rail" id="process" aria-labelledby="rail-h">
  <div class="rail__pin">
    <h2 id="rail-h" class="mask">${words("You see it working before anyone writes a brochure about it.")}</h2>
    <div class="rail__bar" aria-hidden="true"></div>
    <ol class="rail__track" id="track">
      ${steps.map(([n, t, d, st]) => `<li class="slot"><div class="ticket"><div class="ticket__p"><p class="ticket__h"><span>Finely Tossed</span><span>${n} of 04</span></p><h3>${t}</h3><p>${d}</p><p class="ticket__f"><span>Pass</span><span class="stamp">${st}</span></p></div></div></li>`).join("\n      ")}
    </ol>
  </div>
</section>

<section class="founder" id="founder" aria-labelledby="founder-h">
  <div class="wrap founder__grid">
    <div class="founder__pics">
      <figure><img src="${A}founder.webp" alt="Uddipan Datta in chef's whites, leaning on a steel counter behind a plated dish" width="1000" height="1250" loading="lazy" decoding="async" /></figure>
      <figure class="founder__toss"><noscript><img src="${A}dough.webp" alt="Uddipan tossing pizza dough in front of a copper oven" /></noscript><video class="loop" data-src="${A}dough.mp4" data-poster="${A}dough.webp" muted loop playsinline preload="none" aria-label="Uddipan tossing pizza dough in front of a copper oven, no sound"></video></figure>
      <p class="sign"><span class="sign__a">Uddipan Datta, Founder</span> <span class="sign__b">Finely Tossed</span> <span class="sign__c">India</span></p>
    </div>
    <div>
      <h2 id="founder-h" class="mask">${words("Uddipan Datta")}</h2>
      <p>Uddipan is a trained chef and a Culinary Associate with The Oberoi Group. He designs and builds every product himself, and he still cooks.</p>
      <p>It's why we keep building for kitchens and dining rooms. He works in English, Hindi and Bengali.</p>
      <p class="founder__links"><a class="lnk" href="https://cooks.finelytossed.com" target="_blank" rel="noopener">See his cooking</a><a class="lnk" href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a></p>
      <ol class="years">
        <li><b>2019</b><p>Finely Tossed begins as a culinary brand.</p></li>
        <li><b>2019 to 2024</b><p>The brand is built and fed through cooking videos and videography: culinary skill, a chef's craft and training with Oberoi.</p></li>
        <li><b>2024 to 2026</b><p>The same eye, turned to software: apps, websites, automations, films and games for businesses. Nine projects are live.</p></li>
      </ol>
    </div>
  </div>
</section>

<section class="proof" aria-labelledby="proof-h">
  <div class="wrap">
    <h2 id="proof-h"><span class="proof__n">9</span> <span>projects live today</span></h2>
    <dl>
      ${[["Hospitality", ["trident-agra", "ganga-to-gomti", "uddipan-cooks"]], ["CA firms", ["taxtray"]], ["Salons", ["fresh-cut-salon"]], ["Personal apps", ["momentum", "vitrine", "shoebox", "folio"]]].map(([t, l]) => `<div><dt>${t}</dt><dd>${l.map((x) => `<a href="${LINKS}work/${x}/">${esc(by[x].short || by[x].name)}</a>`).join(", ")}</dd></div>`).join("\n      ")}
    </dl>
  </div>
</section>

<section class="contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact__grid">
    <div>
      <h2 id="contact-h" class="mask">${words("Got something to build?")}</h2>
      <p class="contact__mail"><a class="lnk" href="${mail(EMAIL, "?subject=Hello%20Finely%20Tossed")}">${EMAIL}</a><a class="lnk" href="${IG}" target="_blank" rel="noopener">Instagram @finely_tossed</a>${WHATSAPP ? `<a class="lnk" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a>` : ""}</p>
      <form id="order" novalidate>
        <div class="two">
          <p><label for="who">Your name</label><input id="who" name="who" type="text" autocomplete="name" maxlength="60" /></p>
          <p><label for="reach">Email or WhatsApp number</label><input id="reach" name="reach" type="text" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="80" required aria-describedby="err-reach" /></p>
        </div>
        <p class="err" id="err-reach" role="alert"></p>
        <fieldset aria-describedby="err"><legend>What do you need?</legend>
          <div class="chips">${["An app", "A website", "An automation", "A film", "A menu or QR", "A game"].map((t, i) => `<label><input type="checkbox" id="need${i}" name="need" value="${t}" /><span>${t}</span></label>`).join("")}</div>
        </fieldset>
        <label for="brief">Tell us in a line</label>
        <textarea id="brief" name="brief" rows="2" maxlength="400" aria-describedby="err" placeholder="We run a small guest house and want guests to book direct."></textarea>
        <p class="err" id="err" role="alert"></p>
        <button class="btn btn--ink" type="submit">Print the ticket</button>
      </form>
    </div>
    <div class="printer" id="printer">
      <div class="printer__box" aria-hidden="true"><i></i></div>
      <div class="printer__out"><div class="slip" id="slip" tabindex="-1" aria-live="polite">
        <p class="slip__t">Finely Tossed</p>
        <p class="slip__m" id="slipMeta">Your ticket prints here</p>
        <div id="slipBody"><p>Fill in the form and we'll print your order. You send it from your own email, so nothing you type is stored on this site.</p></div>
        <div class="slip__go" id="slipGo" hidden>
          ${WHATSAPP ? `<a class="btn btn--ink" id="sendWa" data-n="${WHATSAPP}" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}">Send it on WhatsApp</a>` : ""}
          <a class="btn ${WHATSAPP ? "btn--line" : "btn--ink"}" id="sendMail" data-to="${EMAIL}" href="${mail(EMAIL)}">Send it by email</a>
          <button class="btn btn--line" type="button" id="copy">Copy the ticket</button>
          <p>Your email app opens with this ticket already written. Press send and it's with us. No email app here? Copy the ticket and send it on Instagram.</p>
        </div>
      </div></div>
    </div>
  </div>
</section>
</main>
${footer("", true)}
${dialog()}
<script src="studio/main.js" type="module"></script>
</body>
</html>`;

function dialog() {
  return `<dialog class="cinema" id="cinema" aria-labelledby="cinema-t"><div class="cinema__in"><div class="cinema__bar"><p id="cinema-t"></p><button type="button" class="btn btn--line" id="cinemaX">Close</button></div><video id="cinemaV" playsinline preload="none"></video><div class="ctl"><button type="button" class="ctl__b" id="cPlay" aria-label="Pause">${icon.pause}</button><input type="range" id="cSeek" min="0" max="1000" value="0" aria-label="Move through the film" /><span class="mono" id="cTime">0:00</span><button type="button" class="ctl__b ctl__b--t" id="cMute" aria-pressed="false">Sound on</button></div><p class="cinema__note" id="cinemaN"></p></div></dialog>`;
}

const casePage = (p, i) => {
  const r = "../../", l = LINKS || r, next = projects[(i + 1) % projects.length], k = p.key;
  const ld = { "@context": "https://schema.org", "@graph": [org, person,
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Finely Tossed", item: SITE }, { "@type": "ListItem", position: 2, name: p.name, item: `${SITE}work/${p.slug}/` }] },
    { "@type": "CreativeWork", name: p.name, url: p.live || `${SITE}work/${p.slug}/`, description: p.desc, dateCreated: p.year, creator: { "@id": SITE + "#studio" }, image: `${SITE}${A}${k === "trilogy" ? p.poster : k + "-set.webp"}` },
    ...(p.film ? [{ "@type": "VideoObject", name: `${p.name} film`, description: p.desc, thumbnailUrl: `${SITE}${A}${p.poster}`, contentUrl: `${SITE}${A}${p.film}`, uploadDate: "2026-12-27", creator: { "@id": SITE + "#studio" } }] : [])] };
  const up = p.ratio === "9 / 16";
  const filmEl = p.film ? `<figure class="cs__film${up ? " cs__film--up" : ""}"><div class="film__box"><img src="${r}${A}${p.poster}" alt="A frame from the ${esc(p.name)} film" width="${up ? 540 : 1440}" height="${up ? 960 : 810}" loading="lazy" decoding="async" /><button class="film__play" type="button" ${film(p, r)} data-cue="play">${icon.play}<span>${p.sound ? "Watch with sound" : "Watch the film"}, ${secs(p.secs)}</span></button></div><figcaption>${p.note ? `<b>${esc(p.note)}</b> Film by Finely Tossed.` : esc(p.filmNote || "")}</figcaption></figure>` : "";
  const shots = k === "trilogy" ? "" : `<div class="cs__shots">${k === "ganga" ? "" : `<img src="${r}${A}${k}-d.webp" alt="${esc(p.name)} on a laptop screen" width="1200" height="750" loading="lazy" decoding="async" />`}<img src="${r}${A}${k}-m.webp" alt="${esc(p.name)} on a phone" width="480" height="1038" loading="lazy" decoding="async" /></div>`;
  // the product in use, a frame at a time
  const looks = p.looks ? `<section class="cs__looks"><div class="wrap"><h2>${esc(p.looks.h)}</h2><ol class="looks${p.looks.up ? " looks--up" : ""}">${p.looks.at.map(([f, t, alt]) => `<li><img src="${r}studio/work/${f}.webp" alt="${esc(alt)}" width="${p.looks.up ? 540 : 960}" height="${p.looks.up ? 960 : 540}" loading="lazy" decoding="async" /><p>${esc(t)}</p></li>`).join("")}</ol></div></section>` : "";
  const story = p.call ? `<section class="cs__call"><div class="wrap"><h2>${esc(p.call[0])}</h2><div>${p.call.slice(1).map((t) => `<p>${esc(t)}</p>`).join("")}</div>${p.compare ? `<figure class="cmp" data-cmp><img src="${r}studio/work/${p.compare[1]}.webp" alt="${esc(p.compare[3])}" width="1400" height="788" loading="lazy" decoding="async" /><img class="cmp__a" src="${r}studio/work/${p.compare[0]}.webp" alt="${esc(p.compare[2])}" width="1400" height="788" loading="lazy" decoding="async" /><input type="range" min="0" max="100" value="50" aria-label="Slide between the early test and the finished look" /><figcaption>${esc(p.compare[4])}</figcaption></figure>` : ""}</div></section>` : "";
  return `${head({ title: p.title, desc: p.desc, path: `work/${p.slug}/`, r, ld, og: p.slug, ogAlt: `${p.name}, by Finely Tossed` })}
<body class="case" id="top">
${header(false, "#w-" + k)}
<main id="main">
  <section class="cs__top"><div class="wrap">
    <div>${hob(r, i % 2 ? " hob--l" : "", false)}<p class="cs__kind mono"><a href="${l}#work">Work</a><span>${esc(p.short || p.name)}</span><span>${p.tag}</span></p>
    <h1 class="mask mask--load">${words(p.h1)}</h1>
    <p class="cs__line">${esc(p.line)}</p>
    <p class="hero__cta">${p.live ? `<a class="btn btn--cu" href="${p.live}" target="_blank" rel="noopener">Open ${esc(p.short || p.name)}</a>` : `<button class="btn btn--cu" type="button" ${film(p, r)}>Watch with sound</button>`}</p>${p.note ? `<p class="cs__note"><b>${esc(p.note)}</b></p>` : ""}</div>
    ${set(p, r, "(max-width: 860px) 92vw, 54vw", 'fetchpriority="high"', k === "trilogy" ? "A frame from the film: the tower over Worli in low sun" : `${p.name} on a real screen, photographed on a table`)}
  </div></section>
  <section class="cs__txt"><div class="wrap">
    <div><h2>The problem</h2>${p.problem.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
    <div><h2>What we built</h2><ul>${p.build.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${p.live ? `<p><a class="lnk" href="${p.live}" target="_blank" rel="noopener">${p.live.replace("https://", "")}</a></p>` : ""}</div>
  </div></section>
  <section class="cs__media${up ? " cs__media--up" : ""}"><div class="wrap">${k === "ganga" ? filmEl + shots : up ? shots + filmEl : filmEl + shots}</div></section>
  ${looks}
  ${story}
  <section class="cs__next"><div class="wrap">
    <a href="${l}work/${next.slug}/"><span class="mono">Next</span><b>${esc(next.name)}</b></a>
    <a class="btn btn--cu" href="${l}#contact">Start a project</a>
  </div></section>
</main>
${footer(r, false)}
${dialog()}
<script src="${r}studio/main.js" type="module"></script>
</body>
</html>`;
};

const plain = ({ title, desc, path, r, body, cls = "" }) => `${head({ title, desc, path, r, index: !cls, ld: { "@context": "https://schema.org", "@type": "WebPage", name: title, publisher: { "@type": "Organization", name: "Finely Tossed", url: SITE } } })}
<body class="case" id="top">
${header(false).replaceAll("../../", r)}
<main id="main"><section class="text ${cls}"><div class="wrap">
${body}
</div></section></main>
${footer(r, false)}
<script src="${r}studio/main.js" type="module"></script>
</body>
</html>`;

const put = (f, s) => { const p = join(out, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f === "index.html" && LINKS ? s.replace(/(<a (?!class="skip")[^>]*?href=")#/g, `$1${LINKS}#`) : s); };
put("index.html", home);
projects.forEach((p, i) => put(`work/${p.slug}/index.html`, casePage(p, i)));
for (const [f, title, desc] of [["privacy", "Privacy | Finely Tossed", "How the Finely Tossed site handles your data: no cookies, no tracking."], ["terms", "Terms of use | Finely Tossed", "The terms for using the Finely Tossed website."]]) put(`${f}/index.html`, plain({ title, desc, path: f + "/", r: "../", body: readFileSync(join(here, f + ".html"), "utf8") }));
put("404.html", plain({ title: "Page not found | Finely Tossed", desc: "That page isn't here.", path: "404.html", r: "/", cls: "text--lost", body: `<h1>We dropped that one.</h1>\n<p>The page you asked for isn't here. The rest of the kitchen is still running.</p>\n<p class="hero__cta"><a class="btn btn--cu" href="${LINKS || "/"}#work">See live work</a><a class="btn btn--line" href="${LINKS || "/"}">Back to the start</a></p>` }));
put("studio/site.css", readFileSync(join(here, "site.css"), "utf8"));
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", ...projects.map((p) => `work/${p.slug}/`), "privacy/", "terms/"].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
await build({ entryPoints: { main: join(here, "main.js") }, bundle: true, format: "esm", minify: true, target: "es2020", outdir: join(out, "studio"), legalComments: "none", nodePaths: [join(here, "node_modules")] });
console.log("built", projects.length, "case pages, links to", LINKS || "(relative)");
