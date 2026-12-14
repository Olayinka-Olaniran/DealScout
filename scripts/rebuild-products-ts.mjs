// Rebuilds static catalogue fallback (CURATED_PRODUCTS) from
// lib/seed-data.json so the offline/no-API fallback always matches the
// backend catalogue. Header, types and helpers are untouched.
// Run after scripts/add-verified-listings.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib', 'seed-data.json'), 'utf8'));
const targetPath = path.join(ROOT, 'data', 'products.ts');
const source = fs.readFileSync(targetPath, 'utf8');

const seen = new Set();
let blocks = '';
for (const p of seed) {
  if (seen.has(p.id)) continue;
  seen.add(p.id);
  const prices = p.prices.map((o) => {
    const inp = {
      platformId: o.platformId,
      platformName: o.platformName,
      currentPrice: o.currentPrice,
      productUrl: o.productUrl,
      condition: o.condition,
      reviewQuality: o.reviewQuality,
    };
    if (o.originalPrice != null) inp.originalPrice = o.originalPrice;
    if (o.conditionNote) inp.conditionNote = o.conditionNote;
    if (o.rating != null) inp.rating = o.rating;
    if (o.ratingCount != null) inp.ratingCount = o.ratingCount;
    if (o.sellerNote) inp.sellerNote = o.sellerNote;
    return '      ' + JSON.stringify(inp);
  }).join(',\n');
  blocks += '  compareGroup(\n';
  blocks += '    ' + JSON.stringify(p.id) + ',\n';
  blocks += '    ' + JSON.stringify(p.name) + ',\n';
  blocks += '    ' + JSON.stringify(p.description) + ',\n';
  blocks += '    ' + JSON.stringify(p.category) + ',\n';
  blocks += '    ' + JSON.stringify(p.brand || '') + ',\n';
  blocks += '    ' + JSON.stringify(p.images[0] || '') + ',\n';
  blocks += '    ' + JSON.stringify(p.tags || []) + ',\n';
  blocks += '    ' + JSON.stringify(p.specifications || {}) + ',\n';
  blocks += '    [\n' + prices + ',\n    ],\n  ),\n';
}

const startMarker = 'const CURATED_PRODUCTS: Product[] = [';
const start = source.indexOf(startMarker);
if (start === -1) throw new Error('CURATED_PRODUCTS start marker not found');
const bodyStart = start + startMarker.length;
const endMarker = '\n];\n';
const end = source.indexOf(endMarker, bodyStart);
if (end === -1) throw new Error('CURATED_PRODUCTS end marker not found');

const replaced = source.slice(0, bodyStart) + '\n' + blocks + source.slice(end);
fs.writeFileSync(targetPath, replaced, 'utf8');
console.log('data/products.ts CURATED_PRODUCTS replaced with', seen.size, 'products');