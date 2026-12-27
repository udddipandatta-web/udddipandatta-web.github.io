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
const logo = (light) => `<svg class="mark" viewBox="185 380 710 320" aria-hidden="true"><path fill="${light ? "#f7f6f2" : "#131215"}" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>`;
const icon = { play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>`, pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>` };

const early = `document.documentElement.classList.add("js")`;
const csp = `default-src 'self'; script-src 'self' 'sha256-${createHash("sha256").update(early).digest("base64")}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests`;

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
<meta name="theme-color" content="#f4f1ea" />
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml" />
<link rel="preload" href="${r}studio/fonts/young-serif.woff2" as="font" type="font/woff2" crossorigin />
${pre}${index ? "" : '<meta name="robots" content="noindex" />\n'}<link rel="stylesheet" href="${r}studio/site.css" />
<script>${early}</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>`;

const sections = [["films", "Films"], ["services", "Services"], ["work", "Work"], ["process", "Process"], ["founder", "Founder"], ["contact", "Contact"]];
const header = (home) => { const h = home ? "" : LINKS || "../../"; return `<a class="skip" href="#main">Skip to the content</a>
<header class="nav" id="nav">
  <a class="nav__home" href="${home ? "#top" : h}" aria-label="Finely Tossed, home">${logo()}<span>Finely Tossed</span></a>
  <a class="btn btn--coral nav__cta" href="${h}#contact">Start a project</a>
  <button class="btn btn--line nav__menu" id="menuBtn" type="button" aria-haspopup="dialog" aria-controls="menu"><i aria-hidden="true"></i>Menu</button>
</header>
<dialog class="over" id="menu" aria-label="Menu">
  <div class="over__bar"><a class="nav__home" href="${home ? "#top" : h}" aria-label="Finely Tossed, home">${logo()}<span>Finely Tossed</span></a><button class="btn btn--line" id="menuX" type="button">Close</button></div>
  <nav aria-label="Main"><ol>${sections.map(([id, t]) => `<li><a href="${h}#${id}">${t}</a></li>`).join("")}</ol></nav>
  <p class="over__foot"><a class="lnk" href="${mail(EMAIL)}">${EMAIL}</a><a class="lnk" href="${IG}" target="_blank" rel="noopener">@finely_tossed</a></p>
</dialog>`; };

const footer = (r, home) => { const h = home ? "" : LINKS || r, l = LINKS || r; return `<footer class="foot">
  <div class="foot__steel"><noscript><img src="${r}studio/art/ft.webp" alt="The Finely Tossed mark in brushed steel, with a coral and a green slash" /></noscript><video data-once data-src="${r}studio/art/ft.mp4" data-small="${r}studio/art/ft-m.mp4" data-poster="${r}studio/art/ft.webp" width="1440" height="660" muted playsinline preload="none" aria-label="The Finely Tossed mark in brushed steel, with a coral and a green slash"></video></div>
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
const set = (p, r, sizes, extra = 'loading="lazy"', alt = "") => p.key === "trilogy" ? `<img src="${r}${A}trilogy.webp" alt="${esc(alt)}" width="1440" height="810" ${extra} decoding="async" />` : `<img src="${r}${A}${p.key}-set.webp" srcset="${r}${A}${p.key}-set-720.webp 720w, ${r}${A}${p.key}-set.webp 1440w" sizes="${sizes}" alt="${esc(alt)}" width="1440" height="960" ${extra} decoding="async" />`;

const card = (p) => `<li class="card" data-k="${p.key}" data-cats="${p.cats.join(" ")}">
  <a class="card__pic" href="${LINKS}work/${p.slug}/" tabindex="-1" aria-hidden="true" data-label="Open">${set(p, "", "(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 640px")}</a>
  <div class="card__txt">
    <h3><a href="${LINKS}work/${p.slug}/">${esc(p.name)}</a></h3>
    <p>${esc(p.line)}${p.note ? ` <strong>${esc(p.note)}</strong>` : ""}</p>
    <p class="card__go"><span class="tag">${p.tag}</span>${p.live ? `<a class="lnk" href="${p.live}" target="_blank" rel="noopener"><span class="wide">${p.live.replace("https://", "")}</span><span class="slim">Open it<span class="sr">, ${esc(p.name)}</span></span></a>` : ""}${p.film ? `<button class="mini" type="button" ${film(p)}>${icon.play}<span class="wide">Film,</span>${secs(p.secs)}<span class="sr"> film, ${esc(p.name)}</span></button>` : ""}</p>
  </div>
</li>`;

