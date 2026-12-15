'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getAllProducts, filterProducts, getCategories, getSavings, type Product, type SearchFilters, type Condition } from '@/data/products';
import { PLATFORMS, formatPrice, buildSearchUrl } from '@/data/platforms';
import SiteHeader from '@/components/SiteHeader';
import {
  ProductCard,
  PlatformBadge,
  ConditionBadge,
  Pagination,
  TrackButton,
  getGuestCartId,
  postAddToCart,
  CONDITION_LABEL,
  type CartItemClient,
  type HeaderUser,
} from '@/components/shared';

const CATALOGUE_PAGE_SIZE = 9;
const LIVE_PAGE_SIZE = 8;

interface AlertEntry {
  id: string;
  productId: string;
  productName: string;
  currentBest: number;
  email: string;
  platformName?: string;
  productUrl?: string;
  image?: string;
  condition?: string;
}

interface LiveOfferClient {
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
  reviewQuality: string;
  source: string;
  inStock: boolean;
}

interface LiveReport {
  query: string;
  searchedAt: string;
  offers: LiveOfferClient[];
  platformsSearched: string[];
  platformsBlocked: { platformId: string; platformName: string; reason: string; searchUrl: string }[];
  cached: boolean;
}

function HomeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = React.useState<'catalogue' | 'live'>(tabParam === 'live' ? 'live' : 'catalogue');

  React.useEffect(() => {
    setTab(tabParam === 'live' ? 'live' : 'catalogue');
  }, [tabParam]);

  function switchTab(next: 'catalogue' | 'live') {
    setTab(next);
    router.push(next === 'live' ? '/?tab=live' : '/?tab=catalogue', { scroll: false });
  }

  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState('All');
  const [selectedPlatforms, setSelectedPlatforms] = React.useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = React.useState<Condition[]>([]);
  const [sortBy, setSortBy] = React.useState<SearchFilters['sortBy']>('price-asc');
  const [inStockOnly, setInStockOnly] = React.useState(false);
  const [allProducts, setAllProducts] = React.useState<Product[]>(() => getAllProducts());

  const [user, setUser] = React.useState<HeaderUser | null>(null);
  const [userLoaded, setUserLoaded] = React.useState(false);

  const [cartItems, setCartItems] = React.useState<CartItemClient[]>([]);
  const [showCart, setShowCart] = React.useState(false);
  const [savedAlerts, setSavedAlerts] = React.useState<AlertEntry[]>([]);
  const [showAlerts, setShowAlerts] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  const [liveReport, setLiveReport] = React.useState<LiveReport | null>(null);
  const [liveLoading, setLiveLoading] = React.useState(false);
  const [liveSearchedFor, setLiveSearchedFor] = React.useState('');
  const [livePage, setLivePage] = React.useState(1);

  const [cataloguePage, setCataloguePage] = React.useState(1);

  const cartTotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  // ---------- loaders ----------
  const loadCart = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}`, { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data?.cart && Array.isArray(data.cart.items)) setCartItems(data.cart.items);
    } catch { /* ignore */ }
  }, []);

  const loadAlerts = React.useCallback(async (u: HeaderUser | null) => {
    if (u) {
      try {
        const res = await fetch('/api/alerts', { credentials: 'same-origin' });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (Array.isArray(data?.alerts)) { setSavedAlerts(data.alerts); return; }
        }
      } catch { /* fall through to local */ }
    }
    try {
      const raw = localStorage.getItem('dealscout-alerts');
      setSavedAlerts(raw ? (JSON.parse(raw) as AlertEntry[]) : []);
    } catch { setSavedAlerts([]); }
  }, []);

  React.useEffect(() => {
    fetch('/api/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.products) && data.products.length > 0) setAllProducts(data.products);
      })
      .catch(() => { /* static catalogue remains as fallback */ });

    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const u = (data?.user as HeaderUser) || null;
        setUser(u);
        setUserLoaded(true);
        void loadAlerts(u);
      })
      .catch(() => { setUserLoaded(true); void loadAlerts(null); });

    void loadCart();

    const onCartChanged = () => { void loadCart(); };
    const onOpenCart = () => setShowCart(true);
    const onOpenAlerts = () => { setShowAlerts(true); void loadAlerts(user); };
    window.addEventListener('ds:cart-changed', onCartChanged);
    window.addEventListener('ds:open-cart', onOpenCart);
    window.addEventListener('ds:open-alerts', onOpenAlerts);
    return () => {
      window.removeEventListener('ds:cart-changed', onCartChanged);
      window.removeEventListener('ds:open-cart', onOpenCart);
      window.removeEventListener('ds:open-alerts', onOpenAlerts);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- live search ----------
  const runLiveSearch = React.useCallback(async (q: string) => {
    setLiveLoading(true);
    setLivePage(1);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setLiveReport(data.live);
      } else {
        setLiveReport(null);
      }
    } catch {
      setLiveReport(null);
    } finally {
      setLiveSearchedFor(q);
      setLiveLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (tab !== 'live') return;
    const q = query.trim();
    if (q.length < 2) {
      setLiveReport(null);
      setLiveSearchedFor('');
      return;
    }
    if (q === liveSearchedFor) return;
    const t = setTimeout(() => { void runLiveSearch(q); }, 700);
    return () => clearTimeout(t);
  }, [tab, query, liveSearchedFor, runLiveSearch]);

  // ---------- cart / alerts actions ----------
  const addLiveToCart = React.useCallback(async (offer: LiveOfferClient) => {
    const items = await postAddToCart({
      productId: `live:${offer.platformId}`,
      offerId: offer.productUrl,
      platformId: offer.platformId,
      platformName: offer.platformName,
      productName: offer.title,
      title: offer.title,
      price: offer.currentPrice || 0,
      currency: offer.currency,
      condition: offer.condition,
      productUrl: offer.productUrl,
      image: offer.image || '',
      quantity: 1,
    });
    if (items) setCartItems(items);
    setToast(`Added "${offer.title.slice(0, 40)}" (${offer.platformName}) to your DealScout cart.`);
  }, []);

  const removeCartItem = React.useCallback(async (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}&itemId=${encodeURIComponent(itemId)}`, { method: 'DELETE', credentials: 'same-origin' });
      window.dispatchEvent(new CustomEvent('ds:cart-changed'));
    } catch { /* already removed locally */ }
  }, []);

  const removeAlert = React.useCallback((entry: AlertEntry) => {
    setSavedAlerts((prev) => prev.filter((a) => a.id !== entry.id && a.productId !== entry.productId));
    try {
      const raw = localStorage.getItem('dealscout-alerts');
      if (raw) {
        const list = (JSON.parse(raw) as AlertEntry[]).filter((a) => a.id !== entry.id && a.productId !== entry.productId);
        localStorage.setItem('dealscout-alerts', JSON.stringify(list));
      }
    } catch { /* ignore */ }
    fetch(`/api/alerts?id=${encodeURIComponent(entry.id)}`, { method: 'DELETE' }).catch(() => { /* local removal stands */ });
  }, []);

  // ---------- catalogue filtering ----------
  const filtered = React.useMemo(() => {
    let products = allProducts;
    const q = query.trim().toLowerCase();
    if (q) {
      products = products.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    products = filterProducts(products, { query, category, platforms: selectedPlatforms, conditions: selectedConditions, sortBy });
    if (inStockOnly) products = products.filter((p) => p.bestPrice.inStock);
    return products;
  }, [query, category, selectedPlatforms, selectedConditions, sortBy, inStockOnly, allProducts]);

  React.useEffect(() => { setCataloguePage(1); }, [query, category, selectedPlatforms, selectedConditions, sortBy, inStockOnly, tab]);

  const catalogueTotalPages = Math.max(1, Math.ceil(filtered.length / CATALOGUE_PAGE_SIZE));
  const pageProducts = filtered.slice((cataloguePage - 1) * CATALOGUE_PAGE_SIZE, cataloguePage * CATALOGUE_PAGE_SIZE);

  const topDeals = React.useMemo(() => {
    return [...allProducts]
      .map((p) => ({ p, max: Math.max(...p.prices.map((x) => x.discountPercentage || 0)) }))
      .filter((x) => x.max > 0)
      .sort((a, b) => b.max - a.max)
      .slice(0, 4)
      .map((x) => x.p);
  }, [allProducts]);

  const storeCount = React.useCallback((pid: string) => allProducts.reduce((n, p) => n + p.prices.filter((o) => o.platformId === pid).length, 0), [allProducts]);
  const conditionCount = React.useCallback((c: Condition) => allProducts.reduce((n, p) => n + p.prices.filter((o) => o.condition === c).length, 0), [allProducts]);

  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };
  const toggleCondition = (condition: Condition) => {
    setSelectedConditions((prev) => (prev.includes(condition) ? prev.filter((c) => c !== condition) : [...prev, condition]));
  };
  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setSelectedPlatforms([]);
    setSelectedConditions([]);
    setInStockOnly(false);
  };

  // Honest empty states: name the pill that returned nothing and link to that store's own search.
  const emptyPills: { kind: 'store' | 'condition' | 'category'; label: string; platformId?: string; url?: string }[] = [];
  if (selectedPlatforms.length > 0) {
    selectedPlatforms.forEach((pid) => {
      if (storeCount(pid) === 0) {
        emptyPills.push({ kind: 'store', label: PLATFORMS.find((p) => p.id === pid)?.name || pid, platformId: pid, url: buildSearchUrl(pid, query || '') });
      }
    });
  }
  if (selectedConditions.length > 0 && filtered.length === 0) {
    selectedConditions.forEach((c) => {
      if (conditionCount(c) === 0) emptyPills.push({ kind: 'condition', label: CONDITION_LABEL[c] });
    });
  }
  if (category !== 'All' && !allProducts.some((p) => p.category === category)) {
    emptyPills.push({ kind: 'category', label: category });
  }

  // ---------- live pagination ----------
  const liveOffers = liveReport?.offers || [];
  const liveTotalPages = Math.max(1, Math.ceil(liveOffers.length / LIVE_PAGE_SIZE));
  const pageLiveOffers = liveOffers.slice((livePage - 1) * LIVE_PAGE_SIZE, livePage * LIVE_PAGE_SIZE);

  const scrollToResults = () => {
    try { document.getElementById('results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* ignore */ }
  };

  const onSearchSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (tab === 'live' && query.trim().length >= 2) void runLiveSearch(query.trim());
  };

  const livePrice = (o: LiveOfferClient) => {
    if (o.currentPrice == null) return 'See store';
    return o.currency === 'NGN' ? formatPrice(o.currentPrice) : `${o.currency} ${o.currentPrice.toLocaleString()}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SiteHeader
        user={userLoaded ? user : undefined}
        cartCount={cartItems.length}
        alertsCount={savedAlerts.length}
        onCartClick={() => setShowCart(true)}
        onAlertsClick={() => { setShowAlerts(true); void loadAlerts(user); }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 text-center">
          Compare prices before you buy
        </h1>
        <p className="text-center text-gray-500 mt-2 max-w-xl mx-auto text-sm sm:text-base">
          Same product, different prices — and different condition. We link directly to live listings on <strong className="text-gray-700">Jumia</strong>, <strong className="text-gray-700">Jiji</strong> and <strong className="text-gray-700">Slot</strong>, <strong className="text-gray-700">3CHUB</strong> and <strong className="text-gray-700">PayPorte</strong> so you can compare price, new vs used, and review quality before you pay.
        </p>

        <form onSubmit={onSearchSubmit} className="mt-6 max-w-2xl mx-auto">
          <label htmlFor="main-search" className="sr-only">Search products</label>
          <div className="relative">
            <input
              id="main-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'live' ? `Search any product live across ${PLATFORMS.length} stores… e.g. Samsung Galaxy A54` : 'Search the catalogue… e.g. Samsung, Tecno, air fryer'}
              className="w-full px-4 py-3.5 rounded-xl border-2 border-orange-500 bg-white text-base outline-none focus:ring-4 focus:ring-orange-100 pr-28"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="absolute right-[5.5rem] top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 px-2" aria-label="Clear search">✕</button>
            )}
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-orange-500 text-white text-sm font-semibold rounded-lg hover:bg-orange-600 transition">
              🔍 {tab === 'live' ? 'Search live' : 'Search'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3 justify-center">
            {['Samsung', 'Tecno', 'Sony', 'Hisense', 'Air Fryer', 'Oraimo'].map((term) => (
              <button key={term} type="button" onClick={() => setQuery(term)} className="px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs text-gray-600 hover:border-orange-400 hover:text-orange-600 transition">
                {term}
              </button>
            ))}
          </div>
        </form>

        {/* ---- Catalogue / Live demarcation tabs ---- */}
        <div className="mt-8 flex items-center justify-center gap-2" role="tablist" aria-label="Catalogue or live search">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'catalogue'}
            onClick={() => switchTab('catalogue')}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition ${tab === 'catalogue' ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
          >
            📚 Catalogue <span className="ml-1 text-[11px] font-medium opacity-70">({allProducts.length} products · {allProducts.reduce((n, p) => n + p.prices.length, 0)} offers)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'live'}
            onClick={() => switchTab('live')}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition ${tab === 'live' ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
          >
            🔎 Live search <span className="ml-1 text-[11px] font-medium opacity-80">typed fresh from {PLATFORMS.length} stores</span>
          </button>
        </div>

        <div id="results">
          {tab === 'catalogue' ? (
            <>
              {/* Top discounts strip (catalogue only, unfiltered home view) */}
              {!query && category === 'All' && topDeals.length > 0 && (
                <section className="mt-8" aria-label="Top discounts">
                  <h2 className="text-lg font-bold text-gray-900 mb-3">🔥 Top discounts today</h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {topDeals.map((p) => {
                      const best = p.prices.reduce((a, b) => ((a.discountPercentage || 0) >= (b.discountPercentage || 0) ? a : b));
                      return (
                        <Link key={p.id} href={`/product/${p.id}`} className="text-left bg-white rounded-xl border border-gray-100 p-3 hover:shadow-md transition block">
                          <div className="h-20 rounded-lg bg-gray-100 overflow-hidden mb-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" />
                          </div>
                          <p className="text-sm font-medium line-clamp-2">{p.name}</p>
                          <p className="mt-1 text-sm">
                            <span className="font-bold text-green-700">{formatPrice(p.bestPrice.currentPrice)}</span>
                            <span className="text-xs text-gray-400 line-through ml-1.5">{best.originalPrice ? formatPrice(best.originalPrice) : ''}</span>
                            <span className="text-xs font-bold text-red-600 ml-1.5">-{best.discountPercentage}%</span>
                          </p>
                          <p className="text-[11px] text-gray-400">on {p.bestPrice.platformName} · saves {formatPrice(getSavings(p.bestPrice).amount)}</p>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              <div className="mt-8 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Categories">
                {getCategories().map((cat) => {
                  const count = cat === 'All' ? allProducts.length : allProducts.filter((p) => p.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={category === cat}
                      onClick={() => setCategory(cat)}
                      className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition ${category === cat ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
                    >
                      {cat} <span className="ml-1.5 text-[11px] opacity-70">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">Store:</span>
                  {PLATFORMS.map((pl) => {
                    const active = selectedPlatforms.includes(pl.id);
                    const count = storeCount(pl.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => togglePlatform(pl.id)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition border ${active ? 'text-white border-transparent' : 'border-gray-200 hover:bg-gray-50'} ${count === 0 && !active ? 'opacity-50' : ''}`}
                        style={active ? { backgroundColor: pl.color } : { backgroundColor: '#FFFFFF', color: '#374151' }}
                        aria-label={`${pl.name} (${count} products)`}
                      >
                        {pl.name}{active ? ' ✓' : ''} <span className="ml-1 text-[11px] opacity-70">({count})</span>
                      </button>
                    );
                  })}
                  {selectedPlatforms.length > 0 && (
                    <button type="button" onClick={() => setSelectedPlatforms([])} className="text-xs text-orange-600 font-medium hover:underline">Clear</button>
                  )}
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
                  <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                  In stock only
                </label>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">Condition:</span>
                  {(['new', 'used', 'pre-owned', 'refurbished'] as Condition[]).map((condition) => {
                    const active = selectedConditions.includes(condition);
                    const count = conditionCount(condition);
                    return (
                      <button
                        key={condition}
                        type="button"
                        onClick={() => toggleCondition(condition)}
                        aria-pressed={active}
                        className={`px-2.5 py-1.5 rounded-full text-xs font-semibold border transition ${active ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'} ${count === 0 && !active ? 'opacity-50' : ''}`}
                      >
                        {CONDITION_LABEL[condition]}{active ? ' ✓' : ''} <span className="ml-1 text-[11px] opacity-70">({count})</span>
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700 ml-auto">
                  Sort by
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SearchFilters['sortBy'])} className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-sm">
                    <option value="price-asc">Lowest price</option>
                    <option value="price-desc">Highest price</option>
                    <option value="discount-desc">Biggest discount</option>
                    <option value="rating-desc">Best rated</option>
                    <option value="value-desc">Best value (price + reviews)</option>
                  </select>
                </label>
              </div>

              <div className="mt-6 flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  {query ? `Results for "${query}"` : category === 'All' ? 'All deals' : category}
                </h2>
                <p className="text-sm text-gray-500">{filtered.length} product{filtered.length !== 1 ? 's' : ''}</p>
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-gray-100 mt-4">
                  <p className="text-4xl mb-3">🔎</p>
                  <p className="font-semibold text-gray-900">No deals found in our catalogue for these filters</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {query
                      ? 'Try a different search — or jump straight to live results from every store.'
                      : 'Try a different search or clear the filters.'}
                  </p>
                  {emptyPills.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                      {emptyPills.map((e) => (
                        e.url ? (
                          <a key={`${e.kind}-${e.label}`} href={e.url} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-2.5 py-1 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: PLATFORMS.find((p) => p.id === e.platformId)?.color || '#6B7280' }} title={`Open ${e.label} search on the store site`}>
                            {e.label} search ↗
                          </a>
                        ) : (
                          <span key={`${e.kind}-${e.label}`} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                            {e.kind === 'condition' ? `${e.label} (0 catalogue offers)` : `${e.label} (0)`}
                          </span>
                        )
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-gray-400 mt-3 max-w-md mx-auto">
                    Some stores serve JavaScript shells to automated fetchers, so DealScout cannot snapshot their prices here yet — the links above open the live search on the store's own site.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    <button type="button" onClick={clearFilters} className="px-4 py-2 bg-orange-500 text-white text-sm font-semibold rounded-lg hover:bg-orange-600">
                      Clear all filters
                    </button>
                    {query.trim().length >= 2 && (
                      <button type="button" onClick={() => switchTab('live')} className="px-4 py-2 bg-white border border-orange-300 text-orange-700 text-sm font-semibold rounded-lg hover:bg-orange-50">
                        🔎 Try Live search for "{query.trim()}"
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-4">
                    {pageProducts.map((p) => (
                      <div key={p.id} className="relative">
                        <ProductCard product={p} />
                        <div className="absolute top-2 right-2 z-10">
                          <TrackButton
                            productId={p.id}
                            productName={p.name}
                            currentBest={p.bestPrice.currentPrice}
                            user={user}
                            onSaved={() => void loadAlerts(user)}
                            className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white/95 text-amber-800 border border-amber-200 shadow-sm hover:bg-amber-100 transition whitespace-nowrap"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <Pagination
                    page={cataloguePage}
                    totalPages={catalogueTotalPages}
                    onPageChange={(pg) => { setCataloguePage(pg); scrollToResults(); }}
                  />
                </>
              )}

              <p className="text-[11px] text-gray-400 mt-4">
                Catalogue prices are snapshots captured from the store pages — tap a card for the full store-by-store comparison, and always confirm the final price on the store.
              </p>
            </>
          ) : (
            /* ---------------- Live tab ---------------- */
            <section className="mt-8" aria-label="Live search">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">🔎 Live tendered report</h2>
                  <p className="text-sm text-gray-500 mt-1 max-w-xl">
                    Type a product above and we fetch live listings from {PLATFORMS.length} stores, then rank them by value — price, condition and review quality together. Results are cached for 15 minutes.
                  </p>
                </div>
                {query.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={() => void runLiveSearch(query.trim())}
                    disabled={liveLoading}
                    className="px-4 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-lg hover:bg-orange-600 disabled:opacity-50 shrink-0"
                  >
                    {liveLoading ? `Searching ${PLATFORMS.length} stores…` : '↻ Search live again'}
                  </button>
                )}
              </div>

              {query.trim().length < 2 ? (
                <div className="text-center py-14 bg-white rounded-xl border border-dashed border-gray-200 mt-5">
                  <p className="text-4xl mb-3">🛒</p>
                  <p className="font-semibold text-gray-900">Search for any product to run a live comparison</p>
                  <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                    e.g. "Samsung Galaxy A54", "Hisense 55 inch TV", "Oraimo FreePods". We extract the key details — price, new vs used, review signal — from each store and tender you the best value first.
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-4 justify-center">
                    {['Samsung Galaxy A54', 'Oraimo FreePods', 'Hisense TV', 'HP ProBook'].map((term) => (
                      <button key={term} type="button" onClick={() => setQuery(term)} className="px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition">
                        {term}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-4">Prefer the stores that block automated fetching? Open their search directly:</p>
                  <div className="flex flex-wrap gap-1.5 mt-2 justify-center">
                    {PLATFORMS.map((p) => (
                      <a key={p.id} href={buildSearchUrl(p.id, 'phone')} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-2.5 py-1 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: p.color }}>
                        {p.name} ↗
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-orange-100 rounded-xl p-4 mt-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <h3 className="font-bold text-gray-900">
                      {liveSearchedFor ? `Live results for "${liveSearchedFor}"` : `Live results for "${query.trim()}"`}
                      {liveReport?.cached && <span className="ml-2 text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">cached 15 min</span>}
                    </h3>
                    <span className="text-xs text-gray-500">
                      {liveLoading
                        ? `Searching ${PLATFORMS.length} stores — this can take a few seconds…`
                        : liveReport
                          ? `${liveReport.offers.length} live offer(s) · searched ${new Date(liveReport.searchedAt).toLocaleTimeString()} · ${liveReport.platformsSearched.length} store(s) queried`
                          : ''}
                    </span>
                  </div>

                  {liveLoading && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-pulse">
                      {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-lg bg-gray-100" />)}
                    </div>
                  )}

                  {!liveLoading && liveReport && liveOffers.length === 0 && (
                    <p className="text-sm text-gray-500 mt-3">
                      No readable live listings were extracted this time (stores often serve JavaScript shells to automated fetchers). Use the "Open search on store" links below — they land on the exact same search on each store site. Catalogue matches for this search are under the Catalogue tab.
                    </p>
                  )}

                  {!liveLoading && liveReport && liveOffers.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {pageLiveOffers.map((o, i) => {
                        const globalIdx = (livePage - 1) * LIVE_PAGE_SIZE + i;
                        return (
                          <div key={o.productUrl + globalIdx} className="flex items-center gap-3 p-2.5 rounded-lg border border-gray-100 bg-gray-50">
                            {o.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={o.image} alt="" className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" loading="lazy" />
                            ) : (
                              <span className="w-12 h-12 rounded-lg bg-gray-200 shrink-0 flex items-center justify-center text-gray-400 text-lg">🛍️</span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium line-clamp-2">{o.title}</p>
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                <PlatformBadge platformId={o.platformId} /> <ConditionBadge condition={o.condition} />{' '}
                                {o.rating ? `★ ${o.rating.toFixed(1)}${o.ratingCount ? ` (${o.ratingCount})` : ''} · ` : ''}{o.reviewQuality} review signal
                                {globalIdx === 0 && <span className="ml-1 font-bold text-green-700">· BEST VALUE</span>}
                              </p>
                              {o.conditionNote && <p className="text-[11px] text-gray-400 break-words">{o.conditionNote}</p>}
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-bold text-green-700">{livePrice(o)}</p>
                              {o.originalPrice && o.currentPrice != null && o.originalPrice > o.currentPrice && (
                                <p className="text-xs text-gray-400 line-through">{o.currency === 'NGN' ? formatPrice(o.originalPrice) : `${o.currency} ${o.originalPrice.toLocaleString()}`}</p>
                              )}
                              <div className="flex gap-1.5 mt-1 justify-end flex-wrap">
                                <TrackButton
                                  productId={o.productUrl}
                                  productName={o.title}
                                  currentBest={o.currentPrice || 0}
                                  user={user}
                                  onSaved={() => void loadAlerts(user)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200 transition whitespace-nowrap"
                                />
                                <button type="button" onClick={() => void addLiveToCart(o)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 transition">+ Cart</button>
                                <a href={o.productUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition">Buy Now</a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <Pagination
                        page={livePage}
                        totalPages={liveTotalPages}
                        onPageChange={(pg) => { setLivePage(pg); scrollToResults(); }}
                      />
                    </div>
                  )}

                  {!liveLoading && liveReport && liveReport.platformsBlocked.length > 0 && (
                    <div className="mt-3 border-t border-gray-100 pt-3">
                      <p className="text-xs font-semibold text-gray-700">Search directly on these stores (automated fetch was blocked):</p>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {liveReport.platformsBlocked.map((b) => (
                          <a key={b.platformId} href={b.searchUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-2.5 py-1 rounded-full text-xs font-semibold text-white" style={{ backgroundColor: PLATFORMS.find((p) => p.id === b.platformId)?.color || '#6B7280' }} title={b.reason}>
                            {b.platformName} search ↗
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        <section className="mt-12 bg-white border border-gray-100 rounded-xl p-5">
          <h3 className="font-bold text-gray-900">How DealScout works</h3>
          <ul className="mt-2 text-sm text-gray-600 space-y-1.5 list-disc pl-5">
            <li><strong>Catalogue</strong> — curated live listings linked straight to the store page, with the <strong>price gap</strong>, <strong>condition</strong> (new vs used/pre-owned/refurbished) and <strong>review quality</strong> per offer. Tap a card for the full comparison.</li>
            <li><strong>Live search</strong> — type any product and we fetch fresh listings from Jumia, Jiji, 3CHUB and PayPorte (Slot search is opened on the store if blocked), ranking them by value. Stores that block automated fetching get a one-tap link to their own search.</li>
            <li><strong>Buy Now</strong> links open the product on the store's own website — payment, delivery and returns are handled by that store. Links currently go straight to the merchant (no tracking added yet); if affiliate enrolment is approved later it will be disclosed here.</li>
            <li><strong>Track</strong> a price or save to cart to watch deals — with an account your cart and tracked prices follow you across devices.</li>
          </ul>
        </section>

        <section className="mt-6 bg-orange-50 border border-orange-100 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-gray-900">Selling something?</h3>
            <p className="text-sm text-gray-600 mt-0.5">List a product from any store — an admin reviews it, then it joins the catalogue comparison.</p>
          </div>
          <Link href="/sell" className="px-4 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-lg hover:bg-orange-600 shrink-0">+ List a product</Link>
        </section>
      </main>

      <footer className="border-t border-gray-100 bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
          <span>DealScout — independent price comparison. Not affiliated with the stores linked above; every purchase is completed on the merchant's own site.</span>
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/" className="hover:text-orange-600">Catalogue</Link>
            <Link href="/?tab=live" className="hover:text-orange-600">Live search</Link>
            <Link href="/sell" className="hover:text-orange-600">List a product</Link>
            <Link href="/account" className="hover:text-orange-600">My account</Link>
          </span>
        </div>
      </footer>

      {/* ---- Cart drawer ---- */}
      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="DealScout cart">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowCart(false)} aria-hidden="true" />
          <aside className="relative w-full max-w-sm bg-white shadow-xl animate-slide-in flex flex-col max-h-screen">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="text-lg font-bold">My Cart</h2>
              <button type="button" onClick={() => setShowCart(false)} className="p-1 text-gray-500 hover:text-gray-900" aria-label="Close">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cartItems.length === 0 ? (
                <p className="text-center text-gray-500 py-10 text-sm">
                  Your cart is empty. Tap "+ Cart" on any deal to save it here — payment still happens on the store's own site.
                </p>
              ) : cartItems.map((i) => (
                <div key={i.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="font-medium text-sm line-clamp-2">{i.title || i.productName}</p>
                  <p className="text-xs text-gray-500 mt-1">{i.platformName} · {i.condition} · Qty {i.quantity}</p>
                  <p className="text-sm font-bold text-green-700 mt-1">{formatPrice(i.price * i.quantity)}</p>
                  <div className="flex gap-2 mt-2">
                    <a href={i.productUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition">Buy on {i.platformName}</a>
                    <button type="button" onClick={() => void removeCartItem(i.id)} className="text-red-500 text-xs font-medium hover:text-red-700 px-2">Remove</button>
                  </div>
                </div>
              ))}
            </div>
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-gray-100">
                <p className="flex justify-between text-sm font-bold"><span>Total (before store fees/shipping)</span><span>{formatPrice(cartTotal)}</span></p>
                <p className="text-[11px] text-gray-400 mt-1">DealScout never takes payment — each item is bought on its own store's site.</p>
                <Link href="/account" onClick={() => setShowCart(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline mt-2">Manage in My account →</Link>
              </div>
            )}
            {cartItems.length === 0 && (
              <div className="p-4 border-t border-gray-100">
                <Link href="/account" onClick={() => setShowCart(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline">Open My account</Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ---- Alerts drawer ---- */}
      {showAlerts && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="Tracked prices">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowAlerts(false)} aria-hidden="true" />
          <aside className="relative w-full max-w-sm bg-white shadow-xl animate-slide-in flex flex-col max-h-screen">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="text-lg font-bold">Tracked prices</h2>
              <button type="button" onClick={() => setShowAlerts(false)} className="p-1 text-gray-500 hover:text-gray-900" aria-label="Close">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedAlerts.length === 0 ? (
                <p className="text-center text-gray-500 py-10 text-sm">
                  No tracked prices yet. Tap "🔔 Track" on any deal to watch it here.
                </p>
              ) : savedAlerts.map((a) => (
                <div key={a.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="font-medium text-sm line-clamp-2">{a.productName}</p>
                  <p className="text-xs text-gray-500 mt-1">Watching from {formatPrice(a.currentBest)}{a.platformName ? ` on ${a.platformName}` : ''} · {a.email}</p>
                  <div className="flex gap-3 mt-2 items-center">
                    {a.productId && !a.productId.startsWith('live:') && !a.productId.includes('://') && (
                      <Link href={`/product/${a.productId}`} onClick={() => setShowAlerts(false)} className="text-xs font-semibold text-orange-600 hover:underline">View comparison</Link>
                    )}
                    <button type="button" onClick={() => removeAlert(a)} className="text-red-500 text-xs font-medium hover:text-red-700">
                      Remove tracking
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-100">
              <Link href="/account" onClick={() => setShowAlerts(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline">Manage in My account →</Link>
            </div>
          </aside>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg max-w-sm animate-fade-in" role="alert">
          <p className="text-sm font-medium">{toast}</p>
          <button type="button" onClick={() => setToast(null)} className="text-xs text-orange-300 mt-1 hover:underline">Dismiss</button>
        </div>
      )}
    </div>
  );
}

export function DealScoutHome() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center text-sm text-gray-500">Loading DealScout…</div>}>
      <HomeInner />
    </Suspense>
  );
}
