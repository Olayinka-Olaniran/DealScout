'use client';

import React from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';

export function SellPage() {
  const [step, setStep] = React.useState<'form' | 'done'>('form');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [category, setCategory] = React.useState('Electronics');
  const [brand, setBrand] = React.useState('');
  const [image, setImage] = React.useState('');
  const [tags, setTags] = React.useState('');
  const [storeName, setStoreName] = React.useState('');
  const [storeUrl, setStoreUrl] = React.useState('');
  const [condition, setCondition] = React.useState('new');
  const [conditionNote, setConditionNote] = React.useState('');
  const [rating, setRating] = React.useState('');
  const [sellerNote, setSellerNote] = React.useState('');
  const [reviewQuality, setReviewQuality] = React.useState('medium');
  const [submitterEmail, setSubmitterEmail] = React.useState('');
  const [submitterName, setSubmitterName] = React.useState('');
  const [currentPrice, setCurrentPrice] = React.useState('');
  const [originalPrice, setOriginalPrice] = React.useState('');
  const [productUrl, setProductUrl] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState('');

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
  const CONDITIONS = ['new', 'used', 'pre-owned', 'refurbished', 'unknown'] as const;
  const QUALITIES = ['high', 'medium', 'low', 'unknown'] as const;

  async function onSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError('Product name is required.'); return; }
    if (!storeName.trim()) { setError('Store name is required.'); return; }
    if (!productUrl || !/^https?:\/\//i.test(productUrl)) { setError('A valid store product URL is required.'); return; }
    if (!currentPrice || Number(currentPrice) <= 0) { setError('Please enter the price.'); return; }
    if (!submitterEmail.includes('@')) { setError('Please enter your email address.'); return; }

    setBusy(true);
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          category,
          brand: brand.trim() || undefined,
          image: image.trim() || undefined,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          offer: {
            platformName: storeName.trim(),
            platformId: storeName.trim().toLowerCase(),
            storeUrl: storeUrl.trim() || undefined,
            paymentMethod: paymentMethod.trim() || undefined,
            currentPrice: Number(currentPrice),
            originalPrice: originalPrice ? Number(originalPrice) : undefined,
            condition,
            conditionNote: conditionNote.trim() || undefined,
            rating: rating ? Number(rating) : undefined,
            sellerNote: sellerNote.trim() || undefined,
            reviewQuality,
          },
          submitterEmail: submitterEmail.trim(),
          submitterName: submitterName.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not submit your listing. Please try again.');
        setBusy(false);
        return;
      }
      setStep('done');
    } catch {
      setError('Could not reach the server. Please try again.');
      setBusy(false);
    }
  }

  if (step === 'done') {
    return (
      <div className="min-h-screen bg-gray-50">
        <SiteHeader />
        <main className="max-w-md mx-auto px-4 py-16 text-center">
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-8 inline-block">
            <p className="text-emerald-700 font-bold text-3xl mb-3">✓ Listed</p>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">Your product listing is with DealScout admin</h1>
            <p className="text-sm text-gray-600 max-w-xs mx-auto">
              An admin will review it against the store page and, if approved, add it to the catalogue so buyers can compare it with offers.
            </p>
          </div>
          <div className="flex gap-3 justify-center mt-8">
            <Link href="/" className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-semibold">Browse deals</Link>
            <Link href="/account" className="px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-semibold">My listings</Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SiteHeader />
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">List a product on DealScout</h1>
          <p className="text-sm text-gray-500 mt-1">
            Paste a product link from any store. Your listing goes to admin review before it appears in the catalogue — never posted straight away.
          </p>
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mt-3">{error}</p>}
          <form onSubmit={onSubmit} className="space-y-5 mt-6">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Your name</label>
              <input type="text" required value={submitterName} onChange={(e) => setSubmitterName(e.target.value)} placeholder="Olayinka" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Your email</label>
              <input type="email" required value={submitterEmail} onChange={(e) => setSubmitterEmail(e.target.value)} placeholder="you@example.com" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Product name *</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tecno Spark 20C 4GB+128GB" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
              <select required value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Brand (optional)</label>
              <input type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Samsung" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Image URL (optional)</label>
              <input type="url" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://…" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's worth knowing about this listing?" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Store name *</label>
              <input type="text" required value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="e.g. Jumia, Jiji, Slot, 3CHUB or PayPorte" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Store URL (optional — helps admin verify the listing)</label>
              <input type="url" value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} placeholder="https://www.jumia.com.ng/…" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Condition *</label>
              <select required value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white">
                {CONDITIONS.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Price you saw *</label>
              <input type="number" min="0" step="any" required value={currentPrice} onChange={(e) => setCurrentPrice(e.target.value)} placeholder="₦" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Old price (optional)</label>
              <input type="number" min="0" step="any" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder="Original ₦" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Rating /5 (optional)</label>
              <input type="number" min="0" max="5" step="0.1" value={rating} onChange={(e) => setRating(e.target.value)} placeholder="4.9" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Condition note</label>
              <input value={conditionNote} onChange={(e) => setConditionNote(e.target.value)} placeholder="e.g. used, battery healthy" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Review quality</label>
              <select value={reviewQuality} onChange={(e) => setReviewQuality(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white">
                {QUALITIES.map((q) => <option key={q} value={q}>{q[0].toUpperCase() + q.slice(1)} review signal</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Seller note (optional)</label>
              <input value={sellerNote} onChange={(e) => setSellerNote(e.target.value)} placeholder="e.g. marketplace seller; check ratings" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Tags (comma separated)</label>
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="5G, Android, Battery life" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Payment method (optional)</label>
              <input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="e.g. Cash on delivery, Bank transfer, Card payment" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>

            <p className="text-[11px] text-gray-500">Payment happens on the store's own site — DealScout only links to your listing.</p>
            <button type="submit" disabled={busy} className="w-full px-4 py-3 bg-orange-500 text-white font-semibold rounded-xl hover:bg-orange-600 disabled:opacity-40 disabled:cursor-not-allowed">
              {busy ? 'Submitting…' : 'Submit for review'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