const proof = ([kind, to, t]) => kind === "film" ? `<button class="lnk" type="button" ${film(by[to])}>${esc(t)}<span class="sr">, play the film</span></button>` : kind === "toss" ? `<a class="lnk" href="${to}" data-toss>${esc(t)}</a>` : `<a class="lnk" href="${kind === "live" ? by[to].live : to}" target="_blank" rel="noopener">${esc(t)}</a>`;

const steps = [
  ["01", "We visit", "We sit where the work happens, at the pass, the front desk or the filing cabinet, and watch how the day actually runs.", "Seen"],
  ["02", "We draft", "You get a working preview on your own phone. Tap it, break it, tell us what's wrong.", "Tasted"],
  ["03", "We build", "We finish it with you screen by screen, then put it live on your own address.", "Served"],
  ["04", "We stay", "Hosting, fixes and changes after launch. The person who built it is the person who answers.", "Kept hot"],
];
const filters = [["all", "All"], ["hospitality", "Hospitality"], ["business", "Business tools"], ["apps", "Our apps"], ["films", "Films"]];
const films = projects.filter((p) => p.film);
const obj = (k, r = "") => `<span class="obj"><img class="obj__s" src="${r}studio/shelf/${k}-s.webp" alt="" width="400" height="400" loading="lazy" decoding="async" /><span class="obj__o" data-turn="${r}studio/shelf/${k}-turn.webp"><img src="${r}studio/shelf/${k}.webp" alt="" width="400" height="400" loading="lazy" decoding="async" /></span></span>`;

const home = `${head({ title: "Finely Tossed: app studio in India. Apps, websites, launch films", desc: "Finely Tossed is an app studio in India. We design and build apps, websites, WhatsApp automations, launch films and games for people who would rather be running their business.", path: "", r: "", search: "Website of an app studio. A steel frying pan tosses a chat pin, a QR card, a coin, a book, a painting and a game controller and catches them again. A shelf of the same objects, films, a menu of services in four courses, nine live projects, the process as kitchen tickets, the founder's story and a contact form that prints a ticket.", pre: `<link rel="preload" as="image" href="studio/art/toss.webp" imagesrcset="studio/art/toss-600.webp 600w, studio/art/toss.webp 1000w" imagesizes="(max-width: 860px) 88vw, 48vw" fetchpriority="high" />\n`, ld: { "@context": "https://schema.org", "@graph": [org, person, { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "Finely Tossed", publisher: { "@id": SITE + "#studio" } }] } })}
<body class="home" id="top">
${header(true)}
<main id="main">

<section class="hero" aria-labelledby="h1">
  <div class="hero__txt">
    <h1 id="h1" class="mask mask--load">${words("We build the software a business actually opens every day.")}</h1>
    <p class="hero__sub">We design and build apps, websites, automations, launch films and games for people who would rather be running their business than wrestling with software. The menu a guest scans, the booking page a client taps, the system that chases a missing document so a person doesn't have to.</p>
    <div class="hero__cta" id="heroCta"><a class="btn btn--coral" href="#work">See live work</a><a class="btn btn--line" href="${WHATSAPP ? `https://wa.me/${WHATSAPP}?text=Hello%20Finely%20Tossed` : "#contact"}">Start a project</a></div>
    <p class="hero__trust">App studio, India, since 2019. 9 projects live. Founder-led.</p>
  </div>
  <div class="pan" id="pan">
    <img class="pan__still" src="studio/art/toss.webp" srcset="studio/art/toss-600.webp 600w, studio/art/toss.webp 1000w" sizes="(max-width: 860px) 88vw, 48vw" alt="A brushed steel frying pan mid-toss. In the air above it: a green chat pin, a QR card, a rupee coin, an open book, a framed painting, a box of screenshots, scissors, a small cloche, a red menu and a game controller." width="1000" height="1000" fetchpriority="high" />
    <video id="panV" data-src="studio/art/toss.mp4" data-small="studio/art/toss-m.mp4" width="1000" height="1000" muted playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    <button class="btn btn--line pan__go" id="toss" type="button" data-label="Toss">Toss the pan</button>
  </div>
