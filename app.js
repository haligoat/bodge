const cfg = window.BODGE || {};
const fmt = n => new Intl.NumberFormat("en-US", { style: "currency", currency: cfg.currency || "USD" }).format(n);
const $ = id => document.getElementById(id);
const account = window.BodgeAccount, r2 = n => Math.round(n * 100) / 100;
const canOrder = () => account.state.status === "in" && account.state.shared;
let promo = null;   // a discount code the server said yes to
let products = [];
let cart = {};
try { cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
const save = () => { try { localStorage.setItem("bodgeCart", JSON.stringify(cart)); } catch {} };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Cart keys are "id" or "id:units" for custom products.
const builds = () => {
  let all; try { all = JSON.parse(localStorage.getItem("bodgeBuilds") || "{}"); } catch { return {}; }
  // Saved before the site knew this shape is a standard one: give it the standard price.
  for (const b of Object.values(all)) { const tiles = !b.tiles && b.layout && window.bodgeTilesFor(b.layout); if (tiles) { const c = window.BODGE_TILES.combos.find(c => c.parts.map(p => p.tile).join() === tiles.join()); Object.assign(b, { tiles, name: c ? c.name + " keyboard" : "Macropad" }); } }
  return all;
};
const buildInfo = (b, qty = 1) => { const l = window.bodgeLine(b, qty); return { name: window.bodgeName(b), price: l.total, sum: l.sum, again: l.again, sets: Math.ceil(qty / 5), packs: l.packs }; };
// Cheapest custom board with this many keys: free printed caps, cheapest switch.
const minBuild = (n = 1) => window.bodgePrice(Array.from({ length: n }, (_, i) => ({ t: "k", x: i % (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n), y: Math.floor(i / (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n)), w: 1, h: 1 })), "printed", window.bodgeCheapest().id).total;
/** What a cart line is and costs. sum: for all of them. */
function item(key, qty = 1) { const p = oneItem(key, qty); return p && { sum: r2(p.price * qty), ...p }; }
function oneItem(key, qty) {
  if (key.startsWith("build:")) { const b = builds()[key.slice(6)]; try { return b && b.layout ? buildInfo(b, qty) : null; } catch { return null; } }
  const [id, u] = key.split(":");
  const p = products.find(x => x.id === id);
  if (!p) return null;
  if (p.options) {
    const picks = (u || "").split(".").map(Number);
    if (picks.length !== p.options.length) return null;
    const chosen = p.options.map((o, i) => o.choices[picks[i]]);
    if (chosen.some(c => !c)) return null;
    const extras = chosen.filter(c => c.add || !c.default).map(c => c.label);
    return { name: `${p.name}${extras.length ? " (" + extras.join(", ") + ")" : ""}`, price: p.price + chosen.reduce((s, c) => s + (c.add || 0), 0) };
  }
  if (!p.custom) return { name: p.name, price: p.price };
  const units = Number(u);
  if (!(units >= p.custom.min && units <= p.custom.max)) return null;
  return { name: `${p.name} (${units} ${p.custom.unitLabel})`, price: p.price + p.custom.perUnit * units };
}

async function load() {
  try { products = await (await fetch("products.json", { cache: "no-store" })).json(); } catch { products = []; }
  for (const key of Object.keys(cart)) if (!item(key)) delete cart[key];
  renderProducts(); renderCart();
  if (location.hash === "#cart") openCart(); else if (location.hash.length > 1) { history.scrollRestoration = "manual"; const go = () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); go(); document.fonts?.ready.then(go); }
  addEventListener("hashchange", () => { if (location.hash === "#cart") openCart(); });
}

