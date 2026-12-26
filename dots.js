// Dot-grid lettering: every letter is a path over a 3 x 5 grid of dots, joined by links.
// BodgeDots.svg(text) draws a still one, BodgeDots.sign(canvas) makes a live display.
window.BodgeDots = (() => {
  // "xy" points; "|" lifts the pen. Points in a straight or diagonal line are filled in between.
  const G = {
    A: "04 01 10 21 24|02 22", B: "00 10 21 12 23 14 04 00|02 12", C: "20 00 04 24", D: "00 10 21 23 14 04 00", E: "20 00 04 24|02 12", F: "20 00 04|02 12",
    G: "20 00 04 24 22", H: "00 04|20 24|02 22", I: "00 20|10 14|04 24", J: "20 24 04 03", K: "00 04|20 02 24", L: "00 04 24", M: "04 00 11 20 24", N: "04 00 22|20 24",
    O: "00 20 24 04 00", P: "04 00 20 22 02", Q: "00 20 24 04 00|13 24", R: "04 00 20 22 02|12 23 24", S: "20 00 02 22 24 04", T: "00 20|10 14", U: "00 04 24 20",
    V: "00 03 14 23 20", W: "00 04 13 24 20", X: "00 01 23 24|20 21 03 04", Y: "00 01 12 21 20|12 14", Z: "00 20 21 03 04 24",
    0: "00 20 24 04 00", 1: "01 10 14|04 24", 2: "00 20 22 02 04 24", 3: "00 20 24 04|02 22", 4: "00 02 22|20 24", 5: "20 00 02 22 24 04", 6: "20 00 04 24 22 02",
    7: "00 20 24", 8: "00 20 24 04 00|02 22", 9: "22 02 00 20 24 04", ".": "04", ",": "03 04", "'": "00 01", "!": "00 02|04", ";": "01|03 04", ":": "01|03",
    "-": "02 22", "=": "01 21|03 23", "+": "11 13|02 22", "/": "20 21 03 04", "\\": "00 01 23 24", "[": "10 00 04 14", "]": "00 10 14 04", "?": "00 20 21 12|14", " ": "",
  };
  const has = ch => ch in G, width = ch => (ch === " " ? 2 : Math.max(0, ...G[ch].split(/[ |]/).map(p => +p[0])) + 1);
  const cols = t => [...t].reduce((n, ch) => n + width(ch) + 1, -1);
  /** Text to nodes and links, in the order a pen would draw them. */
  function plan(text, row = 0) {
    const nodes = new Map(), links = new Map(); let x0 = 0, n = 0;
    for (const ch of text) {
      for (const run of G[ch].split("|")) {
        let last = null;
        for (const p of run.split(" ").filter(Boolean)) {
          const to = [x0 + +p[0], row + +p[1]];
          while (!last || last[0] !== to[0] || last[1] !== to[1]) {
            const at = last ? [last[0] + Math.sign(to[0] - last[0]), last[1] + Math.sign(to[1] - last[1])] : to, k = at.join();
            if (!nodes.has(k)) nodes.set(k, { x: at[0], y: at[1], n: n++, hot: ch === "." });
            if (last) { const l = [last.join(), k].sort().join(";"); if (!links.has(l)) links.set(l, { a: last, b: at, n }); }
            last = at;
          }
        }
      }
      x0 += width(ch) + 1;
    }
    return { nodes, links };
  }
  function svg(text, label) {
    const { nodes, links } = plan(text);
    return `<svg class="dotmark" viewBox="-.45 -.45 ${cols(text) - .1} 4.9" ${label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`}><path d="${[...links.values()].map(l => `M${l.a}L${l.b}`).join("")}" fill="none" stroke="currentColor" stroke-width=".46"/>${[...nodes.values()].map(p => `<circle cx="${p.x}" cy="${p.y}" r=".41" style="--n:${p.x}"${p.hot ? ` class="hot"` : ""}/>`).join("")}</svg>`;
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  /** A live display. o: rows, top (first text row), pitch(width) in px, start() = where the first column sits, faint, hot (colours). */
  function sign(canvas, o = {}) {
    const g = canvas.getContext("2d"), rows = o.rows || 5, top = o.top || 0;
    let W = 0, H = 0, P = 10, ox = 0, text = "", raf = 0, then = 0, ptr = null;
    const dots = new Map(), links = new Map(), waves = [];
    const size = () => {
      const w = canvas.clientWidth; if (!w) return;
      P = o.pitch ? o.pitch(w) : w / cols(text || "0"); W = w; H = P * rows; ox = (o.start ? o.start() : 0) + P * .42;
      const d = Math.min(devicePixelRatio || 1, 2); canvas.style.height = H + "px"; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); paint(performance.now());
    };
    function paint(now) {
      const ink = getComputedStyle(canvas).color, X = c => ox + c * P, Y = r => (r + .5) * P; g.clearRect(0, 0, W, H);
      g.fillStyle = o.faint || "rgba(17,17,17,.2)";
      const from = -Math.ceil(ox / P), to = Math.ceil((W - ox) / P);
      g.beginPath();
      for (let c = from; c <= to; c++) for (let r = 0; r < rows; r++) {
        const x = X(c), y = Y(r); let s = .085;
        if (ptr) s += .2 * Math.exp(-((x - ptr[0]) ** 2 + (y - ptr[1]) ** 2) / (P * P * 5));
        for (const w of waves) { const t = (now - w.t) / 1000, off = Math.hypot(c - w.c, r - w.r) - t * 26; s += .24 * Math.exp(-off * off / 3) * Math.max(0, 1 - t / 1.1); }
        g.moveTo(x + s * P, y); g.arc(x, y, s * P, 0, 7);
      }
      g.fill(); g.strokeStyle = ink;
      for (const l of links.values()) if (l.v > .02) { g.lineWidth = .46 * P * Math.min(1, l.v); g.beginPath(); g.moveTo(X(l.a[0]), Y(l.a[1])); g.lineTo(X(l.a[0] + (l.b[0] - l.a[0]) * Math.min(1, l.v)), Y(l.a[1] + (l.b[1] - l.a[1]) * Math.min(1, l.v))); g.stroke(); }
      for (const p of dots.values()) if (p.v > .02) { g.fillStyle = p.hot ? o.hot || "#e61700" : ink; g.beginPath(); g.arc(X(p.x), Y(p.y), .41 * P * p.v, 0, 7); g.fill(); }
    }
    function step(now) {
      const dt = Math.min(.034, (now - then) / 1000 || .016); then = now; let busy = !!ptr;
      for (const m of [dots, links]) for (const [k, p] of m) {
        if (now < p.at) { busy = true; continue; }
        p.s += ((p.on - p.v) * 520 - p.s * 26) * dt; p.v = Math.max(0, p.v + p.s * dt);
        if (Math.abs(p.on - p.v) > .004 || Math.abs(p.s) > .02) busy = true; else { p.v = p.on; p.s = 0; if (!p.on) m.delete(k); }
      }
      while (waves.length && now - waves[0].t > 1100) waves.shift();
      paint(now); raf = busy || waves.length ? requestAnimationFrame(step) : 0;
    }
    const wake = () => { if (!raf) { then = performance.now(); raf = requestAnimationFrame(step); } };
    function set(t) {
      const refit = !o.pitch && cols(t || "0") !== cols(text || "0"); text = t;
      const q = plan(t, top), now = performance.now(); let first = Infinity;
      for (const [k, p] of q.nodes) if (!dots.get(k)?.on) first = Math.min(first, p.n);
      for (const [have, want] of [[dots, q.nodes], [links, q.links]]) {
        for (const [k, p] of have) if (!want.has(k)) { p.on = 0; p.at = now; }
        for (const [k, p] of want) { const h = have.get(k); if (h?.on) { h.hot = p.hot; continue; } have.set(k, { ...p, v: h?.v || 0, s: 0, on: 1, at: now + Math.max(0, p.n - first) * (o.pace ?? 14) }); }
      }
      if (still.matches) for (const m of [dots, links]) for (const [k, p] of m) { p.v = p.on; if (!p.on) m.delete(k); }
      if (refit) size(); if (still.matches) paint(now); else wake();
    }
    const wave = (c = 0, r = rows / 2) => { if (!still.matches) { waves.push({ c, r, t: performance.now() }); if (waves.length > 6) waves.shift(); wake(); } };
    if (o.hover !== false) {
      const area = o.area || canvas;
      area.addEventListener("pointermove", e => { if (still.matches || e.pointerType === "touch") return; const b = canvas.getBoundingClientRect(); ptr = [e.clientX - b.left, e.clientY - b.top]; wake(); });
      area.addEventListener("pointerleave", () => { ptr = null; wake(); });
    }
    new ResizeObserver(size).observe(canvas); size();
    return { set, wave, get text() { return text; }, fits: () => Math.floor((canvas.clientWidth - 2 * (o.start ? o.start() : 0)) / P) };
  }
  /** Runs fn once, when el comes into view. */
  const seen = (el, fn, at = .3) => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(el); } }, { threshold: at }); io.observe(el); };
  return { svg, sign, has, cols, seen, still };
})();
