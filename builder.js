const { P, money, count, switchPicker, switchWords, keySwitches, keyText, nextKey, hotSwap, hotWords, swColor, shipNote, SHORT, layoutOf, macroParts, addBuild } = window.BodgeBoard;
const U = 48, SNAP = 0.25;
const $ = id => document.getElementById(id);
const canvas = $("canvas");
let items = [];   // {t:"k"|"e", x, y, w, h}  (units of 1 key)
let sel = -1;
const showText = keyText({ get: () => items[sel] || null, set: t => { if (t) items[sel].txt = t; else delete items[sel].txt; render(); }, next: () => { sel = nextKey(items, sel); render(); } });

// ---------- presets ----------
const ones = n => Array(n).fill(1);
function rows(spec, x0 = 0, y0 = 0) {
  const out = [];
  spec.forEach((r, ry) => { let x = x0; for (const w of r) { if (w > 0) out.push({ t: "k", x, y: y0 + ry, w, h: 1 }); x += Math.abs(w); } });
  return out;
}
/** A size we stock boards for, drawn exactly as those boards are, so it gets the standard price until a key is moved. */
const stocked = parts => () => layoutOf(parts).map(({ t, x, y, w, h }) => ({ t, x, y, w, h }));
const PRESETS = {
  "3×3 + knob": stocked(macroParts(["K", "E"])),
  "4×4 + 2 knobs": () => [...rows([ones(4), ones(4), ones(4), ones(4)]), { t: "e", x: 4.25, y: 0, w: 1, h: 1 }, { t: "e", x: 4.25, y: 1.25, w: 1, h: 1 }],
  "40%": () => rows([ones(12), ones(12), ones(12), [...ones(5), 2, ...ones(5)]]),
  ...Object.fromEntries(window.BODGE_TILES.combos.map(c => [SHORT[c.id], stocked(c.parts)])),
};
for (const name of Object.keys(PRESETS)) {
  const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = name;
  b.onclick = () => { items = PRESETS[name](); sel = -1; render(); };
  $("presets").append(b);
}

// ---------- palette ----------
const PALETTE = [
  { t: "k", w: 1, label: "1u" }, { t: "k", w: 1.25, label: "1.25u" }, { t: "k", w: 1.5, label: "1.5u" },
  { t: "k", w: 1.75, label: "1.75u" }, { t: "k", w: 2, label: "2u" }, { t: "k", w: 2.25, label: "2.25u" },
  { t: "k", w: 2.75, label: "2.75u" }, { t: "k", w: 6.25, label: "space" }, { t: "e", w: 1, label: "knob, " + money(P.encoder * (1 + P.margin)) },
];
const scaleP = 0.75;
for (const p of PALETTE) {
  const d = document.createElement("div"); d.className = "pal";
  const el = document.createElement("div"); el.className = "it " + p.t;
  Object.assign(el.style, { position: "static", width: p.w * U * scaleP + "px", height: U * scaleP + "px" });
  d.append(el, p.label);
  d.addEventListener("pointerdown", e => startDrag(e, { t: p.t, w: p.w, h: 1 }, -1));
  $("palette").append(d);
}

// ---------- geometry ----------
const overlaps = (a, b) => a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6 && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6;
const badSet = () => { const bad = new Set(); items.forEach((a, i) => items.forEach((b, j) => { if (i < j && overlaps(a, b)) { bad.add(i); bad.add(j); } })); return bad; };
const snap = v => Math.max(0, Math.round(v / SNAP) * SNAP);

function render() {
  const maxX = Math.max(8, ...items.map(i => i.x + i.w)) + 2, maxY = Math.max(4, ...items.map(i => i.y + i.h)) + 2;
  Object.assign(canvas.style, { width: maxX * U + "px", height: maxY * U + "px" });
  const bad = badSet();
  canvas.innerHTML = "";
  items.forEach((it, i) => {
    const el = document.createElement("div");
    el.className = `it ${it.t}${i === sel ? " sel" : ""}${bad.has(i) ? " bad" : ""}`;
    const pad = 2;
    Object.assign(el.style, { left: it.x * U + pad + "px", top: it.y * U + pad + "px", width: it.w * U - pad * 2 + "px", height: it.h * U - pad * 2 + "px" });
    if (it.t === "k" && (it.w !== 1 || it.h !== 1)) el.textContent = it.h > 1 ? it.h + "u" : it.w + "u";
    if (it.t === "k" && it.txt) { el.textContent = it.txt; el.classList.add("says"); el.style.fontSize = Math.max(7, Math.min(16, (it.w * U - 10) / ([...it.txt].length * .6))) + "px"; }
    if (it.t === "k" && it.sw && it.sw !== $("sw").value) { el.style.borderBottom = "6px solid " + swColor(it.sw); el.title = window.bodgeSwitch(it.sw).name; }
    el.addEventListener("pointerdown", e => startDrag(e, it, i));
    canvas.append(el);
  });
  const tiles = window.bodgeTilesFor(items), priced = t => window.bodgePrice(items, $("caps").value, $("sw").value, t, undefined, undefined, hot.on()), one = priced(), pr = tiles ? priced(tiles) : one, k = pr.k, e = pr.e;
  count($("price"), pr.total); $("kind").textContent = !(k + e) ? "" : tiles ? "Standard size price" : "Custom board price";
  $("liveKind").textContent = $("kind").textContent || "Add a key to see the price"; $("livePrice").textContent = k + e ? money(pr.total) : "";   // small screens: the price stays by the board
  $("breakdown").textContent = !(k + e) ? "" : `${money(pr.boards)} ${tiles ? "circuit board" : "for a circuit board made just for this shape"}, ${money(pr.controller)} controller${k ? `, ${money(pr.switches)} for ${switchWords(pr)}${hotWords(pr)}` : ""}${e ? `, ${money(pr.knobs)} for ${e} knob${e === 1 ? "" : "s"}` : ""}.`;
  $("match").textContent = tiles ? `We stock boards for this shape, so it costs less. Change the shape and it becomes a custom board, about ${money(one.total)}.` : k + e && one.again < one.total ? `Boards come in fives, so ${one.packs.length ? "a second copy" : "each extra copy"} is only ${money(one.again)}.` : "";
  hot.show(pr); shipNote(items);
  syncKeySw(); showText();
  const counts = {};
  for (const it of items) if (it.t === "k") { const id = it.sw || $("sw").value; counts[id] = (counts[id] || 0) + 1; }
  $("swmix").innerHTML = pr.mixed ? Object.entries(counts).map(([id, n]) => `<span style="border-bottom:4px solid ${swColor(id)};margin-right:10px">${n} × ${window.bodgeSwitch(id).name}</span>`).join("") : "";
  const big = items.length > 150 || items.some(i => i.x > 40 || i.y > 20);
  $("add").disabled = !(k + e) || bad.size > 0 || big;
  $("add").textContent = bad.size ? "Fix overlaps first" : big ? "Too big to build" : "Add to cart";
}

