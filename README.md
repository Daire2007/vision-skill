# /vision

A Claude skill for building animated, interactive presentations and one-page sites as plain HTML. Mostly made for work and team presentations, but it'll do event pages, portfolios and explainers too.

Every deck gets its own signature motif (spinning rings, a hex lattice, a kaleidoscope, orbits, contours, dots, origami, ribbons, or one of the two 3D ones) that reacts to the mouse, taps and music. Then there's a small set of tools for the actual content: step-by-step reveals, count-up numbers, before/after sliders, self-drawing diagrams, speaker notes and a presenter view that stays in sync across two windows.

The whole point is decks that look properly designed without turning into slop. So the skill limits on-screen text, wants real headlines instead of "Overview", and only allows a couple of effects per deck.

## Add-ons

Each add-on is switched on with an attribute on the element. `build.py` only pulls in the libraries a deck actually uses, so a plain deck stays at about 68 KB.

| Attribute | What it does | Library |
|---|---|---|
| `data-split` | Titles build in letter by letter, word by word or line by line | GSAP SplitText |
| `data-morph` | One SVG shape turns into another as you click | GSAP MorphSVG |
| `data-flip` | Cards glide into a new layout, e.g. to show a ranking | GSAP Flip |
| `data-mark` | Hand-drawn circles, underlines and highlights, one per click | Rough Notation |
| `data-vt` | An element flies and grows from one slide into the next | View Transitions API |
| `data-code` | Highlighted code with a line marker that moves per click | Prism |
| `class="mermaid"` | Diagrams written as text, themed to the deck and drawn in | Mermaid (tiny build) |
| `data-qr` | A QR code for the close slide | qrcode-generator |
| `data-motif="crystal"` / `"globe"` | 3D motifs | Three.js |

Full markup for everything is in `references/patterns.md`, section 8.

## Layout

```
SKILL.md              how Claude should use it, step by step
references/patterns.md  layouts, interactions, themes, motion rules, add-ons
assets/engine.js/.css the engine (no dependencies)
assets/addons.js      wires up the add-ons
assets/vendor/        the add-on libraries, licences in LICENSES.txt
assets/*-template.html  starting points for a deck or a page
scripts/build.py      inlines everything into one self-contained HTML file
scripts/check.py      screenshots every slide on desktop and phone and flags problems
examples/             demo deck using every add-on
```

## Using it without Claude

```
python3 scripts/build.py examples/addons-demo.html demo.html
```

Open `demo.html` in a browser. Arrow keys, space or swipe to move, N for notes, F for fullscreen, M for music if there is any.

`check.py` needs Playwright (`pip install playwright && playwright install chromium`).

## Licences

The vendored libraries keep their own licences, all collected in `assets/vendor/LICENSES.txt`. GSAP is free for commercial use under the GreenSock standard licence. The rest are MIT.
