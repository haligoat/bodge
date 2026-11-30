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

## Turn on orders
1. Make a free form at https://formspree.io.
2. Paste the endpoint into `config.js` as `orderEndpoint`.
3. Every order arrives in your email with the items, total, name, email and address. Reply to the customer with payment details.
