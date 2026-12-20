const P = window.BODGE.build;
const money = n => new Intl.NumberFormat(undefined, { style: "currency", currency: (window.BODGE || {}).currency || "USD" }).format(n);
const U = 48, SNAP = 0.25;
const $ = id => document.getElementById(id);
const canvas = $("canvas");
let items = [];   // {t:"k"|"e", x, y, w, h}  (units of 1 key)
let sel = -1;

// ---------- presets ----------
const ones = n => Array(n).fill(1);
function rows(spec, x0 = 0, y0 = 0) {
  const out = [];
  spec.forEach((r, ry) => { let x = x0; for (const w of r) { if (w > 0) out.push({ t: "k", x, y: y0 + ry, w, h: 1 }); x += Math.abs(w); } });
  return out;
}
const main60 = [
  [...ones(13), 2],
  [1.5, ...ones(12), 1.5],
  [1.75, ...ones(11), 2.25],
  [2.25, ...ones(10), 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];
const fRow = [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.25, 1, 1, 1];
function tkl() {
  const nav = [[-0.25, 1, 1, 1], [-0.25, 1, 1, 1], [], [-1.25, 1], [-0.25, 1, 1, 1]];
  return [...rows([fRow]), ...rows(main60.map((r, i) => [...r, ...nav[i]]), 0, 1.25)];
}
const PRESETS = {
  "3×3 + knob": () => [...rows([ones(3), ones(3), ones(3)], 0, 0), { t: "e", x: 3.25, y: 0, w: 1, h: 1 }],
  "4×4 + 2 knobs": () => [...rows([ones(4), ones(4), ones(4), ones(4)]), { t: "e", x: 4.25, y: 0, w: 1, h: 1 }, { t: "e", x: 4.25, y: 1.25, w: 1, h: 1 }],
  "40%": () => rows([ones(12), ones(12), ones(12), [...ones(5), 2, ...ones(5)]]),
  "60%": () => rows(main60),
  "80% (TKL)": tkl,
  "100%": () => {
    const it = tkl(), y = 1.25, nx = 18.5;
    it.push(...rows([ones(4), ones(3), ones(3), ones(3)], nx, y));
    it.push({ t: "k", x: nx + 3, y: y + 1, w: 1, h: 2 }, { t: "k", x: nx + 3, y: y + 3, w: 1, h: 2 });
    it.push({ t: "k", x: nx, y: y + 4, w: 2, h: 1 }, { t: "k", x: nx + 2, y: y + 4, w: 1, h: 1 });
    return it;
  },
};
for (const name of Object.keys(PRESETS)) {
  const b = document.createElement("button"); b.className = "chip"; b.textContent = name;
  b.onclick = () => { items = PRESETS[name](); sel = -1; render(); };
  $("presets").append(b);
}

// ---------- palette ----------
const PALETTE = [
  { t: "k", w: 1, label: "1u" }, { t: "k", w: 1.25, label: "1.25u" }, { t: "k", w: 1.5, label: "1.5u" },
  { t: "k", w: 1.75, label: "1.75u" }, { t: "k", w: 2, label: "2u" }, { t: "k", w: 2.25, label: "2.25u" },
  { t: "k", w: 2.75, label: "2.75u" }, { t: "k", w: 6.25, label: "space" }, { t: "e", w: 1, label: "knob +$" + P.perEncoder },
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
    if (it.t === "k" && it.sw && it.sw !== $("sw").value) { el.style.borderBottom = "6px solid " + swColor(it.sw); el.title = window.bodgeSwitch(it.sw).name; }
    el.addEventListener("pointerdown", e => startDrag(e, it, i));
    canvas.append(el);
  });
  const pr = window.bodgePrice(items, $("caps").value, $("sw").value), k = pr.k, e = pr.e;
  $("price").textContent = money(pr.total);
  $("breakdown").textContent = `${money(pr.base)} PCB, controller and shipping + ${k} switches${pr.mixed ? " (mixed)" : " × " + pr.sw.name} ${money(pr.switches)} + ${e} knob${e === 1 ? "" : "s"} ${money(pr.knobs)}` + (pr.keycaps === "none" ? " (no keycaps)" : (pr.caps ? ` + ${P.keycapLabels[pr.keycaps]} ${money(pr.caps)}` : " + free 3D printed keycaps"));
  syncKeySw();
  const counts = {};
  for (const it of items) if (it.t === "k") { const id = it.sw || $("sw").value; counts[id] = (counts[id] || 0) + 1; }
  $("swmix").innerHTML = pr.mixed ? Object.entries(counts).map(([id, n]) => `<span style="border-bottom:4px solid ${swColor(id)};margin-right:10px">${n} × ${window.bodgeSwitch(id).name}</span>`).join("") : "";
  $("add").disabled = !(k + e) || bad.size > 0;
  $("add").textContent = bad.size ? "Fix overlaps first" : "Add to cart";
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

