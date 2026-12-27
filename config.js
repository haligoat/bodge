// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "https://formspree.io/f/xbgovbpn",
  currency: "USD",
  // Sales tax, only for orders that stay in California. OFF while since is null: you may only collect it with a California seller's permit.
  // To turn it on, put the time (UTC) here, like "2027-01-05T00:00:00Z". Older orders never get it.
  // Rates in percent, from cdtfa.ca.gov, in force since Oct 1 2026 (they can change every quarter):
  // home: Santa Clara County, for meet-ups and parcels inside it. state: shipped anywhere else in California. A shop this small doesn't owe the other cities' extra tax.
  tax: { since: null, home: 9.75, state: 7.25 },
  // Custom board pricing. Edit the numbers here, and add the old ones to `was` at the bottom so orders already sent keep their price.
  build: {
    // MX-style switches. Micro Center ones were found by web search Dec 20 2026 (stock varies by store, unconfirmed).
    // Outemu ones are from Amazon: only listings with decent reviews and a price we could find.
    // packPrice is the price of one pack, pack is how many switches are in it.
    // group sorts them on the site: silent, clicky or medium (everything in between: linear and tactile).
    // Magnetic (Hall effect) switches are left out: they don't work on our boards.
    switches: [
      { id: "cream-yellow-v3", name: "Akko Cream Yellow Pro V3", type: "linear", packPrice: 12.99, pack: 45 },
      { id: "gateron-clear", name: "Gateron Clear (Glorious)", type: "linear", packPrice: 35.99, pack: 120 },
      { id: "green-fog", name: "Akko x MonsGeek Green Fog", type: "linear", packPrice: 13.99, pack: 45 },
      { id: "creamy-cyan", name: "Akko Creamy Cyan", type: "clicky", group: "clicky", packPrice: 13.99, pack: 45 },
      { id: "kailh-silver", name: "Kailh Silver (Glorious)", type: "linear", packPrice: 36.99, pack: 120 },
      { id: "fox", name: "Glorious Fox Ultralight", type: "linear", packPrice: 39.99, pack: 110 },
      { id: "bittersweet", name: "Akko Bittersweet", type: "", packPrice: 16.99, pack: 45 },
      { id: "rosewood", name: "Akko Rosewood", type: "linear", packPrice: 16.99, pack: 45 },
      { id: "cream-black-v3", name: "Akko V3 Cream Black Pro", type: "linear", packPrice: 17.99, pack: 45 },
      { id: "creamy-yellow-v5", name: "Akko V5 Creamy Yellow Pro", type: "linear", packPrice: 17.99, pack: 45 },
      { id: "creamy-blue-v5", name: "Akko V5 Creamy Blue Pro", type: "tactile", packPrice: 17.99, pack: 45 },
      { id: "starlit", name: "Akko Starlit", type: "linear", packPrice: 17.99, pack: 45 },
      { id: "cilantro", name: "Akko Cilantro", type: "tactile", packPrice: 18.99, pack: 45 },
      { id: "panda", name: "Glorious Panda", type: "tactile", packPrice: 19.99, pack: 36 },
      // Amazon (prices and ratings from the listings, Dec 20 2026). Largest well-reviewed pack of each.
      { id: "outemu-blue", name: "Outemu Blue", type: "clicky", group: "clicky", store: "Amazon", packPrice: 19.99, pack: 108 },          // 4.6 stars, 131 ratings
      { id: "outemu-silent-peach", name: "Outemu Silent White Peach", type: "linear", group: "silent", store: "Amazon", packPrice: 19.99, pack: 108 }, // 4.7 stars, 46 ratings
      { id: "outemu-brown", name: "Outemu Brown", type: "tactile", store: "Amazon", packPrice: 10.99, pack: 32 },                       // 4.6 stars, 902 ratings
      { id: "outemu-cream-pink", name: "Outemu OTM Cream Pink", type: "", store: "Amazon", packPrice: 11.30, pack: 35 },                // 4.5 stars, 54 ratings
    ],
    packSize: 45,
    // Keycaps: free 3D printed ones, or none.
    keycaps: { printed: 0, none: 0 },
    keycapLabels: { printed: "3D printed keycaps (free)", none: "no keycaps" },
    // Price = what the parts cost us, plus 20%. Filament and keycaps are free (we print them).
    margin: 0.20,
    // JLC bare PCB, 2 layers, 1.6 mm, 5 boards (each layout is unique, so the order is charged in full).
    // From JLC's instant quote, Dec 20 2026: $2 if both sides are 100 mm or less; otherwise about $4.08 + $0.048 per cm2
    // (120x96 $9.60, 180x96 $12.40, 249x96 $15.60, 306x115 $21.00, 363x115 $24.10, 439x115 $28.30).
    // Lead-free solder (our choice) adds about $1.20: seen in JLC's cart for small boards, assumed the same for big ones.
    pcbSmall: 3.2, pcbSmallMax: 100, pcbFixed: 5.28, pcbPerCm2: 0.048, pcbMargin: 9.5,  // pcbMargin: mm of board around the keys (9.5 keeps a 3x3 + knob under 100 mm)
    // Shipping: JLC "Global Standard Direct Line" to the US, 8-10 business days, the cheapest option at every size.
    // It goes by the weight of the 5 boards (JLC quote, Dec 20 2026): 60x60 0.18 kg $3.12 (sale price), 180x96 0.42 kg $13.44,
    // 439x115 1.00 kg $25.77. Weight is about 0.117 kg + 0.00175 kg per cm2; cost about $4.50 + $21.30 per kg. Import fees may be extra.
    shipSmall: 3.12, shipBase: 4.5, shipPerKg: 21.3, kgBase: 0.117, kgPerCm2: 0.00175,
    controller: 3.33,       // USB-C RP2040 board shaped like a Pico, pins soldered on: Amazon B0HN4DZ1B4, 3 for $9.99 (Dec 25 2026)
    directPins: 26,         // up to this many pins needed (1 per key, 3 per knob), every key gets its own pin and no diodes
    diode: 0.05,            // per key when a key grid is needed (estimated)
    // Tile boards (see tiles/gen_tiles.mjs): every tile is 100 mm or less, ordered 5 of each design at a time and kept in stock.
    // JLC price for 5 of one design, lead-free, from the real cart on Dec 25 2026: tileFirst for the first design in an order, tileBoard for each one after.
    // tileLink: wire between two tiles, soldered from hookup wire (estimated, Micro Center). Every tile build needs diodes.
    tileFirst: 3.2, tileBoard: 5.1, tileBatch: 5, tileLink: 0.3,
    stab: 0.17,             // stabilizer wire for each key 2u or wider: 16 inches of a $3 stick covers 8 (the rest is printed)
    // Hot-swap (a build with `hot: true`): a Kailh MX socket (CPG151101S11) under every key, so switches pull out without soldering. Same price for every kind of switch.
    // Web search Dec 27 2026: $10.00 to $12.50 per 100 in small packs, about $0.06 each by the 500. Not sold at Micro Center (stock and prices unconfirmed).
    socket: 0.125,
    encoder: 3,             // rotary encoder (knob), estimated: confirm the Micro Center price
    whole: true,            // each switch costs a whole number of cents, so what is on screen adds up
    copies: true,           // JLC always makes 5 of a one-off board, so copies 2 to 5 don't pay for it again
    // What was different before each of these times (UTC). An order is always checked against the list its customer saw.
    was: (old => [["2026-12-26T05:42:15Z", { ...old, controller: 3.99 }], ["2026-12-26T05:45:30Z", { ...old, controller: 5 }], ["2026-12-26T08:20:00Z", old]])({ pcbSmall: 2, pcbFixed: 4.08, directPins: 23, knobPins: 2, tileFirst: 2, tileBoard: 2, stab: 0, whole: false, copies: false }),
  },
};

