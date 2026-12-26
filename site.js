// Bodge: the whole site is built here in JavaScript. index.html is only a shell.
// Routes: #builder-keyboard-<size> and #builder-macropad-<tiles> (tile picker), #builder-custom (free layout), #terms.
// Everything else is the home page (#keyboards, #macropads, #custom, #how, #questions, #cart work there).
const route = () => { const h = location.hash.slice(1); if (h === "builder-custom") return "builder"; if (h.startsWith("builder")) return "tiles"; return h === "terms" ? h : "home"; };
const current = route();
const isKb = location.hash.includes("keyboard");

const wordmark = (label = "Bodge") => window.BodgeDots.svg("BODGE.", label);
const header = home => `<header class="top"><a class="logo" href="#">${wordmark("Bodge home")}</a><nav aria-label="Main"><a href="#keyboards">Keyboards</a><a href="#macropads">Macropads</a><a href="#custom">Build anything</a></nav>
  <div class="tools"><button id="accountBtn" class="textbtn">Sign in</button>${home ? `<button id="cartBtn" class="btn small">Cart <span id="cartCount">0</span></button>` : `<a class="btn small" href="#cart">Cart <span id="cartCount"></span></a>`}</div></header>`;
const footer = () => `<footer class="foot"><canvas id="footSign" aria-hidden="true"></canvas><p>Low-cost hardware, built by hand.</p><nav aria-label="Footer"><a href="#keyboards">Keyboards</a><a href="#macropads">Macropads</a><a href="#custom">Build anything</a><a href="#questions">Questions</a><a href="#terms">Terms</a></nav><small>© <span id="yr"></span> Bodge</small></footer>`;

const homeView = () => `${header(true)}
<main>
<section class="hero" id="keyboards">
  <canvas id="sign" aria-hidden="true"></canvas>
  <div class="intro"><h1>Simple hardware. Low cost.</h1><p>Keyboards, macropads and custom builds, priced from what the parts cost. Go on, press some keys.</p></div>
  <div class="stage"><div id="heroBoard" aria-hidden="true"></div></div>
  <div class="deal">
    <div class="seg" id="heroSizes" role="group" aria-label="Keyboard size"></div>
    <div class="cost"><span aria-hidden="true">$</span><canvas id="priceSign" aria-hidden="true"></canvas><p aria-live="polite"><strong id="heroPrice" class="sr"></strong> <span id="heroWhat"></span></p></div>
    <a class="btn big" id="heroGo">Design this one</a>
  </div>
</section>

<section class="inside" id="inside" aria-labelledby="insideTitle"><div class="pin">
  <div class="say"><h2 id="insideTitle">Take one apart</h2><ol>
    <li><h3>Keycaps</h3><p>3D printed by us, letters included. <b>Free</b></p></li>
    <li><h3>Switches</h3><p><span id="inSw"></span> <b id="inSwP"></b></p></li>
    <li><h3>Circuit boards</h3><p><span id="inPcb"></span> <b id="inPcbP"></b></p></li>
    <li><h3>Case and controller</h3><p>A printed case, with the controller hidden under the keys. <b id="inCtl"></b></p></li>
    <li><h3>Back together</h3><p>Those parts plus our 20%, built and tested. <b id="inAll"></b></p></li>
  </ol></div>
  <div class="scene" aria-hidden="true"><div class="stack"></div></div>
</div></section>

<section class="money" aria-labelledby="moneyTitle">
  <div class="side"><h2 id="moneyTitle"></h2>
  <p>Each dot is 25¢ of the price. The case and keycaps are free because we print them ourselves.</p>
  <p class="note">Shipping to you isn’t included. We work it out and email you the final total before anything is made.</p></div>
  <dl id="bars"></dl>
</section>

<section class="pads" id="macropads">
  <div class="head"><h2>Macropads that snap together</h2><p>Pick up to three blocks: a 3×3, a knob, arrows, a numpad, a nav cluster or a function strip. Here are a few to start from.</p></div>
  <div id="padRow" class="padrow"></div>
  <a class="btn" href="#builder-macropad">Mix your own blocks</a>
</section>

<section class="custom" id="custom">
  <div><h2>Any shape you can drag together</h2><p>Put keys and knobs wherever you want and we make a circuit board just for that layout. One-offs cost more than the standard sizes, and you see the price as you drag.</p>
  <a class="btn" href="#builder-custom">Open the builder</a><p class="note" id="customFrom"></p></div>
  <div class="shuffle"><div id="customBoard" aria-hidden="true"></div><button type="button" class="btn" id="shuffle">Shuffle the keys</button></div>
</section>

<section class="more" id="more" hidden><h2>More hardware</h2><div id="products" class="grid"></div></section>

<section class="how" id="how">
  <h2>From click to keyboard</h2>
  <ol><li><h3>You design it</h3><p>Pick a size or drag your own, then choose the switches. The price is always on screen.</p></li>
  <li><h3>We confirm it</h3><p>You get an email with the final total, shipping and every detail. Nothing is made and nothing is charged until you say yes.</p></li>
  <li><h3>We build it</h3><p>Boards soldered, case and keycaps printed, every key tested, then it ships with tracking.</p></li></ol>
</section>

<section class="faq" id="questions">
  <h2>Questions</h2>
  <div>
  <details open><summary>What do I need to order?</summary><p>An account and one share. Send your link to a friend and ordering unlocks. When a friend makes an account with it, you get 10% off one order.</p></details>
  <details><summary>How do I pay?</summary><p>By email, after we confirm your order and total. This site never asks for card details.</p></details>
  <details><summary>Which switches can I get?</summary><p id="swFacts"></p></details>
  <details><summary>How does it plug in?</summary><p>It has a USB-C port. Use a USB-A to USB-C cable: some USB-C to USB-C cables may not work. It works as a normal USB keyboard, so there’s nothing to install.</p></details>
  <details><summary>What if something’s wrong with it?</summary><p>Tell us within 30 days of delivery and we’ll repair, replace or refund it. Custom builds can’t be returned just for a change of mind. The full version is in the <a href="#terms">terms</a>.</p></details>
  </div>
</section>
</main>
${footer()}

<aside id="cart" class="cart" aria-label="Cart" inert>
  <div class="cart-head"><h2>Your cart</h2><button id="closeCart" class="x" aria-label="Close cart">×</button></div>
  <div id="cartItems"></div>
  <p class="total" id="cartTotalRow"><span>Total before shipping</span><strong id="cartTotal">$0.00</strong></p>
  <div id="account" class="account"></div>
  <form id="orderForm" hidden>
    <h3>Send your order</h3>
    <label>Name<input id="oName" name="name" autocomplete="name" required></label>
    <label>Shipping address<textarea id="oAddr" name="address" rows="3" autocomplete="street-address" required></textarea></label>
    <label>Anything we should know? <textarea id="oNotes" name="notes" placeholder="Case color, key labels…" rows="2"></textarea></label>
    <label for="oCode">Discount code</label>
    <div class="code"><input id="oCode" name="promo" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="If you have one"><button id="oApply" class="btn line-btn" type="button">Apply</button></div>
    <p id="codeMsg" class="msg" role="status"></p>
    <button class="btn big" type="submit">Send order</button>
    <p class="note">You don’t pay now. We email you the final total first.</p>
    <p id="orderMsg" class="msg" role="status"></p>
  </form>
</aside>
<div id="backdrop" class="backdrop"></div>`;