</section>

<section class="shelf" id="shelf" aria-labelledby="shelf-h">
  <div class="wrap">
    <div class="shelf__top"><h2 id="shelf-h">Everything in the pan is something we built.</h2><p>Pick one up to see how it was made. Nine are ours. The tenth place is yours.</p></div>
    <ul class="shelf__row" id="row">
      ${slots.map((s, i) => `<li style="--i:${i}"><a href="${LINKS}work/${s}/" data-label="Pick up">${obj(by[s].obj)}<span class="tick"><b>${esc(by[s].short || by[s].name)}</b><span>${by[s].cats.includes("hospitality") ? "Hospitality" : by[s].cats.includes("business") ? "Business tool" : "App"}</span></span></a></li>`).join("\n      ")}
      <li class="is-you" style="--i:9"><a href="#contact" data-label="Take it">${obj("yours")}<span class="tick"><b>Yours, next</b><span>This place is kept for you</span></span></a></li>
    </ul>
  </div>
</section>

<section class="films" id="films" aria-labelledby="films-h">
  <div class="wrap">
    <div class="films__top">
      <h2 id="films-h" class="mask">${words("We make the film, too.")}</h2>
      <p>You've built something. Now somebody has to stop scrolling and understand it. We write, animate and render the film in the same studio that builds the product.</p>
      <button class="mini films__pause" id="pause" type="button" aria-pressed="false">${icon.pause}<span>Pause the films</span></button>
    </div>
    <div class="films__two">
      <figure class="film">
        <div class="film__box">${loop(by["godrej-trilogy"], "", "Clips from the Godrej Trilogy concept film: the Worli coast, the Sea Link and the tower, no sound")}<button class="film__play" type="button" ${film(by["godrej-trilogy"])} data-label="Play">${icon.play}<span>Watch with sound<span class="sr">, Godrej Trilogy concept film</span></span></button></div>
        <figcaption><b>Concept film. Not an official Godrej Properties film.</b> <span>Film by Finely Tossed</span></figcaption>
      </figure>
      <figure class="film film--up">
        <div class="film__box">${loop(by.momentum, "", "Clips from the Momentum launch film, no sound")}<button class="film__play" type="button" ${film(by.momentum)} data-label="Play">${icon.play}<span class="sr">Watch the Momentum launch film with sound</span></button></div>
        <figcaption><b>Momentum.</b> Launch film, 36 s</figcaption>
      </figure>
    </div>
    <ul class="strip" aria-label="More films">
      ${["taxtray", "ganga-to-gomti", "vitrine", "shoebox", "folio"].map((s) => by[s]).map((p) => `<li><button type="button" ${film(p)} data-label="Play"><img src="${A}${p.poster.replace(".webp", "-s.webp")}" alt="" width="320" height="180" loading="lazy" decoding="async" /><span><b>${esc(p.name)}</b> ${p.slug === "taxtray" ? "Explainer" : p.slug === "ganga-to-gomti" ? "Menu film" : "Launch film"}, ${secs(p.secs).replace(" ", "&nbsp;")}</span></button></li>`).join("\n      ")}
    </ul>
  </div>
</section>