// One price function used by the pages, the server and the Mac (order-link/orders.mjs).
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgeGroup = s => s.group || "medium";
// Switches we have already bought (ids), set on /admin. Browsers keep the list in BODGE.have (see account.js). The server never uses that:
// it writes the list into each build as `have`, so an order keeps the price it had.
const bodgeHave = have => have || window.BODGE.have || [];
/** We own some switches, but not this one: it has to be bought for the order, by the pack. */
window.bodgeByPack = (s, have) => { const h = bodgeHave(have); return h.length > 0 && !h.includes(s.id); };
/** What one whole pack costs the customer. */
window.bodgePack = s => bodgeCents(s.packPrice * (1 + window.BODGE.build.margin));
/** The cheapest switch, out of the ones we have if we have any. */
window.bodgeCheapest = () => window.BODGE.build.switches.filter(s => !window.bodgeByPack(s)).reduce((a, s) => window.bodgePerSwitch(s) < window.bodgePerSwitch(a) ? s : a);
window.bodgePerSwitch = s => s.packPrice / (s.pack || window.BODGE.build.packSize);
const bodgeCents = n => Math.round(n * 100 + 1e-7) / 100;
/** What one switch costs the customer, in whole cents. */
window.bodgeEach = s => bodgeCents(window.bodgePerSwitch(s) * (1 + window.BODGE.build.margin));
/** The switches that must be bought by the pack for `qty` of these keys: { price, cost, packs: [{ s, n, packs }] }, and `loose`: the keys whose switches we have. */
const bodgePacks = (keys, main, qty, have) => {
  const n = new Map(), loose = []; for (const i of keys) { const s = window.bodgeSwitch(i.sw || main); if (window.bodgeByPack(s, have)) n.set(s, (n.get(s) || 0) + qty); else loose.push(s); }
  const packs = [...n].map(([s, k]) => ({ s, n: k, packs: Math.ceil(k / (s.pack || window.BODGE.build.packSize)) }));
  return { loose, packs, price: bodgeCents(packs.reduce((a, p) => a + p.packs * window.bodgePack(p.s), 0)), cost: packs.reduce((a, p) => a + p.packs * p.s.packPrice, 0) };
};
/** What a hot-swap socket costs the customer for one key, in whole cents. */
window.bodgeSocket = () => bodgeCents(window.BODGE.build.socket * (1 + window.BODGE.build.margin));
/** at: when the order was sent, to use the price list of that moment. Left out: today's. have: the switches we had then. hot: sockets under the switches. */
window.bodgePrice = (layout, keycaps, switchId, tiles, at, have, hot) => {
  if (keycaps === "none" || keycaps === false || !keycaps) keycaps = "none"; else keycaps = "printed";   // older saved builds used other names
  const P = { knobPins: 3, ...window.BODGE.build, ...(at ? window.BODGE.build.was.find(([until]) => new Date(at) < new Date(until))?.[1] : null) }, U = 19.05, r2 = bodgeCents, up = n => n * (1 + P.margin);
  const keys = layout.filter(i => i.t === "k"), k = keys.length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, boards: 0, controller: 0, switches: 0, sockets: 0, knobs: 0, caps: 0, total: 0, again: 0, cost: 0 };
  const W = Math.max(...layout.map(i => i.x + (i.w || 1))) - Math.min(...layout.map(i => i.x));
  const H = Math.max(...layout.map(i => i.y + (i.h || 1))) - Math.min(...layout.map(i => i.y));
  const bw = W * U + 2 * P.pcbMargin, bh = H * U + 2 * P.pcbMargin, area = (bw * bh) / 100, stock = !!(tiles && tiles.length);   // mm, mm, cm2
  let pcb, ship, diodes;
  if (stock) {
    // Built from stocked tiles: each tile's share of its 5-board order, plus its share of one shipment (by weight),
    // plus one shipment's fixed part split over the 5 builds a batch makes, plus a wire per tile.
    const T = window.BODGE_TILES, n = P.tileBatch;
    const all = ["P", ...tiles].map(id => T.tiles.find(t => t.id === id));
    if (all.some(t => !t)) throw Error("unknown tile");
    const tArea = all.reduce((s, t) => s + (t.mm[0] * t.mm[1]) / 100, 0);
    pcb = (P.tileFirst + (all.length - 1) * P.tileBoard) / n + tiles.length * P.tileLink;
    ship = (P.shipBase + P.kgBase * P.shipPerKg) / n + tArea * P.kgPerCm2 * P.shipPerKg / n;
    diodes = (k + 3 * e) * P.diode;
  } else {
    const small = bw <= P.pcbSmallMax && bh <= P.pcbSmallMax;
    pcb = small ? P.pcbSmall : P.pcbFixed + area * P.pcbPerCm2;
    ship = small ? P.shipSmall : P.shipBase + (P.kgBase + area * P.kgPerCm2) * P.shipPerKg;
    diodes = k + P.knobPins * e > P.directPins ? k * P.diode : 0;
  }
  const sw = window.bodgeSwitch(switchId), stabs = keys.filter(i => Math.max(i.w || 1, i.h || 1) >= 2).length * P.stab;
  const { loose, packs, price: packPrice, cost: packCost } = bodgePacks(keys, switchId, 1, have);
  const swCost = loose.reduce((a, s) => a + window.bodgePerSwitch(s), 0) + packCost;
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const controller = r2(up(P.controller)), base = r2(up(pcb + ship + P.controller + diodes + stabs)), boards = r2(base - controller), caps = 0;
  const switches = P.whole ? r2(loose.reduce((a, s) => a + window.bodgeEach(s), 0) + packPrice) : r2(up(swCost)), knobs = r2(up(e * P.encoder)), sockets = hot ? r2(k * r2(up(P.socket))) : 0, socketCost = hot ? k * P.socket : 0, total = r2(base + switches + sockets + knobs);
  // One more of the same. The packs bought for the first one may already have enough switches in them.
  const more = packs.length ? r2(bodgePacks(keys, switchId, 2, have).price - packPrice) - packPrice : 0, again = r2((stock || !P.copies ? total : total - r2(up(pcb + ship))) + more);
  return { k, e, sw, mixed, stock, keycaps, base, boards, controller, switches, packs, hot: !!hot && k > 0, sockets, knobs, caps, total, again, batch: P.tileBatch, cost: r2(pcb + ship + P.controller + diodes + stabs + swCost + socketCost + e * P.encoder), parts: { pcb, ship, controller: P.controller, diodes, stabs, switches: swCost, sockets: socketCost, knobs: e * P.encoder }, size: [Math.round(bw), Math.round(bh)] };
};
/** qty of one build: `sum` is for all of them. */
window.bodgeLine = (b, qty, at) => {
  const pr = window.bodgePrice(b.layout, b.keycaps, b.switch, b.tiles || undefined, at, b.have, b.hot), sets = Math.ceil(qty / (pr.batch || 5));
  let sum = sets * pr.total + (qty - sets) * pr.again, costs = pr.parts ? pr.cost * qty - (pr.stock ? 0 : (qty - sets) * (pr.parts.pcb + pr.parts.ship)) : 0, packs = pr.packs || [];
  if (packs.length) {   // packs are shared by all the copies, so count them once for the lot
    const keys = b.layout.filter(i => i.t === "k"), one = bodgePacks(keys, b.switch, 1, b.have), all = bodgePacks(keys, b.switch, qty, b.have), two = bodgePacks(keys, b.switch, 2, b.have);
    sum += all.price - sets * one.price - (qty - sets) * (two.price - one.price); costs += all.cost - qty * one.cost; packs = all.packs;
  }
  return { ...pr, packs, sum: bodgeCents(sum), costs: bodgeCents(costs) };
};
/** What the customer pays: the discount comes off the things, not the shipping. tax: the key of the order's tax line, if it has one. */
const bodgeOff = (goods, percent) => bodgeCents(goods * (100 - (percent || 0)) / 100);
/** Sales tax in dollars. key: the order's tax line, which keeps the rate of its day. It goes on the build after the discount, and on the box, not on postage. */
window.bodgeTaxDue = (goods, percent, key) => { const m = window.bodgeIsTax(key) && key.split(":"); return m ? bodgeCents((bodgeOff(goods, percent) + +m[2]) * m[1] / 100) : 0; };
window.bodgeBill = (goods, percent, ship, tax) => bodgeCents(bodgeOff(goods, percent) + (ship || 0) + window.bodgeTaxDue(goods, percent, tax));