const panel = `<aside class="panel">
  <h2>What’s on the keys</h2>
  <div class="field"><label for="keytxt" id="keytxtName">Click a key, then type what it says</label><input id="keytxt" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" disabled><button id="keytxtBack" class="textbtn" type="button" hidden>Put it back</button><p class="note">Letters, words or symbols, free. Enter goes to the next key. Leave it empty for a blank key.</p></div>
  <h2>Switches</h2><select id="sw" hidden></select><div id="swPick"></div>
  <label class="field" id="oneKey"><span id="oneKeyName">Click a key to change just that switch</span><select id="keysw" disabled></select></label>
  <label class="field"><span>Keycaps</span><select id="caps"></select></label>
  <div class="buy"><div><strong id="price">$0.00</strong><span class="note">before shipping</span></div><button class="btn big" id="add">Add to cart</button><p class="note" id="breakdown"></p><p class="note" id="swmix"></p></div>
</aside>`;

const tilesView = () => `${header()}
<main class="builder"><div class="work">
  <h1>${isKb ? "Pick your size" : "Snap your blocks together"}</h1>
  ${isKb ? `<div class="seg" id="sizes" role="group" aria-label="Keyboard size"></div>` : `<div id="macro" class="blocks"></div>`}
  <div class="canvas"><div class="fit" id="canvas"></div></div>
  <div class="under"><p id="tiles"></p><label class="check"><input type="checkbox" id="xray"> Show the circuit boards inside</label></div>
  <p class="note">Colors are just an example. Ask for yours in the order notes. Want a shape that isn’t here? <a href="#builder-custom">Build anything</a>.</p>
</div>${panel}</main>`;

const builderView = () => `${header()}
<main class="builder free"><div class="work">
  <h1>Build anything</h1>
  <div class="row" id="presets"><span>Start from</span></div>
  <div class="palette" id="palette"></div>
  <div class="wrap"><div id="canvas"></div></div>
  <div class="row"><button class="chip" id="rotate">Rotate key</button><button class="chip" id="del">Delete</button><button class="chip" id="clear">Clear all</button></div>
  <p class="note">Drag parts onto the board and move them anywhere. Drag one off, or press Delete, to remove it. Parts snap to a quarter key and turn red if they overlap.</p>
</div>${panel}</main>`;

