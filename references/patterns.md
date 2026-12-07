# Vision patterns

Contents: 0. Motifs · 1. Slide layouts · 2. Interactions · 3. Themes · 4. Motion rules · 5. Page mode · 6. Media and diagrams · 7. Sound · 8. Add-ons

All sizes inside a slide are in `em`, so everything scales with the slide. The slide's base font is about 25px on a 1600px wide screen. Write new CSS in `em` too.

## 0. Motifs

A motif is a `<canvas>` (or the ribbons `<svg>`) placed as the first child of a slide or section. The engine sizes it, animates its entry when the slide opens, reacts to the pointer and taps, reacts to music, pauses it when off screen and draws a still frame for people who prefer reduced motion.

```html
<canvas data-motif="lattice" data-place="right" data-colors="#6ee7c8,#7aa2ff,#ffb86b" data-base="#ffffff" data-opacity="0.4"></canvas>
```

- `data-place`: `right` (default, hero), `left`, `center` (behind a statement, lower the opacity), `corner` (top right, for content slides), `bottom`, `full` (contours only, fills the slide).
- `data-colors`: the accent "chord", used when things light up. Use the deck's accents.
- `data-base`: the resting line colour. White on dark slides; the dark accent on light slides.
- `data-opacity`: resting strength. About 0.35 to 0.45 for heroes, 0.2 to 0.3 for corners and light slides.

| Motif | Looks like | Pointer and tap | Music | Fits |
|---|---|---|---|---|
| `rings` | Concentric dashed rings, ticks and orbiting dots, spinning in alternate directions | Rings tilt in 3D towards the pointer, the hovered ring lights up, flicking speeds them up | Pulse on bass, spin with loudness, rings flash on beats | systems, timing, data, control, engineering reviews |
| `lattice` | Hex grid that folds out from the centre with glowing nodes, nanotech feel | Cells near the pointer fold shut and light up with connector lines; tap sends a pulse wave | Nodes flash on beats | cloud, security, architecture, science, anything built from parts |
| `kaleido` | Mirrored rosette of curves and facets (`data-fold`, default 10). Add `data-blend="lighter"` on dark slides for glow | Pattern rotates with the pointer angle and morphs with distance | Morphs with mids, breathes on bass and beats | music, events, creative work, design |
| `orbits` | Particles on three tilted orbits with trails and connecting lines | Pointer acts as gravity | Speed follows loudness, particles swell on beats | networks, teams, ecosystems, space, communities |
| `contours` | Living topographic map lines | Pointer raises a hill, tap sends a ripple | Terrain swells with bass | data, geography, growth, research, exploration |
| `dots` | Dot field that breathes outwards | Dots part around the pointer, tap sends a shockwave | Dots swell and light on beats | products, UX, people, reach, marketing |
| `origami` | Triangle grid that unfolds on entry like paper | Triangles fold over in colour under the pointer; tap sends a fold across the sheet | Triangles flip on beats | design, craft, product launches, transformation stories |
| `crystal` (3D, add-on) | Wireframe icosahedron with a spinning inner core, an outer shell and a ring of dust, rendered in WebGL | Tilts towards the pointer, nearby vertices light up in the accent colours, tap spins it up | Swells on bass, core flashes on beats | AI, engineering, product launches, anything precise or "cut" |
| `globe` (3D, add-on) | Dotted sphere with a tilted ring, arcs shooting between points across it | Tilts towards the pointer, dots under it light up, tap fires arcs from that spot | Spins faster with loudness, arcs launch on beats | international, networks, reach, users, cloud regions |
| `ribbons` (svg) | Flowing strands like the Star Elephant cover. `data-ribbons="sweep\|corner\|band"` | Strands bend away and light up when swept | Strands pluck on beats | flow, journeys, pipelines |

Using one through a deck:
- Cover: hero size, strongest colours.
- Section breaks: same motif with a different `data-place` (left, center) so the rhythm changes but the identity stays.
- Content slides: `corner` at low opacity on a few slides, or nothing. Don't put a motif behind dense content.
- Close: hero size again so the talk ends where it started.

