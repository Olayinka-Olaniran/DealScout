/**
 * DealScout platform registry.
 *
 * Nigeria-first comparison: Jumia, Jiji (P2P used marketplace) and Slot.
 * All links go to the store's own product pages — DealScout never
 * processes payment.
 *
 * Live-search reachability (verified against lib/extract.ts):
 *  - Jumia: server-rendered results the live extractor can read.
 *  - Jiji, Slot: catalogue links are real and curated from live product
 *    pages, but their search pages are client-rendered / bot-walled, so
 *    live search degrades to an honest "open search on the store" link
 *    instead of fake offers.
 * Konga, Temu, Shein, eBay, AliExpress and Amazon were all removed
 * after live testing: Konga/Temu/Shein/eBay served JS shells, captcha
 * walls or 403s; AliExpress 301s wholesale search to a bot wall; and
 * Amazon served a 404 to the fetcher (its card parser now sits unused
 * in extract.ts — re-enable only after a live re-test).
 *
 * Affiliate: e-commerce stores already run their own affiliate
 * programmes, so a layered affiliation is unlikely to work. The door
 * is kept open: `affiliateBaseUrls` can be set per platform once a
 * programme is approved, at which point `buildLink` will append
 * tracking parameters. Until then links go straight to the merchant.
 */

export type PlatformRegion = 'NG' | 'US' | 'GLOBAL';

export interface Platform {
  id: string;
  name: string;
  logo: string;
  color: string;
  bgColor: string;
  searchUrl: string;
  baseUrl: string;
  /** placeholder for future affiliate enrolment; unused until approved */
  affiliateBaseUrl?: string;
  region: PlatformRegion;
  /** true for marketplaces that carry used / pre-owned listings */
  supportsUsed: boolean;
  /** short ownership / licensing note shown in the footer */
  note: string;
}

export const PLATFORMS: Platform[] = [
  {
    id: 'jumia',
    name: 'Jumia',
    logo: 'Jumia',
    color: '#B54708',
    bgColor: '#FFF3E8',
    searchUrl: 'https://www.jumia.com.ng/catalog/?q=',
    baseUrl: 'https://www.jumia.com.ng',
    region: 'NG',
    supportsUsed: false,
    note: 'Nigeria\'s largest general store; big phone + TV discounts.',
  },
  {
    id: 'jiji',
    name: 'Jiji',
    logo: 'Jiji',
    color: '#007A38',
    bgColor: '#EAF9F1',
    searchUrl: 'https://jiji.ng/',
    baseUrl: 'https://jiji.ng',
    region: 'NG',
    supportsUsed: true,
    note: 'P2P classifieds — mostly used items with seller ratings.',
  },
  {
    id: 'slot',
    name: 'Slot',
    logo: 'Slot',
    color: '#1B4F9C',
    bgColor: '#EDF2FB',
    searchUrl: 'https://www.slot.ng/',
    baseUrl: 'https://www.slot.ng',
    region: 'NG',
    supportsUsed: false,
    note: 'Nigerian consumer-electronics chain; own-vetted devices.',
  },
];

export function getPlatformById(id: string): Platform | undefined {
  return PLATFORMS.find((p) => p.id === id);
}

export function buildSearchUrl(platformId: string, query: string): string {
  const platform = getPlatformById(platformId);
  if (!platform) return '';
  return platform.searchUrl + encodeURIComponent(query.trim());
}

/**
 * Build an outbound link to a specific product listing.
 * If an affiliate base URL is configured for the platform, tracking
 * parameters are appended there; otherwise the direct product URL
 * is used as-is.
 */
export function buildLink(platformId: string, productUrl: string): string {
  const platform = getPlatformById(platformId);
  if (platform?.affiliateBaseUrl) {
    return `${platform.affiliateBaseUrl}${encodeURIComponent(productUrl)}`;
  }
  return productUrl;
}

export const CURRENCY = 'NGN';
export const CURRENCY_SYMBOL = '₦';

/** Format an NGN amount, e.g. 185000 -> "₦185,000" */
export function formatPrice(amount: number): string {
  return CURRENCY_SYMBOL + amount.toLocaleString('en-US');
}
