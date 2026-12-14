// Append the 2026-12-15 harvested Jumia listings to the DealScout catalogue
// so every category has at least 50 products.
//
// Source: scripts/harvested-listings-2026-12-15.json — real Jumia NG search-page
// listings fetched 2026-12-15 via WebFetch. Fields: title | price | was | rating(count) | url.
// One offer per product unless noted. Idempotent: existing product ids / offer URLs
// are skipped, in both lib/seed-data.json and data/db.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-15T00:00:00+01:00';
const harvested = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'harvested-listings-2026-12-15.json'), 'utf8'));
// Batch 2 (2026-12-15b): fresh Jumia search pages fetched after the first merge.
const harvestedBPath = path.join(ROOT, 'scripts', 'harvested-listings-2026-12-15b.json');
if (fs.existsSync(harvestedBPath)) {
  const harvestedB = JSON.parse(fs.readFileSync(harvestedBPath, 'utf8'));
  for (const [cat, items] of Object.entries(harvestedB)) {
    if (Array.isArray(items)) harvested[cat] = [...(harvested[cat] || []), ...items];
  }
}

// Per-category stock imagery (Unsplash). These are deliberate category-level
// stock photos, not per-listing shots — the listing itself lives at the URL.
const IMAGE_BY_CATEGORY = {
  'TV & Audio': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
  'Home & Kitchen': 'https://images.unsplash.com/photo-1584278858536-52532397b8b1?w=400&h=400&fit=crop',
  'Electronics': 'https://images.unsplash.com/photo-1579586337278-3f436f090d78?w=400&h=400&fit=crop',
  'Computing': 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop',
  'Fashion': 'https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=400&h=400&fit=crop',
  'Beauty & Personal Care': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
  'Health & Wellness': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=400&fit=crop',
};

// Two harvested listings share a title/price; keep them distinguishable.
const TITLE_OVERRIDES = {
  'https://www.jumia.com.ng/generic-100w-3-in-1-fast-charging-cable-with-led-power-display-braided-multi-charger-cord-usb-a-to-2type-c-420257208.html': '100W 3-in-1 Fast Charging Cable with LED Power Display, Braided Multi-Charger Cord (USB-A to 2x Type-C)',
};
const ASHION_URLS = [
  'https://www.jumia.com.ng/ashion-big-size-39-48-mens-martin-boots-thick-platform-sole-hightop-work-boots-laceup-pu-leather-combat-ankle-boots-nonslip-wearresistant-outdoor-casual-motorcycle-boots-for-men-377713228.html',
  'https://www.jumia.com.ng/ashion-big-size-39-48-mens-martin-boots-thick-platform-sole-hightop-work-boots-laceup-pu-leather-combat-ankle-boots-nonslip-wearresistant-outdoor-casual-motorcycle-boots-for-men-273625652.html',
];

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[()\[\],.'"]/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '')
    .slice(0, 60);
}

function reviewQuality(ratingCount) {
  if (ratingCount == null) return 'unknown';
  if (ratingCount >= 500) return 'high';
  if (ratingCount >= 50) return 'medium';
  return 'low';
}

function offer(price, was, url, rating, ratingCount) {
  const discountPercentage = was && was > price ? Math.round(((was - price) / was) * 100) : null;
  return {
    platformId: 'jumia',
    platformName: 'Jumia',
    currentPrice: price,
    originalPrice: was ?? null,
    discountPercentage,
    currency: 'NGN',
    productUrl: url,
    affiliateUrl: url,
    lastUpdated: DATE,
    inStock: true,
    condition: 'new',
    conditionNote: 'New retail listing — harvested from Jumia search 2026-12-15; confirm price & stock on the store page',
    rating: rating ?? null,
    ratingCount: ratingCount ?? null,
    sellerNote: 'Marketplace seller; check seller ratings on the product page',
    reviewQuality: reviewQuality(ratingCount),
    sourceUrl: url,
  };
}

function brandFrom(item) {
  if (item.brand) return item.brand;
  const firstWord = item.title.split(/\s+/)[0].replace(/[^A-Za-z0-9&+-]/g, '');
  return firstWord || 'Generic';
}

function buildProducts() {
  const products = [];
  // Guard against slug collisions: titles truncated at 60 chars can collide
  // (e.g. two ASHION boot listings, two EliteBook 840 G6 listings). Suffix
  // repeats with -2, -3 so each real listing keeps a unique product id.
  const seenIds = new Map();
  for (const [category, items] of Object.entries(harvested)) {
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (!item.url || !item.price) continue;
      let title = item.title;
      if (TITLE_OVERRIDES[item.url]) title = TITLE_OVERRIDES[item.url];
      const isAshion = ASHION_URLS.includes(item.url);
      if (isAshion) {
        title = item.url.endsWith('-273625652.html')
          ? "ASHION Big Size 39-48 Men's Martin Boots, Thick Platform Sole High-Top Work Boots (Listing B)"
          : "ASHION Big Size 39-48 Men's Martin Boots, Thick Platform Sole High-Top Work Boots (Listing A)";
      }
      let id = `jumia-2026-12-15-${slugify(title)}`;
      const count = (seenIds.get(id) || 0) + 1;
      seenIds.set(id, count);
      if (count > 1) id = `${id}-${count}`;
      const o = offer(item.price, item.was, item.url, item.rating, item.ratingCount);
      const brand = item.brand || brandFrom(item);
      products.push({
        id,
        name: title,
        description: `Live Jumia listing in ${category}, harvested 2026-12-15 — price and rating as shown on the search page. Confirm final price, stock and delivery terms on the store's own product page before paying.`,
        category,
        brand,
        images: [IMAGE_BY_CATEGORY[category] || IMAGE_BY_CATEGORY['Electronics']],
        tags: [category, brand].filter(Boolean),
        specifications: { Source: 'Jumia NG (harvested 2026-12-15)', Condition: 'New' },
        prices: [o],
        bestPrice: o,
        averagePrice: item.price,
      });
    }
  }
  return products;
}

function mergeInto(products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const urls = new Set(products.flatMap((p) => p.prices.map((o) => o.productUrl)));
  let added = 0;
  for (const np of buildProducts()) {
    if (byId.has(np.id)) continue;
    const url = np.prices[0].productUrl;
    if (urls.has(url)) continue;
    products.push(np);
    byId.set(np.id, np);
    urls.add(url);
    added += 1;
  }
  return added;
}

// 1) Seed file (used to hydrate a fresh db.json on first boot)
const seedPath = path.join(ROOT, 'lib', 'seed-data.json');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const seedAdded = mergeInto(seed);
fs.writeFileSync(seedPath, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log(`seed-data.json: +${seedAdded} products -> ${seed.length} total`);

// 2) Live database (what /api/products serves right now)
const dbPath = path.join(ROOT, 'data', 'db.json');
if (fs.existsSync(dbPath)) {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  db.products = db.products || [];
  const dbAdded = mergeInto(db.products);
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`db.json: +${dbAdded} products -> ${db.products.length} total`);
} else {
  console.log('db.json not present yet — first API boot will seed from seed-data.json');
}
