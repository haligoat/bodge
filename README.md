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
Customers sign in with Google, share their link to unlock ordering, and get 15% off an order for each friend who joins.
1. Set up Firebase and paste its web settings into `config.js` as `firebase`. Steps: `../order-link/SETUP.md`.
2. Paste `firestore.rules` into Firebase. These rules are what really enforce accounts and discounts.
3. `orderEndpoint` (Formspree) is optional: it emails you a heads-up for each order.
