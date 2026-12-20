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
    // JLC bare PCB, 2 layers, 5 boards minimum (each layout is unique, so the order is charged in full).
    // Estimated: about $2 up to 100 cm2, then about $0.045 per extra cm2. Check a real JLC quote and adjust.
    pcbMin: 2, pcbMinArea: 100, pcbPerCm2: 0.045, pcbMargin: 10,   // pcbMargin: mm of board around the keys
    shipping: 10,           // JLC shipping and import fees, estimated
    controller: 3.99,       // Raspberry Pi Pico H, Micro Center
    directPins: 23,         // up to this many pins needed, every key gets its own pin and no diodes
    diode: 0.05,            // per key when a key grid is needed (estimated)
    encoder: 3,             // rotary encoder (knob), estimated: confirm the Micro Center price
  },
};

// One price function used by both the builder and the cart.
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgeGroup = s => s.group || "medium";
window.bodgeCheapest = () => window.BODGE.build.switches.reduce((a, s) => window.bodgePerSwitch(s) < window.bodgePerSwitch(a) ? s : a);
window.bodgePerSwitch = s => s.packPrice / (s.pack || window.BODGE.build.packSize);
window.bodgePrice = (layout, keycaps, switchId) => {
  if (keycaps === "none" || keycaps === false || !keycaps) keycaps = "none"; else keycaps = "printed";   // older saved builds used other names
  const P = window.BODGE.build, U = 19.05, r2 = n => Math.round(n * 100) / 100, up = n => n * (1 + P.margin);
  const keys = layout.filter(i => i.t === "k"), k = keys.length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0, cost: 0 };
  const W = Math.max(...layout.map(i => i.x + (i.w || 1))) - Math.min(...layout.map(i => i.x));
  const H = Math.max(...layout.map(i => i.y + (i.h || 1))) - Math.min(...layout.map(i => i.y));
  const area = ((W * U + 2 * P.pcbMargin) * (H * U + 2 * P.pcbMargin)) / 100;          // cm2
  const pcb = P.pcbMin + Math.max(0, area - P.pcbMinArea) * P.pcbPerCm2;
  const diodes = k + 2 * e > P.directPins ? k * P.diode : 0;
  const sw = window.bodgeSwitch(switchId);
  const swCost = keys.reduce((s, i) => s + window.bodgePerSwitch(window.bodgeSwitch(i.sw || switchId)), 0);
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const base = r2(up(pcb + P.shipping + P.controller + diodes)), switches = r2(up(swCost)), knobs = r2(up(e * P.encoder)), caps = 0;
  return { k, e, sw, mixed, keycaps, base, switches, knobs, caps, total: r2(base + switches + knobs), cost: r2(pcb + P.shipping + P.controller + diodes + swCost + e * P.encoder), size: [Math.round(W * U + 2 * P.pcbMargin), Math.round(H * U + 2 * P.pcbMargin)] };
};
