'use client';

/**
 * Shared DealScout UI pieces: badges, offer rows, simplified product
 * cards (preliminary info only — full comparison lives on the product
 * detail page), pagination, the Track-price button and cart helpers.
 */

import React from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { PLATFORMS, formatPrice, getPlatformById } from '../data/platforms';
import { getSavings, type Condition, type Price, type Product } from '../data/products';

export const CONDITION_LABEL: Record<Condition, string> = {
  new: 'New',
  used: 'Used',
  'pre-owned': 'Pre-owned',
  refurbished: 'Refurbished',
  unknown: 'Condition not stated',
};

export function PlatformBadge({ platformId }: { platformId: string }) {
  const platform = getPlatformById(platformId);
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold text-white"
      style={{ backgroundColor: platform?.color || '#6B7280' }}
    >
      {platform?.name || platformId}
    </span>
  );
}

export function ConditionBadge({ condition }: { condition: Condition }) {
  const styles: Record<Condition, string> = {
    new: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    used: 'bg-amber-50 text-amber-700 border-amber-200',
    'pre-owned': 'bg-sky-50 text-sky-700 border-sky-200',
    refurbished: 'bg-violet-50 text-violet-700 border-violet-200',
    unknown: 'bg-gray-50 text-gray-600 border-gray-200',
  };
  return (
    <span className={`inline-flex px-1.5 py-0.5 rounded border text-[11px] font-semibold ${styles[condition]}`}>
      {CONDITION_LABEL[condition]}
    </span>
  );
}

export function ReviewSignal({ price }: { price: Price }) {
  if (price.rating) {
    return (
      <span className="text-[11px] text-gray-600">
        ★ {price.rating.toFixed(1)}
        {price.ratingCount ? ` (${price.ratingCount})` : ''} · {price.reviewQuality} signal
      </span>
    );
  }
  return <span className="text-[11px] text-gray-500">{price.reviewQuality} review signal — check the store page</span>;
}

/** Full offer row — used on the product detail page, not on cards. */
export function PriceRow({ price, isBest, onAdd }: { price: Price; isBest: boolean; onAdd?: (price: Price) => void }) {
  return (
    <div className={`px-3 py-2.5 rounded-lg border space-y-1.5 ${isBest ? 'border-green-200 bg-green-50' : 'border-gray-100 bg-gray-50'}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <PlatformBadge platformId={price.platformId} />
        <ConditionBadge condition={price.condition} />
        {isBest && <span className="text-[11px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">LOWEST LISTED</span>}
        {!price.inStock && <span className="text-[11px] font-medium text-red-600">Out of stock</span>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
        <span className="flex flex-wrap items-baseline gap-x-1.5 min-w-0">
          <span className={`font-bold ${isBest ? 'text-green-700' : 'text-gray-900'}`}>{formatPrice(price.currentPrice)}</span>
          {price.originalPrice && price.originalPrice > price.currentPrice && (
            <span className="text-xs text-gray-400 line-through">{formatPrice(price.originalPrice)}</span>
          )}
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {onAdd && (
            <button
              onClick={() => onAdd(price)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 transition whitespace-nowrap"
              title="Save to DealScout cart (you still pay on the store site)"
            >
              + Cart
            </button>
          )}
          <a
            href={price.affiliateUrl || price.productUrl}
            target="_blank"
            rel="noopener noreferrer sponsored nofollow"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${isBest ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'}`}
          >
            {isBest ? 'Buy Now' : 'View Deal'}
          </a>
        </span>
      </div>
      <div className="break-words">
        <ReviewSignal price={price} />
      </div>
      {price.conditionNote && <p className="text-[11px] leading-snug text-gray-500 break-words">{price.conditionNote}</p>}
      {price.sellerNote && <p className="text-[11px] leading-snug text-gray-400 break-words">{price.sellerNote}</p>}
      {price.lastUpdated && (
        <p className="text-[11px] text-gray-400">Price snapshot: {new Date(price.lastUpdated).toLocaleDateString()}</p>
      )}
    </div>
  );
}

/**
 * Catalogue card — preliminary info only. Clicking opens the product
 * page with the full store-by-store comparison.
 */
