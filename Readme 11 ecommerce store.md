# Koonage Store — Curated Tech & Lifestyle Goods

**Live Demo:** https://olayinka-olaniran.github.io/Assessment_Project_11/
**Repository:** https://github.com/Olayinka-Olaniran/Assessment_Project_11

A fully client-side e-commerce storefront demo for curated tech and lifestyle products.

## Overview

The storefront lets users browse a featured product catalog, filter by category, search products, add items to a cart, and view the cart drawer. The entire storefront is a single-page vanilla JavaScript app with Tailwind CSS via CDN, ES module data layer, and localStorage persistence for the cart.

## Features

- Product grid with 10+ curated products
- Category filtering via category chips
- Live search across title, description, and category
- Shopping cart with item quantity management and subtotal/total
- Cart persistence via localStorage
- Product detail modal (currently placeholder — would hold full product info)
- Cart drawer with overlay
- Smooth fade-in animations and hover effects
- Skip link for keyboard accessibility

## Tech Stack

- HTML5
- Tailwind CSS (via CDN)
- Vanilla JavaScript (ES modules, localStorage, DOM events)
- No backend — entirely static

## Project Structure

```
Assessment_Project_11/
├── index.html              # Page shell: header, products grid, cart drawer, modals, JS mount
├── data.js                 # Exported `products[]` and derived `CATEGORIES[]`
├── WeeklyAssessment11.js  # State (category, search, cart), render logic
└── WeeklyAssessment11.css # Styling overrides + animations
```

## How to Run

```bash
# Option 1: open directly
open index.html

# Option 2: serve locally
npx serve .
```

## Notes

The cart uses `localStorage` under the key `koonageStore_cart`. Checkout currently shows a friendly summary alert — no backend payment integration yet (that's intentionally out of scope for the assessment project). The product detail modal currently accepts the selected product and displays its name — full detail views would live behind a future extension.

## Out of Scope

- Real payment processing
- Backend order persistence
- User authentication
- Real product imagery (emoji + gradient placeholders) — future work would use real assets.