// ---------- the live keyboard, its price, and the sections drawn from the same boards ----------
const BB = window.BodgeBoard;
const { sign, has, cols, seen, still } = window.BodgeDots;
const { tilt, nudge, inside } = window.BodgeMotion;
const apart = inside($("inside"));
let size = "60", had = {}, paid = {}, shown = still.matches;
const gut = () => parseFloat(getComputedStyle($("keyboards")).paddingLeft);
const big = sign($("sign"), { rows: 7, top: 1, start: gut, pitch: w => Math.min((w - 2 * gut()) / 22, 34, Math.max(16, innerHeight * .034)), area: $("keyboards") });
const priceSign = sign($("priceSign"), { rows: 5, pitch: () => 10, hover: false, pace: 6 });
function renderHero() {
  const parts = BB.comboParts(size), L = BB.layoutOf(parts), pr = BB.priceOf(parts), c = BB.T.combos.find(x => x.id === size);
  BB.draw($("heroBoard"), L);
  $("heroSizes").innerHTML = BB.T.combos.map(x => `<button type="button" data-size="${x.id}" aria-pressed="${x.id === size}">${BB.SHORT[x.id]}</button>`).join("");
  $("heroPrice").textContent = fmt(pr.total); priceSign.set(pr.total.toFixed(2));
  $("heroWhat").textContent = `${c.keys} keys, with ${pr.sw.name} switches`;
  $("heroGo").href = "/keyboards#" + size;
  $("moneyTitle").textContent = `${size === "100" ? "A full-size keyboard" : size === "tkl" ? "A TKL keyboard" : `A ${BB.SHORT[size]} keyboard`} is ${fmt(pr.total)}. Here’s where it goes.`;
  const q = pr.parts;
  apart.set(L, parts);
  $("inSw").textContent = `${pr.k} ${pr.sw.name} switches, one under every key.`; $("inSwP").textContent = fmt(q.switches);
  $("inPcb").textContent = `${parts.length} small boards that join up, with a diode for every key.`; $("inPcbP").textContent = fmt(q.pcb + q.ship + q.diodes + q.stabs);
  $("inCtl").textContent = fmt(q.controller); $("inAll").textContent = fmt(pr.total);
  const rows = [["Switches", q.switches], ["Circuit boards", q.pcb], ["Getting the boards to us", q.ship], ["Controller", q.controller], ["Diodes and stabilizers", q.diodes + q.stabs], ["Case and keycaps", 0]].sort((a, b) => b[1] - a[1]).map(r => [r[0], r2(r[1])]);
  rows.push([`Our ${Math.round(cfg.build.margin * 100)}%`, r2(pr.total - rows.reduce((a, r) => a + r[1], 0)), 1]);
  // Only the dots that weren't there before pop in.
  let n = 0;
  $("bars").innerHTML = rows.map(([name, v, us]) => { const many = Math.round(v * 4), old = had[name] || 0; had[name] = many; return `<div class="${us ? "us" : ""}"><dt>${name}</dt><dd><b data-v="${v}" data-n="${name}">${v ? fmt(v) : "Free"}</b><span aria-hidden="true">${Array.from({ length: many }, (_, i) => `<i${i >= old ? ` class="in" style="--n:${n++}"` : ""}></i>`).join("")}</span></dd></div>`; }).join("");
  if (shown) rollPrices();
}
// Amounts count up from what they were.
function rollPrices() { for (const b of $("bars").querySelectorAll("b")) { const v = +b.dataset.v; if (v) { b._v = paid[b.dataset.n] || 0; BB.count(b, v); } paid[b.dataset.n] = v; } }
$("bars").classList.add("hold"); seen($("bars"), el => { shown = true; el.classList.remove("hold"); rollPrices(); }, .2);
{ // The front keyboard leans to the pointer, and tips back as it scrolls away.
  const lean = tilt($("heroBoard"), $("keyboards"), 5, () => Math.min(26, Math.max(0, scrollY - 60) * .045));
  if (lean) addEventListener("scroll", () => { if (scrollY < innerHeight * 1.2) lean(); }, { passive: true });
}
$("heroSizes").onclick = e => { const b = e.target.closest("[data-size]"); if (!b) return; size = b.dataset.size; renderHero(); $("heroSizes").querySelector(`[data-size="${size}"]`).focus({ preventScroll: true }); };

