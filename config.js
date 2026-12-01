// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "",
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
    keycaps: { none: 0, standard: 0.35, "printed-pla": 1.25, "printed-abs": 1.5, "printed-cf": 2.0 },
    keycapLabels: { none: "no keycaps", standard: "standard keycaps", "printed-pla": "3D printed keycaps (PLA)", "printed-abs": "3D printed keycaps (ABS)", "printed-cf": "3D printed keycaps (carbon fiber PLA)" },
    // Base covers the PCB, controller, diodes and case, and grows with board size.
    bases: [ { upTo: 20, price: 15 }, { upTo: 70, price: 30 }, { upTo: Infinity, price: 40 } ],
  },
};

// One price function used by both the builder and the cart.
window.bodgeSwitch = id => window.BODGE.build.switches.find(s => s.id === id) || window.BODGE.build.switches[0];
window.bodgePrice = (layout, keycaps, switchId) => {
  if (keycaps === true) keycaps = "standard"; else if (!keycaps) keycaps = "none";
  const P = window.BODGE.build;
  const k = layout.filter(i => i.t === "k").length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0 };
  const base = P.bases.find(b => k <= b.upTo).price;
  const r2 = n => Math.round(n * 100) / 100;
  const sw = window.bodgeSwitch(switchId);
  const keys = layout.filter(i => i.t === "k");
  const switches = r2(keys.reduce((s, i) => s + window.bodgeSwitch(i.sw || switchId).packPrice / P.packSize, 0));
  const mixed = keys.some(i => i.sw && i.sw !== sw.id);
  const knobs = e * P.perEncoder, caps = r2(k * (P.keycaps[keycaps] || 0));
  return { k, e, sw, mixed, keycaps, base, switches, knobs, caps, total: r2(base + switches + knobs + caps) };
};
