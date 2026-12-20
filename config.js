// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "https://formspree.io/f/xbgovbpn",
  // Accounts: paste your Firebase web app settings here (see ../order-link/SETUP.md). These are public, not secrets.
  // While this is null, nobody can order.
  firebase: null,
  currency: "USD",
  // Custom board pricing (builder.html)
  // Custom board pricing (builder.html). Edit the numbers here.
  build: {
    // Akko switches in stock at Micro Center Santa Clara (checked Nov 30 2026). Price is per 45-pack.
    switches: [
      { id: "cream-yellow-v3", name: "Akko Cream Yellow Pro V3", type: "linear", packPrice: 12.99 },
      { id: "green-fog", name: "Akko x MonsGeek Green Fog", type: "", packPrice: 13.99 },
      { id: "creamy-cyan", name: "Akko Creamy Cyan", type: "clicky", packPrice: 13.99 },
      { id: "bittersweet", name: "Akko Bittersweet", type: "", packPrice: 16.99 },
      { id: "cream-black-v3", name: "Akko V3 Cream Black Pro", type: "linear", packPrice: 17.99 },
      { id: "creamy-yellow-v5", name: "Akko V5 Creamy Yellow Pro", type: "linear", packPrice: 17.99 },
      { id: "creamy-blue-v5", name: "Akko V5 Creamy Blue Pro", type: "tactile", packPrice: 17.99 },
      { id: "starlit", name: "Akko Starlit", type: "", packPrice: 17.99 },
    ],
    packSize: 45,
    perEncoder: 6,
    // Keycap choices. Prices are per key. Printed prices are guesses (PLA base, ABS and carbon fiber cost more): confirm with your print cost.
    keycaps: { none: 0, standard: 0.35, "printed-pla": 0.5, "printed-abs": 0.6, "printed-cf": 0.85 },
    keycapLabels: { none: "no keycaps", standard: "standard keycaps", "printed-pla": "3D printed keycaps (PLA)", "printed-abs": "3D printed keycaps (ABS)", "printed-cf": "3D printed keycaps (carbon fiber PLA)" },
    // Base covers the PCB, controller, diodes and case. $15 up to 20 keys, then +$0.25 per extra key (no price jumps).
    baseFlat: 15, baseFlatKeys: 20, basePerKeyAfter: 0.25,
  },
};

// One price function used by both the builder and the cart.
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgePrice = (layout, keycaps, switchId) => {
  if (keycaps === true) keycaps = "standard"; else if (!keycaps) keycaps = "none";
  const P = window.BODGE.build;
  const k = layout.filter(i => i.t === "k").length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0 };
  const r2 = n => Math.round(n * 100) / 100;
  const base = r2(P.baseFlat + Math.max(0, k - P.baseFlatKeys) * P.basePerKeyAfter);
  const sw = window.bodgeSwitch(switchId);
  const keys = layout.filter(i => i.t === "k");
  const switches = r2(keys.reduce((s, i) => s + window.bodgeSwitch(i.sw || switchId).packPrice / P.packSize, 0));
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const knobs = e * P.perEncoder, caps = r2(k * (P.keycaps[keycaps] || 0));
  return { k, e, sw, mixed, keycaps, base, switches, knobs, caps, total: r2(base + switches + knobs + caps) };
};