const SW_COLORS = ["#e8b400", "#3aa655", "#19b5c9", "#b5527a", "#333", "#f0c419", "#2f6fdf", "#8a5cd6"];
const swColor = id => SW_COLORS[P.switches.findIndex(s => s.id === id) % SW_COLORS.length];
function syncKeySw() {
  const it = items[sel], ks = $("keysw");
  ks.disabled = !(it && it.t === "k");
  ks.value = it && it.sw ? it.sw : "";
}
$("keysw").onchange = () => { const it = items[sel]; if (!it || it.t !== "k") return; if ($("keysw").value) it.sw = $("keysw").value; else delete it.sw; render(); };
const delSel = () => { if (sel >= 0) { items.splice(sel, 1); sel = -1; render(); } };
addEventListener("keydown", e => { if ((e.key === "Delete" || e.key === "Backspace") && sel >= 0) { e.preventDefault(); delSel(); } });
$("del").onclick = delSel;
$("rotate").onclick = () => { if (sel >= 0 && items[sel].t === "k") { const it = items[sel]; [it.w, it.h] = [it.h, it.w]; render(); } };
$("clear").onclick = () => { items = []; sel = -1; render(); };
canvas.addEventListener("pointerdown", e => { if (e.target === canvas) { sel = -1; render(); } });

// ---------- add to cart ----------
$("add").onclick = () => {
  const id = Date.now().toString(36);
  let builds = {}, cart = {};
  try { builds = JSON.parse(localStorage.getItem("bodgeBuilds") || "{}"); cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
  builds[id] = { keycaps: $("caps").value, switch: $("sw").value, layout: items.map(({ t, x, y, w, h, sw }) => (sw ? { t, x, y, w, h, sw } : { t, x, y, w, h })) };
  cart["build:" + id] = 1;
  try { localStorage.setItem("bodgeBuilds", JSON.stringify(builds)); localStorage.setItem("bodgeCart", JSON.stringify(cart)); }
  catch { alert("Your browser blocked saving the cart. Try turning off private mode."); return; }
  location.href = "index.html#cart";
};

$("caps").onchange = render;
for (const [k, v] of Object.entries(P.keycapLabels)) $("caps").add(new Option(v + (P.keycaps[k] ? ` · ${money(P.keycaps[k])}/key` : ""), k));
$("caps").value = "printed";
const GROUPS = { silent: "Silent", clicky: "Clicky", medium: "Medium (linear and tactile)" };
const grouped = (sel, label) => { for (const [g, name] of Object.entries(GROUPS)) {
  const list = P.switches.filter(s => window.bodgeGroup(s) === g).sort((a, b) => window.bodgePerSwitch(a) - window.bodgePerSwitch(b));
  if (!list.length) continue;
  const og = document.createElement("optgroup"); og.label = name;
  for (const s of list) og.append(new Option(label(s), s.id));
  sel.append(og);
} };
grouped($("sw"), s => `${s.name}${s.type && s.group !== s.type ? " (" + s.type + ")" : ""}${s.store ? " · " + s.store : ""} · ${money(window.bodgePerSwitch(s))}/switch`);
$("sw").value = window.bodgeCheapest().id;
$("sw").onchange = render;
$("keysw").add(new Option("Board default", ""));
grouped($("keysw"), s => s.name);
items = PRESETS[location.hash.includes("keyboard") ? "60%" : "3×3 + knob"]();
render();
