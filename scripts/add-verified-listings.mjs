// Append real, live-verified listings (fetched 2026-12-14) to the DealScout
// catalogue so every category / store / condition pill returns results.
//
// Sources (WebFetch of live search pages, values copied exactly):
//  - Jumia NG search pages: hisense tv, hp laptop, fridge, kettle, makeup,
//    refurbished, microwave, dress, blood pressure monitor, sneakers
//  - AliExpress search page: usb cable (NGN prices shown)
//  - Jiji NG category page: samsung galaxy a54 (one extra used listing)
// Konga / Temu / Shein / Amazon / eBay returned no readable listings to
// automated fetch (JS shell / 403 / 503) — they are NOT seeded with
// invented products; their pills show an honest "search directly" link.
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

function group(id, name, description, category, brand, image, tags, specifications, offers) {
  const sorted = [...offers].sort((a, b) => a.currentPrice - b.currentPrice);
  const averagePrice = Math.round(offers.reduce((s, o) => s + o.currentPrice, 0) / offers.length);
  return { id, name, description, category, brand, images: [image], tags, specifications, prices: offers, bestPrice: sorted[0], averagePrice };
}

const J = 'https://www.jumia.com.ng';

const NEW_PRODUCTS = [
  group('hisense-55-tv',
    'Hisense 55" UHD 4K Smart TV (55A6N / 55A6Q)',
    '55-inch 4K smart TV listed on Jumia with 1-year warranty. The 43-inch sibling sits in the same group so the size-vs-price jump is visible.',
    'TV & Audio', 'Hisense',
    'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop',
    ['4K', 'Smart TV', '55 inch'],
    { Display: '55-inch UHD 4K', Warranty: '1 Year', Connectivity: 'WiFi, LAN, 3 HDMI, 2 USB' },
    [
      offer('jumia', 'Jumia', 485000, 550000, `${J}/hisense-55-inches-uhd-4k-smart-tv-55a6n-55a6q-black-1-year-warranty-85015950.html`, 'new', 'New retail listing', 4.5, 196, 'Confirm warranty terms on the product page', 'medium'),
      offer('jumia', 'Jumia', 323400, 560000, `${J}/hisense-43-inches-uhd-smart-netflix-youtube-television-420200006.html`, 'new', 'New retail listing (43-inch variant listed separately on Jumia)', 5.0, 5, '43-inch model — smaller screen, much lower price', 'low'),
    ]),

  group('hp-probook-11',
    'HP ProBook 11 X360 Laptop (Refurbished grade, see condition note)',
    'Budget convertible laptop listing. Rating 3.8 from 52 buyers — middling review signal for the price; check the store page before paying.',
    'Computing', 'HP',
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
    ['Laptop', '2-in-1', 'Windows'],
    { Display: '11.6-inch Touchscreen', RAM: '4GB', Storage: '128GB SSD', OS: 'Windows 11 Pro' },
    [
      offer('jumia', 'Jumia', 200000, 400000, `${J}/hp-probook-11-x360-touchscreen-intel-celeron-128gb-ssd-4gb-ram-windows10-pro-free-usb-light-419161801.html`, 'new', 'New retail listing (title says nothing about refurbished — verify on store page)', 3.8, 52, 'Marketplace seller; free USB light included', 'medium'),
    ]),

  group('microwave-25l-generic',
    'Microwave Oven 25L + 12 Months Warranty',
    '25-litre microwave with warranty, listed at roughly half the Hisense price — the budget option, no rating shown on the search page.',
    'Home & Kitchen', 'Generic',
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
    ['Microwave', '25L'],
    { Capacity: '25 Litres', Warranty: '12 Months' },
    [
      offer('jumia', 'Jumia', 49997, 95000, `${J}/microwave-oven-25liter-12-months-warranty-generic-mpg12089105.html`, 'new', 'New retail listing', null, null, 'No rating shown on search page — check before paying', 'unknown'),
      offer('jumia', 'Jumia', 61750, 70000, `${J}/microwave-griller-coffee-maker-3-in-1-breakfast-sokany-mpg3833403.html`, 'new', 'New retail listing', 3.7, 19, '3-in-1: microwave, griller, coffee maker', 'medium'),
    ]),

  group('hisense-microwave-20l',
    'Hisense 2026 Digital Microwave Oven 20L',
    'Branded 20L digital microwave. Smaller and dearer than the generic 25L above — brand premium vs capacity trade-off.',
    'Home & Kitchen', 'Hisense',
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
    ['Microwave', 'Digital'],
    { Capacity: '20 Litres', Display: 'Digital' },
    [
      offer('jumia', 'Jumia', 109600, 151000, `${J}/hisense-2026-digital-microwave-oven-20l-419251112.html`, 'new', 'New retail listing', 4.3, 21, 'Branded unit; confirm delivery terms', 'medium'),
    ]),

  group('skyrun-75l-fridge',
    'Skyrun 75 Litres Double Door Fridge (BCD-95J)',
    'Compact 75L double-door fridge on Jumia. Rating 3.8 (190 reviews) — read the reviews before ordering a fridge.',
    'Home & Kitchen', 'Skyrun',
    'https://images.unsplash.com/photo-1571175443342-7e8d9a5b098a?w=400&h=400&fit=crop',
    ['Fridge', '75L'],
    { Capacity: '75 Litres', Configuration: 'Double door, top freezer', Color: 'Silver' },
    [
      offer('jumia', 'Jumia', 145540, 223490, `${J}/skyrun-75-litres-double-door-top-mount-fridge-bcd-95j-silver-418785562.html`, 'new', 'New retail listing', 3.8, 190, 'Confirm delivery and installation on Jumia', 'medium'),
    ]),

  group('kettle-2l',
    '2 Litres Quality Stainless Steel Whistling Kettle',
    'Budget 2L kettle. Few reviews (3) but 4.3 average — thin signal, shown honestly as low.',
    'Home & Kitchen', 'Generic',
    'https://images.unsplash.com/photo-1594212483020-0e0a6d2c9b8a?w=400&h=400&fit=crop',
    ['Kettle', '2L', 'Stainless steel'],
    { Capacity: '2 Litres', Material: 'Stainless steel' },
    [
      offer('jumia', 'Jumia', 10999, 11500, `${J}/generic-2-litres-quality-stainless-steel-whistling-kettle-128897952.html`, 'new', 'New retail listing', 4.3, 3, 'Thin review signal — only 3 ratings', 'low'),
    ]),

  group('syinix-kettle',
    'Syinix 2.2L Electric Kettle (Silver)',
    'Electric kettle with 17,153 ratings at 3.9 — the high-volume, middling-score option. Huge review base, average quality signal.',
    'Home & Kitchen', 'Syinix',
    'https://images.unsplash.com/photo-1594212483020-0e0a6d2c9b8a?w=400&h=400&fit=crop',
    ['Kettle', 'Electric', '2.2L'],
    { Capacity: '2.2 Litres', Type: 'Electric' },
    [
      offer('jumia', 'Jumia', 6800, 7229, `${J}/syinix-2.2l-electric-kettle-silver-ske22u1-363941133.html`, 'new', 'New retail listing', 3.9, 17153, '17k+ ratings — check recent reviews for quality drift', 'low'),
    ]),

  group('makeup-brush-set',
    '15-Piece Makeup Brush Set with Storage Pouch',
    'Budget beauty kit. No rating shown, so DealScout shows an unknown signal rather than guessing.',
    'Beauty & Personal Care', 'Generic',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
    ['Makeup', 'Brushes'],
    { Pieces: '15 brushes, gold-tone', Storage: 'Pouch included' },
    [
      offer('jumia', 'Jumia', 4900, null, `${J}/generic-15-piece-makeup-brush-set-with-storage-pouch-gold-tone-face-eye-lip-brushes-419792807.html`, 'new', 'New retail listing', null, null, 'No rating shown on search page', 'unknown'),
    ]),

  group('beauty-combo-set',
    '34PC Beauty Tool Combination Set (Face Wash + Makeup)',
    'All-in-one beauty tool set at a discount. No rating shown on the search page.',
    'Beauty & Personal Care', 'Generic',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
    ['Makeup', 'Beauty set'],
    { Pieces: '34 pieces', Use: 'Face wash + makeup tools' },
    [
      offer('jumia', 'Jumia', 16590, 24111, `${J}/generic-34pc-beauty-tool-combination-set-face-wash-and-makeup-complete-set-418579426.html`, 'new', 'New retail listing', null, null, 'No rating shown on search page', 'unknown'),
    ]),

  group('trendyol-dress',
    'Trendyol Knitted Casual Dress (White)',
    'Casual knitted dress at 60% off list. 4.6 rating from 12 buyers — good score, small sample.',
    'Fashion', 'Trendyol',
    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop',
    ['Dress', 'Casual'],
    { Material: 'Knitted', Color: 'White' },
    [
      offer('jumia', 'Jumia', 6730, 17000, `${J}/trendyol-knitted-casual-dress-white-418493234.html`, 'new', 'New retail listing', 4.6, 12, 'Small review sample — 12 ratings', 'low'),
    ]),

  group('gown-dress',
    'Elegant Ladies Unique Fashionable Gown',
    'Event gown at a discount with a middling 3.7 rating (26 reviews) — check sizing/reviews on the store page.',
    'Fashion', 'Generic',
    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop',
    ['Gown', 'Dress'],
    { Type: 'Gown' },
    [
      offer('jumia', 'Jumia', 8680, 11500, `${J}/fashion-elegant-ladies-unique-fashionable-gown-271713276.html`, 'new', 'New retail listing', 3.7, 26, 'Middling reviews — read before ordering', 'low'),
    ]),

  group('bp-monitor-armband',
    'Blood Pressure Monitor Arm Band LCD Display',
    'Arm-band BP monitor with the strongest review base in this group (823 ratings, 3.9). Health device — verify accuracy claims on the store page.',
    'Health & Wellness', 'Generic',
    'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=400&fit=crop',
    ['BP Monitor', 'Health device'],
    { Type: 'Arm band', Display: 'LCD' },
    [
      offer('jumia', 'Jumia', 6984, 10080, `${J}/generic-blood-pressure-monitors-arm-band-type-lcd-display-367328008.html`, 'new', 'New retail listing', 3.9, 823, '823 ratings — large sample, middling score', 'low'),
      offer('jumia', 'Jumia', 8283, 20160, `${J}/olykas-2026-upper-arm-electronic-blood-pressure-machine-monitor-with-voice-function-397594794.html`, 'new', 'New retail listing', 3.8, 370, 'Voice function model, 370 ratings', 'low'),
    ]),

  group('bp-monitor-wrist',
    'USB Chargeable Voice Digital Wrist Blood Pressure Monitor',
    'Wrist-type USB-rechargeable BP monitor with voice prompts. 59% off list, 3.8 from 299 ratings.',
    'Health & Wellness', 'Generic',
    'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=400&fit=crop',
    ['BP Monitor', 'Wrist', 'USB chargeable'],
    { Type: 'Wrist', Charging: 'USB rechargeable', Features: 'Voice prompts' },
    [
      offer('jumia', 'Jumia', 7999, 17280, `${J}/generic-usb-chargeable-voice-digital-wrist-blood-pressure-monitor-418680104.html`, 'new', 'New retail listing', 3.8, 299, '299 ratings — health device, verify on store page', 'low'),
    ]),

  group('galuin-soccer-shoes',
    'GALUIN Men Soccer Shoes High Ankle Football Boots (Black)',
    'High-ankle football boots at nearly half price. 4.0 rating from 65 buyers.',
    'Fashion', 'GALUIN',
    'https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=400&h=400&fit=crop',
    ['Football boots', 'Men'],
    { Type: 'High ankle football boots', Color: 'Black' },
    [
      offer('jumia', 'Jumia', 23500, 43500, `${J}/galuin-men-soccer-shoes-high-ankle-football-boots-men-sneakers-black-418214007.html`, 'new', 'New retail listing', 4.0, 65, 'Confirm sizing on the store page', 'medium'),
    ]),

  group('xiaomi-redmi-7-refurbished',
    'Xiaomi Redmi 7 (Refurbished) 6GB + 128GB',
    'Refurbished Redmi 7 at 43% off. This is the refurbished condition tier — discounted because it is restored, not new; 3.7 rating from 14 buyers.',
    'Phones & Tablets', 'Xiaomi',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
    ['Refurbished', 'Redmi', 'Budget phone'],
    { RAM: '6GB', Storage: '128GB', Battery: '4000mAh', Condition: 'Refurbished' },
    [
      offer('jumia', 'Jumia', 81000, 141120, `${J}/renewed-xiaomi-redmi-7-smartphonerefurbished-android-system-6.26-display-199waterdrop-display-3-cameras-128-million-pixel-rear-camera6gb-ram128gb-rom-adreno506-725mhz-4000-mah-battery-dual-sim-blue-419512732.html`, 'refurbished', 'Refurbished listing — check warranty terms on Jumia', 3.7, 14, 'Refurbished tier: cheaper than new, check condition disclosure', 'low'),
    ]),

  group('huawei-nova-2s-refurbished',
    'Huawei Nova 2s (Refurbished) 8GB + 256GB',
    'Refurbished flagship-era phone with 8GB RAM / 256GB at a deep discount. 3.5 rating (15) — thin and middling signal.',
    'Phones & Tablets', 'Huawei',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
    ['Refurbished', 'Huawei'],
    { RAM: '8GB', Storage: '256GB', Condition: 'Refurbished' },
    [
      offer('jumia', 'Jumia', 82080, 115200, `${J}/renewed-huawei-nova-2s-smartphonerefurbished-android-system-8gb-ram256gb-rom-front-camera-20-million2-million-pixels-rear-camera-20-million16-million-pixels-5.65-inch-display-screen-2160x1080-pixel-resolution-3340mah-battery-dual-sim-card-black-419790799.html`, 'refurbished', 'Refurbished listing — check warranty terms on Jumia', 3.5, 15, 'Refurbished tier: verify battery health on store page', 'low'),
    ]),

  group('iphone-16-refurbished',
    'iPhone 16 128GB (Refurbished) Ultramarine',
    'Refurbished iPhone 16 with 12-month warranty at a small discount to new — the premium refurbished tier.',
    'Phones & Tablets', 'Apple',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=400&h=400&fit=crop',
    ['Refurbished', 'iPhone 16'],
    { Storage: '128GB', Condition: 'Refurbished', Warranty: '12 months (per listing)' },
    [
      offer('jumia', 'Jumia', 783500, 791500, `${J}/renewed-iphone-16-128gb-refurbishedultramarine-12-months-warranty-420579203.html`, 'refurbished', 'Refurbished listing with 12-month warranty per title — verify on store page', null, null, 'Refurbished premium tier — compare vs new price', 'unknown'),
    ]),

  group('silvercrest-airfryer-8l',
    'SilverCrest 8L Extra Large Digital Air Fryer',
    '8L digital air fryer. Massive review base (8,990 ratings) at 3.9 — high volume, average score; the white variant is ₦28,090 with 632 ratings.',
    'Home & Kitchen', 'SilverCrest',
    'https://images.unsplash.com/photo-1584278858536-52532397b8b1?w=400&h=400&fit=crop',
    ['Air fryer', '8L'],
    { Capacity: '8 Litres', Type: 'Digital' },
    [
      offer('jumia', 'Jumia', 28825, 44000, `${J}/silver-crest-8l-extra-large-digital-airfryer-418507707.html`, 'new', 'New retail listing', 3.9, 8990, '8,990 ratings at 3.9 — read recent reviews', 'low'),
      offer('jumia', 'Jumia', 28090, 44000, `${J}/silver-crest-8l-extra-large-airfryer-white-418661995.html`, 'new', 'New retail listing (white variant)', 3.9, 632, 'White variant, cheaper, fewer ratings', 'low'),
    ]),

  group('usb-c-cable-aliexpress',
    '60W USB-C Braided Fast-Charge Cable (AliExpress)',
    'Budget USB-C to USB-C cable on AliExpress at ₦1,646.80 — a fraction of local retail. 4.9 rating (1K+), 10K+ sold per listing. Note the long shipping time typical of AliExpress.',
    'Electronics', 'Generic',
    'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=400&h=400&fit=crop',
    ['USB-C cable', 'Fast charge', 'AliExpress'],
    { Connector: 'USB-C to USB-C', Output: '60W', Rating: '4.9 (1K+)' },
    [
      offer('aliexpress', 'AliExpress', 1646.8, null, 'https://www.aliexpress.com/item/1005010155341162.html', 'new', 'New retail listing — AliExpress shipping usually takes weeks; confirm delivery estimate on store', 4.9, 1000, 'Listing shows 1K+ ratings, 10K+ sold', 'high'),
    ]),
];

