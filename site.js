// Bodge: the whole site is built here in JavaScript. index.html is only a shell.
// Routes: #builder-macropad, #builder-keyboard, #terms, and everything else is the home page (#shop, #about, #cart work there).

const route = () => { const h = location.hash.slice(1); if (h.startsWith("builder")) return "builder"; return h === "terms" ? h : "home"; };
const current = route();

const homeView = () => `
<header class="top">
  <a class="logo" href="#">BODGE<span>.</span></a>
  <nav>
    <a href="#shop">Shop</a>
    <a href="#about">About</a>
    <button id="accountBtn" class="linkish" hidden>Sign in</button>
    <button id="cartBtn" class="cart-btn">Cart (<span id="cartCount">0</span>)</button>
  </nav>
</header>

<section class="hero">
  <h1>Simple hardware.<br><mark>Cheap.</mark></h1>
  <p>Boards, gadgets and odd little things. Designed fast, built cheap, and they work.</p>
  <a class="btn" href="#shop">See the stuff</a>
</section>

<section class="steps" aria-label="How it works">
  <ol>
    <li><span>01</span><h3>Pick</h3><p>Choose a product and customise it, or start from a preset layout.</p></li>
    <li><span>02</span><h3>Confirm</h3><p>We email you the final total and details before anything is made.</p></li>
    <li><span>03</span><h3>Build</h3><p>We make it, then send it to you with tracking.</p></li>
  </ol>
</section>

<section id="shop" class="shop">
  <div class="sechead"><h2>The stuff</h2><p>Everything here is made to order.</p></div>
  <div id="products" class="grid"></div>
</section>

<section id="about" class="about scrolly">
  <div class="scrolly-inner">
  <h2>What is this</h2>
  <p>"Bodge" is hardware slang for a quick, hacky fix that somehow works. That's the whole idea. No fancy packaging and no markup for the brand. Just simple hardware at close to what it costs to make.</p>
  <p>Ordering is simple. Sign in with Google, share your link with a friend, then send your cart, and we'll email you back with the total and payment details.</p>
  </div>
</section>

<footer>© <span id="yr"></span> Bodge · solder fumes included at no extra charge · <a href="#terms">Terms</a></footer>

<aside id="cart" class="cart" aria-hidden="true">
  <div class="cart-head"><h2>Cart</h2><button id="closeCart" aria-label="Close">✕</button></div>
  <div id="cartItems"></div>
  <p id="cartOff" class="off"></p>
  <p class="total">Total: <strong id="cartTotal">$0.00</strong></p>
  <div id="account" class="account"></div>
  <form id="orderForm" hidden>
    <input name="name" placeholder="Name" required>
    <textarea name="address" placeholder="Shipping address" rows="3" required></textarea>
    <textarea name="notes" placeholder="Notes: what you want (layout, knobs, colors…)" rows="2"></textarea>
    <button class="btn" type="submit">Send order</button>
    <p id="orderMsg" class="msg"></p>
  </form>
</aside>
<div id="backdrop" class="backdrop"></div>`;

const builderView = () => `
<style>
.builder{max-width:1300px;margin:auto;padding:24px}
.builder h1{margin:0 0 4px;font-weight:300}
.sub{color:var(--muted);margin:0 0 20px}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}
.row .label{font-weight:700;margin-right:4px}
.chip{font:inherit;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--fg);padding:6px 14px;cursor:pointer}
.chip:hover{background:var(--fg);color:var(--bg)}
.palette{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding:12px;border:1px dashed var(--muted);border-radius:18px;margin-bottom:14px;touch-action:none}
.pal{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.75rem;color:var(--muted);cursor:grab;user-select:none}
.wrap{overflow:auto;border:1px solid var(--line);border-radius:18px;background:var(--card);max-height:70vh}
#canvas{position:relative;touch-action:none;
  background-image:linear-gradient(to right,rgba(128,128,128,.15) 1px,transparent 1px),linear-gradient(to bottom,rgba(128,128,128,.15) 1px,transparent 1px);
  background-size:12px 12px}
.it{position:absolute;box-sizing:border-box;cursor:grab;user-select:none;display:flex;align-items:center;justify-content:center;font-size:.7rem;color:#555}
.it.k{background:#f4f1ea;border:2px solid #141414;border-radius:5px;box-shadow:inset 0 -4px 0 #cfcac0}
.it.e{background:radial-gradient(circle at 40% 35%,#aaa,#555);border:2px solid #141414;border-radius:50%;color:#fff}
.it.sel{outline:3px solid var(--accent);outline-offset:2px;z-index:2}
.it.bad{background:#ff6b6b !important}
.ghost{position:fixed;pointer-events:none;opacity:.8;z-index:50}
.summary{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;margin-top:16px;padding:14px;border:1px solid var(--line);border-radius:18px;background:var(--card)}
.summary .big{font-size:1.6rem;font-weight:500}
.hint{color:var(--muted);font-size:.85rem;margin-top:10px}
select{font:inherit;padding:6px}
</style>
<header class="top">
  <a class="logo" href="#">BODGE<span>.</span></a>
  <nav><a href="#shop">Shop</a><a class="cart-btn" href="#cart">Cart</a></nav>
</header>

<main class="builder">
  <h1>Build your ${location.hash.includes("keyboard") ? "keyboard" : "macropad"}</h1>
  <p class="sub">Drag keys and knobs onto the board, or start from a preset. Every key is counted in the price.</p>

  <div class="row" id="presets"><span class="label">Presets:</span></div>
  <div class="palette" id="palette"></div>
  <div class="wrap"><div id="canvas"></div></div>
  <p class="hint">Drag to move. To delete, drag a part off the board, or click it and press Delete. Click a key to give it its own switch; keys with a different switch get a colored underline. Parts snap to a ¼-key grid and turn red if they overlap.</p>

  <div class="row" style="margin-top:10px">
    <label style="font-weight:700">Switch for selected key <select id="keysw" disabled></select></label>
    <button class="chip" id="rotate">Rotate selected (tall/wide)</button>
    <button class="chip" id="del">Delete selected</button>
    <button class="chip" id="clear">Clear board</button>
  </div>

  <div class="summary">
    <div style="display:flex;flex-direction:column;gap:8px"><label style="font-weight:700">Switches <select id="sw" style="max-width:100%"></select></label>
    <label style="font-weight:700">Keycaps <select id="caps"></select></label></div>
    <div><div class="big" id="price">$0.00</div><div id="breakdown"></div><div id="swmix" style="margin-top:6px;font-size:.85rem"></div></div>
    <button class="btn" id="add">Add to cart</button>
  </div>
</main>`;

