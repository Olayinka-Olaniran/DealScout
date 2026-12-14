'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { formatPrice } from '@/data/platforms';
import { getSavings, type Product, type Price } from '@/data/products';
import {
  PlatformBadge,
  ConditionBadge,
  PriceRow,
  ReviewSignal,
  TrackButton,
  postAddToCart,
} from '@/components/shared';
import SiteHeader from '@/components/SiteHeader';

export function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [product, setProduct] = React.useState<Product | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch('/api/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.products)) {
          const found = data.products.find((p: Product) => p.id === id) || null;
          setProduct(found);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  const addToCart = async (price: Price) => {
    if (!product) return;
    const items = await postAddToCart({
      productId: product.id,
      offerId: price.productUrl,
      platformId: price.platformId,
      platformName: price.platformName,
      productName: product.name,
      title: product.name,
      price: price.currentPrice,
      currency: price.currency,
      condition: price.condition,
      productUrl: price.productUrl,
      image: product.images[0] || '',
      quantity: 1,
    });
    setToast(items ? `Added "${product.name.slice(0, 40)}" (${price.platformName}) to your cart.` : 'Could not save to cart — please try again.');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SiteHeader />
        <main className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-gray-500">Loading product…</main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SiteHeader />
        <main className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-4xl mb-3">🔎</p>
          <h1 className="text-xl font-bold">Product not found</h1>
          <p className="text-sm text-gray-500 mt-2">This listing may have been removed, or the link is stale.</p>
          <Link href="/" className="inline-block mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold">Back to catalogue</Link>
        </main>
      </div>
    );
  }

  const sorted = [...product.prices].sort((a, b) => a.currentPrice - b.currentPrice);
  const bestId = product.bestPrice.platformId;
  const savings = getSavings(product.bestPrice);
  const maxPrice = Math.max(...product.prices.map((p) => p.currentPrice));
  const minPrice = Math.min(...product.prices.map((p) => p.currentPrice));
  const priceGap = product.prices.length > 1 ? maxPrice - minPrice : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <SiteHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/" className="text-xs text-gray-500 hover:text-orange-600">← Back to catalogue</Link>

        <div className="grid lg:grid-cols-3 gap-8 mt-4">
          {/* Left: image + specs */}
          <div>
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.images[0]} alt={product.name} className="w-full h-72 object-cover" />
            </div>
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <section className="bg-white rounded-xl border border-gray-100 p-5 mt-4">
                <h2 className="font-bold text-gray-900">Specifications</h2>
                <dl className="mt-3 space-y-2">
                  {Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 text-sm border-b border-gray-50 pb-2">
                      <dt className="text-gray-500">{k}</dt>
                      <dd className="font-medium text-gray-900 text-right">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>

          {/* Middle: title, description, best offer summary */}
          <div className="lg:col-span-2">
            <p className="text-[11px] font-semibold text-orange-600 uppercase tracking-wider">{product.category}</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">{product.name}</h1>
            {product.brand && <p className="text-sm text-gray-500 mt-1">Brand: {product.brand}</p>}
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">{product.description}</p>

            <section className="bg-white rounded-xl border border-green-100 p-5 mt-5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-3xl font-extrabold text-green-700">{formatPrice(product.bestPrice.currentPrice)}</span>
                {product.bestPrice.originalPrice && product.bestPrice.originalPrice > product.bestPrice.currentPrice && (
                  <span className="text-sm text-gray-400 line-through">{formatPrice(product.bestPrice.originalPrice)}</span>
                )}
                {savings.amount > 0 && (
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Save {formatPrice(savings.amount)} ({savings.percentage}%)</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <PlatformBadge platformId={product.bestPrice.platformId} />
                <ConditionBadge condition={product.bestPrice.condition} />
                <ReviewSignal price={product.bestPrice} />
              </div>
              {product.bestPrice.conditionNote && <p className="text-xs text-gray-500 mt-2">{product.bestPrice.conditionNote}</p>}
              {priceGap > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  Price gap across {product.prices.length} stores: <strong>{formatPrice(priceGap)}</strong> (from {formatPrice(minPrice)} to {formatPrice(maxPrice)})
                </p>
              )}
              <div className="flex flex-wrap gap-2 mt-4">
                <a
                  href={product.bestPrice.affiliateUrl || product.bestPrice.productUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored nofollow"
                  className="px-4 py-2.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition"
                >
                  Buy Now on {product.bestPrice.platformName}
                </a>
                <button onClick={() => void addToCart(product.bestPrice)} className="px-4 py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-lg hover:bg-orange-600 transition">
                  + Cart
                </button>
                <TrackButton productId={product.id} productName={product.name} currentBest={product.bestPrice.currentPrice} className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200 transition" />
              </div>
              <p className="text-[11px] text-gray-400 mt-2">DealScout never takes payment — you complete your purchase on the store's own site.</p>
            </section>

            <section className="mt-6">
              <h2 className="text-lg font-bold text-gray-900">Compare all {product.prices.length} store offers</h2>
              <p className="text-xs text-gray-500 mt-1">Sorted lowest first. Condition and review quality matter as much as price — a cheap used listing is not automatically the better buy.</p>
              <div className="space-y-2.5 mt-3">
                {sorted.map((p) => (
                  <PriceRow key={p.platformId + p.productUrl} price={p} isBest={p.platformId === bestId && p.currentPrice === product.bestPrice.currentPrice} onAdd={(price) => void addToCart(price)} />
                ))}
              </div>
            </section>

            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-5">
                {product.tags.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs text-gray-600">{t}</span>
                ))}
              </div>
            )}

            <p className="text-[11px] text-gray-400 mt-4">
              Prices are snapshots from the store pages listed above. Always confirm the final price, condition and seller terms on the store before paying.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-100 bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-xs text-gray-400">
          DealScout — independent price comparison. Not affiliated with the stores linked above; every purchase is completed on the merchant's own site.
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg max-w-sm animate-fade-in" role="alert">
          <p className="text-sm font-medium">{toast}</p>
          <button onClick={() => setToast(null)} className="text-xs text-orange-300 mt-1 hover:underline">Dismiss</button>
        </div>
      )}
    </div>
  );
}
