---
name: vision
description: Build slick, animated, interactive HTML presentations and pages with a unique generative motif per deck (spinning rings, nano lattice, kaleidoscope, orbits and more) and optional music the visuals react to, while staying clear and free of slop. Use for /vision and whenever the user wants a presentation, slide deck, talk, pitch, checkpoint, showcase, demo day, sprint review or team presentation built as a web page, or an interactive one-page site, explainer, event page, portfolio or landing page that should look professional with tasteful motion and things to play with. Use it even if they only say "make slides for this", "turn this into a presentation" or "make this look slick".
---

# Vision

Vision makes two things from one small engine:

- **Decks**: 16:9 slides with step-by-step reveals, keyboard, swipe and tap navigation, speaker notes, fullscreen and print. Mainly for work presentations.
- **Pages**: scrolling one-pagers where sections animate in as you scroll. For anything else: explainers, event pages, portfolios, project write-ups, a page for a gig or a club.

Both get the same building blocks:

- **Signature motifs**: intricate, interactive generative visuals that react to the pointer, taps and music: spinning rings, a nano lattice that folds out, a kaleidoscope, orbits, living contours, magnetic dots, folding origami and wave ribbons. Each deck gets one, keeps it throughout, and the next deck gets a different one.
- **Sound**: music or a soundtrack that the motifs and page elements react to (beat, bass, loudness), and optional subtle sound effects for slide changes and clicks.
- **Content tools**: entrance animations, step-by-step reveals, count-up numbers, tilt and spotlight cards, before/after sliders, tap-to-reveal cards, self-drawing diagrams and animated bars.
- **Add-ons**: split-text titles, shape morphs and layout flips (GSAP), hand-drawn circles and highlights (Rough Notation), elements that fly from one slide into the next (View Transitions), highlighted code (Prism), generated diagrams (Mermaid), QR codes, and two 3D motifs (Three.js). `build.py` only includes the ones a deck uses.

The standard to hit is a deck a good design studio would be happy to present. That means a few strong slides, each with one point, real content, one or two moments of delight, and nothing on screen that the speaker doesn't need. A deck that looks impressive but says little is a failure. So is one that is accurate but dull.

## Files

- `assets/engine.css`, `assets/engine.js`: the engine. Copy them next to the HTML, or inline them with `scripts/build.py`.
- `assets/addons.js`, `assets/vendor/`: the add-ons and their libraries (licences in `vendor/LICENSES.txt`). Never link these by hand; `build.py` inlines what the deck needs.
- `assets/deck-template.html`, `assets/page-template.html`: minimal starting points.
- `references/patterns.md`: slide layouts, every interaction with markup, theme recipes and motion rules. **Read it before building.**
- `scripts/build.py SOURCE OUT`: inlines the engine, plus any add-ons the page uses, so the result is one self-contained HTML file. `--list` prints which add-ons it found.
- `scripts/check.py FILE --out DIR`: screenshots every slide (or the whole page) on desktop and phone and reports errors, text spilling off slides, text too small to read, and slides with too many words.

## Workflow

### 1. Get the real material first

Read everything the user gave you: files, repos, notes, screenshots, earlier chat. Compare what you plan to say against it and use their actual facts, names, numbers and wording. A presentation about their project must be about *their* project. If something essential is missing (who is presenting, how long the talk is, which numbers matter), ask one short question. Otherwise make a sensible call and say what you assumed.

Never invent statistics, quotes, results, testimonials or screenshots. If a slide needs a number you don't have, leave a clearly labelled gap ("add uptime figure") and mention it, rather than making one up. Made-up numbers in a work presentation can embarrass the presenter in front of their manager.

### 2. Pick the mode

A deck if it will be presented or clicked through. A page if people will scroll it on their own. If it's unclear and it's work, default to a deck.

### 3. Write the storyline before any code

Write an outline: for each slide, the title as a statement, its single point in one sentence, and (for team talks) who presents it. As a rough guide, a 10 to 15 minute talk is 9 to 14 slides. Every slide needs a job: if you can't say what a slide changes in the audience's head, cut it.

A good arc for project or work talks: what it is (often a live demo or screenshot), the goal, how it works (one diagram), the interesting parts (one per slide), what went wrong or what we learned, what's next, close. Adapt it, don't copy it.

### 4. Choose a look that fits this subject

Pick a theme from `references/patterns.md` or build one from the subject: the company's brand colours, the product's colours, the mood of the event. Change the palette, fonts and signature visual between decks so they don't all look the same. Keep one theme consistent across every slide of a single deck. If the user has a brand (for example Kainos navy and lime), use it.