// ---------- the sign spells what you type; left alone, it goes back to BODGE. ----------
let typed = "", demo = [], idle = 0, last = 0;
const stopDemo = () => { demo.forEach(clearTimeout); demo = []; allUp(); };
function type(ch) {
  if (demo.length) stopDemo();
  clearTimeout(idle); idle = setTimeout(spell, 7000); last = performance.now();
  if (ch === "del") typed = typed.slice(0, -1);
  else if (ch === "clear") typed = "";
  else { typed += ch; while (cols(typed) > big.fits()) typed = typed.slice(1); }
  big.set(typed); big.wave(Math.max(0, cols(typed || "0") - 2));
}
/** The keyboard types the name by itself. */
function spell() {
  typed = ""; if (still.matches) return big.set("BODGE.");
  big.set("");
  [..."BODGE."].forEach((ch, n) => {
    const key = () => $("heroBoard").querySelector(`[data-i="${BB.layoutOf(BB.comboParts(size)).findIndex(k => k.label === ch)}"]`);
    demo.push(setTimeout(() => { const k = key(); if (k) { k.classList.add("down"); nudge($("heroBoard"), k.dataset.i); } big.set("BODGE.".slice(0, n + 1)); big.wave(n * 4 + 1); }, 420 + n * 190), setTimeout(() => { key()?.classList.remove("down"); if (n === 5) demo = []; }, 540 + n * 190));
  });
}

// Typing on a real keyboard presses the keys on screen. Nothing is recorded, and the browser's own shortcuts still work.
const CODES = { Backquote: "Esc", Escape: "Esc", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", CapsLock: "Caps", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", ContextMenu: "Menu", PageUp: "PgUp", PageDown: "PgDn", Insert: "Ins", Delete: "Del" };
function press(e, down) {
  if (e.target.closest?.("input,textarea,select") || $("cart").classList.contains("open")) return;
  if (down && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const ch = e.key.length === 1 ? e.key.toUpperCase() : e.key === "Backspace" ? "del" : e.key === "Escape" ? "clear" : "", onPage = !e.target.closest?.("button,a,summary");
    if (ch === " " && onPage && performance.now() - last < 2500) { e.preventDefault(); type(" "); }   // mid-sentence, a space is a space and not a page scroll
    else if (ch && ch !== " " && (ch.length > 1 || has(ch))) type(ch);
  }
  const L = BB.layoutOf(BB.comboParts(size)), m = e.code.match(/^(?:Key|Digit)(.)$|^(Shift|Control|Alt|Meta)(Left|Right)$/);
  const label = m?.[1] || (m?.[2] && { Shift: "Shift", Control: "Ctrl", Alt: "Alt", Meta: "Win" }[m[2]]) || CODES[e.code] || e.code;
  let hits = L.map((k, i) => (k.label === label ? i : -1)).filter(i => i >= 0);
  if (!hits.length && e.code === "Backquote") hits = L.map((k, i) => (k.label === "`" ? i : -1)).filter(i => i >= 0);
  if (!hits.length) return;
  const i = m?.[3] === "Right" ? hits.at(-1) : hits[0];
  $("heroBoard").querySelector(`[data-i="${i}"]`)?.classList.toggle("down", down);
  if (down && !e.repeat) nudge($("heroBoard"), i);
}
addEventListener("keydown", e => press(e, true)); addEventListener("keyup", e => press(e, false));
const allUp = () => document.querySelectorAll("#heroBoard .down").forEach(k => k.classList.remove("down"));
addEventListener("blur", allUp); addEventListener("keyup", e => { if (e.key === "Meta") allUp(); });   // macOS drops keyups while Cmd is held
$("heroBoard").addEventListener("pointerdown", e => {
  const b = e.target.closest(".key"); if (!b) return; const l = BB.layoutOf(BB.comboParts(size))[+b.dataset.i].label;
  type(l === "Space" ? " " : l === "Backspace" || l === "Del" ? "del" : l === "Esc" || l === "Enter" ? "clear" : l.length === 1 && has(l) ? l : ""); b.classList.add("down"); nudge($("heroBoard"), b.dataset.i);
});
addEventListener("pointerup", allUp); addEventListener("pointercancel", allUp);

