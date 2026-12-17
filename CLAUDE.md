# Hosting rule

Every website in this repo is served on Cloudflare under **finelytossed.com** (Uddipan's rule since 3 Dec 2026).
GitHub Pages (udddipandatta-web.github.io) keeps serving the same files as a mirror.

- One Cloudflare Worker (`finelytossed-sites`) serves all sites: `wrangler.jsonc` + `cloudflare/worker.js`.
- Hostname -> folder: finelytossed.com -> repo root (Finely Tossed studio site, files in studio/), cooks.finelytossed.com -> cooks/ (culinary portfolio, Vite source in source/; build into cooks/), salon.finelytossed.com -> salon/, trident.finelytossed.com -> trident/.
- To add a new site: new folder, add it to `SITES` in `cloudflare/worker.js`, add a custom-domain route in `wrangler.jsonc`.
- Pushing to `main` deploys via `.github/workflows/deploy-cloudflare.yml` (needs the `CLOUDFLARE_API_TOKEN` repo secret).
- Never show Uddipan's own phone number on the portfolio. Keep each page's CSP meta tag / the Trident CSP header.
