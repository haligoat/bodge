// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "",
  currency: "USD",
  // Custom board pricing (builder.html)
  // Custom board pricing (builder.html). Edit the numbers here.
  build: {
    perSwitch: 17.99 / 45, // Akko 45-pack at Micro Center, about $0.40 each
    perEncoder: 6,
    perKeycap: 0.35,       // optional keycaps, about $35 for a full set
    // Base covers the PCB, controller, diodes and case, and grows with board size.
    bases: [ { upTo: 20, price: 15 }, { upTo: 70, price: 30 }, { upTo: Infinity, price: 40 } ],
  },
};

// One price function used by both the builder and the cart.
window.bodgePrice = (layout, keycaps) => {
  const P = window.BODGE.build;
  const k = layout.filter(i => i.t === "k").length, e = layout.filter(i => i.t === "e").length;
  if (!k && !e) return { k, e, base: 0, switches: 0, knobs: 0, caps: 0, total: 0 };
  const base = P.bases.find(b => k <= b.upTo).price;
  const r2 = n => Math.round(n * 100) / 100;
  const switches = r2(k * P.perSwitch), knobs = e * P.perEncoder, caps = keycaps ? r2(k * P.perKeycap) : 0;
  return { k, e, base, switches, knobs, caps, total: r2(base + switches + knobs + caps) };
};
