// Serves every site in this repo on finelytossed.com (Cloudflare Workers + static assets).
// Each hostname maps to a folder in the repo. To add a new site:
//   1. put its static files in a new folder (e.g. bakery/)
//   2. add "bakery.finelytossed.com": "/bakery" to SITES below
//   3. add { "pattern": "bakery.finelytossed.com", "custom_domain": true } to routes in wrangler.jsonc
// Pushing to main deploys it (see .github/workflows/deploy-cloudflare.yml).

const APEX = "finelytossed.com";

const SITES = {
  "finelytossed.com": "",            // Finely Tossed studio site (repo root)
  "cooks.finelytossed.com": "/cooks", // Uddipan Cooks, the culinary portfolio
  "salon.finelytossed.com": "/salon",
  "trident.finelytossed.com": "/trident",
  "gangagomti.finelytossed.com": "/gangagomti",
  "sagar.finelytossed.com": "/sagar",   // Sagar Singh, culinary portfolio
  // Five free portfolio apps (landing page at /, the app itself at /app/)
  "drape.finelytossed.com": "/drape",
  "momentum.finelytossed.com": "/momentum",
  "vitrine.finelytossed.com": "/vitrine",
  "shoebox.finelytossed.com": "/shoebox",
  "folio.finelytossed.com": "/folio",
};

// Headers sent with every response, on every site.
const BASE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

// Extra headers per site. The portfolio and salon pages carry their own CSP <meta> tag.
const SITE_HEADERS = {
  "/folio": {
    // Folio's scanner may open the camera on its own page.
    "Permissions-Policy": "camera=(self), microphone=(), geolocation=(), payment=()",
  },
  "/trident": {
    // Same policy as trident/_headers
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://ntfy.sh; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "X-Robots-Tag": "noindex, nofollow",
  },
  "/sagar": {
    // Same policy as the page's own CSP meta tag, plus no framing.
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests",
  },
  "/gangagomti": {
    // Same policy as the pages' own CSP meta tag, plus no framing.
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests",
    "Cross-Origin-Opener-Policy": "same-origin",
    "X-Robots-Tag": "noindex, nofollow",
  },
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // Nobody reads or changes a page on the way: plain http always moves to https.
    if (url.protocol === "http:" && host.endsWith(APEX)) {
      return Response.redirect(`https://${host}${url.pathname}${url.search}`, 301);
    }

    if (host === "www." + APEX) {
      return Response.redirect(`https://${APEX}${url.pathname}${url.search}`, 301);
    }

    const prefix = SITES[host];
    if (prefix === undefined) return new Response("Not found", { status: 404 });

    // On the apex, send old GitHub-style paths (/salon/, /trident/) to their subdomain.
    if (prefix === "") {
      for (const [siteHost, folder] of Object.entries(SITES)) {
        if (folder && (url.pathname === folder || url.pathname.startsWith(folder + "/"))) {
          const rest = url.pathname.slice(folder.length) || "/";
          return Response.redirect(`https://${siteHost}${rest}${url.search}`, 301);
        }
      }
    }

    const assetUrl = new URL(url);
    assetUrl.pathname = prefix + url.pathname;
    const assetRes = await env.ASSETS.fetch(new Request(assetUrl, request));
    const res = new Response(assetRes.body, assetRes);

    // Asset redirects (e.g. /salon/index.html -> /salon/) come back with the folder in them.
    const loc = res.headers.get("Location");
    if (loc && prefix) {
      const l = new URL(loc, assetUrl);
      if (l.pathname === prefix || l.pathname.startsWith(prefix + "/")) {
        res.headers.set("Location", (l.pathname.slice(prefix.length) || "/") + l.search);
      }
    }

    // The studio site has its own page for a wrong address.
    if (res.status === 404 && !prefix && request.headers.get("Accept")?.includes("text/html")) {
      const lost = await env.ASSETS.fetch(new URL("/404", url));
      if (lost.ok) {
        const page = new Response(lost.body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
        for (const [k, v] of Object.entries(BASE_HEADERS)) page.headers.set(k, v);
        return page;
      }
    }

    if (res.status === 404 && !assetRes.headers.get("Content-Type")?.includes("html")) {
      res.headers.set("Content-Type", "text/plain; charset=utf-8");
    }

    for (const [k, v] of Object.entries(BASE_HEADERS)) res.headers.set(k, v);
    for (const [k, v] of Object.entries(SITE_HEADERS[prefix] || {})) res.headers.set(k, v);
    return res;
  },
};
