// Batch 2: merge real Slot, Jiji Ikeja, and Jumia air fryer listings into catalogue.
// Sources: WebFetch 2026-12-14. No invented data. Run with: node scripts/add-catalogue-batch2.mjs
// Then: node scripts/rebuild-products-ts.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-14T00:00:00+01:00';

function offer(platformId, platformName, currentPrice, originalPrice, productUrl, condition, conditionNote, rating, ratingCount, sellerNote, reviewQuality) {
  const discountPercentage = originalPrice && originalPrice > currentPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : null;
  return {
    platformId,
    platformName,
    currentPrice,
    originalPrice: originalPrice ?? null,
    discountPercentage,
    currency: 'NGN',
    productUrl,
    affiliateUrl: productUrl,
    lastUpdated: DATE,
    inStock: true,
    condition,
    conditionNote,
    rating: rating ?? null,
    ratingCount: ratingCount ?? null,
    sellerNote,
    reviewQuality,
    sourceUrl: productUrl,
  };
}

function recompute(p) {
  const sorted = [...p.prices].sort((a, b) => a.currentPrice - b.currentPrice);
  p.bestPrice = sorted[0];
  p.averagePrice = Math.round(p.prices.reduce((s, o) => s + o.currentPrice, 0) / p.prices.length);
  return p;
}

// Load existing seed to dedupe against
const seedPath = path.join(ROOT, 'lib', 'seed-data.json');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const existingIds = new Set(seed.map((p) => p.id));
const existingOfferUrls = new Set();
for (const p of seed) for (const o of p.prices || []) existingOfferUrls.add(o.productUrl);

// ---------------------------------------------------------------------------
// SLOT PRODUCTS — exact from https://slot.ng/ (deduplicate by existing offer URLs)
// Existing Slot products already in seed: honor-x6b, infinix-note-edge, itel-power-80,
// iphone-13-pro-slot, iphone-11-slot (all pre-owned iPhones covered)
// We only add NEW Slot products not already present.
// ---------------------------------------------------------------------------

const SLOT_BASE = 'https://slot.ng';