function renderPads() {
  $("padRow").innerHTML = [["K", "3×3"], ["K,E", "3×3 and a knob"], ["A,E", "Arrows and a knob"], ["G", "Numpad"]].map(([ids, name]) => {
    const pr = BB.priceOf(BB.macroParts(ids.split(",")));
    return `<a href="/macropads#${ids.replaceAll(",", "-")}" data-pad="${ids}"><div class="mini"></div><h3>${name}</h3><p>${fmt(pr.total)}</p></a>`;
  }).join("");
  document.querySelectorAll("[data-pad]").forEach(a => { const parts = BB.macroParts(a.dataset.pad.split(",")); const m = a.firstElementChild; m.classList.add("hold"); const real = BB.layoutOf(parts);
    // Blocks start apart and snap together.
    BB.draw(m, still.matches ? real : BB.layoutOf(parts.map((p, i) => ({ ...p, at: [p.at[0] + i * 1.1, 0] }))));
    seen(m, () => { m.classList.remove("hold"); if (parts.length > 1) setTimeout(() => BB.draw(m, real), 750); }, .5); tilt(m, a, 9); });
  // The same parts, four ways: [x, y, w, h] for each key, then the two knobs.
  const SHAPES = [
    [[1.25, 0], [2.25, 0], [3.25, 0], [1.25, 1, 1.5], [2.75, 1, 1.5], [5, .5, 1, 2], [0, 2], [1.25, 2.25, 3], [6.25, 0], [6.25, 1], [0, 3.25], [1, 3.25], [2, 3.25], [3.25, 3.25, 4], [0, .5], [6.25, 2]],
    [[0, 0], [1, 0], [2, 0], [0, 1, 1.5], [1.5, 1, 1.5], [6.25, 2.25, 1, 2], [3.25, 0], [0, 2.25, 3], [4.25, 0], [5.25, 0], [3.25, 1], [4.25, 1], [5.25, 1], [0, 3.25, 4], [6.25, 1], [4.5, 2.75]],
    [[0, 1], [1, .25], [2, 0], [4.25, 0, 1.5], [5.75, .25, 1.5], [0, 2, 1, 2], [3, .25], [1.25, 3.25, 3], [1, 1.25], [2, 1], [3, 1.25], [4.25, 1], [5.25, 1.25], [3.25, 2.25, 4], [1.5, 2.25], [5.25, 3.25]],
    [[0, 0], [1, 0], [2, 0], [0, 1, 1.5], [1.5, 1, 1.5], [3.25, 0, 1, 2], [0, 2], [0, 3.25, 3], [1, 2], [2, 2], [4.5, 0], [5.5, 0], [6.25, 1], [3.25, 3.25, 4], [4.75, 1.5], [6.25, 2.1]],
  ];
  let shape = 0;
  const pose = () => BB.draw($("customBoard"), SHAPES[shape].map(([x, y, w = 1, h = 1], i, all) => ({ t: i > 13 ? "e" : "k", x, y, w, h, label: "", tone: i === 8 ? "red" : [1, 2, 4, 7, 13].includes(i) ? "light" : "dark" })));
  pose(); $("shuffle").onclick = () => { shape = (shape + 1) % SHAPES.length; pose(); };
  tilt($("customBoard"), $("custom"), 7);
  if (!still.matches) seen($("customBoard"), () => setTimeout(() => $("shuffle").click(), 700), .6);
  facts();
}
/** The lines that quote a price. Drawn again if the switches we have change (bodge:have). */
function facts() {
  document.querySelectorAll("[data-pad]").forEach(a => { a.querySelector("p").textContent = fmt(BB.priceOf(BB.macroParts(a.dataset.pad.split(","))).total); });
  $("hotEach").textContent = fmt(window.bodgeSocket());
  $("customFrom").textContent = `From ${fmt(minBuild(1))} for a single key.`;
  const S = cfg.build.switches, n = g => S.filter(s => window.bodgeGroup(s) === g).length, lo = window.bodgeEach(window.bodgeCheapest());
  $("swFacts").textContent = `${S.length} kinds, from ${fmt(lo)} each: ${n("silent")} silent, ${n("clicky")} clicky and ${n("medium")} in between. You can even mix them, one key at a time.${S.some(s => window.bodgeByPack(s)) ? " Ones we don’t have here are bought for your order, in whole packs." : ""}`;
}

