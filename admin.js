// The shop's own page. It holds no data itself: the server only answers for the one owner account.
// Everything shown was typed by customers, so all of it goes through esc().
const $ = id => document.getElementById(id), esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n), day = t => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const ago = t => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? "today" : d === 1 ? "yesterday" : d < 60 ? d + " days ago" : day(t); };
const WORDS = { new: "New", emailed: "Total emailed", building: "Building", shipped: "Shipped", done: "Done", paid: "Paid", cancelled: "Cancelled" };
let D = null, tab = "orders", find = "", quiet;
async function api(path, body) {
  const r = await fetch("/api/" + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" }), d = await r.json().catch(() => ({ error: "no-server" }));
  if (!r.ok) throw Object.assign(Error(d.error), { status: r.status }); return d;
}
const say = t => { $("said").textContent = t; clearTimeout(quiet); quiet = setTimeout(() => $("said").textContent = "", 6000); };
/** The shipping line of an order: null for orders from before shipping was on the site. */
const wayOf = o => (Array.isArray(o.items) ? o.items : []).find(i => bodgeIsShip(i?.key)) || null, taxOf = o => (Array.isArray(o.items) ? o.items : []).find(i => bodgeIsTax(i?.key)) || null, taxDue = o => bodgeTaxDue(o.total - (wayOf(o)?.price || 0), o.discount, taxOf(o)?.key), bill = o => { const s = wayOf(o)?.price || 0; return bodgeBill(o.total - s, o.discount, s, taxOf(o)?.key); };
// Prices are parts plus the markup, so past this many percent off, an order loses money.
const EVEN = Math.floor(100 * BODGE.build.margin / (1 + BODGE.build.margin));
/** Our own price list again, as a second check on the server: { total, cost, parcel }. null: has something other than boards in it. false: can't be worked out. */
function priceNow(o) {
  try {
    let total = 0, cost = 0; const at = bodgeWhen(o), way = wayOf(o), lines = [];
    for (const i of o.items) { if (i === way || bodgeIsTax(i.key)) continue; if (!i.build) return null; const b = { ...i.build, tiles: i.build.tiles || undefined }; total += bodgeLine(b, i.qty, at).sum; cost += bodgeLine(b, i.qty).costs; lines.push({ layout: b.layout, qty: i.qty }); }
    if (way) { const [, id, zip] = way.key.split(":"); total += bodgeShip(zip, lines).options.find(w => w.id === id).price; }
    return { total: Math.round(total * 100) / 100, cost, parcel: bodgeParcel(lines) };
  } catch { return false; }
}

const says = i => { const l = i.build?.keycaps === "none" ? [] : (i.build?.layout || []).filter(k => k.txt != null); return l.length ? `<br><small>Key labels: ${l.map(k => `${k.was ? esc(k.was) : `key at ${esc(k.x)}, ${esc(k.y)}`} says ${k.txt ? `“${esc(k.txt)}”` : "nothing"}`).join("; ")}</small>` : ""; };
/** One strange order must never hide the rest. */
const safely = (f, what) => x => { try { return f(x); } catch (e) { console.error(e); return `<article class="row"><p class="warn">This ${what} can’t be shown (${esc(x?.id)}). It is still saved.</p></article>`; } };
function orderRow(o) {
  const real = priceNow(o), off = real === false || (real && Math.abs(real.total - o.total) > .011), way = wayOf(o), tax = taxDue(o), left = real ? Math.round((bill(o) - (way?.price || 0) - tax - real.cost) * 100) / 100 : 0;
  return `<article class="row"><div><h2>${esc(o.name)}</h2><p><a href="mailto:${esc(encodeURIComponent(o.email).replace("%40", "@"))}">${esc(o.email)}</a></p><p class="addr">${esc(o.address)}</p>${o.notes ? `<p class="addr"><small>Notes: ${esc(o.notes)}</small></p>` : ""}</div>
    <div><ul>${o.items.filter(i => i !== way && !bodgeIsTax(i?.key)).map(i => `<li>${esc(i.qty)} x ${esc(i.name)}${says(i)}</li>`).join("")}</ul><p><strong>Bill ${money(bill(o))}</strong>${o.discount ? ` <small>(${o.discount}% off ${money(o.total)}${o.promo ? `, code ${esc(o.promo)}` : ", friend joined"})</small>` : ""} <small>${way ? way.price ? `${money(way.price)} of it is shipping` : "" : "plus shipping"}</small></p>${tax ? `<p><small>${money(tax)} of it is sales tax (${esc(taxOf(o).key.split(":")[1])}%): set it aside for the state</small></p>` : ""}${way ? `<p>${esc(way.name)}${way.price && real ? `<br><small>About ${real.parcel.boxes > 1 ? `${real.parcel.boxes} boxes of ` : ""}${real.parcel.lb} lb, ${real.parcel.inches} in long. Weigh it, then buy the label online</small>` : ""}</p>` : ""}${real && !off ? `<p${left < 0 ? ` class="warn"` : ""}>${left < 0 ? `Loses about ${money(-left)} at today’s costs` : `<small>About ${money(left)} left for you after parts</small>`}</p>` : ""}${off ? `<p class="warn">${real === false ? "This build isn’t one the site can make. Check it by hand." : `Your price list says ${money(real.total)}. Check before billing.`}</p>` : real === null ? `<p><small>Check the price by hand.</small></p>` : ""}<small>${day(o.at)} · ${esc(o.id)}</small></div>
    <div class="do"><label>Status<select data-status="${esc(o.id)}">${D.statuses.map(s => `<option value="${s}"${s === o.status ? " selected" : ""}>${WORDS[s]}</option>`).join("")}</select></label>${o.status === "cancelled" ? `<button class="btn line-btn" data-drop="${esc(o.id)}">Delete order</button>` : ""}</div></article>`;
}
function userRow(u) {
  const by = u.ref && D.users.find(x => x.code === u.ref), friends = D.users.filter(x => x.ref === u.code), mine = D.orders.filter(o => o.user === u.id && o.status !== "cancelled"), flagged = u.bot >= 2 && !u.admin;
  return `<article class="row"><div><h2>${esc(u.name)}${u.admin ? ` <span class="tag">You</span>` : ""}</h2><p>${esc(u.email)}</p><small>Joined ${day(u.created)}, last here ${ago(u.seen)}</small>${flagged ? `<p class="warn">Looks like a bot: ${esc(u.why)}. ${mine.length ? "Kept because they ordered." : "Removed after a day unless you keep them."}</p>` : ""}</div>
    <div><p>${mine.length ? `${mine.length} order${mine.length > 1 ? "s" : ""}, ${money(mine.reduce((s, o) => s + bill(o), 0))}` : "No orders yet"}</p><p><small>${u.shared ? "Has shared their link" : "Hasn’t shared yet, so can’t order"}${friends.length ? `. Brought in ${friends.map(f => esc(f.name)).join(", ")}` : ""}${by ? `. Came from ${esc(by.name)}` : ""}</small></p></div>
    <div class="do">${flagged ? `<button class="btn" data-real="${u.id}">Keep, they’re real</button>` : ""}<button class="btn line-btn" data-reset="${u.id}">New-password link</button>${u.admin ? "" : `<button class="btn line-btn" data-gone="${u.id}">Remove</button>`}</div></article>`;
}
const goneRow = r => `<article class="row"><div><h2>${esc(r.name)}</h2><p>${esc(r.email)}</p></div><div><p>${esc(r.why)}</p></div><small>${day(r.at)}</small></article>`;

function codeRow(c) {
  const used = D.orders.filter(o => o.promo === c.code && o.status !== "cancelled"), over = c.ends && c.ends <= Date.now(), full = c.most && used.length >= c.most;
  return `<article class="row"><div><h2>${esc(c.code)}</h2><p>${c.percent}% off</p>${c.percent > EVEN ? `<p class="warn">Loses money: past ${EVEN}% off you pay more than you charge.</p>` : ""}</div>
    <div><p>Used ${used.length}${c.most ? ` of ${c.most}` : ""} time${used.length === 1 && !c.most ? "" : "s"}${used.length ? `, ${money(used.reduce((s, o) => s + bill(o), 0))} in orders` : ""}</p><p><small>${!c.live ? "Off" : over ? "Ended" : full ? "Used up" : "On"}${c.ends ? `. ${over ? "Ended" : "Ends"} ${day(c.ends - 1)}` : ""}. One use per customer</small></p></div>
    <div class="do"><button class="btn line-btn" data-live="${esc(c.code)}" data-to="${c.live ? "" : 1}">${c.live ? "Turn off" : "Turn on"}</button></div></article>`;
}
/** One kind of switch: bought already, or bought by the pack for each order that wants it. */
function switchRow(s) {
  const mine = D.have.includes(s.id), need = D.orders.filter(o => !["shipped", "done", "paid", "cancelled"].includes(o.status)).reduce((a, o) => a + o.items.reduce((c, i) => c + (i?.build ? i.qty * i.build.layout.filter(k => k.t === "k" && bodgeSwitch(k.sw || i.build.switch) === s).length : 0), 0), 0);
  return `<article class="row"><div><h2>${esc(s.name)}${mine ? ` <span class="tag">Bought</span>` : ""}</h2><p><small>${esc(s.store || "Micro Center")}, ${money(s.packPrice)} for ${s.pack}</small></p></div>
    <div><p>${bodgeByPack(s, D.have) ? `Customers pay ${money(bodgePack(s))} for each whole pack` : `Customers pay ${money(bodgeEach(s))} per switch`}</p>${need ? `<p><small>Orders not shipped yet need ${need}</small></p>` : ""}</div>
    <div class="do"><button class="btn${mine ? " line-btn" : ""}" data-have="${esc(s.id)}" data-to="${mine ? "" : 1}">${mine ? "Ran out" : "Mark as bought"}</button></div></article>`;
}
const codeForm = () => `<form id="newCode" class="new"><label>Code<input name="code" maxlength="20" placeholder="BODGE15" autocomplete="off" required></label><label>Percent off<input name="percent" type="number" min="1" max="100" step="1" required></label><label>Most uses<input name="most" type="number" min="1" step="1" placeholder="No limit"></label><label>Last day<input name="ends" type="date"></label><button class="btn" type="submit">Make code</button><p class="note">More than ${EVEN}% off loses money. Codes don’t add to the friend reward: customers get one or the other, and a code doesn’t use up the reward.</p></form>`;

function list() {
  $("above").innerHTML = tab === "codes" ? $("newCode") ? $("above").innerHTML : codeForm() : tab === "switches" ? `<p class="note">${D.have.length ? "Switches marked as bought are priced per switch. For any other kind, customers pay for whole packs, because you have to buy them." : "Nothing is marked as bought, so every kind is priced per switch. Mark one, and the others are charged by the whole pack."} Orders already sent keep their price.</p>` : "";
  const has = (...v) => v.join(" ").toLowerCase().includes(find.toLowerCase());
  const rows = tab === "orders" ? D.orders.filter(o => has(o.name, o.email, o.id, o.promo || "", o.address, WORDS[o.status])).map(safely(orderRow, "order")) : tab === "users" ? D.users.filter(u => has(u.name, u.email, u.code)).map(safely(userRow, "user")) : tab === "codes" ? D.codes.filter(c => has(c.code)).map(codeRow) : tab === "switches" ? [...BODGE.build.switches].sort((a, b) => D.have.includes(b.id) - D.have.includes(a.id) || bodgePerSwitch(a) - bodgePerSwitch(b)).filter(s => has(s.name, s.store || "Micro Center")).map(switchRow) : D.removed.filter(r => has(r.name, r.email, r.why)).map(goneRow);
  $("list").innerHTML = rows.join("") || `<p class="empty">${find ? "Nothing matches that." : { orders: "No orders yet.", users: "No users yet.", codes: "No codes yet. Make your first one above.", switches: "No switches.", removed: "Nobody has been removed in the last 30 days." }[tab]}</p>`;
}
function draw() {
  const live = D.orders.filter(o => !["paid", "cancelled"].includes(o.status)), people = D.users.filter(u => !u.admin && u.bot < 2), week = people.filter(u => Date.now() - u.created < 7 * 864e5);
  $("root").innerHTML = `<div class="bar"><h1>Users and orders</h1><button class="btn line-btn small" id="copy">Copy for BODGE CAD</button><button class="btn line-btn small" id="backup">Download a backup</button><button class="btn line-btn small" id="mac">Back up to my Mac daily</button><a href="/">Back to the shop</a></div>
    <dl class="sums"><div><dt>Users</dt><dd>${people.length}</dd></div><div><dt>New this week</dt><dd>${week.length}</dd></div><div><dt>Open orders</dt><dd>${live.length}</dd></div><div><dt>Billed or to bill</dt><dd>${money(D.orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + bill(o), 0))}</dd></div>${D.orders.some(taxOf) ? `<div><dt>Sales tax in that</dt><dd>${money(D.orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + taxDue(o), 0))}</dd></div>` : ""}</dl>
    <p class="note">${D.backup ? D.backup.used ? `Your Mac last backed this up ${ago(D.backup.used)}.` : "Daily backup: waiting for the first one from your Mac." : "Daily backup to your Mac isn’t set up yet."}</p><div class="find"><div class="seg" role="group" aria-label="Show">${[["orders", "Orders"], ["users", "Users"], ["codes", "Codes"], ["switches", "Switches"], ["removed", "Removed"]].map(([k, l]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join("")}</div><input id="find" type="search" placeholder="Find a name, email or order" aria-label="Find" value="${esc(find)}"></div><div id="above"></div><div id="list"></div><p id="said" role="status"></p>`;
  list();
}
const load = async () => { D = await api("admin"); draw(); };
const block = o => "BODGE1:" + btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), c => String.fromCharCode(c)).join("")) + ":END", iso = t => new Date(t).toISOString();

