// Tile picker: keyboards and macropads built only from the stocked tiles in tiles.js, so every build can be made.
// #builder-keyboard: pick a size (each size is a fixed set of tiles). #builder-macropad: pick 1 to 3 small tiles.
const P = window.BODGE.build, T = window.BODGE_TILES;
const money = n => new Intl.NumberFormat(undefined, { style: "currency", currency: (window.BODGE || {}).currency || "USD" }).format(n);
const $ = id => document.getElementById(id);
const tileOf = id => T.tiles.find(t => t.id === id);
const isKeyboard = location.hash.includes("keyboard");
const U = 40;
let combo = "60", macro = ["K"], keySw = {}, sel = -1;
const swColor = id => "hsl(" + ((P.switches.findIndex(s => s.id === id) * 47) % 360) + " 65% 45%)";

// The parts of the current build, in chain order, with positions in key units.
function parts() {
  if (isKeyboard) return T.combos.find(c => c.id === combo).parts;
  let x = 0;
  return macro.map(id => { const p = { tile: id, at: [x, 0] }; x += tileOf(id).w + T.macro.gap; return p; });
}
function layout() {
  const out = [];
  parts().forEach((p, pi) => {
    const t = tileOf(p.tile);
    t.keys.forEach((q, qi) => {
      const label = p.labels !== undefined && t.labelSets ? t.labelSets[p.labels][qi] : q.label;
      const sw = keySw[out.length];
      out.push({ t: "k", x: +(p.at[0] + q.x).toFixed(3), y: +(p.at[1] + q.y).toFixed(3), w: q.w, h: q.h, label, ...(sw ? { sw } : {}) });
    });
  });
  return out;
}

function render() {
  const L = layout(), ps = parts(), c = $("canvas");
  const W = Math.max(...L.map(i => i.x + i.w)), H = Math.max(...L.map(i => i.y + i.h));
  c.style.width = (W * U + 24) + "px"; c.style.height = (H * U + 24) + "px";
  c.innerHTML = "";
  ps.forEach((p, pi) => {   // tile outlines, so customers can see what the board is made of
    for (const s of tileOf(p.tile).strips) {
      const d = document.createElement("div");
      d.className = "tile t" + (pi % 4);
      Object.assign(d.style, { left: 12 + (p.at[0] + s.x) * U + "px", top: 12 + (p.at[1] + s.y) * U + "px", width: s.w * U + "px", height: s.h * U + "px" });
      c.append(d);
    }
  });
  L.forEach((it, i) => {
    const d = document.createElement("div");
    d.className = "it k" + (i === sel ? " sel" : "");
    Object.assign(d.style, { left: 12 + it.x * U + 2 + "px", top: 12 + it.y * U + 2 + "px", width: it.w * U - 4 + "px", height: it.h * U - 4 + "px" });
    d.textContent = it.label;
    if (it.sw && it.sw !== $("sw").value) { d.style.borderBottom = "6px solid " + swColor(it.sw); d.title = window.bodgeSwitch(it.sw).name; }
    d.onclick = () => { sel = sel === i ? -1 : i; render(); };
    c.append(d);
  });
  const pr = window.bodgePrice(L, $("caps").value, $("sw").value, ps.map(p => p.tile));
  $("price").textContent = money(pr.total);
  $("breakdown").textContent = `${money(pr.base)} tiles, controller and shipping + ${pr.k} switches${pr.mixed ? " (mixed)" : " × " + pr.sw.name} ${money(pr.switches)}` + (pr.keycaps === "none" ? " (no keycaps)" : " + free 3D printed keycaps");
  $("tiles").textContent = `Made from ${ps.length} tile${ps.length > 1 ? "s" : ""} and a controller: ` + ps.map(p => tileOf(p.tile).name).join(", ");
  const ks = $("keysw"); ks.disabled = sel < 0; ks.value = sel >= 0 && L[sel] ? (L[sel].sw || "") : "";
  if (!isKeyboard) renderMacro();
}

function renderMacro() {
  const box = $("macro"); box.innerHTML = "<span class=\"label\">Blocks:</span>";
  macro.forEach((id, i) => {
    const b = document.createElement("button");
    b.className = "chip on"; b.textContent = tileOf(id).name + " ×"; b.title = "Remove";
    b.disabled = macro.length === 1;
    b.onclick = () => { macro.splice(i, 1); keySw = {}; sel = -1; render(); };
    box.append(b);
  });
  if (macro.length < T.macro.max) for (const id of T.macro.tiles) {
    const b = document.createElement("button");
    b.className = "chip"; b.textContent = `+ ${tileOf(id).name} (${tileOf(id).keys.length} keys)`;
    b.onclick = () => { macro.push(id); sel = -1; render(); };
    box.append(b);
  }
}

if (isKeyboard) for (const c of T.combos) {
  const b = document.createElement("button");
  b.className = "chip" + (c.id === combo ? " on" : ""); b.textContent = `${c.name} · ${c.keys} keys`;
  b.onclick = () => { combo = c.id; keySw = {}; sel = -1; document.querySelectorAll("#sizes .chip").forEach(x => x.classList.toggle("on", x === b)); render(); };
  $("sizes").append(b);
}

// ---------- switches and keycaps ----------
const GROUPS = { silent: "Silent", clicky: "Clicky", medium: "Medium (linear and tactile)" };
function grouped(sel, label) {
  for (const [g, name] of Object.entries(GROUPS)) {
    const list = P.switches.filter(s => window.bodgeGroup(s) === g).sort((a, b) => window.bodgePerSwitch(a) - window.bodgePerSwitch(b));
    if (!list.length) continue;
    const og = document.createElement("optgroup"); og.label = name;
    for (const s of list) og.append(new Option(label(s), s.id));
    sel.append(og);
  }
}
for (const [k, v] of Object.entries(P.keycapLabels)) $("caps").add(new Option(v, k));
$("caps").value = "printed";
grouped($("sw"), s => `${s.name}${s.store ? " · " + s.store : ""} · ${money(window.bodgePerSwitch(s))}/switch`);
$("sw").value = window.bodgeCheapest().id;
$("keysw").add(new Option("Board default", ""));
grouped($("keysw"), s => s.name);
$("keysw").onchange = () => { if (sel < 0) return; if ($("keysw").value) keySw[sel] = $("keysw").value; else delete keySw[sel]; render(); };
$("caps").onchange = render; $("sw").onchange = render;

// ---------- add to cart (same saved shape as the custom builder, plus the tile list) ----------
$("add").onclick = () => {
  const id = Date.now().toString(36);
  let builds = {}, cart = {};
  try { builds = JSON.parse(localStorage.getItem("bodgeBuilds") || "{}"); cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
  builds[id] = {
    keycaps: $("caps").value, switch: $("sw").value, tiles: parts().map(p => p.tile),
    name: isKeyboard ? T.combos.find(c => c.id === combo).name + " keyboard" : "Macropad",
    layout: layout().map(({ t, x, y, w, h, sw }) => (sw ? { t, x, y, w, h, sw } : { t, x, y, w, h })),
  };
  cart["build:" + id] = 1;
  try { localStorage.setItem("bodgeBuilds", JSON.stringify(builds)); localStorage.setItem("bodgeCart", JSON.stringify(cart)); }
  catch { alert("Your browser blocked saving the cart. Try turning off private mode."); return; }
  location.href = "index.html#cart";
};
render();
