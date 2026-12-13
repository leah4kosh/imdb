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

import json
words, seen = [], set()
for part in sorted((here / "dict").glob("part*.json")):
    try:
        data = json.loads(part.read_text(encoding="utf-8"))
    except Exception as e:
        print("skipping", part.name, e)
        continue
    for d in data:
        key = d["fr"].strip().lower()
        if key in seen:
            continue
        seen.add(key)
        w = {k: d.get(k, "") for k in ("fr", "he", "en", "hp", "em", "cat")}
        if part.stem in ("part1", "part2", "part3", "part4", "part5"):
            w["b"] = 1
        words.append(w)
dict_js = json.dumps(words, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")

html = (here / "template.html").read_text(encoding="utf-8").replace("/*FONTFACE*/", css)
html = html.replace("/*DICT*/[]", dict_js)
game = {}
for f in sorted((here / "game").glob("*.webp")):
    game[f.stem] = "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode()
html = html.replace("/*GAMEJS*/", (here / "game" / "game.js").read_text(encoding="utf-8"))
html = html.replace("/*GAME*/{}", json.dumps(game))
html = html.replace("/*GMETA*/{}", (here / "game" / "meta.json").read_text(encoding="utf-8"))
print("dictionary words:", len(words))
(here / "index.html").write_text(html, encoding="utf-8")
print("built", len(html), "bytes")