<section class="menu" id="services" aria-labelledby="menu-h">
  <div class="wrap">
    <h2 id="menu-h" class="mask">${words("What we make, in four courses")}</h2>
    <div class="courses">
      ${courses.map((c) => `<section class="course" aria-labelledby="c-${c.art}">
        <img src="studio/art/c-${c.art}.webp" alt="${esc(c.alt)}" width="720" height="480" loading="lazy" decoding="async" />
        <div class="course__h"><p class="mono">${c.no}</p><h3 id="c-${c.art}">${c.title}</h3><p>${c.say}</p></div>
        <ul>${c.dishes.map(([n, t, pr]) => `<li><h4>${n}</h4><p${/official/.test(t) ? ' class="keep"' : ""}>${t}</p>${pr.length ? `<p class="dish__go">${pr.map(proof).join("")}</p>` : ""}</li>`).join("")}</ul>
      </section>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="work" id="work" aria-labelledby="work-h">
  <div class="work__top"><div class="wrap">
    <div class="work__say"><h2 id="work-h">Nine things we built, all of them live. Open any one and use it.</h2>
    <p>The tenth is a concept film. That one you can only watch.</p></div>
    <div class="lid" id="lid"><noscript><img src="studio/art/cloche.webp" alt="A steel cloche opens from one side. Under it, on a steel tray, are the ten things from the pan." /></noscript><video data-once data-src="studio/art/cloche.mp4" data-small="studio/art/cloche-m.mp4" data-end="studio/art/cloche-open.webp" data-poster="studio/art/cloche.webp" width="1200" height="750" muted playsinline preload="none" aria-label="A steel cloche opens from one side. Under it, on a steel tray, are the ten things from the pan."></video></div>
    <div class="filters" role="group" aria-label="Filter the work">
      ${filters.map(([k, t], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${t} <span>${k === "all" ? projects.length : projects.filter((p) => p.cats.includes(k)).length}</span></button>`).join("")}
    </div>
    <p class="sr" id="count" role="status"></p>
  </div></div>
  <div class="wrap"><ul class="cards" id="cards">
${projects.map(card).join("\n")}
  </ul></div>
</section>

<section class="steps" id="process" aria-labelledby="steps-h">
  <div class="wrap">
    <h2 id="steps-h" class="mask">${words("You see it working before anyone writes a brochure about it.")}</h2>
    <ol class="tickets" id="track">
      ${steps.map(([n, t, d, st], i) => `<li class="ticket" style="--i:${i}"><span class="mono">${n}</span><h3>${t}</h3><p>${d}</p><span class="stamp" aria-hidden="true">${st}</span></li>`).join("\n      ")}
    </ol>
  </div>
</section>

