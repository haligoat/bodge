// The account server: a Cloudflare Pages Function with a D1 database bound as DB. Everything under /api/ lands here.
// Passwords never arrive: the browser sends a key made from the password (see account.js), and only a salted hash of that is kept.
// The shop's own account is the one row with admin = 1. Nothing here can set that: it is put in the database by hand (accounts/owner.mjs).
// The same price list and shipping rates the pages use, so the server can check every total itself. shim.js must stay first.
import "../../shim.js";
import "../../tiles.js";
import "../../config.js";
import "../../shipping.js";

// Google sign-in: paste the client ID here (it is public, it ends in .apps.googleusercontent.com). Empty: the Google button stays hidden.
const GOOGLE = "";
const DAY = 864e5, YEAR = 365 * DAY, COOKIE = "__Host-bodge";
const STATUS = ["new", "emailed", "building", "shipped", "done", "paid", "cancelled"];   // the order they show in on /admin: customers pay last
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, inbox TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, ref TEXT, shared INTEGER NOT NULL DEFAULT 0, admin INTEGER NOT NULL DEFAULT 0, bot INTEGER NOT NULL DEFAULT 0, why TEXT NOT NULL DEFAULT '', net TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, seen INTEGER NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS one_admin ON users (admin) WHERE admin = 1`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user INTEGER NOT NULL, renewed INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, user INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS google (sub TEXT PRIMARY KEY, user INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user INTEGER NOT NULL, code TEXT NOT NULL, email TEXT NOT NULL, at INTEGER NOT NULL, name TEXT NOT NULL, address TEXT NOT NULL, notes TEXT NOT NULL, total REAL NOT NULL, items TEXT NOT NULL, discount INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'new')`,
  `CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, percent INTEGER NOT NULL, most INTEGER NOT NULL DEFAULT 0, ends INTEGER NOT NULL DEFAULT 0, live INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS uses (ord TEXT PRIMARY KEY, code TEXT NOT NULL, user INTEGER NOT NULL)`, `CREATE INDEX IF NOT EXISTS uses_code ON uses (code, user)`,
  `CREATE TABLE IF NOT EXISTS tries (k TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS removed (at INTEGER NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, why TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS keys (name TEXT PRIMARY KEY, hash TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS tries_k ON tries (k, at)`, `CREATE INDEX IF NOT EXISTS users_ref ON users (ref)`, `CREATE INDEX IF NOT EXISTS users_net ON users (net, created)`, `CREATE INDEX IF NOT EXISTS orders_user ON orders (user)`,
];
const ready = new WeakMap();
const setup = db => { if (!ready.has(db)) ready.set(db, db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { ready.delete(db); throw e; })); return ready.get(db); };

class Stop extends Error { constructor(status, error) { super(error); this.status = status; } }
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const letters = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length); return d === 0; };
const text = (v, max) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/g, "").trim().slice(0, max);
const mail = v => { const e = text(v, 120).toLowerCase(); if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e)) throw new Stop(400, "bad-email"); return e; };
const keyOf = v => { if (!/^[0-9a-f]{64}$/.test(v)) throw new Stop(400, "bad-password"); return v; };

/** The inbox an address really delivers to, so one person can't make many accounts with aliases. account.js has the same function: keep them equal. */
export function inboxOf(email) {
  let [, a, d] = email.trim().toLowerCase().match(/^(.*)@(.*)$/) || [, email, ""];
  d = { "googlemail.com": "gmail.com", "protonmail.com": "proton.me", "pm.me": "proton.me", "me.com": "icloud.com", "mac.com": "icloud.com" }[d] || d;
  a = a.split("+")[0];
  if (d === "gmail.com") a = a.replace(/\./g, "");
  if (d === "proton.me") a = a.replace(/[._-]/g, "");
  if (/^(yahoo\.|ymail\.com|rocketmail\.com)/.test(d)) a = a.split("-")[0];
  return a + "@" + d;
}

