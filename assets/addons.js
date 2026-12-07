(() => {
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const html = document.documentElement;
	const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
	const rootOf = (el) => el.closest(".slide, .section") || document.body;
	const gateOf = (el) => {
		const g = el.closest("[data-step]");
		return g ? Number(g.dataset.step) || 1 : 0;
	};
	const stepOf = (el, attr) => (el.hasAttribute(attr) && el.getAttribute(attr) !== "" ? Number(el.getAttribute(attr)) || 1 : gateOf(el));
	function ensureStep(el, n) {
		const root = rootOf(el);
		if (!n || root === document.body) return;
		if (Array.from(root.querySelectorAll("[data-step]")).some((e) => Number(e.dataset.step) >= n)) return;
		const marker = document.createElement("i");
		marker.className = "step-marker";
		marker.hidden = true;
		marker.dataset.step = String(n);
		root.append(marker);
	}
	const hub = { show: [], hide: [], step: [] };
	const on = (k, fn) => hub[k].push(fn);
	for (const k of Object.keys(hub)) document.addEventListener(`vision:${k}`, (e) => hub[k].forEach((fn) => fn(e.detail)));

	const probe = document.createElement("span");
	function resolveColor(value, el, alpha = 1) {
		probe.style.color = "";
		probe.style.color = value;
		(el || document.body).append(probe);
		const c = getComputedStyle(probe).color;
		probe.remove();
		const m = c.match(/[\d.]+/g);
		if (!m || m.length < 3) return value;
		const a = (m[3] !== undefined ? Number(m[3]) : 1) * alpha;
		return `rgba(${m[0]}, ${m[1]}, ${m[2]}, ${a})`;
	}
	const isDark = (el) => !!el.closest(".dark, .accent");

	function gated(sel, attr, enter, leave) {
		const items = all(sel).map((el) => ({ el, root: rootOf(el), n: stepOf(el, attr), on: false, timer: 0 }));
		for (const it of items) ensureStep(it.el, it.n);
		if (!items.length) return items;
		on("step", ({ root, step, changed }) => {
			for (const it of items) {
				if (it.root !== root) continue;
				const want = it.n <= step;
				if (want && !it.on) {
					it.on = true;
					enter(it, changed !== false);
				} else if (!want && it.on) {
					it.on = false;
					clearTimeout(it.timer);
					leave(it, false);
				}
			}
		});
		on("hide", ({ root }) => {
			for (const it of items) {
				if (it.root !== root || !it.on) continue;
				it.on = false;
				clearTimeout(it.timer);
				leave(it, true);
			}
		});
		return items;
	}

	function dedent(text) {
		const lines = text.replace(/\t/g, "    ").split("\n");
		while (lines.length && !lines[0].trim()) lines.shift();
		while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
		const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
		return lines.map((l) => l.slice(Number.isFinite(pad) ? pad : 0)).join("\n");
	}

	function wireCode() {
		for (const pre of all("pre[data-code]")) {
			const code = pre.querySelector("code") || pre;
			const lang = (pre.dataset.code || "").toLowerCase();
			const text = dedent(code.textContent);
			pre.classList.add("code");
			const P = window.Prism;
			if (P && P.languages[lang]) code.innerHTML = P.highlight(text, P.languages[lang], lang);
			else code.textContent = text;
			code.classList.add(`language-${lang || "none"}`);
			const spec = pre.dataset.lines;
			if (!spec) continue;
			for (const part of spec.split(",")) {
				const m = part.trim().match(/^(\d+)(?:-(\d+))?(?:@(\d+))?$/);
				if (!m) continue;
				const mark = document.createElement("span");
				mark.className = "code-hl";
				mark.setAttribute("aria-hidden", "true");
				mark.style.setProperty("--from", m[1]);
				mark.style.setProperty("--to", m[2] || m[1]);
				if (m[3]) {
					mark.dataset.step = m[3];
					if (!pre.hasAttribute("data-lines-keep")) mark.setAttribute("data-dim", "");
				}
				pre.prepend(mark);
			}
		}
	}

	function wireQr() {
		if (typeof window.qrcode !== "function") return;
		for (const el of all("[data-qr]")) {
			const text = el.dataset.qr || location.href.split("#")[0];
			const q = window.qrcode(0, el.dataset.qrLevel || "M");
			q.addData(text);
			q.make();
			const n = q.getModuleCount();
			const quiet = 2;
			let d = "";
			for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
			const size = n + quiet * 2;
			el.classList.add("qr");
			el.innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code for ${text.replace(/[<>&"]/g, "")}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="var(--qr-bg, #fff)"/><path d="${d}" fill="var(--qr-ink, #111)"/></svg>${el.dataset.qrLabel !== undefined ? `<span class="qr-label">${(el.dataset.qrLabel || text.replace(/^https?:\/\//, "")).replace(/[<>&]/g, "")}</span>` : ""}`;
		}
	}

	function wireSplit() {
		const G = window.gsap;
		if (!G || !window.SplitText || !document.querySelector("[data-split]")) return;
		G.registerPlugin(window.SplitText);
		html.classList.add("vision-split");
		const conf = {
			chars: { type: "words,chars", key: "chars", stagger: 0.018, from: { y: "0.45em", opacity: 0, rotate: 4 } },
			words: { type: "words", key: "words", stagger: 0.045, from: { y: "0.5em", opacity: 0 } },
			lines: { type: "lines", key: "lines", stagger: 0.09, from: { yPercent: 105 }, mask: "lines" },
		};
		gated(
			"[data-split]",
			"data-split-step",
			(it, fresh) => {
				const c = conf[it.el.dataset.split] || conf.words;
				it.el.classList.add("split-done");
				if (reduced) return;
				it.split = window.SplitText.create(it.el, { type: c.type, mask: c.mask, aria: "auto" });
				it.tween = G.from(it.split[c.key], { ...c.from, duration: c.key === "lines" ? 0.8 : 0.6, ease: "power3.out", stagger: c.stagger, delay: fresh && !it.n ? 0.15 : 0.05 });
			},
			(it) => {
				it.tween?.kill();
				it.split?.revert();
				it.split = it.tween = null;
				it.el.classList.remove("split-done");
			},
		);
	}

	function wireMorph() {
		const G = window.gsap;
		if (!G || !window.MorphSVGPlugin) return;
		G.registerPlugin(window.MorphSVGPlugin);
		const items = all("[data-morph]").map((el) => ({
			el,
			root: rootOf(el),
			orig: el.getAttribute("d"),
			stages: el.dataset.morph
				.split(",")
				.map((s) => s.trim().split("@"))
				.map(([sel, n]) => ({ sel, n: Number(n) || 1 }))
				.sort((a, b) => a.n - b.n),
			cur: -1,
		}));
		if (!items.length) return;
		for (const it of items) for (const st of it.stages) ensureStep(it.el, st.n);
		on("step", ({ root, step }) => {
			for (const it of items) {
				if (it.root !== root) continue;
				let k = -1;
				it.stages.forEach((s, i) => s.n <= step && (k = i));
				if (k === it.cur) continue;
				it.cur = k;
				const shape = k < 0 ? it.orig : document.querySelector(it.stages[k].sel)?.getAttribute("d") || it.orig;
				G.to(it.el, { morphSVG: shape, duration: reduced ? 0 : 0.9, ease: "power2.inOut", overwrite: true });
			}
		});
		on("hide", ({ root }) => {
			for (const it of items) {
				if (it.root !== root) continue;
				G.killTweensOf(it.el);
				it.el.setAttribute("d", it.orig);
				it.cur = -1;
			}
		});
	}

	function wireFlip() {
		const G = window.gsap;
		const F = window.Flip;
		if (!G || !F) return;
		G.registerPlugin(F);
		const items = all("[data-flip]").map((el) => ({
			el,
			root: rootOf(el),
			stages: el.dataset.flip
				.split(/[\s,]+/)
				.filter(Boolean)
				.map((s) => s.split("@"))
				.map(([cls, n]) => ({ cls, n: Number(n) || 1 })),
		}));
		if (!items.length) return;
		for (const it of items) for (const st of it.stages) ensureStep(it.el, st.n);
		const targets = (el) => all(":scope > *, [data-flip-id]", el);
		on("step", ({ root, step }) => {
			for (const it of items) {
				if (it.root !== root) continue;
				const diff = it.stages.filter((s) => it.el.classList.contains(s.cls) !== s.n <= step);
				if (!diff.length) continue;
				const state = F.getState(targets(it.el));
				for (const s of diff) it.el.classList.toggle(s.cls, s.n <= step);
				if (!reduced) F.from(state, { duration: 0.75, ease: "power2.inOut", nested: true, prune: true, absolute: it.el.hasAttribute("data-flip-absolute") });
			}
		});
		on("hide", ({ root }) => {
			for (const it of items) {
				if (it.root !== root) continue;
				for (const t of targets(it.el)) G.killTweensOf(t);
				for (const s of it.stages) it.el.classList.remove(s.cls);
			}
		});
	}

	function wireMarks() {
		const R = window.RoughNotation;
		if (!R) return;
		gated(
			"[data-mark]",
			"data-mark-step",
			(it, fresh) => {
				const el = it.el;
				const type = el.dataset.mark || "underline";
				const fallback = isDark(el) ? "var(--accent-3, #ffd166)" : "var(--accent-3, var(--accent, #e0743a))";
				const raw = el.dataset.markColor || fallback;
				const color = resolveColor(raw, el, type === "highlight" ? 0.38 : 1);
				it.timer = setTimeout(
					() => {
						if (!it.on) return;
						it.a = R.annotate(el, {
							type,
							color,
							strokeWidth: Number(el.dataset.markWidth || (type === "highlight" ? 1 : 2.5)),
							padding: Number(el.dataset.markPadding || (type === "circle" ? 8 : 4)),
							iterations: Number(el.dataset.markIterations || (type === "circle" ? 2 : 1)),
							brackets: (el.dataset.markBrackets || "left,right").split(","),
							multiline: true,
							animate: !reduced,
							animationDuration: Number(el.dataset.markDuration || 700),
						});
						it.a.show();
					},
					fresh && !it.n ? 750 : 380,
				);
			},
			(it) => {
				it.a?.remove();
				it.a = null;
			},
		);
	}

	function wireMermaid() {
		const M = window.mermaid;
		const nodes = all(".mermaid");
		if (!M || !nodes.length) return;
		html.classList.add("vision-mermaid");
		M.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base" });
		let uid = 0;
		const sources = new Map(nodes.map((n) => [n, dedent(n.textContent)]));
		async function draw(n) {
			const dark = isDark(n);
			const cs = getComputedStyle(n);
			const ink = resolveColor(dark ? "#ffffff" : cs.getPropertyValue("--ink") || "#14161f", n);
			const accent = resolveColor(cs.getPropertyValue("--accent") || "#2b3a8f", n);
			const accent2 = resolveColor(cs.getPropertyValue("--accent-2") || accent, n);
			const accent3 = resolveColor(cs.getPropertyValue("--accent-3") || accent, n);
			const fill = dark ? "rgba(255,255,255,0.07)" : resolveColor(cs.getPropertyValue("--accent") || "#2b3a8f", n, 0.08);
			const vars = {
				fontFamily: getComputedStyle(document.body).fontFamily,
				fontSize: "18px",
				background: "transparent",
				primaryColor: fill,
				primaryBorderColor: accent,
				primaryTextColor: ink,
				secondaryColor: dark ? "rgba(255,255,255,0.12)" : resolveColor(accent2, n, 0.12),
				tertiaryColor: dark ? "rgba(255,255,255,0.04)" : resolveColor(accent3, n, 0.1),
				lineColor: dark ? "rgba(255,255,255,0.7)" : accent,
				textColor: ink,
				mainBkg: fill,
				nodeBorder: accent,
				clusterBkg: "transparent",
				clusterBorder: resolveColor(ink, n, 0.25),
				edgeLabelBackground: "transparent",
				actorBkg: fill,
				actorBorder: accent,
				actorTextColor: ink,
				signalColor: ink,
				signalTextColor: ink,
				noteBkgColor: resolveColor(accent3, n, 0.18),
				noteTextColor: ink,
				noteBorderColor: accent3,
				labelBoxBkgColor: fill,
				attributeBackgroundColorOdd: "transparent",
				attributeBackgroundColorEven: dark ? "rgba(255,255,255,0.05)" : resolveColor(accent, n, 0.04),
			};
			const init = `%%{init: ${JSON.stringify({ theme: "base", themeVariables: vars, flowchart: { curve: "basis", htmlLabels: true }, er: { useMaxWidth: true } })}}%%\n`;
			try {
				const { svg } = await M.render(`vision-mmd-${++uid}`, init + sources.get(n));
				n.innerHTML = svg;
				n.dataset.drawn = "1";
				if (rootOf(n).classList.contains("is-active")) animate(n);
			} catch (err) {
				n.dataset.drawn = "error";
				n.textContent = sources.get(n);
				console.warn("mermaid", err);
			}
		}
		function animate(n) {
			if (reduced) return;
			const svg = n.querySelector("svg");
			if (!svg) return;
			const shapes = all(".node, .actor, .cluster, .entityBox, g[id^='entity'], .note, .statediagram-state, .classGroup", svg);
			shapes.forEach((g, i) => g.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 120 + i * 70, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
			const lines = all("path.flowchart-link, path[class*='edge'], path.relation, .messageLine0, .messageLine1, path.transition, line[class*='actor-line']", svg);
			const start = 120 + shapes.length * 70 * 0.6;
			lines.forEach((p, i) => {
				let len = 0;
				try {
					len = p.getTotalLength();
				} catch {}
				if (!len) return;
				p.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 650, delay: start + i * 90, easing: "ease-out", fill: "backwards" });
			});
		}
		on("show", ({ root }) => {
			for (const n of nodes) if (root.contains(n) && n.dataset.drawn === "1") animate(n);
		});
		const ready = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
		ready.then(async () => {
			for (const n of nodes) await draw(n);
		});
	}

	function threeMotifs() {
		const T = window.THREE;
		if (!T) return {};
		let gl = null;
		const renderer = () => {
			if (gl !== null) return gl;
			try {
				gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
				gl.setClearColor(0x000000, 0);
			} catch {
				gl = false;
			}
			return gl;
		};
		const light = (hex) => {
			const c = new T.Color(hex.trim());
			return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.6;
		};
		const camera = new T.PerspectiveCamera(35, 1, 0.1, 100);
		camera.position.set(0, 0, 3.7);
		const tmp = new T.Vector3();

		function paint(m, scene) {
			const r = renderer();
			if (!r) return;
			const S = Math.ceil(m.A.R * 2.3);
			const px = Math.round(S * m.dpr);
			if (r.domElement.width !== px || r.domElement.height !== px) {
				r.setPixelRatio(m.dpr);
				r.setSize(S, S, false);
			}
			r.render(scene, camera);
			m.ctx.drawImage(r.domElement, m.A.cx - S / 2, m.A.cy - S / 2, S, S);
		}

		function pointerNear(m, world) {
			if (m.a < 0.01) return 0;
			tmp.copy(world).project(camera);
			const S = m.A.R * 2.3;
			const x = m.A.cx + (tmp.x * S) / 2;
			const y = m.A.cy - (tmp.y * S) / 2;
			const d2 = (x - m.px) ** 2 + (y - m.py) ** 2;
			return m.a * Math.exp(-d2 / (2 * (m.A.R * 0.2) ** 2));
		}

		function pointsGeo(positions) {
			const g = new T.BufferGeometry();
			g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
			g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array((positions.length / 3) * 4), 4));
			return g;
		}

		function tilt(m, s) {
			const A = m.A;
			const hasPtr = m.a > 0.02 && m.px > -999;
			const dx = hasPtr ? Math.max(-1, Math.min(1, (m.px - A.cx) / A.R)) : 0;
			const dy = hasPtr ? Math.max(-1, Math.min(1, (m.py - A.cy) / A.R)) : 0;
			s.tx += (dy * 0.55 * m.a - s.tx) * 0.06;
			s.ty += (dx * 0.75 * m.a - s.ty) * 0.06;
		}

		const crystal = {
			init(m, A) {
				const scene = new T.Scene();
				const group = new T.Group();
				scene.add(group);
				const glow = light(m.base);
				const blending = glow ? T.AdditiveBlending : T.NormalBlending;
				const outerGeo = new T.IcosahedronGeometry(1, 1);
				const outer = new T.LineSegments(new T.EdgesGeometry(outerGeo), new T.LineBasicMaterial({ color: m.base, transparent: true, opacity: m.op, blending, depthWrite: false }));
				const inner = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(0.52, 0)), new T.LineBasicMaterial({ color: m.colors[0], transparent: true, opacity: Math.min(1, m.op * 1.8), blending, depthWrite: false }));
				const shell = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(1.32, 0)), new T.LineBasicMaterial({ color: m.base, transparent: true, opacity: m.op * 0.35, blending, depthWrite: false }));
				const seen = new Map();
				const pos = outerGeo.getAttribute("position");
				for (let i = 0; i < pos.count; i++) {
					const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
					if (!seen.has(key)) seen.set(key, [pos.getX(i), pos.getY(i), pos.getZ(i)]);
				}
				const verts = Array.from(seen.values());
				const vGeo = pointsGeo(verts.flat());
				const nodes = new T.Points(vGeo, new T.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, blending, depthWrite: false }));
				const r = m.util.rng(5);
				const dust = [];
				for (let i = 0; i < 140; i++) {
					const a = r() * Math.PI * 2;
					const rad = 1.45 + r() * 0.35;
					dust.push(Math.cos(a) * rad, (r() - 0.5) * 0.12, Math.sin(a) * rad);
				}
				const dustPts = new T.Points(pointsGeo(dust), new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, blending, depthWrite: false }));
				dustPts.rotation.x = 0.42;
				group.add(shell, outer, inner, nodes, dustPts);
				const chord = m.colors.map((c) => new T.Color(c.trim()));
				const base = new T.Color(m.base);
				const dc = dustPts.geometry.getAttribute("color");
				for (let i = 0; i < dc.count; i++) {
					const c = i % 7 === 0 ? chord[i % chord.length] : base;
					dc.setXYZW(i, c.r, c.g, c.b, m.op * (0.5 + r() * 0.8));
				}
				return { A, scene, group, outer, inner, shell, nodes, dustPts, verts, chord, base, heat: new Float32Array(verts.length), spin: 0, boost: 0, tx: 0, ty: 0, flash: 0 };
			},
			draw(m, t, dt) {
				const s = m.st;
				const au = m.audio;
				const e = t - m.t0;
				const k = m.util.ease(e / 1.5);
				s.boost *= 0.94;
				s.flash = Math.max(s.flash * 0.9, au.beat);
				s.spin += dt * (0.18 + au.level * 0.9 + s.boost * 3.2 + m.speed * 0.004);
				tilt(m, s);
				const sc = 0.68 * k * (1 + au.bass * 0.05 + s.flash * 0.04);
				s.group.scale.setScalar(Math.max(0.001, sc));
				s.group.rotation.set(0.35 + s.tx + (1 - k) * 0.8, s.spin + s.ty + (1 - k) * 2.4, 0);
				s.inner.rotation.set(-s.spin * 1.7, s.spin * 0.9, 0);
				s.shell.rotation.set(s.spin * 0.3, -s.spin * 0.45, 0);
				s.dustPts.rotation.y = -s.spin * 0.6;
				s.inner.material.opacity = Math.min(1, (m.op * 1.8 + s.flash * 0.5) * k);
				s.outer.material.opacity = (m.op + m.a * 0.12) * k;
				s.scene.updateMatrixWorld(true);
				const col = s.nodes.geometry.getAttribute("color");
				const w = new T.Vector3();
				for (let i = 0; i < s.verts.length; i++) {
					w.set(...s.verts[i]).applyMatrix4(s.nodes.matrixWorld);
					const near = pointerNear(m, w);
					s.heat[i] = Math.max(near, s.heat[i] * 0.94, s.flash * ((i * 7) % 5 === 0 ? 1 : 0));
					const h = s.heat[i];
					const c = h > 0.12 ? s.chord[i % s.chord.length] : s.base;
					const depth = 0.45 + 0.55 * ((w.z + 1.3) / 2.6);
					col.setXYZW(i, c.r, c.g, c.b, Math.min(1, (m.op * 1.4 * depth + h * 0.9) * k));
				}
				col.needsUpdate = true;
				paint(m, s.scene);
			},
		};

		const globe = {
			init(m, A) {
				const scene = new T.Scene();
				const group = new T.Group();
				scene.add(group);
				const glow = light(m.base);
				const blending = glow ? T.AdditiveBlending : T.NormalBlending;
				const N = 760;
				const pts = [];
				const golden = Math.PI * (3 - Math.sqrt(5));
				for (let i = 0; i < N; i++) {
					const y = 1 - (i / (N - 1)) * 2;
					const rad = Math.sqrt(1 - y * y);
					const th = golden * i;
					pts.push(Math.cos(th) * rad, y, Math.sin(th) * rad);
				}
				const dots = new T.Points(pointsGeo(pts), new T.PointsMaterial({ size: 3.2, sizeAttenuation: false, vertexColors: true, transparent: true, blending, depthWrite: false }));
				const ringPts = [];
				for (let i = 0; i < 128; i++) {
					const a = (i / 128) * Math.PI * 2;
					const b = ((i + 1) / 128) * Math.PI * 2;
					ringPts.push(Math.cos(a) * 1.18, 0, Math.sin(a) * 1.18, Math.cos(b) * 1.18, 0, Math.sin(b) * 1.18);
				}
				const ringGeo = new T.BufferGeometry();
				ringGeo.setAttribute("position", new T.Float32BufferAttribute(ringPts, 3));
				const ring = new T.LineSegments(ringGeo, new T.LineBasicMaterial({ color: m.base, transparent: true, opacity: m.op * 0.5, blending, depthWrite: false }));
				ring.rotation.set(0.38, 0, 0.2);
				group.add(dots, ring);
				const chord = m.colors.map((c) => new T.Color(c.trim()));
				const arcs = [];
				for (let i = 0; i < 10; i++) {
					const g = new T.BufferGeometry();
					g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(49 * 3), 3));
					const line = new T.Line(g, new T.LineBasicMaterial({ color: chord[i % chord.length], transparent: true, opacity: 0, blending, depthWrite: false }));
					group.add(line);
					arcs.push({ line, born: -99, life: 2.6, delay: i * 0.45 });
				}
				return { A, scene, group, dots, ring, pts, chord, base: new T.Color(m.base), arcs, heat: new Float32Array(N), spin: 0, boost: 0, tx: 0, ty: 0, rng: m.util.rng(3), lastBeat: 0, launched: 0 };
			},
			draw(m, t, dt) {
				const s = m.st;
				const au = m.audio;
				const e = t - m.t0;
				const k = m.util.ease(e / 1.6);
				s.boost *= 0.94;
				s.spin += dt * (0.12 + au.level * 0.6 + s.boost * 2.4 + m.speed * 0.003);
				tilt(m, s);
				s.group.scale.setScalar(Math.max(0.001, 0.84 * k * (1 + au.bass * 0.05)));
				s.group.rotation.set(0.28 + s.tx, s.spin + s.ty - (1 - k) * 1.8, 0);
				s.scene.updateMatrixWorld(true);
				const launch = (from) => {
					const a = s.arcs.reduce((o, x) => (t - x.born > x.life && (!o || x.born < o.born) ? x : o), null);
					if (!a) return;
					const n = s.pts.length / 3;
					const i = from ?? Math.floor(s.rng() * n);
					let j = Math.floor(s.rng() * n);
					const p = new T.Vector3(s.pts[i * 3], s.pts[i * 3 + 1], s.pts[i * 3 + 2]);
					let q = new T.Vector3(s.pts[j * 3], s.pts[j * 3 + 1], s.pts[j * 3 + 2]);
					for (let tries = 0; tries < 6 && p.distanceTo(q) < 0.6; tries++) {
						j = Math.floor(s.rng() * n);
						q = new T.Vector3(s.pts[j * 3], s.pts[j * 3 + 1], s.pts[j * 3 + 2]);
					}
					const mid = p.clone().add(q).multiplyScalar(0.5).normalize().multiplyScalar(1 + p.distanceTo(q) * 0.42);
					const curve = new T.QuadraticBezierCurve3(p, mid, q);
					const attr = a.line.geometry.getAttribute("position");
					curve.getPoints(48).forEach((v, idx) => attr.setXYZ(idx, v.x, v.y, v.z));
					attr.needsUpdate = true;
					a.born = t;
					s.heat[i] = 1;
					s.heat[j] = 1;
				};
				if (e > 1 && t - s.launched > 0.9 - au.level * 0.5) {
					s.launched = t;
					launch();
				}
				if (au.beat > 0.6 && t - s.lastBeat > 0.25) {
					s.lastBeat = t;
					launch();
				}
				const w = new T.Vector3();
				const col = s.dots.geometry.getAttribute("color");
				let best = -1;
				let bestHeat = 0.35;
				for (let i = 0; i < s.pts.length / 3; i++) {
					w.set(s.pts[i * 3], s.pts[i * 3 + 1], s.pts[i * 3 + 2]).applyMatrix4(s.dots.matrixWorld);
					const near = pointerNear(m, w);
					if (near > bestHeat && w.z > 0) {
						bestHeat = near;
						best = i;
					}
					s.heat[i] = Math.max(near * 0.9, s.heat[i] * 0.95);
					const h = s.heat[i];
					const c = h > 0.15 ? s.chord[i % s.chord.length] : s.base;
					const front = Math.max(0, (w.z + 1) / 2);
					col.setXYZW(i, c.r, c.g, c.b, Math.min(1, (m.op * (0.35 + 1.6 * front * front) + h * 0.8) * k));
				}
				col.needsUpdate = true;
				if (s.boost > 0.9 && best >= 0) {
					launch(best);
					launch(best);
				}
				for (const a of s.arcs) {
					const age = (t - a.born) / a.life;
					if (age < 0 || age > 1) {
						a.line.material.opacity = 0;
						a.line.geometry.setDrawRange(0, 0);
						continue;
					}
					const grow = Math.min(1, age / 0.45);
					const head = Math.floor(grow * 49);
					const tail = age > 0.6 ? Math.floor(((age - 0.6) / 0.4) * 49) : 0;
					a.line.geometry.setDrawRange(tail, Math.max(0, head - tail));
					a.line.material.opacity = Math.min(1, m.op * 2.2) * k;
				}
				paint(m, s.scene);
			},
		};

		return { crystal, globe };
	}

	window.VISION_MOTIFS = Object.assign(window.VISION_MOTIFS || {}, threeMotifs());
	wireCode();
	wireQr();
	wireSplit();
	wireMorph();
	wireFlip();
	wireMarks();
	wireMermaid();
})();
