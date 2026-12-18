"""Write privacy.html, terms.html, favicon.svg and app manifest for each app site."""
import json, os
SITES = {
  "drape":    dict(name="Drape", bg="#efe9df", accent="#4a5a2b", glyph="D", font="Newsreader", what="the pieces you add, their photos, your looks and your calendar", extra=""),
  "momentum": dict(name="Momentum", bg="#f1efe7", accent="#14463a", glyph="M", font="Archivo", what="the amounts, categories, notes and budgets you enter", extra="Momentum is a record keeper, not financial advice. Check important numbers against your bank statements."),
  "vitrine":  dict(name="Vitrine", bg="#14120f", accent="#b8955a", glyph="V", font="EB Garamond", what="the works you save and the notes you write", extra="The artworks shown are in the public domain. Images come from Wikimedia Commons; each work's page credits its source."),
  "shoebox":  dict(name="Shoebox", bg="#f2ede4", accent="#2741c9", glyph="S", font="Schibsted Grotesk", what="the screenshots you add, the text read from them, and your albums", extra="Text is read from your screenshots on your device. Nothing is uploaded."),
  "folio":    dict(name="Folio", bg="#f4eee1", accent="#1d3a5f", glyph="F", font="Literata", what="the pages you scan, the text read from them, and your books", extra="Text recognition runs on your device. Nothing is uploaded."),
}
CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
def page(s, title, body):
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{title} · {s['name']}</title><link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="fonts.css"><link rel="stylesheet" href="lib/base.css"></head>
<body><main class="doc"><a class="back" href="./">Back to {s['name']}</a>{body}</main>
<footer class="foot"><div class="wrap"><span>{s['name']}, made by <a href="https://finelytossed.com">Finely Tossed</a></span><nav><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a></nav></div></footer></body></html>
"""
for d, s in SITES.items():
    if not os.path.isdir(d): continue
    priv = f"""<h1>Privacy</h1><p>Last updated 18 December 2026.</p>
<h2>What {s['name']} keeps</h2><p>{s['name']} stores {s['what']} in your browser's own storage on this device. There is no account, and none of it is sent to us or anyone else.</p>
<h2>What we collect</h2><p>Nothing. {s['name']} has no analytics, no ads, no trackers and no cookies. The site is served by Cloudflare, which keeps standard request logs (such as IP address and time) to run and protect the service.</p>
<h2>Deleting your data</h2><p>Clear this site's data in your browser settings, or remove items inside the app. Because nothing is stored with us, there is nothing for us to delete.</p>
{f'<h2>Good to know</h2><p>{s["extra"]}</p>' if s['extra'] else ''}
<h2>Contact</h2><p>Questions: write to Finely Tossed through <a href="https://finelytossed.com">finelytossed.com</a>.</p>"""
    terms = f"""<h1>Terms</h1><p>Last updated 18 December 2026.</p>
<h2>Free to use</h2><p>{s['name']} is free. There are no plans, trials or in-app purchases.</p>
<h2>Your content</h2><p>What you add stays yours and stays on your device. Keep your own backups of anything important; clearing your browser's data removes it.</p>
<h2>As is</h2><p>{s['name']} is provided as is, without warranties. We aren't liable for losses that come from using it. {s['extra']}</p>
<h2>Changes</h2><p>We may update these terms; the date above will change when we do.</p>
<h2>Who we are</h2><p>{s['name']} is made by Finely Tossed, an app studio in India. <a href="https://finelytossed.com">finelytossed.com</a></p>"""
    open(f"{d}/privacy.html","w").write(page(s,"Privacy",priv))
    open(f"{d}/terms.html","w").write(page(s,"Terms",terms))
    ink = "#f4efe6" if s['bg'] < "#5" else s['bg']
    open(f"{d}/favicon.svg","w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="{s["accent"]}"/><text x="32" y="45" text-anchor="middle" font-family="Georgia,serif" font-size="38" fill="{s["bg"] if s["bg"]>"#5" else "#f4efe6"}">{s["glyph"]}</text></svg>')
    os.makedirs(f"{d}/app", exist_ok=True)
    json.dump({"name": s['name'], "short_name": s['name'], "start_url": "./", "display": "standalone", "background_color": s['bg'], "theme_color": s['bg'], "icons": [{"src": "../favicon.svg", "sizes": "any", "type": "image/svg+xml"}]}, open(f"{d}/app/manifest.webmanifest","w"), indent=1)
print("ok")