{ const from = ids => fmt(window.bodgeShip("95020", [{ layout: BB.layoutOf(ids), qty: 1 }]).options[0].price); $("shipSmall").textContent = from(BB.macroParts(["K"])); $("shipBig").textContent = from(BB.comboParts("60")); }

function renderProducts() {
  const el = $("products"), list = products.filter(p => !p.builder);
  $("more").hidden = !list.length;
  el.innerHTML = list.map(p => `
    <div class="card">
      <div class="body">
        ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : ""}
        <h3>${esc(p.name)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
        ${p.custom ? `<label class="units">How many ${esc(p.custom.unitLabel)}?
          <input type="number" data-units="${esc(p.id)}" min="${p.custom.min}" max="${p.custom.max}" value="${p.custom.default}"></label>
          <small>${fmt(p.price)} base + ${fmt(p.custom.perUnit)} per ${esc(p.custom.unitLabel.replace(/s$/, ""))}</small>` : ""}
        ${p.options ? p.options.map((o, i) => `<label class="units">${esc(o.name)}
          <select data-opt="${esc(p.id)}" data-i="${i}">${o.choices.map((c, j) => `<option value="${j}"${c.default ? " selected" : ""}>${esc(c.label)}${c.add ? ` (+${fmt(c.add)})` : ""}</option>`).join("")}</select></label>`).join("") : ""}
        <span class="price" id="price-${esc(p.id)}">${fmt(p.custom ? p.price + p.custom.perUnit * p.custom.default : p.price)}</span>
        ${`<button class="btn" data-add="${esc(p.id)}" ${p.inStock === false ? "disabled" : ""}>${p.inStock === false ? (p.soon ? "Coming soon" : "Sold out") : "Add to cart"}</button>`}
      </div>
    </div>`).join("");
}

function renderCart() {
  const ids = Object.keys(cart); let count = 0;
  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const q = cart[id], p = item(id, q); if (!p) return ""; // prices still loading
    count += q;
    return `<div class="line"><span>${esc(p.name)}<br><small>${fmt(p.sum)}</small>${p.packs?.length ? `<br><span class="note">Includes ${p.packs.map(x => `${x.packs} whole pack${x.packs === 1 ? "" : "s"} of ${esc(x.s.name)}`).join(" and ")}, bought for this order</span>` : q > 1 ? `<br><span class="note">${p.again < p.price ? `${fmt(p.price)} for ${p.sets > 1 ? "the first of every five" : "the first"}, ${fmt(p.again)} for each extra` : `${fmt(p.price)} each`}</span>` : ""}</span>
      <span class="qty"><button data-dec="${esc(id)}" aria-label="One less">−</button>${q}<button data-inc="${esc(id)}" aria-label="One more"${q >= 99 ? " disabled" : ""}>+</button></span></div>`;
  }).join("") : `<p class="empty">Nothing in here yet. <a href="/keyboards">Design a keyboard</a> or <a href="/macropads">a macropad</a>.</p>`;
  $("delivery").hidden = $("cartTotals").hidden = !ids.length;
  renderWays(); showCode();
  if ($("cartCount").textContent !== "" && !still.matches) $("cartCount").animate([{ transform: "scale(1.5)" }, { transform: "none" }], 260);
  $("cartCount").textContent = count;
}

