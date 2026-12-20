// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "https://formspree.io/f/xbgovbpn",
  currency: "USD",
  // Custom board pricing (builder.html)
  // Custom board pricing (builder.html). Edit the numbers here.
  build: {
    // MX-style switches listed at Micro Center (found by web search Dec 20 2026; stock varies by store and is unconfirmed).
    // packPrice is the price of one pack, pack is how many switches are in it. Kept cheapest per switch first.
    // Magnetic (Hall effect) switches are left out: they don't work on our boards.
    switches: [
      { id: "cream-yellow-v3", name: "Akko Cream Yellow Pro V3", type: "linear", packPrice: 12.99, pack: 45 },
      { id: "gateron-clear", name: "Gateron Clear (Glorious)", type: "linear", packPrice: 35.99, pack: 120 },
      { id: "green-fog", name: "Akko x MonsGeek Green Fog", type: "linear", packPrice: 13.99, pack: 45 },
      { id: "creamy-cyan", name: "Akko Creamy Cyan", type: "clicky", packPrice: 13.99, pack: 45 },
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
    ],
    packSize: 45,
    perEncoder: 6,
    // Keycaps: free 3D printed ones, or none.
    keycaps: { printed: 0, none: 0 },
    keycapLabels: { printed: "3D printed keycaps (free)", none: "no keycaps" },
    // Base covers the PCB, controller, diodes and case. $15 up to 20 keys, then +$0.25 per extra key (no price jumps).
    baseFlat: 15, baseFlatKeys: 20, basePerKeyAfter: 0.25,
  },
};

// One price function used by both the builder and the cart.
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgePerSwitch = s => s.packPrice / (s.pack || window.BODGE.build.packSize);
window.bodgePrice = (layout, keycaps, switchId) => {
  if (keycaps === "none" || keycaps === false || !keycaps) keycaps = "none"; else keycaps = "printed";   // older saved builds used other names
  const P = window.BODGE.build;
  const k = layout.filter(i => i.t === "k").length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0 };
  const r2 = n => Math.round(n * 100) / 100;
  const base = r2(P.baseFlat + Math.max(0, k - P.baseFlatKeys) * P.basePerKeyAfter);
  const sw = window.bodgeSwitch(switchId);
  const keys = layout.filter(i => i.t === "k");
  const switches = r2(keys.reduce((s, i) => s + window.bodgePerSwitch(window.bodgeSwitch(i.sw || switchId)), 0));
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const knobs = e * P.perEncoder, caps = r2(k * (P.keycaps[keycaps] || 0));
  return { k, e, sw, mixed, keycaps, base, switches, knobs, caps, total: r2(base + switches + knobs + caps) };
};
