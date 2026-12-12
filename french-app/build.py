# Builds index.html from template.html with the fonts embedded,
# so the app works as a single file without internet.
import base64, pathlib

here = pathlib.Path(__file__).parent
fonts = [
    ("Fredoka", "fredoka.woff2", "600", ""),
    ("Rubik", "rubik-he.woff2", "300 900", "U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F"),
    ("Rubik", "rubik-la.woff2", "300 900", ""),
    ("EcritureFR", "cursive.woff2", "400", ""),
]
css = ""
for fam, file, weight, rng in fonts:
    data = base64.b64encode((here / "fonts" / file).read_bytes()).decode()
    css += f"@font-face{{font-family:'{fam}';font-weight:{weight};font-display:swap;src:url(data:font/woff2;base64,{data}) format('woff2');"
    css += f"unicode-range:{rng};}}\n" if rng else "}\n"

html = (here / "template.html").read_text(encoding="utf-8").replace("/*FONTFACE*/", css)
(here / "index.html").write_text(html, encoding="utf-8")
print("built", len(html), "bytes")
