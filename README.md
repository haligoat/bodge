# Bodge

Cheap hardware, built by hand. A static store hosted on GitHub Pages, with no build step.

- `site.js` writes the pages, `styles.css` styles them, `app.js` runs the home page and cart.
- `dots.js` is the dot-grid lettering: the logo, the big sign that spells what you type, and the price.
- `motion.js` is the movement: the dot wipe between pages, tilt and light, rising headings and the take-apart scene.
- `board.js` draws every keyboard from the real tile list (`tiles.js`) and holds the switch picker both builders share.
- `tilebuilder.js` is the size and macropad picker, `builder.js` the free layout. Prices come from `config.js`.
- After changing a script or the styles, bump its `?v=` in `index.html` or `site.js` so browsers fetch the new one.

## Add a product
Keyboards, macropads and custom builds have their own sections. Anything else you add to `products.json` shows up in a "More hardware" section, which stays hidden until there is something in it:

```json
[
  {
    "id": "arrowpad",
    "name": "arrowPad",
    "description": "4 arrow keys + a knob. RGB. Does one thing.",
    "price": 12,
    "inStock": true
  }
]
```

Then commit and push, and the site updates in about a minute.

## Turn on orders and accounts
Orders, signups and share links all go through Formspree (`orderEndpoint` in `config.js`): each email has a `bodge_data` block.
Customers make an account (kept in their browser), share their link to unlock ordering, and get 10% off one order once a friend makes an account with it.
Your Mac turns those emails into order folders and works out who has a reward: see `../order-link/SETUP.md`.