// ---------- getting it there: free near Cupertino, USPS for everyone else ----------
let ship = { zip: "", way: "" }; try { ship = { ...ship, ...JSON.parse(localStorage.getItem("bodgeShip") || "{}") }; } catch {}
$("zip").value = ship.zip;
const cartLines = () => { const all = builds(); return Object.entries(cart).map(([k, qty]) => ({ layout: all[k.slice(6)]?.layout, qty })).filter(l => l.layout); };
const cartSum = () => r2(Object.entries(cart).reduce((s, [id, q]) => s + (item(id, q)?.sum || 0), 0));
/** The options for this cart and ZIP, and the one picked. */
const quote = () => { const q = window.bodgeShip(ship.zip, cartLines()); if (!q) return null; const way = q.options.find(o => o.id === ship.way) || q.options[0]; return { ...q, way, tax: window.bodgeTax(q.zip, way.id, q.parcel.boxes) }; };
function renderWays() {
  const q = quote(), box = $("ways"), full = ship.zip.length === 5, was = document.activeElement?.closest?.("#ways") && document.activeElement.value;
  $("zipMsg").textContent = full && !window.bodgeZip(ship.zip) ? "We can’t find that ZIP code. Check the numbers." : "";
  box.innerHTML = !q ? "" : `${q.local ? "" : `<p class="note">${ship.zip} is more than 10 miles from Cupertino, so we’ll ship it.</p>`}${q.options.map(o => `<label class="way"><input type="radio" name="way" value="${o.id}"${o === q.way ? " checked" : ""}><span><strong>${o.name}</strong><small>${o.note}</small></span><b>${o.price ? fmt(o.price) : "Free"}</b></label>`).join("")}${q.parcel.boxes > 1 ? `<p class="note">This is heavy enough to go in ${q.parcel.boxes} boxes. The prices cover all of them.</p>` : ""}`;
  if (was) box.querySelector(`[value="${was}"]`)?.focus({ preventScroll: true });
  const away = !!q && q.way.id !== "local"; $("addrBox").hidden = !away; $("addrBox").disabled = !away; $("oArea").textContent = away ? `${q.state} ${q.zip}` : "";
  renderTotals(q);
}
const percentOff = () => promo ? promo.percent : account.state.user?.reward && canOrder() ? 10 : 0;
function renderTotals(q = quote()) {
  const goods = cartSum(), off = percentOff(), less = r2(goods - window.bodgeBill(goods, off)), row = (a, b, c = "") => `<div${c && ` class="${c}"`}><dt>${a}</dt><dd>${b}</dd></div>`;
  $("cartTotals").innerHTML = row(Object.values(cart).reduce((a, b) => a + b, 0) === 1 ? "Your build" : "Your builds", fmt(goods)) + (off ? row(promo ? `Code ${esc(promo.promo)}, ${off}% off` : `Friend joined, ${off}% off`, "−" + fmt(less)) : "") + row(q?.way.id === "local" ? "Local meet-up" : "Shipping", q ? q.way.price ? fmt(q.way.price) : "Free" : "Add your ZIP code") + (q?.tax ? row(q.tax.name, fmt(window.bodgeTaxDue(goods, off, q.tax.key))) : "") + row("Total", fmt(window.bodgeBill(goods, off, q?.way.price, q?.tax?.key)) + (q ? "" : `<small>plus shipping${window.BODGE.tax.since ? " and any tax" : ""}</small>`), "sum");
}
const keepShip = () => { try { localStorage.setItem("bodgeShip", JSON.stringify(ship)); } catch {} };
$("zip").addEventListener("input", () => { const v = $("zip").value.replace(/\D/g, "").slice(0, 5); if ($("zip").value !== v) $("zip").value = v; ship = { zip: v, way: ship.way }; if (v.length === 5 || !v) keepShip(); renderWays(); });
$("ways").addEventListener("change", e => { ship.way = e.target.value; keepShip(); renderWays(); });

