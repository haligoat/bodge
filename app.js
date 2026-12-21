const cfg = window.BODGE || {};
const fmt = n => new Intl.NumberFormat(undefined, { style: "currency", currency: cfg.currency || "USD" }).format(n);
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
  return { name: `${b.tiles ? (b.name || "Tile board") : "Custom board"} (${pr.k} keys${pr.e ? `, ${pr.e} knob${pr.e > 1 ? "s" : ""}` : ""}${pr.keycaps === "none" ? ", no keycaps" : ", " + cfg.build.keycapLabels[pr.keycaps]}) · ${pr.mixed ? "mixed switches, mostly " : ""}${pr.sw.name}`, price: pr.total };
}
// Cheapest custom board with this many keys: free printed caps, cheapest switch.
const minBuild = (n = 1) => window.bodgePrice(Array.from({ length: n }, (_, i) => ({ t: "k", x: i % (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n), y: Math.floor(i / (n > 20 ? 12 : n > 3 ? Math.ceil(Math.sqrt(n)) : n)), w: 1, h: 1 })), "printed", window.bodgeCheapest().id).total;
// Cheapest tile build: a keyboard size (combo id) or, for macropads, the cheapest single block.
function tileMin(p) {
  const T = window.BODGE_TILES, sw = window.bodgeCheapest().id;
  const price = parts => window.bodgePrice(parts.flatMap(q => T.tiles.find(t => t.id === q.tile).keys.map(k => ({ t: "k", x: q.at[0] + k.x, y: q.at[1] + k.y, w: k.w, h: k.h }))), "printed", sw, parts.map(q => q.tile)).total;
  if (p.builder === "keyboard") return price(T.combos.find(c => c.id === p.tiles).parts);
  return Math.min(...T.macro.tiles.map(id => price([{ tile: id, at: [0, 0] }])));
}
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
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll(".card, .steps li, .about-inner").forEach((el, i) => { el.classList.add("reveal"); el.style.transitionDelay = (i % 3) * 80 + "ms"; io.observe(el); });
  if (location.hash === "#cart") openCart();
  addEventListener("hashchange", () => { if (location.hash === "#cart") openCart(); });
}

function renderProducts() {
  document.documentElement.classList.add("js");
  const el = $("products");
  if (!products.length) { el.innerHTML = `<div class="empty">New products are on the way.</div>`; return; }
  el.innerHTML = products.map(p => `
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
        <span class="price" id="price-${esc(p.id)}">${p.builder ? "from " : ""}${fmt(p.builder ? (p.tiles ? tileMin(p) : minBuild(p.minKeys)) : p.custom ? p.price + p.custom.perUnit * p.custom.default : p.price)}</span>
        ${p.builder ? `<a class="btn" href="#builder-${esc(p.builder)}" style="text-align:center">Design yours</a>` : `<button class="btn" data-add="${esc(p.id)}" ${p.inStock === false ? "disabled" : ""}>${p.inStock === false ? (p.soon ? "Coming soon" : "Sold out") : "Add to cart"}</button>`}
      </div>
    </div>`).join("");
}

function renderCart() {
  const ids = Object.keys(cart);
  let total = 0, count = 0;
  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const p = item(id); const q = cart[id]; if (!p) return ""; // prices still loading
    total += p.price * q; count += q;
    return `<div class="line"><span>${esc(p.name)}<br><small>${fmt(p.price)}</small></span>
      <span class="qty"><button data-dec="${esc(id)}">−</button>${q}<button data-inc="${esc(id)}">+</button></span></div>`;
  }).join("") : "<p class=\"muted\">Your cart is empty.</p>";
  $("cartTotal").textContent = fmt(total);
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
const openCart = () => { $("cart").classList.add("open"); $("backdrop").classList.add("show"); };
const closeCart = () => { $("cart").classList.remove("open"); $("backdrop").classList.remove("show"); };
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
      <form id="signupForm" class="signup"><input name="name" placeholder="Name" required maxlength="80"><input name="email" type="email" placeholder="Email" required maxlength="120">
      <details><summary>Already have an account?</summary><input name="code" placeholder="Your 8-letter code (end of your link)" maxlength="8" autocapitalize="characters"></details>
      <button class="btn" type="submit">Create account</button></form>`,
    in: `<p>Hi ${esc(s.user?.name)}. <button class="linkish" data-acc="out">Sign out</button></p>` + (s.shared
      ? `<p>When a friend makes an account with your link, you get 10% off one order. We take it off when we email your total.</p><button class="btn alt" data-acc="share">Share your link</button>`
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

$("yr").textContent = new Date().getFullYear();
load();