### 5. Choose one motif for this deck, and make it different from the last one

Each deck has **one signature motif** (see the catalogue in `references/patterns.md`). It is the deck's visual identity, like a brand mark:

- **Stick to it within the deck.** Full size on the cover, section breaks and close; a small corner version (low opacity) on a few content slides, or nothing. Never mix two motifs in one deck. The same colours run through the motif, the accents and the charts.
- **Change it between decks.** Before choosing, check what earlier decks for this user used: look back through this conversation, any decks or files they shared, and past chats or memory if those tools exist. Pick a different motif from the last one, and ideally one not used in the last few. If you can't tell, pick the one that best fits the subject. Mention which motif you chose in one line so the user can ask for a different one.
- **Fit the subject.** Crystal (3D) suits AI, engineering and launches; globe (3D) suits international reach, networks and cloud regions. Rings suit systems, timing, data and control; the lattice suits engineering, cloud, security and anything "built from parts"; the kaleidoscope suits creative, music and events; orbits suit networks, teams, ecosystems and space; contours suit data, geography, growth and exploration; origami suits design, craft, launches and transformation stories; dots suit products, UX and anything about people or reach; ribbons suit flow, journeys and pipelines. You can also invent a new motif in the same style (canvas, pointer reactive, quick entry, audio aware) when the subject calls for it, for example a circuit board that lights up for a hardware project. Keep it as polished as the built-in ones.
- **Keep it behind the content.** Motifs sit to one side or in a corner so text never sits on the busiest part. On a statement slide use `data-place="center"` with lower opacity.

### 6. Choose the other interactions on purpose

Add at most two content interactions per deck beyond the motif, add-ons included. Each must help the point of its slide: count-up for a number worth remembering, before/after for a real change, tap-to-reveal for a question to the audience, steps for a process, a drawn diagram for how something flows. The add-ons in section 8 of the reference follow the same rule: a split-text title on the cover, hand-drawn marks on the key phrase, a flip when the ranking changes, a slide-to-slide morph when a detail becomes the hero, highlighted code when the code is the point, Mermaid when the diagram is genuinely big, a QR code on the close. Change the add-on mix between decks too, like the motif. Motion that doesn't carry meaning is noise; leave it out.

Sound is optional. Add music when the user asks, when they supply a track, or for event, music and creative pages where it obviously belongs; never for a normal work presentation unless asked. Use only audio the user provides or audio you generate yourself, never copyrighted songs you found. Sound effects (`data-sfx` on `<body>`) start switched off until the user's first click, and the presenter can toggle them; keep them for demos, games and playful pages.

Step-by-step reveals (`data-step`) are the main presenting tool. Use them where the speaker talks through items one at a time, not on every slide.

### 7. Build

Start from the template and replace `MOTIF` with your chosen motif. Copy `engine.css` and `engine.js` next to it. Use the layout classes in the reference rather than writing lots of new CSS. A small `<style>` block for the theme and a few slide-specific touches is normal. Put speaker notes in `<aside class="notes">` on each slide: what to say, in plain spoken sentences, with a rough time.

Write deck code with no code comments (the user adds their own) and keep it tidy and readable.

### 8. Check it like a presenter would

Run `python3 scripts/check.py deck.html --out check` and fix every problem it reports. Then look at the screenshots yourself, desktop and phone: is each slide readable from the back of a room, is anything cramped, does any slide look emptier or busier than its neighbours, do the reveals happen in a sensible order? Fix and re-run until it's clean. The script ignores font loading failures in the sandbox; those are fine.

### 9. Deliver

- If they want to view it on their phone or show people, publish it as an artifact so they get a link: either publish `index.html`, `engine.css`, `engine.js` and any media as files, or publish the single file from `build.py`. If the deck uses any add-on, always publish the built file. Keep folder names free of a leading underscore. Compress large videos with ffmpeg (H.264, `-preset veryfast -crf 28`) to stay well under upload limits.
- If they want the file, run `build.py` and send the single HTML file.
- Tell them the controls in one line: arrows or swipe to move, N for notes, F for fullscreen, M for music if there is any. Also say which numbers or gaps they need to fill, and which motif you used.

## What slop looks like, and the fix

Slop is what happens when slides are filled rather than designed. Watch for these:

