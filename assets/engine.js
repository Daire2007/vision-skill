(() => {
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const finePointer = matchMedia("(pointer: fine)").matches;
	const deck = document.querySelector(".deck");
	const pageMode = !deck;
	const containers = Array.from(document.querySelectorAll(pageMode ? ".section" : ".slide"));
	const baseTitle = document.title;

	function stagger(root) {
		let i = 0;
		for (const el of root.querySelectorAll("[data-enter]")) {
			if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", `${120 + i * 90}ms`);
			i++;
		}
	}

	function measureDraw(root) {
		for (const p of root.querySelectorAll("[data-draw] path, [data-draw] line, [data-draw] polyline")) {
			try {
				p.style.setProperty("--len", Math.ceil(p.getTotalLength()) + 2);
			} catch {}
		}
	}

	function countUp(el) {
		if (el.dataset.counted) return;
		el.dataset.counted = "1";
		const to = Number(el.dataset.count);
		const decimals = Number(el.dataset.decimals || 0);
		const prefix = el.dataset.prefix || "";
		const suffix = el.dataset.suffix || "";
		const fmt = (v) => prefix + v.toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
		if (reduced || !Number.isFinite(to)) {
			el.textContent = fmt(to);
			return;
		}
		const dur = Number(el.dataset.duration || 1400);
		const t0 = performance.now();
		const tick = (now) => {
			const k = Math.min(1, (now - t0) / dur);
			const e = 1 - Math.pow(1 - k, 4);
			el.textContent = fmt(to * e);
			if (k < 1) requestAnimationFrame(tick);
		};
		el.textContent = fmt(0);
		requestAnimationFrame(tick);
	}

	function runCounts(root) {
		for (const el of root.querySelectorAll("[data-count]")) {
			const gate = el.closest("[data-step]");
			if (gate && gate.classList.contains("is-pending")) continue;
			countUp(el);
		}
	}

	function resetCounts(root) {
		for (const el of root.querySelectorAll("[data-count]")) {
			delete el.dataset.counted;
		}
	}

	const TAU = Math.PI * 2;
	const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
	const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
	const rgba = (hex, a) => {
		let h = hex.trim().replace("#", "");
		if (h.length === 3) h = h.split("").map((c) => c + c).join("");
		const n = parseInt(h.slice(0, 6), 16);
		return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a).toFixed(3)})`;
	};
	const rng = (seed) => () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};

	const audio = { level: 0, bass: 0, mid: 0, high: 0, beat: 0, avg: 0, last: 0, an: null, data: null, ctx: null, playing: false };

	function audioCtx() {
		if (!audio.ctx) {
			const AC = window.AudioContext || window.webkitAudioContext;
			if (!AC) return null;
			audio.ctx = new AC();
		}
		if (audio.ctx.state === "suspended") audio.ctx.resume().catch(() => {});
		return audio.ctx;
	}

	function wireAudio() {
		const players = Array.from(document.querySelectorAll("audio[data-react], video[data-react]"));
		for (const el of players) {
			const hook = () => {
				const ctx = audioCtx();
				if (!ctx) return;
				if (!el._vsrc) {
					try {
						el._vsrc = ctx.createMediaElementSource(el);
						if (!audio.an) {
							audio.an = ctx.createAnalyser();
							audio.an.fftSize = 1024;
							audio.an.smoothingTimeConstant = 0.78;
							audio.an.connect(ctx.destination);
							audio.data = new Uint8Array(audio.an.frequencyBinCount);
						}
						el._vsrc.connect(audio.an);
					} catch {}
				}
				audio.playing = true;
				document.body.classList.add("is-playing");
			};
			el.addEventListener("play", hook);
			el.addEventListener("pause", () => {
				audio.playing = players.some((p) => !p.paused);
				document.body.classList.toggle("is-playing", audio.playing);
			});
		}
		for (const input of document.querySelectorAll("input[type=file][data-audio-input]")) {
			input.addEventListener("change", () => {
				const f = input.files && input.files[0];
				const target = document.querySelector(input.dataset.audioInput || "audio[data-react]");
				if (!f || !target) return;
				target.src = URL.createObjectURL(f);
				target.play().catch(() => {});
			});
		}
		for (const btn of document.querySelectorAll("[data-play]")) {
			btn.addEventListener("click", () => {
				const target = document.querySelector(btn.dataset.play || "audio[data-react]");
				if (!target) return;
				if (target.paused) target.play().catch(() => {});
				else target.pause();
			});
		}
	}

	function readAudio(now) {
		const root = document.documentElement.style;
		if (!audio.an || !audio.playing) {
			audio.level *= 0.92;
			audio.bass *= 0.92;
			audio.mid *= 0.92;
			audio.high *= 0.92;
			audio.beat *= 0.9;
		} else {
			audio.an.getByteFrequencyData(audio.data);
			const d = audio.data;
			const band = (a, b) => {
				let s = 0;
				for (let i = a; i < b; i++) s += d[i];
				return s / ((b - a) * 255);
			};
			const n = d.length;
			audio.bass = band(1, Math.round(n * 0.04));
			audio.mid = band(Math.round(n * 0.04), Math.round(n * 0.25));
			audio.high = band(Math.round(n * 0.25), Math.round(n * 0.7));
			audio.level = audio.bass * 0.5 + audio.mid * 0.35 + audio.high * 0.15;
			audio.avg = audio.avg * 0.96 + audio.bass * 0.04;
			if (audio.bass > audio.avg * 1.25 && audio.bass > 0.28 && now - audio.last > 240) {
				audio.beat = 1;
				audio.last = now;
				document.dispatchEvent(new CustomEvent("vision:beat"));
			} else audio.beat *= 0.88;
		}
		root.setProperty("--level", audio.level.toFixed(3));
		root.setProperty("--bass", audio.bass.toFixed(3));
		root.setProperty("--high", audio.high.toFixed(3));
		root.setProperty("--beat", audio.beat.toFixed(3));
	}

	const sfx = {
		on: document.body.hasAttribute("data-sfx"),
		play(kind) {
			if (!this.on || reduced) return;
			const ctx = audioCtx();
			if (!ctx) return;
			const t = ctx.currentTime;
			const g = ctx.createGain();
			g.connect(ctx.destination);
			const vol = Number(document.body.dataset.sfxVolume || 0.12);
			if (kind === "whoosh") {
				const len = 0.35;
				const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
				const ch = buf.getChannelData(0);
				for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / ch.length) * Math.PI);
				const src = ctx.createBufferSource();
				src.buffer = buf;
				const f = ctx.createBiquadFilter();
				f.type = "bandpass";
				f.Q.value = 0.9;
				f.frequency.setValueAtTime(400, t);
				f.frequency.exponentialRampToValueAtTime(2400, t + len);
				g.gain.setValueAtTime(vol * 0.8, t);
				src.connect(f).connect(g);
				src.start(t);
				return;
			}
			const o = ctx.createOscillator();
			const base = kind === "pop" ? 520 : kind === "chime" ? 880 : 1200;
			o.type = kind === "chime" ? "sine" : "triangle";
			o.frequency.setValueAtTime(base, t);
			o.frequency.exponentialRampToValueAtTime(kind === "pop" ? 260 : base * 1.5, t + 0.12);
			g.gain.setValueAtTime(0.0001, t);
			g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
			g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "chime" ? 0.6 : 0.14));
			o.connect(g);
			o.start(t);
			o.stop(t + 0.7);
		},
	};
	document.addEventListener("click", (e) => {
		const el = e.target.closest && e.target.closest("[data-sfx-click]");
		if (el) sfx.play(el.dataset.sfxClick || "pop");
	});

	const MOTIFS = {};

	MOTIFS.rings = {
		init(m, A) {
			const r = rng(7);
			const rings = [];
			const n = 9;
			for (let i = 0; i < n; i++) {
				const segs = [];
				let a = r() * TAU;
				const end = a + TAU - 0.2;
				const count = 2 + Math.floor(r() * 5);
				for (let k = 0; k < count && a < end; k++) {
					const len = 0.25 + r() * 1.3;
					segs.push([a, Math.min(end, a + len)]);
					a += len + 0.12 + r() * 0.6;
				}
				rings.push({ r: A.R * (0.14 + i * 0.1), spd: (i % 2 ? 1 : -1) * (0.05 + r() * 0.16), segs, w: i % 3 === 0 ? 2.4 : 1.1, ticks: i % 3 === 1 ? 72 : 0, dots: i % 2 === 0 ? 1 + Math.floor(r() * 2) : 0, ph: r() * TAU, hot: 0 });
			}
			return { A, rings, boost: 0, spin: 0 };
		},
		draw(m, t, dt) {
			const s = m.st;
			const { A, rings } = s;
			const c = m.ctx;
			const e = t - m.t0;
			s.boost = Math.max(s.boost * 0.95, clamp(m.speed * 0.02) * m.a, audio.beat * 0.8);
			s.spin += dt * (1 + s.boost * 5 + audio.level * 3);
			const dx = (m.px - A.cx) / A.R;
			const dy = (m.py - A.cy) / A.R;
			const dist = Math.min(1, Math.hypot(dx, dy));
			const ang = Math.atan2(dy, dx);
			const pd = Math.hypot(m.px - A.cx, m.py - A.cy);
			c.save();
			c.translate(A.cx, A.cy);
			c.rotate(ang);
			c.scale(1 - 0.4 * dist * m.a, 1);
			c.rotate(-ang);
			const pulse = 1 + audio.bass * 0.06;
			rings.forEach((g, i) => {
				const k = ease((e - i * 0.07) / 1.1);
				if (k <= 0) return;
				const r = g.r * (0.55 + 0.45 * k) * pulse;
				const rot = g.ph + s.spin * g.spd + (1 - k) * g.spd * 18;
				const near = m.a * Math.exp(-((pd - r) ** 2) / (2 * (A.R * 0.045) ** 2));
				g.hot += (Math.max(near, audio.beat * (i % 3 === 0 ? 0.7 : 0)) - g.hot) * 0.14;
				const col = g.hot > 0.12 ? m.colors[i % m.colors.length] : m.base;
				const alpha = (m.op * (0.45 + 0.55 * (i / rings.length)) + g.hot * 0.55) * k;
				c.strokeStyle = rgba(col, alpha);
				c.lineWidth = g.w + g.hot * 1.6;
				c.lineCap = "round";
				for (const [a0, a1] of g.segs) {
					c.beginPath();
					c.arc(0, 0, r, a0 + rot, a1 + rot);
					c.stroke();
				}
				if (g.ticks) {
					c.beginPath();
					for (let j = 0; j < g.ticks; j++) {
						const a = (j / g.ticks) * TAU - rot * 0.4;
						const inner = r - (j % 6 === 0 ? A.R * 0.03 : A.R * 0.014);
						c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
						c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
					}
					c.lineWidth = 1;
					c.strokeStyle = rgba(col, alpha * 0.7);
					c.stroke();
				}
				for (let d = 0; d < g.dots; d++) {
					const a = rot * 2.3 + d * Math.PI;
					c.beginPath();
					c.arc(Math.cos(a) * r, Math.sin(a) * r, 2.5 + g.hot * 2.5, 0, TAU);
					c.fillStyle = rgba(m.colors[(i + d) % m.colors.length], Math.min(1, alpha * 1.6));
					c.fill();
				}
			});
			const k0 = ease(e / 0.8);
			c.strokeStyle = rgba(m.base, m.op * k0);
			c.lineWidth = 1;
			c.beginPath();
			c.arc(0, 0, A.R * 0.05 * pulse, 0, TAU);
			c.moveTo(-A.R * 0.1, 0);
			c.lineTo(A.R * 0.1, 0);
			c.moveTo(0, -A.R * 0.1);
			c.lineTo(0, A.R * 0.1);
			c.stroke();
			c.restore();
		},
	};

	MOTIFS.lattice = {
		init(m, A) {
			const s = A.R * 0.072;
			const n = Math.ceil((A.R * 1.1) / (s * 1.5));
			const cells = [];
			for (let q = -n; q <= n; q++) {
				for (let r = -n; r <= n; r++) {
					const x = s * Math.sqrt(3) * (q + r / 2);
					const y = s * 1.5 * r;
					const d = Math.hypot(x, y);
					if (d > A.R * 1.08) continue;
					cells.push({ x: A.cx + x, y: A.cy + y, d, flip: 0, glow: 0, node: (((q * 7 + r * 13) % 5) + 5) % 5 === 0, ci: (((q - r) % 3) + 3) % 3 });
				}
			}
			return { A, s, cells, lastAuto: -10 };
		},
		draw(m, t) {
			const st = m.st;
			const { A, s, cells } = st;
			const c = m.ctx;
			const e = t - m.t0;
			if (!m.has && t - st.lastAuto > 4.5 && e > 1.5) {
				m.ripples.push({ x: A.cx, y: A.cy, t });
				st.lastAuto = t;
			}
			m.ripples = m.ripples.filter((r) => t - r.t < 3);
			const sig2 = 2 * (A.R * 0.2) ** 2;
			const band2 = 2 * (s * 1.3) ** 2;
			const hot = [];
			c.lineJoin = "round";
			for (const cell of cells) {
				const app = ease((e - (cell.d / A.R) * 0.9) / 0.55);
				if (app <= 0) continue;
				const p = m.a * Math.exp(-((cell.x - m.px) ** 2 + (cell.y - m.py) ** 2) / sig2);
				let rip = 0;
				for (const r of m.ripples) {
					const age = t - r.t;
					const dd = Math.hypot(cell.x - r.x, cell.y - r.y) - age * A.R * 0.85;
					rip = Math.max(rip, Math.exp(-(dd * dd) / band2) * (1 - age / 3));
				}
				cell.flip += (p - cell.flip) * 0.1;
				cell.glow = Math.max(cell.glow * 0.9, rip, audio.beat * (cell.node ? 0.8 : 0));
				const fold = app * (1 - 0.88 * cell.flip);
				const lit = Math.max(cell.glow, cell.flip);
				const fade = 1 - cell.d / (A.R * 1.1);
				const alpha = m.op * (0.3 + 0.7 * fade) * app + lit * 0.6;
				const col = lit > 0.12 ? m.colors[cell.ci % m.colors.length] : m.base;
				c.beginPath();
				for (let k = 0; k < 6; k++) {
					const a = (k / 6) * TAU + Math.PI / 6;
					const x = cell.x + Math.cos(a) * s * 0.92;
					const y = cell.y + Math.sin(a) * s * 0.92 * fold;
					if (k) c.lineTo(x, y);
					else c.moveTo(x, y);
				}
				c.closePath();
				c.strokeStyle = rgba(col, alpha);
				c.lineWidth = 1 + lit;
				c.stroke();
				if (lit > 0.3) {
					c.fillStyle = rgba(col, lit * 0.12);
					c.fill();
				}
				if (cell.node && app > 0.9) {
					c.beginPath();
					c.arc(cell.x, cell.y, s * (0.1 + cell.glow * 0.14), 0, TAU);
					c.fillStyle = rgba(lit > 0.12 ? col : m.base, Math.min(1, alpha * 1.4));
					c.fill();
				}
				if (cell.flip > 0.45) hot.push(cell);
			}
			if (hot.length && m.a > 0.1) {
				c.beginPath();
				for (const h of hot.slice(0, 14)) {
					c.moveTo(m.px, m.py);
					c.lineTo(h.x, h.y);
				}
				c.strokeStyle = rgba(m.colors[0], 0.18 * m.a);
				c.lineWidth = 1;
				c.stroke();
			}
		},
	};

	MOTIFS.kaleido = {
		init(m, A) {
			return { A, fold: Number(m.cv.dataset.fold || 10), rot: 0, morph: 0 };
		},
		draw(m, t, dt) {
			const s = m.st;
			const { A, fold } = s;
			const c = m.ctx;
			const R = A.R;
			const e = t - m.t0;
			const k = ease(e / 1.6);
			const dx = m.px - A.cx;
			const dy = m.py - A.cy;
			s.rot += ((m.a > 0.05 ? Math.atan2(dy, dx) * 0.4 : 0) - s.rot) * 0.03;
			s.morph += (m.a * clamp(Math.hypot(dx, dy) / R) + audio.mid * 1.5 - s.morph) * 0.05;
			c.save();
			c.translate(A.cx, A.cy);
			c.rotate(t * 0.05 + s.rot + (1 - k) * 1.6);
			const sc = k * (1 + audio.beat * 0.05 + audio.bass * 0.04);
			c.scale(sc, sc);
			if (m.cv.dataset.blend === "lighter") c.globalCompositeOperation = "lighter";
			const tt = t * (1 + audio.level * 2);
			for (let seg = 0; seg < fold; seg++) {
				c.save();
				c.rotate((seg / fold) * TAU);
				if (seg % 2) c.scale(1, -1);
				const ends = [];
				for (let j = 0; j < 6; j++) {
					const a = tt * 0.32 + j * 1.1;
					const ex = R * (0.6 + 0.3 * (j / 5) + 0.05 * Math.sin(a * 0.9));
					const ey = R * 0.09 * Math.sin(a * 1.1 + j + s.morph * 2);
					c.beginPath();
					c.moveTo(R * 0.06, 0);
					c.bezierCurveTo(R * (0.22 + 0.08 * Math.sin(a)), R * (0.12 + 0.1 * Math.sin(a * 1.3 + s.morph * 3)), R * (0.45 + 0.1 * Math.cos(a * 0.8)), R * (-0.05 + 0.16 * Math.sin(a * 0.7 + j + s.morph * 2)), ex, ey);
					c.strokeStyle = rgba(m.colors[j % m.colors.length], m.op * (0.5 + 0.6 * (j / 5)));
					c.lineWidth = 1.2;
					c.stroke();
					ends.push([ex, ey]);
				}
				c.beginPath();
				ends.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
				c.strokeStyle = rgba(m.base, m.op * 0.5);
				c.stroke();
				for (const [x, y] of ends.slice(-2)) {
					c.beginPath();
					c.moveTo(x + 4, y);
					c.lineTo(x, y + 4);
					c.lineTo(x - 4, y);
					c.lineTo(x, y - 4);
					c.closePath();
					c.fillStyle = rgba(m.colors[0], m.op * 1.2);
					c.fill();
				}
				c.restore();
			}
			c.globalCompositeOperation = "source-over";
			c.rotate(-t * 0.12);
			c.beginPath();
			const pts = fold * 2;
			for (let i = 0; i <= pts; i++) {
				const a = (i / pts) * TAU;
				const r = i % 2 ? R * 0.88 : R * 0.97;
				if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
				else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
			}
			c.strokeStyle = rgba(m.base, m.op * 0.45);
			c.stroke();
			c.beginPath();
			c.arc(0, 0, R * 0.06, 0, TAU);
			c.stroke();
			c.restore();
		},
	};

	MOTIFS.orbits = {
		trails: true,
		init(m, A) {
			const r = rng(11);
			const planes = [0.35, 1.5, 2.6];
			const parts = [];
			for (let i = 0; i < 70; i++) {
				const a = A.R * (0.2 + r() * 0.82);
				parts.push({ plane: planes[i % 3], a, b: 0.28 + r() * 0.3, ph: r() * TAU, sp: ((0.5 + r() * 0.4) / Math.sqrt(a / A.R)) * (r() < 0.15 ? -1 : 1), size: 1 + r() * 1.8, ci: i % m.colors.length, x: A.cx, y: A.cy });
			}
			return { A, planes, parts, phase: 0 };
		},
		draw(m, t, dt) {
			const s = m.st;
			const { A, parts } = s;
			const c = m.ctx;
			const e = t - m.t0;
			const k = ease(e / 1.4);
			s.phase += dt * (0.6 + audio.level * 2.5 + clamp(m.speed * 0.01) * m.a);
			c.globalCompositeOperation = "destination-out";
			c.fillStyle = "rgba(0,0,0,0.2)";
			c.fillRect(0, 0, m.w, m.h);
			c.globalCompositeOperation = "source-over";
			const sig2 = 2 * (A.R * 0.22) ** 2;
			for (const pl of s.planes) {
				c.save();
				c.translate(A.cx, A.cy);
				c.rotate(pl);
				c.beginPath();
				c.ellipse(0, 0, A.R * 0.95 * k, A.R * 0.95 * 0.42 * k, 0, 0, TAU);
				c.strokeStyle = rgba(m.base, m.op * 0.05);
				c.lineWidth = 1;
				c.stroke();
				c.restore();
			}
			for (const p of parts) {
				const ang = p.ph + s.phase * p.sp;
				const lx = Math.cos(ang) * p.a * k;
				const ly = Math.sin(ang) * p.a * p.b * k;
				let x = A.cx + lx * Math.cos(p.plane) - ly * Math.sin(p.plane);
				let y = A.cy + lx * Math.sin(p.plane) + ly * Math.cos(p.plane);
				const dx = m.px - x;
				const dy = m.py - y;
				const pull = m.a * Math.exp(-(dx * dx + dy * dy) / sig2);
				x += dx * pull * 0.4;
				y += dy * pull * 0.4;
				p.x = x;
				p.y = y;
				c.beginPath();
				c.arc(x, y, p.size * (1 + pull * 1.5 + audio.beat * 0.8), 0, TAU);
				c.fillStyle = rgba(m.colors[p.ci], Math.min(1, m.op * 1.8 + pull));
				c.fill();
			}
			const L = A.R * 0.15;
			c.beginPath();
			for (let i = 0; i < parts.length; i++) {
				for (let j = i + 1; j < parts.length; j++) {
					const dx = parts[i].x - parts[j].x;
					const dy = parts[i].y - parts[j].y;
					if (Math.abs(dx) > L || Math.abs(dy) > L) continue;
					if (dx * dx + dy * dy < L * L) {
						c.moveTo(parts[i].x, parts[i].y);
						c.lineTo(parts[j].x, parts[j].y);
					}
				}
			}
			c.strokeStyle = rgba(m.base, m.op * 0.35);
			c.lineWidth = 0.8;
			c.stroke();
			const core = A.R * (0.02 + 0.004 * Math.sin(t * 2) + audio.bass * 0.02) * k;
			c.beginPath();
			c.arc(A.cx, A.cy, core, 0, TAU);
			c.fillStyle = rgba(m.colors[0], 0.55 * k);
			c.fill();
			c.beginPath();
			c.arc(A.cx, A.cy, core * 2.6, 0, TAU);
			c.strokeStyle = rgba(m.colors[0], 0.25 * k);
			c.lineWidth = 1;
			c.stroke();
		},
	};

	const SEG = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[0, 1]], [[3, 0], [2, 1]], [[0, 2]], [[3, 0]], [[3, 0]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]], [[3, 1]], [[2, 1]], [[3, 2]], []];

	MOTIFS.contours = {
		mask: true,
		init(m, A) {
			const cell = Math.max(10, Math.min(m.w, m.h) / 46);
			const full = m.place === "full";
			const x0 = full ? 0 : Math.max(0, A.cx - A.R * 1.6);
			const y0 = full ? 0 : Math.max(0, A.cy - A.R * 1.6);
			const x1 = full ? m.w : Math.min(m.w, A.cx + A.R * 1.6);
			const y1 = full ? m.h : Math.min(m.h, A.cy + A.R * 1.6);
			const cols = Math.ceil((x1 - x0) / cell) + 1;
			const rows = Math.ceil((y1 - y0) / cell) + 1;
			return { A, cell, x0, y0, cols, rows, v: new Float32Array(cols * rows), levels: 14 };
		},
		draw(m, t) {
			const s = m.st;
			const { A, cell, x0, y0, cols, rows, v } = s;
			const c = m.ctx;
			const e = t - m.t0;
			m.ripples = m.ripples.filter((r) => t - r.t < 3);
			const amp = 1 + audio.bass * 0.8;
			const sig2 = 2 * (A.R * 0.24) ** 2;
			const tt = t * (1 + audio.level * 1.5);
			for (let j = 0; j < rows; j++) {
				for (let i = 0; i < cols; i++) {
					const x = x0 + i * cell;
					const y = y0 + j * cell;
					const nx = (x / m.w) * 4;
					const ny = (y / m.h) * 2.4;
					let f = Math.sin(nx * 1.3 + tt * 0.25) + Math.sin(ny * 1.7 - tt * 0.2 + nx * 0.6) + 0.6 * Math.sin((nx + ny) * 2.1 + tt * 0.33) + 0.5 * Math.cos(nx * 2.7 - ny * 1.3 - tt * 0.18);
					f *= amp;
					f += 1.8 * m.a * Math.exp(-((x - m.px) ** 2 + (y - m.py) ** 2) / sig2);
					for (const r of m.ripples) {
						const age = t - r.t;
						const dd = Math.hypot(x - r.x, y - r.y) - age * A.R * 0.6;
						f += 1.1 * Math.exp(-(dd * dd) / (2 * (A.R * 0.07) ** 2)) * (1 - age / 3);
					}
					v[j * cols + i] = f;
				}
			}
			for (let li = 0; li < s.levels; li++) {
				const vis = ease((e - li * 0.06) / 0.6);
				if (vis <= 0) continue;
				const L = -2.6 + (li / (s.levels - 1)) * 5.2;
				c.beginPath();
				for (let j = 0; j < rows - 1; j++) {
					for (let i = 0; i < cols - 1; i++) {
						const tl = v[j * cols + i];
						const tr = v[j * cols + i + 1];
						const br = v[(j + 1) * cols + i + 1];
						const bl = v[(j + 1) * cols + i];
						const idx = (tl > L ? 8 : 0) | (tr > L ? 4 : 0) | (br > L ? 2 : 0) | (bl > L ? 1 : 0);
						if (idx === 0 || idx === 15) continue;
						const x = x0 + i * cell;
						const y = y0 + j * cell;
						const pt = (ed) => {
							if (ed === 0) return [x + (cell * (L - tl)) / (tr - tl), y];
							if (ed === 1) return [x + cell, y + (cell * (L - tr)) / (br - tr)];
							if (ed === 2) return [x + (cell * (L - bl)) / (br - bl), y + cell];
							return [x, y + (cell * (L - tl)) / (bl - tl)];
						};
						for (const [a, b] of SEG[idx]) {
							const p1 = pt(a);
							const p2 = pt(b);
							c.moveTo(p1[0], p1[1]);
							c.lineTo(p2[0], p2[1]);
						}
					}
				}
				const major = li % 4 === 0;
				c.strokeStyle = rgba(major ? m.colors[(li / 4) % m.colors.length] : m.base, m.op * (major ? 1.5 : 0.8) * vis);
				c.lineWidth = major ? 1.6 : 1;
				c.stroke();
			}
		},
	};

	MOTIFS.dots = {
		init(m, A) {
			const sp = A.R * 0.07;
			const pts = [];
			const lim = A.R * 1.3;
			for (let y = A.cy - lim; y <= A.cy + lim; y += sp) {
				for (let x = A.cx - lim; x <= A.cx + lim; x += sp) {
					const d = Math.hypot(x - A.cx, y - A.cy);
					if (d > lim || x < -sp || y < -sp || x > m.w + sp || y > m.h + sp) continue;
					pts.push({ x, y, d });
				}
			}
			return { A, sp, pts, lim };
		},
		draw(m, t) {
			const s = m.st;
			const { A, pts, lim } = s;
			const c = m.ctx;
			const e = t - m.t0;
			m.ripples = m.ripples.filter((r) => t - r.t < 2.5);
			const sig2 = 2 * (A.R * 0.18) ** 2;
			for (const p of pts) {
				const app = ease((e - (p.d / A.R) * 0.7) / 0.5);
				if (app <= 0) continue;
				const dx = p.x - m.px;
				const dy = p.y - m.py;
				const d2 = dx * dx + dy * dy;
				const f = m.a * Math.exp(-d2 / sig2);
				const d = Math.sqrt(d2) || 1;
				const push = f * A.R * 0.12;
				let rip = 0;
				for (const r of m.ripples) {
					const age = t - r.t;
					const dd = Math.hypot(p.x - r.x, p.y - r.y) - age * A.R * 0.9;
					rip = Math.max(rip, Math.exp(-(dd * dd) / (2 * (s.sp * 0.9) ** 2)) * (1 - age / 2.5));
				}
				const wave = 0.5 + 0.5 * Math.sin(t * 1.6 - (p.d / A.R) * 7);
				const size = (1.1 + wave * 1.1 + f * 3.5 + rip * 3 + audio.bass * 2.5 * (1 - p.d / lim)) * app;
				const lit = Math.max(f, rip, audio.beat * (1 - p.d / lim) * 0.8);
				c.beginPath();
				c.arc(p.x + (dx / d) * push, p.y + (dy / d) * push, size, 0, TAU);
				c.fillStyle = rgba(lit > 0.15 ? m.colors[Math.floor(p.d / s.sp) % m.colors.length] : m.base, m.op * (1 - p.d / lim) * app * (0.55 + 0.45 * wave) + lit * 0.6);
				c.fill();
			}
		},
	};

	MOTIFS.origami = {
	init(m, A) {
		const size = A.R * 0.16;
		const h = size * Math.sqrt(3) / 2;
		const tris = [];
		const n = Math.ceil(A.R * 1.2 / h);
		for (let r = -n; r <= n; r++) {
			for (let q = -n * 2; q <= n * 2; q++) {
				const up = (q + r) % 2 === 0;
				const x = A.cx + q * size / 2;
				const y = A.cy + r * h;
				const d = Math.hypot(x - A.cx, y - A.cy);
				if (d > A.R * 1.1) continue;
				tris.push({ x, y, up, d, f: 0, ci: Math.abs(q * 3 + r * 5) % 3 });
			}
		}
		return { A, size, h, tris };
	},
	draw(m, t) {
		const { rgba, ease } = m.util;
		const { A, size, h, tris } = m.st;
		const c = m.ctx;
		const e = t - m.t0;
		const sig2 = 2 * (A.R * 0.22) ** 2;
		for (const tr of tris) {
			const app = ease((e - (tr.d / A.R) * 1.1) / 0.6);
			if (app <= 0) continue;
			let target = m.a * Math.exp(-((tr.x - m.px) ** 2 + (tr.y - m.py) ** 2) / sig2);
			for (const r of m.ripples) {
				const age = t - r.t;
				const dd = Math.hypot(tr.x - r.x, tr.y - r.y) - age * A.R * 0.8;
				target = Math.max(target, Math.exp(-(dd * dd) / (2 * (size * 0.8) ** 2)) * (1 - age / 3));
			}
			target = Math.max(target, m.audio.beat * (tr.ci === 0 ? 0.7 : 0));
			tr.f += (target - tr.f) * 0.12;
			const fold = Math.cos(Math.min(1, (1 - app) + tr.f) * Math.PI);
			const yA = tr.up ? -h / 2 : h / 2;
			const yB = tr.up ? h / 2 : -h / 2;
			c.beginPath();
			c.moveTo(tr.x, tr.y + yB);
			c.lineTo(tr.x - size / 2, tr.y + yB);
			c.lineTo(tr.x, tr.y + yB + (yA - yB) * fold);
			c.lineTo(tr.x + size / 2, tr.y + yB);
			c.closePath();
			const lit = tr.f > 0.15;
			const fade = 1 - tr.d / (A.R * 1.1);
			c.fillStyle = rgba(lit ? m.colors[tr.ci] : m.base, (lit ? 0.25 * tr.f + 0.05 : 0.03 * fade) * app);
			c.fill();
			c.strokeStyle = rgba(lit ? m.colors[tr.ci] : m.base, (m.op * (0.3 + 0.7 * fade) + tr.f * 0.5) * app);
			c.lineWidth = 1;
			c.stroke();
		}
		m.ripples = m.ripples.filter((r) => t - r.t < 3);
	},
	};

	const motifs = [];

	function anchor(m) {
		const { w, h } = m;
		const base = Math.min(h, w * 0.6);
		const portrait = w < h;
		const places = {
			right: portrait ? [w * 0.7, h * 0.3, w * 0.62] : [w * 0.74, h * 0.48, base * 0.62],
			left: portrait ? [w * 0.3, h * 0.3, w * 0.62] : [w * 0.25, h * 0.5, base * 0.62],
			center: [w / 2, h / 2, Math.min(w, h) * 0.46],
			corner: [w * 0.97, h * 0.03, base * 0.5],
			bottom: [w * 0.5, h * 1.02, base * 0.6],
			full: [w / 2, h / 2, Math.max(w, h) * 0.5],
		};
		const [cx, cy, R] = places[m.place] || places.right;
		return { cx, cy, R };
	}

	function sizeMotif(m) {
		const r = m.cv.getBoundingClientRect();
		if (!r.width || !r.height) return;
		m.dpr = Math.min(2, window.devicePixelRatio || 1);
		m.w = r.width;
		m.h = r.height;
		m.cv.width = Math.round(r.width * m.dpr);
		m.cv.height = Math.round(r.height * m.dpr);
		m.A = anchor(m);
		m.st = m.def.init(m, m.A);
		if (reduced || !m.visible) drawMotif(m, m.t0 + 12, 0);
	}

	function drawMotif(m, t, dt) {
		if (!m.st) return;
		const c = m.ctx;
		c.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
		if (!m.def.trails) c.clearRect(0, 0, m.w, m.h);
		m.def.draw(m, t, dt);
		if (m.def.mask && m.place !== "full") {
			const g = c.createRadialGradient(m.A.cx, m.A.cy, m.A.R * 0.2, m.A.cx, m.A.cy, m.A.R * 1.55);
			g.addColorStop(0, "rgba(0,0,0,1)");
			g.addColorStop(1, "rgba(0,0,0,0)");
			c.globalCompositeOperation = "destination-in";
			c.fillStyle = g;
			c.fillRect(0, 0, m.w, m.h);
			c.globalCompositeOperation = "source-over";
		}
	}

	function buildMotifs() {
		Object.assign(MOTIFS, window.VISION_MOTIFS || {});
		for (const cv of document.querySelectorAll("canvas[data-motif]")) {
			const def = MOTIFS[cv.dataset.motif];
			if (!def) continue;
			cv.classList.add("bg");
			cv.setAttribute("aria-hidden", "true");
			const m = { cv, ctx: cv.getContext("2d"), def, place: cv.dataset.place || "right", colors: (cv.dataset.colors || "#6ee7c8,#7aa2ff,#ffb86b").split(","), base: cv.dataset.base || "#ffffff", op: Number(cv.dataset.opacity || 0.35), w: 0, h: 0, dpr: 1, st: null, A: null, visible: false, t0: performance.now() / 1000, px: -9999, py: -9999, tx: -9999, ty: -9999, a: 0, ta: 0, speed: 0, lx: 0, ly: 0, has: false, ripples: [], audio, util: { rgba, ease, clamp, rng, TAU } };
			motifs.push(m);
			new ResizeObserver(() => sizeMotif(m)).observe(cv);
		}
		document.addEventListener(
			"pointermove",
			(e) => {
				for (const m of motifs) {
					if (!m.visible) continue;
					const b = m.cv.getBoundingClientRect();
					const inside = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
					if (!inside) {
						m.ta = 0;
						m.has = false;
						continue;
					}
					const x = e.clientX - b.left;
					const y = e.clientY - b.top;
					if (m.has) m.speed = Math.min(80, m.speed + Math.hypot(x - m.lx, y - m.ly) * 0.5);
					if (m.px < -999) {
						m.px = x;
						m.py = y;
					}
					m.lx = x;
					m.ly = y;
					m.tx = x;
					m.ty = y;
					m.ta = 1;
					m.has = true;
				}
			},
			{ passive: true },
		);
		document.addEventListener("pointerdown", (e) => {
			if (e.target.closest && e.target.closest("button, a, input, video, audio, .compare, .reveal-card, .deck-bar")) return;
			for (const m of motifs) {
				if (!m.visible) continue;
				const b = m.cv.getBoundingClientRect();
				if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) continue;
				m.ripples.push({ x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() / 1000 });
				const sp = m.st && m.st.boost !== undefined;
				if (sp) m.st.boost = 1;
			}
		});
	}

	let lastFrame = performance.now();
	function loop(now) {
		const dt = Math.min(0.05, (now - lastFrame) / 1000);
		lastFrame = now;
		readAudio(now);
		const t = now / 1000;
		for (const m of motifs) {
			if (!m.visible || !m.st || reduced) continue;
			m.px += (m.tx - m.px) * 0.12;
			m.py += (m.ty - m.py) * 0.12;
			m.a += (m.ta - m.a) * 0.07;
			m.speed *= 0.9;
			drawMotif(m, t, dt);
		}
		requestAnimationFrame(loop);
	}

	function showMotifs(root, on) {
		for (const m of motifs) {
			if (!root.contains(m.cv)) continue;
			if (on && !m.visible) {
				m.t0 = performance.now() / 1000;
				m.ripples = [];
				if (m.st && m.ctx) {
					m.ctx.setTransform(1, 0, 0, 1, 0, 0);
					m.ctx.clearRect(0, 0, m.cv.width, m.cv.height);
				}
				if (!m.st) requestAnimationFrame(() => sizeMotif(m));
			}
			m.visible = on;
		}
	}

	const shapes = {
		sweep: {
			focus: (i) => [1150 + i * 6, 460 - i * 3.5],
			path(i, w, dx, dy, px, py) {
				const o = i * 7;
				w *= 48;
				const c1x = 665 + o + w * 0.9 + dx * 0.85 + px * 18;
				const c1y = 512 + o + w * 0.85 + dy * 0.85 + py * 16;
				const c2x = 1200 - o - w * 0.95 + dx * 0.95 - px * 16;
				const c2y = 765 - o - w * 0.9 + dy * 0.95 + py * 16;
				const mx = 1198 + o + w * 0.55 + dx * 0.65 + px * 12;
				const my = 226 - o + w * 0.65 + dy * 0.75 + py * 14;
				const sx = 1380 + o - w * 0.55 + dx * 0.5 - px * 12;
				const sy = 88 + o + w * 0.9 + dy * 0.65 + py * 12;
				return `M${765 + o} 930C${c1x} ${c1y},${c2x} ${c2y},${mx} ${my}S${sx} ${sy},${1700 + o} 682`;
			},
		},
		corner: {
			focus: (i) => [1320 + i * 6, 165 + i * 5],
			path(i, w, dx, dy, px, py) {
				const o = i * 6.5;
				w *= 44;
				const c1x = 1124 + o + w * 0.95 + dx * 0.8 + px * 14;
				const c1y = 186 + o + w * 1.15 + dy * 0.85 + py * 12;
				const c2x = 1353 - o - w * 0.95 + dx * 0.85 - px * 12;
				const c2y = 120 + o + w * 1.2 + dy * 0.85 + py * 12;
				const ey = 325 + o + w * 0.55 + dy * 0.35;
				return `M${1035 + o} -70C${c1x} ${c1y},${c2x} ${c2y},${1690 + o} ${ey}`;
			},
		},
		band: {
			focus: (i) => [800, 700 + i * 4],
			path(i, w, dx, dy, px, py) {
				const o = i * 8;
				w *= 40;
				const c1y = 560 + o + w + dy * 0.9 + py * 14;
				const c2y = 860 + o - w + dy * 0.9 - py * 14;
				const c1x = 520 + dx * 0.8 + px * 20;
				const c2x = 1080 + dx * 0.8 - px * 20;
				return `M-80 ${720 + o * 0.6}C${c1x} ${c1y},${c2x} ${c2y},${1680} ${640 + o * 0.9}`;
			},
		},
	};

	const ribbons = [];

	function buildRibbons() {
		for (const svg of document.querySelectorAll("svg[data-ribbons]")) {
			const shape = shapes[svg.dataset.ribbons] || shapes.sweep;
			const count = Number(svg.dataset.strands || 18);
			const base = svg.dataset.base || "#ffffff";
			const chord = (svg.dataset.colors || "#a5f282,#7be0c3,#9cc2ff,#ffd3a8").split(",");
			const opMin = Number(svg.dataset.opacity || 0.1);
			svg.setAttribute("viewBox", "0 0 1600 900");
			svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
			svg.setAttribute("aria-hidden", "true");
			svg.classList.add("bg");
			const ns = "http://www.w3.org/2000/svg";
			const paths = [];
			const ops = [];
			const widths = [];
			for (let i = 0; i < count; i++) {
				const p = document.createElementNS(ns, "path");
				const op = opMin + (i / count) * opMin * 1.6;
				const sw = 1 + (i % 3 === 0 ? 0.6 : 0);
				p.setAttribute("fill", "none");
				p.setAttribute("stroke", base);
				p.setAttribute("opacity", op.toFixed(2));
				p.setAttribute("stroke-width", sw);
				p.setAttribute("vector-effect", "non-scaling-stroke");
				p.setAttribute("d", shape.path(i, Math.sin(-i * 0.15), 0, 0, 0, 0));
				svg.appendChild(p);
				paths.push(p);
				ops.push(op);
				widths.push(sw);
			}
			ribbons.push({ svg, shape, paths, ops, widths, base, chord, energy: new Float32Array(count), visible: false, mx: 800, my: 450, tx: 800, ty: 450, a: 0, ta: 0, vx: 0, vy: 0, lx: 0, ly: 0, has: false });
		}
		if (!ribbons.length || reduced) return;
		document.addEventListener(
			"pointermove",
			(e) => {
				for (const r of ribbons) {
					if (!r.visible) continue;
					const b = r.svg.getBoundingClientRect();
					if (!b.width) continue;
					const inside = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
					if (!inside) {
						r.ta = 0;
						r.has = false;
						continue;
					}
					const s = Math.max(1600 / b.width, 900 / b.height);
					const ox = (b.width * s - 1600) / 2;
					const oy = (b.height * s - 900) / 2;
					r.tx = (e.clientX - b.left) * s - ox;
					r.ty = (e.clientY - b.top) * s - oy;
					if (r.has) {
						r.vx = Math.max(-40, Math.min(40, r.vx + (e.clientX - r.lx) * 0.45));
						r.vy = Math.max(-40, Math.min(40, r.vy + (e.clientY - r.ly) * 0.45));
					}
					r.lx = e.clientX;
					r.ly = e.clientY;
					r.has = true;
					r.ta = 1;
				}
			},
			{ passive: true },
		);
		const t0 = performance.now();
		const frame = (now) => {
			const t = (now - t0) / 1000;
			for (const r of ribbons) {
				if (!r.visible) continue;
				r.mx += (r.tx - r.mx) * 0.09;
				r.my += (r.ty - r.my) * 0.09;
				r.a += (r.ta - r.a) * 0.07;
				r.vx *= 0.88;
				r.vy *= 0.88;
				const px = ((r.mx / 1600) * 2 - 1) * r.a;
				const py = ((r.my / 900) * 2 - 1) * r.a;
				const speed = Math.hypot(r.vx, r.vy);
				const sig = 2 * 380 * 380;
				for (let i = 0; i < r.paths.length; i++) {
					const [sx, sy] = r.shape.focus(i);
					const ddx = sx - r.mx;
					const ddy = sy - r.my;
					const d2 = ddx * ddx + ddy * ddy;
					const fall = Math.exp(-d2 / sig) * r.a;
					const pluck = Math.max(fall * Math.min(1, speed * 0.045), audio.beat * (i % 3 === 0 ? 0.7 : 0.25));
					let en = Math.min(1, Math.max(r.energy[i], pluck) * 0.945);
					if (en < 0.008) en = 0;
					r.energy[i] = en;
					const wave = Math.sin(t * 1.15 - i * 0.15) * (1 + audio.bass * 0.6) + Math.sin(t * 20 - i * 0.9) * en * 0.24;
					const dist = Math.sqrt(d2) || 1;
					const dx = (ddx / dist) * 90 * fall + r.vx * 1.35 * fall;
					const dy = (ddy / dist) * 90 * fall + r.vy * 1.35 * fall;
					const p = r.paths[i];
					p.setAttribute("d", r.shape.path(i, wave, dx, dy, px, py));
					if (en > 0.04) {
						p.setAttribute("stroke", r.chord[i % r.chord.length]);
						p.setAttribute("opacity", Math.min(0.85, r.ops[i] + en * 0.55).toFixed(2));
						p.setAttribute("stroke-width", (r.widths[i] + en * 1.2).toFixed(2));
					} else if (p.getAttribute("stroke") !== r.base) {
						p.setAttribute("stroke", r.base);
						p.setAttribute("opacity", r.ops[i].toFixed(2));
						p.setAttribute("stroke-width", r.widths[i]);
					}
				}
			}
			requestAnimationFrame(frame);
		};
		requestAnimationFrame(frame);
	}

	function setRibbonVisibility(root, on) {
		for (const r of ribbons) if (root.contains(r.svg)) r.visible = on;
		showMotifs(root, on);
	}

	function wireTilt() {
		if (!finePointer || reduced) return;
		for (const el of document.querySelectorAll("[data-tilt]")) {
			el.addEventListener("pointermove", (e) => {
				const b = el.getBoundingClientRect();
				const x = (e.clientX - b.left) / b.width - 0.5;
				const y = (e.clientY - b.top) / b.height - 0.5;
				el.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
				el.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
			});
			el.addEventListener("pointerleave", () => {
				el.style.setProperty("--ry", "0deg");
				el.style.setProperty("--rx", "0deg");
			});
		}
	}

	function wireSpotlight() {
		for (const el of document.querySelectorAll("[data-spotlight]")) {
			el.addEventListener("pointermove", (e) => {
				const b = el.getBoundingClientRect();
				el.style.setProperty("--mx", `${e.clientX - b.left}px`);
				el.style.setProperty("--my", `${e.clientY - b.top}px`);
				el.style.setProperty("--glow", "1");
			});
			el.addEventListener("pointerleave", () => el.style.setProperty("--glow", "0"));
		}
	}

	function wireCompare() {
		for (const el of document.querySelectorAll(".compare")) {
			el.tabIndex = 0;
			el.setAttribute("role", "slider");
			el.setAttribute("aria-valuemin", "0");
			el.setAttribute("aria-valuemax", "100");
			let pos = 50;
			let drag = false;
			const set = (v) => {
				pos = Math.max(0, Math.min(100, v));
				el.style.setProperty("--pos", `${pos}%`);
				el.setAttribute("aria-valuenow", Math.round(pos));
			};
			const fromEvent = (e) => {
				const b = el.getBoundingClientRect();
				set(((e.clientX - b.left) / b.width) * 100);
			};
			el.addEventListener("pointerdown", (e) => {
				drag = true;
				el.setPointerCapture(e.pointerId);
				fromEvent(e);
			});
			el.addEventListener("pointermove", (e) => {
				if (drag || e.pointerType === "mouse") fromEvent(e);
			});
			el.addEventListener("pointerup", () => (drag = false));
			el.addEventListener("keydown", (e) => {
				if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
					e.stopPropagation();
					e.preventDefault();
					set(pos + (e.key === "ArrowRight" ? 5 : -5));
				}
			});
			set(50);
		}
	}

	function wireRevealCards() {
		for (const el of document.querySelectorAll(".reveal-card")) {
			el.tabIndex = 0;
			el.setAttribute("role", "button");
			el.setAttribute("aria-expanded", "false");
			const toggle = () => {
				el.classList.toggle("open");
				el.setAttribute("aria-expanded", String(el.classList.contains("open")));
			};
			el.addEventListener("click", toggle);
			el.addEventListener("keydown", (e) => {
				if (e.key === "Enter") {
					e.stopPropagation();
					e.preventDefault();
					toggle();
				}
			});
		}
	}

	function playMedia(root, on) {
		for (const v of root.querySelectorAll("video")) {
			if (!on) v.pause();
			else if (v.hasAttribute("data-autoplay")) {
				v.muted = true;
				v.play().catch(() => {});
			}
		}
	}

	function activate(root) {
		root.classList.remove("is-active");
		void root.offsetWidth;
		root.classList.add("is-active");
		setRibbonVisibility(root, true);
		playMedia(root, true);
		runCounts(root);
		document.dispatchEvent(new CustomEvent("vision:show", { detail: { root } }));
	}

	function deactivate(root) {
		root.classList.remove("is-active");
		setRibbonVisibility(root, false);
		playMedia(root, false);
		resetCounts(root);
		document.dispatchEvent(new CustomEvent("vision:hide", { detail: { root } }));
	}

	for (const c of containers) {
		stagger(c);
		measureDraw(c);
	}
	buildRibbons();
	buildMotifs();
	wireAudio();
	requestAnimationFrame(loop);
	wireTilt();
	wireSpotlight();
	wireCompare();
	wireRevealCards();

	if (pageMode) {
		for (const c of containers) {
			for (const el of c.querySelectorAll("[data-step]")) {
				el.classList.add("is-pending");
				el.style.setProperty("transition-delay", `${Number(el.dataset.step) * 160}ms`);
			}
		}
		const io = new IntersectionObserver(
			(entries) => {
				for (const en of entries) {
					const c = en.target;
					if (en.isIntersecting) {
						if (!c.dataset.seen) {
							c.dataset.seen = "1";
							for (const el of c.querySelectorAll("[data-step]")) el.classList.remove("is-pending");
							c.classList.add("is-active");
							setTimeout(() => runCounts(c), 50);
							document.dispatchEvent(new CustomEvent("vision:show", { detail: { root: c } }));
							document.dispatchEvent(new CustomEvent("vision:step", { detail: { root: c, step: Infinity } }));
						}
						setRibbonVisibility(c, true);
						playMedia(c, true);
					} else {
						setRibbonVisibility(c, false);
						playMedia(c, false);
					}
				}
			},
			{ threshold: 0.2 },
		);
		for (const c of containers) io.observe(c);
		return;
	}

	const slides = containers;
	let index = -1;
	let step = 0;
	let rendered = false;
	const steps = (s) => s.querySelectorAll("[data-step]").length ? Math.max(...Array.from(s.querySelectorAll("[data-step]"), (e) => Number(e.dataset.step) || 1)) : 0;
	let channel = null;
	try {
		if ("BroadcastChannel" in window) channel = new BroadcastChannel(`vision:${location.pathname}`);
	} catch {}

	const bar = document.createElement("nav");
	bar.className = "deck-bar";
	bar.setAttribute("aria-label", "Slide controls");
	bar.innerHTML = `<button type="button" data-act="prev" aria-label="Previous">&#8592;</button><button type="button" data-act="next" aria-label="Next">&#8594;</button><div class="grow" aria-hidden="true"><i></i></div><span class="count" aria-live="polite"></span><button type="button" data-act="music" aria-label="Play or pause music" hidden>&#9834; Play</button><button type="button" data-act="sfx" aria-label="Sound effects" hidden>Sfx</button><button type="button" data-act="notes" aria-label="Speaker notes" hidden>Notes</button><button type="button" data-act="full" aria-label="Fullscreen">&#x26F6;</button>`;
	deck.after(bar);
	const panel = document.createElement("aside");
	panel.className = "notes-panel";
	panel.hidden = true;
	document.body.append(panel);
	const btn = (a) => bar.querySelector(`[data-act="${a}"]`);
	if (document.querySelector(".slide .notes")) btn("notes").hidden = false;
	const music = document.querySelector("audio[data-react]");
	if (music) btn("music").hidden = false;
	if (sfx.on) btn("sfx").hidden = false;
	const syncSound = () => {
		btn("music").textContent = music && !music.paused ? "Pause" : "\u266A Play";
		btn("sfx").setAttribute("aria-pressed", String(sfx.on));
		btn("sfx").style.opacity = sfx.on ? "1" : "0.5";
	};
	if (music) {
		music.addEventListener("play", syncSound);
		music.addEventListener("pause", syncSound);
	}
	const toggleMusic = () => {
		if (!music) return;
		if (music.paused) music.play().catch(() => {});
		else music.pause();
	};

	const readHash = () => {
		try {
			return location.hash;
		} catch {
			return "";
		}
	};
	let current = readHash();
	function writeHash(h) {
		try {
			if (location.hash !== h) history.replaceState(null, "", h);
		} catch {}
	}

	function hash(i, s) {
		return `#s${i + 1}-${s}`;
	}

	function render() {
		const m = /^#s(\d+)(?:-(\d+))?$/.exec(current);
		const ni = Math.max(0, Math.min(slides.length - 1, m ? Number(m[1]) - 1 : 0));
		const ns = Math.max(0, Math.min(steps(slides[ni]), m && m[2] ? Number(m[2]) : 0));
		const changed = ni !== index;
		index = ni;
		step = ns;
		current = hash(index, step);
		writeHash(current);
		slides.forEach((s, i) => {
			const on = i === index;
			if (s.hidden === on) s.hidden = !on;
			if (!on && s.classList.contains("is-active")) deactivate(s);
		});
		const cur = slides[index];
		for (const el of cur.querySelectorAll("[data-step]")) {
			const n = Number(el.dataset.step) || 1;
			el.classList.toggle("is-pending", n > step);
			el.classList.toggle("is-past", el.hasAttribute("data-dim") && n < step);
			el.setAttribute("aria-hidden", String(n > step));
		}
		if (changed) {
			activate(cur);
			if (rendered) sfx.play("whoosh");
		} else {
			runCounts(cur);
			sfx.play("tick");
		}
		rendered = true;
		document.dispatchEvent(new CustomEvent("vision:step", { detail: { root: cur, step, index, changed } }));
		const total = steps(cur);
		btn("prev").disabled = index === 0 && step === 0;
		btn("next").disabled = index === slides.length - 1 && step === total;
		bar.querySelector(".count").textContent = `${index + 1} / ${slides.length}`;
		bar.querySelector(".grow i").style.setProperty("--p", `${((index + 1) / slides.length) * 100}%`);
		const label = cur.dataset.title || cur.querySelector("h1,h2")?.textContent?.trim() || `Slide ${index + 1}`;
		document.title = `${label} | ${baseTitle}`;
		const notes = cur.querySelector(".notes");
		panel.innerHTML = `<h4>Notes · ${index + 1}. ${label.replace(/[<>&]/g, "")}</h4>`;
		if (notes) panel.append(...Array.from(notes.childNodes, (n) => n.cloneNode(true)));
		const nextSlide = slides[index + 1];
		if (nextSlide) {
			const p = document.createElement("p");
			p.style.opacity = "0.6";
			p.textContent = `Next: ${nextSlide.dataset.title || nextSlide.querySelector("h1,h2")?.textContent?.trim() || ""}`;
			panel.append(p);
		}
		channel?.postMessage(hash(index, step));
	}

	function go(dir) {
		const total = steps(slides[index]);
		if (dir > 0) {
			if (step < total) nav(hash(index, step + 1));
			else if (index < slides.length - 1) nav(hash(index + 1, 0));
		} else if (step > 0) nav(hash(index, step - 1));
		else if (index > 0) nav(hash(index - 1, steps(slides[index - 1])));
	}

	async function fullscreen() {
		try {
			if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
			else await (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen).call(document.documentElement);
		} catch {}
	}

	const syncFs = () => document.body.classList.toggle("is-fullscreen", !!(document.fullscreenElement || document.webkitFullscreenElement));
	document.addEventListener("fullscreenchange", syncFs);
	document.addEventListener("webkitfullscreenchange", syncFs);
	let idle;
	document.addEventListener("pointermove", () => {
		document.body.classList.add("show-bar");
		clearTimeout(idle);
		idle = setTimeout(() => document.body.classList.remove("show-bar"), 1800);
	});

	bar.addEventListener("click", (e) => {
		const a = e.target.closest("button")?.dataset.act;
		if (a === "prev") go(-1);
		if (a === "next") go(1);
		if (a === "notes") panel.hidden = !panel.hidden;
		if (a === "full") fullscreen();
		if (a === "music") toggleMusic();
		if (a === "sfx") {
			sfx.on = !sfx.on;
			syncSound();
		}
	});

	document.addEventListener("keydown", (e) => {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.target.closest?.("input, textarea, select, [contenteditable], video")) return;
		const k = e.key;
		if (["ArrowRight", "ArrowDown", "PageDown"].includes(k) || (k === " " && !e.shiftKey)) {
			e.preventDefault();
			go(1);
		} else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(k) || (k === " " && e.shiftKey)) {
			e.preventDefault();
			go(-1);
		} else if (k === "Home") nav(hash(0, 0));
		else if (k === "End") nav(hash(slides.length - 1, 0));
		else if (k === "f" || k === "F") fullscreen();
		else if (k === "n" || k === "N") panel.hidden = !panel.hidden;
		else if (k === "m" || k === "M") toggleMusic();
	});

	let sx = 0;
	let sy = 0;
	let tracking = false;
	deck.addEventListener("pointerdown", (e) => {
		if (e.pointerType === "mouse") return;
		if (e.target.closest(".compare, [data-no-swipe], button, a, input, video, .reveal-card")) return;
		tracking = true;
		sx = e.clientX;
		sy = e.clientY;
	});
	deck.addEventListener("pointerup", (e) => {
		if (!tracking) return;
		tracking = false;
		const dx = e.clientX - sx;
		const dy = e.clientY - sy;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
		else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
			const b = deck.getBoundingClientRect();
			if (e.clientX > b.left + b.width * 0.7) go(1);
			else if (e.clientX < b.left + b.width * 0.3) go(-1);
		}
	});
	deck.addEventListener("pointercancel", () => (tracking = false));

	if (channel)
		channel.onmessage = (e) => {
			if (typeof e.data === "string" && /^#s\d+-\d+$/.test(e.data) && e.data !== current) nav(e.data);
		};

	document.body.classList.add("enhanced");
	for (const el of document.querySelectorAll("[data-vt]")) el.style.viewTransitionName = el.dataset.vt;
	const morphing = !reduced && "startViewTransition" in document && !!document.querySelector("[data-vt]");
	function nav(h) {
		if (h === current) return;
		current = h;
		writeHash(h);
		move();
	}
	window.addEventListener("hashchange", () => {
		const h = readHash();
		if (h && h !== current) {
			current = h;
			move();
		}
	});
	function move() {
		const m = /^#s(\d+)/.exec(current);
		const target = m ? Number(m[1]) - 1 : 0;
		const targetSlide = slides[target];
		if (!morphing || target === index || !targetSlide || !rendered) return render();
		const names = new Set(Array.from(slides[index].querySelectorAll("[data-vt]"), (e) => e.dataset.vt));
		const shared = Array.from(targetSlide.querySelectorAll("[data-vt]")).some((e) => names.has(e.dataset.vt));
		if (!shared) return render();
		document.documentElement.classList.add("vt-running");
		const vt = document.startViewTransition(render);
		vt.finished.finally(() => document.documentElement.classList.remove("vt-running"));
	}
	render();
	if (music || sfx.on) syncSound();
})();