// ---------- what an order may hold ----------
// Only known fields, checked one by one, are kept. The same limits as order-link/orders.mjs, so any order taken here can be imported on the Mac.
const between = (v, lo, hi) => { if (typeof v !== "number" || !(v >= lo && v <= hi)) throw new Stop(400, "bad-order"); return Math.round(v * 1000) / 1000; };
const short = v => (typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);
function boardOf(b) {
  if (typeof b !== "object" || !Array.isArray(b.layout) || !b.layout.length) throw new Stop(400, "bad-order");
  if (b.layout.length > 150) throw new Stop(400, "too-many-keys");
  const tiles = b.tiles == null ? null : b.tiles; if (tiles && !(Array.isArray(tiles) && tiles.length && tiles.length <= 12 && tiles.every(t => typeof t === "string" && /^[A-Z0-9]{1,3}$/.test(t)))) throw new Stop(400, "bad-order");
  if (b.hot != null && typeof b.hot !== "boolean") throw new Stop(400, "bad-order");   // hot-swap sockets
  const layout = b.layout.map(i => {
    if (!i || (i.t !== "k" && i.t !== "e")) throw new Stop(400, "bad-order");
    const r = { t: i.t, x: between(i.x, 0, 40), y: between(i.y, 0, 20), w: between(i.w, .5, 8), h: between(i.h, .5, 8) };
    if (short(i.sw)) r.sw = i.sw; if (typeof i.txt === "string") { r.txt = text(i.txt, 20); if (typeof i.was === "string") r.was = text(i.was, 20); }
    return r;
  });
  return { ...(b.name ? { name: text(b.name, 80) } : {}), keycaps: short(b.keycaps) || "none", switch: short(b.switch), ...(b.hot && layout.some(i => i.t === "k") ? { hot: true } : {}), ...(tiles ? { tiles } : {}), layout };
}
/** The switches we have already bought, from the "have:<id>" rows /admin writes in the keys table. */
const haveOf = rows => { const ids = rows.map(r => r.name.slice(5)); return window.BODGE.build.switches.map(s => s.id).filter(id => ids.includes(id)); };
/** Checks a cart against our own prices. The browser's prices only have to match: if they don't, its page is out of date (or someone edited it). */
function cartOf(l, total, address, have) {
  if (!Array.isArray(l) || !l.length || l.length > 32) throw new Stop(400, "bad-order");
  const near = (a, b) => typeof a === "number" && Math.abs(a - b) < .001, changed = new Stop(409, "price-changed"), builds = [], keys = l.map(i => text(i?.key, 80));
  const items = l.filter((i, n) => !window.bodgeIsShip(keys[n]) && !window.bodgeIsTax(keys[n])).map(i => {
    const key = text(i?.key, 80), qty = i?.qty; if (!key.startsWith("build:") || !Number.isInteger(qty) || !i.build) throw new Stop(400, "bad-order"); between(qty, 1, 99);
    const build = { ...boardOf(i.build), ...(have.length ? { have } : {}) }; if (build.tiles && !window.bodgeTilesFit(build.tiles, build.layout)) throw new Stop(400, "bad-order");
    const line = window.bodgeLine(build, qty); if (!near(i.price, line.total) || (qty > 1 && !near(i.sum ?? i.price * qty, line.sum))) throw changed;
    builds.push({ layout: build.layout, qty }); return { key, qty, name: window.bodgeName(build), price: line.total, ...(Math.abs(line.sum - line.total * qty) > .001 ? { sum: line.sum } : {}), build };
  });
  const ships = l.filter((i, n) => window.bodgeIsShip(keys[n])); if (!items.length) throw new Stop(400, "bad-order"); if (ships.length !== 1) throw changed;
  const [, id, zip] = ships[0].key.split(":"), way = window.bodgeShip(zip, builds)?.options.find(o => o.id === id); if (!way || (id !== "local" && !address.includes(zip))) throw new Stop(400, "bad-address");
  const goods = items.reduce((s, i) => s + (i.sum ?? i.price * i.qty), 0); if (!near(ships[0].price, way.price) || !near(total, Math.round((goods + way.price) * 100) / 100)) throw changed;
  const tax = window.bodgeTax(zip, id, window.bodgeParcel(builds).boxes), taxes = keys.filter(window.bodgeIsTax); if (taxes.length !== (tax ? 1 : 0) || (tax && taxes[0] !== tax.key)) throw changed;
  return [...items, { key: way.key, qty: 1, name: `${way.name}${id === "local" ? "" : " to " + zip}`, price: way.price }, ...(tax ? [tax] : [])];
}
/** What the customer pays in the end. Older orders have no shipping line: it was added by email. */
const billOf = o => { const ship = o.items.find(i => window.bodgeIsShip(i?.key))?.price, tax = o.items.find(i => window.bodgeIsTax(i?.key))?.key, goods = o.total - (ship || 0); return { ship: ship ?? null, tax: window.bodgeTaxDue(goods, o.discount, tax), bill: window.bodgeBill(goods, o.discount, ship, tax) }; };

// ---------- Discord ----------
/** Tells the shop's Discord server what happened. The address is a secret set in Cloudflare (DISCORD_WEBHOOK), never written here: this file is public. Without it nothing is sent.
 *  Never put a customer's name, email, address, ZIP code, notes or key labels in a message: everyone in the channel can read it. */
async function toDiscord(hook, title, lines, color, tag) {
  if (!/^https:\/\/(\w+\.)?discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(hook || "")) { if (hook) console.error("DISCORD_WEBHOOK is not a Discord webhook address"); return; }
  const body = JSON.stringify({ username: "Bodge", ...(tag ? { content: `<@${tag}> it’s your turn: this order needs to be purchased.` } : {}), allowed_mentions: { parse: [], ...(tag ? { users: [tag] } : {}) }, embeds: [{ title, description: lines.filter(l => l || l === "").join("\n").slice(0, 3500), color }] });
  try {
    for (let n = 0; n < 2; n++) {
      const r = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body, signal: AbortSignal.timeout(5000) }); if (r.ok) return;
      console.error("Discord said " + r.status); if (r.status !== 429 && r.status < 500) return;
      if (!n) await new Promise(go => setTimeout(go, 2000));
    }
  } catch (e) { console.error("Discord: " + e.name); }   // the name only: a message could hold the secret address
}
const RED = 0xe5231b, GREY = 0x8a8a8a, usd = n => "$" + n.toFixed(2);
/** Our own name for a build: the one it came with can be typed by the customer. */
const plainName = b => { const c = b.tiles && window.BODGE_TILES.combos.find(c => c.parts.map(p => p.tile).sort().join() === [...b.tiles].sort().join()); return window.bodgeName({ ...b, name: c ? c.name + " keyboard" : "Macropad" }); };
/** What was ordered and what it comes to, without anything about the customer. */
const orderLines = o => {
  const { bill } = billOf(o), way = o.items.find(i => window.bodgeIsShip(i?.key)), goods = o.items.filter(i => i && !window.bodgeIsShip(i.key) && !window.bodgeIsTax(i.key));
  return [...goods.map(i => `${i.qty} × ${plainName(i.build)}`), way && "Delivery: " + ({ local: "meet-up", ground: "USPS Ground Advantage", priority: "USPS Priority Mail" }[way.key.split(":")[1]] || "shipping"), o.discount && `Discount: ${o.discount}%`, `**Total: ${usd(bill)}**`, `Order ${o.id}`];
};