Writing a new motif: register it in a `<script>` placed before `engine.js`:
```html
<script>
window.VISION_MOTIFS = {
  origami: {
    init(m, A) { return { A, tris: [] }; },
    draw(m, t, dt) { const { rgba, ease, TAU } = m.util; const c = m.ctx; }
  }
};
</script>
```
Then use `<canvas data-motif="origami">`. In `init`, `A` gives the centre `cx, cy` and size `R`; return any state, available later as `m.st`. In `draw`, `m` gives the 2D context `ctx`, size `w, h`, smoothed pointer `px, py`, pointer presence `a` (0 to 1), pointer `speed`, taps in `ripples` (`{x, y, t}`), colours `colors`, `base`, `op`, `t0` (seconds when the slide opened), `audio` (`level`, `bass`, `mid`, `high`, `beat`) and helpers in `util` (`rgba(hex, alpha)`, `ease`, `clamp`, `rng(seed)`, `TAU`). The canvas is cleared each frame; set `trails: true` on the motif to fade instead, or `mask: true` to fade it out radially. Give it an entry animation in the first second, a resting idle motion, a clear response to the pointer and taps, and a response to music.

## 1. Slide layouts

Every slide is `<section class="slide" data-title="Short name">`. Inside: an optional `.head` (kicker plus headline) and a `.body` that fills the rest and centres its content vertically. Use `.body.bottom` to sit content low (covers), `.body.center` for statements.

**Cover**: dark gradient, ribbons, title low-left.
```html
<section class="slide dark" data-title="Cover" style="--slide-bg: linear-gradient(135deg,#1d2a6b,#2f6b57)">
  <svg data-ribbons="sweep"></svg>
  <div class="body bottom">
    <p class="kicker" data-enter>Platforms · Week 4</p>
    <h1 data-enter>Shipping the shop to Azure</h1>
    <p class="lead" data-enter>Team Star Elephant · 4 December 2026</p>
  </div>
</section>
```

**Statement**: one sentence, huge. Good for the goal or a key insight.
```html
<section class="slide">
  <div class="body center"><h1 data-enter="mask">Every commit reaches production the same way.</h1></div>
</section>
```

**Headline + cards**: 2 to 4 cards. Only as many as the content has.
```html
<div class="head"><p class="kicker" data-enter>03 / Security</p><h2 data-enter>No passwords stored anywhere.</h2></div>
<div class="body"><div class="grid-3">
  <div class="card" data-step="1"><h3>GitHub to Azure</h3><p>OIDC short-lived tokens.</p></div>
  ...
</div></div>
```

**Split**: text one side, visual the other (screenshot, diagram, video, compare slider).
```html
<div class="split">
  <div class="head"><p class="kicker">Demo</p><h2>The shop, live on prod.</h2><p class="lead">Browse, basket, checkout.</p></div>
  <div class="media" data-enter="scale"><video src="demo.mp4" poster="demo.jpg" controls playsinline></video></div>
</div>
```

**Stats**: 1 to 4 numbers that matter, each with a short label.
```html
<div class="grid-3">
  <div class="stat"><b data-count="4" data-suffix=" min">4 min</b><span>commit to dev</span></div>
  <div class="stat"><b data-count="53" data-suffix="/100">53/100</b><span>Well-Architected score</span></div>
</div>
```

**Process**: `.steps` numbers itself and draws a top rule per step.
```html
<div class="steps">
  <div data-step="1"><h3>Check</h3><p>Lint and tests on every PR.</p></div>
  <div data-step="2"><h3>Publish</h3><p>Images pushed to the registry.</p></div>
  <div data-step="3"><h3>Deploy</h3><p>Terraform applies to dev.</p></div>
</div>
```

**Bars**: comparisons where the size difference is the point.
```html
<div class="bars">
  <div class="bar"><span>Security</span><i style="--v:72%"></i><b>72</b></div>
  <div class="bar"><span>Cost</span><i style="--v:41%; --c: var(--accent-3)"></i><b>41</b></div>
</div>
```

**Lessons / two columns**: `.grid-2` of cards or `.list` items. Use `data-step` with `data-dim` to walk through them.

**Quote**: `<p class="quote">` plus a `.small` attribution. Only real quotes.

**Close**: accent or dark slide, a thank-you or one question, optionally ribbons again so the talk ends where it started. A team photo works well here if they have one.

Extras: `.kicker` (small label above titles), `.lead`, `.small`, `.callout` (one key sentence with a coloured edge), `.tag` (small pill), `.footer` (absolute footer line, for "Presented by"), `.hide-portrait` (hide on phones).

## 2. Interactions

Choose by what the slide needs to say.