document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.add) {
    let key = t.dataset.add;
    const p = products.find(x => x.id === key);
    if (p.options) key += ":" + optPicks(p).join(".");
    if (p.custom) {
      const n = Math.round(Number(document.querySelector(`[data-units="${CSS.escape(key)}"]`).value));
      if (!(n >= p.custom.min && n <= p.custom.max)) { alert(`Pick ${p.custom.min}–${p.custom.max} ${p.custom.unitLabel}.`); return; }
      key += ":" + n;
    }
    cart[key] = Math.min(99, (cart[key] || 0) + 1); save(); renderCart(); openCart();
  }
  if (t.dataset.inc) { cart[t.dataset.inc] = Math.min(99, cart[t.dataset.inc] + 1); save(); renderCart(); }
  if (t.dataset.dec) { if (--cart[t.dataset.dec] <= 0) delete cart[t.dataset.dec]; save(); renderCart(); }
});
document.addEventListener("input", e => {
  const id = e.target.dataset.units; if (!id) return;
  const p = products.find(x => x.id === id); const n = Number(e.target.value);
  $("price-" + id).textContent = n >= p.custom.min && n <= p.custom.max ? fmt(p.price + p.custom.perUnit * Math.round(n)) : "—";
});
const optPicks = p => p.options.map((o, i) => Number(document.querySelector(`[data-opt="${CSS.escape(p.id)}"][data-i="${i}"]`).value));
document.addEventListener("change", e => {
  const id = e.target.dataset.opt; if (!id) return;
  const p = products.find(x => x.id === id);
  $("price-" + id).textContent = fmt(item(id + ":" + optPicks(p).join(".")).price);
});
let cameFrom = null;
const openCart = () => { cameFrom = document.activeElement; $("cart").inert = false; $("cart").classList.add("open"); $("backdrop").classList.add("show"); $("closeCart").focus(); };
const closeCart = () => { $("cart").inert = true; $("cart").classList.remove("open"); $("backdrop").classList.remove("show"); if (location.hash === "#cart") history.replaceState(null, "", location.pathname + location.search); cameFrom?.focus?.({ preventScroll: true }); };
addEventListener("keydown", e => { if (e.key === "Escape" && $("cart").classList.contains("open")) closeCart(); });
$("cartBtn").onclick = openCart; $("closeCart").onclick = closeCart; $("backdrop").onclick = closeCart;

// Who can order: someone signed in who has shared their link. The server works out the 10% reward again when the order arrives.
account.mount($("account"));
account.onChange(s => {
  $("orderForm").hidden = !canOrder();
  if (canOrder()) { $("oName").value ||= s.last?.name || s.user.name; const m = s.last?.address?.match(/^(.+)\n(.+), [A-Z]{2} \d{5}$/s); if (m) { $("oStreet").value ||= m[1].replace(/\n/g, ", "); $("oCity").value ||= m[2]; } }   // filled in from last time
  if (s.status !== "in") { $("orderForm").reset(); promo = null; }
  renderTotals();
});