/** What has to be bought for an order. Prints, wire and shipping boxes are left out: we have those. */
const buyLines = o => {
  const boards = new Map(), switches = new Map(), had = new Set(o.items.flatMap(i => i?.build?.have || [])), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n); let own = 0, sockets = 0, usbc = 0, knobs = 0, diodes = 0;
  for (const { qty, build: b } of o.items.filter(i => i?.build)) {
    const pr = window.bodgePrice(b.layout, b.keycaps, b.switch, b.tiles || undefined);
    if (b.tiles) for (const t of ["P", ...b.tiles]) add(boards, b.hot && window.BODGE_TILES.tiles.find(x => x.id === t)?.keys.some(q => !q.encoder) ? t + " hot-swap" : t, qty); else own++;
    for (const k of b.layout) if (k.t === "k") add(switches, window.bodgeSwitch(k.sw || b.switch), qty);
    if (b.hot) sockets += pr.k * qty;
    usbc += qty; knobs += pr.e * qty; if (pr.parts?.diodes) diodes += (pr.k + (b.tiles ? 3 * pr.e : 0)) * qty;
  }
  return ["", "**Needs to be purchased**", boards.size && `• Boards: ${[...boards].map(([t, n]) => t + (n > 1 ? " × " + n : "")).join(", ")} (use spares first)`, own && `• ${own} custom board design${own > 1 ? "s" : ""} from JLCPCB`, sockets && `• ${sockets} × Kailh MX hot-swap socket (online, not at Micro Center)`,
    ...[...switches].map(([w, n]) => `• ${n} × ${w.name} switches (${had.has(w.id) ? "already bought, count them first: " : ""}${Math.ceil(n / (w.pack || 45))} pack${n > (w.pack || 45) ? "s" : ""} of ${w.pack || 45}, ${w.store || "Micro Center"})`), `• ${usbc} × USB-C controller`, knobs && `• ${knobs} × knob`, diodes && `• ${diodes} × diode`].filter(l => l || l === "");
};

// ---------- Google ----------
let certs = { at: 0, keys: [] };
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)), part = s => JSON.parse(new TextDecoder().decode(b64(s)));
/** Checks that Google really signed this, for this site, just now, for an email it has confirmed. */
async function fromGoogle(token, client) {
  const no = new Stop(401, "bad-google"), [h, p, s] = typeof token === "string" && token.length < 5000 ? token.split(".") : []; if (!client || !s) throw no;
  let head, d, sig; try { head = part(h); d = part(p); sig = b64(s); } catch { throw no; }
  if (head.alg !== "RS256") throw no;
  if (!certs.keys.some(k => k.kid === head.kid) && Date.now() - certs.at > 6e4 || Date.now() - certs.at > 36e5) certs = { at: Date.now(), keys: (await (await fetch("https://www.googleapis.com/oauth2/v3/certs", { signal: AbortSignal.timeout(4000) })).json()).keys };
  const jwk = certs.keys.find(k => k.kid === head.kid); if (!jwk) throw no;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]), now = Date.now() / 1000;
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, new TextEncoder().encode(h + "." + p))) throw no;
  if (d.aud !== client || !["accounts.google.com", "https://accounts.google.com"].includes(d.iss) || !(d.exp > now - 60) || !(d.iat < now + 60) || d.email_verified !== true || !d.sub) throw no;
  return d;
}