| Need | Use | Notes |
|---|---|---|
| Atmosphere on cover, section breaks, close | The deck's motif | See section 0. |
| A number people should remember | Count-up | `data-count` plus optional `data-decimals`, `data-prefix`, `data-suffix`, `data-duration`. Put the final value as the text too so print and no-JS show it. Runs when its step is revealed. |
| Walking through items | `data-step` | Steps reveal in number order; several elements can share a number. Add `data-dim` to fade earlier ones. |
| Cards people might hover while you talk | `data-tilt` | Subtle 3D tilt on mouse only. Not on phones. |
| A grid that invites exploring (pages especially) | `data-spotlight` | Soft accent glow follows the pointer. |
| A real before and after | `.compare` | Two images or videos of the same size, before first. Drag, hover or arrow keys. Add `<span class="compare-label" style="left:.6em">Before</span>` labels. |
| A question to the audience, a quiz, a reveal | `.reveal-card` | Click or Enter toggles `.answer`. |
| A diagram or chart line that builds | `data-draw` | On an inline `<svg>` with stroked paths and `fill="none"`. Draws when the slide opens. |
| Video that should start by itself | `data-autoplay` on `<video muted playsinline loop>` | Pauses when you leave the slide. |

Ribbon options:
```html
<svg data-ribbons="sweep" data-strands="18" data-base="#ffffff" data-opacity="0.1" data-colors="#a5f282,#7be0c3,#9cc2ff"></svg>
```
On light slides use a dark `data-base` (the accent) with `data-opacity="0.12"`.

Ideas for a slide-specific interaction, when it serves the content: a timeline with a draggable marker, hover a box in an architecture diagram to show a one-line explanation, a small calculator for a cost slide, a toggle between "dev" and "prod" views. Build these with a few lines of plain JS inside the slide and keep them obvious to use with one hand on a phone.

## 3. Themes

Set these variables in `:root`. Swap the whole set per deck; don't mix.

| Name | bg / stage | ink | accent | accent-2 | accent-3 | Fonts (display + body) | Feels like |
|---|---|---|---|---|---|---|---|
| Kainos | #f4f2ec / #e7e4dc | #14161f | #283583 | #2f6b57 | #61a83f | Cormorant Garamond + DM Sans | the Star Elephant deck |
| Ink & ember | #f6f3ee / #e9e4dc | #1b1a17 | #c2461d | #2c4a52 | #e3a53b | Fraunces + Inter | editorial, warm |
| Night lab | #0f1420 (use dark slides) | #eef1f7 | #6ee7c8 | #7aa2ff | #ffb86b | Space Grotesk + Inter | technical, demo day |
| Clean product | #ffffff / #eef0f3 | #0e1116 | #1f6feb | #0f9d76 | #f2994a | Inter Tight + Inter | SaaS, product review |
| Paper & pine | #f3f1e8 / #e6e3d6 | #1e2a22 | #2f5d46 | #8b6d3f | #c8553d | Libre Caslon Text + Source Sans 3 | reports, research |
| Stage lights | #141018 (dark) | #f6eef2 | #ff5d8f | #ffc857 | #7bdff2 | DM Serif Display + Manrope | gigs, events, music |

Load fonts from Google Fonts with one `<link>`. Fall back to system fonts.

