// Movement shared by every page: the dot wipe between pages, tilt and light on boards, headings that rise,
// a header that takes the colour of the section under it, and the take-apart scene. All of it is off for reduced motion.
window.BodgeMotion = (() => {
  const still = window.BodgeDots.still, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => { t = clamp(t); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
  let from = [innerWidth / 2, innerHeight / 2]; addEventListener("pointerdown", e => { from = [e.clientX, e.clientY]; }, { capture: true, passive: true });

  // ---------- pages change through a field of dots that grows to cover the screen, then shrinks away ----------
  let sheet = null;
  function wipe(cover) {
    if (still.matches || (cover && sheet)) return Promise.resolve();
    const c = document.createElement("canvas"), g = c.getContext("2d"), W = innerWidth, H = innerHeight, P = Math.max(34, W / 34), d = Math.min(devicePixelRatio || 1, 2);
    c.className = "wipe"; c.width = W * d; c.height = H * d; g.scale(d, d); g.fillStyle = "#111"; document.documentElement.append(c); sheet = c;
    if (cover) try { sessionStorage.setItem("bodgeWipe", from.map(Math.round).join()); } catch {}
    const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(p => Math.hypot(p[0] - from[0], p[1] - from[1])));
    const paint = p => { g.clearRect(0, 0, W, H); g.beginPath(); for (let y = P / 2; y < H + P; y += P) for (let x = P / 2; x < W + P; x += P) { const t = ease(p * 1.7 - Math.hypot(x - from[0], y - from[1]) / far * .7), r = P * .74 * (cover ? t : 1 - t); if (r > .3) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } } g.fill(); };
    paint(0); document.documentElement.classList.remove("covered");
    return new Promise(done => {
      const ms = cover ? 480 : 700, t0 = performance.now(); let over = false;
      const end = () => { if (over) return; over = true; if (cover) paint(1); else { c.remove(); sheet = null; } done(); };
      const tick = t => { if (over) return; const p = (t - t0) / ms; if (p >= 1) return end(); paint(Math.max(0, p)); requestAnimationFrame(tick); };
      requestAnimationFrame(tick); setTimeout(end, ms + 150);   // a hidden tab gets no frames
    });
  }
  addEventListener("pageshow", e => { if (e.persisted && sheet) { sheet.remove(); sheet = null; } });
  function arrive() { let at; try { at = sessionStorage.getItem("bodgeWipe"); sessionStorage.removeItem("bodgeWipe"); } catch {} if (at) { from = at.split(",").map(Number); wipe(false); } else document.documentElement.classList.remove("covered"); }

  // ---------- a board leans towards the pointer and catches the light ----------
  function tilt(el, area = el, max = 6, extra = () => 0) {
    if (still.matches) return;
    let to = [0, 0], at = [0, 0], raf = 0;
    const step = () => {
      const more = extra(); at = at.map((v, i) => v + (to[i] - v) * .1);
      el.style.transform = `perspective(1500px) rotateX(${(-at[1] * max + more).toFixed(2)}deg) rotateY(${(at[0] * max).toFixed(2)}deg)`;
      el.style.setProperty("--lx", 50 + at[0] * 60 + "%"); el.style.setProperty("--ly", 50 + at[1] * 60 + "%");
      raf = Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]) > .002 ? requestAnimationFrame(step) : 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
    area.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; const b = area.getBoundingClientRect(); to = [clamp((e.clientX - b.left) / b.width) * 2 - 1, clamp((e.clientY - b.top) / b.height) * 2 - 1]; el.classList.add("lit"); wake(); }, { passive: true });
    area.addEventListener("pointerleave", () => { to = [0, 0]; el.classList.remove("lit"); wake(); });
    return wake;
  }
  /** Keys around a pressed one give a little, a moment later. */
  function nudge(board, i, reach = 2.6) {
    if (still.matches) return; const at = k => ["--x", "--y", "--w"].map(v => parseFloat(k.style.getPropertyValue(v))), me = board.querySelector(`[data-i="${i}"]`); if (!me) return;
    const [x, y, w] = at(me), u = me.offsetHeight;
    for (const k of board.querySelectorAll(".key")) { if (k === me) continue; const [a, b, c] = at(k), d = Math.hypot(Math.max(0, Math.abs(a + c / 2 - x - w / 2) - (c + w) / 2 + 1), b - y); if (d < reach) k.animate([{ transform: "none" }, { transform: `translateY(${(u * .07 * (1 - d / reach)).toFixed(2)}px)` }, { transform: "none" }], { duration: 300, delay: d * 34, easing: "ease-in-out" }); }
  }

  // ---------- the keyboard comes apart as you scroll ----------
  function inside(sec) {
    const B = window.BodgeBoard, stack = sec.querySelector(".stack"), steps = [...sec.querySelectorAll("li")]; let parts = [], p = 0, raf = 0, on = -1; const small = matchMedia("(max-width:820px)");   // on a phone it runs up the screen, so it can be bigger
    const b = (cls, k, html = "") => `<b class="${cls}" style="${B.place(k)}">${html}</b>`, sheet = (z, html, cls = "") => `<div class="sheet ${cls}" style="--z:${z}">${html}</div>`;
    function set(L, tiles) {
      const W = Math.max(...L.map(k => k.x + k.w)), H = Math.max(...L.map(k => k.y + k.h)), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
      stack.style.setProperty("--W", W); stack.style.setProperty("--H", H);
      const mid = k => ({ x: k.x + (k.w - 1) / 2, y: k.y + (k.h - 1) / 2 }), sw = L.filter(k => k.t === "k").map(mid);
      const pcb = tiles.flatMap((t, i) => B.tileOf(t.tile).strips.map(s => b("pcb", { x: t.at[0] + s.x, y: t.at[1] + s.y, w: s.w, h: s.h }).replace('style="', `style="--n:${i % 2};`))).join("");
      stack.innerHTML = [
        many(8, i => sheet(i * .12, `<div class="shell${i ? "" : " floor"}"></div>`)) + sheet(.06, b("pico", { x: -.1, y: .5, w: 2.7, h: 1.1 })),
        sheet(0, pcb, "dim") + sheet(.08, pcb + sw.map(m => b("pad", { x: m.x + .3, y: m.y + .3, w: .4, h: .4 })).join("")),
        many(3, i => sheet(.24 + i * .06, `<div class="slab"></div>`, i < 2 ? "dim" : "")) + many(5, i => sheet(i * .11, sw.map(m => b("switch", { x: m.x + .13, y: m.y + .13, w: .74, h: .74 })).join(""), i < 4 ? "dim" : "")) + sheet(.55, sw.map(m => b("stem", { x: m.x + .34, y: m.y + .34, w: .32, h: .32 })).join("")),
        many(6, i => sheet(i * .07, L.map(k => b((k.t === "e" ? "knob" : "key " + B.tone(k, L)), k)).join(""), "dim")) + sheet(.42, L.map(k => b((k.t === "e" ? "knob" : "key " + B.tone(k, L)) + (k.label.length > 1 && !/^(Up|Down|Left|Right)$/.test(k.label) ? " word" : ""), k, `<em>${B.legend(k)}</em>`)).join("")),
      ].map(h => `<div class="group">${h}</div>`).join("");
      parts = [...stack.children]; paint();
    }
    function paint() {
      const back = still.matches ? 1 : 1 - ease((p - .84) / .14), lift = (a, n) => (still.matches ? 1 : ease((p - a) / .16)) * n * back, t = still.matches ? 1 : ease(p / .15);
      const boards = lift(.48, 2.3), sws = boards + lift(.3, 2.3), caps = sws + lift(.13, 2.3);
      stack.style.transform = `scale3d(${Array(3).fill(small.matches ? 1 + .25 * ease((p - .1) / .2) * back : 1).join()}) rotateX(${(56 * t).toFixed(2)}deg) rotateZ(${((small.matches ? -56 : -24) * t - 12 * p).toFixed(2)}deg) translateZ(calc(var(--u)*${(-caps / 2).toFixed(3)}))`;
      [0, .16 + boards, .34 + sws, .86 + caps].forEach((z, i) => { parts[i].style.transform = `translateZ(calc(var(--u)*${z.toFixed(3)}))`; });
      const now = still.matches ? 9 : p < .29 ? 0 : p < .47 ? 1 : p < .65 ? 2 : p < .85 ? 3 : 4;
      if (now !== on) { on = now; steps.forEach((s, i) => s.classList.toggle("on", still.matches || i === on)); }
    }
    const goal = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
    const step = () => { const g = goal(); p += (g - p) * .13; if (Math.abs(g - p) < .0004) p = g; if (parts.length) paint(); raf = p === g ? 0 : requestAnimationFrame(step); };
    if (!still.matches) { addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(step); }, { passive: true }); addEventListener("resize", () => { if (parts.length) paint(); if (!raf) raf = requestAnimationFrame(step); }); }
    new IntersectionObserver(e => { sec.classList.toggle("near", e.at(-1).isIntersecting); }, { rootMargin: "30% 0px" }).observe(sec);
    return { set };
  }

  // ---------- once the page is there ----------
  function start(root) {
    arrive(); if (still.matches) return;
    root.querySelectorAll("main h1, main h2").forEach(h => { if (h.closest(".panel, .legal, .inside")) return; h.classList.add("rise"); if (h.tagName === "H1") return setTimeout(() => h.classList.add("up"), 80); window.BodgeDots.seen(h, () => h.classList.add("up"), 0); });
    // Buttons fill with colour from where the pointer came in.
    root.addEventListener("pointerover", e => { const b = e.target.closest?.(".btn"); if (!b || b.contains(e.relatedTarget)) return; const r = b.getBoundingClientRect(); b.style.setProperty("--bx", e.clientX - r.left + "px"); b.style.setProperty("--by", e.clientY - r.top + "px"); });
    const top = root.querySelector(".top"), bands = [...root.querySelectorAll("main > section, .foot")].map(s => [s, s.matches(".inside, .money, .foot") ? "ink" : s.matches(".custom") ? "red" : s.matches(".hero") ? "" : "paper"]); if (!bands.length) return;
    let was = scrollY;
    const look = () => {
      const y = scrollY, under = bands.find(([s]) => { const r = s.getBoundingClientRect(); return !s.hidden && r.top <= 34 && r.bottom > 34; });
      top.dataset.on = under?.[1] || ""; if (Math.abs(y - was) > 6) { top.classList.toggle("away", y > was && y > 240); was = y; }
    };
    addEventListener("scroll", look, { passive: true }); look();
  }
  return { wipe, tilt, nudge, inside, start };
})();
