# Bodge

Low-cost hardware, built by hand. Hosted on Cloudflare Pages, with no build step.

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

## Orders and accounts
- `functions/api/[[path]].js` is the server (Cloudflare Pages Functions). It needs a D1 database bound to the project as `DB`, and makes its own tables.
- `account.js` is the sign-in form, the account drawer and share links. `admin.html` and `admin.js` are the shop's private page.
- Orders are saved in the database and also emailed through Formspree (`orderEndpoint` in `config.js`).
- Customers share their link to unlock ordering, and get 10% off one order once a friend makes an account with it.