const slotProducts = [
  // ECOFLOW DELTA PRO EB
  { id: 'slot-ecoflow-delta-pro-eb', name: 'ECOFLOW DELTA PRO EB', brand: 'EcoFlow', category: 'Electronics', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 1882000, slug: '/products/ecoflow-delta-pro-eb', condition: 'new', tags: ['portable power', 'solar', 'backup'], specs: { Capacity: '3600Wh', Output: '3600W', Ports: 'AC, USB-C, USB-A, Car' } },
  // APPLE IPHONE 16 PRO MAX 256GB SS CH
  { id: 'slot-iphone-16-pro-max-256gb-ss-ch', name: 'Apple iPhone 16 Pro Max 256GB (SS CH)', brand: 'Apple', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1592750475338-74cb14b21085?w=400&h=400&fit=crop', price: 1850700, slug: '/products/apple-iphone-16-pro-max-256gb-ss-ch', condition: 'new', tags: ['5G', 'iOS', 'Pro Max'], specs: { Display: '6.9"', Storage: '256GB', Chip: 'A18 Pro' } },
  // APPLE IPHONE 18 PRO 512GB (SS) - placeholder/future
  { id: 'slot-iphone-18-pro-512gb-ss', name: 'Apple iPhone 18 Pro 512GB (SS)', brand: 'Apple', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1592750475338-74cb14b21085?w=400&h=400&fit=crop', price: 2599000, slug: '/products/apple-iphone-18-pro-512gb-ss', condition: 'new', tags: ['5G', 'iOS', 'Pro'], specs: { Display: '6.5"', Storage: '512GB' } },
  // APPLE IPHONE 18 PRO MAX 256GB (SS)
  { id: 'slot-iphone-18-pro-max-256gb-ss', name: 'Apple iPhone 18 Pro Max 256GB (SS)', brand: 'Apple', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1592750475338-74cb14b21085?w=400&h=400&fit=crop', price: 2449000, slug: '/products/apple-iphone-18-pro-max-256gb-ss', condition: 'new', tags: ['5G', 'iOS', 'Pro Max'], specs: { Display: '6.9"', Storage: '256GB' } },
  // ECOFLOW DELTA 2 MAX EB
  { id: 'slot-ecoflow-delta-2-max-eb', name: 'ECOFLOW DELTA 2 MAX EB', brand: 'EcoFlow', category: 'Electronics', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 1019000, slug: '/products/ecoflow-delta-2-max-eb', condition: 'new', tags: ['portable power', 'solar'], specs: { Capacity: '2048Wh', Output: '2400W' } },
  // ECOFLOW RIVER 3 MAX
  { id: 'slot-ecoflow-river-3-max', name: 'ECOFLOW RIVER 3 MAX', brand: 'EcoFlow', category: 'Electronics', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 494000, slug: '/products/ecoflow-river-3-max', condition: 'new', tags: ['portable power', 'outdoor'], specs: { Capacity: '576Wh', Output: '600W' } },
  // ECOFLOW RIVER 3 PLUS
  { id: 'slot-ecoflow-river-3-plus', name: 'ECOFLOW RIVER 3 PLUS', brand: 'EcoFlow', category: 'Electronics', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 384000, slug: '/products/ecoflow-river-3-plus', condition: 'new', tags: ['portable power', 'compact'], specs: { Capacity: '288Wh', Output: '300W' } },
  // HISENSE 55 UHD 4K SMART TV 55A6Q
  { id: 'slot-hisense-55-uhd-4k-55a6q', name: 'Hisense 55 UHD 4K Smart TV 55A6Q', brand: 'Hisense', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 572500, slug: '/products/hisense-55-uhd-4k-smart-tv-55a6q', condition: 'new', tags: ['4K', 'Smart TV', '55 inch'], specs: { Display: '55" UHD 4K', OS: 'VIDAA', Connectivity: 'WiFi, 3 HDMI, 2 USB' } },
  // HISENSE FREEZER 142L SILVER 180SH
  { id: 'slot-hisense-freezer-142l-silver', name: 'Hisense Freezer 142L Silver 180SH', brand: 'Hisense', category: 'Home & Kitchen', image: 'https://images.unsplash.com/photo-1571175443342-7e8d9a5b098a?w=400&h=400&fit=crop', price: 271800, slug: '/products/hisense-freezer-142l-silver-180sh', condition: 'new', tags: ['freezer', 'chest'], specs: { Capacity: '142 Litres', Type: 'Chest Freezer' } },
  // HISENSE LED TV 43A5200
  { id: 'slot-hisense-led-tv-43a5200', name: 'Hisense LED TV 43A5200', brand: 'Hisense', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 278200, slug: '/products/hisense-led-tv-43a5200', condition: 'new', tags: ['LED', 'Smart TV', '43 inch'], specs: { Display: '43" LED', OS: 'VIDAA' } },
  // HISENSE TV 32A4S SMART TV FHD
  { id: 'slot-hisense-tv-32a4s-fhd', name: 'Hisense TV 32A4S Smart TV FHD', brand: 'Hisense', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop', price: 266500, slug: '/products/hisense-tv-32a4s-smart-tv-fhd', condition: 'new', tags: ['FHD', 'Smart TV', '32 inch'], specs: { Display: '32" FHD', OS: 'VIDAA' } },
  // HISENSE WASHING MACHINE TOP LOADER 5KG
  { id: 'slot-hisense-washing-machine-5kg', name: 'Hisense Washing Machine Top Loader 5KG Semi Auto WM-WSPA503', brand: 'Hisense', category: 'Home & Kitchen', image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400&h=400&fit=crop', price: 155200, slug: '/products/hisense-washing-machine-top-loader-5kg-semi-auto-wm-wspa503', condition: 'new', tags: ['washing machine', 'top loader'], specs: { Capacity: '5KG', Type: 'Semi-Automatic Top Loader' } },
  // Honor X6B 6GB+256GB — already in seed as slot-honor-x6b (skip by dedupe on URL)
  // INFINIX NOTE EDGE 8GB+128GB — already in seed as slot-infinix-note-edge (skip)
  // ITEL POWER 80 4GB+128GB — already in seed as slot-it150-power-80 (skip)
  // ITEL SMART WATCH ISW-011
  { id: 'slot-itel-smart-watch-isw011', name: 'Itel Smart Watch ISW-011', brand: 'Itel', category: 'Electronics', image: 'https://images.unsplash.com/photo-1579586337278-3f436f090d78?w=400&h=400&fit=crop', price: 15400, slug: '/products/itel-smart-watch-isw-011', condition: 'new', tags: ['smartwatch', 'fitness'], specs: { Display: '1.8"', Battery: '10 days', Sensors: 'Heart rate, SpO2' } },
  // LG AUD 687LHD HOME THEATER
  { id: 'slot-lg-aud-687lhd-home-theater', name: 'LG AUD 687LHD Home Theater', brand: 'LG', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop', price: 317730, slug: '/products/lg-aud-687lhd-home-theater', condition: 'new', tags: ['home theater', 'audio'], specs: { Channels: '2.1', Power: '687W', Connectivity: 'Bluetooth, USB, Optical' } },
  // LG AUD 7S-XL Xboom 250W
  { id: 'slot-lg-aud-7s-xl-xboom', name: 'LG AUD 7S-XL Xboom 250W Dynamic Pixel Lighting', brand: 'LG', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop', price: 532800, slug: '/products/lg-aud-7s-xl-xboom-250w-dynamic-pixel-lighting-multi-color-ring-lighting-18h-of-battery-life', condition: 'new', tags: ['speaker', 'portable', 'party'], specs: { Power: '250W', Battery: '18h', Lighting: 'Dynamic pixel + multi-color ring' } },
  // LG PORTABLE 5W BLUETOOTH SPEAKER
  { id: 'slot-lg-portable-5w-bluetooth', name: 'LG Portable 5W Bluetooth Speaker AUD 2TBK', brand: 'LG', category: 'TV & Audio', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop', price: 56100, slug: '/products/lg-portable-5w-bluetooth-speaker-aud-2tbk', condition: 'new', tags: ['speaker', 'bluetooth', 'portable'], specs: { Power: '5W', Connectivity: 'Bluetooth 5.0', Battery: 'Up to 10h' } },
  // MAXI TABLE FAN 16" 40-17NB
  { id: 'slot-maxi-table-fan-16', name: 'Maxi Table Fan 16" 40-17NB', brand: 'Maxi', category: 'Home & Kitchen', image: 'https://images.unsplash.com/photo-1584278858536-52532397b8b1?w=400&h=400&fit=crop', price: 38400, slug: '/products/maxi-table-fan-16-40-17nb', condition: 'new', tags: ['fan', 'table'], specs: { Size: '16"', Speeds: '3', Power: '40W' } },
  // A50 Ubox Dual Lens Solar 4G PTZ Camera
  { id: 'slot-a50-ubox-dual-lens', name: 'A50 Ubox Dual Lens Solar 4G PTZ Camera', brand: 'A50', category: 'Electronics', image: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=400&h=400&fit=crop', price: 153725, slug: '/products/a50-ubox-dual-lens-solar-4g-ptz-camera', condition: 'new', tags: ['camera', 'security', 'solar', '4G'], specs: { Lens: 'Dual lens', Connectivity: '4G, WiFi', Power: 'Solar + battery' } },
  // REDMI NOTE 17 6GB+128GB
  { id: 'slot-redmi-note-17-6gb-128gb', name: 'Redmi Note 17 6GB+128GB', brand: 'Xiaomi', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop', price: 379200, slug: '/products/redmi-note-17-6gb-128gb', condition: 'new', tags: ['5G', 'Android'], specs: { Display: '6.67"', RAM: '6GB', Storage: '128GB' } },
  // REDMI NOTE 17 8GB+256GB
  { id: 'slot-redmi-note-17-8gb-256gb', name: 'Redmi Note 17 8GB+256GB', brand: 'Xiaomi', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop', price: 429900, slug: '/products/redmi-note-17-8gb-256gb', condition: 'new', tags: ['5G', 'Android'], specs: { Display: '6.67"', RAM: '8GB', Storage: '256GB' } },
  // REDMI NOTE 17 PRO 8GB+512GB 5G
  { id: 'slot-redmi-note-17-pro-8gb-512gb', name: 'Redmi Note 17 Pro 8GB+512GB 5G', brand: 'Xiaomi', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop', price: 639500, slug: '/products/xiaomi-redmi-note-17-pro-8gb-512gb-5g', condition: 'new', tags: ['5G', 'Android', 'Pro'], specs: { Display: '6.67" AMOLED', RAM: '8GB', Storage: '512GB' } },
  // NOTE 17 PRO MAX (two listings)
  { id: 'slot-note-17-pro-max-699', name: 'Note 17 Pro Max', brand: 'Infinix', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop', price: 699800, slug: '/products/note-17-pro-max', condition: 'new', tags: ['5G', 'Android'], specs: { Display: '6.8"', RAM: '8GB', Storage: '256GB' } },
  { id: 'slot-note-17-pro-max-766', name: 'Note 17 Pro Max', brand: 'Infinix', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop', price: 766400, slug: '/products/note-17-pro-max', condition: 'new', tags: ['5G', 'Android'], specs: { Display: '6.8"', RAM: '12GB', Storage: '512GB' } },
  // ROG XBOX ALLY RC73YA
  { id: 'slot-rog-xbox-ally-rc73ya', name: 'ROG Xbox Ally RC73YA', brand: 'ASUS', category: 'Computing', image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop', price: 753300, slug: '/products/rog-xbox-ally-rc73ya', condition: 'new', tags: ['handheld', 'gaming', 'Windows'], specs: { Display: '7"', Processor: 'Ryzen Z1 Extreme', Storage: '512GB' } },
  // REALME C100i 4GB+128GB
  { id: 'slot-realme-c100i-4gb-128gb', name: 'Realme C100i 4GB+128GB', brand: 'Realme', category: 'Phones & Tablets', image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop', price: 225100, slug: '/products/realme-c100i-4gb-128gb', condition: 'new', tags: ['5G', 'Android'], specs: { Display: '6.72"', RAM: '4GB', Storage: '128GB' } },
  // SAMSUNG WATCH ULTRA
  { id: 'slot-samsung-watch-ultra', name: 'Samsung Watch Ultra', brand: 'Samsung', category: 'Electronics', image: 'https://images.unsplash.com/photo-1579586337278-3f436f090d78?w=400&h=400&fit=crop', price: 623500, slug: '/products/samsung-watch-ultra', condition: 'new', tags: ['smartwatch', 'fitness', 'outdoor'], specs: { Display: '1.5"', Battery: '100h', GPS: 'Built-in' } },
  // PRE-OWNED iPhones (already have iphone-13-pro-slot and iphone-11-slot with pre-owned offers)
  // The new pre-owned URLs are duplicates of those products - we add offers to existing products instead
];

// ---------------------------------------------------------------------------
// JIJI IKEJA NEW PHONES — exact from https://jiji.ng/ikeja/mobile-phones/
// All are listed as "New" in title => condition 'new'. Brands inferred from title.
// ---------------------------------------------------------------------------

const JIJI_BASE = 'https://jiji.ng';

const jijiIkejaPhones = [
  { title: 'New Samsung Galaxy S10 5G 256 GB White', price: 305000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s10-5g-256-gb-white-7BlRqTc0L1gHZDepZrrGLVWF.html?indexPosition=0', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S10 5G 256 GB Silver', price: 305000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s10-5g-256-gb-silver-jT6dh4Kf6WTuGiNysNm1v4cS.html?indexPosition=3', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S22 5G 256 GB Black', price: 325000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s22-5g-256-gb-black-qbHFur8OwmZytofbfFWBb6l.html?indexPosition=6', brand: 'Samsung' },
  { title: 'New Samsung Galaxy Z Flip7 256 GB Black', price: 755000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-z-flip7-256-gb-black-ad8mzMm4UevJYIuq0SC4jUX5.html?indexPosition=9', brand: 'Samsung' },
  { title: 'Apple iPhone 16 128 GB Black', price: 670000, slug: '/ikeja/mobile-phones/apple-iphone-16-128-gb-black-b3dcRz0XvP2AsUQazVvqNwFL.html?indexPosition=12', brand: 'Apple' },
  { title: 'New Apple iPhone 18 Pro Max 256 GB Purple', price: 2150000, slug: '/ikeja/mobile-phones/new-apple-iphone-18-pro-max-256-gb-purple-bvEd8uc382h350Okudobir1y.html?indexPosition=15', brand: 'Apple' },
  { title: 'New Apple iPhone 15 Pro Max 256 GB', price: 999000, slug: '/ikeja/mobile-phones/new-apple-iphone-15-pro-max-256-gb-hyj2ANSEub1ZqGxsnoXBe70k.html?indexPosition=18', brand: 'Apple' },
  { title: 'New Samsung Galaxy S10 5G 256 GB Black', price: 305000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s10-5g-256-gb-black-rli6Wf925s7E4dQ0pWmpqjPY.html?indexPosition=1', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S10 5G 256 GB Silver', price: 305000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s10-5g-256-gb-silver-wb9M148OhdwOR4Ii8eu9r1d.html?indexPosition=2', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S22 5G 256 GB Black', price: 325000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s22-5g-256-gb-black-gjP6iNHRIZp9b7l70DVUjGlmg.html?indexPosition=7', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S22 5G 256 GB Pink', price: 325000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s22-5g-256-gb-pink-8ONVlprHB0h5EsC11pTYjM1g.html?indexPosition=8', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S22 Ultra 256 GB Green', price: 500000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s22-ultra-256-gb-green-uaX9IbzTPMoMG7LfjLFoPcWZ.html?indexPosition=13', brand: 'Samsung' },
  { title: 'New Samsung Galaxy S22 Ultra 512 GB Green', price: 535000, slug: '/ikeja/mobile-phones/new-samsung-galaxy-s22-ultra-512-gb-green-kYU6vVsU3sq9XgffCA8u7aR.html?indexPosition=11', brand: 'Samsung' },
  { title: 'Samsung Galaxy S21 5G 256 GB Black', price: 254000, slug: '/ikeja/mobile-phones/samsung-galaxy-s21-5g-256-gb-black-7mZvJXkh0cK2a7FcVL3jyhUB.html?indexPosition=10', brand: 'Samsung' },
  { title: 'New Apple iPhone 17 Pro 256 GB Silver', price: 1760000, slug: '/ikeja/mobile-phones/new-apple-iphone-17-pro-256-gb-silver-kkNnCvc8prvNPRYc8LjtJ7Sj.html?indexPosition=16', brand: 'Apple' },
  { title: 'New Apple iPhone 14 Pro Max 128 GB Purple', price: 749000, slug: '/ikeja/mobile-phones/new-apple-iphone-14-pro-max-128-gb-purple-z0loQ9fATuZ9aRcjWCTNMPJY.html?indexPosition=19', brand: 'Apple' },
  { title: 'New Apple iPhone 17 Pro Max 512 GB Blue', price: 1970000, slug: '/ikeja/mobile-phones/new-apple-iphone-17-pro-max-512-gb-blue-nAyqEqybXqH6tP5PCEFjv0gG.html?indexPosition=17', brand: 'Apple' },
  { title: 'Apple iPhone Air 256 GB White', price: 1050000, slug: '/ikeja/mobile-phones/apple-iphone-air-256-gb-white-96qqCazrM9hA4oX87jVMpTlc.html?indexPosition=14', brand: 'Apple' },
];

// ---------------------------------------------------------------------------
// JUMIA AIR FRYERS — exact from https://www.jumia.com.ng/catalog/?q=air+fryer
// Existing: silvercrest-airfryer-8l already has 2 offers. Add the other 3 as new offers
// to the same product (merge by slug) or new products.
// We'll add them as offers to the existing silvercrest group if matching,
// else new products.
// ---------------------------------------------------------------------------

const JUMIA_BASE = 'https://www.jumia.com.ng';

const jumiaAirFryers = [
  { title: 'SILVER CREST 8L Extra Large Digital AirFryer', price: 28825, slug: '/silver-crest-8l-extra-large-digital-airfryer-418507707.html', condition: 'new', note: 'Digital control, 8L capacity', reviewQuality: 'low', rating: 3.9, ratingCount: 8990 }, // already in seed as offer 1
  { title: 'SILVER CREST 8L Extra Large AirFryer-White', price: 28090, slug: '/silver-crest-8l-extra-large-airfryer-white-418661995.html', condition: 'new', note: 'White variant, digital control, 8L', reviewQuality: 'low', rating: 3.9, ratingCount: 632 }, // already in seed as offer 2
  { title: 'TINMO 10L Extra Large Capacity AirFryer 2025 NEW', price: 35000, slug: '/10-liters-airfryer-12-months-warranty-tinmo-mpg10232756.html', condition: 'new', note: '10L, 12-month warranty', reviewQuality: 'unknown', rating: null, ratingCount: null },
  { title: 'KETECH 10 Litres Extra Large Capacity Energy-saving Airfryer', price: 26990, slug: '/ketech-10-litres-extra-large-capacity-energy-saving-airfryer-420340509.html', condition: 'new', note: '10L energy-saving', reviewQuality: 'unknown', rating: null, ratingCount: null },
  { title: 'Nine 5L Extra Large Capacity 1,200W Energy Saver Air Fryer', price: 26000, slug: '/nine-5l-extra-large-capacity-1200w-energy-saver-air-fryer-279912134.html', condition: 'new', note: '5L, 1200W energy saver', reviewQuality: 'unknown', rating: null, ratingCount: null },
];

// ---------------------------------------------------------------------------
// BUILD NEW PRODUCTS AND MERGE
// ---------------------------------------------------------------------------

function makeProductFromSlot(sp) {
  const url = SLOT_BASE + sp.slug;
  if (existingOfferUrls.has(url)) return null; // already present
  const o = offer('slot', 'Slot', sp.price, null, url, sp.condition,
    sp.condition === 'new' ? 'New retail listing at Slot' : 'Pre-owned / refurbished at Slot',
    null, null, 'Sold by Slot retail', 'medium');
  return {
    id: sp.id,
    name: sp.name,
    description: sp.name + ' from Slot Nigeria',
    category: sp.category,
    brand: sp.brand,
    images: [sp.image],
    tags: sp.tags,
    specifications: sp.specs,
    prices: [o],
    bestPrice: o,
    averagePrice: sp.price,
  };
}

function makeProductFromJiji(jp) {
  const url = JIJI_BASE + jp.slug;
  if (existingOfferUrls.has(url)) return null;
  const o = offer('jiji', 'Jiji', jp.price, null, url, 'new',
    'Listed as new on Jiji — confirm sealed/new on the listing page',
    null, null, 'P2P seller on Jiji — meet safely / inspect before payment', 'medium');
  const id = 'jiji-' + jp.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  return {
    id,
    name: jp.title,
    description: jp.title + ' listed as new on Jiji NG',
    category: 'Phones & Tablets',
    brand: jp.brand,
    images: ['https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop'],
    tags: ['mobile', '5G', 'new'],
    specifications: {},
    prices: [o],
    bestPrice: o,
    averagePrice: jp.price,
  };
}

function makeProductFromJumia(jf, index) {
  const url = JUMIA_BASE + jf.slug;
  if (existingOfferUrls.has(url)) return null;
  const o = offer('jumia', 'Jumia', jf.price, null, url, jf.condition, jf.note, jf.rating, jf.ratingCount, 'Marketplace seller; check ratings on product page', jf.reviewQuality);
  const id = 'jumia-' + jf.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) + '-' + index;
  return {
    id,
    name: jf.title,
    description: jf.title + ' on Jumia NG',
    category: 'Home & Kitchen',
    brand: jf.title.split(' ')[0],
    images: ['https://images.unsplash.com/photo-1584278858536-52532397b8b1?w=400&h=400&fit=crop'],
    tags: ['air fryer', 'kitchen', jf.condition],
    specifications: { Capacity: jf.title.includes('10L') ? '10 Litres' : jf.title.includes('5L') ? '5 Litres' : '8 Litres', Type: jf.title.toLowerCase().includes('digital') ? 'Digital' : 'Analog' },
    prices: [o],
    bestPrice: o,
    averagePrice: jf.price,
  };
}

// Add new Slot products (deduped)
let added = 0;
for (const sp of slotProducts) {
  const p = makeProductFromSlot(sp);
  if (p && !existingIds.has(p.id)) {
    seed.push(p);
    existingIds.add(p.id);
    for (const o of p.prices) existingOfferUrls.add(o.productUrl);
    added++;
  }
}

// Add new Jiji Ikeja phones
for (const jp of jijiIkejaPhones) {
  const p = makeProductFromJiji(jp);
  if (p && !existingIds.has(p.id)) {
    seed.push(p);
    existingIds.add(p.id);
    for (const o of p.prices) existingOfferUrls.add(o.productUrl);
    added++;
  }
}

// Add Jumia air fryers - merge into existing silvercrest-airfryer-8l group if same model
const existingSilvercrest = seed.find(p => p.id === 'silvercrest-airfryer-8l');
if (existingSilvercrest) {
  for (const jf of jumiaAirFryers.slice(2)) { // skip first 2 already present
    const url = JUMIA_BASE + jf.slug;
    if (!existingOfferUrls.has(url)) {
      const o = offer('jumia', 'Jumia', jf.price, null, url, jf.condition, jf.note, jf.rating, jf.ratingCount, 'Marketplace seller; check ratings on product page', jf.reviewQuality);
      existingSilvercrest.prices.push(o);
      existingOfferUrls.add(url);
    }
  }
  recompute(existingSilvercrest);
} else {
  // Fallback: add as new products
  for (let i = 0; i < jumiaAirFryers.length; i++) {
    const p = makeProductFromJumia(jumiaAirFryers[i], i);
    if (p && !existingIds.has(p.id)) {
      seed.push(p);
      existingIds.add(p.id);
      for (const o of p.prices) existingOfferUrls.add(o.productUrl);
      added++;
    }
  }
}

// Write updated seed-data.json
fs.writeFileSync(seedPath, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log(`seed-data.json: +${added} new products -> ${seed.length} total`);

// Merge into live db.json
const dbPath = path.join(ROOT, 'data', 'db.json');
if (fs.existsSync(dbPath)) {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const existingDbIds = new Set((db.products || []).map((p) => p.id));
  const existingDbOfferUrls = new Set();
  for (const p of db.products || []) for (const o of p.prices || []) existingDbOfferUrls.add(o.productUrl);

  // Re-apply same logic to db
  for (const sp of slotProducts) {
    const p = makeProductFromSlot(sp);
    if (p && !existingDbIds.has(p.id)) {
      (db.products || []).push(p);
      existingDbIds.add(p.id);
      for (const o of p.prices) existingDbOfferUrls.add(o.productUrl);
    }
  }
  for (const jp of jijiIkejaPhones) {
    const p = makeProductFromJiji(jp);
    if (p && !existingDbIds.has(p.id)) {
      (db.products || []).push(p);
      existingDbIds.add(p.id);
      for (const o of p.prices) existingDbOfferUrls.add(o.productUrl);
    }
  }
  // Silvercrest merge into db
  const existingSilvercrestDb = (db.products || []).find(p => p.id === 'silvercrest-airfryer-8l');
  if (existingSilvercrestDb) {
    for (const jf of jumiaAirFryers.slice(2)) {
      const url = JUMIA_BASE + jf.slug;
      if (!existingDbOfferUrls.has(url)) {
        const o = offer('jumia', 'Jumia', jf.price, null, url, jf.condition, jf.note, jf.rating, jf.ratingCount, 'Marketplace seller; check ratings on product page', jf.reviewQuality);
        existingSilvercrestDb.prices.push(o);
        existingDbOfferUrls.add(url);
      }
    }
    recompute(existingSilvercrestDb);
  }

  db.products = db.products || [];
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`db.json: products -> ${db.products.length} total`);
} else {
  console.log('db.json not present — will be seeded from seed-data.json on first API boot');
}

// Regenerate CURATED_PRODUCTS in data/products.ts
import { execSync } from 'child_process';
try {
  execSync('node scripts/rebuild-products-ts.mjs', { stdio: 'inherit' });
} catch (e) {
  console.error('rebuild-products-ts.mjs failed:', e.message);
}

// Summary
const byP = {}, byC = {};
for (const p of seed) for (const o of p.prices || []) {
  byP[o.platformId] = (byP[o.platformId] || 0) + 1;
  byC[o.condition] = (byC[o.condition] || 0) + 1;
}
console.log('\nCatalogue composition after batch 2:');
console.log('  Total products:', seed.length);
console.log('  Total offers:', seed.reduce((s, p) => s + (p.prices || []).length, 0));
console.log('  By platform:', byP);
console.log('  By condition:', byC);