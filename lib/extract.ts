import { PLATFORMS, getPlatformById, buildSearchUrl } from '../data/platforms';
import type { Condition, ReviewQuality } from '../data/products';

export interface LiveOffer {
  platformId: string;
  platformName: string;
  title: string;
  currentPrice: number | null;
  currency: string;
  originalPrice?: number;
  discountPercentage?: number;
  productUrl: string;
  image: string;
  condition: Condition;
  conditionNote?: string;
  rating?: number;
  ratingCount?: number;
  reviewQuality: ReviewQuality;
  source: 'live' | 'catalogue' | 'search-link';
  inStock: boolean;
}

export interface SearchReport {
  query: string;
  searchedAt: string;
  offers: LiveOffer[];
  platformsSearched: string[];
  platformsBlocked: { platformId: string; platformName: string; reason: string; searchUrl: string }[];
  cached: boolean;
}

const CACHE = new Map<string, { report: SearchReport; expires: number }>();
const CACHE_MS = 15 * 60 * 1000;
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 DealScout/1.0';

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&/g, '&')
    .replace(/'|&apos;/g, "'")
    .replace(/"/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeEntities(s: string): string {
  return s
    .replace(/&/g, '&')
    .replace(/&#x2F;|\//g, '/')
    .replace(/"/g, '"')
    .replace(/'/g, "'");
}

// Per-platform live-search URL builders. Jiji's registry searchUrl
// (jiji.ng/<slug>) 404s for free text, so live search uses its keyword
// search endpoint instead. The registry value stays for "open search" links.
// Slot's shop search is client-rendered (?keyword= is handled in JS), so
// live extraction cannot read it — the /shop URL is still the right place
// to send humans from the "search directly" link.
// 3CHUB + PayPorte are Shopify stores: their /search?q= pages are fully
// server-rendered with /products/<handle> cards, so the generic anchor
// walk reads them (titles in anchor text / img alt, NGN in the card window).
function liveSearchUrl(platformId: string, q: string): string {
  const enc = encodeURIComponent(q);
  if (platformId === 'jiji') return `https://jiji.ng/?query=${enc}`;
  if (platformId === 'slot') return `https://slot.ng/shop?keyword=${enc}`;
  return buildSearchUrl(platformId, q);
}

// True when a "title" is really just a price/rating block (some stores
// return the price whole/part/fraction spans as the first anchor text).
function looksLikePriceBlock(title: string): boolean {
  const t = title.trim();
  if (!t) return true;
  const withoutMoney = t.replace(/(₦|NGN|\$|£|€)\s*[\d][\d,]*(\.\d+)?/gi, '').replace(/[\d.,%()\-–—\s]/g, '').trim();
  const letters = t.replace(/[^A-Za-z]/g, '');
  return letters.length < 8 || withoutMoney.length < 5;
}

async function fetchText(url: string): Promise<string> {
  const ctrl = new AbortController();
  // 12s: slow NG stores regularly abort at 8s.
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-NG,en;q=0.9',
      },
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function parseAllMoney(window: string): { amount: number; currency: string }[] {
  const out: { amount: number; currency: string }[] = [];
  const re = /(₦|NGN|\$|£|€)\s*([\d][\d,]*\.?\d*)/g;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(window)) !== null && out.length < 3) {
    const symbol = mm[1];
    const currency = symbol === '₦' || symbol === 'NGN' ? 'NGN' : symbol === '$' ? 'USD' : symbol === '£' ? 'GBP' : 'EUR';
    const amount = Number(mm[2].replace(/,/g, ''));
    if (Number.isFinite(amount) && amount > 0) out.push({ amount, currency });
  }
  return out;
}

function inferCondition(title: string, platformId: string): { condition: Condition; note?: string } {
  const t = title.toLowerCase();
  if (/refurbished|renewed|certified refurbished/.test(t)) return { condition: 'refurbished', note: 'Refurbished — check warranty on the store page' };
  if (/pre-owned|preowned|pre owned/.test(t)) return { condition: 'pre-owned', note: 'Pre-owned listing' };
  if (/\bused\b|second hand|second-hand|fairly used|tokunbo/.test(t)) return { condition: 'used', note: 'Used listing — inspect before payment' };
  if (platformId === 'jiji') return { condition: 'used', note: 'P2P listing on Jiji — inspect the item and seller before payment' };
  return { condition: 'new', note: 'New retail listing' };
}

function inferReview(rating?: number, ratingCount?: number): ReviewQuality {
  if (rating !== undefined && ratingCount !== undefined && rating >= 4.5 && ratingCount >= 20) return 'high';
  if (rating !== undefined) return rating >= 4 ? 'medium' : 'low';
  return 'unknown';
}

const LINK_HINTS: Record<string, string[]> = {
  jumia: ['.html'],
  jiji: ['.html'],
  slot: ['/products/'],
  '3chub': ['/products/'],
  payporte: ['/products/'],
};

function extractFromHtml(html: string, platformId: string): LiveOffer[] {
  const platform = getPlatformById(platformId);
  if (!platform) return [];


  const hints = LINK_HINTS[platformId] || ['.html'];
  const anchorRe = /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  const seen = new Set<string>();
  const offers: LiveOffer[] = [];

  let match: RegExpExecArray | null;
  while ((match = anchorRe.exec(html)) !== null && offers.length < 8) {
    const hrefRaw = decodeEntities(match[1].trim());
    if (!hrefRaw || hrefRaw.startsWith('#') || hrefRaw.startsWith('javascript:')) continue;
    if (!hints.some((h) => hrefRaw.includes(h))) continue;

    let productUrl: string;
    try {
      productUrl = new URL(hrefRaw, platform.baseUrl).toString();
    } catch {
      continue;
    }

    if (seen.has(productUrl)) continue;

    let title = stripTags(match[2]);
    if (title.length < 10 || /^see all|^shop|^view all|^more$/i.test(title) || looksLikePriceBlock(title)) {
      // Fall back: the heading inside the anchor, then the card image alt.
      const hMatch = match[2].match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
      const altMatch = html.slice(match.index, match.index + 2500).match(/alt=["']([^"']{10,})["']/i);
      const ariaMatch = match[0].match(/aria-label=["']([^"']{10,})["']/i);
      title = stripTags(hMatch?.[1] || altMatch?.[1] || ariaMatch?.[1] || '');
      if (title.length < 10) continue;
      // Pure-price titles are never acceptable.
      if (/^[\s₦NGN$£€\d.,()\-–—Typical:]*$/i.test(title)) continue;
    }

    // Final title sanity: reject rating-count fragments ("485 ratings") and
    // anything still made only of money/digits/punctuation.
    if (/^\d[\d,]*\s*(ratings?|reviews?|stars?)$/i.test(title.trim())) continue;
    if (/^[\s₦NGN$£€\d.,()\-–—Typical:]*$/i.test(title.trim())) continue;

    const start = match.index;
    const windowText = stripTags(html.slice(Math.max(0, start - 400), start + 4500));
    const monies = parseAllMoney(windowText).filter((m) => m.amount >= 1);
    if (monies.length === 0) continue;

    const current = monies[0];
    const original = monies.length > 1 && monies[1].amount > current.amount ? monies[1] : undefined;

    const ratingWindow = windowText.match(/([0-4]\.\d|5\.0)\s*(?:out of 5|★|\/5|stars?)/i);
    const rating = ratingWindow ? Number(ratingWindow[1]) : undefined;
    const countWindow = windowText.match(/\((\d[\d,]*)\)\s*(?:ratings?|reviews?)/i) || windowText.match(/(\d[\d,]*)\s+(?:ratings?|reviews?)/i);
    const ratingCount = countWindow ? Number(countWindow[1].replace(/,/g, '')) : undefined;

    const imgMatch = html.slice(start, start + 2500).match(/<img[^>]+(?:src|data-src)=["']([^"']+)["']/i);
    const image = imgMatch ? imgMatch[1] : '';

    const cond = inferCondition(title, platformId);
    seen.add(productUrl);

    offers.push({
      platformId,
      platformName: platform.name,
      title: title.slice(0, 160),
      currentPrice: current.amount,
      currency: current.currency,
      originalPrice: original?.amount,
      discountPercentage: original && original.amount > current.amount
        ? Math.round(((original.amount - current.amount) / original.amount) * 100)
        : undefined,
      productUrl,
      image,
      condition: cond.condition,
      conditionNote: cond.note,
      rating,
      ratingCount,
      reviewQuality: inferReview(rating, ratingCount),
      source: 'live',
      inStock: true,
    });
  }
  return offers;
}

export async function liveSearch(query: string, platformIds?: string[]): Promise<SearchReport> {
  const q = query.trim();
  const key = `${q.toLowerCase()}|${(platformIds || []).sort().join(',')}`;
  const hit = CACHE.get(key);
  if (hit && hit.expires > Date.now()) {
    return { ...hit.report, cached: true };
  }

  const targets = platformIds && platformIds.length > 0
    ? PLATFORMS.filter((p) => platformIds.includes(p.id))
    : PLATFORMS;

  const blocked: SearchReport['platformsBlocked'] = [];
  const allOffers: LiveOffer[] = [];

  await Promise.all(
    targets.map(async (platform) => {
      try {
        const url = liveSearchUrl(platform.id, q);
        const html = await fetchText(url);
        const extracted = extractFromHtml(html, platform.id);
        if (extracted.length === 0) {
          blocked.push({
            platformId: platform.id,
            platformName: platform.name,
            reason: 'Store page did not expose readable listing data to automated fetch (JS shell / bot protection).',
            searchUrl: url,
          });
        } else {
          allOffers.push(...extracted);
        }
      } catch (err) {
        blocked.push({
          platformId: platform.id,
          platformName: platform.name,
          reason: err instanceof Error ? err.message : 'Fetch failed',
          searchUrl: buildSearchUrl(platform.id, q),
        });
      }
    }),
  );

  const dedup = new Map<string, LiveOffer>();
  for (const o of allOffers) {
    const k = `${o.title.toLowerCase().slice(0, 60)}|${o.currentPrice}|${o.currency}`;
    if (!dedup.has(k)) dedup.set(k, o);
  }
  const offers = [...dedup.values()]
    .sort((a, b) => valueScore(b) - valueScore(a))
    .slice(0, 40);

  const report: SearchReport = {
    query: q,
    searchedAt: new Date().toISOString(),
    offers,
    platformsSearched: targets.map((p) => p.id),
    platformsBlocked: blocked,
    cached: false,
  };
  CACHE.set(key, { report, expires: Date.now() + CACHE_MS });
  return report;
}

function valueScore(o: LiveOffer): number {
  const priceScore = o.currentPrice ? -Math.log10(o.currentPrice + 1) * 10 : -50;
  const ratingScore = (o.rating ?? 0) * 8;
  const reviewBonus = o.reviewQuality === 'high' ? 12 : o.reviewQuality === 'medium' ? 6 : o.reviewQuality === 'low' ? -6 : 0;
  const conditionBonus = o.condition === 'new' ? 8 : o.condition === 'refurbished' ? 4 : o.condition === 'pre-owned' ? 2 : 0;
  const discountBonus = o.discountPercentage ?? 0;
  return priceScore + ratingScore + reviewBonus + conditionBonus + discountBonus;
}