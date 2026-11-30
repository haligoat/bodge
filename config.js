// Bodge settings: edit these.
window.BODGE = {
  // 1. Make a free form at https://formspree.io (it emails you every order).
  // 2. Paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz"
  orderEndpoint: "",
  currency: "USD",
  // Custom board pricing (builder.html)
  // Switches are charged per Akko 45-pack (Micro Center, $17.99), rounded up to whole packs.
  build: { base: 12, packSize: 45, packPrice: 17.99, perEncoder: 6 },
};