// ---------- bots ----------
const THROWAWAY = /(^|\.)(mailinator\.com|guerrillamail\.(com|net|org|biz|de|info)|guerrillamailblock\.com|sharklasers\.com|grr\.la|10minutemail\.(com|net)|temp-mail\.(org|io)|tempmail\.(com|net|dev|plus)|tempmailo\.com|tempail\.com|throwawaymail\.com|yopmail\.(com|net|fr)|trashmail\.(com|de|net)|getnada\.com|nada\.email|dispostable\.com|maildrop\.cc|mailnesia\.com|mintemail\.com|fakeinbox\.com|emailondeck\.com|moakt\.(com|cc)|mohmal\.com|spamgourmet\.com|mailcatch\.com|discard\.email|burnermail\.io|inboxkitten\.com|mail\.tm|1secmail\.(com|net|org)|tmpmail\.(org|net)|minuteinbox\.com|dropmail\.me|33mail\.com)$/;
/** Can this domain get email at all? Only the domain is looked up. If the lookup itself fails, the answer is yes. */
async function getsMail(domain) {
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?type=MX&name=${encodeURIComponent(domain)}`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(2500) }), d = await r.json();
    if (d.Status === 3) return false;                                       // no such domain
    const mx = (d.Answer || []).filter(a => a.type === 15).map(a => a.data.trim());
    return !(mx.length && mx.every(m => /^\d+\s+\.$/.test(m)));              // "0 ." means: we take no email
  } catch { return true; }
}
/** Small hints that add up. Two points or more: flagged, and removed after a day unless they order or the shop says they are real. */
function hints(form, name, near) {
  const w = [];
  if (!(form.ms >= 2500)) w.push([1, "filled in too fast"]);
  if (!(form.moves >= 3)) w.push([1, "no typing or clicks"]);
  if (near >= 3) w.push([1, `${near + 1} sign-ups from one network in a day`]);
  if (/https?:|www\.|\.(com|ru|xyz|top|click)\b|[<>{}[\]]/i.test(name)) w.push([2, "a link or code as a name"]);
  if (/[bcdfghjklmnpqrstvwxz]{7}/i.test(name) || /[a-z][A-Z][a-z]*[A-Z][a-z]*[A-Z]/.test(name)) w.push([1, "a random-looking name"]);
  return { bot: w.reduce((s, x) => s + x[0], 0), why: w.map(x => x[1]).join(", ") };
}
// ---------- discount codes ----------
const CODE = /^[A-Z0-9-]{3,20}$/, tidy = v => (typeof v === "string" ? v : "").toUpperCase().replace(/\s/g, "");
// Cancelled orders give the code back. ?1 code, ?2 customer, ?3 now.
const COUNTED = "SELECT 1 FROM uses x JOIN orders o ON o.id = x.ord WHERE x.code = c.code AND o.status <> 'cancelled'";
const USABLE = `c.code = ?1 AND c.live = 1 AND (c.ends = 0 OR c.ends > ?3) AND (c.most = 0 OR (SELECT COUNT(*) FROM (${COUNTED})) < c.most) AND NOT EXISTS (${COUNTED} AND x.user = ?2)`;
// The friend reward: a real friend joined, and no order has used it yet. Orders with a code don't use it up.
const SPENT = "o.discount > 0 AND o.status <> 'cancelled' AND NOT EXISTS (SELECT 1 FROM uses x WHERE x.ord = o.id)";
const FLAGGED = "bot >= 2 AND admin = 0", REAL = "bot < 2";

export async function onRequest(ctx) {
  const { request, env } = ctx;
  const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  const reply = (o, status = 200) => new Response(JSON.stringify(o), { status, headers });
  try {
    const db = env.DB, client = env.GOOGLE_CLIENT_ID || GOOGLE; if (!db) throw new Stop(503, "no-database");
    await setup(db);
    // Every version ever published keeps an address like 1a2b3c4d.bodge.pages.dev. Only the real one may use the customer database.
    if (/^[^.]+\.[^.]+\.pages\.dev$/.test(new URL(request.url).hostname)) throw new Stop(410, "old-version");
    const url = new URL(request.url), now = Date.now(), ip = request.headers.get("cf-connecting-ip") || "local", net = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
    const q = (sql, ...a) => db.prepare(sql).bind(...a);
    const route = request.method + " " + url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
    // Sent after the answer, so a slow or broken Discord never holds up or loses an order.
    const tell = (title, color, lines, tag = () => null) => { if (!env.DISCORD_WEBHOOK) return; const p = (async () => toDiscord(env.DISCORD_WEBHOOK, title, await lines(), color, await tag()))().catch(e => console.error("Discord: " + e.name)); ctx.waitUntil?.(p); };
    const joined = () => tell("New sign-up", GREY, async () => [`${(await q(`SELECT COUNT(*) AS n FROM users WHERE admin = 0 AND ${REAL}`).first()).n} customers so far`]);
    /** Whose turn it is to buy the parts: the people in DISCORD_BUYERS (Discord user IDs, separated by commas) take turns. The count sits in the keys table, in one step, so two orders at once don't get the same person. */
    const have = async () => haveOf((await q("SELECT name FROM keys WHERE name LIKE 'have:%'").all()).results);
    const buyer = async order => {
      const ids = (env.DISCORD_BUYERS || "").split(",").map(x => x.trim()).filter(x => /^\d{15,21}$/.test(x)); if (!ids.length) return null;
      const { used } = await q("INSERT INTO keys (name, hash, created, used) VALUES ('buyer', '', ?, 1) ON CONFLICT (name) DO UPDATE SET used = used + 1 RETURNING used", now).first(), id = ids[(used - 1) % ids.length];
      // Kept as a "to:<order>" row, so that person's Mac can find the orders that are theirs (order-link/mine.mjs).
      await q("INSERT INTO keys (name, hash, created) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", "to:" + order, id, now).run().catch(e => console.error("Buyer not saved: " + e.name)); return id;
    };
    let body = {};
    if (request.method === "POST") {
      // Only this site's own pages may change anything.
      if (request.headers.get("origin") !== url.origin || !(request.headers.get("content-type") || "").startsWith("application/json")) throw new Stop(403, "wrong-site");
      const raw = await request.text(); if (raw.length > 300000) throw new Stop(413, "too-big");
      try { body = JSON.parse(raw) || {}; } catch { throw new Stop(400, "bad-json"); }
    } else if (request.method !== "GET") throw new Stop(405, "bad-method");

    // ---------- who is asking ----------
    const setCookie = (v, age) => headers.append("set-cookie", `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`);
    const token = (request.headers.get("cookie") || "").match(/(?:^|;\s*)__Host-bodge=([0-9a-f]{64})/)?.[1];
    let me = null;
    if (token) {
      const t = await sha(token);
      me = await q("SELECT u.*, s.renewed FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?", t, now).first();
      if (me && now - me.renewed > DAY) {   // every visit pushes the sign-out date back a year
        await db.batch([q("UPDATE sessions SET renewed = ?, expires = ? WHERE token = ?", now, now + YEAR, t), q("UPDATE users SET seen = ? WHERE id = ?", now, me.id)]);
        setCookie(token, YEAR / 1000);
      }
    }
    const signIn = async id => { const t = random(32); await db.batch([q("INSERT INTO sessions (token, user, renewed, expires) VALUES (?, ?, ?, ?)", await sha(t), id, now, now + YEAR), q("UPDATE users SET seen = ? WHERE id = ?", now, id), q("DELETE FROM sessions WHERE expires < ?1 OR (user = ?2 AND token NOT IN (SELECT token FROM sessions WHERE user = ?2 ORDER BY renewed DESC, rowid DESC LIMIT 20))", now, id)]); setCookie(t, YEAR / 1000); };
    const user = () => { if (!me) throw new Stop(401, "signed-out"); return me; };
    const admin = () => { if (!user().admin) throw new Stop(403, "not-admin"); return me; };
    /** Stops guessing and flooding: at most `max` tries per key in the given minutes. */
    const limit = async (k, max, mins) => {
      // Counted and written down in one step, so a burst of tries at the same moment can't slip through.
      const [, r] = await db.batch([q("DELETE FROM tries WHERE at < ?", now - DAY), q("INSERT INTO tries (k, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM tries WHERE k = ?1 AND at > ?3) < ?4 RETURNING k", k, now, now - mins * 6e4, max)]);
      if (!r.results.length) throw new Stop(429, "slow-down");
    };
    const drop = (id, why) => [q("INSERT INTO removed (at, name, email, why) SELECT ?, name, email, ? FROM users WHERE id = ?", now, why, id), q("DELETE FROM sessions WHERE user = ?", id), q("DELETE FROM resets WHERE user = ?", id), q("DELETE FROM google WHERE user = ?", id), q("DELETE FROM users WHERE id = ? AND admin = 0", id)];
    /** Clears out flagged accounts that are a day old and never ordered. */
    const sweep = async () => {
      const { results } = await q(`SELECT id, why FROM users u WHERE ${FLAGGED} AND created < ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user = u.id) LIMIT 10`, now - DAY).all();
      await db.batch([...results.flatMap(r => drop(r.id, "bot: " + r.why)), q("DELETE FROM removed WHERE at < ?", now - 30 * DAY), q("UPDATE users SET net = '' WHERE net <> '' AND created < ?", now - DAY)]);
    };
    const who = async id => {
      const u = await q(`SELECT u.*, (SELECT COUNT(*) FROM users f WHERE f.ref = u.code AND f.${REAL}) AS friends, (SELECT COUNT(*) FROM orders o WHERE o.user = u.id AND ${SPENT}) AS used FROM users u WHERE u.id = ?`, id).first();
      const { results } = await q("SELECT id, at, name, address, total, items, discount, status, (SELECT code FROM uses WHERE ord = orders.id) AS promo FROM orders WHERE user = ? ORDER BY at DESC LIMIT 30", id).all();
      return { user: { name: u.name, email: u.email, code: u.code, shared: !!u.shared, admin: !!u.admin, friends: u.friends, reward: u.friends > 0 && !u.used }, last: results[0] ? { name: results[0].name, address: results[0].address } : null,
        orders: results.map(o => { const items = JSON.parse(o.items).filter(Boolean); return { id: o.id, at: o.at, total: o.total, ...billOf({ ...o, items }), discount: o.discount, promo: o.promo, status: o.status, way: items.find(i => window.bodgeIsShip(i?.key))?.name || null, items: items.filter(i => !window.bodgeIsShip(i?.key) && !window.bodgeIsTax(i?.key)).map(i => ({ name: i.name, qty: i.qty })) }; }) };
    };

    /** The percent a code gives this customer, or a refusal saying why not. */
    const check = async code => {
      const c = CODE.test(code) && await q(`SELECT c.*, (SELECT COUNT(*) FROM (${COUNTED})) AS n, EXISTS (${COUNTED} AND x.user = ?2) AS mine FROM codes c WHERE c.code = ?1`, code, me.id).first();
      if (!c || !c.live) throw new Stop(400, "no-code"); if (c.ends && c.ends <= now) throw new Stop(400, "code-over"); if (c.mine) throw new Stop(400, "code-used"); if (c.most && c.n >= c.most) throw new Stop(400, "code-gone");
      if (c.percent <= 10 && (await who(me.id)).user.reward) throw new Stop(400, "code-smaller");
      return c.percent;
    };
    const copy = async () => {
      const r = await db.batch([q("SELECT id, code, name, email, inbox, ref, shared, admin, bot, why, created, seen FROM users ORDER BY id"), q("SELECT * FROM orders ORDER BY at, id"), q("SELECT * FROM codes ORDER BY code"), q("SELECT * FROM uses ORDER BY ord"), q("SELECT * FROM google ORDER BY sub"), q("SELECT * FROM removed ORDER BY at")]);
      return { kind: "bodge-backup", v: 1, at: new Date(now).toISOString(), users: r[0].results, orders: r[1].results, codes: r[2].results, uses: r[3].results, google: r[4].results, removed: r[5].results };
    };
    switch (route) {
      case "GET me": return reply({ ...(me ? await who(me.id) : { user: null }), google: client || null, have: await have() });

      case "POST signup": {
        const name = text(body.name, 80), email = mail(body.email), inbox = inboxOf(email), key = keyOf(body.key); if (!name) throw new Stop(400, "bad-name");
        await limit("in:" + net, 40, 15);
        const old = await q("SELECT * FROM users WHERE inbox = ?", inbox).first();
        if (old) {   // already a customer: the right password just signs them in
          await limit(`in:${net}:${inbox}`, 8, 15);
          if (client && old.hash === "google") throw new Stop(401, "use-google");
          if (!same(await sha(old.salt + key), old.hash)) throw new Stop(409, "have-account");
          await signIn(old.id); return reply(await who(old.id));
        }
        await limit("new:" + net, 30, 60);
        if (body.website || body.auto) throw new Stop(400, "bot");          // filled the box people can't see, or a browser driven by a script
        const domain = email.split("@")[1]; if (THROWAWAY.test(domain)) throw new Stop(400, "throwaway-email");
        if (!env.LOCAL && !(await getsMail(domain))) throw new Stop(400, "no-such-email");
        await sweep();
        const near = (await q("SELECT COUNT(*) AS n FROM users WHERE net = ? AND created > ?", net, now - DAY).first()).n, { bot, why } = hints(body, name, near);
        const salt = random(16), ref = /^[A-Z2-9]{8}$/.test(body.ref) ? (await q("SELECT code FROM users WHERE code = ?", body.ref).first())?.code ?? null : null;
        const r = await q("INSERT INTO users (code, name, email, inbox, salt, hash, ref, bot, why, net, created, seen) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id", letters(8), name, email, inbox, salt, await sha(salt + key), ref, bot, why, net, now, now).first();
        if (!r) throw new Stop(409, "have-account");
        if (bot < 2) joined(); await signIn(r.id); return reply({ ...(await who(r.id)), created: bot < 2, ref });   // "created" makes the browser email the shop: not for bots
      }
      case "POST google": {
        await limit("in:" + net, 60, 15);
        const g = await fromGoogle(body.credential, client), email = mail(g.email), inbox = inboxOf(email);
        const known = await q("SELECT u.id FROM google g JOIN users u ON u.id = g.user WHERE g.sub = ?", g.sub).first();
        if (known) { await signIn(known.id); return reply(await who(known.id)); }
        const old = await q("SELECT id, email FROM users WHERE inbox = ?", inbox).first();
        if (old) {
          // Google has confirmed this inbox; the password account never was. So it becomes theirs, and any password or sign-in made before stops working.
          if (old.email !== email && !inbox.endsWith("@gmail.com")) throw new Stop(409, "have-account");
          await db.batch([q("UPDATE users SET salt = 'google', hash = 'google', bot = 0, why = '' WHERE id = ?", old.id), q("DELETE FROM sessions WHERE user = ?", old.id), q("DELETE FROM resets WHERE user = ?", old.id), q("DELETE FROM google WHERE user = ?", old.id), q("INSERT INTO google (sub, user) VALUES (?, ?)", g.sub, old.id)]);
          await signIn(old.id); return reply(await who(old.id));
        }
        await limit("new:" + net, 30, 60); if (THROWAWAY.test(email.split("@")[1])) throw new Stop(400, "throwaway-email");
        const ref = /^[A-Z2-9]{8}$/.test(body.ref) ? (await q("SELECT code FROM users WHERE code = ?", body.ref).first())?.code ?? null : null;
        const r = await q("INSERT INTO users (code, name, email, inbox, salt, hash, ref, net, created, seen) VALUES (?, ?, ?, ?, 'google', 'google', ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id", letters(8), text(g.name, 80) || email.split("@")[0], email, inbox, ref, net, now, now).first();
        if (!r) throw new Stop(409, "have-account");
        await q("INSERT INTO google (sub, user) VALUES (?, ?)", g.sub, r.id).run();
        joined(); await signIn(r.id); return reply({ ...(await who(r.id)), created: true, ref });
      }
      case "POST signin": {
        const inbox = inboxOf(mail(body.email)), key = keyOf(body.key);
        await limit("in:" + net, 40, 15); await limit(`in:${net}:${inbox}`, 8, 15); await limit("to:" + inbox, 60, 60);
        const u = await q("SELECT * FROM users WHERE inbox = ?", inbox).first();
        if (client && u?.hash === "google") throw new Stop(401, "use-google");
        if (!same(await sha((u?.salt || "none") + key), u?.hash || "0".repeat(64))) throw new Stop(401, "wrong-login");
        await signIn(u.id); return reply(await who(u.id));
      }
      case "POST signout": if (token) await q("DELETE FROM sessions WHERE token = ?", await sha(token)).run(); setCookie("", 0); return reply({ user: null });
      case "POST reset": {   // the link the shop sends someone who forgot their password
        await limit("reset:" + net, 20, 60);
        const key = keyOf(body.key), inbox = inboxOf(mail(body.email)), t = await sha(text(body.token, 64));
        const r = await q("SELECT r.user FROM resets r JOIN users u ON u.id = r.user WHERE r.token = ? AND r.expires > ? AND u.inbox = ?", t, now, inbox).first(); if (!r) throw new Stop(400, "bad-reset");
        const salt = random(16);
        await db.batch([q("UPDATE users SET salt = ?, hash = ? WHERE id = ?", salt, await sha(salt + key), r.user), q("DELETE FROM resets WHERE user = ?", r.user), q("DELETE FROM sessions WHERE user = ?", r.user)]);
        await signIn(r.user); return reply(await who(r.user));
      }
      case "POST shared": await q("UPDATE users SET shared = 1 WHERE id = ?", user().id).run(); return reply(await who(me.id));

      case "POST code": { user(); await limit("code:" + me.id, 20, 15); const code = tidy(body.promo); return reply({ promo: code, percent: await check(code) }); }

      case "POST order": {
        if (!user().shared) throw new Stop(403, "share-first");
        const name = text(body.name, 80), address = text(body.address, 500), notes = text(body.notes, 2000), total = Math.round(body.total * 100) / 100;
        if (!name || !address || typeof body.total !== "number" || !(total >= 0 && total < 1e6)) throw new Stop(400, "bad-order");
        const items = JSON.stringify(cartOf(body.items, total, address, await have()));
        // Sent twice, by a double tap or a lost connection: the first one counts.
        const twin = await q("SELECT id, at FROM orders WHERE user = ? AND at > ? AND items = ? AND address = ? AND notes = ? AND total = ? AND status <> 'cancelled' AND COALESCE((SELECT code FROM uses WHERE ord = orders.id), '') = ?", me.id, now - 10 * 6e4, items, address, notes, total, tidy(body.promo)).first();
        if (twin) return reply({ ...(await who(me.id)), id: twin.id, at: new Date(twin.at).toISOString(), again: true });
        await limit("order:" + me.id, 10, 60);
        const id = now.toString(36) + letters(8).toLowerCase(), promo = tidy(body.promo); if (promo) await check(promo);
        // 10% off once per account, after a real friend has joined. Worked out inside the insert, so two orders at once can't both get it.
        // A code is claimed first, in the same step, so the last use can't go to two people. If someone else got it, no order is made.
        await db.batch([q(`INSERT INTO uses (ord, code, user) SELECT ?4, c.code, ?2 FROM codes c WHERE ${USABLE}`, promo, me.id, now, id), q(`INSERT INTO orders (id, user, code, email, at, name, address, notes, total, items, discount) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
          CASE WHEN ?11 <> '' THEN (SELECT percent FROM codes WHERE code = ?11) WHEN EXISTS (SELECT 1 FROM users WHERE ref = ?3 AND ${REAL}) AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user = ?2 AND ${SPENT}) THEN 10 ELSE 0 END
          WHERE ?11 = '' OR EXISTS (SELECT 1 FROM uses WHERE ord = ?1)`,
          id, me.id, me.code, me.email, now, name, address, notes, total, items, promo)]);
        if (promo && !await q("SELECT 1 AS y FROM orders WHERE id = ?", id).first()) throw new Stop(400, "code-gone");
        tell("New order", RED, async () => { const o = { id, at: now, total, discount: (await q("SELECT discount FROM orders WHERE id = ?", id).first()).discount, items: JSON.parse(items) }; return [...orderLines(o), ...buyLines(o)]; }, () => buyer(id));
        return reply({ ...(await who(me.id)), id, at: new Date(now).toISOString() });
      }

      // ---------- backups ----------
      // Everything except passwords and sign-ins, for the owner or the Mac's daily backup (backup/backup.mjs). The key can only read.
      // "turns" says who each order was given to and nothing about the customer. "orders" is the same copy as "backup", without counting as today's backup.
      case "GET backup": case "GET orders": case "GET turns": {
        await limit("backup:" + net, 30, 60); const key = (request.headers.get("authorization") || "").match(/^Bearer ([0-9a-f]{64})$/)?.[1];
        const k = key && await q("SELECT hash FROM keys WHERE name = 'backup'").first(); if (!k || !same(await sha(key), k.hash)) throw new Stop(401, "bad-key");
        if (route === "GET turns") return reply({ turns: (await q("SELECT o.id, o.at, o.status, k.hash AS who FROM keys k JOIN orders o ON k.name = 'to:' || o.id ORDER BY o.at DESC LIMIT 500").all()).results });
        if (route === "GET backup") await q("UPDATE keys SET used = ? WHERE name = 'backup'", now).run(); return reply(await copy());
      }
      case "GET admin/backup": admin(); return reply(await copy());
      case "POST admin/backup-key": { admin(); const t = random(32); await q("INSERT INTO keys (name, hash, created) VALUES ('backup', ?1, ?2) ON CONFLICT (name) DO UPDATE SET hash = ?1, created = ?2, used = 0", await sha(t), now).run(); return reply({ key: t }); }

      // ---------- the shop's own page (/admin) ----------
      case "GET admin": {
        admin(); await sweep();
        const [u, o, r, c, b] = await db.batch([q("SELECT id, code, name, email, ref, shared, admin, bot, why, created, seen FROM users ORDER BY created DESC LIMIT 5000"), q("SELECT *, (SELECT code FROM uses WHERE ord = orders.id) AS promo FROM orders ORDER BY at DESC LIMIT 5000"), q("SELECT * FROM removed ORDER BY at DESC LIMIT 200"), q("SELECT * FROM codes ORDER BY created DESC"), q("SELECT created, used FROM keys WHERE name = 'backup'")]);
        return reply({ users: u.results, orders: o.results.map(x => ({ ...x, items: JSON.parse(x.items) })), removed: r.results, codes: c.results, backup: b.results[0] || null, statuses: STATUS, have: await have() });
      }
      case "POST admin/status": { admin(); if (!STATUS.includes(body.status)) throw new Stop(400, "bad-status");
        const id = text(body.id, 40), r = await q("UPDATE orders SET status = ?1 WHERE id = ?2 AND status <> ?1 RETURNING id", body.status, id).first();
        if (r) tell(`Order is now: ${body.status}`, GREY, () => [`Order ${id}`]); return reply({ ok: true }); }
      case "POST admin/code": {
        admin(); const code = tidy(body.code), percent = Number(body.percent), most = Number(body.most || 0), ends = Number(body.ends || 0);
        if (!CODE.test(code) || !Number.isInteger(percent) || percent < 1 || percent > 100 || !Number.isInteger(most) || most < 0 || !(ends === 0 || ends > now)) throw new Stop(400, "bad-code");
        if (!await q("INSERT INTO codes (code, percent, most, ends, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING code", code, percent, most, ends, now).first()) throw new Stop(409, "code-exists");
        return reply({ ok: true });
      }
      case "POST admin/code-live": admin(); await q("UPDATE codes SET live = ? WHERE code = ?", body.live ? 1 : 0, tidy(body.code)).run(); return reply({ ok: true });
      case "POST admin/have": {   // a switch we have bought, or have run out of. Orders already sent keep their price
        admin(); const s = window.BODGE.build.switches.find(s => s.id === body.id); if (!s) throw new Stop(400, "no-switch");
        await (body.have ? q("INSERT INTO keys (name, hash, created) VALUES (?, '', ?) ON CONFLICT DO NOTHING", "have:" + s.id, now) : q("DELETE FROM keys WHERE name = ?", "have:" + s.id)).run(); return reply({ ok: true });
      }
      case "POST admin/real": admin(); await q("UPDATE users SET bot = 0, why = '' WHERE id = ?", Number(body.id) || 0).run(); return reply({ ok: true });
      case "POST admin/reset": {
        admin(); const u = await q("SELECT id, email FROM users WHERE id = ?", Number(body.id) || 0).first(); if (!u) throw new Stop(404, "no-user");
        const t = random(20); await db.batch([q("DELETE FROM resets WHERE user = ?", u.id), q("INSERT INTO resets (token, user, expires) VALUES (?, ?, ?)", await sha(t), u.id, now + 2 * DAY)]);
        return reply({ email: u.email, link: `${url.origin}/#reset=${t}` });
      }
      case "POST admin/order-delete": {   // only a cancelled order, so a live one can't go by a slip
        admin(); const id = text(body.id, 40), o = await q("SELECT status FROM orders WHERE id = ?", id).first(); if (!o) throw new Stop(404, "no-order"); if (o.status !== "cancelled") throw new Stop(400, "not-cancelled");
        await db.batch([q("DELETE FROM uses WHERE ord = ?1 AND EXISTS (SELECT 1 FROM orders WHERE id = ?1 AND status = 'cancelled')", id), q("DELETE FROM orders WHERE id = ? AND status = 'cancelled'", id)]); return reply({ ok: true });
      }
      case "POST admin/delete": {   // orders are kept: they are the shop's records
        admin(); const id = Number(body.id) || 0; if (id === me.id) throw new Stop(400, "thats-you");
        await db.batch(drop(id, "removed by you")); return reply({ ok: true });
      }
    }
    throw new Stop(404, "not-found");
  } catch (e) {
    if (e instanceof Stop) return reply({ error: e.message }, e.status);
    console.error(e); return reply({ error: "server" }, 500);
  }
}
