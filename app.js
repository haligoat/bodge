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
  const pr = window.bodgePrice(b.layout, b.keycaps, b.switch);
  return { name: `Custom board (${pr.k} keys${pr.e ? `, ${pr.e} knob${pr.e > 1 ? "s" : ""}` : ""}${pr.keycaps === "none" ? ", no keycaps" : ", " + cfg.build.keycapLabels[pr.keycaps]}) · ${pr.mixed ? "mixed switches, mostly " : ""}${pr.sw.name}`, price: pr.total };
}
// Cheapest possible custom board: one key, standard caps, cheapest switch.
const minBuild = () => window.bodgePrice([{ t: "k", x: 0, y: 0, w: 1, h: 1 }], "standard", cfg.build.switches[0].id).total;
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
  document.querySelectorAll(".card, .steps li").forEach((el, i) => { el.classList.add("reveal"); el.style.transitionDelay = (i % 3) * 80 + "ms"; io.observe(el); });
  if (location.hash === "#cart") openCart();
  addEventListener("hashchange", () => { if (location.hash === "#cart") openCart(); });
}

function renderProducts() {
  document.documentElement.classList.add("js");
  const el = $("products");
  if (!products.length) { el.innerHTML = `<div class="empty">Nothing here yet. Stuff is being bodged. Check back soon.</div>`; return; }
  el.innerHTML = products.map(p => `
    <div class="card">
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">` : ""}
      <div class="body">
        <h3>${esc(p.name)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
        ${p.custom ? `<label class="units">How many ${esc(p.custom.unitLabel)}?
          <input type="number" data-units="${esc(p.id)}" min="${p.custom.min}" max="${p.custom.max}" value="${p.custom.default}"></label>
          <small>${fmt(p.price)} base + ${fmt(p.custom.perUnit)} per ${esc(p.custom.unitLabel.replace(/s$/, ""))}</small>` : ""}
        ${p.options ? p.options.map((o, i) => `<label class="units">${esc(o.name)}
          <select data-opt="${esc(p.id)}" data-i="${i}">${o.choices.map((c, j) => `<option value="${j}"${c.default ? " selected" : ""}>${esc(c.label)}${c.add ? ` (+${fmt(c.add)})` : ""}</option>`).join("")}</select></label>`).join("") : ""}
        <span class="price" id="price-${esc(p.id)}">${p.builder ? "from " : ""}${fmt(p.builder ? minBuild() : p.custom ? p.price + p.custom.perUnit * p.custom.default : p.price)}</span>
        ${p.builder ? `<a class="btn" href="#builder" style="text-align:center">Design yours →</a>` : `<button class="btn" data-add="${esc(p.id)}" ${p.inStock === false ? "disabled" : ""}>${p.inStock === false ? "Sold out" : "Add to cart"}</button>`}
      </div>
    </div>`).join("");
}

function renderCart() {
  const ids = Object.keys(cart);
  let total = 0, count = 0;
  $("cartItems").innerHTML = ids.length ? ids.map(id => {
    const p = item(id); const q = cart[id];
    total += p.price * q; count += q;
    return `<div class="line"><span>${esc(p.name)}<br><small>${fmt(p.price)}</small></span>
      <span class="qty"><button data-dec="${esc(id)}">−</button>${q}<button data-inc="${esc(id)}">+</button></span></div>`;
  }).join("") : "<p>Cart's empty.</p>";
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

$("orderForm").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("orderMsg");
  if (!Object.keys(cart).length) { msg.textContent = "Add something first."; return; }
  if (!cfg.orderEndpoint) { msg.textContent = "Ordering isn't switched on yet. Check back soon."; return; }
  const f = new FormData(e.target);
  const items = Object.entries(cart).map(([id, q]) => { const p = item(id); return `${q} x ${p.name} @ ${fmt(p.price)}`; });
  const total = Object.entries(cart).reduce((s, [id, q]) => s + item(id).price * q, 0);
  const layouts = Object.keys(cart).filter(k => k.startsWith("build:")).map(k => {
    const b = builds()[k.slice(6)];
    return `${buildInfo(b).name}:\n` + b.layout.map(i => `${i.t === "e" ? "knob" : "key " + i.w + "x" + i.h + "u, " + window.bodgeSwitch(i.sw || b.switch).name} @ (${i.x}, ${i.y})`).join("\n");
  });
  if (layouts.length) f.append("layouts", layouts.join("\n\n"));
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

// About section: words spiral down from above into place as you scroll.
(() => {
  const sec = document.querySelector(".scrolly"); if (!sec) return;
  const words = [];
  sec.querySelectorAll("h2, p").forEach(el => {
    el.innerHTML = el.textContent.split(/(\s+)/).map(t => /^\s+$/.test(t) ? t : `<span class="w">${esc(t)}</span>`).join("");
    words.push(...el.querySelectorAll(".w"));
  });
  const hot = new Set(["Bodge", "hacky", "works.", "cheap", "Ordering"]);
  words.forEach(w => { if (hot.has(w.textContent.replace(/"/g, ""))) w.classList.add("hot"); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const N = words.length, ease = t => 1 - Math.pow(1 - t, 3);
  const tick = () => {
    const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / (span * 0.9)));
    const R = Math.min(innerWidth, 900) * 0.45;
    words.forEach((w, i) => {
      const start = (i / N) * 0.75;                       // each word starts a little later
      const t = ease(Math.min(1, Math.max(0, (p - start) / 0.25)));
      const left = 1 - t;                                 // 1 = far up the spiral, 0 = landed
      const ang = left * 4 * Math.PI + i * 0.6;           // two full turns on the way down
      const x = Math.cos(ang) * R * left;
      const y = Math.sin(ang) * R * 0.35 * left - left * innerHeight * 0.9;
      w.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(left * 540).toFixed(0)}deg) scale(${(0.4 + 0.6 * t).toFixed(3)})`;
      w.style.opacity = (0.05 + 0.95 * t).toFixed(3);
    });
  };
  let raf = 0;
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); }, { passive: true });
  addEventListener("resize", tick); tick();
})();
$("yr").textContent = new Date().getFullYear();
load();