// Discount codes: the server decides; this only shows what it said.
const CODE_SAYS = { "no-code": "That code doesn’t work. Check the spelling.", "code-over": "That code has ended.", "code-used": "You’ve already used that code.", "code-gone": "That code has been used up.", "code-smaller": "You already have 10% off this order, and that’s as good or better.", "slow-down": "Too many tries. Wait 15 minutes and try again." };
const sayCode = (t, bad) => { $("codeMsg").textContent = t; $("codeMsg").classList.toggle("bad", !!bad); };
const showCode = () => { if (promo) sayCode(`${promo.promo}: ${promo.percent}% off your build${Object.keys(cart).length > 1 ? "s" : ""}. It’s in the total above.`); renderTotals(); };
async function applyCode() {
  const v = $("oCode").value.trim(); promo = null; renderTotals(); if (!v) { sayCode(""); return true; }
  $("oApply").disabled = true; try { promo = await account.code(v); $("oCode").value = promo.promo; showCode(); return true; } catch (err) { sayCode(CODE_SAYS[err.message] || "We couldn’t check that code. Try again.", true); return false; } finally { $("oApply").disabled = false; }
}
$("oApply").onclick = applyCode; $("oCode").addEventListener("input", () => { promo = null; sayCode(""); renderTotals(); });
$("oCode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); applyCode(); } });

$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("orderMsg");
  if (!Object.keys(cart).length) { msg.textContent = "Add something first."; return; }
  if (!canOrder()) { msg.textContent = "Sign in and share your link first."; return; }
  const q = quote(); if (!q) { msg.textContent = "Add your ZIP code first, so we know how to get it to you."; $("zip").focus(); $("zip").scrollIntoView({ block: "center" }); return; }
  const f = new FormData(e.target), clean = v => String(v || "").trim().replace(/\s+/g, " "), away = q.way.id !== "local";
  if (away && (!clean(f.get("street")) || !clean(f.get("city")))) { msg.textContent = "Fill in your address first."; return; }
  const address = away ? `${clean(f.get("street"))}\n${clean(f.get("city"))}, ${q.state} ${q.zip}` : `Local meet-up, ZIP ${q.zip}`;
  const items = Object.entries(cart).map(([id, q]) => { const p = item(id, q); return `${q} x ${p.name}: ${fmt(p.sum)}`; });
  const total = r2(cartSum() + q.way.price);
  const layouts = Object.keys(cart).filter(k => k.startsWith("build:")).map(k => {
    const b = builds()[k.slice(6)];
    return `${buildInfo(b).name}:\n` + b.layout.map(i => `${i.t === "e" ? "knob" : "key " + i.w + "x" + i.h + "u, " + window.bodgeSwitch(i.sw || b.switch).name}${i.txt != null ? `, says "${i.txt}"${i.was ? ` instead of ${i.was}` : ""}` : ""} @ (${i.x}, ${i.y})`).join("\n");
  });
  if (layouts.length) f.append("layouts", layouts.join("\n\n"));
  const btn = e.target.querySelector("[type=submit]"); btn.disabled = true; msg.textContent = "Sending…";
  if (!promo && !await applyCode()) { btn.disabled = false; msg.textContent = "Fix or clear the discount code, then send again."; return; }
  try {
    const lines = Object.entries(cart).map(([key, qty]) => { const p = item(key, qty), b = key.startsWith("build:") && builds()[key.slice(6)]; return { key, qty, name: p.name, price: p.price, ...(qty > 1 ? { sum: p.sum } : {}), ...(b ? { build: { ...b, ...(cfg.have?.length ? { have: cfg.have } : {}) } } : {}) }; });
    lines.push({ key: q.way.key, qty: 1, name: q.way.name, price: q.way.price }, ...(q.tax ? [q.tax] : []));
    const fields = { name: f.get("name"), address, notes: f.get("notes"), order: items.join("\n"), shipping: `${q.way.name}: ${q.way.price ? fmt(q.way.price) : "free"}`, total: fmt(total) + (q.tax ? " before tax" : ""), _subject: `Bodge order: ${fmt(total)}`, ...(f.get("layouts") ? { layouts: f.get("layouts") } : {}) };
    const sent = await account.order(fields, { name: fields.name, address: fields.address, notes: fields.notes, total, items: lines, ...(promo ? { promo: promo.promo } : {}) });
    cart = {}; save(); renderCart(); $("oNotes").value = $("oCode").value = ""; promo = null; sayCode("");
    msg.textContent = `Order received${sent?.bill != null ? `: ${fmt(sent.bill)}${sent.discount ? ` with ${sent.discount}% off` : ""}` : ""}. We’ll email you to confirm it and arrange ${away ? "payment" : "payment and where to meet"}. You can see it in your account.`; msg.scrollIntoView({ block: "nearest" });
  } catch (err) { console.error(err); if (CODE_SAYS[err.message] && err.message !== "slow-down") { promo = null; sayCode(CODE_SAYS[err.message], true); } msg.textContent = CODE_SAYS[err.message] && err.message !== "slow-down" ? "Your order wasn’t sent: check the discount code." : err.message === "signed-out" ? "You’ve been signed out. Sign in and send it again." : err.message === "slow-down" ? "That’s a lot of orders at once. Try again in an hour." : err.message === "too-many-keys" ? "That board has more than 150 parts, which is more than we can build. Make it smaller and send it again." : err.message === "price-changed" ? "Our prices were updated since you opened this page. Reload it to see the new total, then send." : err.message === "bad-address" ? "Check your ZIP code and address, then send again." : err.message === "bad-order" ? "Something in your cart isn’t right. Remove the board, build it again, then send." : "We couldn't send your order. Please try again in a moment."; }
  btn.disabled = false;
});

renderHero(); renderPads(); load(); spell();
addEventListener("bodge:have", () => { renderHero(); facts(); renderCart(); });
seen(document.querySelector(".how ol"), el => el.classList.add("go"), .4);
// Knobs turn as you scroll.
const knobs = [...document.querySelectorAll("#macropads .knob, #customBoard .knob")];
if (!still.matches) addEventListener("scroll", () => { for (const k of knobs) k.style.rotate = scrollY * .35 + "deg"; }, { passive: true });
