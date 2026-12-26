// Accounts. The server is functions/api/[[path]].js: it keeps people signed in with a cookie this script can't read.
// This file is the browser half: the sign-in form, the account drawer on every page, share links and sending orders.
(() => {
  const cfg = window.BODGE || {}, listeners = new Set(), KEEP = "bodgeMe", LETTERS = /^[A-Z2-9]{8}$/;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: cfg.currency || "USD" }).format(n);

  // ---------- what we know about this person ----------
  // The last answer from the server is kept, so a signed-in page draws straight away and is checked a moment later.
  const state = { google: store.get("bodgeGoogle"), status: "out", user: null, shared: false, link: "", orders: [], last: null };
  const use = d => { const u = d?.user || null; Object.assign(state, { status: u ? "in" : "out", user: u, shared: !!u?.shared, link: u ? `${location.origin}/?ref=${u.code}` : "", orders: d?.orders || [], last: d?.last || null }); store.set(KEEP, u ? { user: u, orders: state.orders, last: state.last } : null); listeners.forEach(f => f(state)); };
  async function api(path, body) {
    const r = await fetch("/api/" + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" });
    const d = await r.json().catch(() => ({ error: "no-server" }));
    if (!r.ok || d.error) throw Object.assign(Error(d.error || "server"), { status: r.status });
    return d;
  }
  // Which switches the shop has already bought: they decide the prices (config.js). The last answer is used until the new one is in.
  cfg.have = store.get("bodgeHave") || [];
  const setHave = have => { if (!Array.isArray(have) || have.join() === cfg.have.join()) return; cfg.have = have; store.set("bodgeHave", have); dispatchEvent(new Event("bodge:have")); };
  const refresh = () => api("me").then(d => { setHave(d.have); state.google = d.google || null; store.set("bodgeGoogle", state.google); use(d); }).catch(e => { if (e.message === "no-database" || e.message === "no-server") { Object.assign(state, { status: "off", user: null }); listeners.forEach(f => f(state)); } });   // offline: keep showing what we had

  // A friend's link looks like https://site/?ref=THEIRCODE. Remember it until this person makes an account.
  const ref = new URLSearchParams(location.search).get("ref"); try { if (LETTERS.test(ref)) localStorage.setItem("bodgeRef", ref); } catch {}
  // A new-password link from the shop looks like https://site/#reset=TOKEN.
  let reset = null; const readReset = () => { const m = location.hash.match(/^#reset=([0-9a-f]{40})$/); if (!m) return false; reset = m[1]; history.replaceState(null, "", location.pathname + location.search); return true; };
  const resetting = readReset();

  // ---------- passwords ----------
  /** The inbox an address really delivers to (the server has the same function: keep them equal). Any alias signs in to the same account. */
  function inboxOf(email) {
    let [, a, d] = email.trim().toLowerCase().match(/^(.*)@(.*)$/) || [, email, ""];
    d = { "googlemail.com": "gmail.com", "protonmail.com": "proton.me", "pm.me": "proton.me", "me.com": "icloud.com", "mac.com": "icloud.com" }[d] || d;
    a = a.split("+")[0];
    if (d === "gmail.com") a = a.replace(/\./g, "");
    if (d === "proton.me") a = a.replace(/[._-]/g, "");
    if (/^(yahoo\.|ymail\.com|rocketmail\.com)/.test(d)) a = a.split("-")[0];
    return a + "@" + d;
  }
  /** The password itself never leaves this page: the server gets a slow one-way key made from it. */
  async function keyFrom(email, password) {
    const enc = new TextEncoder(), k = await crypto.subtle.importKey("raw", enc.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
    const b = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("bodge:" + inboxOf(email)), iterations: 600000 }, k, 256);
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
  }

  // ---------- emails to the shop ----------
  // The shop's Mac reads this block from the email. Plain text in base64, so email programs can't mangle it.
  const pack = o => "BODGE1:" + btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), c => String.fromCharCode(c)).join("")) + ":END";
  async function send(subject, fields, data) {
    if (!cfg.orderEndpoint) return;
    const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, v);
    f.append("_subject", subject); if (data) f.append("bodge_data", pack(data));
    const r = await fetch(cfg.orderEndpoint, { method: "POST", body: f, headers: { Accept: "application/json" } }); if (!r.ok) throw Error("send failed " + r.status);
  }

  /** Signed in: draw it, and if the account is new, tell the shop. */
  async function arrived(d) {
    if (d.created && store.get("bodgeAccount")?.shared) d = { ...(await api("shared", {})), created: true, ref: d.ref };   // had the old kind of account and already shared
    store.set("bodgeAccount", null); if (d.created) try { localStorage.removeItem("bodgeRef"); } catch {}
    use(d); const u = d.user;
    if (d.created) send("Bodge signup", { name: u.name, email: u.email }, { v: 1, kind: "signup", code: u.code, ref: d.ref, name: u.name, email: u.email, at: new Date().toISOString() }).catch(console.error);   // not waited for
  }
  // Google's own button. Its script is only fetched once a sign-in form is on screen.
  let gsi; const loadGoogle = () => gsi ||= window.google?.accounts?.id ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = () => { gsi = null; no(Error("no google")); }; document.head.append(s); });
  let onGoogle = null;
  const slots = new IntersectionObserver(es => es.forEach(async e => {
    if (!e.isIntersecting) return; const el = e.target; slots.unobserve(el);
    try {
      await loadGoogle(); const id = window.google.accounts.id;
      if (!loadGoogle.ready) { id.initialize({ client_id: state.google, callback: r => onGoogle?.(r.credential) }); loadGoogle.ready = true; }
      id.renderButton(el, { theme: "filled_black", size: "large", shape: "rectangular", text: "continue_with", width: Math.min(400, Math.floor(el.clientWidth)), click_listener: () => { onGoogle = el.signIn; } });
    } catch { el.closest(".gbox").classList.add("gone"); el.useMail(); }
  }));

  let moves = 0, opened = 0; for (const t of ["pointerdown", "pointermove", "keydown", "touchstart", "input"]) addEventListener(t, () => moves++, { passive: true, capture: true });
  const A = window.BodgeAccount = {
    state, pack, onChange: f => { listeners.add(f); f(state); },
    async signUp(name, email, password, trap = "") {
      name = name.trim(); email = email.trim();
      const by = (() => { try { return localStorage.getItem("bodgeRef"); } catch { return null; } })();
      const d = await api("signup", { name, email, key: await keyFrom(email, password), ref: by, website: trap, auto: !!navigator.webdriver, ms: Math.round(performance.now() - opened), moves });
      await arrived(d);
    },
    /** Google hands us a signed note saying who this is. The server checks it, and makes the account if it is new. */
    async google(credential) { await arrived(await api("google", { credential, ref: (() => { try { return localStorage.getItem("bodgeRef"); } catch { return null; } })() })); },
    async signIn(email, password) { use(await api("signin", { email, key: await keyFrom(email, password) })); },
    async newPassword(email, password) { const d = await api("reset", { token: reset, email, key: await keyFrom(email, password) }); reset = null; use(d); },
    async signOut() { const was = { user: state.user, orders: state.orders, last: state.last }; use(null); try { await api("signout", {}); } catch (e) { use(was); throw e; } },
    forgot: email => send("Bodge password help", { email, message: "This person forgot their password. Open your Users page, find them, and send them a new-password link." }),
    contact: (email, message) => send("Bodge message", { email, message }),
    /** Opens the phone's share sheet, or copies the link. Returns "shared", "copied" or null if they backed out. */
    async share() {
      let how = "shared";
      if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share({ title: "Bodge", text: "Simple, low-cost hardware. Here's my link:", url: state.link }); } catch (e) { if (e.name === "AbortError") return null; throw e; } }
      else { await navigator.clipboard.writeText(state.link); how = "copied"; }
      if (!state.shared) use(await api("shared", {}));
      return how;
    },
    /** Saves the order on the server, then emails it to the shop. Throws only if it wasn't saved. */
    async order(fields, data) {
      const d = await api("order", data), mine = d.orders.find(o => o.id === d.id);
      use(d);
      await send(fields._subject, { ...fields, email: d.user.email, order_id: d.id, ...(mine ? { ...(mine.tax ? { sales_tax: money(mine.tax) } : {}), to_bill: money(mine.bill) } : {}), ...(mine?.discount ? { discount: `${mine.discount}% off: ${mine.promo ? "code " + mine.promo : "a friend joined"}` } : {}) }, { v: 1, kind: "order", id: d.id, code: d.user.code, email: d.user.email, at: d.at, ...data, ...(mine?.promo ? { percent: mine.discount } : {}) }).catch(console.error);
      return mine;
    },
    /** What a discount code gives this customer: { promo, percent }. Throws with the reason if nothing. */
    code: promo => api("code", { promo }),
    /** Draws the account into `el`. full: the drawer, with orders. Otherwise the short version inside the cart. */
    mount, open: openDrawer,
  };

  // ---------- the form and the account view ----------
  const SAID = { "old-version": "This is an old copy of the site. Go to bodge.pages.dev.", "bad-email": "Check your email address.", "bad-name": "Add your name.", "wrong-login": "That email and password don’t match.", "have-account": "You already have an account with that email. Sign in with your password.", "slow-down": "Too many tries. Wait 15 minutes and try again.",
    "throwaway-email": "Use an email you’ll keep. We send your order details there.", "no-such-email": "That email address can’t get mail. Check the part after the @.", "bot": "That didn’t go through. Reload the page and try again.", "bad-google": "Google sign-in didn’t work. Try again, or use your email.", "use-google": "This account signs in with Google. Use the Google button.", "bad-reset": "That link doesn’t match this email, or it has expired. Ask us for a new one." };
  const WORDS = { new: "Received", emailed: "Total emailed", paid: "Paid", building: "Being built", shipped: "Shipped", done: "Done", cancelled: "Cancelled" };
  const day = t => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const IN_APP = /Instagram|FBAN|FBAV|TikTok|musical_ly|BytedanceWebview|Snapchat|; wv\)/i.test(navigator.userAgent);   // Google refuses to sign people in inside these apps' own browsers
  function mount(el, full) {
    let mode = store.get("bodgeKnown") ? "in" : "up", drawn = "", byMail = false, typed = { ...(store.get("bodgeAccount") || {}) };
    const say = (t, bad) => { const m = el.querySelector(".msg"); if (m) { m.textContent = t; m.classList.toggle("bad", !!bad); } };
    const form = () => {
      const up = mode === "up" && !reset, fresh = up || reset;
      const google = state.google && !reset && !IN_APP;
      if (google && !byMail) return `<h3>${full ? "Sign in or create an account" : "Sign in to order"}</h3><div class="gbox"><div class="gbtn"></div></div><p class="msg" role="status"></p><p class="note">One tap, no password. You stay signed in on this device.</p><p class="note">By making an account you agree to our <a href="#terms" target="_blank">Terms</a> and <a href="#privacy" target="_blank">Privacy Policy</a>. You must be 13 or older.</p><button class="textbtn" type="button" data-mail>Use email instead</button>`;
      return `<h3>${reset ? "Choose a new password" : up ? (full ? "Create your account" : "Create an account to order") : "Welcome back"}</h3>
      ${reset ? "" : `<div class="seg two" role="group" aria-label="Create an account or sign in"><button type="button" data-mode="up" aria-pressed="${up}">New here</button><button type="button" data-mode="in" aria-pressed="${!up}">Sign in</button></div>`}
      <form class="signup" novalidate>${up ? `<label>Name<input name="name" autocomplete="name" maxlength="80" value="${esc(typed.name)}"></label>` : ""}
      <label>Email<input name="email" type="email" inputmode="email" autocomplete="${up ? "email" : "username"}" maxlength="120" value="${esc(typed.email)}"></label>
      <label>${reset ? "New password" : "Password"}<span class="pass"><input name="password" type="password" autocomplete="${fresh ? "new-password" : "current-password"}" maxlength="200"><button type="button" class="textbtn" data-eye aria-label="Show password">Show</button></span>${fresh ? `<small>8 characters or more</small>` : ""}</label>
      <div class="trap" aria-hidden="true"><label>Leave this empty<input name="bx" tabindex="-1" autocomplete="off"></label></div>
      <button class="btn" type="submit">${reset ? "Save and sign in" : up ? "Create account" : "Sign in"}</button></form>
      <p class="msg" role="status"></p>${up ? `<p class="note">You stay signed in on this device. Make an account with a friend’s link and they get 10% off one order.</p><p class="note">By making an account you agree to our <a href="#terms" target="_blank">Terms</a> and <a href="#privacy" target="_blank">Privacy Policy</a>. You must be 13 or older.</p>` : reset ? "" : `<button class="textbtn" type="button" data-forgot>Forgot your password?</button>`}${google ? `<button class="textbtn" type="button" data-mail>Use Google instead</button>` : ""}`;
    };
    const inside = s => {
      const u = s.user, share = (label, cls = "") => `<button class="btn ${cls}" type="button" data-share>${label}</button>`;
      const deal = u.reward ? `<p><strong>You have 10% off your next order.</strong> It comes off in your cart.</p>` : u.friends ? `<p>You’ve used your 10% off. Thanks for sharing.</p>` : `<p>When a friend makes an account with your link, you get 10% off one order.</p>`;
      if (!full) return s.shared ? `<p>Ordering as <strong>${esc(u.name)}</strong>, ${esc(u.email)}</p>${u.reward ? deal : ""}<p class="msg" role="status"></p>` : `<h3>One step left, ${esc(u.name.split(" ")[0])}</h3><p>Share your link with a friend to unlock ordering. When they make an account with it, you get 10% off one order.</p>${share("Share your link")}<p class="msg" role="status"></p>`;
      return `<h3>${esc(u.name)}</h3><p class="who">${esc(u.email)}</p>${u.admin ? `<a class="btn" href="/admin">Users and orders</a>` : ""}
        <div class="block">${deal}${share(s.shared ? "Share your link" : "Share to unlock ordering", s.shared ? "line-btn" : "")}<p class="msg" role="status"></p></div>
        <h3>Your orders</h3>${s.orders.length ? s.orders.map(o => `<div class="past"><div><strong>${o.items.map(i => `${i.qty} x ${esc(i.name)}`).join("<br>")}</strong><small>${day(o.at)} · ${money(o.bill ?? o.total * (100 - o.discount) / 100)}${o.discount ? `, ${o.discount}% off` : ""}${o.ship == null ? " plus shipping" : ""}${o.tax ? `, ${money(o.tax)} of it sales tax` : ""}${o.way ? `<br>${esc(o.way)}` : ""}</small></div><span class="tag">${WORDS[o.status] || "Received"}</span></div>`).join("") : `<p>Nothing yet.</p>`}
        <button class="textbtn" type="button" data-out>Sign out</button>`;
    };
    const draw = force => {
      const now = JSON.stringify([state.status, state.user, full && state.orders, mode, reset, byMail, state.google]); if (now === drawn && !force) return;   // a form being typed in is left alone
      if (state.status === "in") { store.set("bodgeKnown", 1); mode = "in"; typed = { email: state.user.email }; }
      drawn = JSON.stringify([state.status, state.user, full && state.orders, mode, reset, byMail, state.google]);
      el.innerHTML = state.status === "off" ? `<p>Ordering is taking a break. Check back soon.</p>` : state.status === "in" && !reset ? inside(state) : form();
      if (!opened) opened = performance.now();
      if (!force) { el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); }   // a soft change instead of a jump
      const g = el.querySelector(".gbtn"); if (g) { g.useMail = () => { byMail = true; draw(); }; g.signIn = async c => { say("One moment…"); try { await A.google(c); } catch (err) { say(SAID[err.message] || "We couldn’t reach the server. Try again in a moment.", true); } }; slots.observe(g); }
    };
    el.addEventListener("input", e => { if (e.target.name in { name: 1, email: 1 }) typed[e.target.name] = e.target.value; });
    el.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      if ("mail" in b.dataset) { byMail = !byMail; draw(); el.querySelector("[name=name],[name=email]")?.focus(); return; }
      if (b.dataset.mode) { mode = b.dataset.mode; draw(); el.querySelector(`[data-mode=${mode}]`).focus(); return; }
      if ("eye" in b.dataset) { const i = el.querySelector("[name=password]"), show = i.type === "password"; i.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show"; b.setAttribute("aria-label", (show ? "Hide" : "Show") + " password"); return; }
      try {
        if ("share" in b.dataset) { const how = await A.share(); if (how) say(how === "copied" ? "Link copied. Send it to a friend." : "Shared."); }
        if ("out" in b.dataset) { b.disabled = true; await A.signOut(); }
        if ("forgot" in b.dataset) { const m = typed.email || ""; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { say("Type your email first.", true); el.querySelector("[name=email]").focus(); return; } b.disabled = true; await A.forgot(m); say("We got your request. We’ll email you a link to choose a new password."); }
      } catch (err) { console.error(err); b.disabled = false; say("That didn’t work. Try again.", true); }
    });
    el.addEventListener("submit", async e => {
      e.preventDefault(); const f = e.target.elements, btn = e.target.querySelector("[type=submit]"), was = btn.textContent, email = f.email.value.trim(), pw = f.password.value;
      const wrong = (field, t) => { say(t, true); f[field]?.focus(); };
      if (f.name?.tagName === "INPUT" && !f.name.value.trim()) return wrong("name", SAID["bad-name"]);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return wrong("email", SAID["bad-email"]);
      if (!pw) return wrong("password", "Type your password."); if ((reset || mode === "up") && pw.length < 8) return wrong("password", "Use 8 characters or more for your password.");
      btn.disabled = true; btn.textContent = "One moment…"; say("");
      try { if (reset) await A.newPassword(email, pw); else if (mode === "up") await A.signUp(f.name.value, email, pw, f.bx.value); else await A.signIn(email, pw); if (full) el.querySelector("h3")?.scrollIntoView({ block: "nearest" }); }
      catch (err) {
        if (err.message === "have-account") { mode = "in"; typed.email = email; draw(); say(SAID["have-account"]); el.querySelector("[name=password]").focus(); return; }
        btn.disabled = false; btn.textContent = was; say(SAID[err.message] || "We couldn’t reach the server. Try again in a moment.", true); if (/login|password/.test(err.message)) f.password.select();
      }
    });
    listeners.add(() => draw()); draw(true);
  }

  // ---------- the drawer on every page ----------
  const side = document.createElement("aside"); side.id = "acct"; side.className = "cart"; side.inert = true; side.setAttribute("role", "dialog"); side.setAttribute("aria-modal", "true"); side.setAttribute("aria-label", "Account");
  side.innerHTML = `<div class="cart-head"><h2>Account</h2><button class="x" type="button" aria-label="Close account">×</button></div><div class="acct"></div>`;
  const shade = document.createElement("div"); shade.className = "backdrop"; document.body.append(shade, side);
  let from = null; const btn = document.getElementById("accountBtn");
  function openDrawer() { if (side.classList.contains("open")) return; from = document.activeElement; side.inert = false; side.classList.add("open"); shade.classList.add("show"); side.querySelector(".x").focus(); }
  function closeDrawer() { side.inert = true; side.classList.remove("open"); shade.classList.remove("show"); if (location.hash === "#account") history.replaceState(null, "", location.pathname + location.search); from?.focus?.({ preventScroll: true }); }
  side.querySelector(".x").onclick = shade.onclick = closeDrawer; addEventListener("keydown", e => { if (e.key === "Escape" && side.classList.contains("open")) closeDrawer(); });
  // Tab stays inside the drawer. (Switching the whole page off with "inert" froze it for a fifth of a second on slow phones.)
  side.addEventListener("keydown", e => { if (e.key !== "Tab") return; const f = [...side.querySelectorAll("a[href],button,input,iframe")].filter(x => !x.disabled && x.tabIndex >= 0 && x.offsetParent), a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  use(store.get(KEEP)); mount(side.querySelector(".acct"), true);
  if (btn) { btn.onclick = openDrawer; A.onChange(s => { btn.hidden = s.status === "off"; btn.textContent = s.status === "in" ? s.user.name.split(" ")[0].slice(0, 12) : "Sign in"; btn.setAttribute("aria-label", s.status === "in" ? "Your account" : "Sign in or create an account"); }); }
  if (resetting || location.hash === "#account") openDrawer();
  addEventListener("hashchange", () => { if (readReset()) { listeners.forEach(f => f(state)); openDrawer(); } else if (location.hash === "#account") openDrawer(); });
  addEventListener("storage", e => { if (e.key === KEEP) { const d = store.get(KEEP); if (JSON.stringify(d?.user) !== JSON.stringify(state.user)) use(d); } });   // signed in or out in another tab
  refresh();
})();
