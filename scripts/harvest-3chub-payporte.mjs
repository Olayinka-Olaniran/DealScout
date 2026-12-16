// Harvest REAL listings from 3CHUB + PayPorte (both Shopify) via their
// public products.json feeds — store-owned catalogue data with live
// product URLs and NGN prices, harvested 2026-12-15.
//
// Usage:
//   node scripts/harvest-3chub-payporte.mjs            (dry run: counts only)
//   node scripts/harvest-3chub-payporte.mjs --apply    (merge into seed + db)
//
// Idempotent: existing product ids / offer URLs are skipped.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-15T00:00:00+01:00';
const APPLY = process.argv.includes('--apply');

const STORES = [
  { id: '3chub', name: '3CHUB', base: 'https://www.3chub.com' },
  { id: 'payporte', name: 'PayPorte', base: 'https://www.payporte.com' },
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 DealScout/1.0';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(url, attempts = 3) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (res.ok) return (await res.json()).products || [];
    if (res.status !== 429 && res.status < 500) throw new Error(`${url} HTTP ${res.status}`);
    const wait = 20000 * (attempt + 1);
    console.warn(`  ${url} -> HTTP ${res.status}, retrying in ${wait}ms (attempt ${attempt + 1}/${attempts})`);
    await sleep(wait);
  }
  throw new Error(`${url} still failing after retries`);
}

// Shopify exposes a default bare products.json feed that returns the
// catalogue in a single response. That's gentler than paginating with
// ?limit=&page=, which kept tripping the store edge's rate limiter (HTTP 429)
// under repeated probes. Fall back to paginated fetch only if the bare
// feed comes back empty/short.
async function fetchAll(base) {
  const bare = await fetchPage(`${base}/products.json`);
  if (bare.length >= 30) {
    console.log(`  ${base}: bare /products.json returned ${bare.length} items`);
    return bare;
  }
  console.warn(`  ${base}: bare feed returned ${bare.length} items; falling back to pagination`);
  const all = [...bare];
  for (let page = 1; page <= 25; page++) {
    const batch = await fetchPage(`${base}/products.json?limit=50&page=${page}`);
    all.push(...batch);
    if (batch.length < 50) break;
    await sleep(12000);
  }
  return all;
}

