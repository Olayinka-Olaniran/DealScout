'use client';

import React from 'react';
import Link from 'next/link';
import {
  getGuestCartId,
  type CartItemClient,
  type HeaderUser,
} from '@/components/shared';
import { formatPrice } from '@/data/platforms';

interface AlertEntry {
  id: string;
  productId: string;
  productName: string;
  currentBest: number;
  email: string;
  platformName?: string;
}

function CartDrawer({
  open,
  setOpen,
  cartItems,
  onRemove,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  cartItems: CartItemClient[];
  onRemove: (itemId: string) => void;
}) {
  const cartTotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="DealScout cart" aria-modal={open}>
      {open && (
        <>
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="relative w-full max-w-sm bg-white shadow-xl animate-slide-in flex flex-col max-h-screen">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="text-lg font-bold">My Cart</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-gray-500 hover:text-gray-900" aria-label="Close">
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cartItems.length === 0 ? (
                <p className="text-center text-gray-500 py-10 text-sm">
                  Your cart is empty. Tap "+ Cart" on any deal to save it here — payment still happens on the store&apos;s own site.
                </p>
              ) : (
                cartItems.map((i) => (
                  <div key={i.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <p className="font-medium text-sm line-clamp-2">{i.title || i.productName}</p>
                    <p className="text-xs text-gray-500 mt-1">{i.platformName} · {i.condition} · Qty {i.quantity}</p>
                    <p className="text-sm font-bold text-green-700 mt-1">{formatPrice(i.price * i.quantity)}</p>
                    <div className="flex gap-2 mt-2">
                      <a href={i.productUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition">
                        Buy on {i.platformName}
                      </a>
                      <button type="button" onClick={() => onRemove(i.id)} className="text-red-500 text-xs font-medium hover:text-red-700 px-2">
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-gray-100">
                <p className="flex justify-between text-sm font-bold"><span>Total (before store fees/shipping)</span><span>{formatPrice(cartTotal)}</span></p>
                <p className="text-[11px] text-gray-400 mt-1">DealScout never takes payment — each item is bought on its own store&apos;s site.</p>
                <Link href="/account" onClick={() => setOpen(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline mt-2">
                  Manage in My account →
                </Link>
              </div>
            )}
            {cartItems.length === 0 && (
              <div className="p-4 border-t border-gray-100">
                <Link href="/account" onClick={() => setOpen(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline">
                  Open My account
                </Link>
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  );
}

function AlertsDrawer({
  open,
  setOpen,
  savedAlerts,
  setSavedAlerts,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  savedAlerts: AlertEntry[];
  setSavedAlerts: React.Dispatch<React.SetStateAction<AlertEntry[]>>;
}) {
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

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-label="Tracked prices" aria-modal={open}>
      {open && (
        <>
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="relative w-full max-w-sm bg-white shadow-xl animate-slide-in flex flex-col max-h-screen">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="text-lg font-bold">Tracked prices</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-gray-500 hover:text-gray-900" aria-label="Close">
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedAlerts.length === 0 ? (
                <p className="text-center text-gray-500 py-10 text-sm">
                  No tracked prices yet. Tap &ldquo;🔔 Track&rdquo; on any deal to watch it here.
                </p>
              ) : (
                savedAlerts.map((a) => (
                  <div key={a.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <p className="font-medium text-sm line-clamp-2">{a.productName}</p>
                    <p className="text-xs text-gray-500 mt-1">Watching from {formatPrice(a.currentBest)}{a.platformName ? ` on ${a.platformName}` : ''} · {a.email}</p>
                    <div className="flex gap-3 mt-2 items-center">
                      {a.productId && !a.productId.startsWith('live:') && !a.productId.includes('://') && (
                        <Link href={`/product/${a.productId}`} onClick={() => setOpen(false)} className="text-xs font-semibold text-orange-600 hover:underline">
                          View comparison
                        </Link>
                      )}
                      <button type="button" onClick={() => removeAlert(a)} className="text-red-500 text-xs font-medium hover:text-red-700">
                        Remove tracking
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t border-gray-100">
              <Link href="/account" onClick={() => setOpen(false)} className="block text-center text-xs font-semibold text-orange-600 hover:underline">
                Manage in My account →
              </Link>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

export function GlobalDrawers() {
  const [user, setUser] = React.useState<HeaderUser | null>(null);
  const [cartItems, setCartItems] = React.useState<CartItemClient[]>([]);
  const [showCart, setShowCart] = React.useState(false);
  const [savedAlerts, setSavedAlerts] = React.useState<AlertEntry[]>([]);
  const [showAlerts, setShowAlerts] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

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
    let currentUser: HeaderUser | null = null;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        currentUser = (data?.user as HeaderUser) || null;
        setUser(currentUser);
        void loadAlerts(currentUser);
      })
      .catch(() => { void loadAlerts(null); });

    void loadCart();

    const onCartChanged = () => { void loadCart(); };
    const onOpenCart = () => setShowCart(true);
    const onOpenAlerts = () => { setShowAlerts(true); void loadAlerts(currentUser); };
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

  // Keep toast auto-dismiss
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const onRemove = React.useCallback(async (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}&itemId=${encodeURIComponent(itemId)}`, { method: 'DELETE', credentials: 'same-origin' });
      window.dispatchEvent(new CustomEvent('ds:cart-changed'));
    } catch { /* already removed locally */ }
  }, []);

  return (
    <>
      <CartDrawer open={showCart} setOpen={setShowCart} cartItems={cartItems} onRemove={onRemove} />
      <AlertsDrawer open={showAlerts} setOpen={setShowAlerts} savedAlerts={savedAlerts} setSavedAlerts={setSavedAlerts} />
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg max-w-sm animate-fade-in" role="alert">
          <p className="text-sm font-medium">{toast}</p>
          <button type="button" onClick={() => setToast(null)} className="text-xs text-orange-300 mt-1 hover:underline">Dismiss</button>
        </div>
      )}
    </>
  );
}
