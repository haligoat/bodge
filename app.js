const cfg = window.BODGE || {};
const fmt = n => new Intl.NumberFormat("en-US", { style: "currency", currency: cfg.currency || "USD" }).format(n);
const $ = id => document.getElementById(id);
let products = [];
let cart = {};
try { cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
const save = () => { try { localStorage.setItem("bodgeCart", JSON.stringify(cart)); } catch {} };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Cart keys are "id" or "id:units" for custom products.
const builds = () => { try { return JSON.parse(localStorage.getItem("bodgeBuilds") || "{}"); } catch { return {}; } };
function buildInfo(b) {
  const pr = window.bodgePrice(b.layout, b.keycaps, b.switch, b.tiles);
  const knobs = pr.e ? `, ${pr.e} knob${pr.e > 1 ? "s" : ""}` : "";
  return { name: `${b.tiles ? b.name || "Tile board" : "Custom board"}: ${pr.k} keys${knobs}, ${pr.mixed ? "mixed switches, mostly " + pr.sw.name : pr.sw.name + " switches"}, ${pr.keycaps === "none" ? "no keycaps" : "3D printed keycaps"}`, price: pr.total };
}
// Cheapest custom board with this many keys: free printed caps, cheapest switch.
const minBuild = (n = 1) => window.bodgePrice(Array.from({ length: n }, (_, i) => ({ t: "k", x: i % (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n), y: Math.floor(i / (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n)), w: 1, h: 1 })), "printed", window.bodgeCheapest().id).total;
function item(key) {
  if (key.startsWith("build:")) { const b = builds()[key.slice(6)]; return b && b.layout ? buildInfo(b) : null; }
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
  $("heroGo").href = "#builder-keyboard-" + size;
  $("moneyTitle").textContent = `${size === "100" ? "A full-size keyboard" : size === "tkl" ? "A TKL keyboard" : `A ${BB.SHORT[size]} keyboard`} is ${fmt(pr.total)}. Here’s where it goes.`;
  const q = pr.parts;
  apart.set(L, parts);
  $("inSw").textContent = `${pr.k} ${pr.sw.name} switches, one under every key.`; $("inSwP").textContent = fmt(q.switches);
  $("inPcb").textContent = `${parts.length} small boards that join up, with a diode for every key.`; $("inPcbP").textContent = fmt(q.pcb + q.ship + q.diodes);
  $("inCtl").textContent = fmt(q.controller); $("inAll").textContent = fmt(pr.total);
  const rows = [["Switches", q.switches], ["Circuit boards", q.pcb], ["Getting the boards to us", q.ship], ["Controller", q.controller], ["Diodes", q.diodes], ["Case and keycaps", 0]].sort((a, b) => b[1] - a[1]).map(r => [r[0], r2(r[1])]);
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
    return `<a href="#builder-macropad-${ids.replace(",", "-")}" data-pad="${ids}"><div class="mini"></div><h3>${name}</h3><p>${fmt(pr.total)}</p></a>`;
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
  $("customFrom").textContent = `From ${fmt(minBuild(1))} for a single key.`;
  const S = cfg.build.switches, n = g => S.filter(s => window.bodgeGroup(s) === g).length, lo = window.bodgePerSwitch(window.bodgeCheapest()) * (1 + cfg.build.margin);
  $("swFacts").textContent = `${S.length} kinds, from ${fmt(lo)} each: ${n("silent")} silent, ${n("clicky")} clicky and ${n("medium")} in between. You can even mix them, one key at a time.`;
}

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
  const ids = Object.keys(cart);
  let total = 0, count = 0;
  $("cartTotalRow").hidden = !ids.length;
  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const p = item(id); const q = cart[id]; if (!p) return ""; // prices still loading
    total += p.price * q; count += q;
    return `<div class="line"><span>${esc(p.name)}<br><small>${fmt(p.price)}</small></span>
      <span class="qty"><button data-dec="${esc(id)}" aria-label="One less">−</button>${q}<button data-inc="${esc(id)}" aria-label="One more">+</button></span></div>`;
  }).join("") : `<p class="empty">Nothing in here yet. <a href="#builder-keyboard">Design a keyboard</a> or <a href="#builder-macropad">a macropad</a>.</p>`;
  $("cartTotal").textContent = fmt(total);
  if ($("cartCount").textContent !== "" && !still.matches) $("cartCount").animate([{ transform: "scale(1.5)" }, { transform: "none" }], 260);
  $("cartCount").textContent = count;
}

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
    cart[key] = (cart[key] || 0) + 1; save(); renderCart(); openCart();
  }
  if (t.dataset.inc) { cart[t.dataset.inc]++; save(); renderCart(); }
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