/** The time to look an order's price up at. Shipping and the Dec 26 prices went live together, so the shipping line, not the clock, says which list an order from around then used. */
window.bodgeWhen = o => { const t = +new Date(o.at || Date.now()), split = +new Date(window.BODGE.build.was[2][0]); return new Date(o.items.some(i => window.bodgeIsShip(i?.key)) ? Math.max(t, split) : Math.min(t, split - 1)); };

// Which stocked tiles make exactly this shape? A "Build anything" board that matches gets the standard price, and a tile order must match what it says it is.
const bodgeShape = L => { const x = Math.min(...L.map(i => i.x)), y = Math.min(...L.map(i => i.y)), f = n => Math.round(n * 100); return L.map(i => [i.t, f(i.x - x), f(i.y - y), f(i.w), f(i.h)].join()).sort().join(" "); };
let bodgeShapes = null;
window.bodgeTilesFor = layout => {
  if (!layout.length) return null; const T = window.BODGE_TILES, tile = id => T.tiles.find(t => t.id === id);
  if (!bodgeShapes) {
    bodgeShapes = new Map(); const put = (ids, at) => { const s = bodgeShape(ids.flatMap((id, n) => tile(id).keys.map(q => ({ t: q.encoder ? "e" : "k", x: at[n][0] + q.x, y: at[n][1] + q.y, w: q.w, h: q.h })))); if (!bodgeShapes.has(s)) bodgeShapes.set(s, ids); };
    for (const c of T.combos) put(c.parts.map(p => p.tile), c.parts.map(p => p.at));
    for (let n = 1, some = [[]]; n <= T.macro.max; n++) { some = some.flatMap(l => T.macro.tiles.map(id => [...l, id])); for (const ids of some) { let x = 0; put(ids, ids.map(id => { const at = [x, 0]; x += tile(id).w + T.macro.gap; return at; })); } }
  }
  return bodgeShapes.get(bodgeShape(layout)) || null;
};
/** Do these tiles really make this layout? */
window.bodgeTilesFit = (tiles, layout) => { const real = window.bodgeTilesFor(layout); return !!real && (real.join() === tiles.join() || window.bodgePrice(layout, "none", null, real).total === window.bodgePrice(layout, "none", null, tiles).total); };
/** One line that says what a build is. */
window.bodgeName = b => {
  const pr = window.bodgePrice(b.layout, b.keycaps, b.switch, b.tiles || undefined, undefined, undefined, b.hot), own = b.layout.filter(i => i.txt != null).length;
  return `${b.tiles ? b.name || "Tile board" : "Custom board"}: ${pr.k} key${pr.k === 1 ? "" : "s"}${pr.e ? `, ${pr.e} knob${pr.e > 1 ? "s" : ""}` : ""}, ${pr.mixed ? "mixed switches, mostly " + pr.sw.name : pr.sw.name + " switches"}${pr.hot ? ", hot-swap" : ""}, ${pr.keycaps === "none" ? "no keycaps" : "3D printed keycaps"}${pr.keycaps !== "none" && own ? `, ${own} ${b.tiles ? "custom " : ""}key label${own > 1 ? "s" : ""}` : ""}`;
};
