# The small-text fonts of the six sites, cut down to the letters and weights they use. All are SIL Open Font License.
#   for each: npm pack @fontsource-variable/<name> (or @fontsource/<name>), unpack into one folder, then
#   pip install fonttools brotli; python3 small-fonts.py <that folder>
import io, os, sys, glob
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
LETTERS = "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2010-2015,U+2018-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+20B9,U+2122,U+2190-2193,U+2197,U+2212"
JOBS = [
    ("variable-martian-grotesk", "martian-grotesk-latin{}-standard-normal", {"wght": (380, 700), "wdth": 100}, "studio/fonts/small"),
    ("special-gothic-expanded-one", "special-gothic-expanded-one-latin{}-400-normal", {}, "studio/fonts/label"),
    ("sansita", "sansita-latin{}-400-normal", {}, "source/public/fonts/sansita"),
    ("sansita", "sansita-latin{}-700-normal", {}, "source/public/fonts/sansita-700"),
    ("variable-anybody", "anybody-latin{}-standard-normal", {"wght": (400, 700), "wdth": 100}, "momentum/fonts/anybody"),
    ("variable-reem-kufi", "reem-kufi-latin{}-wght-normal", {}, "vitrine/fonts/reemkufi"),
    ("variable-stack-sans-notch", "stack-sans-notch-latin{}-wght-normal", {"wght": (350, 700)}, "folio/fonts/notch"),
    ("variable-winky-sans", "winky-sans-latin{}-wght-normal", {"wght": (400, 800)}, "shoebox/fonts/winky"),
]
src = sys.argv[1]
for pack, name, axes, out in JOBS:
    # latin and latin-ext (only for the rupee sign) are separate files; each becomes its own small woff2
    for ext in ("", "-ext"):
        found = glob.glob(f"{src}/fontsource-{pack}-*/package/files/{name.format(ext)}.woff2")
        if not found: print("  none", out + ext); continue
        o = subset.Options(); o.layout_features = ["*"]; o.hinting = False; o.notdef_outline = True
        f = TTFont(found[0], lazy=False); want = subset.parse_unicodes(LETTERS)
        if ext: want = [0x20B9]
        if not set(want) & set(f.getBestCmap()): print("  no rupee", out); continue
        c = subset.Subsetter(o); c.populate(unicodes=want); c.subset(f); f.flavor = None
        b = io.BytesIO(); f.save(b); b.seek(0); f = TTFont(b)
        if "fvar" in f and axes: f = instancer.instantiateVariableFont(f, axes)
        f.flavor = "woff2"; path = os.path.join(ROOT, out + ("-rs" if ext else "") + ".woff2"); os.makedirs(os.path.dirname(path), exist_ok=True); f.save(path)
        print(out + ext, os.path.getsize(path), "upm", f["head"].unitsPerEm, "xh", getattr(f["OS/2"], "sxHeight", 0), "arrow", 0x2192 in f.getBestCmap())