function recompute(p) {
  const sorted = [...p.prices].sort((a, b) => a.currentPrice - b.currentPrice);
  p.bestPrice = sorted[0];
  p.averagePrice = Math.round(p.prices.reduce((s, o) => s + o.currentPrice, 0) / p.prices.length);
  return p;
}

function mergeInto(products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  let added = 0;
  for (const np of NEW_PRODUCTS) {
    if (byId.has(np.id)) continue;
    products.push(np);
    byId.set(np.id, np);
    added += 1;
  }
  // One extra verified Jiji offer on the Galaxy A54 group (fetched 2026-12-14).
  const a54 = byId.get('galaxy-a54');
  if (a54 && !a54.prices.some((o) => o.productUrl.includes('6ALjQALZa8ch52X60YtqZkgc'))) {
    a54.prices.push(offer('jiji', 'Jiji', 270000, null,
      'https://jiji.ng/ikeja/mobile-phones/samsung-galaxy-a54-256-gb-gray-6ALjQALZa8ch52X60YtqZkgc.html?indexPosition=6',
      'used', 'Used P2P listing — inspect before payment', null, null, 'P2P seller on Jiji — meet safely / inspect item', 'unknown'));
    recompute(a54);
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
  const dbAdded = mergeInto(db.products || []);
  db.products = db.products || [];
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`db.json: +${dbAdded} products -> ${db.products.length} total`);
} else {
  console.log('db.json not present yet — first API boot will seed from seed-data.json');
}