const termsView = () => `${header()}
<main class="legal">
  <h1>Terms of Service</h1>
  <p class="muted">Last updated: December 25, 2026</p>

  <h2>1. Who we are</h2>
  <p>Bodge ("we", "us") sells custom and pre-built hardware through this website. You can reach us by replying to any email we send you about your order.</p>

  <h2>2. Orders</h2>
  <p>Placing an order through the site sends us a request. An order is not confirmed until we reply by email with the final total and payment details. We may decline or change an order before confirming it, for example if a part is out of stock.</p>

  <h2>3. Prices and payment</h2>
  <p>Prices are shown in USD and are based on the options you choose (base price, switches, knobs and keycaps). Switch prices follow the retailer prices we list and may change. Payment is arranged by email after we confirm your order. We do not take card details on this website.</p>

  <h2>4. Custom builds</h2>
  <p>Custom boards are made to the layout and options you choose. We will email you to confirm details such as layout, switch placement and case colour before we start building. Because each build is made to your order, custom items are not returnable for change of mind, but we will fix or replace items that arrive faulty or do not match the confirmed order.</p>

  <h2>5. Delivery</h2>
  <p>Delivery times and shipping costs will be given in our confirmation email. Risk passes to you when the item is delivered to the address you gave us.</p>

  <h2>6. Faults and returns</h2>
  <p>If your item is faulty or damaged, contact us within 30 days of delivery with a description and photos. We will repair, replace or refund it at our choice. This does not affect your rights under consumer law where you live.</p>

  <h2>7. Hobby product notice</h2>
  <p>Bodge products are hobby hardware. Build them with care, follow the included instructions, and do not use them in situations where failure could cause injury, such as medical or safety-critical systems.</p>

  <h2>8. Liability</h2>
  <p>To the maximum extent permitted by law, our liability for any claim is limited to the amount you paid for the item concerned. We are not liable for indirect or consequential losses.</p>

  <h2>9. Changes</h2>
  <p>We may update these terms. The version on this page applies to orders placed after the date at the top.</p>

  <h2>10. Your account and your information</h2>
  <p>We keep your name, email, orders and shipping address so we can build and send what you order. We never see your password. If you sign in with Google, we keep your name and email address from it, nothing else. When you sign up we also check your email's domain and look at your network address for a day to keep bots out. This is stored with Cloudflare, and order and sign-up emails reach us through Formspree. We don’t sell it. One account per person: extra accounts made with email aliases, and accounts made by bots, are refused or removed. To have your account removed, reply to any email from us.</p>

  <h2>11. Governing law</h2>
  <p>These terms are governed by the laws of the state in the United States where Bodge is based.</p>
</main>
${footer()}`;

const views = { home: homeView, builder: builderView, tiles: tilesView, terms: termsView };
const titles = { home: "Bodge", builder: "Build anything · Bodge", tiles: (isKb ? "Keyboard" : "Macropad") + " builder · Bodge", terms: "Terms of Service · Bodge" };
const pageScripts = { home: ["account.js?v=7", "app.js?v=txt1"], builder: ["account.js?v=7", "builder.js?v=txt1"], tiles: ["account.js?v=7", "tilebuilder.js?v=txt1"], terms: ["account.js?v=7"] };

document.title = titles[current];
const root = document.createElement("div");
root.id = "root"; root.className = "page-" + current;
root.innerHTML = views[current]();
document.body.append(root);
window.BodgeMotion.start(root);
const yr = document.getElementById("yr");
if (yr) yr.textContent = new Date().getFullYear();
if (current !== "home") try { document.getElementById("cartCount").textContent = Object.values(JSON.parse(localStorage.getItem("bodgeCart") || "{}")).reduce((a, b) => a + b, 0) || ""; } catch {}
const foot = document.getElementById("footSign");
if (foot) { const f = window.BodgeDots.sign(foot, { rows: 7, top: 1, pitch: w => w / Math.max(23, Math.min(46, Math.floor(w / 26))), faint: "rgba(255,255,255,.22)", pace: 22 }); window.BodgeDots.seen(foot, () => { f.set("BODGE."); f.wave(0); }); }
for (const src of pageScripts[current]) {
  const s = document.createElement("script");
  s.src = src; s.async = false; // keep the order: account.js before app.js
  document.body.append(s);
}
// Moving between pages needs a fresh build; moving within a page (#macropads, #cart) does not.
let at = location.hash;
addEventListener("hashchange", () => { const was = at; at = location.hash; if (route() !== current || (current === "tiles" && at.includes("keyboard") !== was.includes("keyboard"))) window.BodgeMotion.wipe(true).then(() => { scrollTo(0, 0); location.reload(); }); });