document.addEventListener("input", e => { if (e.target.id === "find") { find = e.target.value; list(); } });
document.addEventListener("change", async e => {
  const id = e.target.dataset.status; if (!id) return;
  try { await api("admin/status", { id, status: e.target.value }); await load(); say("Saved. The customer sees this in their account."); } catch { say("That didn’t save. Try again."); }
});
document.addEventListener("submit", async e => {
  if (e.target.id !== "newCode") return; e.preventDefault(); const f = new FormData(e.target), last = f.get("ends");
  try { await api("admin/code", { code: f.get("code"), percent: +f.get("percent"), most: +f.get("most") || 0, ends: last ? new Date(last + "T24:00").getTime() : 0 }); await load(); say(`${f.get("code").toUpperCase().replace(/\s/g, "")} is ready to use.`); }
  catch (err) { say({ "code-exists": "You already have that code.", "bad-code": "Check it: 3 to 20 letters, numbers or dashes, 1 to 100 percent, and a last day that hasn’t passed." }[err.message] || "That didn’t save. Try again."); }
});
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  try {
    if (d.tab) { tab = d.tab; draw(); document.querySelector(`[data-tab=${tab}]`).focus(); }
    if (d.live) { await api("admin/code-live", { code: d.live, live: !!d.to }); await load(); say(d.to ? "Turned on." : "Turned off. Orders already sent keep it."); }
    if (d.have) { const s = bodgeSwitch(d.have); if (!d.to && D.have.length === 1 && !confirm(`${s.name} is the only kind marked as bought. Without it, every kind goes back to a price per switch. Go on?`)) return; await api("admin/have", { id: d.have, have: !!d.to }); await load(); say(d.to ? `${s.name} is marked as bought. The shop’s prices have changed.` : `${s.name} is off the list. The shop’s prices have changed.`); }
    if (d.real) { await api("admin/real", { id: d.real }); await load(); say("Kept."); }
    if (d.gone) { const u = D.users.find(x => x.id === +d.gone); if (!confirm(`Remove ${u.name} (${u.email})? Their account can’t be brought back. Their orders stay here.`)) return; await api("admin/delete", { id: d.gone }); await load(); say("Removed."); }
    if (d.drop) { const o = D.orders.find(x => x.id === d.drop); if (!confirm(`Delete this cancelled order from ${o.name} (${money(bill(o))}, ${day(o.at)})? It disappears from their account too, and can’t be brought back.`)) return; await api("admin/order-delete", { id: d.drop }); await load(); say("Order deleted."); }
    if (d.reset) { const r = await api("admin/reset", { id: d.reset }); await navigator.clipboard.writeText(r.link); say(`Link copied. Email it to ${r.email} only. It works once, for 2 days.`); }
    if (b.id === "backup") {
      const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify(await api("admin/backup"), null, 1)], { type: "application/json" })); a.href = u; a.download = `bodge-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
      say("Saved to your Downloads. It has names and addresses in it, so keep it private.");
    }
    if (b.id === "mac") {
      if (D.backup && !confirm("Make a new backup key? The old one stops working, so finish the setup on your Mac again.")) return;
      const r = await api("admin/backup-key", {}); await navigator.clipboard.writeText("BODGEKEY:" + r.key); await load(); say("Key copied. Now double-click “Set up daily backup” in the backup folder on your Mac.");
    }
    if (b.id === "copy") {   // the same blocks the emails carry, so "Import from clipboard" on the Mac reads them
      const users = D.users.filter(u => u.bot < 2 || u.admin).map(u => block({ v: 1, kind: "signup", code: u.code, ref: u.ref, name: u.name, email: u.email, at: iso(u.created) }));
      const orders = D.orders.filter(o => o.status !== "cancelled").reverse().map(o => block({ v: 1, kind: "order", id: o.id, code: o.code, email: o.email, at: iso(o.at), name: o.name, address: o.address, notes: o.notes, total: o.total, items: o.items, ...(o.promo ? { promo: o.promo, percent: o.discount } : {}) }));
      await navigator.clipboard.writeText([...users, ...orders].join("\n")); say("Copied. Now double-click “Import from clipboard” in the order-link folder.");
    }
  } catch (err) { console.error(err); say("That didn’t work. Try again."); }
});
load().catch(e => { $("root").innerHTML = e.status === 401 || e.status === 403 ? `<p class="wait">There’s nothing here. <a href="/">Go to the shop</a></p>` : `<p class="wait">Couldn’t reach the server. Reload to try again.</p>`; });
