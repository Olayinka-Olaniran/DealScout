'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PLATFORMS, formatPrice } from '@/data/platforms';
import type { Product } from '@/data/products';

interface OfferDraft {
  platformId: string;
  currentPrice: string;
  originalPrice: string;
  productUrl: string;
  condition: string;
  rating: string;
  conditionNote: string;
  sellerNote: string;
  reviewQuality: string;
}

const CONDITIONS = ['new', 'used', 'pre-owned', 'refurbished', 'unknown'] as const;
const REVIEW_QUALITIES = ['high', 'medium', 'low', 'unknown'] as const;
const CATEGORIES = [
  'Phones & Tablets',
  'Electronics',
  'Computing',
  'TV & Audio',
  'Home & Kitchen',
  'Fashion',
  'Beauty & Personal Care',
  'Health & Wellness',
];

function emptyOffer(): OfferDraft {
  return {
    platformId: 'jumia',
    currentPrice: '',
    originalPrice: '',
    productUrl: '',
    condition: 'new',
    rating: '',
    conditionNote: '',
    sellerNote: '',
    reviewQuality: 'medium',
  };
}

export function AdminPage() {
  const router = useRouter();
  const [adminUser, setAdminUser] = React.useState<{ name: string; email: string; role: string } | null>(null);
  const [authChecked, setAuthChecked] = React.useState(false);
  const [adminKey, setAdminKey] = React.useState('');
  const [unlocked, setUnlocked] = React.useState(false);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [formName, setFormName] = React.useState('');
  const [formDesc, setFormDesc] = React.useState('');
  const [formCat, setFormCat] = React.useState('Phones & Tablets');
  const [formBrand, setFormBrand] = React.useState('');
  const [formImage, setFormImage] = React.useState('');
  const [formTags, setFormTags] = React.useState('');
  const [offers, setOffers] = React.useState<OfferDraft[]>([emptyOffer()]);
  const [toast, setToast] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [alertCount, setAlertCount] = React.useState(0);
  const [reviewListings, setReviewListings] = React.useState<{
    id: string; status: string; name: string; description: string; category: string;
    brand?: string; image?: string; tags: string[]; offer: any;
    submitterEmail: string; submitterName?: string; createdAt: string; productId?: string;
  }[]>([]);
  const [moderationBusy, setModerationBusy] = React.useState<string | null>(null);

  const loadProducts = React.useCallback(async () => {
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.products)) setProducts(data.products);
    } catch { /* ignore */ }
    try {
      const res = await fetch('/api/alerts', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.alerts)) setAlertCount(data.alerts.length);
    } catch { /* ignore */ }
  }, []);

  React.useEffect(() => {
    // Admin gate: only a signed-in admin account (or the legacy key) may use this page.
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user?.role === 'admin') {
          setAdminUser(data.user);
          setUnlocked(true);
        } else {
          try {
            const saved = localStorage.getItem('dealscout-admin-key');
            if (saved) {
              setAdminKey(saved);
              setUnlocked(true);
            }
          } catch { /* ignore */ }
        }
      })
      .catch(() => { /* not signed in */ })
      .finally(() => setAuthChecked(true));
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const headers = () => ({ 'Content-Type': 'application/json', 'x-admin-key': adminKey });

  function startNew() {
    setEditing(null);
    setFormName('');
    setFormDesc('');
    setFormCat('Phones & Tablets');
    setFormBrand('');
    setFormImage('');
    setFormTags('');
    setOffers([emptyOffer()]);
  }

  function startEdit(p: Product) {
    setEditing(p);
    setFormName(p.name);
    setFormDesc(p.description);
    setFormCat(p.category);
    setFormBrand(p.brand || '');
    setFormImage(p.images[0] || '');
    setFormTags(p.tags.join(', '));
    setOffers(
      p.prices.map((pr) => ({
        platformId: pr.platformId,
        currentPrice: String(pr.currentPrice),
        originalPrice: pr.originalPrice ? String(pr.originalPrice) : '',
        productUrl: pr.productUrl,
        condition: pr.condition,
        rating: pr.rating ? String(pr.rating) : '',
        conditionNote: pr.conditionNote || '',
        sellerNote: pr.sellerNote || '',
        reviewQuality: pr.reviewQuality,
      })),
    );
  }

  function updateOffer(idx: number, patch: Partial<OfferDraft>) {
    setOffers((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  }

  async function save(e: React.SyntheticEvent) {
    e.preventDefault();
    const validOffers = offers.filter((o) => o.productUrl && Number(o.currentPrice) > 0);
    if (!formName.trim()) {
      setToast('Product name is required.');
      return;
    }
    if (validOffers.length === 0) {
      setToast('Add at least one store offer with a price and a product URL.');
      return;
    }
    setBusy(true);
    const payload = {
      id: editing?.id,
      name: formName.trim(),
      description: formDesc.trim(),
      category: formCat,
      brand: formBrand.trim() || undefined,
      images: formImage ? [formImage] : undefined,
      tags: formTags.split(',').map((t) => t.trim()).filter(Boolean),
      prices: validOffers.map((o) => {
        const platform = PLATFORMS.find((p) => p.id === o.platformId);
        const currentPrice = Number(o.currentPrice);
        const originalPrice = o.originalPrice ? Number(o.originalPrice) : undefined;
        return {
          platformId: o.platformId,
          platformName: platform?.name || o.platformId,
          currentPrice,
          originalPrice,
          discountPercentage:
            originalPrice && originalPrice > currentPrice
              ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
              : undefined,
          currency: 'NGN',
          productUrl: o.productUrl,
          affiliateUrl: o.productUrl,
          lastUpdated: new Date().toISOString(),
          inStock: true,
          condition: o.condition,
          conditionNote: o.conditionNote || undefined,
          rating: o.rating ? Number(o.rating) : undefined,
          sellerNote: o.sellerNote || undefined,
          reviewQuality: o.reviewQuality,
          sourceUrl: o.productUrl,
        };
      }),
    };
    try {
      const res = await fetch('/api/products', {
        method: editing ? 'PUT' : 'POST',
        headers: headers(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || 'Save failed — is the admin key correct?');
        return;
      }
      setToast(editing ? `Updated "${formName}".` : `Added "${formName}" to the catalogue.`);
      startNew();
      await loadProducts();
    } catch {
      setToast('Save failed — could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  async function removeProduct(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" from the catalogue?`)) return;
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: headers(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || 'Delete failed — is the admin key correct?');
        return;
      }
      setToast(`Deleted "${name}".`);
      if (editing?.id === id) startNew();
      await loadProducts();
    } catch {
      setToast('Delete failed — could not reach the server.');
    }
  }

  function unlock() {
    try { localStorage.setItem('dealscout-admin-key', adminKey); } catch { /* ignore */ }
    setUnlocked(true);
    setToast('Admin unlocked. Changes now go to the backend catalogue (data/db.json).');
  }

  const loadReviewListings = React.useCallback(async () => {
    try {
      const res = await fetch('/api/listings?status=pending', { credentials: 'same-origin', headers: adminKey ? { 'x-admin-key': adminKey } : {}, cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (data && Array.isArray(data.listings)) setReviewListings(data.listings);
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminKey]);

  React.useEffect(() => {
    if (unlocked) void loadReviewListings();
  }, [unlocked, loadReviewListings]);

  async function moderate(id: string, action: 'approve' | 'reject') {
    if (action === 'reject' && !window.confirm('Reject this listing? The submitter will see it as rejected in their account.')) return;
    setModerationBusy(id);
    try {
      const res = await fetch('/api/listings', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: headers(),
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || 'Moderation failed — sign in with the admin account.');
        return;
      }
      setToast(action === 'approve' ? 'Listing approved and added to the catalogue.' : 'Listing rejected.');
      setReviewListings((prev) => prev.filter((l) => l.id !== id));
      await loadProducts();
    } catch {
      setToast('Moderation failed — could not reach the server.');
    } finally {
      setModerationBusy(null);
    }
  }

  async function deleteReviewListing(id: string, name: string) {
    if (!window.confirm(`Delete the submission "${name}"?`)) return;
    try {
      const res = await fetch(`/api/listings?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin', headers: headers() });
      if (!res.ok) { setToast('Delete failed — sign in with the admin account.'); return; }
      setReviewListings((prev) => prev.filter((l) => l.id !== id));
      setToast(`Deleted submission "${name}".`);
    } catch { setToast('Delete failed — could not reach the server.'); }
  }

  async function signOutAdmin() {
    try { localStorage.removeItem('dealscout-admin-key'); } catch { /* ignore */ }
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); } catch { /* ignore */ }
    router.push('/');
    router.refresh();
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-sm text-gray-500">Checking admin access…</div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-extrabold tracking-tight text-gray-900">
              Deal<span className="text-orange-500">Scout</span>
              <span className="ml-2 text-sm font-semibold text-gray-400">Admin</span>
            </Link>
            <Link href="/" className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100">← Back to storefront</Link>
          </div>
        </header>
        <main className="max-w-md mx-auto px-4 py-16 text-center">
          <p className="text-4xl mb-3">🔒</p>
          <h1 className="text-xl font-bold">Admin access only</h1>
          <p className="text-sm text-gray-500 mt-2">
            This console is reached by signing in with the admin account — there is no public link anywhere on the site.
          </p>
          <div className="flex gap-2 justify-center mt-5">
            <Link href="/login" className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold">Sign in as admin</Link>
            <Link href="/" className="px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-semibold">Back to catalogue</Link>
          </div>
          <details className="mt-8 text-left">
            <summary className="text-xs text-gray-400 cursor-pointer">Legacy key unlock (local dev)</summary>
            <div className="space-y-2 mt-3">
              <label htmlFor="admin-key-locked" className="block text-xs font-semibold text-gray-700">Admin key (x-admin-key)</label>
              <input
                id="admin-key-locked"
                type="password"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                placeholder="dealscout-admin (local default)"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
              <button type="button" onClick={unlock} disabled={!adminKey.trim()} className="w-full px-4 py-2.5 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:opacity-40">
                Unlock with key
              </button>
              <p className="text-[11px] text-gray-400">In production set the <code>DEALSCOUT_ADMIN_KEY</code> env var. The admin account is preferred.</p>
            </div>
          </details>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <a href="/" className="text-2xl font-extrabold tracking-tight text-gray-900">
            Deal<span className="text-orange-500">Scout</span>
            <span className="ml-2 text-sm font-semibold text-gray-400">Admin</span>
          </a>
          <div className="flex items-center gap-2">
            {adminUser && <span className="hidden sm:inline text-xs text-gray-500">{adminUser.name} · {adminUser.email}</span>}
            <button type="button" onClick={() => { void signOutAdmin(); }} className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100">Sign out</button>
            <a href="/" className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100">← Back to storefront</a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-5 gap-6">
        <section className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-gray-100 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Pending submissions ({reviewListings.length})</h2>
              <span className="text-[11px] text-gray-400">public “List a product” flow</span>
            </div>
            <div className="mt-3 space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {reviewListings.length === 0 && <p className="text-sm text-gray-500 py-6 text-center">Nothing waiting for review. New submissions from /sell appear here.</p>}
              {reviewListings.map((l) => (
                <div key={l.id} className="p-3 rounded-lg border border-amber-100 bg-amber-50/60">
                  <div className="flex items-start gap-3">
                    {l.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.image} alt="" className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold line-clamp-1">{l.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {l.category}{l.brand ? ` · ${l.brand}` : ''} · {l.offer?.platformName || l.offer?.platformId} · <strong>{formatPrice(Number(l.offer?.currentPrice || 0))}</strong> · {l.offer?.condition || 'new'} · {l.offer?.reviewQuality || 'medium'} reviews
                      </p>
                      {l.description && <p className="text-xs text-gray-600 line-clamp-2 mt-1">{l.description}</p>}
                      <p className="text-[11px] text-gray-400 mt-1">
                        from {l.submitterName || l.submitterEmail} · {new Date(l.createdAt).toLocaleString()}
                      </p>
                      {l.offer?.productUrl && (
                        <a href={l.offer.productUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="text-[11px] font-semibold text-orange-600 hover:underline break-all">check store page ↗</a>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2.5">
                    <button type="button" disabled={moderationBusy === l.id} onClick={() => { void moderate(l.id, 'approve'); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50">
                      {moderationBusy === l.id ? 'Working…' : 'Approve → catalogue'}
                    </button>
                    <button type="button" disabled={moderationBusy === l.id} onClick={() => { void moderate(l.id, 'reject'); }} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-50">Reject</button>
                    <button type="button" disabled={moderationBusy === l.id} onClick={() => { void deleteReviewListing(l.id, l.name); }} className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-xl p-4">
            <h2 className="font-bold text-gray-900">Catalogue ({products.length} products)</h2>
            <p className="text-xs text-gray-500 mt-1">
              Stored in the backend (data/db.json) via /api/products. {alertCount} price alert(s) saved on the server.
            </p>
            <div className="mt-3 space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {products.length === 0 && <p className="text-sm text-gray-500 py-6 text-center">No products yet — add the first one on the right.</p>}
              {products.map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 bg-gray-50">
                  {p.images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0]} alt="" className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium line-clamp-1">{p.name}</p>
                    <p className="text-xs text-gray-500">
                      {p.category} · {p.prices.length} store offer(s) · best {formatPrice(p.bestPrice.currentPrice)} on {p.bestPrice.platformName}
                    </p>
                  </div>
                  <button onClick={() => startEdit(p)} className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700">Edit</button>
                  <button onClick={() => removeProduct(p.id, p.name)} className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50">Delete</button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-xl p-4">
            <h3 className="font-bold text-gray-900">How this admin works</h3>
            <ul className="mt-2 text-sm text-gray-600 space-y-1.5 list-disc pl-5">
              <li><strong>Add / edit / delete</strong> products and their per-store offers (price, condition, review signal, direct store URL).</li>
              <li>Changes are written by <code>/api/products</code> into the JSON backend — the storefront reads from the same catalogue.</li>
              <li>Protect this page in production: set <code>DEALSCOUT_ADMIN_KEY</code> in the environment and keep the key private. The default key is for local development only.</li>
            </ul>
          </div>
        </section>

        <section className="lg:col-span-2">
          <form onSubmit={save} className="bg-white border border-gray-100 rounded-xl p-5 space-y-4 sticky top-24">
            <h2 className="font-bold text-gray-900">{editing ? `Edit: ${editing.name}` : 'Add a product'}</h2>

            {!unlocked ? (
              <div className="space-y-2">
                <label htmlFor="admin-key" className="block text-xs font-semibold text-gray-700">Admin key (x-admin-key)</label>
                <input
                  id="admin-key"
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="dealscout-admin (local default)"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                />
                <button type="button" onClick={unlock} disabled={!adminKey.trim()} className="w-full px-4 py-2.5 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-700 disabled:opacity-40">
                  Unlock admin
                </button>
                <p className="text-[11px] text-gray-400">Local default key: <code>dealscout-admin</code>. In production set the <code>DEALSCOUT_ADMIN_KEY</code> env var.</p>
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="p-name" className="block text-xs font-semibold text-gray-700 mb-1">Product name *</label>
                  <input id="p-name" value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Samsung Galaxy A54 5G" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
                </div>
                <div>
                  <label htmlFor="p-desc" className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                  <textarea id="p-desc" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} rows={3} placeholder="What compares well about this product?" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="p-cat" className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
                    <select id="p-cat" value={formCat} onChange={(e) => setFormCat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white">
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="p-brand" className="block text-xs font-semibold text-gray-700 mb-1">Brand</label>
                    <input id="p-brand" value={formBrand} onChange={(e) => setFormBrand(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
                  </div>
                </div>
                <div>
                  <label htmlFor="p-img" className="block text-xs font-semibold text-gray-700 mb-1">Image URL</label>
                  <input id="p-img" value={formImage} onChange={(e) => setFormImage(e.target.value)} placeholder="https://…" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
                </div>
                <div>
                  <label htmlFor="p-tags" className="block text-xs font-semibold text-gray-700 mb-1">Tags (comma separated)</label>
                  <input id="p-tags" value={formTags} onChange={(e) => setFormTags(e.target.value)} placeholder="5G, Android, New vs used" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-700 mb-2">Store offers *</p>
                  <div className="space-y-3">
                    {offers.map((o, idx) => (
                      <div key={idx} className="border border-gray-200 rounded-lg p-3 space-y-2">
                        <div className="flex gap-2">
                          <select value={o.platformId} onChange={(e) => updateOffer(idx, { platformId: e.target.value })} className="flex-1 px-2 py-2 rounded-lg border border-gray-300 bg-white text-sm">
                            {PLATFORMS.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
                          </select>
                          <select value={o.condition} onChange={(e) => updateOffer(idx, { condition: e.target.value })} className="px-2 py-2 rounded-lg border border-gray-300 bg-white text-sm">
                            {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                          {offers.length > 1 && (
                            <button type="button" onClick={() => setOffers((prev) => prev.filter((_, i) => i !== idx))} className="px-2 text-red-500 text-xs font-semibold">Remove</button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input type="number" min="0" value={o.currentPrice} onChange={(e) => updateOffer(idx, { currentPrice: e.target.value })} placeholder="Price ₦" className="px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                          <input type="number" min="0" value={o.originalPrice} onChange={(e) => updateOffer(idx, { originalPrice: e.target.value })} placeholder="Old price" className="px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                          <input type="number" min="0" max="5" step="0.1" value={o.rating} onChange={(e) => updateOffer(idx, { rating: e.target.value })} placeholder="Rating /5" className="px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                        </div>
                        <input value={o.productUrl} onChange={(e) => updateOffer(idx, { productUrl: e.target.value })} placeholder="Direct store product URL *" className="w-full px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                        <div className="grid grid-cols-2 gap-2">
                          <select value={o.reviewQuality} onChange={(e) => updateOffer(idx, { reviewQuality: e.target.value })} className="px-2 py-2 rounded-lg border border-gray-300 bg-white text-sm">
                            {REVIEW_QUALITIES.map((r) => <option key={r} value={r}>{r} review signal</option>)}
                          </select>
                          <input value={o.conditionNote} onChange={(e) => updateOffer(idx, { conditionNote: e.target.value })} placeholder="Condition note (optional)" className="px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                        </div>
                        <input value={o.sellerNote} onChange={(e) => updateOffer(idx, { sellerNote: e.target.value })} placeholder="Seller note (optional)" className="w-full px-2 py-2 rounded-lg border border-gray-300 text-sm" />
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setOffers((prev) => [...prev, emptyOffer()])} className="mt-2 px-3 py-1.5 rounded-lg border border-dashed border-gray-300 text-xs font-semibold text-gray-600 hover:bg-gray-50">
                    + Add another store offer
                  </button>
                </div>

                <div className="flex gap-2">
                  <button type="submit" disabled={busy} className="flex-1 px-4 py-2.5 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 disabled:opacity-40">
                    {busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}
                  </button>
                  {editing && (
                    <button type="button" onClick={startNew} className="px-4 py-2.5 border border-gray-200 rounded-lg font-medium text-gray-700 hover:bg-gray-50">
                      Cancel
                    </button>
                  )}
                </div>
              </>
            )}
          </form>
        </section>
      </main>

      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg max-w-sm animate-fade-in" role="alert">
          <p className="text-sm font-medium">{toast}</p>
          <button onClick={() => setToast(null)} className="text-xs text-orange-300 mt-1 hover:underline">Dismiss</button>
        </div>
      )}
    </div>
  );
}