<section class="founder" id="founder" aria-labelledby="founder-h">
  <div class="wrap">
    <div class="founder__grid">
      <img class="founder__face" src="${A}founder.webp" alt="Uddipan Datta in chef's whites, leaning on a steel counter behind a plated dish" width="1000" height="1250" loading="lazy" decoding="async" />
      <div class="founder__say">
        <h2 id="founder-h" class="mask">${words("Uddipan Datta")}</h2>
        <p class="mono">Founder, Finely Tossed. India.</p>
        <p>Uddipan is a trained chef and a Culinary Associate with The Oberoi Group. He designs and builds every product himself, and he still cooks.</p>
        <p>It's why we keep building for kitchens and dining rooms. He works in English, Hindi and Bengali.</p>
        <p class="founder__links"><a class="lnk" href="https://cooks.finelytossed.com" target="_blank" rel="noopener">See his cooking</a><a class="lnk" href="${LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a></p>
      </div>
      <noscript><img src="${A}dough.webp" alt="Uddipan tossing pizza dough in front of a copper oven, no sound" class="founder__dough" /></noscript><video class="loop founder__dough" data-src="${A}dough.mp4" data-poster="${A}dough.webp" muted loop playsinline preload="none" aria-label="Uddipan tossing pizza dough in front of a copper oven, no sound"></video>
    </div>
    <ol class="years">
      <li><b class="mono">2019</b><h3>A kitchen, and a name from it</h3><p>Finely Tossed begins as a culinary brand.</p></li>
      <li><b class="mono">2019 to 2024</b><h3>Cooking, on camera</h3><p>The brand is built and fed through cooking videos and videography: culinary skill, a chef's craft and training with Oberoi.</p></li>
      <li><b class="mono">2024 to 2026</b><h3>The same eye, turned to software</h3><p>Apps, websites, automations, films and games for businesses. Nine projects are live.</p></li>
    </ol>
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
        <button class="btn btn--coral" type="submit">Print the ticket</button>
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
  const filmEl = p.film ? `<figure class="cs__film${up ? " cs__film--up" : ""}"><div class="film__box"><img src="${r}${A}${p.poster}" alt="A frame from the ${esc(p.name)} film" width="${up ? 540 : 1440}" height="${up ? 960 : 810}" loading="lazy" decoding="async" /><button class="film__play" type="button" ${film(p, r)} data-label="Play">${icon.play}<span>${p.sound ? "Watch with sound" : "Watch the film"}, ${secs(p.secs)}</span></button></div><figcaption>${p.note ? `<b>${esc(p.note)}</b> Film by Finely Tossed.` : esc(p.filmNote || "")}</figcaption></figure>` : "";
  const shots = k === "trilogy" ? "" : `<div class="cs__shots">${k === "ganga" ? "" : `<img src="${r}${A}${k}-d.webp" alt="${esc(p.name)} on a laptop screen" width="1200" height="750" loading="lazy" decoding="async" />`}<img src="${r}${A}${k}-m.webp" alt="${esc(p.name)} on a phone" width="480" height="1038" loading="lazy" decoding="async" /></div>`;
  // the product in use, a frame at a time
  const looks = p.looks ? `<section class="cs__looks"><div class="wrap"><h2>${esc(p.looks.h)}</h2><ol class="looks${p.looks.up ? " looks--up" : ""}">${p.looks.at.map(([f, t, alt]) => `<li><img src="${r}studio/work/${f}.webp" alt="${esc(alt)}" width="${p.looks.up ? 540 : 960}" height="${p.looks.up ? 960 : 540}" loading="lazy" decoding="async" /><p>${esc(t)}</p></li>`).join("")}</ol></div></section>` : "";
  const story = p.call ? `<section class="cs__call"><div class="wrap"><h2>${esc(p.call[0])}</h2><div>${p.call.slice(1).map((t) => `<p>${esc(t)}</p>`).join("")}</div>${p.compare ? `<figure class="cmp" data-cmp><img src="${r}studio/work/${p.compare[1]}.webp" alt="${esc(p.compare[3])}" width="1400" height="788" loading="lazy" decoding="async" /><img class="cmp__a" src="${r}studio/work/${p.compare[0]}.webp" alt="${esc(p.compare[2])}" width="1400" height="788" loading="lazy" decoding="async" /><input type="range" min="0" max="100" value="50" aria-label="Slide between the early test and the finished look" /><figcaption>${esc(p.compare[4])}</figcaption></figure>` : ""}</div></section>` : "";
  return `${head({ title: p.title, desc: p.desc, path: `work/${p.slug}/`, r, ld, og: p.slug, ogAlt: `${p.name}, by Finely Tossed` })}
<body class="case" id="top">
${header(false)}
<main id="main">
  <section class="cs__top"><div class="wrap">
    <div><p class="cs__kind mono"><a href="${l}#work">Work</a><span>${esc(p.short || p.name)}</span><span>${p.tag}</span></p>
    <h1 class="mask mask--load">${words(p.h1)}</h1>
    <p class="cs__line">${esc(p.line)}</p>
    <p class="hero__cta">${p.live ? `<a class="btn btn--coral" href="${p.live}" target="_blank" rel="noopener">Open ${esc(p.short || p.name)}</a>` : `<button class="btn btn--coral" type="button" ${film(p, r)}>Watch with sound</button>`}</p>${p.note ? `<p class="cs__note"><b>${esc(p.note)}</b></p>` : ""}</div>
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
    <a class="btn btn--coral" href="${l}#contact">Start a project</a>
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
put("404.html", plain({ title: "Page not found | Finely Tossed", desc: "That page isn't here.", path: "404.html", r: "/", cls: "text--lost", body: `<h1>We dropped that one.</h1>\n<p>The page you asked for isn't here. The rest of the kitchen is still running.</p>\n<p class="hero__cta"><a class="btn btn--coral" href="${LINKS || "/"}#work">See live work</a><a class="btn btn--line" href="${LINKS || "/"}">Back to the start</a></p>` }));
put("studio/site.css", readFileSync(join(here, "site.css"), "utf8"));
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", ...projects.map((p) => `work/${p.slug}/`), "privacy/", "terms/"].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
await build({ entryPoints: { main: join(here, "main.js") }, bundle: true, format: "esm", minify: true, target: "es2020", outdir: join(out, "studio"), legalComments: "none", nodePaths: [join(here, "node_modules")] });
console.log("built", projects.length, "case pages, links to", LINKS || "(relative)");
