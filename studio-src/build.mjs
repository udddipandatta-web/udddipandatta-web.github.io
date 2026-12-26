// Builds the Finely Tossed studio site into the repo root: node studio-src/build.mjs
import { projects, slots, services } from "./projects.mjs";
import { mkdirSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUT || join(here, "..");
const SITE = "https://finelytossed.com/";
const EMAIL = "udddipandatta@gmail.com";
const IG = "https://www.instagram.com/finely_tossed";
// Fill this in (country code first, digits only) and every WhatsApp button appears.
const WHATSAPP = process.env.WHATSAPP || "";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const by = Object.fromEntries(projects.map((p) => [p.slug, p]));
const words = (s) => s.split(" ").map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
const logo = (dark) => `<svg class="mark" viewBox="185 380 710 320" aria-hidden="true"><path fill="${dark ? "#f7f6f2" : "#131215"}" d="M266.954 385H673.198L639.683 443.867H543.819L481.202 695H422.304L484.919 443.867H311.318L294.298 512.133H396.591L369.52 571H279.619L248.702 695H189.817Z"/><path fill="#ff5d37" d="M722.799 385H781.698L605.205 695H546.307Z"/><path fill="#087c55" d="M831.299 385H890.198L713.705 695H654.806Z"/></svg>`;
// "live" turns on the pinned hero before first paint, so nothing jumps when the 3D arrives
const early = `(function(d,n){d.add("js");n=navigator.connection||{};if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&!n.saveData&&!/(^|-)[23]g$/.test(n.effectiveType||""))d.add("live")})(document.documentElement.classList)`;
const hash = createHash("sha256").update(early).digest("base64");
const csp = `default-src 'self'; script-src 'self' 'sha256-${hash}' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'none'; upgrade-insecure-requests`;

const head = ({ title, desc, path, r, ld, search, preload = "" }) => `<!doctype html>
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
<meta property="og:image" content="${SITE}studio/og.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="The Finely Tossed logo: a slanted F and T with an orange and a green slash" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="theme-color" content="#131215" />
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml" />
<link rel="preload" href="${r}studio/fonts/young-serif.woff2" as="font" type="font/woff2" crossorigin />
${preload}<link rel="stylesheet" href="${r}studio/site.css" />
<script>${early}</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>`;

const header = (r, home) => `<a class="skip" href="#main">Skip to the content</a>
<header class="nav" id="nav">
  <a class="nav__home" href="${home ? "#top" : r}" aria-label="Finely Tossed, home">${logo(true)}<span>Finely Tossed</span></a>
  <nav class="nav__links" aria-label="Main">
    <a href="${home ? "" : r}#films">Films</a>
    <a href="${home ? "" : r}#services">Services</a>
    <a href="${home ? "" : r}#work">Work</a>
    <a href="${home ? "" : r}#founder">Founder</a>
  </nav>
  <a class="nav__ig" href="${IG}" target="_blank" rel="noopener" aria-label="Finely Tossed on Instagram, @finely_tossed"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.2" cy="6.8" r=".7" class="f"/></svg><span>@finely_tossed</span></a>
  <a class="btn btn--coral nav__cta" href="${home ? "" : r}#contact">Start a project</a>
</header>`;

const footer = (r, home) => `<footer class="foot">
  <div class="foot__steel" aria-hidden="true" data-steel><div class="sprite sprite--ft" data-src="${r}studio/art/ft.webp"></div></div>
  <div class="foot__row">
    <p class="foot__name">Finely Tossed<br /><span>App studio, India, since 2019</span></p>
    <ul>
      <li><a href="${IG}" target="_blank" rel="noopener">Instagram @finely_tossed</a></li>
      <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
      ${WHATSAPP ? `<li><a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
      <li><a href="https://www.linkedin.com/in/uddipandatta-694a212a2" target="_blank" rel="noopener">LinkedIn</a></li>
    </ul>
    <ul>
      <li><a href="${home ? "" : r}#work">All the work</a></li>
      <li><a href="${r}privacy/">Privacy</a></li>
      <li><a href="${r}terms/">Terms</a></li>
      <li><a href="#top">Back to top</a></li>
    </ul>
  </div>
  <p class="foot__c">© 2026 Finely Tossed</p>
</footer>`;

const org = { "@type": "Organization", "@id": SITE + "#studio", name: "Finely Tossed", url: SITE, logo: SITE + "studio/logo.png", foundingDate: "2019", areaServed: "IN", email: EMAIL, sameAs: [IG], description: "App studio in India. Apps, websites, automations, launch films and games.", founder: { "@id": SITE + "#founder" } };
const person = { "@type": "Person", "@id": SITE + "#founder", name: "Uddipan Datta", jobTitle: "Founder, Finely Tossed", nationality: "Indian", knowsLanguage: ["English", "Hindi", "Bengali"], worksFor: [{ "@id": SITE + "#studio" }, { "@type": "Organization", name: "The Oberoi Group" }], sameAs: ["https://www.linkedin.com/in/uddipandatta-694a212a2", "https://cooks.finelytossed.com"] };
delete person.nationality;

const playIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15L20 12z"/></svg>`;
const A = "studio/media/";
const loop = (p, r, alt, cls = "") => `<video class="loop ${cls}" data-src="${r}${A}${p.loop}" poster="${r}${A}${p.poster}" muted loop playsinline preload="none" aria-label="${esc(alt)}"></video>`;

const card = (p, i, r = "") => {
  const upright = p.ratio === "9 / 16";
  const film = p.slug === "godrej-trilogy";
  const shot = p.shot ? `<img src="${r}${A}${key(p)}-d.webp" alt="${esc(p.name)} on a laptop screen" width="1200" height="750" loading="lazy" decoding="async" />` : `<img src="${r}${A}${p.poster}" alt="${esc(film ? "The coastal road and the sea at Worli, from the film" : "A frame from the " + p.name + " film")}" width="1200" height="675" loading="lazy" decoding="async" />`;
  return `<li class="card${film ? " card--wide" : ""}" data-cats="${p.cats.join(" ")}">
  <article>
    <a class="card__pic" href="${r}work/${p.slug}/" tabindex="-1" aria-hidden="true">
      ${film ? loop(p, r, "", "") : shot}
      ${p.peek ? `<video class="peek${upright ? " peek--up" : ""}" data-src="${r}${A}${p.peek}" muted loop playsinline preload="none"></video>` : ""}
    </a>
    <div class="card__txt">
      <h3><a href="${r}work/${p.slug}/">${esc(p.name)}</a></h3>
      <span class="tag tag--${p.tag.split(" ")[0].toLowerCase()}">${p.tag}</span>
      <p>${esc(p.line)}${p.note ? ` <strong>${esc(p.note)}</strong>` : ""}</p>
      ${p.live ? `<a class="lnk" href="${p.live}" target="_blank" rel="noopener">${p.live.replace("https://", "")}</a>` : `<button class="lnk" type="button" data-film="${r}${A}${p.film}" data-title="${esc(p.name)}">Watch with sound</button>`}
    </div>
  </article>
</li>`;
};
function key(p) { return { "trident-agra": "trident", "uddipan-cooks": "cooks", "fresh-cut-salon": "salon", "ganga-to-gomti": "ganga" }[p.slug] || p.slug; }

const steps = [
  ["01", "We visit", "We sit where the work happens, at the pass, the front desk or the filing cabinet, and watch how the day actually runs."],
  ["02", "We draft", "You get a working preview on your own phone. Tap it, break it, tell us what's wrong."],
  ["03", "We build", "We finish it with you screen by screen, then put it live on your own address."],
  ["04", "We stay", "Hosting, fixes and changes after launch. The person who built it is the person who answers."],
];

const home = `${head({ title: "Finely Tossed · App studio in India, since 2019", desc: "Finely Tossed is an app studio in India. We design and build apps, websites, WhatsApp automations, launch films and games for people who would rather be running their business.", path: "", r: "", search: "Website of an app studio. A 3D frying pan tosses a chat bubble, a QR code, a coin, a book, a painting and a game controller, which land in a row of projects as you scroll. Films, a menu of services, nine live projects, kitchen-ticket process, founder and a contact form that prints a ticket.", ld: { "@context": "https://schema.org", "@graph": [org, person, { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "Finely Tossed", publisher: { "@id": SITE + "#studio" } }] } })}
<body class="home" id="top">
${header("", true)}
<main id="main">

<section class="hero" id="hero" aria-labelledby="h1">
  <div class="stage" id="stage">
    <canvas id="gl" aria-hidden="true"></canvas>
    <div class="art" id="art">
      <img class="art__still" id="still" src="studio/art/toss.webp" srcset="studio/art/toss-600.webp 600w, studio/art/toss.webp 1000w" sizes="(max-width: 860px) 46vh, 48vw" alt="A steel frying pan mid-toss. In the air above it: a chat bubble, a QR code, a rupee coin, an open book, a framed painting, a game controller and four app icons." width="1000" height="1000" fetchpriority="high" />
      <button class="art__toss" id="toss" type="button">Toss the pan</button>
    </div>
    <div class="hero__txt" id="heroTxt">
      <h1 id="h1" class="mask mask--load">${words("We build the software a business actually opens every day.")}</h1>
      <p class="hero__sub">We design and build apps, websites, automations, launch films and games for people who would rather be running their business than wrestling with software. The menu a guest scans, the booking page a client taps, the system that chases a missing document so a person doesn't have to.</p>
      <div class="hero__cta"><a class="btn btn--coral" href="#work">See live work</a><a class="btn btn--line" href="${WHATSAPP ? `https://wa.me/${WHATSAPP}?text=Hello%20Finely%20Tossed` : "#contact"}">Start a project</a></div>
      <p class="hero__trust">App studio, India, since 2019. 9 projects live. Founder-led.</p>
    </div>
    <p class="hero__chef" id="heroChef">The name comes from the kitchen. Uddipan Datta, who founded the studio, is a trained chef. He designs and builds every product himself, and he still cooks.</p>
    <div class="pass" id="pass">
      <h2 class="pass__h">Everything in the pan is something we built.</h2>
      <p class="pass__s">Pick one up to see how it was made. The controller is waiting for yours.</p>
      <ul class="pass__row">
        ${slots.map((s) => `<li><a href="work/${s}/"><i class="slot" data-obj="${by[s].obj}"></i><span>${esc(by[s].short || by[s].name)}</span></a></li>`).join("\n        ")}
        <li><a href="#contact" class="is-you"><i class="slot" data-obj="pad"></i><span>Yours, next</span></a></li>
      </ul>
    </div>
  </div>
</section>

<section class="films" id="films" aria-labelledby="films-h">
  <div class="films__grid">
    <figure class="film film--lead">
      <div class="film__box">${loop(by["godrej-trilogy"], "", "Clips from the Godrej Trilogy concept film: the Worli coast, the Sea Link and the tower, no sound")}
      <button class="film__play" type="button" data-film="${A}trilogy-film.mp4" data-title="Godrej Trilogy concept film">${playIcon}<span>Watch with sound<span class="sr">, Godrej Trilogy concept film</span></span></button></div>
      <figcaption><b>Concept film. Not an official Godrej Properties film.</b><span class="credit">${logo(true)}Film by Finely Tossed</span></figcaption>
    </figure>
    <figure class="film film--up">
      <div class="film__box">${loop(by.momentum, "", "Clips from the Momentum launch film, no sound")}
      <button class="film__play" type="button" data-film="${A}momentum-film.mp4" data-title="Momentum launch film">${playIcon}<span class="sr">Watch the Momentum launch film with sound</span></button></div>
      <figcaption><b>Momentum.</b> Launch film, 36 seconds.</figcaption>
    </figure>
    <div class="films__say">
      <h2 id="films-h" class="mask">${words("We make the film, too.")}</h2>
      <p>You've built something. Now somebody has to stop scrolling and understand it. We write, animate and render the film in the same studio that builds the product.</p>
      <button class="lnk films__pause" id="pause" type="button" aria-pressed="false">Pause the films</button>
    </div>
    <figure class="film film--tax">
      <div class="film__box">${loop(by.taxtray, "", "Clips from the Taxtray explainer, no sound")}
      <button class="film__play" type="button" data-film="${A}taxtray-film.mp4" data-title="Taxtray explainer">${playIcon}<span class="sr">Watch the Taxtray explainer with sound</span></button></div>
      <figcaption><b>Taxtray.</b> Explainer, 48 seconds.</figcaption>
    </figure>
  </div>
</section>

<section class="menu" id="services" aria-labelledby="menu-h">
  <div class="wrap">
    <h2 id="menu-h" class="mask">${words("What we make")}</h2>
    <ol class="menu__list">
      ${services.map(([art, name, text, proof]) => `<li class="dish">
        <div class="sprite sprite--16" data-src="studio/art/${art}.webp" aria-hidden="true"><img src="studio/art/${art}-0.webp" alt="" width="256" height="256" loading="lazy" decoding="async" /></div>
        <h3>${name}</h3>
        <p>${text}</p>
        <p class="dish__proof"><span>See it live</span>${proof.map(([h, t, id]) => `<a class="lnk" href="${h}"${id ? ` data-toss` : ""}${h.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(t)}</a>`).join("")}</p>
      </li>`).join("\n      ")}
    </ol>
  </div>
</section>

<section class="work" id="work" aria-labelledby="work-h">
  <div class="wrap">
    <h2 id="work-h" class="mask">${words("Nine things we built, all of them live. Open any one and use it.")}</h2>
    <p class="work__sub">And one concept film, which you can only watch.</p>
    <div class="filters" role="group" aria-label="Filter the work">
      ${[["all", "All"], ["hospitality", "Hospitality"], ["business", "Business tools"], ["apps", "Our apps"], ["films", "Films"]].map(([k, t], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${t}</button>`).join("")}
    </div>
    <p class="sr" id="count" role="status"></p>
    <ul class="cards" id="cards">
${projects.map((p, i) => card(p, i)).join("\n")}
    </ul>
  </div>
</section>

<section class="rail" id="process" aria-labelledby="rail-h">
  <div class="rail__pin">
    <h2 id="rail-h" class="mask">${words("You see it working before anyone writes a brochure about it.")}</h2>
    <div class="rail__bar" aria-hidden="true"></div>
    <ol class="rail__track" id="track">
      ${steps.map(([n, t, d]) => `<li class="ticket"><span class="ticket__n">${n}</span><h3>${t}</h3><p>${d}</p></li>`).join("\n      ")}
    </ol>
  </div>
</section>

<section class="founder" id="founder" aria-labelledby="founder-h">
  <div class="wrap founder__grid">
    <figure><img src="${A}chef.webp" alt="Uddipan Datta in chef's whites, black and white photograph" width="720" height="1280" loading="lazy" decoding="async" /></figure>
    <div>
      <h2 id="founder-h" class="mask">${words("Uddipan Datta")}</h2>
      <p class="founder__role">Founder, Finely Tossed. India.</p>
      <p>Uddipan is a trained chef and a Culinary Associate with The Oberoi Group, which is why so much of the studio's work is for hotels, restaurants and the businesses around them.</p>
      <p>He designs and builds every product himself, and he still cooks. He works in English, Hindi and Bengali.</p>
      <p class="founder__links"><a class="lnk" href="https://cooks.finelytossed.com" target="_blank" rel="noopener">See his cooking</a><a class="lnk" href="https://www.linkedin.com/in/uddipandatta-694a212a2" target="_blank" rel="noopener">LinkedIn</a></p>
      <ol class="years">
        <li><b>2019</b><p>Finely Tossed starts.</p></li>
        <li><b>2024</b><p>Uddipan joins the kitchens of The Oberoi Group: high-volume service and live stations, in full view of the guest. He is still there.</p></li>
        <li><b>2026</b><p>All nine live projects on this page, and the Trilogy film, are from this year. The studio is older than the work you can open today.</p></li>
      </ol>
    </div>
  </div>
</section>

<section class="proof" aria-labelledby="proof-h">
  <div class="wrap">
    <h2 id="proof-h"><span class="proof__n">9</span> <span>projects live today</span></h2>
    <dl>
      <div><dt>Hospitality</dt><dd><a href="work/trident-agra/">Trident Agra</a>, <a href="work/ganga-to-gomti/">Ganga to Gomti</a>, <a href="work/uddipan-cooks/">Uddipan Cooks</a></dd></div>
      <div><dt>CA firms</dt><dd><a href="work/taxtray/">Taxtray</a></dd></div>
      <div><dt>Salons</dt><dd><a href="work/fresh-cut-salon/">Fresh Cut N' Skin Care</a></dd></div>
      <div><dt>Personal apps</dt><dd><a href="work/momentum/">Momentum</a>, <a href="work/vitrine/">Vitrine</a>, <a href="work/shoebox/">Shoebox</a>, <a href="work/folio/">Folio</a></dd></div>
    </dl>
  </div>
</section>

<section class="contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap contact__grid">
    <div class="contact__l">
      <h2 id="contact-h" class="mask">${words("Got something to build?")}</h2>
      <form id="order" novalidate>
        <label for="who">Your name</label>
        <input id="who" name="who" type="text" autocomplete="name" maxlength="60" />
        <fieldset><legend>What do you need?</legend>
          <div class="chips">${["An app", "A website", "An automation", "A film", "A menu or QR", "A game"].map((t, i) => `<label><input type="checkbox" id="need${i}" name="need" value="${t}" /><span>${t}</span></label>`).join("")}</div>
        </fieldset>
        <label for="brief">Tell us in a line</label>
        <textarea id="brief" name="brief" rows="3" maxlength="400" aria-describedby="err" placeholder="We run a 20-room guest house and want guests to book direct."></textarea>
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
          <a class="btn ${WHATSAPP ? "btn--dark-line" : "btn--ink"}" id="sendMail" data-to="${EMAIL}" href="mailto:${EMAIL}">Send it by email</a>
          <button class="lnk" type="button" id="copy">Copy the ticket</button>
        </div>
      </div></div>
      <ul class="direct">
        ${WHATSAPP ? `<li><a class="lnk" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
        <li><a class="lnk" href="${IG}" target="_blank" rel="noopener">Instagram @finely_tossed</a></li>
        <li><a class="lnk" href="mailto:${EMAIL}?subject=Hello%20Finely%20Tossed">${EMAIL}</a></li>
      </ul>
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
  return `<dialog class="cinema" id="cinema" aria-labelledby="cinema-t"><div class="cinema__bar"><p id="cinema-t"></p><button type="button" class="btn btn--line" id="cinemaX">Close</button></div><video id="cinemaV" controls playsinline preload="none"></video><p class="cinema__note" id="cinemaN"></p></dialog>`;
}

const casePage = (p, i) => {
  const r = "../../", next = projects[(i + 1) % projects.length], k = key(p);
  const ld = { "@context": "https://schema.org", "@graph": [org, person,
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Finely Tossed", item: SITE }, { "@type": "ListItem", position: 2, name: p.name, item: `${SITE}work/${p.slug}/` }] },
    { "@type": "CreativeWork", name: p.name, url: p.live || `${SITE}work/${p.slug}/`, description: p.desc, dateCreated: p.year, creator: { "@id": SITE + "#studio" }, image: `${SITE}${A}${p.poster || k + "-d.webp"}` },
    ...(p.film ? [{ "@type": "VideoObject", name: `${p.name} film`, description: p.desc, thumbnailUrl: `${SITE}${A}${p.poster}`, contentUrl: `${SITE}${A}${p.film}`, uploadDate: "2026-12-27", creator: { "@id": SITE + "#studio" } }] : [])] };
  const film = p.film ? `<figure class="cs__film${p.ratio === "9 / 16" ? " cs__film--up" : ""}"><video controls playsinline preload="none" poster="${r}${A}${p.poster}" aria-label="${esc(p.name)} film"${p.sound ? "" : " muted"}><source src="${r}${A}${p.film}" type="video/mp4" /></video>${p.note ? `<figcaption><b>${esc(p.note)}</b> Film by Finely Tossed.</figcaption>` : p.sound ? "" : "<figcaption>This cut has no sound.</figcaption>"}</figure>` : "";
  const shots = p.shot ? `<div class="cs__shots"><img src="${r}${A}${k}-d.webp" alt="${esc(p.name)} on a laptop screen" width="1200" height="750" ${p.film ? 'loading="lazy"' : 'fetchpriority="high"'} /><img src="${r}${A}${k}-m.webp" alt="${esc(p.name)} on a phone" width="480" height="1038" loading="lazy" /></div>` : k === "ganga" ? `<div class="cs__shots cs__shots--one"><img src="${r}${A}ganga-m.webp" alt="The Ganga to Gomti menu on a phone" width="480" height="1038" loading="lazy" /></div>` : "";
  return `${head({ title: p.title, desc: p.desc, path: `work/${p.slug}/`, r, ld })}
<body class="case" id="top">
${header(r, false)}
<main id="main">
  <section class="cs__top"><div class="wrap">
    <p class="cs__kind"><a href="${r}#work">Work</a><span>${esc(p.name)}</span><span class="tag tag--${p.tag.split(" ")[0].toLowerCase()}">${p.tag}</span></p>
    <h1 class="mask mask--load">${words(p.h1)}</h1>
    <p class="cs__line">${esc(p.line)}</p>
    ${p.live ? `<a class="btn btn--coral" href="${p.live}" target="_blank" rel="noopener">Open ${esc(p.short || p.name)}</a>` : ""}
  </div></section>
  <section class="cs__media${p.film && p.ratio === "9 / 16" ? " cs__media--up" : ""}"><div class="wrap">${p.film && p.ratio !== "9 / 16" ? film + shots : shots + film}</div></section>
  <section class="cs__txt"><div class="wrap">
    <div><h2>The problem</h2>${p.problem.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
    <div><h2>What we built</h2><ul>${p.build.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${p.live ? `<p><a class="lnk" href="${p.live}" target="_blank" rel="noopener">${p.live.replace("https://", "")}</a></p>` : ""}</div>
  </div></section>
  <section class="cs__next"><div class="wrap">
    <a href="${r}work/${next.slug}/"><span>Next</span><b>${esc(next.name)}</b></a>
    <a class="btn btn--ink" href="${r}#contact">Start a project</a>
  </div></section>
</main>
${footer(r, false)}
<script src="${r}studio/main.js" type="module"></script>
</body>
</html>`;
};

const put = (f, s) => { const p = join(out, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };
put("index.html", home);
projects.forEach((p, i) => put(`work/${p.slug}/index.html`, casePage(p, i)));
put("studio/site.css", readFileSync(join(here, "site.css"), "utf8"));
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", ...projects.map((p) => `work/${p.slug}/`), "privacy/", "terms/"].map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
await build({ entryPoints: { main: join(here, "main.js"), scene: join(here, "scene.js") }, bundle: true, splitting: false, format: "esm", minify: true, target: "es2020", outdir: join(out, "studio"), legalComments: "none", external: ["./scene.js"], nodePaths: [join(here, "node_modules")] });
// The texture decoder needs eval, which the page's own policy forbids. As a worker file of its own it runs outside that policy.
const libs = join(here, "node_modules/three/examples/jsm/libs");
const fn = KTX2Loader.BasisWorker.toString();
put("studio/3d/ktx2-worker.js", ["EngineFormat", "EngineType", "TranscoderFormat", "BasisFormat"].map((k) => `let _${k} = ${JSON.stringify(KTX2Loader[k])};`).join("\n") + readFileSync(join(libs, "basis/basis_transcoder.js"), "utf8") + "\n" + fn.slice(fn.indexOf("{") + 1, fn.lastIndexOf("}")));
copyFileSync(join(libs, "basis/basis_transcoder.wasm"), join(out, "studio/3d/basis_transcoder.wasm"));
for (const f of ["draco_wasm_wrapper.js", "draco_decoder.wasm"]) copyFileSync(join(libs, "draco/gltf", f), join(out, "studio/3d", f));
console.log("built", projects.length, "case pages");
