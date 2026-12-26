// Drawing shared by every page: boards from the real tile list, and the switch picker.
window.BodgeBoard = (() => {
  const T = window.BODGE_TILES, P = window.BODGE.build;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: window.BODGE.currency || "USD" }).format(n);
  const tileOf = id => T.tiles.find(t => t.id === id);
  const SHORT = { 60: "60%", 65: "65%", 75: "75%", tkl: "TKL", 100: "100%" };
  const SHIFTED = { "`": "~", 1: "!", 2: "@", 3: "#", 4: "$", 5: "%", 6: "^", 7: "&", 8: "*", 9: "(", 0: ")", "-": "_", "=": "+", "[": "{", "]": "}", "\\": "|", ";": ":", "'": '"', ",": "<", ".": ">", "/": "?" };
  const ARROWS = { Up: "↑", Down: "↓", Left: "←", Right: "→" };

  /** Macropad tiles side by side, in chain order. */
  const macroParts = ids => { let x = 0; return ids.map(id => { const p = { tile: id, at: [x, 0] }; x += tileOf(id).w + T.macro.gap; return p; }); };
  const comboParts = id => T.combos.find(c => c.id === id).parts;

  /** Keys of a build, with the same legends the printed caps get (no nav block: Menu is Fn, and with no F row the top left is Esc). */
  function layoutOf(parts) {
    const ids = parts.map(p => p.tile), fn = ids.includes("M1") && !ids.includes("N"), seen = {};
    return parts.flatMap(p => {
      const t = tileOf(p.tile), n = seen[p.tile] = (seen[p.tile] ?? -1) + 1;
      return t.keys.map((q, i) => {
        let label = t.labelSets ? t.labelSets[p.labels ?? n % t.labelSets.length][i] : q.label;
        if (fn && label === "Menu") label = "Fn";
        if (fn && label === "`" && !ids.includes("F")) label = "Esc";
        return { t: q.encoder ? "e" : "k", x: +(p.at[0] + q.x).toFixed(3), y: +(p.at[1] + q.y).toFixed(3), w: q.w, h: q.h, label, main: p.tile[0] === "M" };
      });
    });
  }
  const legend = k => k.t === "e" ? "" : k.label === "Space" ? "" : k.main && SHIFTED[k.label] ? `<i>${esc(SHIFTED[k.label])}</i>${esc(k.label)}` : esc(ARROWS[k.label] || k.label);
  const place = k => `--x:${k.x};--y:${k.y};--w:${k.w};--h:${k.h}`;

  // Colours of the drawn caps: letters light, the rest dark, one red key.
  const tone = (k, all) => { if (k.tone) return k.tone; const l = k.label, full = all.length > 40; if (l === (full ? "Esc" : all.some(q => q.label === "Enter") ? "Enter" : all.some(q => q.label === "5") ? "5" : "Up")) return "red"; return (full || all.some(q => q.label === "Enter")) && (l.length === 1 || l === "Space") ? "light" : "dark"; };

  /** Draws a board into el. Keys that were there before glide to their new place, new ones pop in.
   *  pick(i): makes keys clickable. mark(k): colour of an underline, or nothing. */
  function draw(el, L, { pick, sel = -1, mark, tiles } = {}) {
    const W = Math.max(...L.map(k => k.x + k.w)), H = Math.max(...L.map(k => k.y + k.h));
    const first = !el._keys; if (first) el.style.transition = "none";   // the first size is not a change of size
    el.style.setProperty("--W", W); el.style.setProperty("--H", H);
    if (first) { el.classList.add("board"); el.innerHTML = `<div class="plate"></div>`; el._keys = new Map(); el.addEventListener("animationend", e => e.target.classList.remove("new", "hit")); }
    const plate = el.firstElementChild, was = el._keys, now = new Map(), n = {};
    plate.querySelectorAll(".pcb").forEach(b => b.remove());
    let at = plate.firstElementChild;
    L.forEach((k, i) => {
      const name = k.t + k.label, id = name + "#" + (n[name] = (n[name] ?? -1) + 1);
      let b = was.get(id);
      if (!b) { b = document.createElement(pick ? "button" : "span"); if (pick) b.type = "button"; b.innerHTML = `<em>${legend(k)}</em>`; b._new = true; }
      if (b === at) at = at.nextElementSibling; else plate.insertBefore(b, at);
      const word = k.label.length > 1 && !ARROWS[k.label], hit = i === sel && !b.classList.contains("sel");
      b.className = `${k.t === "e" ? "knob" : "key " + tone(k, L)}${i === sel ? " sel" : ""}${hit ? " hit" : ""}${word ? " word" : ""}${b._new || b.classList.contains("new") ? " new" : ""}`; b._new = false;
      b.dataset.i = i; b.style.cssText = place(k) + `;--d:${(k.x + k.y * .8).toFixed(1)}` + (mark?.(k, i) ? `;--mark:${mark(k, i)}` : "");
      if (pick) b.setAttribute("aria-label", k.t === "e" ? "Knob" : k.label + " key");
      now.set(id, b);
    });
    for (const [id, b] of was) if (!now.has(id)) b.remove();
    el._keys = now; if (first) { el.offsetWidth; el.style.transition = ""; }
    if (tiles) plate.insertAdjacentHTML("afterbegin", tiles.flatMap((p, i) => tileOf(p.tile).strips.map(s => `<b class="pcb" style="${place({ x: p.at[0] + s.x, y: p.at[1] + s.y, w: s.w, h: s.h })};--n:${i % 2}"></b>`)).join(""));
    if (pick) el.onclick = e => { const k = e.target.closest("[data-i]"); if (k) pick(+k.dataset.i); };
  }
  /** Rolls a price up or down to its new value. */
  function count(el, to) {
    const from = el._v ?? to; el._v = to; clearTimeout(el._end); cancelAnimationFrame(el._raf); const done = () => { el.textContent = money(to); };
    if (from === to || BodgeDots.still.matches) return done();
    const t0 = performance.now(), tick = t => { const p = Math.min(1, Math.max(0, (t - t0) / 380)); el.textContent = money(from + (to - from) * (1 - (1 - p) ** 3)); if (p < 1) el._raf = requestAnimationFrame(tick); };
    el._raf = requestAnimationFrame(tick); el._end = setTimeout(() => { cancelAnimationFrame(el._raf); done(); }, 480);
  }
  const priceOf = (parts, sw = window.bodgeCheapest().id) => window.bodgePrice(layoutOf(parts), "printed", sw, parts.map(p => p.tile));

  const GROUPS = { silent: ["Silent", "Quiet when they land."], medium: ["Medium", "Smooth or bumpy, normal sound."], clicky: ["Clicky", "A loud click on every press."] };
  const inGroup = g => P.switches.filter(s => window.bodgeGroup(s) === g).sort((a, b) => window.bodgePerSwitch(a) - window.bodgePerSwitch(b));
  /** Fills a <select> (which holds the choice) and draws a nicer picker for it in box. */
  function switchPicker(select, box) {
    for (const g in GROUPS) { const og = document.createElement("optgroup"); og.label = GROUPS[g][0]; inGroup(g).forEach(s => og.append(new Option(s.name, s.id))); if (og.children.length) select.append(og); }
    select.value = window.bodgeCheapest().id;
    let tab = window.bodgeGroup(window.bodgeSwitch(select.value));
    const show = () => {
      box.innerHTML = `<div class="seg" role="group" aria-label="Kind of switch">${Object.keys(GROUPS).filter(g => inGroup(g).length).map(g => `<button type="button" data-g="${g}" aria-pressed="${g === tab}">${GROUPS[g][0]}</button>`).join("")}</div><p class="note">${GROUPS[tab][1]}</p>
        <div class="swlist">${inGroup(tab).map(s => `<button type="button" data-s="${s.id}" aria-pressed="${s.id === select.value}"><span>${esc(s.name)}${s.type && s.type !== tab ? `<small>${esc(s.type)}</small>` : ""}</span><span>${money(window.bodgePerSwitch(s) * (1 + P.margin))} each</span></button>`).join("")}</div>`;
    };
    box.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.g) tab = b.dataset.g; else { select.value = b.dataset.s; select.dispatchEvent(new Event("change")); }
      const keep = b.dataset.g ? 0 : box.querySelector(".swlist").scrollTop; show(); box.querySelector(".swlist").scrollTop = keep;
      box.querySelector(b.dataset.g ? `[data-g="${tab}"]` : `[data-s="${select.value}"]`).focus({ preventScroll: true });
    };
    show();
  }
  /** Fills the "this key only" list. */
  function keySwitches(select) { select.add(new Option("Same as the rest", "")); for (const g in GROUPS) { const og = document.createElement("optgroup"); og.label = GROUPS[g][0]; inGroup(g).forEach(s => og.append(new Option(s.name, s.id))); if (og.children.length) select.append(og); } }
  const swColor = id => `hsl(${(P.switches.findIndex(s => s.id === id) * 47 + 200) % 360} 70% 45%)`;
  /** Saves a build and opens the cart. */
  function addBuild(build) {
    const id = Date.now().toString(36); let builds = {}, cart = {};
    try { builds = JSON.parse(localStorage.getItem("bodgeBuilds") || "{}"); cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
    builds[id] = build; cart["build:" + id] = 1;
    try { localStorage.setItem("bodgeBuilds", JSON.stringify(builds)); localStorage.setItem("bodgeCart", JSON.stringify(cart)); }
    catch { alert("Your browser blocked saving the cart. Try turning off private mode."); return; }
    window.BodgeMotion.wipe(true).then(() => { location.href = "index.html#cart"; });
  }
  return { place, tone, legend, T, P, esc, money, tileOf, SHORT, macroParts, comboParts, layoutOf, draw, count, priceOf, switchPicker, keySwitches, swColor, addBuild };
})();