For a brand you know, use its real colours. For a personal or creative page, take colours from the subject itself (a band's poster, a sports kit, a venue).

## 4. Motion rules

- Entrances: under a second, move less than 1em, fade with them. The engine staggers `data-enter` elements by 90ms in order; set `style="--d:400ms"` to override.
- One special entrance per deck at most (`mask` on a statement, `scale` on the close).
- Reveals are driven by the presenter, never on a timer.
- The motif is the only thing that moves without input, and only on the slides that have it.
- Everything respects `prefers-reduced-motion` already. Don't add animations that ignore it.

## 5. Page mode

`<body class="page">`, optional `<nav class="site-nav">` with a `.brand` and anchor links, then `<section class="section">` blocks, then `<footer class="page-footer">`. The first section usually gets `hero` (near full height). Sections can be `dark` or `accent` too. `data-enter` and `data-step` animate when a section scrolls into view (steps stagger by number). Everything else works the same. Content width caps at 1180px; text stays readable without extra CSS.

Good page structures:
- Explainer: hero question, how it works (steps or a drawn diagram), the numbers (count-ups), try it (an interactive), sources.
- Event or gig: hero with date and place, what to expect, line-up or set list, how to get there, one clear call to action.
- Project write-up or portfolio: hero, the problem, what I built (screenshots, compare slider), what I learned, links.

## 6. Media and diagrams

- Screenshots: crop to what matters, put them in `.media` (cover) or `.media.contain`. Blur or crop out personal data and secrets.
- Video: H.264 MP4, a poster image, `controls playsinline`. Keep under about 10MB per clip.
- Diagrams: prefer inline SVG drawn for the slide (boxes, arrows, labels at a readable size) over pasted images of tiny diagrams. Keep to about 7 boxes; if it needs more, split it over two slides or reveal it in steps. For flows, sequence diagrams and ER diagrams with more than about 7 boxes, use the Mermaid add-on (section 8) instead of hand-drawn SVG.
- Charts: `.bars` for simple comparisons; inline SVG lines with `data-draw` for a trend.

## 7. Sound

Music the visuals react to:
```html
<audio id="track" data-react src="track.mp3" loop preload="auto"></audio>
<button class="play" data-play="#track"><span class="eq"><i></i><i></i><i></i><i></i></span> Play</button>
```
- Browsers only start sound after a click, so always give a visible play button. In decks the control bar also gets a Play button and the M key.
- While it plays, the engine writes `--level`, `--bass`, `--high` and `--beat` (0 to 1) on the page root and fires a `vision:beat` event, and every motif reacts. Use `data-pulse` on a heading or logo to bump it on the beat, `data-glow` to glow with loudness, the `.eq` meter, or your own CSS with `calc(var(--beat) * …)`. Keep reactions subtle on anything with text.
- A video can drive it too: add `data-react` to the `<video>`.
- Let people bring their own song: `<input type="file" accept="audio/*" data-audio-input="#track">`.
- Audio must be the user's own file or one you generate (for example a short loop made with numpy and ffmpeg). Never download copyrighted music. Keep files small (MP3 at 128 kbps).

Sound effects, made in the browser with no files:
- `<body data-sfx>` plays a soft whoosh on slide change and a tick on each reveal; the bar gets an Sfx toggle. `data-sfx-volume="0.08"` to set volume.
- `data-sfx-click="pop|tick|chime|whoosh"` on any element plays that sound when it is clicked (needs `data-sfx` on the body).
- Use effects sparingly: demos, quizzes, games, playful pages. Not for a formal review.

## 8. Add-ons

Extra libraries, each switched on by a `data-` attribute. `scripts/build.py` finds which ones a deck uses and inlines only those libraries (plus `addons.js`) before the engine, so the deck stays one file. **Decks that use any add-on must be delivered as the built file**, not as loose `index.html` + `engine.js`, because only the build pulls the libraries in. `check.py` builds automatically before checking. `python3 scripts/build.py deck.html out.html --list` shows which add-ons a deck triggers.

Steps work like everything else: an add-on step number (`@2`, `data-mark-step="2"`) counts as a step of that slide, so the presenter clicks through it. Inside a `data-step` element the add-on fires with that step. Everything goes back to its start when you leave the slide and replays when you come back. Reduced motion skips the animation and shows the end state.

Use at most two add-on effects per deck on top of the motif, same rule as section 2. Pick by what the slide says.

| Need | Add-on | Library | Size added |
|---|---|---|---|
| A title that builds in letter by letter or line by line | `data-split` | GSAP SplitText | ~80 KB |
| One shape becoming another (old plan to new plan, monolith to services) | `data-morph` | GSAP MorphSVG | ~95 KB |
| Cards rearranging to show a ranking, grouping or new structure | `data-flip` | GSAP Flip | ~100 KB |
| Pointing at the words that matter while you talk | `data-mark` | Rough Notation | 11 KB |
| An element growing or moving from one slide into the next | `data-vt` | Browser View Transitions | 0 |
| Real code on a slide | `data-code` | Prism | 52 KB |
| A flowchart, sequence, ER or state diagram that would be fiddly to draw | `.mermaid` | Mermaid (tiny build) | 3 MB |
| Letting people open the deck or a link on their phone | `data-qr` | qrcode-generator | 57 KB |
| A 3D motif | `data-motif="crystal\|globe"` | Three.js | 540 KB |

### Split text

```html
<h1 data-split="chars">Shipping the shop to Azure</h1>
<h2 data-split="words">One pipeline deploys both apps.</h2>
<p class="lead" data-split="lines" data-split-step="1">Longer line that slides up line by line from behind a mask.</p>
```
`chars` for short titles (under about 40 characters), `words` for headlines, `lines` for a lead or a quote. Don't add `data-enter` to the same element. Once per deck is usually enough: the cover title, or the one statement slide.

### Morph

```html
<svg viewBox="0 0 100 100">
  <path data-morph="#to-circle@1,#to-star@2" d="M15 15 H85 V85 H15 Z" fill="var(--accent)"/>
  <path id="to-circle" d="M50 10 A40 40 0 1 1 49.9 10 Z" style="display:none"/>
  <path id="to-star" d="M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38 Z" style="display:none"/>
</svg>
```
`data-morph` lists `#target@step` pairs. Targets are hidden paths in the same SVG; any path data works, the plugin matches point counts itself. Good for icons, logos, a chart line changing to its new trend, a rough architecture blob turning into boxes.

### Flip

```html
<div class="grid-4 board" data-flip="is-ranked@2">
  <div class="card">Shop</div><div class="card">Admin</div><div class="card">Pipeline</div><div class="card">Docs</div>
</div>
```
```css
.board.is-ranked { grid-template-columns: 2fr 1fr; }
.board.is-ranked .card:nth-child(3) { order: -1; }
```
At the step the class goes on and every child glides to its new place. Several stages: `data-flip="grouped@1 ranked@2"`. Change layout with CSS only (`order`, grid columns, a class that hides some cards). Add `data-flip-absolute` if items jump inside flex rows. Nested items can carry `data-flip-id` to be tracked too.

### Hand-drawn marks

```html
<h2>The pipeline takes <span data-mark="circle" data-mark-step="1">four minutes</span>.</h2>
<p>Runs on every PR, and <span data-mark="underline" data-mark-step="2">nobody holds a password</span>.</p>
```
Types: `underline`, `highlight`, `circle`, `box`, `bracket` (`data-mark-brackets="left,right"`), `strike-through`, `crossed-off`. Colour defaults to `--accent-3`; override with `data-mark-color`. Tune with `data-mark-width`, `data-mark-padding`, `data-mark-iterations`, `data-mark-duration`. Wrap short phrases in `<span>` only. Two or three marks on a slide at most, each on its own step, so it feels like the speaker underlining as they talk. Strike-through is good for "what we thought" vs "what happened". It looks hand-made, so it suits student, team and creative talks more than very formal ones.

### View transitions (slide to slide morph)

```html
<section class="slide"> ... <b class="stat-small" data-vt="cost">-38%</b> ... </section>
<section class="slide accent"> ... <b class="stat-huge" data-vt="cost">-38%</b> ... </section>
```
Give the same `data-vt` name to one element on two neighbouring slides. Moving between them, the element flies and resizes from one spot to the other while the rest crossfades. Each name must be unique within a slide. Good for zooming into a screenshot, a stat becoming the hero, a box in a diagram opening into its own slide, a logo moving from cover to corner. Browsers without support just change slide normally (Chrome, Edge, Safari 18 and Firefox 144 have it).

### Code

```html
<pre data-code="python" data-lines="2-3@1, 6@2"><code>
  def book(yacht, start, end):
      if clash(yacht, start, end):
          raise BookingError("already chartered")
</code></pre>
```
Languages: `javascript`, `typescript`, `jsx`, `tsx`, `python`, `java`, `csharp`, `sql`, `bash`, `json`, `yaml`, `hcl` (Terraform), `docker`, `diff`, `html`/`markup`, `css`. Indentation is trimmed, so indent it with the HTML. Escape `<` as `&lt;` inside code. Colours come from the theme accents. `data-lines` puts a highlight bar on lines, optionally on a step, so you can walk through the code: each stepped bar hides when the next one appears. Add `data-lines-keep` to keep earlier bars lit. Keep it under about 12 lines and 70 characters wide; show the interesting part, not the whole file. Code is left out of the word count.

### Mermaid diagrams

```html
<pre class="mermaid" style="height: 11em">
  flowchart LR
    U[Customer] --> G[API gateway]
    G --> S[Shop service]
    S --> D[(Azure SQL)]
</pre>
```
Themed automatically from the slide (accent borders, ink text, white on dark slides), drawn on load and animated in when the slide opens (boxes fade up, then edges draw). Give the container a height. Supports flowchart, sequence, class, state, ER, gantt, pie, journey and timeline. Mermaid adds about 3 MB, so only use it when the diagram really needs it (big ER diagrams for databases work, sequence diagrams for APIs); for a 4 box diagram draw SVG with `data-draw` instead.

### QR code

```html
<div data-qr="https://claude.ai/..." data-qr-label></div>
```
Pass the real link to share (the published artifact link, a GitHub repo, a form). With an empty value it encodes the page address, which is wrong inside a published artifact, so always pass the link. `data-qr-label` shows the link underneath (or your own text: `data-qr-label="Scan for the repo"`). Size it with `style="width: 8em"`. Colours: `--qr-ink`, `--qr-bg`. Keep the default black on white unless the contrast stays very high. Best on the close slide.

### 3D motifs

`<canvas data-motif="crystal">` and `<canvas data-motif="globe">` take the same `data-place`, `data-colors`, `data-base` and `data-opacity` as the others and count as the deck's one motif. They use WebGL; if a machine can't do WebGL the canvas stays empty and the slide still works. They are heavier than the 2D motifs, so on a laptop with lots of slides open, prefer them for decks that will be presented from one machine.