- **Walls of text.** A slide is read in seconds while someone talks. Keep on-screen text under about 40 words (the checker flags 55). Put the detail in the speaker notes.
- **Vague headlines.** "Overview", "Architecture", "Key points" tell the audience nothing. Write the claim: "One pipeline deploys both apps in four minutes."
- **Three cards because three looks balanced.** Use as many items as the content has. One big statement is often stronger than a grid.
- **Icon soup and decoration.** No emoji, no stock icons beside every bullet, no gradient on everything, no glow on every card. One accent colour does the work.
- **Generic AI phrasing.** Avoid "leverage", "seamless", "robust", "unlock", "empower", "in today's fast-paced world", "delve", "game-changer", and long dashes. Write the way the presenter speaks, in British English if the user is British.
- **Same layout every slide.** Vary the rhythm: a big statement, then a diagram, then a stat, then a demo. Dark or accent slides work well as section breaks or for the one slide that matters most.
- **Motion everywhere.** Entrance animations should be quick and quiet (under a second, small movement). Only the motif moves on its own.
- **Recycled visuals.** The same motif on every deck makes them all feel like one template. Rotate (step 5).

## Engine quick reference

Full markup for everything is in `references/patterns.md`.

| Feature | Markup |
|---|---|
| Deck | `<main class="deck">` with `<section class="slide" data-title="…">` children |
| Page | `<body class="page">` with `<section class="section">` children |
| Dark or accent slide | add `dark` (with `style="--slide-bg: …"`) or `accent` to the slide |
| Entrance animation | `data-enter` (`up` default, `fade`, `left`, `scale`, `mask`), staggered automatically |
| Click-through reveal | `data-step="1"`, `"2"`… add `data-dim` to fade earlier steps |
| Motif | `<canvas data-motif="rings\|lattice\|kaleido\|orbits\|contours\|dots\|origami" data-place="right\|left\|center\|corner\|bottom\|full" data-colors="…" data-base="…" data-opacity="0.35">` as the first child |
| Ribbons motif | `<svg data-ribbons="sweep\|corner\|band" data-colors="…" data-base="…">` as the first child |
| Music that drives the visuals | `<audio id="track" data-react src="song.mp3" loop>` plus a `<button class="play" data-play="#track">`; decks also get a Play button and M key |
| Beat-reactive elements | `data-pulse` (scales on the beat), `data-glow` (glows with loudness), `.eq` meter, or CSS using `var(--beat)`, `var(--bass)`, `var(--level)`, `var(--high)` |
| Sound effects | `<body data-sfx>` for slide whooshes and reveal ticks; `data-sfx-click="pop\|tick\|chime\|whoosh"` on any element |
| Count-up | `<b data-count="98.5" data-decimals="1" data-suffix="%">98.5%</b>` |
| Tilt / spotlight | `data-tilt` or `data-spotlight` on a card |
| Before/after | `<div class="compare"><img …><img …></div>` |
| Tap to reveal | `<div class="card reveal-card"><h3>Q</h3><div class="answer"><p>A</p></div></div>` |
| Self-drawing SVG | `data-draw` on an `<svg>` of strokes |
| Animated bars | `.bars` > `.bar` with `<i style="--v:72%">` |
| Speaker notes | `<aside class="notes">…</aside>` inside a slide |
| Split-text title (add-on) | `data-split="chars\|words\|lines"`, optional `data-split-step` |
| Shape morph (add-on) | `<path data-morph="#shapeB@1,#shapeC@2">` with hidden target paths |
| Layout flip (add-on) | `data-flip="class@step"` on a container, layout changed in CSS |
| Hand-drawn mark (add-on) | `<span data-mark="circle\|underline\|highlight\|box\|bracket\|strike-through" data-mark-step="1">` |
| Slide-to-slide morph (add-on) | same `data-vt="name"` on an element in two neighbouring slides |
| Code (add-on) | `<pre data-code="python" data-lines="2-3@1"><code>…</code></pre>` |
| Diagram (add-on) | `<pre class="mermaid" style="height:11em">flowchart LR …</pre>` |
| QR code (add-on) | `<div data-qr="https://…" data-qr-label></div>` |
| 3D motif (add-on) | `<canvas data-motif="crystal\|globe">` |

Navigation: arrows, space, Page Up/Down, swipe, tap the left or right edge; N toggles notes; F fullscreen. The URL hash `#s4-2` means slide 4, step 2, so links can point at a slide. Two windows of the same deck stay in sync, which gives a presenter view with notes on a laptop and the slides on the projector. Respects reduced motion. Printing gives one page per slide with everything revealed.
