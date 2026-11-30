const cfg = window.BODGE || {};
const fmt = n => new Intl.NumberFormat(undefined, { style: "currency", currency: cfg.currency || "USD" }).format(n);
const $ = id => document.getElementById(id);
let products = [];
let cart = {};
try { cart = JSON.parse(localStorage.getItem("bodgeCart") || "{}"); } catch {}
const save = () => { try { localStorage.setItem("bodgeCart", JSON.stringify(cart)); } catch {} };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function load() {
  try { products = await (await fetch("products.json", { cache: "no-store" })).json(); } catch { products = []; }
  for (const id of Object.keys(cart)) if (!products.find(p => p.id === id)) delete cart[id];
  renderProducts(); renderCart();
}

function renderProducts() {
  const el = $("products");
  if (!products.length) { el.innerHTML = `<div class="empty">Nothing here yet. Stuff is being bodged. Check back soon.</div>`; return; }
  el.innerHTML = products.map(p => `
    <div class="card">
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">` : ""}
      <div class="body">
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.description)}</p>
        <span class="price">${fmt(p.price)}</span>
        <button class="btn" data-add="${esc(p.id)}" ${p.inStock === false ? "disabled" : ""}>${p.inStock === false ? "Sold out" : "Add to cart"}</button>
      </div>
    </div>`).join("");
}

function renderCart() {
  const ids = Object.keys(cart);
  let total = 0, count = 0;
  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const p = products.find(x => x.id === id); const q = cart[id];
    total += p.price * q; count += q;
    return `<div class="line"><span>${esc(p.name)}<br><small>${fmt(p.price)}</small></span>
      <span class="qty"><button data-dec="${esc(id)}">−</button>${q}<button data-inc="${esc(id)}">+</button></span></div>`;
  }).join("") : "<p>Cart's empty.</p>";
  $("cartTotal").textContent = fmt(total);
  $("cartCount").textContent = count;
}

document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.add) { cart[t.dataset.add] = (cart[t.dataset.add] || 0) + 1; save(); renderCart(); openCart(); }
  if (t.dataset.inc) { cart[t.dataset.inc]++; save(); renderCart(); }
  if (t.dataset.dec) { if (--cart[t.dataset.dec] <= 0) delete cart[t.dataset.dec]; save(); renderCart(); }
});
const openCart = () => { $("cart").classList.add("open"); $("backdrop").classList.add("show"); };
const closeCart = () => { $("cart").classList.remove("open"); $("backdrop").classList.remove("show"); };
$("cartBtn").onclick = openCart; $("closeCart").onclick = closeCart; $("backdrop").onclick = closeCart;

$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("orderMsg");
  if (!Object.keys(cart).length) { msg.textContent = "Add something first."; return; }
  if (!cfg.orderEndpoint) { msg.textContent = "Ordering isn't switched on yet. Check back soon."; return; }
  const f = new FormData(e.target);
  const items = Object.entries(cart).map(([id, q]) => { const p = products.find(x => x.id === id); return `${q} x ${p.name} @ ${fmt(p.price)}`; });
  const total = Object.entries(cart).reduce((s, [id, q]) => s + products.find(x => x.id === id).price * q, 0);
  f.append("order", items.join("\n")); f.append("total", fmt(total)); f.append("_subject", `Bodge order: ${fmt(total)}`);
  const btn = e.target.querySelector("button"); btn.disabled = true; msg.textContent = "Sending…";
  try {
    const r = await fetch(cfg.orderEndpoint, { method: "POST", body: f, headers: { Accept: "application/json" } });
    if (!r.ok) throw 0;
    cart = {}; save(); renderCart(); e.target.reset();
    msg.textContent = "Order sent! We'll email you with the total and payment details.";
  } catch { msg.textContent = "Couldn't send the order. Try again in a bit."; }
  btn.disabled = false;
});

$("yr").textContent = new Date().getFullYear();
load();
