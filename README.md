# Bodge

Simple hardware, cheap. A static store hosted on GitHub Pages.

## Add a product
Edit `products.json`:

```json
[
  {
    "id": "arrowpad",
    "name": "arrowPad",
    "description": "4 arrow keys + a knob. RGB. Does one thing.",
    "price": 12,
    "image": "images/arrowpad.jpg",
    "inStock": true
  }
]
```

Put images in `images/`. Then commit and push, and the site updates in about a minute.

## Turn on orders and accounts
Orders, signups and share links all go through Formspree (`orderEndpoint` in `config.js`): each email has a `bodge_data` block.
Customers make an account (kept in their browser), share their link to unlock ordering, and earn 15% off an order for each friend who makes an account with it.
Your Mac turns those emails into order folders and works out who has a reward: see `../order-link/SETUP.md`.