// Who can order: someone with an account who has shared their link. Reward (10% off one order, once, after a friend joins)
// are worked out on the shop's Mac and taken off in the email with the total.
const account = window.BodgeAccount, r2 = n => Math.round(n * 100) / 100;
const canOrder = () => account.state.status === "in" && account.state.shared;
function renderAccount(s) {
  const el = $("account");
  $("orderForm").hidden = !canOrder();
  $("accountBtn").textContent = s.status === "in" ? "Account" : "Create account"; $("accountBtn").hidden = s.status === "off";
  el.innerHTML = {
    off: `<p>Ordering isn't switched on yet. Check back soon.</p>`,
    out: `<h3>Create an account to order</h3><p>Share your link with a friend. When they make an account with it, you get 10% off one order.</p>
      <form id="signupForm" class="signup"><label>Name<input id="sName" name="name" autocomplete="name" required maxlength="80"></label><label>Email<input id="sEmail" name="email" type="email" autocomplete="email" required maxlength="120"></label>
      <details><summary>Already have an account?</summary><label for="sCode">Your 8-letter code, from the end of your link</label><input id="sCode" name="code" maxlength="8" autocapitalize="characters"></details>
      <button class="btn" type="submit">Create account</button></form>`,
    in: `<p>Hi ${esc(s.user?.name)}. <button class="textbtn" data-acc="out">Sign out</button></p>` + (s.shared
      ? `<p>When a friend makes an account with your link, you get 10% off one order. We take it off when we email your total.</p><button class="btn line-btn" data-acc="share">Share your link</button>`
      : `<h3>One step left</h3><p>Share your link with a friend to unlock ordering. When they make an account with it, you get 10% off one order.</p><button class="btn" data-acc="share">Share your link</button>`),
  }[s.status] + `<p id="accMsg" class="msg" role="status"></p>`;
  renderCart();
}
document.addEventListener("submit", async e => {
  if (e.target.id !== "signupForm") return;
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector("button"); btn.disabled = true;
  try { await account.signUp(f.get("name"), f.get("email"), f.get("code")); }
  catch (err) { btn.disabled = false; $("accMsg").textContent = err.message === "bad-code" ? "That code doesn't look right. It's the 8 letters at the end of your link." : err.message === "bad-input" ? "Check your name and email." : "Couldn't make the account. Try again in a bit."; }
});
document.addEventListener("click", async e => {
  const what = e.target.closest("[data-acc]")?.dataset.acc; if (!what) return;
  const say = t => { $("accMsg").textContent = t; };
  try {
    if (what === "out") account.signOut();
    if (what === "share") { const how = await account.share(); if (how) say(how === "copied" ? "Link copied. Send it to a friend." : "Shared."); }
  } catch (err) { console.error(err); say("That didn't work. Try again."); }
});
$("accountBtn").onclick = openCart;
account.onChange(renderAccount);

$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("orderMsg");
  if (!Object.keys(cart).length) { msg.textContent = "Add something first."; return; }
  if (!canOrder()) { msg.textContent = "Create an account and share your link first."; return; }
  const f = new FormData(e.target);
  const items = Object.entries(cart).map(([id, q]) => { const p = item(id); return `${q} x ${p.name} @ ${fmt(p.price)}`; });
  const total = r2(Object.entries(cart).reduce((s, [id, q]) => s + item(id).price * q, 0));
  const layouts = Object.keys(cart).filter(k => k.startsWith("build:")).map(k => {
    const b = builds()[k.slice(6)];
    return `${buildInfo(b).name}:\n` + b.layout.map(i => `${i.t === "e" ? "knob" : "key " + i.w + "x" + i.h + "u, " + window.bodgeSwitch(i.sw || b.switch).name} @ (${i.x}, ${i.y})`).join("\n");
  });
  if (layouts.length) f.append("layouts", layouts.join("\n\n"));
  const btn = e.target.querySelector("button"); btn.disabled = true; msg.textContent = "Sending…";
  try {
    const lines = Object.entries(cart).map(([key, qty]) => { const p = item(key), b = key.startsWith("build:") && builds()[key.slice(6)]; return { key, qty, name: p.name, price: p.price, ...(b ? { build: b } : {}) }; });
    const fields = { name: f.get("name"), address: f.get("address"), notes: f.get("notes"), order: items.join("\n"), total: fmt(total), _subject: `Bodge order: ${fmt(total)}`, ...(f.get("layouts") ? { layouts: f.get("layouts") } : {}) };
    await account.order(fields, { name: fields.name, address: fields.address, notes: fields.notes, total, items: lines });
    cart = {}; save(); renderCart(); e.target.reset();
    msg.textContent = "Order received. We'll email you the final total and payment details.";
  } catch (err) { console.error(err); msg.textContent = "We couldn't send your order. Please try again in a moment."; }
  btn.disabled = false;
});

renderHero(); renderPads(); load(); spell();
seen(document.querySelector(".how ol"), el => el.classList.add("go"), .4);
// Knobs turn as you scroll.
const knobs = [...document.querySelectorAll("#macropads .knob, #customBoard .knob")];
if (!still.matches) addEventListener("scroll", () => { for (const k of knobs) k.style.rotate = scrollY * .35 + "deg"; }, { passive: true });
