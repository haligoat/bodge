// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "https://formspree.io/f/xbgovbpn",
  currency: "USD",
  // Custom board pricing (builder.html)
  // Custom board pricing (builder.html). Edit the numbers here.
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
    pcbSmall: 2, pcbSmallMax: 100, pcbFixed: 4.08, pcbPerCm2: 0.048, pcbMargin: 9.5,  // pcbMargin: mm of board around the keys (9.5 keeps a 3x3 + knob under 100 mm)
    // Shipping: JLC "Global Standard Direct Line" to the US, 8-10 business days, the cheapest option at every size.
    // It goes by the weight of the 5 boards (JLC quote, Dec 20 2026): 60x60 0.18 kg $3.12 (sale price), 180x96 0.42 kg $13.44,
    // 439x115 1.00 kg $25.77. Weight is about 0.117 kg + 0.00175 kg per cm2; cost about $4.50 + $21.30 per kg. Import fees may be extra.
    shipSmall: 3.12, shipBase: 4.5, shipPerKg: 21.3, kgBase: 0.117, kgPerCm2: 0.00175,
    // USB-C RP2040 board, same shape and pins as a Raspberry Pi Pico, pins soldered on. Amazon 3-pack: seen in search at $13.49 with a
    // 10% coupon (Dec 25 2026), so about $15 / 3 without it. Not checked on the listing itself: confirm before buying.
    controller: 5,
    directPins: 23,         // up to this many pins needed, every key gets its own pin and no diodes
    diode: 0.05,            // per key when a key grid is needed (estimated)
    // Tile boards (see tiles/gen_tiles.mjs): every tile is 100 mm or less, ordered 5 of each design at a time and kept in stock.
    // tileBoard: JLC price per design for 5 (the $2 small-board price; JLC may charge more for extra designs in one order: check).
    // tileLink: wire between two tiles, soldered from hookup wire (estimated, Micro Center). Every tile build needs diodes.
    tileBoard: 2, tileBatch: 5, tileLink: 0.3,
    encoder: 3,             // rotary encoder (knob), estimated: confirm the Micro Center price
  },
};

// One price function used by both the builder and the cart.
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgeGroup = s => s.group || "medium";
window.bodgeCheapest = () => window.BODGE.build.switches.reduce((a, s) => window.bodgePerSwitch(s) < window.bodgePerSwitch(a) ? s : a);
window.bodgePerSwitch = s => s.packPrice / (s.pack || window.BODGE.build.packSize);
window.bodgePrice = (layout, keycaps, switchId, tiles) => {
  if (keycaps === "none" || keycaps === false || !keycaps) keycaps = "none"; else keycaps = "printed";   // older saved builds used other names
  const P = window.BODGE.build, U = 19.05, r2 = n => Math.round(n * 100) / 100, up = n => n * (1 + P.margin);
  const keys = layout.filter(i => i.t === "k"), k = keys.length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0, cost: 0 };
  const W = Math.max(...layout.map(i => i.x + (i.w || 1))) - Math.min(...layout.map(i => i.x));
  const H = Math.max(...layout.map(i => i.y + (i.h || 1))) - Math.min(...layout.map(i => i.y));
  const bw = W * U + 2 * P.pcbMargin, bh = H * U + 2 * P.pcbMargin, area = (bw * bh) / 100;   // mm, mm, cm2
  let pcb, ship, diodes;
  if (tiles && tiles.length) {
    // Built from stocked tiles: each tile's share of its 5-board order, plus its share of one shipment (by weight),
    // plus one shipment's fixed part split over the 5 builds a batch makes, plus a wire per tile.
    const T = window.BODGE_TILES, n = P.tileBatch;
    const all = ["P", ...tiles].map(id => T.tiles.find(t => t.id === id));
    if (all.some(t => !t)) throw Error("unknown tile");
    const tArea = all.reduce((s, t) => s + (t.mm[0] * t.mm[1]) / 100, 0);
    pcb = all.length * P.tileBoard / n + tiles.length * P.tileLink;
    ship = (P.shipBase + P.kgBase * P.shipPerKg) / n + tArea * P.kgPerCm2 * P.shipPerKg / n;
    diodes = (k + 3 * e) * P.diode;
  } else {
    const small = bw <= P.pcbSmallMax && bh <= P.pcbSmallMax;
    pcb = small ? P.pcbSmall : P.pcbFixed + area * P.pcbPerCm2;
    ship = small ? P.shipSmall : P.shipBase + (P.kgBase + area * P.kgPerCm2) * P.shipPerKg;
    diodes = k + 2 * e > P.directPins ? k * P.diode : 0;
  }
  const sw = window.bodgeSwitch(switchId);
  const swCost = keys.reduce((s, i) => s + window.bodgePerSwitch(window.bodgeSwitch(i.sw || switchId)), 0);
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const base = r2(up(pcb + ship + P.controller + diodes)), switches = r2(up(swCost)), knobs = r2(up(e * P.encoder)), caps = 0;
  return { k, e, sw, mixed, keycaps, base, switches, knobs, caps, total: r2(base + switches + knobs), cost: r2(pcb + ship + P.controller + diodes + swCost + e * P.encoder), parts: { pcb, ship, controller: P.controller, diodes, switches: swCost, knobs: e * P.encoder }, size: [Math.round(bw), Math.round(bh)] };
};
