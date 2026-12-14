'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { getGuestCartId, type CartItemClient, type HeaderUser } from '@/components/shared';
import { formatPrice } from '@/data/platforms';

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

interface ReviewListing {
  id: string;
  status: string;
  name: string;
  category: string;
  createdAt: string;
  productId?: string;
  offer?: { platformName?: string; currentPrice?: number };
}

export function AccountPage() {
  const router = useRouter();
  const [user, setUser] = React.useState<HeaderUser | null>(null);
  const [loadingUser, setLoadingUser] = React.useState(true);
  const [cartItems, setCartItems] = React.useState<CartItemClient[]>([]);
  const [alerts, setAlerts] = React.useState<AlertEntry[]>([]);
  const [myListings, setMyListings] = React.useState<ReviewListing[]>([]);
  const [toast, setToast] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null));
      const u = me?.user || null;
      setUser(u);
      setLoadingUser(false);
      if (!u) return;

      const [cartRes, alertsRes, listingsRes] = await Promise.all([
        fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}`, { credentials: 'same-origin' }).catch(() => null),
        fetch('/api/alerts', { credentials: 'same-origin' }).catch(() => null),
        fetch('/api/listings?mine=1', { credentials: 'same-origin' }).catch(() => null),
      ]);
      const cartData = cartRes && cartRes.ok ? await cartRes.json().catch(() => null) : null;
      if (cartData?.cart?.items) setCartItems(cartData.cart.items);
      const alertsData = alertsRes && alertsRes.ok ? await alertsRes.json().catch(() => null) : null;
      if (alertsData?.alerts) setAlerts(alertsData.alerts);
      else {
        try {
          const raw = localStorage.getItem('dealscout-alerts');
          if (raw) setAlerts(JSON.parse(raw));
        } catch { /* ignore */ }
      }
      const listingsData = listingsRes && listingsRes.ok ? await listingsRes.json().catch(() => null) : null;
      if (listingsData?.listings) setMyListings(listingsData.listings);
    } catch {
      setLoadingUser(false);
    }
  }, []);

  React.useEffect(() => { void load(); }, [load]);

  async function removeCartItem(itemId: string) {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
    try {
      await fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}&itemId=${encodeURIComponent(itemId)}`, { method: 'DELETE', credentials: 'same-origin' });
      window.dispatchEvent(new CustomEvent('ds:cart-changed'));
    } catch { /* already removed locally */ }
  }

  async function removeAlert(id: string, productId: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    try {
      const stored = JSON.parse(localStorage.getItem('dealscout-alerts') || '[]') as AlertEntry[];
      localStorage.setItem('dealscout-alerts', JSON.stringify(stored.filter((a) => a.id !== id && a.productId !== productId)));
    } catch { /* ignore */ }
    try { await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent('ds:cart-changed'));
  }

  async function logout() {
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); } catch { /* ignore */ }
    router.push('/');
    router.refresh();
  }

  const cartTotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SiteHeader />
        <main className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-gray-500">Loading your account…</main>
      </div>
    );
  }

  if (!user) {
    router.push('/login');
    router.refresh();
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SiteHeader user={user} cartCount={cartItems.length} alertsCount={alerts.length} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">Hello, {user.name}</h1>
            <p className="text-sm text-gray-500">{user.email} · {user.role === 'admin' ? 'Administrator' : 'Member'}</p>
          </div>
          <div className="flex gap-2">
            {user.role === 'admin' && (
              <Link href="/admin" className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold">Admin console</Link>
            )}
            <Link href="/sell" className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold">+ List a product</Link>
            <button onClick={() => void logout()} className="px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-medium">Sign out</button>
          </div>
        </div>

        {toast && (
          <p className="mt-4 text-sm bg-gray-900 text-white rounded-lg px-4 py-3" role="alert">{toast} <button className="underline ml-2" onClick={() => setToast(null)}>Dismiss</button></p>
        )}

        <div className="grid lg:grid-cols-2 gap-6 mt-8">
          {/* Account cart */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-lg">My cart <span className="text-sm text-gray-400">({cartItems.length})</span></h2>
            <p className="text-xs text-gray-500 mt-1">Saved to your account on the backend — payment always happens on the store's own site.</p>
            <div className="mt-4 space-y-3">
              {cartItems.length === 0 ? (
                <p className="text-sm text-gray-500 py-6 text-center">Your cart is empty. Tap “+ Cart” on any deal to save it here.</p>
              ) : cartItems.map((i) => (
                <div key={i.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                  {i.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.image} alt="" className="w-14 h-14 rounded-lg object-cover bg-gray-100 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm line-clamp-2">{i.title || i.productName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{i.platformName} · {i.condition} · Qty {i.quantity}</p>
                    <p className="text-sm font-bold text-green-700 mt-1">{formatPrice(i.price * i.quantity)}</p>
                    <div className="flex gap-2 mt-2 items-center">
                      <a href={i.productUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold">Buy on {i.platformName}</a>
                      <button onClick={() => void removeCartItem(i.id)} className="text-red-500 text-xs font-medium hover:text-red-700">Remove</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {cartItems.length > 0 && (
              <p className="flex justify-between text-sm font-bold border-t border-gray-100 pt-3 mt-4"><span>Total (before store fees/shipping)</span><span>{formatPrice(cartTotal)}</span></p>
            )}
          </section>

          {/* Tracked prices */}
          <section className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-bold text-lg">Tracked prices <span className="text-sm text-gray-400">({alerts.length})</span></h2>
            <p className="text-xs text-gray-500 mt-1">Products you're watching — stored against your account.</p>
            <div className="mt-4 space-y-3">
              {alerts.length === 0 ? (
                <p className="text-sm text-gray-500 py-6 text-center">No tracked prices yet. Tap “🔔 Track” on any deal to watch it here.</p>
              ) : alerts.map((a) => (
                <div key={a.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                  {a.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.image} alt="" className="w-14 h-14 rounded-lg object-cover bg-gray-100 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <Link href={`/product/${a.productId}`} className="font-medium text-sm line-clamp-2 hover:text-orange-700">{a.productName}</Link>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Tracked from {formatPrice(a.currentBest)}{a.platformName ? ` on ${a.platformName}` : ''}
                    </p>
                    <button onClick={() => void removeAlert(a.id, a.productId)} className="text-red-500 text-xs font-medium mt-2 hover:text-red-700">Remove tracking</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* My submissions */}
        <section className="bg-white rounded-xl border border-gray-100 p-5 mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">My listings</h2>
            <Link href="/sell" className="text-sm font-semibold text-orange-600 hover:underline">+ List a product</Link>
          </div>
          {myListings.length === 0 ? (
            <p className="text-sm text-gray-500 mt-3">You haven't listed anything yet. Submissions go to admin review, then appear in the catalogue if approved.</p>
          ) : (
            <div className="mt-3 divide-y divide-gray-50">
              {myListings.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm line-clamp-1">{l.name}</p>
                    <p className="text-xs text-gray-500">{l.category} · submitted {new Date(l.createdAt).toLocaleDateString()}{l.offer?.platformName ? ` · ${l.offer.platformName}` : ''}</p>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-full ${l.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : l.status === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{l.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