const termsView = () => `
<style>.legal{max-width:720px;margin:auto;padding:32px 24px 64px}.legal h1{font-weight:300}.legal h2{font-size:1.1rem;margin-top:32px}.legal p,.legal li{line-height:1.6}</style>
<header class="top"><a class="logo" href="#">BODGE<span>.</span></a><nav><a href="#shop">Shop</a></nav></header>
<main class="legal">
  <h1>Terms of Service</h1>
  <p><em>Last updated: [DATE]</em></p>

  <h2>1. Who we are</h2>
  <p>Bodge ("we", "us") sells custom and pre-built hardware through this website. Contact: [EMAIL]. Business address: [ADDRESS].</p>

  <h2>2. Orders</h2>
  <p>Placing an order through the site sends us a request. An order is not confirmed until we reply by email with the final total and payment details. We may decline or change an order before confirming it, for example if a part is out of stock.</p>

  <h2>3. Prices and payment</h2>
  <p>Prices are shown in USD and are based on the options you choose (base price, switches, knobs, keycaps and any product options). Switch prices follow the retailer prices we list and may change. Payment is arranged by email after we confirm your order. We do not take card details on this website.</p>

  <h2>4. Custom builds</h2>
  <p>Custom boards and bike computers are made to the layout and options you choose. We will email you to confirm details such as layout, switch placement and case colour before we start building. Because each build is made to your order, custom items are not returnable for change of mind, but we will fix or replace items that arrive faulty or do not match the confirmed order.</p>

  <h2>5. Delivery</h2>
  <p>Delivery times and shipping costs will be given in our confirmation email. Risk passes to you when the item is delivered to the address you gave us.</p>

  <h2>6. Faults and returns</h2>
  <p>If your item is faulty or damaged, contact us within 30 days of delivery with a description and photos. We will repair, replace or refund it at our choice. This does not affect your rights under consumer law where you live.</p>

  <h2>7. Hobby product notice</h2>
  <p>Bodge products are hobby hardware. Build them with care, follow the included instructions, and do not use them in situations where failure could cause injury, such as medical or safety-critical systems. A bike computer is an information display only and is not a safety device; do not rely on it for navigation in place of your own judgement.</p>

  <h2>8. Liability</h2>
  <p>To the maximum extent permitted by law, our liability for any claim is limited to the amount you paid for the item concerned. We are not liable for indirect or consequential losses.</p>

  <h2>9. Changes</h2>
  <p>We may update these terms. The version on this page applies to orders placed after the date at the top.</p>

  <h2>10. Governing law</h2>
  <p>These terms are governed by the laws of [JURISDICTION].</p>
</main>
<footer>© <span id="yr"></span> Bodge · <a href="#terms">Terms</a></footer>`;

const views = { home: homeView, builder: builderView, terms: termsView };
const titles = { home: "Bodge", builder: "Bodge Builder", terms: "Terms of Service · Bodge" };
const pageScripts = { home: ["account.js?v=1", "app.js?v=three"], builder: ["builder.js?v=three"], terms: [] };

document.title = titles[current];
const root = document.createElement("div");
root.id = "root";
root.innerHTML = views[current]();
document.body.append(root);
const yr = document.getElementById("yr");
if (yr) yr.textContent = new Date().getFullYear();
for (const src of pageScripts[current]) {
  const s = document.createElement("script");
  s.src = src; s.async = false; // keep the order: account.js before app.js
  document.body.append(s);
}
// Moving between pages needs a fresh build; moving within a page (#shop, #cart) does not.
addEventListener("hashchange", () => { if (route() !== current) location.reload(); });