export function ProductCard({ product }: { product: Product }) {
  const savings = getSavings(product.bestPrice);
  const maxDiscount = Math.max(0, ...product.prices.map((p) => p.discountPercentage || 0));
  const href = `/product/${product.id}`;

  return (
    <article className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition animate-fade-in flex flex-col">
      <Link href={href} className="block relative h-44 bg-gray-100 overflow-hidden shrink-0" aria-label={product.name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
        {maxDiscount > 0 && (
          <span className="absolute top-3 left-3 px-2 py-1 bg-red-500 text-white text-xs font-bold rounded">-{maxDiscount}%</span>
        )}
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <p className="text-[11px] font-semibold text-orange-600 uppercase tracking-wider">{product.category}</p>
        <Link href={href}>
          <h3 className="font-semibold text-gray-900 leading-snug line-clamp-2 min-h-[2.75rem] mt-1 hover:text-orange-700 transition">{product.name}</h3>
        </Link>
        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-extrabold text-green-700">{formatPrice(product.bestPrice.currentPrice)}</span>
            {savings.amount > 0 && (
              <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                Save {formatPrice(savings.amount)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <PlatformBadge platformId={product.bestPrice.platformId} />
            <ConditionBadge condition={product.bestPrice.condition} />
          </div>
          <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-gray-50">
            <span className="text-[11px] text-gray-400">
              {product.prices.length} offer{product.prices.length !== 1 ? 's' : ''} compared
            </span>
            <Link href={href} className="text-xs font-semibold text-orange-600 hover:text-orange-700">
              Compare prices →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const windowSet = new Set(
    [1, totalPages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= totalPages),
  );
  const sorted = [...windowSet].sort((a, b) => a - b);
  const items: (number | '…')[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) items.push('…');
    items.push(n);
  });

  const baseBtn =
    'min-w-9 px-2.5 py-1.5 rounded-lg text-sm font-medium transition border';
  return (
    <nav className="flex items-center justify-center gap-1.5 mt-8 flex-wrap" aria-label="Pagination">
      <button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={`${baseBtn} bg-white border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        ← Prev
      </button>
      {items.map((it, i) =>
        it === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-gray-400">…</span>
        ) : (
          <button
            key={it}
            onClick={() => onPageChange(it)}
            aria-current={it === page ? 'page' : undefined}
            className={`${baseBtn} ${it === page ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
          >
            {it}
          </button>
        ),
      )}
      <button
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={`${baseBtn} bg-white border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        Next →
      </button>
      <span className="text-xs text-gray-400 ml-2">Page {page} of {totalPages}</span>
    </nav>
  );
}

/** Mirror a tracked item into the guest localStorage drawer store. */
export function mirrorAlertLocally(entry: { productId: string; productName: string; currentBest: number; email: string }) {
  try {
    const raw = localStorage.getItem('dealscout-alerts');
    const list = raw ? (JSON.parse(raw) as Record<string, unknown>[]) : [];
    if (!list.some((a) => a.productId === entry.productId)) {
      list.unshift({ id: Date.now().toString(), ...entry });
      localStorage.setItem('dealscout-alerts', JSON.stringify(list));
    }
  } catch { /* ignore */ }
}

export interface TrackUser {
  email: string;
}

/**
 * "Track price" button. Logged-in users save instantly to their
 * account; guests get a small email prompt. Saves via /api/alerts and
 * mirrors to localStorage so the alerts drawer stays in sync.
 */
export function TrackButton({
  productId,
  productName,
  currentBest,
  user,
  onSaved,
  className,
}: {
  productId: string;
  productName: string;
  currentBest: number;
  user?: TrackUser | null;
  onSaved?: () => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selfUser, setSelfUser] = React.useState<TrackUser | null>(null);

  React.useEffect(() => {
    if (user !== undefined) return;
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.user) setSelfUser(data.user); })
      .catch(() => { /* guest */ });
  }, [user]);

  const effectiveUser = user !== undefined ? user : selfUser;

  // createPortal needs a DOM node; only render the modal after mount.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => { setMounted(true); }, []);

  const save = async (em: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, productName, email: em, currentBest }),
      });
      if (!res.ok) throw new Error('save failed');
      mirrorAlertLocally({ productId, productName, currentBest, email: em });
      setSaved(true);
      setOpen(false);
      onSaved?.();
    } catch {
      setError('Could not save your tracking. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleClick = () => {
    if (saved || saving) return;
    if (effectiveUser) {
      void save(effectiveUser.email);
    } else {
      setError(null);
      setOpen(true);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        disabled={saving}
        className={className || 'px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200 transition whitespace-nowrap disabled:opacity-60'}
        title="Track this price — we'll watch for a better deal"
      >
        {saved ? '✓ Tracking' : saving ? 'Saving…' : '🔔 Track'}
      </button>
      {open && mounted && (
        createPortal(
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Track this price">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-hidden="true" />
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-fade-up">
              <h3 className="text-lg font-bold">🔔 Track this price</h3>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{productName}</p>
              <p className="text-sm mt-2">
                Currently: <strong className="text-green-700">{formatPrice(currentBest)}</strong>
              </p>
              <label htmlFor={`track-email-${productId}`} className="block text-xs font-semibold text-gray-700 mt-4 mb-1">
                Email for price alerts (or create an account to track across devices)
              </label>
              <input
                id={`track-email-${productId}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
              {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
              <div className="flex gap-2 mt-5">
                <button
                  onClick={() => void save(email.trim())}
                  disabled={!email.includes('@') || saving}
                  className="flex-1 px-4 py-2.5 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving…' : 'Start tracking'}
                </button>
                <button onClick={() => setOpen(false)} className="px-4 py-2.5 border border-gray-200 rounded-lg font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      )}
    </>
  );
}

// ---------- Cart helpers ----------

export interface CartItemClient {
  id: string;
  productId: string;
  offerId: string;
  platformId: string;
  platformName: string;
  productName: string;
  title: string;
  price: number;
  currency: string;
  condition: string;
  productUrl: string;
  image: string;
  quantity: number;
  addedAt: string;
}

export interface HeaderUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function getGuestCartId(): string {
  try {
    let id = localStorage.getItem('dealscout-cart-id');
    if (!id) {
      id = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('dealscout-cart-id', id);
    }
    return id;
  } catch {
    return 'default';
  }
}

/**
 * Add an item via the cart API. When a user is logged in the server
 * stores it on their account cart (the x-cart-id header is only used
 * for guests). Returns the updated cart items, or null on failure.
 */
export async function postAddToCart(item: Record<string, unknown>): Promise<CartItemClient[] | null> {
  try {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-cart-id': getGuestCartId() }, credentials: 'same-origin',
      body: JSON.stringify({ item }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    try { window.dispatchEvent(new CustomEvent('ds:cart-changed')); } catch { /* ignore */ }
    return (data?.cart?.items as CartItemClient[]) || null;
  } catch {
    return null;
  }
}

/** Store short explainer used in header/footer. */
export const STORE_NAMES = PLATFORMS.map((p) => p.name).join(' · ');
