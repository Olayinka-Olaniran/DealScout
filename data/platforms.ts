/**
 * DealScout platform registry.
 *
 * Five Nigerian stores. Two independent axes:
 *  - CATALOGUE: real harvested listings linked from the store's own
 *    product pages (every store here carries harvested offers).
 *  - LIVE SEARCH: server-side extraction from the store's search page
 *    (lib/extract.ts). Stores whose search is client-rendered/bot-walled
 *    degrade to an honest "open search on the store" link.
 * All links go to the store's own product pages — DealScout never
 * processes payment.
 *
 * Reachability (verified by direct fetch, 2026-12-15):
 *  - Jumia, 3CHUB (Shopify), PayPorte (Shopify): catalogue + live both
 *    readable server-side (NGN prices in HTML).
 *  - Jiji: catalogue harvested; `?query=` search returns SSR cards.
 *  - Slot: catalogue harvested from homepage product links; shop
 *    search is JS-only, so live search is link-fallback only.
 * Removed after live testing: Konga, Temu, Shein, eBay, AliExpress,
 * Amazon, Kilimall NG, PhonePlace (JS shells/captcha/403/timeout, or
 * non-NGN pricing). 3CHUB + PayPorte were added to replace the two
 * dead global stores (AliExpress/Amazon).
 *
 * Affiliate: each store runs its own programme; the door is kept open
 * via `affiliateBaseUrl`, appended by `buildLink` once approved.
 * Until then links go straight to the merchant.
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
  {
    id: '3chub',
    name: '3CHUB',
    logo: '3CHUB',
    color: '#7C2D12',
    bgColor: '#FDF1E8',
    searchUrl: 'https://www.3chub.com/search?q=',
    baseUrl: 'https://www.3chub.com',
    region: 'NG',
    supportsUsed: false,
    note: 'Lagos gadget store (Shopify); phones, laptops, audio.',
  },
  {
    id: 'payporte',
    name: 'PayPorte',
    logo: 'PayPorte',
    color: '#134E4A',
    bgColor: '#E6F4F1',
    searchUrl: 'https://www.payporte.com/search?q=',
    baseUrl: 'https://www.payporte.com',
    region: 'NG',
    supportsUsed: false,
    note: 'Nigerian general retailer (Shopify); fashion + home.',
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
