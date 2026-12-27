// Bodge: the whole site is built here in JavaScript. The .html files hold a title, a description and a copy of the text for search engines:
// `node seo/gen_pages.mjs` (outside this repo) writes them, sitemap.xml and robots.txt from the list below. Run it after changing any text here or index.html.
// /keyboards#<size> and /macropads#<tiles> are the tile picker, /custom the free layout. The home page has #keyboards, #macropads, #custom, #how, #questions and #cart.
/* pages */
const PAGES = {
  "/": { view: "home", title: "Bodge: custom keyboards and macropads, built by hand in Cupertino", about: "Low-cost custom keyboards and macropads, 3D printed and soldered by hand in Cupertino, California. Pick a size or drag your own layout and see the price as you go." },
  "/keyboards": { view: "tiles", title: "Custom keyboards, 60% to full size · Bodge", about: "Design a custom mechanical keyboard in 60%, 65%, 75%, TKL or full size. Pick the switches, put any words on the keys and see the price right away." },
  "/macropads": { view: "tiles", title: "Custom macropads with knobs and arrows · Bodge", about: "Snap together a custom macropad from a 3×3, a knob, arrows, a numpad, a nav cluster or a function strip. Pick the switches and see the price right away." },
  "/custom": { view: "builder", title: "Design your own keyboard layout · Bodge", about: "Drag keys and knobs into any shape and we make a circuit board just for that layout. The price updates as you drag." },
  "/contact": { view: "contact", title: "Contact · Bodge", about: "Ask Bodge about an order, get help with something that broke, or ask about your information. We reply by email." },
  "/returns": { view: "returns", title: "Shipping and returns · Bodge", about: "How Bodge ships in the United States, free meet-ups near Cupertino, canceling an order, and what happens if something arrives broken." },
  "/privacy": { view: "privacy", title: "Privacy Policy · Bodge", about: "What Bodge keeps about you, why, who else handles it, and how to have it deleted." },
  "/terms": { view: "terms", title: "Terms of Service · Bodge", about: "The terms for buying custom hardware from Bodge and using this website." },
};
/* end pages */
// Links from before 2026-12-26 were all after a #, like #builder-keyboard-65 or #terms. They still work.
const newer = h => { const m = h.match(/^#builder-(keyboard|macropad)(?:-(.+))?$/); return m ? `/${m[1]}s${m[2] ? "#" + m[2] : ""}` : h === "#builder-custom" ? "/custom" : h.startsWith("#builder") ? "/macropads" : /^#(terms|privacy|returns|contact)$/.test(h) ? "/" + h.slice(1) : null; };
const moveOld = () => { const to = newer(location.hash); if (!to) return false; const [path, hash] = to.split("#"); history.replaceState(null, "", path + location.search + (hash ? "#" + hash : "")); return true; };
moveOld();
const pathOf = p => p.replace(/(\.html|\/)$/, "") || "/", here = PAGES[pathOf(location.pathname)] ? pathOf(location.pathname) : "/";
const current = PAGES[here].view, isKb = here === "/keyboards";

const wordmark = (label = "Bodge") => window.BodgeDots.svg("BODGE.", label);
const header = home => `<header class="top"><a class="logo" href="${home ? "#" : "/"}">${wordmark("Bodge home")}</a><nav aria-label="Main"><a href="/#keyboards">Keyboards</a><a href="/#macropads">Macropads</a><a href="/#custom">Build anything</a></nav>
  <div class="tools"><button id="accountBtn" class="textbtn">Sign in</button>${home ? `<button id="cartBtn" class="btn small">Cart <span id="cartCount">0</span></button>` : `<a class="btn small" href="/#cart">Cart <span id="cartCount"></span></a>`}</div></header>`;
const footer = () => `<footer class="foot"><canvas id="footSign" aria-hidden="true"></canvas><p>Low-cost hardware, built by hand.</p><nav aria-label="Footer"><a href="/keyboards">Keyboards</a><a href="/macropads">Macropads</a><a href="/custom">Build anything</a><a href="/#questions">Questions</a><a href="/contact">Contact</a><a href="/returns">Shipping and returns</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav><small>© <span id="yr"></span> Bodge</small></footer>`;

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
  <p class="note">Shipping isn’t in this price. Near Cupertino, we meet up for free. Everywhere else in the US, you see the exact shipping cost in your cart.</p></div>
  <dl id="bars"></dl>
</section>

<section class="pads" id="macropads">
  <div class="head"><h2>Macropads that snap together</h2><p>Pick up to three blocks: a 3×3, a knob, arrows, a numpad, a nav cluster or a function strip. Here are a few to start from.</p></div>
  <div id="padRow" class="padrow"></div>
  <a class="btn" href="/macropads">Mix your own blocks</a>
</section>

<section class="custom" id="custom">
  <div><h2>Any shape you can drag together</h2><p>Put keys and knobs wherever you want and we make a circuit board just for that layout. One-offs cost more than the standard sizes, and you see the price as you drag.</p>
  <a class="btn" href="/custom">Open the builder</a><p class="note" id="customFrom"></p></div>
  <div class="shuffle"><div id="customBoard" aria-hidden="true"></div><button type="button" class="btn" id="shuffle">Shuffle the keys</button></div>
</section>

<section class="more" id="more" hidden><h2>More hardware</h2><div id="products" class="grid"></div></section>

<section class="how" id="how">
  <h2>From click to keyboard</h2>
  <ol><li><h3>You design it</h3><p>Pick a size or drag your own, then choose the switches. The price is always on screen.</p></li>
  <li><h3>We confirm it</h3><p>Type your ZIP code in the cart to see the full total, then send it. We email you to check every detail. Nothing is made and nothing is charged until you say yes.</p></li>
  <li><h3>We build it</h3><p>Boards soldered, case and keycaps printed, every key tested. Then it ships with tracking, or we hand it to you near Cupertino.</p></li></ol>
</section>

<section class="faq" id="questions">
  <h2>Questions</h2>
  <div>
  <details open><summary>What do I need to order?</summary><p>An account and one share. Send your link to a friend and ordering unlocks. When a friend makes an account with it, you get 10% off one order.</p></details>
  <details><summary>How much is shipping?</summary><p>Within 10 miles of Cupertino, nothing: we meet up at a public place. Anywhere else in the US, type your ZIP code in the cart and pick USPS Ground Advantage or Priority Mail. A macropad starts at <span id="shipSmall"></span> and a 60% keyboard at <span id="shipBig"></span>. That covers the postage and the box.</p></details>
  <details><summary>How do I pay?</summary><p>By email, after we confirm your order. This site never asks for card details.</p></details>
  <details><summary>Which switches can I get?</summary><p id="swFacts"></p></details>
  <details><summary>Can I change the switches later?</summary><p>Yes, if you pick Hot-swap when you design it. Every switch then sits in a socket, so you can pull it out and push in another MX-style one without soldering. It adds <span id="hotEach"></span> a key. Otherwise the switches are soldered in.</p></details>
  <details><summary>How does it plug in?</summary><p>It has a USB-C port. Use a USB-A to USB-C cable: some USB-C to USB-C cables may not work. It works as a normal USB keyboard, so there’s nothing to install.</p></details>
  <details><summary>What if something’s wrong with it?</summary><p>Tell us within 30 days of delivery and we’ll repair, replace or refund it. Custom builds can’t be returned just for a change of mind. The full version is in the <a href="/terms">terms</a>.</p></details>
  </div>
</section>
</main>
${footer()}

<aside id="cart" class="cart" aria-label="Cart" inert>
  <div class="cart-head"><h2>Your cart</h2><button id="closeCart" class="x" aria-label="Close cart">×</button></div>
  <div id="cartItems"></div>
  <section id="delivery" class="delivery" aria-labelledby="deliveryTitle" hidden>
    <h3 id="deliveryTitle">Getting it to you</h3>
    <label>ZIP code<input id="zip" inputmode="numeric" autocomplete="postal-code" placeholder="95014"></label>
    <p id="zipMsg" class="msg bad" role="status"></p>
    <div id="ways" role="radiogroup" aria-labelledby="deliveryTitle"></div>
  </section>
  <dl id="cartTotals" class="totals" aria-live="polite" hidden></dl>
  <div id="account" class="account"></div>
  <form id="orderForm" hidden>
    <h3>Send your order</h3>
    <label>Name<input id="oName" name="name" autocomplete="name" required></label>
    <fieldset id="addrBox" class="addr" hidden disabled>
      <legend class="sr">Shipping address</legend>
      <label>Street address<input id="oStreet" name="street" autocomplete="street-address" maxlength="160" placeholder="Include the apartment or unit" required></label>
      <div class="pair"><label>City<input id="oCity" name="city" autocomplete="address-level2" maxlength="80" required></label><p id="oArea"></p></div>
    </fieldset>
    <label>Anything we should know? <textarea id="oNotes" name="notes" placeholder="Case color, key labels…" rows="2"></textarea></label>
    <label for="oCode">Discount code</label>
    <div class="code"><input id="oCode" name="promo" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="If you have one"><button id="oApply" class="btn line-btn" type="button">Apply</button></div>
    <p id="codeMsg" class="msg" role="status"></p>
    <button class="btn big" type="submit">Send order</button>
    <p class="note">You don’t pay now. We email you to confirm everything first.</p>
    <p class="note">By sending this you agree to our <a href="/terms" target="_blank">Terms</a> and <a href="/returns" target="_blank">Shipping and returns</a>. Under 18? Get a parent or guardian’s OK first.</p>
    <p id="orderMsg" class="msg" role="status"></p>
  </form>
</aside>
<div id="backdrop" class="backdrop"></div>`;

const panel = `<aside class="panel">
  <h2>What’s on the keys</h2>
  <div class="field"><label for="keytxt" id="keytxtName">Click a key, then type what it says</label><input id="keytxt" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" disabled><button id="keytxtBack" class="textbtn" type="button" hidden>Put it back</button><p class="note">Letters, words or symbols, free. Enter goes to the next key. Leave it empty for a blank key.</p></div>
  <h2>Switches</h2><select id="sw" hidden></select><div id="swPick"></div>
  <label class="field" id="oneKey"><span id="oneKeyName">Click a key to change just that switch</span><select id="keysw" disabled></select></label>
  <div class="field"><span><b id="hotName">How the switches go in</b></span><div class="seg" id="hot" role="group" aria-labelledby="hotName"><button type="button" aria-pressed="true">Soldered<small>Included</small></button><button type="button" aria-pressed="false">Hot-swap<small></small></button></div><p class="note" id="hotNote"></p></div>
  <label class="field"><span>Keycaps</span><select id="caps"></select></label>
  <div class="buy"><div><span id="kind"></span><strong id="price">$0.00</strong></div><button class="btn big" id="add">Add to cart</button><p class="note" id="shipNote"></p><p class="note" id="breakdown"></p><p class="note good" id="match"></p><p class="note" id="swmix"></p></div>
</aside>`;

const tilesView = () => `${header()}
<main class="builder"><div class="work">
  <h1>${isKb ? "Pick your keyboard size" : "Snap your macropad together"}</h1>
  ${isKb ? `<div class="seg" id="sizes" role="group" aria-label="Keyboard size"></div>` : `<div id="macro" class="blocks"></div>`}
  <div class="canvas"><div class="fit" id="canvas"></div></div>
  <div class="under"><p id="tiles"></p><label class="check"><input type="checkbox" id="xray"> Show the circuit boards inside</label></div>
  <p class="note">Colors are just an example. Ask for yours in the order notes. Want a shape that isn’t here? <a href="/custom">Build anything</a>.</p>
</div>${panel}</main>`;

const builderView = () => `${header()}
<main class="builder free"><div class="work">
  <h1>Build anything</h1>
  <div class="row" id="presets"><span>Start from</span></div>
  <div class="palette" id="palette"></div>
  <p class="live" aria-hidden="true"><span id="liveKind"></span><b id="livePrice"></b></p>
  <div class="wrap"><div id="canvas"></div></div>
  <div class="row"><button class="chip" id="rotate">Rotate key</button><button class="chip" id="del">Delete</button><button class="chip" id="clear">Clear all</button></div>
  <p class="note">Drag parts onto the board and move them anywhere. Drag one off, or press Delete, to remove it. Parts snap to a quarter key and turn red if they overlap.</p>
</div>${panel}</main>`;

// ---------- legal pages ----------
// These describe what the site really does. If the site starts keeping or sending something new, change privacyView too.
const UPDATED = "December 26, 2026";
const legal = (title, body) => () => `${header()}
<main class="legal">
  <h1>${title}</h1>
  ${body}
</main>
${footer()}`;
const dated = `<p class="muted">Last updated: ${UPDATED}</p>`;

const termsView = legal("Terms of Service", `${dated}
  <p>These terms cover buying from Bodge and using this website. Our <a href="/returns">Shipping and returns</a> page is part of them. How we handle your information is in the <a href="/privacy">Privacy Policy</a>.</p>

  <h2>1. Who we are</h2>
  <p>Bodge ("we", "us") is a small shop that sells custom and pre-built hardware through this website. You can reach us on the <a href="/contact">Contact</a> page or by replying to any email from us.</p>

  <h2>2. Who can order</h2>
  <p>You must be 13 or older to make an account. If you are under 18, a parent or guardian must agree to these terms and approve your order before you send it.</p>

  <h2>3. Your account</h2>
  <p>One account per person. Give us a real email address and keep your password to yourself. We may refuse or remove extra accounts made with email aliases, accounts made by bots, and accounts used to misuse discounts or the site.</p>

  <h2>4. Orders</h2>
  <p>Sending an order through the site is a request. It is confirmed only when we reply by email with payment details and you accept. We may decline or change an order before then, for example if a part is out of stock or a price on the site was wrong.</p>

  <h2>5. Prices and payment</h2>
  <p>Prices are in US dollars. Shipping is a separate line in your cart, and we ship only within the United States. When we have to collect sales tax on an order, it is a separate line in your cart before you send it. Prices may change, but not for an order we have already confirmed. Payment is arranged by email. We do not take card details on this website.</p>

  <h2>6. Discounts</h2>
  <p>When a friend makes an account with your link, you get 10% off one order, once per account. Discount codes work once per customer and may have an end date or a limited number of uses. Only one discount applies to an order, and discounts have no cash value.</p>

  <h2>7. Custom builds</h2>
  <p>Custom boards are made to the layout and options you choose, so please check them before you confirm. Pictures on the site are drawings: colors and small details may differ, and 3D printed parts show fine layer lines. Custom key labels may be printed as stickers.</p>
  <p>You are responsible for the text you ask us to put on keys. Do not ask for anything illegal, hateful, or that copies someone else’s logo or brand without permission. We may refuse it.</p>

  <h2>8. Using the product safely</h2>
  <p>Bodge products are hobby hardware. They contain small parts that can be a choking hazard, and they are not toys or made for children 12 and under. Keep them dry, follow any instructions we send, and do not use them where a failure could hurt someone, such as medical or safety equipment.</p>

  <h2>9. Using the website</h2>
  <p>Do not break into the site, overload it, use bots to make accounts or orders, or try to see other people’s information.</p>

  <h2>10. Warranty and liability</h2>
  <p>We fix faulty items as described in <a href="/returns">Shipping and returns</a>. Apart from that, and as far as the law allows, products and this website are provided as they are, without other warranties. As far as the law allows, our liability for any claim is limited to what you paid for the item concerned, and we are not liable for indirect losses. Nothing here takes away rights the law says you keep.</p>

  <h2>11. Other companies’ names</h2>
  <p>Switch, controller and other product names belong to their owners. We use them only to say what a part is. Those companies do not run or endorse Bodge.</p>

  <h2>12. Governing law</h2>
  <p>These terms are governed by the laws of the state in the United States where Bodge is based. If something goes wrong, please contact us first so we can try to fix it.</p>

  <h2>13. Changes</h2>
  <p>We may update these terms. The version on this page when you send an order is the one that applies to it.</p>`);

const privacyView = legal("Privacy Policy", `${dated}
  <p><strong>The short version:</strong> we keep what we need to make and send your order. We do not sell your information, show ads, or follow you around other websites.</p>

  <h2>1. What we collect</h2>
  <ul>
    <li><strong>Account:</strong> your name, email address, your share link code, whose link you joined with, and when you joined and last visited.</li>
    <li><strong>Password:</strong> never the password itself. Your browser turns it into a scrambled key, and we keep only a scrambled copy of that.</li>
    <li><strong>Orders:</strong> the name and shipping address you give (only a ZIP code if we meet up), your notes, what you ordered (including any words you put on keys), how you want to get it, the price and any discount.</li>
    <li><strong>Messages:</strong> your email address and what you write when you contact us or ask for password help.</li>
    <li><strong>Bot checks:</strong> your network (IP) address, how quickly the sign-up form was filled in, and how many taps, clicks and key presses were made (not which keys). We also look up whether your email’s domain can receive mail.</li>
    <li><strong>Visits:</strong> Cloudflare counts visits and page speed for us. That includes the page, your browser type, country, and the site you came from.</li>
    <li><strong>Google sign-in,</strong> if we offer it and you use it: your name, email address and a Google account number.</li>
  </ul>
  <p>We never ask for card numbers on this website.</p>

  <h2>2. What we use it for</h2>
  <p>To run your account, make and ship orders, email you about them, give discounts, answer you, stop bots and misuse, and keep the site working. We do not send marketing emails.</p>

  <h2>3. Who else handles it</h2>
  <ul>
    <li><strong>Cloudflare</strong> hosts the website, accounts and orders, and counts visits.</li>
    <li><strong>Formspree</strong> emails sign-ups, orders and messages to us.</li>
    <li><strong>Discord</strong> shows our team that an order or sign-up came in: what was ordered, how it is delivered, the price and the order number, not your name, email or address.</li>
    <li><strong>GitHub</strong> keeps a private backup of accounts and orders. Only we can open it.</li>
    <li><strong>Google</strong> supplies the site’s font, so it receives your network address when a page loads. It also handles Google sign-in if you use it.</li>
    <li><strong>Our email provider</strong> holds the emails we send each other.</li>
    <li><strong>USPS,</strong> and the label service we buy postage from, get your name and address if we ship your order.</li>
    <li><strong>The payment service</strong> you choose handles your payment under its own privacy policy.</li>
  </ul>
  <p>We may also share information if the law requires it. We do not sell it or share it for advertising. A friend whose link you used can see that someone joined, but not who.</p>

  <h2>4. Cookies and browser storage</h2>
  <p>We set one cookie, which keeps you signed in for up to a year after your last visit. Signing out removes it. Your browser also remembers your cart, your designs, your ZIP code, the link you came from, and basic account details so pages load faster. You can clear these in your browser settings. We do not use advertising cookies.</p>

  <h2>5. How long we keep it</h2>
  <ul>
    <li><strong>Account:</strong> until you ask us to remove it.</li>
    <li><strong>Orders:</strong> as long as we need them for our records, such as repairs and taxes, even if your account is removed.</li>
    <li><strong>Network addresses</strong> from bot checks: about a day.</li>
    <li><strong>Removed accounts:</strong> the name and email stay on a removal list for about 30 days.</li>
    <li><strong>Backup copies</strong> we keep in case something breaks: about 90 days.</li>
    <li><strong>Emails and messages:</strong> until we delete them. You can ask us to.</li>
  </ul>

  <h2>6. Your choices</h2>
  <p>You can ask to see, correct or delete your information, wherever you live. Use the <a href="/contact">Contact</a> page with the email address on your account, or reply to any email from us. We will check it is really you, and tell you if there is something we must keep. Asking will never change how we treat you or your price.</p>

  <h2>7. Do Not Track</h2>
  <p>We do not track you across other websites, so the site works the same way whether or not your browser sends a Do Not Track signal. We do not let other companies use this site for ads.</p>

  <h2>8. Children</h2>
  <p>Bodge is not for children under 13, and we do not knowingly collect their information. If you think a child under 13 has given us some, <a href="/contact">tell us</a> and we will delete it. If you are 13 to 17, please read this with a parent or guardian.</p>

  <h2>9. Keeping it safe</h2>
  <p>The site uses an encrypted connection, passwords are scrambled, and only the shop can open the orders page. No website is perfectly safe. If your information is ever exposed, we will tell you as the law requires.</p>

  <h2>10. Outside the United States</h2>
  <p>We are in the United States, and your information is handled there and wherever the companies above work.</p>

  <h2>11. Changes</h2>
  <p>If we change this policy, we will post the new version here and update the date at the top.</p>`);

const returnsView = legal("Shipping and returns", `${dated}
  <h2>Shipping</h2>
  <p>We ship anywhere in the United States with USPS. Type your ZIP code in the cart to see what it costs: that price covers the postage and the box. If it has to change, we tell you before you pay. Delivery times are USPS estimates, and start when we ship.</p>
  <p>If your ZIP code is within 10 miles of Cupertino, California, you can meet us for free instead. We agree on a time and a public place by email.</p>
  <p>Everything is made to order, so it takes time to build. We email you an expected date before you pay.</p>
  <p>If we cannot ship by the date we gave you, or within 30 days of payment if we gave no date, we will email you a new date. You can then wait, or cancel for a full refund.</p>
  <p>Please check your address carefully. If a package is lost or arrives damaged, <a href="/contact">contact us</a> and we will sort it out.</p>

  <h2>Canceling</h2>
  <p>You can cancel for free until we start building your order. Ordering parts made just for you counts as building. If you have already paid, you get a full refund. Once we have started, you can’t cancel, unless we miss the shipping date (see above) or something is wrong with the item (see below).</p>

  <h2>Faulty, damaged or wrong items</h2>
  <p>Contact us within 30 days of delivery with a short description and photos. We will repair it, replace it or refund you, and we will pay for return shipping if we need it back. This does not cover damage from drops, liquid, misuse or changes you made.</p>

  <h2>Changed your mind</h2>
  <p>Each order is made to your choices, so we cannot take it back just because you changed your mind. This does not affect any rights you have under the law where you live.</p>

  <h2>Refunds</h2>
  <p>Refunds go back the way you paid, as soon as we can after we agree to them.</p>`);

const contactView = legal("Contact", `<p>Ask about an order, get help with something that broke, or ask us to show, fix or delete your information. We reply by email.</p>
  <form id="contactForm" class="contact">
    <label>Your email<input name="email" type="email" autocomplete="email" maxlength="120" required></label>
    <label>Message<textarea name="message" rows="6" maxlength="3000" required></textarea></label>
    <div class="trap" aria-hidden="true"><label>Leave this empty<input name="bx" tabindex="-1" autocomplete="off"></label></div>
    <button class="btn" type="submit">Send message</button>
    <p class="msg" role="status"></p>
    <p class="note">Please don’t send passwords or card numbers. See our <a href="/privacy">Privacy Policy</a>.</p>
  </form>`);

const views = { home: homeView, builder: builderView, tiles: tilesView, terms: termsView, privacy: privacyView, returns: returnsView, contact: contactView };
const pageScripts = { home: ["account.js?v=13", "app.js?v=hot1"], builder: ["account.js?v=13", "builder.js?v=hot1"], tiles: ["account.js?v=13", "tilebuilder.js?v=hot1"], terms: ["account.js?v=13"] };
pageScripts.privacy = pageScripts.returns = pageScripts.contact = pageScripts.terms;

document.title = PAGES[here].title;
const root = document.getElementById("root") || document.createElement("div");   // the .html files come with a plain copy in it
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
const contact = document.getElementById("contactForm");
if (contact) contact.addEventListener("submit", async e => {
  e.preventDefault(); const f = contact.elements, btn = contact.querySelector("[type=submit]"), msg = contact.querySelector(".msg"), say = (t, bad) => { msg.textContent = t; msg.classList.toggle("bad", !!bad); };
  if (f.bx.value) return;   // a box people can't see: only bots fill it
  btn.disabled = true; say("Sending…");
  try { await window.BodgeAccount.contact(f.email.value.trim(), f.message.value.trim()); f.message.value = ""; say("Sent. We’ll reply by email."); }
  catch (err) { console.error(err); say("That didn’t send. Try again in a moment.", true); }
  btn.disabled = false;
});
// Moving to another page goes through the dots. Moving within a page (/#macropads, /#cart on the home page) does not.
document.addEventListener("click", e => {
  const a = e.target.closest?.("a[href]"); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || !PAGES[a.pathname] || a.pathname === pathOf(location.pathname)) return;
  e.preventDefault(); window.BodgeMotion.wipe(true).then(() => { location.href = a.href; });
});
addEventListener("hashchange", () => { if (moveOld()) location.reload(); });
// Back and forward can bring a page back exactly as it was left, with an old cart in it. Build it again instead.
addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
