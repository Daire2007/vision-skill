import argparse
import json
import pathlib
import shutil
import sys

from playwright.sync_api import sync_playwright

MEASURE = """
() => {
  const out = [];
  const slides = Array.from(document.querySelectorAll('.slide'));
  slides.forEach((s, i) => {
    if (s.hidden) return;
    const box = s.getBoundingClientRect();
    const clone = s.cloneNode(true);
    clone.querySelectorAll('.notes, svg, script, style, pre, .mermaid, .qr').forEach(n => n.remove());
    const words = (clone.textContent || '').trim().split(/\\s+/).filter(Boolean).length;
    const spill = [];
    s.querySelectorAll('h1,h2,h3,p,li,.card,.stat,.media,img,table,.bar,.steps > *').forEach(el => {
      if (el.closest('.notes')) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (r.right > box.right + 2 || r.bottom > box.bottom + 2 || r.left < box.left - 2) spill.push((el.className || el.tagName) + ': ' + (el.textContent || '').trim().slice(0, 40));
    });
    const tiny = [];
    s.querySelectorAll('p,li,span,b,h3').forEach(el => {
      if (el.closest('.notes, .footer, .kicker, .tag, pre, .mermaid, .qr')) return;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < box.width / 100 && (el.textContent || '').trim()) tiny.push((el.textContent || '').trim().slice(0, 30));
    });
    out.push({ index: i + 1, title: s.dataset.title || (s.querySelector('h1,h2')?.textContent || '').trim(), words, spill: spill.slice(0, 5), tiny: tiny.slice(0, 3) });
  });
  return out;
}
"""


def chrome_path():
    for name in ("google-chrome", "chromium", "chromium-browser"):
        p = shutil.which(name)
        if p:
            return p
    return None


def main():
    ap = argparse.ArgumentParser(description="Screenshot every slide or section on desktop and phone, and report problems.")
    ap.add_argument("html")
    ap.add_argument("--out", default="vision-check")
    ap.add_argument("--max-words", type=int, default=55)
    args = ap.parse_args()
    src = pathlib.Path(args.html).resolve()
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    if 'src="engine.js"' in src.read_text(encoding="utf-8") or "src=\"./engine.js\"" in src.read_text(encoding="utf-8"):
        sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
        import build
        built = out / "built.html"
        sys.argv = ["build.py", str(src), str(built)]
        build.main()
        src = built.resolve()
    url = src.as_uri()
    report = {"errors": [], "slides": [], "problems": []}
    with sync_playwright() as p:
        exe = chrome_path()
        browser = p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch()
        for label, vp, scale in (("desktop", {"width": 1600, "height": 1000}, 1), ("phone", {"width": 390, "height": 844}, 2)):
            page = browser.new_page(viewport=vp, device_scale_factor=scale)
            page.on("pageerror", lambda e: report["errors"].append(str(e)))
            page.on("console", lambda m: report["errors"].append(m.text) if m.type == "error" else None)
            page.goto(url)
            page.wait_for_timeout(1200)
            is_deck = page.locator(".deck").count() > 0
            if is_deck:
                n = page.locator(".slide").count()
                for i in range(1, n + 1):
                    steps = page.evaluate(f"(() => {{ const s = document.querySelectorAll('.slide')[{i - 1}]; const a = Array.from(s.querySelectorAll('[data-step]'), e => Number(e.dataset.step) || 1); return a.length ? Math.max(...a) : 0; }})()")
                    page.evaluate(f"location.hash = '#s{i}-{steps}'")
                    page.wait_for_timeout(1600)
                    page.locator(".slide:not([hidden])").first.screenshot(path=str(out / f"{label}-{i:02d}.png"))
                    if label == "desktop":
                        for row in page.evaluate(MEASURE):
                            row["index"] = i
                            report["slides"].append(row)
            else:
                h = page.evaluate("document.body.scrollHeight")
                y = 0
                while y < h:
                    page.evaluate(f"window.scrollTo(0, {y})")
                    page.wait_for_timeout(350)
                    y += vp["height"] // 2
                    h = page.evaluate("document.body.scrollHeight")
                page.wait_for_timeout(1200)
                page.screenshot(path=str(out / f"{label}-page.png"), full_page=True)
                wide = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                if wide:
                    report["problems"].append(f"{label}: page is wider than the screen (horizontal scroll)")
            page.close()
        browser.close()
    for s in report["slides"]:
        if s["words"] > args.max_words:
            report["problems"].append(f"slide {s['index']} '{s['title']}': {s['words']} words on screen, cut it down")
        if s["spill"]:
            report["problems"].append(f"slide {s['index']} '{s['title']}': content spills off the slide: {s['spill']}")
        if s["tiny"]:
            report["problems"].append(f"slide {s['index']} '{s['title']}': text too small to read from the back: {s['tiny']}")
    report["warnings"] = sorted({e for e in report["errors"] if "net::ERR" in e})
    report["errors"] = sorted({e for e in report["errors"] if "net::ERR" not in e})
    (out / "report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps({"errors": report["errors"], "warnings": report["warnings"], "problems": report["problems"], "screenshots": str(out)}, indent=2))
    sys.exit(1 if report["errors"] or report["problems"] else 0)


if __name__ == "__main__":
    main()