// Keyword classifier into the catalogue's 8 categories. Order matters:
// most specific first. Unmatched items are skipped, never force-fit.
const RULES = [
  ['Phones & Tablets', /\b(iphone|galaxy|tecno|infinix|redmi|poco|pixel|honor|nokia|itell|itel|tablet|ipad|smart ?phone|feature phone)\b/i],
  ['TV & Audio', /\b(soundbar|sound bar|bluetooth speaker|home theater|home theatre|earbud|earphone|headphone|headset|airpods|speaker|subwoofer|turntable)\b/i],
  ['TV & Audio', /\b(led tv|oled|qled|smart tv|43"|50"|55"|65"|32"|television)\b/i],
  ['Computing', /\b(laptop|notebook|chromebook|macbook|desktop|monitor|keyboard|mouse|printer|ssd|hard drive|usb drive|memory card)\b/i],
  ['Home & Kitchen', /\b(air fryer|blender|juicer|microwave|refrigerator|fridge|freezer|washing machine|standing fan|table fan|ceiling fan|electric kettle|kettle|toaster|oven|cookware|frying pan|pot set|dinnerware|vacuum|steam iron|ironing)\b/i],
  ['Home & Kitchen', /\b(sofa|armchair|dining table|bed frame|mattress|wardrobe|curtain|rug|carpet|bedding|duvet|pillow|blanket|towel)\b/i],
  ['Health & Wellness', /\b(vitamin|supplement|massage|massager|physiotherapy|thermometer|blood pressure|oximeter|fitness band|smart band|yoga|dumbbell|resistance band|massage gun)\b/i],
  ['Beauty & Personal Care', /\b(perfume|fragrance|oud|skincare|serum|moisturizer|moisturiser|sunscreen|face cream|body lotion|lipstick|lip gloss|foundation|makeup|mascara|nail polish|wig|hair (dryer|straightener|extension)|shampoo|conditioner|body wash|soap|deodorant|aftershave|shaving|trimmer|electric toothbrush)\b/i],
  ['Fashion', /\b(dress|gown|skirt|blouse|top$|t-shirt|shirt|trouser|jeans|jacket|hoodie|sweater|cardigan|jumpsuit|playsuit|romper|handbag|crossbody|backpack|tote|clutch|sneaker|sandal|heel|loafer|boot|trainer|slipper|sunglasses|necklace|bracelet|earring|ankara|gele|abaya|kaftan|swimsuit|bikini|lingerie|pajama|nightwear|underwear|bra\b|panty|panties|shorts|blazer|suit\b|tie\b)\b/i],
  ['Electronics', /\b(camera|dslr|mirrorless|drone|console|playstation|xbox|nintendo|gamepad|controller|power bank|solar panel|inverter|generator|router|wifi|smart watch|smartwatch|fitness tracker|projector|printer)\b/i],
];

function classify(p) {
  const hay = `${p.title} ${p.product_type || ''} ${p.vendor || ''}`.toLowerCase();
  for (const [cat, re] of RULES) if (re.test(hay)) return cat;
  return null;
}

function slugify(t) {
  return t.toLowerCase().replace(/[()\[\],.'"]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '').slice(0, 60);
}

function brandFrom(title, vendor, storeName) {
  const v = (vendor || '').trim();
  if (v && v.toLowerCase() !== storeName.toLowerCase() && !/apple/i.test(v) || (v && title.toUpperCase().startsWith(v.toUpperCase().replace(/[^A-Z0-9 ]/g, '')))) {
    // trust vendor only when it roughly matches the title start
  }
  const first = title.split(/\s+/)[0].replace(/[^A-Za-z0-9&+-]/g, '');
  return first || v || 'Generic';
}

function toProduct(store, p, seenIds) {
  const variant = p.variants?.[0];
  const price = Math.round(parseFloat(variant?.price || '0'));
  if (!price || price <= 0) return null;
  if (variant && variant.available === false) return null;
  const category = classify(p);
  if (!category) return null;

  const compareAt = Math.round(parseFloat(variant?.compare_at_price || '0'));
  const url = `${store.base}/products/${p.handle}`;
  const baseId = `${store.id}-2026-12-15-${slugify(p.title)}`;
  const n = (seenIds.get(baseId) || 0) + 1;
  seenIds.set(baseId, n);
  const id = n > 1 ? `${baseId}-${n}` : baseId;

  const offer = {
    platformId: store.id,
    platformName: store.name,
    currentPrice: price,
    originalPrice: compareAt > price ? compareAt : null,
    discountPercentage: compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : null,
    currency: 'NGN',
    productUrl: url,
    affiliateUrl: url,
    lastUpdated: DATE,
    inStock: true,
    condition: 'new',
    conditionNote: `New retail listing — harvested from ${store.name} catalogue 2026-12-15; confirm price & stock on the store page`,
    rating: null,
    ratingCount: null,
    sellerNote: `Official ${store.name} listing`,
    reviewQuality: 'unknown',
    sourceUrl: url,
  };

  return {
    id,
    name: p.title,
    description: `Live ${store.name} listing in ${category}, harvested 2026-12-15 — price as shown in the store catalogue. Confirm final price, stock and delivery terms on the store's own product page before paying.`,
    category,
    brand: brandFrom(p.title, p.vendor, store.name),
    images: [p.images?.[0]?.src || ''],
    tags: [category, store.name].filter(Boolean),
    specifications: { Source: `${store.name} (harvested 2026-12-15)`, Condition: 'New' },
    prices: [offer],
    bestPrice: offer,
    averagePrice: price,
  };
}

const harvested = [];
const cachePath = path.join(ROOT, 'scripts', 'harvested-3chub-payporte-2026-12-15.json');
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
for (const store of STORES) {
  let raw = [];
  if (Array.isArray(cache[store.id]) && cache[store.id].length) {
    raw = cache[store.id];
    console.log(`${store.name}: using cached feed (${raw.length} items)`);
  } else {
    try {
      raw = await fetchAll(store.base);
      cache[store.id] = raw;
      fs.writeFileSync(cachePath, JSON.stringify(cache), 'utf8');
    } catch (e) {
      console.error(`${store.name}: feed fetch failed — ${e.message}. Continuing without this store's catalogue items.`);
      raw = [];
    }
  }
  const seenIds = new Map();
  let skipped = 0;
  for (const p of raw) {
    const prod = toProduct(store, p, seenIds);
    if (prod) harvested.push(prod); else skipped += 1;
  }
  console.log(`${store.name}: fetched ${raw.length} catalogue items, usable ${raw.length - skipped}, skipped ${skipped} (no price / unavailable / unclassified)`);
  await sleep(20000);
}

const byCat = {};
const byStore = {};
for (const p of harvested) {
  byCat[p.category] = (byCat[p.category] || 0) + 1;
  byStore[p.prices[0].platformId] = (byStore[p.prices[0].platformId] || 0) + 1;
}
console.log('Harvested total:', harvested.length);
console.log('By store:', byStore);
console.log('By category:', byCat);

if (!APPLY) {
  console.log('\nDry run only — re-run with --apply to merge into lib/seed-data.json + data/db.json');
  process.exit(0);
}

function mergeInto(products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const urls = new Set(products.flatMap((p) => p.prices.map((o) => o.productUrl)));
  let added = 0;
  for (const np of harvested) {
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

const seedPath = path.join(ROOT, 'lib', 'seed-data.json');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const seedAdded = mergeInto(seed);
fs.writeFileSync(seedPath, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log(`seed-data.json: +${seedAdded} products -> ${seed.length} total`);

const dbPath = path.join(ROOT, 'data', 'db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
db.products = db.products || [];
const dbAdded = mergeInto(db.products);
fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
console.log(`db.json: +${dbAdded} products -> ${db.products.length} total`);
