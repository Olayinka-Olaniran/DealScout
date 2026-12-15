# DealScout — Licensing & Affiliate Notes

## Context
DealScout is a **price-comparison aggregator**. It does NOT process payments, hold inventory, or fulfil orders. Every **Buy Now / View Deal** link opens the **merchant's own product page** (or the specific classified/used listing on Jiji). Payment, delivery, returns, and any seller disputes are handled entirely by that merchant.

## Platforms (as of 2026-12-14)

Konga, Temu, Shein, eBay, AliExpress and Amazon were all removed after live testing (2026-12-15): Konga/Temu/Shein/eBay served JS shells, captcha walls or 403s; AliExpress 301s wholesale search to a bot wall; Amazon served a 404 to the fetcher. None carried readable catalogue listings. Only Jumia, Jiji and Slot remain — all with real, harvested live listings.

### Jumia (NG)
- Affiliate program: Jumia Affiliate Program — publishers earn commission on referred orders.
- Data use: outbound links only; no large-scale scraping. Current listings are manually curated from live product pages.
- Links: direct product page URLs (e.g. `jumia.com.ng/samsung-galaxy-a54-5g-...html`).
- Note: marketplace sellers set their own prices and stock; DealScout links to the specific listing.

### Jiji (NG)
- Affiliate program: **none found** — Jiji is a P2P classifieds marketplace (mostly used items). No public affiliate programme.
- Data use: no large-scale scraping; outbound links to individual seller listings only. Condition is **used** unless explicitly stated otherwise. Seller verification badges (Verified ID, years on Jiji) are surfaced where available.
- Links: direct listing URLs (e.g. `jiji.ng/ikeja/mobile-phones/samsung-galaxy-a54-...html`).
- Note: buyer must inspect device IMEI, battery health, accessories, and meet safely before payment.

### Slot (NG)
- Affiliate program: **none found** — Slot is a Nigerian consumer-electronics chain that also lists pre-owned devices.
- Data use: outbound links to retailer product pages. Condition is **pre-owned** for used listings.
- Links: direct product page URLs (e.g. `slot.ng/products/pre-owned-apple-iphone-13-pro-128gb`).
- Note: retailer-vetted devices; check battery health and warranty terms on Slot before payment.

### 3CHUB (NG)
- Affiliate program: **none found** — 3CHUB is a Lagos gadget store (Shopify). No public affiliate programme.
- Data use: outbound links to retailer product pages. Prices are NGN; condition is **new** unless otherwise stated.
- Links: direct product page URLs (e.g. `www.3chub.com/products/iphone-15-pro-max`).
- Note: own-vetted gadgets; confirm delivery terms and warranty on the 3CHUB site before payment.

### PayPorte (NG)
- Affiliate program: **none found** — PayPorte is a Nigerian general retailer (Shopify). No public affiliate programme.
- Data use: outbound links to retailer product pages. Prices are NGN; condition is **new** unless otherwise stated.
- Links: direct product page URLs (e.g. `www.payporte.com/products/sequin-ruched-hand-chain-bag`).
- Note: fashion + home goods; inspect product details and sizing on the PayPorte site before payment.

## Compliance
- Outbound merchant links use `rel="noopener noreferrer sponsored nofollow"`.
- Affiliate disclosure visible on the page: *links currently go straight to the merchant (no tracking added yet); if affiliate enrolment is approved later, links will carry tracking and we may earn a commission — disclosed here.*
- No user payment data collected; price alerts stored in browser `localStorage` only (MVP).
- Curated listings are clearly labelled with the date they were sourced (`2026-12-13`); prices are snapshots — **always confirm final price, condition, and seller terms on the store's own page**.
- Condition (new / used / pre-owned / refurbished) and review quality are surfaced per offer because a cheaper used listing is not automatically a better deal.
- GDPR / NDPR: email alerts are opt-in only, stored locally, with an explicit remove button.

## Before production
1. Enrol in each platform's affiliate program and verify its Terms of Service.
2. Confirm robots.txt / data-use policy for price display.
3. Replace manually curated listings with approved feeds / APIs where available; add `lastUpdated` timestamps.
4. Add caching (6 h TTL recommended) to reduce platform load.
5. Ensure affiliate disclosure remains visible and accurate.