// ---------- drag ----------
function startDrag(e, proto, idx) {
  e.preventDefault();
  sel = idx;
  const ghost = document.createElement("div");
  ghost.className = `it ${proto.t} ghost`;
  Object.assign(ghost.style, { width: proto.w * U + "px", height: proto.h * U + "px" });
  const rect = e.target.getBoundingClientRect();
  const fromCanvas = idx >= 0;
  const offX = fromCanvas ? e.clientX - rect.left : proto.w * U / 2, offY = fromCanvas ? e.clientY - rect.top : U / 2;
  let moved = false;
  const move = ev => {
    if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
    if (!moved) { moved = true; document.body.append(ghost); if (fromCanvas) canvas.children[idx].style.opacity = .25; }
    ghost.style.left = ev.clientX - offX + "px"; ghost.style.top = ev.clientY - offY + "px";
  };
  const up = ev => {
    removeEventListener("pointermove", move); removeEventListener("pointerup", up);
    ghost.remove();
    if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) >= 4) moved = true;
    if (!moved) { render(); return; }
    const c = canvas.getBoundingClientRect();
    const inside = ev.clientX >= c.left && ev.clientX <= c.right && ev.clientY >= c.top && ev.clientY <= c.bottom
      && document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".wrap");
    if (!inside) { if (fromCanvas) { items.splice(idx, 1); sel = -1; } render(); return; }
    const x = snap((ev.clientX - offX - c.left) / U), y = snap((ev.clientY - offY - c.top) / U);
    if (fromCanvas) Object.assign(items[idx], { x, y });
    else { items.push({ ...proto, x, y }); sel = items.length - 1; }
    render();
  };
  addEventListener("pointermove", move); addEventListener("pointerup", up);
}

function syncKeySw() {
  const it = items[sel], ks = $("keysw");
  ks.disabled = !(it && it.t === "k");
  ks.value = it && it.sw ? it.sw : "";
  $("oneKeyName").textContent = !it ? "Click a key to change just that switch" : it.t === "k" ? "Switch for this key" : "Knobs don’t use a switch";
}
$("keysw").onchange = () => { const it = items[sel]; if (!it || it.t !== "k") return; if ($("keysw").value) it.sw = $("keysw").value; else delete it.sw; render(); };
const delSel = () => { if (sel >= 0) { items.splice(sel, 1); sel = -1; render(); } };
addEventListener("keydown", e => { if ((e.key === "Delete" || e.key === "Backspace") && sel >= 0 && !e.target.closest("input,select,textarea")) { e.preventDefault(); delSel(); } });
$("del").onclick = delSel;
$("rotate").onclick = () => { if (sel >= 0 && items[sel].t === "k") { const it = items[sel]; [it.w, it.h] = [it.h, it.w]; render(); } };
$("clear").onclick = () => { items = []; sel = -1; render(); };
canvas.addEventListener("pointerdown", e => { if (e.target === canvas) { sel = -1; render(); } });

// A shape we already stock boards for is sold as that, at that price.
const comboOf = tiles => window.BODGE_TILES.combos.find(c => c.parts.map(p => p.tile).join() === tiles.join());
function tileName(tiles) { const c = comboOf(tiles); return c ? c.name + " keyboard" : "macropad"; }
function stock(l) { const tiles = window.bodgeTilesFor(l); return tiles ? { tiles, name: tileName(tiles).replace(/^m/, "M") } : {}; }

// ---------- add to cart ----------
$("add").onclick = () => addBuild({ keycaps: $("caps").value, switch: $("sw").value, ...(hot.on() && items.some(i => i.t === "k") ? { hot: true } : {}), ...stock(items), layout: items.map(({ t, x, y, w, h, sw, txt }) => ({ t, x, y, w, h, ...(sw ? { sw } : {}), ...(txt?.trim() ? { txt: txt.trim() } : {}) })) });

for (const [k, v] of Object.entries(P.keycapLabels)) $("caps").add(new Option(v[0].toUpperCase() + v.slice(1), k));
$("caps").value = "printed";
switchPicker($("sw"), $("swPick")); keySwitches($("keysw")); const hot = hotSwap(() => render());
$("caps").onchange = $("sw").onchange = render;
items = PRESETS["4×4 + 2 knobs"]();   // not a stocked shape, so the first price people see here is the custom one
render();
