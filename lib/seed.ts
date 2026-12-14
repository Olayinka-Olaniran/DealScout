/**
 * Seed loader — hydrates the DB from lib/seed-data (full curated catalogue)
 * on first boot if db.json is empty.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Product } from '../data/products';

function normalizeProduct(p: Record<string, unknown>): Product {
  const prices = (Array.isArray(p.prices) ? p.prices : []).map((pr) => {
    const offer = { ...(pr as Record<string, unknown>) };
    // JSON seed uses null for absent optionals — normalise to undefined
    for (const key of Object.keys(offer)) {
      if (offer[key] === null) delete offer[key];
    }
    if (!offer.currency) offer.currency = 'NGN';
    if (!offer.condition) offer.condition = 'unknown';
    if (!offer.reviewQuality) offer.reviewQuality = 'unknown';
    if (!offer.lastUpdated) offer.lastUpdated = '2026-12-13T00:00:00+01:00';
    if (offer.inStock === undefined) offer.inStock = true;
    if (!offer.sourceUrl) offer.sourceUrl = offer.productUrl;
    return offer;
  });
  const product = { ...p, prices };
  delete (product as Record<string, unknown>).bestPrice;
  delete (product as Record<string, unknown>).averagePrice;
  const sorted = [...prices].sort(
    (a, b) => Number(a.currentPrice ?? 0) - Number(b.currentPrice ?? 0),
  );
  const typed = product as unknown as Product;
  typed.bestPrice = sorted[0] as unknown as Product['bestPrice'];
  typed.averagePrice = prices.length
    ? Math.round(
        prices.reduce((s, pr) => s + Number(pr.currentPrice ?? 0), 0) /
          prices.length,
      )
    : 0;
  if (typeof typed.images === 'string') typed.images = [typed.images];
  if (!Array.isArray(typed.images) || typed.images.length === 0) {
    typed.images = [
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
    ];
  }
  if (!Array.isArray(typed.tags)) typed.tags = [];
  return typed;
}

export function loadSeedProducts(): Product[] {
  try {
    const seedPath = path.join(process.cwd(), 'lib', 'seed-data.json');
    if (fs.existsSync(seedPath)) {
      const raw = fs.readFileSync(seedPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((p) =>
          normalizeProduct(p as Record<string, unknown>),
        );
      }
    }
  } catch {
    // ignore — empty catalogue is handled by the UI
  }
  return [];
}
