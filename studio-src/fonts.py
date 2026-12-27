# The two fonts for phones and laptops without Apple's own (Android, Windows, Linux), cut down to the letters
# and weights the site uses. Apple devices keep SF Pro and download nothing: see --sans in site.css.
#   pip install fonttools brotli; npm pack inter-ui@4.1.1 @fontsource-variable/geist-mono@6.0.1, unpack both, then
#   python3 fonts.py <InterVariable.woff2> <geist-mono-latin-wght-normal.woff2>
import io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

LETTERS = "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-200D,U+2010-2015,U+2018-201E,U+2022,U+2026,U+2032-2033,U+2039-203A,U+20AC,U+20B9,U+2122,U+2190-2193,U+2197,U+2212,U+2215"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "studio", "fonts")


def cut(src, name, weights):
    options = subset.Options()
    options.layout_features = ["kern", "calt", "ccmp", "locl", "mark", "mkmk", "liga", "case"]
    options.hinting = False
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 25]
    options.notdef_outline = True
    font = TTFont(src, lazy=False)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=subset.parse_unicodes(LETTERS))
    cutter.subset(font)
    font.flavor = None
    plain = io.BytesIO()
    font.save(plain)
    plain.seek(0)
    font = instancer.instantiateVariableFont(TTFont(plain), {"wght": weights})
    font.flavor = "woff2"
    font.save(os.path.join(OUT, name))
    print(name, os.path.getsize(os.path.join(OUT, name)))


cut(sys.argv[1], "sans.woff2", (400, 800))
cut(sys.argv[2], "mono.woff2", (400, 700))
