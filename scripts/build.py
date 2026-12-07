import argparse
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent.parent / "assets"
VENDOR = HERE / "vendor"

ADDONS = [
    ("gsap", r"data-(split|morph|flip)\b", ["gsap.min.js"]),
    ("splittext", r"data-split\b", ["SplitText.min.js"]),
    ("morphsvg", r"data-morph\b", ["MorphSVGPlugin.min.js"]),
    ("flip", r"data-flip\b", ["Flip.min.js"]),
    ("rough-notation", r"data-mark\b", ["rough-notation.js"]),
    ("prism", r"data-code\b", ["prism.js"]),
    ("mermaid", r"class=\"[^\"]*\bmermaid\b", ["mermaid.js"]),
    ("qrcode", r"data-qr\b", ["qrcode.js"]),
    ("three", r"data-motif=\"(crystal|globe)\"", ["three.js"]),
]


def detect(html):
    body = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    body = re.sub(r"<aside class=\"notes\">.*?</aside>", "", body, flags=re.S)
    used, files = [], []
    for name, pattern, needs in ADDONS:
        if re.search(pattern, body):
            used.append(name)
            for f in needs:
                if f not in files:
                    files.append(f)
    return used, files


def inline_script(code):
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"


def main():
    ap = argparse.ArgumentParser(description="Inline the vision engine, add-ons and only the libraries the page uses into one self-contained HTML file.")
    ap.add_argument("source")
    ap.add_argument("output")
    ap.add_argument("--list", action="store_true", help="only print which add-ons the page uses")
    args = ap.parse_args()
    src = pathlib.Path(args.source)
    html = src.read_text(encoding="utf-8")
    used, files = detect(html)
    if args.list:
        print(", ".join(used) or "none")
        return
    css = (HERE / "engine.css").read_text(encoding="utf-8")
    js = (HERE / "engine.js").read_text(encoding="utf-8")
    link = re.compile(r'<link[^>]+href="(?:\./)?engine\.css"[^>]*>')
    script = re.compile(r'<script[^>]+src="(?:\./)?engine\.js"[^>]*>\s*</script>')
    addon_tag = re.compile(r'<script[^>]+src="(?:\./)?addons\.js"[^>]*>\s*</script>\s*')
    if not link.search(html) or not script.search(html):
        sys.exit("Expected <link href=\"engine.css\"> and <script src=\"engine.js\"></script> in the source.")
    html = addon_tag.sub("", html)
    parts = []
    if used:
        for f in files:
            parts.append(inline_script((VENDOR / f).read_text(encoding="utf-8")))
        parts.append(inline_script((HERE / "addons.js").read_text(encoding="utf-8")))
    parts.append(inline_script(js))
    html = link.sub(lambda m: "<style>\n" + css + "\n</style>", html, count=1)
    html = script.sub(lambda m: "\n".join(parts), html, count=1)
    out = pathlib.Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    kb = out.stat().st_size // 1024
    print(f"wrote {out} ({kb} KB) add-ons: {', '.join(used) or 'none'}")
    if kb > 2500:
        print("note: large file, mostly Mermaid. Use data-draw SVG diagrams instead if the deck only has one or two simple diagrams.")


if __name__ == "__main__":
    main()
