// Accounts and share links, with no account service: the account lives in this browser, and the signup is
// emailed to the shop through Formspree. The shop's Mac (BODGE_BUSINESS/order-link) keeps the real list of
// accounts and works out the 15% rewards when it imports orders.
(() => {
  const cfg = window.BODGE || {}, listeners = new Set(), KEY = "bodgeAccount";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } };
  const state = { status: cfg.orderEndpoint ? "out" : "off", user: null, shared: false, link: "" };
  const set = patch => { Object.assign(state, patch); listeners.forEach(f => f(state)); };
  const linkFor = code => `${location.origin}${location.pathname.replace(/index\.html$/, "")}?ref=${code}`;
  const use = a => set(a ? { status: "in", user: { name: a.name, email: a.email, code: a.code }, shared: !!a.shared, link: linkFor(a.code) } : { status: cfg.orderEndpoint ? "out" : "off", user: null, shared: false, link: "" });

  // A friend's link looks like https://site/?ref=THEIRCODE. Remember it until this person makes an account.
  const ref = new URLSearchParams(location.search).get("ref");
  try { if (ref && /^[A-Z2-9]{8}$/.test(ref)) localStorage.setItem("bodgeRef", ref); } catch {}
  const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  // The shop's Mac reads this block from the email. Plain text in base64, so email programs can't mangle it.
  const pack = o => "BODGE1:" + btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), c => String.fromCharCode(c)).join("")) + ":END";
  async function send(subject, fields, data) {
    const f = new FormData();
    for (const [k, v] of Object.entries(fields)) f.append(k, v);
    f.append("_subject", subject); f.append("bodge_data", pack(data));
    const r = await fetch(cfg.orderEndpoint, { method: "POST", body: f, headers: { Accept: "application/json" } });
    if (!r.ok) throw Error("send failed " + r.status);
  }
  const save = a => { localStorage.setItem(KEY, JSON.stringify(a)); use(a); };

  window.BodgeAccount = {
    state, onChange: f => { listeners.add(f); f(state); },
    pack,
    /** Makes an account, or with `code`, brings back one made on another device. */
    async signUp(name, email, code) {
      name = String(name || "").trim().slice(0, 80); email = String(email || "").trim().slice(0, 120);
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("bad-input");
      if (code) {
        code = code.trim().toUpperCase();
        if (!/^[A-Z2-9]{8}$/.test(code)) throw Error("bad-code");
        return save({ name, email, code, shared: true });
      }
      const a = { name, email, code: newCode(), shared: false }, by = (() => { try { return localStorage.getItem("bodgeRef"); } catch { return null; } })();
      await send("Bodge signup", { name, email }, { v: 1, kind: "signup", code: a.code, ref: by && by !== a.code ? by : null, name, email, at: new Date().toISOString() });
      try { localStorage.removeItem("bodgeRef"); } catch {}
      save(a);
    },
    signOut() { localStorage.removeItem(KEY); use(null); },
    /** Opens the phone's share sheet, or copies the link. Returns "shared", "copied" or null if they backed out. */
    async share() {
      let how = "shared";
      if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share({ title: "Bodge", text: "Simple hardware, cheap. Here's my link:", url: state.link }); } catch (e) { if (e.name === "AbortError") return null; throw e; } }
      else { await navigator.clipboard.writeText(state.link); how = "copied"; }
      const a = load(); if (a && !a.shared) save({ ...a, shared: true });
      return how;
    },
    /** Emails the order to the shop. Throws if it didn't go through. */
    async order(fields, data) {
      const id = Date.now().toString(36) + newCode().toLowerCase();
      await send(fields._subject, { ...fields, email: state.user.email, order_id: id }, { v: 1, kind: "order", id, code: state.user.code, email: state.user.email, at: new Date().toISOString(), ...data });
      return id;
    },
  };
  use(load());
})();
